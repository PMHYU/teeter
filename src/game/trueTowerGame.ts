/**
 * THE TRUE TOWER: the daily climb.
 * Four stages, each a hand of mystery blocks with a rule ("heaviest at the bottom"). Stack them in
 * the order you believe is true, drop each from the crane, reveal when you dare. Every block then
 * takes its real size, and physics judges you: it fits, it wobbles, or it tips. A girder locks each
 * stage's height; three tips and the whole tower comes down. The Summit is today's theme.
 */
import { Sfx } from '../audio/sfx';
import { dayNumber, formatCountdown, msUntilTomorrow } from '../core/daily';
import { Input } from '../core/input';
import { clamp, damp, easeOutBack } from '../core/math';
import { hashString, Rng } from '../core/rng';
import { load, persist, streaks, type DayRecord, type Save } from '../core/storage';
import { themeById, themeFor, type Theme } from '../content/themes';
import {
  BLOCK_H, buildClimb, buildDailyClimb, CONTENT_HASH, historySnapshot, judge, seedHistory, MAX_CRACKS, MIN_REVEAL, MYSTERY_W, scoreStage, SHARP_H, STAGES,
  type Climb, type Fit, type Judged, type StageScore, type TTItem, type TTPuzzle, type StageSpec,
} from '../content/trueTower';
import { Fx } from '../fx/fx';
import { dayStats, reportFact, retryPending, submitRun, type RunResponse } from '../net/api';
import { initEvents, track } from '../net/events';
import { roundRect, text, wordmark } from '../render/draw';
import { ACCENT, BAD, BUILT, DISPLAY, EDGE, GOLD, GOOD, HAND, HILITE, INK, LINE, MONO, MUTED, PAPER, REDLINE } from '../render/palette';
import { dimensionLine, drawStamp, hatch } from '../render/blueprint';
import { buildTowerShare, type StageRow } from '../share/shareText';
import { shareImage } from '../share/shareImage';
import { drawBlock } from '../tower/blockArt';
import { PencilRig, type PenTarget } from '../render/pencil';
import { drawCrane } from '../render/crane';
import { Crew, CREW_HOMES, SITE_HOMES } from '../render/crew';
import { drawRealSite } from '../render/realSite';
import { buildingOf, buildingTop, drawBuilding, drawSky, drawStreet, emptyPlot, floorsTop, INK_DARK, PLOT, searchlights, type Building, type Floor } from '../render/city';
import { easeInOut } from '../render/motion';
import { h2, inkText, setBoil, sketchCircle, sketchLine, sketchRect } from '../render/sketch';
import { installSketchBorders } from '../ui/sketchBorder';
import { Collapse } from '../tower/collapse';
import { makeBlock, Tower, type Block, type View } from '../tower/tower';
import { drawBackground } from './background';
import { computeLayout, type Layout } from './layout';

type Phase = 'title' | 'played' | 'brief' | 'pick' | 'aim' | 'land' | 'reveal' | 'done' | 'sheet' | 'girder' | 'collapse' | 'finish' | 'end';
type Stage = TTPuzzle & { spec: StageSpec };


const HIST_KEY = 'teeter.hist';
/** Today's official climb, reusing the saved cooldown window so it never replays months of days. */
function dailyClimb(day: number) {
  try { seedHistory(JSON.parse(localStorage.getItem(HIST_KEY) ?? 'null')); } catch { /* corrupt: rebuild */ }
  const climb = buildDailyClimb(day);
  try { localStorage.setItem(HIST_KEY, JSON.stringify(historySnapshot(day))); } catch { /* quota: fine */ }
  return climb;
}

export interface TTOptions {
  seed?: string;
  dev?: boolean;
  theme?: string;
  /** Dev only: fake this many past days in your city. */
  city?: number;
}

/** Floors as built, for the city (rounded: it's saved). */
function floorsOf(blocks: Block[]): Floor[] {
  const r = (v: number) => Math.round(v * 100) / 100;
  return blocks.map((b) => [r(b.w), r(b.h), r(b.x), b.kind === 'base' ? 3 : b.kind === 'girder' ? 2 : b.h > BLOCK_H + 0.01 ? 1 : 0] as Floor);
}

/** Finish timeline (s): stamp, colour pour, page turn, camera settle. Collapses skip the stamp. */
const FIN = { top: { pour: 0.7, turn: 2.1, cam: 3.1, end: 3.9 }, collapse: { pour: 0, turn: 0.8, cam: 1.8, end: 2.6 } };

const MYSTERY = '#2b4f8f';
export const FIT_COLOR: Record<Fit, string> = { fit: GOOD, wobble: GOLD, tip: BAD, fallen: BAD };
/** Gap between the tower top and the hanging block (m). */
const HANG = 2.4;
/** Seconds between block reveals (slows a little as the stack grows: suspense). */
const REVEAL_GAP = (i: number) => 0.8 + i * 0.07;
/** Pentatonic ladder: each fit in a row climbs. */
const LADDER = [523, 587, 659, 784, 880, 1047, 1175, 1319];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const tile = (color: string, extra = '') => `<i class="tile${extra}" style="background:${color}"></i>`;

interface StageDone {
  stage: Stage;
  placed: TTItem[];
  judged: Judged;
  score: StageScore;
}

export class TrueTowerGame {
  g: CanvasRenderingContext2D;
  dpr = 1;
  ui = 1;
  L!: Layout;
  input: Input;
  sfx = new Sfx();
  fx = new Fx();
  save: Save;
  day = dayNumber();
  theme: Theme;
  climb!: Climb;

  tower = new Tower();
  collapse: Collapse | null = null;
  phase: Phase = 'title';
  phaseT = 0;
  time = 0;
  view: View = { ppm: 30, cx: 0, anchorY: 0, focus: 0 };

  // Run
  stageIdx = 0;
  done: StageDone[] = [];
  cracks = 0;
  /** Height locked under girders: can never be lost. */
  locked = 0;
  measureUsed = false;
  private measuring = false;
  private measured = new Set<string>();
  collapsed = false;
  finalHeight = 0;

  // Current stage
  placed: { item: TTItem; block: Block }[] = [];
  hand: TTItem[] = [];
  /** Index in tower.blocks where this stage's first block sits. */
  private stageBase = 1;
  private aim: { item: TTItem; block: Block } | null = null;
  private aimX = 0;
  private aimVx = 0;
  private swingT = 0;
  judged: Judged | null = null;
  score: StageScore | null = null;
  private revealIdx = 0;
  private revealNext = 0;
  private fitRun = 0;
  /** 1 = the real construction site (before the first block), 0 = the blueprint. */
  private realK = 0;
  /** The blueprint sheet is unrolling over the real site. */
  private realGoing = false;
  /** The hand has been dealt this stage (only the first showing animates the deal). */
  private dealt = false;
  private flips: { i: number; t: number; fromW: number; toW: number; fromH: number; toH: number; fit: Fit }[] = [];
  /** Seconds since each block's reveal (drives the dimension sweep). */
  private dims = new Map<number, number>();
  /** Girders and the height each one locked. */
  private girders: { b: Block; m: number }[] = [];
  private shown = new Set<number>();
  private bannerT = 0;
  private ui$: HTMLElement | null = null;
  /** Game-time timers (they pause with hit-stop, unlike setTimeout). */
  private timers: { t: number; fn: () => void }[] = [];
  private later(t: number, fn: () => void) { this.timers.push({ t, fn }); }
  /** The drafting pencil, and the blocks it is drawing right now. */
  pencil = new PencilRig();
  crew = new Crew();
  private inks = new Map<Block, { t: number; kind: 'plan' | 'ink' }>();
  /** The tower crane: jib height (m, only climbs), trolley x (m), and a girder being lowered. */
  private jib = HANG + BLOCK_H + 3;
  private trolley = 0;
  private lowering: { b: Block; t: number; from: number } | null = null;
  /** The finish: the blueprint becomes the real tower, then the street. */
  private finish: { t: number; rec: DayRecord; b: Building; line: string; collapse: boolean; floor: number } | null = null;
  /** The record whose building the street shows (end / played views). */
  private cityRec: DayRecord | null = null;
  private keptFloors: Floor[] | null = null;
  /** Seconds since the wrecking ball hit (-1 before), and where on screen. */
  private crashT = -1;
  /** The collapse camera's fixed zoom (px per m): pulled back first, held through the wreck. */
  private collapsePpm: number | null = null;
  private crashAt: { x: number; y: number } | null = null;
  private cityView = { ppm: 30, cx: 0, groundY: 0 };
  private cityCache = new Map<number, Building>();

