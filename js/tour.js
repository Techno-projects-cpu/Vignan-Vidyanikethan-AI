

export const TOUR_STEPS = [
  {
    view: "start",
    title: "Ask in your own words",
    body: "Start with a question or choose a study tool. Your question opens Chat, where answers from saved pages point back to the material so you can check them.",
    target: "#start-question-form",
  },
  {
    view: "library",
    title: "Your books become pages",
    body: "Drop in a PDF, a text file or pasted notes. They are indexed here, never uploaded, and a starter shelf is already there so nothing is empty on day one.",
    target: "#dropzone",
  },
  {
    view: "quiz",
    title: "Quiz yourself from a chapter",
    body: "Pick the book, the topic and the length. Questions are made from your own pages, and a wrong answer becomes a revise list rather than a score.",
    target: "#quiz-setup",
  },
  {
    view: "exam",
    title: "Practice the real papers",
    body: "JEE, NEET and AP EAPCET practice with pacing, marks and coverage — modelled on the paper, not scraped from one.",
    target: "#exam-panel",
  },
  {
    view: "flashcards",
    title: "Cards that come back",
    body: "Generate a deck from a chapter and review it with spaced repetition. What you get wrong returns sooner; what you know fades into the background.",
    target: "#deck-create",
  },
  {
    view: "code",
    title: "Learn to code, line by line",
    body: "Python lessons with real output, then your own code explained statement by statement — and predict-the-output before you run it.",
    target: "#code-languages",
  },
  {
    view: "progress",
    title: "Progress you can show",
    body: "Streaks, topic mastery, recent results and the class leaderboard. It is kept on this device unless you sign in.",
    target: "#stat-grid",
  },
  {
    view: "settings",
    title: "Make it yours",
    body: "Choose a style in Look & language — the painted Glass theme is the default — and pick any of the languages. Everything here also works with the Wi-Fi off.",
    target: "#style-card",
  },
];

export const TOUR_LENGTH = TOUR_STEPS.length;

export function tourStepAt(steps, index) {
  const list = Array.isArray(steps) && steps.length ? steps : TOUR_STEPS;
  const at = Number(index);
  const safe = Number.isFinite(at) ? Math.min(Math.max(Math.round(at), 0), list.length - 1) : 0;
  return list[safe];
}

export function tourStepLabel(index, total = TOUR_LENGTH) {
  const count = Math.max(1, Number(total) || TOUR_LENGTH);
  const at = Math.min(Math.max(Math.round(Number(index) || 0), 0), count - 1);
  return `STEP ${at + 1} OF ${count}`;
}

export function tourNextLabel(index, total = TOUR_LENGTH) {
  const count = Math.max(1, Number(total) || TOUR_LENGTH);
  return Number(index) >= count - 1 ? "Start studying" : "Next";
}

export function tourAtStart(index) {
  return !(Number(index) > 0);
}

export function tourKey(event = {}) {
  switch (String(event.key || "")) {
    case "ArrowRight":
      return "next";
    case "ArrowLeft":
      return "back";
    case "Escape":
      return "close";
    default:
      return null;
  }
}
