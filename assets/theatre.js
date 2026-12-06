// Theatre index: address, seats, year built, productions and box office.
const { money, num, esc, json } = cue;
const PAGE_SIZE = 100;
let ALL = [], VIEW = [], page = 0;

function slug(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function apply() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const sort = document.getElementById("sortBy").value;
  VIEW = q ? ALL.filter((t) => t.name.toLowerCase().includes(q) || t.titles.some((x) => x.toLowerCase().includes(q))) : ALL.slice();
  if (sort === "name") VIEW.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "gross") VIEW.sort((a, b) => b.gross - a.gross || b.shows - a.shows);
  else VIEW.sort((a, b) => b.shows - a.shows || a.name.localeCompare(b.name));
  page = 0;
  render();
}

function render() {
  const start = page * PAGE_SIZE;
  document.querySelector("#grid tbody").innerHTML = VIEW.slice(start, start + PAGE_SIZE).map((t) => `<tr>
    <td style="width:56px">${t.photo ? `<img src="${esc(t.photo)}" alt="" style="width:44px;height:33px;object-fit:cover;border-radius:6px;border:1px solid var(--line)">` : `<div style="width:44px;height:33px;border-radius:6px;background:#e9e4da"></div>`}</td>
    <td class="col-show"><a href="theatre-record.html?id=${encodeURIComponent(t.id)}">${esc(t.name)}</a>${t.titles.length ? `<div class="hint" style="font-size:11.5px">${esc(t.titles.slice(0, 3).join(" · "))}${t.titles.length > 3 ? " …" : ""}</div>` : ""}</td>
    <td>${esc(t.address || "—")}</td>
    <td class="num">${t.seats ? num(t.seats) : '<span class="zero">—</span>'}</td>
    <td class="num">${t.built ? t.built : '<span class="zero">—</span>'}</td>
    <td class="num">${num(t.shows)}</td>
    <td class="num">${t.weeks ? num(t.weeks) : '<span class="zero">—</span>'}</td>
    <td class="num">${t.gross ? money(t.gross) : '<span class="zero">—</span>'}</td>
    <td class="num">${t.id ? `<a class="btn ghost" href="theatre-record.html?id=${encodeURIComponent(t.id)}">Record</a>` : "—"}</td>
  </tr>`).join("");
  const pages = Math.max(1, Math.ceil(VIEW.length / PAGE_SIZE));
  document.getElementById("pageInfo").textContent = `Page ${page + 1} of ${pages} · ${num(VIEW.length)} theatres`;
  document.getElementById("prev").disabled = page === 0;
  document.getElementById("next").disabled = page >= pages - 1;
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("theatre", "Data captured " + meta.captured);
  document.getElementById("foot").textContent = "The Cue · theatres as recorded on IBDB production pages · address, seats and year built from IBDB theatre records · captured " + meta.captured;
  ALL = await json("data/theatres.json");
  const detailed = ALL.filter((t) => t.seats || t.address).length;
  document.getElementById("sub").textContent = `${num(ALL.length)} theatres · ${num(detailed)} with address and seat detail`;
  const q0 = new URLSearchParams(location.search).get("q");
  if (q0) { const qi = document.getElementById("q"); qi.value = q0; }
  document.getElementById("q").addEventListener("input", apply);
  document.getElementById("sortBy").addEventListener("change", apply);
  document.getElementById("prev").addEventListener("click", () => { if (page > 0) { page--; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  document.getElementById("next").addEventListener("click", () => { page++; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  apply();
}
boot().catch((e) => { document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">Could not load data: ' + esc(e.message) + "</p>"); });
