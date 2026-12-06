// Shared helpers for The Cue pages.
const cue = {
  money(n) {
    if (n === null || n === undefined || n === "" || Number.isNaN(n)) return "—";
    return "$" + Number(n).toLocaleString("en-US");
  },
  short(n) {
    if (!n) return "$0";
    const a = Math.abs(n);
    if (cueI18n.language !== "en") {
      if (a >= 1e8) return "$" + (n / 1e8).toFixed(2) + (cueI18n.language === "zh-Hant" ? "億" : "亿");
      if (a >= 1e4) return "$" + (n / 1e4).toFixed(1) + (cueI18n.language === "zh-Hant" ? "萬" : "万");
      return "$" + Math.round(n).toLocaleString("en-US");
    }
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
    const options = { day: "2-digit", month: "short", year: "numeric" };
    if (cueI18n.language !== "en") options.timeZone = "UTC";
    return new Date(iso + "T00:00:00Z").toLocaleDateString(cueI18n.language === "en" ? "en-GB" : cueI18n.language, options);
  },
  pct(n) { return n === null || n === undefined ? "—" : Number(n).toFixed(1) + "%"; },

  // renders the shared header, highlighting the active section
  header(active, note) {
    const items = [["index.html", "Home", "home"], ["shows.html", "Shows", "shows"], ["season.html", "Seasons", "seasons"], ["people.html", "People", "people"], ["theatre.html", "Theatres", "theatre"], ["awards.html", "Awards", "awards"], ["box-office.html", "Box Office", "boxoffice"], ["data.html", "Data", "data"]];
    const captured = /^Data captured (.+)$/.exec(note || "");
    const translatedNote = captured ? cueI18n.t("Data captured {date}", { date: captured[1] }) : cueI18n.t(note || "");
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
        ${items.map(([href, label, key]) => `<a href="${href}"${key === active ? ' class="active"' : ""}>${cueI18n.t(label)}</a>`).join("")}
      </nav>
      <form class="hsearch" action="search.html"><input name="q" type="search" placeholder="${cueI18n.t("Search shows, people, theatres")}" aria-label="${cueI18n.t("Search")}"></form>
      <select class="language" aria-label="${cueI18n.t("Language")}">
        ${[["en", "English"], ["zh-Hant", "繁體中文"], ["zh-Hans", "简体中文"]].map(([value, label]) => `<option value="${value}"${value === cueI18n.language ? " selected" : ""}>${label}</option>`).join("")}
      </select>
      <div class="topnote">${cue.esc(translatedNote)}</div>
    </div></header>`;
  },

  // fetch + json shorthand
  async json(path) {
    const r = await fetch(path);
    if (!r.ok) throw new Error(path + " " + r.status);
    return r.json();
  },
};

document.addEventListener("change", (event) => {
  if (event.target.matches(".language")) cueI18n.setLanguage(event.target.value);
});
