import React, { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/Navbar';
import StatsBar from './components/StatsBar';
import NoteCard from './components/NoteCard';
import NoteTable from './components/NoteTable';
import NoteModal from './components/NoteModal';
import AuthModal from './components/AuthModal';
import FirebaseConfigModal from './components/FirebaseConfigModal';
import { exportAllNotesPDF } from './utils/pdfExport';
import Toast from './components/Toast';
import SharedNote from './components/SharedNote';
import { withHistory, folderNames } from './utils/history';
import { shareLink, readShared } from './utils/share';
import { fromMarkdown, MAX_IMPORT_BYTES } from './utils/markdown';
import { 
  auth, 
  db, 
  isFirebaseConfigured, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  googleProvider,
  signInWithPopup,
  updateProfile,
  collection, 
  addDoc, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  onSnapshot 
} from './firebase';
import { Plus, BookOpen, Upload } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [notes, setNotes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('notepad_theme') === 'dark' || 
      (!localStorage.getItem('notepad_theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [toast, setToast] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [saveState, setSaveState] = useState('');
  const [shared, setShared] = useState(() => readShared(window.location.hash));

  useEffect(() => {
    const onHash = () => setShared(readShared(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const closeToast = useCallback(() => setToast(null), []);
  const importInput = useRef(null);
  // Offline, Firestore applies a write locally at once and only settles later, so nothing waits on it.
  const reportWrite = (promise) => {
    setSaveState(navigator.onLine ? 'Saving…' : 'Saved on this device. It will sync when you are online.');
    return promise.then(() => setSaveState('Saved')).catch((error) => {
      console.error('Save failed:', error);
      setSaveState('Not saved');
      setToast({ message: 'That change could not be saved. Check your connection and sign-in.' });
    });
  };

  // Sync dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('notepad_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('notepad_theme', 'light');
    }
  }, [darkMode]);

  // Global Keyboard Shortcuts (Ctrl+N for new note, Ctrl+K for search)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditingNote(null);
        setIsNoteModalOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('navbar-search-input');
        if (searchInput) {
          searchInput.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auth Listener
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "User",
            isGuest: false
          });
        } else {
          // Check for local guest session
          const guestSession = localStorage.getItem('notepad_guest_user');
          if (guestSession) {
            setUser(JSON.parse(guestSession));
          } else {
            setUser(null);
          }
        }
        setAuthLoading(false);
      });
      return () => unsubscribe();
    } else {
      const guestSession = localStorage.getItem('notepad_guest_user');
      if (guestSession) {
        setUser(JSON.parse(guestSession));
      }
      setAuthLoading(false);
    }
  }, []);

  // Notes Sync (Firestore vs LocalStorage)
  useEffect(() => {
    if (!user) {
      setNotes([]);
      return;
    }

    if (isFirebaseConfigured && db && !user.isGuest) {
      // Live Firestore Sync
      const notesRef = collection(db, 'notes');
      const q = query(notesRef, where('userId', '==', user.uid));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const fetched = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        setNotes(fetched);
      }, (error) => {
        console.error("Firestore snapshot error:", error);
      });

      return () => unsubscribe();
    } else {
      // Local demo storage sync
      const saved = localStorage.getItem(`notepad_notes_${user.uid}`);
      if (saved) {
        try {
          setNotes(JSON.parse(saved));
        } catch (e) {
          setNotes([]);
        }
      } else {
        // Sample starter notes
        const starter = [
          {
            id: 'sample-1',
            title: 'Welcome to Notepad Cloud!',
            category: 'General',
            content: 'This is your modern cloud notepad workspace.\n\nKey features:\n• Create, edit, and organize notes\n• Categorize by Work, Personal, Study, or Ideas\n• Switch between Grid view and classic Table view\n• Export individual or bulk notes to PDF with 1 click\n• Connect your free Firebase account for live sync across devices!',
            date: new Date().toISOString().split('T')[0],
            pinned: true
          },
          {
            id: 'sample-2',
            title: 'Project Roadmap & Tasks',
            category: 'Work',
            content: '1. Finalize application architecture\n2. Configure Firebase Authentication & Firestore\n3. Deploy directly to Vercel or GitHub Pages\n4. Share link with team members',
            date: new Date().toISOString().split('T')[0],
            pinned: false
          }
        ];
        setNotes(starter);
        localStorage.setItem(`notepad_notes_${user.uid}`, JSON.stringify(starter));
      }
    }
  }, [user]);

  // Auth Handlers
  const handleLogin = async (email, password) => {
    if (isFirebaseConfigured && auth) {
      await signInWithEmailAndPassword(auth, email, password);
    } else {
      // Local fallback
      const guestUser = {
        uid: 'user-' + btoa(email).substring(0, 8),
        email,
        displayName: email.split('@')[0],
        isGuest: false
      };
      setUser(guestUser);
      localStorage.setItem('notepad_guest_user', JSON.stringify(guestUser));
    }
  };

  const handleRegister = async (name, email, password) => {
    if (isFirebaseConfigured && auth) {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
    } else {
      const guestUser = {
        uid: 'user-' + btoa(email).substring(0, 8),
        email,
        displayName: name,
        isGuest: false
      };
      setUser(guestUser);
      localStorage.setItem('notepad_guest_user', JSON.stringify(guestUser));
    }
  };

  const handleGoogleSignIn = async () => {
    if (isFirebaseConfigured && auth && googleProvider) {
      await signInWithPopup(auth, googleProvider);
    }
  };

  const handleContinueAsGuest = () => {
    const guestUser = {
      uid: 'guest-' + Date.now(),
      email: 'guest@notepad.local',
      displayName: 'Guest Explorer',
      isGuest: true
    };
    setUser(guestUser);
    localStorage.setItem('notepad_guest_user', JSON.stringify(guestUser));
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured && auth && !user?.isGuest) {
      await signOut(auth);
    }
    localStorage.removeItem('notepad_guest_user');
    setUser(null);
  };

  // Note CRUD Handlers
  const handleSaveNote = async (noteData) => {
    if (!user) return;
    if (noteData.id) {
      const previous = notes.find(n => n.id === noteData.id);
      noteData = { ...noteData, history: withHistory(previous, noteData) };
    }

    if (isFirebaseConfigured && db && !user.isGuest) {
      if (noteData.id) {
        // Update
        const docRef = doc(db, 'notes', noteData.id);
        const { id, ...dataToUpdate } = noteData;
        reportWrite(updateDoc(docRef, dataToUpdate));
      } else {
        // Add new
        const { id, ...fields } = noteData;
        reportWrite(addDoc(collection(db, 'notes'), {
          ...fields,
          userId: user.uid,
          createdAt: new Date().toISOString()
        }));
      }
    } else {
      // Local storage CRUD
      let updated;
      if (noteData.id) {
        updated = notes.map(n => n.id === noteData.id ? { ...n, ...noteData } : n);
      } else {
        const newNote = {
          ...noteData,
          id: 'note-' + Date.now(),
          userId: user.uid,
          createdAt: new Date().toISOString()
        };
        updated = [newNote, ...notes];
      }
      setNotes(updated);
      try {
        localStorage.setItem(`notepad_notes_${user.uid}`, JSON.stringify(updated));
        setSaveState('Saved on this device');
      } catch {
        setSaveState('Not saved');
        setToast({ message: 'This browser is out of storage space, so that change was not saved.' });
      }
    }
  };

  const handleShare = async (note) => {
    const link = shareLink(note);
    if (!link) {
      setToast({ message: 'This note is too long for a link. Download it as Markdown or PDF instead.' });
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      setToast({ message: 'Link copied. Anyone who has it can read this copy of the note.' });
    } catch {
      setToast({ message: 'The link could not be copied. Allow clipboard access and try again.' });
    }
  };

  const folders = folderNames(notes);
  // A folder disappears with its last note, so fall back to showing everything.
  const activeFolder = folders.includes(selectedFolder) ? selectedFolder : '';

  const storeLocal = (change) => {
    setNotes((current) => {
      const updated = change(current);
      localStorage.setItem(`notepad_notes_${user.uid}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleDeleteNote = (noteId) => {
    const removed = notes.find(n => n.id === noteId);
    if (!removed) return;
    const cloud = isFirebaseConfigured && db && !user.isGuest;
    if (cloud) reportWrite(deleteDoc(doc(db, 'notes', noteId)));
    else storeLocal(current => current.filter(n => n.id !== noteId));

    setToast({
      message: `Deleted "${removed.title || 'Untitled Note'}"`,
      actionLabel: 'Undo',
      onAction: () => {
        if (cloud) {
          const { id, ...fields } = removed;
          reportWrite(setDoc(doc(db, 'notes', id), fields));
        } else {
          storeLocal(current => [removed, ...current]);
        }
        setToast(null);
      }
    });
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setToast({ message: 'That file is too large. The limit is 500 KB.' });
      return;
    }
    const { title, content } = fromMarkdown(await file.text(), file.name);
    await handleSaveNote({ id: null, title, content, category: 'General', color: 'emerald', date: new Date().toISOString().split('T')[0], pinned: false });
    setToast({ message: `Imported "${title}"` });
  };

  const handleTogglePin = async (note) => {
    const newPinned = !note.pinned;
    if (isFirebaseConfigured && db && !user.isGuest) {
      reportWrite(updateDoc(doc(db, 'notes', note.id), { pinned: newPinned }));
    } else {
      const updated = notes.map(n => n.id === note.id ? { ...n, pinned: newPinned } : n);
      setNotes(updated);
      localStorage.setItem(`notepad_notes_${user.uid}`, JSON.stringify(updated));
    }
  };

  const handleOpenEdit = (note) => {
    setEditingNote(note);
    setIsNoteModalOpen(true);
  };

  const handleOpenNew = () => {
    setEditingNote(null);
    setIsNoteModalOpen(true);
  };

  // Filter & Sort
  const filteredNotes = notes.filter(note => {
    const matchesSearch = 
      (note.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (note.content || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCat = selectedCategory === 'All' || note.category === selectedCategory;

    const matchesFolder = !activeFolder || (note.folder || '').trim() === activeFolder;

    return matchesSearch && matchesCat && matchesFolder;
  }).sort((a, b) => {
    // Pinned notes always come first
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;

    if (sortBy === 'newest') {
      return (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '');
    }
    if (sortBy === 'oldest') {
      return (a.date || '').localeCompare(b.date || '') || (a.createdAt || '').localeCompare(b.createdAt || '');
    }
    if (sortBy === 'title') {
      return (a.title || '').localeCompare(b.title || '');
    }
    return 0;
  });

  if (shared) return <SharedNote note={shared} />;

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Loading Notepad...</span>
        </div>
      </div>
    );
  }

  // Not logged in -> Show modern auth view
  if (!user) {
    return (
      <AuthModal
        onLogin={handleLogin}
        onRegister={handleRegister}
        onGoogleSignIn={handleGoogleSignIn}
        onContinueAsGuest={handleContinueAsGuest}
        isFirebaseActive={isFirebaseConfigured}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      
      {/* Top Navbar */}
      <Navbar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        viewMode={viewMode}
        setViewMode={setViewMode}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenNewNote={handleOpenNew}
        onExportAll={() => exportAllNotesPDF(filteredNotes)}
        onLogout={handleLogout}
        user={user}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Welcome Greeting Banner */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Hello, {user.displayName} 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Organize your thoughts, tasks, and documents in one seamless workspace.
            </p>
          </div>

          <input ref={importInput} type="file" accept=".md,.markdown,.txt" className="hidden" onChange={handleImport} />
          <button
            onClick={() => importInput.current?.click()}
            className="self-start sm:self-auto sm:ml-auto flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs uppercase tracking-wider"
          >
            <Upload className="w-4 h-4" />
            <span>Import Markdown</span>
          </button>

          <button
            onClick={handleOpenNew}
            className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/30 transition transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Document</span>
          </button>
        </div>

        {/* Stats & Filter Bar */}
        <StatsBar
          synced={Boolean(isFirebaseConfigured && db && !user.isGuest)}
          notes={notes}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          sortBy={sortBy}
          setSortBy={setSortBy}
        />

        <div className="flex flex-wrap items-center gap-3 mb-4 text-xs">
          {folders.length > 0 && (
            <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
              Folder
              <select
                value={activeFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="">All folders</option>
                {folders.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          )}
          <p role="status" className="ml-auto text-slate-500 dark:text-slate-400">{saveState}</p>
        </div>

        {/* Notes Content */}
        {filteredNotes.length === 0 ? (
          <div className="py-20 text-center rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
              {searchTerm ? "No matching documents found" : "No notes yet"}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5">
              {searchTerm 
                ? `No notes match your search "${searchTerm}". Try a different term or clear the filter.` 
                : "Create your first document to capture your thoughts, meetings, or project tasks."}
            </p>
            <button
              onClick={handleOpenNew}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Write a note</span>
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteNote}
                onTogglePin={handleTogglePin}
                onShare={handleShare}
              />
            ))}
          </div>
        ) : (
          <NoteTable
            notes={filteredNotes}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteNote}
            onTogglePin={handleTogglePin}
          />
        )}

      </main>

      {/* Note Modal */}
      <NoteModal
        isOpen={isNoteModalOpen}
        onClose={() => setIsNoteModalOpen(false)}
        onSave={handleSaveNote}
        editingNote={editingNote}
        owner={user.uid}
        folders={folders}
      />

      {toast && <Toast {...toast} onClose={closeToast} />}

    </div>
  );
}
