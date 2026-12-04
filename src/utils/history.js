// Earlier versions travel with the note, newest first. Both limits keep a note well under
// Firestore's 1 MB document size.
const MAX_VERSIONS = 10;
const MAX_HISTORY_CHARS = 300000;

export function withHistory(previous, next, now = new Date()) {
  const history = previous?.history || [];
  if (!previous || (previous.title === next.title && previous.content === next.content)) return history;
  const versions = [{ title: previous.title || '', content: previous.content || '', savedAt: now.toISOString() }, ...history];
  let size = 0;
  return versions.slice(0, MAX_VERSIONS).filter((v) => (size += v.title.length + v.content.length) <= MAX_HISTORY_CHARS);
}

export const folderNames = (notes) =>
  [...new Set(notes.map((n) => (n.folder || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
