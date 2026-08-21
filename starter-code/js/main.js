/**
 * Personal Finance App — shared behavior
 * Sidebar minimize, modal open/close, "..." dropdown menus, and the
 * live new-amount preview used by the pot Add/Withdraw modals.
 * Uses event delegation throughout so it keeps working after a page's
 * render script injects markup dynamically.
 */

document.addEventListener("DOMContentLoaded", initSidebarMinimize);

document.addEventListener("click", (e) => {
  handleDropdownTrigger(e);
  handleModalOpen(e);
  handleModalClose(e);
  handleOverlayClick(e);
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const openOverlay = document.querySelector(".modal-overlay.is-open");
  if (openOverlay) closeModal(openOverlay);
});

document.addEventListener("input", handleAmountPreview);

/* ---------------------------------------------------------------------- */
/* Password show/hide toggle (login + sign up)                            */
/* ---------------------------------------------------------------------- */
const EYE_OPEN_SVG = '<svg viewBox="0 0 16 12" fill="none" aria-hidden="true"><path d="M1 6s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5Z" stroke="#696868" stroke-width="1.3" stroke-linejoin="round"/><circle cx="8" cy="6" r="2" stroke="#696868" stroke-width="1.3"/></svg>';
const EYE_CLOSED_IMG = '<img src="./assets/images/icon-hide-password.svg" alt="" width="16" height="12">';

function handlePasswordToggle(e) {
  const btn = e.target.closest("[data-password-toggle]");
  if (!btn) return;
  const input = document.getElementById(btn.getAttribute("data-password-toggle"));
  if (!input) return;

  const isPassword = input.type === "password";
  input.type = isPassword ? "text" : "password";
  btn.innerHTML = isPassword ? EYE_CLOSED_IMG : EYE_OPEN_SVG;
  btn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
}

/* ---------------------------------------------------------------------- */
/* Sidebar minimize (desktop only)                                        */
/* ---------------------------------------------------------------------- */
function initSidebarMinimize() {
  const btn = document.querySelector("[data-minimize-toggle]");
  const sidebar = document.querySelector(".sidebar");
  if (!btn || !sidebar) return;
  const label = btn.querySelector("span");

  btn.addEventListener("click", () => {
    const collapsed = sidebar.classList.toggle("is-collapsed");
    btn.setAttribute("aria-expanded", String(!collapsed));
    if (label) label.textContent = collapsed ? "Expand Menu" : "Minimize Menu";
  });
}

/* ---------------------------------------------------------------------- */
/* Modals                                                                  */
/* ---------------------------------------------------------------------- */
function handleModalOpen(e) {
  const opener = e.target.closest("[data-open-modal]");
  if (!opener) return;

  const overlay = document.getElementById(opener.getAttribute("data-open-modal"));
  if (!overlay) return;

  // Let callers stash context (record id, name, etc.) on the overlay so the
  // page's own script can read it back and populate the modal fields.
  overlay.dataset.context = opener.getAttribute("data-context") || "";
  overlay.dispatchEvent(new CustomEvent("modal:beforeopen", { detail: { opener } }));

  openModal(overlay);
  closeAllDropdowns();
}

function handleModalClose(e) {
  const closer = e.target.closest("[data-close-modal]");
  if (!closer) return;
  const overlay = closer.closest(".modal-overlay");
  if (overlay) closeModal(overlay);
}

function handleOverlayClick(e) {
  if (!e.target.classList.contains("modal-overlay")) return;
  closeModal(e.target);
}

function openModal(overlay) {
  overlay.classList.add("is-open");
  document.body.style.overflow = "hidden";
  const focusTarget = overlay.querySelector("input, select, button");
  if (focusTarget) focusTarget.focus();
}

function closeModal(overlay) {
  overlay.classList.remove("is-open");
  document.body.style.overflow = "";
}

/* ---------------------------------------------------------------------- */
/* "..." dropdown menus                                                   */
/* ---------------------------------------------------------------------- */
function handleDropdownTrigger(e) {
  const trigger = e.target.closest("[data-menu-trigger]");
  if (!trigger) {
    if (!e.target.closest(".card__dropdown")) closeAllDropdowns();
    return;
  }
  e.stopPropagation();
  const dropdown = trigger.nextElementSibling;
  const isOpen = dropdown.classList.contains("is-open");
  closeAllDropdowns();
  if (!isOpen) dropdown.classList.add("is-open");
}

function closeAllDropdowns() {
  document.querySelectorAll(".card__dropdown.is-open").forEach((el) => el.classList.remove("is-open"));
}

/* ---------------------------------------------------------------------- */
/* Live "new amount" preview for pot Add-money / Withdraw modals          */
/* ---------------------------------------------------------------------- */
function handleAmountPreview(e) {
  const input = e.target.closest("[data-amount-input]");
  if (!input) return;

  const overlay = input.closest(".modal-overlay");
  const base = parseFloat(overlay.dataset.baseAmount || "0");
  const target = parseFloat(overlay.dataset.targetAmount || "0");
  const mode = input.dataset.amountInput; // "add" | "withdraw"
  const entered = parseFloat(input.value) || 0;

  const newAmount = mode === "add" ? base + entered : Math.max(base - entered, 0);
  const pct = target > 0 ? Math.min((newAmount / target) * 100, 100) : 0;

  const valueEl = overlay.querySelector("[data-preview-amount]");
  const barEl = overlay.querySelector("[data-preview-bar]");
  const pctEl = overlay.querySelector("[data-preview-pct]");

  if (valueEl) valueEl.textContent = FinanceData.formatCurrency(newAmount);
  if (barEl) {
    barEl.style.width = `${pct}%`;
    barEl.classList.toggle("is-over", mode === "add" && newAmount > target);
  }
  if (pctEl) pctEl.textContent = `${pct.toFixed(2)}%`;
}
