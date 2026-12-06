
const REVEALED = "is-revealed";
let observer = null;
let reducedMotion = false;

function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
}

function markAll(root) {
  root?.querySelectorAll?.("[data-reveal]").forEach((element) => element.classList.add(REVEALED));
}

export function watchBackgroundVisibility(doc = globalThis.document) {
  if (!doc?.documentElement) return () => {};
  const update = () => { doc.documentElement.dataset.backgroundPaused = doc.hidden ? "1" : "0"; };
  update();
  doc.addEventListener?.("visibilitychange", update);
  return () => { doc.removeEventListener?.("visibilitychange", update); delete doc.documentElement.dataset.backgroundPaused; };
}
let stopBackgroundVisibility = () => {};

export function initMotion({ root = globalThis.document } = {}) {
  stopBackgroundVisibility();
  observer?.disconnect();
  observer = null;
  const stopBackground = watchBackgroundVisibility();
  stopBackgroundVisibility = stopBackground;
  reducedMotion = prefersReducedMotion();
  if (!root || reducedMotion || typeof globalThis.IntersectionObserver === "undefined") {
    markAll(root);
    return stopBackground;
  }
  observer?.disconnect();
  observer = new globalThis.IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add(REVEALED);
        observer?.unobserve(entry.target);
      }
    },
    { threshold: 0.06, rootMargin: "0px 0px -48px 0px" },
  );
  const elements = [...root.querySelectorAll("[data-reveal]")];
  elements.forEach((element, index) => {
    element.style.setProperty("--reveal-delay", `${Math.min(index, 8) * 45}ms`);
    element.classList.add("will-reveal");
    observer.observe(element);
  });
  revealVisible(root);
  return () => { observer?.disconnect(); stopBackground(); };
}

export function revealVisible(root = globalThis.document) {
  if (!root || reducedMotion || !observer) {
    markAll(root);
    return;
  }
  const height = globalThis.innerHeight || 800;
  const visible = [];
  root.querySelectorAll?.("[data-reveal]:not(.is-revealed)").forEach((element) => {
    const rect = element.getBoundingClientRect?.();
    if (!rect || (rect.top < height * 0.92 && rect.bottom > -40)) {
      visible.push(element);
    }
  });
  for (const element of visible) {
    element.classList.add(REVEALED);
    observer.unobserve(element);
  }
}

export function pulseElement(element) {
  if (!element || reducedMotion) return;
  element.classList.remove("premium-pulse");
  void element.offsetWidth;
  element.classList.add("premium-pulse");
  globalThis.setTimeout?.(() => element.classList.remove("premium-pulse"), 700);
}
