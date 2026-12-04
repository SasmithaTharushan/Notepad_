# Notepad Cloud

<div align="center">

![Notepad Cloud](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)

**A modern, distraction-free document and note-taking workspace designed for speed and clarity, with your notes in sync across your devices.**

[Explore Live Demo](https://notepad-sasa.vercel.app) · [Report Bug](https://github.com/SasmithaTharushan/Notepad_/issues) · [Request Feature](https://github.com/SasmithaTharushan/Notepad_/issues)

</div>

---

## Overview

**Notepad Cloud** is a lightweight, responsive document workspace built for capturing thoughts, structuring project tasks, and managing personal notes with zero friction. Built with modern web standards, it bridges intuitive design with powerful document management tools including real-time cloud synchronization, dual layout modes, and instant PDF report generation.

---

## Key Features

### ⚡ Distraction-Free Writing & Live Preview
- **Split Workspace**: Toggle instantly between interactive editing and formatted live preview.
- **Dynamic Metrics**: Real-time word count, character count, and creation timestamps for every document.
- **Custom Color Accents**: Visually organize and highlight documents using color-coded priority palettes.

### 🔄 Real-Time Cloud Synchronization
- **Multi-Device Sync**: Seamlessly synchronized state powered by Firebase Cloud Firestore.
- **Universal Auth**: Secure user registration, password authentication, and one-click Google Sign-In.
- **Guest Explorer Mode**: Instant access with zero barrier to entry for guest evaluation.

### 📋 Versatile Views & Organization
- **Dual Visual Modes**: Seamlessly switch between a modern responsive **Card Grid** and an enterprise **Document Table** view.
- **Smart Filtering & Search**: Instant real-time search across titles and document content with categorized sorting.
- **Priority Pinning**: Keep critical documents and ongoing tasks pinned to the top of your workspace.

### 📄 One-Click PDF Reporting
- **Single Document Export**: Generate formatted, clean PDF documents for printing or distribution.
- **Batch Document Summary**: Compile all filtered workspace documents into an organized multi-page PDF executive summary.

### ⌨️ Power-User Keyboard Shortcuts
| Shortcut | Action |
| :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>N</kbd> / <kbd>⌘</kbd> + <kbd>N</kbd> | Create New Document |
| <kbd>Ctrl</kbd> + <kbd>K</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> | Focus Instant Search |
| <kbd>Esc</kbd> | Close Active Modal / Editor |

---

### ✍️ Writing Safety Net
- **Markdown**: preview formatted notes, import `.md` or `.txt` files, and export any note as Markdown.
- **Folders**: type a folder name on a note, then filter by it.
- **Version history**: the last 10 earlier versions of a note can be restored in the editor.
- **Share a copy**: a link holds a read-only copy of a short note after the `#`; no server stores it, and anyone with the link can read it.
- **Saved indicator**: shows whether the latest change is saved, waiting to sync, or failed.
- **Drafts**: unsaved text is kept on the device and restored if the editor closes.
- **Undo**: a deleted note can be brought back straight away.
- **Offline**: signed-in notes are cached on the device and sync when the connection returns (the app itself must already be open).

---

## Tech Stack

- **Frontend Core**: React 18, Vite
- **Styling**: Tailwind CSS, Plus Jakarta Sans typography
- **Cloud Infrastructure**: Firebase Authentication, Cloud Firestore
- **Icons**: Lucide React
- **Document Engine**: jsPDF

---

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Security rules

Each user can only reach their own notes. Publish the rules in `firestore.rules` from the Firebase console (Firestore → Rules) or with `firebase deploy --only firestore:rules`.

### Quick Setup

```bash
# Clone the repository
git clone https://github.com/SasmithaTharushan/Notepad_.git

# Navigate to project directory
cd Notepad_

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## Architecture

```
Notepad_/
├── src/
│   ├── components/       # Modular UI components (Navbar, NoteCard, NoteTable, NoteModal, etc.)
│   ├── utils/            # Document formatting and PDF generation engine
│   ├── firebase.js       # Firebase initialization & cloud listeners
│   ├── App.jsx           # Application state controller
│   ├── main.jsx          # React virtual DOM entry point
│   └── index.css         # Tailwind custom layers and typography
├── legacy-desktop-app/   # Preserved NetBeans Java Swing desktop source
├── index.html            # Single-page application entry point
└── tailwind.config.js    # Design system configuration
```

---


