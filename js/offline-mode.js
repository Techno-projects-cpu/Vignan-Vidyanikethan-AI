
export const OFFLINE_MODE_KEY = "vignan.offline-mode";

export const OFFLINE_MODE_NOTE =
  "Offline mode is on. Answers come only from the pages on this device: no web search, no friends or leaderboard.";

function read(key, storage) {
  try {
    return storage?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
}

function write(key, value, storage) {
  try {
    if (value === null) storage?.removeItem?.(key);
    else storage?.setItem?.(key, String(value));
    return true;
  } catch {
    return false;
  }
}

export function isOfflineMode(storage = globalThis.localStorage) {
  const value = read(OFFLINE_MODE_KEY, storage);
  return value === "1" || value === "true";
}

export function setOfflineMode(on, storage = globalThis.localStorage) {
  return write(OFFLINE_MODE_KEY, on ? "1" : null, storage);
}

export function networkAllowed({ offlineMode = false, webEnabled = true, online = true } = {}) {
  return Boolean(webEnabled) && !offlineMode && online;
}

export function offlineRefusal(action = "this") {
  return `${OFFLINE_MODE_LABEL} ${action} needs a connection, so it is switched off. Turn offline mode off in Settings to use it.`;
}

export const OFFLINE_MODE_LABEL = "Offline mode is on.";

export function blockInOfflineMode(storage = globalThis.localStorage) {
  if (!isOfflineMode(storage)) return false;
  const error = new Error(offlineRefusal("This"));
  error.offlineMode = true;
  return error;
}
