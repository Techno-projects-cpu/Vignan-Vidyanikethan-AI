/**
 * The focus lock overlay.
 *
 * Draws the full-screen block and keeps it on screen until the session ends.
 * The rules about lengths and time live in focus-mode.js; this file only
 * decides what is on the screen and when to show it.
 *
 * Three things keep the block honest:
 *   - the overlay is the last child of <body> and covers everything, so the
 *     drawer, the navigation and the page behind it are all unreachable;
 *   - Escape and the browser Back gesture do not close it;
 *   - the stop button must be held for FOCUS_HOLD_MS, so a stray tap on a
 *     phone in a pocket cannot end a session.
 *
 * And one thing keeps it honest in the other direction: the limit is printed
 * on the screen. A web page cannot lock the phone, and saying so is better
 * than letting a student believe it does.
 */

import {
  FOCUS_HOLD_MS,
  FOCUS_LIMIT,
  finishSession,
  formatEnds,
  hasEnded,
  markAway,
  markBack,
  remainingLabel,
  saveResult,
  startSession,
  summaryLine,
  verdict,
} from "./focus-mode.js?v=124";

let root = null;
let session = null;
let timer = 0;
let holdTimer = 0;
let holdFrame = 0;
let onDone = null;
let awayBound = false;

/** Build the overlay once, hidden. */
function ensure() {
  if (root) return root;
  root = document.createElement("section");
  root.className = "focus-lock";
  root.id = "focus-lock";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "focus-lock-title");
  root.hidden = true;
  root.innerHTML = `
    <div class="focus-lock-inner">
      <p class="focus-lock-kicker" id="focus-lock-title">Focus session</p>
      <div class="focus-lock-ring" aria-hidden="true">
        <svg viewBox="0 0 120 120"><circle class="focus-lock-track" cx="60" cy="60" r="54"></circle><circle class="focus-lock-fill" cx="60" cy="60" r="54"></circle></svg>
      </div>
      <p class="focus-lock-time" id="focus-lock-time" role="timer" aria-live="off">00:00</p>
      <p class="focus-lock-meta" id="focus-lock-meta"></p>
      <p class="focus-lock-left" id="focus-lock-left" aria-live="polite"></p>
      <div class="focus-lock-actions">
        <button type="button" class="button ghost focus-lock-stop" id="focus-lock-stop">
          <span class="focus-lock-stop-fill" aria-hidden="true"></span>
          <span class="focus-lock-stop-label">Hold to stop</span>
        </button>
      </div>
      <p class="focus-lock-limit">${FOCUS_LIMIT}</p>
    </div>`;
  document.body.appendChild(root);

  const stop = root.querySelector("#focus-lock-stop");
  const fill = stop.querySelector(".focus-lock-stop-fill");
  const label = stop.querySelector(".focus-lock-stop-label");

  const beginHold = (event) => {
    event.preventDefault();
    if (holdTimer) return;
    const started = performance.now();
    label.textContent = "Keep holding…";
    const step = () => {
      const progress = Math.min(1, (performance.now() - started) / FOCUS_HOLD_MS);
      fill.style.transform = `scaleX(${progress})`;
      if (progress < 1) holdFrame = requestAnimationFrame(step);
      else {
        cancelHold();
        end("stopped");
      }
    };
    holdFrame = requestAnimationFrame(step);
    holdTimer = 1;
  };

  const cancelHold = () => {
    if (holdFrame) cancelAnimationFrame(holdFrame);
    holdFrame = 0;
    holdTimer = 0;
    fill.style.transform = "scaleX(0)";
    label.textContent = "Hold to stop";
  };

  stop.addEventListener("pointerdown", beginHold);
  stop.addEventListener("pointerup", cancelHold);
  stop.addEventListener("pointerleave", cancelHold);
  stop.addEventListener("pointercancel", cancelHold);
  stop.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") beginHold(event);
  });
  stop.addEventListener("keyup", cancelHold);

  return root;
}

/** Escape must not unlock the session. */
function swallow(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
  }
}

