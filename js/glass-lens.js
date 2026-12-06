/**
 * The rim lens of a slab of glass: real refraction, in Chromium.
 *
 *   import { fitGlass, liquidGlass } from this module (`js/glass-lens.js`);
 *
 * A flat sheet of frosted glass looks like fog. What makes a *slab* read as
 * glass is the rim: near the edge the backdrop bends inward and splits slightly
 * into colour, so what is behind the panel slides as you look across it. That
 * bend cannot be written in CSS — it needs a displacement map — but it can be
 * done with one SVG filter and `backdrop-filter: url(#…)`, which Chromium draws.
 *
 * The algorithm is not mine. This file is adapted from **kubai087/glasswork**
 * (`lens.js`, MIT), which in turn ports the liquid-glass lens of Lumno's new tab
 * page. The upstream code is kept as it was, because it is subtle and correct:
 * a nine-slice lens, built once per rim size and shared by every surface, with a
 * bisection that places a point inside the rim's nested contours. What is new
 * here is only the part this project needs: `fitGlass()` decides *which*
 * surfaces get a lens, keeps the count down on a slow device, stops the moment
 * the app leaves the glass theme, and tears every filter down again.
 *
 * Licence: MIT. Copyright (c) kubai087 and contributors. See
 * docs/OPEN_SOURCE_CREDITS.md, which also records the one thing left out — the
 * upstream WebGL fallback for Safari and Firefox, because a phone in a classroom
 * should not pay for a second rendering path it cannot see.
 */



export const LENS_DEFAULTS = {
  rim: 40,
  edge: 1.1,
  power: 2.6,
  dispersion: 0.15,
  radius: null,
  corner: null,
  enabled: true,
  property: '--glass-lens',
};

export const ROUND_CORNER = 2;

const LENS_MIN_PX = 32;

const SETTLE_MS = 140;

const SVG = 'http://www.w3.org/2000/svg';

export function isLensSupported() {
  if (typeof CSS === 'undefined' || !CSS.supports?.('backdrop-filter', 'url(#a)')) return false;
  const ua = navigator.userAgent;
  return /Chrome\//.test(ua) && !/Firefox\//.test(ua);
}

export function cornerExponent(shape) {
  const value = String(shape || '').trim();
  if (value === 'squircle') return 4;
  const match = /^superellipse\(\s*([^)\s]+)\s*\)$/.exec(value);
  const k = match ? Number(match[1]) : Number.NaN;
  return Number.isFinite(k) && k >= 0 ? 2 ** k : ROUND_CORNER;
}

function rimStrength(depth, power) {
  return depth >= 1 ? 0 : (1 - Math.max(0, depth)) ** power;
}

function contourRadius(depth, radius, bezel) {
  if (radius >= bezel) return radius - depth * bezel;
  return (1 - depth) * (radius + (bezel - radius) * depth * (2 - depth));
}

function isWithinContour(x, y, depth, radius, bezel, corner) {
  const inset = depth * bezel;
  if (x < inset || y < inset) return false;
  const curve = contourRadius(depth, radius, bezel);
  const center = inset + curve;
  if (x >= center || y >= center) return true;
  return ((center - x) / curve) ** corner + ((center - y) / curve) ** corner <= 1;
}

function bendNearCorner(x, y, radius, bezel, corner, power) {
  if (isWithinContour(x, y, 1, radius, bezel, corner)) return [0, 0];
  let depth = 0;
  if (isWithinContour(x, y, 0, radius, bezel, corner)) {
    let low = 0;
    let high = 1;
    for (let step = 0; step < 14; step += 1) {
      const middle = (low + high) / 2;
      if (isWithinContour(x, y, middle, radius, bezel, corner)) low = middle;
      else high = middle;
    }
    depth = low;
  }
  const strength = rimStrength(depth, power);
  const curve = contourRadius(depth, radius, bezel);
  const center = depth * bezel + curve;
  if (x < center && y < center && curve > 0) {
    const nx = Math.max(0, (center - x) / curve) ** (corner - 1);
    const ny = Math.max(0, (center - y) / curve) ** (corner - 1);
    const length = Math.hypot(nx, ny) || 1;
    return [(nx / length) * strength, (ny / length) * strength];
  }
  return x < y ? [strength, 0] : [0, strength];
}

