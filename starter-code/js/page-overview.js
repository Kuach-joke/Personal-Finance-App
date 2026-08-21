(async () => {
  const grid = document.getElementById("ov-pots-grid");
  if (!grid) return; // not on this page

  const data = await FinanceData.load();
  const { formatCurrency, formatDate, avatarFor, currentPeriod, spendByCategory } = FinanceData;

  document.getElementById("ov-balance").textContent = formatCurrency(data.balance.current);
  document.getElementById("ov-income").textContent = formatCurrency(data.balance.income);
  document.getElementById("ov-expenses").textContent = formatCurrency(data.balance.expenses);

  /* ---------------- Pots preview ---------------- */
  const totalSaved = data.pots.reduce((s, p) => s + p.total, 0);
  document.getElementById("ov-pots-total").textContent = `$${totalSaved.toLocaleString("en-US")}`;

  grid.innerHTML = data.pots.slice(0, 4).map((pot) => `
    <div class="tag-item">
      <span class="tag-item__bar" style="--tag-color:${pot.theme}"></span>
      <div class="tag-item__text">
        <span class="text-preset-5">${pot.name}</span>
        <span class="text-preset-4-bold">$${pot.total.toLocaleString("en-US")}</span>
      </div>
    </div>
  `).join("");

  /* ---------------- Transactions (latest 5) ---------------- */
  const latestTx = [...data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  document.getElementById("ov-tx-list").innerHTML = latestTx.map((t) => `
    <li class="tx-row">
      <div class="tx-row__who">
        <img class="tx-row__avatar" src="${avatarFor(t.name)}" alt="" width="40" height="40">
        <span class="tx-row__name text-preset-4-bold">${t.name}</span>
      </div>
      <div class="tx-row__meta">
        <span class="tx-row__amount ${t.amount > 0 ? "is-positive" : ""}">${formatCurrency(t.amount)}</span>
        <span class="tx-row__date">${formatDate(t.date)}</span>
      </div>
    </li>
  `).join("");

  /* ---------------- Budgets donut ---------------- */
  const period = currentPeriod(data.transactions);
  const budgetsWithSpend = data.budgets.map((b) => ({ ...b, spent: spendByCategory(data.transactions, b.category, period) }));
  const totalLimit = data.budgets.reduce((s, b) => s + b.maximum, 0);
  const totalSpent = budgetsWithSpend.reduce((s, b) => s + b.spent, 0);

  const donut = document.getElementById("ov-donut");
  donut.style.setProperty("--donut-stops", buildDonutStops(budgetsWithSpend, totalLimit));
  document.getElementById("ov-donut-amount").textContent = `$${Math.round(totalSpent)}`;
  document.getElementById("ov-donut-limit").textContent = `of $${totalLimit.toLocaleString("en-US")} limit`;

  document.getElementById("ov-budgets-legend").innerHTML = data.budgets.map((b) => `
    <div class="tag-item">
      <span class="tag-item__bar" style="--tag-color:${b.theme}"></span>
      <div class="tag-item__text">
        <span class="text-preset-5">${b.category}</span>
        <span class="text-preset-4-bold">$${b.maximum.toFixed(2)}</span>
      </div>
    </div>
  `).join("");

  /* ---------------- Recurring bills summary ---------------- */
  const bills = FinanceData.recurringBills(data.transactions, period);
  const paid = bills.filter((b) => b.status === "paid").reduce((s, b) => s + Math.abs(b.amount), 0);
  const dueSoon = bills.filter((b) => b.status === "due-soon").reduce((s, b) => s + Math.abs(b.amount), 0);
  const upcoming = bills.filter((b) => b.status !== "paid").reduce((s, b) => s + Math.abs(b.amount), 0);

  document.getElementById("ov-bills-summary").innerHTML = `
    <div class="bill-summary-row" style="--row-color:var(--color-green)"><span class="bill-summary-row__label text-preset-4">Paid Bills</span><span class="bill-summary-row__value text-preset-4-bold">${formatCurrency(paid)}</span></div>
    <div class="bill-summary-row" style="--row-color:var(--color-yellow)"><span class="bill-summary-row__label text-preset-4">Total Upcoming</span><span class="bill-summary-row__value text-preset-4-bold">${formatCurrency(upcoming)}</span></div>
    <div class="bill-summary-row" style="--row-color:var(--color-cyan)"><span class="bill-summary-row__label text-preset-4">Due Soon</span><span class="bill-summary-row__value text-preset-4-bold">${formatCurrency(dueSoon)}</span></div>
  `;

  function buildDonutStops(items, total) {
    let acc = 0;
    const stops = items.map((b) => {
      const start = (acc / total) * 100;
      acc += b.maximum;
      const end = (acc / total) * 100;
      return `${b.theme} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
    });
    return stops.join(", ");
  }
})();
