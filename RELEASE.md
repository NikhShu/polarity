# Release Checklist — POLARITY

## Build & verify

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run preview   # smoke-test the production bundle in a browser
```

## Ship criteria

- [x] `tsc --noEmit` clean under strict mode (`noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`).
- [x] Vitest unit suite green (48 tests across magnetism, difficulty, spawn fairness, scoring, storage, math).
- [x] `vite build` succeeds; produces self-contained `dist/index.html` + hashed JS/CSS with relative `./` base.
- [x] No external runtime assets, fonts, or audio — fully procedural WebAudio + Graphics.
- [x] Input works on desktop (`Space`, `Esc`, `Enter`, `F` fast-forward) and touch (tap arena, HUD buttons including `1x`/`2x`, portrait auto-rotation).
- [x] `docs/screenshots/` populated (`menu.png`, `gameplay.png`, `paused.png`, `gameover.png`) and referenced by `README.md`.
- [x] Persistence is validated and degrades gracefully when `localStorage` is unavailable.
- [x] All scenes/systems unregister listeners on shutdown (no duplicate handlers across restarts).

## Manual smoke test

1. `npm run preview`, open the printed local URL.
2. Menu renders: title, orb preview, instructions, best score, PLAY / SKIN / SOUND buttons.
3. Start a run: HUD shows score, combo, polarity pill, timer, SFX and pause buttons.
4. Press `Space` / tap arena: polarity pill flips between POSITIVE + and NEGATIVE −.
5. Energy orbs appear with dashed telegraph rings; collecting raises score and combo.
6. `Esc` / pause button opens the pause overlay; Resume / Restart / Main Menu all work.
7. Colliding with a spiked hazard ends the run and shows the Game Over panel with stats and unlocks.
8. Retry (`Enter` or button) starts a clean run; no console errors or stuck input.

## Deploy

`dist/` is a static site — upload its contents to any static host. For AWS: S3 static website + CloudFront (or Amplify Hosting). Relative asset paths (`base: './'`) allow sub-path hosting without extra configuration.

## Originality note

Magnetic polarity mechanics already exist in arcade titles. Review the originality warning in `POLARITY_Game_Development_Guide.md` before commercial marketing or store submission.
