import test from "node:test";
import assert from "node:assert/strict";
import {
  accuracy,
  currentStreak,
  defaultProgress,
  leaderboard,
  mergeServerProgress,
  readProgress,
  recordResult,
  resetProgress,
  streakMessage,
  topicMastery,
  unsyncedResults,
  writeProgress,
} from "../js/progress.js";

function result(overrides = {}) {
  return {
    id: "r1",
    date: "2026-10-27T10:00:00.000Z",
    day: "2026-10-27",
    topic: "Photosynthesis",
    percent: 80,
    score: 4,
    total: 5,
    xp: 50,
    topicBreakdown: [{ topic: "Photosynthesis", correct: 4, total: 5, percent: 80 }],
    ...overrides,
  };
}

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
}

test("recordResult starts a streak and accumulates XP", () => {
  let progress = defaultProgress();
  progress = recordResult(progress, result(), { day: "2026-10-27", profile: "Ananya" });
  assert.equal(progress.current, 1);
  assert.equal(progress.best, 1);
  assert.equal(progress.xp, 50);
  assert.equal(progress.totalQuizzes, 1);
  assert.equal(progress.history[0].profile, "Ananya");
  assert.equal(accuracy(progress), 80);
  assert.match(streakMessage(progress, "2026-10-27"), /1-day streak/);
});

test("streak increments on consecutive days and resets after a gap", () => {
  let progress = recordResult(defaultProgress(), result(), { day: "2026-10-27" });
  progress = recordResult(progress, result({ id: "r2" }), { day: "2026-10-28" });
  assert.equal(progress.current, 2);
  assert.equal(progress.best, 2);
  progress = recordResult(progress, result({ id: "r3" }), { day: "2026-10-28" });
  assert.equal(progress.current, 2, "same day does not double-count");
  progress = recordResult(progress, result({ id: "r4" }), { day: "2026-11-02" });
  assert.equal(progress.current, 1);
  assert.equal(progress.best, 2);
});

test("displayed streak expires after a missed day without waiting for another quiz", () => {
  const progress = recordResult(defaultProgress(), result(), { day: "2026-10-27" });
  assert.equal(currentStreak(progress, "2026-10-27"), 1);
  assert.equal(currentStreak(progress, "2026-10-28"), 1);
  assert.match(streakMessage(progress, "2026-10-28"), /today/i);
  assert.equal(currentStreak(progress, "2026-10-29"), 0);
  assert.match(streakMessage(progress, "2026-10-29"), /ended/i);
});

test("progress persists to an injected storage", () => {
  const storage = memoryStorage();
  const progress = recordResult(defaultProgress(), result(), { day: "2026-10-27" });
  writeProgress(progress, storage);
  assert.equal(readProgress(storage).xp, 50);
  assert.equal(resetProgress(storage).xp, 0);
});

test("topicMastery aggregates weak topics first", () => {
  const results = [
    result({ topicBreakdown: [{ topic: "Forces", correct: 1, total: 5, percent: 20 }] }),
    result({ id: "r2", topicBreakdown: [{ topic: "Forces", correct: 0, total: 5, percent: 0 }] }),
    result({ id: "r3", topicBreakdown: [{ topic: "Algebra", correct: 5, total: 5, percent: 100 }] }),
  ];
  const mastery = topicMastery(results);
  assert.equal(mastery[0].topic, "Forces");
  assert.equal(mastery[0].percent, 10);
  assert.equal(mastery[1].topic, "Algebra");
});

test("leaderboard ranks local profiles without a server", () => {
  const results = [
    result({ profile: "Ananya", percent: 80, xp: 50 }),
    result({ id: "r2", profile: "Ananya", percent: 90, xp: 60 }),
    result({ id: "r3", profile: "Kiran", percent: 70, xp: 40 }),
  ];
  const board = leaderboard(results);
  assert.equal(board[0].name, "Ananya");
  assert.equal(board[0].best, 90);
  assert.equal(board[0].quizzes, 2);
  assert.equal(board[0].average, 85);
  assert.equal(board[1].name, "Kiran");
});

test("progress works in memory when the browser blocks localStorage access", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked"); } });
  try {
    assert.equal(readProgress().xp, 0);
    assert.equal(writeProgress({ xp: 12 }).xp, 12);
    assert.equal(resetProgress().xp, 0);
    const flash = await import("../js/flashcards.js");
    assert.deepEqual(flash.readProgress(), {});
    assert.doesNotThrow(() => flash.writeProgress({}));
    const i18n = await import("../js/i18n.js");
    assert.equal(i18n.setLanguage("en", { root: null }), "en");
    assert.equal(i18n.initLanguage({ root: null }), "en");
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});

// ---------------------------------------------------------------------------
// Account sync. The bug these cover: every finished quiz was already being sent
// to the account, and nothing ever read it back, so two devices on one account
// showed two unrelated Progress screens. The tests below are mostly about the
// two ways a sync can lose a student's work: counting a quiz twice, or throwing
// away one taken while offline.
// ---------------------------------------------------------------------------

