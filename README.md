# POLARITY — Magnetic Survival

POLARITY is a fast, readable 2D browser arcade game. You pilot a magnetic orb: flip its polarity to **repel** matching objects and **attract** opposite ones. Collect glowing energy, dodge spiked hazards, chain combos, and survive as the field gets faster.

> Core rule: `same polarity repels · opposite polarity attracts`.

## Screenshots

<!-- Add screenshots of the UI here. Suggested captures:
1. Menu screen (title, instructions, PLAY/SKIN/SOUND buttons)
2. In-game HUD + active run (energy/hazards on the field)
3. Pause overlay
4. Game Over panel (score, best, unlocks)
-->

| Menu | Gameplay |
| --- | --- |
| ![Menu screen](docs/screenshots/menu.png) | ![Gameplay](docs/screenshots/gameplay.png) |

| Paused | Game Over |
| --- | --- |
| ![Pause overlay](docs/screenshots/paused.png) | ![Game over panel](docs/screenshots/gameover.png) |

## Features

- **One-button core mechanic** — tap/click/press Space to switch polarity; the whole game is readable at a glance.
- **Magnetic force play** — same polarity repels, opposite attracts (inverse-distance force, clamped for stability).
- **Two object types** — round **energy** (collect for points) and spiked **hazards** (one hit ends the run).
- **Combo scoring** — chain energy pickups within a 3s window to build a score multiplier.
- **Rising difficulty** — faster spawns and denser patterns over time, capped at 20 active objects.
- **Spawn telegraphs** — a dashed ring + arrow previews each object's entry direction before it becomes active.
- **Cosmetic progression** — 6 unlockable orb skins (Classic, Ember, Frost, Violet, Jade, Solar) gated by best score.
- **Achievements** — First Spark, Chain Reaction (5x combo), Momentum (500 pts), Steady Hand (60s survival).
- **Persistent save** — best score, totals, sound setting, achievements, and selected skin in `localStorage` (`polarity.save.v1`), with safe fallback when storage is blocked.
- **Procedural everything** — all visuals and SFX are generated at runtime (no image/audio/font assets to load).
- **Responsive canvas** — fixed 800×600 logical game, scaled with Phaser `FIT` + centered for desktop and mobile.

## Tech stack (and why)

