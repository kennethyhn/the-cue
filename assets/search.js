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
    <h2>${esc(cueI18n.t(title))}<span class="hint">${cueI18n.t(count === 1 ? "{count} match" : "{count} matches", { count: num(count) })}${more ? " · " + cueI18n.t("showing first {count}", { count: items.length }) : ""}</span></h2>
    ${items.map(render).join("")}
  </section>`;
}

async function run(q) {
  const out = document.getElementById("results");
  const sub = document.getElementById("sub");
  if (!q || q.trim().length < MIN) {
    out.innerHTML = '<p class="empty">' + esc(cueI18n.t("Type at least {min} characters. Try “Wicked”, “Audra”, “Shubert”, or “Best Musical”.", { min: MIN })) + "</p>";
    sub.textContent = cueI18n.t("shows · people · theatres · awards");
    return;
  }
  out.innerHTML = '<p class="empty">' + cueI18n.t("Searching…") + "</p>";
  const db = await load();

  const shows = rank(db.shows, q, (x) => x.title + " " + (x.theatre || "") + " " + (x.type || ""));
  const people = rank(db.people, q, (p) => p[1]);
  const theatres = rank(db.theatres, q, (t) => t.name);
  const awards = rank(db.awards, q, (a) => a.t + " " + a.cat + " " + a.aw);

  const sTop = shows.slice(0, 20), pTop = people.slice(0, 20), tTop = theatres.slice(0, 12), aTop = awards.slice(0, 20);
  sub.textContent = cueI18n.t("{shows} shows · {people} people · {theatres} theatres · {awards} awards", { shows: num(shows.length), people: num(people.length), theatres: num(theatres.length), awards: num(awards.length) });

  out.innerHTML =
    group("Shows", shows.length, sTop, (s) => `<div class="res-item">
        <div><a href="show.html?id=${encodeURIComponent(s.id)}">${mark(s.title, q)}</a>
        <div class="sub">${esc(s.type || "")}${s.theatre ? " · " + mark(s.theatre, q) : ""}${s.opening ? " · " + esc(cueI18n.t("opened {date}", { date: s.opening })) : ""}</div></div>
        <div class="num">${s.gross ? short(s.gross) : cueI18n.t("no data")}</div></div>`, shows.length > sTop.length) +
    group("People", people.length, pTop, (p) => `<div class="res-item">
        <div><a href="person.html?id=${encodeURIComponent(p[0])}">${mark(p[1], q)}</a></div>
        <div class="num">${cueI18n.t("{count} credits", { count: num(p[2]) })}</div></div>`, people.length > pTop.length) +
    group("Theatres", theatres.length, tTop, (t) => `<div class="res-item">
        <div><a href="theatre-record.html?id=${encodeURIComponent(t.id)}">${mark(t.name, q)}</a>
        <div class="sub">${cueI18n.t("{count} productions", { count: num(t.shows) })}${t.seats ? " · " + cueI18n.t("{count} seats", { count: num(t.seats) }) : ""}${t.built ? " · " + esc(cueI18n.t("built {year}", { year: t.built })) : ""}${t.address ? " · " + esc(t.address) : ""}</div></div>
        <div class="num">${t.gross ? short(t.gross) : ""}</div></div>`, theatres.length > tTop.length) +
    group("Awards", awards.length, aTop, (a) => `<div class="res-item">
        <div><a href="show.html?id=${encodeURIComponent(a.id)}">${mark(a.t, q)}</a>
        <div class="sub">${esc(a.aw)} · ${mark(a.cat, q)} · ${esc(a.y)}</div></div>
        <div class="num">${cueI18n.t(/winner/i.test(a.o) ? "Winner" : "Nominee")}</div></div>`, awards.length > aTop.length);

  if (!out.innerHTML) out.innerHTML = '<p class="empty">' + esc(cueI18n.t("No matches for “{query}”.", { query: q })) + "</p>";
}

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("", "Data captured " + meta.captured);
  const q = new URLSearchParams(location.search).get("q") || "";
  const input = document.getElementById("q");
  input.value = q;
  document.getElementById("title").textContent = q ? cueI18n.t("Results for “{query}”", { query: q }) : cueI18n.t("Search");
  document.title = (q ? q + " — " : "") + cueI18n.t("Search") + " — The Cue";
  let timer = null;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    const v = input.value;
    timer = setTimeout(() => {
      const url = new URL(location.href);
      if (v) url.searchParams.set("q", v); else url.searchParams.delete("q");
      history.replaceState(null, "", url);
      document.getElementById("title").textContent = v ? cueI18n.t("Results for “{query}”", { query: v }) : cueI18n.t("Search");
      run(v);
    }, 220);
  });
  document.getElementById("source").textContent = cueI18n.t("Search covers {productions} productions, {people} people, {theatres} theatres and {awards} award entries.", { productions: num(meta.productions), people: num(meta.people), theatres: num(meta.theatres), awards: num(meta.awards) });
  run(q);
}
boot().catch((e) => { document.getElementById("results").innerHTML = '<p class="empty">' + esc(cueI18n.t("Error: {error}", { error: e.message })) + "</p>"; });