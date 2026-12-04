export const MAX_IMPORT_BYTES = 500 * 1024;

export const toMarkdown = (note) => `# ${note.title || 'Untitled Note'}\n\n${note.content || ''}\n`;

/** A leading "# Heading" becomes the title; otherwise the file name does. */
export function fromMarkdown(text, fileName = '') {
  const body = text.replace(/^﻿/, '').replace(/\r\n/g, '\n').trim();
  const heading = body.match(/^# +(.+)(\n|$)/);
  const title = (heading ? heading[1] : fileName.replace(/\.(md|markdown|txt)$/i, '')).trim();
  return {
    title: title || 'Untitled Note',
    content: (heading ? body.slice(heading[0].length) : body).trim(),
  };
}

export function downloadMarkdown(note) {
  const url = URL.createObjectURL(new Blob([toMarkdown(note)], { type: 'text/markdown' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(note.title || 'note').replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim() || 'note'}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
