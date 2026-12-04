import React from 'react';
import Markdown from 'react-markdown';

export default function SharedNote({ note }) {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 px-4 py-10">
      <article className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <p className="text-xs text-slate-500 mb-3">Shared copy · read only</p>
        <h1 className="text-2xl font-extrabold mb-4">{note.title || 'Untitled Note'}</h1>
        <div className="markdown-body text-sm leading-relaxed"><Markdown>{note.content}</Markdown></div>
        <a href={window.location.pathname} className="inline-block mt-8 text-sm font-semibold text-emerald-600">Open Notepad Cloud</a>
      </article>
    </main>
  );
}
