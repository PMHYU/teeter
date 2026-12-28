/**
 * npm run icons: draws the app icons and the link-preview card (og.png) from SVG, in the
 * blueprint look, into public/. Run once after a design change and commit the output.
 * Text uses Arial Black / Consolas (system fonts) since the PNGs are rendered on a dev machine.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const PAPER = '#0b2350', LINE = '#e6eeff', MUTED = '#9fb8e8', BUILT = '#eef3ff', ACCENT = '#ff5a1f', GOLD = '#f2c14e';

function grid(w: number, h: number, step: number) {
  return `<defs>
    <pattern id="minor" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M ${step} 0 L 0 0 0 ${step}" fill="none" stroke="${MUTED}" stroke-opacity="0.10" stroke-width="1"/></pattern>
    <pattern id="major" width="${step * 5}" height="${step * 5}" patternUnits="userSpaceOnUse"><rect width="${step * 5}" height="${step * 5}" fill="url(#minor)"/><path d="M ${step * 5} 0 L 0 0 0 ${step * 5}" fill="none" stroke="${MUTED}" stroke-opacity="0.2" stroke-width="1"/></pattern>
    <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="${MUTED}" stroke-opacity="0.45" stroke-width="2"/></pattern>
    <radialGradient id="lift" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#14336e"/><stop offset="1" stop-color="${PAPER}"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#lift)"/><rect width="${w}" height="${h}" fill="url(#major)"/>`;
}

/** A small tower: blocks bottom-up (widths), one golden, a mystery block on the hook. */
function tower(cx: number, ground: number, unit: number, o: { hook?: boolean; stamp?: boolean } = {}) {
  const widths = [4.0, 3.2, 2.5, 1.8];
  const h = 1.15 * unit;
  let y = ground;
  let s = '';
  widths.forEach((w, i) => {
    const pw = w * unit;
    y -= h;
    s += `<rect x="${cx - pw / 2}" y="${y}" width="${pw}" height="${h - unit * 0.06}" rx="${unit * 0.06}" fill="${i === 2 ? GOLD : BUILT}"/>`;
  });
  // Ground line + hatch
  s += `<rect x="${cx - 3 * unit}" y="${ground}" width="${6 * unit}" height="${unit * 0.6}" fill="url(#hatch)"/><line x1="${cx - 3.2 * unit}" y1="${ground}" x2="${cx + 3.2 * unit}" y2="${ground}" stroke="${LINE}" stroke-width="${Math.max(2, unit * 0.05)}"/>`;
  if (o.hook) {
    const my = y - h * 1.9;
    const mw = 2.6 * unit;
    s += `<line x1="${cx}" y1="0" x2="${cx}" y2="${my - unit * 0.12}" stroke="${ACCENT}" stroke-width="${Math.max(2, unit * 0.07)}"/>`;
    s += `<rect x="${cx - unit * 0.25}" y="${my - unit * 0.22}" width="${unit * 0.5}" height="${unit * 0.14}" fill="${ACCENT}"/>`;
    s += `<rect x="${cx - mw / 2}" y="${my}" width="${mw}" height="${h}" fill="none" stroke="${LINE}" stroke-width="${Math.max(2, unit * 0.05)}" stroke-dasharray="${unit * 0.22} ${unit * 0.14}"/>`;
    s += `<text x="${cx}" y="${my + h * 0.74}" text-anchor="middle" font-family="Arial Black" font-size="${h * 0.7}" fill="${LINE}">?</text>`;
  }
  return s;
}

function icon(size: number, pad = 0) {
  const u = (size - pad * 2) / 8.6;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${grid(size, size, size / 16)}
  <g transform="translate(0 ${pad * 0.2})">${tower(size / 2, size - pad - u * 0.9, u, { hook: true })}</g>
</svg>`;
}

function og() {
  const W = 1200, H = 630;
  const wm = `<text x="80" y="250" font-family="Arial Black" font-size="132" fill="${LINE}" letter-spacing="4">TEETE<tspan fill="${ACCENT}">R</tspan></text>`;
  const stamp = `<g transform="translate(975 150) rotate(-6)"><rect x="-150" y="-38" width="300" height="76" fill="none" stroke="${GOLD}" stroke-width="5"/><rect x="-140" y="-28" width="280" height="56" fill="none" stroke="${GOLD}" stroke-width="2"/><text x="0" y="13" text-anchor="middle" font-family="Arial Black" font-size="34" fill="${GOLD}" letter-spacing="2">TRUE TOWER</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  ${grid(W, H, 24)}
  <rect x="16" y="16" width="${W - 32}" height="${H - 32}" fill="none" stroke="${LINE}" stroke-opacity="0.5" stroke-width="2"/>
  <text x="84" y="110" font-family="Consolas" font-size="24" fill="${MUTED}" letter-spacing="4">A DAILY TOWER OF FACTS</text>
  ${wm}
  <text x="84" y="330" font-family="Arial" font-size="38" fill="${LINE}">Stack what you know.</text>
  <text x="84" y="380" font-family="Arial" font-size="38" fill="${LINE}">The truth decides if it stands.</text>
  <text x="84" y="520" font-family="Consolas" font-size="22" fill="${MUTED}" letter-spacing="3">ONE CLIMB A DAY · 4 STAGES · SAME FOR EVERYONE</text>
  ${tower(975, 560, 58)}
  ${stamp}
</svg>`;
}

const out = 'public';
mkdirSync(out, { recursive: true });
const favicon = icon(64);
writeFileSync(`${out}/favicon.svg`, favicon);
const jobs: [string, string, number][] = [
  ['apple-touch-icon.png', icon(180), 180],
  ['icon-192.png', icon(192), 192],
  ['icon-512.png', icon(512), 512],
  // Maskable: art inside the 80% safe zone
  ['icon-maskable-512.png', icon(512, 56), 512],
  ['og.png', og(), 1200],
];
await Promise.all(jobs.map(([name, svg, w]) => sharp(Buffer.from(svg)).resize({ width: w }).png({ compressionLevel: 9 }).toFile(`${out}/${name}`)));
console.log('wrote', ['favicon.svg', ...jobs.map((j) => j[0])].join(', '));