export function rimDisplacement(x, y, width, height, { bezel, radius, corner = ROUND_CORNER, power = LENS_DEFAULTS.power }) {
  const rim = Math.min(bezel, height / 2, width / 2);
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const [inwardX, inwardY] = bendNearCorner(Math.min(x, width - x), Math.min(y, height - y), r, rim, corner, power);
  if (inwardX === 0 && inwardY === 0) return [0, 0];
  return [x < width / 2 ? inwardX : -inwardX, y < height / 2 ? inwardY : -inwardY];
}

function lensLayout(width, height, size) {
  const across = Math.max(1, width - size * 2);
  const down = Math.max(1, height - size * 2);
  return [
    [0, 0, size, size],
    [width - size, 0, size, size],
    [0, height - size, size, size],
    [width - size, height - size, size, size],
    [size, 0, across, size],
    [size, height - size, across, size],
    [0, size, size, down],
    [width - size, size, size, down],
  ];
}

function tilePixels(radius, bezel, corner, power) {
  const size = Math.max(1, Math.ceil(Math.max(radius, bezel)));
  const probe = size * 2 + 1;
  const geometry = { bezel, radius, corner, power };
  return {
    size,
    tiles: lensLayout(probe, probe, size).map(([left, top, w, h]) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const [dx, dy] = rimDisplacement(left + x + 0.5, top + y + 0.5, probe, probe, geometry);
          const i = (y * w + x) * 4;
          data[i] = Math.round(128 + dx * 127);
          data[i + 1] = Math.round(128 + dy * 127);
          data[i + 2] = 128;
          data[i + 3] = 255;
        }
      }
      return { width: w, height: h, data };
    }),
  };
}

const tileCache = new Map();
const TILE_CACHE_MAX = 48;

function lensTiles(radius, bezel, corner, power) {
  const key = `${radius}:${bezel}:${corner.toFixed(3)}:${power.toFixed(3)}`;
  let entry = tileCache.get(key);
  if (entry) {
    tileCache.delete(key);
    tileCache.set(key, entry);
    return entry;
  }
  const { size, tiles } = tilePixels(radius, bezel, corner, power);
  entry = Promise.all(tiles.map((tile) => {
    const canvas = document.createElement('canvas');
    canvas.width = tile.width;
    canvas.height = tile.height;
    const context = canvas.getContext('2d');
    const image = context.createImageData(tile.width, tile.height);
    image.data.set(tile.data);
    context.putImageData(image, 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png')).then(async (blob) => {
      const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
      const decoded = new Image();
      decoded.src = url;
      await decoded.decode().catch(() => {});
      return url;
    });
  })).then((urls) => ({ size, urls }));
  tileCache.set(key, entry);
  while (tileCache.size > TILE_CACHE_MAX) tileCache.delete(tileCache.keys().next().value);
  return entry;
}

function node(tag, attrs, parent) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  parent?.append(el);
  return el;
}

let filterCount = 0;

