# nodenote

Web-based note-taking application with tree-structured nodes and mermaid diagram support.

## 🚀 Features

- **Infinite canvas** — zoom and pan
- **Bubble nodes** — click on canvas to create a node with instant editing
- **Tree structure** — connect nodes together
- **Mermaid diagrams** — import diagrams as nodes
- **Spaces** — collection of projects/workspaces
- **Sync** — Supabase for authentication and storage
- **Design** — black & white theme with glassmorphism effects

## 🛠 Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS v4
- Framer Motion (animations)
- Zustand (state management)
- Supabase (auth + database)

## 📦 Installation

```bash
npm install
```

## ⚙️ Setup

1. Create a project on [Supabase](https://supabase.com)
2. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
3. Fill in `.env` with your Supabase keys

## 🏃 Running

```bash
npm run dev
```

The app will open at `http://localhost:5173`

## 📁 Structure

```
src/
├── components/
│   ├── Canvas/         # Canvas component
│   ├── Node/           # Node component
│   ├── Toolbar/        # Toolbar
│   ├── SpaceMenu/      # Spaces menu
│   ├── MermaidEditor/  # Mermaid editor
│   └── Auth/           # Authentication
├── store/
│   ├── canvasStore.ts  # Canvas state
│   └── spaceStore.ts   # Spaces state
├── types/
│   └── index.ts        # TypeScript types
└── lib/
    └── supabase.ts     # Supabase client
```

## 🎯 Usage

### Creating nodes
- **Click on canvas** → new node with input field
- **Enter** → save node
- **Esc** → save and exit

### Controls
- **Drag** — hold LMB on node
- **Zoom** — Ctrl + mouse wheel
- **Pan** — drag background
- **Connect** — `+` button on node creates a child

### Spaces
- Open spaces menu (folder icon)
- Create a new space
- Switch between projects

### Mermaid
1. Click "Add" → "Mermaid Diagram"
2. Enter diagram code:
```
graph TD
  A --> B
  B --> C
  B --> D
```
3. Click "Create Nodes"

### Export
- "Export" button → downloads JSON with all nodes

## 📝 License

MIT
