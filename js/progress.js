/**
 * Study streak, XP, topic mastery and an opt-in, on-device leaderboard.
 * No accounts and no server: profiles are just names typed on this device.
 */

import { localDay, truncate } from "./util.js?v=124";

const PROGRESS_KEY = "vignan-study-ai.progress.v1";

export function defaultProgress() {
  return {
    current: 0,
    best: 0,
    lastDay: null,
    xp: 0,
    totalQuizzes: 0,
    totalCorrect: 0,
    totalQuestions: 0,
    history: [],
    updatedAt: null,
  };
}

export function readProgress(storage) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    const parsed = JSON.parse(target?.getItem(PROGRESS_KEY) || "null");
    return parsed ? { ...defaultProgress(), ...parsed, history: parsed.history || [] } : defaultProgress();
  } catch {
    return defaultProgress();
  }
}

export function writeProgress(state, storage) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    target?.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // Storage may be disabled; keep the in-memory state for this session.
  }
  return state;
}

export function dayDifference(a, b) {
  const first = new Date(`${a}T12:00:00`);
  const second = new Date(`${b}T12:00:00`);
  return Math.round((first - second) / 86400000);
}

/** Record one finished quiz. Returns a new state object (no mutation). */
export function recordResult(state = defaultProgress(), result = {}, { day = localDay(), profile = "Student" } = {}) {
  const previous = { ...defaultProgress(), ...state };
  const difference = previous.lastDay ? dayDifference(day, previous.lastDay) : Infinity;
  let current = previous.current;
  if (!previous.lastDay || difference <= 0) current = Math.max(1, previous.current || 0);
  else if (difference === 1) current = (previous.current || 0) + 1;
  else current = 1;

  const entry = {
    id: result.id,
    day,
    date: result.date || new Date().toISOString(),
    topic: truncate(result.topic || "Chapter quiz", 60),
    percent: Number(result.percent) || 0,
    score: Number(result.score) || 0,
    total: Number(result.total) || 0,
    xp: Number(result.xp) || 0,
    profile: String(profile || "Student").slice(0, 32),
  };

  return {
    ...previous,
    current,
    best: Math.max(previous.best || 0, current),
    lastDay: previous.lastDay && difference <= 0 ? previous.lastDay : day,
    xp: (previous.xp || 0) + entry.xp,
    totalQuizzes: (previous.totalQuizzes || 0) + 1,
    totalCorrect: (previous.totalCorrect || 0) + entry.score,
    totalQuestions: (previous.totalQuestions || 0) + entry.total,
    history: [entry, ...(previous.history || [])].slice(0, 60),
    updatedAt: new Date().toISOString(),
  };
}

export function accuracy(state = defaultProgress()) {
  return state.totalQuestions ? Math.round((state.totalCorrect / state.totalQuestions) * 100) : 0;
}

/** The stored streak expires if no quiz was completed today or yesterday. */
export function currentStreak(state = defaultProgress(), today = localDay()) {
  if (!state.lastDay || !Number.isFinite(dayDifference(today, state.lastDay))) return 0;
  const difference = dayDifference(today, state.lastDay);
  return difference >= 0 && difference <= 1 ? Math.max(0, Number(state.current) || 0) : 0;
}

export function streakMessage(state = defaultProgress(), today = localDay()) {
  const current = currentStreak(state, today);
  if (!current) return state.current ? "Your streak ended. Finish a quiz to start again." : "Finish a quiz to start your streak.";
  if (dayDifference(today, state.lastDay) === 1) return `Finish a quiz today to keep your ${current}-day streak.`;
  return `Quiz completed today · ${current}-day streak. Come back tomorrow.`;
}

/** Aggregate per-topic percentages from saved quiz results. */
export function topicMastery(results = []) {
  const map = new Map();
  for (const result of results) {
    for (const topic of result.topicBreakdown || []) {
      const entry = map.get(topic.topic) || { topic: topic.topic, correct: 0, total: 0 };
      entry.correct += topic.correct || 0;
      entry.total += topic.total || 0;
      map.set(topic.topic, entry);
    }
  }
  return [...map.values()]
    .map((entry) => ({ ...entry, percent: entry.total ? Math.round((entry.correct / entry.total) * 100) : 0 }))
    .sort((a, b) => a.percent - b.percent || b.total - a.total)
    .slice(0, 8);
}

/** A local leaderboard built only from results saved on this device. */
export function leaderboard(results = [], { limit = 8 } = {}) {
  const map = new Map();
  for (const result of results) {
    const name = String(result.profile || "Student").slice(0, 32);
    const entry = map.get(name) || { name, quizzes: 0, xp: 0, best: 0, totalPercent: 0 };
    entry.quizzes += 1;
    entry.xp += Number(result.xp) || 0;
    entry.best = Math.max(entry.best, Number(result.percent) || 0);
    entry.totalPercent += Number(result.percent) || 0;
    map.set(name, entry);
  }
  return [...map.values()]
    .map((entry) => ({ ...entry, average: Math.round(entry.totalPercent / Math.max(1, entry.quizzes)) }))
    .sort((a, b) => b.best - a.best || b.xp - a.xp)
    .slice(0, limit);
}

export function resetProgress(storage) {
  const fresh = defaultProgress();
  writeProgress(fresh, storage);
  return fresh;
}

