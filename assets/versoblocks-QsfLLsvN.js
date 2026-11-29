var e=`// ─────────────────────────────────────────────────────────────────────────────
// The working hardware round every board's story (versoboard.ts lays it beside the printed tables, verso.ts runs it):
// a field of small functional blocks, each drawn as a real one is (its footprint and silkscreen in the drawing, its
// parts in three dimensions, versosolid.ts) and each doing something when the probe works it. A board's own blocks
// come first (the local temperature where the cover boots, a supply where the rules are), then the rest of the
// catalogue, in an order its seed gives, until the column is full.
//   displays  an OLED module, four digits of seven segments, a bar of ten lights: what they show is the machine's
//   controls  tactile switches, a toggle, a slide, knobs and trimmers, a DIP bank, a jumper, a card that ejects
//   power     a terminal block and its red and black pair, a fuse, a buck converter, relays, a regulator on its fins
//   links     USB-C, RJ45 with its lights, U.FL to SMA over coax, an IDC header and its ribbon with the red stripe
//   others    a coin cell and its clock, a buzzer, a fan on its own heat sink, a controller with its crystal
// ─────────────────────────────────────────────────────────────────────────────
import type { Cable, Ctl, Part, Pt, R, Solid } from './versoboard';

/** What a block draws with: the board's pen, lent by versoboard.ts. */
export interface Kit {
  n: number; // blocks laid on this board so far: every block's ids are its own
  k: number; wide: boolean; narrow: boolean; ch: string; ci: number; edge: { l: number; r: number };
  T(x: number, y: number, s: string, cls?: string, anchor?: string, extra?: string): string;
  box(r: R, cls?: string, rx?: number): string;
  path(d: string, cls?: string): string;
  ring(x: number, y: number, r: number, cls?: string): string;
  circ(x: number, y: number, r: number): string;
  top(...s: string[]): void;
  trace(...s: string[]): void;
  SOL(s: Solid): void;
  take(r: R, p?: number): R;
  ctl(c: Omit<Ctl, 'ch'>): void;
  cable(c: Cable): void;
  /** A lead that can be pulled: the cable, and the hand's way to its plug. */
  plug(c: Cable, label: string): void;
  part(p: Omit<Part, 'ch'>): void;
  /** A line made to fit a width, its last parts dropped, never a word cut. */
  fit(s: string, max: number, cls?: string): string;
  qfp(r: R, name: string, sub: string, nets: string[], o?: { sides?: 2 | 4; leg?: number; label?: boolean; id?: string }): string;
  resistor(x: number, y: number, label: string, v?: boolean): string;
  capacitor(x: number, y: number, label: string): string;
  inductor(r: R, label: string): string;
  can(x: number, y: number, r: number, label: string): string;
  route(a: Pt, b: Pt, horiz: boolean, lane?: number): string;
  rand(): number;
}
export const BLOCKS = (): Block[] => Object.keys(SIZE) as Block[];
export type Block = 'thermo' | 'seg' | 'ctrl' | 'power' | 'relay' | 'sd' | 'coin' | 'jtag' | 'bar' | 'heat' | 'buzz' | 'fanlet' | 'usb' | 'rj45' | 'mcu' | 'dipbank' | 'trim' | 'rf';
/** Every block's size on a board at scale 1, before its gutter. */
const SIZE: Record<Block, [number, number]> = {
  thermo: [310, 186], seg: [256, 124], ctrl: [300, 136], power: [312, 168], relay: [312, 156], sd: [216, 118], coin: [216, 124], jtag: [290, 152],
  bar: [236, 104], heat: [236, 156], buzz: [176, 116], fanlet: [216, 206], usb: [226, 116], rj45: [246, 146], mcu: [276, 176], dipbank: [226, 108], trim: [236, 116], rf: [246, 126],
};
/** A board's own blocks, first; what it says on its displays is the machine's (verso.ts). */
// (each as its role in the machine has them: the firmware its clock, its beeps and its recovery card; the kernel its
// own supply, its debug port and the fan on its chipset; the log its probes' trims and its card of logs; the memory its
// write-protect switches and its backup card; the storage its enclosure controller and its fault alarm; the graphics
// its temperature and its fan speed; the logic its configuration port and its bitstream card; the ports theirs; the
// regulation its converter, its sequencing relays and its standby regulator; the service its port and its switches)
const PICKS: Record<string, Block[]> = {
  boot: ['thermo', 'ctrl', 'coin', 'dipbank', 'seg', 'buzz', 'sd'],
  core: ['seg', 'power', 'trim', 'fanlet', 'bar', 'jtag'],
  path: ['seg', 'jtag', 'bar', 'mcu', 'trim', 'sd'],
  work: ['sd', 'bar', 'dipbank', 'mcu', 'seg'],
  cases: ['seg', 'bar', 'buzz', 'mcu', 'dipbank'],
  reel: ['seg', 'bar', 'thermo', 'mcu'],
  ask: ['ctrl', 'jtag', 'dipbank', 'sd', 'buzz', 'thermo'],
  io: ['rj45', 'usb', 'rf', 'sd', 'jtag'],
  pwr: ['power', 'relay', 'heat', 'bar', 'buzz', 'trim'],
  verso: ['ctrl', 'seg', 'mcu', 'usb', 'jtag', 'dipbank'],
};
/** What else a board may be filled with where its column runs on: only what its role would carry. */
const FILL: Record<string, Block[]> = {
  boot: ['bar', 'mcu', 'usb', 'jtag'], core: ['mcu', 'dipbank', 'thermo'], path: ['coin', 'dipbank', 'ctrl'], work: ['jtag', 'thermo', 'buzz'],
  cases: ['thermo', 'jtag', 'usb'], reel: ['jtag', 'dipbank', 'buzz', 'trim'], ask: ['seg', 'bar', 'mcu'], io: ['mcu', 'seg', 'bar', 'buzz'],
  pwr: ['seg', 'mcu', 'thermo'], verso: ['bar', 'sd', 'buzz'],
};
const ALL = Object.keys(SIZE) as Block[];
/** What a board's three buttons are for. */
const BUTTONS: Record<string, Array<[string, string]>> = {
  boot: [['RESET', 'reset'], ['MODE', 'mode'], ['USER', 'user']],
  ask: [['CLEAR', 'clear'], ['MODE', 'mode'], ['BEEP', 'beep']],
  verso: [['RESET', 'reset'], ['TOP', 'top'], ['RECTO', 'recto']],
};
const SEG: Record<string, string> = { boot: 'THE TIME', core: 'U1 · °C', path: 'YEARS', work: 'ROWS', cases: 'CASES', reel: 'SECONDS', ask: 'ASKED', io: 'PORTS', pwr: 'VOLTS', verso: 'REV' };

/** Lays a board's blocks in its area: rows of them, as wide as they come, until the area is full (h > 0) or the board's
 *  own are all laid (h = 0). Returns how far down it went. */
export function lay(K: Kit, area: R, seed: number, mine = true, picks?: Block[]): number {
  const u = K.k, gap = 26 * u;
  const own = mine ? picks ?? PICKS[K.ch] ?? [] : [];
  const r = rngOf(seed);
  const rest = (FILL[K.ch] ?? ALL.filter((b) => b !== 'thermo')).filter((b) => !own.includes(b)).sort(() => r() - 0.5);
  const queue = [...own, ...(area.h > 0 ? rest : [])];
  let y = area.y, rowH = 0, x = area.x;
  const used: Block[] = [];
  for (const b of queue) {
    const [bw0, bh0] = SIZE[b], bw = Math.min(area.w, bw0 * u), bh = bh0 * u;
    if (x > area.x && x + bw > area.x + area.w) { y += rowH + gap; x = area.x; rowH = 0; }
    if (area.h > 0 && y + bh > area.y + area.h && own.indexOf(b) < 0) break;
    const h = draw(K, b, x, y, bw, K.n++);
    dress(K, x, y + h + 3 * u, bw, K.n);
    used.push(b);
    rowH = Math.max(rowH, h);
    x += bw + gap;
  }
  return y + rowH + gap * 0.5;
}

/** A block dressed as a real one is: a row of 0402s along its foot, some with a trace into it, a test point. */
function dress(K: Kit, x: number, y: number, w: number, n: number) {
  const r = rngOf(n * 97 + Math.round(x)), u = K.k, m = Math.floor(w / (15 * u));
  for (let i = 0; i < m; i++) {
    if (r() < 0.3) continue;
    const cx = x + 6 + i * 15 * u, cy = y + 5;
    if (r() < 0.12 && i < m - Math.ceil(36 / (15 * u)) - 1) { K.top(K.ring(cx, cy, 2.6), K.T(cx + 4, cy + 2.5, \`TP\${n}\${i}\`, 'vm')); K.take({ x: cx - 3, y: cy - 4, w: 34, h: 8 }); i += Math.ceil(36 / (15 * u)); continue; }
    const c = r() < 0.5;
    K.top(K.box({ x: cx - 4, y: cy - 2, w: 8, h: 4 }, 'vb-small', 0.5));
    K.take({ x: cx - 4, y: cy - 2, w: 8, h: 4 }, 1);
    K.SOL({ k: 'small', kind: c ? 'cap' : 'res', x: cx, y: cy, w: 8, h: 4 });
    // a trace from its pad down a via: its ring and its drill, never a line ending in nothing
    if (r() < 0.5) K.trace(\`<path class="vb-trace vb-thinner" d="M\${n1(cx)} \${n1(cy - 2)}V\${n1(cy - 8)}"/>\`, \`<circle class="vb-rings" cx="\${n1(cx)}" cy="\${n1(cy - 10)}" r="1.9"/><circle class="vb-drills" cx="\${n1(cx)}" cy="\${n1(cy - 10)}" r="0.8"/>\`);
  }
}
function rngOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function draw(K: Kit, b: Block, x: number, y: number, w: number, n: number): number {
  const u = K.k, id = (s: string) => \`\${K.ch}-\${s}\${n}\`, h = SIZE[b][1] * u;
  const { T, box, path, ring, top, SOL, ctl } = K;
  const ref = (s: string) => \`\${s}\${K.ci}\${n}\`;
  const head = (s: string, jp = '') => top(T(x, y + 8, K.fit(s, w - (jp ? jp.length * 10.2 + 10 : 0), 'vm'), 'vm') + (jp ? T(x + w, y + 8, jp, 'vj', 'end') : ''));
  /** An SMD light: two pads and its body; lit by the machine. */
  const led = (cx: number, cy: number, lid: string, label = '', along: 'x' | 'y' = 'x') => {
    const r: R = along === 'x' ? { x: cx - 4, y: cy - 2.2, w: 8, h: 4.4 } : { x: cx - 2.2, y: cy - 4, w: 4.4, h: 8 };
    top(box(r, 'vb-small', 0.8) + (label ? T(cx, cy + 11, label, 'vm', 'middle') : ''));
    SOL({ k: 'led', c: { x: cx, y: cy }, id: lid, along });
  };
  /** A tactile switch, its four legs, its cap; pressed, it does what it is named for. */
  const button = (cx: number, cy: number, s: number, bid: string, label: string, act: string) => {
    top(box({ x: cx - s / 2, y: cy - s / 2, w: s, h: s }, 'vb-body', 1.5) + ring(cx, cy, s * 0.3) + path(\`M\${n1(cx - s / 2 - 3)} \${n1(cy - s * 0.32)}h3M\${n1(cx - s / 2 - 3)} \${n1(cy + s * 0.32)}h3M\${n1(cx + s / 2)} \${n1(cy - s * 0.32)}h3M\${n1(cx + s / 2)} \${n1(cy + s * 0.32)}h3\`) + T(cx, cy + s / 2 + 11, label, 'vm', 'middle'));
    SOL({ k: 'button', c: { x: cx, y: cy }, s, id: bid });
    ctl({ id: bid, kind: 'button', r: { x: cx - s / 2 - 4, y: cy - s / 2 - 4, w: s + 8, h: s + 8 }, label, act });
  };
  const small = (cx: number, cy: number, kind: 'r' | 'c', label: string, v = false) => top(kind === 'r' ? K.resistor(cx, cy, label, v) : K.capacitor(cx, cy, label));
  K.take({ x, y, w, h }, 6);
  if (b === 'thermo') {
    const d: R = { x, y: y + 18 * u, w: Math.min(w * 0.66, 206 * u), h: 128 * u };
    const glass: R = { x: d.x + 10 * u, y: d.y + 12 * u, w: d.w - 20 * u, h: d.h - 36 * u };
    head(\`DS\${K.ci}\${n} · OLED 2.42″ · 128 × 64 · \${K.ch === 'boot' ? 'LOCAL TEMPERATURE' : 'WHAT IS ASKED'}\`, K.ch === 'boot' ? '温度' : '質問');
    top(box(d, 'vb-body', 3), box(glass, 'vb-die', 1), ...[[d.x + 6 * u, d.y + 6 * u], [d.x + d.w - 6 * u, d.y + 6 * u], [d.x + 6 * u, d.y + d.h - 6 * u], [d.x + d.w - 6 * u, d.y + d.h - 6 * u]].map(([a, c]) => ring(a, c, 2.6 * u, 'vb-body')));
    ['GND', 'VCC', 'SCL', 'SDA'].forEach((p, i) => { const px = d.x + d.w / 2 + (i - 1.5) * 17 * u; top(box({ x: px - 3, y: d.y + d.h - 14 * u, w: 6, h: 6 }, 'vb-dot'), K.T(px, d.y + d.h + 9 * u, p, 'vm', 'middle')); });
    SOL({ k: 'screen', r: d, glass, id: id('oled') });
    ctl({ id: id('oled'), kind: 'screen', r: glass, label: 'The display', act: 'screen' });
    const rx = d.x + d.w + 22 * u;
    top(T(rx, d.y + 4 * u, \`U\${K.ci}\${n} · TMP117\`, 'vm'));
    SOL({ k: 'small', kind: 'sot', x: rx + 10, y: d.y + 18 * u, w: 16, h: 10 });
    top(box({ x: rx + 2, y: d.y + 13 * u, w: 16, h: 10 }, 'vb-small', 1));
    button(rx + 14 * u, d.y + 56 * u, 22 * u, id('mode'), 'MODE', 'mode');
    const sl: R = { x: rx, y: d.y + 92 * u, w: 34 * u, h: 13 * u };
    top(box(sl, 'vb-body', 1), T(sl.x, sl.y + sl.h + 10 * u, '°C  °F', 'vm'));
    SOL({ k: 'slide', r: sl, id: id('units'), along: 'x' });
    ctl({ id: id('units'), kind: 'slide', r: { x: sl.x - 4, y: sl.y - 4, w: sl.w + 8, h: sl.h + 8 }, label: '°C or °F', act: 'units' });
    led(rx + 50 * u, d.y + 18 * u, id('tled'), 'ACT');
  } else if (b === 'seg') {
    const d: R = { x, y: y + 22 * u, w: Math.min(w * 0.66, 168 * u), h: 70 * u };
    head(\`DS\${K.ci}\${n} · 7-SEG × 4 · \${SEG[K.ch] ?? 'VALUE'}\`, '表示');
    let pins = '';
    for (let i = 0; i < 6; i++) { const px = d.x + 12 * u + (i * (d.w - 24 * u)) / 5; pins += \`M\${n1(px - 2)} \${n1(d.y - 6)}h4v4h-4zM\${n1(px - 2)} \${n1(d.y + d.h + 2)}h4v4h-4z\`; }
    top(box(d, 'vb-body', 2), path(pins, 'vb-dot'));
    SOL({ k: 'seg', r: d, id: id('seg'), n: 4 });
    ctl({ id: id('seg'), kind: 'seg', r: d, label: 'Four digits', act: 'seg' });
    const ic: R = { x: d.x + d.w + 30 * u, y: d.y + 2 * u, w: Math.max(30, w - d.w - 46 * u), h: 40 * u };
    top(K.qfp(ic, 'MAX7219', '', ['DIN', 'LOAD', 'CLK', 'DOUT', 'ISET', 'V+', 'GND', 'DIG0'], { sides: 2, label: false, leg: 5 }));
    for (let i = 0; i < 4; i++) small(ic.x + 6 + i * 12 * u, ic.y + ic.h + 22 * u, 'r', '', true);
  } else if (b === 'ctrl') {
    head(\`S\${K.ci}\${n} · CONTROLS · PRESS, TURN\`, '操作');
    const names = BUTTONS[K.ch] ?? [['MODE', 'mode'], ['USER', 'user'], ['BEEP', 'beep']];
    const s = 26 * u, by = y + 70 * u;
    const base = id('ctl');
    names.forEach(([l, a], i) => button(x + 22 * u + i * 58 * u, by, s, \`\${base}:b\${i}\`, l, a));
    for (let i = 0; i < 4; i++) led(x + 14 * u + i * 40 * u, y + 30 * u, \`\${base}:l\${i}\`, \`D\${i + 1}\`);
    const kc = { x: x + Math.min(w - 40 * u, 236 * u), y: by - 4 * u }, kr = 24 * u;
    top(box({ x: kc.x - kr, y: kc.y - kr, w: 2 * kr, h: 2 * kr }, 'vb-body', 3), ring(kc.x, kc.y, kr * 0.8), T(kc.x, kc.y + kr + 12, K.ch === 'core' ? 'FAN · RPM' : 'SPEED', 'vm', 'middle'));
    SOL({ k: 'pot', c: kc, r: kr, id: id('pot') });
    ctl({ id: id('pot'), kind: 'pot', r: { x: kc.x - kr - 4, y: kc.y - kr - 4, w: 2 * kr + 8, h: 2 * kr + 8 }, label: 'Turn it', act: K.ch === 'core' ? 'rpm' : 'speed' });
  } else if (b === 'power') {
    head(\`PS\${K.ci}\${n} · 48 → 12 V · BUCK · F\${K.ci}\${n} · SW\${K.ci}\${n} POWER\`, '電源');
    // a two-way terminal block lying along the board, its wire entries in its foot; under it the supply's header, its red
    // and black pair straight up into the block's two entries
    const js = 1.6 * u, jw = (2 * 3.96 + 2.4) * js, jh = (3.96 + 2.4) * js;
    const tb: R = { x, y: y + 26 * u, w: jw + 10 * u, h: 22 * u };
    top(box(tb, 'vb-body', 1), ...[0, 1].map((i) => ring(tb.x + (i + 0.5) * (tb.w / 2), tb.y + tb.h * 0.42, 5 * u)));
    SOL({ k: 'term', r: tb, n: 2, along: 'x' });
    const jin: R = { x: tb.x + (tb.w - jw) / 2, y: tb.y + tb.h + 34 * u, w: jw, h: jh };
    K.take(jin, 2);
    top(box(jin, 'vb-body', 1), T(jin.x, jin.y + jin.h + 11, 'J · 48 V', 'vm'));
    SOL({ k: 'hdr', r: jin, cols: 2, rows: 1, h: 9, p: 3.96 * js, u: js, latch: { x: 0, y: 1 } });
    K.plug({ a: { x: tb.x + tb.w / 2, y: tb.y + tb.h - 1 }, da: { x: 0, y: 1 }, za: 4, ea: 'none', b: { x: jin.x + jin.w / 2, y: jin.y + jin.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 9, sb: [jin.w, jin.h, 2, 1], sc: js, of: [id('pwr'), id('pwr')], kind: 'pair', id: id('in'), plug: 'b', feeds: \`power:\${K.ch}\` }, '48 V in, from the tap · its plug: pull it out');
    const fz: R = { x: x + 56 * u, y: tb.y + 4 * u, w: 46 * u, h: 15 * u };
    top(box(fz, 'vb-body', 7 * u), path(\`M\${n1(fz.x)} \${n1(fz.y + fz.h / 2)}h\${n1(fz.w)}\`, 'vb-thin'), T(fz.x, fz.y - 4, \`F\${K.ci}\${n} · 10 A\`, 'vm'));
    SOL({ k: 'stadium', r: fz, h: 9 });
    top(K.inductor({ x: fz.x, y: tb.y + 38 * u, w: 40 * u, h: 40 * u }, \`L\${K.ci}\${n} · 10 µH\`));
    SOL({ k: 'small', kind: 'tssop', x: fz.x + 66 * u, y: tb.y + 50 * u, w: 20, h: 12 });
    top(box({ x: fz.x + 56 * u, y: tb.y + 44 * u, w: 20, h: 12 }, 'vb-small', 1), T(fz.x + 56 * u, tb.y + 72 * u, 'LM5146 · 100 V', 'vm'));
    top(K.can(fz.x + 100 * u, tb.y + 20 * u, 13 * u, \`C\${K.ci}\${n} · 100 µF · 100 V\`));
    const tg = { x: x + Math.min(w - 36 * u, 250 * u), y: y + 60 * u }, ts = 26 * u;
    top(box({ x: tg.x - ts / 2, y: tg.y - ts * 0.35, w: ts, h: ts * 0.7 }, 'vb-body', 2), T(tg.x, tg.y - ts * 0.35 - 14 * u, 'ON', 'vm', 'middle'), T(tg.x, tg.y + ts * 0.35 + 20 * u, 'OFF', 'vm', 'middle'));
    SOL({ k: 'toggle', c: tg, s: ts, id: id('pwr'), along: 'y' });
    ctl({ id: id('pwr'), kind: 'toggle', r: { x: tg.x - ts / 2 - 6, y: tg.y - ts / 2 - 10, w: ts + 12, h: ts + 20 }, label: 'This board, on or off', act: 'power' });
    led(tg.x - 40 * u, tg.y + 40 * u, id('pled'), 'PWR');
    for (let i = 0; i < 4; i++) small(fz.x + i * 16 * u, tb.y + 96 * u, 'c', '');
  } else if (b === 'relay') {
    head(\`K\${K.ci}\${n} · K\${K.ci}\${n + 1} · RELAYS · 12 V COIL · RAIL SEQUENCING\`, '継電器');
    for (let i = 0; i < 2; i++) {
      const rr: R = { x: x + i * 92 * u, y: y + 22 * u, w: 78 * u, h: 54 * u };
      top(box(rr, 'vb-body', 2), T(rr.x, rr.y + rr.h + 10 * u, \`K\${i + 1}\`, 'vm'));
      SOL({ k: 'relay', r: rr, id: id(\`k\${i}\`), marks: ['RLY · 12 VDC', '30 A 60 VDC', \`K\${i + 1}\`] });
      ctl({ id: id(\`k\${i}\`), kind: 'relay', r: rr, label: \`Relay \${i + 1}\`, act: 'relay' });
      led(rr.x + 12 * u, rr.y + rr.h + 26 * u, \`\${id(\`k\${i}\`)}:led\`, \`D\${i + 1}\`);
      small(rr.x + 40 * u, rr.y + rr.h + 26 * u, 'r', '', false);
    }
    const tb: R = { x: x + Math.min(w - 40 * u, 200 * u), y: y + 22 * u, w: 34 * u, h: 78 * u };
    top(box(tb, 'vb-body', 1), ...[0, 1, 2].map((i) => ring(tb.x + tb.w / 2, tb.y + (i + 0.5) * (tb.h / 3), 6 * u)), T(tb.x, tb.y + tb.h + 10 * u, 'NO C NC', 'vm'));
    SOL({ k: 'term', r: tb, n: 3, along: 'y' });
    // a red wire out of the common terminal's mouth onto the coil's pin, in a Dupont shell
    const cp = { x: tb.x - 16 * u, y: tb.y + tb.h + 20 * u }, pr: R = { x: cp.x - 3 * u, y: cp.y - 7 * u, w: 6 * u, h: 14 * u };
    K.take(pr, 2);
    top(box(pr, 'vb-body', 0.6), T(pr.x - 4, pr.y + pr.h - 2, 'COIL', 'vm', 'end'));
    SOL({ k: 'pins', r: pr, cols: 1, rows: 2 });
    K.plug({ a: { x: tb.x + 1, y: tb.y + tb.h / 2 }, da: { x: -1, y: 0 }, za: 4, ea: 'none', b: { x: cp.x, y: cp.y - 3.5 * u }, db: { x: 0, y: 0 }, eb: 'dupont', zb: 12, of: [id('k0'), id('k0')], kind: 'wire', red: true, id: id('kw'), plug: 'b', feeds: \`relay:\${id('k0')}\` }, 'The coil’s wire: pull it off its pin');
  } else if (b === 'sd') {
    const sl: R = { x, y: y + 22 * u, w: 74 * u, h: 64 * u };
    head(\`J\${K.ci}\${n} · MICRO SD · \${K.ch === 'work' ? 'THE ROWS' : 'A CARD'}\`, '記録');
    top(box(sl, 'vb-body', 1), path(\`M\${n1(sl.x + 6)} \${n1(sl.y + sl.h - 10)}h\${n1(sl.w - 12)}\`, 'vb-thin'));
    SOL({ k: 'sd', r: sl, id: id('sd'), marks: [K.ch === 'work' ? 'WORK' : 'BDP', K.ch === 'work' ? '26 ROWS' : '16 GB', 'microSD'] });
    ctl({ id: id('sd'), kind: 'sd', r: sl, label: 'The card: in or out', act: 'sd' });
    const ic: R = { x: sl.x + sl.w + 26 * u, y: sl.y + 6 * u, w: 42 * u, h: 30 * u };
    top(K.qfp(ic, 'TXS0108', '', ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4'], { sides: 2, label: false, leg: 5 }));
    led(ic.x + 10 * u, sl.y + sl.h - 6 * u, id('sdled'), 'ACT');
    for (let i = 0; i < 3; i++) small(ic.x + 40 * u + i * 14 * u, sl.y + sl.h - 6 * u, 'c', '');
  } else if (b === 'coin') {
    const c = { x: x + 40 * u, y: y + 62 * u }, cr = 34 * u;
    head(\`BT\${K.ci}\${n} · CR2032 · 3 V · THE CLOCK\`, '電池');
    top(ring(c.x, c.y, cr + 4, 'vb-body'), box({ x: c.x - cr - 8, y: c.y - 8 * u, w: 10 * u, h: 16 * u }, 'vb-body', 1), T(c.x, c.y + cr + 16 * u, '+  BT1', 'vm', 'middle'));
    SOL({ k: 'coin', c, r: cr });
    const ic: R = { x: c.x + cr + 30 * u, y: y + 30 * u, w: 40 * u, h: 30 * u };
    top(K.qfp(ic, 'PCF8563', 'RTC', ['OSCI', 'OSCO', 'INT', 'VSS', 'SDA', 'SCL', 'CLKO', 'VDD'], { sides: 2, label: false, leg: 5 }));
    const xt: R = { x: ic.x, y: ic.y + ic.h + 26 * u, w: 30 * u, h: 9 * u };
    top(box(xt, 'vb-body', 4.5 * u), T(xt.x, xt.y + xt.h + 10 * u, 'Y · 32.768 KHZ', 'vm'));
    SOL({ k: 'stadium', r: xt, h: 8 });
  } else if (b === 'jtag') {
    head(\`J\${K.ci}\${n} · JTAG · 2 × 5 · JP\${K.ci}\${n} BOOT\`, '書込');
    const ih: R = { x, y: y + 26 * u, w: 74 * u, h: 26 * u };
    let pins = '';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) pins += \`M\${n1(ih.x + 10 * u + i * 13.5 * u - 2)} \${n1(ih.y + 7 * u + j * 12 * u - 2)}h4v4h-4z\`;
    top(box(ih, 'vb-body', 1), path(pins, 'vb-dot'), path(\`M\${n1(ih.x + ih.w / 2 - 8)} \${n1(ih.y + ih.h)}v-4h16v4\`, 'vb-thin'), T(ih.x - 6, ih.y + 8 * u, '1', 'vm', 'end'));
    SOL({ k: 'idc', r: ih, along: 'x' });
    // the ribbon down to the programmer's header under it (a plug pressed on each): its first wire red
    const pg: R = { x: ih.x, y: ih.y + ih.h + 30 * u, w: ih.w, h: ih.h };
    K.take(pg, 2);
    let pp = '';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) pp += \`M\${n1(pg.x + 10 * u + i * 13.5 * u - 2)} \${n1(pg.y + 7 * u + j * 12 * u - 2)}h4v4h-4z\`;
    top(box(pg, 'vb-body', 1), path(pp, 'vb-dot'), T(pg.x + pg.w + 6, pg.y + pg.h - 4, 'PROG · SWD', 'vm'));
    SOL({ k: 'idc', r: pg, along: 'x' });
    K.plug({ a: { x: ih.x + ih.w / 2, y: ih.y + ih.h / 2 }, da: { x: 0, y: 1 }, b: { x: pg.x + pg.w / 2, y: pg.y + pg.h / 2 }, db: { x: 0, y: -1 }, of: [id('jp'), id('jp')], kind: 'ribbon', ea: 'idc', eb: 'idc', za: 9, zb: 9, id: id('rb'), plug: 'a', feeds: \`link:\${K.ch}\` }, 'The programmer’s ribbon: pull it off');
    const jr: R = { x: ih.x + ih.w + 40 * u, y: ih.y - 2 * u, w: 30 * u, h: 20 * u };
    top(box(jr, 'vb-body', 1), T(jr.x, jr.y + jr.h + 10 * u, 'RUN 1-2', 'vm'), T(jr.x, jr.y + jr.h + 20 * u, 'BOOT 2-3', 'vm'));
    SOL({ k: 'jumper', r: jr, id: id('jp') });
    ctl({ id: id('jp'), kind: 'jumper', r: { x: jr.x - 4, y: jr.y - 4, w: jr.w + 8, h: jr.h + 8 }, label: 'Run or boot', act: 'jumper' });
    const ph: R = { x: jr.x + jr.w + 30 * u, y: jr.y, w: 14 * u, h: 66 * u };
    top(box(ph, 'vb-body', 1), T(ph.x + ph.w + 6, ph.y + 10 * u, 'TX', 'vm'), T(ph.x + ph.w + 6, ph.y + ph.h - 4, 'GND', 'vm'));
    SOL({ k: 'pins', r: ph, cols: 1, rows: 6 });
    for (let i = 0; i < 4; i++) small(ih.x + 6 + i * 16 * u, ih.y + ih.h + 74 * u, 'r', '', true);
  } else if (b === 'bar') {
    const d: R = { x, y: y + 24 * u, w: Math.min(w * 0.6, 136 * u), h: 32 * u };
    head(\`D\${K.ci}\${n} · BAR × 10 · \${K.ch === 'core' || K.ch === 'reel' ? 'FAN SPEED' : 'THE SCROLL'}\`, '計量');
    top(box(d, 'vb-body', 1.5));
    SOL({ k: 'bar', r: d, id: id('bar'), n: 10 });
    ctl({ id: id('bar'), kind: 'bar', r: d, label: 'Ten lights', act: 'bar' });
    const ic: R = { x: d.x + d.w + 26 * u, y: d.y - 4 * u, w: Math.max(30, w - d.w - 40 * u), h: 36 * u };
    top(K.qfp(ic, 'LM3914', '', ['L1', 'V-', 'V+', 'RLO', 'SIG', 'RHI', 'REF', 'ADJ'], { sides: 2, label: false, leg: 5 }));
    for (let i = 0; i < 6; i++) small(d.x + 8 + i * 20 * u, d.y + d.h + 24 * u, i % 2 ? 'c' : 'r', '', true);
  } else if (b === 'heat') {
    head(\`U\${K.ci}\${n} · LM7805 · ON ITS FINS\`, '放熱');
    const hs: R = { x, y: y + 22 * u, w: Math.min(w - 70 * u, 140 * u), h: 82 * u };
    top(box(hs, 'vb-body', 2));
    SOL({ k: 'heatsink', r: hs, n: 9, along: 'x', h: 28 });
    const to: R = { x: hs.x + hs.w * 0.3, y: hs.y + hs.h + 8 * u, w: 36 * u, h: 28 * u };
    top(box(to, 'vb-body', 1), T(to.x + to.w + 6, to.y + to.h, 'IN GND OUT', 'vm'));
    SOL({ k: 'to220', r: to });
    SOL({ k: 'screw', c: { x: to.x + to.w / 2, y: to.y + to.h * 0.2 }, s: 0.42, z: 1.3 });
    top(K.can(hs.x + hs.w + 34 * u, hs.y + 20 * u, 15 * u, \`C · 1000 µF\`), K.can(hs.x + hs.w + 34 * u, hs.y + 66 * u, 11 * u, \`C · 220 µF\`));
  } else if (b === 'buzz') {
    const c = { x: x + 38 * u, y: y + 62 * u }, cr = 30 * u;
    head(\`BZ\${K.ci}\${n} · PIEZO · 2.7 KHZ\`, '警報');
    top(ring(c.x, c.y, cr + 3, 'vb-body'), T(c.x - cr, c.y - cr + 6, '+', 'vs2'));
    SOL({ k: 'buzzer', c, r: cr, id: id('bz') });
    ctl({ id: id('bz'), kind: 'buzzer', r: { x: c.x - cr - 4, y: c.y - cr - 4, w: 2 * cr + 8, h: 2 * cr + 8 }, label: 'Press for a beep', act: 'beep' });
    SOL({ k: 'small', kind: 'sot', x: c.x + cr + 40 * u, y: c.y - 14 * u, w: 16, h: 10 });
    top(box({ x: c.x + cr + 40 * u - 8, y: c.y - 14 * u - 5, w: 16, h: 10 }, 'vb-small', 1), T(c.x + cr + 26 * u, c.y - 26 * u, 'Q · BC817', 'vm'));
    small(c.x + cr + 40 * u, c.y + 14 * u, 'r', 'R · 1K');
  } else if (b === 'fanlet') {
    head(\`FAN\${K.ci}\${n} · 60 MM ON ITS SINK\`, '送風');
    const S = Math.min(w - 50 * u, 132 * u), hs: R = { x, y: y + 24 * u, w: S + 10 * u, h: S + 10 * u };
    top(box(hs, 'vb-body', 3));
    SOL({ k: 'heatsink', r: hs, n: 11, along: 'y', h: 20 });
    const fc = { x: hs.x + hs.w / 2, y: hs.y + hs.h / 2 }, fid = id('fan');
    SOL({ k: 'fan', c: fc, S, blades: 7, frame: true, id: fid, z: 20 });
    K.part({ id: fid, ref: \`FAN\${K.ci}\${n}\`, name: 'A SMALL FAN', note: 'Press it to stop it; again to start it', r: { x: fc.x - S / 2, y: fc.y - S / 2, w: S, h: S } });
    ctl({ id: fid, kind: 'fan', r: { x: fc.x - S / 2, y: fc.y - S / 2, w: S, h: S }, label: 'Stop it, start it', act: 'fan' });
    const hd = { x: hs.x + hs.w + 26 * u, y: hs.y + hs.h - 8 * u };
    top(box({ x: hd.x - 6, y: hd.y - 18, w: 14, h: 22 }, 'vb-keep'), T(hd.x + 12, hd.y, 'FAN', 'vm'));
    K.plug({ a: { x: fc.x + S / 2, y: fc.y + S * 0.3 }, da: { x: 1, y: 0 }, za: 20 + S * 0.05, up: 20 + S * 0.05, b: { x: hd.x, y: hd.y }, db: { x: 0, y: -1 }, of: [fid, fid], id: id('fl'), plug: 'b', feeds: \`fan:\${fid}\` }, 'The fan’s lead: pull it out');
  } else if (b === 'usb') {
    head(\`J\${K.ci}\${n} · USB-C · PANEL · 5 V 3 A · ESD\`, '接続');
    const jr: R = { x, y: y + 26 * u, w: 44 * u, h: 34 * u };
    top(box(jr, 'vb-body', 4), box({ x: jr.x + 8 * u, y: jr.y + jr.h / 2 - 3 * u, w: jr.w - 16 * u, h: 6 * u }, 'vb-die', 2));
    SOL({ k: 'usbc', r: jr });
    ctl({ id: id('usb'), kind: 'usb', r: jr, label: 'Plug it in', act: 'usb' });
    SOL({ k: 'small', kind: 'sot', x: jr.x + jr.w + 34 * u, y: jr.y + 10 * u, w: 16, h: 10 });
    top(box({ x: jr.x + jr.w + 34 * u - 8, y: jr.y + 5 * u, w: 16, h: 10 }, 'vb-small', 1), T(jr.x + jr.w + 20 * u, jr.y - 2, 'TPD2E · CC', 'vm'));
    small(jr.x + jr.w + 30 * u, jr.y + 44 * u, 'r', '5K1');
    small(jr.x + jr.w + 62 * u, jr.y + 44 * u, 'r', '5K1');
    led(jr.x + jr.w + 110 * u, jr.y + 14 * u, id('uled'), 'VBUS');
  } else if (b === 'rj45') {
    // its address: the years of each move, a byte each
    head(\`J\${K.ci}\${n} · RJ45 · MAC 05:12:17:20:21:25\`, '通信');
    const jr: R = { x, y: y + 24 * u, w: 70 * u, h: 72 * u };
    top(box(jr, 'vb-body', 2), box({ x: jr.x + jr.w * 0.3, y: jr.y + jr.h - 12 * u, w: jr.w * 0.4, h: 12 * u }, 'vb-die'));
    SOL({ k: 'rj45', r: jr, id: id('rj') });
    ctl({ id: id('rj'), kind: 'rj45', r: jr, label: 'The link', act: 'rj45' });
    const mg: R = { x: jr.x + jr.w + 26 * u, y: jr.y + 4 * u, w: 44 * u, h: 34 * u };
    top(box(mg, 'vb-body', 1), T(mg.x, mg.y - 4, 'T · 1:1', 'vm'));
    SOL({ k: 'relay', r: mg, id: id('mg'), marks: ['H1102', 'LAN'] });
    const ic: R = { x: mg.x + mg.w + 30 * u, y: mg.y, w: 38 * u, h: 38 * u };
    if (ic.x + ic.w < x + w) top(K.qfp(ic, 'PHY', '', ['TX+', 'TX-', 'RX+', 'RX-', 'MDC', 'MDIO', 'LED0', 'LED1', 'VDD', 'GND', 'XI', 'XO'], { sides: 4, label: false, leg: 4 }));
    for (let i = 0; i < 4; i++) small(mg.x + i * 16 * u, mg.y + mg.h + 34 * u, 'r', '', true);
  } else if (b === 'mcu') {
    head(\`U\${K.ci}\${n} · THE CONTROLLER · \${K.ch.toUpperCase()}\`, '制御');
    const ic: R = { x: x + 14 * u, y: y + 36 * u, w: 92 * u, h: 92 * u };
    top(K.qfp(ic, \`BDP-\${K.ch.toUpperCase().slice(0, 4)}\`, 'MCU · 64', ['PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PA6', 'PA7', 'PB0', 'PB1', 'PB2', 'PB3', 'SWDIO', 'SWCLK', 'NRST', 'VDD'], { sides: 4, label: false, leg: 6 }));
    const xt: R = { x: ic.x + ic.w + 34 * u, y: ic.y + 4 * u, w: 34 * u, h: 12 * u };
    top(box(xt, 'vb-body', 6 * u), T(xt.x, xt.y - 4, 'Y · 8 MHZ', 'vm'));
    SOL({ k: 'stadium', r: xt, h: 9 });
    const ph: R = { x: ic.x + ic.w + 34 * u, y: ic.y + 34 * u, w: 66 * u, h: 26 * u };
    top(box(ph, 'vb-body', 1), T(ph.x, ph.y + ph.h + 10 * u, 'SWD · 2 × 5', 'vm'));
    SOL({ k: 'pins', r: ph, cols: 5, rows: 2 });
    button(ph.x + 14 * u, ph.y + ph.h + 46 * u, 20 * u, id('rst'), 'NRST', 'reset');
    for (let i = 0; i < 4; i++) small(ic.x + i * 22 * u, ic.y + ic.h + 26 * u, 'c', '', true);
  } else if (b === 'dipbank') {
    head(\`SW\${K.ci}\${n} · 8 BIT · D\${K.ci}\${n} · WHAT IT SETS\`, '設定');
    const d: R = { x, y: y + 22 * u, w: Math.min(w * 0.42, 8 * 9 * u + 10), h: 30 * u };
    top(box(d, 'vb-body', 1));
    SOL({ k: 'dip', r: d, n: 8, id: id('dip') });
    const ww = (d.w - 8) / 8;
    for (let i = 0; i < 8; i++) {
      ctl({ id: \`\${id('dip')}:\${i}\`, kind: 'dip', r: { x: d.x + 4 + i * ww, y: d.y, w: ww, h: d.h }, label: \`Bit \${8 - i}\`, act: 'dip', n: i });
      led(d.x + 4 + (i + 0.5) * ww, d.y + d.h + 24 * u, \`\${id('dip')}:led\${i}\`, '', 'y');
    }
    const sip: R = { x: d.x + d.w + 24 * u, y: d.y + 6 * u, w: Math.max(40, w - d.w - 34 * u), h: 12 * u };
    top(box(sip, 'vb-body', 1), T(sip.x, sip.y - 4, 'RN · 8 × 1K', 'vm'));
    SOL({ k: 'box', r: sip, h: 10, round: 1 });
  } else if (b === 'trim') {
    head(\`VR\${K.ci}\${n} · TRIM · THE SCOPE\`, '調整');
    for (let i = 0; i < 3; i++) {
      const c = { x: x + 24 * u + i * 50 * u, y: y + 46 * u }, r = 15 * u;
      top(box({ x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r }, 'vb-body', 1), T(c.x, c.y + r + 12 * u, ['GAIN', 'FREQ', 'OFFS'][i], 'vm', 'middle'));
      SOL({ k: 'pot', c, r, id: id(\`t\${i}\`), trim: true });
      ctl({ id: id(\`t\${i}\`), kind: 'pot', r: { x: c.x - r - 4, y: c.y - r - 4, w: 2 * r + 8, h: 2 * r + 8 }, label: ['Gain', 'Frequency', 'Offset'][i], act: \`trim:\${i}\` });
    }
    const ic: R = { x: x + 168 * u, y: y + 26 * u, w: Math.max(30, w - 172 * u), h: 36 * u };
    top(K.qfp(ic, 'TL072', '', ['OUT1', 'IN1-', 'IN1+', 'V-', 'IN2+', 'IN2-', 'OUT2', 'V+'], { sides: 2, label: false, leg: 5 }));
  } else if (b === 'rf') {
    head(\`U\${K.ci}\${n} · 2.4 GHZ · U.FL · SMA\`, '無線');
    const sh: R = { x, y: y + 24 * u, w: 70 * u, h: 56 * u };
    top(box(sh, 'vb-body', 2));
    SOL({ k: 'box', r: sh, h: 5, round: 2, top: 'perf' });
    const uf = { x: sh.x + sh.w + 20 * u, y: sh.y + 12 * u };
    top(ring(uf.x, uf.y, 4, 'vb-body'), T(uf.x + 8, uf.y - 6, 'U.FL', 'vm'));
    SOL({ k: 'cyl', c: uf, r: 3.4, h: 2.4 });
    const sm = { x: x + Math.min(w - 20 * u, 210 * u), y: sh.y + 40 * u };
    top(ring(sm.x, sm.y, 8 * u, 'vb-body'), T(sm.x, sm.y + 22 * u, 'SMA', 'vm', 'middle'));
    SOL({ k: 'sma', c: sm });
    K.plug({ a: uf, da: { x: 1, y: 0 }, b: { x: sm.x - 8 * u, y: sm.y }, db: { x: -1, y: 0 }, za: 2, zb: 6, of: [id('rf'), id('rf')], kind: 'coax', ea: 'ufl', eb: 'relief', up: 16, id: id('cx'), plug: 'a', feeds: \`rf:\${K.ch}\` }, 'The antenna’s coax: pull it off');
    const an: R = { x: sh.x, y: sh.y + sh.h + 18 * u, w: 40 * u, h: 10 * u };
    top(box(an, 'vb-body', 1), T(an.x + an.w + 6, an.y + 8, 'ANT · CHIP', 'vm'));
    SOL({ k: 'chip', r: an, h: 2, legs: 0, n: 0, marks: [] });
  }
  return h;
}
const n1 = (v: number) => Math.round(v * 10) / 10;
`;export{e as default};