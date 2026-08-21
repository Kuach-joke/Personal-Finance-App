(async () => {
  const tableBody = document.getElementById("tx-table-body");
  if (!tableBody) return;

  const data = await FinanceData.load();
  const { formatCurrency, formatDate, avatarFor } = FinanceData;

  const PER_PAGE = 10;
  let page = 1;

  const searchInput = document.getElementById("tx-search");
  const sortSelect = document.getElementById("tx-sort");
  const categorySelect = document.getElementById("tx-category");
  const cardsContainer = document.getElementById("tx-cards");
  const pagesContainer = document.getElementById("tx-pages");
  const prevBtn = document.getElementById("tx-prev");
  const nextBtn = document.getElementById("tx-next");

  function getFiltered() {
    let list = [...data.transactions];

    const q = searchInput.value.trim().toLowerCase();
    if (q) list = list.filter((t) => t.name.toLowerCase().includes(q));

    const category = categorySelect.value;
    if (category && category !== "All Transactions") list = list.filter((t) => t.category === category);

    const sort = sortSelect.value;
    list.sort((a, b) => {
      switch (sort) {
        case "oldest": return new Date(a.date) - new Date(b.date);
        case "az": return a.name.localeCompare(b.name);
        case "za": return b.name.localeCompare(a.name);
        case "highest": return b.amount - a.amount;
        case "lowest": return a.amount - b.amount;
        default: return new Date(b.date) - new Date(a.date); // latest
      }
    });

    return list;
  }

  function render() {
    const filtered = getFiltered();
    const totalPages = Math.max(Math.ceil(filtered.length / PER_PAGE), 1);
    page = Math.min(page, totalPages);
    const start = (page - 1) * PER_PAGE;
    const pageItems = filtered.slice(start, start + PER_PAGE);

    tableBody.innerHTML = pageItems.map((t) => `
      <tr>
        <td><div class="who-cell"><img src="${avatarFor(t.name)}" alt="" width="40" height="40"><span class="text-preset-4-bold">${t.name}</span></div></td>
        <td class="category-cell">${t.category}</td>
        <td class="date-cell">${formatDate(t.date)}</td>
        <td class="amount-cell ${t.amount > 0 ? "is-positive" : ""}">${formatCurrency(t.amount)}</td>
      </tr>
    `).join("");

    cardsContainer.innerHTML = pageItems.map((t) => `
      <div class="tx-card">
        <div class="tx-card__who">
          <img src="${avatarFor(t.name)}" alt="" width="40" height="40">
          <div class="tx-card__meta-left">
            <div class="text-preset-4-bold">${t.name}</div>
            <div class="tx-card__category">${t.category}</div>
          </div>
        </div>
        <div class="tx-card__meta-right">
          <div class="text-preset-4-bold ${t.amount > 0 ? "text-green" : ""}">${formatCurrency(t.amount)}</div>
          <div class="tx-card__date">${formatDate(t.date)}</div>
        </div>
      </div>
    `).join("");

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    let html = "";
    for (let i = 1; i <= totalPages; i++) {
      html += `<button type="button" class="pagination__page ${i === page ? "is-active" : ""}" data-page="${i}">${i}</button>`;
    }
    pagesContainer.innerHTML = html;
    prevBtn.disabled = page === 1;
    nextBtn.disabled = page === totalPages;
  }

  pagesContainer.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (!btn) return;
    page = parseInt(btn.dataset.page, 10);
    render();
  });
  prevBtn.addEventListener("click", () => { if (page > 1) { page--; render(); } });
  nextBtn.addEventListener("click", () => { page++; render(); });

  [searchInput, sortSelect, categorySelect].forEach((el) => {
    el.addEventListener("input", () => { page = 1; render(); });
  });

  render();
})();
