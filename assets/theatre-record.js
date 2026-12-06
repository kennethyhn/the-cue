// Theatre record: ?id=<theatreId> or ?name=<theatre name>
const { money, short, num, esc, date, pct, json } = cue;

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function seasonsBetween(start, end) {
  if (!start) return null;
  const a = Number(start.slice(0, 4));
  const b = end ? Number(end.slice(0, 4)) : 2026;
  return Math.max(1, b - a + 1);
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("theatre", "Data captured " + meta.captured);

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const name = params.get("name") || params.get("q");

  const list = await json("data/theatres.json");
  let theatre = null;
  if (id) theatre = list.find((t) => String(t.id) === String(id)) || null;
  else if (name) theatre = list.find((t) => norm(t.name) === norm(name)) || list.find((t) => norm(t.name).includes(norm(name))) || null;
  if (!theatre) {
    document.getElementById("head").innerHTML = `<p class="empty">${cueI18n.t("Theatre not found.")} ${cueI18n.t("Try")} <a href="theatre.html">${cueI18n.t("browsing all theatres")}</a>.</p>`;
    return;
  }

  let detail = null;
  try { const all = await json("data/theatre-detail.json"); detail = all[String(theatre.id)] || null; } catch (e) { detail = null; }

  const runs = (detail && detail.runs && detail.runs.length ? detail.runs : (theatre.runs || []));
  const seats = (detail && detail.seats) || theatre.seats || null;
  const built = (detail && detail.built) || theatre.built || null;
  const address = (detail && detail.address) || theatre.address || "";
  const description = (detail && detail.description) || theatre.desc || "";
  const photo = (detail && detail.photo) || theatre.photo || null;
  const credit = (detail && detail.photoCredit) || "";
  const page = (detail && detail.photoPage) || "";

  document.title = theatre.name + " — The Cue";

  const currentRun = runs.find((r) => r.ongoing) || null;
  const opened = runs.filter((r) => r.start).map((r) => r.start).sort()[0] || null;
  const firstYear = built || (opened ? Number(opened.slice(0, 4)) : null);

  document.getElementById("head").innerHTML = `
    <div class="show-hero">
      ${photo ? `<img class="art-lg" src="${esc(photo)}" alt="${esc(theatre.name)}">` : `<div class="art-lg" style="display:flex;align-items:center;justify-content:center;color:#a99c86;font-family:var(--serif);font-size:22px;aspect-ratio:4/3">${esc(theatre.name)}</div>`}
      <div>
        <h1 class="show-title">${esc(theatre.name)}</h1>
        <p class="show-sub">${esc(address || cueI18n.t("Broadway, New York"))}</p>
        <div class="badges">
          ${seats ? `<span class="badge gold">${cueI18n.t("{count} seats", { count: num(seats) })}</span>` : ""}
          ${built ? `<span class="badge">${esc(cueI18n.t("Built {year}", { year: built }))}</span>` : ""}
          <span class="badge">${cueI18n.t("{count} productions", { count: num(theatre.shows || runs.length) })}</span>
          ${theatre.weeks ? `<span class="badge">${cueI18n.t("{count} reported weeks", { count: num(theatre.weeks) })}</span>` : ""}
          ${currentRun ? `<span class="badge gold">${esc(cueI18n.t("Now: {title}", { title: currentRun.title }))}</span>` : ""}
        </div>
        ${detail && detail.ibdbUrl ? `<p class="hint" style="margin-top:14px"><a href="${esc(detail.ibdbUrl)}" target="_blank" rel="noopener">${cueI18n.t("Theatre record on IBDB →")}</a></p>` : ""}
      </div>
    </div>`;

  document.getElementById("cards").innerHTML = [
    ["Seats", seats ? num(seats) : "—", "approximate capacity"],
    ["Year built", built ? String(built) : "—", firstYear ? cueI18n.t("{count} years old", { count: num(2026 - firstYear) }) : cueI18n.t("year not recorded")],
    ["Productions", num(theatre.shows || runs.length), "runs recorded here"],
    ["Reported gross", theatre.gross ? short(theatre.gross) : "—", "sum of weekly grosses"],
    ["Weeks reported", theatre.weeks ? num(theatre.weeks) : "—", "weekly box-office records"],
    ["Address", address ? esc(address.split(",")[0]) : "—", address ? esc(address.split(",").slice(1).join(",").trim()) : ""],
  ].map(([k, v, s2], index) => `<div class="card"><div class="k">${cueI18n.t(k)}</div><div class="v">${v}</div><div class="s">${esc(index === 5 ? s2 : cueI18n.t(s2))}</div></div>`).join("");

  document.getElementById("about").innerHTML = description
    ? `<section class="about"><h2>${cueI18n.t("About the theatre")}</h2><p>${esc(description)}</p>
       <span class="src">${cueI18n.t("Description:")} <a href="${esc((detail && detail.ibdbUrl) || "https://www.ibdb.com")}" target="_blank" rel="noopener">IBDB</a>
       ${credit ? ` · ${cueI18n.t("Photograph:")} ${esc(credit)}${page ? ` · <a href="${esc(page)}" target="_blank" rel="noopener">${cueI18n.t("source")}</a>` : ""}` : ""}</span></section>`
    : (credit ? `<p class="hint">${cueI18n.t("Photograph:")} ${esc(credit)}${page ? ` · <a href="${esc(page)}" target="_blank" rel="noopener">${cueI18n.t("source")}</a>` : ""}</p>` : "");

  /* ---------- run list ---------- */
  const sorted = runs.slice().sort((a, b) => String(b.start || "").localeCompare(String(a.start || "")));
  const withDates = sorted.filter((r) => r.start);
  const undated = sorted.length - withDates.length;

  const row = (r) => {
    const span = seasonsBetween(r.start, r.end || (r.ongoing ? "2026-12-31" : null));
    return `<tr>
      <td><a href="show.html?id=${encodeURIComponent(r.pid)}">${esc(r.title)}</a></td>
      <td class="num">${r.start ? date(r.start) : '<span class="zero">—</span>'}</td>
      <td class="num">${r.ongoing ? `<span class="badge gold">${cueI18n.t("Present")}</span>` : (r.end ? date(r.end) : '<span class="zero">—</span>')}</td>
      <td class="num">${span ? num(span) : "—"}</td>
      <td class="num"><a class="btn ghost" href="show.html?id=${encodeURIComponent(r.pid)}#box-office">${cueI18n.t("Statistics")}</a></td>
    </tr>`;
  };

  const byYear = new Map();
  for (const r of withDates) {
    const y = r.start.slice(0, 4);
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(r);
  }
  const years = [...byYear.keys()].sort().reverse();

  document.getElementById("body").innerHTML = `
    <div class="section-title" id="runs">
      <h2>${cueI18n.t("Productions at this theatre")}</h2>
      <span class="hint">${cueI18n.t("{count} runs", { count: num(runs.length) })}${undated ? " · " + cueI18n.t("{count} without dates", { count: num(undated) }) : ""} · ${cueI18n.t("newest first")}</span>
    </div>
    <p class="hint" style="margin:-4px 0 12px">${cueI18n.t("Click a title for the production record;")} <strong>${cueI18n.t("Statistics")}</strong> ${cueI18n.t("jumps straight to its weekly box office.")}</p>
    <div class="table-wrap"><table class="detail"><thead><tr>
      <th>${cueI18n.t("Show")}</th><th class="num">${cueI18n.t("Opening")}</th><th class="num">${cueI18n.t("Closing")}</th><th class="num">${cueI18n.t("Years")}</th><th class="num"></th>
    </tr></thead><tbody>
      ${withDates.length ? withDates.map(row).join("") : `<tr><td colspan="5" class="empty">${cueI18n.t("No dated runs recorded.")}</td></tr>`}
    </tbody></table></div>
    ${undated ? `<details class="season" style="margin-top:14px"><summary><span class="se">${cueI18n.t("Undated runs")}</span>
      <span class="wk">${cueI18n.t("{count} productions without opening dates", { count: num(undated) })}</span><span class="g"></span><span class="a"></span><span class="chev">▸</span></summary>
      <div class="season-body"><table class="detail"><tbody>
      ${sorted.filter((r) => !r.start).map((r) => `<tr><td><a href="show.html?id=${encodeURIComponent(r.pid)}">${esc(r.title)}</a></td><td class="num"><a class="btn ghost" href="show.html?id=${encodeURIComponent(r.pid)}#box-office">${cueI18n.t("Statistics")}</a></td></tr>`).join("")}
      </tbody></table></div></details>` : ""}
    ${years.length ? `<div class="section-title"><h2>${cueI18n.t("Timeline")}</h2><span class="hint">${cueI18n.t("{count} opening years", { count: years.length })}</span></div>
      <div class="badges">${years.map((y) => `<a class="badge" href="#runs">${y} <em style="opacity:.6">${byYear.get(y).length}</em></a>`).join("")}</div>` : ""}`;

  document.getElementById("source").textContent = cueI18n.t("Sources: IBDB theatre record and run list · weekly box office from IBDB · captured {date}", { date: meta.captured });
}
boot().catch((e) => { document.getElementById("head").innerHTML = '<p class="empty">' + esc(cueI18n.t("Error: {error}", { error: e.message })) + "</p>"; });