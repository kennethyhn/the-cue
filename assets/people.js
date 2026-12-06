// People index: every credited person, searchable.
const { num, esc, json } = cue;
const PAGE_SIZE = 100;
let ALL = [], VIEW = [], page = 0;

function apply() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const sort = document.getElementById("sortBy").value;
  VIEW = q ? ALL.filter((p) => p.name.toLowerCase().includes(q) || p.s.some((t) => t.toLowerCase().includes(q))) : ALL.slice();
  if (sort === "name") VIEW.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "shows") VIEW.sort((a, b) => b.s.length - a.s.length || a.name.localeCompare(b.name));
  else VIEW.sort((a, b) => b.c - a.c || a.name.localeCompare(b.name));
  page = 0;
  render();
}

function render() {
  const start = page * PAGE_SIZE;
  document.querySelector("#grid tbody").innerHTML = VIEW.slice(start, start + PAGE_SIZE).map((p) => `<tr>
    <td class="col-show"><a href="person.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></td>
    <td class="num">${num(p.c)}</td>
    <td class="num">${num(p.s.length)}</td>
    <td>${esc(p.s.slice(0, 6).join(" · "))}${p.s.length > 6 ? " …" : ""}</td>
  </tr>`).join("");
  const pages = Math.max(1, Math.ceil(VIEW.length / PAGE_SIZE));
  document.getElementById("pageInfo").textContent = cueI18n.t("Page {page} of {pages} · {count} {item}", { page: page + 1, pages, count: num(VIEW.length), item: cueI18n.t("people") });
  document.getElementById("prev").disabled = page === 0;
  document.getElementById("next").disabled = page >= pages - 1;
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("people", "Data captured " + meta.captured);
  document.getElementById("foot").textContent = cueI18n.t("The Cue · people credited in IBDB production records · captured {date}", { date: meta.captured });
  ALL = await json("data/people.json");
  document.getElementById("sub").textContent = cueI18n.t("{count} credited people", { count: num(ALL.length) });
  document.getElementById("q").addEventListener("input", apply);
  document.getElementById("sortBy").addEventListener("change", apply);
  document.getElementById("prev").addEventListener("click", () => { if (page > 0) { page--; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  document.getElementById("next").addEventListener("click", () => { page++; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  apply();
}
boot().catch((e) => { document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">' + esc(cueI18n.t("Could not load data: {error}", { error: e.message })) + "</p>"); });
