// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { fromMarkdown, toMarkdown } from './utils/markdown';
import { readDraft } from './utils/drafts';
import { withHistory } from './utils/history';
import { shareLink, readShared } from './utils/share';

vi.mock('./firebase', () => ({ isFirebaseConfigured: false, auth: null, db: null }));

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = () => ({ matches: false });
});
afterEach(cleanup);

const enterAsGuest = async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole('button', { name: /try without account/i }));
  return user;
};

describe('markdown files', () => {
  it('takes the title from the first heading', () => {
    expect(fromMarkdown('# Plan\r\n\r\n- one', 'x.md')).toEqual({ title: 'Plan', content: '- one' });
  });
  it('falls back to the file name', () => {
    expect(fromMarkdown('just text', 'shopping.txt')).toEqual({ title: 'shopping', content: 'just text' });
  });
  it('survives a round trip', () => {
    const note = { title: 'සටහන', content: 'body' };
    expect(fromMarkdown(toMarkdown(note))).toEqual(note);
  });
});

describe('notes', () => {
  it('can undo a delete', async () => {
    const user = await enterAsGuest();
    await user.click(screen.getAllByRole('button', { name: 'Delete note' })[0]);
    expect(screen.queryByRole('heading', { name: 'Welcome to Notepad Cloud!' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('heading', { name: 'Welcome to Notepad Cloud!' })).toBeTruthy();
  });

  it('keeps a draft when the editor is closed, and Cancel discards it', async () => {
    const user = await enterAsGuest();
    const owner = JSON.parse(localStorage.getItem('notepad_guest_user')).uid;
    await user.click(screen.getByRole('button', { name: /create document/i }));
    await user.type(screen.getByLabelText('Content'), 'half an idea');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(readDraft(owner).content).toBe('half an idea');
    await user.click(screen.getByRole('button', { name: /create document/i }));
    expect(screen.getByLabelText('Content').value).toBe('half an idea');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(readDraft(owner)).toBeNull();
  });
});

describe('folders, history and sharing', () => {
  it('keeps earlier versions newest first and caps them', () => {
    let note = { title: 't', content: '0' };
    for (let i = 1; i <= 12; i++) {
      const next = { title: 't', content: String(i) };
      note = { ...next, history: withHistory(note, next) };
    }
    expect(note.history).toHaveLength(10);
    expect(note.history[0].content).toBe('11');
  });
  it('adds no version when the text is unchanged', () => {
    expect(withHistory({ title: 'a', content: 'b' }, { title: 'a', content: 'b' })).toEqual([]);
  });
  it('round-trips a share link, including Sinhala text', () => {
    const link = shareLink({ title: 'සටහන', content: '# ok' }, 'https://x.test/');
    expect(readShared(new URL(link).hash)).toEqual({ title: 'සටහන', content: '# ok' });
  });
  it('refuses long notes and broken links', () => {
    expect(shareLink({ content: 'a'.repeat(7000) }, 'https://x.test/')).toBeNull();
    expect(readShared('#share=%%%')).toBeNull();
  });
  it('files a note in a folder and offers the earlier version', async () => {
    const user = await enterAsGuest();
    await user.click(screen.getByRole('button', { name: /create document/i }));
    await user.type(screen.getByPlaceholderText(/project plan/i), 'Rent');
    await user.type(screen.getByLabelText(/folder \(optional\)/i), 'Home');
    await user.type(screen.getByLabelText('Content'), 'first');
    await user.click(screen.getByRole('button', { name: /create note/i }));
    await user.selectOptions(screen.getByLabelText('Folder'), 'Home');
    expect(screen.queryByText('Project Roadmap & Tasks')).toBeNull();
    await user.click(screen.getByRole('button', { name: /edit note/i }));
    await user.type(screen.getByLabelText('Content'), ' second');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    await user.click(screen.getByRole('button', { name: /edit note/i }));
    await user.click(screen.getByRole('button', { name: 'Restore' }));
    expect(screen.getByLabelText('Content').value).toBe('first');
  });
});
