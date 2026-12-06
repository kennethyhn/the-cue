// Awards index: every award / nomination with filters.
const { num, esc, json } = cue;
const PAGE_SIZE = 100;
let ALL = [], VIEW = [], page = 0;

function outcomeOf(o) {
  if (/winner/i.test(o || "")) return "Winner";
  if (/nominee/i.test(o || "")) return "Nominee";
  return "Other";
}

function apply() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const aw = document.getElementById("awardFilter").value;
  const yr = document.getElementById("yearFilter").value;
  const oc = document.getElementById("outcomeFilter").value;
  VIEW = ALL.filter((a) => {
    if (aw !== "all" && a.aw !== aw) return false;
    if (yr !== "all" && String(a.y) !== yr) return false;
    if (oc !== "all") {
      const k = outcomeOf(a.o).toLowerCase();
      if (oc === "winner" && k !== "winner") return false;
      if (oc === "nominee" && k !== "nominee") return false;
    }
    if (!q) return true;
    return (a.t + " " + a.cat + " " + a.aw + " " + a.o).toLowerCase().includes(q);
  });
  page = 0;
  render();
}

function render() {
  const start = page * PAGE_SIZE;
  document.querySelector("#grid tbody").innerHTML = VIEW.slice(start, start + PAGE_SIZE).map((a) => {
    const k = outcomeOf(a.o);
    const badge = k === "Winner" ? '<span class="badge gold">' : k === "Nominee" ? '<span class="badge grey">' : "<span>";
    return `<tr>
      <td class="num">${a.y || "—"}</td>
      <td>${a.id ? `<a href="show.html?id=${a.id}">${esc(a.t)}</a>` : esc(a.t)}</td>
      <td>${esc(a.aw)}</td>
      <td>${esc(a.cat)}</td>
      <td>${badge}${esc(a.o)}</span></td>
    </tr>`;
  }).join("");
  const pages = Math.max(1, Math.ceil(VIEW.length / PAGE_SIZE));
  document.getElementById("pageInfo").textContent = cueI18n.t("Page {page} of {pages} · {count} {item}", { page: page + 1, pages, count: num(VIEW.length), item: cueI18n.t("entries") });
  document.getElementById("prev").disabled = page === 0;
  document.getElementById("next").disabled = page >= pages - 1;
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("awards", "Data captured " + meta.captured);
  document.getElementById("foot").textContent = cueI18n.t("The Cue · award records read from IBDB production pages · captured {date}", { date: meta.captured });
  ALL = await json("data/awards.json");
  document.getElementById("sub").textContent = cueI18n.t("{count} award entries · {wins} wins", { count: num(ALL.length), wins: ALL.filter((a) => outcomeOf(a.o) === "Winner").length });

  const bodies = [...new Set(ALL.map((a) => a.aw).filter(Boolean))].sort();
  const selA = document.getElementById("awardFilter");
  bodies.forEach((b) => { const o = document.createElement("option"); o.value = b; o.textContent = b; selA.appendChild(o); });
  const years = [...new Set(ALL.map((a) => a.y).filter(Boolean))].sort((a, b) => b - a);
  const selY = document.getElementById("yearFilter");
  years.forEach((y) => { const o = document.createElement("option"); o.value = String(y); o.textContent = String(y); selY.appendChild(o); });

  document.getElementById("q").addEventListener("input", apply);
  ["awardFilter", "yearFilter", "outcomeFilter"].forEach((id) => document.getElementById(id).addEventListener("change", apply));
  document.getElementById("prev").addEventListener("click", () => { if (page > 0) { page--; render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  document.getElementById("next").addEventListener("click", () => { page++; render(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  apply();
}
boot().catch((e) => { document.body.insertAdjacentHTML("afterbegin", '<p class="wrap empty">' + esc(cueI18n.t("Could not load data: {error}", { error: e.message })) + "</p>"); });
