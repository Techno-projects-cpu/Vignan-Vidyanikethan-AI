
export function parseHex(input) {
  const value = String(input || "").trim().replace(/^#/, "");
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) {
    throw new Error(`not a hex colour: ${input}`);
  }
  const pairs =
    value.length === 3 || value.length === 4
      ? [...value].map((char) => char + char)
      : value.match(/../g) || [];
  const [r, g, b, a] = pairs.map((pair) => parseInt(pair, 16));
  return [r, g, b, a === undefined ? 1 : Number((a / 255).toFixed(3))];
}

export function toHex([r, g, b]) {
  return `#${[r, g, b].map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0")).join("")}`;
}

export function toLinear(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function fromLinear(value) {
  const clamped = Math.max(0, Math.min(1, value));
  const srgb = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return srgb * 255;
}

export function luminance(hex) {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export function passesContrast(a, b, { large = false, level = "AA" } = {}) {
  const floor = level === "AAA" ? (large ? 4.5 : 7) : large ? 3 : 4.5;
  return contrast(a, b) >= floor;
}

export function toXyz(hex) {
  const [r, g, b] = parseHex(hex).slice(0, 3).map(toLinear);
  return [
    (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) * 100,
    (0.2126729 * r + 0.7151522 * g + 0.072175 * b) * 100,
    (0.0193339 * r + 0.119192 * g + 0.9503041 * b) * 100,
  ];
}

const WHITE_D65 = [95.047, 100.0, 108.883];

export function toLab(hex) {
  const [x, y, z] = toXyz(hex);
  const f = (value) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  const [fx, fy, fz] = [x / WHITE_D65[0], y / WHITE_D65[1], z / WHITE_D65[2]].map(f);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaEFromLab([L1, a1, b1], [L2, a2, b2]) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cbar ** 7 / (Cbar ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h1p = (Math.atan2(b1, a1p) * 180) / Math.PI + (a1p < 0 || b1 < 0 ? 360 : 0);
  const h2p = (Math.atan2(b2, a2p) * 180) / Math.PI + (a2p < 0 || b2 < 0 ? 360 : 0);
  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp / 2));
  const Lbar = (L1 + L2) / 2;
  const Cbarp = (C1p + C2p) / 2;
  let hbarp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hbarp += h1p + h2p < 360 ? 360 : -360;
    hbarp /= 2;
  }
  const T =
    1 -
    0.17 * Math.cos(rad(hbarp - 30)) +
    0.24 * Math.cos(rad(2 * hbarp)) +
    0.32 * Math.cos(rad(3 * hbarp + 6)) -
    0.2 * Math.cos(rad(4 * hbarp - 63));
  const dTheta = 30 * Math.exp(-(((hbarp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbarp ** 7 / (Cbarp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbar - 50) ** 2) / Math.sqrt(20 + (Lbar - 50) ** 2);
  const Sc = 1 + 0.045 * Cbarp;
  const Sh = 1 + 0.015 * Cbarp * T;
  const Rt = -Math.sin(rad(2 * dTheta)) * Rc;
  return Math.sqrt(
    (dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh),
  );
}

export function deltaE(a, b) {
  return deltaEFromLab(toLab(a), toLab(b));
}

export function lightness(hex) {
  return toLab(hex)[0];
}

export function composite(over, under) {
  const [r1, g1, b1, a] = parseHex(over);
  const [r2, g2, b2] = parseHex(under);
  return toHex([r1 * a + r2 * (1 - a), g1 * a + g2 * (1 - a), b1 * a + b2 * (1 - a)]);
}

export function worstContrast(ink, surfaces, options = {}) {
  let worst = { surface: "", ratio: Infinity };
  for (const surface of surfaces) {
    const ratio = contrast(ink, surface);
    if (ratio < worst.ratio) worst = { surface, ratio };
  }
  return worst;
}

export function balance([dominant, secondary, accent]) {
  const weights = [dominant.weight, secondary.weight, accent.weight];
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const share = weights.map((weight) => (weight / total) * 100);
  const off = [
    Math.abs(share[0] - 60),
    Math.abs(share[1] - 30),
    Math.abs(share[2] - 10),
  ];
  const tolerance = [8, 8, 5];
  const chroma = [dominant, secondary, accent].map(({ hex }) => Math.hypot(...toLab(hex).slice(1)));
  return {
    share: share.map((value) => Number(value.toFixed(1))),
    within: off.every((value, index) => value <= tolerance[index]),
    accentLeads: chroma[2] >= Math.max(chroma[0], chroma[1]),
    chroma: chroma.map((value) => Number(value.toFixed(1))),
  };
}

export function chroma(hex) {
  return Math.hypot(...toLab(hex).slice(1));
}

export function hue(hex) {
  const [, a, b] = toLab(hex);
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
}

export function hueDelta(a, b) {
  const difference = Math.abs(hue(a) - hue(b)) % 360;
  return difference > 180 ? 360 - difference : difference;
}

export function separation([a, b, c]) {
  return {
    dominantSecondary: Number(deltaE(a.hex, b.hex).toFixed(1)),
    secondaryAccent: Number(deltaE(b.hex, c.hex).toFixed(1)),
    dominantAccent: Number(deltaE(a.hex, c.hex).toFixed(1)),
  };
}

export function noiseDataUri({ size = 140, opacity = 0.05, seed = 7 } = {}) {
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const dots = Array.from({ length: 180 }, () => {
    const x = (random() * size).toFixed(1);
    const y = (random() * size).toFixed(1);
    const r = (0.4 + random() * 0.9).toFixed(2);
    return `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g fill="%23fff" opacity="${opacity}">${dots}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'")}")`;
}
