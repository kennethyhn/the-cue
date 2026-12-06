// Seasons: list (?season absent) or one season (?season=2025-26)
const { money, short, num, esc, date, pct, json } = cue;

function seasonOf(iso) {
  if (!iso) return null;
  const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7));
  const start = m >= 7 ? y : y - 1;
  return start + "-" + String((start + 1) % 100).padStart(2, "0");
}

function seasonRow(s, max) {
  const pctWidth = max ? Math.max(2, Math.round((s.gross / max) * 100)) : 0;
  return `<div class="season-row">
    <a class="lab" href="season.html?season=${encodeURIComponent(s.label)}">${esc(s.label)}</a>
    <div class="bar"><i style="width:${pctWidth}%"></i></div>
    <div class="g">${money(s.gross)}</div>
    <div class="a">${cueI18n.t("{count} admissions", { count: num(s.attendance) })}</div>
    <div class="a">${cueI18n.t("{count} weeks", { count: num(s.weeks) })}</div>
  </div>`;
}

async function boot() {
  const meta = await json("data/meta.json");
  const data = await json("data/seasons.json");
  document.getElementById("top").innerHTML = cue.header("seasons", "Data captured " + meta.captured);
  const seasons = data.seasons;
  const label = new URLSearchParams(location.search).get("season");

  if (!label) {
    document.title = cueI18n.t("Seasons") + " — The Cue";
    document.getElementById("top").innerHTML = cue.header("seasons", "Data captured " + meta.captured);
    document.getElementById("back").innerHTML = `<a href="index.html">${cueI18n.t("← Home")}</a>`;
    const max = Math.max(...seasons.map((s) => s.gross));
    document.getElementById("head").innerHTML = `
      <h1 class="show-title">${cueI18n.t("Seasons")}</h1>
      <p class="show-sub">${esc(cueI18n.t("{count} Broadway seasons with published weekly box office · {first} → {last}", { count: seasons.length, first: seasons[0].label, last: seasons[seasons.length - 1].label }))}</p>
      <div class="badges"><span class="badge">${cueI18n.t("{count} top weeks indexed", { count: num(data.topWeeks.length) })}</span>
      <a class="badge" href="box-office.html">${cueI18n.t("Box office hub →")}</a></div>`;
    document.getElementById("cards").innerHTML = data.decades.map((d) => `<div class="card">
      <div class="k">${esc(d.decade)}</div><div class="v">${short(d.gross)}</div>
      <div class="s">${cueI18n.t("{count} weeks", { count: num(d.weeks) })} · ${cueI18n.t("{count} seasons", { count: num(d.seasons) })}</div></div>`).join("");
    document.getElementById("body").innerHTML = `
      <div class="section-title"><h2>${cueI18n.t("Gross by season")}</h2><span class="hint">${cueI18n.t("bar length relative to the best season")}</span></div>
      ${seasons.slice().reverse().map((s) => seasonRow(s, max)).join("")}`;
    document.getElementById("source").textContent = cueI18n.t("Source: weekly box office by season, IBDB · captured {date}", { date: meta.captured });
    return;
  }

  const s = seasons.find((x) => x.label === label);
  if (!s) { document.getElementById("head").innerHTML = `<p class="empty">${esc(cueI18n.t("Season {season} not found.", { season: label }))} <a href="season.html">${cueI18n.t("All seasons")}</a></p>`; return; }

  const shows = await json("data/shows.json");
  const opened = shows.filter((x) => seasonOf(x.opening) === label).sort((a, b) => (b.gross || 0) - (a.gross || 0));
  document.title = label + " " + cueI18n.t("season") + " — The Cue";

  document.getElementById("head").innerHTML = `
    <div class="person-head">
      <div>
        <span class="kicker">${cueI18n.t("Broadway season")}</span>
        <h1 class="show-title">${esc(label)}</h1>
        <p class="show-sub">${cueI18n.t("{shows} productions reported box office · {weeks} weeks", { shows: num(s.shows), weeks: num(s.weeks) })}</p>
      </div>
      <div><a class="btn ghost" href="box-office.html">${cueI18n.t("Box office hub →")}</a></div>
    </div>`;

  document.getElementById("cards").innerHTML = [
    ["Season gross", money(s.gross), "sum of weekly grosses"],
    ["Attendance", num(s.attendance), "sum of the same weeks"],
    ["Average week", money(Math.round(s.gross / Math.max(s.weeks, 1))), "gross per week"],
    ["Avg capacity", pct(s.avgCap), "across reporting weeks"],
    ["Shows", num(s.shows), "with published weeks"],
    ["Opened", num(opened.length), "new productions"],
  ].map(([k, v, sub]) => `<div class="card"><div class="k">${cueI18n.t(k)}</div><div class="v">${v}</div><div class="s">${esc(cueI18n.t(sub))}</div></div>`).join("");

  const topRows = s.top.map((t) => `<tr><td><a href="show.html?id=${encodeURIComponent(t.id)}">${esc(t.title)}</a></td>
    <td class="num">${money(t.gross)}</td><td class="num">${num(t.weeks)}</td>
    <td class="num">${((t.gross / s.gross) * 100).toFixed(1)}%</td></tr>`).join("");
  const openedRows = opened.slice(0, 40).map((x) => `<tr><td><a href="show.html?id=${encodeURIComponent(x.id)}">${esc(x.title)}</a></td>
    <td>${esc(x.type || "")}</td><td>${esc(x.theatre || "")}</td><td>${x.opening ? date(x.opening) : "—"}</td>
    <td class="num">${x.gross ? money(x.gross) : '<span class="zero">—</span>'}</td></tr>`).join("");

  document.getElementById("body").innerHTML = `
    <div class="section-title"><h2>${cueI18n.t("Top productions that season")}</h2><span class="hint">${esc(cueI18n.t("by gross in {season}", { season: label }))}</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr><th>${cueI18n.t("Show")}</th><th class="num">${cueI18n.t("Season gross")}</th><th class="num">${cueI18n.t("Weeks")}</th><th class="num">${cueI18n.t("Share")}</th></tr></thead>
    <tbody>${topRows || `<tr><td colspan="4" class="empty">${cueI18n.t("No weekly records.")}</td></tr>`}</tbody></table></div>
    <div class="section-title"><h2>${esc(cueI18n.t("Opened in {season}", { season: label }))}</h2><span class="hint">${cueI18n.t("{count} productions", { count: num(opened.length) })}${opened.length > 40 ? " · " + cueI18n.t("first 40 shown") : ""}</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr><th>${cueI18n.t("Show")}</th><th>${cueI18n.t("Type")}</th><th>${cueI18n.t("Theatre")}</th><th>${cueI18n.t("Opened")}</th><th class="num">${cueI18n.t("Lifetime gross")}</th></tr></thead>
    <tbody>${openedRows || `<tr><td colspan="5" class="empty">${cueI18n.t("No productions opened in this season.")}</td></tr>`}</tbody></table></div>`;

  document.getElementById("source").textContent = cueI18n.t("Sources: IBDB weekly box office and opening dates · captured {date}", { date: meta.captured });
}
boot().catch((e) => { document.getElementById("head").innerHTML = '<p class="empty">' + esc(cueI18n.t("Error: {error}", { error: e.message })) + "</p>"; });