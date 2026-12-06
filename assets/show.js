// Show page: ?id=<productionId>  — record + statistics (Playbill synopsis, current cast, season totals)
const { money, short, num, esc, date, pct, json } = cue;

function sparkline(rows) {
  if (!rows.length) return "";
  const vals = rows.map((r) => r.g || 0);
  const max = Math.max(...vals, 1);
  const w = 1000, h = 74, step = w / Math.max(vals.length - 1, 1);
  const pts = vals.map((v, i) => (i * step).toFixed(1) + "," + (h - (v / max) * (h - 8) - 3).toFixed(1)).join(" ");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <polyline fill="none" stroke="#17364f" stroke-width="2" points="${pts}"/>
    <polyline fill="rgba(23,54,79,.10)" stroke="none" points="0,${h} ${pts} ${w},${h}"/></svg>`;
}

/* ---------- season grouping for the weekly table ---------- */
function groupBySeason(weekly) {
  const out = [];
  let cur = null;
  for (const w of weekly) {
    const s = w.s || "unlabelled";
    if (!cur || cur.season !== s) { cur = { season: s, rows: [], gross: 0, att: 0, caps: [] }; out.push(cur); }
    cur.rows.push(w);
    cur.gross += w.g || 0;
    cur.att += w.a || 0;
    if (typeof w.c === "number") cur.caps.push(w.c);
  }
  out.forEach((g) => { g.avgCap = g.caps.length ? g.caps.reduce((a, b) => a + b, 0) / g.caps.length : null; });
  return out;
}

function seasonTable(g) {
  const rows = g.rows.map((w) => `<tr>
    <td>${date(w.w)}</td>
    <td class="num">${money(w.g)}</td>
    <td class="num">${w.p === null || w.p === undefined ? "—" : pct(w.p)}</td>
    <td class="num">${num(w.a)}</td>
    <td class="num">${w.c === null || w.c === undefined ? "—" : pct(w.c)}</td>
    <td class="num">${num(w.pv)}</td>
    <td class="num">${num(w.pf)}</td></tr>`).join("");
  return `<div class="season-body"><table class="detail"><thead><tr><th>Week ending</th><th class="num">Gross</th>
    <th class="num">Gross pot. %</th><th class="num">Attendance</th><th class="num">Capacity %</th>
    <th class="num">Previews</th><th class="num">Performances</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>Season total</td><td class="num">${money(g.gross)}</td><td></td><td class="num">${num(g.att)}</td>
    <td class="num">${g.avgCap === null ? "—" : pct(g.avgCap)}</td><td colspan="2">avg capacity</td></tr></tfoot></table></div>`;
}

function seasonBlock(g, open) {
  return `<details class="season"${open ? " open" : ""}>
    <summary>
      <span class="se">${esc(g.season)}</span>
      <span class="wk">${g.rows.length} week${g.rows.length === 1 ? "" : "s"} · ${date(g.rows[0].w)} → ${date(g.rows[g.rows.length - 1].w)}</span>
      <span class="g">${money(g.gross)}</span>
      <span class="a">${num(g.att)} admissions</span>
      <span class="chev">▸</span>
    </summary>
    ${seasonTable(g)}
  </details>`;
}

/* ---------- cast ---------- */
const ip = (w) => w ? w.split(/\s+/).map((x) => x[0] || "").join("") : "?";
const normName = (s) => String(s || "").toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

function photoIndex(cards) {
  const byFull = new Map(), bySurname = new Map(), byLast = new Map();
  for (const c of cards) {
    const n = normName(c.name);
    if (!n) continue;
    byFull.set(n, c);
    const parts = n.split(" ");
    const key = parts[0][0] + "|" + parts[parts.length - 1];
    if (!bySurname.has(key)) bySurname.set(key, c);
    const last = parts[parts.length - 1];
    byLast.set(last, byLast.has(last) ? null : c); // null = ambiguous surname
  }
  return { byFull, bySurname, byLast };
}

function castCard(member, idx, personIds) {
  const n = normName(member.name);
  const parts = n.split(" ");
  const hit = idx.byFull.get(n) || idx.bySurname.get((parts[0] || "")[0] + "|" + parts[parts.length - 1]) || idx.byLast.get(parts[parts.length - 1]);
  const pid = personIds.get(n);
  const name = pid
    ? `<a href="person.html?id=${encodeURIComponent(pid)}">${esc(member.name)}</a>`
    : esc(member.name);
  const img = hit && hit.img
    ? `<div class="ph" style="background-image:url('${esc(hit.img)}')" role="img" aria-label="${esc(member.name)}"></div>`
    : `<div class="ph"><span class="ini">${esc(ip(member.name))}</span></div>`;
  return `<div class="cast-card">${img}
    <div class="nm">${name}</div>
    <div class="rl">${esc(member.role || "—")}</div></div>`;
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("shows", "Data captured " + meta.captured);
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { document.getElementById("head").innerHTML = '<p class="empty">No production id given.</p>'; return; }

  let theatreIds = new Map();
  try {
    const tl = await json("data/theatres.json");
    for (const t of tl) theatreIds.set(normName(t.name), t.id);
  } catch (e) { theatreIds = new Map(); }
  let en = {};
  try { en = (await json("data/enrich.json"))[String(id)] || {}; } catch (e) { en = {}; }
  let rolesById = {};
  try { rolesById = await json("data/roles.json"); } catch (e) { rolesById = {}; }

  const withStats = await json("data/withstats.json");
  const hasStats = withStats.some((x) => String(x) === String(id));
  let d = null;
  if (hasStats) { try { d = await json("data/shows/" + id + ".json"); } catch (e) { d = null; } }

  if (!d) {
    const c = await json("data/cast.json");
    const rec = c[id];
    if (!rec) { document.getElementById("head").innerHTML = '<p class="empty">Production ' + esc(id) + " not found.</p>"; return; }
    const cast = rec.pe || [];
    document.title = rec.t + " — The Cue";
    document.getElementById("head").innerHTML = `
      <h1 class="show-title">${esc(rec.t)}</h1>
      <p class="show-sub">${esc(rec.ty || "Production")}${rec.th ? " · " + esc(rec.th) : ""}</p>
      <div class="badges">
        <span class="badge grey">No statistics section on IBDB</span>
        ${rec.o ? `<span class="badge">Opened ${date(rec.o)}</span>` : ""}
        ${rec.c ? `<span class="badge">Closed ${date(rec.c)}</span>` : ""}
      </div>`;
    document.getElementById("cards").innerHTML = [
      ["Performances", num(rec.pf), "IBDB profile total"],
      ["Previews", num(rec.pv), "IBDB profile total"],
      ["Theatre", esc(rec.th || "—"), ""],
      ["People", num(cast.length), "opening-night cast"],
    ].map(([k, v, s]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${esc(s)}</div></div>`).join("");
    document.getElementById("body").innerHTML = `
      ${aboutBlock(en, rec.t)}
      <div class="section-title"><h2>Opening-night cast</h2><span class="hint">${cast.length} people</span></div>
      ${cast.length ? `<div class="badges">${cast.map((p) => `<span class="badge">${esc(p.n)}${p.r ? ` <em style="opacity:.7">${esc(p.r)}</em>` : ""}</span>`).join("")}</div>` : '<p class="empty">IBDB lists no cast for this production.</p>'}
      ${theatreBlock(en, null, theatreIds)}
      <p class="hint" style="margin-top:16px">IBDB publishes no weekly box office for this production, so there is no gross or attendance to report.</p>`;
    document.getElementById("source").textContent = "Source: IBDB production record " + (rec.u || "") + " · captured " + meta.captured;
    return;
  }

  document.title = d.title + " — The Cue";
  let cur = null;
  try { const list = await json("data/current.json"); cur = list.find((x) => String(x.id) === String(d.id)); } catch (e) {}

  const gross = d.weekly.reduce((a, x) => a + (x.g || 0), 0);
  const att = d.weekly.reduce((a, x) => a + (x.a || 0), 0);
  const capRows = d.weekly.filter((x) => typeof x.c === "number");
  const avgCap = capRows.length ? capRows.reduce((a, x) => a + x.c, 0) / capRows.length : null;
  const seasons = groupBySeason(d.weekly);

  document.getElementById("head").innerHTML = `
    <div class="${cur && cur.logo ? "show-hero" : ""}">
      ${cur && cur.logo ? `<a href="#box-office" title="Jump to weekly statistics"><img class="art-lg" src="${esc(cur.logo)}" alt="${esc(d.title)} artwork"></a>` : ""}
      <div>
        <h1 class="show-title">${esc(d.title)}</h1>
        <p class="show-sub">${esc([d.kind, d.edition].filter(Boolean).join(" · ") || "Production")}${d.theatre.length ? " · " + esc(d.theatre.map((t) => t.name).join("; ")) : ""}</p>
        <div class="badges">
          ${d.opening ? `<span class="badge">Opened ${date(d.opening)}</span>` : ""}
          ${d.preview ? `<span class="badge">First preview ${date(d.preview)}</span>` : ""}
          ${d.closing ? `<span class="badge">${cur ? "Scheduled to close" : "Closed"} ${date(d.closing)}</span>` : ""}
          ${d.performances ? `<span class="badge">${num(d.performances)} performances</span>` : ""}
          <span class="badge gold">${num(d.weekly.length)} weeks of box office</span>
        </div>
        <div class="acts" style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
          ${cur ? `<a class="btn primary" href="#box-office">Weekly statistics</a>` : ""}
          ${cur && cur.tickets ? `<a class="btn" href="${esc(cur.tickets)}" target="_blank" rel="noopener">Buy tickets</a>` : ""}
          ${cur && cur.official ? `<a class="btn" href="${esc(cur.official)}" target="_blank" rel="noopener">Official website</a>` : ""}
          ${cur && cur.playbill ? `<a class="btn ghost" href="${esc(cur.playbill)}" target="_blank" rel="noopener">Playbill</a>` : ""}
        </div>
      </div>
    </div>`;

  const cast = currentCast(d.people, rolesById[String(d.id)] || []);
  const idx = photoIndex(en.cast || []);
  const photoFor = (name) => {
    const n = normName(name);
    const parts = n.split(" ");
    return idx.byFull.get(n) || idx.bySurname.get((parts[0] || "")[0] + "|" + parts[parts.length - 1]) || idx.byLast.get(parts[parts.length - 1]) || null;
  };
  const personIds = new Map();
  for (const p of d.people) {
    const m = String(p.url || "").match(/-(\d+)$/);
    if (m && p.name) personIds.set(normName(p.name), m[1]);
  }

  document.getElementById("cards").innerHTML = [
    ["Total gross", money(gross), "reported weekly"],
    ["Attendance", num(att), "sum of the same weeks"],
    ["Average week", money(Math.round(gross / Math.max(d.weekly.length, 1))), "gross per week"],
    ["Avg capacity", pct(avgCap), "of the house"],
    ["Seasons", num(seasons.length), "grouped below"],
    ["Current cast", num(cast.members.length), cast.characters + (cast.characters === 1 ? " character" : " characters")],
  ].map(([k, v, s]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${esc(s)}</div></div>`).join("");

  const awardRows = d.awards.map((a) => `<tr><td class="num">${a.y || "—"}</td><td>${esc(a.aw)}</td><td>${esc(a.cat)}</td>
    <td>${/winner/i.test(a.o || "") ? '<span class="badge gold">' : /nominee/i.test(a.o || "") ? '<span class="badge grey">' : "<span>"}${esc(a.o)}</span></td></tr>`).join("");
  const songRows = d.songs.map((s) => `<tr><td>${esc(s.act)}</td><td>${esc(s.song)}</td><td>${esc(s.by || "—")}</td></tr>`).join("");
  const peopleRows = d.people.map((p) => { const m = String(p.url || "").match(/-(\d+)$/); const who = p.name ? (m ? `<a href="person.html?id=${encodeURIComponent(m[1])}">${esc(p.name)}</a>` : esc(p.name)) : "(not attributed to one person)"; return `<tr><td>${esc(p.section)}</td><td>${who}</td><td>${esc(p.credit && p.credit !== p.name ? p.credit : "")}</td></tr>`; }).join("");

  document.getElementById("body").innerHTML = `
    ${aboutBlock(en, d.title)}
    <div class="section-title" id="cast">
      <h2>${esc(cast.label)}</h2>
      <span class="hint">${cast.members.length} performers · ${cast.characters} characters${(function () { const n = cast.members.filter((m) => { const h = photoFor(m.name); return h && h.img; }).length; return n ? " · " + n + " headshots via Playbill" : ""; })()}</span>
    </div>
    ${cast.members.length
      ? `<div class="cast-grid">${cast.members.map((m) => castCard(m, idx, personIds)).join("")}</div>`
      : '<p class="empty">IBDB does not list a current cast for this production.</p>'}

    <div class="section-title" id="box-office">
      <h2>Weekly box office</h2>
      <span class="hint">${num(d.weekly.length)} weeks · ${num(seasons.length)} seasons · ${date(d.weekly[0] && d.weekly[0].w)} → ${date(d.weekly[d.weekly.length - 1] && d.weekly[d.weekly.length - 1].w)}</span>
    </div>
    <p class="hint" style="margin:-4px 0 10px">Grouped by season. Open a season to see its individual weeks; the latest season is expanded by default.</p>
    ${sparkline(d.weekly)}
    ${seasons.slice().reverse().map((g, i) => seasonBlock(g, i === 0)).join("")}

    <div class="section-title"><h2>Awards</h2><span class="hint">${d.awards.length} entries</span></div>
    ${d.awards.length ? `<div class="table-wrap"><table class="detail"><thead><tr><th class="num">Year</th><th>Award</th><th>Category</th><th>Outcome</th></tr></thead><tbody>${awardRows}</tbody></table></div>` : '<p class="empty">No awards recorded.</p>'}
    <div class="section-title"><h2>Songs</h2><span class="hint">${d.songs.length} entries</span></div>
    ${d.songs.length ? `<div class="table-wrap"><table class="detail"><thead><tr><th>Act</th><th>Song</th><th>Sung by</th></tr></thead><tbody>${songRows}</tbody></table></div>` : '<p class="empty">No song list recorded.</p>'}
    <div class="section-title"><h2>All credits</h2><span class="hint">${d.people.length} rows — opening night, replacements, staff</span></div>
    ${d.people.length ? `<div class="table-wrap" style="max-height:520px"><table class="detail"><thead><tr><th>Section</th><th>Person</th><th>Credit / role</th></tr></thead><tbody>${peopleRows}</tbody></table></div>` : '<p class="empty">No people recorded.</p>'}
    ${theatreBlock(en, d.theatre, theatreIds)}`;

  document.getElementById("source").textContent = "Sources: IBDB production record " + (d.url || "") +
    (en.playbill ? " · Playbill " + en.playbill : "") + " · original snapshot " + meta.captured +
    (d.statsCaptured ? " · production statistics updated " + d.statsCaptured : "");
}

/* ---------- current cast (roles captured from IBDB's #CurrentCast block) ---------- */
function currentCast(people, roleRows) {
  if (roleRows && roleRows.length) {
    const roles = new Set();
    const members = roleRows.map((r) => {
      const role = String(r.role || "").trim();
      if (role && !/^\(not attributed/i.test(role)) roles.add(normName(role));
      return { name: r.name, role, dates: r.dates || "" };
    });
    return { members, characters: roles.size, label: "Current cast", dated: true };
  }
  const pick = (label) => people.filter((p) => (p.section || "") === label && p.name);
  let members = pick("Current cast");
  let label = "Current cast";
  if (!members.length) { members = pick("Opening night cast"); label = "Opening-night cast"; }
  const roles = new Set();
  members.forEach((m) => {
    const r = String(m.credit || "").trim();
    if (r && r !== m.name && !/^\(not attributed/i.test(r)) roles.add(normName(r));
  });
  return { members: members.map((m) => ({ name: m.name, role: "" })), characters: roles.size, label, dated: false };
}

/* ---------- synopsis / about ---------- */
function aboutBlock(en, title) {
  const pb = en.playbillSynopsis;
  const wiki = en.synopsis;
  const blurb = en.blurb;
  if (!pb && !wiki && !blurb) return "";
  return `<section class="about">
    <h2>About ${esc(title)}</h2>
    ${pb ? `<p class="blurb">${esc(pb)}</p>` : ""}
    ${!pb && blurb ? `<p class="blurb">${esc(blurb)}</p>` : ""}
    ${wiki ? `<p>${esc(wiki.text)}</p>` : ""}
    <span class="src">
      ${pb || blurb ? `Synopsis: <a href="${esc(en.playbill || "#")}" target="_blank" rel="noopener">Playbill</a> (quoted for reference)` : ""}
      ${wiki && (pb || blurb) ? " · " : ""}
      ${wiki && wiki.url ? `Background: <a href="${esc(wiki.url)}" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA)` : ""}
    </span>
  </section>`;
}

/* ---------- theatre ---------- */
function theatreBlock(en, theatres, theatreIds) {
  const t = en.theatre || null;
  const name = t && t.name ? t.name : (theatres && theatres[0] ? theatres[0].name : "");
  if (!name) return "";
  const tid = theatreIds && theatreIds.get(normName(name));
  const href = tid ? "theatre-record.html?id=" + encodeURIComponent(tid) : "theatre.html?q=" + encodeURIComponent(name);
  const runs = (theatres || []).map((x) => `${esc(x.name)}${x.start ? " · " + date(x.start) + " → " + (x.end ? date(x.end) : "open") : ""}`).join("<br>");
  const photo = t && t.photo
    ? `<a href="${href}" title="Theatre record"><img class="theatre-photo" src="${esc(t.photo)}" alt="${esc(name)}"></a>`
    : `<a href="${href}" title="Theatre record" class="theatre-photo" style="display:flex;align-items:center;justify-content:center;color:#a99c86;font-family:var(--serif)">${esc(name)}</a>`;
  return `<div class="section-title"><h2>Theatre</h2></div>
    <div class="theatre-block">
      <div>${photo}${t && t.credit ? `<div class="credit">Photo: ${esc(t.credit)}${t.licence ? " · " + esc(t.licence) : ""}${t.page ? ` · <a href="${esc(t.page)}" target="_blank" rel="noopener">source</a>` : ""}</div>` : ""}</div>
      <div>
        <h3><a href="${href}">${esc(name)}</a></h3>
        <p class="meta">${runs || "Run dates not recorded."}</p>
        <a class="btn ghost" href="${href}">Theatre record →</a>
      </div>
    </div>`;
}

boot().catch((e) => { document.getElementById("head").innerHTML = '<p class="empty">Error: ' + esc(e.message) + "</p>"; });