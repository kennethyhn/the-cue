// Global search across shows, people, theatres and awards.
const { money, short, num, esc, json } = cue;

const norm = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
let DB = null;
const MIN = 2;

function mark(text, q) {
  const t = String(text ?? "");
  const i = norm(t).indexOf(norm(q));
  if (i < 0) return esc(t);
  return esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length));
}

function rank(list, q, key) {
  const nq = norm(q);
  const hit = [];
  for (const item of list) {
    const v = norm(key(item));
    if (!v) continue;
    const at = v.indexOf(nq);
    if (at < 0) continue;
    hit.push({ item, at });
  }
  hit.sort((a, b) => a.at - b.at);
  return hit.map((h) => h.item);
}

async function load() {
  if (DB) return DB;
  const [shows, people, theatres, awards] = await Promise.all([
    json("data/shows.json"), json("data/index-people.json"), json("data/theatres.json"), json("data/awards.json"),
  ]);
  DB = { shows, people, theatres, awards };
  return DB;
}

function group(title, count, items, render, more) {
  if (!items.length) return "";
  return `<section class="res-group">
    <h2>${esc(title)}<span class="hint">${num(count)} match${count === 1 ? "" : "es"}${more ? " · showing first " + items.length : ""}</span></h2>
    ${items.map(render).join("")}
  </section>`;
}

async function run(q) {
  const out = document.getElementById("results");
  const sub = document.getElementById("sub");
  if (!q || q.trim().length < MIN) {
    out.innerHTML = '<p class="empty">Type at least ' + MIN + " characters. Try “Wicked”, “Audra”, “Shubert”, or “Best Musical”.</p>";
    sub.textContent = "shows · people · theatres · awards";
    return;
  }
  out.innerHTML = '<p class="empty">Searching…</p>';
  const db = await load();

  const shows = rank(db.shows, q, (x) => x.title + " " + (x.theatre || "") + " " + (x.type || ""));
  const people = rank(db.people, q, (p) => p[1]);
  const theatres = rank(db.theatres, q, (t) => t.name);
  const awards = rank(db.awards, q, (a) => a.t + " " + a.cat + " " + a.aw);

  const sTop = shows.slice(0, 20), pTop = people.slice(0, 20), tTop = theatres.slice(0, 12), aTop = awards.slice(0, 20);
  sub.textContent = num(shows.length) + " shows · " + num(people.length) + " people · " + num(theatres.length) + " theatres · " + num(awards.length) + " awards";

  out.innerHTML =
    group("Shows", shows.length, sTop, (s) => `<div class="res-item">
        <div><a href="show.html?id=${encodeURIComponent(s.id)}">${mark(s.title, q)}</a>
        <div class="sub">${esc(s.type || "")}${s.theatre ? " · " + mark(s.theatre, q) : ""}${s.opening ? " · opened " + s.opening : ""}</div></div>
        <div class="num">${s.gross ? short(s.gross) : "no data"}</div></div>`, shows.length > sTop.length) +
    group("People", people.length, pTop, (p) => `<div class="res-item">
        <div><a href="person.html?id=${encodeURIComponent(p[0])}">${mark(p[1], q)}</a></div>
        <div class="num">${num(p[2])} credits</div></div>`, people.length > pTop.length) +
    group("Theatres", theatres.length, tTop, (t) => `<div class="res-item">
        <div><a href="theatre-record.html?id=${encodeURIComponent(t.id)}">${mark(t.name, q)}</a>
        <div class="sub">${num(t.shows)} productions${t.seats ? " · " + num(t.seats) + " seats" : ""}${t.built ? " · built " + t.built : ""}${t.address ? " · " + esc(t.address) : ""}</div></div>
        <div class="num">${t.gross ? short(t.gross) : ""}</div></div>`, theatres.length > tTop.length) +
    group("Awards", awards.length, aTop, (a) => `<div class="res-item">
        <div><a href="show.html?id=${encodeURIComponent(a.id)}">${mark(a.t, q)}</a>
        <div class="sub">${esc(a.aw)} · ${mark(a.cat, q)} · ${esc(a.y)}</div></div>
        <div class="num">${/winner/i.test(a.o) ? "Winner" : "Nominee"}</div></div>`, awards.length > aTop.length);

  if (!out.innerHTML) out.innerHTML = '<p class="empty">No matches for “' + esc(q) + "”.</p>";
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("", "Data captured " + meta.captured);
  const q = new URLSearchParams(location.search).get("q") || "";
  const input = document.getElementById("q");
  input.value = q;
  document.getElementById("title").textContent = q ? "Results for “" + q + "”" : "Search";
  document.title = (q ? q + " — " : "") + "Search — The Cue";
  let timer = null;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    const v = input.value;
    timer = setTimeout(() => {
      const url = new URL(location.href);
      if (v) url.searchParams.set("q", v); else url.searchParams.delete("q");
      history.replaceState(null, "", url);
      document.getElementById("title").textContent = v ? "Results for “" + v + "”" : "Search";
      run(v);
    }, 220);
  });
  document.getElementById("source").textContent = "Search covers " + num(meta.productions) + " productions, " + num(meta.people) + " people, " + num(meta.theatres) + " theatres and " + num(meta.awards) + " award entries.";
  run(q);
}
boot().catch((e) => { document.getElementById("results").innerHTML = '<p class="empty">Error: ' + esc(e.message) + "</p>"; });