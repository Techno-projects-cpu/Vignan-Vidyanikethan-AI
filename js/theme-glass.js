
export const GLASS_THEME = {
  id: "glass",
  name: "Glass Morphism",
  note: "Blush, sand and lagoon behind white glass. The light theme: pink, beige, turquoise, and deep teal for anything live.",
  tags: ["glass", "light", "pastel", "default"],
  scheme: "light",
  switchable: false,

  bg: "#fdf7f2",
  surface: "#fffaf6",
  ink: "#221b28",
  accent: "#063a35",
  accentInk: "#ffffff",
  muted: "#3a323f",

  aurora: [
    { id: "blush", hex: "#f4b9c5", alpha: 0.26, at: ["14%", "22%"], r: ["46%", "42%"] },
    { id: "sand", hex: "#f0d9b6", alpha: 0.26, at: ["86%", "14%"], r: ["40%", "36%"] },
    { id: "lagoon", hex: "#8fd9d0", alpha: 0.26, at: ["72%", "90%"], r: ["48%", "42%"] },
    { id: "peach", hex: "#f8c9ae", alpha: 0.26, at: ["10%", "86%"], r: ["38%", "38%"] },
  ],

  glass: 0.34,
  blur: 8,
  saturate: 180,
  bright: 1.06,
  glassColour: "#fffaf6",

  wall: {
    room: "study-afternoon",
    veil: 0.26,
    fieldAlpha: 0.26,
  },
};

export function glassTint(alpha = GLASS_THEME.glass) {
  const hex = GLASS_THEME.glassColour.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function auroraColour(field) {
  const hex = field.hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${field.alpha})`;
}

export function auroraHex8(field) {
  return `${field.hex}${Math.round(field.alpha * 255).toString(16).padStart(2, "0")}`;
}

export function tintHex8(alpha = GLASS_THEME.glass) {
  return `${GLASS_THEME.glassColour}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
}

export function isGlassStyle(id) {
  return id === GLASS_THEME.id;
}

export function asGlassTheme(theme = GLASS_THEME) {
  return {
    id: theme.id,
    name: theme.name,
    note: theme.note,
    tags: theme.tags,
    scheme: theme.scheme,
    switchable: theme.switchable,
    bg: theme.bg,
    surface: theme.surface,
    ink: theme.ink,
    accent: theme.accent,
    swatches: [theme.bg, theme.accent, theme.aurora[0].hex],
    painted: false,
    glass: true,
  };
}
