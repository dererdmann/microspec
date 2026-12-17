# MicroSpec — Grid-Driven Micro Graphics Generator

**MicroSpec** is a free, browser-based micro graphics studio for designing industrial spec plates, Swiss editorial labels, telemetry HUDs, logistics stickers, scannable QR/barcodes, and textured print proofs on a precision modular grid.

- **Live Studio**: [microspec.dirk-lankamp.com](https://microspec.dirk-lankamp.com/)
- **Portfolio**: [dirk-lankamp.com](https://dirk-lankamp.com/)
- **Source Repository**: [github.com/dererdmann/microspec](https://github.com/dererdmann/microspec)
- **AI Documentation**: [`/llms.txt`](./public/llms.txt) · [`/llms-full.txt`](./public/llms-full.txt)

![MicroSpec OpenGraph Preview](./public/og-image.png)

## Features

- **15 Snap-to-Grid Modules**: 49 custom SVG icons (including `2×1` and `3×1` wide marks), typography labels, rule lines, scannable QR codes (`qrcode`), Code128 barcodes (`bwip-js`), datum date stamps, calibrated measurement rulers, waveforms, progress bars, radar charts, serial numbers, geo coordinates, procedural halftone dot fields, CMYK/mono print calibration strips, and an interactive 8×8 pixel draw pad.
- **Smart Remix & Presets**: 8 curated starter presets (*Field Spec 01*, *Acid Editorial*, *Tokyo Transit*, *Signal Telemetry*, *Atelier Script*, *Monolith Bento*, *Cobalt Blueprint*, *Phosphor CRT*), 6 procedural composition archetypes, and local custom preset saving.
- **Typography & Print Styling**: 9 curated Google Font families (*42dot Sans*, *IBM Plex Mono*, *Special Gothic Expanded One*, *Instrument Serif*, *Pinyon Script*, *Space Grotesk*, *Inter*, *JetBrains Mono*, *Silkscreen*), 5 aspect ratios, 3 grid densities, 6 grid guide styles, custom color pickers, and optional print crop marks.
- **6 Surface Finishes**: Paper, Film Grain, Holographic Foil, CRT Scanlines, Brushed Aluminum, and Concrete Stencil.
- **4 Export Pipelines**:
  - **PNG — Full Graphic (3×)**: High-resolution raster with background & active surface finish.
  - **PNG — Transparent (3×)**: Crisp foreground graphics only (no background or texture overlay).
  - **JPG — Print Proof (3×)**: Compressed print-ready raster with finish.
  - **SVG — Pure Vector**: Editable vector paths for Figma, Illustrator, and cutters.

## Local Development

```bash
npm install
npm run dev
```

### Build & Lint

```bash
npm run build
npm run lint
npm run preview
```

## Tech Stack

- **React 19** + **TypeScript** + **Vite 8**
- **SVG Canvas Engine** with deterministic seeded procedural generators (`prng.ts`, `gridEngine.ts`, `composer.ts`)
- **Client-Side Codecs**: `qrcode`, `bwip-js`, HTML5 Canvas 3× export pipeline
- **Zero backend**: All state and presets are persisted locally in `localStorage`.

## License

MIT — see [LICENSE](./LICENSE).
