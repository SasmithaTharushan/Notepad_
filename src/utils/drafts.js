// Unsaved editor text is kept in this browser so a refresh or an accidental close doesn't lose it.
const key = (owner, noteId) => `notepad_draft_${owner}_${noteId || 'new'}`;

export function readDraft(owner, noteId) {
  try {
    return JSON.parse(localStorage.getItem(key(owner, noteId)));
  } catch {
    return null;
  }
}

export function writeDraft(owner, noteId, draft) {
  try {
    localStorage.setItem(key(owner, noteId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(owner, noteId) {
  try {
    localStorage.removeItem(key(owner, noteId));
  } catch {
    /* storage unavailable: nothing to clear */
  }
}
