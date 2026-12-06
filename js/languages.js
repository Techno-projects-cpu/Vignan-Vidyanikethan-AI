
export const LANGUAGE_CATALOGUE = [
  { code: "en", name: "English", native: "English", group: "indian" },
  { code: "hi", name: "Hindi", native: "हिन्दी", group: "indian" },
  { code: "bn", name: "Bengali", native: "বাংলা", group: "indian" },
  { code: "mr", name: "Marathi", native: "मराठी", group: "indian" },
  { code: "te", name: "Telugu", native: "తెలుగు", group: "indian" },
  { code: "ta", name: "Tamil", native: "தமிழ்", group: "indian" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", group: "indian" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", group: "indian" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", group: "indian" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", group: "indian" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", group: "indian" },
  { code: "as", name: "Assamese", native: "অসমীয়া", group: "indian" },
  { code: "ur", name: "Urdu", native: "اردو", group: "indian", dir: "rtl" },
  { code: "ne", name: "Nepali", native: "नेपाली", group: "indian" },
  { code: "ar", name: "Arabic", native: "العربية", group: "world", dir: "rtl" },
  { code: "fa", name: "Persian", native: "فارسی", group: "world", dir: "rtl" },
  { code: "fr", name: "French", native: "Français", group: "world" },
  { code: "de", name: "German", native: "Deutsch", group: "world" },
  { code: "es", name: "Spanish", native: "Español", group: "world" },
  { code: "pt", name: "Portuguese", native: "Português", group: "world" },
  { code: "it", name: "Italian", native: "Italiano", group: "world" },
  { code: "nl", name: "Dutch", native: "Nederlands", group: "world" },
  { code: "pl", name: "Polish", native: "Polski", group: "world" },
  { code: "ru", name: "Russian", native: "Русский", group: "world" },
  { code: "uk", name: "Ukrainian", native: "Українська", group: "world" },
  { code: "tr", name: "Turkish", native: "Türkçe", group: "world" },
  { code: "zh", name: "Chinese", native: "中文", group: "world" },
  { code: "ja", name: "Japanese", native: "日本語", group: "world" },
  { code: "ko", name: "Korean", native: "한국어", group: "world" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", group: "world" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", group: "world" },
  { code: "th", name: "Thai", native: "ไทย", group: "world" },
  { code: "sw", name: "Swahili", native: "Kiswahili", group: "world" },
];

export const LANGUAGE_CODES = LANGUAGE_CATALOGUE.map((language) => language.code);
export const LANGUAGE_BY_CODE = Object.fromEntries(LANGUAGE_CATALOGUE.map((language) => [language.code, language]));

export function languageMeta(code) {
  return LANGUAGE_BY_CODE[code] || LANGUAGE_BY_CODE.en;
}

export function isRtlLanguage(code) {
  return languageMeta(code).dir === "rtl";
}

export function languageLabel(code) {
  const meta = languageMeta(code);
  if (!meta.native || meta.native === meta.name) return meta.name;
  return meta.dir === "rtl" ? `\u2068${meta.native}\u2069 — ${meta.name}` : `${meta.native} — ${meta.name}`;
}

export function languageGroups() {
  return [
    {
      label: "Indian languages",
      labelKey: "settings.languageIndian",
      languages: LANGUAGE_CATALOGUE.filter((language) => language.group === "indian"),
    },
    {
      label: "World languages",
      labelKey: "settings.languageWorld",
      languages: LANGUAGE_CATALOGUE.filter((language) => language.group === "world"),
    },
  ];
}

export function languageGlyph(native) {
  const characters = [...String(native || "").trim()];
  const letter = characters.find((character) => !/^\p{M}$/u.test(character)) || "";
  return letter ? letter.toUpperCase() : "•";
}

function glyphLetters(native) {
  return [...String(native || "").trim()].filter((character) => !/^\p{M}$/u.test(character));
}

const LATIN = /^[A-Za-z]$/;

function glyphOf(letters, width) {
  const slice = letters.slice(0, Math.max(1, width)).join("");
  if (!slice) return "•";
  return LATIN.test(letters[0] || "") ? slice.toUpperCase() : slice;
}

export function languageGlyphs(catalogue = LANGUAGE_CATALOGUE) {
  const entries = catalogue.map((language) => ({
    code: language.code,
    letters: glyphLetters(language.native),
    width: 1,
  }));
  const keyOf = (entry) => glyphOf(entry.letters, entry.width).toLowerCase();
  for (let round = 0; round < 12; round += 1) {
    const buckets = new Map();
    for (const entry of entries) {
      const key = keyOf(entry);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(entry);
    }
    let changed = false;
    for (const group of buckets.values()) {
      if (group.length < 2) continue;
      for (const entry of group) {
        if (entry.width < entry.letters.length) {
          entry.width += 1;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return Object.fromEntries(entries.map((entry) => [entry.code, glyphOf(entry.letters, entry.width)]));
}

export function languageGlyphFor(code) {
  return languageGlyphs()[languageMeta(code).code] || languageGlyph(languageMeta(code).native);
}

export function foldLanguageSearch(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .trim();
}

export function matchesLanguageQuery(code, term) {
  const needle = foldLanguageSearch(term);
  if (!needle) return true;
  const meta = languageMeta(code);
  return [meta.native, meta.name, meta.code]
    .filter(Boolean)
    .some((value) => foldLanguageSearch(value).includes(needle));
}

export const WIKIPEDIA_LANGUAGES = new Set(LANGUAGE_CODES);

export function wikipediaLanguage(code) {
  return WIKIPEDIA_LANGUAGES.has(String(code || "").toLowerCase()) ? String(code).toLowerCase() : "en";
}
