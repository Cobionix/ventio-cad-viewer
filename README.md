# Ventio CAD Viewer

A web-based 3D CAD viewer built with Node.js, React, and Three.js — inspired by [ventio.io](https://ventio.io).

![Dark Theme](https://img.shields.io/badge/theme-dark%20%2F%20light-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

## Features

### 3D Viewer
- Load **STL**, **OBJ**, **GLTF/GLB**, and **PLY** files
- Built-in demo scene with a parametric bracket assembly
- Orbit, pan, and zoom controls with damping
- Named camera views — Front, Back, Top, Bottom, Left, Right, Iso
- **Fit All** button that preserves your current viewing angle
- Solid, wireframe, and X-ray view modes
- Section clipping planes (X / Y / Z)
- Scale bar with both metric and imperial readout

### Selection & Transform
- Click to select parts (group-level selection)
- Selected objects highlight in blue with emissive glow
- **Move** and **Rotate** tools with interactive gizmo handles
- Exact position/rotation input panel with per-axis number fields
- Reset position or rotation with one click

### Parts Library
- 25+ parametric parts across 5 categories: Fasteners, Structural, Mechanical, Piping, Primitives
- Search and filter parts by name or description
- **Profile parts** (I-Beam, L-Beam, tubes, pipes, shafts) support custom lengths
- Inline length editing — select a placed profile part to modify its length directly in the viewport
- Duplicate part names auto-increment: `Hex Bolt`, `Hex Bolt (2)`, `Hex Bolt (3)`

### Annotations & Measurements
- Double-click to place text annotations on surfaces
- Measurement tool — double-click two points to measure distance
- Distances display in the selected unit system

### Unit System
- Profile-wide **Metric / Imperial** toggle under user profile
- Affects all UI: scale bar, parts library, inline editor, transform panel, tree names, measurements
- Persisted to `localStorage`

### Authentication & Projects
- Register / login with token-based auth (scrypt password hashing)
- Create, rename, and delete projects
- Upload and attach 3D models to projects
- JSON file-based storage (no database required)

### Theming
- **Dark** and **Light** mode with full CSS variable support
- 3D canvas background, lighting, and grid adapt to the theme
- Persisted to `localStorage`

## Tech Stack

| Layer     | Technology                                      |
|-----------|--------------------------------------------------|
| Frontend  | React 19, Three.js 0.183, @react-three/fiber, @react-three/drei |
| Bundler   | Vite 6                                           |
| Backend   | Express 5 (Node.js 18+)                         |
| Storage   | JSON files (`data/users.json`, `data/projects.json`) |
| Uploads   | Multer → `uploads/` directory                    |

## Getting Started

### Prerequisites
- Node.js ≥ 18

### Install & Run

```bash
# Install dependencies
npm install

# Start the backend (port 4000)
node server/index.js &

# Start the frontend dev server (port 3000)
npx vite --host 0.0.0.0
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npx vite build
```

Static files are output to `dist/`. The Express server serves the API on port 4000; configure your reverse proxy accordingly.

## Project Structure

```
├── server/
│   └── index.js           # Express API — auth, projects, file upload
├── src/
│   ├── App.jsx            # Root component, routing, state management
│   ├── main.jsx           # Entry point
│   ├── components/
│   │   ├── ViewerCanvas.jsx   # 3D canvas, model loading, transforms, scale bar
│   │   ├── Header.jsx         # Top bar with user menu, theme & unit toggles
│   │   ├── Toolbar.jsx        # Left toolbar — tools, views, fit all
│   │   ├── Sidebar.jsx        # Right panel — model tree, properties, annotations
│   │   ├── PartsLibrary.jsx   # Modal parts catalog with profile length input
│   │   ├── StatusBar.jsx      # Bottom status bar
│   │   ├── UploadModal.jsx    # File upload dialog
│   │   ├── LoginPage.jsx      # Login / register page
│   │   └── WorkspacePage.jsx  # Projects dashboard
│   ├── styles/
│   │   └── global.css         # All styles, dark/light theme variables
│   └── utils/
│       └── demoModels.js      # Parts catalog, parametric geometry, demo scene
├── index.html
├── vite.config.js
└── package.json
```

## License

MIT
