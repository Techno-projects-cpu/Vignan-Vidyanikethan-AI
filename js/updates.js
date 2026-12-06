
export const RELEASE = new URL(import.meta.url).searchParams.get("v") || "dev";

export function parseCacheVersion(source = "") {
  const match = String(source || "").match(/vignan-vidyanikethan-ai-v(\d+)/);
  return match ? match[1] : "";
}

export function isNewer(remote, current) {
  const next = Number.parseInt(String(remote), 10);
  const now = Number.parseInt(String(current), 10);
  if (!Number.isFinite(next) || !Number.isFinite(now)) return false;
  return next > now;
}

export function shouldReloadNow({ busy = false } = {}) {
  return !busy;
}

export function startUpdateWatch(
  registration,
  { container = globalThis, retryMs = 2000, shouldWait = () => false } = {},
) {
  if (!registration) return () => {};
  const workers = container.navigator?.serviceWorker;
  if (!workers?.addEventListener) return () => {};

  let reloading = false;
  let updatePending = false;
  let retryTimer = 0;
  let stopped = false;
  let hadController = Boolean(workers.controller);

  const reload = () => {
    if (stopped || reloading || !updatePending) return;
    if (!shouldReloadNow({ busy: shouldWait() })) {
      container.clearTimeout?.(retryTimer);
      retryTimer = container.setTimeout(reload, retryMs);
      return;
    }
    reloading = true;
    container.location?.reload?.();
  };

  const onControlChange = () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    updatePending = true;
    reload();
  };

  const onVisibility = () => {
    if (container.document?.visibilityState === "hidden") reload();
  };

  const onOnline = () => {
    registration.update?.().catch?.(() => {});
  };

  workers.addEventListener("controllerchange", onControlChange);
  container.document?.addEventListener?.("visibilitychange", onVisibility);
  container.addEventListener?.("online", onOnline);

  return () => {
    stopped = true;
    container.clearTimeout?.(retryTimer);
    workers.removeEventListener?.("controllerchange", onControlChange);
    container.document?.removeEventListener?.("visibilitychange", onVisibility);
    container.removeEventListener?.("online", onOnline);
  };
}
