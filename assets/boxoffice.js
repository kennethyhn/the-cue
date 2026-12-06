// Box office hub: 2026 season-to-date, all seasons, decades, record weeks
const { money, short, num, esc, date, pct, json } = cue;

async function boot() {
  const [meta, data] = await Promise.all([json("data/meta.json"), json("data/seasons.json")]);
  document.getElementById("top").innerHTML = cue.header("boxoffice", "Data captured " + meta.captured);
  document.title = cueI18n.t("Box office") + " — The Cue";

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
      <span class="kicker">${cueI18n.t("Broadway box office")}</span>
      <h1>${cueI18n.t("{gross} in 2026, across {weeks} reported weeks.", { gross: short(y.gross), weeks: num(y.weeks) })}</h1>
      <p>${esc(cueI18n.t("Weekly grosses in The Cue, grouped into {count} seasons from {first} to {last}. {gross} in reported gross across the dataset.", { count: seasons.length, first: seasons[0].label, last: seasons[seasons.length - 1].label, gross: money(allTime) }))}</p>
      ${meta.currentStatsThrough ? `<p class="data-note" style="margin-top:10px">${esc(cueI18n.t("Current-production statistics updated through {through}; many other records retain the {snapshot} snapshot. Totals may be incomplete.", { through: date(meta.currentStatsThrough), snapshot: meta.captured }))}</p>` : ""}
      <div class="badges" style="margin-top:18px">
        <a class="badge" href="season.html">${cueI18n.t("{count} seasons", { count: seasons.length })}</a>
        <span class="badge">${cueI18n.t("{count} weekly records", { count: num(meta.weeklyRecords) })}</span>
        <span class="badge">${cueI18n.t("{count} calendar years", { count: new Set(seasons.map((x) => x.label.slice(0, 4))).size })}</span>
      </div>
    </div>
    <div class="bo-card">
      <div class="lab">${cueI18n.t("Season to date · 2026")}</div>
      <div class="big">${short(y.gross)}</div>
      <div class="sub">${money(y.gross)} · ${date(y.first)} → ${date(y.last)}</div>
      <div class="bo-grid">
        <div><span>${cueI18n.t("Attendance")}</span><b>${num(y.attendance)}</b></div>
        <div><span>${cueI18n.t("Shows reporting")}</span><b>${num(y.shows)}</b></div>
        <div><span>${cueI18n.t("Weekly records")}</span><b>${num(y.weeks)}</b></div>
      </div>
    </div>`;

  document.getElementById("cards").innerHTML = [
    ["All-time reported gross", short(allTime), "sum of every weekly gross"],
    ["Attendance", num(meta.totalAttendance), "sum of the same weeks"],
    ["Best season", esc(seasons.slice().sort((a, b) => b.gross - a.gross)[0].label), "by reported gross"],
    ["Average week", money(Math.round(allTime / Math.max(meta.weeklyRecords, 1))), "across the dataset"],
    ["Productions", num(meta.withStats), "with published weeks"],
  ].map(([k, v, sub]) => `<div class="card"><div class="k">${cueI18n.t(k)}</div><div class="v">${v}</div><div class="s">${esc(cueI18n.t(sub))}</div></div>`).join("");

  const rows = seasons.slice().reverse().map((x) => `<div class="season-row">
      <a class="lab" href="season.html?season=${encodeURIComponent(x.label)}">${esc(x.label)}</a>
      <div class="bar"><i style="width:${Math.max(2, Math.round((x.gross / maxSeason) * 100))}%"></i></div>
      <div class="g">${money(x.gross)}</div>
      <div class="a">${cueI18n.t("{capacity} capacity", { capacity: x.avgCap === null ? "—" : pct(x.avgCap) })}</div>
      <div class="a">${cueI18n.t("{count} weeks", { count: num(x.weeks) })}</div>
    </div>`).join("");

  const decades = data.decades.map((d) => `<tr><td>${esc(d.decade)}</td><td class="num">${num(d.seasons)}</td>
    <td class="num">${num(d.weeks)}</td><td class="num">${money(d.gross)}</td>
    <td class="num">${money(Math.round(d.gross / Math.max(d.weeks, 1)))}</td></tr>`).join("");

  const weeks = data.topWeeks.slice(0, 40).map((w, i) => `<tr><td class="num">${i + 1}</td>
    <td><a href="show.html?id=${encodeURIComponent(w.id)}">${esc(w.title)}</a></td>
    <td>${date(w.week)}</td><td class="num">${money(w.gross)}</td>
    <td class="num">${num(w.attendance)}</td><td class="num">${w.capacity === null ? "—" : pct(w.capacity)}</td></tr>`).join("");

  document.getElementById("body").innerHTML = `
    <div class="section-title"><h2>${cueI18n.t("Top 10 shows in 2026")}</h2>
      <span class="hint">${cueI18n.t("calendar-year gross · {weeks} weeks · {shows} shows reporting", { weeks: num(y26.weeks), shows: num(y26.shows) })}</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr>
      <th class="num">#</th><th>${cueI18n.t("Show")}</th><th>${cueI18n.t("Share of 2026")}</th><th class="num">${cueI18n.t("2026 gross")}</th>
      <th class="num">${cueI18n.t("Share %")}</th><th class="num">${cueI18n.t("Weeks")}</th><th class="num">${cueI18n.t("Attendance")}</th><th class="num">${cueI18n.t("Avg capacity")}</th></tr></thead>
      <tbody>${leaderRows || `<tr><td colspan="8" class="empty">${cueI18n.t("No weekly records for 2026.")}</td></tr>`}</tbody>
      <tfoot><tr><td colspan="2">${cueI18n.t("Top 10 combined")}</td><td></td>
        <td class="num">${money(top10.reduce((n, x) => n + x.gross, 0))}</td>
        <td class="num">${y26.gross ? ((top10.reduce((n, x) => n + x.gross, 0) / y26.gross) * 100).toFixed(1) + "%" : "—"}</td>
        <td colspan="3"></td></tr></tfoot></table></div>
    <div class="section-title"><h2>${cueI18n.t("Gross by season")}</h2><span class="hint">${cueI18n.t("click a season for its record")}</span></div>
    ${rows}
    <div class="section-title"><h2>${cueI18n.t("By decade")}</h2><span class="hint">${cueI18n.t("reported gross and average week")}</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr><th>${cueI18n.t("Decade")}</th><th class="num">${cueI18n.t("Seasons")}</th><th class="num">${cueI18n.t("Weeks")}</th><th class="num">${cueI18n.t("Gross")}</th><th class="num">${cueI18n.t("Average week")}</th></tr></thead><tbody>${decades}</tbody></table></div>
    <div class="section-title"><h2>${cueI18n.t("Record weeks")}</h2><span class="hint">${cueI18n.t("the 40 highest single-week grosses in the dataset")}</span></div>
    <div class="table-wrap"><table class="detail"><thead><tr><th class="num">#</th><th>${cueI18n.t("Show")}</th><th>${cueI18n.t("Week ending")}</th><th class="num">${cueI18n.t("Gross")}</th><th class="num">${cueI18n.t("Attendance")}</th><th class="num">${cueI18n.t("Capacity")}</th></tr></thead><tbody>${weeks}</tbody></table></div>`;

  document.getElementById("source").textContent = cueI18n.t("Source: IBDB weekly box office (grosses courtesy of The Broadway League) · {count} weekly records · captured {date}", { count: num(meta.weeklyRecords), date: meta.captured });
}
boot().catch((e) => { document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">' + esc(cueI18n.t("Error: {error}", { error: e.message })) + "</p>"); });