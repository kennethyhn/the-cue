const { num, json } = cue;

const datasets = [
  { file: "shows.json", label: "Productions", description: "Production records, dates, theatres, creative credits and show details.", count: (meta) => num(meta.productions) + " productions" },
  { file: "withstats.json", label: "Productions with box office", description: "Production IDs with weekly box-office records.", count: (meta) => num(meta.withStats) + " productions" },
  { file: "seasons.json", label: "Box-office season summaries", description: "Season and year summaries, including top weeks." },
  { file: "people.json", label: "People", description: "People records and their linked production credits.", count: (meta) => num(meta.people) + " people" },
  { file: "index-people.json", label: "People search index", description: "Names and IDs used by the site's people search.", count: (meta) => num(meta.people) + " entries" },
  { file: "awards.json", label: "Awards", description: "Award categories, nominees, recipients and associated productions.", count: (meta) => num(meta.awards) + " awards" },
  { file: "theatres.json", label: "Theatres", description: "Theatre records and associated productions.", count: (meta) => num(meta.theatres) + " theatres" },
  { file: "theatre-detail.json", label: "Theatre details", description: "Detailed theatre records used on theatre pages." },
  { file: "cast.json", label: "Cast and production credits", description: "Cast and credited participants grouped by production." },
  { file: "roles.json", label: "Roles", description: "Role information grouped by production." },
  { file: "current.json", label: "Current productions", description: "Current-season production listings, including source links.", count: (meta) => num(meta.current) + " listings" },
  { file: "enrich.json", label: "Production details", description: "Additional production details used to enrich show pages." },
  { file: "title-index.json", label: "Title search index", description: "Title lookup index used by the site's search." },
  { file: "meta.json", label: "Database metadata", description: "Snapshot date, coverage and database-wide totals." },
];

function renderDataset(item, meta) {
  const count = item.count ? `<span class="count">${item.count(meta)}</span>` : "";
  return `<article class="data-row">
    <div><h3>${item.label}</h3><p>${item.description}</p>${count}</div>
    <a class="btn" href="data/${item.file}" download="${item.file}">Download JSON</a>
  </article>`;
}

async function boot() {
  const [meta, weeklyIds] = await Promise.all([json("data/meta.json"), json("data/withstats.json")]);
  document.getElementById("top").innerHTML = cue.header("data", "Open access");
  document.getElementById("captured").textContent = "Snapshot: " + meta.captured;
  document.getElementById("summary").innerHTML = [
    ["Productions", num(meta.productions)],
    ["People", num(meta.people)],
    ["Weekly records", num(meta.weeklyRecords)],
    ["Awards", num(meta.awards)],
    ["Theatres", num(meta.theatres)],
  ].map(([label, value]) => `<div class="card"><div class="k">${label}</div><div class="v">${value}</div></div>`).join("");
  document.getElementById("datasets").innerHTML = datasets.map((item) => renderDataset(item, meta)).join("");
  document.getElementById("weeklyCount").textContent = num(weeklyIds.length) + " files";
  document.getElementById("weeklyFiles").innerHTML = weeklyIds.map((id) => {
    const safeId = encodeURIComponent(id);
    return `<article class="data-row"><div><h3>Production ${cue.esc(id)}</h3></div>
      <a class="btn" href="data/shows/${safeId}.json" download="${safeId}.json">Download JSON</a></article>`;
  }).join("");
  document.getElementById("sourceDates").textContent = meta.currentStatsThrough
    ? "The original database snapshot is dated " + meta.captured + ". Current-production statistics were updated " + meta.currentStatsCaptured + " through " + meta.currentStatsThrough + "; other records may be older. For authoritative information, consult the original sources."
    : "This snapshot is dated " + meta.captured + ". For authoritative or updated information, please consult the original sources.";
  document.getElementById("foot").textContent = "The Cue · data captured " + meta.captured + " · browse or download the database for free";
}

boot().catch((e) => {
  document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">Could not load data: ' + cue.esc(e.message) + "</p>");
});
