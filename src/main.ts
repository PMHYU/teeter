import '@fontsource/unbounded/latin-800.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import '@fontsource/architects-daughter/latin-400.css';
import { inject } from '@vercel/analytics';
import { TrueTowerGame } from './game/trueTowerGame';

/**
 * Production runs one thing: today's climb. Every switch below (?dev, ?seed, ?theme) and the `__game` handle exist only in the dev server; the build strips them, so
 * players can't replay, pick another puzzle, or read the answers from the console.
 */
const DEV = import.meta.env.DEV;
const params = new URLSearchParams(DEV ? location.search : '');
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ui = document.getElementById('ui') as HTMLElement;

interface Loop { update(dt: number): void; render(): void }

function run(game: Loop) {
  if (DEV) (window as unknown as { __game: Loop }).__game = game;
  let last = performance.now();
  const frame = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function boot() {
  // Cookie-free page-view counts (Vercel Web Analytics), production only
  if (!DEV) inject({ mode: 'production' });
  run(new TrueTowerGame(canvas, ui, {
    seed: params.get('seed') ?? undefined,
    dev: params.has('dev'),
    theme: params.get('theme') ?? undefined,
    city: params.has('city') ? Number(params.get('city')) || 0 : undefined,
  }));
}

boot();
