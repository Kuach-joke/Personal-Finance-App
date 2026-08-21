(async () => {
  const tableBody = document.getElementById("bills-table-body");
  if (!tableBody) return;

  const data = await FinanceData.load();
  const { formatCurrency, formatDate, avatarFor, avatarFallback, currentPeriod, recurringBills } = FinanceData;

  const period = currentPeriod(data.transactions);
  const bills = recurringBills(data.transactions, period);

  const total = bills.reduce((s, b) => s + Math.abs(b.amount), 0);
  const paid = bills.filter((b) => b.status === "paid").reduce((s, b) => s + Math.abs(b.amount), 0);
  const dueSoon = bills.filter((b) => b.status === "due-soon").reduce((s, b) => s + Math.abs(b.amount), 0);
  const upcoming = bills.filter((b) => b.status !== "paid").reduce((s, b) => s + Math.abs(b.amount), 0);

  document.getElementById("bills-total-value").textContent = formatCurrency(total);
  document.getElementById("bills-summary-list").innerHTML = `
    <div class="bill-summary-row"><span class="bill-summary-row__label text-preset-4">Paid Bills</span><span class="bill-summary-row__value text-preset-4-bold">${formatCurrency(paid)}</span></div>
    <div class="bill-summary-row"><span class="bill-summary-row__label text-preset-4">Total Upcoming</span><span class="bill-summary-row__value text-preset-4-bold">${formatCurrency(upcoming)}</span></div>
    <div class="bill-summary-row is-due-soon"><span class="bill-summary-row__label text-preset-4">Due Soon</span><span class="bill-summary-row__value text-preset-4-bold">${formatCurrency(dueSoon)}</span></div>
  `;

  const searchInput = document.getElementById("bills-search");
  const sortSelect = document.getElementById("bills-sort");

  function render() {
    let list = [...bills];
    const q = searchInput.value.trim().toLowerCase();
    if (q) list = list.filter((b) => b.name.toLowerCase().includes(q));

    const sort = sortSelect.value;
    list.sort((a, b) => {
      switch (sort) {
        case "oldest": return new Date(a.date) - new Date(b.date);
        case "az": return a.name.localeCompare(b.name);
        case "za": return b.name.localeCompare(a.name);
        case "highest": return Math.abs(b.amount) - Math.abs(a.amount);
        case "lowest": return Math.abs(a.amount) - Math.abs(b.amount);
        default: return new Date(b.date) - new Date(a.date);
      }
    });

    tableBody.innerHTML = list.map((b) => {
      const isDue = b.status === "due-soon";
      const icon = b.status === "paid"
        ? `<img src="./assets/images/icon-bill-paid.svg" alt="Paid" width="14" height="14">`
        : isDue
          ? `<img src="./assets/images/icon-bill-due.svg" alt="Due soon" width="14" height="14">`
          : `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="#696868" stroke-width="1.4"/><path d="M8 4.5V8l2.5 1.5" stroke="#696868" stroke-width="1.4" stroke-linecap="round"/></svg>`;

      return `
      <tr>
        <td><div class="who-cell"><img src="${avatarFor(b.name)}" alt="" width="32" height="32" onerror="this.onerror=null;this.src='${avatarFallback(b.name)}'"><span class="text-preset-4-bold">${b.name}</span></div></td>
        <td><div class="amount-cell ${isDue ? "is-due" : ""}"><span>Monthly - Day ${b.dueDay}</span>${icon}<span>${formatCurrency(b.amount)}</span></div></td>
      </tr>`;
    }).join("");
  }

  [searchInput, sortSelect].forEach((el) => el.addEventListener("input", render));
  render();
})();
