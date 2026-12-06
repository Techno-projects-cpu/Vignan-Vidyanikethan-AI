
export function readingState({ scrollTop = 0, scrollHeight = 0, clientHeight = 0 } = {}) {
  const travel = Math.max(0, Number(scrollHeight) - Number(clientHeight));
  const top = Math.max(0, Number(scrollTop) || 0);
  const fraction = travel > 1 ? Math.min(1, Math.max(0, top / travel)) : 0;
  return {
    fraction,
    percent: Math.round(fraction * 100),
    scrollable: travel > 1,
    remaining: Math.max(0, travel - top),
  };
}

export function shouldShowToTop(
  { scrollTop = 0, scrollHeight = 0, clientHeight = 0 } = {},
  { minPixels = 480, minRemaining = 320 } = {},
) {
  const state = readingState({ scrollTop, scrollHeight, clientHeight });
  if (!state.scrollable) return false;
  if (Number(scrollTop) < minPixels) return false;
  return state.remaining >= minRemaining;
}

export function windowScrollState(target = globalThis) {
  const doc = target.document;
  const element = doc?.documentElement;
  return {
    scrollTop: target.scrollY || element?.scrollTop || 0,
    scrollHeight: Math.max(element?.scrollHeight || 0, doc?.body?.scrollHeight || 0),
    clientHeight: target.innerHeight || element?.clientHeight || 0,
  };
}

export function prefersReducedMotion(target = globalThis) {
  try {
    return Boolean(target.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  } catch {
    return false;
  }
}

export const SHORTCUTS = [
  { keys: ["⌘", "K"], label: "Open the menu — every screen and action", id: "menu" },
  { keys: ["/"], label: "Jump to the question box", id: "focus-ask" },
  { keys: ["?"], label: "Show this list", id: "help" },
  { keys: ["T"], label: "Take the tour again", id: "tour" },
  { keys: ["Esc"], label: "Close a menu, dialog or the sources drawer", id: "escape" },
  { keys: ["Enter"], label: "Send the question (Shift + Enter for a new line)", id: "send" },
];

export function isTypingTarget(element) {
  if (!element) return false;
  const tag = String(element.tagName || "").toUpperCase();
  if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return true;
  if (element.isContentEditable) return true;
  return Boolean(element.closest?.('[role="dialog"], .command-overlay, .shortcuts-overlay, [contenteditable="true"]'));
}

export function shortcutForKey(event = {}) {
  const key = String(event.key || "");
  if (event.ctrlKey || event.metaKey) {
    if (key.toLowerCase() === "k") return "menu";
    return null;
  }
  if (event.altKey) return null;
  if (isTypingTarget(event.target)) {
    return key === "Escape" ? "escape" : null;
  }
  if (key === "/") return "focus-ask";
  if (key === "?") return "help";
  if (key === "t" || key === "T") return "tour";
  if (key === "Escape") return "escape";
  return null;
}

export function fitComposerHeight(
  { scrollHeight = 0, lineHeight = 24, border = 0 } = {},
  { minRows = 2, maxRows = 8 } = {},
) {
  const line = Math.max(1, Number(lineHeight) || 24);
  const edge = Math.max(0, Number(border) || 0) * 2;
  const needed = Math.max(0, Number(scrollHeight) || 0) - edge;
  const rows = Math.min(maxRows, Math.max(minRows, Math.ceil(needed / line)));
  return { height: rows * line + edge, rows, capped: Math.ceil(needed / line) > maxRows };
}

export function isComposingEnter(event = {}) {
  if (event.isComposing) return true;
  return event.keyCode === 229 || event.which === 229 || event.key === "Process";
}

export function shouldSendOnEnter(event = {}) {
  if (event.key !== "Enter") return false;
  if (event.shiftKey) return false;
  return !isComposingEnter(event);
}

export function focusableWithin(root) {
  if (!root?.querySelectorAll) return [];
  const selector = [
    "a[href]", "button:not([disabled])", "input:not([disabled])", "select:not([disabled])",
    "textarea:not([disabled])", '[tabindex]:not([tabindex="-1"])',
  ].join(",");
  return [...root.querySelectorAll(selector)].filter(
    (node) => !node.hidden && node.getAttribute?.("aria-hidden") !== "true",
  );
}

export function nextFocusTarget({ items = [], active = null, shift = false } = {}) {
  if (!items.length) return null;
  const first = items[0];
  const last = items[items.length - 1];
  const index = items.indexOf(active);
  if (index === -1) return shift ? last : first;
  if (shift && index === 0) return last;
  if (!shift && index === items.length - 1) return first;
  return null;
}
