/**
 * Construction drawings: a live blueprint. Navy paper, chalk lines, built blocks in paper white,
 * redline for errors, highlighter for warnings, the crane orange as the one hot color.
 * Nothing relies on color alone.
 */
export const PAPER = '#0b2350';        // background paper
export const INK = PAPER;              // dark text (on built blocks, on orange buttons)
export const SURFACE = '#0f2d63';      // panels
export const EDGE = 'rgba(230,238,255,0.28)'; // hairlines
export const LINE = '#e6eeff';         // chalk: lines and type
export const CHALK = LINE;
export const MUTED = '#9fb8e8';        // small labels
export const CHALK_DIM = MUTED;
export const BUILT = '#eef3ff';        // a built block
export const REDLINE = '#ff5d5d';
export const HILITE = '#ffd34d';
export const PANEL = SURFACE;
export const GRID = 'rgba(159,184,232,';  // + alpha + ')'
export const GLASS = SURFACE;
/** Signature display face (wordmark, big numbers, stamps). Only weight 800 ships. */
export const DISPLAY = `'Unbounded', 'Arial Black', Arial, sans-serif`;
/** Drafting labels: every value, card and title-block cell. */
export const MONO = `'IBM Plex Mono', ui-monospace, Menlo, Consolas, monospace`;
/** Architect's handwriting: notes, ticks and corrections on the drawing. */
export const HAND = `'Architects Daughter', 'Segoe Print', 'Comic Sans MS', cursive`;
export const FONT = `'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif`;

export const CYAN = '#4f8ef7';         // primary action (= common blue)
export const VIOLET = '#9b72e8';
export const MAGENTA = '#e05267';
export const GOOD = '#58c27d';
export const BAD = '#ff5d5d';
export const GOLD = '#f2c14e';
/** Signature: crane orange. Actions, the crane cable, the current floor. */
export const ACCENT = '#ff5a1f';

/** Block sizes: each has its own color AND its own silhouette (not color alone). */
export const BLOCKS = [
  { name: 'BRICK', meters: 1, w: 3.2, h: 1, color: CYAN, dark: '#2f5fb0', emoji: '🟦', damage: 15 },
  { name: 'CRATE', meters: 2.5, w: 2.6, h: 2.5, color: VIOLET, dark: '#6646a8', emoji: '🟪', damage: 30 },
  { name: 'MONOLITH', meters: 5, w: 2, h: 5, color: MAGENTA, dark: '#9c2f40', emoji: '🟥', damage: 55 },
] as const;

export type BlockSize = 0 | 1 | 2;

/** Colors used by THIS OR THAT breathers (block takes the player's choice color). */
export const CHOICE_COLORS = ['#9b72e8', '#4f8ef7', '#e05267', '#58c27d', '#f2c14e', '#e8833a'];
