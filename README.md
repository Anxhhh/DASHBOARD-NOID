# NOID. ORBIT — 3D Command Dashboard

A full Three.js WebGL redesign of the **NOID. ORBIT** digital identity & smart metal NFC card dashboard, built with the NOID design system (`Space Grotesk`, `DM Mono`, `Oxanium`, void obsidian `#050507`, laser crimson `#FF1E2D`, subtle CRT scanlines, and tactical HUD reticle framing).

## Features

- **01 // Overview**: Command center KPIs, embedded live 3D metal NFC card stage, Recharts `7D` / `30D` tap velocity area chart, recent signal activity feed, and entry channel split.
- **02 // 3D Card Studio**: Physically based Three.js smart metal NFC card configurator with procedural studio `PMREMGenerator` reflections, 4 alloy finishes (*Obsidian Matte*, *Crimson Anodized*, *Brushed Titanium*, *Ghost Chrome*), real-time `CanvasTexture` front/back engraving & QR matrix, drag-to-orbit, flip, and animated NFC shockwave rings.
- **03 // Profile Builder**: Live public card editor for `wearenoid.com/@ansh` with reorderable/toggleable signal blocks and a real-time mobile NFC preview frame.
- **04 // Analytics Globe**: Interactive Three.js 3D global tap topology globe with Fibonacci dot-cloud surface, glowing city beacons, animated Bezier energy arcs, and synced Recharts conversion charts.
- **05 // Connections**: Searchable contact/lead directory with status filters, inline status updates, manual entry, email copy, and CSV export.
- **06 // Hardware & Drops**: Serialized NFC card fleet manager with remote lock/unlock controls and `WAVE 01 — ORBITAL LOCK` reservation module.
- **07 // Settings**: Toggleable high-DPI WebGL fidelity, ambient orbital backdrop, CRT scanlines, synthesized Web Audio FX, and reduced motion mode.

## Tech Stack

- React 19 + TypeScript + Vite 6
- Three.js (custom GLSL Fresnel shaders, PBR `MeshPhysicalMaterial`, `PMREMGenerator`, dynamic `CanvasTexture`)
- Tailwind CSS v4
- Recharts & Lucide React

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```
