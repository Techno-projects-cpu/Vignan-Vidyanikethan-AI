
export const AVATAR_PATTERNS = ["plain", "diagonal", "dots", "grid", "ring", "stripes", "corner", "split"];

const PATTERN_PREFIX = "p";

export function hashName(text = "") {
  let hash = 2166136261;
  for (const char of String(text)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function avatarInitials(name = "") {
  const trimmed = String(name || "").trim();
  if (!trimmed) return "V";
  const letters = [...trimmed.matchAll(/[\p{L}\p{N}]/gu)].map((match) => match[0]);
  if (!letters.length) return "V";
  const first = letters[0];
  const second = letters.find((letter, index) => index > 0 && /[\p{L}\p{N}]/u.test(letter));
  return (second ? `${first}${second}` : first).toUpperCase();
}

export function avatarPattern(seedOrName = "", name = "") {
  const seed = String(seedOrName || "").trim().toLowerCase();
  if (seed.startsWith(PATTERN_PREFIX)) {
    const index = Number.parseInt(seed.slice(PATTERN_PREFIX.length), 10);
    if (Number.isInteger(index) && index >= 0 && index < AVATAR_PATTERNS.length) return AVATAR_PATTERNS[index];
  }
  return AVATAR_PATTERNS[hashName(name || seed) % AVATAR_PATTERNS.length];
}

export function avatarSeed(index) {
  const safe = Number.isInteger(index) ? Math.min(AVATAR_PATTERNS.length - 1, Math.max(0, index)) : 0;
  return `${PATTERN_PREFIX}${safe}`;
}

export function avatarSeedIndex(seed = "") {
  const text = String(seed || "").trim().toLowerCase();
  if (!text.startsWith(PATTERN_PREFIX)) return -1;
  const index = Number.parseInt(text.slice(PATTERN_PREFIX.length), 10);
  return Number.isInteger(index) && index >= 0 && index < AVATAR_PATTERNS.length ? index : -1;
}

export function decorateAvatar(node, { name = "", seed = "", online = false } = {}) {
  if (!node) return node;
  node.textContent = avatarInitials(name);
  node.dataset.avatar = avatarPattern(seed, name);
  node.classList.toggle("online", Boolean(online));
  node.setAttribute("aria-hidden", "true");
  return node;
}

export function renderAvatarSwatches({ name = "", seed = "", label = "Choose your avatar", onPick = null, id = "" } = {}) {
  const doc = globalThis.document;
  const wrap = doc.createElement("div");
  wrap.className = "avatar-swatches";
  if (id) wrap.id = id;
  wrap.setAttribute("role", "group");
  wrap.setAttribute("aria-label", label);
  const current = String(seed || "");
  AVATAR_PATTERNS.forEach((pattern, index) => {
    const value = avatarSeed(index);
    const swatch = doc.createElement("button");
    swatch.type = "button";
    swatch.className = "avatar-swatch";
    swatch.dataset.seed = value;
    decorateAvatar(swatch, { name, seed: value });
    swatch.setAttribute("aria-label", `${pattern} avatar`);
    swatch.setAttribute("aria-pressed", String(current === value));
    if (current === value) swatch.classList.add("active");
    swatch.addEventListener("click", async () => {
      if (swatch.disabled) return;
      for (const node of wrap.querySelectorAll("button")) node.disabled = true;
      try {
        await onPick?.(value);
      } finally {
        for (const node of wrap.querySelectorAll("button")) node.disabled = false;
      }
    });
    wrap.appendChild(swatch);
  });
  return wrap;
}