/** Count a departure, but only for a session that is actually running. */
function onVisibility() {
  if (!session?.running) return;
  if (document.hidden) {
    session = markAway(session);
    render();
  } else {
    session = markBack(session);
    render();
  }
}

function render() {
  if (!root || !session) return;
  const time = root.querySelector("#focus-lock-time");
  const fill = root.querySelector(".focus-lock-fill");
  const left = root.querySelector("#focus-lock-left");
  const meta = root.querySelector("#focus-lock-meta");
  // The overlay must never throw: a crash here would leave the student behind
  // a block with no working way out. Every write is optional.
  if (fill) {
    const circumference = 2 * Math.PI * 54;
    fill.style.strokeDasharray = String(circumference);
    fill.style.strokeDashoffset = String(circumference * (1 - fractionOf(session)));
  }
  if (time) time.textContent = remainingLabel(session);
  if (meta) meta.textContent = `${session.minutes} min session · ends ${formatEnds(session.endsAt)}`;
  const count = session.interruptions || 0;
  if (left) {
    left.textContent = count
      ? `You have left this screen ${count}×. The session kept running.`
      : "Stay on this screen. Leaving is counted, not blocked.";
  }
}

function fractionOf(current) {
  const total = (Number(current?.minutes) || 0) * 60_000;
  if (!total) return 1;
  const left = Math.max(0, current.endsAt - Date.now());
  return Math.min(1, Math.max(0, (total - left) / total));
}

function tick() {
  if (!session?.running) return;
  render();
  if (hasEnded(session)) {
    end("completed");
    return;
  }
  timer = window.setTimeout(tick, 250);
}

async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  } catch {
    // Full screen is a convenience, not a condition. The overlay still blocks the app.
  }
}

async function leaveFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen?.();
  } catch {
    // Nothing to undo.
  }
}

/** Ask the screen not to sleep while a session runs. */
let wakeLock = null;
async function holdWake() {
  try {
    wakeLock = await navigator.wakeLock?.request?.("screen");
  } catch {
    wakeLock = null;
  }
}
function releaseWake() {
  try {
    wakeLock?.release?.();
  } catch {
    // Already gone.
  }
  wakeLock = null;
}

/**
 * Start a session and cover the app.
 * `done` is called with the finished result once the block is lifted.
 */
export function startFocus(minutes, { done } = {}) {
  const node = ensure();
  session = startSession(minutes);
  onDone = done || null;
  node.hidden = false;
  document.body.classList.add("focus-locked");
  document.documentElement.addEventListener("keydown", swallow, true);
  if (!awayBound) {
    document.addEventListener("visibilitychange", onVisibility);
    awayBound = true;
  }
  void enterFullscreen();
  void holdWake();
  render();
  window.clearTimeout(timer);
  timer = window.setTimeout(tick, 250);
  return session;
}

/** Lift the block and record the session. `reason` is "completed" or "stopped". */
export function endFocus(reason = "stopped") {
  if (!session) return null;
  window.clearTimeout(timer);
  timer = 0;
  const wasRunning = Boolean(session.running);
  const result = finishSession(session, Date.now());
  result.stopped = reason === "stopped" && !result.completed;
  session = { ...session, running: false };
  saveResult(result);
  if (root) {
    root.hidden = true;
    root.querySelector("#focus-lock-stop .focus-lock-stop-label").textContent = "Hold to stop";
    root.querySelector("#focus-lock-stop .focus-lock-stop-fill").style.transform = "scaleX(0)";
  }
  document.body.classList.remove("focus-locked");
  document.documentElement.removeEventListener("keydown", swallow, true);
  void leaveFullscreen();
  releaseWake();
  const finished = wasRunning ? result : null;
  const callback = onDone;
  onDone = null;
  callback?.(finished);
  return finished;
}

/** True while the app is blocked, for anything that must not run behind it. */
export function focusRunning() {
  return Boolean(session?.running);
}

/** The report shown after a session, in one line. */
export function reportFor(result) {
  if (!result) return "";
  return `${summaryLine(result)}. ${verdict(result)}`;
}
