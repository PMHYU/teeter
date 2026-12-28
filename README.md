# Teeter (working title)

A daily 2–3 minute browser game: random chaos challenges, bet a block size on yourself, stack your tower, don't let it fall.
Design brief: [GAME_DESIGN.md](GAME_DESIGN.md).

## Run it

```powershell
npm install
npm run dev            # game at http://localhost:5173
```

Backend (optional locally; the game works without it):

```powershell
cd worker
npm install
npm run migrate:local  # creates the local D1 (SQLite) database
npm run dev            # API at http://127.0.0.1:8787, proxied by Vite at /api
```

## Dev URLs

| URL | What |
|---|---|
| `/` | The real daily run (counts: one per day) |
| `/?dev=1` | Daily run with an AGAIN button (doesn't count) |
| `/?seed=anything` | A different run sequence (doesn't count) |
| `/?gallery` | Every challenge, playable alone at easy/mid/hard |
| `/?c=stop&d=0.8` | One challenge on repeat at difficulty 0.8 |

Keys: `1/2/3` pick a block, `Space/Enter` for tap challenges, `M` toggles sound.

## Layout

```
src/core/        rng (seeded), daily numbering, input, storage
src/tower/       tower model + sway, block art with faces, Matter.js collapse (lazy)
src/challenges/  types, families, registry, sequencer, list/ (one file per challenge)
src/game/        state machine, layout, background, end screen
src/audio/       procedural sfx + adaptive music (Web Audio, no samples)
src/fx/          particles, shake, hit-stop, floaters, haptics
src/share/       emoji-tower share text
src/net/         fire-and-forget API client
worker/          Cloudflare Worker + D1: runs, percentiles, crowd answers, (later) passes
tests/           vitest
```

## Adding a challenge

1. Create `src/challenges/list/<name>.ts` exporting a `ChallengeDef` (see `types.ts`).
2. Add it to `CHALLENGES` in `registry.ts`.
3. Try it at `/?c=<id>&d=0.2` and `&d=0.95`. Run `npm test`.
