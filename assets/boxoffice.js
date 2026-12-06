// Box office hub: 2026 season-to-date, all seasons, decades, record weeks
const { money, short, num, esc, date, pct, json } = cue;

async function boot() {
  const [meta, data] = await Promise.all([json("data/meta.json"), json("data/seasons.json")]);
  document.getElementById("top").innerHTML = cue.header("boxoffice", "Data captured " + meta.captured);
  document.title = "Box office — The Cue";

  const y = meta.year2026;
  const seasons = data.seasons;
  const maxSeason = Math.max(...seasons.map((x) => x.gross));
  const allTime = seasons.reduce((a, x) => a + x.gross, 0);

  /* ---------- 2026 leaderboard ---------- */
  const y26 = data.year2026 || { top: [], gross: 0, shows: 0, weeks: 0 };
  const top10 = (y26.top || []).slice(0, 10);
  const maxY = top10.length ? top10[0].gross : 1;
  const leaderRows = top10.map((s2, i) => `<tr>
      <td class="num">${i + 1}</td>
      <td><a href="show.html?id=${encodeURIComponent(s2.id)}">${esc(s2.title)}</a>
        <div style="font-size:11.5px;color:var(--muted)">${esc(s2.theatre || "")}</div></td>
      <td style="min-width:120px"><div class="bar"><i style="display:block;height:100%;border-radius:5px;width:${Math.max(3, Math.round((s2.gross / maxY) * 100))}%;background:linear-gradient(90deg,var(--navy),var(--navy-2))"></i></div></td>
      <td class="num">${money(s2.gross)}</td>
      <td class="num">${y26.gross ? ((s2.gross / y26.gross) * 100).toFixed(1) + "%" : "—"}</td>
      <td class="num">${num(s2.weeks)}</td>
      <td class="num">${num(s2.attendance)}</td>
      <td class="num">${s2.avgCap === null || s2.avgCap === undefined ? "—" : pct(s2.avgCap)}</td>
    </tr>`).join("");

  document.getElementById("hero").innerHTML = `
    <div>
      <span class="kicker">Broadway box office</span>
      <h1>${short(y.gross)} in 2026, across ${num(y.weeks)} reported weeks.</h1>
      <p>Weekly grosses in The Cue, grouped into ${seasons.length} seasons from ${esc(seasons[0].label)} to ${esc(seasons[seasons.length - 1].label)}. ${money(allTime)} in reported gross across the dataset.</p>
      ${meta.currentStatsThrough ? `<p class="data-note" style="margin-top:10px">Current-production statistics updated through ${date(meta.currentStatsThrough)}; many other records retain the ${esc(meta.captured)} snapshot. Totals may be incomplete.</p>` : ""}
      <div class="badges" style="margin-top:18px">
        <a class="badge" href="season.html">${seasons.length} seasons</a>
        <span class="badge">${num(meta.weeklyRecords)} weekly records</span>
        <span class="badge">${new Set(seasons.map((x) => x.label.slice(0, 4))).size} calendar years</span>
      </div>
    </div>
    <div class="bo-card">
      <div class="lab">Season to date · 2026</div>
      <div class="big">${short(y.gross)}</div>
      <div class="sub">${money(y.gross)} · ${date(y.first)} → ${date(y.last)}</div>
      <div class="bo-grid">
        <div><span>Attendance</span><b>${num(y.attendance)}</b></div>
        <div><span>Shows reporting</span><b>${num(y.shows)}</b></div>
        <div><span>Weekly records</span><b>${num(y.weeks)}</b></div>
      </div>
    </div>`;

  document.getElementById("cards").innerHTML = [
    ["All-time reported gross", short(allTime), "sum of every weekly gross"],
    ["Attendance", num(meta.totalAttendance), "sum of the same weeks"],
    ["Best season", esc(seasons.slice().sort((a, b) => b.gross - a.gross)[0].label), "by reported gross"],
    ["Average week", money(Math.round(allTime / Math.max(meta.weeklyRecords, 1))), "across the dataset"],
    ["Productions", num(meta.withStats), "with published weeks"],
  ].map(([k, v, sub]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${esc(sub)}</div></div>`).join("");

  const rows = seasons.slice().reverse().map((x) => `<div class="season-row">
      <a class="lab" href="season.html?season=${encodeURIComponent(x.label)}">${esc(x.label)}</a>
      <div class="bar"><i style="width:${Math.max(2, Math.round((x.gross / maxSeason) * 100))}%"></i></div>
      <div class="g">${money(x.gross)}</div>
      <div class="a">${x.avgCap === null ? "—" : pct(x.avgCap)} capacity</div>
      <div class="a">${num(x.weeks)} weeks</div>
    </div>`).join("");

  const decades = data.decades.map((d) => `<tr><td>${esc(d.decade)}</td><td class="num">${num(d.seasons)}</td>
    <td class="num">${num(d.weeks)}</td><td class="num">${money(d.gross)}</td>
    <td class="num">${money(Math.round(d.gross / Math.max(d.weeks, 1)))}</td></tr>`).join("");

  const weeks = data.topWeeks.slice(0, 40).map((w, i) => `<tr><td class="num">${i + 1}</td>
    <td><a href="show.html?id=${encodeURIComponent(w.id)}">${esc(w.title)}</a></td>
    <td>${date(w.week)}</td><td class="num">${money(w.gross)}</td>
    <td class="num">${num(w.attendance)}</td><td class="num">${w.capacity === null ? "—" : pct(w.capacity)}</td></tr>`).join("");

  document.getElementById("body").innerHTML = `
    <div class="section-title"><h2>Top 10 shows in 2026</h2>
      <span class="hint">calendar-year gross · ${num(y26.weeks)} weeks · ${num(y26.shows)} shows reporting</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr>
      <th class="num">#</th><th>Show</th><th>Share of 2026</th><th class="num">2026 gross</th>
      <th class="num">Share %</th><th class="num">Weeks</th><th class="num">Attendance</th><th class="num">Avg capacity</th></tr></thead>
      <tbody>${leaderRows || '<tr><td colspan="8" class="empty">No weekly records for 2026.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="2">Top 10 combined</td><td></td>
        <td class="num">${money(top10.reduce((n, x) => n + x.gross, 0))}</td>
        <td class="num">${y26.gross ? ((top10.reduce((n, x) => n + x.gross, 0) / y26.gross) * 100).toFixed(1) + "%" : "—"}</td>
        <td colspan="3"></td></tr></tfoot></table></div>
    <div class="section-title"><h2>Gross by season</h2><span class="hint">click a season for its record</span></div>
    ${rows}
    <div class="section-title"><h2>By decade</h2><span class="hint">reported gross and average week</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr><th>Decade</th><th class="num">Seasons</th><th class="num">Weeks</th><th class="num">Gross</th><th class="num">Average week</th></tr></thead><tbody>${decades}</tbody></table></div>
    <div class="section-title"><h2>Record weeks</h2><span class="hint">the 40 highest single-week grosses in the dataset</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr><th class="num">#</th><th>Show</th><th>Week ending</th><th class="num">Gross</th><th class="num">Attendance</th><th class="num">Capacity</th></tr></thead><tbody>${weeks}</tbody></table></div>`;

  document.getElementById("source").textContent = "Source: IBDB weekly box office (grosses courtesy of The Broadway League) · " + num(meta.weeklyRecords) + " weekly records · captured " + meta.captured;
}
boot().catch((e) => { document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">Error: ' + esc(e.message) + "</p>"); });