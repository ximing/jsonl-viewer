# JSONL Viewer

A fast, modern JSONL (JSON Lines) file viewer built with React + TypeScript. Supports PWA installation, multi-file parallel display, drag-to-split layout, and IndexedDB persistence.

## Features

- **PWA Support** - Installable as a native app on any device, works offline
- **Drag & Drop Upload** - Drop `.jsonl` files directly onto the page to open them
- **Fast Filtering** - Real-time text search across all JSON objects (300ms debounce)
- **Virtual Scrolling** - Efficiently handles 10,000+ lines without performance degradation
- **Dual View Mode** - Switch between raw and pretty-printed JSON
- **Sort Control** - Toggle ascending/descending line order per file
- **Dark Theme** - Eye-friendly dark UI throughout
- **Multi-file Parallel View** - Open multiple files simultaneously in tabs or split panes
- **Drag-to-Split** - Drag a tab to the edge of any pane to create a horizontal or vertical split
- **IndexedDB Persistence** - Files survive page refresh; data stored locally in the browser
- **File Management** - Rename, delete, and export files from the sidebar

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite 7.x |
| Styles | Tailwind CSS 3 |
| Virtual Scroll | @tanstack/react-virtual |
| Storage | idb (IndexedDB wrapper) |
| PWA | vite-plugin-pwa (Workbox) |
| Drag & Drop | dnd-kit |
| Animation | framer-motion |
| Parsing | Web Worker (background thread) |
| Server | Nginx (static files) |
| Deployment | Docker (multi-stage build) |
| CI | GitHub Actions |

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+

### Development

```bash
# Install dependencies
pnpm install

# Start development server (hot reload)
pnpm dev
```

Open http://localhost:5173 in your browser.

### Production Build

```bash
pnpm build
```

Built artifacts are output to `packages/web/dist/`.

### Preview Production Build

```bash
pnpm --filter web preview
```

## Docker Deployment

### Build Image

```bash
docker build -t jsonl-viewer .
```

### Run Container

```bash
docker run -p 8080:80 jsonl-viewer
```

Open http://localhost:8080 in your browser.

### Using Docker Compose

```yaml
services:
  jsonl-viewer:
    image: jsonl-viewer:latest
    ports:
      - "8080:80"
    restart: unless-stopped
```

## Project Structure

```
jsonl-viewer/
├── .github/
│   └── workflows/
│       └── docker-build.yml     # Build & push Docker image to GHCR
├── packages/
│   └── web/                     # React SPA
│       ├── src/
│       │   ├── components/      # React components
│       │   ├── contexts/        # AppContext (global state)
│       │   ├── hooks/           # useFileUpload, useFileWorker, useIndexedDB
│       │   ├── utils/           # file.ts helpers, db.ts (IndexedDB)
│       │   ├── types/           # TypeScript type definitions
│       │   ├── workers/         # jsonl-parser.worker.ts (Web Worker)
│       │   ├── App.tsx
│       │   └── main.tsx
│       ├── public/
│       │   └── icons/           # PWA icons (192x192, 512x512)
│       ├── vite.config.ts       # Vite + PWA plugin config
│       └── tsconfig.json
├── Dockerfile                   # Multi-stage build (Node builder + nginx)
├── nginx.conf                   # nginx config with security headers
├── pnpm-workspace.yaml
└── package.json
```

## Limits & Constraints

| Constraint | Value |
|-----------|-------|
| Max file size | 50 MB per file |
| Max open files | 10 simultaneously |
| Max lines loaded | 10,000 lines per file |
| Total storage | 100 MB (IndexedDB) |

Files exceeding 10,000 lines are truncated; a warning is shown in the UI.

## Code Quality

```bash
# Type check
pnpm --filter web type-check

# Lint (ESLint 9 flat config)
pnpm --filter web lint

# Format check (Prettier)
pnpm --filter web format:check

# Run all checks
pnpm --filter web check
```

## CI/CD

GitHub Actions builds and pushes the Docker image to GitHub Container Registry (GHCR) on every push to `main` and on version tags (`v*`). Pull requests trigger lint and type-check only (no push).

The workflow also runs type-check, lint, and format validation as a separate job.

## Browser Support

- Chrome / Edge 90+
- Firefox 90+
- Safari 15+

PWA installation is supported on all Chromium-based browsers and Safari on iOS 16.4+.

## License

MIT
