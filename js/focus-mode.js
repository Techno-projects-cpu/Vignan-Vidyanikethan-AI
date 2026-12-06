export const FOCUS_KEY = "vignan.focus-session.v1";
export const FOCUS_HISTORY_KEY = "vignan.focus-history.v1";

export const FOCUS_MIN_MINUTES = 1;
export const FOCUS_MAX_MINUTES = 180;
export const FOCUS_DEFAULT_MINUTES = 25;

export const FOCUS_HOLD_MS = 2000;

export const FOCUS_LIMIT =
  "This locks the app, not the phone. Opening another app is still possible — that is the browser's limit, not a missing feature.";

export const FOCUS_ENDED = "Session complete. Every screen is open again.";

function storageOf(storage) {
  return storage === undefined ? globalThis.localStorage : storage;
}

function read(key, storage) {
  try {
    return storageOf(storage)?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
}

function write(key, value, storage) {
  try {
    const target = storageOf(storage);
    if (value === null) target?.removeItem?.(key);
    else target?.setItem?.(key, String(value));
  } catch {
  }
}

export function clampMinutes(value) {
  const number = Math.floor(Number(value));
  if (!Number.isFinite(number) || number <= 0) return FOCUS_DEFAULT_MINUTES;
  return Math.min(FOCUS_MAX_MINUTES, Math.max(FOCUS_MIN_MINUTES, number));
}

export function defaultSession() {
  return {
    startedAt: null,
    endsAt: null,
    minutes: 0,
    interruptions: 0,
    lastReturnAt: null,
    running: false,
  };
}

export function startSession(minutes = FOCUS_DEFAULT_MINUTES, at = Date.now()) {
  const safe = clampMinutes(minutes);
  return {
    startedAt: at,
    endsAt: at + safe * 60_000,
    minutes: safe,
    interruptions: 0,
    lastReturnAt: null,
    running: true,
  };
}

export function remainingMs(session, at = Date.now()) {
  if (!session?.running || !session?.endsAt) return 0;
  return Math.max(0, session.endsAt - at);
}

export function remainingLabel(session, at = Date.now()) {
  const total = Math.ceil(remainingMs(session, at) / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function hasEnded(session, at = Date.now()) {
  return Boolean(session?.running) && remainingMs(session, at) === 0;
}

export function formatEnds(endsAt) {
  const ms = Number(endsAt);
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const when = new Date(ms);
  if (Number.isNaN(when.getTime())) return "";
  return when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function fractionDone(session, at = Date.now()) {
  const total = (Number(session?.minutes) || 0) * 60_000;
  if (!total) return 1;
  return Math.min(1, Math.max(0, (total - remainingMs(session, at)) / total));
}

export function markAway(session) {
  if (!session?.running) return session;
  return { ...session, interruptions: (session.interruptions || 0) + 1 };
}

export function markBack(session, at = Date.now()) {
  if (!session?.running) return session;
  return { ...session, lastReturnAt: at };
}

export function finishSession(session, at = Date.now()) {
  const started = Number(session?.startedAt) || at;
  const planned = Number(session?.minutes) || 0;
  const elapsed = Math.max(0, Math.min(planned, Math.round((at - started) / 60_000)));
  return {
    startedAt: started,
    minutes: elapsed,
    planned,
    interruptions: Math.max(0, Number(session?.interruptions) || 0),
    completed: Boolean(session?.endsAt) && at >= session.endsAt,
    at,
  };
}

export function summaryLine(result) {
  if (!result) return "";
  const minutes = Number(result.minutes) || 0;
  const count = Number(result.interruptions) || 0;
  if (!minutes) return count ? `Under a minute · left ${count}×` : "Under a minute";
  const interruption = count === 1 ? "1 interruption" : `${count} interruptions`;
  return count ? `${minutes} min · ${interruption}` : `${minutes} min · no interruptions`;
}

export function verdict(result) {
  if (!result) return "";
  const count = Number(result.interruptions) || 0;
  if (count === 0) return "You stayed with it the whole time.";
  if (count === 1) return "One interruption. That is still a focused session.";
  return `${count} interruptions. Try putting the phone face down next time.`;
}

export function saveResult(result, storage) {
  const history = readHistory(storage);
  const next = [result, ...history].slice(0, 30);
  write(FOCUS_HISTORY_KEY, JSON.stringify(next), storage);
  return next;
}

export function readHistory(storage) {
  try {
    const parsed = JSON.parse(read(FOCUS_HISTORY_KEY, storage) || "[]");
    return Array.isArray(parsed) ? parsed.filter((row) => row && Number.isFinite(Number(row.minutes))) : [];
  } catch {
    return [];
  }
}

export function totalFocusMinutes(storage) {
  return readHistory(storage).reduce((sum, row) => sum + (Number(row.minutes) || 0), 0);
}