/**
 * Fold the account's server-side history into this device's progress.
 *
 * Before this existed, a finished quiz was sent to the account and nothing was
 * ever read back. Two devices signed into one account therefore showed two
 * unrelated Progress screens: the server knew about both, and neither device
 * asked. The account is the only place that sees every device, so it is the
 * source of truth for anything that happened elsewhere; the device is the source
 * of truth for anything the server has not been told about yet.
 *
 * The rule, one line: an entry that exists only on the server is added to the
 * device, and an entry that exists in both is counted once. Nothing the device
 * already has is ever thrown away — a quiz you finished while offline is real,
 * and losing it to a sync would be worse than the bug being fixed.
 *
 * `localHistory` entries and server entries are matched on what identifies a
 * quiz: its id where both have one, otherwise topic + day + percent. The server
 * history is capped at ten entries by the database, so a device that has more
 * keeps them; the totals below are rebuilt from the union rather than taken from
 * the account, which is why a capped server list cannot shrink a device's XP.
 */
export function mergeServerProgress(local = defaultProgress(), account = {}) {
  const before = { ...defaultProgress(), ...local };
  const localHistory = Array.isArray(before.history) ? before.history : [];
  const serverHistory = Array.isArray(account?.history) ? account.history : [];
  const asDay = (value) => String(value || "").slice(0, 10);

  // An entry is known if EITHER key matches. The id is exact but only exists on
  // results recorded after this change and only reaches the server if that call
  // carried it; the content key works for everything else. Checking only the id
  // double-counted a quiz written by an older build (a local entry with an id, a
  // server entry without one), which is the exact failure this function exists
  // to prevent — so both are consulted and either is enough.
  const contentKey = (entry) =>
    `t:${asDay(entry?.day)}|${String(entry?.topic || "").slice(0, 60)}|${Number(entry?.percent) || 0}`;
  const keysOf = (entry) => {
    const keys = [contentKey(entry)];
    const id = entry?.id || entry?.resultId;
    if (id) keys.push(`id:${id}`);
    return keys;
  };

  const known = new Set(localHistory.flatMap(keysOf));
  const added = [];
  for (const entry of serverHistory) {
    if (keysOf(entry).some((key) => known.has(key))) continue;
    for (const key of keysOf(entry)) known.add(key);
    added.push({
      // A server entry has no device id; keeping it absent is honest, and it
      // still fingerprints stably on topic + day + percent from now on.
      id: entry.resultId || "",
      day: asDay(entry.day),
      date: entry.date || "",
      topic: truncate(entry.topic || "Chapter quiz", 60),
      percent: Number(entry.percent) || 0,
      // Unknown stays unknown. An entry recorded before the server stored these
      // reads as `null`, not 0, so a restored device shows a percentage without
      // claiming "0 of 0 marks" — see mergeServerProgress's callers.
      score: entry.score === undefined || entry.score === null ? null : Number(entry.score) || 0,
      total: entry.total === undefined || entry.total === null ? null : Number(entry.total) || 0,
      xp: entry.xp === undefined || entry.xp === null ? null : Number(entry.xp) || 0,
      profile: String(account?.username || entry.profile || "Student").slice(0, 32),
      fromAccount: true,
    });
  }

  if (!added.length) return { changed: false, state: before, added: [] };

  const history = [...localHistory, ...added]
    .sort((left, right) => String(right.date || "").localeCompare(String(left.date || "")))
    .slice(0, 60);

  // Rebuild the counters from the union of what is known, rather than adding the
  // server's totals to the device's: the two overlap, and adding them would
  // double-count every quiz that was already on this device.
  const knownScores = history.filter((entry) => Number.isFinite(entry.score));
  const knownTotals = history.filter((entry) => Number.isFinite(entry.total));
  const sum = (list, key) => list.reduce((total, entry) => total + Number(entry[key] || 0), 0);

  return {
    changed: true,
    added,
    state: {
      ...before,
      // Totals only ever grow from what the device already counted, so a partial
      // server record can never reduce a number the student has already seen.
      xp: Math.max(before.xp || 0, sum(history.filter((entry) => Number.isFinite(entry.xp)), "xp")),
      totalQuizzes: Math.max(before.totalQuizzes || 0, history.length),
      totalCorrect: Math.max(before.totalCorrect || 0, sum(knownScores, "score")),
      totalQuestions: Math.max(before.totalQuestions || 0, sum(knownTotals, "total")),
      // best is this device's best *day streak*, not the account's best quiz
      // percentage. Copying best from the account would put a 20% quiz where a
      // 3-day streak belongs.
      best: Math.max(before.best || 0, currentStreak(before)),
      history,
      updatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Which local results the account has never been told about.
 *
 * Sending only the difference is what makes turning sync on safe: the account
 * already holds everything sent from this or any other device, and a blind
 * re-send of every local result would inflate XP and quiz counts. Each result is
 * matched by id against the ids the account history remembers, then by the same
 * fingerprint used above for results that were recorded before ids were sent.
 */
export function unsyncedResults(localHistory = [], account = {}) {
  const serverHistory = Array.isArray(account?.history) ? account.history : [];
  const contentKey = (entry) =>
    `t:${String(entry?.day || "").slice(0, 10)}|${String(entry?.topic || "").slice(0, 60)}|${Number(entry?.percent) || 0}`;
  const keysOf = (entry) => {
    const keys = [contentKey(entry)];
    const id = entry?.id || entry?.resultId;
    if (id) keys.push(`id:${id}`);
    return keys;
  };
  const seen = new Set(serverHistory.flatMap(keysOf));
  return (Array.isArray(localHistory) ? localHistory : []).filter(
    (entry) => !keysOf(entry).some((key) => seen.has(key)),
  );
}
