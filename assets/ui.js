// Shared helpers for The Cue pages.
const cue = {
  money(n) {
    if (n === null || n === undefined || n === "" || Number.isNaN(n)) return "—";
    return "$" + Number(n).toLocaleString("en-US");
  },
  short(n) {
    if (!n) return "$0";
    const a = Math.abs(n);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "bn";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(1) + "m";
    if (a >= 1e3) return "$" + (n / 1e3).toFixed(0) + "k";
    return "$" + Math.round(n);
  },
  num(n) {
    if (n === null || n === undefined || n === "") return "—";
    return Number(n).toLocaleString("en-US");
  },
  esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },
  date(iso) {
    if (!iso) return "—";
    return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  },
  pct(n) { return n === null || n === undefined ? "—" : Number(n).toFixed(1) + "%"; },

  // renders the shared header, highlighting the active section
  header(active, note) {
    const items = [["index.html", "Home", "home"], ["shows.html", "Shows", "shows"], ["season.html", "Seasons", "seasons"], ["people.html", "People", "people"], ["theatre.html", "Theatres", "theatre"], ["awards.html", "Awards", "awards"], ["box-office.html", "Box Office", "boxoffice"], ["data.html", "Data", "data"]];
    return `<header class="topbar"><div class="wrap">
      <a class="brand" href="index.html">
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="#17364f" stroke="#d9b458" stroke-width="1"/>
          <circle cx="16" cy="16" r="7.2" fill="none" stroke="#d9b458" stroke-width="1.7"/>
          <circle cx="16" cy="16" r="2.9" fill="#d9b458"/>
          <path d="M16 4.6v2.2M16 25.2v2.2M4.6 16h2.2M25.2 16h2.2" stroke="#d9b458" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        The Cue
      </a>
      <nav class="nav">
        ${items.map(([href, label, key]) => `<a href="${href}"${key === active ? ' class="active"' : ""}>${label}</a>`).join("")}
      </nav>
      <form class="hsearch" action="search.html"><input name="q" type="search" placeholder="Search shows, people, theatres" aria-label="Search"></form>
      <div class="topnote">${note || ""}</div>
    </div></header>`;
  },

  // fetch + json shorthand
  async json(path) {
    const r = await fetch(path);
    if (!r.ok) throw new Error(path + " " + r.status);
    return r.json();
  },
};
