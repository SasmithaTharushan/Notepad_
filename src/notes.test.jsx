// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { fromMarkdown, toMarkdown } from './utils/markdown';
import { readDraft } from './utils/drafts';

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
