
import { PAINTED_THEMES, asTheme } from "./theme-paint.js?v=124";
import { GLASS_THEME, asGlassTheme, isGlassStyle } from "./theme-glass.js?v=124";

export const THEMES = [
  asGlassTheme(GLASS_THEME),
  {
    id: "minimal",
    name: "Minimal",
    note: "Black, grey and white. The original — sharp edges, nothing shouting.",
    tags: ["minimal", "monochrome"],
    scheme: "dark",
    switchable: true,
    bg: "#080808", surface: "#101010", ink: "#f8f8f8", accent: "#f8f8f8",
    swatches: ["#080808", "#101010", "#f8f8f8"],
  },
  {
    id: "soft",
    name: "Soft",
    note: "Cool light greys with a single indigo accent and gentle corners.",
    tags: ["minimal", "light"],
    scheme: "light",
    switchable: false,
    bg: "#eef2f7", surface: "#ffffff", ink: "#1a1d22", accent: "#4f5bd5",
    swatches: ["#eef2f7", "#ffffff", "#4f5bd5"],
  },
  {
    id: "editorial",
    name: "Editorial",
    note: "Paper white, serif headings, a deep red rule. Reads like a printed chapter.",
    tags: ["editorial", "serif", "light"],
    scheme: "light",
    switchable: false,
    bg: "#fbfaf7", surface: "#ffffff", ink: "#12100e", accent: "#b32d1f",
    swatches: ["#fbfaf7", "#ffffff", "#b32d1f"],
  },
  {
    id: "luxury",
    name: "Luxury",
    note: "Warm ivory, thin gold hairlines, letterspaced small capitals.",
    tags: ["luxury", "serif", "light"],
    scheme: "light",
    switchable: false,
    bg: "#f6f2ea", surface: "#fffdf8", ink: "#14110d", accent: "#8a6a1e",
    swatches: ["#f6f2ea", "#fffdf8", "#8a6a1e"],
  },
  {
    id: "terminal",
    name: "Terminal",
    note: "Near-black, monospace everywhere, phosphor green for anything live.",
    tags: ["terminal", "mono", "dark"],
    scheme: "dark",
    switchable: true,
    bg: "#05070a", surface: "#0b0f14", ink: "#d7ffe9", accent: "#35ff9e",
    light: { bg: "#f6f8f5", surface: "#ffffff", ink: "#08160f", accent: "#067a46" },
    swatches: ["#05070a", "#0b0f14", "#35ff9e"],
  },
  {
    id: "brutal",
    name: "Neo-brutalism",
    note: "Cream paper, 3px black borders, hard offset shadows, no rounding at all.",
    tags: ["brutalism", "bold", "light"],
    scheme: "light",
    switchable: false,
    bg: "#f2efe6", surface: "#fffdf5", ink: "#0b0b0b", accent: "#ffe14d",
    swatches: ["#f2efe6", "#fffdf5", "#ffe14d"],
  },
  ...PAINTED_THEMES.map(asTheme),
];

export function isPaintedStyle(id) {
  return PAINTED_THEMES.some((theme) => theme.id === id);
}

export function isGlassTheme(id) {
  return isGlassStyle(String(id || ""));
}

export const CLASSIC_STYLE = "minimal";

export const DEFAULT_STYLE = GLASS_THEME.id;

export const STYLE_ERA = 3;

export function migrateStyleChoice({ style = "", era = 0 } = {}) {
  const chosen = String(style || "");
  const generation = Number(era) || 0;
  if (generation >= STYLE_ERA) return { style: normalizeStyle(chosen), changed: false, era: STYLE_ERA };
  const oldDefaults = !chosen || chosen === CLASSIC_STYLE || chosen === "rain";
  return { style: oldDefaults ? DEFAULT_STYLE : normalizeStyle(chosen), changed: oldDefaults, era: STYLE_ERA };
}

export const SCHOOL_DEFAULT_STYLE = DEFAULT_STYLE;

export function themeById(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES.find((theme) => theme.id === DEFAULT_STYLE);
}

export function isKnownStyle(id) {
  return THEMES.some((theme) => theme.id === id);
}

export function normalizeStyle(id) {
  return isKnownStyle(String(id || "")) ? String(id) : DEFAULT_STYLE;
}

export function themeSupportsSwitch(id) {
  return Boolean(themeById(id).switchable);
}

export function switchLockedReason(id) {
  const theme = themeById(id);
  if (themeSupportsSwitch(theme.id)) return "";
  return `${theme.name} sets its own fixed palette, so light/dark does not apply here. Choose Minimal to switch themes.`;
}

export function resolveStyle({ stored = "", schoolDefault = "" } = {}) {
  if (isKnownStyle(String(stored || ""))) return String(stored);
  if (isKnownStyle(String(schoolDefault || ""))) return String(schoolDefault);
  return SCHOOL_DEFAULT_STYLE;
}

export function luminance(hex) {
  const value = String(hex || "").replace("#", "");
  const full = value.length === 3 ? value.split("").map((part) => part + part).join("") : value;
  const channels = [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16) / 255);
  const linear = channels.map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrast(bg, ink) {
  const first = luminance(bg);
  const second = luminance(ink);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

export function themeContrast(theme, scheme = "") {
  const palette = scheme === "light" && theme.light ? { ...theme, ...theme.light } : theme;
  return {
    onSurface: Math.round(contrast(palette.surface, palette.ink) * 100) / 100,
    onBackground: Math.round(contrast(palette.bg, palette.ink) * 100) / 100,
    accentOnSurface: Math.round(contrast(palette.surface, palette.accent) * 100) / 100,
  };
}

export function themePalettes(theme) {
  const list = [{ scheme: theme.scheme, ...theme }];
  if (theme.light) list.push({ scheme: "light", ...theme, ...theme.light });
  return list;
}