test("a quiz recorded on another device reaches this one", () => {
  const local = recordResult(defaultProgress(), { id: "a1", topic: "Cells", percent: 80, score: 8, total: 10, xp: 40 }, { day: "2026-12-01" });
  const account = {
    username: "stupidstudying",
    history: [
      { topic: "Cells", percent: 80, day: "2026-12-01", date: "2026-12-01T10:00:00Z" },
      { topic: "Water molecule", percent: 20, day: "2026-12-02", date: "2026-12-02T11:57:00Z" },
    ],
  };
  const { added, state } = mergeServerProgress(local, account);
  assert.equal(added.length, 1, "only the result this device had never seen is added");
  assert.equal(state.history.length, 2);
  // Ordered by `date`, which is when the result was saved, not by `day`, which is
  // when the quiz was taken. The device stamps its own save time, so the entry it
  // wrote most recently sorts first even though it covers the earlier day.
  assert.deepEqual(state.history.map((entry) => entry.topic).sort(), ["Cells", "Water molecule"]);
  assert.equal(state.totalQuizzes, 2, "both quizzes are counted");
});

test("a quiz that exists on both sides is counted once, with or without an id", () => {
  // The id only exists on results recorded after this change, and only reaches
  // the account if that request carried it. Matching on the id alone double-counted
  // exactly this case, which is why both keys are consulted.
  const local = recordResult(defaultProgress(), { id: "a1", topic: "Cells", percent: 80, score: 8, total: 10, xp: 40 }, { day: "2026-12-01" });
  const account = { history: [{ topic: "Cells", percent: 80, day: "2026-12-01", date: "2026-12-01T10:00:00Z" }] };
  const { added, state } = mergeServerProgress(local, account);
  assert.equal(added.length, 0, "the same quiz is not added twice");
  assert.equal(state.totalQuizzes, 1);
});

test("merging twice changes nothing, so a retry cannot inflate the numbers", () => {
  const local = recordResult(defaultProgress(), { id: "a1", topic: "Cells", percent: 80, score: 8, total: 10, xp: 40 }, { day: "2026-12-01" });
  const account = { history: [{ topic: "Other", percent: 60, day: "2026-12-02", date: "2026-12-02T09:00:00Z" }] };
  const once = mergeServerProgress(local, account);
  const twice = mergeServerProgress(once.state, account);
  assert.equal(twice.changed, false);
  assert.equal(twice.state.totalQuizzes, once.state.totalQuizzes, "no growth on a repeated sync");
});

test("a quiz taken offline is kept, and queued for upload", () => {
  const local = recordResult(defaultProgress(), { id: "offline1", topic: "Offline quiz", percent: 90, score: 9, total: 10, xp: 50 }, { day: "2026-12-02" });
  const account = { history: [{ topic: "Server quiz", percent: 50, day: "2026-12-02", date: "2026-12-02T09:00:00Z" }] };
  const { state } = mergeServerProgress(local, account);
  assert.equal(state.history.length, 2, "the offline result survives the merge");
  const pending = unsyncedResults(state.history, account);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].topic, "Offline quiz", "and is the one still to be sent");
});

test("a merged device still reports marks correct and accuracy", () => {
  // The account used to store only topic/percent/day/date. Restoring from it
  // produced "20%" beside "0 / 0 marks". A missing value must read as unknown,
  // never as zero, so accuracy is not computed from a hole.
  const account = { history: [{ topic: "Old entry", percent: 20, day: "2026-12-02", date: "2026-12-02T11:57:00Z" }] };
  const { state, added } = mergeServerProgress(defaultProgress(), account);
  assert.equal(added[0].score, null, "unknown stays unknown");
  assert.equal(added[0].total, null);
  assert.equal(state.totalQuestions, 0, "no marks are invented");
  assert.equal(accuracy(state), 0, "and accuracy does not divide by an invented total");
});

test("an empty account leaves the device untouched", () => {
  const local = recordResult(defaultProgress(), { id: "a1", topic: "Cells", percent: 80, score: 8, total: 10, xp: 40 }, { day: "2026-12-01" });
  const { changed, state } = mergeServerProgress(local, { history: [] });
  assert.equal(changed, false);
  assert.equal(state.totalQuizzes, 1);
  assert.equal(state.xp, 40);
});

test("sync sends only what the account has not seen", () => {
  const local = recordResult(defaultProgress(), { id: "a1", topic: "Cells", percent: 80, score: 8, total: 10, xp: 40 }, { day: "2026-12-01" });
  const account = { history: [{ topic: "Cells", percent: 80, day: "2026-12-01", resultId: "a1" }] };
  assert.equal(unsyncedResults(local.history, account).length, 0);
});