function buildFilter(width, height, tiles, split) {
  const id = `liquid-glass-lens-${++filterCount}`;
  const host = node('svg', {
    'aria-hidden': 'true', width: 0, height: 0,
    style: 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none',
  });
  const filter = node('filter', {
    id, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB', x: 0, y: 0, width, height,
  }, host);
  node('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' }, filter);
  const rects = lensLayout(width, height, tiles.size);
  const pieces = rects.map(([x, y, w, h], index) => node('feImage', {
    href: tiles.urls[index], preserveAspectRatio: 'none', x, y, width: w, height: h, result: `t${index}`,
  }, filter));
  const merge = node('feMerge', { result: 'map' }, filter);
  node('feMergeNode', { in: 'flat' }, merge);
  rects.forEach((_, index) => node('feMergeNode', { in: `t${index}` }, merge));
  const passes = [];
  const pass = () => {
    passes.push({
      el: node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', scale: 0 }, filter),
    });
  };
  if (split) {
    ['r', 'g', 'b'].forEach((name, channel) => {
      pass();
      const keep = Array.from({ length: 20 }, (_, cell) => Number(cell === channel * 6 || cell === 18)).join(' ');
      node('feColorMatrix', { type: 'matrix', values: keep, result: name }, filter);
    });
    node('feBlend', { in: 'r', in2: 'g', mode: 'screen' }, filter);
    node('feBlend', { in2: 'b', mode: 'screen' }, filter);
  } else {
    pass();
  }
  document.body.append(host);
  return { id, host, filter, pieces, passes, tiles };
}

function placeFilter(lens, width, height) {
  lens.filter.setAttribute('width', width);
  lens.filter.setAttribute('height', height);
  lensLayout(width, height, lens.tiles.size).forEach(([x, y, w, h], index) => {
    const piece = lens.pieces[index];
    piece.setAttribute('x', x);
    piece.setAttribute('y', y);
    piece.setAttribute('width', w);
    piece.setAttribute('height', h);
  });
}

export function liquidGlass(el, options = {}) {
  let opts = { ...LENS_DEFAULTS, ...options };
  const supported = isLensSupported();
  let current = null;
  let token = 0;
  let frame = 0;
  let lastChange = 0;
  let settle = 0;
  let observer = null;
  const api = {
    supported,
    bezel: 0,
    update(next = {}) {
      opts = { ...opts, ...next };
      schedule();
    },
    refresh: () => schedule(),
    destroy,
  };
  if (!supported) {
    api.update = () => {};
    api.refresh = () => {};
    api.destroy = () => {};
    return api;
  }

  function clear() {
    token += 1;
    el.style.removeProperty(opts.property);
    current?.lens.host.remove();
    current = null;
  }

  function setScale(lens, bezel) {
    const scale = 2 * opts.edge * bezel;
    const split = lens.passes.length > 1;
    lens.passes.forEach((p, channel) => {
      const share = split ? 1 + (1 - channel) * opts.dispersion : 1;
      p.el.setAttribute('scale', (scale * share).toFixed(1));
    });
  }

  async function fit() {
    frame = 0;
    const width = Math.round(el.offsetWidth);
    const height = Math.round(el.offsetHeight);
    if (!opts.enabled || width < LENS_MIN_PX || height < LENS_MIN_PX) {
      clear();
      return;
    }
    const style = getComputedStyle(el);
    const cssRadius = Number.parseFloat(style.borderTopLeftRadius) || 0;
    const radius = Math.round(Math.min(opts.radius ?? cssRadius, width / 2, height / 2));
    const corner = opts.corner ?? cornerExponent(style.getPropertyValue('corner-top-left-shape'));
    const bezel = Math.round(Math.max(4, Math.min(opts.rim, Math.min(width, height) / 3.5)));
    const split = opts.dispersion > 0;
    const key = `${radius}:${bezel}:${corner.toFixed(3)}:${opts.power.toFixed(3)}:${split}`;
    api.bezel = bezel;
    if (current?.key === key) {
      if (current.width !== width || current.height !== height) {
        placeFilter(current.lens, width, height);
        current.width = width;
        current.height = height;
      }
      setScale(current.lens, bezel);
      return;
    }
    const now = performance.now();
    const settling = current && now - lastChange < SETTLE_MS;
    lastChange = now;
    if (settling) {
      if (current.width !== width || current.height !== height) {
        placeFilter(current.lens, width, height);
        current.width = width;
        current.height = height;
      }
      setScale(current.lens, bezel);
      clearTimeout(settle);
      settle = setTimeout(schedule, SETTLE_MS);
      return;
    }
    if (current && (current.width !== width || current.height !== height)) {
      placeFilter(current.lens, width, height);
      current.width = width;
      current.height = height;
      setScale(current.lens, bezel);
    }
    const mine = ++token;
    const tiles = await lensTiles(radius, bezel, corner, opts.power);
    if (mine !== token) return;
    const lens = buildFilter(width, height, tiles, split);
    setScale(lens, bezel);
    const previous = current;
    current = { key, lens, width, height };
    el.style.setProperty(opts.property, `url(#${lens.id})`);
    if (previous) requestAnimationFrame(() => requestAnimationFrame(() => previous.lens.host.remove()));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(fit);
  }

  observer = new ResizeObserver(schedule);
  observer.observe(el);

  function destroy() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    clear();
  }

  schedule();
  return api;
}

