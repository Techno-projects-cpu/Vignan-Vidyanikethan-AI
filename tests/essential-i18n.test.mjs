import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { LANGUAGE_CODES } from "../js/languages.js";
import { UI_ESSENTIAL } from "../js/ui-essential.js";
import { LANGUAGES, setLanguage, t } from "../js/i18n.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(fileURLToPath(new URL(path, root)), "utf8");

// Cognates that legitimately read the same in a few languages.
// Words that are genuinely the same in the target language (Dutch "Start",
// French "Menu", German "Start", Polish "Start", Indonesian "Menu",
// Italian "Flashcard", Dutch "Hint"), listed per language so a copy-paste
// into any other language still fails the test.
const COGNATES = new Set([
  "fr.menu.label", "fr.play.simple.math",
  "de.nav.start",
  "pt.menu.label", "it.menu.label", "it.mode.flashcards",
  "nl.nav.start", "nl.menu.label", "nl.play.hint",
  "pl.nav.start", "pl.menu.label",
  "id.menu.label",
]);
const cognate = (code, key) => COGNATES.has(`${code}.${key}`);

test("every catalogue language ships the same essential main-UI strings", () => {
  assert.deepEqual(Object.keys(UI_ESSENTIAL).sort(), [...LANGUAGE_CODES].sort());
  const keys = Object.keys(UI_ESSENTIAL.en).sort();
  assert.ok(keys.length >= 60, "the essential set covers the main app");
  for (const code of LANGUAGE_CODES) {
    const dictionary = UI_ESSENTIAL[code];
    assert.deepEqual(Object.keys(dictionary).sort(), keys, `${code} covers exactly the essential keys`);
    for (const [key, value] of Object.entries(dictionary)) {
      assert.ok(String(value).trim().length > 0, `${code}.${key} is not blank`);
      if (code !== "en" && !cognate(code, key)) {
        assert.notEqual(value, UI_ESSENTIAL.en[key], `${code}.${key} is translated, not English`);
      }
    }
  }
});

test("the merged dictionaries expose the essential strings for every language", () => {
  for (const code of LANGUAGE_CODES) {
    for (const key of Object.keys(UI_ESSENTIAL.en)) {
      const merged = LANGUAGES[code][key];
      assert.ok(merged, `${code}.${key} survives the merge`);
      // EN/TE/HI full dictionaries may override the essential value with
      // their curated wording; every other language uses the essential one.
      if (code === "en" || code === "te" || code === "hi") continue;
      assert.equal(merged, UI_ESSENTIAL[code][key], `${code}.${key} survives the merge`);
    }
  }
});

test("switching language visibly translates the Start screen, Play and Settings tabs", () => {
  const samples = {
    bn: ["আজ কী শিখবেন?", "একা খেলা শুরু করুন", "চেহারা ও ভাষা"],
    ta: ["இன்று என்ன கற்பீர்கள்?", "தனி விளையாட்டைத் தொடங்கு", "தோற்றமும் மொழியும்"],
    ur: ["آج کیا سیکھیں گے؟", "سولو کھیل شروع کریں", "شکل اور زبان"],
    fr: ["Qu’allez-vous apprendre aujourd’hui ?", "Démarrer le jeu solo", "Apparence et langue"],
    zh: ["今天想学什么？", "开始单人游戏", "外观与语言"],
    sw: ["Utajifunza nini leo?", "Anza mchezo wa solo", "Mwonekano na lugha"],
  };
  for (const [code, [title, play, tabs]] of Object.entries(samples)) {
    setLanguage(code, { storage: null, root: null });
    assert.equal(t("start.title"), title, `${code} Start title`);
    assert.equal(t("play.startSolo"), play, `${code} Play start`);
    assert.equal(t("settings.tabs.appearance"), tabs, `${code} Settings tab`);
    assert.equal(t("library.uploadTitle"), UI_ESSENTIAL[code]["library.uploadTitle"], `${code} Library upload`);
    assert.equal(t("quiz.generate"), UI_ESSENTIAL[code]["quiz.generate"], `${code} Quiz generate`);
  }
  setLanguage("en", { storage: null, root: null });
  assert.equal(t("start.title"), "What will you learn today?");
});

test("the main controls carry translation keys; standalone pages stay untranslated", () => {
  const html = read("index.html");
  for (const key of ["settings.tabs.appearance", "settings.tabs.ai", "settings.tabs.privacy"]) {
    assert.match(html, new RegExp(`data-i18n="${key.replaceAll(".", "\\.")}"`), `Settings tab ${key} is tagged`);
  }
  const solo = read("js/solo-play-ui.js");
  for (const key of ["play.startSolo", "play.hint", "play.skip", "play.end", "play.again", "play.mistakes", "play.undo", "play.suggest", "play.newGame"]) {
    assert.match(solo, new RegExp(`tbutton\\('${key.replaceAll(".", "\\.")}'`), `Play control ${key} is translated`);
  }
  assert.match(solo, /dataset\.i18n='play\.check'/, "Check answer button is translated");
  // The round button picks "Next round" or "See my results" at render time, so
  // both keys sit inside one tbutton call.
  assert.match(solo, /tbutton\(s\.index===s\.questions\.length-1\?'play\.results':'play\.next'/, "Next/Results button is translated");
  for (const key of ["play.game", "play.difficulty", "play.subject", "play.length", "play.selection", "play.side", "play.opponent", "play.promote"]) {
    assert.match(solo, new RegExp(`'${key.replaceAll(".", "\\.")}'`), `Play field ${key} is translated`);
  }
  // Presentation, judge and legal pages are standalone by design: they must
  // not pull in the essential dictionary or the main app's language switch.
  for (const page of ["presentation.html", "judge.html", "privacy.html", "terms.html"]) {
    const source = read(page);
    assert.doesNotMatch(source, /ui-essential/, `${page} stays standalone`);
  }
});

test("essential strings never overwrite curated English wording", async () => {
  // A blanket Object.assign of UI_ESSENTIAL.en over the curated EN table once
  // replaced 25 English strings with their shorter essential versions — the
  // past-paper explanation, the "not an exam prediction" caveat and DOCX/PPTX
  // support in the drop hint all disappeared. Curated English must win.
  const source = read("js/i18n.js");
  assert.doesNotMatch(
    source,
    /Object\.assign\(\s*EN\s*,\s*UI_ESSENTIAL\.en\s*\)/,
    "essentials must not be assigned over the curated English table",
  );
  for (const key of ["paper.sources", "paper.help", "paper.disclaimer", "library.dropHint", "library.rights"]) {
    const curated = source.match(new RegExp(`"${key.replaceAll(".", "\\.")}":\\s*"((?:[^"\\\\]|\\\\.)*)"`))?.[1];
    assert.ok(curated, `${key} has curated English wording`);
    assert.equal(LANGUAGES.en[key], curated, `${key} keeps its curated English wording`);
    if (key in UI_ESSENTIAL.en) {
      assert.notEqual(LANGUAGES.en[key], UI_ESSENTIAL.en[key], `${key} is not replaced by the shorter essential text`);
    }
  }
});

test("the language note tells the truth about how many languages work", () => {
  // It said only English, Telugu and Hindi were supported, which stopped being
  // true once the essential main UI shipped in every catalogue language.
  const note = LANGUAGES.en["settings.languageNote"];
  assert.match(note, /33/, "the note states the real number of languages");
  assert.doesNotMatch(note, /support English, Telugu and Hindi/, "the old three-language claim is gone");
});
