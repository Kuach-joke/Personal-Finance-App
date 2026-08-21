/**
 * Personal Finance App — data layer
 * Fetches data.json once and exposes it plus formatting/lookup helpers
 * on the window.FinanceData for the per-page render scripts.
 */

let FinanceData = (() => {
  let cache = null;

  async function load() {
    if (cache) return cache;
    const res = await fetch("./data.json");
    cache = await res.json();
    return cache;
  }

  /* ---------------- formatting ---------------- */

  function formatCurrency(amount) {
    const sign = amount < 0 ? "-" : "";
    return `${sign}$${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /* ---------------- avatars ---------------- */

  const KNOWN_AVATARS = {
    "aqua-flow-utilities": "./assets/images/avatars/aqua-flow-utilities.jpg",
    "buzz-marketing-group": "./assets/images/avatars/buzz-marketing-group.jpg",
    "bytewise": "./assets/images/avatars/bytewise.jpg",
    "daniel-carter": "./assets/images/avatars/daniel-carter.jpg",
    "ecofuel-energy": "./assets/images/avatars/ecofuel-energy.jpg",
    "elevate-education": "./assets/images/avatars/elevate-education.jpg",
    "ella-phillips": "./assets/images/avatars/ella-phillips.jpg",
    "emma-richardson": "./assets/images/avatars/emma-richardson.jpg",
    "ethan-clark": "./assets/images/avatars/ethan-clark.jpg",
    "flavor-fiesta": "./assets/images/avatars/flavor-fiesta.jpg",
    "green-plate-eatery": "./assets/images/avatars/green-plate-eatery.jpg",
    "harper-edwards": "./assets/images/avatars/harper-edwards.jpg",
    "james-thompson": "./assets/images/avatars/james-thompson.jpg",
    "liam-hughes": "./assets/images/avatars/liam-hughes.jpg",
    "lily-ramirez": "./assets/images/avatars/lily-ramirez.jpg",
    "mason-martinez": "./assets/images/avatars/mason-martinez.jpg",
    "nimbus-data-storage": "./assets/images/avatars/nimbus-data-storage.jpg",
    "pixel-playground": "./assets/images/avatars/pixel-playground.jpg",
    "rina-sato": "./assets/images/avatars/rina-sato.jpg",
    "savory-bites-bistro": "./assets/images/avatars/savory-bites-bistro.jpg",
    "sebastian-cook": "./assets/images/avatars/sebastian-cook.jpg",
    "serenity-spa-and-wellness": "./assets/images/avatars/serenity-spa-and-wellness.jpg",
    "sofia-peterson": "./assets/images/avatars/sofia-peterson.jpg",
    "spark-electric-solutions": "./assets/images/avatars/spark-electric-solutions.jpg",
    "sun-park": "./assets/images/avatars/sun-park.jpg",
    "swift-ride-share": "./assets/images/avatars/swift-ride-share.jpg",
    "technova-innovations": "./assets/images/avatars/technova-innovations.jpg",
    "urban-services-hub": "./assets/images/avatars/urban-services-hub.jpg",
    "william-harris": "./assets/images/avatars/william-harris.jpg",
    "yuna-kim": "./assets/images/avatars/yuna-kim.jpg",
  };

  const AVATAR_PALETTE = ["#277C78", "#82C9D7", "#F2CDAC", "#626070", "#C94736", "#826CB0", "#597C7C", "#93674F", "#934F6F", "#3F82B2", "#7F9161", "#AF81BA", "#CAB361", "#BE6C49"];

  function slugify(name) {
    return name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  }

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (hash << 5) - hash + str.charCodeAt(i);
    return Math.abs(hash);
  }

  function initialsAvatar(name) {
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
    const bg = AVATAR_PALETTE[hashString(name) % AVATAR_PALETTE.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="40" fill="${bg}"/><text x="50%" y="53%" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="30" fill="#ffffff">${initials}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function avatarFor(name) {
    const slug = slugify(name);
    return KNOWN_AVATARS[slug] || initialsAvatar(name);
  }

  // Public fallback used as the onerror target on every avatar <img>, so a
  // KNOWN_AVATARS path that 404s (real file not uploaded yet) degrades
  // gracefully to the generated initials badge instead of a broken image.
  function avatarFallback(name) {
    return initialsAvatar(name);
  }

  /* ---------------- derived data ---------------- */

  // "Current period" = the calendar month/year of the most recent transaction.
  // Budget spend and recurring-bill due status are computed against it, so the
  // demo stays internally consistent regardless of what "today" really is.
  function currentPeriod(transactions) {
    const latest = transactions.reduce((max, t) => (new Date(t.date) > new Date(max.date) ? t : max));
    const d = new Date(latest.date);
    return { month: d.getMonth(), year: d.getFullYear(), day: d.getDate() };
  }

  function spendByCategory(transactions, category, period) {
    return transactions
      .filter((t) => {
        const d = new Date(t.date);
        return t.category === category && t.amount < 0 && d.getMonth() === period.month && d.getFullYear() === period.year;
      })
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  }

  function latestByCategory(transactions, category, count = 2) {
    return transactions
      .filter((t) => t.category === category)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, count);
  }

  // Recurring bills, deduped to the latest occurrence of each payee, with a
  // paid / due-soon / upcoming status based on that payee's day-of-month
  // compared to the current period's day-of-month.
  function recurringBills(transactions, period) {
    const recurring = transactions.filter((t) => t.recurring);
    const byName = new Map();
    recurring.forEach((t) => {
      const existing = byName.get(t.name);
      if (!existing || new Date(t.date) > new Date(existing.date)) byName.set(t.name, t);
    });

    return Array.from(byName.values()).map((t) => {
      const day = new Date(t.date).getDate();
      let status = "upcoming";
      const diff = day - period.day;
      if (diff <= 0) status = "paid";
      else if (diff <= 5) status = "due-soon";
      return { ...t, dueDay: day, status };
    });
  }

  return { load, formatCurrency, formatDate, ordinal, avatarFor, avatarFallback, slugify, currentPeriod, spendByCategory, latestByCategory, recurringBills };
})();

window.FinanceData = FinanceData;
