const { num, json } = cue;

const datasets = [
  { file: "shows.json", label: "Productions", description: "Production records, dates, theatres, creative credits and show details.", count: (meta) => cueI18n.t("{count} productions", { count: num(meta.productions) }) },
  { file: "withstats.json", label: "Productions with box office", description: "Production IDs with weekly box-office records.", count: (meta) => cueI18n.t("{count} productions", { count: num(meta.withStats) }) },
  { file: "seasons.json", label: "Box-office season summaries", description: "Season and year summaries, including top weeks." },
  { file: "people.json", label: "People", description: "People records and their linked production credits.", count: (meta) => cueI18n.t("{count} people", { count: num(meta.people) }) },
  { file: "index-people.json", label: "People search index", description: "Names and IDs used by the site's people search.", count: (meta) => cueI18n.t("{count} entries", { count: num(meta.people) }) },
  { file: "awards.json", label: "Awards", description: "Award categories, nominees, recipients and associated productions.", count: (meta) => cueI18n.t("{count} awards", { count: num(meta.awards) }) },
  { file: "theatres.json", label: "Theatres", description: "Theatre records and associated productions.", count: (meta) => cueI18n.t("{count} theatres", { count: num(meta.theatres) }) },
  { file: "theatre-detail.json", label: "Theatre details", description: "Detailed theatre records used on theatre pages." },
  { file: "cast.json", label: "Cast and production credits", description: "Cast and credited participants grouped by production." },
  { file: "roles.json", label: "Roles", description: "Role information grouped by production." },
  { file: "current.json", label: "Current productions", description: "Current-season production listings, including source links.", count: (meta) => cueI18n.t("{count} listings", { count: num(meta.current) }) },
  { file: "enrich.json", label: "Production details", description: "Additional production details used to enrich show pages." },
  { file: "title-index.json", label: "Title search index", description: "Title lookup index used by the site's search." },
  { file: "meta.json", label: "Database metadata", description: "Snapshot date, coverage and database-wide totals." },
];

function renderDataset(item, meta) {
  const count = item.count ? `<span class="count">${item.count(meta)}</span>` : "";
  return `<article class="data-row">
    <div><h3>${cueI18n.t(item.label)}</h3><p>${cueI18n.t(item.description)}</p>${count}</div>
    <a class="btn" href="data/${item.file}" download="${item.file}">${cueI18n.t("Download JSON")}</a>
  </article>`;
}

async function boot() {
  const [meta, weeklyIds] = await Promise.all([json("data/meta.json"), json("data/withstats.json")]);
  document.getElementById("top").innerHTML = cue.header("data", "Open access");
  document.getElementById("captured").textContent = cueI18n.t("Snapshot: {date}", { date: meta.captured });
  document.getElementById("summary").innerHTML = [
    ["Productions", num(meta.productions)],
    ["People", num(meta.people)],
    ["Weekly records", num(meta.weeklyRecords)],
    ["Awards", num(meta.awards)],
    ["Theatres", num(meta.theatres)],
  ].map(([label, value]) => `<div class="card"><div class="k">${cueI18n.t(label)}</div><div class="v">${value}</div></div>`).join("");
  document.getElementById("datasets").innerHTML = datasets.map((item) => renderDataset(item, meta)).join("");
  document.getElementById("weeklyCount").textContent = cueI18n.t("{count} files", { count: num(weeklyIds.length) });
  document.getElementById("weeklyFiles").innerHTML = weeklyIds.map((id) => {
    const safeId = encodeURIComponent(id);
    return `<article class="data-row"><div><h3>${cue.esc(cueI18n.t("Production {id}", { id }))}</h3></div>
      <a class="btn" href="data/shows/${safeId}.json" download="${safeId}.json">${cueI18n.t("Download JSON")}</a></article>`;
  }).join("");
  document.getElementById("sourceDates").textContent = meta.currentStatsThrough
    ? cueI18n.t("The original database snapshot is dated {snapshot}. Current-production statistics were updated {captured} through {through}; other records may be older. For authoritative information, consult the original sources.", { snapshot: meta.captured, captured: meta.currentStatsCaptured, through: meta.currentStatsThrough })
    : cueI18n.t("This snapshot is dated {snapshot}. For authoritative or updated information, please consult the original sources.", { snapshot: meta.captured });
  document.getElementById("foot").textContent = cueI18n.t("The Cue · data captured {date} · browse or download the database for free", { date: meta.captured });
}

boot().catch((e) => {
  document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">' + cue.esc(cueI18n.t("Could not load data: {error}", { error: e.message })) + "</p>");
});
