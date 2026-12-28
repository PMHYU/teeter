/**
 * The game logic the API needs, bundled into api/_lib/core.mjs by scripts/build-api.mjs
 * (Vercel runs functions as plain Node ESM, which can't load the game's extensionless imports).
 */
export { buildDailyClimb, CONTENT_HASH } from '../src/content/trueTower';
export { scoreRun, type RunScore } from '../src/content/scoreRun';
export { dayNumber } from '../src/core/daily';
