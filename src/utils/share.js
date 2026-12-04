// A share link carries a read-only copy of the note after the "#", which browsers never send to a server.
export const MAX_SHARE_CHARS = 6000;

const encode = (text) =>
  btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const decode = (text) =>
  new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function shareLink(note, base = window.location.href.split('#')[0]) {
  const title = note.title || '';
  const content = note.content || '';
  if (title.length + content.length > MAX_SHARE_CHARS) return null;
  return `${base}#share=${encode(JSON.stringify([title, content]))}`;
}

export function readShared(hash) {
  if (!hash?.startsWith('#share=')) return null;
  try {
    const [title, content] = JSON.parse(decode(hash.slice(7)));
    return typeof title === 'string' && typeof content === 'string' ? { title, content } : null;
  } catch {
    return null;
  }
}
