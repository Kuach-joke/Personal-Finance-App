(async () => {
  const container = document.getElementById("bg-categories");
  if (!container) return;

  const data = await FinanceData.load();
  const { formatCurrency, avatarFor, formatDate, currentPeriod, spendByCategory, latestByCategory } = FinanceData;
  const period = currentPeriod(data.transactions);

  function render() {
    const withSpend = data.budgets.map((b) => ({ ...b, spent: spendByCategory(data.transactions, b.category, period) }));
    const totalLimit = data.budgets.reduce((s, b) => s + b.maximum, 0);
    const totalSpent = withSpend.reduce((s, b) => s + b.spent, 0);

    document.getElementById("bg-donut").style.setProperty("--donut-stops", buildDonutStops(withSpend, totalLimit));
    document.getElementById("bg-donut-amount").textContent = `$${Math.round(totalSpent)}`;
    document.getElementById("bg-donut-limit").textContent = `of $${totalLimit.toLocaleString("en-US")} limit`;

    document.getElementById("bg-legend").innerHTML = data.budgets.map((b) => `
      <div class="tag-item">
        <span class="tag-item__bar" style="--tag-color:${b.theme}"></span>
        <div class="tag-item__text"><span class="text-preset-5">${b.category}</span><span class="text-preset-4-bold">$${b.maximum.toFixed(2)}</span></div>
      </div>
    `).join("");

    container.innerHTML = withSpend.map((b) => {
      const remaining = Math.max(b.maximum - b.spent, 0);
      const pct = b.maximum > 0 ? Math.min((b.spent / b.maximum) * 100, 100) : 0;
      const latest = latestByCategory(data.transactions, b.category, 2);

      return `
      <section class="card budget-card" aria-label="${b.category} budget">
        <div class="budget-card__title-row">
          <span class="budget-card__name"><span class="budget-card__dot" style="--dot-color:${b.theme}"></span>${b.category}</span>
          <div class="card__menu">
            <button class="card__ellipsis" data-menu-trigger aria-haspopup="true" aria-label="${b.category} budget options">
              <svg viewBox="0 0 14 4" fill="none" aria-hidden="true"><circle cx="2" cy="2" r="2" fill="#696868"/><circle cx="7" cy="2" r="2" fill="#696868"/><circle cx="12" cy="2" r="2" fill="#696868"/></svg>
            </button>
            <div class="card__dropdown">
              <button type="button" data-open-modal="modal-edit-budget" data-context='${JSON.stringify(b).replace(/'/g, "&apos;")}'>Edit Budget</button>
              <button type="button" class="is-destructive" data-open-modal="modal-delete-budget" data-context='${JSON.stringify(b).replace(/'/g, "&apos;")}'>Delete Budget</button>
            </div>
          </div>
        </div>
        <p class="budget-card__maximum">Maximum of $${b.maximum.toFixed(2)}</p>
        <div class="progress-track"><div class="progress-bar" style="--bar-color:${b.theme}; --bar-percent:${pct}%;"></div></div>
        <div class="progress-figures">
          <div class="progress-figures__spent">
            <span class="tag-item__bar" style="--tag-color:${b.theme}"></span>
            <div class="tag-item__text"><span class="text-preset-5">Spent</span><span class="text-preset-4-bold">${formatCurrency(b.spent)}</span></div>
          </div>
          <div class="progress-figures__remaining"><span class="text-preset-5 text-grey-500">Remaining</span><br><span class="text-preset-4-bold">${formatCurrency(remaining)}</span></div>
        </div>
        ${latest.length ? `
        <div class="budget-latest">
          <div class="budget-latest__header"><span class="text-preset-3">Latest Spending</span><a class="btn-tertiary" href="transactions.html">See All<svg viewBox="0 0 12 6" fill="none" aria-hidden="true"><path d="M1 1l5 4 5-4" stroke="#696868" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
          ${latest.map((t) => `
            <div class="budget-latest__row">
              <div class="budget-latest__who"><img class="budget-latest__avatar" src="${avatarFor(t.name)}" alt="" width="32" height="32"><span class="text-preset-5-bold">${t.name}</span></div>
              <div class="budget-latest__meta"><div class="budget-latest__amount">${formatCurrency(t.amount)}</div><div class="budget-latest__date">${formatDate(t.date)}</div></div>
            </div>
          `).join("")}
        </div>` : ""}
      </section>`;
    }).join("");
  }

  function buildDonutStops(items, total) {
    if (total === 0) return "#e9e3dc 0 100%";
    let acc = 0;
    return items.map((b) => {
      const start = (acc / total) * 100;
      acc += b.maximum;
      const end = (acc / total) * 100;
      return `${b.theme} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
    }).join(", ");
  }

  function selectedTheme(gridName) {
    const checked = document.querySelector(`[data-theme-grid="${gridName}"] input:checked`);
    return checked ? checked.closest("[data-theme-option]") : null;
  }

  function cssVarToHex(cssVar) {
    // Resolve e.g. "var(--color-green)" against :root to compare with stored hex themes.
    const match = cssVar.match(/--[\w-]+/);
    if (!match) return cssVar;
    return getComputedStyle(document.documentElement).getPropertyValue(match[0]).trim();
  }

  /* ---------------- Edit modal: prefill from context ---------------- */
  document.getElementById("modal-edit-budget").addEventListener("modal:beforeopen", (e) => {
    const budget = JSON.parse(e.target.dataset.context);
    document.getElementById("edit-budget-category").value = budget.category;
    document.getElementById("edit-budget-max").value = budget.maximum.toFixed(2);
    document.querySelectorAll('[data-theme-grid="edit"] input').forEach((input) => {
      const option = input.closest("[data-theme-option]");
      input.checked = cssVarToHex(option.dataset.color) === budget.theme;
    });
    e.target.dataset.editingCategory = budget.category;
  });

  document.getElementById("modal-delete-budget").addEventListener("modal:beforeopen", (e) => {
    const budget = JSON.parse(e.target.dataset.context);
    e.target.querySelector("[data-name-slot]").textContent = budget.category;
    e.target.dataset.deletingCategory = budget.category;
  });

  /* ---------------- Add budget ---------------- */
  document.getElementById("form-add-budget").addEventListener("submit", (e) => {
    e.preventDefault();
    const category = document.getElementById("add-budget-category").value;
    const maximum = parseFloat(document.getElementById("add-budget-max").value) || 0;
    const option = selectedTheme("add");
    const theme = option ? cssVarToHex(option.dataset.color) : "#277C78";

    const existingIdx = data.budgets.findIndex((b) => b.category === category);
    if (existingIdx >= 0) data.budgets[existingIdx].maximum = maximum;
    else data.budgets.push({ category, maximum, theme });

    render();
    e.target.reset();
    document.getElementById("modal-add-budget").classList.remove("is-open");
    document.body.style.overflow = "";
  });

  /* ---------------- Save edit ---------------- */
  document.getElementById("form-edit-budget").addEventListener("submit", (e) => {
    e.preventDefault();
    const overlay = document.getElementById("modal-edit-budget");
    const originalCategory = overlay.dataset.editingCategory;
    const budget = data.budgets.find((b) => b.category === originalCategory);
    if (budget) {
      budget.category = document.getElementById("edit-budget-category").value;
      budget.maximum = parseFloat(document.getElementById("edit-budget-max").value) || 0;
      const option = selectedTheme("edit");
      if (option) budget.theme = cssVarToHex(option.dataset.color);
    }
    render();
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  });

  /* ---------------- Confirm delete ---------------- */
  document.getElementById("modal-delete-budget").querySelector("[data-confirm-delete]").addEventListener("click", () => {
    const overlay = document.getElementById("modal-delete-budget");
    const category = overlay.dataset.deletingCategory;
    data.budgets = data.budgets.filter((b) => b.category !== category);
    render();
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
  });

  render();
})();
