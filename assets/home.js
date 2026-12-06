// Home: 2026 box office + current Broadway productions.
const { money, short, num, esc, date, json } = cue;

// Playbill covers ship with a yellow masthead band; tools/crop-covers.ps1 removed it,
// so the artwork here is the show art only (originals kept in assets/logos/_originals).
const STATS = (id) => "show.html?id=" + encodeURIComponent(id) + "#box-office";

function card(p) {
  const art = p.logo
    ? `<a class="art-link" href="${STATS(p.id)}" aria-label="${esc(cueI18n.t("Weekly statistics for {title}", { title: p.title }))}">
         <div class="art" style="background-image:url('${esc(p.logo)}')" role="img" aria-label="${esc(cueI18n.t("{title} artwork", { title: p.title }))}"></div>
       </a>`
    : `<a class="art-link" href="${STATS(p.id)}" aria-label="${esc(cueI18n.t("Weekly statistics for {title}", { title: p.title }))}">
         <div class="art"><div class="ph">${esc(p.title)}</div></div>
       </a>`;
  const theatre = p.theatre
    ? `<a href="theatre.html?q=${encodeURIComponent(p.theatre)}" title="${esc(cueI18n.t("Theatre record: {theatre}", { theatre: p.theatre }))}">${esc(p.theatre)}</a>`
    : "";
  const weeks = p.weeks ? `<span class="hint">${num(p.weeks)} weeks · ${short(p.gross)}</span>` : "";
  return `<article class="pcard">
    ${art}
    <div class="meta">
      <div class="t"><a href="show.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a></div>
      <div class="th">${theatre}</div>
      <div class="cl">${p.closing ? cueI18n.t("Closes {date}", { date: date(p.closing) }) : cueI18n.t("Open run")}</div>
      <div class="acts">
        ${p.tickets ? `<a class="btn primary" href="${esc(p.tickets)}" target="_blank" rel="noopener">${cueI18n.t("Tickets")}</a>` : ""}
        ${p.official ? `<a class="btn" href="${esc(p.official)}" target="_blank" rel="noopener">${cueI18n.t("Website")}</a>` : ""}
        <a class="btn ghost" href="${STATS(p.id)}">${cueI18n.t("Statistics")}</a>
      </div>
    </div>
  </article>`;
}

async function boot() {
  const [meta, current] = await Promise.all([json("data/meta.json"), json("data/current.json")]);
  document.getElementById("top").innerHTML = cue.header("home", "Data captured " + meta.captured);

  const y = meta.year2026;
  document.getElementById("hero").innerHTML = `
    <div>
      <span class="kicker">${cueI18n.t("Broadway · season to date")}</span>
      <h1>${cueI18n.t("Every show, every week, every dollar.")}</h1>
      <p>${cueI18n.t("The Cue follows Broadway's productions, people, awards and theatres — with the weekly box office that IBDB publishes, joined to Playbill's current-season listings.")}</p>
      ${meta.currentStatsThrough ? `<p class="data-note" style="margin-top:10px">${esc(cueI18n.t("Current-production statistics updated {captured} through {through}. Many other records retain the {snapshot} snapshot and totals may be incomplete.", { captured: meta.currentStatsCaptured, through: date(meta.currentStatsThrough), snapshot: meta.captured }))}</p>` : ""}
      <div class="hero-cta">
        <a class="btn primary" href="data.html">${cueI18n.t("Explore and download the data")}</a>
        <a href="shows.html">${cueI18n.t("Browse all productions →")}</a>
      </div>
      <div class="badges" style="margin-top:18px">
        <a class="badge" href="shows.html">${cueI18n.t("{count} productions", { count: num(meta.productions) })}</a>
        <a class="badge" href="people.html">${cueI18n.t("{count} people", { count: num(meta.people) })}</a>
        <a class="badge" href="awards.html">${cueI18n.t("{count} awards", { count: num(meta.awards) })}</a>
        <a class="badge" href="theatre.html">${cueI18n.t("{count} theatres", { count: num(meta.theatres) })}</a>
      </div>
    </div>
    <div class="bo-card">
      <div class="lab">${cueI18n.t("Broadway box office · 2026")}</div>
      <div class="big">${short(y.gross)}</div>
      <div class="sub">${cueI18n.t("{gross} across {weeks} reported weeks · {first} → {last}", { gross: money(y.gross), weeks: num(y.weeks), first: date(y.first), last: date(y.last) })}</div>
      <div class="bo-grid">
        <div><span>${cueI18n.t("Attendance")}</span><b>${num(y.attendance)}</b></div>
        <div><span>${cueI18n.t("Shows reporting")}</span><b>${num(y.shows)}</b></div>
        <div><span>${cueI18n.t("Now playing")}</span><b>${num(meta.current)}</b></div>
      </div>
    </div>`;

  document.getElementById("nowCount").textContent = cueI18n.t("{count} productions · current list: IBDB · artwork and links: Playbill · click artwork for statistics", { count: current.length });
  document.getElementById("current").innerHTML = current.map(card).join("");
  document.getElementById("foot").textContent =
    cueI18n.t("The Cue · box office data captured {date} from IBDB (weekly grosses courtesy of The Broadway League) · production artwork, official sites and ticket links from Playbill", { date: meta.captured });
}

boot().catch((e) => {
  document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">' + esc(cueI18n.t("Could not load data: {error} — run start-server.cmd and open http://localhost:8765", { error: e.message })) + "</p>");
});