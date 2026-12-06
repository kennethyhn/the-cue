const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const i18nSource = fs.readFileSync(path.join(root, "assets", "i18n.js"), "utf8");
const uiSource = fs.readFileSync(path.join(root, "assets", "ui.js"), "utf8");

function createPage(languages, saved, storageFails = false) {
  const state = { stored: saved, reloaded: false, alerts: [] };
  const text = { nodeValue: " Shows ", parentElement: { closest: () => null } };
  const input = {
    attributes: { placeholder: "Search a name…" },
    getAttribute(name) { return this.attributes[name] || null; },
    setAttribute(name, value) { this.attributes[name] = value; },
  };
  let visited = false;
  const context = {
    navigator: { languages },
    localStorage: {
      getItem() { if (storageFails) throw new Error("storage blocked"); return state.stored; },
      setItem(key, value) { if (storageFails) throw new Error("storage blocked"); state.stored = value; },
    },
    document: {
      documentElement: {},
      body: {},
      title: "Shows — The Cue",
      createTreeWalker() { return { currentNode: text, nextNode() { if (visited) return false; visited = true; return true; } }; },
      querySelectorAll() { return [input]; },
      addEventListener() {},
    },
    NodeFilter: { SHOW_TEXT: 4 },
    location: { reload() { state.reloaded = true; } },
    alert(message) { state.alerts.push(message); },
    console: { warn() {}, error() {} },
  };
  vm.createContext(context);
  const i18n = vm.runInContext(i18nSource + "\ncueI18n", context);
  const cue = vm.runInContext(uiSource + "\ncue", context);
  return { i18n, cue, context, text, input, state };
}

test("detects Chinese scripts and falls back to supported browser languages", () => {
  for (const [languages, expected] of [
    [["zh-TW"], "zh-Hant"], [["zh-HK"], "zh-Hant"], [["zh-CN"], "zh-Hans"],
    [["zh-Hans-HK"], "zh-Hans"], [["zh-Hant-CN"], "zh-Hant"],
    [["fr-FR", "zh-TW"], "zh-Hant"], [["fr-FR"], "en"],
  ]) {
    assert.equal(createPage(languages, null).i18n.language, expected);
  }
});

test("saved preference overrides browser language and localizes static UI", () => {
  const page = createPage(["zh-TW"], "zh-Hans");
  assert.equal(page.context.document.documentElement.lang, "zh-Hans");
  assert.equal(page.context.document.title, "演出 — The Cue");
  assert.equal(page.text.nodeValue, " 演出 ");
  assert.equal(page.input.attributes.placeholder, "搜索姓名…");
  assert.equal(page.i18n.t("Results for “{query}”", { query: "Wicked" }), "“Wicked”的搜索结果");
  assert.equal(page.i18n.t("constructor"), "constructor");
});

test("language selection persists and reports storage failures", () => {
  const page = createPage(["en"], null);
  page.i18n.setLanguage("zh-Hant");
  assert.equal(page.state.stored, "zh-Hant");
  assert.equal(page.state.reloaded, true);
  assert.throws(() => page.i18n.setLanguage("invalid"), /Unsupported language/);
  const blocked = createPage(["zh-TW"], null, true);
  blocked.i18n.setLanguage("en");
  assert.equal(blocked.state.reloaded, false);
  assert.equal(blocked.state.alerts.length, 1);
});

test("currency abbreviation and date follow the selected interface language", () => {
  const english = createPage(["en"], null);
  const traditional = createPage(["zh-TW"], null);
  const simplified = createPage(["zh-CN"], null);
  assert.equal(english.cue.short(1500000000), "$1.50bn");
  assert.equal(traditional.cue.short(1500000000), "$15.00億");
  assert.equal(simplified.cue.short(1500000000), "$15.00亿");
  assert.match(traditional.cue.date("2026-11-29"), /2026.*11.*29/);
});

test("every page loads localization before the shared UI", () => {
  for (const file of fs.readdirSync(root).filter((name) => name.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    const i18n = html.indexOf('<script src="assets/i18n.js"></script>');
    const ui = html.indexOf('<script src="assets/ui.js"></script>');
    assert.ok(i18n >= 0 && ui > i18n, file + " must load localization before the shared UI");
  }
});
