/**
 * The look of the app, as data.
 *
 * Why this file exists: the app used to have exactly one appearance, spread over
 * six stylesheets with hard-coded colours. Adding a second look that way would
 * have meant a seventh stylesheet that fights the other six. Instead each style
 * below is a small set of tokens — background, surface, ink, line, accent, corner
 * radius, typeface, border weight — and `styles-custom.css` maps those tokens onto
 * the variables the app already uses. One new style is then a dozen lines and
 * cannot break the others.
 *
 * Rules that keep these honest:
 *   1. Every style must keep text readable: the contrast of `ink` on `surface` is
 *      checked by a test, not by eye.
 *   2. Every style is complete. A style never relies on another style's tokens.
 *   3. A style is a preference, not a mode: switching it never changes what the app
 *      does, only how it looks, and it is saved per device.
 */

import { PAINTED_THEMES, asTheme } from "./theme-paint.js?v=107";
import { GLASS_THEME, asGlassTheme, isGlassStyle } from "./theme-glass.js?v=107";

/**
 * Glass Morphism, six classic styles, then the painted edition.
 *
 * Glass is first because it is the default and because it is the one look the
 * whole site is built around — it has its own stylesheet (`styles-glass.css`) and
 * no painting, since it is made of light rather than of a photograph. The six
 * classic looks follow, unchanged. The painted ones are generated from
 * `js/theme-paint.js` and arrive last: they are the loudest, and a school tablet
 * that has never been touched should open on glass, not on someone's artwork.
 */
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
    // Terminal used to be locked: it was dark with nothing to switch to. It now
    // ships a paper-white companion with the same monospace rules, so the
    // switch does something real here and is offered.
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

/** Is this a painted (plate-backed) theme? Used by the app to set `data-paint`. */
export function isPaintedStyle(id) {
  return PAINTED_THEMES.some((theme) => theme.id === id);
}

/** Is this the glass theme? It has a stylesheet of its own and no plate. */
export function isGlassTheme(id) {
  return isGlassStyle(String(id || ""));
}

/** The original look: the app with no `data-style` attribute at all. */
export const CLASSIC_STYLE = "minimal";

/**
 * What a device paints when nobody has chosen.
 *
 * Until 2.32.1 this was `minimal`, and that was the whole problem: a student who
 * opened the site after the painted edition shipped saw the same grey app they
 * had always seen, because the default was the one theme that is *not* painted.
 * All twelve paintings lived behind a Settings tab nobody had a reason to open.
 * The default is now the reference room — the most evenly measured ground, so it
 * is also the one that is safe to put any screen on top of.
 */
export const DEFAULT_STYLE = GLASS_THEME.id;

/**
 * The settings version at which the default changed.
 *
 * A migration that only changed the default constant would do nothing for anybody
 * who already had a saved setting, and a migration that overwrote a saved setting
 * would throw away a choice someone made on purpose. So the era is stored instead:
 * below 2, a value of `minimal` is indistinguishable from "never chose", and it is
 * moved to the new default once. Anything else the student picked is left alone,
 * forever. `minimal` is still there, under its own name, for anyone who wants it.
 */
export const STYLE_ERA = 3;

/**
 * Bring a stored style choice up to the current era.
 *
 * Returns the style to use and whether this device was moved, so the app can say
 * so once in a toast rather than silently restyling somebody's screen.
 */
export function migrateStyleChoice({ style = "", era = 0 } = {}) {
  const chosen = String(style || "");
  const generation = Number(era) || 0;
  if (generation >= STYLE_ERA) return { style: normalizeStyle(chosen), changed: false, era: STYLE_ERA };
  // Before an era was recorded, a value can only be an old default rather than a
  // deliberate choice, because the newer themes did not exist when it was written.
  //   era 0/1: `minimal` was the default        -> move to the current default
  //   era 2:   `rain` was the default           -> move to the current default
  // Anything else is a choice, and a choice is never overwritten.
  const oldDefaults = !chosen || chosen === CLASSIC_STYLE || chosen === "rain";
  return { style: oldDefaults ? DEFAULT_STYLE : normalizeStyle(chosen), changed: oldDefaults, era: STYLE_ERA };
}

