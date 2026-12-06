// Person record: ?id=<personId> or ?name=<name>
const { num, esc, json } = cue;

const normTitle = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

async function boot() {
  const meta = await json("data/meta.json");
  document.getElementById("top").innerHTML = cue.header("people", "Data captured " + meta.captured);

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const name = params.get("name");

  let person = null;
  let index = [];
  if (id) {
    const people = await json("data/people.json");
    person = people.find((p) => String(p.id) === String(id)) || null;
  } else if (name) {
    index = await json("data/index-people.json");
    const hit = index.find((p) => p[1].toLowerCase() === name.toLowerCase())
             || index.find((p) => p[1].toLowerCase().includes(name.toLowerCase()));
    if (hit) {
      const people = await json("data/people.json");
      person = people.find((p) => String(p.id) === String(hit[0])) || null;
    }
  }

  if (!person) {
    document.getElementById("head").innerHTML = `<p class="empty">${cueI18n.t("Person not found.")} ${cueI18n.t("Try")} <a href="search.html">${cueI18n.t("search")}</a>.</p>`;
    return;
  }

  document.title = person.name + " — The Cue";
  const shows = person.s || [];
  const titleIndex = await json("data/title-index.json");

  document.getElementById("head").innerHTML = `
    <div class="person-head">
      <div>
        <h1 class="show-title">${esc(person.name)}</h1>
        <p class="show-sub">${esc(cueI18n.t("Broadway cast & staff credits recorded on IBDB"))}</p>
        <div class="badges">
          <span class="badge">${esc(cueI18n.t("Person ID {id}", { id: person.id }))}</span>
          <span class="badge gold">${cueI18n.t("{count} credits", { count: num(person.c || shows.length) })}</span>
          <span class="badge">${cueI18n.t("{count} productions", { count: num(shows.length) })}</span>
        </div>
      </div>
    </div>`;

  document.getElementById("cards").innerHTML = [
    ["Credits", num(person.c || shows.length), "IBDB credit rows"],
    ["Productions", num(shows.length), "distinct shows"],
    ["Linked records", num(shows.filter((t) => titleIndex[normTitle(t)]).length), "resolvable to a show page"],
  ].map(([k, v, s2]) => `<div class="card"><div class="k">${cueI18n.t(k)}</div><div class="v">${v}</div><div class="s">${esc(cueI18n.t(s2))}</div></div>`).join("");

  const linked = shows.map((t) => {
    const sid = titleIndex[normTitle(t)];
    return sid
      ? `<a href="show.html?id=${encodeURIComponent(sid)}">${esc(t)}</a>`
      : `<span>${esc(t)}</span>`;
  }).join("");

  document.getElementById("body").innerHTML = `
    <div class="section-title"><h2>${cueI18n.t("Productions")}</h2><span class="hint">${cueI18n.t("{count} credits recorded", { count: num(shows.length) })}</span></div>
    ${shows.length ? `<div class="person-list">${linked}</div>` : `<p class="empty">${cueI18n.t("No productions recorded for this person.")}</p>`}
    <p class="hint" style="margin-top:18px">${cueI18n.t("Titles without a link belong to productions that have no box-office worksheet in this dataset.")}</p>`;

  document.getElementById("source").textContent = cueI18n.t("Source: IBDB cast & staff credits · captured {date}", { date: meta.captured });
}
boot().catch((e) => { document.getElementById("head").innerHTML = '<p class="empty">' + esc(cueI18n.t("Error: {error}", { error: e.message })) + "</p>"; });