| Technology | Version | Why it's used |
| --- | --- | --- |
| **[Phaser 3](https://phaser.io/)** | 3.90.0 | Mature 2D HTML5 game framework. Handles the game loop, scene lifecycle, input (keyboard + pointer), tweens, Arcade physics body management, and canvas/WebGL rendering so the gameplay code stays small and focused. |
| **[TypeScript](https://www.typescriptlang.org/)** | 5.9.3 | Strict typing for the polarity contract (`1 \| -1`), events, save schema, and system inputs/outputs. Catches logic errors at build time and makes refactors safe. |
| **[Vite](https://vite.dev/)** | 6.4.6 | Fast dev server with HMR and a simple, reliable production bundler. `base: './'` produces a static bundle that works from any host/sub-path. |
| **[Vitest](https://vitest.dev/)** | 3.2.7 | Lightweight unit tests that share Vite's transform. Used to verify the pure gameplay math/systems (magnetism, scoring, difficulty, spawn, RNG, save) without a browser. |
| **Web Audio API** | browser | Procedural SFX (no audio files). Unlocks on first user gesture to satisfy autoplay policies. |
| **localStorage** | browser | Small, dependency-free persistence for settings/progression, validated on load with graceful fallback. |

**Design choice:** gameplay math and state live in pure, Phaser-independent modules (`src/systems`, `src/utils`, `src/storage`, `src/game/types.ts`). Phaser scenes/entities only orchestrate and render. That keeps the rules unit-testable and the tuning values centralized in `src/game/constants.ts`.

## Project structure

```text
.
├── index.html                  # App shell / meta
├── package.json
├── tsconfig.json
├── vite.config.ts              # Vite + Vitest config (base: './')
├── src/
│   ├── main.ts                 # Phaser.Game bootstrap
│   ├── styles/main.css         # Page/canvas styling
│   ├── game/                   # constants, types, events, config, GameManager
│   ├── entities/               # Player, MagneticObject, EnergyParticle, Hazard
│   ├── systems/                # Magnetism, Difficulty, Spawn, Score, Collision, Input, Audio
│   ├── scenes/                 # Boot, Menu, Game, UI overlay, GameOver
│   ├── ui/                     # Button, HUD, GameOverPanel, shared style helpers
│   ├── storage/                # SaveManager (validated localStorage persistence)
│   └── utils/                  # math, seeded RNG
├── tests/                      # Vitest unit tests for pure systems
├── dist/                       # Production build output (generated)
├── README.md
└── RELEASE.md                  # Ship checklist / smoke test / deploy notes
```

## Getting started (local)

### Prerequisites

- **Node.js 18+** (tested on Node 20/26). Includes `npm`.
- A modern desktop or mobile browser (Chrome, Edge, Firefox, Safari).

Check your versions:

```bash
node -v
npm -v
```

### 1. Clone the repository

```bash
git clone <YOUR_REPO_URL> polarity
cd polarity
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the dev server

```bash
npm run dev
```

Vite prints a local URL (usually `http://localhost:5173`). Open it in your browser. Edits hot-reload automatically.

### 4. Build and preview production

```bash
npm run build      # typecheck + production bundle into dist/
npm run preview    # serve the dist/ bundle locally
```

`npm run preview` prints a local URL (usually `http://localhost:4173`) so you can smoke-test the exact production output.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run build` | Typecheck (`tsc --noEmit`) then build production bundle to `dist/` |
| `npm run preview` | Serve the production `dist/` build locally |
| `npm test` | Run the Vitest unit suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | TypeScript strict typecheck only |

## Run on a remote machine / server

The game is a static web app (no backend). On a remote machine you have two common options:

### Option A — dev/preview server (quick)

```bash
git clone <YOUR_REPO_URL> polarity
cd polarity
npm install
npm run dev -- --host 0.0.0.0 --port 5173
# or, for the production bundle:
npm run build
npm run preview -- --host 0.0.0.0 --port 4173
```

Then open `http://localhost:5173` (or `4173`) from your machine. Make sure the port is allowed through your firewall/security group.

### Option B — deploy the static build (recommended for sharing)

```bash
npm ci
npm run build
# upload the contents of dist/ to any static host
```

`dist/` contains a self-contained `index.html` + hashed JS/CSS assets with relative (`./`) paths, so it works on:

- S3 + CloudFront (or any static object host)
- Netlify / Vercel / GitHub Pages
- Any plain web server (Nginx/Apache) serving the `dist/` folder

Example (simple local static serve of the built files):

```bash
npx serve dist
```

## How to play

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| Switch polarity | `Space` | Tap anywhere in the arena |
| Pause / resume | `Esc` | `II` button in the HUD |
| Start / retry | `Enter` | On-screen buttons |
| Toggle sound | `SFX` button (HUD/menu) | `SFX` button |
| Fast-forward 1x / 2x | `F` | `1x` / `2x` button in the HUD |

- **Same polarity repels, opposite polarity attracts.**
- Collect round **energy** for points; chaining pickups within 3 seconds builds a combo.
- Avoid spiked **hazards** — one contact ends the run.
- The **SKIN** button on the menu cycles cosmetic orb skins (unlocked by best-score milestones). It does not change gameplay.
- **Fast-forward (`F` / HUD `1x`–`2x`)** doubles simulation speed (including score and difficulty ramp); it resets to `1x` on pause and at the start of each run.

## Progression

- **Save key:** `polarity.save.v1` in `localStorage` (falls back gracefully when storage is unavailable).
- **Skins (best-score unlocks):** Classic (0), Ember (150), Frost (400), Violet (800), Jade (1500), Solar (2500).
- **Achievements:** First Spark, Chain Reaction (5x combo), Momentum (500 points), Steady Hand (60s survival).

## Quality checks

```bash
npm run typecheck   # strict TypeScript (no emit)
npm test            # 48 unit tests (magnetism, difficulty, spawn, scoring, storage, math)
npm run build       # production bundle
```

See [`RELEASE.md`](./RELEASE.md) for the full ship checklist and manual smoke-test steps.

## Credits

- **Built with** [Phaser 3](https://phaser.io/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), and [Vitest](https://vitest.dev/).
- **Art & audio** — all graphics are procedurally drawn with Phaser `Graphics` and all sound is synthesized with the Web Audio API; no third-party assets, fonts, or audio files are bundled.
- **Design & implementation** — original to this project, developed from `POLARITY_Game_Development_Guide.md`.

## Notes

- The magnetic-polarity arcade mechanic is a familiar concept; review the originality caveat in [`POLARITY_Game_Development_Guide.md`](./POLARITY_Game_Development_Guide.md) before any commercial release/store submission.
- No external assets, fonts, or audio files are required at runtime — the build is fully self-contained.
