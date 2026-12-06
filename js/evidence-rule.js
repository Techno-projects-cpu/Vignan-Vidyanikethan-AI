/**
 * The evidence rule.
 *
 * A request may reach a model only if it carries the numbered passage labels
 * that formatContext() writes, or declares itself a writing workshop with its
 * workshop instructions. Refusing is the default.
 *
 * The studio writes essays and debates from no passages, so it declares
 * kind: "writing". Every other caller stays grounded.
 *
 * Pure functions, so the rule is testable without a server.
 */
/** What the standard grounded prompt starts with. */
export const GROUNDED_MARK = "You are Vignan Vidyanikethan AI, a careful study assistant";

/**
 * A passage label written by formatContext(): `[1] Book — page 12`.
 * The number in brackets is what citations point at, so this is the shape that
 * proves real retrieved evidence is present rather than a topic string.
 */
const PASSAGE_LABEL = /\[\d+\][^\n]*\b(?:page|section)\s+\d+/i;

/** The outside-sources prompt uses its own marker; it is evidence too. */
const OUTSIDE_LABEL = /\[W\d+\][^\n]*(?:https?:\/\/|\.)/i;

export const KINDS = ["grounded", "writing"];

export function normalizeKind(value) {
  const kind = String(value || "").toLowerCase();
  return KINDS.includes(kind) ? kind : "grounded";
}

function messageText(message) {
  return typeof message?.content === "string" ? message.content : "";
}

/**
 * True when the messages carry retrieved passages, not just a question.
 *
 * The check is deliberately about the *labels retrieval writes*, because a
 * caller can type the word "passages" into a prompt with no effort. A numbered
 * `[n] … page N` label is produced by the index, not by the model.
 */
export function carriesEvidence(messages = []) {
  return messages.some((message) => {
    const text = messageText(message);
    return PASSAGE_LABEL.test(text) || OUTSIDE_LABEL.test(text);
  });
}

/** True when the request says, in the prompt, that it must cite pages. */
export function claimsCitations(messages = []) {
  return messages.some((message) => messageText(message).includes(GROUNDED_MARK));
}

/**
 * Decide whether a request may be sent upstream.
 *
 * Returns `{ ok: true }` or `{ ok: false, code, message }`. The message is what
 * a person calling the API directly will read, so it says what to do rather
 * than only what went wrong.
 */
export function checkRequest({ messages = [], kind } = {}) {
  if (!Array.isArray(messages) || !messages.length) {
    return { ok: false, code: "NO_MESSAGES", message: "Send a messages array." };
  }

  const declared = normalizeKind(kind);

  if (declared === "writing") {
    // A workshop must still carry its instructions, not a bare question.
    const instructive = messages.some((message) => {
      const text = messageText(message);
      return /^\s*(?:You are|OUTPUT LANGUAGE)/i.test(text) || text.includes('"task"');
    });
    if (!instructive) {
      return {
        ok: false,
        code: "EVIDENCE_REQUIRED",
        message:
          "This endpoint answers from textbook passages. A writing request must include its workshop instructions, or be sent from the app.",
      };
    }
    return { ok: true, kind: declared };
  }

  if (!carriesEvidence(messages)) {
    return {
      ok: false,
      code: "EVIDENCE_REQUIRED",
      message:
        "This endpoint answers only from textbook passages the student has added. No numbered passage was supplied, so the request was not sent to a model. Add a book in the app, or use the app itself.",
    };
  }

  return { ok: true, kind: declared, cites: claimsCitations(messages) };
}
