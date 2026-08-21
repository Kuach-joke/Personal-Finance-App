(async () => {
  const container = document.getElementById("pots-grid-page");
  if (!container) return;

  const data = await FinanceData.load();
  const { formatCurrency } = FinanceData;

  function render() {
    container.innerHTML = data.pots.map((pot) => {
      const pct = pot.target > 0 ? Math.min((pot.total / pot.target) * 100, 100) : 0;
      const ctx = JSON.stringify(pot).replace(/'/g, "&apos;");
      return `
      <section class="card pot-card" aria-label="${pot.name} pot">
        <div class="budget-card__title-row">
          <span class="budget-card__name"><span class="budget-card__dot" style="--dot-color:${pot.theme}"></span>${pot.name}</span>
          <div class="card__menu">
            <button class="card__ellipsis" data-menu-trigger aria-haspopup="true" aria-label="${pot.name} pot options">
              <img src="./assets/icons/icon-ellipsis.svg" alt="" width="14" height="4">
            </button>
            <div class="card__dropdown">
              <button type="button" data-open-modal="modal-edit-pot" data-context='${ctx}'>Edit Pot</button>
              <button type="button" class="is-destructive" data-open-modal="modal-delete-pot" data-context='${ctx}'>Delete Pot</button>
            </div>
          </div>
        </div>

        <div class="pot-card__saved">
          <span class="text-preset-4 text-grey-500">Total Saved</span>
          <span class="pot-card__saved-value">${formatCurrency(pot.total)}</span>
        </div>

        <div class="pot-progress-track"><div class="pot-progress-bar" style="--bar-color:${pot.theme}; --bar-percent:${pct}%;"></div></div>
        <div class="pot-progress-figures">
          <span class="text-preset-5 text-grey-500">${pct.toFixed(1)}%</span>
          <span class="text-preset-5 text-grey-500">Target of ${formatCurrency(pot.target)}</span>
        </div>

        <div class="pot-card__actions">
          <button type="button" class="btn btn-secondary" data-open-modal="modal-add-money" data-context='${ctx}'>+ Add Money</button>
          <button type="button" class="btn btn-secondary" data-open-modal="modal-withdraw" data-context='${ctx}'>Withdraw</button>
        </div>
      </section>`;
    }).join("");
  }

  function selectedTheme(gridName) {
    const checked = document.querySelector(`[data-theme-grid="${gridName}"] input:checked`);
    return checked ? checked.closest("[data-theme-option]") : null;
  }

  function cssVarToHex(cssVar) {
    const match = cssVar.match(/--[\w-]+/);
    if (!match) return cssVar;
    return getComputedStyle(document.documentElement).getPropertyValue(match[0]).trim();
  }

  /* ---------------- Edit modal prefill ---------------- */
  document.getElementById("modal-edit-pot").addEventListener("modal:beforeopen", (e) => {
    const pot = JSON.parse(e.target.dataset.context);
    document.getElementById("edit-pot-name").value = pot.name;
    document.getElementById("edit-pot-target").value = pot.target.toFixed(2);
    document.querySelectorAll('[data-theme-grid="edit-pot"] input').forEach((input) => {
      input.checked = cssVarToHex(input.closest("[data-theme-option]").dataset.color) === pot.theme;
    });
    e.target.dataset.editingName = pot.name;
  });

  document.getElementById("modal-delete-pot").addEventListener("modal:beforeopen", (e) => {
    const pot = JSON.parse(e.target.dataset.context);
    e.target.querySelector("[data-name-slot]").textContent = pot.name;
    e.target.dataset.deletingName = pot.name;
  });

  /* ---------------- Add-money / Withdraw modal prefill ---------------- */
  function wireAmountModal(modalId) {
    const overlay = document.getElementById(modalId);
    overlay.addEventListener("modal:beforeopen", (e) => {
      const pot = JSON.parse(e.target.dataset.context);
      overlay.querySelector("[data-name-slot]").textContent = pot.name;
      overlay.querySelector("[data-target-slot]").textContent = `Target of ${FinanceData.formatCurrency(pot.target)}`;
      overlay.dataset.baseAmount = pot.total;
      overlay.dataset.targetAmount = pot.target;
      overlay.dataset.potName = pot.name;

      const pct = pot.target > 0 ? Math.min((pot.total / pot.target) * 100, 100) : 0;
      overlay.querySelector("[data-preview-amount]").textContent = FinanceData.formatCurrency(pot.total);
      overlay.querySelector("[data-preview-bar]").style.width = `${pct}%`;
      overlay.querySelector("[data-preview-pct]").textContent = `${pct.toFixed(2)}%`;
      const input = overlay.querySelector("[data-amount-input]");
      if (input) input.value = "";
    });
  }
  wireAmountModal("modal-add-money");
  wireAmountModal("modal-withdraw");

  /* ---------------- Add pot ---------------- */
  document.getElementById("form-add-pot").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("add-pot-name").value.trim() || "New Pot";
    const target = parseFloat(document.getElementById("add-pot-target").value) || 0;
    const option = selectedTheme("add-pot");
    const theme = option ? cssVarToHex(option.dataset.color) : "#277C78";

    data.pots.push({ name, target, total: 0, theme });
    render();
    e.target.reset();
    document.getElementById("modal-add-pot").classList.remove("is-open");
    document.body.style.overflow = "";
  });

  /* ---------------- Save edit ---------------- */
  document.getElementById("form-edit-pot").addEventListener("submit", (e) => {
    e.preventDefault();
    const overlay = document.getElementById("modal-edit-pot");
    const pot = data.pots.find((p) => p.name === overlay.dataset.editingName);
    if (pot) {
      pot.name = document.getElementById("edit-pot-name").value.trim() || pot.name;
      pot.target = parseFloat(document.getElementById("edit-pot-target").value) || pot.target;
      const option = selectedTheme("edit-pot");
      if (option) pot.theme = cssVarToHex(option.dataset.color);
    }
    render();
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  });

  /* ---------------- Confirm delete ---------------- */
  document.getElementById("modal-delete-pot").querySelector("[data-confirm-delete]").addEventListener("click", () => {
    const overlay = document.getElementById("modal-delete-pot");
    data.pots = data.pots.filter((p) => p.name !== overlay.dataset.deletingName);
    render();
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  });

  /* ---------------- Confirm add money ---------------- */
  document.getElementById("form-add-money").addEventListener("submit", (e) => {
    e.preventDefault();
    const overlay = document.getElementById("modal-add-money");
    const pot = data.pots.find((p) => p.name === overlay.dataset.potName);
    const amount = parseFloat(document.getElementById("add-money-amount").value) || 0;
    if (pot) pot.total += amount;
    render();
    e.target.reset();
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  });

  /* ---------------- Confirm withdraw ---------------- */
  document.getElementById("form-withdraw").addEventListener("submit", (e) => {
    e.preventDefault();
    const overlay = document.getElementById("modal-withdraw");
    const pot = data.pots.find((p) => p.name === overlay.dataset.potName);
    const amount = parseFloat(document.getElementById("withdraw-amount").value) || 0;
    if (pot) pot.total = Math.max(pot.total - amount, 0);
    render();
    e.target.reset();
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  });

  render();
})();