/**
 * The look a brand-new device starts in, before the student has chosen one.
 *
 * The school can set this once (the `SCHOOL_DEFAULT_STYLE` environment variable
 * on the server, reported by `/api/health`); a student who picks a style keeps
 * it on that device. Deliberately per device and not per account: the same
 * student may use a projector laptop and a phone, and a shared classroom tablet
 * should not carry one student's taste to the next.
 */
export const SCHOOL_DEFAULT_STYLE = DEFAULT_STYLE;

/** A style by id, falling back to the default instead of throwing. */
export function themeById(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES.find((theme) => theme.id === DEFAULT_STYLE);
}

/** Is this a style we ship? Used before saving a preference. */
export function isKnownStyle(id) {
  return THEMES.some((theme) => theme.id === id);
}

/** Only keep a style that exists, so a stale saved value cannot blank the app. */
export function normalizeStyle(id) {
  return isKnownStyle(String(id || "")) ? String(id) : DEFAULT_STYLE;
}

/**
 * Can the light/dark switch do anything in this style?
 *
 * The four paper styles pin their own single palette — a light theme with a
 * second palette stops being that theme. Offering a switch there would be a
 * control that does nothing, so the app greys it out and says why instead of
 * pretending. Minimal and Terminal both carry a real pair.
 */
export function themeSupportsSwitch(id) {
  return Boolean(themeById(id).switchable);
}

/** One plain sentence explaining the greyed-out switch, for that style. */
export function switchLockedReason(id) {
  const theme = themeById(id);
  if (themeSupportsSwitch(theme.id)) return "";
  return `${theme.name} sets its own fixed palette, so light/dark does not apply here. Choose Minimal to switch themes.`;
}

/**
 * Which style this device should paint.
 *
 * Order: what the student chose on this device, then the school's default, then
 * Minimal. A stored value always wins — a school default is a starting point,
 * never something that overwrites a choice someone already made.
 */
export function resolveStyle({ stored = "", schoolDefault = "" } = {}) {
  if (isKnownStyle(String(stored || ""))) return String(stored);
  if (isKnownStyle(String(schoolDefault || ""))) return String(schoolDefault);
  return SCHOOL_DEFAULT_STYLE;
}

/**
 * Relative luminance and contrast, so "is this readable?" is a measurement.
 * WCAG 2.2 AA wants 4.5:1 for body text and 3:1 for large text.
 */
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

/**
 * Ink on surface, and ink on background, for one style — the two pairs that matter.
 *
 * These read the named `bg`/`surface`/`ink` fields rather than the preview
 * swatches, because the third swatch is the accent: a colour chosen to be seen in
 * small amounts, never to carry body text. (The first version of this file made
 * that mistake, and the test caught the gold on ivory at 3.9:1.)
 */
export function themeContrast(theme, scheme = "") {
  // A style with two palettes is measured twice; the light one is not a
  // decoration, so it gets the same AA check as the dark one.
  const palette = scheme === "light" && theme.light ? { ...theme, ...theme.light } : theme;
  return {
    onSurface: Math.round(contrast(palette.surface, palette.ink) * 100) / 100,
    onBackground: Math.round(contrast(palette.bg, palette.ink) * 100) / 100,
    accentOnSurface: Math.round(contrast(palette.surface, palette.accent) * 100) / 100,
  };
}

/** Every palette a style ships: its main one, plus a light twin when it has one. */
export function themePalettes(theme) {
  const list = [{ scheme: theme.scheme, ...theme }];
  if (theme.light) list.push({ scheme: "light", ...theme, ...theme.light });
  return list;
}
