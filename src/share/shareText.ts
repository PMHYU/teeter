/** Spoiler-free share text for the daily climb. */

export interface StageRow {
  fits: ('fit' | 'wobble' | 'tip' | 'fallen')[];
  sharp: number;
}

/**
 * TRUE TOWER share: the climb's own shape, one row per stage, Summit on top.
 * No item names, no values. 🟩 fits · 🟨 wobbles · 🟥 tipped · ⬛ fell with it.
 */
export function buildTowerShare(day: number, theme: string, height: number, rows: StageRow[], o: { trueTower: boolean; collapsed: boolean }): string {
  const sq = { fit: '🟩', wobble: '🟨', tip: '🟥', fallen: '⬛' } as const;
  const lines = rows.slice().reverse().map((r) => r.fits.map((f) => sq[f]).join(''));
  const sharp = rows.reduce((a, r) => a + r.sharp, 0);
  const tail = [sharp ? `⚡ ${sharp} sharp` : '', o.trueTower ? '🌟 TRUE TOWER' : '', o.collapsed ? '💥 collapsed' : ''].filter(Boolean).join(' · ');
  const out = [`Teeter #${day} · ${theme} · ${height.toFixed(1)}m`, ...lines];
  if (tail) out.push(tail);
  return out.join(String.fromCharCode(10));
}
