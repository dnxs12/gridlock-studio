# Gridlock Studio — Constraint-Locked Brand Layout Engine

**Gridlock Studio** is a parametric, token-driven layout engine built for the **Create** stage of my TKS AI Focus project (*Beyond the Prompt*). Instead of prompting an image generator and hoping text, logos, and margins line up, it enforces brand constraints mathematically on a grid and exports clean, production-ready SVG and 2× PNG artwork.

---

## Key Features

- **Multi-Format Canvas Presets**: Switch seamlessly between `Poster (4:5)`, `Social (16:9)`, `Slide (16:9)`, and `Mobile (9:16)` with preset-specific columns, margins, and base typography.
- **Deterministic Constraint Layout Engine (`src/engine/layout.ts`)**:
  - Configurable grid unit (`8`, `12`, or `16` px), column count (`4`, `6`, `8`, or `12`), outer margins, type scale, alignment (`left`, `center`, `grid-edge`), baseline snapping, and grid locking.
  - Real-time collision & boundary checks (`overflows`, `overlaps`, `overflowReasons`) reported per element (`headline`, `subhead`, `divider`, `cta`, `logo`, `image`).
  - Automatic WCAG-inspired contrast calculation (`getRelativeLuminance`, `pickContrastText`) so text stays readable on custom accent and background tokens.
- **Logo Backing Plates & Drag-and-Drop Media (`src/engine/media.ts`)**:
  - Upload or **drag-and-drop** custom logos (`top-left` / `top-right`) with optional **Light**, **Dark**, or **None** rounded backing plates, balanced inner padding, and crisp border strokes in both live preview and SVG export.
  - Place photography in `full-bleed`, `right-split`, or `framed-block` slots with automatic legible scrim defaults (`40%` on full-bleed photos).
- **Live Overlays & Token Inspector**: Toggle grid lines, margins, and crosshairs; inspect computed coordinates and column spans; and edit/validate raw JSON brand tokens (`stateToRawJson` / `parseRawJsonTokens`).
- **Clean Export Suite**: Export crisp standalone vector SVGs (`renderStandaloneSvg` / `downloadSvg`) and 2× high-resolution PNGs (`downloadPng2x`).

---

## Local Development

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Type-check and build for production
npm run build

# Preview production build
npm run preview
```

---

## Tech Stack

- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite 6
- **Typography**: Geist & Geist Mono
- **Core Modules**: `src/engine/layout.ts` (constraint solver & exporters), `src/engine/media.ts` (asset ingestion), `src/components/{Artboard,Controls,Inspector}.tsx`
