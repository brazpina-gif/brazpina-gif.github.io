var e=`// ─────────────────────────────────────────────────────────────────────────────
// Verso: the back of the site, the way a transparent instrument shows its insides. The tag at the foot of the window
// turns the sheet over: the page gives way to a long panel drawn in ink on paper (versoboard.ts), locked to the
// window's width and read by scrolling, one board to a chapter of the site, from the boot of the cover to this drawing
// itself, its parts standing in three dimensions (versosolid.ts) and every one of them working (versomachine.ts).
// The drawing and the parts move as one: the panel follows the scroll a little softly, both in the same frame, and
// the print never changes as it moves (what changes is drawn on a layer of its own). The pointer is a hand
// (versohand.ts): it reads where it is and what is under it, lights it, presses it, turns it, throws it; a case's
// module, pressed, opens the case; what is typed runs on the matrix; Esc turns the sheet back. Under reduced motion it
// all stands still.
// ─────────────────────────────────────────────────────────────────────────────
import './verso.css';
import { story, cases, site } from './content';
import type { Act } from './ask';
import type { Solids } from './versosolid';
import { makeMachine, type Machine } from './versomachine';
// (what the front asks of the back once it is turned away: whether a fault is left, and the way to clear them all)
export { faulted, resetAll } from './versomachine';
import { hands, type Pose } from './versohand';
import { Dots, paint, dotsWide } from './versofont';
import { build, expansion, measures, plain, type Board, type Ctl, type Part, type Pt, type Sheet } from './versoboard';

export interface VersoHost {
  act(a: Act): void; // do what a part asks, once the sheet is turned back
  back(): void; // turn the sheet back
  reduced(): boolean;
  origin(): { x: number; y: number }; // where the sheet turns from, when it turns itself
  turn?: boolean; // the site shows the back itself (main.ts, the picture going out over it): no reveal of its own
  at?: string; // the board it opens at, for what the site was showing: a chapter's id (work), a case's board (x<n>)
}
export interface Verso {
  /** Its time stopped (nothing more built, nothing run, the picture left as it is), as the site comes back over it. */
  leave(): void;
  close(): Promise<void>;
  /** The camera gone round the middle of the window by phi (radians, about the up-and-down axis) and come near by
   *  near (pixels): the parts by the camera itself, the drawing under them by the same turn in the same perspective. */
  turn(phi: number, near: number): void;
  /** Settles once the parts of the first screens stand (true), or once it is known they cannot (false). */
  readonly ready: Promise<boolean>;
  /** Settles once the screens after the first stand too. */
  readonly more: Promise<void>;
  /** How what does not stand yet is built: 'hot', a frame's worth every frame (while the site's picture fails over the
   *  back, which hides an uneven frame); 'rest', not at all (while the picture goes out, so every frame of it is
   *  whole); 'idle', in the moments the frames spare (once the back is shown). */
  pace(p: 'hot' | 'rest' | 'idle'): void;
  /** The boards that feed the front nothing, and why (versomachine.ts, down()): what main.ts reads as text. */
  down(): Array<{ ch: string; why: string }>;
}

const NS = 'http://www.w3.org/2000/svg';
const n1 = (v: number) => Math.round(v * 10) / 10;

// ── A face for the matrix: five by seven ─────────────────────────────────────
const GLYPH: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '-': [0, 0, 0, 31, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '_': [0, 0, 0, 0, 0, 0, 31],
};
/** A line of text as columns of seven dots, a blank column between letters. */
function columns(text: string): number[] {
  const out: number[] = [];
  for (const ch of plain(text)) {
    const g = GLYPH[ch] ?? GLYPH[' '];
    for (let c = 4; c >= 0; c--) { let col = 0; for (let r = 0; r < 7; r++) if (g[r] & (1 << c)) col |= 1 << r; out.push(col); }
    out.push(0);
  }
  return out;
}

/** The sources the listings read, loaded when the sheet is turned. */
const SOURCES: Record<string, () => Promise<{ default: string }>> = {
  'main.ts': () => import('./main.ts?raw'), 'content.ts': () => import('./content.ts?raw'), 'ask.ts': () => import('./ask.ts?raw'),
  'verso.ts': () => import('./verso.ts?raw'), 'versoboard.ts': () => import('./versoboard.ts?raw'), 'versoblocks.ts': () => import('./versoblocks.ts?raw'),
};
const TURNS = new Set(['knob', 'pot']), THROWS = new Set(['toggle', 'slide', 'dip', 'jumper', 'relay', 'sd', 'tag', 'socket']);

// ── The panel laid aside before it is asked for (main.ts: once the site rests, or as the pointer nears Backend): its
//    board, and the boards past the chapters, laid in the worker. A press then finds them made, and no frame is held
//    while a board is laid. (Braz, 2026-11-28: "procurando formas de otimizar o modo backend sem retirar nenhum
//    feature, sem diminuir nada… dar a ilusão de que é super smooth".) Taken once: a board grows with its panel.
type Ex = NonNullable<ReturnType<typeof expansion>>;
interface Aside { W: number; solid: boolean; key: number; B: Board | null; ex: Map<number, Ex | null>; wk: Worker | null; waits: Array<() => void> }
let aside: Aside | null = null, asideKey = 1e6;
// A phone whose browser killed the page while the back stood open and in sight (the page then loads again from its
// first screen: Braz, 2026-11-29, "do nada volta pra tela") opens the back as its drawing alone from then on, for a
// day: no scene, nothing heavy to hold. The tab remembers that the back is open (sessionStorage, which a tab keeps
// when its page is loaded again); a page that loads and finds that note was killed there. Never on a desk. \`?verso=3d\`
// forgets it.
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const kept = (which: 'session' | 'local'): Storage | null => { try { return which === 'session' ? window.sessionStorage : window.localStorage; } catch { return null; } };
if (TOUCH) { try { if (kept('session')?.getItem('vs.open')) { kept('session')!.removeItem('vs.open'); kept('local')?.setItem('vs.flat', String(Date.now())); } } catch { /* nothing kept: nothing known */ } }
const flatHere = (): boolean => {
  if (!TOUCH) return false;
  try {
    if (new URLSearchParams(location.search).get('verso') === '3d') { kept('local')?.removeItem('vs.flat'); return false; }
    const t = Number(kept('local')?.getItem('vs.flat') ?? 0);
    return t > 0 && Date.now() - t < 864e5;
  } catch { return false; }
};
const noteOpen = (on: boolean): void => { if (!TOUCH) return; try { if (on) kept('session')?.setItem('vs.open', '1'); else kept('session')?.removeItem('vs.open'); } catch { /* nothing kept */ } };
const solidHere = (reduced: boolean) => !reduced && new URLSearchParams(location.search).get('verso') !== '2d' && !flatHere() && webgl2();
/** The board for this window laid aside in the worker (once per width). */
export function prepare(reduced: boolean): void {
  const W = innerWidth, solid = solidHere(reduced);
  if (aside && aside.W === W && aside.solid === solid) return;
  aside?.wk?.terminate();
  const a: Aside = { W, solid, key: ++asideKey, B: null, ex: new Map(), wk: null, waits: [] };
  aside = a;
  const free = () => { for (const f of a.waits.splice(0)) f(); };
  try {
    const wk = new Worker(new URL('./versoworker.ts', import.meta.url), { type: 'module' });
    a.wk = wk;
    wk.onmessage = (e: MessageEvent<{ key: number; board?: Board; n?: number; ex?: Ex | null }>) => {
      if (e.data.key !== a.key) return;
      if (e.data.board) { a.B = e.data.board; tick('board laid aside'); free(); return; }
      if (e.data.n !== undefined) { a.ex.set(e.data.n, e.data.ex ?? null); if (!e.data.ex) { wk.terminate(); a.wk = null; } }
    };
    wk.onerror = () => { wk.terminate(); a.wk = null; if (aside === a) aside = null; free(); };
    wk.postMessage({ W, solid, key: a.key, board: true });
  } catch { aside = null; }
}
/** Settles when the board laid aside for this window stands, or after \`ms\` (the panel then lays its own). */
export function prepared(reduced: boolean, ms: number): Promise<void> {
  prepare(reduced);
  const a = aside;
  if (!a || a.B) return Promise.resolve();
  return new Promise((res) => { a.waits.push(res); setTimeout(res, ms); });
}

/** In development, when each step of opening the back was reached (ms after the first): window.__vsT. */
const tick = (name: string): void => { if (!(import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) return; const w = window as unknown as { __vsT?: Array<[string, number]> }; (w.__vsT ??= []).push([name, Math.round(performance.now())]); };
export function openVerso(host: VersoHost): Verso {
  const reduced = host.reduced();
  const coarse = matchMedia('(pointer: coarse)').matches;
  // A phone or a tablet, since 2026-11-29 (Braz: "o modo backend no celular está muuuuuuuito ruim e bugado… super lento,
  // coisas carregando aos poucos"): the panel is the scroller's own content there (\`nat\`), and runs under a finger as
  // any page does, by the browser, with none of this page's frames in the way. On a desk the stage stays with the window
  // and the panel is moved in it each frame, drawing and parts together; under a finger that made every frame this page
  // was busy in (a part built, a board laid, a picture sent to the GPU, a board's drawing shown) a frame the whole
  // panel stood still, and a phone's frames are busy often (in Safari's engine, on a fast Mac at a phone's size:
  // seventeen frames over 34 ms in one run down, up to 81 ms, where Chrome showed one). Now the drawing is laid in the
  // scroller and the parts' canvas stands in it too, at the window's place, a half window taller above and below
  // (versosolid.ts, \`pad\`): this page's frames only bring the canvas along and draw what moves on it.
  const nat = coarse;
  const el = document.createElement('section');
  el.className = 'vs';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Verso: the back of the site');
  el.innerHTML = \`<div class="vs-scroll" tabindex="-1">
      <div class="vs-stage">
        <div class="vs-world"><svg class="vs-board" xmlns="\${NS}" aria-hidden="true"></svg><div class="vs-roms" aria-hidden="true"></div><svg class="vs-live" xmlns="\${NS}" aria-hidden="true"><g class="vl-moving"></g><g class="vl-lit"></g></svg></div>
        <canvas class="vs-solid" aria-hidden="true"></canvas>
      </div>
      <div class="vs-space"></div>
    </div>
    <div class="vs-probe" aria-hidden="true"><canvas class="vr"></canvas></div>
    <canvas class="vs-streak" aria-hidden="true"></canvas>
    <button class="vs-back" type="button" aria-label="Back: turn the site over to its front"><svg aria-hidden="true"></svg></button>
    <button class="vs-run" type="button" aria-label="Run down to the foot of the back"><svg aria-hidden="true"></svg></button>
    <nav class="vs-sr" aria-label="What the back of the site holds"></nav>\`;
  document.body.appendChild(el);
  // where the panel stands in the window (under the site's bar on a desk): the hand is read from there
  let oy = 0;
  const atTop = () => { oy = el.getBoundingClientRect().top; };
  atTop();
  const scroller = el.querySelector<HTMLElement>('.vs-scroll')!, world = el.querySelector<HTMLElement>('.vs-world')!, svg = el.querySelector<SVGSVGElement>('.vs-board')!;
  const live = el.querySelector<SVGSVGElement>('.vs-live')!, moving = live.querySelector<SVGGElement>('.vl-moving')!, litG = live.querySelector<SVGGElement>('.vl-lit')!;
  const roms = el.querySelector<HTMLElement>('.vs-roms')!, space = el.querySelector<HTMLElement>('.vs-space')!, srNav = el.querySelector<HTMLElement>('.vs-sr')!;
  const probe = el.querySelector<HTMLElement>('.vs-probe')!, readout = probe.querySelector<HTMLCanvasElement>('.vr')!;
  /** The probe's label: a strip of dots, paper on ink, as a screen's would be. */
  let readText = '', readW = 0, readH = 0;
  const label = (t: string, max = 72) => {
    if (t === readText) return;
    readText = t;
    const text = t.length > max ? \`\${t.slice(0, max - 1)}…\` : t, dpr = Math.min(2, devicePixelRatio || 1), dot = dpr >= 2 ? 1.5 : 2;
    const cols = dotsWide(text) + 6, rows = 11, d = new Dots(cols, rows);
    readW = cols * dot; readH = rows * dot;
    d.text(text, 3, 2);
    readout.width = Math.round(cols * dot * dpr); readout.height = Math.round(rows * dot * dpr);
    readout.style.width = \`\${cols * dot}px\`; readout.style.height = \`\${rows * dot}px\`;
    const g = readout.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0d0d0c'; g.fillRect(0, 0, cols * dot, rows * dot);
    paint(g, d, cols * dot, rows * dot, { ink: '#f3f2ee', gap: 0.16 });
    readout.hidden = !t;
  };
  const solidCanvas = el.querySelector<HTMLCanvasElement>('.vs-solid')!;
  if (nat) { el.setAttribute('data-nat', ''); world.appendChild(solidCanvas); }
  // the parts stand in three dimensions where they can; ?verso=2d keeps the drawing as it was (backups/verso-2d-2026-11-23)
  let solid = solidHere(reduced);
  let solids: Solids | null = null;
  hands(el);
  el.dataset.hand = 'point';

  // ── the drawing, and what moves on it
  let B: Board;
  let ctls = new Map<string, Ctl>();
  let scrollAt = 0, viewH = 0;
  // the camera's turn while the sheet is turned over (turn()), and when the parts stand (ready)
  const orbit = { phi: 0, near: 0 };
  // (left: its time stopped as the site comes back over it, leave())
  let left = false;
  let stood: (ok: boolean) => void = () => undefined;
  const ready = new Promise<boolean>((res) => { stood = res; });
  let moreStood: () => void = () => undefined;
  const more = new Promise<void>((res) => { moreStood = res; });
  let ledDots: SVGCircleElement[] = [], ledCols = 0, wave: SVGPolylineElement | null = null;
  let rotors: Array<{ g: SVGGElement; a: number; id: string }> = [];
  let message = columns(coarse ? '  ONE FINGER SCROLLS  ·  TAP TO PRESS  ·  HOLD A KNOB TO TURN IT  ·  TOUCH A STICKER AND DRAG TO PEEL IT  ·  ' : \`  \${story.name}  ·  VERSO  ·  \`), msgAt = 0;
  let pres: Array<{ pre: HTMLPreElement; file: string; find: string; n: number; live: boolean; at: number; lines: string[]; id: string; cur: number; stop: number; top: number; h: number }> = [];
  const texts: Record<string, string> = {};
  let typed = '', expN = 0, expBusy = false; // what is typed; the boards added past the last chapter
  const machine: Machine = makeMachine({
    solids: () => solids, board: () => B,
    say: (t) => { message = columns(\`  \${t}  \`); msgAt = 0; },
    go: (a) => go(a),
    replay: () => undefined, // the boot runs again on its screens; the print stays as it is
    top: () => { scroller.scrollTop = 0; },
  });

  /** A board's sheet of drawing, set in its place on the panel; what moves on it is lifted onto the live layer, so that
   *  the print is drawn once. */
  let sheets: Array<{ el: SVGSVGElement; y0: number; y1: number; on: boolean }> = [];
  const addSheet = (sh: Sheet) => {
    const e = document.createElementNS(NS, 'svg') as SVGSVGElement, h = sh.y1 - sh.y0;
    e.setAttribute('class', 'vs-sheet'); e.setAttribute('aria-hidden', 'true');
    e.setAttribute('viewBox', \`0 \${n1(sh.y0)} \${B.W} \${n1(h)}\`); e.setAttribute('width', String(B.W)); e.setAttribute('height', String(n1(h)));
    e.style.top = \`\${n1(sh.y0)}px\`;
    e.innerHTML = sh.svg;
    world.insertBefore(e, roms);
    for (const sel of ['.vb-leds', '.vb-wave', '.vb-rpm', '.vb-clock', '.vb-view', '.vb-xtal', '.vb-rotor']) for (const n of e.querySelectorAll(sel)) moving.appendChild(n);
    sheets.push({ el: e, y0: sh.y0, y1: sh.y1, on: true });
  };
  // ── the way back: a carriage on the rail down the right edge (versoboard.ts, railOf()), held at the top of the
  //    window while the panel runs under it (2026-11-29), a key on it; pressed, it turns the site back over.
  const cart = el.querySelector<HTMLButtonElement>('.vs-back')!, cartSvg = cart.querySelector('svg')!;
  const runBtn = el.querySelector<HTMLButtonElement>('.vs-run')!, runSvg = runBtn.querySelector('svg')!, streak = el.querySelector<HTMLCanvasElement>('.vs-streak')!;
  // the run key's top as it is drawn (its middle) and the part of it that moves, as the Back key's (capAt)
  let rk = { cx: 0, cy: 0 }, rkTop: SVGGElement | null = null, rkP = 0, rkV = 0, rkTo = 0, rkRaf = 0, rkT = 0;
  const rkAt = (p: number) => {
    if (!rkTop) return;
    rkTop.setAttribute('transform', \`translate(\${n1(rk.cx - 1.2 * p)} \${n1(rk.cy)}) scale(\${(1 - 0.06 * p).toFixed(4)}) translate(\${n1(-rk.cx)} \${n1(-rk.cy)})\`);
  };
  let cartH = 66, cartTop = -1, cartLim = 0, cartSkip = false, cartDrag: { y0: number; t0: number; moved: boolean } | null = null;
  // its key is the keyboard's own Backspace, its size: two units of the keyboard at the foot (versosolid.ts keyboard())
  let keyU = 0;
  const kbdU = (W: number) => { const k = B?.solids.find((q) => q.k === 'kbd') as { u: number } | undefined; return k ? 19.05 * k.u : Math.max(30, Math.min(64, W * 0.0393)); };
  /** The carriage, drawn as it stands (the camera looks down on it from the window's middle, so its left faces show):
   *  a linear block on the rail, its end seals, its four bolts and its grease nipple; out of its side a bracket as a
   *  shelf's is (an arm, a brace under it, the web between with a hole cut in it) reaching left onto the panel; on the
   *  bracket's plate a key switch and on it a Backspace keycap, the keyboard's size, black, its legend in white. */
  // the key as it is drawn now (its middle) and the part of it that moves: pressed it goes down into its switch, away
  // from the eye; seen from the window's middle it gets a hair smaller and draws a hair toward the middle (left), the
  // opening in the plate showing round it
  let cap = { cx: 0, cy: 0 }, capTop: SVGGElement | null = null;
  let capP = 0, capV = 0, capTo = 0, capRaf = 0, capT = 0;
  const capAt = (p: number) => {
    if (!capTop) return;
    const s2 = 1 - 0.045 * p;
    capTop.setAttribute('transform', \`translate(\${n1(cap.cx - 1.4 * p)} \${n1(cap.cy)}) scale(\${s2.toFixed(4)}) translate(\${n1(-cap.cx)} \${n1(-cap.cy)})\`);
  };
  const drawCart = (W: number) => {
    const { RAIL } = measures(W), U = keyU = kbdU(W), kw = 2 * U, kh = U, bw = RAIL + 6, bh = Math.round(U * 1.3), g = Math.round(Math.max(18, U * 0.42)), d = 3.2;
    const p = 9, Wt = Math.round(p + kw + 8 + g + bw), Ht = bh + 2 * 7, bx = Wt - RAIL / 2 - bw / 2 - 1, by = 7, kx = p, ky = by + (bh - kh) / 2 - U * 0.1;
    cartH = Ht;
    cartSvg.setAttribute('viewBox', \`0 0 \${Wt} \${Ht}\`); cartSvg.setAttribute('width', String(Wt)); cartSvg.setAttribute('height', String(Ht));
    cartSvg.style.marginRight = \`\${-(RAIL / 2 - bw / 2 + 1)}px\`;
    const rr = (x: number, y: number, w: number, h: number, r: number, cls: string) => \`<rect class="\${cls}" x="\${n1(x)}" y="\${n1(y)}" width="\${n1(w)}" height="\${n1(h)}" rx="\${n1(r)}"/>\`;
    // a part with its depth: its foot drawn first, offset away from the eye, its edges down to it, its top over all
    const solid3 = (x: number, y: number, w: number, h: number, r: number, dd: number, cls = 'vk-body') => rr(x - dd, y + dd * 0.5, w, h, r, cls) + \`<path class="vk-edge" d="M\${n1(x + r * 0.3)} \${n1(y + r * 0.3)}l\${n1(-dd)} \${n1(dd * 0.5)}M\${n1(x + r * 0.3)} \${n1(y + h - r * 0.3)}l\${n1(-dd)} \${n1(dd * 0.5)}M\${n1(x + w - r * 0.3)} \${n1(y + h - r * 0.3)}l\${n1(-dd)} \${n1(dd * 0.5)}"/>\` + rr(x, y, w, h, r, cls);
    let o = '';
    // the bracket: the web (its hole), the brace along its lower edge, the arm along its top, all welded to the block
    const ax0 = kx + kw + 2, ay = ky + kh * 0.28, ah = Math.max(7, U * 0.16), cyb = by + bh - 7;
    const web = \`M\${n1(ax0)} \${n1(ay + ah)}L\${n1(bx + 1)} \${n1(ay + ah)}L\${n1(bx + 1)} \${n1(cyb)}Z\`;
    o += \`<path class="vk-body" transform="translate(\${-d} \${d * 0.5})" d="\${web}"/><path class="vk-edge" d="M\${n1(ax0)} \${n1(ay + ah)}l\${-d} \${d * 0.5}M\${n1(bx + 1)} \${n1(cyb)}l\${-d} \${d * 0.5}"/><path class="vk-body" d="\${web}"/>\`;
    { const cx = (ax0 + 2 * bx) / 3 + 2, cy = (2 * (ay + ah) + cyb) / 3 + 1, rh = Math.min(bx - ax0, cyb - ay - ah) * 0.16; if (rh > 0.4) o += \`<circle class="vk-hole" cx="\${n1(cx)}" cy="\${n1(cy)}" r="\${n1(rh)}"/><circle class="vk-fine" cx="\${n1(cx)}" cy="\${n1(cy)}" r="\${n1(rh * 0.78)}"/>\`; }
    { const t = 3.4, dx = bx + 1 - ax0, dy = cyb - (ay + ah), l = Math.hypot(dx, dy), nx = (-dy / l) * t, ny = (dx / l) * t; o += \`<path class="vk-body" d="M\${n1(ax0)} \${n1(ay + ah)}L\${n1(bx + 1)} \${n1(cyb)}l\${n1(nx)} \${n1(ny)}L\${n1(ax0 + nx)} \${n1(ay + ah + ny)}Z"/>\`; }
    o += solid3(ax0 - 4, ay, bx + 3 - ax0, ah, 1.5, d);
    for (const xx of [ax0 + 5, bx - 5]) o += \`<circle class="vk-fine" cx="\${n1(xx)}" cy="\${n1(ay + ah / 2)}" r="1.4"/>\`;
    // the block on the rail: its body, its two end seals, its four bolts, its grease nipple at its foot
    o += solid3(bx, by, bw, bh, 3, d + 1);
    o += \`<path class="vk-fine" d="M\${n1(bx + 1.5)} \${n1(by + 6)}H\${n1(bx + bw - 1.5)}M\${n1(bx + 1.5)} \${n1(by + 9)}H\${n1(bx + bw - 1.5)}M\${n1(bx + 1.5)} \${n1(by + bh - 6)}H\${n1(bx + bw - 1.5)}M\${n1(bx + 1.5)} \${n1(by + bh - 9)}H\${n1(bx + bw - 1.5)}"/>\`;
    for (const yy of [by + bh * 0.3, by + bh * 0.7]) for (const xx of [bx + bw * 0.27, bx + bw * 0.73]) o += \`<circle class="vk-body" cx="\${n1(xx)}" cy="\${n1(yy)}" r="3.1"/><path class="vk-fine" d="M\${[0, 1, 2, 3, 4, 5].map((i) => \`\${n1(xx + Math.cos(i * Math.PI / 3) * 1.4)} \${n1(yy + Math.sin(i * Math.PI / 3) * 1.4)}\`).join('L')}Z"/>\`;
    o += \`<circle class="vk-body" cx="\${n1(bx + bw / 2)}" cy="\${n1(by + bh + 1.8)}" r="2.2"/><circle class="vk-fine" cx="\${n1(bx + bw / 2)}" cy="\${n1(by + bh + 1.8)}" r="0.8"/>\`;
    o += \`<text class="vk-tiny" x="\${n1(bx + bw / 2)}" y="\${n1(by + bh / 2 + 1.6)}" text-anchor="middle">LM15</text>\`;
    // the plate at the bracket's end, its four screws, the opening the switch is in; in it the key, made as the
    // keyboard's are (its skirt, its top dished and set back more at the foot than at the head, the corners between),
    // black, its legend in the keyboard's own letter
    o += solid3(kx - 5, ky - 5, kw + 10, kh + 10, 2.5, d);
    for (const [xx, yy] of [[kx - 2.6, ky - 2.6], [kx + kw + 2.6, ky - 2.6], [kx - 2.6, ky + kh + 2.6], [kx + kw + 2.6, ky + kh + 2.6]]) o += \`<circle class="vk-fine" cx="\${n1(xx)}" cy="\${n1(yy)}" r="0.9"/>\`;
    o += rr(kx - 1.3, ky - 1.3, kw + 2.6, kh + 2.6, U * 0.1 + 1, 'vk-well');
    const ti = { l: U * 0.1, r: U * 0.1, t: U * 0.06, b: U * 0.17 }, fx0 = kx + ti.l, fy0 = ky + ti.t, fx1 = kx + kw - ti.r, fy1 = ky + kh - ti.b, ic = 1.2;
    cap = { cx: kx + kw / 2, cy: ky + kh / 2 };
    o += \`<g class="vk-cap"><g class="vk-press">\${rr(kx, ky, kw, kh, U * 0.09, 'vk-skirt')}\` +
      \`<path class="vk-crease" d="M\${n1(kx + ic)} \${n1(ky + ic)}L\${n1(fx0)} \${n1(fy0)}M\${n1(kx + kw - ic)} \${n1(ky + ic)}L\${n1(fx1)} \${n1(fy0)}M\${n1(kx + ic)} \${n1(ky + kh - ic)}L\${n1(fx0)} \${n1(fy1)}M\${n1(kx + kw - ic)} \${n1(ky + kh - ic)}L\${n1(fx1)} \${n1(fy1)}"/>\` +
      rr(fx0, fy0, fx1 - fx0, fy1 - fy0, U * 0.07, 'vk-face') +
      \`<path class="vk-leg" d="M\${n1((fx0 + fx1) / 2 - U * 0.3)} \${n1(fy0 + (fy1 - fy0) * 0.36)}h\${n1(U * 0.6)}M\${n1((fx0 + fx1) / 2 - U * 0.3)} \${n1(fy0 + (fy1 - fy0) * 0.36)}l\${n1(U * 0.1)} \${n1(-U * 0.07)}M\${n1((fx0 + fx1) / 2 - U * 0.3)} \${n1(fy0 + (fy1 - fy0) * 0.36)}l\${n1(U * 0.1)} \${n1(U * 0.07)}"/>\` +
      \`<text class="vk-word" x="\${n1((fx0 + fx1) / 2)}" y="\${n1(fy0 + (fy1 - fy0) * 0.8)}" text-anchor="middle" style="font-size:\${n1(Math.max(7.5, U * 0.2))}px">BACK</text></g>\` +
      rr(kx - 6.5, ky - 6.5, kw + 13, kh + 13, 3, 'vk-focus') + \`</g>\`;
    cartSvg.innerHTML = o;
    capTop = cartSvg.querySelector<SVGGElement>('.vk-press');
    capAt(capP);
    // ── under the block, the run key (Braz, 2026-11-29: "faz tipo um suporte meio máquina de escrever com um botão
    //    apontando para baixo, em baixo esse botão gira 180 graus para voltar ao topo"): a typewriter's key on its
    //    lever, the lever on a pin in a clevis bolted under the block; round, a chrome ring round a black top, its
    //    arrow in white, down; at the panel's foot the arrow turns about, up (CSS, data-up). Its own button, drawn on
    //    the carriage's lines (same width, same edge), only the key itself in reach.
    const R = Math.max(9, U * 0.42), Kx = kx + kw * 0.7, Ky = ky + kh + 12 + R, Pv = { x: bx + bw * 0.27, y: by + bh + 5 }, Hr = Ky + R + 9;
    const lx = Kx - Pv.x, ly = Ky - Pv.y, ll = Math.hypot(lx, ly) || 1, nx = (-ly / ll) * 1.9, ny = (lx / ll) * 1.9;
    const bar = (ox: number, oy2: number) => \`M\${n1(Pv.x + nx + ox)} \${n1(Pv.y + ny + oy2)}L\${n1(Kx + nx + ox)} \${n1(Ky + ny + oy2)}L\${n1(Kx - nx + ox)} \${n1(Ky - ny + oy2)}L\${n1(Pv.x - nx + ox)} \${n1(Pv.y - ny + oy2)}Z\`;
    let r2 = solid3(Pv.x - 4.5, by + bh - 1, 9, 9.5, 1.8, d);
    r2 += \`<path class="vk-body" d="\${bar(-d, d * 0.5)}"/><path class="vk-body" d="\${bar(0, 0)}"/>\`;
    r2 += \`<circle class="vk-body" cx="\${n1(Pv.x)}" cy="\${n1(Pv.y)}" r="2.3"/><circle class="vk-fine" cx="\${n1(Pv.x)}" cy="\${n1(Pv.y)}" r="0.9"/>\`;
    r2 += \`<g class="vr-press"><circle class="vk-body" cx="\${n1(Kx - d)}" cy="\${n1(Ky + d * 0.5)}" r="\${n1(R)}"/><circle class="vk-body" cx="\${n1(Kx)}" cy="\${n1(Ky)}" r="\${n1(R)}"/>\` +
      \`<circle class="vk-fine" cx="\${n1(Kx)}" cy="\${n1(Ky)}" r="\${n1(R - 1.5)}"/><circle class="vk-top" cx="\${n1(Kx)}" cy="\${n1(Ky)}" r="\${n1(R - 2.6)}"/>\` +
      \`<g class="vr-arrow" style="transform-origin:\${n1(Kx)}px \${n1(Ky)}px"><path class="vk-leg" d="M\${n1(Kx)} \${n1(Ky - R * 0.42)}V\${n1(Ky + R * 0.38)}M\${n1(Kx - R * 0.27)} \${n1(Ky + R * 0.1)}L\${n1(Kx)} \${n1(Ky + R * 0.38)}L\${n1(Kx + R * 0.27)} \${n1(Ky + R * 0.1)}"/></g></g>\` +
      \`<circle class="vr-hit" cx="\${n1(Kx)}" cy="\${n1(Ky)}" r="\${n1(R + (coarse ? 12 : 5))}"/><circle class="vk-focus" cx="\${n1(Kx)}" cy="\${n1(Ky)}" r="\${n1(R + 4)}"/>\`;
    runSvg.setAttribute('viewBox', \`0 0 \${Wt} \${n1(Hr)}\`); runSvg.setAttribute('width', String(Wt)); runSvg.setAttribute('height', String(n1(Hr)));
    runSvg.style.marginRight = cartSvg.style.marginRight;
    runSvg.innerHTML = r2;
    rk = { cx: Kx, cy: Ky }; rkTop = runSvg.querySelector<SVGGElement>('.vr-press'); rkAt(rkP);
    cartTop = -1;
  };
  // ── the key's travel: pressed, it goes down fast and stops hard on its switch's floor; let go, its spring brings it
  //    back up, past where it rests by a hair, and settles. Each end of the stroke clicks, as a mechanical switch does
  //    (a short burst of noise in the switch's band and the cap's own knock under it, made on the spot: no file)
  const capRun = (t: number) => {
    const dt = Math.min(0.032, capT ? (t - capT) / 1000 : 0.016);
    capT = t;
    const k = capTo ? 9000 : 2600, c = 2 * Math.sqrt(k) * (capTo ? 0.95 : 0.38);
    capV += (k * (capTo - capP) - c * capV) * dt; capP += capV * dt;
    if (capP >= 1) { capP = 1; capV = Math.min(0, capV); }
    if (capP < -0.14) { capP = -0.14; capV = Math.max(0, capV); }
    capAt(capP);
    if (Math.abs(capTo - capP) < 0.004 && Math.abs(capV) < 0.05) { capP = capTo; capAt(capP); capRaf = 0; capT = 0; return; }
    capRaf = requestAnimationFrame(capRun);
  };
  let audio: AudioContext | null = null, noise: AudioBuffer | null = null;
  const click = (down: boolean) => {
    try {
      audio ??= new AudioContext();
      const a = audio, t0 = a.currentTime + 0.002;
      if (a.state === 'suspended') void a.resume();
      if (!noise) { noise = a.createBuffer(1, Math.round(a.sampleRate * 0.08), a.sampleRate); const ch = noise.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
      const out = a.createGain(); out.gain.value = down ? 0.55 : 0.32; out.connect(a.destination);
      // the switch: its contact and its housing, a bright tick
      const n = a.createBufferSource(); n.buffer = noise;
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = down ? 3400 : 4600; bp.Q.value = 1.1;
      const ng = a.createGain(); ng.gain.setValueAtTime(0, t0); ng.gain.linearRampToValueAtTime(down ? 0.9 : 0.6, t0 + 0.0015); ng.gain.exponentialRampToValueAtTime(0.001, t0 + (down ? 0.026 : 0.018));
      n.connect(bp).connect(ng).connect(out); n.start(t0); n.stop(t0 + 0.05);
      // the cap: its knock as it stops, lower going down (it hits the floor) than coming back (it hits the stem's top)
      const os = a.createOscillator(); os.type = 'sine';
      os.frequency.setValueAtTime(down ? 240 : 420, t0); os.frequency.exponentialRampToValueAtTime(down ? 110 : 260, t0 + 0.04);
      const og = a.createGain(); og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(down ? 0.7 : 0.3, t0 + 0.002); og.gain.exponentialRampToValueAtTime(0.001, t0 + (down ? 0.07 : 0.04));
      os.connect(og).connect(out); os.start(t0); os.stop(t0 + 0.09);
    } catch { /* no sound where there is no audio */ }
  };
  const pressKey = (down: boolean) => {
    if ((capTo === 1) === down) return;
    capTo = down ? 1 : 0;
    click(down);
    if (!capRaf) { capT = 0; capRaf = requestAnimationFrame(capRun); }
  };
  /** (kept for what calls it: the carriage no longer runs, so it has no range) */
  const cartRange = () => { cartLim = scroller.clientHeight - 10; };
  // The carriage stands still at the top of the window, as a bar does, and the panel and its rail run under it (Braz,
  // 2026-11-29: "o botão de back, ao invés de ficar scrolando e carregando, acho que era melhor deixar ele travado no
  // topo como uma navbar que fica fixo descendo junto, entende? assim ele não fica tentando prever o tamanho do site").
  // Until then it ran down the rail as far down the panel as the window was, the panel's length counted as it grew, and
  // its shoe dragged ran the panel: both went.
  const CART_TOP = 10;
  const placeCart = (_y: number) => { if (cartTop !== CART_TOP) { cartTop = CART_TOP; cart.style.transform = runBtn.style.transform = \`translateY(\${CART_TOP}px)\`; } };
  cart.addEventListener('pointerdown', (e) => { e.stopPropagation(); cartDrag = { y0: e.clientY, t0: cartTop, moved: false }; cart.setPointerCapture(e.pointerId); pressKey(true); });
  cart.addEventListener('pointermove', (e) => { e.stopPropagation(); if (cartDrag && Math.abs(e.clientY - cartDrag.y0) > 12) cartDrag.moved = true; });
  cart.addEventListener('pointerup', (e) => { e.stopPropagation(); if (cartDrag?.moved) cartSkip = true; cartDrag = null; pressKey(false); });
  cart.addEventListener('pointercancel', () => { cartDrag = null; pressKey(false); });
  cart.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pressKey(true); });
  cart.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') pressKey(false); });
  cart.addEventListener('click', (e) => { e.stopPropagation(); if (cartSkip) { cartSkip = false; return; } host.back(); });
  // ── what the parts are built from, a little at a time: one part, or a few cables, then the next while the frame has
  //    time to spare, so that no frame waits for a board to be built; what is built is sealed into the drawing at the
  //    end of each stretch of the panel
  //    (\`then\`: what a stretch's end is waited for by; \`y\`: where a stretch of parts stands, to bring the nearest first)
  //    (\`y1\`: where a stretch ends, with \`y\` the stretch a phone weighs against its reach)
  type Job = { s: Board['solids']; c: Board['cables']; seal: boolean; y?: number; y1?: number; then?: () => void };
  const jobs: Job[] = [];
  const DEVV = !!(import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV;
  let pumping = false, hotRaf = 0, hotSince = 0;
  // A phone (Braz, 2026-11-28: "revise o modo backend para mobile, tá muito ruim, super travado"): nothing is built
  // while the board runs under a finger. The board is moved by the page's own frames, so a part built in one of them
  // is a frame the whole board stands still; and a phone has no idle moments to offer (no requestIdleCallback in
  // Safari), so the building ran on a clock, through the fling. What is not built yet shows as its drawing until the
  // board rests; then the nearest comes first (reorder), in larger bites.
  let movedAt = 0, fingerOn = false, fingerAt = 0;
  // (Since 2026-11-29 a phone's panel runs by the browser, \`nat\`: what is built no longer holds it, so it is built
  // through the scroll again, the nearest first; only a finger just put down is waited for, so the scroll it starts
  // starts at once.)
  const onTheMove = () => coarse && !nat && (fingerOn || performance.now() - movedAt < 450); // (a finger on the glass, or the board not yet at rest half a second)
  // hot while the site's picture fails over the back (main.ts sets the pace); idle where the back shows itself
  let pace: 'hot' | 'rest' | 'idle' = host.turn && !reduced ? 'hot' : 'idle';
  const HOT_MS = 16; // a frame's worth of building, every frame, while the failing picture hides an uneven frame
  /** One step of what is to be built: a part, two cables, or a stretch's seal (true: the heaviest step, the turn's last). */
  // (for the probes: what each kind of step has cost, its count, its time, its longest)
  const cost: Record<string, [number, number, number]> = {};
  const costed = <T>(k: string, f: () => T): T => { if (!DEVV) return f(); const t = performance.now(), v = f(), d = performance.now() - t, c = (cost[k] ??= [0, 0, 0]); c[0]++; c[1] += d; c[2] = Math.max(c[2], d); return v; };
  // (what has been built since the last seal, in ms of building: a seal joins it all at once, at a cost that goes with
  // how much there is, so it is sealed before that grows heavy, whoever builds: a stretch of the rack's water and its
  // busbars sealed in one took 55 ms, 236 at a quarter of the speed; sealOver())
  let unsealed = 0;
  const step = (S: NonNullable<typeof solids>): boolean => {
    const j = jobs[0];
    if (j.s.length) { const q = j.s.splice(0, 1), t = performance.now(); costed(\`part:\${q[0].k}\`, () => S.build(q)); unsealed += performance.now() - t; return false; }
    if (j.c.length) { const q = j.c.splice(0, 2), t = performance.now(); costed(q.some((c) => c.kind === 'glass' || c.kind === 'hose' || c.kind === 'pipe') ? 'cables:wet' : 'cables', () => S.layCables(q)); unsealed += performance.now() - t; return false; }
    jobs.shift();
    if (j.seal) { costed('seal', () => S.seal()); unsealed = 0; }
    j.then?.();
    return j.seal;
  };
  /** Sealed now if what is built unsealed has grown past \`most\` ms of building (true: the frame's building ends). */
  const sealOver = (S: NonNullable<typeof solids>, most: number) => { if (unsealed < most) return false; costed('seal', () => S.seal()); unsealed = 0; return true; };
  const SEAL_MS = coarse ? 30 : 40;
  if (DEVV) Object.assign(window, { __vsCost: (reset?: boolean) => { const out = Object.entries(cost).map(([k, [n, t, m]]) => [k, n, Math.round(t), Math.round(m * 10) / 10] as [string, number, number, number]).sort((a, b) => b[2] - a[2]); if (reset) for (const k of Object.keys(cost)) delete cost[k]; return out; } });
  const pumpHot = () => {
    hotRaf = 0;
    const S = solids;
    if (!S || left) { jobs.length = 0; return; }
    if (pace !== 'hot') return;
    // (never hot for long: whoever set it and went away leaves the back to its idle moments)
    if (performance.now() - hotSince > 6000) { pace = 'idle'; schedule(); return; }
    const t0 = performance.now();
    while (jobs.length && performance.now() - t0 < (coarse ? 22 : HOT_MS)) if (step(S) || sealOver(S, SEAL_MS)) break;
    // (a phone builds four or five times slower, and the failing picture's own frames took more than half of each
    // frame there: its building runs on a clock under the picture, most of the time its, the picture failing less often)
    if (jobs.length) hotRaf = coarse ? window.setTimeout(pumpHot, 0) : requestAnimationFrame(pumpHot);
  };
  const ric = (window as Window & { requestIdleCallback?: (f: (d: IdleDeadline) => void, o?: { timeout: number }) => number }).requestIdleCallback;
  // ── A phone holds what stands near the reader, and no more (2026-11-29). Its panel is sixty windows long, and all of
  //    it built weighed 1.2 GB (the boards' vertices 874 MB, the cables 133, the pictures on parts 160): a phone's
  //    browser kills a page long before that and loads it again, from its first screen ("do nada volta pra tela").
  //    So there only what is within reach of the window is built: a window behind the way it is going, two and a half
  //    ahead; the rest waits in the queue. And when what has been built on the way weighs more than HOLD_MB, the
  //    scene is let go and what is within reach laid again (rewind), behind a picture of the canvas as it stood.
  const REACH_BACK = 1, REACH_AHEAD = 2.5, HOLD_MB = 190;
  let goingUp = false, rewinds = 0, weighedAt = 0, rewoundAt = -1e9, stillCv: HTMLCanvasElement | null = null, stillAt = 0, solidMod: typeof import('./versosolid') | null = null;
  // Where a fling will leave the reader: a phone's scroll runs out over about half a second of the speed it has (iOS:
  // 0.998 of it kept each millisecond). While the panel runs fast, what is built is what stands where it will come to
  // rest, not what it flies past: flown past, a board's parts were built to be thrown away a screen later, and what
  // was thrown away is what a phone's browser kills the page for.
  const LAND_S = 0.5, FAST = 1400;
  let vel = 0, velAt = 0, velY = scroller.scrollTop;
  const speedNow = () => (performance.now() - velAt > 140 ? 0 : vel);
  const landing = () => { const v = speedNow(); return Math.abs(v) < FAST ? scrollAt : Math.max(0, Math.min(B.H - viewH, scrollAt + v * LAND_S)); };
  const reachOf = (): [number, number] => { const at = landing(); return goingUp ? [at - viewH * REACH_AHEAD, at + viewH * (1 + REACH_BACK)] : [at - viewH * REACH_BACK, at + viewH * (1 + REACH_AHEAD)]; };
  /** The next of what is to be built that stands within reach (its place in the queue), parts before cables: -1, none. */
  const pickNear = (): number => {
    const [r0, r1] = reachOf();
    let cab = -1;
    for (let i = 0; i < jobs.length; i++) {
      const j = jobs[i];
      if (j.then && !j.s.length && !j.c.length) return cab >= 0 ? cab : i; // (what waits for a stretch's end, in its turn)
      if (j.y === undefined) { if (cab < 0) cab = i; continue; }
      if ((j.y1 ?? j.y) < r0 - 60 || j.y > r1) continue;
      if (j.s.length || !j.c.length) return i;
      if (cab < 0) cab = i;
    }
    return cab;
  };
  /** How much within reach is still to be built (for the probes, and to know when a rewind has laid what is near). */
  const nearLeft = (): number => { const [r0, r1] = reachOf(); let n = 0; for (const j of jobs) { if (j.y === undefined || (j.y1 ?? j.y) < r0 - 60 || j.y > r1) continue; n += j.s.length + j.c.length; } return n; };
  // (its pixels given back at once: a canvas taken off the page keeps them until the collector comes)
  const dropStill = () => { if (stillCv) { stillCv.remove(); stillCv.width = 0; stillCv.height = 0; stillCv = null; solids?.hold(false); } };
  /** The scene let go, what is within reach laid again from the queue: the canvas's last picture stands in its place,
   *  where it stood, until what is near is built (or three seconds have passed). What the reader left as it was on the
   *  boards is put back by the machine as the parts come to stand (versomachine.ts, restore). */
  const rewind = () => {
    const m = solidMod, S = solids;
    if (!m || !S || runner || left || stillCv || drag || finger || penHeld) return;
    const pic = S.still();
    if (pic) { stillCv = pic; stillAt = performance.now(); world.appendChild(pic); }
    S.dispose();
    jobs.length = 0; unsealed = 0;
    solids = m.laySolids({ canvas: solidCanvas, scroller, solids: [], cables: [], pad: nat ? 0.5 : 0 });
    if (!solids) { dropStill(); return; }
    if (pic) solids.hold(true);
    queue(B.solids, B.cables, scrollAt);
    orderedAt = rewoundAt = scrollAt;
    rewinds++;
  };
  if (DEVV) Object.assign(window, { __vsNear: () => nearLeft(), __vsWeight: () => Math.round(solids?.weight() ?? 0), __vsRewinds: () => rewinds, __vsRewind: () => rewind() });
  const pump = (d?: IdleDeadline) => {
    pumping = false;
    const S = solids;
    if (!S || left) { jobs.length = 0; return; }
    if (pace !== 'idle') { schedule(); return; }
    if (onTheMove()) { pumping = true; setTimeout(() => pump(), 120); return; }
    if (nat) {
      // (a finger just down: nothing for a moment, so the scroll it starts is not kept waiting)
      if (fingerOn && performance.now() - fingerAt < 140) { pumping = true; setTimeout(() => pump(), 30); return; }
      const t0 = performance.now();
      let any = false;
      while (performance.now() - t0 < 9) {
        const i = pickNear();
        if (i < 0) break;
        if (i > 0) jobs.unshift(...jobs.splice(i, 1));
        any = true;
        if (step(S) || sealOver(S, SEAL_MS)) break;
      }
      // (the picture standing in for the scene goes once what is near stands again)
      if (stillCv && (nearLeft() === 0 || performance.now() - stillAt > 3000)) { if (unsealed) { S.seal(); unsealed = 0; } dropStill(); }
      // (weighed twice a second: past what a phone holds, the scene is let go and what is near laid again; never twice
      // in one place: where what is within reach alone weighs more than that, it is held)
      const now = performance.now();
      if (!stillCv && now - weighedAt > 500 && Math.abs(speedNow()) < FAST) { weighedAt = now; if (Math.abs(scrollAt - rewoundAt) > viewH * 2 && S.weight() > HOLD_MB) rewind(); }
      if (jobs.length) { pumping = true; setTimeout(() => pump(), any ? 6 : 180); }
      return;
    }
    // (as much as the frame leaves; when the browser had none to give for a long while, one step only; a phone at rest
    // gives half a frame at a time)
    const t0 = performance.now(), budget = d && !d.didTimeout ? Math.min(12, Math.max(1, d.timeRemaining() - 1.5)) : coarse ? 7 : 3;
    while (jobs.length && performance.now() - t0 < budget) if (step(S) || sealOver(S, SEAL_MS)) break;
    if (jobs.length) schedule();
  };
  const schedule = () => {
    if (pace === 'rest') return;
    if (pace === 'hot') { if (!hotRaf) { if (!hotSince) hotSince = performance.now(); hotRaf = coarse ? window.setTimeout(pumpHot, 0) : requestAnimationFrame(pumpHot); } return; }
    if (pumping) return; pumping = true; if (nat) setTimeout(() => pump(), 6); else if (ric) ric(pump, { timeout: 1500 }); else setTimeout(() => pump(), 20);
  };
  const setPace = (p: 'hot' | 'rest' | 'idle') => { if (p === pace) return; pace = p; hotSince = p === 'hot' ? performance.now() : 0; if (jobs.length) schedule(); };
  /** Where the reader has gone far from what is being built, the stretches of parts nearest the window come first
   *  (the cables keep their place after the parts they rest on). */
  let orderedAt = -1;
  const reorder = (at: number, VH: number) => {
    if (jobs.length < 3 || Math.abs(at - orderedAt) < VH * 1.5 || jobs.some((j) => j.then)) return;
    orderedAt = at;
    const mid = at + VH / 2, head = jobs.splice(0, 1); // (the stretch in hand is finished first)
    const parts = jobs.filter((j) => j.y !== undefined), others = jobs.filter((j) => j.y === undefined);
    parts.sort((a, b) => Math.abs(a.y! - mid) - Math.abs(b.y! - mid));
    jobs.length = 0; jobs.push(...head, ...parts, ...others);
  };
  /** A stretch of the panel's parts and cables to build, in order of where they stand, sealed every 300 px. */
  // (a piece of a long part, a spine's posts or the water's brackets three at a time, stands where its first one
  // does: all a board's pieces stood at the board's head, so the first screens waited for the whole spine, 58 steps of
  // posts and 86 of brackets, most of them screens away)
  const pieceY = new WeakMap<object, number>();
  const yOf = (q: object): number => { const py = pieceY.get(q); if (py !== undefined) return py; const o2 = q as { r?: { y: number } | number; c?: Pt; pts?: Pt[]; a?: Pt; y?: number; y0?: number; poly?: Pt[] }; return typeof o2.r === 'object' ? o2.r.y : o2.c ? o2.c.y : o2.pts?.length ? o2.pts[0].y : o2.a ? o2.a.y : typeof o2.y === 'number' ? o2.y : typeof o2.y0 === 'number' ? o2.y0 : o2.poly?.length ? o2.poly[0].y : 0; };
  /** Where a part ends down the panel: a board's foot, the far end of a spine, a pipe, a rail or a duct, a tall part's
   *  bottom (a piece of a long part stands where it is put). A phone builds what is within reach of the window, and a
   *  part that starts above it and runs down into it is within reach too: until 2026-11-29 a board's spine and its
   *  water stood at nought (no place of their own was found for them), so every board's were built with the first
   *  screen, and after a scene was let go and laid again (rewind) none came back, nor the board's own walls. */
  const yEnd = (q: object): number => {
    if (pieceY.has(q)) return yOf(q);
    const o2 = q as { r?: { y: number; h?: number } | number; y1?: number; y1b?: number; poly?: Pt[]; pts?: Pt[] };
    if (typeof o2.r === 'object') return o2.r.y + (o2.r.h ?? 0);
    if (typeof o2.y1 === 'number') return Math.max(o2.y1, o2.y1b ?? o2.y1);
    if (o2.poly?.length) { let m = -Infinity; for (const p of o2.poly) if (p.y > m) m = p.y; return m; }
    if (o2.pts?.length) { let m = -Infinity; for (const p of o2.pts) if (p.y > m) m = p.y; return m; }
    return yOf(q);
  };
  const yMax = (q: Board['cables'][number]) => Math.max(q.a.y, q.b.y, ...(q.via ?? []).map((v) => v.y));
  const spanOfC = (c: Board['cables'][number]): [number, number] => [Math.min(c.a.y, c.b.y, ...(c.via ?? []).map((v) => v.y)), yMax(c)];
  /** A list of parts with the long ones in their pieces (a part already a piece stays as it is). */
  const pieces = (list: Board['solids']): Board['solids'] => {
    // (the spine down a board is a long part: its bars, then its insulators three at a time, each a step of its own)
    return list.flatMap((q): Board['solids'] => {
      // (the water, measured the heaviest steps after the spine, 2026-11-29: a radiator 88 ms at a phone's pace, the rack's
      // pipes 39: each in pieces now, the pipes first, their brackets three at a time, the sight glasses and their
      // bubbles last; a radiator's core, its fins a quarter at a time, each fan, its ports)
      if (q.k === 'rackwater' && !q.only) {
        const out: Board['solids'] = [{ ...q, only: 'pipes' }];
        for (let i = 0; i < q.brackets.length; i += 3) { const pc = { ...q, only: 'brackets' as const, brackets: q.brackets.slice(i, i + 3) }; pieceY.set(pc, q.brackets[i]); out.push(pc); }
        if (q.glass > 0) { const pc = { ...q, only: 'glass' as const }; pieceY.set(pc, q.glass); out.push(pc); }
        return out;
      }
      if (q.k === 'rad' && !q.only) {
        const out: Board['solids'] = [{ ...q, only: 'core' }];
        for (let i = 0; i < 4; i++) out.push({ ...q, only: 'fins', f0: i / 4, f1: (i + 1) / 4 });
        for (let i = 0; i < q.n; i++) out.push({ ...q, only: 'fan', fi: i });
        out.push({ ...q, only: 'ports' });
        return out;
      }
      if (q.k !== 'busbar' || q.only || q.posts.length <= 3) return [q];
      const out: Board['solids'] = [{ ...q, only: 'bars' }];
      for (let i = 0; i < q.posts.length; i += 3) { const pc = { ...q, only: 'posts' as const, posts: q.posts.slice(i, i + 3) }; pieceY.set(pc, q.posts[i]); out.push(pc); }
      return out;
    });
  };
  const queue = (list: Board['solids'], cables: Board['cables'], from = 0, then?: () => void) => {
    const split = pieces(list);
    // (from where the panel opened: what stands under it first, in order, then what stands over it, nearest first)
    const ss = split.sort((a, b) => yOf(a) - yOf(b)), cs = [...cables].sort((a, b) => Math.abs(yMax(a) - from) - Math.abs(yMax(b) - from));
    for (const run of [ss.filter((q) => yOf(q) >= from), ss.filter((q) => yOf(q) < from).reverse()]) {
      for (let i = 0; i < run.length;) {
        // (a part that runs down the panel for more than a window's worth is a step of its own, with the stretch it runs
        // over; the rest go some 300 px of the panel at a time, each lot with the stretch its parts cover)
        const y0 = yOf(run[i]);
        if (yEnd(run[i]) - y0 > 600) { jobs.push({ s: [run[i]], c: [], seal: true, y: y0, y1: yEnd(run[i]) }); i++; continue; }
        const part: Board['solids'] = [];
        let ya = y0, yb = y0;
        while (i < run.length && Math.abs(yOf(run[i]) - y0) < 300 && yEnd(run[i]) - yOf(run[i]) <= 600) { const yy = yOf(run[i]); ya = Math.min(ya, yy); yb = Math.max(yb, yEnd(run[i])); part.push(run[i++]); }
        if (part.length) jobs.push({ s: part, c: [], seal: true, y: ya, y1: yb });
      }
    }
    // (a cable once everything it may rest on stands; on a phone, sorted by where it runs and in smaller lots, each
    // with the stretch it runs over, so that a lot is laid when its own stretch comes within reach)
    if (nat) cs.sort((a, b) => spanOfC(a)[0] - spanOfC(b)[0]);
    for (let i = 0; i < cs.length;) { const n = nat ? 6 : 12, part = cs.slice(i, i + n); i += n; const j: Job = { s: [], c: part, seal: true }; if (nat) { j.y = Math.min(...part.map((c) => spanOfC(c)[0])); j.y1 = Math.max(...part.map((c) => spanOfC(c)[1])); } jobs.push(j); }
    if (then) jobs.push({ s: [], c: [], seal: false, then });
    schedule();
  };
  // the boards past the chapters, laid in a worker of their own as soon as the back is drawn, kept until they are wanted
  let worker: Worker | null = null, wKey = 0, H0 = 0;
  const ahead = new Map<number, Ex | null>();
  const layAhead = (W: number) => {
    worker?.terminate(); worker = null; ahead.clear(); wKey++;
    try {
      const wk = new Worker(new URL('./versoworker.ts', import.meta.url), { type: 'module' }), key = wKey;
      wk.onmessage = (e: MessageEvent<{ key: number; n: number; H0: number; ex: Ex | null }>) => {
        // (only what was laid for this panel, from the same foot)
        if (e.data.key !== key || Math.abs(e.data.H0 - H0) > 0.01) { if (e.data.key === key) { wk.terminate(); worker = null; } return; }
        // (one laid already, where the panel opened at a board past it, is not kept)
        if (e.data.n < expN) { if (!e.data.ex) { wk.terminate(); if (worker === wk) worker = null; } return; }
        ahead.set(e.data.n, e.data.ex);
        if (!e.data.ex) { wk.terminate(); if (worker === wk) worker = null; }
      };
      wk.onerror = () => { wk.terminate(); if (worker === wk) worker = null; };
      wk.postMessage({ W, solid, key });
      worker = wk;
    } catch { worker = null; }
  };
  const draw = () => {
    const W = scroller.clientWidth || innerWidth;
    jobs.length = 0;
    tick('draw');
    const got = aside && aside.W === W && aside.solid === solid && aside.B ? aside : null;
    if (got) aside = null;
    B = got?.B ?? build(W, solid);
    tick(got ? 'board taken' : 'board laid');
    H0 = B.H;
    if (got) {
      // (its worker goes on laying the boards past the chapters, for this panel now)
      worker?.terminate(); worker = null; ahead.clear(); wKey++;
      for (const [n, ex] of got.ex) ahead.set(n, ex);
      const wk = got.wk;
      if (wk) {
        worker = wk;
        wk.onmessage = (e: MessageEvent<{ n?: number; ex?: Ex | null }>) => {
          if (e.data.n === undefined) return;
          if (e.data.n >= expN) ahead.set(e.data.n, e.data.ex ?? null);
          if (!e.data.ex) { wk.terminate(); if (worker === wk) worker = null; }
        };
        wk.onerror = () => { wk.terminate(); if (worker === wk) worker = null; };
      }
    } else layAhead(W);
    drawCart(W); cartRange();
    expN = 0;
    ctls = new Map(B.ctls.map((c) => [c.id, c]));
    world.style.height = \`\${B.H}px\`;
    space.style.height = \`\${Math.max(0, B.H - scroller.clientHeight)}px\`;
    for (const s of [svg, live]) { s.setAttribute('viewBox', \`0 0 \${B.W} \${n1(B.H)}\`); s.setAttribute('width', String(B.W)); s.setAttribute('height', String(n1(B.H))); }
    svg.innerHTML = B.frame;
    for (const sh of sheets) sh.el.remove();
    sheets = [];
    moving.innerHTML = ''; litG.innerHTML = '';
    for (const sh of B.sheets) addSheet(sh);
    wave = moving.querySelector('.vb-wave');
    rotors = [...moving.querySelectorAll<SVGGElement>('.vb-rotor')].map((g) => ({ g, a: Math.random() * 360, id: g.dataset.fan ?? '' }));
    const ledG = moving.querySelector('.vb-leds');
    ledDots = []; ledCols = 0;
    if (ledG) {
      ledCols = Math.floor((B.led.w - 16) / 8);
      for (let c = 0; c < ledCols; c++) for (let r = 0; r < 7; r++) {
        const d = document.createElementNS(NS, 'circle');
        d.setAttribute('cx', String(B.led.x + 12 + c * 8)); d.setAttribute('cy', String(n1(B.led.y + (B.led.h - 48) / 2 + r * 8))); d.setAttribute('r', '2.3');
        ledG.appendChild(d); ledDots.push(d);
      }
    }
    // the windows of source, filled with the lines that make each part of the site
    roms.innerHTML = '';
    pres = B.listings.map((l) => {
      const pre = document.createElement('pre');
      Object.assign(pre.style, { left: \`\${l.r.x}px\`, top: \`\${l.r.y}px\`, width: \`\${l.r.w}px\`, height: \`\${l.r.h}px\` });
      roms.appendChild(pre);
      return { pre, file: l.file, find: l.find, n: l.n, live: true, at: 0, lines: [], id: l.id, cur: 0, stop: 0, top: l.r.y, h: l.r.h };
    });
    fillRoms();
    tick('panel drawn');
    // what can be done here, for whoever reads it without the drawing
    srNav.innerHTML = \`<h2>\${B.chapters.length} boards</h2><ul>\${B.chapters.map((c) => \`<li><button type="button" data-go="ch:\${c.id}">\${c.n} \${c.name}</button></li>\`).join('')}</ul>\` +
      \`<h2>Cases, on the board</h2><ul>\${B.parts.filter((p) => p.act?.k === 'case').map((p) => \`<li><button type="button" data-go="part:\${p.id}">\${cases[p.id as keyof typeof cases]?.name ?? p.name}</button></li>\`).join('')}</ul>\` +
      \`<h2>The way back</h2><ul><li><button type="button" data-go="recto">Turn the sheet back</button></li></ul>\`;
    solids?.dispose(); solids = null;
    if (solid) {
      const Bn = B;
      void import('./versosolid').then((m) => {
        if (!el.isConnected || B !== Bn) return;
        // built in parts, so that the window is never held: the boards of the first screens at once, the others a
        // part at a time once the sheet has been turned, in the moments each frame has to spare (queue())
        // (a cable is laid only once everything it may rest on stands: the parts first, a screen past its far end)
        // (the first screens are where the panel opens: its top, or the board it was opened at)
        const s0 = scroller.scrollTop, cut0 = scroller.clientHeight * 1.3, reach = scroller.clientHeight;
        const first = (q: Board['solids'][number]) => yOf(q) >= s0 - reach && yOf(q) < s0 + cut0 + reach;
        const firstC = (q: Board['cables'][number]) => Math.min(q.a.y, q.b.y, ...(q.via ?? []).map((v) => v.y)) >= s0 - reach && yMax(q) < s0 + cut0;
        tick('solids fetched');
        // Since 2026-11-28 the scene alone is made at once; the first screens' parts are built a step at a time while
        // the site's picture fails over the back (pace 'hot'), and \`ready\` settles when they stand; then the two
        // screens after them (\`more\`), then the rest in the moments the frames spare. Before, the first screens were
        // built in one go, and the window was held some 400 ms while they were.
        solids = m.laySolids({ canvas: solidCanvas, scroller, solids: [], cables: [], pad: nat ? 0.5 : 0 });
        tick('scene made');
        if (solids) {
          const Sx = solids, mine = () => !left && solids === Sx && B === Bn;
          const end1 = s0 + cut0 + reach, end2 = end1 + 2 * scroller.clientHeight;
          const next = (q: Board['solids'][number]) => !first(q) && yOf(q) >= end1 && yOf(q) < end2;
          const nextC = (q: Board['cables'][number]) => !firstC(q) && Math.min(q.a.y, q.b.y, ...(q.via ?? []).map((v) => v.y)) >= s0 - reach && yMax(q) < end2 - reach;
          const all = pieces(B.solids);
          solidMod = m;
          noteOpen(!left && !document.hidden); // (a scene stands: the tab notes that the back is open, flatHere)
          queue(all.filter(first), B.cables.filter(firstC), s0, () => { tick('first screens built'); if (mine()) stood(true); });
          queue(all.filter(next), B.cables.filter(nextC), s0, () => { tick('two more screens built'); moreStood(); });
          queue(all.filter((q) => !first(q) && !next(q)), B.cables.filter((q) => !firstC(q) && !nextC(q)), s0);
          orderedAt = s0;
        }
        // for the probe in development: how true the cables lie
        if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsAudit?: () => unknown }).__vsAudit = () => solids?.audit();
        if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsB?: () => Board }).__vsB = () => B;
        // where the parts cannot stand, the drawing is drawn again as it was
        if (!solids) { solid = false; draw(); }
        if (solids) solids.orbit(orbit.phi, orbit.near);
        else { stood(false); moreStood(); }
      }).catch((e) => { console.error(e); solid = false; draw(); stood(false); moreStood(); });
    } else { stood(false); moreStood(); }
  };
  const fillRoms = () => {
    for (const p of pres) {
      const src = texts[p.file];
      if (!src) { p.pre.textContent = \`// \${p.file}\`; continue; }
      if (!p.lines.length) {
        const all = src.split('\\n'), i = Math.max(0, all.findIndex((l) => l.includes(p.find)));
        p.lines = all.map((l, j) => \`\${String(j + 1).padStart(4, ' ')}  \${l.replace(/\\t/g, '  ')}\`);
        p.at = i; p.cur = i;
      }
      p.pre.textContent = p.lines.slice(p.at, p.at + p.n).join('\\n');
    }
  };
  for (const [f, load] of Object.entries(SOURCES)) void load().then((m) => { texts[f] = m.default; fillRoms(); }).catch(() => {});
  draw();
  // for the probes in development: how many parts in the window do not stand yet (tools/probes/vlag.mjs)
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsLag?: () => number }).__vsLag = () => { const t = scroller.scrollTop, b = t + scroller.clientHeight; let n = 0; for (const j of jobs) for (const q of j.s) { const yy = yOf(q); if (yy >= t - 60 && yy <= b) n++; } return n; };
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsLeft?: () => number }).__vsLeft = () => (nat ? nearLeft() : jobs.reduce((n, j) => n + j.s.length + j.c.length, 0)); // (a phone builds only what is within reach: what is left there)
  // (for the probes: the cables not yet laid that the window shows, all and the water's own: glass, hose, pipe)
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window, { __vsLagC: (wet = false) => { const t = scroller.scrollTop, b = t + scroller.clientHeight; let n = 0; for (const j of jobs) for (const c of j.c) { if (wet && c.kind !== 'glass' && c.kind !== 'hose' && c.kind !== 'pipe') continue; if (Math.min(c.a.y, c.b.y) <= b && Math.max(c.a.y, c.b.y) >= t - 60) n++; } return n; } });
  // for the probes in development: a control worked by its id, drawn in parts or not (and what the boards leave down)
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window as unknown as Record<string, unknown>, { __vsWork: (cid: string) => { const c = ctls.get(cid); return c ? machine.work(c) : 'none'; }, __vsDown: () => machine.down() });

  // ── the panel goes on: past the last chapter, a board for every case, then every study, then hardware for its own
  //    sake, laid while the browser is idle, as the reader comes near the foot
  const idle = (f: () => void) => ((window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback ?? ((g: () => void) => setTimeout(g, 30)))(f, { timeout: 400 });
  const grow = () => {
    // (six windows ahead: a board is built in the moments the frames spare, so it has to start well before the reader
    // comes to it; laid in the worker, it is waited for, unless the reader is nearly at the foot)
    if (expBusy || expN >= 999 || scrollAt + viewH * (nat ? 12 : 6) < B.H) return;
    const pre = ahead.get(expN);
    if (pre === undefined && worker && scrollAt + viewH * 2 < B.H) return;
    expBusy = true;
    const Bn = B;
    idle(() => {
      if (B !== Bn || !el.isConnected) { expBusy = false; return; }
      if (!layNext()) expN = 999;
      expBusy = false;
    });
  };
  /** The next board past the chapters, on the panel (laid ahead in the worker, or here): false when there is none. */
  const layNext = (): boolean => {
    const { RAIL } = measures(B.W), got = ahead.get(expN), ex = got !== undefined ? got : expansion(B.W, solid, expN, B.H - RAIL);
    ahead.delete(expN);
    if (!ex) return false;
    expN++;
    addSheet(ex.sheet);
    // the panel's edge and its slots run down to the new foot
    svg.querySelector('.vb-edge')?.setAttribute('height', String(n1(ex.H - 1)));
    svg.querySelector('.vb-slots')?.setAttribute('height', String(n1(ex.H - 2 * RAIL)));
    B.H = ex.H; B.parts.push(...ex.parts); B.ctls.push(...ex.ctls); B.lights.push(...ex.lights); B.faces.push(...ex.faces); B.solids.push(...ex.solids); B.cables.push(...ex.cables); B.chapters.push(ex.chapter); { const W2 = scroller.clientWidth || innerWidth; if (Math.abs(kbdU(W2) - keyU) > 0.5) { drawCart(W2); placeCart(y); } }
    for (const c of ex.ctls) ctls.set(c.id, c);
    world.style.height = \`\${B.H}px\`;
    space.style.height = \`\${Math.max(0, B.H - scroller.clientHeight)}px\`;
    for (const sv of [svg, live]) { sv.setAttribute('viewBox', \`0 0 \${B.W} \${n1(B.H)}\`); sv.setAttribute('height', String(n1(B.H))); }
    if (solids) queue(ex.solids, ex.cables, scrollAt);
    return true;
  };

  // ── the run (Braz, 2026-11-29: "Clico nele, a página dá um scroll rápido para baixo, aí precisamos ver a técnica de
  //    carregamento para quando chegar lá em baixo tudo esteja loadado, talvez usemos o 'scroll' como enganação para
  //    load, meio em motion blur sabe, de velocidade"). The key under the carriage pressed, the panel runs to its foot
  //    (at the foot, to its top): it gathers speed, and its speed comes over it in ink, the panel cut into thin
  //    columns of paper with the drawing's ink drawn out down them, until nothing of it is seen but speed; under that,
  //    the boards still to come are laid and the stretch it will land on is built first, a frame's room at a time;
  //    then it lands, slowing, the speed leaving it, on parts that all stand. Nothing seen pops in: what is not built
  //    is under the speed. (Never longer than 2.4 s under it, on the slowest machines: then it lands as it is.) And
  //    what the key will run to next is built ahead in the idle moments: the other end, once it has landed; the foot,
  //    its boards laid, as soon as the hand comes near the key.
  type Runner = { dir: 1 | -1; t0: number; tPh: number; phase: 0 | 1 | 2; from: number; to: number; land: number; L: number; ranked: boolean; hold: number; laid: number; nP: number; nC: number };
  let runner: Runner | null = null, runUp = false, lastRun: Record<string, number> | null = null;
  const GO_MS = 300, LAND_MS = 760, HOLD_MIN = 240, HOLD_MAX = 2400;
  const footOf = () => Math.max(0, B.H - viewH);
  /** What the window passes over as it lands and stands on at the end (down: its last screens; up: its first). */
  const landOf = (r: Runner): [number, number] => (r.dir > 0 ? [r.to - r.L - viewH * 0.1, r.to + viewH] : [r.to, r.to + r.L + viewH * 1.1]);
  const spanOf = (c: Board['cables'][number]): [number, number] => [Math.min(c.a.y, c.b.y, ...(c.via ?? []).map((v) => v.y)), yMax(c)];
  /** The parts and cables still to build over a stretch: a part standing in it (or a window above it, a tall one),
   *  a cable crossing it. */
  const pendingIn = (y0: number, y1: number) => {
    let n = 0;
    for (const j of jobs) { for (const q of j.s) { const yy = yOf(q); if (yy >= y0 - viewH * 0.6 && yy <= y1) n++; } for (const c of j.c) { const [a, b] = spanOf(c); if (b >= y0 && a <= y1) n++; } }
    return n;
  };
  /** The stretch it lands on built before anything else: its cables (all of the way each runs) and every part they
   *  and the stretch rest on, in stretches of their own at the head of what is to be built. */
  const rankFor = (y0: number, y1: number) => {
    const cs: Board['cables'] = [];
    for (const j of jobs) for (let i = j.c.length - 1; i >= 0; i--) { const [a, b] = spanOf(j.c[i]); if (b >= y0 && a <= y1) cs.push(...j.c.splice(i, 1)); }
    let a0 = y0, a1 = y1;
    for (const c of cs) { const [a, b] = spanOf(c); a0 = Math.min(a0, a - 60); a1 = Math.max(a1, b + 60); }
    const ps: Board['solids'] = [];
    for (const j of jobs) for (let i = j.s.length - 1; i >= 0; i--) { const yy = yOf(j.s[i]); if (yy >= a0 - viewH * 0.6 && yy <= a1) ps.push(...j.s.splice(i, 1)); }
    ps.sort((p, q) => yOf(p) - yOf(q));
    const front: Job[] = [];
    for (let i = 0; i < ps.length;) { const y0s = yOf(ps[i]), part: Board['solids'] = []; while (i < ps.length && Math.abs(yOf(ps[i]) - y0s) < 300) part.push(ps[i++]); front.push({ s: part, c: [], seal: true, y: y0s }); }
    for (let i = 0; i < cs.length; i += 12) front.push({ s: [], c: cs.slice(i, i + 12), seal: true });
    jobs.unshift(...front);
    return [ps.length, cs.length];
  };
  /** Built in the frame, as much as its room allows (a stretch's seal ends the frame's building); and sealed before
   *  what is built since the last seal grows heavy: the seal joins it all at once, and its cost goes with how much
   *  there is (a stretch of the rack's water and busbars sealed in one went to 55 ms). */
  const runPump = (ms: number, most = ms) => {
    const S = solids; if (!S) return;
    const t0 = performance.now();
    while (jobs.length && performance.now() - t0 < ms) if (step(S) || sealOver(S, most)) break;
  };
  // the speed, drawn: its canvas over the panel, under the carriage
  const sg = streak.getContext('2d');
  let streakOn = false, sw = 0, sh = 0, sdpr = 1, sPaper = '#f3f2ee', sInk = '#0d0d0c';
  const streakSize = () => {
    sdpr = Math.min(2, devicePixelRatio || 1); sw = streak.clientWidth || innerWidth; sh = streak.clientHeight || innerHeight;
    streak.width = Math.round(sw * sdpr); streak.height = Math.round(sh * sdpr);
    const cs = getComputedStyle(el); sPaper = cs.getPropertyValue('--paper').trim() || sPaper; sInk = cs.getPropertyValue('--ink').trim() || sInk;
  };
  /** Speed in ink, \`d\` of the way to covering the panel, at \`v\` px/s: the panel cut into columns three pixels wide,
   *  that share of them paper; down them the drawing's ink drawn out the way it runs, as far as it runs in a few frames.
   *  No grey, no blur, nothing seen through: paper, ink, and the panel itself between. */
  const drawStreak = (d: number, v: number) => {
    if (!sg) return;
    if (d <= 0.002) { if (streakOn) { sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, streak.width, streak.height); streak.style.visibility = ''; streakOn = false; } return; }
    if (!streakOn) { streak.style.visibility = 'visible'; streakOn = true; }
    sg.setTransform(sdpr, 0, 0, sdpr, 0, 0);
    sg.clearRect(0, 0, sw, sh);
    sg.fillStyle = sPaper;
    if (d >= 0.998) sg.fillRect(0, 0, sw, sh);
    else { const cols = new Path2D(); for (let x = 0; x < sw; x += 3) if (Math.random() < d) cols.rect(x, 0, 3, sh); sg.fill(cols); }
    const L = Math.min(sh * 0.7, Math.max(10, v * 0.045)), n = Math.round((sw / 4.5) * Math.min(1, 0.25 + d));
    const ink = new Path2D();
    for (let i = 0; i < n; i++) { const x = Math.floor(Math.random() * sw) + 0.5, y0 = Math.random() * (sh + L) - L, l = L * (0.3 + Math.random() * 0.9); ink.moveTo(x, y0); ink.lineTo(x, y0 + l); }
    sg.strokeStyle = sInk; sg.lineWidth = 1; sg.stroke(ink);
  };
  const setRun = (at: number) => { const v = Math.max(0, Math.min(footOf(), at)); scroller.scrollTop = v; scrollAt = v; y = v; place(); };
  const startRun = () => {
    if (runner || !B || left) return;
    const dir: 1 | -1 = runUp ? -1 : 1;
    if (reduced) {
      // (less motion asked for: there at once, the boards laid)
      if (dir > 0) while (expN < 999 && layNext()) { /* laid */ }
      if (dir > 0) expN = 999;
      scrollTo(dir > 0 ? footOf() : 0); y = scrollAt = scroller.scrollTop; place();
      runUp = dir > 0; syncRunKey();
      return;
    }
    streakSize();
    scroller.style.overflowY = 'hidden';
    setPace('rest');
    const now = performance.now();
    runner = { dir, t0: now, tPh: now, phase: 0, from: scrollAt, to: dir > 0 ? footOf() : 0, land: scrollAt, L: viewH * 1.3, ranked: false, hold: 0, laid: 0, nP: 0, nC: 0 };
  };
  const out3 = (t: number) => 1 - (1 - t) ** 3, sm = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
  const runFrame = (now: number) => {
    const r = runner!, t = now - r.tPh;
    if (r.phase === 0) {
      // gathering speed: the panel seen, the speed coming over it
      const dist = Math.abs(r.to - r.from), dA = Math.min(viewH * 0.9, Math.max(viewH * 0.3, dist * 0.2)), k = Math.min(1, t / GO_MS);
      setRun(r.from + r.dir * dA * k * k * k);
      drawStreak(k ** 1.5, (3 * dA * k * k) / (GO_MS / 1000));
      if (k >= 1) { r.phase = 1; r.tPh = now; }
      return;
    }
    if (r.phase === 1) {
      drawStreak(1, 9000);
      // under the speed: the boards still to come laid, one a frame (down: the foot is where the last one ends)
      if (r.dir > 0 && expN < 999) {
        const f0 = performance.now();
        while (expN < 999 && (ahead.has(expN) || !worker || t > 900) && performance.now() - f0 < (coarse ? 10 : 14)) { if (!costed('lay', layNext)) expN = 999; }
        r.to = footOf();
        if (t < HOLD_MAX) return;
      }
      if (!r.ranked) { r.ranked = true; r.laid = t; r.L = Math.min(viewH, Math.abs(r.to - r.from) * 0.5); r.land = r.to - r.dir * r.L; const [a, b] = landOf(r); [r.nP, r.nC] = rankFor(a, b); setRun(r.land); return; }
      // (nothing of the panel is seen under the speed: a fuller frame's room to build in)
      runPump(coarse ? 14 : 18, coarse ? 10 : 14);
      const [a, b] = landOf(r);
      if ((t >= HOLD_MIN && !pendingIn(a, b)) || t >= HOLD_MAX) { r.phase = 2; r.tPh = now; r.hold = t; }
      return;
    }
    // landing: slowing to the end, the speed leaving the panel; what is left to build, built in the frame's room
    const k = Math.min(1, t / LAND_MS);
    setRun(r.land + (r.to - r.land) * out3(k));
    drawStreak(1 - sm(k / 0.5), (Math.abs(r.to - r.land) * 3 * (1 - k) ** 2) / (LAND_MS / 1000));
    if (k >= 1) endRun(now);
  };
  const endRun = (now: number) => {
    const r = runner!;
    runner = null;
    drawStreak(0, 0);
    scroller.style.overflowY = '';
    setPace('idle'); if (jobs.length) schedule();
    runUp = r.dir > 0; syncRunKey();
    // (the other end next, built ahead: the top from the foot; the foot, its boards laid, from the top; the reader's own
    // scrolling sorts what is to build again only once it has gone a way from here)
    orderedAt = y;
    if (runUp) rankFor(0, viewH * 2.1); else layAll();
    // (for the probes: how long, how long under the speed, what of the window is not built as it lands)
    let parts = 0, cbs = 0;
    for (const j of jobs) { for (const q of j.s) { const yy = yOf(q); if (yy >= y - 60 && yy <= y + viewH) parts++; } for (const c of j.c) { const [a, b] = spanOf(c); if (a <= y + viewH && b >= y - 60) cbs++; } }
    const [ra, rb] = landOf(r);
    lastRun = { ms: Math.round(now - r.t0), hold: Math.round(r.hold), laid: Math.round(r.laid), rankedParts: r.nP, rankedCables: r.nC, parts, cables: cbs, at: Math.round(y), foot: Math.round(footOf()), dir: r.dir, ra: Math.round(ra), rb: Math.round(rb) };
  };
  /** The key's arrow: up at the foot (the panel all laid, the window in its last screens), else down. */
  const syncRunKey = () => { runBtn.toggleAttribute('data-up', runUp); runBtn.setAttribute('aria-label', runUp ? 'Run up to the top of the back' : 'Run down to the foot of the back'); };
  // the key's travel, as the Back key's: down fast onto its floor, back up on its spring, a click each end
  const rkRun = (t: number) => {
    const dt = Math.min(0.032, rkT ? (t - rkT) / 1000 : 0.016);
    rkT = t;
    const k = rkTo ? 9000 : 2600, c = 2 * Math.sqrt(k) * (rkTo ? 0.95 : 0.38);
    rkV += (k * (rkTo - rkP) - c * rkV) * dt; rkP += rkV * dt;
    if (rkP >= 1) { rkP = 1; rkV = Math.min(0, rkV); }
    if (rkP < -0.14) { rkP = -0.14; rkV = Math.max(0, rkV); }
    rkAt(rkP);
    if (Math.abs(rkTo - rkP) < 0.004 && Math.abs(rkV) < 0.05) { rkP = rkTo; rkAt(rkP); rkRaf = 0; rkT = 0; return; }
    rkRaf = requestAnimationFrame(rkRun);
  };
  const pressRun = (down: boolean) => { if ((rkTo === 1) === down) return; rkTo = down ? 1 : 0; click(down); if (!rkRaf) { rkT = 0; rkRaf = requestAnimationFrame(rkRun); } };
  runBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); (e.target as Element).setPointerCapture?.(e.pointerId); pressRun(true); });
  runBtn.addEventListener('pointermove', (e) => { e.stopPropagation(); });
  runBtn.addEventListener('pointerup', (e) => { e.stopPropagation(); pressRun(false); });
  runBtn.addEventListener('pointercancel', () => pressRun(false));
  runBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pressRun(true); });
  runBtn.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') pressRun(false); });
  runBtn.addEventListener('click', (e) => { e.stopPropagation(); startRun(); });
  // (the boards to come laid ahead, one in each idle moment, as soon as the hand comes near the key)
  const layAll = () => {
    if (runner || left) return;
    // (all laid: the foot's last screens first in what is built in the idle moments)
    if (expN >= 999) { if (!footRanked) { footRanked = true; rankFor(footOf() - viewH * 1.1, footOf() + viewH); orderedAt = scrollAt; schedule(); } return; }
    idle(() => {
      if (runner || expN >= 999 || left) return;
      if (!ahead.has(expN) && worker) { window.setTimeout(layAll, 300); return; }
      // (a finger on the glass: a board is a long step, laid once it has lifted)
      if (nat && fingerOn) { window.setTimeout(layAll, 160); return; }
      if (!layNext()) expN = 999;
      if (nat) window.setTimeout(layAll, 120); else layAll();
    });
  };
  let footRanked = false;
  for (const ev of ['pointerenter', 'focus'] as const) runBtn.addEventListener(ev, layAll, { passive: true });
  if (DEVV) Object.assign(window, { __vsRunKey: () => startRun(), __vsRunning: () => (runner ? runner.phase : -1), __vsLastRun: () => lastRun,
    __vsPendingAt: () => { const out: string[] = []; jobs.forEach((j, k) => { for (const c of j.c) { const [a, b] = spanOf(c); if (a <= y + viewH && b >= y - 60) out.push(\`job \${k}/\${jobs.length} \${c.id ?? c.kind} \${Math.round(a)}–\${Math.round(b)}\`); } }); return out; } });

  // ── where the panel is shown: it follows the scroll softly, drawing and parts together
  let y = scroller.scrollTop, lastY = y, speed = 0, shownT = '';
  // where the panel stands in the window; while the sheet is turned, turned with the camera (verso.ts turn(): the
  // perspective the parts are drawn in, about the window's middle)
  const stage = el.querySelector<HTMLElement>('.vs-stage')!;
  const place = () => {
    if (nat) return; // (the panel is the scroller's content: it stands where the scroller is)
    const turned = orbit.phi !== 0 || orbit.near !== 0;
    const t = \`translate3d(0, \${-n1(y)}px, 0)\${turned ? \` translateZ(\${n1(orbit.near)}px) rotateY(\${(-orbit.phi).toFixed(5)}rad)\` : ''}\`;
    if (t !== shownT) { shownT = t; world.style.transform = t; world.style.transformOrigin = turned ? \`\${n1(scroller.clientWidth / 2)}px \${n1(y + viewH / 2)}px\` : ''; }
  };
  const scrollTo = (t: number) => { scroller.scrollTop = Math.max(0, Math.min(B.H - scroller.clientHeight, t)); };
  // Opened from a case, the panel opens at that case's board (the boards up to it laid at once, under the picture going
  // out), from Work at Work's: no reader scrolls the whole panel down to find what was on the screen. The panel is
  // there at once, not run down to it.
  const openAt = (at: string) => {
    const want = /^x(\\d+)$/.exec(at);
    if (want) while (expN <= +want[1] && layNext());
    const c = B.chapters.find((x) => x.id === at);
    if (c) { scrollTo(c.y - 12); y = lastY = scrollAt = scroller.scrollTop; place(); }
  };
  if (host.at) openAt(host.at);

  // ── the probe: what is under the hand, lit; what it will do, said
  let pointer: Pt | null = null, overCtl: Ctl | null = null, overPart: Part | null = null, said = '', saidAt = 0;
  let drag: { c: Ctl; x: number; y: number; a0: number; t0: number; moved: boolean; id: number } | null = null, down = false, capsOn = false;
  // ── the keyboard as a keyboard (Braz, 2026-11-29: "o teclado quero ser capaz de clicar com o mouse e digitar
  //    normalmente mesmo"): a key pressed with the hand goes down as the hand goes down and comes up as it lets go (a
  //    finger's tap, down and up), and types what that key types on a real board: Shift for the next key, as a phone's
  //    is (it stays down until then), Caps Lock on its lamp, a number's or a sign's shifted sign, Backspace one back,
  //    Enter a fresh line, Tab and the space bar a space; on a phone's board 123 holds its top row to its numbers.
  let shiftOnce: string | null = null, capsShift: string | null = null, numMode = false, kbdHeld: string | null = null;
  /** A key that stays down after it is let go: Shift waiting for its key, Shift held for capitals, 123 on. */
  const staysDown = (code: string) => code === shiftOnce || code === capsShift || (code === 'NumMode' && numMode);
  const SHIFT_OF: Record<string, [string, string]> = { Backquote: ['\`', '~'], Minus: ['-', '_'], Equal: ['=', '+'], BracketLeft: ['[', '{'], BracketRight: [']', '}'], Backslash: ['\\\\', '|'], Semicolon: [';', ':'], Quote: ["'", '"'], Comma: [',', '<'], Period: ['.', '>'], Slash: ['/', '?'],
    Digit1: ['1', '!'], Digit2: ['2', '@'], Digit3: ['3', '#'], Digit4: ['4', '$'], Digit5: ['5', '%'], Digit6: ['6', '^'], Digit7: ['7', '&'], Digit8: ['8', '*'], Digit9: ['9', '('], Digit0: ['0', ')'] };
  const PAD: Record<string, string> = { NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: '.' };
  const TOPROW: Record<string, string> = { KeyQ: '1', KeyW: '2', KeyE: '3', KeyR: '4', KeyT: '5', KeyY: '6', KeyU: '7', KeyI: '8', KeyO: '9', KeyP: '0' };
  const typeIn = (ch: string) => { typed = (typed + ch).slice(-24); message = columns(\`  \${typed}  \`); msgAt = 0; };
  /** One key of the drawn keyboard pressed: what it types (its cap's own travel is the caller's). */
  const typeKey = (code: string) => {
    // Shift: once, for the next key; twice, held (caps, as a phone's); once more, let go
    if (/^Shift/.test(code)) {
      if (capsShift) { solids?.key(capsShift, false); capsShift = null; capsOn = false; solids?.lamp('kbd:caps', false); return; }
      if (shiftOnce) { capsShift = shiftOnce; shiftOnce = null; capsOn = true; solids?.lamp('kbd:caps', true); return; }
      shiftOnce = code; return;
    }
    if (code === 'CapsLock') { capsOn = !capsOn; solids?.lamp('kbd:caps', capsOn); return; }
    if (code === 'NumMode') { numMode = !numMode; if (!numMode) window.setTimeout(() => solids?.key('NumMode', false), 90); return; }
    const shifted = !!shiftOnce;
    if (shiftOnce) { const sk = shiftOnce; shiftOnce = null; window.setTimeout(() => solids?.key(sk, false), 90); }
    if (code === 'Backspace') { typed = typed.slice(0, -1); message = columns(\`  \${typed}  \`); msgAt = 0; return; }
    if (code === 'Enter' || code === 'NumpadEnter') { typed = ''; message = columns('  '); msgAt = 0; return; }
    if (code === 'Space' || code === 'Tab') { typeIn(' '); return; }
    const L = /^Key([A-Z])$/.exec(code)?.[1];
    if (L) { typeIn(numMode && TOPROW[code] ? TOPROW[code] : capsOn !== shifted ? L : L.toLowerCase()); return; }
    const nd = /^Numpad(\\d)$/.exec(code)?.[1];
    if (nd) { typeIn(nd); return; }
    if (SHIFT_OF[code]) { typeIn(SHIFT_OF[code][shifted ? 1 : 0]); return; }
    if (PAD[code]) typeIn(PAD[code]);
  };
  // the notes' pencil, in the hand (the pad's id) or not; the line being written
  let penHeld: string | null = null, writing: number | null = null;
  const padOf = (c: Ctl) => c.id.replace(/-(pencil|paper)$/, '-notes');
  // the sheet of notes under the hand, wherever it has been taken: [the pad, the sheet]
  const sheetUnder = (e: PointerEvent): [string, string] | null => { if (!solids) return null; const rb = el.getBoundingClientRect(), x = e.clientX - rb.left, yy = scroller.scrollTop + e.clientY - rb.top; for (const c of ctls.values()) if (c.kind === 'paper') { const id = c.id.replace(/-paper$/, '-notes'), sh = solids.sheetAt(id, x, yy); if (sh) return [id, sh]; } return null; };
  const onPanel = (e: PointerEvent) => { const rb = el.getBoundingClientRect(); return { x: e.clientX - rb.left, y: scroller.scrollTop + e.clientY - rb.top }; };
  // a sticker or a strip of tape under the hand, wherever it now lies: it is taken anywhere on it (a control of its own
  // for each, made once); never before a row, a button or a part standing over it
  const stickers = new Map<string, Ctl>();
  const stickerUnder = (e: PointerEvent, over: Ctl | null): Ctl | null => {
    if (!solids || penHeld) return null;
    const q = onPanel(e), hit = solids.stickerAt(q.x, q.y);
    // (a part the hand picks up lies on whatever is under it: it is taken over a control as well)
    if (over && over.kind !== 'sticker' && !over.z && !hit?.take) return null;
    if (!hit || (over?.z && over.kind !== 'sticker' && over.z > hit.z + 1)) return null;
    let c = stickers.get(hit.id);
    if (!c) stickers.set(hit.id, (c = { id: hit.id, kind: 'sticker', r: hit.r, ch: '', label: hit.label, act: hit.take ? 'take' : 'peel' }));
    c.r = hit.r;
    return c;
  };
  const ctlAt = (t: EventTarget | null) => { const id = (t as Element | null)?.closest?.('[data-ctl]')?.getAttribute('data-ctl'); return id ? ctls.get(id) ?? null : null; };
  /** Where a tall part's control is seen (its top drifts from its footprint as the panel runs under the eye). */
  const lifted = (c: Ctl) => { const a = solids!.seen(c.r.x, c.r.y, c.z!), b = solids!.seen(c.r.x + c.r.w, c.r.y + c.r.h, c.z!); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; };
  /** The tallest control the hand is over, where it is seen: before what is printed under it. */
  const tallAt = (e: PointerEvent): Ctl | null => {
    if (!solids) return null;
    const px = e.clientX, py = e.clientY - oy + y;
    let best: Ctl | null = null;
    for (const c of B.ctls) {
      if (!c.z || c.r.y > py + 700 || c.r.y + c.r.h < py - 700 || (best && best.z! >= c.z)) continue;
      const r = lifted(c);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) best = c;
    }
    return best;
  };
  const hitAt = (e: PointerEvent) => tallAt(e) ?? ctlAt(e.target);
  const partAt = (t: EventTarget | null) => { const id = (t as Element | null)?.closest?.('[data-part]')?.getAttribute('data-part'); return id ? B.parts.find((p) => p.id === id) ?? null : null; };
  const frameOf = (r: { x: number; y: number; w: number; h: number }, pad = 6) => {
    const x0 = r.x - pad, y0 = r.y - pad, x1 = r.x + r.w + pad, y1 = r.y + r.h + pad, t = 10;
    return \`<path class="vl-frame" d="M\${n1(x0)} \${n1(y0 + t)}V\${n1(y0)}H\${n1(x0 + t)}M\${n1(x1 - t)} \${n1(y0)}H\${n1(x1)}V\${n1(y0 + t)}M\${n1(x1)} \${n1(y1 - t)}V\${n1(y1)}H\${n1(x1 - t)}M\${n1(x0 + t)} \${n1(y1)}H\${n1(x0)}V\${n1(y1 - t)}"/>\`;
  };
  const traces = (id: string, cls: string) => { for (const p of world.querySelectorAll(\`[data-of="\${CSS.escape(id)}"]\`)) { const c = p.cloneNode(true) as Element; c.setAttribute('class', \`vb-trace \${cls}\`); litG.appendChild(c); } };
  const light = (c: Ctl | null, p: Part | null) => {
    if (c === overCtl && p === overPart) return;
    overCtl = c; overPart = p;
    litG.innerHTML = '';
    if (c) {
      if (c.kind === 'row' || c.kind === 'call') litG.insertAdjacentHTML('beforeend', \`<path class="vl-row" d="M\${n1(c.r.x)} \${n1(c.r.y + c.r.h)}H\${n1(c.r.x + c.r.w)}"/><path class="vl-arrow" d="M\${n1(c.r.x + c.r.w - 12)} \${n1(c.r.y + c.r.h / 2)}h9m-3.5 -3.5l3.5 3.5l-3.5 3.5"/>\`);
      else litG.insertAdjacentHTML('beforeend', frameOf(c.z && solids ? lifted(c) : c.r, 4));
      const pid = c.act.startsWith('part:') ? c.act.slice(5) : '';
      const pp = pid ? B.parts.find((x) => x.id === pid) : null;
      if (pp) { litG.insertAdjacentHTML('beforeend', frameOf(pp.r)); traces(pp.id, 'on'); }
      solids?.light(pp ? pp.id : c.id);
    } else if (p) {
      litG.insertAdjacentHTML('beforeend', frameOf(p.r));
      traces(p.id, 'on');
      message = columns(\`  \${p.ref} \${p.name}  \`); msgAt = 0;
      solids?.light(p.id);
    } else solids?.light(null);
  };
  const verb = (c: Ctl | null, p: Part | null) => {
    if (c?.kind === 'pencil') return penHeld ? 'PUT DOWN' : 'PICK UP';
    if (c?.kind === 'paper') return penHeld ? 'WRITE' : 'MOVE IT · FOLD OR TEAR A CORNER';
    if (c) return c.kind === 'screw' ? 'UNSCREW' : c.kind === 'plug' ? 'PULL' : c.kind === 'dimm' || c.kind === 'coin' ? 'TAKE OUT' : c.kind === 'bridge' ? 'LIFT' : c.kind === 'tag' ? 'TURN OVER' : c.kind === 'sticker' ? (c.act === 'take' ? 'PICK UP' : 'PEEL') : c.kind === 'socket' ? 'LIFT' : TURNS.has(c.kind) ? 'TURN' : THROWS.has(c.kind) ? 'THROW' : c.kind === 'row' || c.kind === 'call' ? (c.act === 'recto' ? 'TURN BACK' : c.act.startsWith('href:') ? 'READ' : 'SHOW') : 'PRESS';
    if (p) return p.act || p.id === 'sw0' || p.id.startsWith('fan') ? 'PRESS' : '';
    return '';
  };
  const touchVerb = (c: Ctl | null, p: Part | null) => {
    if (c?.kind === 'pencil') return penHeld ? 'TAP TO PUT DOWN' : 'TAP TO PICK UP';
    if (c?.kind === 'paper') return penHeld ? 'WRITE WITH A FINGER' : 'TWO FINGERS TO TAKE A SHEET';
    if (c?.kind === 'sticker') return c.act === 'take' ? 'TWO FINGERS TO PICK UP' : 'TWO FINGERS TO PEEL';
    if (c && TURNS.has(c.kind)) return c.act === 'scroll' ? 'HOLD TO TURN' : 'HOLD TO TURN · TAP TO STEP';
    if (c) { if (awayOf(c, null)[0]) return 'TAP TWICE TO GO'; const v = verb(c, null); return v ? \`TAP TO \${v}\` : 'TAP'; }
    if (p) return p.id === 'sw0' ? 'TAP TWICE TO OPEN' : p.act || p.id.startsWith('fan') ? 'TAP TO PRESS' : '';
    return '';
  };
  const pose = (): Pose => {
    if (drag) return 'grab';
    if (penHeld) return writing !== null ? 'press' : 'point';
    const c = overCtl, p = overPart;
    if (down) return 'press';
    if (c) return TURNS.has(c.kind) || c.kind === 'screw' ? 'turn' : c.kind === 'plug' || c.kind === 'dimm' || c.kind === 'coin' || c.kind === 'bridge' || c.kind === 'sticker' ? 'grab' : THROWS.has(c.kind) ? 'flip' : c.kind === 'row' || c.kind === 'call' ? (c.act.startsWith('part:') ? 'point' : 'open') : 'point';
    if (p?.act) return 'open';
    return 'point';
  };
  const read = () => {
    if (!pointer) return;
    const wy = pointer.y + y, ch = B.chapters.find((c) => wy >= c.y && wy < c.y + c.h);
    const what = overCtl ? overCtl.label : overPart ? \`\${overPart.ref} \${overPart.name} · \${overPart.note}\` : '';
    if (el.hasAttribute('data-touch')) {
      // a finger: what it is on and what a finger does to it, in a strip over the finger (never under it)
      const recent = performance.now() - saidAt < (armed && performance.now() - armed.at < ARM_MS ? ARM_MS : 1600) ? said : '', v = touchVerb(overCtl, overPart);
      const dot = Math.min(2, devicePixelRatio || 1) >= 2 ? 1.5 : 2, room = Math.floor((innerWidth - 16) / (6 * dot)) - 1;
      const name = overCtl ? overCtl.label.split(' · ').filter((s) => !/^(peel|pinch|pick|take|move|fold|tear)\\b/i.test(s)).join(' · ') : overPart ? \`\${overPart.ref} \${overPart.name}\` : '';
      label([name, recent || v].filter(Boolean).join(' · ').toUpperCase(), room);
      const w = readout.offsetWidth || 0, h = readout.offsetHeight || 18;
      probe.style.setProperty('--tx', \`\${Math.round(Math.max(8, Math.min(innerWidth - w - 8, pointer.x - w / 2)))}px\`);
      probe.style.setProperty('--ty', \`\${Math.round(pointer.y > 96 ? pointer.y - 64 - h : pointer.y + 48)}px\`);
      return;
    }
    const v = verb(overCtl, overPart), recent = performance.now() - saidAt < 1600 ? said : '';
    // (the strip stays whole in the window, 2026-12-02: as long as the window has room for, beside the hand on the side
    //  with room, under it or over it near the foot, never past an edge: at 810 it ran off the left, at 1440 off the right)
    const dot = Math.min(2, devicePixelRatio || 1) >= 2 ? 1.5 : 2, room = Math.floor((innerWidth - 16) / (6 * dot)) - 1;
    label(\`X \${String(Math.round(pointer.x)).padStart(4, '0')} Y \${String(Math.round(wy)).padStart(5, '0')}\${ch ? \` · \${ch.name.toUpperCase()}\` : ''}\${what ? \` · \${what}\` : ''}\${recent ? \` · \${recent}\` : v ? \` · \${v}\` : ''}\`, Math.min(72, room));
    const lx = pointer.x > innerWidth - 460 ? pointer.x - 12 - readW : pointer.x + 30;
    probe.style.setProperty('--px', \`\${Math.round(Math.max(8, Math.min(innerWidth - readW - 8, lx)))}px\`);
    probe.style.setProperty('--py', \`\${Math.round(pointer.y + 40 + readH > innerHeight - 8 ? pointer.y - 16 - readH : pointer.y + 40)}px\`);
    el.dataset.hand = pose();
  };
  const tell = (s: string) => { if (!s) return; said = s.toUpperCase(); saidAt = performance.now(); read(); };

  /** Where a row, a part or a control sends the reader: always somewhere on the back. Nothing pressed here takes the
   *  reader off it (Braz, 2026-11-30: "tem hora que clicar nele leva para o projeto, isso não é para acontecer, o que
   *  não rola de interação no próprio back end não pode servir para tirar a pessoa dali"); the only ways out are the
   *  ways back: the carriage on the BACK rail, RECTO and its switch, Esc. A part that stands for a case, a row of an
   *  index and a key that once opened a work now show it on the board, lit, and say its name. */
  const partOf = (a: string) => B.parts.find((x) => x.id === a.slice(a.indexOf(':') + 1)) ?? null;
  /** Whether a part already stands in the window (showing it then moves nothing). */
  const inView = (p: Part) => p.r.y >= scroller.scrollTop && p.r.y + p.r.h <= scroller.scrollTop + scroller.clientHeight;
  const show = (p: Part) => { if (!inView(p)) scrollTo(p.r.y + p.r.h / 2 - scroller.clientHeight / 2); flash(p); tell(p.name); };
  const go = (a: string) => {
    if (a === 'recto') { host.back(); return; }
    if (a.startsWith('go:') || a.startsWith('part:')) { const p = partOf(a); if (p?.id === 'sw0') press(p); else if (p) show(p); return; }
    if (a.startsWith('ch:')) { const c = B.chapters.find((x) => x.id === a.slice(3)); if (c) scrollTo(c.y - 12); return; }
    // (an address printed on a connector is read out, never opened)
    if (a.startsWith('href:')) { tell(a.slice(5).replace(/^https?:\\/\\/(www\\.)?/, '').replace(/\\/$/, '')); return; }
    // (Work is a board of its own here: its memory)
    if (a === 'work') { const c = B.chapters.find((x) => x.id === 'work'); if (c) scrollTo(c.y - 12); return; }
    if (a.startsWith('addr:')) { const max = Math.max(1, B.H - scroller.clientHeight), v = Math.round((scroller.scrollTop / max) * 255) & 255, bit = 1 << (7 - +a.slice(5)); scrollTo(((v ^ bit) / 255) * max); }
  };
  const flash = (p: Part) => { litG.insertAdjacentHTML('beforeend', frameOf(p.r)); traces(p.id, 'go'); solids?.light(p.id); setTimeout(() => { if (!overCtl && !overPart) { litG.innerHTML = ''; solids?.light(null); } }, 1400); };
  const press = (p: Part) => {
    if (p.id === 'sw0') { host.back(); return; }
    if (p.id.startsWith('fan')) { tell(machine.work({ id: p.id, kind: 'fan', r: p.r, ch: p.ch, label: p.name, act: 'fan' })); return; }
    message = columns(\`  \${p.ref} \${p.name}  \${p.note}  \`); msgAt = 0;
    // (a part that stands for a work lights where it is and says its name: it no longer opens it)
    if (p.act) { flash(p); tell(p.name); }
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (el.hasAttribute('data-touch')) el.removeAttribute('data-touch');
    pointer = { x: e.clientX, y: e.clientY - oy };
    if (penHeld && solids) { const q = onPanel(e); solids.pencil(penHeld, q.x, q.y, true); if (writing !== null) { solids.write(penHeld, 'move', q.x, q.y); read(); return; } }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.c.kind === 'sticker') { const rb = el.getBoundingClientRect(); solids?.peel(drag.c.id.split(':')[0], 'pull', e.clientX - rb.left, scroller.scrollTop + e.clientY - rb.top); read(); return; }
      if (drag.c.act === 'scroll') scrollTo(drag.t0 + (dx - dy) * 6);
      else tell(machine.turn(drag.c, drag.a0 + (dx - dy) * 0.022));
      read();
      return;
    }
    const c0 = hitAt(e), sh = c0?.kind === 'pencil' ? null : sheetUnder(e);
    const c = sh ? (ctls.get(sh[0].replace(/-notes$/, '-paper')) ?? c0) : (stickerUnder(e, c0) ?? c0);
    light(c, c ? null : partAt(e.target));
    if (c?.kind === 'screen') machine.aim(c.id, (e.clientX - c.r.x) / c.r.w);
    read();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if ((e.target as Element).closest('button, a, .vs-sr')) return;
    down = true;
    const c = hitAt(e);
    // a key of the keyboard: down now, typing as it goes down; up as the hand lets go (release)
    if (c?.act === 'kbd' && solids && !penHeld) {
      const rb = el.getBoundingClientRect(), code = solids.keyAt(e.clientX - rb.left, scroller.scrollTop + e.clientY - rb.top);
      if (code) {
        e.preventDefault(); el.setPointerCapture(e.pointerId); scroller.focus({ preventScroll: true });
        kbdHeld = code; solids.key(code, true); typeKey(code); read();
        return;
      }
    }
    const sheet = sheetUnder(e);
    if (sheet && solids && !penHeld && c?.kind !== 'pencil') {
      // a sheet of the notes, taken: by a corner it folds back, by its middle it goes where the hand goes
      const sc: Ctl = { id: sheet[1], kind: 'sticker', r: { x: 0, y: 0, w: 0, h: 0 }, ch: '', label: 'A sheet of notes', act: 'peel' };
      drag = { c: sc, x: e.clientX, y: e.clientY, a0: 0, t0: scroller.scrollTop, moved: false, id: e.pointerId };
      el.setPointerCapture(e.pointerId); e.preventDefault();
      const q = onPanel(e); solids.peel(sheet[1], 'grab', q.x, q.y); read();
      return;
    }
    if (penHeld && solids && (sheet || c?.kind === 'paper')) {
      // the pencil put to the paper: it writes as the hand goes, until it is lifted
      writing = e.pointerId; el.setPointerCapture(e.pointerId); e.preventDefault();
      const q = onPanel(e); solids.write(penHeld, 'down', q.x, q.y); read();
      return;
    }
    const sk = stickerUnder(e, c);
    if (sk) {
      // a sticker taken by the hand wherever it is taken: peeled, pinched or carried off as the hand goes, let go where
      // the hand lets go
      drag = { c: sk, x: e.clientX, y: e.clientY, a0: 0, t0: scroller.scrollTop, moved: false, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
      const rb = el.getBoundingClientRect();
      solids?.peel(sk.id, 'grab', e.clientX - rb.left, scroller.scrollTop + e.clientY - rb.top);
    } else if (c && (TURNS.has(c.kind))) {
      drag = { c, x: e.clientX, y: e.clientY, a0: machine.angle(c), t0: scroller.scrollTop, moved: false, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
    read();
  };
  const onUp = (e: PointerEvent) => { if (e.pointerType !== 'touch') release(e); };
  /** What a hand (or a finger's tap) letting go does where it lets go. */
  const release = (e: PointerEvent) => {
    if (kbdHeld) { const k = kbdHeld; kbdHeld = null; down = false; if (!staysDown(k)) solids?.key(k, false); try { el.releasePointerCapture(e.pointerId); } catch { /* released */ } read(); return; }
    if (writing !== null && penHeld && solids) { solids.write(penHeld, 'up', 0, 0); try { el.releasePointerCapture(writing); } catch { /* released */ } writing = null; down = false; read(); return; }
    {
      // the pencil: picked up from where it lies; put down again wherever the hand lets it go off the paper
      const h = hitAt(e);
      if (solids && !drag && h?.kind === 'pencil' && !penHeld) { penHeld = padOf(h); const q = onPanel(e); solids.pencil(penHeld, q.x, q.y, true); down = false; tell('Picked up · write on the notes'); return; }
      if (solids && penHeld && h?.kind !== 'paper' && !sheetUnder(e)) { solids.pencil(penHeld, 0, 0, false); penHeld = null; down = false; tell('Put down'); return; }
    }
    const d = drag;
    drag = null; down = false;
    if (d?.c.kind === 'sticker') {
      // (let go: a sticker taken and let go without moving was pinched, and springs back; it is not pressed)
      solids?.peel(d.c.id.split(':')[0], 'drop', 0, 0);
      try { el.releasePointerCapture(d.id); } catch { /* released */ }
      if (!d.moved) tell(d.c.act === 'take' ? 'Turned over' : 'Pinched');
      light(null, null); read(); return;
    }
    if (d) { try { el.releasePointerCapture(d.id); } catch { /* released */ } if (d.moved) { read(); return; } }
    const c = hitAt(e) ?? d?.c ?? null;
    // the keyboard tapped with a finger: the key under it goes down and comes back, and types as a key does
    if (c?.act === 'kbd' && solids) {
      const rb = el.getBoundingClientRect(), code = solids.keyAt(e.clientX - rb.left, scroller.scrollTop + e.clientY - rb.top);
      if (code) {
        solids.key(code, true);
        typeKey(code);
        if (!staysDown(code)) window.setTimeout(() => solids?.key(code, false), 130);
      }
      read();
      return;
    }
    // a knob pressed turns a step (and from its end back to its start); dragged, it turns as far as the hand goes
    if (c && TURNS.has(c.kind) && c.act !== 'scroll') { const a = machine.angle(c) + 0.6; tell(machine.turn(c, a > 2.4 ? -2.4 : a)); }
    else if (c) tell(machine.work(c));
    else { const p = partAt(e.target); if (p) press(p); }
    read();
  };
  // (the hand gone off the window takes its strip with it: it hung where the hand had last been)
  const onLeave = (e: PointerEvent) => { if (e.pointerType === 'touch') return; pointer = null; light(null, null); if (!el.hasAttribute('data-touch')) label(''); };

  // ── fingers. A phone or a tablet has no hand to hover with, so the board is worked differently: one finger scrolls
  //    it, always (nothing on it takes a finger that is on its way somewhere); a tap presses what is under it; a finger
  //    held still takes a knob and turns it as it goes (a tap steps it); a finger put on a sticker, a strip of tape or a
  //    sheet of notes and left there a moment (TAKE_MS, a tenth of a second: a swipe is already on its way by then) has
  //    it, peels it off as it goes and lets it go where it lifts (Braz, 2026-11-28: "os adesivos não estão intuitivos
  //    de tirar, tinha que ser um simples toque do dedo"; until then only two fingers did, which still do); the pencil, picked up, writes
  //    under one finger on the paper. What a finger is on lights while it is down, and the probe's strip names it over
  //    the finger, with what a finger does to it. Pinching elsewhere zooms the page, as anywhere else on a phone.
  //    And a tap never takes the reader away at once (Braz, 2026-11-29: "se eu scrollar e tal, ele do nada volta pra
  //    tela"): the first tap on what would leave the back (a case's chip, the processor, the memory, a link, the main
  //    switch, RECTO) or send the panel elsewhere (TOP, a row of an index, an address switch) names it and says so;
  //    a second tap on the same thing, within three seconds, does it. One tap, meant to stop the board or to see what
  //    a part is, had turned the site back over or thrown the panel to another board.
  const HOLD_MS = 380, SLOP = 10, TAKE_MS = 110, TAKE_SLOP = 6, ARM_MS = 3000;
  let armed: { key: string; at: number } | null = null;
  /** What a tap on this would take the reader away for ('' where it stays): out of the back, or elsewhere on it. */
  const awayOf = (c: Ctl | null, p: Part | null): [string, string] => {
    if (c) {
      const a = c.act ?? '';
      if (a === 'recto') return [\`c:\${c.id}\`, 'Tap again to go back to the site'];
      // (nothing else leaves the back: a part shown where it already stands moves nothing, so it is done at once)
      if (a.startsWith('go:') || a.startsWith('part:')) { const q = partOf(a); return q?.id === 'sw0' ? [\`c:\${c.id}\`, 'Tap again to go back to the site'] : q && !inView(q) ? [\`c:\${c.id}\`, 'Tap again to go there'] : ['', '']; }
      if (a === 'top' || a.startsWith('ch:') || a === 'work' || a === 'addr') return [\`c:\${c.id}\`, 'Tap again to go there'];
      return ['', ''];
    }
    if (p?.id === 'sw0') return [\`p:\${p.id}\`, 'Tap again to go back to the site'];
    return ['', ''];
  };
  type Mode = 'wait' | 'scroll' | 'turn' | 'write' | 'peel' | 'take';
  let finger: { id: number; x0: number; y0: number; x: number; y: number; t0: number; mode: Mode; timer: number; arm: number; on: { id: string; sheet: boolean } | null } | null = null;
  let pinch: { id: string; dx: number; dy: number } | null = null, quietT = 0, flung = 0;
  // (a finger put down on a board still running from a fling stops it, and presses nothing)
  scroller.addEventListener('scroll', () => { movedAt = performance.now(); if (!finger || finger.mode === 'scroll') flung = performance.now(); }, { passive: true });
  const at = (x: number, y: number) => ({ clientX: x, clientY: y, pointerId: -1, pointerType: 'touch', target: document.elementFromPoint(x, y) }) as unknown as PointerEvent;
  const buzz = () => { try { navigator.vibrate?.(8); } catch { /* no motor */ } };
  /** Light what a finger is on and name it over the finger. */
  const touchAt = (x: number, y: number) => {
    clearTimeout(quietT);
    el.setAttribute('data-touch', '');
    pointer = { x, y: y - oy };
    const ev = at(x, y), c0 = hitAt(ev), sh = c0?.kind === 'pencil' ? null : sheetUnder(ev);
    const c = sh ? (ctls.get(sh[0].replace(/-notes$/, '-paper')) ?? c0) : (stickerUnder(ev, c0) ?? c0);
    light(c, c ? null : partAt(ev.target));
    read();
  };
  /** The light and the strip go: at once when a finger sets off scrolling, a moment after it has lifted otherwise. */
  const hush = () => { clearTimeout(quietT); light(null, null); readText = ''; readout.hidden = true; el.removeAttribute('data-touch'); };
  const quiet = (ms = 1400) => { clearTimeout(quietT); quietT = window.setTimeout(() => { if (!finger) hush(); }, ms); };
  const holdAt = () => {
    const f = finger;
    if (!f || f.mode !== 'wait') return;
    const ev = at(f.x, f.y), c = hitAt(ev);
    if (c && TURNS.has(c.kind)) {
      f.mode = 'turn'; buzz();
      drag = { c, x: f.x, y: f.y, a0: machine.angle(c), t0: scroller.scrollTop, moved: false, id: -1 };
      tell('Turn it');
    } else { const sk2 = stickerUnder(ev, c); if (sk2 || sheetUnder(ev)) tell(sk2?.act === 'take' ? 'Touch and drag to pick it up' : 'Touch and drag to peel'); }
  };
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window, { __vsTyped: () => typed, __vsSaid: () => said });
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsFinger?: unknown }).__vsFinger = () => (finger ? { mode: finger.mode, on: finger.on } : null);
  /** A finger left a moment on a sticker, a strip of tape or a sheet: it has it, lifted under the finger. */
  const takeAt = () => {
    const f = finger;
    if (!f || f.mode !== 'wait' || !f.on || !solids) return;
    clearTimeout(f.timer);
    f.mode = 'take';
    const c: Ctl = f.on.sheet ? { id: f.on.id, kind: 'sticker', r: { x: 0, y: 0, w: 0, h: 0 }, ch: '', label: 'A sheet of notes', act: 'peel' } : stickers.get(f.on.id)!;
    drag = { c, x: f.x, y: f.y, a0: 0, t0: scroller.scrollTop, moved: false, id: -1 };
    pinch = { id: f.on.id.split(':')[0], dx: 0, dy: 0 };
    const q = onPanel(at(f.x, f.y)); solids.peel(f.on.id, 'grab', q.x, q.y);
    buzz(); tell(c.act === 'take' ? 'Pick it up' : 'Peel');
  };
  const onTouchStart = (e: TouchEvent) => {
    if (!fingerOn) fingerAt = performance.now();
    fingerOn = true;
    if ((e.target as Element).closest?.('button, a, .vs-sr')) return; // the carriage, Back and the index keep their own
    if (e.touches.length >= 2) {
      // a second finger: with the first it takes a sticker, or the two are the page's own pinch (and the first takes nothing)
      if (finger && finger.mode !== 'wait' && finger.mode !== 'scroll') return;
      if (!pinchStart(e) && finger) { clearTimeout(finger.timer); clearTimeout(finger.arm); finger.mode = 'scroll'; hush(); }
      return;
    }
    const t = e.changedTouches[0];
    clearTimeout(finger?.timer ?? 0); clearTimeout(finger?.arm ?? 0);
    const stopping = performance.now() - flung < 120;
    finger = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, t0: performance.now(), mode: stopping ? 'scroll' : 'wait', timer: 0, arm: 0, on: null };
    if (stopping) return;
    const ev = at(t.clientX, t.clientY);
    if (penHeld && solids && (sheetUnder(ev) || hitAt(ev)?.kind === 'paper')) {
      // the pencil in hand, put to the paper: it writes from here, and the board does not scroll under it
      e.preventDefault();
      finger.mode = 'write'; writing = -1;
      const q = onPanel(ev); solids.write(penHeld, 'down', q.x, q.y);
      touchAt(t.clientX, t.clientY);
      return;
    }
    touchAt(t.clientX, t.clientY);
    finger.timer = window.setTimeout(holdAt, HOLD_MS);
    // a sticker, a strip of tape or a sheet under the finger: left on it a moment, the finger has it
    if (solids && !penHeld) {
      const c0 = hitAt(ev), sh = c0?.kind === 'pencil' ? null : sheetUnder(ev), sk = sh ? null : stickerUnder(ev, c0);
      if (sh || sk) { finger.on = { id: sh ? sh[1] : sk!.id, sheet: !!sh }; finger.arm = window.setTimeout(takeAt, TAKE_MS); }
    }
  };
  /** Two fingers down: on a sticker, a strip of tape or a sheet (under either finger, or between them), they take it. */
  const pinchStart = (e: TouchEvent): boolean => {
    if (!solids || penHeld) return false;
    const a = e.touches[0], b = e.touches[1], mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
    let hit: { id: string; sheet: boolean; x: number; y: number } | null = null;
    for (const [x, y] of [[a.clientX, a.clientY], [b.clientX, b.clientY], [mx, my]]) {
      const ev = at(x, y), sh = sheetUnder(ev);
      if (sh) { hit = { id: sh[1], sheet: true, x, y }; break; }
      const sk = stickerUnder(ev, hitAt(ev));
      if (sk) { hit = { id: sk.id, sheet: false, x, y }; break; }
    }
    if (!hit) return false; // elsewhere two fingers are the page's own: a pinch zooms it
    e.preventDefault();
    clearTimeout(finger?.timer ?? 0); clearTimeout(finger?.arm ?? 0);
    finger = { id: -2, x0: mx, y0: my, x: mx, y: my, t0: performance.now(), mode: 'peel', timer: 0, arm: 0, on: null };
    const c: Ctl = hit.sheet ? { id: hit.id, kind: 'sticker', r: { x: 0, y: 0, w: 0, h: 0 }, ch: '', label: 'A sheet of notes', act: 'peel' } : stickers.get(hit.id)!;
    drag = { c, x: mx, y: my, a0: 0, t0: scroller.scrollTop, moved: false, id: -2 };
    pinch = { id: hit.id.split(':')[0], dx: hit.x - mx, dy: hit.y - my };
    const q = onPanel(at(hit.x, hit.y)); solids.peel(hit.id, 'grab', q.x, q.y);
    buzz(); touchAt(hit.x, hit.y); tell('Peel');
    return true;
  };
  const onTouchMove = (e: TouchEvent) => {
    const f = finger;
    if (!f) return;
    movedAt = performance.now();
    if (f.mode === 'peel') {
      e.preventDefault();
      if (e.touches.length < 2 || !pinch || !solids) return;
      const a = e.touches[0], b = e.touches[1], mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
      if (drag && Math.abs(mx - drag.x) + Math.abs(my - drag.y) > 3) drag.moved = true;
      const q = onPanel(at(mx + pinch.dx, my + pinch.dy)); solids.peel(pinch.id, 'pull', q.x, q.y);
      pointer = { x: mx + pinch.dx, y: my + pinch.dy - oy }; read();
      return;
    }
    const t = Array.from(e.changedTouches).find((x) => x.identifier === f.id);
    if (!t) return;
    f.x = t.clientX; f.y = t.clientY;
    if (f.mode === 'write') {
      e.preventDefault();
      if (penHeld && solids) { const q = onPanel(at(f.x, f.y)); solids.pencil(penHeld, q.x, q.y, true); solids.write(penHeld, 'move', q.x, q.y); }
      return;
    }
    if (f.mode === 'take') {
      // the sticker in one finger: it comes off as the finger goes, and the board stays where it is
      e.preventDefault();
      if (!pinch || !solids) return;
      if (drag && Math.hypot(f.x - drag.x, f.y - drag.y) > 3) drag.moved = true;
      const q = onPanel(at(f.x, f.y)); solids.peel(pinch.id, 'pull', q.x, q.y);
      pointer = { x: f.x, y: f.y - oy }; read();
      return;
    }
    // (a finger on a sticker that sets off before it has it was on its way somewhere: the sticker stays)
    if (f.mode === 'wait' && f.on && Math.hypot(f.x - f.x0, f.y - f.y0) > TAKE_SLOP) { clearTimeout(f.arm); f.on = null; }
    if (f.mode === 'turn' && drag) {
      e.preventDefault();
      const dx = f.x - drag.x, dy = f.y - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.c.act === 'scroll') scrollTo(drag.t0 + (dx - dy) * 6);
      else tell(machine.turn(drag.c, drag.a0 + (dx - dy) * 0.022));
      pointer = { x: f.x, y: f.y - oy }; read();
      return;
    }
    // a finger on its way somewhere: the board is scrolling under it, and nothing it passed over is taken
    if (f.mode === 'wait' && Math.hypot(f.x - f.x0, f.y - f.y0) > SLOP) { f.mode = 'scroll'; clearTimeout(f.timer); clearTimeout(f.arm); hush(); }
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (!e.touches.length) { fingerOn = false; movedAt = performance.now(); }
    const f = finger;
    if (!f) return;
    if (f.mode === 'peel') {
      e.preventDefault();
      if (e.touches.length >= 2) return;
      // let go where the fingers lift; taken and let go without moving, it was pinched and springs back
      if (pinch && solids) solids.peel(pinch.id, 'drop', 0, 0);
      if (drag && !drag.moved) tell('Pinched');
      pinch = null; drag = null; finger = null; quiet();
      return;
    }
    const t = Array.from(e.changedTouches).find((x) => x.identifier === f.id);
    if (!t) return;
    clearTimeout(f.timer); clearTimeout(f.arm);
    finger = null;
    if (f.mode === 'write') { e.preventDefault(); if (penHeld && solids) solids.write(penHeld, 'up', 0, 0); writing = null; quiet(); return; }
    if (f.mode === 'take') {
      // let go where the finger lifts; taken and let go without moving, it springs back, and says how it comes off
      e.preventDefault();
      if (pinch && solids) solids.peel(pinch.id, 'drop', 0, 0);
      if (drag && !drag.moved) tell('Drag to peel');
      pinch = null; drag = null; quiet();
      return;
    }
    if (f.mode === 'turn') {
      e.preventDefault();
      const d = drag; drag = null;
      // held and let go without turning: it steps, as a tap does
      if (d && !d.moved && d.c.act !== 'scroll') { const a = machine.angle(d.c) + 0.6; tell(machine.turn(d.c, a > 2.4 ? -2.4 : a)); }
      quiet();
      return;
    }
    if (f.mode === 'wait') {
      // a finger put down and lifted where it was put: what is under it is pressed, however long it stayed (and no click
      // follows: the tap was the board's). A sticker or a sheet tapped is pinched, lifts under the finger and springs
      // back: two fingers peel it
      e.preventDefault();
      const ev = at(f.x, f.y), c = hitAt(ev);
      const sh = solids && !penHeld && c?.kind !== 'pencil' ? sheetUnder(ev) : null, sk = sh ? null : stickerUnder(ev, c);
      if (solids && (sh || sk)) {
        const id = sh ? sh[1] : sk!.id, q = onPanel(ev);
        solids.peel(id, 'grab', q.x, q.y);
        window.setTimeout(() => solids?.peel(id.split(':')[0], 'drop', 0, 0), 160);
        tell(sk?.act === 'take' ? 'Touch and drag to pick it up' : 'Touch and drag to peel');
      } else {
        const [key, how] = awayOf(c, c ? null : partAt(ev.target)), now = performance.now();
        if (key && !(armed && armed.key === key && now - armed.at < ARM_MS)) { armed = { key, at: now }; tell(how); buzz(); quiet(ARM_MS); return; }
        armed = null;
        down = true; release(ev);
      }
      quiet(1800);
      return;
    }
    quiet();
  };
  const onTouchCancel = () => {
    fingerOn = false;
    const f = finger;
    finger = null;
    if (!f) return;
    clearTimeout(f.timer); clearTimeout(f.arm);
    if ((f.mode === 'peel' || f.mode === 'take') && pinch && solids) solids.peel(pinch.id, 'drop', 0, 0);
    if (f.mode === 'write' && penHeld && solids) solids.write(penHeld, 'up', 0, 0);
    pinch = null; drag = null; writing = null; down = false; hush();
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as Element).closest?.('.vs-sr')) return;
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.key === ' ') e.preventDefault(); typeIn(e.key); }
    if (e.key === 'Backspace') { typed = typed.slice(0, -1); message = columns(\`  \${typed}  \`); msgAt = 0; }
    if (e.key === 'Enter') { typed = ''; message = columns('  '); msgAt = 0; }
    solids?.key(e.code, true);
  };
  const onSr = (e: MouseEvent) => { const b = (e.target as Element).closest<HTMLElement>('[data-go]'); if (b) go(b.dataset.go!); };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', (e) => {
    if (e.pointerType === 'touch') return;
    if (drag?.c.kind === 'sticker') solids?.peel(drag.c.id.split(':')[0], 'drop', 0, 0);
    drag = null; down = false; if (writing !== null && penHeld) solids?.write(penHeld, 'up', 0, 0); writing = null;
  });
  el.addEventListener('touchstart', onTouchStart, { passive: false });
  el.addEventListener('touchmove', onTouchMove, { passive: false });
  el.addEventListener('touchend', onTouchEnd, { passive: false });
  el.addEventListener('touchcancel', onTouchCancel);
  // (a finger held on the board is a knob taken, not a menu)
  el.addEventListener('contextmenu', (e) => { if (coarse) e.preventDefault(); });
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('keydown', onKey);
  el.addEventListener('keyup', (e: KeyboardEvent) => solids?.key(e.code, false));
  srNav.addEventListener('click', onSr);
  // where the scroller stands, read once as it moves (reading it in the frame would make the page lay itself out again)
  const onScroll = () => {
    const st = scroller.scrollTop;
    if (Math.abs(st - scrollAt) > 2) goingUp = st < scrollAt;
    // (a phone: how fast the panel runs, for where it will come to rest: reachOf)
    if (nat) { const now = performance.now(), dt = now - velAt; if (dt > 4) { vel = dt < 200 ? vel + ((((st - velY) / dt) * 1000) - vel) * 0.5 : 0; velAt = now; velY = st; } }
    scrollAt = st;
    if (reduced || document.hidden) { y = scrollAt; place(); }
  };
  scroller.addEventListener('scroll', onScroll, { passive: true });
  let resizeT = 0, lastW = scroller.clientWidth;
  const onResize = () => {
    atTop();
    clearTimeout(resizeT);
    resizeT = window.setTimeout(() => {
      const W = scroller.clientWidth;
      if (W !== lastW) {
        // a new width is a new drawing: the reader kept in the same chapter, the same share of it
        const t = scroller.scrollTop, ch = B.chapters.find((c) => t >= c.y && t < c.y + c.h), f = ch ? (t - ch.y) / ch.h : 0, id = ch?.id;
        lastW = W; draw();
        const nc = B.chapters.find((c) => c.id === id);
        if (nc) { scroller.scrollTop = nc.y + f * nc.h; y = scroller.scrollTop; place(); }
      } else { space.style.height = \`\${Math.max(0, B.H - scroller.clientHeight)}px\`; solids?.resize(); }
      cartRange(); cartTop = -1; viewH = scroller.clientHeight; scrollAt = scroller.scrollTop;
    }, 160);
  };
  addEventListener('resize', onResize);

  // ── time: the panel's place, the clock, the matrix, the scope, the fans, the source, the map, the machine
  let raf = 0, t0 = performance.now(), lastSec = -1, waveT = 0, rpmAt = 0, lcdTick = true, ledKey = -1, ledMsg: number[] | null = null, allAsked = false, idleAt = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    if (runner) runFrame(now);
    const target = scrollAt, VH = viewH;
    // (under a finger the board keeps to the finger: three quarters of the way each frame, where a desk's wheel is
    // followed softly. It was 34 until 2026-11-28, a frame and a half behind the finger: "super travado")
    if (nat) y = target;
    else { y += (target - y) * (1 - Math.exp(-dt * (coarse ? 80 : 11))); if (Math.abs(target - y) < 0.2) y = target; }
    place();
    // (while it runs, a sheet shown or put away a frame at a time: a board's drawing shown is a frame's work; on a
    // phone every sheet stays: one shown again was a frame of 33 to 81 ms in Safari, nineteen times a run)
    if (!nat) for (let n = 0, i = 0; i < sheets.length; i++) { const sh = sheets[i], on = sh.y1 > y - VH && sh.y0 < y + VH * 2; if (on !== sh.on) { if (runner && on && n++) continue; sh.on = on; sh.el.style.display = on ? '' : 'none'; } }
    if (!runner) reorder(target, VH); // (while it runs, what it lands on is built first: rankFor)
    speed += (Math.min(Math.abs(y - lastY) / Math.max(dt, 1 / 120), 6000) - speed) * 0.08; lastY = y;
    const inView = (y0: number, y1: number) => y1 > y - 40 && y0 < y + VH + 40;
    const sec = Math.floor(Date.now() / 1000);
    if (sec !== lastSec) {
      lastSec = sec;
      const d = new Date(), s = [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join(':');
      void s;
      // the keyboard's num and scroll lock lights, on as a keyboard's are; caps as it was last pressed
      solids?.lamp('kbd:num', true); solids?.lamp('kbd:scroll', true); solids?.lamp('kbd:caps', capsOn);
    }
    // the fans: a resting speed (the knob sets it), and as fast again as the panel runs
    const rpm = Math.max(0, machine.rest() + Math.min(2200, speed * 0.9));
    // (the drawing's own fans turn only where the parts are not standing over them)
    if (!solids) for (const r of rotors) { r.a = (r.a + (rpm / 60) * 360 * dt * (r.id === 'fan3' ? -1 : 1)) % 360; r.g.style.transform = \`rotate(\${n1(r.a)}deg)\`; }
    rpmAt += dt;
    if (rpmAt > 0.12) { rpmAt = 0; lcdTick = true; }
    // the tachometer: a pulse a turn, shaped by the trimmers
    if (wave && inView(B.scope.y, B.scope.y + B.scope.h)) {
      const [gain, freq, off] = machine.trims();
      waveT += dt * (rpm / 60);
      const S = B.scope, pts: string[] = [], per = 6 * freq;
      for (let i = 0; i <= 120; i++) { const x = S.x + (S.w * i) / 120, ph = ((i / 120) * per + waveT) % 1; const yy = S.y + S.h * (0.5 + off + (ph < 0.5 ? -0.22 : 0.22) * gain) + Math.sin(i * 1.7 + waveT * 9) * 1.2; pts.push(\`\${n1(x)},\${n1(Math.max(S.y + 2, Math.min(S.y + S.h - 2, yy)))}\`); }
      if (!solids) wave.setAttribute('points', pts.join(' '));
      // on its screen, a few times a second as an LCD answers: the graticule dotted, the trace in dots
      const sf = lcdTick ? solids?.surface('scope-lcd') : null;
      if (sf) {
        const dot = 1.6, cw = Math.max(40, Math.floor(sf.w / dot)), chh = Math.max(16, Math.floor(sf.h / dot)), d = new Dots(cw, chh);
        for (let gx = 1; gx < 10; gx++) for (let yy = 0; yy < chh; yy += 3) d.dot(Math.round((cw * gx) / 10), yy);
        for (let gy = 1; gy < 6; gy++) for (let xx = 0; xx < cw; xx += 3) d.dot(xx, Math.round((chh * gy) / 6));
        let last = -1;
        for (let i = 0; i < cw; i++) { const ph = ((i / cw) * per + waveT) % 1, v = 0.5 + off + (ph < 0.5 ? -0.22 : 0.22) * gain + Math.sin((i / cw) * 120 * 1.7 + waveT * 9) * 0.01, yy = Math.max(1, Math.min(chh - 2, Math.round(v * chh))); if (last >= 0) for (let q = Math.min(last, yy); q <= Math.max(last, yy); q++) d.dot(i, q, 2); else d.dot(i, yy, 2); last = yy; }
        // its readings in clear corners of their own (nothing of the graticule through a letter)
        const rp = \`\${Math.round(rpm)} RPM\`;
        d.box(0, 0, dotsWide('CH1 · TACH') + 5, 11, 0); d.box(cw - dotsWide(rp) - 5, 0, dotsWide(rp) + 5, 11, 0);
        d.text(rp, cw - 2 - dotsWide(rp), 2);
        d.text('CH1 · TACH', 2, 2);
        sf.g.clearRect(0, 0, sf.w, sf.h); paint(sf.g, d, sf.w, sf.h, { gap: 0.16 }); sf.commit();
      }
    }
    // the matrix, scrolling its message
    if (ledDots.length && inView(B.led.y, B.led.y + B.led.h)) {
      msgAt += dt * 14 * machine.pace();
      const offc = Math.floor(msgAt), lit = machine.on('boot'), key = lit ? offc : -2;
      // the dots touched only when the message has moved a column
      if (key !== ledKey || message !== ledMsg) for (let c = 0; c < ledCols; c++) { const col = lit ? message[(c + offc) % message.length] ?? 0 : 0; for (let r = 0; r < 7; r++) ledDots[c * 7 + r].classList.toggle('lit', !!(col & (1 << r))); }
      ledKey = key; ledMsg = message;
    }
    // the site's own source on every listing's screen, running: a cursor line stepping through it as if executed, the
    // window following it, a breakpoint now and then (the line red, the cursor held, its values beside it)
    for (const p of pres) if (p.live && p.lines.length && inView(p.top - 40, p.top + p.h + 40)) {
      if (now < p.stop) { /* held at its breakpoint */ }
      else {
        const c0 = Math.floor(p.cur);
        p.cur += dt * (p.id === 'rom-lcd' ? 3 : 2.2);
        if (Math.floor(p.cur) !== c0) {
          // (blank lines and comments are run past at once; an \`if\`, a \`for\` or a \`return\` now and then stops it)
          while (Math.floor(p.cur) < p.lines.length - 1 && /^\\s*\\d+\\s+(\\/\\/.*)?$/.test(p.lines[Math.floor(p.cur)])) p.cur += 1;
          const ln = p.lines[Math.floor(p.cur)] ?? '';
          if (/\\b(if|for|return|await)\\b/.test(ln) && ((Math.floor(p.cur) * 7919) % 11) === 0) p.stop = now + 1400;
        }
        if (p.cur >= p.lines.length - 1) p.cur = Math.max(0, p.lines.findIndex((l) => l.includes(p.find)));
      }
      const cur = Math.floor(p.cur);
      if (!solids) { const f0 = Math.max(0, cur - Math.floor(p.n / 3)); p.pre.textContent = p.lines.slice(f0, f0 + p.n).join('\\n'); continue; }
      const sf = lcdTick ? solids.surface(p.id) : null;
      if (sf) {
        const dot = 1.25, cw = Math.max(40, Math.floor(sf.w / dot)), chh = Math.max(24, Math.floor(sf.h / dot)), d = new Dots(cw, chh), top = 13, lh = 9;
        const rows = Math.max(1, Math.floor((chh - top - 2) / lh)), first = Math.max(0, Math.min(cur - Math.floor(rows / 3), p.lines.length - rows)), held = now < p.stop;
        for (let i = 0; i < rows; i++) {
          const k = first + i, l = p.lines[k]; if (l === undefined) break;
          const yy = top + i * lh;
          // the line running: inverted (its row lit, its letters dark); at a breakpoint, red
          if (k === cur) { d.box(0, yy - 1, cw, lh, held ? 2 : 1); d.code(l, 1, yy, 0, cw - 1); }
          else d.code(l, 1, yy, 1, cw - 1);
        }
        d.box(0, 0, cw, top - 1, 0);
        const head = \`ROM · \${p.file.toUpperCase()} · \${p.find.replace(/[({].*$/, '').trim().toUpperCase()}\`;
        const st = held ? \`BREAK · L\${cur + 1}\` : \`RUN · L\${cur + 1}\`;
        d.text(head.slice(0, Math.max(6, Math.floor((cw - dotsWide(st)) / 6) - 2)), 1, 1); d.right(st, cw - 2, 1, 1, 2); d.hline(0, cw - 1, 10, 1, 2);
        sf.g.clearRect(0, 0, sf.w, sf.h); paint(sf.g, d, sf.w, sf.h, { gap: 0.16 }); sf.commit();
      }
    }
    lcdTick = false;
    // the map: where the window is on the panel
    placeCart(y);
    const ch = B.chapters.find((c) => y + VH / 2 >= c.y && y + VH / 2 < c.y + c.h)?.id ?? 'boot';
    machine.frame({ now, dt, y, VH, H: B.H, speed, chapter: ch, typed }, rpm);
    grow();
    // (a phone: every board past the chapters laid in the first seconds the back is shown, one at a time between
    // touches, so that none is laid as the reader comes to it and the panel's length is its whole length early)
    if (nat && !allAsked && pace === 'idle') { if (!idleAt) idleAt = now; else if (now - idleAt > 900) { allAsked = true; layAll(); } }
    // (the run key's arrow: up once the reader is at the foot by any way, down again a few screens up)
    if (!runner) { const fo = footOf(), atFoot = expN >= 999 && scrollAt > fo - VH * 1.5; if (atFoot !== runUp && (atFoot || scrollAt < fo - VH * 3)) { runUp = atFoot; syncRunKey(); } }
    // the hand leaves the cables alone while the panel runs under it (it only lifts them when the panel is still)
    solids?.frame(dt, y, rpm, speed > 140 ? null : pointer, B.H);
  };
  const runOrStill = () => {
    noteOpen(!left && !document.hidden && !!solids);
    cancelAnimationFrame(raf);
    if (!reduced && !document.hidden) { t0 = performance.now(); raf = requestAnimationFrame(frame); }
    else { y = scroller.scrollTop; place(); frame(performance.now()); cancelAnimationFrame(raf); }
  };
  document.addEventListener('visibilitychange', runOrStill);
  const onHide = () => noteOpen(false);
  addEventListener('pagehide', onHide);
  scrollAt = scroller.scrollTop; viewH = scroller.clientHeight;
  runOrStill();

  // ── the turn: the back opens from where it was asked for (unless the site turns the whole sheet itself)
  atTop();
  const o0 = host.origin(), o = { x: o0.x, y: o0.y - oy };
  if (!reduced && !host.turn) {
    el.animate([{ clipPath: \`circle(0px at \${o.x}px \${o.y}px)\` }, { clipPath: \`circle(\${Math.hypot(innerWidth, innerHeight) * 1.05}px at \${o.x}px \${o.y}px)\` }], { duration: 720, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
  }
  scroller.focus({ preventScroll: true });

  const leave = () => {
    if (left) return;
    left = true;
    noteOpen(false);
    removeEventListener('pagehide', onHide);
    cancelAnimationFrame(raf);
    removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', runOrStill);
    machine.dispose();
  };
  const api: Verso = {
    leave,
    turn: (phi, near) => {
      if (nat) return; // (the camera goes round the sheet on a desk only)
      orbit.phi = phi; orbit.near = near;
      const turned = phi !== 0 || near !== 0;
      stage.style.perspective = turned ? \`\${solids?.distance ?? 3000}px\` : '';
      el.toggleAttribute('data-turning', turned);
      stage.style.perspectiveOrigin = turned ? '50% 50%' : '';
      place(); solids?.orbit(phi, near);
    },
    ready,
    more,
    pace: (p) => setPace(p),
    down: () => machine.down(),
    close: async () => {
      leave();
      if (!reduced && !host.turn) {
        const a = el.animate([{ clipPath: \`circle(\${Math.hypot(innerWidth, innerHeight) * 1.05}px at \${o.x}px \${o.y}px)\` }, { clipPath: \`circle(0px at \${o.x}px \${o.y}px)\` }], { duration: 480, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' });
        await a.finished.catch(() => {});
      }
      solids?.dispose();
      el.remove();
    },
  };
  // for the probes in development: the camera's turn by hand
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsTurn?: (p: number, n: number) => void }).__vsTurn = (p: number, n: number) => api.turn(p, n);
  return api;
}

/** Whether the parts can be built here: they are drawn in passes that need WebGL2. */
function webgl2(): boolean {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
`;export{e as default};