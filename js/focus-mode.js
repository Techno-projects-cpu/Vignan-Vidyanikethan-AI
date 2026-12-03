/**
 * Focus session — a screen lock for the app.
 *
 * What this is: the student picks any length in minutes, the app goes full
 * screen, every way of leaving the current screen is closed, and nothing opens
 * again until the timer runs out. The only permitted exit is holding the stop
 * button for two seconds, and that exit is written down.
 *
 * What this is not: a phone lock. A web page cannot stop the student opening
 * another app, and Android actively blocks apps that try. That limit is stated
 * in the interface rather than hidden (FOCUS_LIMIT), because a feature that
 * pretends to lock more than it can would be the one dishonest thing here.
 *
 * The rules are pure and live in one place so they can be tested without a
 * browser: what a valid length is, how much time is left, what counts as a
 * break, and what is written down when it finishes.
 */

export const FOCUS_KEY = "vignan.focus-session.v1";
export const FOCUS_HISTORY_KEY = "vignan.focus-history.v1";

/** A session must be long enough to mean something and short enough to matter. */
export const FOCUS_MIN_MINUTES = 1;
export const FOCUS_MAX_MINUTES = 180;
export const FOCUS_DEFAULT_MINUTES = 25;

/** How long the stop button must be held. Long enough that a stray tap does nothing. */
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
    // A locked-down browser must not break the app.
  }
}

/** Anything the student types becomes a whole number of minutes in range. */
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

/** Start a session of any length, from wall-clock `at` (ms). */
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

/** Milliseconds left, never negative. */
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

/**
 * "4:25 pm" — when the session will end, so a student can decide before
 * starting whether the length suits the time they have.
 */
export function formatEnds(endsAt) {
  const ms = Number(endsAt);
  // A missing or unreadable time must print nothing. Falling back to 0 would
  // print midnight, which is a real time and therefore a real lie.
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const when = new Date(ms);
  if (Number.isNaN(when.getTime())) return "";
  return when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** 0 to 1, for a progress ring. A zero-length session reads as finished. */
export function fractionDone(session, at = Date.now()) {
  const total = (Number(session?.minutes) || 0) * 60_000;
  if (!total) return 1;
  return Math.min(1, Math.max(0, (total - remainingMs(session, at)) / total));
}

/**
 * The student left the tab.
 *
 * Counted once per departure, not once per hidden second: a student who
 * glances away for two seconds and one who answers a phone call both left
 * once, and inflating the second number would make the report a lie.
 */
export function markAway(session) {
  if (!session?.running) return session;
  return { ...session, interruptions: (session.interruptions || 0) + 1 };
}

/** The student came back. Coming back is not a break; leaving was. */
export function markBack(session, at = Date.now()) {
  if (!session?.running) return session;
  return { ...session, lastReturnAt: at };
}

/**
 * Close the session and produce what will be written down.
 *
 * `minutes` is measured, not assumed: a student who ended after four minutes
 * has not studied for twenty-five. A session that ran its full length is
 * capped at what was planned rather than at the clock drift afterwards.
 */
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

/** "25 min · 2 interruptions" — one line, honest, no score invented. */
export function summaryLine(result) {
  if (!result) return "";
  const minutes = Number(result.minutes) || 0;
  const count = Number(result.interruptions) || 0;
  if (!minutes) return count ? `Under a minute · left ${count}×` : "Under a minute";
  const interruption = count === 1 ? "1 interruption" : `${count} interruptions`;
  return count ? `${minutes} min · ${interruption}` : `${minutes} min · no interruptions`;
}

/** A sentence about the session that is true and still useful. */
export function verdict(result) {
  if (!result) return "";
  const count = Number(result.interruptions) || 0;
  if (count === 0) return "You stayed with it the whole time.";
  if (count === 1) return "One interruption. That is still a focused session.";
  return `${count} interruptions. Try putting the phone face down next time.`;
}

/** Persist the finished session, and keep the running total for Progress. */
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

/** Total focused minutes on this device, for the Progress screen. */
export function totalFocusMinutes(storage) {
  return readHistory(storage).reduce((sum, row) => sum + (Number(row.minutes) || 0), 0);
}