  constructor(private canvas: HTMLCanvasElement, private uiRoot: HTMLElement, private opts: TTOptions = {}) {
    this.g = canvas.getContext('2d')!;
    this.save = load();
    this.sfx.setEnabled(this.save.settings.sound);
    this.fx.reducedMotion = this.save.settings.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.theme = themeById(opts.theme) ?? themeFor(this.day);
    setBoil(!this.fx.reducedMotion);
    installSketchBorders();
    // Every stamp-button press thunks
    uiRoot.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest?.('.btn:not(:disabled)')) this.sfx.press(); });
    this.input = new Input(canvas);
    this.input.onFirstGesture = () => this.sfx.unlock();
    this.input.set({ down: () => this.onTap(), move: () => {}, up: () => {}, key: (k) => this.onKey(k) });
    this.resize();
    window.addEventListener('resize', () => this.resize());
    // Official day: the shared daily generator (45-day item cooldown). Dev overrides build a one-off climb.
    this.climb = opts.seed || opts.theme
      ? buildClimb(new Rng(opts.seed ? hashString(`tt:${opts.seed}`) : hashString(`teeter-climb-${this.day}-${this.theme.id}`)), this.theme.id)
      : dailyClimb(this.day);
    if (import.meta.env.DEV) (window as unknown as { __truth: () => string[] }).__truth = () => this.stage.truth.map((t) => t.name);
    this.mountTitle();
    initEvents(this.save.deviceId);
    if (this.official) void retryPending(this.day);
    track('title', this.day, { played: !!this.todayRecord, resume: this.resumable, visits: Object.keys(this.save.history).length });
  }

  /** Today's finished official climb, if any: one climb per day. */
  private get todayRecord(): DayRecord | undefined {
    return this.official ? this.save.history[this.day] : undefined;
  }

  /** A climb of today's that was interrupted (reload, crash) after at least one reveal. */
  private get resumable(): boolean {
    const r = this.save.run;
    return this.official && !!r && r.day === this.day && r.hash === CONTENT_HASH && r.orders.length > 0;
  }

  private titleAction() {
    this.sfx.unlock();
    if (this.todayRecord) return this.showPlayed();
    if (this.resumable) return this.resume();
    this.start();
  }

  private mountTitle() {
    const el = document.createElement('div');
    el.className = 'tt-titlebar';
    el.innerHTML = `<button class="tt-icon tt-how" aria-label="How to play">?</button><button class="tt-icon tt-stats-btn" aria-label="Stats">▥</button>`;
    el.querySelector<HTMLButtonElement>('.tt-how')!.onclick = (e) => { e.stopPropagation(); this.showHowTo(); };
    el.querySelector<HTMLButtonElement>('.tt-stats-btn')!.onclick = (e) => { e.stopPropagation(); this.showStats(); };
    this.mount(el);
  }

  /** A sheet over everything (how to play, stats); closes on its button, the backdrop or Escape. */
  private modal(cls: string, html: string): HTMLElement {
    this.uiRoot.querySelector('.tt-modal')?.remove();
    const wrap = document.createElement('div');
    wrap.className = 'tt-modal';
    wrap.innerHTML = `<div class="panel tt-end ${cls}" role="dialog" aria-modal="true">${html}<div class="tt-actions"><button class="btn blue small tt-close">Close</button></div></div>`;
    const close = () => { wrap.remove(); window.removeEventListener('keydown', esc$); };
    const esc$ = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', esc$);
    wrap.onclick = (e) => { if (e.target === wrap) close(); };
    wrap.querySelector<HTMLButtonElement>('.tt-close')!.onclick = close;
    this.uiRoot.append(wrap);
    return wrap;
  }

  showHowTo() {
    this.sfx.tap();
    track('howto', this.day);
    this.modal('tt-howto', `
      <div class="tb-head">How to play · ${STAGES.length} stages a day</div>
      <canvas class="tt-demo" aria-label="A plan block is inked to its true size: it fits, wobbles, or tips"></canvas>
      <ol class="tt-steps">
        <li><b>Stack the plans.</b> Each stage gives you mystery blocks and a rule, like <i>Oldest at the bottom</i>. Tap them in the order you believe is true.</li>
        <li><b>Reveal.</b> Every block takes its real size: the bigger the value, the wider the block.</li>
        <li><b>Physics judges.</b> ${tile(GOOD)} fits · ${tile(GOLD)} wobbles but holds · ${tile(BAD)} too big for the block below: it tips. ${MAX_CRACKS} tips and the tower falls.</li>
        <li><b>Climb.</b> A girder locks your height after each stage. The last stage is the Summit: get it all right for a <b>TRUE TOWER</b> and double it.</li>
      </ol>
      <p class="sub">⚡ Close calls you get right build taller. ↕ One Measure per climb shows a card's real value.</p>
      <p class="sub">One climb a day, the same for everyone. New climb at midnight.</p>
      <p class="sub"><a href="/privacy.html" class="tt-link">Privacy &amp; your data</a></p>`);
    this.demo(this.uiRoot.querySelector<HTMLCanvasElement>('.tt-demo')!);
  }

  /** How to play, drawn: a plan block is inked to its true size, then fits, wobbles or tips. */
  private demo(c: HTMLCanvasElement) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = 300, H = 96;
    c.width = W * dpr;
    c.height = H * dpr;
    const g = c.getContext('2d')!;
    const cols = [{ top: 1.3, fit: 'fit', label: 'fits' }, { top: 1.95, fit: 'wobble', label: 'wobbles' }, { top: 2.6, fit: 'tip', label: 'tips' }] as const;
    const t0 = performance.now();
    const frame = (now: number) => {
      if (!c.isConnected) return;
      const t = ((now - t0) / 1000) % 3.6;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const ppm = 22, ground = 70;
      cols.forEach((col, k) => {
        const cx = 50 + k * 100;
        g.fillStyle = 'rgba(230,238,255,0.5)';
        g.fillRect(cx - 40, ground, 80, 1);
        const base = { ...makeBlock('brick', 0, BUILT), ink: 'built' as const, seed: 3 + k };
        g.save();
        g.translate(cx, ground - 0.5 * ppm);
        drawBlock(g, 1.9 * ppm, 1 * ppm, base, now / 1000);
        g.restore();
        // The top block: a plan, then inked to its real width
        const ink = clamp((t - 0.7) / 0.5, 0, 1);
        const w = 1.6 + (col.top - 1.6) * clamp((t - 0.6) / 0.25, 0, 1);
        const top = { ...makeBlock('brick', 0, BUILT), ink: (t < 0.6 ? 'plan' : col.fit === 'tip' ? 'red' : 'built') as 'plan' | 'red' | 'built', draw: t < 0.6 ? clamp(t / 0.4, 0, 1) : clamp((t - 0.6) / 0.15, 0, 1), fill: ink, seed: 9 + k };
        const fall = col.fit === 'tip' ? clamp((t - 1.6) / 0.6, 0, 1) : 0;
        const wob = col.fit === 'wobble' && t > 1.3 ? Math.sin(t * 14) * 0.06 * Math.max(0, 1 - (t - 1.3) / 1.2) : 0;
        g.save();
        g.translate(cx + fall * 34, ground - 1.5 * ppm + fall * fall * 30);
        g.rotate(wob + fall * 1.2);
        drawBlock(g, w * ppm, 1 * ppm, top, now / 1000);
        g.restore();
        if (t > 1.3) inkText(g, col.label, cx, ground + 15, clamp((t - 1.3) / 0.3, 0, 1), `400 14px ${HAND}`, col.fit === 'tip' ? REDLINE : col.fit === 'wobble' ? HILITE : LINE);
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** The real crowd, once the server answers (nothing at all under the minimum player count). */
  private showCrowd(res: RunResponse | null, rec: DayRecord) {
    if (!res?.ok || res.beat === null) return;
    rec.beat = res.beat;
    persist(this.save);
    const el = this.uiRoot.querySelector<HTMLElement>('.tt-crowd');
    if (el) el.textContent = `You beat ${res.beat}% of today's builders${res.trueTowerPct ? ` · ${res.trueTowerPct}% built a TRUE TOWER` : ''}`;
  }

  /** "This fact looks wrong": pick the item, add a note, sent for review. */
  private showReport(d: StageDone) {
    this.sfx.tap();
    const items = d.stage.truth.slice().reverse();
    const wrap = this.modal('tt-reportsheet', `
      <div class="tb-head">Report a fact · ${esc(d.stage.rule)}</div>
      <p class="sub">Which value looks wrong? We check every report.</p>
      <div class="tt-report-list">${items.map((t, i) => `<label><input type="radio" name="item" value="${i}"><span>${esc(t.name)}</span><b>${esc(t.shown)}</b></label>`).join('')}</div>
      <textarea class="tt-note" maxlength="400" rows="3" placeholder="What's wrong? A link to a source helps (optional)"></textarea>
      <div class="tt-actions"><button class="btn small tt-send" disabled>Send report</button></div>`);
    const send = wrap.querySelector<HTMLButtonElement>('.tt-send')!;
    wrap.querySelectorAll<HTMLInputElement>('input[name=item]').forEach((r) => { r.onchange = () => { send.disabled = false; }; });
    send.onclick = async () => {
      const sel = wrap.querySelector<HTMLInputElement>('input[name=item]:checked');
      if (!sel) return;
      const it = items[Number(sel.value)];
      send.disabled = true;
      send.textContent = 'Sending…';
      track('report', this.day, { cat: d.stage.cat.id });
      const res = await reportFact(this.day, this.save.deviceId, `${d.stage.cat.id}: ${it.name}`, wrap.querySelector<HTMLTextAreaElement>('.tt-note')!.value);
      send.textContent = res?.ok ? 'Thanks, sent' : 'Could not send';
    };
  }

  /** Numbers roll up like an odometer (elements with data-odo). */
  private odometers(root: HTMLElement, delay = 0.1) {
    root.querySelectorAll<HTMLElement>('[data-odo]').forEach((el) => {
      const to = parseFloat(el.dataset.odo!);
      const pre = el.dataset.pre ?? '', post = el.dataset.post ?? '';
      if (this.fx.reducedMotion) { el.textContent = `${pre}${to.toFixed(1)}${post}`; return; }
      const t0 = performance.now() + delay * 1000;
      const dur = 700 + Math.min(600, to * 12);
      let lastTick = -1;
      const step = (now: number) => {
        if (!el.isConnected) return;
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        const v = to * (1 - (1 - k) ** 3);
        el.textContent = `${pre}${v.toFixed(1)}${post}`;
        const tick = Math.floor(v);
        if (tick !== lastTick && k > 0 && k < 1) { lastTick = tick; this.sfx.tick(); }
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  showStats() {
    this.sfx.tap();
    track('stats', this.day);
    const h = Object.values(this.save.history);
    const { current, max } = streaks(this.save, this.day);
    const tts = h.filter((r) => r.trueTower).length;
    const cells: [string, string][] = [
      ['Played', String(h.length)], ['TRUE TOWERS', String(tts)],
      ['Streak', `${current}`], ['Best streak', `${max}`],
      ['Best height', `${(this.save.tbest ?? 0).toFixed(1)}m`], ['Average', h.length ? `${(h.reduce((a, r) => a + r.height, 0) / h.length).toFixed(1)}m` : '–'],
    ];
    const strip = Array.from({ length: 28 }, (_, k) => {
      const d = this.day - 27 + k;
      const r = this.save.history[d];
      const c = !r ? 'none' : r.trueTower ? 'gold' : r.outcome === 'collapse' ? 'red' : 'ok';
      return `<i class="day ${c}${d === this.day ? ' today' : ''}" style="--i:${k}" title="Sheet ${d}${r ? `: ${r.height.toFixed(1)}m` : ''}"></i>`;
    }).join('');
    this.modal('tt-statsheet', `
      <div class="tb-head">Your record · since Sheet 1</div>
      <div class="tb-grid tb-grid-6">${cells.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      <div class="tt-truth-head">Your city · ${h.length} tower${h.length === 1 ? '' : 's'}${h.length ? ` · tallest ${Math.max(...h.map((r) => r.height)).toFixed(1)}m` : ''}</div>
      <div class="tt-truth-head">Last 4 weeks</div>
      <div class="tt-strip">${strip}</div>
      <p class="sub"><i class="day gold"></i> TRUE TOWER · <i class="day ok"></i> topped out · <i class="day red"></i> condemned</p>`);
  }

  /** Already climbed today: the same end card again, and the countdown. */
  private showPlayed() {
    const r = this.todayRecord!;
    track('played_view', this.day);
    this.setPhase('played');
    this.finalHeight = r.height;
    this.cityRec = r;
    this.cityCam(true);
    this.showEnd(r, { live: false });
  }

  get stage(): Stage {
    return this.climb.stages[this.stageIdx];
  }

  get isSummit() {
    return !!this.stage.spec.summit;
  }

  /** Locked height + what's standing in the current stage so far. */
  get liveHeight() {
    if (this.phase === 'end' || this.phase === 'finish') return this.finalHeight;
    if (this.phase === 'collapse' || this.phase === 'girder') return this.locked;
    if (this.score && (this.phase === 'done' || this.phase === 'sheet')) return this.locked + this.score.height;
    if (!this.judged) return this.locked;
    let h = 0;
    for (let i = 0; i < this.placed.length; i++) {
      if (!this.shown.has(i)) continue;
      const f = this.judged.fits[i];
      if (f === 'fit' || f === 'wobble') h += this.placed[i].block.h;
    }
    return this.locked + h;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const W = window.innerWidth, H = window.innerHeight;
    this.ui = clamp(Math.min(W / 380, H / 700), 1, 1.8);
    document.documentElement.style.setProperty('--ui', String(this.ui));
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.L = computeLayout(W / this.ui, H / this.ui);
  }

  private get official() {
    return !this.opts.dev && !this.opts.seed && !this.opts.theme;
  }

  /** Remember the committed orders, so a reload resumes the climb instead of granting a redo. */
  private saveProgress(orders: string[][]) {
    if (!this.official) return;
    this.save.run = { day: this.day, hash: CONTENT_HASH, orders, measureUsed: this.measureUsed };
    persist(this.save);
  }

  private setPhase(p: Phase) {
    this.phase = p;
    this.phaseT = 0;
  }

  private clearUi() {
    this.ui$?.remove();
    this.ui$ = null;
  }

  private mount(el: HTMLElement) {
    this.clearUi();
    this.uiRoot.append(el);
    this.ui$ = el;
  }

  // ================================================================== flow
  start() {
    if (this.official) track('start', this.day, { theme: this.theme.id });
    this.resetRun();
    // A fresh climb starts on the real site; the blueprint unrolls over it at the first pick
    this.realK = 1;
    this.crew.place(SITE_HOMES);
    this.beginStage();
  }

  private resetRun() {
    this.uiRoot.innerHTML = '';
    this.ui$ = null;
    this.tower = new Tower();
    this.collapse = null;
    this.collapsed = false;
    this.stageIdx = 0;
    this.done = [];
    this.cracks = 0;
    this.locked = 0;
    this.measureUsed = false;
    this.measuring = false;
    this.measured.clear();
    this.girders = [];
    this.timers = [];
    this.jib = HANG + BLOCK_H + 3;
    this.lowering = null;
    this.crew.reset();
    this.crew.place(CREW_HOMES);
    this.realK = 0;
    this.realGoing = false;
    // Warm the physics engine now, so the wrecking ball never waits on the network
    void import('matter-js');
    this.sfx.unlock();
    this.sfx.music?.start();
  }

  /**
   * Back into an interrupted climb: every committed stage is re-judged from its saved order
   * (no redo, no animation) and the tower is rebuilt as it stood.
   */
  private resume() {
    const r = this.save.run!;
    if (this.official) track('resume', this.day, { stages: r.orders.length });
    this.resetRun();
    this.measureUsed = r.measureUsed;
    for (let k = 0; k < r.orders.length && k < this.climb.stages.length; k++) {
      this.stageIdx = k;
      const st = this.stage;
      const items = r.orders[k].map((n) => st.hand.find((t) => t.name === n)).filter((t): t is TTItem => !!t);
      const judged = judge(items.map((t) => t.width));
      const score = scoreStage(st.cat, items, judged, st.spec);
      this.done.push({ stage: st, placed: items, judged, score });
      this.cracks += judged.fits.filter((f) => f === 'tip').length;
      items.forEach((t, i) => {
        const f = judged.fits[i];
        if (f !== 'fit' && f !== 'wobble') return;
        const b = makeBlock('brick', 0, BUILT);
        b.w = t.width;
        b.h = score.sharp[i] ? SHARP_H : BLOCK_H;
        b.y = this.tower.height;
        b.meters = 0;
        b.ink = 'built';
        b.golden = score.trueTower;
        this.tower.blocks.push(b);
      });
      if (k < r.orders.length - 1) {
        this.locked += score.height;
        const gb = makeBlock('girder', -1);
        gb.y = this.tower.height;
        this.tower.blocks.push(gb);
        this.girders.push({ b: gb, m: this.locked });
      }
    }
    const last = this.done[this.done.length - 1];
    if (this.cracks >= MAX_CRACKS) { this.collapsed = true; return this.finishRun(); }
    if (last.stage.spec.summit) return this.finishRun();
    this.showSheet();
  }

  private beginStage() {
    if (this.official) track('stage', this.day, { n: this.stageIdx + 1 });
    this.placed = [];
    this.hand = this.stage.hand.slice();
    this.judged = null;
    this.score = null;
    this.flips = [];
    this.dims.clear();
    this.shown.clear();
    this.fitRun = 0;
    this.dealt = false;
    this.stageBase = this.tower.blocks.length;
    this.tower.wind = this.stageIdx * 0.15;
    this.showBrief();
  }

  private showBrief() {
    this.setPhase('brief');
    const st = this.stage;
    const n = STAGES.length;
    const first = this.stageIdx === 0;
    const el = document.createElement('div');
    el.className = `screen brief tt-brief${this.isSummit ? ' summit' : ''}`;
    const kicker = this.isSummit ? `The Summit · ${esc(this.theme.name)}` : `Stage ${this.stageIdx + 1} of ${n}`;
    const intro = first ? `
        <ul class="tt-rules">
          <li>${tile(MYSTERY)}<span><b>${n} stages</b>, each harder. Stack mystery blocks in the order you believe is true. The reveal shows their real size.</span></li>
          <li>${tile(GOOD)}${tile(GOLD)}${tile(BAD)}<span>Fits, wobbles, or <b>tips</b>. ${MAX_CRACKS} tips and the whole tower falls.</span></li>
          <li><i class="tt-bolt">⚡</i><span><b>Sharp:</b> a close call you got right grows taller.</span></li>
          <li><i class="tt-ruler">↕</i><span>One <b>Measure</b> per climb: see one card's real value.</span></li>
        </ul>` : this.isSummit
      ? `<p class="sc-rule">${st.spec.cards} cards, close calls everywhere. All ${st.spec.cards} fitting = <b>TRUE TOWER</b>, Summit height ×2.</p>`
      : `<p class="sc-rule">${st.spec.cards} cards. Closer calls than last stage.</p>`;
    el.innerHTML = `
      <div class="sc-inner">
        <div class="sc-kicker">${first ? `No. ${this.day} · ${esc(this.theme.name)} · ` : ''}${kicker}</div>
        <div class="tt-plan" aria-hidden="true">${STAGES.map((sp, k) => `<i class="${k < this.stageIdx ? 'done' : k === this.stageIdx ? 'cur' : ''}${sp.summit ? ' summit' : ''}">${k < this.stageIdx ? '✓' : sp.summit ? '★' : ''}</i>`).join('')}</div>
        <h2 class="sc-title write">${esc(st.rule)}</h2>
        ${intro}
        <div><button class="btn fc-go">Build</button></div>
      </div>`;
    el.querySelector<HTMLButtonElement>('.fc-go')!.onclick = () => this.startBuild();
    this.mount(el);
    this.sfx.slide();
    if (!this.fx.reducedMotion) { this.sfx.pin(0.42); this.sfx.pin(0.5); this.sfx.scribble(0.6, true, 0.35); }
  }

  private startBuild() {
    if (this.phase !== 'brief') return;
    this.sfx.select(1);
    this.showHand();
  }

  /** The hand: pick the next block (the one you think belongs lowest), measure one, or reveal. */
  private showHand() {
    this.setPhase('pick');
    const n = this.placed.length;
    const el = document.createElement('div');
    el.className = `tt-hand${this.measuring ? ' measuring' : ''}${this.dealt ? ' no-deal' : ''}`;
    if (!this.dealt) this.sfx.slide();
    this.dealt = true;
    const canReveal = n >= Math.min(MIN_REVEAL, this.stage.spec.cards);
    const prompt = this.measuring ? 'Tap a card to <b>measure</b> it' : n === 0 ? `Which is the <b>${esc(this.stage.short)}</b>? It goes at the bottom.` : `Next: the ${esc(this.stage.short)} of the rest`;
    el.innerHTML = `
      <div class="tt-prompt">${prompt}</div>
      <div class="tt-cards">${this.hand.map((it, i) => `
        <button class="tt-card${this.measured.has(it.name) ? ' known' : ''}" data-i="${i}" style="--i:${i};--r:${(h2(this.day * 13 + this.stageIdx * 7 + it.name.length + i) * 1.6).toFixed(2)}deg"><span class="k">${i + 1}</span>${esc(it.name)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}${this.measured.has(it.name) ? `<em>${esc(it.shown)}</em>` : ''}</button>`).join('')}
      </div>
      <div class="tt-row">
        ${this.measureUsed ? '' : `<button class="btn blue small tt-measure">${this.measuring ? 'Cancel' : '↕ Measure (1)'}</button>`}
        ${n > 0 ? `<button class="btn tt-reveal" ${canReveal ? '' : 'disabled'}>${canReveal ? `Reveal ${n}` : `Reveal after ${MIN_REVEAL}`}<small>${canReveal ? 'or add more: taller if it holds' : ' '}</small></button>` : ''}
      </div>`;
    el.querySelectorAll<HTMLButtonElement>('.tt-card').forEach((b) => {
      b.onclick = () => this.cardTapped(parseInt(b.dataset.i!, 10));
    });
    const ms = el.querySelector<HTMLButtonElement>('.tt-measure');
    if (ms) ms.onclick = () => { this.measuring = !this.measuring; this.sfx.tap(); this.showHand(); };
    const rv = el.querySelector<HTMLButtonElement>('.tt-reveal');
    if (rv) rv.onclick = () => this.startReveal();
    this.mount(el);
  }

  private cardTapped(i: number) {
    if (this.measuring) return this.measure(i);
    this.pick(i);
  }

  private measure(i: number) {
    const it = this.hand[i];
    if (!it || this.measureUsed) return;
    this.measureUsed = true;
    this.measuring = false;
    if (this.save.run?.day === this.day) { this.save.run.measureUsed = true; persist(this.save); }
    this.measured.add(it.name);
    this.sfx.good(2);
    this.showHand();
  }

  pick(i: number) {
    if (this.phase !== 'pick' || !this.hand[i]) return;
    this.measuring = false;
    const item = this.hand.splice(i, 1)[0];
    const block = makeBlock('brick', 0, MYSTERY);
    block.w = MYSTERY_W;
    block.h = BLOCK_H;
    block.meters = 0;
    block.ink = 'plan';
    if (this.realK > 0 && !this.realGoing) {
      // Building starts: the blueprint sheet unrolls down over the real site
      this.realGoing = true;
      this.crew.place(CREW_HOMES, true);
      this.sfx.paperCurl();
      if (this.fx.reducedMotion) this.realK = 0;
    }
    this.drawIn(block, 'plan');
    this.aim = { item, block };
    this.swingT = Math.random() * 2;
    this.sfx.select(1);
    // The picked card lifts off toward the crane; the rest of the hand slides away
    const old = this.ui$;
    if (old && !this.fx.reducedMotion) {
      this.ui$ = null;
      old.querySelector(`.tt-card[data-i="${i}"]`)?.classList.add('lift');
      old.classList.add('leaving');
      setTimeout(() => old.remove(), 300);
    } else this.clearUi();
    this.setPhase('aim');
  }

  /** Hand a block to the pencil: sketch a plan, or ink the truth over it. */
  private drawIn(b: Block, kind: 'plan' | 'ink') {
    if (this.fx.reducedMotion) { b.draw = 1; b.fill = 1; return; }
    b.draw = 0;
    b.fill = kind === 'ink' ? 0 : 1;
    this.inks.set(b, { t: 0, kind });
    this.sfx.pencilTap();
    this.sfx.scribble(kind === 'plan' ? 0.3 : 0.5, kind === 'plan', 0.02);
  }

  private updateInks(dt: number) {
    for (const [b, a] of this.inks) {
      a.t += dt;
      if (a.kind === 'plan') {
        b.draw = clamp(a.t / 0.3, 0, 1);
        if (a.t >= 0.3) this.inks.delete(b);
      } else {
        b.draw = clamp(a.t / 0.16, 0, 1);
        b.fill = clamp((a.t - 0.16) / 0.34, 0, 1);
        if (a.t >= 0.5) {
          this.inks.delete(b);
          // Lift off with a little eraser-dust puff
          this.fx.puff(this.pencil.x, this.pencil.y, 2, 4, Math.PI * 2, 0, 40);
        }
      }
    }
    // The pencil follows whichever block reports a pen tip (device px → layout px)
    let target: PenTarget | null = null;
    const k = 1 / (this.dpr * this.ui);
    const cands = this.aim ? [this.aim.block, ...this.placed.map((p) => p.block)] : this.placed.map((p) => p.block);
    for (const b of cands) {
      if (b.pen && this.inks.has(b)) { target = { x: b.pen.x * k, y: b.pen.y * k, mode: b.pen.mode }; break; }
    }
    this.pencil.update(dt, target, { x: this.L.W + 70, y: this.L.H * 0.45 });
    if (this.pencil.moved > 3 && Math.random() < 0.5) {
      this.fx.burst(this.pencil.x, this.pencil.y, 1, { colors: [this.pencil.mode === 'red' ? '#ff8a8a' : '#aebbd6'], kind: 'dot', size: 1.8, speed: 70, gravity: 420, life: 0.4 });
    }
  }

  /** The crane keeps its jib above the work (it climbs a section at a time), the trolley follows the load. */
  private updateCrane(dt: number) {
    if (this.collapsed) return;
    const SEC = 1.2;
    const want = Math.ceil((this.tower.height + HANG + BLOCK_H + 0.9) / SEC) * SEC;
    if (want > this.jib + 0.01) {
      const before = Math.floor(this.jib / SEC + 0.01);
      this.jib = Math.min(want, this.jib + dt * 6);
      if (Math.floor(this.jib / SEC + 0.01) > before && this.phase !== 'title') this.sfx.ratchet();
    }
    const tx = this.phase === 'aim' ? this.aimX : 0;
    this.trolley = this.phase === 'aim' ? tx : damp(this.trolley, tx, 3, dt);
    if (this.lowering) this.lowering.t += dt;
  }

  /** Wind made visible: swoosh lines past the tower top when it sways hard. */
  private renderWind(g: CanvasRenderingContext2D) {
    const w = this.tower.omega;
    const a = clamp((Math.abs(w) - 0.05) / 0.15, 0, 1);
    if (a <= 0 || this.fx.reducedMotion || this.collapse) return;
    const top = this.toScreen(this.tower.topCenter());
    const dir = Math.sign(w);
    g.save();
    g.globalAlpha = a * 0.6;
    g.strokeStyle = LINE;
    g.lineWidth = 1.2;
    g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const y = top.y - 10 + k * 18;
      const x = top.x - dir * (70 + k * 14);
      const len = 30 + k * 8;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + dir * len * 0.6, y - 6, x + dir * len, y + 2);
      g.stroke();
    }
    g.restore();
  }

  /** Crane geometry in screen space; the mast stands to the right of the tower. */
  private renderTowerCrane(g: CanvasRenderingContext2D, real = false) {
    if (this.collapse?.ready) return;
    const v = this.view;
    const mastX = 2.85;
    const jibS = this.toScreen({ x: 0, y: this.jib }).y;
    let hookY = this.toScreen({ x: 0, y: this.jib - 1.1 }).y;
    if (this.phase === 'aim' && this.aim) {
      hookY = this.toScreen({ x: 0, y: this.aimCenter().y + this.aim.block.h / 2 }).y;
    }
    const lw = this.lowering;
    let gy = 0;
    if (lw) {
      const k = clamp(lw.t / 0.7, 0, 1);
      const e = 1 - (1 - k) ** 2;
      gy = lw.from + (this.tower.height + 0.35 - lw.from) * e;
      hookY = this.toScreen({ x: 0, y: gy + lw.b.h }).y;
    }
    drawCrane(g, {
      x: v.cx + mastX * v.ppm, groundY: v.anchorY + v.focus * v.ppm, jibY: jibS, ppm: v.ppm,
      tipX: v.cx - 2.6 * v.ppm, tailX: v.cx + (mastX + 2.4) * v.ppm,
      trolleyX: v.cx + this.trolley * v.ppm, hookY, t: this.time, clipTop: 53, alpha: real ? 1 : 0.92, real,
    });
    if (lw) {
      const p = this.toScreen({ x: this.trolley, y: gy + lw.b.h / 2 });
      g.save();
      g.translate(p.x, p.y);
      g.rotate(Math.sin(this.time * 3) * 0.02);
      drawBlock(g, lw.b.w * v.ppm, lw.b.h * v.ppm, lw.b, this.time);
      g.restore();
    }
  }

  /** The real construction site, in colour (before the first block). */
  private renderRealSite(g: CanvasRenderingContext2D) {
    const L = this.L;
    const v = this.view;
    const gy = v.anchorY + v.focus * v.ppm;
    const base = this.tower.blocks.find((b) => b.kind === 'base');
    drawRealSite(g, L.W, L.H, gy, v.cx, v.ppm, this.time, this.theme.name, base ? { w: base.w, h: base.h, x: base.x } : null);
    this.renderTowerCrane(g, true);
    this.crew.render(g, v.cx, gy, v.ppm, this.time, this.fx.reducedMotion, INK_DARK, '#f4efe4');
  }

  private aimCenter() {
    return { x: this.aimX, y: this.tower.height + HANG + BLOCK_H / 2 };
  }

  private release() {
    if (this.phase !== 'aim' || !this.aim || this.phaseT < 0.2) return;
    const { item, block } = this.aim;
    const c = this.aimCenter();
    // Aim is feel, not fate: a sloppy drop sits a little off-center, only the ORDER can tip it
    block.x = clamp(c.x, -0.3, 0.3);
    const clean = Math.abs(c.x) < 0.15;
    this.aim = null;
    this.sfx.whoosh();
    this.setPhase('land');
    this.tower.dropBlock(block, c.y, () => {
      this.placed.push({ item, block });
      const top = this.toScreen(this.tower.topCenter());
      this.sfx.slam(1, clean ? 3 : 1);
      this.fx.addTrauma(0.16);
      this.fx.haptic(25);
      for (const ang of [Math.PI, 0]) this.fx.puff(top.x + Math.cos(ang) * MYSTERY_W * this.view.ppm * 0.5, top.y + BLOCK_H * this.view.ppm, 2, 7, 0.6, ang, 120);
      this.sfx.puff(0.5);
    });
  }

  startReveal() {
    if (this.placed.length < Math.min(MIN_REVEAL, this.stage.spec.cards) || (this.phase !== 'pick' && this.phase !== 'land')) return;
    this.clearUi();
    this.measuring = false;
    const items = this.placed.map((p) => p.item);
    this.saveProgress([...this.done.map((d) => d.placed.map((p) => p.name)), items.map((p) => p.name)]);
    this.judged = judge(items.map((p) => p.width));
    this.score = scoreStage(this.stage.cat, items, this.judged, this.stage.spec);
    this.revealIdx = 0;
    this.revealNext = 0.6;
    this.fitRun = 0;
    this.sfx.music?.duck(0.7, 1.5);
    this.setPhase('reveal');
  }

  /** Flip block i to its true size and color; the physics verdict lands with it. */
  private revealBlock(i: number) {
    const j = this.judged!;
    const sc = this.score!;
    const p = this.placed[i];
    const fit = j.fits[i];
    const b = p.block;
    const sharp = sc.sharp[i];
    this.flips.push({ i, t: 0, fromW: b.w, toW: p.item.width, fromH: b.h, toH: sharp ? SHARP_H : BLOCK_H, fit });
    b.ink = fit === 'tip' ? 'red' : 'built';
    this.drawIn(b, 'ink');
    this.dims.set(i, 0);
    this.shown.add(i);
    const top = this.toScreen({ x: b.x, y: b.y + b.h });
    if (fit === 'fit') {
      this.sfx.beep(LADDER[Math.min(this.fitRun + (sharp ? 2 : 0), LADDER.length - 1)], sharp ? 0.32 : 0.22, 0.12);
      this.sfx.slam(i === 0 ? 2 : 1, 1 + this.fitRun);
      this.fitRun++;
      this.fx.addTrauma(0.12 + this.fitRun * 0.02 + (sharp ? 0.1 : 0));
      this.fx.haptic(sharp ? 40 : 20);
      this.fx.burst(top.x, top.y, 8 + this.fitRun * 2 + (sharp ? 14 : 0), { colors: sharp ? ['#ffffff', ACCENT] : [BUILT, LINE], kind: 'dust', speed: sharp ? 320 : 220, size: 7, life: 0.6 });
      this.crew.react(sharp ? 'cheer' : 'clap', [(this.fitRun + i) % 3]);
      if (sharp) this.fx.float(`⚡ +${(SHARP_H - BLOCK_H).toFixed(1)}m`, Math.min(this.L.W - 44, top.x + (p.item.width * this.view.ppm) / 2 + 44), top.y + 6, { color: LINE, size: 17, dur: 1.1 });
    } else if (fit === 'wobble') {
      this.fitRun = 0;
      this.crew.react('lean');
      this.sfx.creak(0.7);
      this.sfx.beep(330, 0.18, 0.12);
      this.fx.addTrauma(0.25);
      this.later(0.18, () => this.tower.impulse((Math.random() < 0.5 ? -1 : 1) * 0.14));
    } else if (fit === 'tip') {
      this.fitRun = 0;
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.sfx.crack(0.1);
      this.later(0.55, () => this.crew.react('duck'));
      // The red pen circles the overhang first; then it goes
      this.later(1.05, () => {
        this.cracks++;
        this.tower.topple(this.stageBase + i, dir);
        this.sfx.fail(2);
        this.sfx.groan(0, 1.2);
        this.fx.addTrauma(0.6);
        this.fx.haptic([60, 40, 90]);
        this.tower.damage(18, dir);
        const left = MAX_CRACKS - this.cracks;
        if (left > 0) this.fx.float(`${left} crack${left > 1 ? 's' : ''} left`, this.L.W / 2, top.y + 30, { color: BAD, size: 18, dur: 1.4 });
      });
    }
  }

  private finishReveal() {
    const sc = this.score!;
    this.later(0.2, () => { this.fx.addTrauma(0.22); this.fx.haptic(30); });
    this.done.push({ stage: this.stage, placed: this.placed.map((p) => p.item), judged: this.judged!, score: sc });
    if (this.cracks >= MAX_CRACKS) return this.startCollapse();
    this.setPhase('done');
    if (sc.trueTower) {
      for (const p of this.placed) p.block.golden = true;
      this.bannerT = 2.6;
      this.sfx.fanfare();
      this.tower.celebrate = 3;
      this.crew.react('hats');
      this.fx.burst(this.L.W / 2, this.L.H * 0.35, 70, { colors: [GOLD, '#ffffff'], kind: 'dust', speed: 700, size: 12, life: 1.6 });
    } else if (this.judged!.clean) {
      this.bannerT = 1.8;
      this.sfx.lock(true);
    } else {
      this.bannerT = 1.5;
    }
  }

  /** Between stages: the true order (the aha), then the girder. */
  private showSheet() {
    this.setPhase('sheet');
    const d = this.done[this.done.length - 1];
    const el = document.createElement('div');
    el.className = 'floor-card sheet tt-sheet';
    const sharpN = d.score.sharp.filter(Boolean).length;
    const lockTo = this.locked + d.score.height;
    el.innerHTML = `
      <div class="rs-head"><span class="rs-tier stamp slam ${this.verdictClass(d)}">${this.verdictWord(d)}</span><span class="rs-gain" data-odo="${d.score.height.toFixed(1)}" data-pre="+" data-post="m">+0.0m</span></div>
      ${this.tipLine(d)}
      ${this.truthList(d)}
      ${sharpN ? `<div class="rs-drop">⚡ ${sharpN} sharp</div>` : ''}
      <div class="sub"><button class="tt-linkbtn tt-report">Fact looks wrong?</button></div>
      <button class="btn rs-next">Next stage · girder locks ${lockTo.toFixed(1)}<span class="u">m</span></button>`;
    el.querySelector<HTMLButtonElement>('.rs-next')!.onclick = () => this.dropGirder();
    el.querySelector<HTMLButtonElement>('.tt-report')!.onclick = () => this.showReport(d);
    this.mount(el);
    this.odometers(el);
    this.sfx.stamp(0.3);
  }

  private verdictWord(d: StageDone) {
    return d.score.trueTower ? 'TRUE TOWER' : d.judged.tipAt !== null ? 'TIPPED' : d.judged.clean ? 'APPROVED' : 'IT HELD';
  }

  private verdictClass(d: StageDone) {
    return d.score.trueTower ? 'gold' : d.judged.tipAt !== null ? 'red' : d.judged.clean ? 'ok' : 'warn';
  }

  private tipLine(d: StageDone) {
    const j = d.judged;
    if (j.tipAt === null) return '';
    const tip = d.placed[j.tipAt];
    const below = d.placed.slice(0, j.tipAt).reduce((a, p) => (p.width < a.width ? p : a));
    return `<div class="sub tt-tipline">${esc(tip.name)} (${esc(tip.shown)}) was too big to sit on ${esc(below.name)} (${esc(below.shown)}).</div>`;
  }

  /** The stage's true order, top → bottom like the tower, with what you did to each. */
  private truthList(d: StageDone) {
    const at = new Map(d.placed.map((p, i) => [p.name, i]));
    const rows = d.stage.truth.slice().reverse().map((t, k) => {
      const i = at.get(t.name);
      const f = i !== undefined ? d.judged.fits[i] : null;
      const mark = f ? tile(FIT_COLOR[f]) : '<i class="tile empty"></i>';
      const sharp = i !== undefined && d.score.sharp[i] ? '<i class="tt-bolt">⚡</i>' : '';
      return `<li class="${i === undefined ? 'unused' : ''}" style="--i:${k}">${mark}<span>${esc(t.name)}${sharp}</span><b>${esc(t.shown)}</b></li>`;
    }).join('');
    return `<div class="tt-truth-head">True order · ${esc(d.stage.short)} at the bottom</div><ol class="tt-truth">${rows}</ol>`;
  }

  private dropGirder() {
    if (this.phase !== 'sheet') return;
    this.clearUi();
    this.sfx.tap();
    this.locked += this.done[this.done.length - 1].score.height;
    const gb = makeBlock('girder', -1);
    this.girders.push({ b: gb, m: this.locked });
    this.setPhase('girder');
    // The crane lowers the beam on its cable, then lets go just above the stack
    this.lowering = { b: gb, t: 0, from: this.jib - 0.9 };
    this.sfx.ratchet();
    this.later(0.75, () => this.landGirder(gb));
  }

  private landGirder(gb: Block) {
    this.lowering = null;
    this.tower.dropBlock(gb, this.tower.height + 0.35 + gb.h / 2, () => {
      this.sfx.girder();
      this.fx.addTrauma(0.3);
      this.fx.haptic(50);
      this.tower.heal(25);
      const top = this.toScreen(this.tower.topCenter());
      this.fx.burst(top.x, top.y, 26, { colors: [LINE, MUTED], kind: 'square', speed: 380, size: 6, life: 0.7 });
      this.fx.float(`${this.locked.toFixed(1)}m locked`, this.L.W / 2, top.y - 50, { color: LINE, size: 22, dur: 1.4 });
      this.fx.puff(top.x - gb.w * this.view.ppm * 0.5, top.y + gb.h * this.view.ppm, 3, 9, 0.8, Math.PI, 140);
      this.fx.puff(top.x + gb.w * this.view.ppm * 0.5, top.y + gb.h * this.view.ppm, 3, 9, 0.8, 0, 140);
      this.sfx.puff(1);
      this.crew.react('cheer', [0, 1]);
      // Rivets pop in one by one along the beam
      const n = 6;
      for (let i = 0; i < n; i++) this.later(0.25 + i * 0.09, () => {
        const p = this.toScreen({ x: gb.x + this.tower.bendAt(gb.y) + (i / (n - 1) - 0.5) * gb.w * 0.85, y: gb.y + gb.h / 2 });
        this.fx.burst(p.x, p.y, 5, { colors: [HILITE, '#ffffff', ACCENT], kind: 'dot', size: 2.2, speed: 160, gravity: 500, life: 0.35 });
        this.sfx.rivet(i);
      });
    });
  }

  private startCollapse() {
    this.clearUi();
    this.collapsed = true;
    this.setPhase('collapse');
    this.tower.collapsed = true;
    const gi = this.tower.blocks.map((b) => b.kind).lastIndexOf('girder');
    this.keptFloors = floorsOf(this.tower.blocks.slice(0, Math.max(1, gi + 1)));
    this.collapse = new Collapse(this.tower);
    const dir = this.tower.theta >= 0 ? 1 : -1;
    this.crashT = -1;
    this.collapsePpm = null;
    this.crew.react('flee');
    this.sfx.music?.stop();
    this.sfx.groan(0, 0.8);
    if (this.fx.reducedMotion) {
      // No swing: it just comes down
      this.collapse.start(dir);
      this.sfx.collapse();
      this.crashT = 0;
      return;
    }
    this.sfx.chain(0.8);
    // The camera pulls back to the whole tower with room either side, and holds there; the ball
    // waits just outside that view and its chain hangs from above it
    const L = this.L;
    const frame = Math.max(4, this.tower.height + 1.6);
    const ppmW = Math.min(L.ppm, (L.H * 0.88 - 96) / frame, (L.W * 0.92) / 11);
    this.collapsePpm = ppmW;
    this.collapse.start(dir, {
      ball: true,
      viewTop: (L.H * 0.88) / ppmW,
      viewHalfW: L.W / 2 / ppmW,
      // It swings into view: time slows so you see it coming, the whoosh rises, then CRASH
      onEnter: () => { this.sfx.whoosh(0.8); this.fx.slowmo = 0.45; },
      onImpact: (x, y) => {
        const p = this.toScreen({ x, y });
        this.crashT = 0;
        this.crashAt = p;
        this.sfx.wreck();
        this.fx.freeze(0.09);
        this.fx.addTrauma(1);
        this.fx.haptic([100, 50, 200, 50, 300]);
        this.fx.slowmo = 0.45;
        this.fx.puff(p.x, p.y, 14, 16, Math.PI * 2, 0, 260);
        this.fx.burst(p.x, p.y, 30, { colors: [LINE, BUILT, MUTED], kind: 'square', speed: 520, size: 5, life: 0.9 });
        const g = this.toScreen({ x: 0, y: 0 });
        for (const a of [Math.PI, 0]) this.fx.puff(g.x, g.y, 6, 14, 0.7, a, 220);
      },
    });
  }

  /** Comic impact burst: a jagged red star with CRASH in it. */
  private renderCrash(g: CanvasRenderingContext2D) {
    if (this.crashT < 0 || this.crashT > 0.75 || !this.crashAt) return;
    const k = this.crashT;
    const s = Math.min(1, k / 0.08) * (1 + k * 0.25);
    const a = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.2;
    const { x, y } = this.crashAt;
    g.save();
    g.globalAlpha = Math.max(0, a);
    g.translate(x, y);
    g.rotate(-0.12);
    g.scale(s, s);
    g.beginPath();
    for (let i = 0; i < 22; i++) {
      const r = i % 2 ? 34 : 62 + ((i * 37) % 11);
      const ang = (i / 22) * Math.PI * 2;
      g.lineTo(Math.cos(ang) * r * 1.35, Math.sin(ang) * r);
    }
    g.closePath();
    g.fillStyle = REDLINE;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = LINE;
    g.stroke();
    g.font = `800 26px ${DISPLAY}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 5;
    g.strokeStyle = PAPER;
    g.strokeText('CRASH', 0, 2);
    g.fillStyle = '#fff';
    g.fillText('CRASH', 0, 2);
    g.restore();
  }

  private finishRun() {
    this.sfx.music?.stop();
    const height = Math.round((this.collapsed ? this.locked : this.locked + (this.done[this.done.length - 1]?.score.height ?? 0)) * 10) / 10;
    this.finalHeight = height;
    const best = this.save.tbest ?? 0;
    const isBest = height > best;
    const summit = this.done.find((d) => d.stage.spec.summit);
    const outcome = this.collapsed ? 'collapse' : summit ? 'topout' : 'bank';
    const rows: StageRow[] = this.done.map((d) => ({ fits: d.judged.fits, sharp: d.score.sharp.filter(Boolean).length }));
    const trueTower = !!summit?.score.trueTower;
    const share = buildTowerShare(this.day, this.theme.name, height, rows, { trueTower, collapsed: this.collapsed });
    const sharp = this.done.reduce((a, d) => a + d.score.sharp.filter(Boolean).length, 0);
    const rec: DayRecord = {
      day: this.day, height, outcome, share, trueTower, theme: this.theme.name, rows,
      title: this.collapsed ? 'CONDEMNED' : trueTower ? 'TRUE TOWER' : 'TOPPED OUT',
      cls: this.collapsed ? 'red' : trueTower ? 'gold' : 'ok',
      cells: [
        ['Stages', `${summit ? STAGES.length : this.done.length}/${STAGES.length}`],
        ['Sharp', `⚡ ${sharp}`],
        ['Cracks', `${this.cracks}/${MAX_CRACKS}`],
        [this.collapsed ? 'Kept' : 'Drawn by', this.collapsed ? `${this.locked.toFixed(1)}m` : 'you'],
      ],
      build: { th: this.theme.id, f: this.collapsed ? this.keptFloors ?? [[4.6, 0.9, 0, 3]] : floorsOf(this.tower.blocks) },
    };
    // Only the official climb counts: dev and seeded runs never touch your record
    if (this.official) {
      this.save.tbest = Math.max(best, height);
      if (this.save.lastDay === this.day - 1) this.save.streak++;
      else if (this.save.lastDay !== this.day) this.save.streak = 1;
      this.save.lastDay = this.day;
      this.save.history[this.day] = rec;
      this.save.run = null;
      persist(this.save);
      void submitRun(this.day, this.save.deviceId, CONTENT_HASH, this.done.map((d) => d.placed.map((p) => p.name))).then((res) => this.showCrowd(res, rec));
      track('end', this.day, { height, outcome, trueTower, cracks: this.cracks, stages: this.done.length });
    }
    let line = '';
    if (isBest && best > 0) line = `New best (+${(height - best).toFixed(1)}m)`;
    else if (!isBest && best > 0) line = `Best ${best.toFixed(1)}m`;
    this.startFinish(rec, line);
  }

  /** The blueprint becomes the real tower: stamp, colour pours up, the sheet rolls away, the street. */
  private startFinish(rec: DayRecord, line: string) {
    this.clearUi();
    this.setPhase('finish');
    this.tower.theta = 0;
    this.tower.omega = 0;
    this.finish = { t: 0, rec, b: buildingOf(rec), line, collapse: this.collapsed, floor: 0 };
    this.cityRec = rec;
    this.cityCache.delete(rec.day);
    if (!this.collapsed) this.sfx.stamp(0.1);
    if (this.fx.reducedMotion) this.endFinish();
  }

  private endFinish() {
    const f = this.finish;
    if (!f || this.phase !== 'finish') return;
    this.setPhase('end');
    this.crew.place([-1.6, 1.7, -2.5]);
    this.crew.react('wave');
    this.showEnd(f.rec, { live: true, line: f.line });
  }

  private updateFinish(dt: number) {
    const f = this.finish;
    if (!f || this.phase !== 'finish') return;
    f.t += dt;
    const T = f.collapse ? FIN.collapse : FIN.top;
    // Windows light up floor by floor as the colour passes: a rising run of notes
    const pour = this.pourAt(f.t);
    let y = 0;
    for (let i = 0; i < f.b.floors.length; i++) {
      y += f.b.floors[i][1];
      if (i >= f.floor && pour >= y) {
        f.floor = i + 1;
        if (f.b.floors[i][3] < 2) this.sfx.beep(LADDER[Math.min(i % 8, LADDER.length - 1)] * (i >= 8 ? 2 : 1), 0.12, 0);
      }
    }
    if (f.t - dt < T.turn && f.t >= T.turn) this.sfx.paperCurl();
    if (f.t >= T.end) this.endFinish();
  }

  /** Metres of colour poured at finish time t. */
  private pourAt(t: number) {
    const f = this.finish!;
    const T = f.collapse ? FIN.collapse : FIN.top;
    const top = buildingTop(f.b);
    const k = (t - T.pour) / (T.turn - T.pour - 0.1);
    return easeInOut(clamp(k, 0, 1)) * (top + 0.5);
  }

  /** Your street: every official day you built, oldest left, with `today` last. */
  private cityList(today: DayRecord | null): Building[] {
    const out: Building[] = [];
    const days = Object.keys(this.save.history).map(Number).filter((d) => d !== today?.day).sort((a, b) => a - b);
    const fake = import.meta.env.DEV && this.opts.city ? this.opts.city : 0;
    for (let k = fake; k >= 1; k--) {
      const d = (today?.day ?? this.day) - k;
      if (!this.cityCache.has(d)) {
        const h = Math.round((8 + ((d * 7919) % 300) / 10) * 10) / 10;
        this.cityCache.set(d, buildingOf({ day: d, height: h, outcome: d % 7 === 0 ? 'collapse' : 'topout', share: '', trueTower: d % 5 === 0 }));
      }
      out.push(this.cityCache.get(d)!);
    }
    for (const d of days) {
      if (d >= (today?.day ?? Infinity)) continue;
      if (!this.cityCache.has(d)) this.cityCache.set(d, buildingOf(this.save.history[d]));
      out.push(this.cityCache.get(d)!);
    }
    if (today) {
      if (!this.cityCache.has(today.day)) this.cityCache.set(today.day, buildingOf(today));
      out.push(this.cityCache.get(today.day)!);
    }
    return out;
  }

  /** The street camera: today's tower above the result card, a neighbour or two in view. */
  private cityCam(snap = false, dt = 1 / 60) {
    const L = this.L;
    const rec = this.cityRec;
    if (!rec) return;
    const b = this.cityList(rec).at(-1)!;
    const groundY = L.H * 0.44;
    const ppm = clamp(Math.min((groundY - 74) / (buildingTop(b) + 0.8), L.W / (PLOT * 1.7)), 5, L.ppm * 1.15);
    const cx = L.W * 0.56;
    const c = this.cityView;
    if (snap) { c.ppm = ppm; c.cx = cx; c.groundY = groundY; return; }
    c.ppm = damp(c.ppm, ppm, 3.5, dt);
    c.cx = damp(c.cx, cx, 3.5, dt);
    c.groundY = damp(c.groundY, groundY, 3.5, dt);
  }

  /** Sky, street, older towers and empty plots (today's tower is drawn by the caller). */
  private renderStreet(g: CanvasRenderingContext2D, list: Building[], dusk: number) {
    const L = this.L;
    const c = this.cityView;
    const t = this.time;
    drawSky(g, L.W, L.H, c.groundY, { dusk, t });
    const n = list.length;
    const xs: number[] = [];
    for (let i = -n; i <= 3; i++) xs.push(c.cx + (i + 0.5) * PLOT * c.ppm);
    drawStreet(g, L.W, L.H, c.groundY, c.ppm, xs.filter((x) => x > -40 && x < L.W + 40), { dusk, t });
    for (let k = 1; k <= 2; k++) {
      const x = c.cx + k * PLOT * c.ppm;
      if (x - 3 * c.ppm < L.W) emptyPlot(g, x, c.groundY, c.ppm);
    }
    for (let i = 0; i < n - 1; i++) {
      const x = c.cx + (i - (n - 1)) * PLOT * c.ppm;
      if (x + 4 * c.ppm < 0 || x - 4 * c.ppm > L.W) continue;
      drawBuilding(g, list[i], x, c.groundY, c.ppm, t, { lights: dusk, small: c.ppm < 9 });
    }
  }

  /** Today's tower on the street, with its searchlights, plaque and the crew. */
  private renderToday(g: CanvasRenderingContext2D, b: Building, dusk: number, pour?: number, crew = true) {
    const c = this.cityView;
    const t = this.time;
    if (b.gold && b.outcome !== 'collapse' && (pour === undefined || pour > floorsTop(b))) {
      searchlights(g, c.cx, c.groundY - floorsTop(b) * c.ppm - 2.4 * c.ppm, t, this.L.H * 0.9);
    }
    drawBuilding(g, b, c.cx, c.groundY, c.ppm, t, { lights: dusk, pour });
    if (crew && (pour === undefined || pour > 1)) this.crew.render(g, c.cx, c.groundY + 0.35 * c.ppm, c.ppm, t, this.fx.reducedMotion, INK_DARK, '#f4efe4');
  }

  /** The finish and the street views (finish / end / played). */
  private renderCityPhase(g: CanvasRenderingContext2D) {
    const L = this.L;
    const rec = this.cityRec!;
    const list = this.cityList(rec);
    const today = list[list.length - 1];
    const f = this.phase === 'finish' ? this.finish : null;
    if (!f) {
      this.renderStreet(g, list, 0.15);
      this.renderToday(g, today, 0.15);
      return;
    }
    const T = f.collapse ? FIN.collapse : FIN.top;
    const v = this.view;
    // Until the page has turned, the street camera IS the blueprint camera (the tower stays put)
    if (f.t < T.cam) { this.cityView.ppm = v.ppm; this.cityView.cx = v.cx; this.cityView.groundY = v.anchorY + v.focus * v.ppm; }
    const curlK = easeInOut(clamp((f.t - T.turn) / (T.cam - T.turn), 0, 1));
    const curlY = (L.H + 40) * (1 - curlK) - 40 * curlK;
    const pour = this.pourAt(f.t);
    if (curlK > 0) this.renderStreet(g, list, 0.15);
    // The blueprint sheet, until it rolls away
    if (curlY > -30) {
      g.save();
      g.beginPath();
      g.rect(0, 0, L.W, curlY);
      g.clip();
      drawBackground(g, L.W, L.H, 0, v.anchorY + v.focus * v.ppm, v.ppm, this.time, { ruler: false, site: this.theme.name });
      if (this.collapse?.ready) this.collapse.render(g, v, this.time);
      else {
        g.save();
        g.globalAlpha = clamp(1 - (f.t - T.pour) / 0.6, 0, 1);
        this.renderTowerCrane(g);
        g.restore();
        // The blueprint tower above the colour line
        g.save();
        g.beginPath();
        g.rect(0, 0, L.W, this.cityView.groundY - pour * v.ppm);
        g.clip();
        this.tower.render(g, v, this.time);
        g.restore();
      }
      g.restore();
      if (curlK > 0 && curlK < 1) this.renderCurl(g, curlY);
    }
    this.renderToday(g, today, 0.15, pour, curlK > 0.5);
    // APPROVED / TRUE TOWER stamp while the colour pours
    if (!f.collapse && f.t < T.turn + 0.2) {
      const k = this.fx.reducedMotion ? 1 : clamp((f.t - 0.1) / 0.22, 0, 1);
      g.save();
      g.globalAlpha = clamp((T.turn + 0.2 - f.t) / 0.3, 0, 1);
      drawStamp(g, f.rec.trueTower ? 'TRUE TOWER' : 'APPROVED', L.W / 2, L.H * 0.2, Math.min(34, L.W / 10), f.rec.trueTower ? GOLD : LINE, k, this.day + 99, L.W - 40);
      g.restore();
    }
  }

  /** The rolled edge of the sheet as it peels up off the street. */
  private renderCurl(g: CanvasRenderingContext2D, y: number) {
    const W = this.L.W;
    const sh = g.createLinearGradient(0, y, 0, y + 34);
    sh.addColorStop(0, 'rgba(0,0,0,0.35)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh;
    g.fillRect(0, y, W, 34);
    const r = 13;
    const cg = g.createLinearGradient(0, y - r, 0, y + r);
    cg.addColorStop(0, '#081a3d');
    cg.addColorStop(0.35, '#1d4489');
    cg.addColorStop(0.6, '#6f93d0');
    cg.addColorStop(0.85, '#1d4489');
    cg.addColorStop(1, '#081a3d');
    g.fillStyle = cg;
    g.fillRect(0, y - r, W, r * 2);
    g.strokeStyle = 'rgba(230,238,255,0.35)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = ((this.time * 40) % 18) - 18; x < W; x += 18) { g.moveTo(x, y - r); g.lineTo(x + 6, y + r); }
    g.stroke();
  }

  private showEnd(r: DayRecord, o: { live: boolean; line?: string }) {
    const last = o.live ? this.done[this.done.length - 1] : undefined;
    const cells = r.cells ?? [];
    const panel = document.createElement('div');
    panel.className = 'panel tt-end tt-dock';
    panel.innerHTML = `
      <div class="tb-head">Teeter · Sheet ${r.day} · ${esc(r.theme ?? this.theme.name)}</div>
      <div class="tb-stamp"><h1 class="stamp slam ${r.cls ?? 'ok'}">${esc(r.title ?? 'TOPPED OUT')}</h1></div>
      <div class="big odo" data-odo="${r.height.toFixed(1)}" data-post="m">${o.live ? '0.0m' : `${r.height.toFixed(1)}m`}</div>
      ${cells.length ? `<div class="tb-grid">${cells.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${o.line ? `<div class="sub">${o.line}</div>` : ''}
      ${!o.live ? '<div class="sub">You built today\'s tower. One climb a day.</div>' : ''}
      ${last ? this.tipLine(last) : ''}
      ${last ? this.truthList(last) : ''}
      <div class="sub tt-crowd">${r.beat !== undefined ? `You beat ${r.beat}% of today's builders` : ''}</div>
      ${last ? '<div class="sub"><button class="tt-linkbtn tt-report">Fact looks wrong?</button></div>' : ''}
      <pre class="share tt-share"></pre>
      <div class="tt-actions"><button class="btn tt-share-btn">Share</button>${r.rows ? '<button class="btn blue tt-img-btn">Image</button>' : ''}<button class="btn blue tt-stats-end">Stats</button>${this.opts.dev ? '<button class="btn blue tt-again">Again (dev)</button>' : ''}</div>
      <div class="countdown"></div>
      <div class="sub tt-next">Tomorrow: ${esc(themeFor(this.day + 1).name)}</div>`;
    panel.querySelector<HTMLElement>('.tt-share')!.textContent = r.share.split(String.fromCharCode(10)).slice(1).join(String.fromCharCode(10));
    const sb = panel.querySelector<HTMLButtonElement>('.tt-share-btn')!;
    const url = `${location.origin}${location.pathname}`;
    const t = `${r.share}
${url}`;
    const phone = matchMedia('(pointer: coarse)').matches;
    sb.onclick = async () => {
      this.sfx.tap();
      track('share', r.day, { phone });
      try {
        // Phones: the share sheet, with the card image when the browser can attach files
        if (navigator.share && phone) {
          const blob = r.rows ? await shareImage(r, r.rows, location.host) : null;
          const file = blob ? new File([blob], `teeter-${r.day}.png`, { type: 'image/png' }) : null;
          if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: t });
          else await navigator.share({ text: t });
          return;
        }
        await navigator.clipboard.writeText(t);
        sb.textContent = 'Copied';
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') sb.textContent = 'Copy failed';
      }
    };
    const ib = panel.querySelector<HTMLButtonElement>('.tt-img-btn');
    if (ib) ib.onclick = async () => {
      this.sfx.tap();
      track('share_image', r.day);
      const blob = await shareImage(r, r.rows!, location.host);
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `teeter-${r.day}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    panel.querySelector<HTMLButtonElement>('.tt-stats-end')!.onclick = () => this.showStats();
    const rep = panel.querySelector<HTMLButtonElement>('.tt-report');
    if (rep && last) rep.onclick = () => this.showReport(last);
    if (!o.live && r.beat === undefined) void dayStats(r.day).then((st) => {
      const el = panel.querySelector<HTMLElement>('.tt-crowd');
      if (el && st?.enough) el.textContent = `${st.players} builders today · ${st.trueTowerPct}% built a TRUE TOWER`;
    });
    const again = panel.querySelector<HTMLButtonElement>('.tt-again');
    if (again) again.onclick = () => this.start();
    const cd = panel.querySelector<HTMLElement>('.countdown')!;
    this.mount(panel);
    if (o.live) { this.odometers(panel, 0.35); this.sfx.stamp(0.55); }
    const tick = () => {
      if (!cd.isConnected) return;
      // Midnight passed while the card was open: a new climb is ready
      if (dayNumber() !== this.day) { location.reload(); return; }
      cd.textContent = `Next climb in ${formatCountdown(msUntilTomorrow())}`;
      setTimeout(tick, 1000);
    };
    tick();
  }

  // ================================================================== input
  private onTap() {
    if (this.phase === 'title') return this.titleAction();
    if (this.phase === 'finish') return this.endFinish();
    if (this.phase === 'aim') this.release();
  }

  private onKey(k: string) {
    if (k === 'm' || k === 'M') { this.save.settings.sound = !this.save.settings.sound; this.sfx.setEnabled(this.save.settings.sound); persist(this.save); return; }
    const go = k === ' ' || k === 'Enter';
    if (this.phase === 'title' && go && !this.uiRoot.querySelector('.tt-modal')) return this.titleAction();
    if (this.phase === 'brief' && go) return this.startBuild();
    if (this.phase === 'sheet' && go) return this.dropGirder();
    if (this.phase === 'aim' && (go || k === 'ArrowDown')) return this.release();
    if (this.phase === 'pick') {
      const n = parseInt(k, 10);
      if (n >= 1 && n <= this.hand.length) return this.cardTapped(n - 1);
      if (k === 'r' || k === 'R') return this.startReveal();
    }
  }

  // ================================================================== update
  update(rawDt: number) {
    let dt = Math.min(rawDt, 1 / 20);
    this.time += rawDt;
    this.fx.update(rawDt);
    if (this.fx.hitstop > 0) { this.fx.hitstop -= rawDt; dt = 0; }
    dt *= this.fx.slowmo;
    this.fx.slowmo = damp(this.fx.slowmo, 1, this.phase === 'collapse' ? 0.8 : 2.5, rawDt);
    this.phaseT += dt;
    if (this.realGoing) {
      this.realK = Math.max(0, this.realK - rawDt / 0.9);
      if (this.realK === 0) this.realGoing = false;
    }
    this.bannerT = Math.max(0, this.bannerT - rawDt);
    for (const tm of this.timers) tm.t -= dt;
    const due = this.timers.filter((tm) => tm.t <= 0);
    this.timers = this.timers.filter((tm) => tm.t > 0);
    due.forEach((tm) => tm.fn());

    switch (this.phase) {
      case 'aim': {
        this.swingT += dt;
        const k = this.placed.length + this.stageIdx * 1.5;
        const amp = 1.0 + k * 0.06;
        const period = Math.max(1.5, 2.3 - k * 0.05);
        const nx = amp * Math.sin((this.swingT / period) * Math.PI * 2);
        this.aimVx = dt > 0 ? (nx - this.aimX) / dt : 0;
        this.aimX = nx;
        break;
      }
      case 'land':
        if (this.tower.loose.length === 0 && this.phaseT > 0.35) {
          if (this.hand.length === 0) this.startReveal();
          else this.showHand();
        }
        break;
      case 'reveal': {
        const j = this.judged!;
        if (this.revealIdx < this.placed.length && j.fits[this.revealIdx] !== 'fallen') {
          this.revealNext -= dt;
          if (this.revealNext <= 0) {
            this.revealBlock(this.revealIdx);
            this.revealNext = REVEAL_GAP(this.revealIdx);
            this.revealIdx++;
          }
        } else {
          this.revealNext -= dt;
          if (this.revealNext <= 0 && this.tower.loose.length === 0 && this.timers.length === 0) this.finishReveal();
        }
        break;
      }
      case 'done':
        if (this.phaseT > (this.score?.trueTower ? 2.8 : 1.9)) {
          if (this.isSummit) this.finishRun();
          else this.showSheet();
        }
        break;
      case 'girder':
        if (!this.lowering && this.tower.loose.length === 0 && this.phaseT > 2.1) {
          this.stageIdx++;
          this.beginStage();
        }
        break;
      case 'collapse':
        this.collapse?.update(dt);
        if (this.crashT >= 0) this.crashT += dt;
        if (this.crashT > 2.4 || this.phaseT > 7) this.finishRun();
        break;
      case 'finish':
        this.collapse?.update(dt);
        this.updateFinish(dt);
        break;
    }

    // Reveal flips: squash, take the true width (and SHARP height) + verdict color, spring back
    for (const f of this.flips) {
      f.t += dt;
      const p = this.placed[f.i];
      if (!p) continue;
      const k = clamp(f.t / 0.32, 0, 1);
      p.block.w = f.fromW + (f.toW - f.fromW) * easeOutBack(k);
      p.block.h = f.fromH + (f.toH - f.fromH) * easeOutBack(clamp((f.t - 0.12) / 0.3, 0, 1));
      if (f.t < 0.16) p.block.squash = Math.sin((f.t / 0.16) * Math.PI) * 0.6;
    }
    this.flips = this.flips.filter((f) => f.t < 0.45);
    for (const [i, a] of this.dims) this.dims.set(i, a + dt);
    // Heights can change mid-stack (SHARP): keep every block resting on the one below
    const bl = this.tower.blocks;
    for (let i = 1; i < bl.length; i++) bl[i].y = bl[i - 1].y + bl[i - 1].h;

    if (this.phase !== 'collapse') this.tower.update(dt);
    else this.tower.time += dt;
    this.updateInks(dt);
    this.updateCrane(dt);
    this.crew.update(dt);
    if (this.sfx.music) this.sfx.music.danger = clamp(this.cracks / MAX_CRACKS, 0, 1);
    if (this.sfx.music) this.sfx.music.site = this.phase === 'reveal' || this.phase === 'collapse' || this.phase === 'finish' ? 0 : 1;
    this.updateCamera(rawDt);
    if (this.phase === 'end' || this.phase === 'played') this.cityCam(false, rawDt);
  }

  /**
   * Ground sits above the hand. The view follows the top of the tower (the current stage);
   * at the end it pulls back to show the whole climb.
   */
  private updateCamera(dt: number) {
    const L = this.L;
    const v = this.view;
    const cover = this.ui$ && (this.phase === 'pick' || this.phase === 'sheet') ? this.ui$.getBoundingClientRect().top / this.ui : null;
    const ground = this.phase === 'title' || this.phase === 'played' ? L.H * 0.9 : Math.min(L.H * 0.88, cover !== null ? cover - 16 : L.H * 0.88);
    const extra = this.phase === 'aim' || this.phase === 'land' ? HANG + BLOCK_H + 2.4 : this.phase === 'girder' ? 3.2 : this.phase === 'reveal' || this.phase === 'done' ? 3.6 : 1.6;
    const H = this.tower.height;
    let ppm = L.ppm;
    let focus = 0;
    if (this.phase === 'collapse' && this.collapsePpm) {
      // Wrecking ball: pull back first, then hold still for the swing and the wreck
      ppm = this.collapsePpm;
    } else if (this.phase === 'end' || this.phase === 'finish' || (this.phase === 'collapse' && !this.collapse?.ready)) {
      ppm = Math.min(L.ppm, (ground - 96) / Math.max(4, H + 1));
    } else if (this.collapse?.ready) {
      focus = Math.max(0, this.collapse.centroid - 4);
      ppm = Math.min(L.ppm, (L.W * 0.85) / this.collapse.maxSpread, (ground - 96) / Math.max(4, H * 0.6));
    } else {
      // Close on the stage being built (~8-10 m in view); scroll up as the tower outgrows it
      ppm = Math.min((L.W - 40) / 5.4, 58, (ground - 96) / 8);
      // The opening site is framed a little wider, so the whole crew fits; it pushes in as the blueprint unrolls
      if (this.realK > 0) ppm += (Math.min(ppm, (L.W / 2 - 14) / 4.45) - ppm) * this.realK;
      const span = (ground - 96) / ppm;
      focus = Math.max(0, H + extra - span);
      // While the pencil inks, follow it up the stack: the block it is on (and the one below) stay
      // in view, a third of the way up the screen; at the top it settles back on the whole stack
      if (this.phase === 'reveal' && this.placed.length) {
        const cur = this.placed[Math.min(this.revealIdx, this.placed.length - 1)].block;
        focus = Math.max(0, Math.min(focus, cur.y - span * 0.3));
      }
    }
    v.cx = L.W / 2;
    v.ppm = damp(v.ppm, ppm, 4, dt);
    v.anchorY = damp(v.anchorY, ground, 6, dt);
    v.focus = damp(v.focus, focus, 4, dt);
  }

  toScreen(m: { x: number; y: number }) {
    const v = this.view;
    return { x: v.cx + m.x * v.ppm, y: v.anchorY - (m.y - v.focus) * v.ppm };
  }

  // ================================================================== render
  render() {
    const g = this.g;
    const L = this.L;
    const t = this.time;
    g.setTransform(this.dpr * this.ui, 0, 0, this.dpr * this.ui, 0, 0);
    const v = this.view;
    const sh = this.fx.shake();
    g.save();
    g.translate(sh.x + L.W / 2, sh.y + L.H / 2);
    g.rotate(sh.r);
    g.translate(-L.W / 2, -L.H / 2);
    if (this.cityRec && (this.phase === 'finish' || this.phase === 'end' || this.phase === 'played')) {
      this.renderCityPhase(g);
      g.restore();
      this.fx.renderParticles(g, false);
      this.fx.renderFloaters(g, false);
      return;
    }
    const titleLike = this.phase === 'title' || this.phase === 'played';
    // The opening: the real site, with the blueprint sheet unrolling down over it
    const real = !titleLike && this.realK > 0;
    const groundS = v.anchorY + v.focus * v.ppm;
    const curlY = real ? (groundS + 70) * easeInOut(1 - this.realK) : 0;
    if (real) {
      this.renderRealSite(g);
      g.save();
      g.beginPath();
      g.rect(-60, -60, L.W + 120, curlY + 60);
      g.clip();
    }
    drawBackground(g, L.W, L.H, 0, v.anchorY + v.focus * v.ppm, v.ppm, t, { ruler: !titleLike, top: this.collapse ? undefined : this.tower.height, site: this.theme.name });
    if (titleLike) {
      g.restore();
      this.renderTitle(g);
      this.fx.renderParticles(g, false);
      return;
    }
    this.renderTowerCrane(g);
    this.renderWind(g);
    if (this.collapse?.ready) this.collapse.render(g, v, t);
    else {
      this.tower.render(g, v, t);
      this.renderLabels(g);
    }
    if (!this.collapse?.ready) {
      this.crew.render(g, v.cx, v.anchorY + v.focus * v.ppm, v.ppm, t, this.fx.reducedMotion);
    }
    if (real) {
      g.restore();
      if (curlY > 1) this.renderCurl(g, curlY);
    }
    if (this.phase === 'aim' && this.aim) this.renderCrane(g);
    g.restore();
    this.pencil.render(g, clamp(this.view.ppm / 46, 0.75, 1.1));
    this.renderHud(g);
    this.fx.renderParticles(g, false);
    this.fx.renderFloaters(g, false);
    if (this.bannerT > 0 && this.phase === 'done') this.renderBanner(g);
    if (this.phase === 'collapse') this.renderCrash(g);
    if (this.phase === 'collapse' && this.crashT > 0.6) {
      const ct = this.crashT - 0.6;
      if (ct - 1 / 60 < 0.18 && ct >= 0.18) this.sfx.stamp();
      const k = this.fx.reducedMotion ? 1 : clamp(ct / 0.22, 0, 1);
      drawStamp(g, 'CONDEMNED', L.W / 2, L.H * 0.24, Math.min(34, L.W / 10), REDLINE, k, this.day, L.W - 40);
      g.save();
      g.globalAlpha = clamp((ct - 0.3) / 0.3, 0, 1);
      text(g, `${this.locked.toFixed(1)}m SAFE UNDER THE GIRDERS`, L.W / 2, L.H * 0.24 + 52, { size: 12, color: LINE, mono: true, spacing: 1 });
      g.restore();
    }
  }

  /** Names on this stage's blocks, overhang marks, the dimension sweep, and girder lock labels. */
  private renderLabels(g: CanvasRenderingContext2D) {
    const v = this.view;
    const L = this.L;
    // Girders: the height each one locked, written beside it
    for (const { b, m } of this.girders) {
      if (!this.tower.blocks.includes(b)) continue;
      const cy = b.y + b.h / 2;
      const p = this.toScreen({ x: b.x + this.tower.bendAt(cy), y: cy });
      if (p.y < 60 || p.y > L.H) continue;
      // Written on the web, on a paper chip
      const label = `LOCKED ${m.toFixed(1)}m`;
      const fs = clamp(b.h * v.ppm * 0.34, 7, 10);
      g.font = `500 ${fs}px ${MONO}`;
      const tw = g.measureText(label).width + 8;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(this.tower.angleAt(cy));
      g.fillStyle = PAPER;
      g.fillRect(-tw / 2, -fs * 0.75, tw, fs * 1.5);
      text(g, label, 0, 0.5, { size: fs, color: LINE, mono: true, weight: 500 });
      g.restore();
    }
    for (let i = 0; i < this.placed.length; i++) {
      const { item, block: b } = this.placed[i];
      if (!this.tower.blocks.includes(b)) continue;
      const cy = b.y + b.h / 2;
      const p = this.toScreen({ x: b.x + this.tower.bendAt(cy), y: cy });
      if (p.y < 40 || p.y > L.H + 20) continue;
      const fit = this.judged?.fits[i];
      const built = this.shown.has(i) && (b.fill ?? 1) > 0.85;
      const size = clamp(v.ppm * 0.38, 9, 13);
      const bw = b.w * v.ppm, bh = b.h * v.ppm;
      const maxW = Math.max(36, bw - 12);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(this.tower.angleAt(cy));
      // Overhang: highlighter for a wobble, redline + dimension for a tip
      if (built && (fit === 'wobble' || fit === 'tip') && i > 0) {
        const support = Math.min(...this.placed.slice(0, i).map((q) => q.block.w));
        const over = Math.max(0, (b.w - support) / 2) * v.ppm;
        if (over > 0.5) {
          const col = fit === 'tip' ? 'rgba(255,93,93,0.85)' : 'rgba(255,211,77,0.9)';
          hatch(g, -bw / 2, -bh / 2, over, bh, col, 4, 1.4);
          hatch(g, bw / 2 - over, -bh / 2, over, bh, col, 4, 1.4);
          if (fit === 'tip') dimensionLine(g, bw / 2 - over, bw / 2, -bh / 2 - 8, `+${(over / v.ppm).toFixed(1)}m`, REDLINE, 1, 10);
        }
      }
      if (built) {
        const col = fit === 'tip' ? REDLINE : INK;
        text(g, item.name.toUpperCase(), 0, -size * 0.6, { size, color: col, weight: 700, mono: true, maxWidth: maxW });
        text(g, item.shown, 0, size * 0.65, { size: size * 0.92, color: col, weight: 500, mono: true, maxWidth: maxW });
        if (this.score?.sharp[i]) text(g, '⚡', bw / 2 - 9, -bh / 2 + 9, { size: 10 });
      } else {
        text(g, item.name.toUpperCase(), 0, 0, { size, color: LINE, weight: 700, mono: true, maxWidth: maxW });
      }
      const age = this.dims.get(i);
      // The drawing talks back: a tick, a wobble note, or the red pen ringing the overhang
      if (age !== undefined && fit && fit !== 'fallen') this.annotate(g, fit, age, bw, bh, p.x, i);
      // The truth gets measured: a dimension line sweeps out to the true width, then fades
      if (age !== undefined && age < 1.15 && !this.fx.reducedMotion) {
        g.globalAlpha = age < 0.8 ? 1 : 1 - (age - 0.8) / 0.35;
        dimensionLine(g, -bw / 2, bw / 2, -bh / 2 - 7, '', fit === 'tip' ? REDLINE : LINE, clamp(age / 0.3, 0, 1));
      }
      g.restore();
    }
  }

  /** Hand marks beside a revealed block, in its rotated frame. */
  private annotate(g: CanvasRenderingContext2D, fit: Fit, age: number, bw: number, bh: number, sx: number, i: number) {
    const k = clamp((age - 0.45) / 0.25, 0, 1);
    if (k <= 0) return;
    const right = sx + bw / 2 + 74 < this.L.W;
    const side = right ? 1 : -1;
    const x = side * (bw / 2 + 12);
    const seed = this.day * 7 + i * 13;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (fit === 'fit') {
      g.strokeStyle = LINE;
      g.lineWidth = 2;
      const a = clamp(k * 2, 0, 1), b = clamp(k * 2 - 1, 0, 1);
      sketchLine(g, x, -1, x + side * 4, 4, seed, { draw: a, over: 0 });
      if (b > 0) sketchLine(g, x + side * 4, 4, x + side * 12, -8, seed + 1, { draw: b, over: 1 });
      if (this.score?.sharp[i]) inkText(g, 'sharp!', x + side * 16, -2, k, `400 13px ${HAND}`, LINE, right ? 'left' : 'right');
    } else if (fit === 'wobble') {
      inkText(g, 'wobbly', x, -2, k, `400 14px ${HAND}`, HILITE, right ? 'left' : 'right');
      g.strokeStyle = HILITE;
      g.lineWidth = 1.3;
      g.beginPath();
      for (let q = 0; q <= 10; q++) g.lineTo(x + side * q * 4.2, 9 + Math.sin(q * 1.6) * 2);
      g.stroke();
    } else if (fit === 'tip') {
      g.strokeStyle = REDLINE;
      g.lineWidth = 2;
      sketchCircle(g, side * bw * 0.42, 0, Math.max(18, bh * 0.72), seed, { draw: k });
      inkText(g, 'too wide!', side * (bw / 2 + 10), -bh / 2 - 14, clamp((age - 0.6) / 0.3, 0, 1), `400 15px ${HAND}`, REDLINE, right ? 'left' : 'right');
    }
    g.restore();
  }

  private renderCrane(g: CanvasRenderingContext2D) {
    const { item, block: b } = this.aim!;
    const v = this.view;
    const c = this.aimCenter();
    const p = this.toScreen(c);
    const tilt = clamp(-this.aimVx * 0.015, -0.12, 0.12);
    const towerTop = this.toScreen({ x: c.x, y: this.tower.height });
    g.save();
    g.setLineDash([3, 6]);
    g.strokeStyle = 'rgba(230,238,255,0.3)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(p.x, p.y + (b.h * v.ppm) / 2 + 4);
    g.lineTo(p.x, towerTop.y - 2);
    g.stroke();
    g.setLineDash([]);
    g.translate(p.x, p.y);
    g.rotate(tilt);
    drawBlock(g, b.w * v.ppm, b.h * v.ppm, b, this.time);
    text(g, item.name.toUpperCase(), 0, 0, { size: clamp(v.ppm * 0.38, 9, 13), color: LINE, weight: 700, mono: true, maxWidth: b.w * v.ppm - 12 });
    g.restore();
    if (this.placed.length === 0 && this.stageIdx === 0) text(g, 'Tap to drop', this.L.W / 2, this.L.H - 40, { size: 16, color: MUTED, weight: 600 });
  }

  /** The HUD is the drawing's title block: sheet + stage · height · cracks. */
  private renderHud(g: CanvasRenderingContext2D) {
    const L = this.L;
    const x0 = L.colX + 16, x1 = L.colX + L.col - 16;
    const cx = L.W / 2;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, L.W, 52);
    g.fillStyle = 'rgba(230,238,255,0.35)';
    g.fillRect(0, 52, L.W, 1);
    g.fillRect(Math.round(cx - 66), 10, 1, 34);
    g.fillRect(Math.round(cx + 66), 10, 1, 34);
    text(g, `SHEET ${this.day}`, x0, 18, { size: 9, color: MUTED, align: 'left', mono: true, weight: 500, spacing: 1 });
    const label = this.isSummit ? 'SUMMIT' : `STAGE ${this.stageIdx + 1}/${STAGES.length}`;
    text(g, label, x0, 35, { size: 12, color: this.isSummit ? GOLD : LINE, align: 'left', mono: true, weight: 700, spacing: 0.5, maxWidth: cx - 72 - x0 });
    text(g, `${this.liveHeight.toFixed(1)}m`, cx, 28, { size: 20, color: LINE, display: true, maxWidth: 124 });
    text(g, 'CRACKS', x1, 18, { size: 9, color: MUTED, align: 'right', mono: true, weight: 500, spacing: 1 });
    // Cracks left: three marks, a used one turns red
    for (let i = 0; i < MAX_CRACKS; i++) {
      const mx = x1 - (MAX_CRACKS - 1 - i) * 15 - 5;
      const ok = i < MAX_CRACKS - this.cracks;
      g.save();
      g.translate(mx, 35);
      g.rotate(Math.PI / 4);
      if (ok) {
        g.fillStyle = LINE;
        g.fillRect(-4, -4, 8, 8);
      } else {
        g.strokeStyle = REDLINE;
        g.lineWidth = 1.5;
        g.strokeRect(-4, -4, 8, 8);
        g.beginPath();
        g.moveTo(-4, 0);
        g.lineTo(4, 0);
        g.stroke();
      }
      g.restore();
    }
    // One tile per card in this stage: grey until revealed
    const n = this.stage.spec.cards;
    const ts = 14, gap = 5;
    const total = n * ts + (n - 1) * gap;
    let tx = L.W / 2 - total / 2;
    const building = this.phase === 'pick' || this.phase === 'aim' || this.phase === 'land';
    for (let i = 0; i < n; i++) {
      roundRect(g, tx, 66, ts, ts, 2);
      const p = this.placed[i];
      const f = this.judged?.fits[i];
      if (p && f && this.shown.has(i)) {
        g.fillStyle = FIT_COLOR[f];
        g.fill();
      } else if (p && f === 'fallen') {
        g.fillStyle = '#3a3a40';
        g.fill();
      } else if (p) {
        g.fillStyle = MYSTERY;
        g.fill();
      } else {
        const cur = i === this.placed.length && building;
        g.lineWidth = cur ? 2 : 1;
        g.strokeStyle = cur ? ACCENT : EDGE;
        g.stroke();
      }
      tx += ts + gap;
    }
  }

  /** The stage verdict lands as a rubber stamp. */
  private renderBanner(g: CanvasRenderingContext2D) {
    const L = this.L;
    const d = this.done[this.done.length - 1];
    if (!d) return;
    const k = this.fx.reducedMotion ? 1 : clamp(this.phaseT / 0.22, 0, 1);
    const word = this.verdictWord(d);
    const color = d.score.trueTower ? GOLD : d.judged.tipAt !== null ? REDLINE : d.judged.clean ? LINE : HILITE;
    g.save();
    g.globalAlpha = clamp(this.bannerT / 0.4, 0, 1);
    const y = L.H * 0.22;
    drawStamp(g, word, L.W / 2, y, Math.min(32, L.W / 10), color, k, this.day + this.stageIdx * 7, L.W - 40);
    g.globalAlpha *= clamp((this.phaseT - 0.25) / 0.25, 0, 1);
    text(g, `+${d.score.height.toFixed(1)}m${d.score.trueTower ? ' ×2' : ''}`, L.W / 2, y + 50, { size: 15, color: LINE, mono: true, weight: 700 });
    g.restore();
  }

  /** Returning players: their own city at dusk, today's blank sheet pinned in front of it. */
  private renderTitleCity(g: CanvasRenderingContext2D, past: Building[]) {
    const L = this.L;
    const t = this.time;
    const played = !!this.todayRecord;
    // The street draws every building but the last relative to the camera; the last slot is today
    const list = played ? past : [...past, past[0]];
    const tall = Math.max(4, ...past.map(buildingTop));
    const c = this.cityView;
    c.groundY = L.H * 0.9;
    c.ppm = clamp(Math.min((L.H * 0.46) / (tall + 1), L.W / (PLOT * 2.3)), 3, 26);
    c.cx = L.W * (played ? 0.5 : 0.64);
    this.renderStreet(g, list, 0.8);
    if (played) this.renderToday(g, past[past.length - 1], 0.8, undefined, false);
    else {
      emptyPlot(g, c.cx, c.groundY, c.ppm);
      inkText(g, 'today', c.cx, c.groundY - 0.9 * c.ppm, 1, `400 ${Math.round(clamp(c.ppm * 0.9, 12, 18))}px ${HAND}`, '#14203a');
    }
    // Today's sheet, pinned over the skyline
    const top = Math.max(L.H * 0.06, 20) + 54;
    const sw = Math.min(L.W - 28, 420), sh = 268;
    const sy = top - 50;
    const drop = this.fx.reducedMotion ? 0 : (1 - clamp(t / 0.5, 0, 1)) ** 3;
    g.save();
    g.translate(L.W / 2, sy + sh / 2 - drop * (sh + sy + 20));
    g.rotate(-0.012);
    g.fillStyle = 'rgba(4,12,30,0.45)';
    g.fillRect(-sw / 2 + 6, -sh / 2 + 9, sw, sh);
    g.fillStyle = PAPER;
    g.fillRect(-sw / 2, -sh / 2, sw, sh);
    g.fillStyle = 'rgba(159,184,232,0.08)';
    for (let x = -sw / 2 + 16; x < sw / 2; x += 16) g.fillRect(Math.round(x), -sh / 2, 1, sh);
    for (let y = -sh / 2 + 16; y < sh / 2; y += 16) g.fillRect(-sw / 2, Math.round(y), sw, 1);
    g.strokeStyle = 'rgba(230,238,255,0.55)';
    g.lineWidth = 1.3;
    sketchRect(g, -sw / 2 + 7, -sh / 2 + 7, sw - 14, sh - 14, 41);
    for (const px of [-sw / 2 + 16, sw / 2 - 16]) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath(); g.arc(px + 2, -sh / 2 + 18, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = ACCENT;
      g.beginPath(); g.arc(px, -sh / 2 + 15, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath(); g.arc(px - 2, -sh / 2 + 13, 2, 0, Math.PI * 2); g.fill();
    }
    g.translate(-L.W / 2, -(sy + sh / 2));
    this.renderTitleText(g, top);
    g.restore();
    const n = past.length;
    inkText(g, `your city · ${n} tower${n === 1 ? '' : 's'}`, L.W / 2, sy + sh + 30, clamp((t - 0.4) / 0.8, 0, 1), `400 16px ${HAND}`, 'rgba(230,238,255,0.85)');
  }

  private renderTitle(g: CanvasRenderingContext2D) {
    if (this.phase === 'title') {
      const past = this.cityList(null);
      if (past.length) { this.renderTitleCity(g, past); return; }
    }
    const L = this.L;
    const t = this.time;
    const cx = L.W / 2;
    const top = L.H * 0.14;
    const ppm = L.ppm;
    const ground = L.H * 0.9;
    // Two segments and a girder: the climb in one picture, plus a mystery block on the hook
    const seg: { w: number; gold?: boolean; girder?: boolean }[] = [
      { w: 4.0 }, { w: 3.0 }, { w: 2.0, gold: true }, { w: 4.2, girder: true }, { w: 3.4 },
    ];
    let y = ground;
    seg.forEach((s, n) => {
      const h = (s.girder ? 0.55 : BLOCK_H) * ppm;
      g.save();
      g.translate(cx + Math.sin(t * 0.9) * 1.5 * n, y - h / 2);
      g.rotate(Math.sin(t * 0.9) * 0.008 * n);
      drawBlock(g, s.w * ppm, h, s.girder ? makeBlock('girder', -1) : { ...makeBlock('brick', 0, BUILT), ink: 'built', golden: s.gold, seed: n + 3 }, t);
      g.restore();
      y -= h;
    });
    const hx = cx + Math.sin(t * 1.3) * Math.min(70, L.W * 0.16);
    const cableTop = top + 206;
    const hy = Math.max(cableTop + 30, y - 30 - BLOCK_H * ppm);
    g.strokeStyle = ACCENT;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(hx, cableTop);
    g.lineTo(hx, hy - 7);
    g.stroke();
    g.fillStyle = ACCENT;
    g.fillRect(hx - 6, hy - 8, 12, 5);
    g.save();
    g.translate(hx, hy + (BLOCK_H * ppm) / 2);
    g.rotate(-Math.cos(t * 1.3) * 0.05);
    drawBlock(g, MYSTERY_W * ppm, BLOCK_H * ppm, { ...makeBlock('brick', 0, MYSTERY), ink: 'plan', seed: 9 }, t);
    text(g, '?', 0, 0, { size: 20, color: LINE, display: true });
    dimensionLine(g, (-MYSTERY_W * ppm) / 2, (MYSTERY_W * ppm) / 2, (BLOCK_H * ppm) / 2 + 22, '? m', LINE, 1, 10);
    g.restore();
    // The base measured below the ground line
    dimensionLine(g, cx - 2 * ppm, cx + 2 * ppm, ground + 22, '4.0 m', MUTED, 1, 10);

    // Played today: the results card sits over the drawing, so no title text behind it
    if (this.phase === 'played') return;
    this.renderTitleText(g, top);
  }

  /** Wordmark, sheet, tagline, the PLAY stamp and the meta line, from `top` down (~210 px). */
  private renderTitleText(g: CanvasRenderingContext2D, top: number) {
    const L = this.L;
    const t = this.time;
    const cx = L.W / 2;
    g.save();
    g.globalAlpha = clamp(t / 0.6, 0, 1);
    wordmark(g, cx, top, Math.min(50, L.W / 7.5), t, LINE, ACCENT);
    text(g, `SHEET ${this.day}  ·  ${this.theme.name.toUpperCase()}`, cx, top + 44, { size: 12, color: MUTED, weight: 500, mono: true, spacing: 1.5 });
    text(g, 'Stack what you know. The truth decides if it stands.', cx, top + 76, { size: 15, color: LINE, maxWidth: L.W - 40, weight: 400 });
    g.save();
    g.translate(cx, top + 136);
    roundRect(g, -90, -24, 180, 48, 5);
    g.fillStyle = ACCENT;
    g.fill();
    const label = this.todayRecord ? 'RESULTS' : this.resumable ? 'CONTINUE' : 'PLAY';
    text(g, label, 0, 1, { size: 16, color: INK, weight: 700, mono: true, spacing: 2 });
    g.restore();
    const best = this.save.tbest ?? 0;
    const { current } = streaks(this.save, this.day);
    const meta = [current > 1 ? `${current} DAY STREAK` : '', best > 0 ? `BEST ${best.toFixed(1)}m` : ''].filter(Boolean).join('  ·  ');
    if (meta) text(g, meta, cx, top + 184, { size: 11, color: MUTED, weight: 500, mono: true, spacing: 1 });
    if (this.todayRecord) {
      text(g, `NEXT CLIMB IN ${formatCountdown(msUntilTomorrow())}  ·  ${themeFor(this.day + 1).name.toUpperCase()}`, cx, top + 204, { size: 11, color: LINE, weight: 500, mono: true, spacing: 1, maxWidth: L.W - 30 });
    }
    g.restore();
  }
}
