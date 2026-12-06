// Home: 2026 box office + current Broadway productions.
const { money, short, num, esc, date, json } = cue;

// Playbill covers ship with a yellow masthead band; tools/crop-covers.ps1 removed it,
// so the artwork here is the show art only (originals kept in assets/logos/_originals).
const STATS = (id) => "show.html?id=" + encodeURIComponent(id) + "#box-office";

function card(p) {
  const art = p.logo
    ? `<a class="art-link" href="${STATS(p.id)}" aria-label="Weekly statistics for ${esc(p.title)}">
         <div class="art" style="background-image:url('${esc(p.logo)}')" role="img" aria-label="${esc(p.title)} artwork"></div>
       </a>`
    : `<a class="art-link" href="${STATS(p.id)}" aria-label="Weekly statistics for ${esc(p.title)}">
         <div class="art"><div class="ph">${esc(p.title)}</div></div>
       </a>`;
  const theatre = p.theatre
    ? `<a href="theatre.html?q=${encodeURIComponent(p.theatre)}" title="Theatre record: ${esc(p.theatre)}">${esc(p.theatre)}</a>`
    : "";
  const weeks = p.weeks ? `<span class="hint">${num(p.weeks)} weeks · ${short(p.gross)}</span>` : "";
  return `<article class="pcard">
    ${art}
    <div class="meta">
      <div class="t"><a href="show.html?id=${encodeURIComponent(p.id)}">${esc(p.title)}</a></div>
      <div class="th">${theatre}</div>
      <div class="cl">${p.closing ? "Closes " + date(p.closing) : "Open run"}</div>
      <div class="acts">
        ${p.tickets ? `<a class="btn primary" href="${esc(p.tickets)}" target="_blank" rel="noopener">Tickets</a>` : ""}
        ${p.official ? `<a class="btn" href="${esc(p.official)}" target="_blank" rel="noopener">Website</a>` : ""}
        <a class="btn ghost" href="${STATS(p.id)}">Statistics</a>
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
      <span class="kicker">Broadway · season to date</span>
      <h1>Every show, every week, every dollar.</h1>
      <p>The Cue follows Broadway's productions, people, awards and theatres — with the weekly box office that IBDB publishes, joined to Playbill's current-season listings.</p>
      ${meta.currentStatsThrough ? `<p class="data-note" style="margin-top:10px">Current-production statistics updated ${esc(meta.currentStatsCaptured)} through ${date(meta.currentStatsThrough)}. Many other records retain the ${esc(meta.captured)} snapshot and totals may be incomplete.</p>` : ""}
      <div class="hero-cta">
        <a class="btn primary" href="data.html">Explore and download the data</a>
        <a href="shows.html">Browse all productions →</a>
      </div>
      <div class="badges" style="margin-top:18px">
        <a class="badge" href="shows.html">${num(meta.productions)} productions</a>
        <a class="badge" href="people.html">${num(meta.people)} people</a>
        <a class="badge" href="awards.html">${num(meta.awards)} awards</a>
        <a class="badge" href="theatre.html">${num(meta.theatres)} theatres</a>
      </div>
    </div>
    <div class="bo-card">
      <div class="lab">Broadway box office · 2026</div>
      <div class="big">${short(y.gross)}</div>
      <div class="sub">${money(y.gross)} across ${num(y.weeks)} reported weeks · ${date(y.first)} → ${date(y.last)}</div>
      <div class="bo-grid">
        <div><span>Attendance</span><b>${num(y.attendance)}</b></div>
        <div><span>Shows reporting</span><b>${num(y.shows)}</b></div>
        <div><span>Now playing</span><b>${num(meta.current)}</b></div>
      </div>
    </div>`;

  document.getElementById("nowCount").textContent = current.length + " productions · current list: IBDB · artwork and links: Playbill · click artwork for statistics";
  document.getElementById("current").innerHTML = current.map(card).join("");
  document.getElementById("foot").textContent =
    "The Cue · box office data captured " + meta.captured + " from IBDB (weekly grosses courtesy of The Broadway League) · production artwork, official sites and ticket links from Playbill";
}

boot().catch((e) => {
  document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">Could not load data: ' + esc(e.message) + " — run start-server.cmd and open http://localhost:8765</p>");
});