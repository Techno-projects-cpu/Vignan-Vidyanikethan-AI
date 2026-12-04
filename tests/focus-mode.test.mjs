import test from "node:test";
import assert from "node:assert/strict";
import {
  FOCUS_DEFAULT_MINUTES,
  FOCUS_HOLD_MS,
  FOCUS_LIMIT,
  FOCUS_MAX_MINUTES,
  FOCUS_MIN_MINUTES,
  clampMinutes,
  defaultSession,
  finishSession,
  formatEnds,
  fractionDone,
  hasEnded,
  markAway,
  markBack,
  readHistory,
  remainingLabel,
  remainingMs,
  saveResult,
  startSession,
  summaryLine,
  totalFocusMinutes,
  verdict,
} from "../js/focus-mode.js";

/** A tiny stand-in for localStorage, so the tests never touch a browser. */
function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

const T0 = Date.UTC(2026, 11, 2, 10, 0, 0);

test("any length the student types becomes a session of that length", () => {
  assert.equal(startSession(37, T0).minutes, 37);
  assert.equal(remainingMs(startSession(37, T0), T0), 37 * 60_000);
  assert.equal(remainingLabel(startSession(37, T0), T0), "37:00");
  assert.equal(startSession(90, T0).minutes, 90);
});

test("a bad or out-of-range length is corrected, never accepted as nonsense", () => {
  assert.equal(clampMinutes(0), FOCUS_DEFAULT_MINUTES);
  assert.equal(clampMinutes(-5), FOCUS_DEFAULT_MINUTES);
  assert.equal(clampMinutes("abc"), FOCUS_DEFAULT_MINUTES);
  assert.equal(clampMinutes(""), FOCUS_DEFAULT_MINUTES);
  assert.equal(clampMinutes(4.9), 4, "fractions become whole minutes");
  assert.equal(clampMinutes(9999), FOCUS_MAX_MINUTES);
  assert.equal(clampMinutes(0.4), FOCUS_DEFAULT_MINUTES, "below one minute is not a session");
  assert.equal(FOCUS_MIN_MINUTES, 1);
});

test("a session over an hour shows hours in the timer instead of 3 digits of minutes", () => {
  const session = startSession(90, T0);
  assert.equal(remainingLabel(session, T0), "1:30:00");
  assert.equal(remainingLabel(session, T0 + 30 * 60_000), "1:00:00");
});

test("the timer reaches zero and stops there", () => {
  const session = startSession(15, T0);
  assert.equal(remainingMs(session, T0 + 15 * 60_000), 0);
  assert.equal(remainingLabel(session, T0 + 99 * 60_000), "00:00");
  assert.equal(hasEnded(session, T0 + 15 * 60_000), true);
  assert.equal(hasEnded(session, T0 + 60_000), false);
});

test("the progress ring fills exactly as the time is spent", () => {
  const session = startSession(20, T0);
  assert.equal(fractionDone(session, T0), 0);
  assert.equal(fractionDone(session, T0 + 10 * 60_000), 0.5);
  assert.equal(fractionDone(session, T0 + 20 * 60_000), 1);
  assert.equal(fractionDone(defaultSession(), T0), 1, "no session reads as nothing left to do");
});

test("leaving once counts once, however long the departure lasts", () => {
  let session = startSession(25, T0);
  session = markAway(session);
  session = markAway(session);
  assert.equal(session.interruptions, 2);
  assert.equal(markAway({ ...session, running: false }).interruptions, 2, "a finished session takes no more marks");
});

test("coming back is not itself a break", () => {
  const session = markBack(startSession(25, T0), T0 + 60_000);
  assert.equal(session.lastReturnAt, T0 + 60_000);
  assert.equal(session.interruptions, 0);
});

test("the summary says what happened without inventing a score", () => {
  assert.equal(summaryLine({ minutes: 25, interruptions: 0 }), "25 min · no interruptions");
  assert.equal(summaryLine({ minutes: 25, interruptions: 1 }), "25 min · 1 interruption");
  assert.equal(summaryLine({ minutes: 25, interruptions: 3 }), "25 min · 3 interruptions");
  assert.equal(summaryLine({ minutes: 0, interruptions: 2 }), "Under a minute · left 2×");
  assert.equal(summaryLine(null), "");
});

test("a session that ended early records the time actually spent", () => {
  const session = startSession(25, T0);
  const result = finishSession(session, T0 + 4 * 60_000);
  assert.equal(result.minutes, 4, "four minutes studied, not twenty-five claimed");
  assert.equal(result.planned, 25);
  assert.equal(result.completed, false);
});

test("a session that ran its full length is marked complete and not over-counted", () => {
  const result = finishSession(startSession(25, T0), T0 + 40 * 60_000);
  assert.equal(result.minutes, 25, "capped at what was planned");
  assert.equal(result.completed, true);
});

test("the verdict never flatters a session with many interruptions", () => {
  assert.match(verdict({ interruptions: 0 }), /whole time/i);
  assert.match(verdict({ interruptions: 1 }), /still a focused session/i);
  assert.match(verdict({ interruptions: 5 }), /5 interruptions/i);
});

test("history survives a broken or hostile storage", () => {
  const storage = memoryStorage();
  storage.setItem("vignan.focus-history.v1", "{not json");
  assert.deepEqual(readHistory(storage), []);
  storage.setItem("vignan.focus-history.v1", JSON.stringify([{ minutes: "x" }, null, { minutes: 25 }]));
  assert.deepEqual(readHistory(storage), [{ minutes: 25 }]);
});

test("finished sessions are saved newest first and total correctly", () => {
  const storage = memoryStorage();
  saveResult({ minutes: 25, interruptions: 0 }, storage);
  saveResult({ minutes: 15, interruptions: 1 }, storage);
  const history = readHistory(storage);
  assert.equal(history.length, 2);
  assert.equal(history[0].minutes, 15, "newest first");
  assert.equal(totalFocusMinutes(storage), 40);
});

test("history is capped so a year of sessions cannot fill the device", () => {
  const storage = memoryStorage();
  for (let i = 0; i < 40; i += 1) saveResult({ minutes: 1, interruptions: 0 }, storage);
  assert.equal(readHistory(storage).length, 30);
});

test("the end time is shown so a student can judge the length before starting", () => {
  const ends = T0 + 25 * 60_000;
  const label = formatEnds(ends);
  assert.match(label, /\d/, "a readable time, not an empty string");
  assert.ok(label.length <= 12, "short enough to sit on one line");
  assert.equal(formatEnds("nonsense"), "");
});

test("the stop button must be held, not tapped", () => {
  assert.equal(FOCUS_HOLD_MS, 2000, "a stray tap must not end a session");
  assert.ok(FOCUS_HOLD_MS > 1000);
});

test("the honest limit is stated to the student, and a fresh session is not running", () => {
  assert.match(FOCUS_LIMIT, /not the phone/i);
  assert.equal(defaultSession().running, false);
});
