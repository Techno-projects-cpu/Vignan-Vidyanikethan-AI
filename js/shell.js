
export function historyItems(messages = [], { limit = 40, maxLength = 120 } = {}) {
  const asked = (Array.isArray(messages) ? messages : [])
    .filter((message) => message && message.role === "user" && String(message.content || "").trim())
    .reverse();
  return asked.slice(0, Math.max(0, limit)).map((message) => {
    const full = String(message.content || "").trim();
    const text = full.length > maxLength ? `${full.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…` : full;
    return { text, full, when: timestampLabel(message.createdAt) };
  });
}

export function timestampLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
}

export function badgeText(value) {
  const text = String(value ?? "").trim();
  return text === "" || text === "0" ? "" : text;
}

export function chatStarters(cards = [], { hasConversation = false, limit = 4 } = {}) {
  if (hasConversation) return [];
  return (Array.isArray(cards) ? cards : []).slice(0, Math.max(0, limit));
}

export function hasConversation(messages = []) {
  return (Array.isArray(messages) ? messages : []).some((message) => message?.role === "user");
}

export function edgeSwipeIntent({
  startX,
  startY,
  x,
  y,
  width,
  rtl = false,
  open = false,
  edgeZone = 28,
  threshold = 48,
} = {}) {
  if (![startX, startY, x, y, width].every((value) => Number.isFinite(value))) return null;
  if (width <= 0) return null;
  const fromEdge = rtl ? startX >= width - edgeZone : startX <= edgeZone;
  if (!open && !fromEdge) return null;
  const dx = x - startX;
  const dy = y - startY;
  if (Math.abs(dy) >= Math.abs(dx)) return null;
  if (open) return (rtl ? dx >= threshold : dx <= -threshold) ? "close" : null;
  return (rtl ? dx <= -threshold : dx >= threshold) ? "open" : null;
}

export function bindEdgeSwipe(target, {
  onOpen,
  onClose,
  isOpen = () => false,
  rtl = () => false,
  zone = 28,
  threshold = 48,
  width = () => 1024,
} = {}) {
  if (!target || typeof target.addEventListener !== "function") return () => {};
  let start = null;
  const end = () => { start = null; };
  const onStart = (event) => {
    const touches = event?.touches;
    if (!touches || touches.length !== 1) { end(); return; }
    const touch = touches[0];
    if (!Number.isFinite(touch?.clientX) || !Number.isFinite(touch?.clientY)) { end(); return; }
    start = {
      startX: touch.clientX,
      startY: touch.clientY,
      open: Boolean(isOpen()),
      rtl: Boolean(rtl()),
    };
  };
  const onMove = (event) => {
    if (!start) return;
    const touch = event?.touches?.[0];
    if (!touch) return;
    const intent = edgeSwipeIntent({
      ...start,
      x: touch.clientX,
      y: touch.clientY,
      width: width(),
      edgeZone: zone,
      threshold,
    });
    if (!intent) return;
    end();
    if (intent === "open") { if (typeof onOpen === "function") onOpen(); }
    else if (typeof onClose === "function") onClose();
  };
  const options = { passive: true };
  target.addEventListener("touchstart", onStart, options);
  target.addEventListener("touchmove", onMove, options);
  target.addEventListener("touchend", end, options);
  target.addEventListener("touchcancel", end, options);
  return () => {
    if (typeof target.removeEventListener !== "function") return;
    target.removeEventListener("touchstart", onStart);
    target.removeEventListener("touchmove", onMove);
    target.removeEventListener("touchend", end);
    target.removeEventListener("touchcancel", end);
  };
}

export function viewportBox({ viewportHeight, viewportOffset, innerHeight } = {}) {
  const window_ = Number.isFinite(innerHeight) && innerHeight > 0 ? Math.round(innerHeight) : 0;
  const visible = Number.isFinite(viewportHeight) && viewportHeight > 120 ? Math.round(viewportHeight) : 0;
  const offset = Number.isFinite(viewportOffset) && viewportOffset > 0 ? Math.round(viewportOffset) : 0;
  const gap = window_ && visible ? Math.max(0, window_ - visible) : 0;

  if (gap < KEYBOARD_MIN) {
    return { height: window_ ? `${window_}px` : "100dvh", top: "0px", keyboard: 0 };
  }
  return { height: `${visible}px`, top: `${offset}px`, keyboard: gap };
}

export const KEYBOARD_MIN = 120;

export const APP_ROUTES = Object.freeze({start:"/",ask:"/ai",library:"/library",quiz:"/quiz",exam:"/exam",flashcards:"/flashcards",code:"/code",progress:"/progress",friends:"/friends",chat:"/hall",play:"/play",studio:"/studio",settings:"/settings"});
export function viewFromUrl(href) {
  const url = new URL(href);
  const legacy = url.searchParams.get("view");
  if (Object.hasOwn(APP_ROUTES, legacy)) return legacy;
  if (url.searchParams.get("ask")) return "ask";
  const rawPath = url.pathname.replace(/\/$/, "") || "/";
  const path = rawPath === "/ask" ? "/ai" : rawPath;
  return Object.keys(APP_ROUTES).find(view => APP_ROUTES[view] === path) || "start";
}
export function viewUrl(href, view) {
  const url = new URL(href);
  url.pathname = Object.hasOwn(APP_ROUTES, view) ? APP_ROUTES[view] : APP_ROUTES.start;
  url.searchParams.delete("view");
  return url;
}
