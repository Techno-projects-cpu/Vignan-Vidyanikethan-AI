
export const CARD_LIMIT = 480;

const clean = (value) =>
  String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/[*_`#]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+/g, " ")
    .trim();

export function trimTo(text, limit) {
  const value = String(text ?? "").trim();
  if (value.length <= limit) return value;
  const cut = value.slice(0, Math.max(0, limit - 1));
  const atSpace = cut.lastIndexOf(" ");
  const kept = (atSpace > limit * 0.6 ? cut.slice(0, atSpace) : cut).trimEnd();
  return `${kept.replace(/[.,;:—-]$/, "")}…`;
}

export function questionLink(question, base = "") {
  const text = clean(question).slice(0, 300);
  if (!text) return "";
  const root = String(base || "").replace(/[?#].*$/, "");
  const separator = root.includes("?") ? "&" : "?";
  return `${root}${separator}ask=${encodeURIComponent(text)}`;
}

export function citationLine(sources = []) {
  const rows = (Array.isArray(sources) ? sources : [])
    .filter((source) => source && (source.title || source.bookId))
    .slice(0, 3)
    .map((source, index) => {
      const where = source.sourceUrl ? "web import" : `page ${source.page ?? "?"}`;
      const title = clean(source.title || "Library source");
      return `[${source.n || index + 1}] ${title}, ${where}`;
    });
  return rows.length ? rows.join("\n") : "No page was cited for this answer. Treat it as unverified.";
}

export function buildStudyCard({ question = "", answer = "", sources = [], base = "", limit = CARD_LIMIT } = {}) {
  const asked = clean(question).slice(0, 300);
  const said = clean(answer);
  const link = questionLink(asked, base);
  const footer = link ? `Asked and cited in Vignan Vidyanikethan AI\n${link}` : "Asked and cited in Vignan Vidyanikethan AI";
  const head = asked ? `A question from today's revision:\n\n${asked}\n\n` : "";
  const tail = `\n\n${citationLine(sources)}\n\n${footer}`;
  const room = Math.max(60, limit - head.length - tail.length);
  return `${head}${trimTo(said, room)}${tail}`;
}

export function cardTitle(question = "") {
  const asked = clean(question);
  if (!asked) return "This answer";
  return asked.length > 48 ? `${asked.slice(0, 47).trimEnd()}…` : asked;
}
