
export const FOLLOWING_GAP = 140;

export const ANSWER_GUTTER = 14;

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

const finite = (...values) => values.every((value) => Number.isFinite(value));

export function isFollowing({ scrollTop = 0, scrollHeight = 0, clientHeight = 0, gap = FOLLOWING_GAP } = {}) {
  if (!finite(scrollTop, scrollHeight, clientHeight)) return true;
  if (scrollHeight <= clientHeight) return true;
  return scrollHeight - (scrollTop + clientHeight) <= gap;
}

export function scrollForAnswer({ answerTop, contentTop = 0, scrollHeight, clientHeight, gutter = ANSWER_GUTTER }) {
  if (!finite(answerTop, contentTop, scrollHeight, clientHeight)) return 0;
  const offset = answerTop - contentTop - gutter;
  return clamp(Math.round(offset), 0, scrollHeight - clientHeight);
}

export function scrollForLatest({ scrollHeight = 0, clientHeight = 0 } = {}) {
  if (!finite(scrollHeight, clientHeight)) return 0;
  return Math.max(0, Math.round(scrollHeight - clientHeight));
}

export function answerOutOfView({ answerTop, answerHeight = 0, contentTop = 0, scrollTop = 0, clientHeight = 0 } = {}) {
  if (!finite(answerTop, answerHeight, contentTop, scrollTop, clientHeight)) return false;
  if (clientHeight <= 0) return false;
  const start = answerTop - contentTop;
  const end = start + Math.max(0, answerHeight);
  const viewTop = scrollTop;
  const viewBottom = scrollTop + clientHeight;
  const sliver = 24;
  return start < viewTop - sliver || end < viewTop + sliver || start > viewBottom - sliver;
}

export function readChatBox(log, answer) {
  if (!log || !answer) return null;
  const clientHeight = log.clientHeight || 0;
  if (!clientHeight) return null;
  const logRect = log.getBoundingClientRect();
  const answerRect = answer.getBoundingClientRect();
  const contentTop = logRect.top - log.scrollTop;
  return {
    answerTop: answerRect.top,
    answerHeight: answerRect.height,
    contentTop,
    scrollTop: log.scrollTop,
    scrollHeight: log.scrollHeight,
    clientHeight,
  };
}
