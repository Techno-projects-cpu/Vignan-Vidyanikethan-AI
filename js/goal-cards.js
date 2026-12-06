
export const ASK_PARAM = "ask";

export const MAX_LINKED_QUESTION = 300;

export const GOAL_CARDS = [
  {
    id: "explain",
    icon: "i-book",
    title: "Explain a concept, step by step",
    note: "Simplest words first, then one worked example and the marks students lose",
    prompt:
      "Explain photosynthesis step by step in the simplest words you can. Give the page of my book for each step, show one worked example, and list the three mistakes students lose marks on.",
    mode: "explain",
  },
  {
    id: "quiz",
    icon: "i-quiz",
    title: "Quiz me on a chapter",
    note: "Questions from one chapter, marked the moment you answer",
    action: "quiz",
  },
  {
    id: "viva",
    icon: "i-mic",
    title: "My viva is coming up",
    note: "Answer out loud, marked out of ten, from your own pages",
    action: "viva",
  },
  {
    id: "revise",
    icon: "i-target",
    title: "Revise in ten minutes",
    note: "The three weakest ideas, one question each, and the page to re-read",
    prompt:
      "Build me a ten-minute revision plan from my books: the three ideas I am weakest at, one question for each idea, and the page I should re-read for each one.",
    mode: "answer",
  },
  {
    id: "exam-answer",
    icon: "i-spark",
    title: "Write a five-mark exam answer",
    note: "The points an examiner looks for, with the page for each one",
    prompt:
      "Write a five-mark exam answer to a question a teacher would ask from my book. Give the page for every point, and list the keywords an examiner looks for.",
    mode: "answer",
  },
];

export function goalCards({ hasBooks = true, starterReady = false } = {}) {
  return GOAL_CARDS.map((card) => {
    if (hasBooks) return { ...card };
    const note = starterReady
      ? "No books yet — the starter pages are one tap away in Library"
      : "Add your book in Library first; the answer needs a page to point at";
    return { ...card, note, empty: true };
  });
}

export function promptCards(cards = GOAL_CARDS) {
  return cards.filter((card) => typeof card.prompt === "string" && card.prompt.trim());
}

export function cardIndex(index, total = GOAL_CARDS.length) {
  return `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
}

export function askFromUrl(search) {
  let value = "";
  try {
    value = new URLSearchParams(String(search || "")).get(ASK_PARAM) || "";
  } catch {
    return "";
  }
  return String(value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_LINKED_QUESTION);
}

export function askLink(card, base = "") {
  const prompt = typeof card?.prompt === "string" ? card.prompt.trim() : "";
  if (!prompt) return "";
  const prefix = String(base || "").replace(/[?#].*$/, "");
  return `${prefix}?${ASK_PARAM}=${encodeURIComponent(prompt)}`;
}