export const GLASS_SELECTOR = [
  ".gg-seg",
  ".app-menu-panel",
  ".auth-gate-panel",
  ".command-panel",
  ".sidebar",
  ".composer",
  ".panel",
  ".card",
  ".sheet-panel",
  ".friends-panel",
  ".play-panel",
  ".exam-panel",
  ".section-toolbar",
  ".premium-hero",
  ".page-head",
].join(", ");

const MAX_LENSES = 24;

function lensesAllowed() {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  if (root.dataset.lite === "1") return false;
  if (root.dataset.style !== "glass") return false;
  try {
    if (window.matchMedia?.("(prefers-reduced-transparency: reduce)").matches) return false;
  } catch {   }
  return true;
}

let controller = null;

export function fitGlass(root = document.body, { selector = GLASS_SELECTOR, options = {} } = {}) {
  stopGlass();
  if (!lensesAllowed() || !isLensSupported()) return stopGlass;

  const lenses = new Map();
  const pending = new Set();

  let active = true;
  let frame = 0;
  const drain = () => {
    frame = 0;
    if (!active || !lensesAllowed()) return;
    const el = pending.values().next().value;
    pending.delete(el);
    if (el?.isConnected && el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility !== "hidden") {
      try {
        lenses.set(el, liquidGlass(el, { rim: 38, edge: 1.3, power: 2.2, dispersion: 0.26, ...options }));
      } catch {   }
    }
    if (pending.size) frame = requestAnimationFrame(drain);
  };
  const attach = (el) => {
    if (!active || lenses.has(el) || pending.has(el) || lenses.size + pending.size >= MAX_LENSES) return;
    if (!el.offsetWidth || !el.offsetHeight) return;
    if (getComputedStyle(el).visibility === "hidden") return;
    pending.add(el);
    if (!frame) frame = requestAnimationFrame(drain);
  };

  const detach = (el) => {
    pending.delete(el);
    const lens = lenses.get(el);
    if (!lens) return;
    try { lens.destroy(); } catch {   }
    lenses.delete(el);
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) attach(entry.target);
      else detach(entry.target);
    }
  }, { rootMargin: "240px" });

  const seen = new Set();
  const watch = (el) => {
    if (seen.has(el)) return;
    seen.add(el);
    observer.observe(el);
  };
  const scan = (subtree = root) => {
    if (!lensesAllowed()) { stopGlass(); return; }
    if (subtree.matches?.(selector)) watch(subtree);
    subtree.querySelectorAll?.(selector).forEach(watch);
  };

  const mutations = new MutationObserver((records) => {
    if (!active) return;
    for (const record of records) {
      for (const added of record.addedNodes) scan(added);
    }
    if (records.some(record => record.removedNodes.length)) {
      for (const el of seen) {
        if (root.contains(el)) continue;
        detach(el);
        observer.unobserve(el);
        seen.delete(el);
      }
    }
  });

  scan();
  mutations.observe(root, { childList: true, subtree: true });

  controller = () => {
    active = false;
    cancelAnimationFrame(frame);
    seen.clear();
    observer.disconnect();
    mutations.disconnect();
    for (const el of [...lenses.keys()]) detach(el);
    lenses.clear();
    pending.clear();
  };
  return controller;
}

export function stopGlass() {
  if (controller) {
    const run = controller;
    controller = null;
    run();
  }
}
