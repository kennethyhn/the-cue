// Shows index: search, filters, sort, pagination over all 13,747 productions.
const { money, num, esc, date, json } = cue;
const PAGE_SIZE = 100;
let ALL = [], VIEW = [], page = 0;

function apply() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const f = document.getElementById("statsFilter").value;
  const t = document.getElementById("typeFilter").value;
  const sort = document.getElementById("sortBy").value;
  VIEW = ALL.filter((s) => {
    if (f === "stats" && !s.weeks) return false;
    if (f === "nostats" && s.weeks) return false;
    if (t !== "all" && s.type !== t) return false;
    if (!q) return true;
    return (s.title + " " + (s.theatre || "") + " " + s.id).toLowerCase().includes(q);
  });
  const cmp = {
    gross: (a, b) => (b.gross || 0) - (a.gross || 0) || a.title.localeCompare(b.title),
    weeks: (a, b) => (b.weeks || 0) - (a.weeks || 0) || a.title.localeCompare(b.title),
    opening: (a, b) => (b.opening || "").localeCompare(a.opening || "") || a.title.localeCompare(b.title),
    oldest: (a, b) => (a.opening || "9999").localeCompare(b.opening || "9999") || a.title.localeCompare(b.title),
    title: (a, b) => a.title.localeCompare(b.title),
  }[sort];
  VIEW.sort(cmp);
  page = 0;
  render();
}

function render() {
  const start = page * PAGE_SIZE;
  document.querySelector("#grid tbody").innerHTML = VIEW.slice(start, start + PAGE_SIZE).map((s) => `<tr>
    <td class="col-show"><a href="show.html?id=${s.id}">${esc(s.title)}</a></td>
    <td>${esc(s.type || "—")}</td>
    <td>${esc(s.theatre || "—")}</td>
    <td class="num">${date(s.opening)}</td>
    <td class="num">${s.weeks ? num(s.weeks) : '<span class="zero">—</span>'}</td>
    <td class="num">${s.gross ? money(s.gross) : '<span class="zero">—</span>'}</td>
    <td class="num">${s.awards ? num(s.awards) : '<span class="zero">—</span>'}</td>
    <td class="num">${s.songs ? num(s.songs) : '<span class="zero">—</span>'}</td>
    <td class="num">${s.people ? num(s.people) : '<span class="zero">—</span>'}</td>
  </tr>`).join("");
  const pages = Math.max(1, Math.ceil(VIEW.length / PAGE_SIZE));
  document.getElementById("pageInfo").textContent = cueI18n.t("Page {page} of {pages} · {count} {item}", { page: page + 1, pages, count: num(VIEW.length), item: cueI18n.t("productions") });
  document.getElementById("prev").disabled = page === 0;
  document.getElementById("next").disabled = page >= pages - 1;
}

async function boot() {
  const meta = await json("data/meta.json");
  ALL = await json("data/shows.json");
  document.getElementById("top").innerHTML = cue.header("shows", "Data captured " + meta.captured);
  document.getElementById("sub").textContent = cueI18n.t("{count} productions · {stats} with weekly box office", { count: num(meta.productions), stats: num(meta.withStats) });
  document.getElementById("foot").textContent = cueI18n.t("The Cue · weekly box office courtesy of The Broadway League · captured {date}", { date: meta.captured });

  const types = [...new Set(ALL.map((s) => s.type).filter(Boolean))].sort();
  const sel = document.getElementById("typeFilter");
  types.forEach((t) => { const o = document.createElement("option"); o.value = t; o.textContent = t; sel.appendChild(o); });

  ["q", "statsFilter", "typeFilter", "sortBy"].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener(el.type === "search" ? "input" : "change", apply);
  });
  document.getElementById("prev").addEventListener("click", () => { if (page > 0) { page--; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  document.getElementById("next").addEventListener("click", () => { page++; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });

  apply();
}
boot().catch((e) => { document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">' + esc(cueI18n.t("Could not load data: {error}", { error: e.message })) + "</p>"); });
