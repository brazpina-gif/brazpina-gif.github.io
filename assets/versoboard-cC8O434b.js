var e=`// ─────────────────────────────────────────────────────────────────────────────
// The verso's drawing (verso.ts shows it): the site's story told as hardware, one board under another down a long
// panel locked to the window's width, read by scrolling. Every board is a chapter of the site with its address on
// the memory map, its parts drawn large and labelled in micro type, a window of the code that makes that part of the
// site, its tables printed on it, and a field of working hardware round them (versoblocks.ts): displays, switches,
// knobs, relays, sockets, cables, every one of them doing something when it is pressed. What it says comes from
// content.ts, the Work rows and the reel; nothing on it is needed to read the site.
//   00 BOOT  the key, the boot ROM, the cover sentence as it is stored, the timing of the cover
//   01 KERNEL the OS: Braz, what everything runs on; its host chip under a cooler drawn whole, its die his facts
//   02 PATH  the places of the work on a logic analyser, a lane each, from 2005 to now
//   03 WORK  memory: DDR5 modules lying in their sockets, a chip for every row, bare pads for rows to come, on a CXL
//            controller whose link goes up the duct to the kernel; the memory map
//   04 CASES storage: an NVMe drive for every case, its parts as partitions on its label, a PCIe switch under them
//   05 REEL  the reel as a graphics card with two fans, its frame buffer the cuts of the cover
//   06 ASK   the question engine as a gate array: its fabric and the states of an answer; no model
//   07 I/O   the ways in, as the ports of a rear plate
//   08 PWR   regulation: 48 V in from the spine, the house rules as the rails it makes
//   09 VERSO this drawing: its title block, its revisions, his signature
// ─────────────────────────────────────────────────────────────────────────────
import { cases, story, experiments, work, site, articles, contact, resume, kit, type CaseId } from './content';
import { WORK_ROWS } from './layout';
import reelData from './reel.json';
import type { Act } from './ask';
import { lay, BLOCKS, type Block, type Kit } from './versoblocks';
import { GLYPH } from './versofont';
/** The suppression panel's layout, in its millimetres from its corner: its lamps' row, the first lamp and the step to the
 *  next, RESET on that row; ABORT and RELEASE on theirs. The panel's parts (versosolid.ts) and its controls both read it. */
export interface SPanel { lamps: number; lamp0: number; lampStep: number; reset: number; btns: number; btn0: number; btnStep: number; big?: number; plate?: number }
export const SP: SPanel = { lamps: 56, lamp0: 14, lampStep: 19, reset: 76, btns: 58, btn0: 128, btnStep: 23 };
/** The same panel as a phone's board carries it (Braz, 2026-11-29: "com o botão de emergência mais proeminente"): a
 *  plate of 190 × 112 of its own millimetres, each 2.4 of the board's, so it takes the board's whole width; its screen
 *  across its head, its lamps and RESET under it at the left, ABORT and RELEASE at the right two and a quarter times
 *  their size (\`big\`): RELEASE's red cover is then a finger wide. \`plate\`: how far its maker's line may run. */
export const SPM: SPanel = { lamps: 62, lamp0: 16, lampStep: 21, reset: 84, btns: 71, btn0: 114, btnStep: 46, big: 2.25, plate: 62 };
export const SPM_U = 2.4;

export type R = { x: number; y: number; w: number; h: number };
export type Pt = { x: number; y: number };
export type Side = 'l' | 'r' | 't' | 'b';
export interface Part { id: string; ref: string; name: string; note: string; r: R; act?: Act; ch: string }
export interface Listing { file: string; find: string; n: number; r: R; id: string } // a window of the site's own source
export interface Ch { id: string; n: string; name: string; addr: string; y: number; h: number }
/** A board's share of the drawing, on its own sheet of SVG (y0 to y1 of the panel), so that a window paints only the
 *  boards in it, and a board added later is a sheet added. */
export interface Sheet { id: string; y0: number; y1: number; svg: string }
/** What stands on a board, for the parts drawn in three dimensions (versosolid.ts): what it is, where, how tall. */
export type Solid =
  | { k: 'chip'; r: R; h: number; z?: number; legs: 0 | 2 | 4; n: number; marks: string[]; id?: string; big?: boolean }
  | { k: 'ihs'; r: R; z: number; h: number; marks: string[]; id: string }
  | { k: 'box'; r: R; h: number; z?: number; round?: number; top?: 'coil' | 'perf' | 'hole' | 'ink'; id?: string }
  | { k: 'cyl'; c: Pt; r: number; h: number; z?: number; top?: 'vent' | 'hole' | 'terms'; id?: string; vert?: boolean }
  | { k: 'engr'; r: R; z: number; rows: string[]; rot?: boolean }
  | { k: 'stadium'; r: R; h: number; z?: number; id?: string }
  | { k: 'fins'; r: R; n: number; along: 'x' | 'y'; h: number; z?: number; disk?: boolean }
  | { k: 'pipe'; pts: Pt[]; r: number; z: number }
  | { k: 'fan'; c: Pt; S: number; blades: number; frame: boolean; id: string; z?: number }
  | { k: 'header'; body: R; pins: Pt[]; id?: string }
  | { k: 'ribbon'; lines: Array<{ a: Pt; b: Pt; da: Pt; db: Pt; L: number }>; of: string[] }
  | { k: 'standoff'; c: Pt; id?: string }
  | { k: 'small'; x: number; y: number; w: number; h: number; kind: 'res' | 'cap' | 'sot' | 'tssop' | 'qfn' }
  | { k: 'shroud'; pts: Pt[]; h: number; z?: number; holes: Array<{ c: Pt; r: number }>; polys?: Pt[][]; id?: string }
  | { k: 'board'; poly: Pt[]; holes: Pt[][]; drills: Array<Pt & { r: number }> }
  | { k: 'socket'; r: R; lid: R; id: string }
  | { k: 'dip'; r: R; n: number; id?: string }
  | { k: 'knob'; c: Pt; r: number; id?: string }
  // the working hardware (versoblocks.ts): each control named by the id the probe presses
  | { k: 'button'; c: Pt; s: number; id: string }
  | { k: 'toggle'; c: Pt; s: number; id: string; along: 'x' | 'y' }
  | { k: 'slide'; r: R; id: string; along: 'x' | 'y' }
  | { k: 'pot'; c: Pt; r: number; id: string; trim?: boolean }
  | { k: 'led'; c: Pt; id: string; along?: 'x' | 'y' }
  | { k: 'screen'; r: R; id: string; glass: R; page?: { key: string; cols: number; rows: number } }
  | { k: 'seg'; r: R; id: string; n: number }
  | { k: 'bar'; r: R; id: string; n: number }
  | { k: 'relay'; r: R; id: string; marks: string[] }
  | { k: 'term'; r: R; n: number; along: 'x' | 'y' }
  | { k: 'jumper'; r: R; id: string }
  | { k: 'pins'; r: R; cols: number; rows: number }
  | { k: 'idc'; r: R; along: 'x' | 'y' }
  | { k: 'sd'; r: R; id: string; marks: string[] }
  | { k: 'coin'; c: Pt; r: number; id?: string }
  | { k: 'usbc'; r: R }
  | { k: 'rj45'; r: R; id: string }
  | { k: 'heatsink'; r: R; n: number; along: 'x' | 'y'; h: number; badge?: boolean }
  | { k: 'to220'; r: R }
  | { k: 'buzzer'; c: Pt; r: number; id: string }
  | { k: 'sma'; c: Pt }
  | { k: 'screw'; c: Pt; s: number; z: number; id?: string }
  | { k: 'decal'; r: R; z: number; rows: string[]; big?: boolean; red?: boolean; id?: string; mark?: string; stack?: boolean }
  | { k: 'ringtext'; c: Pt; r: number; z: number; fs: number; text: string }
  | { k: 'strip'; r: R; z: number; id: string; text: string }
  | { k: 'to92'; c: Pt; s: number }
  // a rig's parts (the expansions): a card standing in its slot, a module standing in its, a pump, a radiator, a supply, a drive
  | { k: 'vcard'; r: R; H: number; fans: number; id: string; name: string; pcb: number; z0: number; fx: [number, number]; conn: 1 | 2; u: number; blower?: boolean; bridge?: boolean; px?: number; brand?: 'nvidia' | 'amd' | 'intel'; model?: string; spec?: { mem: string; pw: string; cool: string } }
  | { k: 'bridge'; r: R; z: number; id: string; n: number; u: number; pcbs: number[]; rest?: { x: number; y: number; z: number } }
  | { k: 'dimm'; r: R; h: number; id: string; z?: number }
  | { k: 'slot'; r: R; kind: 'dimm' | 'pcie'; id?: string; h: number; u: number }
  | { k: 'hdr'; r: R; cols: number; rows: number; h: number; p?: number; latch?: Pt; kind?: 'mfj' | 'kk' | 'box'; so?: number; u?: number }
  | { k: 'rail'; r: R; h: number; u: number; covers: Array<{ y: number; h: number }> }
  | { k: 'lrail'; r: R; w: number; h: number; pitch: number }
  | { k: 'cguide'; r: R; pcb: number; h: number; u: number }
  | { k: 'ssd'; r: R; s: number; id: string; name: string; year: string; parts: string[]; ctrl: string[]; sn: string }
  | { k: 'rdimm'; r: R; s: number; z: number; pos: R[]; free: R[]; lab: R; label: string[]; id?: string }
  | { k: 'rackwater'; x0: number; x1: number; rail: number; y0: number; y1: number; y1b?: number; z: number; r: number; splice: boolean; cap0: boolean; cap1: boolean; glass: number; brackets: number[]; only?: 'pipes' | 'brackets' | 'glass' } // only: one piece of it, a step of its own (verso.ts, queue)
  | { k: 'busbar'; x: number; y0: number; y1: number; z: number; splice: boolean; cap0: boolean; cap1: boolean; posts: number[]; tap: number; id: string; box?: boolean; only?: 'bars' | 'posts' }
  | { k: 'pump'; c: Pt; r: number; id: string; holes?: Pt[]; plate?: number; h?: number }
  | { k: 'rad'; r: R; n: number; id: string; tank?: number; ht?: number; u?: number; fit?: 'l' | 'r'; only?: 'core' | 'fins' | 'fan' | 'ports'; f0?: number; f1?: number; fi?: number } // only: one piece of it (verso.ts, queue): its fins from f0 to f1 of the field, its fan fi
  | { k: 'psu'; r: R; id: string; h?: number; u?: number; sockets?: Array<{ c: Pt; w: number; h: number; z: number; label: string; side?: 'l' | 'r' | 't' }>; watts?: number }
  | { k: 'm2'; r: R; id: string; u?: number }
  | { k: 'h2'; r: R; u: number; id: string; valve: Pt; reg: R; agent?: boolean }
  | { k: 'spanel'; r: R; u: number; id: string; lcd: R; at: SPanel }
  | { k: 'nozzle'; c: Pt; u: number; id: string; z: number }
  | { k: 'detector'; c: Pt; u: number; id: string; kind: 'heat' | 'smoke' }
  | { k: 'fcell'; r: R; u: number; id: string }
  | { k: 'flask'; c: Pt; r: number; h: number; u: number; id: string }
  | { k: 'res'; c: Pt; r: number; h: number; u: number; id: string }
  | { k: 'mani'; r: R; h: number; z0?: number; u: number; id: string; ports: number[]; plugs?: number[]; tags?: Array<[number, string]>; rows?: string[] }
  | { k: 'dcdc'; r: R; u: number; id: string }
  | { k: 'cells'; r: R; u: number; id: string }
  | { k: 'carrier'; r: R; z: number; u: number; drills: Pt[]; traces: Array<{ pts: Pt[]; w: number }>; mark?: string }
  | { k: 'tray'; r: R; rim: number; rq: number; sw: number; slides: [number, number]; top: number; handle: number; cable: number; rail: number; u: number }
  | { k: 'cma'; f: Pt; ex: number; t: Pt; yA: number; yB: number; cw: number; th: number; g1: number; rim: number; u: number }
  | { k: 'esd'; plate: R; band: R; snap: Pt; u: number; id: string }
  | { k: 'parts'; r: R; u: number; id: string }
  | { k: 'leakbox'; r: R; glass: R; u: number; id: string }
  | { k: 'rclip'; c: Pt; along: 'x' | 'y'; u: number; mark?: string; end?: boolean }
  | { k: 'strap'; c: Pt; r: number; along: 'x' | 'y' }
  | { k: 'clip'; c: Pt; z: number; r: number; u: number; along?: 'x' | 'y' }
  | { k: 'bezel'; c: Pt; r: number; w: number; z: number; h: number }
  | { k: 'riser'; r: R; u: number }
  | { k: 'toroid'; c: Pt; r: number; ri: number; h: number; u: number; label: string[] }
  | { k: 'tblock'; r: R; n: number; u: number; id?: string }
  | { k: 'duct'; r: R; h: number; along: 'x' | 'y'; label?: string; cap0?: boolean }
  | { k: 'jack'; c: Pt; w: number; h: number; z: number; id: string }
  | { k: 'numbers'; r: R; z: number; n: number; pitch: number; x0: number; band: number }
  | { k: 'kbd'; r: R; u: number; phone?: boolean } // phone: a phone's keyboard, its rows and proportions, made as a mechanical one is
  | { k: 'notes'; r: R; vis: number; pen: R; u: number; id: string; kb: R }
  | { k: 'hdd'; r: R; id: string; u: number; words: string[]; label: string; n: number }
  | { k: 'fdd'; r: R; drive: R; id: string; u: number; label: string }
  /** da: the way it leaves a; db: the way its plug at b lies (the cord comes into its back going that way); both by
   *  default from a toward b. bow: how far its line bows out to its right besides, as a share of the way between its
   *  ends (by default a little either way) */
  | { k: 'coil'; a: Pt; b: Pt; r: number; wire: number; z: number; bow?: number; da?: Pt; db?: Pt }
  | { k: 'cart'; r: R; slot: R; id: string; u: number; title: string; n: number; srcs: string[] }
  | { k: 'sticker'; r: R; id: string; corner: 0 | 1 | 2 | 3; style: 'plain' | 'red' | 'ink' | 'hazard' | 'tag'; tilt: number; ground?: 'paper' | 'red' | 'ink' | 'clear' }
  | { k: 'tag'; r: R; id: string; jp: string; code: string; line: string; back: string[]; tilt: number; post: Pt };
/** A thing the probe can work: what it is, where it takes the pointer, what it does (verso.ts, the machine). */
export type CtlKind = 'pencil' | 'paper' | 'sticker' | 'gpu' | 'dimm' | 'plug' | 'bridge' | 'coin' | 'm2' | 'tag' | 'screw' | 'socket' | 'button' | 'toggle' | 'slide' | 'knob' | 'pot' | 'dip' | 'jumper' | 'sd' | 'fan' | 'relay' | 'screen' | 'seg' | 'bar' | 'buzzer' | 'row' | 'call' | 'usb' | 'rj45';
export interface Ctl { id: string; kind: CtlKind; r: R; ch: string; label: string; act: string; n?: number; z?: number }
/** A cable in the drawing's three dimensions: from a header seated beside one part to one beside another; each header's
 *  back at a/b, its plug facing da/db. With za, the cable leaves a part at that height through a strain relief instead
 *  (a fan's own cable); with up, it arches at that height. Its kind says what it is (three conductors, a red and black
 *  pair, a flat ribbon with its red stripe, a coax, a single red wire, PCIe power), and each end what it ends in (a
 *  plug latched in a header, a strain relief, a terminal's mouth, an IDC plug, a Dupont shell, a U.FL, or a break:
 *  the drawing's sign that it goes on elsewhere). */
export type CableKind = 'bundle' | 'pair' | 'ribbon' | 'coax' | 'wire' | 'pcie' | 'atx' | 'eps' | 'hpwr' | 'fan' | 'hose' | 'pipe' | 'glass' | 'trunk' | 'ide' | 'fdc' | 'molex' | 'riser' | 'sense' | 'fire';
/** gland: a cable gland screwed into a part's wall, the cable out of its seal; conn: a round connector on a part's
 *  wall, the cable out of its plug's boot (both along d, at the height z). */
export type CableEnd = 'jst' | 'relief' | 'none' | 'idc' | 'dupont' | 'ufl' | 'break' | 'pcie' | 'pcietop' | 'top' | 'side' | 'fit' | 'gland' | 'conn';
/** id: its name, when it can be pulled; plug: the end that comes out of its header; feeds: what it powers or links
 *  (the machine's to say what follows: 'fan:<id>', 'pump:<id>', 'gpu:<id>', 'eps:<board>', 'atx:<board>', 'power:<board>',
 *  'link:<board>', 'rf:<board>', 'relay:<id>'); via: the points it is routed by; sc: its scale (a rig's leads are drawn at
 *  the rig's millimetres); sa/sb: a plug's footprint and its pins [w, h, cols, rows]. */
export interface Cable { a: Pt; b: Pt; da: Pt; db: Pt; of: string[]; za?: number; zb?: number; up?: number; kind?: CableKind; ea?: CableEnd; eb?: CableEnd; red?: boolean; id?: string; plug?: 'a' | 'b'; feeds?: string; via?: Pt[]; sc?: number; sa?: number[]; sb?: number[] }
export interface Board {
  /** The panel's frame (its edge, its slots, its defs) and every board's drawing on a sheet of its own. */
  W: number; H: number; frame: string; sheets: Sheet[]; parts: Part[]; listings: Listing[]; chapters: Ch[];
  fans: Array<{ id: string; c: Pt }>; led: R; scope: R; rom: R; rpm: Pt[]; map: { r: R; s: number } | null; solids: Solid[];
  wires: Array<{ a: Pt; b: Pt; slack: number; of: string[] }>; cables: Cable[]; ctls: Ctl[];
  /** The little lights strewn over the boards, and how each blinks: 0 a heartbeat, 1 with the scroll, 2 slowly, 3 steady. */
  lights: Array<{ id: string; ch: string; y: number; p: number }>;
  /** The rigs' faces the machine draws on: a pump's screen, a module's lights, a card's strip, a supply's display. */
  faces: Array<{ id: string; ch: string; y: number; kind: string }>;
}

const n1 = (v: number) => Math.round(v * 10) / 10;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const hex = (v: number, w = 4) => \`0x\${v.toString(16).toUpperCase().padStart(w, '0')}\`;
const rev = () => site.draft.replace(/^Draft\\s*/i, '');
const today = () => { const d = new Date(); return \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, '0')}-\${String(d.getDate()).padStart(2, '0')}\`; };
const mm = (v: number) => (v / 10).toFixed(1);
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hit(a: R, b: R, pad = 0) { return hitR(a, b, pad); }
const hitR = (a: R, b: R, pad = 0) => a.x - pad < b.x + b.w && b.x - pad < a.x + a.w && a.y - pad < b.y + b.h && b.y - pad < a.y + a.h;
const circ = (x: number, y: number, r: number) => \`M\${n1(x - r)} \${n1(y)}a\${r} \${r} 0 1 0 \${n1(2 * r)} 0a\${r} \${r} 0 1 0 \${n1(-2 * r)} 0\`;
const say = () => story.say.replace(/\\s*\\|\\|?\\s*/g, ' ').replace(/\\s+/g, ' ').trim();

/** What the site holds, read from content. */
export function facts() {
  const ids = Object.keys(cases) as CaseId[];
  const year = (id: CaseId) => {
    const c = cases[id], m = c.meta.find(([k]) => k === 'Years' || k === 'Status')?.[1] ?? '';
    return m.match(/\\d{4}/)?.[0] ?? c.sections.find((s) => s.year)?.year?.match(/\\d{4}/)?.[0] ?? 'LIVE';
  };
  // (a case's weight: its sections, and a part more for every four pictures or films in them, and for every live tool:
  //  a case made richer is given a bigger machine on its board, verso's growth rule, docs/verso-library.md)
  const weight = (id: CaseId) => { const ss = cases[id].sections; return ss.length + Math.floor(ss.reduce((a, q) => a + q.media.length, 0) / 4) + ss.filter((q) => q.tool).length; };
  return ids.map((id, i) => ({ id, ref: \`U\${i + 2}\`, name: cases[id].name, pins: Math.max(2, weight(id)), year: year(id), secs: cases[id].sections.map((s) => s.title) }));
}
export type Fact = ReturnType<typeof facts>[number];
const cuts = (reelData as unknown as { cuts: Array<{ src: string; from: number; dur: number; act?: string; still?: string; piece?: string }> }).cuts;
const reelSecs = () => Math.round(cuts.reduce((t, c) => t + c.dur, 0) * 10) / 10;
// (a cut of a piece on Work names where the piece comes from: Microsoft's, since it stopped being a case)
const cutName = (c: { src: string; piece?: string }) => plain((work.pieces.find((p) => \`p/\${p.key}\` === c.piece)?.of ?? (c.piece ?? c.src).split('/')[0].replace(/^s$/, 'study')).replace(/-/g, ' '));
/** What Work calls what hangs on a row: a case by its name, a study or a piece by its title. */
const workName = (k: string) => cases[k]?.name ?? work.pieces.find((p) => \`p/\${p.key}\` === k)?.title ?? experiments.find((e) => \`s/\${e.id}\` === k)?.title ?? k.replace(/^[sp]\\//, '');

// ── The pen: what is drawn, layer by layer, back to front ──────────────────────
interface Pen {
  under: string[]; trace: string[]; top: string[]; over: string[]; defs: string[];
  drills: string; rings: string; vias: string; fine: string; hatch: string;
  parts: Part[]; listings: Listing[]; specs: Array<{ ch: string; s: SheetKind }>; taken: R[]; keep: R[]; rand: () => number; ch: string; ctls: Ctl[]; hits: string[]; lights: Array<{ id: string; ch: string; y: number; p: number }>; faces: Board['faces'];
  fans: Array<{ id: string; c: Pt }>; rpm: Pt[]; map: { r: R; s: number } | null; solids: Solid[]; cables: Cable[]; solid: boolean; cur?: string; words: Boxes; ways: R[]; board?: R;
  /** What a board sets at its very foot, after everything else (the last board's keyboard): from y, to where. */
  foot?: (y: number) => number;
  /** What lies under the last board, off it, the very last on the panel (the keyboard, the notes, the pencil): from y,
   *  to where. */
  desk?: (y: number, x0: number, x1: number, g0: number, g1: number) => number;
  /** What the desk's tray needs from what lies on it: where the keyboard's cable goes up over its rim, the board's scale. */
  deskOut?: { cable: number; u: number };
  /** Where the rack water's radiator takes the pipes, at the last board's foot (its two ports, the fittings' height). */
  cdu?: { in: Pt; out: Pt; z: number };
}
let P: Pen;
/** Boxes kept in cells, to ask quickly whether a new one meets any of them; the last ones can be taken back. */
class Boxes {
  list: R[] = [];
  private cells = new Map<number, number[]>();
  private each(r: R, pad: number, f: (k: number) => boolean | void) { const C = 48; for (let cy = Math.floor((r.y - pad) / C); cy <= Math.floor((r.y + r.h + pad) / C); cy++) for (let cx = Math.max(0, Math.floor((r.x - pad) / C)); cx <= Math.min(4095, Math.floor((r.x + r.w + pad) / C)); cx++) if (f(cy * 4096 + cx)) return; }
  add(r: R) { const i = this.list.push(r) - 1; this.each(r, 0, (k) => { (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(i); }); return r; }
  /** Whether r (grown by pad) meets any box set before the index below. */
  any(r: R, pad = 0, below = Infinity) { let f = false; this.each(r, pad, (k) => { for (const i of this.cells.get(k) ?? []) if (i < below && hit(this.list[i], r, pad)) { f = true; return true; } }); return f; }
  cut(n: number) { for (let i = this.list.length - 1; i >= n; i--) this.each(this.list[i], 0, (k) => { const a = this.cells.get(k); const j = a ? a.lastIndexOf(i) : -1; if (a && j >= 0) a.splice(j, 1); }); this.list.length = Math.min(this.list.length, n); }
}
/** The type's sizes and advances, as the stylesheet sets them (verso.css): what a line of it takes on the panel. */
const FONT: Record<string, [number, number]> = { vm: [7.5, 0.63], vt: [9.5, 0.63], vs2: [12, 0.63], vh: [16, 0.62], vd: [12.5, 0.57], vtitle: [28, 0.66], vpn: [28, 0.6], vnum: [64, 0.6], vj: [10, 1.02], vjl: [17, 1.2], vn: [0, 0.66], 'vb-big': [0, 0.7], 'vb-sealt': [9, 1.02] };
let VW = 1440;
const sizeOf = (cls: string, extra = ''): [number, number] => {
  const m = extra.match(/font-size:\\s*([\\d.]+)px/), c = cls.split(' '), key = c.includes('vjl') ? 'vjl' : c.includes('vb-sealt') ? 'vb-sealt' : c[0], f = FONT[key] ?? FONT.vm;
  return [m ? +m[1] : key === 'vn' ? Math.max(34, Math.min(72, VW * 0.034)) : key === 'vb-big' ? Math.max(30, Math.min(64, VW * 0.03)) : f[0], f[1]];
};
export const textW = (s: string, cls = 'vm', extra = '') => { const [fs, a] = sizeOf(cls, extra); return [...s].length * fs * a; };
/** A line made to fit: its last parts dropped (at its dots, then its words), never a word cut. */
export const fitWords = (s: string, max: number, cls = 'vm') => {
  if (textW(s, cls) <= max) return s;
  const segs = s.split(' · ');
  while (segs.length > 1 && textW(segs.join(' · '), cls) > max) segs.pop();
  const ws = segs.join(' · ').split(' ');
  while (ws.length > 1 && textW(ws.join(' '), cls) > max) ws.pop();
  return ws.join(' ').replace(/[\\s·–-]+$/, '');
};
/** A part as it stands: lit with the part it belongs to (P.cur), when it has no name of its own. */
const SOL = (x: Solid) => { P.solids.push(P.cur && 'id' in x && !x.id ? ({ ...x, id: P.cur } as Solid) : P.cur && (x.k === 'chip' || x.k === 'box' || x.k === 'cyl' || x.k === 'stadium') && !('id' in x) ? ({ ...x, id: P.cur } as Solid) : x); };
const T = (x: number, y: number, s: string, cls = 'vm', anchor = '', extra = '') => {
  // where it stands, kept: nothing is set or drawn over it after
  if (P?.words && s.trim()) {
    const [fs] = sizeOf(cls, extra), w = textW(s, cls, extra), rot = extra.match(/rotate\\((-?90)/)?.[1];
    const a0 = anchor === 'middle' ? -w / 2 : anchor === 'end' ? -w : 0;
    P.words.add(rot === '-90' ? { x: x - fs * 0.8, y: y - a0 - w, w: fs, h: w } : rot === '90' ? { x: x - fs * 0.2, y: y + a0, w: fs, h: w } : { x: x + a0, y: y - fs * 0.78, w, h: fs * 0.98 });
  }
  return \`<text class="\${cls}" x="\${n1(x)}" y="\${n1(y)}"\${anchor ? \` text-anchor="\${anchor}"\` : ''}\${extra}>\${esc(s)}</text>\`;
};
const TR = (x: number, y: number, s: string, cls = 'vm', anchor = '') => T(x, y, s, cls, anchor, \` transform="rotate(-90 \${n1(x)} \${n1(y)})"\`);
const box = (r: R, cls = 'vb-body', rx = 0) => \`<rect class="\${cls}" x="\${n1(r.x)}" y="\${n1(r.y)}" width="\${n1(r.w)}" height="\${n1(r.h)}"\${rx ? \` rx="\${rx}"\` : ''}/>\`;
const path = (d: string, cls = 'vb-pin') => \`<path class="\${cls}" d="\${d}"/>\`;
const ring = (x: number, y: number, r: number, cls = 'vb-ring') => \`<circle class="\${cls}" cx="\${n1(x)}" cy="\${n1(y)}" r="\${n1(r)}"/>\`;

/** A dimension: two extension lines, the line between them with its arrows, and the length in millimetres. */
function dim(x1: number, y1: number, x2: number, y2: number, off: number, label?: string): string {
  const horiz = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  const len = horiz ? Math.abs(x2 - x1) : Math.abs(y2 - y1), txt = label ?? mm(len);
  if (horiz) {
    const y = Math.min(y1, y2) + off, a = Math.min(x1, x2), b = Math.max(x1, x2);
    return path(\`M\${n1(a)} \${n1(y1)}V\${n1(y + (off < 0 ? -4 : 4))}M\${n1(b)} \${n1(y2)}V\${n1(y + (off < 0 ? -4 : 4))}\`, 'vb-thin') +
      path(\`M\${n1(a)} \${n1(y)}H\${n1(b)}M\${n1(a + 6)} \${n1(y - 2.5)}L\${n1(a)} \${n1(y)}L\${n1(a + 6)} \${n1(y + 2.5)}M\${n1(b - 6)} \${n1(y - 2.5)}L\${n1(b)} \${n1(y)}L\${n1(b - 6)} \${n1(y + 2.5)}\`, 'vb-thin') +
      T((a + b) / 2, y - 3, txt, 'vm', 'middle');
  }
  const x = Math.min(x1, x2) + off, a = Math.min(y1, y2), b = Math.max(y1, y2);
  return path(\`M\${n1(x1)} \${n1(a)}H\${n1(x + (off < 0 ? -4 : 4))}M\${n1(x2)} \${n1(b)}H\${n1(x + (off < 0 ? -4 : 4))}\`, 'vb-thin') +
    path(\`M\${n1(x)} \${n1(a)}V\${n1(b)}M\${n1(x - 2.5)} \${n1(a + 6)}L\${n1(x)} \${n1(a)}L\${n1(x + 2.5)} \${n1(a + 6)}M\${n1(x - 2.5)} \${n1(b - 6)}L\${n1(x)} \${n1(b)}L\${n1(x + 2.5)} \${n1(b - 6)}\`, 'vb-thin') +
    TR(x - 3, (a + b) / 2, txt, 'vm', 'middle');
}
/** A numbered balloon at the end of a leader. */
const balloon = (x: number, y: number, n: number | string, tx: number, ty: number) =>
  path(\`M\${n1(x)} \${n1(y)}L\${n1(tx)} \${n1(ty)}\`, 'vb-thin') + \`<circle class="vb-dotr" cx="\${n1(tx)}" cy="\${n1(ty)}" r="1.6"/>\` + ring(x, y, 9, 'vb-body') + T(x, y + 3, String(n), 'vm', 'middle');

/** A trace from a to b the way a board routes it: straight, then forty-five degrees, then straight. */
export function route(a: Pt, b: Pt, horiz: boolean, lane = 0): string {
  if (horiz) {
    const mx = (a.x + b.x) / 2 + lane, dy = b.y - a.y, sx = Math.sign(b.x - a.x) || 1;
    const d = Math.min(Math.abs(dy) / 2, Math.abs(mx - a.x), Math.abs(b.x - mx), 16) * Math.sign(dy);
    return \`M\${n1(a.x)} \${n1(a.y)}H\${n1(mx - Math.abs(d) * sx)}L\${n1(mx)} \${n1(a.y + d)}V\${n1(b.y - d)}L\${n1(mx + Math.abs(d) * sx)} \${n1(b.y)}H\${n1(b.x)}\`;
  }
  const my = (a.y + b.y) / 2 + lane, dx = b.x - a.x, sy = Math.sign(b.y - a.y) || 1;
  const d = Math.min(Math.abs(dx) / 2, Math.abs(my - a.y), Math.abs(b.y - my), 16) * Math.sign(dx);
  return \`M\${n1(a.x)} \${n1(a.y)}V\${n1(my - Math.abs(d) * sy)}L\${n1(a.x + d)} \${n1(my)}H\${n1(b.x - d)}L\${n1(b.x)} \${n1(my + Math.abs(d) * sy)}V\${n1(b.y)}\`;
}
/** A bus of n traces, side by side, from a run of points to another. */
function bus(as: Pt[], bs: Pt[], horiz: boolean, of = '', pitch = 4): void {
  as.forEach((a, i) => P.trace.push(\`<path class="vb-trace"\${of ? \` data-of="\${esc(of)}"\` : ''} d="\${route(a, bs[i] ?? bs[bs.length - 1], horiz, (i - as.length / 2) * pitch)}"/>\`));
}

// ── Parts ───────────────────────────────────────────────────────────────────
/** The week a part is marked with, as makers mark it: year and ISO week. */
const yyww = (() => { const d = new Date(), t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); const w = Math.ceil(((+t - +y0) / 86400000 + 1) / 7); return \`\${String(t.getUTCFullYear()).slice(2)}\${String(w).padStart(2, '0')}\`; })();
const lotOf = (s: string) => \`L\${(([...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381) % 46656).toString(36).toUpperCase().padStart(3, '0'))}\`;
/** A package with legs on its sides, every leg's net named outside it in micro type; marked as a maker marks it (the
 *  maker's mark, the name, the week and lot, the lead-free sign), its first corner cut and dotted, the gate of its
 *  mould, its courtyard drawn round it and, on a large one, two fiducials for the machine that places it. */
function qfp(r: R, name: string, sub: string, nets: string[], o: { sides?: 2 | 4; leg?: number; label?: boolean; id?: string; cls?: string; room?: [number, number, number, number] } = {}): string {
  const sides = o.sides ?? 4, leg = o.leg ?? 7, out: string[] = [];
  const per = Math.ceil(nets.length / sides), pitchH = r.w / (per + 1), pitchV = r.h / (per + 1);
  let legs = '';
  nets.forEach((net, i) => {
    const s = sides === 2 ? (i < per ? 3 : 1) : Math.floor(i / per), k = i % per;
    // a net's name as long as the room on its side allows (top, right, bottom, left), never a word cut
    const lbl = o.label === false ? '' : ((t: string) => (t.length > 2 && textW(t) <= Math.min(97, o.room?.[s] ?? 97) ? t : ''))(fitWords(plain(net), Math.min(97, o.room?.[s] ?? 97), 'vm'));
    if (s === 0) { const x = r.x + pitchH * (k + 1); legs += \`M\${n1(x)} \${n1(r.y - leg)}v\${leg}\`; if (lbl) out.push(TR(x + 2.5, r.y - leg - 3, lbl, 'vm')); }
    if (s === 1) { const y = r.y + pitchV * (k + 1); legs += \`M\${n1(r.x + r.w)} \${n1(y)}h\${leg}\`; if (lbl) out.push(T(r.x + r.w + leg + 3, y + 2.5, lbl)); }
    if (s === 2) { const x = r.x + r.w - pitchH * (k + 1); legs += \`M\${n1(x)} \${n1(r.y + r.h)}v\${leg}\`; if (lbl) out.push(T(x + 2.5, r.y + r.h + leg + 3, lbl, 'vm', '', \` transform="rotate(90 \${n1(x + 2.5)} \${n1(r.y + r.h + leg + 3)})"\`)); }
    if (s === 3) { const y = r.y + r.h - pitchV * (k + 1); legs += \`M\${n1(r.x - leg)} \${n1(y)}h\${leg}\`; if (lbl) out.push(T(r.x - leg - 3, y + 2.5, lbl, 'vm', 'end')); }
  });
  const c = Math.min(8, r.w * 0.08), big = r.w > 90 && r.h > 50;
  const body = \`<path class="\${o.cls ?? 'vb-body'}" d="M\${n1(r.x + c)} \${n1(r.y)}H\${n1(r.x + r.w)}V\${n1(r.y + r.h)}H\${n1(r.x)}V\${n1(r.y + c)}Z"/>\`;
  const marks: string[] = [\`<circle class="vb-dot" cx="\${n1(r.x + c + 5)}" cy="\${n1(r.y + c + 4)}" r="2.2"/>\`, ring(r.x + r.w - 7, r.y + r.h - 7, 2.6)];
  const lines: Array<[string, string]> = [[name, r.w > 150 ? 'vs2' : 'vt']];
  if (sub) lines.push([sub, 'vm']);
  if (big) lines.push([\`\${yyww} · \${lotOf(name)}\`, 'vm']);
  const fitIn = (t: string, cls: string, max: number): [string, string, string] => {
    if (textW(t, cls) <= max) return [t, cls, ''];
    if (textW(t, 'vm') <= max) return [t, 'vm', ''];
    const fs = (7.5 * max) / textW(t, 'vm');
    return fs >= 4.6 ? [t, 'vm', \` style="font-size:\${n1(fs)}px"\`] : [fitWords(t, max, 'vm'), 'vm', ''];
  };
  const top = r.y + (big ? 20 : 3), bot = r.y + r.h - (big ? 16 : 3), room = bot - top;
  const shown = lines.map(([t, cls]) => fitIn(t, cls, r.w - 6)).filter((_, i) => i === 0 || room > 12 + i * 10);
  const lh = Math.min(12, room / Math.max(1, shown.length)), y0 = top + room / 2 - ((shown.length - 1) * lh) / 2 + 3;
  shown.forEach(([t, cls, ex], i) => marks.push(T(r.x + r.w / 2, y0 + i * lh, t, cls, 'middle', ex)));
  if (big) {
    marks.push(box({ x: r.x + c + 12, y: r.y + 5, w: 22, h: 10 }, 'vb-die', 1), T(r.x + c + 23, r.y + 12.5, 'BDP', 'vm', 'middle'));
    marks.push(ring(r.x + r.w - 14, r.y + 10, 5), T(r.x + r.w - 14, r.y + 12.5, 'e3', 'vm', 'middle'));
  }
  const cy = { x: r.x - leg - 5, y: r.y - leg - 5, w: r.w + 2 * leg + 10, h: r.h + 2 * leg + 10 };
  // the legs and their names stay clear of the cables' headers
  const lw = o.label === false ? 0 : Math.max(0, ...nets.map((n) => plain(n).slice(0, 18).length)) * 5.4, ex = leg + 4 + lw;
  P.keep.push(sides === 2 ? { x: r.x - ex, y: r.y - 2, w: r.w + 2 * ex, h: r.h + 4 } : { x: r.x - ex, y: r.y - ex, w: r.w + 2 * ex, h: r.h + 2 * ex });
  const yard = sides === 4 || big ? box(cy, 'vb-keep', 2) : '';
  const fid = big ? [[cy.x - 8, cy.y - 8], [cy.x + cy.w + 8, cy.y + cy.h + 8]].map(([x, y]) => \`<circle class="vb-dot" cx="\${n1(x)}" cy="\${n1(y)}" r="1.8"/>\${ring(x, y, 4.5)}\`).join('') : '';
  const inner = \`\${yard}\${fid}\${path(legs)}\${body}\${marks.join('')}\`;
  SOL({ k: 'chip', r, h: big ? 6 : 4.5, legs: sides, n: nets.length, marks: lines.map(([t]) => t), id: o.id, big });
  return (o.id ? \`<g class="vb-part" data-part="\${esc(o.id)}">\${inner}</g>\` : inner) + out.join('');
}

/** A ball grid seen through its package. */
function bga(r: R, n: number): string {
  const p = Math.min(r.w, r.h) / (n + 1);
  let d = '';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (n > 8 && i > 2 && j > 2 && i < n - 3 && j < n - 3 && (i + j) % 3) continue; // the centre thinned, as power balls are
    d += circ(r.x + p * (i + 1), r.y + p * (j + 1), Math.max(0.9, p * 0.24));
  }
  SOL({ k: 'chip', r, h: 3.5, legs: 0, n: 0, marks: [] });
  return box(r, 'vb-body', 3) + path(d, 'vb-balls');
}
const resistor = (x: number, y: number, label: string, v = false) => (SOL({ k: 'small', kind: 'res', x, y, w: v ? 6 : 14, h: v ? 14 : 6 }), v)
  ? path(\`M\${n1(x)} \${n1(y - 11)}v4M\${n1(x)} \${n1(y + 7)}v4\`) + box({ x: x - 3, y: y - 7, w: 6, h: 14 }, 'vb-small') + T(x + 6, y + 3, label)
  : path(\`M\${n1(x - 11)} \${n1(y)}h4M\${n1(x + 7)} \${n1(y)}h4\`) + box({ x: x - 7, y: y - 3, w: 14, h: 6 }, 'vb-small') + T(x - 11, y - 6, label);
const capacitor = (x: number, y: number, label: string) => (SOL({ k: 'small', kind: 'cap', x, y, w: 10, h: 6 }), path(\`M\${n1(x - 2.5)} \${n1(y - 7)}v14M\${n1(x + 2.5)} \${n1(y - 7)}v14M\${n1(x - 10)} \${n1(y)}h7.5M\${n1(x + 2.5)} \${n1(y)}h7.5\`) + T(x - 10, y - 9, label));
const can = (x: number, y: number, r: number, label: string) => (SOL({ k: 'cyl', c: { x, y }, r, h: r * 1.5, top: 'vent' }), ring(x, y, r, 'vb-body') + ring(x, y, r * 0.72) + path(\`M\${n1(x - r)} \${n1(y + r * 0.5)}h\${n1(2 * r)}\`) + T(x - 3, y - 2, '+') + T(x - r, y - r - 5, label));
function inductor(r: R, label: string): string {
  const loops = Math.max(3, Math.floor(r.w / 9)), lw = (r.w - 12) / loops;
  let d = '';
  for (let k = 0; k < loops; k++) d += \`M\${n1(r.x + 6 + k * lw)} \${n1(r.y + r.h * 0.72)}c0 \${n1(-r.h * 0.5)} \${n1(lw)} \${n1(-r.h * 0.5)} \${n1(lw)} 0\`;
  SOL({ k: 'box', r, h: Math.min(r.w, r.h) * 0.55, round: 3, top: 'coil' });
  return box(r, 'vb-body', 3) + path(d) + T(r.x, r.y - 5, label);
}
/** A can of shielding, its lid pierced in a grid. */
function shield(r: R, label: string): string {
  let d = '';
  for (let x = r.x + 8; x < r.x + r.w - 4; x += 7) for (let y = r.y + 8; y < r.y + r.h - 4; y += 7) d += circ(x, y, 0.9);
  SOL({ k: 'box', r, h: 5, round: 1.5, top: 'perf' });
  return box(r, 'vb-body', 2) + box({ x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, 'vb-die', 1) + path(d, 'vb-balls') + T(r.x, r.y - 5, label);
}
/** A square of data, the part's serial, drawn from its name. */
function matrix(x: number, y: number, s: number, seed: string): string {
  const n = 12, c = s / n, rand = rng([...seed].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
  let d = \`M\${n1(x)} \${n1(y)}h\${n1(c)}v\${n1(s)}h\${n1(-c)}zM\${n1(x)} \${n1(y + s - c)}h\${n1(s)}v\${n1(c)}h\${n1(-s)}z\`;
  for (let i = 1; i < n; i++) for (let j = 0; j < n - 1; j++) if ((j === 0 && i % 2 === 0) || (i === n - 1 && j % 2 === 1) || (i < n - 1 && j > 0 && rand() < 0.45)) d += \`M\${n1(x + i * c)} \${n1(y + j * c)}h\${n1(c)}v\${n1(c)}h\${n1(-c)}z\`;
  return path(d, 'vb-balls');
}
/** Gold fingers along an edge. */
function fingers(x: number, y: number, len: number, along: 'x' | 'y', n: number, depth = 12, notch = -1): string {
  let s = '';
  const p = len / n;
  for (let i = 0; i < n; i++) {
    if (i === notch) continue;
    s += along === 'x' ? \`<rect class="vb-finger" x="\${n1(x + i * p + p * 0.2)}" y="\${n1(y)}" width="\${n1(p * 0.6)}" height="\${depth}"/>\` : \`<rect class="vb-finger" x="\${n1(x)}" y="\${n1(y + i * p + p * 0.2)}" width="\${depth}" height="\${n1(p * 0.6)}"/>\`;
  }
  return s;
}
/** A heat pipe: a tube bent along points, drawn as its two walls. */
const pipe = (d: string, w = 9) => \`<path class="vb-pipe-o" style="stroke-width:\${w}px" d="\${d}"/><path class="vb-pipe-i" style="stroke-width:\${w - 2}px" d="\${d}"/>\`;
/** Fins in a stack, one line each. */
function fins(r: R, n: number, along: 'x' | 'y' = 'x', stand = 0): string {
  if (stand) { SOL({ k: 'fins', r, n, along, h: stand }); if (P.solid) return box(r, 'vb-body', 2); }
  let d = '';
  for (let i = 0; i < n; i++) d += along === 'x' ? \`M\${n1(r.x + ((i + 0.5) * r.w) / n)} \${n1(r.y + 2)}V\${n1(r.y + r.h - 2)}\` : \`M\${n1(r.x + 2)} \${n1(r.y + ((i + 0.5) * r.h) / n)}H\${n1(r.x + r.w - 2)}\`;
  return box(r, 'vb-body', 2) + path(d, 'vb-fin');
}

/** A curve through points (Catmull-Rom, as cubic Béziers). */
function smooth(pts: Pt[], move = true): string {
  let d = move ? \`M\${n1(pts[0].x)} \${n1(pts[0].y)}\` : '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += \`C\${n1(p1.x + (p2.x - p0.x) / 6)} \${n1(p1.y + (p2.y - p0.y) / 6)} \${n1(p2.x - (p3.x - p1.x) / 6)} \${n1(p2.y - (p3.y - p1.y) / 6)} \${n1(p2.x)} \${n1(p2.y)}\`;
  }
  return d;
}

/** A fan seen from above, as a drawing of one: its frame and screw bosses, the shroud, the four struts that carry the
 *  motor, swept blades with their camber and leading edge, the hub with its label running round it, the lead to its
 *  plug. The rotor turns (verso.ts) as fast as the panel is scrolled. */
function fan(c: Pt, S: number, id: string, o: { blades?: number; frame?: boolean; label?: string; z?: number } = {}): string {
  const h = S / 2, R = S * 0.462, rh = S * 0.168, N = o.blades ?? 9, out: string[] = [], rot: string[] = [];
  const pt = (a: number, r: number): Pt => ({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r });
  if (o.frame !== false) {
    out.push(box({ x: c.x - h, y: c.y - h, w: S, h: S }, 'vb-body', n1(S * 0.075)), box({ x: c.x - h + S * 0.022, y: c.y - h + S * 0.022, w: S * 0.956, h: S * 0.956 }, 'vb-die', n1(S * 0.06)));
    const ins = S * 0.078;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = c.x + sx * (h - ins), y = c.y + sy * (h - ins);
      P.drills += circ(x, y, S * 0.019);
      out.push(ring(x, y, S * 0.034), ring(x, y, S * 0.052, 'vb-keep'));
      // the web that carries the boss to the shroud
      const a = Math.atan2(sy, sx), p0 = pt(a, R + S * 0.03), p1 = { x: x - sx * S * 0.05, y: y - sy * S * 0.05 };
      out.push(path(\`M\${n1(p0.x)} \${n1(p0.y)}L\${n1(p1.x)} \${n1(p1.y)}\`, 'vb-thin'));
    }
  }
  out.push(ring(c.x, c.y, R + S * 0.022, 'vb-body'), ring(c.x, c.y, R + S * 0.008), ring(c.x, c.y, R + S * 0.036, 'vb-keep'));
  // the struts, under the blades, one of them carrying the lead
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2 + 0.22, w = S * 0.02, ax = Math.cos(a), ay = Math.sin(a), nx = -ay * w, ny = ax * w;
    const r0 = rh * 0.85, r1 = R + S * 0.01;
    out.push(\`<path class="vb-body" d="M\${n1(c.x + ax * r0 + nx)} \${n1(c.y + ay * r0 + ny)}L\${n1(c.x + ax * r1 + nx * 1.6)} \${n1(c.y + ay * r1 + ny * 1.6)}L\${n1(c.x + ax * r1 - nx * 1.6)} \${n1(c.y + ay * r1 - ny * 1.6)}L\${n1(c.x + ax * r0 - nx)} \${n1(c.y + ay * r0 - ny)}Z"/>\`);
    if (k === 1) out.push(path(\`M\${n1(c.x + ax * r0)} \${n1(c.y + ay * r0)}L\${n1(c.x + ax * r1)} \${n1(c.y + ay * r1)}\`, 'vb-thin'));
  }
  // the blades: swept, widening to the tip, each with its camber line and the line of its leading edge
  const span = (Math.PI * 2) / N, tip = R - S * 0.012, steps = 12;
  for (let k = 0; k < N; k++) {
    const th = k * span, lead: Pt[] = [], trail: Pt[] = [], mid: Pt[] = [], edge: Pt[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, r = rh + (tip - rh) * t, a = th + 0.66 * Math.pow(t, 0.8), w = span * (0.46 + 0.3 * Math.sin(t * Math.PI * 0.5));
      lead.push(pt(a, r)); trail.push(pt(a - w, r)); mid.push(pt(a - w * 0.52, r)); edge.push(pt(a - w * 0.14, r));
    }
    const d = smooth(lead) + \`A\${n1(tip)} \${n1(tip)} 0 0 0 \${n1(trail[steps].x)} \${n1(trail[steps].y)}\` + smooth([...trail].reverse(), false) + \`A\${n1(rh)} \${n1(rh)} 0 0 1 \${n1(lead[0].x)} \${n1(lead[0].y)}Z\`;
    rot.push(\`<path class="vb-blade" d="\${d}"/>\`, path(smooth(mid.slice(1)), 'vb-thin'), path(smooth(edge.slice(2)), 'vb-thin'));
  }
  // the hub, its label running round it
  P.defs.push(\`<path id="hub-\${id}" d="M\${n1(c.x - rh * 0.7)} \${n1(c.y)}a\${n1(rh * 0.7)} \${n1(rh * 0.7)} 0 1 1 \${n1(rh * 1.4)} 0a\${n1(rh * 0.7)} \${n1(rh * 0.7)} 0 1 1 \${n1(-rh * 1.4)} 0"/>\`);
  rot.push(ring(c.x, c.y, rh, 'vb-body'), ring(c.x, c.y, rh * 0.86), ring(c.x, c.y, rh * 0.5),
    \`<text class="vm"><textPath href="#hub-\${id}">\${esc(o.label ?? 'BDP · DC BRUSHLESS · 12 V · 0.30 A · 9 BLADES ·')}</textPath></text>\`,
    T(c.x, c.y + 3.5, 'BDP', 'vt', 'middle'), \`<circle class="vb-dot" cx="\${n1(c.x + rh * 0.3)}" cy="\${n1(c.y + rh * 0.3)}" r="1.4"/>\`);
  P.fans.push({ id, c });
  SOL({ k: 'fan', c, S, blades: N, frame: o.frame !== false, id, z: o.z ?? 0 });
  // the lead out of the frame to its plug
  const la = Math.PI / 4 + Math.PI / 2 + 0.22, lo = pt(la, h * 1.32), li = pt(la, R + S * 0.02);
  const plug = { x: lo.x - 22, y: lo.y + 10, w: 44, h: 14 };
  if (!P.solid) out.push(path(\`M\${n1(li.x - 3)} \${n1(li.y)}L\${n1(lo.x - 3)} \${n1(lo.y + 10)}M\${n1(li.x)} \${n1(li.y)}L\${n1(lo.x)} \${n1(lo.y + 10)}M\${n1(li.x + 3)} \${n1(li.y)}L\${n1(lo.x + 3)} \${n1(lo.y + 10)}\`, 'vb-thin'),
    box(plug, 'vb-body', 1.5) + fingers(plug.x + 2, plug.y + 3, 40, 'x', 4, 8), T(plug.x + plug.w + 6, plug.y + 10, \`\${id.toUpperCase()} · 4-PIN · PWM\`), T(plug.x + plug.w + 6, plug.y + 22, '冷却ファン', 'vj'));
  // which way it turns, and where the air goes
  const ra = R + S * 0.07;
  out.push(path(\`M\${n1(pt(-1.9, ra).x)} \${n1(pt(-1.9, ra).y)}A\${n1(ra)} \${n1(ra)} 0 0 1 \${n1(pt(-1.2, ra).x)} \${n1(pt(-1.2, ra).y)}\`, 'vb-thin'));
  const ah = pt(-1.2, ra), at = pt(-1.27, ra - 5), at2 = pt(-1.27, ra + 5);
  out.push(path(\`M\${n1(at.x)} \${n1(at.y)}L\${n1(ah.x)} \${n1(ah.y)}L\${n1(at2.x)} \${n1(at2.y)}\`, 'vb-thin'), T(pt(-1.55, ra + 10).x, pt(-1.55, ra + 10).y, 'CW'));
  if (P.solid) return out.join('');
  return out.join('') + \`<g class="vb-rotor" data-fan="\${id}" style="transform-origin:\${n1(c.x)}px \${n1(c.y)}px">\${rot.join('')}</g>\`;
}

/** A cable's header as it is printed: its outline, three pads, the dot by pin 1, its name on the side away from the plug's
 *  neighbours, reading outward. f places a point s along the plug's way out and u across it. */
function header(f: (s: number, u: number) => Pt, name: string): string {
  const q = (pts: Pt[]) => 'M' + pts.map((p) => \`\${n1(p.x)} \${n1(p.y)}\`).join('L') + 'Z', one = f(-4, -2.5), lab = f(5, 10.5), side = f(0, 1).x - f(0, 0).x;
  const label = Math.abs(side) > 0.5 ? T(lab.x, lab.y + 2.5, name, 'vm', side > 0 ? 'start' : 'end') : T(lab.x, f(0, 1).y > f(0, 0).y ? lab.y + 6 : lab.y - 1, name, 'vm', 'middle');
  return path(q([f(-1.5, -8.5), f(10, -8.5), f(10, 8.5), f(-1.5, 8.5)]), 'vb-keep') + path([-2.5, 0, 2.5].map((u) => { const c = f(2.4, u); return circ(c.x, c.y, 0.9); }).join('')) +
    \`<circle class="vb-dot" cx="\${n1(one.x)}" cy="\${n1(one.y)}" r="0.8"/>\` + label;
}

/** Where a part built in three dimensions stands on its board (for the cables to keep clear of it). */
function standsOn(s: Solid): R | null {
  if (s.k === 'chip' || s.k === 'box' || s.k === 'stadium' || s.k === 'fins' || s.k === 'ihs' || s.k === 'dip' || s.k === 'socket' || s.k === 'slot' || s.k === 'hdr' || s.k === 'rail' || s.k === 'm2' || s.k === 'psu' || s.k === 'rad' || s.k === 'vcard' || s.k === 'dimm' || s.k === 'heatsink' || s.k === 'screen') return s.r;
  if (s.k === 'pump') return { x: s.c.x - s.r, y: s.c.y - s.r, w: 2 * s.r, h: 2 * s.r };
  if (s.k === 'cyl' || s.k === 'knob') return { x: s.c.x - s.r, y: s.c.y - s.r, w: 2 * s.r, h: 2 * s.r };
  if (s.k === 'fan') return { x: s.c.x - s.S / 2, y: s.c.y - s.S / 2, w: s.S, h: s.S };
  if (s.k === 'shroud') { const xs = s.pts.map((p) => p.x), ys = s.pts.map((p) => p.y); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; }
  return null;
}

/** The cooler's stack seen from the side and taken apart along its axis, every piece named by a balloon. */
function exploded(r: R, items: Array<[string, string]>): string {
  // the stack as wide as it can be and stay clear of the balloons' names at the right
  const out: string[] = [], cx = r.x + r.w * 0.42, W = Math.min(r.w * 0.78, 2 * (r.x + r.w - (r.w > 420 ? 150 : 96) - 22 - cx));
  const gap = Math.max(14, (r.h - 260) / 8);
  let y = r.y + r.h;
  const place = (h: number) => { y -= h; const top = y; y -= gap; return top; };
  const ys: number[] = [];
  // the board
  let t = place(10); ys.push(t + 5);
  out.push(box({ x: cx - W / 2, y: t, w: W, h: 10 }, 'vb-body'));
  for (let i = 0; i < 9; i++) { const x0 = cx - W / 2 + 10 + i * (W / 9); if (x0 + 12 < r.x + r.w - (r.w > 420 ? 150 : 96) - 8) out.push(box({ x: x0, y: t - 5, w: 12, h: 5 }, 'vb-small')); }
  // the socket, its pins
  t = place(18); ys.push(t + 9);
  out.push(box({ x: cx - W * 0.22, y: t, w: W * 0.44, h: 18 }, 'vb-body', 2), path(Array.from({ length: 24 }, (_, i) => \`M\${n1(cx - W * 0.2 + (i * W * 0.4) / 23)} \${n1(t + 18)}v6\`).join('')));
  // the processor: substrate and lid
  t = place(18); ys.push(t + 9);
  out.push(box({ x: cx - W * 0.19, y: t + 10, w: W * 0.38, h: 8 }, 'vb-body'), box({ x: cx - W * 0.15, y: t, w: W * 0.3, h: 10 }, 'vb-body', 2));
  // the paste
  t = place(4); ys.push(t + 2);
  out.push(box({ x: cx - W * 0.12, y: t, w: W * 0.24, h: 4 }, 'vb-keep'));
  // the base, and the pipes that leave it
  t = place(16); ys.push(t + 8);
  const base = t;
  out.push(box({ x: cx - W * 0.18, y: t, w: W * 0.36, h: 16 }, 'vb-body', 2));
  // the fins
  const fh = Math.max(90, r.h * 0.26);
  t = place(fh); ys.push(t + fh / 2);
  const fr = { x: cx - W * 0.42, y: t, w: W * 0.84, h: fh };
  for (let i = 0; i < 4; i++) {
    const x = cx - W * 0.12 + i * W * 0.08, spread = (i - 1.5) * W * 0.12;
    out.push(pipe(\`M\${n1(x)} \${n1(base + 8)}V\${n1(fr.y + fr.h + 10)}Q\${n1(x)} \${n1(fr.y + fr.h - 10)} \${n1(x + spread * 0.5)} \${n1(fr.y + fr.h - 30)}L\${n1(x + spread)} \${n1(fr.y + 6)}\`, 8));
  }
  out.push(fins(fr, Math.floor(fh / 4.2), 'y'));
  ys.push(fr.y + fr.h + 12);
  // the fan, on its side
  t = place(26); ys.push(t + 13);
  out.push(box({ x: cx - W * 0.4, y: t, w: W * 0.8, h: 26 }, 'vb-body', 3), box({ x: cx - W * 0.07, y: t - 4, w: W * 0.14, h: 34 }, 'vb-body', 4));
  let zig = \`M\${n1(cx - W * 0.37)} \${n1(t + 13)}\`;
  for (let i = 0; i < 18; i++) zig += \`L\${n1(cx - W * 0.37 + ((i + 0.5) * W * 0.74) / 18)} \${n1(t + (i % 2 ? 5 : 21))}\`;
  out.push(path(zig, 'vb-thin'));
  // the axis it all comes apart along, and the arrows of its assembly
  out.push(path(\`M\${n1(cx)} \${n1(r.y - 6)}V\${n1(r.y + r.h + 6)}\`, 'vb-axis'));
  for (const sx of [-1, 1]) { const x = cx + sx * W * 0.46; out.push(path(\`M\${n1(x)} \${n1(t + 10)}V\${n1(r.y + r.h - 20)}M\${n1(x - 3)} \${n1(r.y + r.h - 27)}L\${n1(x)} \${n1(r.y + r.h - 20)}L\${n1(x + 3)} \${n1(r.y + r.h - 27)}\`, 'vb-thin')); }
  // the balloons, from the bottom up, their names beside them
  const bx = r.x + r.w - (r.w > 420 ? 150 : 96);
  const order = [...ys].reverse();
  order.forEach((yy, i) => {
    const by = r.y + 10 + (i * (r.h - 20)) / Math.max(1, order.length - 1);
    out.push(balloon(bx, by, i + 1, cx + W * 0.2, yy));
    const it = items[i];
    if (it) out.push(T(bx + 16, by - 1, it[0], 'vt'), r.w > 420 ? T(bx + 16, by + 10, it[1]) : '');
  });
  return out.join('');
}

/** Lanes of a logic analyser: each a signal high while its name holds, a clock if it is one, on a ruled time base. */
interface Lane { name: string; sub?: string; on?: Array<[number, number]>; clock?: number; marks?: Array<[number, string]>; bus?: Array<[number, number, string]> }
function timing(r: R, lanes: Lane[], t0: number, t1: number, ticks: Array<[number, string]>): string {
  const out: string[] = [], lw = Math.min(190, r.w * 0.24), x0 = r.x + lw, xw = r.w - lw, lh = r.h / lanes.length;
  const X = (t: number) => x0 + ((t - t0) / (t1 - t0)) * xw;
  for (const [t, label] of ticks) out.push(path(\`M\${n1(X(t))} \${n1(r.y - 3)}V\${n1(r.y + r.h)}\`, 'vb-gridd'), T(X(t) + 2, r.y - 5, label));
  lanes.forEach((ln, i) => {
    const y = r.y + i * lh, hi = y + lh * 0.28, lo = y + lh * 0.74;
    out.push(T(r.x, y + lh * 0.5 - (ln.sub ? 2 : -3), clipC(plain(ln.name), 24), 'vt'));
    if (ln.sub) out.push(T(r.x, y + lh * 0.5 + 10, clipC(plain(ln.sub), 34)));
    out.push(path(\`M\${n1(r.x)} \${n1(y + lh)}H\${n1(r.x + r.w)}\`, 'vb-gridd'));
    if (ln.bus) {
      for (const [a, b, label] of ln.bus) {
        const xa = X(a), xb = X(b), m = (hi + lo) / 2;
        out.push(path(\`M\${n1(xa)} \${n1(m)}L\${n1(xa + 4)} \${n1(hi)}H\${n1(xb - 4)}L\${n1(xb)} \${n1(m)}L\${n1(xb - 4)} \${n1(lo)}H\${n1(xa + 4)}Z\`, 'vb-wavei'));
        // its name whole, set smaller where the stretch is short (never cut: under 5.4 px it is left off)
        const nm = plain(label), w0 = textW(nm, 'vm'), fs = Math.min(7.5, (7.5 * (xb - xa - 10)) / Math.max(1, w0));
        if (fs >= 5.4) out.push(T((xa + xb) / 2, m + fs * 0.4, nm, 'vm', 'middle', fs < 7.5 ? \` style="font-size:\${n1(fs)}px"\` : ''));
      }
      return;
    }
    let d = \`M\${n1(x0)} \${n1(lo)}\`;
    if (ln.clock) { const n = Math.max(2, Math.round((t1 - t0) / ln.clock)) * 2; for (let k = 0; k < n; k++) d += \`H\${n1(x0 + ((k + 1) * xw) / n)}V\${n1(k % 2 ? lo : hi)}\`; }
    else { for (const [a, b] of ln.on ?? []) { const xa = X(a), xb = X(b); d += \`H\${n1(xa)}L\${n1(xa + 3)} \${n1(hi)}H\${n1(xb - 3)}L\${n1(xb)} \${n1(lo)}\`; } d += \`H\${n1(x0 + xw)}\`; }
    out.push(path(d, 'vb-wavei'));
    for (const [t, m] of ln.marks ?? []) out.push(T(X(t) + 5, hi - 3, m));
  });
  return out.join('');
}
/** Bytes as they are stored: address, sixteen to a line in hexadecimal, and the same as text. */
function hexdump(x: number, y: number, text: string, addr: number, lh = 12, cols = 16): string {
  const bytes = [...new TextEncoder().encode(text)], out: string[] = [];
  for (let i = 0; i < bytes.length; i += cols) {
    const row = bytes.slice(i, i + cols);
    const hx = row.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ').padEnd(cols * 3 - 1, ' ');
    const as = row.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    out.push(T(x, y + (i / cols) * lh, \`\${hex(addr + i, 4)}  \${hx}  |\${as}|\`, 'vm vb-pre'));
  }
  return out.join('');
}
/** A window of the site's own source: framed here, filled by verso.ts with the lines that make this part of the site. */
function listing(r: R, file: string, find: string, n?: number): string {
  // read on a screen of its own: a graphic LCD module in its frame, the code running on it (verso.ts steps through it)
  const id = \`rom\${P.listings.length}-\${P.ch || 'x'}-lcd\`;
  P.listings.push({ file, find, n: n ?? Math.max(4, Math.floor((r.h - 30) / 13)), r: { x: r.x + 8, y: r.y + 24, w: r.w - 16, h: r.h - 30 }, id: file === 'verso.ts' ? 'rom-lcd' : id });
  if (file !== 'verso.ts') SOL({ k: 'screen', r, glass: { x: r.x + 10, y: r.y + 12, w: r.w - 20, h: r.h - 24 }, id });
  return box(r, 'vb-body', 3) + path(\`M\${n1(r.x)} \${n1(r.y + 18)}H\${n1(r.x + r.w)}\`, 'vb-thin') + T(r.x + 8, r.y + 12, \`ROM · \${file} · \${find.replace(/[({].*$/, '').trim()}\`, 'vm') + T(r.x + r.w - 8, r.y + 12, 'READ ONLY · 読出専用', 'vm', 'end');
}

// ── The printed tables: what each kind holds, set on the board for what it is for ─────────
// A sheet is not a card: a drawing's title sheet has its frame and zones, a datasheet its band and its pin table, a
// register map its bit fields, a bill of materials its columns, an engineering note its fields and its seal, a tag its
// punched hole and its code, a strip its vertical title. Their words are the site's.
type Row = { cells: string[]; go?: string; ch?: string; href?: string; work?: boolean; num?: number[] };
export type SheetKind =
  | { kind: 'title'; no: string; t: string; jp: string; d: string; calls?: Array<[string, string]>; sheet: string; block?: boolean }
  | { kind: 'data'; band: string; pn: string; sub: string; features: string[]; apps: string[]; pins: Array<[string, string, string, string]>; jp: string; calls?: Array<[string, string]> }
  | { kind: 'map'; t: string; jp: string; bits: Array<[string, number]>; head: string[]; rows: Row[]; calls?: Array<[string, string]> }
  | { kind: 'bom'; t: string; jp: string; head: string[]; rows: Row[]; foot?: string; calls?: Array<[string, string]> }
  | { kind: 'note'; no: string; subj: string; jp: string; notes: string[]; checks?: Array<[string, boolean]>; calls?: Array<[string, string]> }
  | { kind: 'tag'; code: string; jp: string; line: string; back?: string[] }
  | { kind: 'strip'; jp: string; en: string; rows: Array<[string, string]> }
  | { kind: 'card'; k: string; n: string; unit: string; line: string; jp: string };

/** The site's own words, to mark the parts with: its cases, the places of its work, the words of its cover. */
const WORDS = () => [...Object.values(cases).map((c) => plain(c.name)), ...(story.route?.stops ?? []).map((s) => plain(s.name)), ...plain(say()).split(/[\\s,.]+/).filter((w) => w.length > 2)];
/** A barcode drawn from a word, as rules of ink on the board. */
const barcode = (x: number, y: number, w: string, width = 110, height = 24) => {
  const r = rng([...w].reduce((a, c) => a * 31 + c.charCodeAt(0), 11));
  let d = '', u = 0;
  while (u < width - 3) { const b = 1 + Math.floor(r() * 3); d += \`M\${n1(x + u)} \${n1(y)}h\${b}v\${height}h\${-b}z\`; u += b + 1 + Math.floor(r() * 2); }
  return path(d, 'vb-dot');
};
/** Words broken into lines of at most n characters. */
const wrap = (s: string, n: number) => {
  const out: string[] = [];
  let line = '';
  for (const w of s.split(/\\s+/)) { if (line && (line + ' ' + w).length > n) { out.push(line); line = w; } else line = line ? \`\${line} \${w}\` : w; }
  if (line) out.push(line);
  return out;
};
/** A line kept to n letters: its last parts dropped (at its dots, then its words), never a word cut. */
const clipC = (s: string, n: number) => {
  if (s.length <= n) return s;
  const seg = s.split(' · ');
  while (seg.length > 1 && seg.join(' · ').length > n) seg.pop();
  const ws = seg.join(' · ').split(' ');
  while (ws.length > 1 && ws.join(' ').length > n) ws.pop();
  const t = ws.join(' ').replace(/[\\s·–,:-]+$/, '');
  return t.length <= n ? t : t.slice(0, n);
};
const cut = clipC;
/** A name on two lines of n letters: whole words on the first, the rest on the second, made to fit. */
const wrap2 = (s: string, n: number): [string, string] => {
  const ws = s.split(' ');
  let a = '';
  while (ws.length && (a ? a.length + 1 : 0) + ws[0].length <= n) a = a ? \`\${a} \${ws.shift()}\` : ws.shift()!;
  return a ? [a, clipC(ws.join(' '), n)] : [clipC(s, n), ''];
};
/** What a row asks for when it is pressed: a case, a chapter of the panel, a way out, Work. */
const askOf = (r: Row) => (r.go ? \`go:\${r.go}\` : r.ch ? \`ch:\${r.ch}\` : r.href ? \`href:\${r.href}\` : r.work ? 'work' : '');
let ctlN = 0;
/** A thing the probe works: listed for the machine, its hit drawn over everything. */
const ctl = (c: Omit<Ctl, 'ch'>) => {
  P.ctls.push({ ...c, ch: P.ch });
  P.hits.push(\`<rect class="vb-hit" data-ctl="\${esc(c.id)}" x="\${n1(c.r.x)}" y="\${n1(c.r.y)}" width="\${n1(c.r.w)}" height="\${n1(c.r.h)}"/>\`);
};
/** His seal: a red ring with his name in katakana, read down. */
const hanko = (x: number, y: number, r = 17) => \`<circle class="vb-seal" cx="\${n1(x)}" cy="\${n1(y)}" r="\${r}"/><circle class="vb-seal" cx="\${n1(x)}" cy="\${n1(y)}" r="\${r - 2.5}"/><text class="vj vb-sealt" x="\${n1(x)}" y="\${n1(y - 9)}" style="writing-mode:vertical-rl">ブラズ</text>\`;
/** The third-angle projection mark, as drawings carry it. */
const third = (x: number, y: number) => path(\`M\${n1(x + 1)} \${n1(y + 4)}L\${n1(x + 17)} \${n1(y + 7)}V\${n1(y + 13)}L\${n1(x + 1)} \${n1(y + 16)}Z\`, 'vb-cut') + ring(x + 32, y + 10, 7, 'vb-cut') + ring(x + 32, y + 10, 3, 'vb-cut') + path(\`M\${n1(x)} \${n1(y + 10)}H\${n1(x + 44)}\`, 'vb-axis');

/** A table printed where a sheet used to lie: what each sheet said, set on the board in its micro type, its rows working
 *  (a row that asks for something takes the probe). Returns the height it took. */
function panel(s: SheetKind, x: number, y: number, w: number): number {
  const out: string[] = [], pad = 14, ix = x + pad, iw = w - 2 * pad, cw = 5.75, rowH = 16;
  let yy = y + pad;
  const rule = (cls = 'vb-thin') => out.push(path(\`M\${n1(ix)} \${n1(yy)}H\${n1(ix + iw)}\`, cls));
  const head = (t: string, jp: string) => { out.push(T(ix, yy + 13, t.toUpperCase(), 'vh'), T(ix + iw, yy + 12, jp, 'vj', 'end')); yy += 22; rule(); yy += 8; };
  const calls = (cs?: Array<[string, string]>) => {
    for (const [id, l] of cs ?? []) {
      const n = (cs ?? []).findIndex((c) => c[0] === id) + 1;
      out.push(\`<g class="vb-row">\${ring(ix + 9, yy + 9, 8.5)}\${T(ix + 9, yy + 12, String(n), 'vm', 'middle')}\${T(ix + 26, yy + 13, cut(l, Math.floor((iw - 30) / 7)), 'vd')}</g>\`);
      ctl({ id: \`call-\${ctlN++}\`, kind: 'call', r: { x: ix - 4, y: yy - 1, w: iw + 8, h: 20 }, label: l, act: \`part:\${id}\` });
      yy += 22;
    }
    if (cs?.length) yy += 4;
  };
  const table = (heads: string[], rows: Row[], fr: number[]) => {
    const xs = fr.map((_, i) => fr.slice(0, i).reduce((a, f) => a + f, 0) * iw);
    out.push(...heads.map((h, i) => (rows.some((r) => r.num?.includes(i)) ? T(ix + xs[i] + fr[i] * iw - 6, yy + 8, h.toUpperCase(), 'vm', 'end') : T(ix + xs[i], yy + 8, h.toUpperCase(), 'vm'))));
    yy += 13; rule();
    const lines = (c: string, n: number) => {
      const ls: string[] = [];
      for (const w of c.split(' ')) { const l = ls[ls.length - 1]; if (l !== undefined && (l + ' ' + w).length <= n) ls[ls.length - 1] = \`\${l} \${w}\`; else ls.push(w.length > n ? cut(w, n) : w); }
      if (ls.length > 3) { ls.length = 3; ls[2] = \`\${ls[2].replace(/[,;:·]?\\s*$/, '')} …\`; }
      return ls;
    };
    for (const r of rows) {
      const sets = r.cells.map((c, i) => (r.num?.includes(i) ? [cut(c, Math.floor((fr[i] * iw - 8) / cw))] : lines(c, Math.floor((fr[i] * iw - 8) / cw))));
      const rh = rowH + (Math.max(...sets.map((x) => x.length)) - 1) * 12;
      const cells = sets.map((ls, i) => ls.map((t, j) => (r.num?.includes(i) ? T(ix + xs[i] + fr[i] * iw - 6, yy + 11.5 + j * 12, t, 'vt', 'end') : T(ix + xs[i], yy + 11.5 + j * 12, t, 'vt'))).join(''));
      const act = askOf(r);
      out.push(\`<g class="vb-row">\${cells.join('')}</g>\`, path(\`M\${n1(ix)} \${n1(yy + rh)}H\${n1(ix + iw)}\`, 'vb-thinner'));
      if (act) ctl({ id: \`row-\${ctlN++}\`, kind: 'row', r: { x: ix - 4, y: yy, w: iw + 8, h: rh }, label: r.cells.join(' · '), act });
      yy += rh;
    }
    yy += 6;
  };
  const frame = (h: number, double = false) => {
    out.unshift(box({ x, y, w, h }, 'vb-panf', 3) + (double ? box({ x: x + 4, y: y + 4, w: w - 8, h: h - 8 }, 'vb-pan', 1) : ''));
    if (!P.solid) for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) out.unshift(path(\`M\${n1(cx - 6)} \${n1(cy)}h12M\${n1(cx)} \${n1(cy - 6)}v12\`, 'vb-thinner'));
  };
  if (s.kind === 'title') {
    yy += 8;
    out.push(...[1, 2, 3, 4, 5, 6].map((n, i) => T(x + 18 + ((w - 36) * (i + 0.5)) / 6, y + 11, String(n), 'vm', 'middle')), ...['A', 'B', 'C', 'D', 'E'].map((n, i) => T(x + 9, y + 26 + i * 40, n, 'vm', 'middle')));
    out.push(T(ix + 6, yy + 12, \`DWG NO. \${s.no}\`, 'vm'), T(ix + iw - 4, yy + 12, \`REV \${rev()}\`, 'vm', 'end'));
    yy += 20;
    out.push(T(ix + 6, yy + 26, s.t.toUpperCase(), 'vtitle'), \`<text class="vj vjl" x="\${n1(ix + iw - 8)}" y="\${n1(yy + 4)}" style="writing-mode:vertical-rl">\${esc(s.jp)}</text>\`);
    yy += 40;
    for (const l of wrap(s.d, Math.floor((iw - 40) / 7.4))) { out.push(T(ix + 6, yy + 13, l, 'vd')); yy += 18; }
    yy += 8;
    calls(s.calls);
    if (s.block) {
      const cells: Array<[string, string]> = [['PROJECT', plain(story.name)], ['DRAWING', 'VERSO'], ['REV', rev()], ['DATE', today()], ['SCALE', '1:1'], ['SHEET', s.sheet]];
      const bw = (iw - 8) / 2;
      cells.forEach(([kk, v], i) => { const bx = ix + 4 + (i % 2) * bw, by = yy + Math.floor(i / 2) * 26; out.push(box({ x: bx, y: by, w: bw, h: 26 }, 'vb-pan'), T(bx + 6, by + 9, kk, 'vm'), T(bx + 6, by + 21, v, 'vt')); });
      yy += 78;
      out.push(box({ x: ix + 4, y: yy, w: iw - 8, h: 66 }, 'vb-pan'), T(ix + 10, yy + 12, 'SIGNED', 'vm'), \`<image href="media/verso/signature.png" x="\${n1(ix + 60)}" y="\${n1(yy + 4)}" height="58" width="\${n1(Math.min(220, iw - 80))}" preserveAspectRatio="xMinYMid meet"/>\`);
      yy += 74;
    }
    out.push(T(ix + 6, yy + 18, \`SHEET \${s.sheet}\`, 'vm'), T(ix + iw * 0.45, yy + 18, 'SCALE 1:1', 'vm'), third(ix + iw - 52, yy + 6));
    yy += 30 + pad;
    frame(yy - y, true);
  } else if (s.kind === 'data') {
    out.push(T(ix, yy + 9, s.band, 'vm'), T(ix + iw, yy + 9, \`DATASHEET · REV \${rev()}\`, 'vm', 'end'));
    yy += 14; rule('vb-thick'); yy += 8;
    out.push(T(ix, yy + 28, s.pn, 'vpn'));
    yy += 40;
    for (const l of wrap(s.sub, Math.floor(iw / 7.4))) { out.push(T(ix, yy + 13, l, 'vd')); yy += 18; }
    yy += 8;
    const col = (iw - 16) / 2, top = yy;
    out.push(T(ix, yy + 9, '1 FEATURES', 'vm'), T(ix + col + 16, yy + 9, '2 APPLICATIONS', 'vm'));
    yy += 18;
    let ya = yy, yb = yy;
    for (const f of s.features) { out.push(box({ x: ix, y: ya + 4, w: 4, h: 4 }, 'vb-dot'), T(ix + 10, ya + 9.5, cut(f, Math.floor((col - 12) / cw)), 'vt')); ya += 14; }
    for (const f of s.apps) { out.push(box({ x: ix + col + 16, y: yb + 4, w: 4, h: 4 }, 'vb-dot'), T(ix + col + 26, yb + 9.5, cut(f, Math.floor((col - 12) / cw)), 'vt')); yb += 14; }
    yy = Math.max(ya, yb, top) + 12;
    calls(s.calls);
    out.push(T(ix, yy + 9, '3 PIN FUNCTIONS', 'vm'));
    yy += 16;
    table(['Pin', 'Name', 'I/O', 'Description'], s.pins.map((p) => ({ cells: p, num: [0] })), [0.1, 0.2, 0.1, 0.6]);
    out.push(T(ix, yy + 12, s.jp, 'vj'), T(ix + iw, yy + 12, \`BDP · \${today().slice(0, 7)} · PAGE 1 / 1\`, 'vm', 'end'));
    yy += 20 + pad;
    frame(yy - y);
  } else if (s.kind === 'map') {
    head(s.t, s.jp);
    calls(s.calls);
    const total = s.bits.reduce((t, [, n]) => t + n, 0), bw = iw / total;
    for (let i = 0; i < total; i++) out.push(T(ix + bw * (i + 0.5), yy + 8, String(total - 1 - i), 'vm', 'middle'));
    yy += 12;
    let bit = total, bx = ix;
    for (const [name, n] of s.bits) { const hi = bit - 1, lo = bit - n; bit = lo; out.push(box({ x: bx, y: yy, w: bw * n, h: 30 }, 'vb-pan'), T(bx + (bw * n) / 2, yy + 13, name, 'vt', 'middle'), T(bx + (bw * n) / 2, yy + 24, \`\${hi}:\${lo}\`, 'vm', 'middle')); bx += bw * n; }
    yy += 42;
    table(s.head, s.rows, s.head.length === 3 ? [0.2, 0.3, 0.5] : s.head.map(() => 1 / s.head.length));
    yy += pad - 6;
    frame(yy - y);
  } else if (s.kind === 'bom') {
    head(s.t, s.jp);
    calls(s.calls);
    const fr = s.head.length === 5 ? [0.07, 0.11, 0.5, 0.14, 0.18] : s.head.length === 4 ? [0.14, 0.4, 0.22, 0.24] : s.head.length === 2 ? [0.24, 0.76] : [0.2, 0.36, 0.44];
    table(s.head, s.rows, fr);
    if (s.foot) { out.push(T(ix, yy + 9, s.foot, 'vm')); yy += 14; }
    yy += pad - 6;
    frame(yy - y);
  } else if (s.kind === 'note') {
    head('Engineering note', s.jp);
    const f: Array<[string, string]> = [['NO.', s.no], ['DATE', today()], ['FROM', plain(story.name)], ['SUBJECT', plain(s.subj)]];
    f.forEach(([kk, v], i) => { const bx = ix + (i % 2) * (iw / 2), by = yy + Math.floor(i / 2) * 24; out.push(box({ x: bx, y: by, w: iw / 2, h: 24 }, 'vb-pan'), T(bx + 6, by + 9, kk, 'vm'), T(bx + 6, by + 20, cut(v, Math.floor((iw / 2 - 12) / cw)), 'vt')); });
    yy += 56;
    calls(s.calls);
    s.notes.forEach((n, i) => {
      const ls = wrap(n, Math.floor((iw - 24) / 7.4));
      out.push(T(ix, yy + 13, String(i + 1), 'vm'));
      for (const l of ls) { out.push(T(ix + 18, yy + 13, l, 'vd')); yy += 18; }
      yy += 3;
    });
    for (const [c, on] of s.checks ?? []) { out.push(box({ x: ix, y: yy + 3, w: 9, h: 9 }, on ? 'vb-dot' : 'vb-pan'), T(ix + 16, yy + 11, c, 'vt')); yy += 15; }
    yy += 8;
    out.push(T(ix, yy + 22, 'APPROVED', 'vm'), T(ix + 70, yy + 22, '承認', 'vj'), hanko(ix + iw - 22, yy + 18));
    yy += 42 + pad;
    frame(yy - y);
  } else if (s.kind === 'tag' && P.solid) {
    // a sticker, as a freight label is: its words and its code on the paper, a band of red down its end with the
    // code's first word on it (versosolid.ts, sticker())
    const tw = Math.min(w, 236), th = 98, bw = 36, word = s.code.split(/\\s+/)[0];
    out.push(T(x + 14, y + 22, s.jp, 'vj'), T(x + 14, y + 50, s.code, 'vs2'), T(x + 14, y + 64, plain(s.line), 'vm'), barcode(x + 14, y + 70, s.code, tw - bw - 30, 18));
    out.push(\`<rect class="vb-dotr" x="\${n1(x + tw - bw)}" y="\${n1(y)}" width="\${bw}" height="\${th}"/>\`, \`<text class="vt" x="\${n1(x + tw - bw / 2)}" y="\${n1(y + th / 2)}" style="fill:var(--paper);writing-mode:vertical-rl;text-anchor:middle">\${esc(word)}</text>\`);
    stick(out, { x, y, w: tw, h: th }, 'tag');
    take({ x, y, w: tw, h: th }, 8);
    P.keep.push({ x, y, w: tw, h: th });
    return th;
  } else if (s.kind === 'tag') {
    const tw = Math.min(w, 230), th = 96;
    out.push(path(\`M\${n1(x + 14)} \${n1(y)}H\${n1(x + tw - 6)}a6 6 0 0 1 6 6V\${n1(y + th - 6)}a6 6 0 0 1 -6 6H\${n1(x + 14)}L\${n1(x)} \${n1(y + th - 18)}V\${n1(y + 18)}Z\`, 'vb-body'), ring(x + 14, y + th / 2, 6, 'vb-body'), ring(x + 14, y + th / 2, 3));
    out.push(T(x + 30, y + 20, s.jp, 'vj'), T(x + 30, y + 42, s.code, 'vs2'), T(x + 30, y + 56, plain(s.line), 'vm'), barcode(x + 30, y + 64, s.code, tw - 50, 20));
    take({ x, y, w: tw, h: th }, 8);
    P.top.push(...out);
    return th;
  } else if (s.kind === 'card') {
    out.push(T(ix, yy + 9, s.k.toUpperCase(), 'vm'), T(ix + iw, yy + 9, s.jp, 'vj', 'end'));
    yy += 14; rule(); yy += 6;
    out.push(T(ix, yy + 58, s.n, 'vnum'), T(ix + s.n.length * 36 + 8, yy + 58, s.unit, 'vt'));
    yy += 72;
    for (const l of wrap(s.line, Math.floor(iw / 7.4))) { out.push(T(ix, yy + 13, l, 'vd')); yy += 18; }
    yy += pad;
    frame(yy - y);
  } else return 0;
  take({ x, y, w, h: yy - y }, 10);
  P.keep.push({ x, y, w, h: yy - y });
  if (P.solid) stick(out, { x, y, w, h: yy - y }); else P.top.push(...out);
  return yy - y;
}
/** A sheet's words as a sticker on the board (versosolid.ts draws it from them): the words kept in the drawing, out of
 *  sight, for what reads them; its style, the corner that has come loose and that the hand can peel, drawn from its
 *  place, so that no two are alike. */
function stick(out: string[], r: R, style?: 'tag') {
  const id = \`stk-\${ctlN++}\`, rnd = rng(Math.round(r.x * 7 + r.y * 13 + r.w));
  const corner = Math.floor(rnd() * 4) as 0 | 1 | 2 | 3, st = style ?? (['plain', 'red', 'ink', 'hazard', 'red', 'plain'] as const)[Math.floor(rnd() * 6)];
  P.top.push(\`<g class="vb-stk" data-stk="\${id}" visibility="hidden">\${out.join('')}</g>\`);
  // its ground: mostly paper; an attention colour now and then (red, or black), its words turned to stand on it
  // an attention colour only on a small one; a large one stays paper, or clear film
  const gq = rnd(), small = r.w * r.h < 230 * 120, ground = small ? (gq < 0.4 ? 'paper' : gq < 0.62 ? 'red' : gq < 0.82 ? 'ink' : 'clear') : (gq < 0.72 ? 'paper' : 'clear');
  SOL({ k: 'sticker', r, id, corner, style: st, tilt: style ? (rnd() - 0.5) * 0.06 : 0, ground });
  // the loose corner says so (the hand takes it anywhere else too: versosolid.ts finds it under the hand where it lies)
  { const c = corner, cx = c % 2 ? r.x + r.w - 40 : r.x, cy = c > 1 ? r.y + r.h - 40 : r.y; ctl({ id, kind: 'sticker', r: { x: cx, y: cy, w: 40, h: 40 }, label: 'Its corner has come loose: take it and pull', act: 'peel' }); }
}

/** The way a cable will take, as boxes along it (its ends, the points it is routed by, a straight line between):
 *  taken, so that nothing is set on it after, and kept, so that no cable is laid across it after. */
function wayOf(cb: Cable): R[] {
  const sc = cb.sc ?? 1, w = ({ atx: 50.4, eps: 16.8, hpwr: 18, fan: 10.2, pcie: 13, hose: 8.4, pipe: 8.4, glass: 8.4, ribbon: 13, ide: 51, fdc: 43, molex: 20, riser: 87 } as Record<string, number>)[cb.kind ?? ''] ?? 8, out: R[] = [];
  const ww = w * sc + 16;
  const pts = [cb.a, { x: cb.a.x + cb.da.x * 20, y: cb.a.y + cb.da.y * 20 }, ...(cb.via ?? []), { x: cb.b.x + cb.db.x * 20, y: cb.b.y + cb.db.y * 20 }, cb.b];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], q0 = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12));
    for (let q = 0; q <= q0; q++) { const t = q / q0; out.push({ x: a.x + (b.x - a.x) * t - ww / 2, y: a.y + (b.y - a.y) * t - ww / 2, w: ww, h: ww }); }
  }
  return out;
}
const reserveWay = (cb: Cable) => { const ws = wayOf(cb); P.taken.push(...ws); P.ways.push(...ws); return ws; };
/** Something set where there was room for it: taken back if its words meet words set before, or what stands, or run
 *  off its board (B), or if it stands on words. */
function tryPut(B: R, fn: () => void): boolean {
  const m = { top: P.top.length, sol: P.solids.length, w: P.words.list.length, lights: P.lights.length, vias: P.vias.length, rings: P.rings.length, trace: P.trace.length, taken: P.taken.length, keep: P.keep.length, ctls: P.ctls.length, hits: P.hits.length };
  fn();
  const off = (r: R) => r.x < B.x + 22 || r.x + r.w > B.x + B.w - 22 || r.y < B.y + 10 || r.y + r.h > B.y + B.h - 10;
  const before = (r: R) => { for (let i = 0; i < m.taken; i++) if (hit(P.taken[i], r, 1)) return true; return false; };
  let bad = false;
  for (let i = m.w; i < P.words.list.length && !bad; i++) { const r = P.words.list[i]; bad = off(r) || P.words.any(r, 1.5, m.w) || before(r); }
  for (let i = m.taken; i < P.taken.length && !bad; i++) bad = P.words.any(P.taken[i], 1, m.w);
  if (!bad) return true;
  P.top.length = m.top; P.solids.length = m.sol; P.words.cut(m.w); P.lights.length = m.lights; P.vias = P.vias.slice(0, m.vias); P.rings = P.rings.slice(0, m.rings);
  P.trace.length = m.trace; P.taken.length = m.taken; P.keep.length = m.keep; P.ctls.length = m.ctls; P.hits.length = m.hits;
  return false;
}
const take = (r: R, p = 0): R => { P.taken.push({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p }); return r; };
const part = (p: Omit<Part, 'ch'>) => { P.parts.push({ ...p, ch: P.ch }); };
/** What a sheet held, kept for the chapter's printed tables (side() sets them on the board; the place it gives is the
 *  sheets' old one and is not used). */
const sheet = (_r: R, _hinge: Side, _tilt: number, s: SheetKind) => { P.specs.push({ ch: P.ch, s }); };
const actOf = (key: string): Act => (cases[key] ? { k: 'case', id: key } : { k: 'study', key });

/** A board's outline as it is routed: some corners cut at forty-five degrees and some rounded, a notch into its top or
 *  foot, a bite out of one side, and a slot routed through its margin; what is cut away shows the hatched panel. */
function outline(B: R, rand: () => number, narrow: boolean): { d: string; cuts: R[]; poly: Pt[]; slot: Pt[] | null } {
  const q = narrow ? 0.5 : 1, r = 7, c = 22 * q, x0 = B.x, y0 = B.y, x1 = B.x + B.w, y1 = B.y + B.h, cuts: R[] = [];
  const ch = [rand() < 0.55, rand() < 0.55, rand() < 0.55, rand() < 0.55];
  const top = rand() < 0.5, nw = Math.min(B.w * 0.3, (90 + rand() * 140) * q), nd = (14 + rand() * 16) * q, nx = x0 + B.w * (0.5 + rand() * 0.3) - nw / 2;
  const br = (16 + rand() * 12) * q, by = y0 + B.h * (0.25 + rand() * 0.5), left = rand() < 0.5;
  const pts: Pt[] = [], P0 = (x: number, y: number) => pts.push({ x, y });
  const arc = (cx: number, cy: number, rr: number, a0: number, a1: number) => { for (let i = 0; i <= 10; i++) { const a = a0 + ((a1 - a0) * i) / 10; P0(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } };
  const corner = (cut: boolean, cx: number, cy: number, a0: number) => { if (cut) { P0(cx + Math.cos(a0) * c * Math.SQRT2 * 0 + (a0 === Math.PI ? 0 : 0), cy); } return; };
  void corner;
  // top-left
  if (ch[0]) { P0(x0, y0 + c); P0(x0 + c, y0); } else arc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  if (top) { P0(nx, y0); P0(nx, y0 + nd); P0(nx + nw, y0 + nd); P0(nx + nw, y0); cuts.push({ x: nx - 4, y: y0, w: nw + 8, h: nd + 6 }); }
  if (ch[1]) { P0(x1 - c, y0); P0(x1, y0 + c); } else arc(x1 - r, y0 + r, r, Math.PI * 1.5, Math.PI * 2);
  if (!left) { arc(x1, by, br, -Math.PI / 2, -Math.PI * 1.5); cuts.push({ x: x1 - br - 6, y: by - br - 4, w: br + 6, h: 2 * br + 8 }); }
  if (ch[2]) { P0(x1, y1 - c); P0(x1 - c, y1); } else arc(x1 - r, y1 - r, r, 0, Math.PI / 2);
  if (!top) { P0(nx + nw, y1); P0(nx + nw, y1 - nd); P0(nx, y1 - nd); P0(nx, y1); cuts.push({ x: nx - 4, y: y1 - nd - 6, w: nw + 8, h: nd + 6 }); }
  if (ch[3]) { P0(x0 + c, y1); P0(x0, y1 - c); } else arc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI);
  if (left) { arc(x0, by, br, Math.PI / 2, -Math.PI / 2); cuts.push({ x: x0, y: by - br - 4, w: br + 6, h: 2 * br + 8 }); }
  let d = \`M\${pts.map((p) => \`\${n1(p.x)} \${n1(p.y)}\`).join('L')}Z\`;
  if (narrow) return { d, cuts, poly: pts, slot: null };
  // the slot, routed through the margin on the side without the bite, its length along the board
  const sx = left ? x1 - 26 : x0 + 14, sl = Math.min(220, B.h * 0.3), sy = y0 + B.h * (0.3 + rand() * 0.3);
  const slot: Pt[] = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (Math.PI * i) / 8; slot.push({ x: sx + 6 + Math.cos(a) * 6, y: sy + 6 + Math.sin(a) * 6 }); }
  for (let i = 0; i <= 8; i++) { const a = (Math.PI * i) / 8; slot.push({ x: sx + 6 + Math.cos(a) * 6, y: sy + sl - 6 + Math.sin(a) * 6 }); }
  d += \`M\${slot.map((p) => \`\${n1(p.x)} \${n1(p.y)}\`).join('L')}Z\`;
  cuts.push({ x: sx - 4, y: sy - 4, w: 20, h: sl + 8 });
  return { d, cuts, poly: pts, slot };
}
/** The chapters' names as a Japanese maker's drawing gives them, read down beside the English. */
const JP: Record<string, string> = { boot: '起動', core: 'カーネル', path: '経歴', work: '作品', cases: '事例', reel: '映像', ask: '質問', io: '入出力', pwr: '規則', verso: '裏面' };
/** A caution, as boards carry them: a triangle and its word. */
const caution = (x: number, y: number, jp: string, en: string) =>
  path(\`M\${n1(x)} \${n1(y - 10)}L\${n1(x + 11)} \${n1(y + 9)}H\${n1(x - 11)}Z\`, 'vb-body') + T(x, y + 6, '!', 'vt', 'middle') + T(x + 16, y - 1, jp, 'vj') + T(x + 16, y + 9, en, 'vm');
/** The inspector's sticker. */
const qc = (x: number, y: number) =>
  box({ x, y, w: 112, h: 34 }, 'vb-body', 5) + ring(x + 14, y + 17, 8) + T(x + 14, y + 20.5, '済', 'vj', 'middle') + T(x + 28, y + 14, \`QC \${rev()} · 検査済\`, 'vm') + T(x + 28, y + 26, today(), 'vm');

// ── The panel, read down ──────────────────────────────────────────────────────
const CHAPTERS: Array<[string, string, string]> = [
  // (the machine read from the top: what starts it, the system it runs, its log, its memory, its storage, its graphics,
  // its logic, its ports, its regulation, its drawing; under them a node a case and, at the foot, the raw power)
  ['boot', 'Boot', 'Firmware · the key, the cover'], ['core', 'Kernel', 'The OS · Braz, what it all runs on'], ['path', 'Path', 'The log · where the work was done'],
  ['work', 'Work', 'Memory · every row, a chip'], ['cases', 'Cases', 'Storage · a drive for every case'], ['reel', 'Reel', 'Graphics · the cover\\'s films'],
  ['ask', 'Ask', 'Logic · questions, sealed'], ['io', 'I/O', 'Ports · the ways in'], ['pwr', 'Rules', 'Regulation · what the site keeps to'], ['verso', 'Verso', 'Service · this drawing'],
];
export const addrOf = (i: number) => hex(i * 0x1000, 4);

/** A fresh pen, for the panel or for one board added to its foot. */
const pen = (solid: boolean): Pen => ({ words: new Boxes(), ways: [], under: [], trace: [], top: [], over: [], defs: [], drills: '', rings: '', vias: '', fine: '', hatch: '', parts: [], listings: [], specs: [], taken: [], keep: [], ctls: [], hits: [], lights: [], faces: [], rand: rng(2005), ch: '', fans: [], rpm: [], map: null, solids: [], cables: [], solid });
/** The tabs that hold a board to the rails beside it and to the board under it, pierced by mouse bites. */
function tabsOf(c: Ch, W: number, X0: number, BW: number, SLOT: number, narrow: boolean): string {
  const out: string[] = [];
  const tab = (x: number, yy: number, vertical: boolean) => {
    const TW = 30, hw = TW / 2, s = SLOT / 2;
    if (vertical) { out.push(\`<rect class="vb-tab" x="\${n1(x - s - 1)}" y="\${n1(yy - hw)}" width="\${SLOT + 2}" height="\${TW}"/>\${path(\`M\${n1(x - s)} \${n1(yy - hw)}h\${SLOT}M\${n1(x - s)} \${n1(yy + hw)}h\${SLOT}\`, 'vb-cut')}\`); for (let j = 0; j < 5; j++) { const ty = yy - hw + 4 + (j * (TW - 8)) / 4; P.drills += circ(x - s, ty, 1.3) + circ(x + s, ty, 1.3); } }
    else { out.push(\`<rect class="vb-tab" x="\${n1(x - hw)}" y="\${n1(yy - s - 1)}" width="\${TW}" height="\${SLOT + 2}"/>\${path(\`M\${n1(x - hw)} \${n1(yy - s)}v\${SLOT}M\${n1(x + hw)} \${n1(yy - s)}v\${SLOT}\`, 'vb-cut')}\`); for (let j = 0; j < 5; j++) { const tx = x - hw + 4 + (j * (TW - 8)) / 4; P.drills += circ(tx, yy - s, 1.3) + circ(tx, yy + s, 1.3); } }
  };
  for (const f of [0.2, 0.5, 0.8]) { tab(X0 - SLOT / 2, c.y + c.h * f, true); tab(W - X0 + SLOT / 2, c.y + c.h * f, true); }
  for (const f of narrow ? [0.25, 0.75] : [0.14, 0.38, 0.62, 0.86]) tab(X0 + BW * f, c.y + c.h + SLOT / 2, false);
  return out.join('');
}
/** The panel's measures at a width: its scale, its rails, the slot between two boards, a board's margin. */
export const measures = (W: number) => {
  const wide = W >= 1100, narrow = W < 760, k = wide ? Math.max(0.85, Math.min(1.5, W / 1720)) : narrow ? 0.62 : 0.8;
  return { wide, narrow, k, RAIL: narrow ? 14 : 30, SLOT: narrow ? 8 : 14, pad: narrow ? 14 : Math.round(34 * k) };
};

/** What a board of the panel shares with every other: its width and scale, the counters that run across the panel. */
interface Run0 { W: number; solid: boolean; wide: boolean; narrow: boolean; k: number; SLOT: number; pad: number; X0: number; BW: number; fs: Fact[]; jn: number; wires: Board['wires']; chapters: Ch[]; sheets: Sheet[] }
/** Where every layer of the pen stands now, so that what a board draws can be cut out of it. */
const markOf = () => ({ under: P.under.length, trace: P.trace.length, top: P.top.length, over: P.over.length, hits: P.hits.length, drills: P.drills.length, rings: P.rings.length, vias: P.vias.length });
const sheetFrom = (id: string, y0: number, y1: number, m: ReturnType<typeof markOf>): Sheet => ({
  id, y0, y1,
  svg: \`<g class="vb-grid">\${P.under.slice(m.under).join('')}\${path(P.rings.slice(m.rings), 'vb-rings')}\${path(P.drills.slice(m.drills), 'vb-drills')}\${path(P.vias.slice(m.vias), 'vb-vias')}</g>\` +
    \`<g class="vb-traces">\${P.trace.slice(m.trace).join('')}</g><g class="vb-top">\${P.top.slice(m.top).join('')}</g><g class="vb-over">\${P.over.slice(m.over).join('')}</g><g class="vb-hits">\${P.hits.slice(m.hits).join('')}</g>\`,
});
/** The pen lent to a board's blocks (versoblocks.ts). */
const kitOf = (id: string, ci: number, B: R, W: number, k: number, wide: boolean, narrow: boolean): Kit => ({
  n: 0, k, wide, narrow, ch: id, ci, edge: { l: B.x, r: B.x + B.w }, T, box, path, ring, circ,
  top: (...x) => { P.top.push(...x); }, trace: (...x) => { P.trace.push(...x); }, SOL, take, ctl, cable: (c) => { P.cables.push(c); reserveWay(c); }, part,
  fit: fitWords,
  plug: (c, label) => { P.cables.push(c); reserveWay(c); const end = c.plug === 'a' ? c.a : c.b, d = c.plug === 'a' ? c.da : c.db; ctl({ id: c.id!, kind: 'plug', r: { x: end.x + d.x * 8 - 12, y: end.y + d.y * 8 - 12, w: 24, h: 24 }, label, act: 'plug' }); },
  qfp, resistor, capacitor, inductor, can, route, rand: rng(ci * 7717 + Math.round(W)),
});
/** A board's name drilled through it: each dot of its letters (five by seven) a plated hole, its ring and its drill, as
 *  the board's other holes are; an accent drilled over its letter. Set on the line a name in type would stand on, as
 *  wide as it would be (p: the pitch of the dots). */
function drillTitle(x: number, base: number, name: string, p: number) {
  const top = base - 7 * p, rr = p * 0.4, rd = p * 0.22;
  const hole = (cx: number, cy: number) => { P.rings += circ(cx, cy, rr); P.drills += circ(cx, cy, rd); };
  // the marks over a letter, as rows of dots above its first row (−2 the higher)
  const MARK: Record<string, Array<[number, number]>> = { '\\u0304': [[-2, 1], [-2, 2], [-2, 3]], '\\u0301': [[-3, 3], [-2, 2]], '\\u0300': [[-3, 1], [-2, 2]], '\\u0302': [[-2, 1], [-3, 2], [-2, 3]], '\\u0303': [[-2, 1], [-3, 2], [-2, 3], [-3, 4]], '\\u0308': [[-2, 1], [-2, 3]], '\\u030A': [[-3, 2], [-2, 1], [-2, 3]] };
  let i = 0;
  for (const ch of name.normalize('NFD').toUpperCase()) {
    const mk = MARK[ch];
    if (mk) { for (const [rw, cl] of mk) hole(x + (i - 1) * 6 * p + (cl + 0.5) * p, top + (rw + 0.5) * p); continue; }
    if (/[\\u0300-\\u036f]/.test(ch)) continue;
    if (ch === '\\u0327') { hole(x + (i - 1) * 6 * p + 2.5 * p, top + 7.5 * p); continue; }
    const g = GLYPH[ch] ?? GLYPH['?'];
    g.forEach((row, ry) => { for (let c = 0; c < 5; c++) if (row & (16 >> c)) hole(x + i * 6 * p + (c + 0.5) * p, top + (ry + 0.5) * p); });
    i++;
  }
}
/** The panel's bus: a cable duct down the boards' right margin, as a rack's (its channel, its lid on, the fingers along
 *  its side), joined from board to board; every board's lead out of a header by its right edge and in through a slot;
 *  its lid says how many leads it carries by then. At the last board it turns under a patch panel and each lead comes
 *  out of its own slot into its own jack (rig()). */
const ductW = (narrow: boolean) => (narrow ? 11 : 17);
function busOut(F: Run0, B: R, id: string, ci: number) {
  const dw = ductW(F.narrow), xd = F.X0 + F.BW - 6 - dw, top = ci === 0 ? B.y + 40 : B.y - F.SLOT / 2, bot = B.y + B.h + F.SLOT / 2;
  SOL({ k: 'duct', r: { x: xd, y: top, w: dw, h: bot - top }, h: 12, along: 'y', label: \`BUS · \${ci + 1} \${ci ? 'LEADS' : 'LEAD'}\`, cap0: ci === 0 });
  const hw = 20, hh = 8;
  for (let yy = B.y + B.h - 100; yy > B.y + 90; yy -= 22) {
    const r: R = { x: xd - 46, y: yy, w: hw, h: hh }, foot: R = { x: r.x - 10, y: r.y - 12, w: xd - r.x + 4, h: r.h + 30 };
    if (P.taken.some((q) => hit(q, foot, 2)) || P.keep.some((q) => hit(q, foot, 2))) continue;
    take(foot, 2);
    P.top.push(box(r, 'vb-body', 0.8), T(r.x, r.y - 5, 'J · BUS', 'vm'));
    SOL({ k: 'hdr', r, cols: 4, rows: 1, h: 7, kind: 'kk', latch: { x: 0, y: -1 }, p: 4, u: 1.6 });
    P.cables.push({ id: \`bus-\${id}\`, a: { x: r.x + hw / 2, y: r.y + hh / 2 }, da: { x: 0, y: 1 }, ea: 'top', za: 7 * 0.32, sa: [hw, hh], b: { x: xd - 0.5, y: r.y + hh / 2 + 16 }, db: { x: -1, y: 0 }, eb: 'none', zb: 13, kind: 'fan', sc: 4 / 2.54, of: [id, id], plug: 'a', feeds: \`bus:\${id}\` });
    ctl({ id: \`bus-\${id}\`, kind: 'plug', r: { x: r.x - 4, y: r.y - 8, w: hw + 8, h: hh + 16 }, label: 'Its lead to the last board: pull it out', act: 'plug', z: 12 });
    break;
  }
  take({ x: xd - 4, y: top, w: dw + 8, h: bot - top });
}
/** The kernel's end of the links that come up the duct: its memory (CXL, from Work) and its storage (NVMe, from
 *  Cases), each an MCIO socket, its twinax lead in from the duct. */
function hostLinks(x: number, y: number, narrow: boolean) {
  const bd = P.board, xd = bd ? bd.x + bd.w - 6 - ductW(narrow) : x + 300;
  ['J60 · CXL × 16 · FROM WORK', 'J61 · NVME × 16 · FROM CASES'].forEach((name, n) => {
    const r: R = { x, y: y + n * 50, w: 46, h: 16 };
    take({ x: r.x - 8, y: r.y - 6, w: 150, h: r.h + 26 }, 2);
    P.top.push(box(r, 'vb-body', 1.5), T(r.x, r.y + r.h + 11, name, 'vm'));
    SOL({ k: 'box', r, h: 8, round: 1.2, top: 'perf' });
    P.cables.push({ a: { x: r.x + r.w, y: r.y + r.h / 2 }, da: { x: 1, y: 0 }, ea: 'idc', za: 6, b: { x: xd - 0.5, y: r.y + r.h / 2 - 26 }, db: { x: -1, y: 0 }, eb: 'none', zb: 13, kind: 'ribbon', sc: 1.3, of: ['core', 'core'], up: 16 });
  });
}
/** The machine's spine: the rack's 48 V bus bars down every board's left margin, the + red and the − beside it, on
 *  insulators standing off the board; spliced at every seam by a plate bolted across the joint (it is what holds the
 *  boards to one another), and at every board a tap clamped on the bars, its lead down to the board's own 48 V header
 *  (pulled, the board goes dark: it has no other power). The boards are one machine: power down the left, data down the
 *  right (busOut), coolant through the last board's loops. */
function spineOut(F: Run0, B: R, id: string, ci: number, last: boolean) {
  const x = B.x + 5, top = ci === 0 ? B.y + 30 : B.y - F.SLOT / 2, bot = last ? B.y + B.h - 30 : B.y + B.h + F.SLOT / 2, z = 16;
  // its insulators every 170 or so, clear of the board's corner screws
  const posts: number[] = [];
  for (let yy = B.y + 60; yy < B.y + B.h - 50; yy += 170) posts.push(yy);
  // the tap: where its lead reaches a free place on the board, below its head
  let tap = -1, hd: R | null = null;
  // (a coarse pass first; a chapter's margin is free only in a short gap near its foot, a fine one finds it)
  for (let pass = 0; pass < 2 && !hd; pass++) for (let yy = B.y + 150; yy < B.y + B.h - (pass ? 50 : 120) && !hd; yy += pass ? 4 : 18) {
    // (on a chapter, whose blocks start at its margin, in the gap between the bars and them)
    for (const hx of [F.pad + B.x + 4, F.pad + B.x + 30, B.x + 22]) {
      const r: R = { x: hx, y: yy, w: 12, h: 8 }, foot: R = { x: B.x + 2, y: yy - 10, w: hx + 12 - B.x + (hx < B.x + F.pad ? 0 : 4), h: 26 };
      if (P.taken.some((q) => hit(q, foot, 1)) || P.keep.some((q) => hit(q, foot, 1)) || (!pass && posts.some((p) => Math.abs(p - yy) < 24))) continue;
      hd = r; tap = yy + 4; take(foot, 1);
      // (an insulator where the fine pass found the only place: moved up clear of the tap's clamp)
      posts.forEach((p, i) => { if (Math.abs(p - tap) < 26) posts[i] = tap - 34; });
      break;
    }
  }
  // where the board has no free margin at all, a tap-off unit plugged onto the bars instead, as a busway's are: its own
  // breaker, its lead down through the board under it (midway between two insulators)
  let unit = false;
  if (!hd && posts.length > 1) { const i = Math.floor((posts.length - 1) / 2); tap = (posts[i] + posts[i + 1]) / 2; unit = true; }
  SOL({ k: 'busbar', x, y0: top, y1: bot, z, splice: ci > 0, cap0: ci === 0, cap1: last, posts, tap, id: \`\${id}-48v\`, box: unit });
  if (hd) {
    SOL({ k: 'hdr', r: hd, cols: 2, rows: 1, h: 7, kind: 'kk', latch: { x: 0, y: -1 }, p: 4, u: 1.6 });
    // (named on the tap's clamp, and to the hand: a word beside it would land on the board's own labels)
    P.top.push(box(hd, 'vb-body', 0.8));
    P.cables.push({ id: \`p48-\${id}\`, a: { x: x + 20, y: tap }, da: { x: 1, y: 0 }, ea: 'none', za: z + 12, b: { x: hd.x + hd.w / 2, y: hd.y + hd.h / 2 }, db: { x: -1, y: 0 }, eb: 'top', zb: 7 * 0.32, sb: [hd.w, hd.h], kind: 'pair', sc: 1.4, of: [id, id], plug: 'b', feeds: \`power:\${id}\` });
    ctl({ id: \`p48-\${id}\`, kind: 'plug', r: { x: hd.x - 4, y: hd.y - 6, w: hd.w + 8, h: hd.h + 12 }, label: '48 V from the spine: pull it out', act: 'plug', z: 10 });
  }
  take({ x: B.x, y: top, w: 22, h: bot - top });
}
/** The rack's water: supply and return down the slot beside every board, on brackets bolted through the pierced rail;
 *  coupled at every seam, a sight glass on every board. The liquid boards draw on it (rig(): their VRMs' cold plates). */
export const rackPipes = (W: number) => { const { RAIL, SLOT } = measures(W); return { x0: RAIL + SLOT - 15, x1: RAIL + SLOT - 4.5, z: 15, r: 4.4 }; };
function waterOut(F: Run0, B: R, ci: number, last: boolean) {
  const { RAIL } = measures(F.W), rp = rackPipes(F.W), top = ci === 0 ? B.y + 30 : B.y - F.SLOT / 2, bot = last ? B.y + B.h - 30 : B.y + B.h + F.SLOT / 2, step = F.narrow ? 20 : 24;
  // a bracket on every sixth of the rail's holes
  const brackets: number[] = [];
  for (let yy = RAIL + 12 + Math.ceil((top + 20 - RAIL - 12) / (step * 6)) * step * 6; yy < bot - 20; yy += step * 6) brackets.push(yy);
  const cdu = last ? P.cdu : undefined;
  SOL({ k: 'rackwater', x0: rp.x0, x1: rp.x1, rail: RAIL / 2, y0: top, y1: cdu ? cdu.out.y : bot, y1b: cdu ? cdu.in.y : undefined, z: rp.z, r: rp.r, splice: ci > 0, cap0: ci === 0, cap1: last && !cdu, glass: B.y + Math.min(260, B.h * 0.3), brackets: brackets.filter((b) => !cdu || b < cdu.out.y - 20) });
  if (cdu) {
    // where the water crosses the 48 V bus, a drip shield over the bars: a folded cover the hoses ride over
    const sh: R = { x: B.x + 1.5, y: cdu.in.y - 22, w: 21, h: cdu.out.y - cdu.in.y + 44 };
    SOL({ k: 'box', r: sh, h: 31, round: 2, id: 'rack-drip' });
    SOL({ k: 'engr', r: { x: sh.x + 4, y: cdu.in.y + 9, w: sh.w - 8, h: cdu.out.y - cdu.in.y - 18 }, z: 31.05, rows: ['DRIP SHIELD'], rot: true });
    for (const t of [0.12, 0.88]) SOL({ k: 'screw', c: { x: sh.x + sh.w / 2, y: sh.y + sh.h * t }, s: 0.5, z: 31 });
    // into the radiator: the supply (its right pipe) turns into its IN, the return (its left) out of its OUT, each a
    // hose off an elbow at the pipe's end
    for (const [px, port] of [[rp.x1, cdu.in], [rp.x0, cdu.out]] as Array<[number, Pt]>) P.cables.push({ a: { x: px, y: port.y }, da: { x: 1, y: 0 }, ea: 'none', za: rp.z, b: port, db: { x: 0, y: 0 }, eb: 'fit', zb: cdu.z, kind: 'hose', sc: (rp.r * 0.9) / 3.9, of: ['rack', 'rack'] });
  }
}
/** The largest free place on a board between y0 and y1 at least mw × mh (its cells of \`cell\`): what is taken, kept or
 *  printed rasterised, the largest rectangle of free cells found row by row, as a histogram's is. */
function freeRect(B: R, y0: number, y1: number, mw: number, mh: number, cell = 8): R | null {
  const x0 = B.x + 44, x1 = B.x + B.w - 84, nx = Math.floor((x1 - x0) / cell), ny = Math.floor((y1 - y0) / cell);
  if (nx < 4 || ny < 4) return null;
  const occ = new Uint8Array(nx * ny);
  const mark = (r: R, pad: number) => {
    const i0 = Math.max(0, Math.floor((r.x - pad - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((r.x + r.w + pad - x0) / cell)), j0 = Math.max(0, Math.floor((r.y - pad - y0) / cell)), j1 = Math.min(ny - 1, Math.floor((r.y + r.h + pad - y0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) occ[j * nx + i] = 1;
  };
  for (const q of P.taken) mark(q, 10);
  for (const q of P.keep) mark(q, 10);
  for (const q of P.words.list) mark(q, 8);
  for (const q of P.ways) mark(q, 8);
  const hg = new Int32Array(nx + 1), cw = Math.ceil(mw / cell), chh = Math.ceil(mh / cell);
  let best: { a: number; i: number; j: number; w: number; h: number } | null = null;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) hg[i] = occ[j * nx + i] ? 0 : hg[i] + 1;
    hg[nx] = 0;
    const st: number[] = [];
    for (let i = 0; i <= nx; i++) {
      while (st.length && hg[st[st.length - 1]] >= hg[i]) {
        const hh = hg[st.pop()!], left = st.length ? st[st.length - 1] + 1 : 0, w = i - left;
        if (w >= cw && hh >= chh && (!best || w * hh > best.a)) best = { a: w * hh, i: left, j: j - hh + 1, w, h: hh };
      }
      st.push(i);
    }
  }
  return best ? { x: x0 + best.i * cell, y: y0 + best.j * cell, w: best.w * cell, h: best.h * cell } : null;
}
/** What a board's empty middle is given, as a server's spare room is: after everything else is laid, its largest free
 *  places, each a module the machine needs (its watchman, its hold-up bank, its network), a carrier of its own on
 *  standoffs, traces from part to part, its connector to the board under it. */
function infill(B: R, id: string, ci: number, y0: number, n: number, uu: number) {
  const u = uu, kinds = ['bmc', 'plp', 'nic'] as const;
  for (let q = 0; q < n; q++) {
    // (on a chapter, the module its role would carry: the storage and the regulation a hold-up bank, the ports a
    // network card, the rest the watchman; on a node, in turn)
    const role: Record<string, typeof kinds[number]> = { cases: 'plp', pwr: 'plp', work: 'plp', io: 'nic', core: 'nic' }, kind = role[id] ?? (ci < 10 ? 'bmc' : kinds[(ci + q) % 3]);
    const [mw, mh] = kind === 'bmc' ? [96 * u, 60 * u] : kind === 'plp' ? [112 * u, 58 * u] : [115 * u, 76 * u];
    const fr = freeRect(B, y0, B.y + B.h - 90, mw + 30 * u, mh + 26 * u);
    if (!fr) return;
    const cr: R = { x: fr.x + (fr.w - mw - 22 * u) / 2, y: fr.y + (fr.h - mh - 10 * u) / 2, w: mw, h: mh }, cz = (kind === 'plp' ? 6 : 9) * u, mid = \`\${id}-mod\${q}\`;
    take({ x: cr.x - 6 * u, y: cr.y - 6 * u, w: cr.w + 28 * u, h: cr.h + 20 * u });
    const dr: Array<[number, number]> = [[cr.x + 4 * u, cr.y + 4 * u], [cr.x + cr.w - 4 * u, cr.y + 4 * u], [cr.x + 4 * u, cr.y + cr.h - 4 * u], [cr.x + cr.w - 4 * u, cr.y + cr.h - 4 * u]];
    const at = (fx: number, fy: number, w: number, h: number): R => ({ x: cr.x + fx * u, y: cr.y + fy * u, w: w * u, h: h * u });
    const pt = (fx: number, fy: number): Pt => ({ x: cr.x + fx * u, y: cr.y + fy * u });
    let traces: Array<{ pts: Pt[]; w: number }> = [], label = '', mark = '';
    if (kind === 'bmc') {
      // the watchman: its controller, its memory and its flash beside it, its crystal; its own port at its edge (the
      // machine is reached through it when everything else is down), its heartbeat
      const c = at(14, 12, 24, 24), ddr = at(46, 12, 16, 11), fl = at(46, 28, 9, 6), xt = at(14, 41, 8, 3.4);
      SOL({ k: 'chip', r: c, h: 1.8 * u, z: cz, legs: 4, n: 18, marks: ['BMC · 2611', 'BDP-WATCH'], big: true });
      SOL({ k: 'chip', r: ddr, h: 1.2 * u, z: cz, legs: 0, n: 0, marks: ['DDR4 · 1 GB'] });
      SOL({ k: 'chip', r: fl, h: 1 * u, z: cz, legs: 2, n: 4, marks: ['SPI · 64M'] });
      SOL({ k: 'stadium', r: xt, h: 1.4 * u, z: cz });
      traces = [[pt(38, 17), pt(46, 17)], [pt(38, 24), pt(42, 24), pt(42, 31), pt(46, 31)], [pt(26, 36), pt(26, 41)], [pt(38, 30), pt(70, 30), pt(70, 19), pt(cr.w / u - 6, 19)]].map((pts) => ({ pts, w: 0.5 * u }));
      const jr: R = { x: cr.x + cr.w + 3 * u, y: cr.y + 8 * u, w: 16 * u, h: 21 * u };
      SOL({ k: 'rj45', r: jr, id: \`\${mid}-rj\` });
      ctl({ id: \`\${mid}-rj\`, kind: 'rj45', r: jr, label: 'The watchman’s own port: the machine is reached through it when all else is down', act: 'rj45' });
      const lid = \`\${mid}-hb\`, lc = pt(cr.w / u + 11, 40);
      SOL({ k: 'led', c: lc, id: lid });
      P.lights.push({ id: lid, ch: id, y: lc.y, p: 0 });
      label = 'BMC · THE WATCHMAN · READS EVERY SENSOR, OWN PORT';
      mark = 'BDP-BMC · MANAGEMENT MEZZANINE · REV 0.21';
    } else if (kind === 'plp') {
      // the hold-up bank: ten supercapacitors standing in two rows, a balancing chip at each pair, its charger
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) SOL({ k: 'cyl', c: pt(12 + i * 15, 13 + j * 18), r: 6.2 * u, h: 22 * u, z: cz, top: 'vent' });
      for (let i = 0; i < 5; i++) SOL({ k: 'chip', r: at(8 + i * 15, 42, 8, 4), h: 0.9 * u, z: cz, legs: 2, n: 3, marks: [] });
      SOL({ k: 'chip', r: at(88, 10, 16, 16), h: 1.4 * u, z: cz, legs: 4, n: 8, marks: ['PLP · CHG', '48 → 2.7 V'] });
      SOL({ k: 'cyl', c: pt(96, 36), r: 5 * u, h: 6 * u, z: cz, top: 'terms' });
      traces = [[pt(4, 47), pt(84, 47), pt(88, 26)], [pt(96, 26), pt(96, 31)]].map((pts) => ({ pts, w: 0.8 * u }));
      label = 'PLP · 10 × 100 F · RIDES THROUGH A MAINS DIP · 40 S';
      mark = 'BDP-PLP · HOLD-UP BANK · 2.7 V CELLS BALANCED · REV 0.21';
    } else {
      // the network: its controller under a finned sink, its two cages at its edge (QSFP, a plug in each keeping the
      // dust out: no link yet), its PHY retimers by them
      SOL({ k: 'chip', r: at(30, 20, 30, 30), h: 1.6 * u, z: cz, legs: 0, n: 0, marks: ['NIC · 400G'] });
      SOL({ k: 'fins', r: at(28, 18, 34, 34), n: 14, along: 'x', h: 11 * u, z: cz + 1.6 * u });
      for (const yy of [10, 40]) {
        const cg = at(84, yy, 31, 20);
        SOL({ k: 'box', r: cg, h: 9 * u, z: cz, round: 0.8 * u, top: 'perf' });
        SOL({ k: 'box', r: { x: cg.x + cg.w - 1 * u, y: cg.y + 3 * u, w: 4 * u, h: cg.h - 6 * u }, h: 6 * u, z: cz + 1.5 * u, round: 1.2 * u });
        SOL({ k: 'chip', r: at(70, yy + 5, 9, 9), h: 1 * u, z: cz, legs: 4, n: 6, marks: [] });
      }
      traces = [[pt(60, 30), pt(70, 18)], [pt(60, 42), pt(70, 48)], [pt(79, 19), pt(84, 19)], [pt(79, 49), pt(84, 49)], [pt(10, 70), pt(10, 40), pt(28, 40)]].map((pts) => ({ pts, w: 0.6 * u }));
      label = 'NIC · OCP 3.0 · 2 × QSFP112 · 400 GBE · NO LINK YET';
      mark = 'BDP-NIC · OCP 3.0 SFF · 115 × 76 MM · REV 0.21';
    }
    SOL({ k: 'carrier', r: cr, z: cz, u, drills: dr.map(([x, y]) => ({ x, y })), traces, mark });
    P.top.push(box(cr, 'vb-body', 3), T(cr.x, cr.y + cr.h + 12 * u, label, 'vm'));
  }
}
/** A board that is not a chapter of the site (an expansion, after the last): what it draws, the blocks it holds. */
interface Extra { content: (hw: R, cx: number, cw: number) => number; picks?: Block[]; jp: string; fin?: boolean; year?: string }
/** One board of the panel, laid from its top (y): its head, its hardware (a chapter's own, or X's), its printed tables
 *  and its working blocks, its outline, screws, loose parts, cables. Returns its height. */
function layBoard(F: Run0, id: string, name: string, line: string, ci: number, y: number, X?: Extra): number {
  const { W, solid, wide, narrow, k, SLOT, pad, X0, BW, fs, wires, chapters } = F, cables = P.cables, m0 = markOf();
  P.ch = id;
  const side: 'l' | 'r' = ci % 2 ? 'l' : 'r';
  const B: R = { x: X0, y, w: BW, h: 0 };
  P.board = B;
  // (on a phone the spine down the board's left margin is wider than the margin: what is on the board starts clear of it)
  const lm = narrow ? pad + 10 : pad, cx = B.x + lm, cw = B.w - lm - pad, headH = narrow ? 62 : Math.round(86 * k);
  // the head: the chapter's name large (smaller when it is long), its number, address and line in micro type beside
  // it, a rule under them
  const fs0 = Math.max(34, Math.min(72, W * 0.034)), tfs = Math.min(fs0, (wide ? cw * 0.42 : cw - 40) / Math.max(1, name.length * 0.6)), tw = name.length * tfs * 0.6;
  const hx = narrow ? cx : Math.max(cx + 260 * k, cx + tw + 34 * k);
  drillTitle(cx + (narrow ? 20 : 0), B.y + pad + (narrow ? 28 : 44 * k), name, tfs * 0.1);
  P.top.push(
    T(hx, B.y + pad + (narrow ? 44 : 22 * k), fitWords(\`CH \${String(ci).padStart(2, '0')} · \${addrOf(ci)}–\${hex(ci * 0x1000 + 0xfff, 4)} · BDP-\${id.toUpperCase()} · REV \${rev()}\`, (narrow ? cx + cw - 30 : cx + cw - (solid && wide ? 300 : 60)) - hx, 'vt'), 'vt'),
    T(hx, B.y + pad + (narrow ? 56 : 38 * k), fitWords(plain(line), narrow ? 140 : 320, 'vm'), 'vm'),
    path(\`M\${n1(cx)} \${n1(B.y + headH)}H\${n1(cx + cw)}\`, 'vb-thin'),
    \`<text class="vj vjl" x="\${n1(cx + cw - 10)}" y="\${n1(B.y + pad + 2)}" style="writing-mode:vertical-rl">\${JP[id] ?? X?.jp ?? ''}</text>\`,
    path(\`M\${n1(cx + cw - 24)} \${n1(B.y + pad)}V\${n1(B.y + headH - 8)}\`, 'vb-thin'),
    T(narrow ? cx + 150 : hx + 330, B.y + pad + (narrow ? 56 : 38 * k), \`第\${String(ci).padStart(2, '0')}章 · \${JP[id] ?? X?.jp ?? ''}\`, 'vj'));
  take({ x: cx, y: B.y, w: cw, h: headH + 6 });
  if (solid && wide) {
    // the board's own controls in its head: a switch the window sets to its address, an encoder the window turns
    const er = 12, ex = cx + cw - 24 - 20 - er, ey = B.y + (pad + headH) / 2 - 4, n = 8, dw = n * 7.4 + 8, dh = 26, sw: R = { x: ex - er - 24 - dw, y: ey - dh / 2, w: dw, h: dh };
    P.top.push(box({ x: sw.x - 2, y: sw.y - 2, w: sw.w + 4, h: sw.h + 4 }, 'vb-keep'),
      path(Array.from({ length: n }, (_, i) => \`M\${n1(sw.x + 4 + (i + 0.5) * 7.4 - 1)} \${n1(sw.y - 5)}h2v3h-2zM\${n1(sw.x + 4 + (i + 0.5) * 7.4 - 1)} \${n1(sw.y + dh + 2)}h2v3h-2z\`).join('')),
      T(sw.x, sw.y - 9, \`SW\${ci + 1} · ADDR · 8 BIT\`, 'vm'),
      box({ x: ex - er - 2, y: ey - er - 2, w: 2 * er + 4, h: 2 * er + 4 }, 'vb-keep'),
      T(ex, ey + er + 10, \`ENC\${ci + 1}\`, 'vm', 'middle'));
    SOL({ k: 'dip', r: sw, n });
    SOL({ k: 'knob', c: { x: ex, y: ey }, r: er });
    // its light that says something on it is wrong: a lead pulled, a fan stopped, a part out, too hot
    const al = { x: sw.x - 18, y: ey };
    P.top.push(box({ x: al.x - 2.2, y: al.y - 4, w: 4.4, h: 8 }, 'vb-small', 0.8), T(al.x - 7, al.y + 3, 'ALERT', 'vm', 'end'));
    SOL({ k: 'led', c: al, id: \`alert-\${id}\`, along: 'y' });
    // a bit thrown sends the window to that address; the encoder, turned, runs the panel
    for (let i = 0; i < n; i++) ctl({ id: \`addr-\${ci}:\${i}\`, kind: 'dip', r: { x: sw.x + 4 + i * 7.4, y: sw.y, w: 7.4, h: sw.h }, label: \`Address bit \${7 - i}\`, act: 'addr', n: i });
    ctl({ id: \`enc-\${ci}\`, kind: 'knob', r: { x: ex - er - 4, y: ey - er - 4, w: 2 * er + 8, h: 2 * er + 8 }, label: 'Turn it to run the panel', act: 'scroll' });
  }
  // where the hardware stands and where the sheets lie: side by side on a wide window, one over the other on a narrow one
  const sw = wide ? cw * 0.33 : cw;
  const hw: R = wide ? { x: side === 'r' ? cx : cx + sw + 30 * k, y: B.y + headH + 26 * k, w: cw - sw - 30 * k, h: 0 } : { x: cx, y: B.y + headH + 22, w: cw, h: 0 };
  const sz: R = wide ? { x: side === 'r' ? cx + cw - sw : cx, y: hw.y, w: sw, h: 0 } : { x: cx, y: 0, w: cw, h: 0 };
  let bottom = hw.y;

  if (X?.content) bottom = X.content(hw, cx, cw);
  if (id === 'boot') bottom = boot(hw, sz, k, wide, narrow);
  if (id === 'core') bottom = core(hw, sz, k, wide, narrow);
  if (id === 'path') bottom = pathCh(hw, sz, k, wide, narrow);
  if (id === 'work') bottom = workCh(hw, sz, k, wide, narrow);
  if (id === 'cases') bottom = casesCh({ x: cx, y: hw.y, w: cw, h: 0 }, sz, k, wide, narrow, fs);
  if (id === 'reel') bottom = reelCh({ x: cx, y: hw.y, w: cw, h: 0 }, sz, k, wide, narrow, side);
  if (id === 'ask') bottom = askCh(hw, sz, k, wide, narrow);
  if (id === 'io') bottom = ioCh(hw, sz, k, wide, narrow);
  if (id === 'pwr') bottom = pwrCh(hw, sz, k, wide, narrow);
  if (id === 'verso') bottom = versoCh(hw, sz, k, wide, narrow);

  // what the sheets held, printed beside the hardware (or under it), and the working hardware round it all
  const kit = kitOf(id, ci, B, W, narrow ? Math.max(k, 0.86) : k, wide, narrow);
  if (X) kit.n = 50;
  const specs = P.specs.filter((q) => q.ch === id && q.s.kind !== 'strip'), full = id === 'cases' || id === 'reel' || !!X;
  if (wide && !full) {
    let sy = sz.y;
    for (const q of specs) { const h = panel(q.s, sz.x, sy, sz.w); if (h) sy += h + 28 * k; }
    const colEnd = lay(kit, { x: sz.x, y: sy, w: sz.w, h: Math.max(0, bottom - sy) }, ci * 131 + 5);
    // where the column runs on below the hardware, more hardware beside it
    if (colEnd > bottom + 160 * k) lay(kit, { x: hw.x, y: bottom + 30 * k, w: hw.w, h: colEnd - bottom - 30 * k }, ci * 131 + 6, false);
    bottom = Math.max(bottom, colEnd);
  } else {
    const cols = wide ? 3 : narrow ? 1 : 2, gw = 28 * k, colW = (cw - (cols - 1) * gw) / cols, ys: number[] = Array(cols).fill(bottom + 40 * k);
    for (const q of specs) { const c = ys.indexOf(Math.min(...ys)); const h = panel(q.s, cx + c * (colW + gw), ys[c], colW); if (h) ys[c] += h + 24 * k; }
    bottom = lay(kit, { x: cx, y: Math.max(...ys) + 10 * k, w: cw, h: 0 }, ci * 131 + 5, true, X?.picks);
    if (P.foot) { bottom = P.foot(bottom); P.foot = undefined; }
  }
  B.h = bottom - B.y + pad + 40 * k;
  // the board itself: outline, corner holes, a fence of vias, its name and size, a grid of crosses under it all
  const ol = outline(B, rng(ci * 131 + 7), narrow);
  P.under.push(\`<path class="vb-board" data-board="\${id}" d="\${ol.d}"/>\`);
  SOL({ k: 'board', poly: ol.poly, holes: ol.slot ? [ol.slot] : [], drills: [[B.x + 18, B.y + 18], [B.x + B.w - 18, B.y + 18], [B.x + 18, B.y + B.h - 18], [B.x + B.w - 18, B.y + B.h - 18]].map(([x, y]) => ({ x, y, r: 5.5 })) });
  // its four corner screws: each can be taken out, and put back
  [[B.x + 18, B.y + 18], [B.x + B.w - 18, B.y + 18], [B.x + 18, B.y + B.h - 18], [B.x + B.w - 18, B.y + B.h - 18]].forEach(([x, y], q) => {
    const sid = \`scr-\${id}-\${q}\`;
    SOL({ k: 'standoff', c: { x, y }, id: solid ? sid : undefined });
    if (solid) ctl({ id: sid, kind: 'screw', r: { x: x - 13, y: y - 13, w: 26, h: 26 }, label: \`Screw \${q + 1} of 4 · M3 × 8\`, act: 'screw' });
  });
  for (const c of ol.cuts) take(c, 4);
  let qx = B.x + B.w - pad - 112;
  const qy = B.y + B.h - 74;
  for (let t = 0; t < 30 && P.taken.some((q) => hit(q, { x: qx, y: qy, w: 112, h: 36 }, 4)); t++) qx -= 24;
  if (!narrow) { P.top.push(qc(qx, qy)); take({ x: qx, y: qy, w: 112, h: 36 }, 6); }
  for (const [hx, hy] of [[B.x + 18, B.y + 18], [B.x + B.w - 18, B.y + 18], [B.x + 18, B.y + B.h - 18], [B.x + B.w - 18, B.y + B.h - 18]]) {
    P.drills += circ(hx, hy, 5.5); P.rings += circ(hx, hy, 10.5); P.under.push(ring(hx, hy, 15.5, 'vb-keep'));
    take({ x: hx - 20, y: hy - 20, w: 40, h: 40 });
  }
  // (ending short of the corner hole's ring)
  P.top.push(T(B.x + B.w - Math.max(pad, 42), B.y + B.h - 22, \`BDP-\${id.toUpperCase()} · 基板 · \${mm(B.w)} × \${mm(B.h)} MM · 6 LAYERS · ENIG · \${yyww}\`, 'vm', 'end'));
  if (solid && !X?.fin) busOut(F, B, id, ci);
  if (solid) { spineOut(F, B, id, ci, !!X?.fin); waterOut(F, B, ci, !!X?.fin); }
  // the cables between this chapter's parts: a header seated beside each part, where nothing else stands (not between
  // the drives or the memory: those are wired through their switch and their controller)
  if (solid && id !== 'cases' && id !== 'work') {
    const cr = rng(ci * 613 + Math.round(W)), here = P.parts.filter((p) => p.ch === id && p.r.w > 24 && p.r.h > 24), mid = (r: R) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    const seat = (pt: Part, to: Pt) => {
      const r = pt.r, c = mid(r), own = (q: R) => q.x <= r.x + 0.5 && q.y <= r.y + 0.5 && q.x + q.w >= r.x + r.w - 0.5 && q.y + q.h >= r.y + r.h - 0.5 && q.w <= r.w + 100 && q.h <= r.h + 100;
      const sides = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }].filter((d) => d.x * (to.x - c.x) + d.y * (to.y - c.y) > -0.2 * Math.hypot(to.x - c.x, to.y - c.y)).sort((p, q) => q.x * (to.x - c.x) + q.y * (to.y - c.y) - (p.x * (to.x - c.x) + p.y * (to.y - c.y)));
      const on = (d: Pt, t: number) => (d.x ? { x: d.x > 0 ? r.x + r.w + 7 : r.x - 7, y: r.y + r.h * t } : { x: r.x + r.w * t, y: r.y + r.h + 7 });
      // on each side, the place nearest the other end first, so that two cables leaving one part never cross
      for (const d of sides) for (const t of [0.5, 0.32, 0.68, 0.18, 0.82].sort((p, q) => Math.hypot(on(d, p).x - to.x, on(d, p).y - to.y) - Math.hypot(on(d, q).x - to.x, on(d, q).y - to.y))) {
        const at = on(d, t);
        const f = (s: number, u: number): Pt => ({ x: at.x + d.x * s - d.y * u, y: at.y + d.y * s + d.x * u });
        const cs = [f(-2, -12), f(22, -12), f(22, 28), f(-2, 28)], x0 = Math.min(...cs.map((p) => p.x)), y0 = Math.min(...cs.map((p) => p.y));
        const foot: R = { x: x0, y: y0, w: Math.max(...cs.map((p) => p.x)) - x0, h: Math.max(...cs.map((p) => p.y)) - y0 };
        if (foot.x < B.x + 24 || foot.x + foot.w > B.x + B.w - 24 || foot.y + foot.h > B.y + B.h - 30) continue;
        if (P.taken.some((q) => !own(q) && hit(q, foot, 2)) || P.keep.some((q) => hit(q, foot, 2)) || P.parts.some((q) => q !== pt && hit(q.r, foot, 2))) continue;
        return { at, d, foot, f };
      }
      return null;
    };
    let made = 0;
    for (let tries = 0; tries < 160 && made < (narrow ? 2 : 4); tries++) {
      const a = here[Math.floor(cr() * here.length)], b = here[Math.floor(cr() * here.length)];
      if (!a || !b || a === b || cables.some((c) => c.of.includes(a.id) && c.of.includes(b.id)) || [a, b].some((p) => cables.filter((c) => c.of.includes(p.id)).length >= 2)) continue;
      const ca = mid(a.r), cb = mid(b.r), dd = Math.hypot(cb.x - ca.x, cb.y - ca.y);
      if (dd < 140) continue;
      const sa = seat(a, cb);
      if (!sa) continue;
      take(sa.foot);
      const sb = seat(b, ca);
      if (!sb) { P.taken.pop(); continue; }
      // a cable lies across nothing that is read: no other part, no listing, no sheet
      // the way the cable will take (the curve versosolid.ts draws), across nothing that is read: no other part, no
      // listing, no sheet; a part inside one of its ends, or holding one, is its end's
      const e0 = sa.f(15.5, 0), e1 = sb.f(15.5, 0), lead = Math.hypot(e1.x - e0.x, e1.y - e0.y), reach = Math.max(24, Math.min(64, lead * 0.22));
      const inside = (u: R, v: R) => u.x >= v.x - 1 && u.y >= v.y - 1 && u.x + u.w <= v.x + v.w + 1 && u.y + u.h <= v.y + v.h + 1;
      const stands = P.solids.map(standsOn).filter((q): q is R => !!q && q.y > B.y && q.y < B.y + B.h && ![a, b].some((e) => hit(q, e.r, 2)));
      const pins = P.keep.filter((q) => q.y > B.y && q.y < B.y + B.h && ![a, b].some((e) => hit(q, e.r, 2)));
      const over = [...P.parts.filter((q) => q !== a && q !== b && ![a, b].some((e) => inside(q.r, e.r) || inside(e.r, q.r))).map((q) => q.r), ...P.listings.map((q) => q.r), ...stands, ...pins, ...P.ways.filter((q) => q.y > B.y && q.y < B.y + B.h)];
      const c1 = { x: e0.x + sa.d.x * reach, y: e0.y + sa.d.y * reach }, c2 = { x: e1.x + sb.d.x * reach, y: e1.y + sb.d.y * reach };
      const way = Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return { x: u * u * u * e0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * e1.x, y: u * u * u * e0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * e1.y }; });
      const across = (p: Pt, q: R, m: number) => p.x > q.x - m && p.x < q.x + q.w + m && p.y > q.y - m && p.y < q.y + q.h + m;
      if (lead > 420 * k || way.some((p, i) => over.some((q) => across(p, q, 6)) || (i > 6 && i < 34 && (across(p, a.r, 2) || across(p, b.r, 2))))) { P.taken.pop(); continue; }
      take(sb.foot);
      P.top.push(header(sa.f, \`J\${String(++F.jn).padStart(2, '0')}\`), header(sb.f, \`J\${String(++F.jn).padStart(2, '0')}\`));
      const jid = \`J\${String(F.jn).padStart(2, '0')}\`, pc = sb.f(12, 0);
      cables.push({ a: sa.at, b: sb.at, da: sa.d, db: sb.d, of: [a.id, b.id], id: \`\${id}-\${jid}\`, plug: 'b', feeds: \`link:\${id}\` });
      P.ways.push(...wayOf(cables[cables.length - 1]));
      ctl({ id: \`\${id}-\${jid}\`, kind: 'plug', r: { x: pc.x - 12, y: pc.y - 12, w: 24, h: 24 }, label: \`\${jid} · \${a.ref} to \${b.ref} · pull it out\`, act: 'plug' });
      made++;
    }
  }
  // the packages of every shape wherever there is room for one, marked with the site's own words; a light here and there
  const rand = rng(ci * 977 + Math.round(W)), words = WORDS(), wd = () => words[Math.floor(rand() * words.length)];
  // its clock: a crystal cut to the year its work began (20.18 MHz, the board of a 2018 work); the panel's own boards keep
  // the years of the route, a board each
  const yr = (/^\\d{4}$/.test(X?.year ?? '') ? X!.year!.slice(2) : ['05', '12', '17', '20', '21', '25', '26'][ci % 7]);
  let yearXtal = false;
  // (as many of each as a board would carry: one sensor of the room, a heartbeat timer, two local 3V3 regulators, two
  // logic packages, two crystals; the passives and the lights as they come)
  const most = [1, 2, 2, 1, 2, 99, 99, 99], had = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < (B.w * B.h) / ((narrow ? 26000 : 36000) * (X ? 2.2 : 1)); i++) {
    const x = B.x + 40 + rand() * (B.w - 80), yy = B.y + headH + 30 + rand() * (B.h - headH - 70), kind = Math.floor(rand() * 8);
    const sz: Array<[number, number]> = [[18, 12], [24, 22], [34, 34], [30, 20], [30, 11], [13, 8], [16, 16], [10, 6]];
    const [w0, h0] = sz[kind], r: R = { x: x - w0 / 2, y: yy - h0 / 2, w: w0, h: h0 };
    if (had[kind] >= most[kind] || P.taken.some((t) => hit(t, r, 10))) continue;
    tryPut(B, () => {
    had[kind]++;
    take(r, 6);
    const ref = \`\${['Q', 'U', 'U', 'U', 'Y', 'C', 'C', 'D'][kind]}\${ci}\${String(70 + i).padStart(2, '0')}\`, w = wd();
    if (kind === 0) { P.top.push(path(\`M\${n1(r.x)} \${n1(r.y + r.h)}h\${w0}V\${n1(r.y + r.h * 0.45)}a\${w0 / 2} \${h0 * 0.55} 0 0 0 \${-w0} 0Z\`, 'vb-body'), path(\`M\${n1(x - 5)} \${n1(r.y + r.h)}v5M\${n1(x)} \${n1(r.y + r.h)}v5M\${n1(x + 5)} \${n1(r.y + r.h)}v5\`), T(r.x, r.y - 4, \`\${ref} · LM35 · THE ROOM\`)); SOL({ k: 'to92', c: { x, y: yy }, s: w0 }); }
    if (kind === 1) { P.top.push(box({ x: r.x + 3, y: r.y, w: w0 - 6, h: 6 }, 'vb-body'), box({ x: r.x, y: r.y + 7, w: w0, h: 11 }, 'vb-body', 1), path(\`M\${n1(x - 7)} \${n1(r.y + 18)}v4M\${n1(x)} \${n1(r.y + 18)}v4M\${n1(x + 7)} \${n1(r.y + 18)}v4\`), T(r.x + w0 + 4, r.y + 6, \`\${ref} · AMS1117 · 3V3\`)); SOL({ k: 'box', r: { x: r.x + 3, y: r.y, w: w0 - 6, h: 6 }, h: 1.3, round: 0.3 }); SOL({ k: 'chip', r: { x: r.x, y: r.y + 7, w: w0, h: 11 }, h: 1.8, legs: 0, n: 0, marks: [] }); }
    // its marking a part number made of its word (a word that does not fit is never cut: its letters' first three and
    // a number), its name over its courtyard, clear of it
    if (kind === 2) { const pn = w.length <= 6 ? w : \`\${w.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase()}-\${10 + ((ci * 13 + i) % 89)}\`; P.top.push(qfp(r, pn, 'PLCC-20', ['A0', 'A1', 'A2', 'A3', 'A4', 'D0', 'D1', 'D2', 'D3', 'D4', 'VCC', 'GND', 'OE', 'WE', 'CE', 'RD', 'WR', 'CLK', 'RST', 'NC'], { sides: 4, label: false, leg: 4 }), T(r.x, r.y - 15, clipC(\`\${ref} · \${w}\`, 26))); }
    if (kind === 3) P.top.push(qfp(r, 'NE555', '', ['GND', 'TRIG', 'OUT', 'RST', 'CV', 'THR', 'DIS', 'VCC'], { sides: 2, label: false, leg: 5 }), T(r.x, r.y - 7, \`\${ref} · THE TIMER · IT BLINKS\`));
    if (kind === 4) { const fq = yearXtal ? String([8, 12, 16, 24, 25][i % 5]) : \`20.\${yr}\`; yearXtal = true; P.top.push(box(r, 'vb-body', 5.5), T(r.x, r.y - 4, \`\${ref} · \${fq} MHZ\`)); SOL({ k: 'stadium', r, h: 4.4 }); }
    if (kind === 5) { P.top.push(box(r, 'vb-small', 0.5), path(\`M\${n1(r.x + 3)} \${n1(r.y)}v\${h0}\`, 'vb-thin'), T(r.x, r.y - 3, \`\${ref} · 22 µF\`)); SOL({ k: 'box', r, h: 3, round: 0.4 }); }
    if (kind === 6) P.top.push(can(x, yy, 7.5, \`\${ref} · 100 µF\`));
    if (kind === 7 || kind === 3) {
      const lx = kind === 7 ? x : r.x + r.w + 16, ly = kind === 7 ? yy : r.y + r.h / 2, lid = \`sl-\${ci}-\${i}\`;
      P.top.push(box({ x: lx - 4, y: ly - 2.2, w: 8, h: 4.4 }, 'vb-small', 0.8), T(lx + 7, ly + 3, kind === 7 ? \`D\${ci}\${70 + i} · \${['BEAT', 'SCROLL', 'IDLE', 'PWR'][i % 4]}\` : 'D · 555'));
      SOL({ k: 'led', c: { x: lx, y: ly }, id: lid });
      P.lights.push({ id: lid, ch: id, y: ly, p: kind === 3 ? 2 : i % 4 });
    }
    });
  }
  if (solid && !narrow) infill(B, id, ci, B.y + headH + 30, X ? 2 : 1, 2.1 * Math.min(1.1, k));
  // the small parts wherever nothing stands, each tied to its neighbour
  const area = (B.w * B.h) / ((narrow ? 2600 : 5600) * (X ? 1.8 : 1)), pads: Pt[] = [];
  for (let i = 0; i < area; i++) {
    const x = B.x + 30 + rand() * (B.w - 60), yy = B.y + headH + 20 + rand() * (B.h - headH - 50), kind = rand();
    const r: R = { x: x - 12, y: yy - 10, w: 24, h: 20 };
    if (P.taken.some((t) => hit(t, r, 4))) continue;
    if (!tryPut(B, () => {
    take(r);
    const lbl = \`\${['R', 'C', 'D', 'Q', 'TP'][Math.floor(kind * 5)]}\${ci}\${String(i).padStart(2, '0')}\`;
    if (kind < 0.34) P.top.push(resistor(x, yy, lbl, rand() < 0.3));
    else if (kind < 0.6) P.top.push(capacitor(x, yy, lbl));
    else if (kind < 0.72) (SOL({ k: 'small', kind: 'res', x, y: yy, w: 12, h: 6 }), P.top.push(path(\`M\${n1(x - 10)} \${n1(yy)}h20M\${n1(x - 4)} \${n1(yy - 5)}v10l8 -5z M\${n1(x + 4)} \${n1(yy - 5)}v10\`) + T(x - 10, yy - 8, lbl)));
    else if (kind < 0.77) (SOL({ k: 'small', kind: 'sot', x, y: yy, w: 16, h: 10 }), P.top.push(path(\`M\${n1(x - 5)} \${n1(yy + 5)}v4M\${n1(x + 5)} \${n1(yy + 5)}v4M\${n1(x)} \${n1(yy - 5)}v-4\`) + box({ x: x - 8, y: yy - 5, w: 16, h: 10 }, 'vb-small', 1) + T(x, yy + 2.5, (lbl.slice(-2) + 'K').slice(0, 3), 'vm', 'middle') + T(x + 11, yy - 6, \`\${lbl} · SOT-23\`)));
    else if (kind < 0.82) (SOL({ k: 'small', kind: 'tssop', x, y: yy, w: 20, h: 12 }), P.top.push(path(Array.from({ length: 4 }, (_, q) => \`M\${n1(x - 7 + q * 4.6)} \${n1(yy - 9)}v3M\${n1(x - 7 + q * 4.6)} \${n1(yy + 6)}v3\`).join('')) + box({ x: x - 10, y: yy - 6, w: 20, h: 12 }, 'vb-small', 1) + \`<circle class="vb-dot" cx="\${n1(x - 7)}" cy="\${n1(yy - 3)}" r="0.9"/>\` + T(x + 13, yy - 6, \`\${lbl} · TSSOP-8\`)));
    else if (kind < 0.86) (SOL({ k: 'small', kind: 'qfn', x, y: yy, w: 14, h: 14 }), P.top.push(box({ x: x - 7, y: yy - 7, w: 14, h: 14 }, 'vb-small', 1) + box({ x: x - 4, y: yy - 4, w: 8, h: 8 }, 'vb-keep') + \`<circle class="vb-dot" cx="\${n1(x - 5)}" cy="\${n1(yy - 5)}" r="0.9"/>\` + T(x + 10, yy - 5, \`\${lbl} · QFN\`)));
    else { P.top.push(ring(x, yy, 4.5) + T(x + 7, yy - 5, lbl)); P.vias += circ(x, yy, 1.6); }
    })) continue;
    // its trace: to the nearest part before it, pad to pad; else down a via (its ring and its drill); never under words
    if (rand() < 0.7) {
      const a = { x: x + 11, y: yy }, q = pads.filter((p) => Math.abs(p.x - x) + Math.abs(p.y - yy) > 40 && Math.abs(p.x - x) + Math.abs(p.y - yy) < 170).sort((p, o) => Math.abs(p.x - x) + Math.abs(p.y - yy) - (Math.abs(o.x - x) + Math.abs(o.y - yy)))[0];
      const b2 = q ? { x: q.x - 11, y: q.y } : { x: x + 11 + (rand() - 0.5) * 60, y: yy + (rand() < 0.5 ? -1 : 1) * (24 + rand() * 40) };
      const bb = { x: Math.min(a.x, b2.x) - 2, y: Math.min(a.y, b2.y) - 2, w: Math.abs(a.x - b2.x) + 4, h: Math.abs(a.y - b2.y) + 4 };
      if (!P.words.any(bb, 1) && (q || !P.taken.some((t) => hit(t, { x: b2.x - 4, y: b2.y - 4, w: 8, h: 8 })))) {
        P.trace.push(\`<path class="vb-trace vb-thinner" d="\${route(a, b2, false, 0)}"/>\`);
        if (!q) { P.vias += circ(b2.x, b2.y, 1.3); P.rings += circ(b2.x, b2.y, 2.8); }
      }
    }
    pads.push({ x, y: yy });
  }
  for (const [x0, y0, dx, dy, len] of [[B.x, B.y + 9, 1, 0, B.w], [B.x, B.y + B.h - 9, 1, 0, B.w], [B.x + 9, B.y, 0, 1, B.h], [B.x + B.w - 9, B.y, 0, 1, B.h]]) {
    for (let t = 44; t < len - 44; t += 11) { const vx = x0 + dx * t, vy = y0 + dy * t; if (!P.taken.some((q) => vx > q.x - 2 && vx < q.x + q.w + 2 && vy > q.y - 2 && vy < q.y + q.h + 2)) P.vias += circ(vx, vy, 1.1); }
  }
  let cr = '';
  for (let xx = B.x + 50; xx < B.x + B.w - 20; xx += 50) for (let yy = B.y + 50; yy < B.y + B.h - 20; yy += 50) if (!P.words.any({ x: xx - 3, y: yy - 3, w: 6, h: 6 }, 1.5)) cr += \`M\${n1(xx - 2.5)} \${n1(yy)}h5M\${n1(xx)} \${n1(yy - 2.5)}v5\`;
  P.under.push(path(cr, 'vb-cross'));
  // loose wires between this chapter's parts
  const here = P.parts.filter((p) => p.ch === id);
  for (let tries = 0; tries < 200 && wires.filter((w) => here.some((p) => p.id === w.of[0])).length < (narrow ? 2 : 4); tries++) {
    const a = here[Math.floor(rand() * here.length)], b = here[Math.floor(rand() * here.length)];
    if (!a || !b || a === b) continue;
    const pa = { x: a.r.x + a.r.w * rand(), y: a.r.y + (rand() < 0.5 ? 0 : a.r.h) }, pb = { x: b.r.x + b.r.w * rand(), y: b.r.y + (rand() < 0.5 ? 0 : b.r.h) };
    const d = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    if (d < 90 || d > 300 * k) continue;
    wires.push({ a: pa, b: pb, slack: 1.1 + rand() * 0.2, of: [a.id, b.id] });
  }
  const c: Ch = { id, n: String(ci).padStart(2, '0'), name, addr: addrOf(ci), y: B.y, h: B.h };
  chapters.push(c);
  // what lies off the board, under it, the very last on the panel (the last board's keyboard, its notes, its pencil):
  // on the panel's own ground, plain paper from a slot under the board to the panel's foot, no hatching under them
  let deskH = 0;
  if (P.desk) {
    // a rack's keyboard drawer: a steel tray between the rails on its two slides (bolted to the rails at its head), its
    // rim round it, open where the keyboard's cable goes up over it, its handle out of its front; on its floor a pad,
    // stitched round, its rule along its foot; on the pad what is used at the machine
    const { RAIL: R0 } = measures(W), y0d = B.y + B.h + SLOT, SW = narrow ? 6 : 12, RIM = narrow ? 4 : 6, RT = narrow ? 10 : 18;
    // (behind the drawer, between it and the rack, the room its cable arm folds in)
    const tx0 = R0 + SW + 5, tx1 = W - R0 - SW - 5, ty0 = y0d + (narrow ? 48 : 82);
    const yEnd = P.desk(ty0 + RIM + 12, tx0 + RIM + 10, tx1 - RIM - 10, y0d, ty0);
    P.desk = undefined;
    const ty1 = yEnd + (narrow ? 8 : 24), hy1 = ty1 + (narrow ? 14 : 24), cab = P.deskOut?.cable ?? (tx0 + tx1) / 2, du = P.deskOut?.u ?? 1;
    deskH = hy1 + 14 - (B.y + B.h);
    const x0 = R0 + 0.5, x1 = W - R0 - 0.5, y1 = B.y + B.h + deskH + SLOT - 0.5, rr = 3.5;
    const rrect = (r: R, q: number) => \`M\${n1(r.x + q)} \${n1(r.y)}H\${n1(r.x + r.w - q)}A\${q} \${q} 0 0 1 \${n1(r.x + r.w)} \${n1(r.y + q)}V\${n1(r.y + r.h - q)}A\${q} \${q} 0 0 1 \${n1(r.x + r.w - q)} \${n1(r.y + r.h)}H\${n1(r.x + q)}A\${q} \${q} 0 0 1 \${n1(r.x)} \${n1(r.y + r.h - q)}V\${n1(r.y + q)}A\${q} \${q} 0 0 1 \${n1(r.x + q)} \${n1(r.y)}Z\`;
    const tray: R = { x: tx0, y: ty0, w: tx1 - tx0, h: ty1 - ty0 }, mat: R = { x: tx0 + RIM + 8, y: ty0 + RIM + 8, w: tx1 - tx0 - 2 * RIM - 16, h: ty1 - ty0 - 2 * RIM - 16 }, mq = RT - RIM - 4;
    // the pad's rule along its foot, a tick a centimetre, the tens named; its name at its corner
    let ticks = '', nums = '';
    const cm = du * 10, ry = mat.y + mat.h - 7;
    for (let i = 0, xx = mat.x + mq + 4; xx < mat.x + mat.w - mq - 4; i++, xx += cm) { ticks += \`M\${n1(xx)} \${n1(ry)}v\${i % 10 ? (i % 5 ? -3 : -5) : -7}\`; if (!(i % 10) && !narrow) nums += T(xx + 2.5, ry - 6, String(i), 'vm'); }
    const mmW = Math.round(mat.w / du), mmH = Math.round(mat.h / du);
    P.under.splice(m0.under, 0, \`<path class="vb-desk" d="M\${n1(x0)} \${n1(y0d)}H\${n1(x1)}V\${n1(y1 - rr)}Q\${n1(x1)} \${n1(y1)} \${n1(x1 - rr)} \${n1(y1)}H\${n1(x0 + rr)}Q\${n1(x0)} \${n1(y1)} \${n1(x0)} \${n1(y1 - rr)}Z"/>\` + path(\`M\${n1(x0)} \${n1(y0d)}H\${n1(x1)}\`, 'vb-thin') +
      \`<path class="vb-body" d="\${rrect(tray, RT)}"/><path class="vb-thin" d="\${rrect(mat, mq)}"/><path class="vb-keep" d="\${rrect({ x: mat.x + 4, y: mat.y + 4, w: mat.w - 8, h: mat.h - 8 }, Math.max(2, mq - 4))}"/>\` +
      path(ticks, 'vb-tick') + nums + (narrow ? '' : T(mat.x + mat.w - mq - 6, mat.y + 16, \`DESK PAD · 机 · \${mmW} × \${mmH} MM · STITCHED\`, 'vm', 'end')));
    SOL({ k: 'tray', r: tray, rim: RIM, rq: RT, sw: SW, slides: [R0 + 2, W - R0 - 2 - SW], top: y0d - SLOT, handle: hy1, cable: cab, rail: R0, u: narrow ? 0.6 : 1 });
  }
  // the rails beside it, and its tabs: on its own sheet, with it. The left one pierced and ruled; the right one the
  // rail the back's carriage runs on (verso.ts)
  const { RAIL } = measures(W), step = narrow ? 20 : 24, top = ci === 0 ? RAIL : B.y - SLOT, end = B.y + B.h + deskH + SLOT;
  for (let yy = RAIL + 12 + Math.max(0, Math.ceil((top - RAIL - 12) / step)) * step; yy < end; yy += step) { P.drills += circ(RAIL / 2, yy, narrow ? 2 : 3.2); P.rings += circ(RAIL / 2, yy, narrow ? 3.6 : 5.6); }
  P.under.push(railOf(W, RAIL, ci === 0 ? RAIL + 8 : top, end, narrow));
  // the rail itself, standing: a linear guide on its base plate, the length of the board (versosolid.ts, lrail())
  { const y0r = ci === 0 ? RAIL + 8 : top; SOL({ k: 'lrail', r: { x: W - RAIL + 3, y: y0r, w: RAIL - 6, h: end - y0r }, w: narrow ? 9 : 17, h: narrow ? 9 : 18, pitch: narrow ? 40 : 60 }); }
  let tk = '';
  for (let i = Math.max(1, Math.ceil((top - RAIL - 10) / 10) + 1), yy = RAIL + 10 + (i - 1) * 10; yy < end; yy += 10, i++) { tk += \`M\${RAIL} \${yy}h\${i % 10 ? -3 : -7}\`; if (!(i % 10) && !narrow) P.under.push(TR(RAIL - 10, yy + 12, String(i), 'vm')); }
  P.under.push(path(tk, 'vb-tick'), tabsOf(c, W, X0, BW, SLOT, narrow));
  F.sheets.push(sheetFrom(id, top - 20, end + 20, m0));
  return B.h + deskH;
}

export function build(W: number, solid = false): Board {
  const { wide, narrow, k, RAIL, SLOT, pad } = measures(W);
  VW = W;
  // (the ids counted from the panel's top every time it is laid: the boards laid beside the window count the same)
  ctlN = 0;
  P = pen(solid);
  const fs = facts();
  const X0 = RAIL + SLOT, BW = W - 2 * X0;
  const chapters: Ch[] = [];
  let led: R = { x: 0, y: 0, w: 0, h: 0 }, scope: R = { ...led }, rom: R = { ...led };
  let y = RAIL + SLOT;
  const wires: Board['wires'] = [], cables = P.cables;
  let jn = 0;

  const F: Run0 = { W, solid, wide, narrow, k, SLOT, pad, X0, BW, fs, jn: 0, wires, chapters, sheets: [] };
  CHAPTERS.forEach(([id, name, line], ci) => { y += layBoard(F, id, name, line, ci, y) + SLOT; });
  const H = y + RAIL - SLOT + SLOT;

  // ── the panel's frame: its edge, the slots hatched between the boards (the rails, pierced and ruled, are drawn with
  //    each board, on its sheet)
  const frame = \`<defs><pattern id="vb-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="vb-hatchl" d="M0 0V7"/></pattern>\${P.defs.join('')}</defs>\` +
    \`<rect class="vb-edge" x="0.5" y="0.5" width="\${W - 1}" height="\${n1(H - 1)}" rx="10"/><rect class="vb-slots" x="\${RAIL}" y="\${RAIL}" width="\${W - 2 * RAIL}" height="\${n1(H - 2 * RAIL)}" rx="4"/>\` +
    T(RAIL + 10, RAIL - 9, \`BRAZDEPINA.COM · VERSO · A PANEL OF \${CHAPTERS.length} · REV \${rev()} · \${today()}\`, 'vm');

  // the map of the panel, in the last chapter: every board in its place, and a frame for the window (verso.ts moves it)
  if (P.map) {
    // (the map stands in the middle of its place, or further left where its names would reach the revisions beside it)
    const m = P.map.r, s = Math.min(m.w / W, m.h / H), name = (c: Ch) => \`\${c.n} \${c.name.toUpperCase()} · \${c.addr}\`;
    const lw = Math.max(0, ...chapters.filter((c) => c.h * s > 10).map((c) => textW(name(c), 'vm')));
    const ox = Math.max(m.x, Math.min(m.x + (m.w - W * s) / 2, m.x + m.w + 40 * k - lw - 10 - W * s)), out: string[] = [], names: R[] = [];
    out.push(box({ x: ox, y: m.y, w: W * s, h: H * s }, 'vb-body', 2));
    const [fs] = sizeOf('vm');
    for (const c of chapters) {
      if (c.h * s > 10) names.push({ x: ox + W * s + 10, y: m.y + c.y * s + 9 - fs * 0.78, w: textW(name(c), 'vm'), h: fs * 0.98 });
      out.push(box({ x: ox + X0 * s, y: m.y + c.y * s, w: BW * s, h: c.h * s }, 'vb-die') + (c.h * s > 10 ? path(\`M\${n1(ox + (X0 + BW) * s)} \${n1(m.y + c.y * s + 6)}h\${n1(X0 * s + 8)}\`, 'vb-thin') + T(ox + W * s + 10, m.y + c.y * s + 9, name(c), 'vm') : ''));
    }
    P.map = { r: { x: ox, y: m.y, w: W * s, h: H * s }, s };
    const sh = F.sheets.find((x) => x.id === 'verso');
    // the board's crosses were set before these names were known: the ones under a name go
    const under = (x: number, y: number) => names.some((q) => x > q.x - 4 && x < q.x + q.w + 4 && y > q.y - 4 && y < q.y + q.h + 4);
    if (sh) sh.svg = sh.svg.replace(/(<path class="vb-cross" d=")([^"]*)(")/g, (_, a2: string, d: string, z: string) => a2 + (d.match(/M[-\\d.]+ [-\\d.]+h5M[-\\d.]+ [-\\d.]+v5/g) ?? []).filter((q) => { const [, x, y] = /M[-\\d.]+ [-\\d.]+h5M([-\\d.]+) ([-\\d.]+)v5/.exec(q)!; return !under(+x, +y + 2.5); }).join('') + z) + \`<g class="vb-top">\${out.join('')}</g>\`;
  }
  const L = P.parts.find((p) => p.id === 'led'), S = P.parts.find((p) => p.id === 'scope'), O = P.listings.find((l) => l.file === 'verso.ts');
  return { W, H, frame, sheets: F.sheets, parts: P.parts, listings: P.listings, ctls: P.ctls, lights: P.lights, faces: P.faces, chapters, fans: P.fans, led: L?.r ?? led, scope: S?.r ?? scope, rom: O?.r ?? rom, rpm: P.rpm, map: P.map, solids: P.solids, wires, cables };
}

// ── After the last chapter: the expansions ───────────────────────────────────────
/** What an expansion board holds: the cases first, one a board, then the studies, then hardware for its own sake. */
function expItem(n: number): { key: string; name: string; year: string; kind: string; act: Act; rows: Array<[string, string]>; secs: string[]; line: string; parts: number; ai: number } {
  const ids = Object.keys(cases) as CaseId[], fs = facts();
  if (n < ids.length) {
    const c = cases[ids[n]], f = fs.find((x) => x.id === ids[n])!;
    const ai = (JSON.stringify(c).match(/\\b(AI|agents?|Copilot|models?|generative|LLM|assistant|machine learning|neural)\\b/gi) ?? []).length;
    return { key: ids[n], name: c.name, year: f.year, kind: 'CASE', act: { k: 'case', id: ids[n] }, rows: c.meta.slice(0, 7).map(([a, b]) => [a, b] as [string, string]), secs: f.secs, line: \`Node · \${f.pins} parts · \${f.year}\`, parts: f.pins, ai };
  }
  // every study on one board, each a cartridge
  if (n === ids.length) return { key: 'studies', name: 'Studies', year: '', kind: 'STUDIES', act: { k: 'work' }, rows: [['Board', 'Every study, a cartridge'], ['Holds', \`\${experiments.length} cartridges\`], ['Runs on', 'A card of its own']], secs: ['VCC', 'GND', 'CLK', 'DATA', 'SDA', 'SCL', 'CS', 'IRQ', 'DMA'], line: \`Sandbox · \${experiments.length} cartridges\`, parts: experiments.length, ai: 0 };
  // the last: the board that runs them all
  return { key: 'maestro', name: 'Maestro', year: '', kind: 'FINALE', act: { k: 'work' }, rows: [['Board', 'The last one'], ['Conducts', \`Every board before it, \${CHAPTERS.length + n}\`], ['Runs on', 'Mains, held by its own cells']], secs: ['FS1', 'BUS', 'BANK', 'VCC', 'GND', 'CLK', 'DATA', 'SDA', 'SCL'], line: 'Raw power · every board, conducted', parts: 99, ai: 99 };
}
/** A board added at the panel's foot (verso.ts asks for one as the reader nears it): from y0, the foot until now; up to
 *  forty. Its print, what stands on it and what works, and the panel's new height. */
export function expansion(W: number, solid: boolean, n: number, y0: number): { sheet: Sheet; H: number; parts: Part[]; ctls: Ctl[]; lights: Board['lights']; faces: Board['faces']; solids: Solid[]; cables: Cable[]; chapter: Ch } | null {
  // every case, every study, then the last board
  if (n > Object.keys(cases).length + 1) return null;
  const { wide, narrow, k, RAIL, SLOT, pad } = measures(W);
  VW = W;
  P = pen(solid);
  const X0 = RAIL + SLOT, BW = W - 2 * X0, chapters: Ch[] = [];
  const F: Run0 = { W, solid, wide, narrow, k, SLOT, pad, X0, BW, fs: facts(), jn: 200 + n * 12, wires: [], chapters, sheets: [] };
  const it = expItem(n), ci = 10 + n, id = \`x\${n}\`, rnd = rng(n * 7919 + 17);
  const picks = BLOCKS().filter((b) => b !== 'thermo').sort(() => rnd() - 0.5).slice(0, (wide ? 3 : 2) + tierOf(n) * (wide ? 2 : 1));
  const content = (hw: R, cx: number, cw: number) => {
    const b = rig({ W }, n, id, ci, hw, cx, cw, k, wide, narrow);
    sheet(hw, 't', 0, { kind: 'bom', t: it.name, jp: it.kind === 'CASE' ? '事例' : it.kind === 'STUDY' ? '習作' : it.kind === 'FINALE' ? '指揮者' : '拡張', head: ['', ''], rows: it.rows.map(([a, b2]) => ({ cells: [plain(a), b2] })) });
    return b;
  };
  const h = layBoard(F, id, it.name, \`\${it.kind} · \${it.line}\`, ci, y0, { content, picks, jp: it.kind === 'FINALE' ? '指揮者' : it.kind === 'STUDIES' ? '習作' : '拡張', fin: it.kind === 'FINALE', year: it.year });
  const end = y0 + h + SLOT;
  return { sheet: F.sheets[0], H: end + RAIL, parts: P.parts, ctls: P.ctls, lights: P.lights, faces: P.faces, solids: P.solids, cables: P.cables, chapter: chapters[0] };
}

/** How much a piece of work asks of its board: by how many parts it holds, and how much of it is AI. A study is light;
 *  the cases with the most parts get the most machine (a pump and its radiator, a card in its slot or two of them,
 *  eight modules); the cases most made of AI get a workstation: four cards side by side, bridged, on a board with its
 *  memory either side of the processor. */
const tierOf = (n: number): 1 | 2 | 3 | 4 | 5 => {
  const it = expItem(n);
  if (it.kind === 'FINALE') return 5;
  if (it.kind === 'STUDIES') return 3;
  if (it.kind !== 'CASE') return it.secs.length > 7 ? 2 : 1;
  if (it.ai >= 12) return 5;
  const p = it.parts;
  return p >= 9 ? 4 : p >= 6 ? 3 : p >= 4 ? 2 : 1;
};
/** The machine an expansion board is given for its piece of work, drawn at a real one's proportions (u: the drawing's
 *  pixels to a millimetre), laid out a little differently on every board: the processor in its socket under its
 *  cooling (a heat sink, a tower, or a pump and its radiator), the regulators round it under their heat sinks, its
 *  memory standing in its slots, its drives, its cards standing in their slots and screwed to the case's rail (four of
 *  them, bridged, on a workstation), the supply that feeds them, every lead plugged into its header and laid in a lane
 *  of its own, the lights and the code that say how it is, a screen that says what runs. Every lead can be pulled, every
 *  module taken out, every screw undone (versomachine.ts says what follows). */
/** Clips on posts under every raised glass line of a board: on the straight runs between its turns (never its first or
 *  last, which leave a fitting), 90 mm apart and at least two to a long run, where the post's footprint is clear. */
function holdLines(cables: Cable[], ways: R[]) {
  for (const cb of cables) {
    if (cb.kind !== 'glass' || !cb.up || !cb.via?.length) continue;
    // (a hard line runs level at the height of its higher end's fitting top, or higher where it is told to)
    const rr = (cb.sc ?? 1) * 3.9, uu = rr / 5, pts = [cb.a, ...cb.via, cb.b], z = Math.max((cb.za ?? 0) + 1.6 * rr, (cb.zb ?? 0) + 1.6 * rr, cb.up);
    const own = new Set(wayOf(cb).map((q) => JSON.stringify(q)));
    for (let i = 1; i < pts.length - 2; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y);
      if (L < 60 * uu) continue;
      const n2 = Math.max(1, Math.round(L / (90 * uu)));
      for (let k = 0; k < n2; k++) {
        const t = (k + 0.5) / n2, c = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, foot: R = { x: c.x - 4 * uu, y: c.y - 4 * uu, w: 8 * uu, h: 8 * uu };
        // (only its foot stands on the board; the saddle is in the air, over what the line passes over. A part's keep-out
        // margin may take it, the part itself not)
        if (P.taken.some((q) => !own.has(JSON.stringify(q)) && hit(q, foot, -6)) || ways.some((q) => !own.has(JSON.stringify(q)) && hit(q, foot, -2))) continue;
        // (across the line: the clip is drawn for a line along x; a line along y turns it a quarter)
        SOL({ k: 'clip', c, z, r: rr, u: uu, along: Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? 'x' : 'y' });
        take(foot, 1);
      }
    }
  }
}
/** Where the memory starts under a tower cooler: past the fan's half width (60) and the fin stack's (62), 4 mm clear. */
const RAM_TOWER = 66;
function rig(_F0: { W: number }, n: number, id: string, _ci: number, hw: R, cx: number, cw: number, k: number, wide: boolean, narrow: boolean): number {
  const it = expItem(n), tier = tierOf(n), name = plain(it.name), cables = P.cables, rr = rng(n * 9173 + 11), pick = <V,>(a: V[]) => a[Math.floor(rr() * a.length)];
  const ws = tier === 5, water = tier >= 3, fin = it.kind === 'FINALE', crt = it.kind === 'STUDIES';
  const u = narrow ? (cw - 20) / (ws ? 456 : water ? 416 : 356) : Math.min(2.6 * k, (cw - 40) / (ws ? 600 : water ? 575 : 540));
  const ox = cx + (narrow ? 8 : 14 * u), oy = hw.y + 46 * k;
  const X = (v: number) => ox + v * u, Y = (v: number) => oy + v * u, M = (x: number, y: number, w: number, h: number): R => ({ x: X(x), y: Y(y), w: w * u, h: h * u });
  // its names are set last, where no lead lies over them and no tall part leans over them; the leads' ways are kept
  // clear of everything else
  const labels: Array<[number, number, string, number, string, string]> = [], ways: R[] = [], talls: Array<[R, number]> = [];
  const say = (x: number, y: number, s: string, max: number, cls = 'vm', anchor = '') => { labels.push([x, y, s, max, cls, anchor]); };
  const reserve = (cb: Cable) => { ways.push(...reserveWay(cb)); };
  const pid = \`xp-\${n}\`;
  let bottom = oy;
  const low = (r: R, pad = 0) => { bottom = Math.max(bottom, r.y + r.h + pad); return r; };
  const plugAt = (cb: Cable & { id: string; feeds: string; label: string }) => {
    cables.push(cb);
    reserve(cb);
    const end = cb.plug === 'a' ? cb.a : cb.b, d = cb.plug === 'a' ? cb.da : cb.db, s = 12 + 6 * u;
    const top = cb.plug === 'a' ? cb.ea === 'top' || cb.ea === 'pcietop' : cb.eb === 'top' || cb.eb === 'pcietop';
    const k = top ? 0 : 8;
    ctl({ id: cb.id, kind: 'plug', r: { x: end.x + d.x * k - s / 2, y: end.y + d.y * k - s / 2, w: s, h: s }, label: cb.label, act: 'plug', z: top ? (cb.plug === 'a' ? cb.za ?? 0 : cb.zb ?? 0) + 10 * u : undefined });
  };
  const header = (r: R, cols: number, rows: number, label: string, at: 'above' | 'below' | 'left' | 'right' = 'above', o: { latch?: Pt; kind?: 'kk'; p?: number } = {}) => {
    take(r, 2);
    P.top.push(box(r, 'vb-body', 0.8), box({ x: r.x + 1.2, y: r.y + 1.2, w: r.w - 2.4, h: r.h - 2.4 }, 'vb-keep'));
    SOL({ k: 'hdr', r, cols, rows, h: 8.6 * u, latch: o.latch, kind: o.kind, p: o.p !== undefined ? o.p * u : undefined, u });
    if (label) say(at === 'left' ? r.x - 4 : at === 'right' ? r.x + r.w + 4 : r.x, at === 'above' ? r.y - 4 : at === 'below' ? r.y + r.h + 9 : r.y + r.h / 2 + 3, label, 140, 'vm', at === 'left' ? 'end' : '');
  };

  // ── what this board is given: its fans' size, where its socket stands, how much memory, which cards
  const fs = ws ? 140 : water ? pick([120, 120, 140]) : 120, nf = ws ? 3 : tier === 4 && !narrow ? (fs === 140 ? 2 : 3) : 2;
  const rl = nf * fs + 37, z0 = water ? fs + 64 : 48;
  const sx = ws ? 168 : 70 + Math.round(rr() * 22), nd = ws ? 8 : tier === 1 ? 2 : tier === 4 ? pick([4, 8]) : tier === 2 ? pick([2, 4]) : 4;
  // ── the radiator along the top, its fans on it, each fan's lead down to its header
  let rad: R | null = null;
  if (water) {
    const rx = narrow ? 0 : Math.round(rr() * 18);
    rad = low(take(M(rx, 0, rl, fs), 6));
    P.top.push(box(rad, 'vb-body', 3));
    say(rad.x, rad.y - 22, \`RAD · \${nf * fs} MM · \${nf} × \${fs} · COPPER\`, rad.w, 'vt');
    SOL({ k: 'rad', r: rad, n: nf, id: \`\${id}-rad\`, tank: 18 * u, ht: 27 * u, u, fit: 'l' });
    talls.push([rad, (27 + fs * 0.1) * u]);
    for (let i = 0; i < nf; i++) {
      const fcx = rx + 18 + (i + 0.5) * fs, fid = \`\${id}-rad-f\${i}\`;
      ctl({ id: fid, kind: 'fan', r: M(fcx - fs * 0.46, 4, fs * 0.92, fs * 0.92), label: \`Fan \${i + 1} · \${fs} MM · press to stop it\`, act: 'fan', z: (27 + fs * 0.1) * u });
      // (far enough under the radiator that its lead runs down to it, not curled straight into it)
      const hd = M(fcx + fs * 0.28 - 5.1, fs + 19, 10.2, 5.1);
      header(hd, 4, 1, \`FAN\${i + 1}\`, 'right', { latch: { x: 0, y: 1 }, kind: 'kk', p: 2.54 });
      plugAt({ id: \`\${id}-cf\${i}\`, a: { x: X(fcx + fs * 0.28), y: Y(fs) }, da: { x: 0, y: 1 }, za: 22 * u, b: { x: hd.x + hd.w / 2, y: hd.y + hd.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 2.75 * u, sb: [10.2 * u, 5.1 * u, 4, 1], kind: 'fan', sc: u, of: [fid, fid], plug: 'b', feeds: \`fan:\${fid}\`, label: \`FAN\${i + 1} · its lead: pull it out\` });
    }
  }
  // ── the processor's own power, the regulators' heat sinks, the coils beside them
  const eps = ws ? 2 : tier >= 2 ? 2 : 1, epsR: R[] = [];
  for (let i = 0; i < eps; i++) { const r = M(i * 20.4, z0 - 2, 18.4, 9.6); epsR.push(r); header(r, 4, 2, '', 'above', { latch: { x: 0, y: 1 }, p: 4.2 }); }
  const vrmT = take(M(sx - 31, z0 + 2, 68, 18), 2), vrmL = take(M(0, z0 + 22, 22, 98), 2);
  P.top.push(box(vrmT, 'vb-body', 2), box(vrmL, 'vb-body', 2));
  SOL({ k: 'heatsink', r: vrmT, n: 22, along: 'x', h: 32 * u });
  if (water && !fin && !narrow) {
    // on a liquid board the long VRM row is cooled by the rack's water: a cold plate on it, its two ports, its lines to
    // the rack's supply and return beside the board
    SOL({ k: 'box', r: vrmL, h: 14 * u, round: 2 * u, id: \`\${id}-vrmcp\` });
    SOL({ k: 'engr', r: { x: vrmL.x + 4 * u, y: vrmL.y + 30 * u, w: vrmL.w - 8 * u, h: 40 * u }, z: 14 * u + 0.05, rows: ['VRM · COLD PLATE · RACK WATER'], rot: true });
    for (const [sx, sy] of [[0.25, 0.04], [0.75, 0.04], [0.25, 0.96], [0.75, 0.96]]) SOL({ k: 'screw', c: { x: vrmL.x + vrmL.w * sx, y: vrmL.y + vrmL.h * sy }, s: 0.22 * u, z: 14 * u });
    const rp = rackPipes(_F0.W);
    [[rp.x0, z0 + 34], [rp.x1, z0 + 108]].forEach(([px, py], i) => reserve(cables[cables.push({ id: \`\${id}-rw\${i}\`, a: { x: px, y: Y(py) }, da: { x: 0, y: 0 }, ea: 'fit', za: rp.z + rp.r, b: { x: X(11), y: Y(py) }, db: { x: 0, y: 0 }, eb: 'fit', zb: 14 * u, kind: 'hose', sc: (2.6 * u) / 3.9, of: [\`\${id}-vrmcp\`, \`\${id}-vrmcp\`] }) - 1]));
  } else SOL({ k: 'heatsink', r: vrmL, n: 30, along: 'y', h: 36 * u });
  talls.push([vrmT, 32 * u], [vrmL, 36 * u], [M(sx - 47, z0 + 33, 94, 78), 50 * u]);
  for (const [r, a] of [[vrmT, 'x'], [vrmL, 'y']] as Array<[R, 'x' | 'y']>) for (const t of [0.1, 0.9]) SOL({ k: 'screw', c: a === 'x' ? { x: r.x + r.w * t, y: r.y + r.h / 2 } : { x: r.x + r.w / 2, y: r.y + r.h * t }, s: 0.3 * u, z: (a === 'x' ? 32 : 36) * u });
  say(vrmL.x, vrmL.y + vrmL.h + 30, !wide ? 'VRM' : \`VRM · \${ws ? '20 + 2' : '16 + 1'}\`, vrmL.w + 60);
  for (let i = 0; i < 6; i++) { const r = M(sx - 27 + i * 10.5, z0 + 22, 9, 9); take(r, 1); P.top.push(box(r, 'vb-body', 1)); SOL({ k: 'box', r, h: 6 * u, round: 1, top: 'coil' }); }
  if (!ws) for (let i = 0; i < 7; i++) { const r = M(25, z0 + 25 + i * 12.5, 9, 9); take(r, 1); P.top.push(box(r, 'vb-body', 1)); SOL({ k: 'box', r, h: 6 * u, round: 1, top: 'coil' }); }
  // ── the socket and the processor in it, named after the work
  const C = { x: X(sx), y: Y(z0 + 72) }, pw = ws ? 56 : 37.5, ph = ws ? 72 : 45, pk = M(sx - pw / 2, z0 + 72 - ph / 2, pw, ph), lid: R = { x: pk.x + 3 * u, y: pk.y + 4 * u, w: pk.w - 6 * u, h: pk.h - 8 * u }, ilm = take(M(sx - 32 - (ws ? 8 : 0), z0 + 35 - (ws ? 8 : 0), 64 + (ws ? 16 : 0), 74 + (ws ? 16 : 0)), 2);
  P.top.push(box(ilm, 'vb-keep', 3), \`<g class="vb-part" data-part="\${pid}">\${box(pk, 'vb-body', 2)}\${box(lid, 'vb-die', 4)}</g>\`);
  part({ id: pid, ref: \`U\${100 + n}\`, name, note: \`\${it.kind.toLowerCase()} · \${it.line} · press to open it\`, r: pk, act: it.act });
  SOL({ k: 'chip', r: pk, h: 1.6 * u, legs: 0, n: 0, marks: [], id: pid });
  SOL({ k: 'ihs', r: lid, z: 1.6 * u, h: 2.6 * u, id: pid, marks: [clipC(name, 12), \`\${it.kind} · \${it.year}\`, \`TIER \${tier} · \${it.parts} PARTS\`] });
  SOL({ k: 'socket', r: pk, lid, id: pid });
  const hs = ws ? 47 : 39, holes = [[-hs, -hs], [hs, -hs], [-hs, hs], [hs, hs]].map(([dx, dy]) => ({ x: C.x + dx * u, y: C.y + dy * u }));
  for (const h of holes) { P.drills += circ(h.x, h.y, 2 * u); P.rings += circ(h.x, h.y, 4 * u); }
  // how it is cooled: a heat sink, a tower with its fan, or a pump; the fan's or the pump's lead to its header
  if (tier === 1) SOL({ k: 'heatsink', r: { x: C.x - 32 * u, y: C.y - 32 * u, w: 64 * u, h: 64 * u }, n: 16, along: 'x', h: 28 * u });
  else if (tier === 2) {
    // (its fan's header beyond the memory, above its slots: a fan's lead hangs off its frame's corner and is laid to it
    // over the modules; a header against the fan made the lead stand up in a loop and the board's leads drape over it)
    const memEnd = sx + RAM_TOWER + nd * 9.4 + Math.floor(nd / 2) * 4, fr: R = { x: C.x - 62 * u, y: C.y - 55 * u, w: 124 * u, h: 110 * u }, cpuFan = M(memEnd + 0.8, z0 + 62, 10.2, 5.1);
    SOL({ k: 'fins', r: fr, n: 48, along: 'x', h: 62 * u, z: 6 * u });
    SOL({ k: 'fan', c: C, S: 120 * u, blades: 9, frame: true, id: \`\${id}-cool\`, z: 68 * u });
    talls.push([fr, 80 * u]);
    ctl({ id: \`\${id}-cool\`, kind: 'fan', r: { x: C.x - 60 * u, y: C.y - 60 * u, w: 120 * u, h: 120 * u }, label: 'Its cooler · press to stop it', act: 'fan', z: 80 * u });
    header(cpuFan, 4, 1, '', 'below', { latch: { x: 0, y: -1 }, kind: 'kk', p: 2.54 });
    plugAt({ id: \`\${id}-cpuf\`, a: { x: C.x + 58 * u, y: C.y - 40 * u }, da: { x: 1, y: 0 }, za: 70 * u, b: { x: cpuFan.x + cpuFan.w / 2, y: cpuFan.y + cpuFan.h / 2 }, db: { x: -1, y: 0 }, eb: 'top', zb: 2.75 * u, sb: [10.2 * u, 5.1 * u, 4, 1], kind: 'fan', sc: u, of: [\`\${id}-cool\`, \`\${id}-cool\`], plug: 'b', feeds: \`fan:\${id}-cool\`, label: 'CPU_FAN · its lead: pull it out' });
  } else if (rad) {
    const pr = (fin ? 52 : ws ? 40 : 33) * u;
    SOL({ k: 'pump', c: C, r: pr, id: \`\${id}-pump\`, holes, plate: 7 * u, h: 40 * u });
    ctl({ id: \`\${id}-pump\`, kind: 'screen', r: { x: C.x - pr, y: C.y - pr, w: 2 * pr, h: 2 * pr }, label: 'The pump’s screen', act: 'screen', z: 47 * u });
    P.faces.push({ id: \`\${id}-pump\`, ch: id, y: C.y, kind: 'pump' });
    const zf = 7 * u + 40 * u + 5.5 * u * 1.6, custom = tier >= 4 && !fin && !narrow;
    if (!custom) for (const [i, fy] of [[-1, 0.86], [1, 0.6]] as Array<[number, number]>) reserve(cables[cables.push({ a: { x: C.x + i * pr * 0.62, y: C.y - pr * 0.62 }, da: { x: 0, y: -1 }, via: [{ x: X(34 + (i + 1) * 9), y: Y(fs + 9) }], b: { x: rad.x + 9 * u, y: rad.y + rad.h * fy }, db: { x: 0, y: 1 }, za: zf, zb: 27 * u + 8 * u, of: [\`\${id}-pump\`, \`\${id}-rad\`], kind: fin ? 'glass' : 'hose', ea: 'fit', eb: 'fit', sc: (5 * u) / 3.9 }) - 1]);
    else {
      // a custom loop, as a big machine's is: the block on the processor, the radiator, a reservoir on its own D5 pump
      // beside the radiator, hard lines of glass between them; a T-fitting with its sensor and its lead on the way into
      // the block, a drain under the reservoir; the loop's order printed on the board
      const rx2 = (rad.x + rad.w - ox) / u + 44, rc2 = { x: X(rx2), y: Y(fs / 2) }, rh2 = 76;
      take({ x: rc2.x - 32 * u, y: rc2.y - 32 * u, w: 64 * u, h: 64 * u }, 4);
      SOL({ k: 'res', c: rc2, r: 22 * u, h: rh2 * u, u, id: \`\${id}-res\` });
      talls.push([{ x: rc2.x - 32 * u, y: rc2.y - 32 * u, w: 64 * u, h: 64 * u }, rh2 * u]);
      say(rc2.x - 32 * u, rc2.y - 38 * u, 'RES 150 · D5 · 4800 RPM', 120 * u);
      let glN = 0;
      const glassL = (a: Pt, b: Pt, za: number, zb: number, via: Pt[], up?: number) => reserve(cables[cables.push({ id: \`\${id}-gl\${glN++}\`, a, da: { x: 0, y: 0 }, b, db: { x: 0, y: 0 }, za, zb, via, up, of: [\`\${id}-pump\`, \`\${id}-rad\`], kind: 'glass', ea: 'fit', eb: 'fit', sc: (5 * u) / 3.9 }) - 1]);
      const rIn = { x: rad.x + 9 * u, y: rad.y + rad.h * 0.6 }, rOut = { x: rad.x + 9 * u, y: rad.y + rad.h * 0.86 };
      // block → radiator; radiator → over the top of it → reservoir; reservoir's pump → down beside the radiator → block
      glassL({ x: C.x - pr * 0.62, y: C.y - pr * 0.62 }, rIn, zf, 35 * u, [{ x: C.x - pr * 0.62, y: Y(fs + 40) }, { x: rIn.x + 22 * u, y: Y(fs + 40) }, { x: rIn.x + 22 * u, y: rIn.y }], 80 * u);
      glassL(rOut, { x: rc2.x - 11 * u, y: rc2.y }, 35 * u, rh2 * u, [{ x: X(-6), y: rOut.y }, { x: X(-6), y: Y(-12) }, { x: rc2.x - 11 * u, y: Y(-12) }], 60 * u);
      glassL({ x: rc2.x + 11 * u, y: rc2.y }, { x: C.x + pr * 0.62, y: C.y - pr * 0.62 }, rh2 * u, zf, [{ x: rc2.x + 11 * u, y: Y(fs + 26) }, { x: C.x + pr * 0.62, y: Y(fs + 26) }], 90 * u);
      // the loop's order, printed where nothing stands
      say(rc2.x + 40 * u, rc2.y + 4, 'LOOP · RES → D5 → CPU → RAD → RES', 220 * u);
      // the pump's lead into its header beside the reservoir
      const dh = M(rx2 + 36, fs / 2 + 10, 10.2, 5.1);
      header(dh, 4, 1, 'D5_PUMP', 'right', { latch: { x: 0, y: 1 }, kind: 'kk', p: 2.54 });
      plugAt({ id: \`\${id}-d5\`, a: { x: rc2.x + 22 * u, y: rc2.y + 8 * u }, da: { x: 1, y: 0 }, za: 14 * u, b: { x: dh.x + dh.w / 2, y: dh.y + dh.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 2.75 * u, sb: [dh.w, dh.h, 4, 1], kind: 'fan', sc: u, of: [\`\${id}-res\`, \`\${id}-res\`], plug: 'b', feeds: \`fan:\${id}-res\`, label: 'D5_PUMP · its lead: pull it out' });
    }
    const phd = M(sx + 37.8, z0 + 4, 10.2, 5.1);
    header(phd, 4, 1, '', 'right', { latch: { x: 0, y: -1 }, kind: 'kk', p: 2.54 });
    plugAt({ id: \`\${id}-pmp\`, a: { x: C.x + pr * 0.98, y: C.y - pr * 0.3 }, da: { x: 1, y: 0 }, za: 7 * u + 20 * u, b: { x: phd.x + phd.w / 2, y: phd.y + phd.h / 2 }, db: { x: 0, y: 1 }, eb: 'top', zb: 2.75 * u, sb: [10.2 * u, 5.1 * u, 4, 1], kind: 'fan', sc: u, of: [\`\${id}-pump\`, \`\${id}-pump\`], plug: 'b', feeds: \`pump:\${id}-pump\`, label: tier >= 4 && !fin && !narrow ? 'CPU block · its screen’s lead: pull it out' : 'AIO_PUMP · its lead: pull it out' });
    talls.push([{ x: C.x - pr, y: C.y - pr, w: 2 * pr, h: 2 * pr }, 50 * u]);
  }
  // ── its memory, standing in its slots, two to a channel (either side of the processor, on a workstation)
  // (a tower's 120 mm fan and its fin stack reach 62 mm either side of the socket: its memory starts past them, never
  //  under them; a pump's block is small and lets the memory stand close, as on a real board)
  const right0 = sx + (ws ? 57 : tier === 2 ? RAM_TOWER : 49), left0 = sx - 57;
  const slotX = (i: number) => (ws && i < 4 ? left0 - (i * 9.4 + Math.floor(i / 2) * 4) - 6.4 : right0 + (ws ? i - 4 : i) * 9.4 + Math.floor((ws ? i - 4 : i) / 2) * 4);
  for (let i = 0; i < nd; i++) {
    const did = \`\${id}-ram\${i}\`, sr = take(M(slotX(i), z0, 6.4, 145), 1);
    P.top.push(box(sr, 'vb-body', 1), box({ x: sr.x + sr.w * 0.38, y: sr.y + 3 * u, w: sr.w * 0.24, h: sr.h - 6 * u }, 'vb-keep'));
    SOL({ k: 'slot', r: sr, kind: 'dimm', id: did, h: 8 * u, u });
    SOL({ k: 'dimm', r: M(slotX(i) - 0.1, z0 + 5.8, 6.6, 133.4), h: 40 * u, z: 3 * u, id: did });
    ctl({ id: did, kind: 'dimm', r: sr, label: \`DIMM \${'ABCDEFGH'[Math.floor(i / 2) % 8]}\${(i % 2) + 1} · DDR5-6400 · \${ws ? 64 : 32} GB · press to take it out\`, act: 'dimm', z: 43 * u });
    P.faces.push({ id: did, ch: id, y: sr.y, kind: 'ram' });
  }
  const xs = Array.from({ length: nd }, (_, i) => slotX(i)), ramEnd = Math.max(...xs) + 6.4, ram0 = Math.min(...xs);
  talls.push([M(ram0, z0, ramEnd - ram0, 145), 43 * u]);
  say(X(right0), Y(z0 + 158), \`DDR5 · \${nd} × \${ws ? 64 : 32} GB\${ws ? ' · ECC' : ''}\`, (ramEnd - right0) * u + 40);
  // ── the supply's way in: the board's own 24 pins, its lights, its code, its two buttons
  // (on a phone its buttons stand under its lights, so that the 24 pins' lead has room beside them)
  const qx = ramEnd + 12, qb = Math.max(30 * u, 52), bs = Math.max(11 * u, 9);
  const ax0 = qx + (narrow ? Math.max(17 * u, 48) : Math.max(qb + bs / 2 + 4, qb + 20)) / u + 6, atx = M(ax0, z0 + 18, 10.2, 52.4);
  header(atx, 2, 12, 'ATX 24', 'below', { latch: { x: -1, y: 0 }, p: 4.2 });
  const post = take(M(qx, z0 + 2, 17, 10), 2), qp = Math.max(6.5 * u, 11);
  P.top.push(box(post, 'vb-body', 1));
  SOL({ k: 'seg', r: post, id: \`\${id}-post\`, n: 2 });
  ctl({ id: \`\${id}-post\`, kind: 'seg', r: post, label: 'The code it says as it starts: then its temperature', act: 'seg' });
  P.faces.push({ id: \`\${id}-post\`, ch: id, y: post.y, kind: 'post' });
  say(post.x, post.y + post.h + 9, 'Q-CODE', 60);
  ['CPU', 'DRAM', 'VGA', 'BOOT'].forEach((q, i) => {
    const c = { x: X(qx + 2), y: post.y + post.h + 22 + i * qp };
    take({ x: c.x - 4, y: c.y - 3, w: 40, h: 6 });
    P.top.push(box({ x: c.x - 2.6, y: c.y - 1.6, w: 5.2, h: 3.2 }, 'vb-small', 0.6), T(c.x + 6, c.y + 2.6, q));
    SOL({ k: 'led', c, id: \`\${id}-q\${i}\` });
  });
  for (const [i, nm, act] of [[0, 'POWER', 'boot'], [1, 'RESET', 'rigreset']] as Array<[number, string, string]>) {
    const s = bs, c = narrow ? { x: X(qx) + s / 2 + 2, y: post.y + post.h + 22 + 4 * qp + 6 + s / 2 + i * (s + 24) } : { x: X(qx) + qb, y: post.y + 4 + i * Math.max(22 * u, 30) };
    take({ x: c.x - s / 2 - 2, y: c.y - s / 2 - 2, w: s + 4, h: s + 16 }, 2);
    P.top.push(box({ x: c.x - s / 2, y: c.y - s / 2, w: s, h: s }, 'vb-body', 1.5), ring(c.x, c.y, s * 0.3), T(c.x, c.y + s / 2 + 10, nm, 'vm', 'middle'));
    SOL({ k: 'button', c, s, id: \`\${id}-\${act}\` });
    ctl({ id: \`\${id}-\${act}\`, kind: 'button', r: { x: c.x - s / 2 - 4, y: c.y - s / 2 - 4, w: s + 8, h: s + 8 }, label: nm === 'POWER' ? 'Power: start it' : 'Reset', act });
  }
  // ── its cards, standing in their slots, screwed to the rail: one, two apart, or four side by side and bridged
  let bridgeS: Extract<Solid, { k: 'bridge' }> | null = null;
  type Card = { gid: string; pcb: number; T: number; L: number; Hh: number; fans: number; conn: 1 | 2; blower: boolean };
  const cards: Card[] = [], s0 = water ? pick([0, 1]) : 0, pcb0 = z0 + 166 + s0 * 20.32;
  // whose cards: a workstation's are NVIDIA's; the others' by its seed, NVIDIA, AMD or Intel (Microsoft's partners that
  // make them); each named after its work, the egg in the number: the work's year as the model (Uber Rebrand's 2018 is
  // the GeForce RTX 2018)
  // (Braz: every graphics card an NVIDIA; another maker only with a reason and a drawing of its own)
  const maker: 'nvidia' | 'amd' | 'intel' = 'nvidia';
  const yr = String(it.year || '').match(/\\d{4}/)?.[0] ?? '2026';
  const modelOf = (b: 'nvidia' | 'amd' | 'intel') => ws ? \`RTX PRO \${yr} · BLACKWELL NEXT\` : b === 'amd' ? \`RADEON RX \${yr} XTX\` : b === 'intel' ? \`ARC B\${yr}\` : \`GEFORCE RTX \${yr}\`;
  // (Braz, 2026-11-26: "as placas de vídeo parece que têm todas o mesmo nome… tem que mudar nome e configuração dependendo
  // de tamanho") each card is the model its size makes it: the longest, three slots and three fans, the top of the line;
  // then down the ladder by length and thickness, its memory, its bus and its power down with it, as a family's are
  const specOf = (cd: { T: number; L: number; fans: number; blower: boolean }): { model: string; spec: { mem: string; pw: string; cool: string } } => {
    const base = modelOf(maker), heat = cd.T > 50 ? 'VAPOUR CHAMBER' : \`\${cd.L >= 285 ? 7 : 5} HEAT PIPES\`;
    if (cd.blower || ws) return { model: base, spec: { mem: '192 GB HBM4 ECC · 8192-BIT', pw: 'PCIE 7.0 × 16 · 12V-2×6 · TGP 600 W', cool: 'VAPOUR CHAMBER' } };
    if (cd.T > 50 && cd.L >= 330) return { model: \`\${base} TITAN\`, spec: { mem: '96 GB GDDR8 · 512-BIT · 3.2 GHZ', pw: 'PCIE 7.0 × 16 · 12V-2×6 · TGP 900 W', cool: heat } };
    if (cd.T > 50 && cd.L >= 300) return { model: \`\${base} TI\`, spec: { mem: '48 GB GDDR8 · 384-BIT · 3.0 GHZ', pw: 'PCIE 7.0 × 16 · 12V-2×6 · TGP 600 W', cool: heat } };
    if (cd.T > 50 || cd.L >= 285) return { model: \`\${base} SUPER\`, spec: { mem: '32 GB GDDR8 · 256-BIT · 2.8 GHZ', pw: 'PCIE 7.0 × 16 · 12V-2×6 · TGP 450 W', cool: heat } };
    return { model: base, spec: { mem: '24 GB GDDR8 · 192-BIT · 2.6 GHZ', pw: 'PCIE 6.0 × 8 · 12V-2×6 · TGP 300 W', cool: heat } };
  };
  if (tier === 3) { const L = narrow ? pick([267, 285]) : pick([285, 304, 313, 336]), T3 = pick([38, 58]); cards.push({ gid: \`\${id}-gpu0\`, pcb: pcb0, T: T3, L, Hh: T3 > 50 ? 140 : 126, fans: L > 300 ? 3 : 2, conn: 1, blower: false }); }
  if (tier === 4) {
    const L0 = narrow ? 285 : pick([304, 313, 336]), gap = pick([4, 5]), L1 = narrow ? 267 : pick([267, 285, 304]);
    cards.push({ gid: \`\${id}-gpu0\`, pcb: pcb0, T: 58, L: L0, Hh: 140, fans: 3, conn: 1, blower: false });
    cards.push({ gid: \`\${id}-gpu1\`, pcb: pcb0 + gap * 20.32, T: 38, L: L1, Hh: 126, fans: 2, conn: 1, blower: false });
  }
  if (ws) for (let g = 0; g < 4; g++) cards.push({ gid: \`\${id}-gpu\${g}\`, pcb: pcb0 + g * 2 * 20.32, T: 38, L: 267, Hh: 112, fans: 1, conn: 1, blower: true });
  const last = cards[cards.length - 1], between = cards.length === 2 && cards[1].pcb - 6 - (cards[0].pcb + 52) >= 40, under = last ? last.pcb + last.T : 0;
  const fxs = cards.map((cd, g) => (!narrow ? (cd.blower ? 0.93 : 0.63) : cards.length === 4 ? 0.7 + g * 0.08 : cards.length === 2 ? (g ? 0.73 : 0.6) : 0.63));
  // the drives: one under the socket; one more between two cards or under the last; three on a workstation
  const m2At: Array<[number, number]> = tier >= 2 ? [[sx - 38, z0 + 128]] : [];
  if (tier === 4) m2At.push(between ? [40, pcb0 + 63] : [40, under + 18]);
  if (tier === 3 && rr() < 0.5) m2At.push([40, under + 18]);
  // (on a workstation the third under the second, where the supply never stands)
  if (ws) m2At.push(narrow ? [40, under + 176] : [40, under + 52], [40, under + 18]);
  for (const [i, [mx, my]] of m2At.entries()) {
    const mid = \`\${id}-m2\${i}\`, mr = take(M(mx, my, 80, 22), 4);
    take({ x: mr.x - 6 * u, y: mr.y - 2 * u, w: 6 * u, h: mr.h + 4 * u }, 3);
    P.top.push(box({ x: mr.x - 5 * u, y: mr.y - u, w: 5 * u, h: mr.h + 2 * u }, 'vb-body', 0.6), box(mr, 'vb-keep', 1));
    say(mr.x + 14 * u, mr.y - 6, \`M.2_\${i + 1} · NVME · \${ws ? 4 : 2} TB\`, mr.w - 14 * u);
    SOL({ k: 'm2', r: mr, id: mid, u });
    ctl({ id: \`\${mid}:screw\`, kind: 'screw', r: { x: mr.x + mr.w - 9 * u, y: mr.y + mr.h / 2 - 4 * u, w: 8 * u, h: 8 * u }, label: \`M.2_\${i + 1} · its screw\`, act: 'm2screw' });
    ctl({ id: mid, kind: 'm2', r: { x: mr.x, y: mr.y, w: mr.w - 10 * u, h: mr.h }, label: \`M.2_\${i + 1} · \${ws ? 4 : 2} TB\`, act: 'm2' });
    low(mr, 20);
  }
  // the clock's battery and the chipset: between two cards, under one, or beside the memory
  if (tier >= 2) {
    const cr = 10 * u, cm = between && !narrow ? { x: X(232), y: Y(pcb0 + 76) } : cards.length ? { x: X(narrow ? 56 : 150 + Math.round(rr() * 40)), y: Y(narrow ? under + 112 : under + 30) } : narrow ? { x: X(right0 + 12), y: Y(z0 + 182) } : { x: X(qx + 10), y: Y(z0 + 86) };
    take({ x: cm.x - cr - 4, y: cm.y - cr - 4, w: 2 * cr + 8, h: 2 * cr + 20 }, 2);
    P.top.push(ring(cm.x, cm.y, cr + 1.6 * u, 'vb-body'), T(cm.x, cm.y + cr + 1.6 * u + 12, narrow ? 'CR2032' : 'CMOS · CR2032', 'vm', 'middle')); // (a phone's board has room for its type alone)
    SOL({ k: 'coin', c: cm, r: cr, id: \`\${id}-cmos\` });
    ctl({ id: \`\${id}-cmos\`, kind: 'coin', r: { x: cm.x - cr - 3, y: cm.y - cr - 3, w: 2 * cr + 6, h: 2 * cr + 6 }, label: 'The clock’s battery: take it out', act: 'coin' });
    low({ x: cm.x, y: cm.y + cr + 12, w: 1, h: 1 }, 10);
  }
  if (cards.length) {
    const csAt = between && !narrow ? M(150, pcb0 + 62, 52, 30) : narrow ? M(40, under + 50, 52, 30) : M(250 - Math.round(rr() * 30), under + 16, 52, 30), cs = take(csAt, 2);
    P.top.push(box(cs, 'vb-body', 2));
    SOL({ k: 'heatsink', r: cs, n: 14, along: 'x', h: 12 * u, badge: true });
    say(cs.x, cs.y + cs.h + 9, ws ? 'PCH · W890' : 'PCH · Z890', cs.w + 40);
    low(cs, 24);
    // the rail at the cards' ends, a cover over every slot not in use
    const used = new Set<number>(), band0 = z0 + 166 - 8, nb = ws ? 9 : 7;
    for (const cd of cards) { const b = Math.round((cd.pcb - (z0 + 166)) / 20.32); for (let q = 0; q < Math.ceil((cd.T + 2) / 20.32); q++) used.add(b + q); }
    const rail = take(M(-14, band0, 11, nb * 20.32), 2);
    P.top.push(box(rail, 'vb-body', 1));
    SOL({ k: 'rail', r: rail, h: (11 + Math.max(...cards.map((c) => c.Hh)) + 2) * u, u, covers: Array.from({ length: nb }, (_, q) => q).filter((q) => !used.has(q)).map((q) => ({ y: Y(band0 + q * 20.32), h: 20.32 * u })) });
    for (const [g, cd] of cards.entries()) {
      const sl = take(M(40, cd.pcb - 3.75, 89, 7.5), 1), body: R = M(0, cd.pcb - 6, cd.L, cd.T);
      P.top.push(box(sl, 'vb-body', 0.6), box({ x: sl.x + 3 * u, y: sl.y + sl.h * 0.38, w: sl.w - 6 * u, h: sl.h * 0.24 }, 'vb-keep'), P.solid ? '' : box(body, 'vb-keep', 2));
      take(body, 4);
      SOL({ k: 'slot', r: sl, kind: 'pcie', id: cd.gid, h: 11 * u, u });
      talls.push([body, 11 * u + cd.Hh * u]);
      SOL({ k: 'vcard', r: body, H: cd.Hh * u, fans: cd.fans, id: cd.gid, name: clipC(name, 14), pcb: Y(cd.pcb), z0: 11 * u, fx: [43 * u, 126 * u], conn: cd.conn, u, blower: cd.blower, bridge: ws, px: fxs[g], brand: maker, ...specOf(cd) });
      say(body.x + 4, body.y + body.h + 10, \`PCIEX16_\${g + 1} · GPU\${g} · \${cd.T > 50 ? 3 : 2} SLOTS · \${cd.conn === 1 ? '12V-2×6' : '2 × 8 PIN'}\`, body.w);
      ctl({ id: cd.gid, kind: 'gpu', r: body, label: \`GPU\${g} · \${name} · held by two screws and its power\${ws ? ' and the bridge' : ''}\`, act: 'gpu', z: 11 * u + cd.Hh * u });
      P.faces.push({ id: \`\${cd.gid}-strip\`, ch: id, y: body.y, kind: 'gstrip' });
      // the two screws that hold its bracket to the rail
      for (let q = 0; q < 2; q++) {
        const sid = \`\${cd.gid}:s\${q}\`, c = { x: X(-8.5), y: Y(cd.pcb + 4 + q * (cd.T - 18)) };
        SOL({ k: 'screw', c, s: 0.36 * u, z: 11 * u + cd.Hh * u + 2 * u, id: sid });
        ctl({ id: sid, kind: 'screw', r: { x: c.x - 6 * u, y: c.y - 6 * u, w: 12 * u, h: 12 * u }, label: \`GPU\${g} · bracket screw \${q + 1}\`, act: 'gscrew', z: 11 * u + cd.Hh * u + 4 * u });
      }
      // its far end held, as a server holds a long card: a guide screwed to the board, the board's edge in its slot
      // (where nothing else stands there)
      const gd = M(cd.L + 0.5, cd.pcb - 9, 14, 18);
      if (!P.taken.some((q) => hit(q, gd, 0) && !hit(q, body, 0))) {
        take(gd, 1);
        SOL({ k: 'cguide', r: gd, pcb: Y(cd.pcb), h: (11 + Math.min(cd.Hh * 0.45, 44)) * u, u });
        talls.push([gd, (11 + Math.min(cd.Hh * 0.45, 44)) * u]);
      }
      low(body, 16);
    }
    if (ws) {
      // the bridge across the four cards' top edges: it joins them into one; it lifts off
      const br: R = M(cards[0].L * 0.3, cards[0].pcb - 8, cards[0].L * 0.24, cards[3].pcb + 34 - (cards[0].pcb - 8)), bz = (11 + cards[0].Hh) * u;
      // lifted off, it is laid on the supply's top (or beside the cards' ends, where there is no supply)
      bridgeS = { k: 'bridge', r: br, z: bz, id: \`\${id}-bridge\`, n: 4, u, pcbs: cards.map((c) => Y(c.pcb)), rest: { x: X(cards[0].L + 30) + br.h / 2, y: Y(pcb0 + 70), z: 0 } };
      SOL(bridgeS);
      ctl({ id: \`\${id}-bridge\`, kind: 'bridge', r: br, label: 'The bridge: the four cards as one · lift it off', act: 'bridge', z: bz + 12 * u });
    }
  }
  // ── the supply and its leads, a wire to each pin and a plug at both ends. On a desk the supply stands beyond the
  //    cards' ends: each card's lead leaves its plug toward the card's fans, turns along over its card and runs straight
  //    into a socket in the supply's near face at its own height; the board's leads leave the supply's top, each up a
  //    lane of its own (the 24 pins nearest, the processor's two beyond, the outer one turning highest), along to its
  //    header and into it, so that no lead crosses another. On a phone the supply lies under the cards: each card's
  //    lead drops straight past the cards under it into the supply's top; the board's come down lanes beyond the
  //    cards' ends into its far face.
  {
    const hh = 86 * u, pw2 = ws ? 180 : narrow ? 125 : 150, ph2 = ws ? 160 : 140;
    // across each lead (mm): its bundle, its plug; how wide it bends, as the cables are laid
    const WA = 50.4, WE = 16.8, PA = WA + 2.4, PE = WE + 2.4, PG = 18 + 2.4, HA = 8.4 + 2.4, HG = 6 + 2.4;
    const bend = (w: number) => w / 2 + Math.max(5, w * 0.15), RA = bend(WA), RE = bend(WE), RG = bend(18);
    const exA = ax0 + 5.1 + 6.06, aCy = z0 + 44.2, epsC = epsR.map((_, i) => i * 20.4 + 9.2), epsExit = z0 + 2.8 - 6.06;
    const rowIn = epsExit - RE - 2, rowOut = rowIn - 20.4;
    const right = Math.max(0, ...cards.map((c) => c.L));
    const leads = cards.map((cd, g) => { const py = cd.pcb - 6 + cd.T * 0.32; return { cd, g, x: cd.L * fxs[g], py, ly: py + 5.66 + RG + 2 }; });
    let ps: R, xA: number, sockA: Pt, sockE: Pt[] = [], laneE: number[] = [];
    const socks: Array<{ c: Pt; w: number; h: number; z: number; label: string; side: 'l' | 'r' | 't' }> = [];
    const sock = (c: Pt, w: number, h: number, z: number, side: 'l' | 'r' | 't') => { const s = { c, w: w * u, h: h * u, z: z * u, label: '', side }; socks.push(s); return s.c; };
    if (!narrow) {
      const top = leads.length ? Math.min(...leads.map((l) => l.ly)) - 16 : z0 + 124;
      const px0 = leads.length ? right + 30 : ax0 + 30;
      ps = take(M(px0, top, pw2, ph2), 6);
      xA = Math.max(px0 + 6 + PA / 2, exA + RA + 3);
      laneE = epsC.length > 1 ? [xA + PA / 2 + 4 + PE / 2 + PE + 4, xA + PA / 2 + 4 + PE / 2] : [xA + PA / 2 + 4 + PE / 2];
      for (const l of leads) sock({ x: ps.x, y: Y(l.ly) }, PG, HG, 56, 'l');
      sockA = sock({ x: X(xA), y: ps.y }, PA, HA, 20, 't');
      sockE = laneE.map((x) => sock({ x: X(x), y: ps.y }, PE, HA, 20, 't'));
    } else {
      xA = Math.max(exA + RA + 3, right + 4 + WA / 2);
      const xE1 = xA + WA / 2 + 4 + WE / 2;
      laneE = epsC.length > 1 ? [xE1 + WE + 4, xE1] : [xE1];
      const psR = xA - 15 - RA - 2;
      ps = take(M(psR - pw2, leads.length ? (Math.max(...leads.map((l) => l.cd.pcb + l.cd.T))) + 50 : z0 + 215, pw2, ph2), 6);
      for (const l of leads) sock({ x: X(l.x), y: ps.y }, PG, HG, 56, 't');
      const y0 = (ps.y - Y(0)) / u;
      sockA = sock({ x: ps.x + ps.w, y: Y(y0 + 6 + PA / 2) }, PA, HA, 20, 'r');
      sockE = laneE.map((_, i) => sock({ x: ps.x + ps.w, y: Y(y0 + 6 + PA + 4 + PE / 2 + (epsC.length > 1 ? (1 - i) : 0) * (PE + 4)) }, PE, HA, 20, 'r'));
    }
    P.top.push(box(ps, 'vb-body', 3));
    SOL({ k: 'psu', r: ps, id: \`\${id}-psu\`, h: hh, u, sockets: socks, watts: ws ? 1600 : 1200 });
    if (bridgeS) bridgeS.rest = { x: ps.x + ps.w / 2, y: ps.y + 16 * u + bridgeS.r.w / 2, z: hh };
    talls.push([ps, hh]);
    ctl({ id: \`\${id}-psu:sw\`, kind: 'toggle', r: { x: ps.x + ps.w - 24 * u, y: ps.y + ps.h - 28 * u, w: 16 * u, h: 22 * u }, label: 'The supply’s switch: the whole rig on or off', act: 'power', z: 88 * u });
    P.faces.push({ id: \`\${id}-psu-lcd\`, ch: id, y: ps.y, kind: 'psu' });
    low(ps, 40);
    // the cards' power: twelve wires out of the card's plug, into the supply
    for (const l of leads) {
      const cd = l.cd, b = { x: X(l.x), y: Y(l.py) };
      plugAt({ id: \`\${cd.gid}-pw0\`, a: narrow ? { x: X(l.x), y: ps.y } : { x: ps.x, y: Y(l.ly) }, da: narrow ? { x: 0, y: -1 } : { x: -1, y: 0 }, ea: 'side', za: 56 * u, sa: [PG * u, HG * u], via: narrow ? undefined : [{ x: b.x, y: Y(l.ly) }], b, db: { x: 0, y: 1 }, eb: 'top', zb: 11 * u + cd.Hh * u + 0.8 * u, sb: [20.4 * u, 11 * u], kind: 'hpwr', sc: u, of: [\`\${id}-psu\`, cd.gid], plug: 'b', feeds: \`gpu:\${cd.gid}\`, label: \`GPU\${l.g} · its power: pull it out\` });
    }
    // the board's own power: twenty-four wires up its lane and along to the board's edge, into its header from beside
    const fa = sockA;
    plugAt({ id: \`\${id}-atx\`, a: fa, da: narrow ? { x: 1, y: 0 } : { x: 0, y: -1 }, ea: 'side', za: 20 * u, sa: [PA * u, HA * u], b: { x: atx.x + atx.w / 2, y: atx.y + atx.h / 2 }, db: { x: 1, y: 0 }, eb: 'top', zb: 8.6 * u, sb: [atx.w, atx.h], kind: 'atx', sc: u, of: [\`\${id}-psu\`, \`\${id}-psu\`], plug: 'b', feeds: \`atx:\${id}\`, label: 'ATX 24 · the board’s power: pull it out', via: [...(narrow ? [{ x: X(xA), y: fa.y }] : []), { x: X(xA), y: Y(aCy) }] });
    // the processor's power: eight wires each, up the far lanes and along over the board's top, down into its headers
    laneE.forEach((x, i) => {
      const ei = epsC.length > 1 ? i : 0, r = epsR[ei], row = epsC.length > 1 && i === 0 ? rowOut : rowIn, f = sockE[i];
      plugAt({ id: \`\${id}-eps\${ei}\`, a: f, da: narrow ? { x: 1, y: 0 } : { x: 0, y: -1 }, ea: 'side', za: 20 * u, sa: [PE * u, HA * u], b: { x: r.x + r.w / 2, y: r.y + r.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 8.6 * u, sb: [r.w, r.h], kind: 'eps', sc: u, of: [\`\${id}-psu\`, \`\${id}-psu\`], plug: 'b', feeds: \`eps:\${id}\`, label: \`EPS \${ei + 1} · the processor’s power: pull it out\`, via: [...(narrow ? [{ x: X(x), y: f.y }] : []), { x: X(x), y: Y(row) }, { x: r.x + r.w / 2, y: Y(row) }] });
    });
    void HG;
  }
  // ── the copper under it all: the memory's lanes from the socket, length-matched; the cards' lanes
  const lanes: string[] = [];
  for (let i = 0; i < 24; i++) {
    const yy = Y(z0 + 40 + i * 2.7), x0 = ilm.x + ilm.w, x1 = X(xs.filter((x) => x > sx)[i % Math.max(1, xs.filter((x) => x > sx).length)] + 3.2), mid = (x0 + X(right0 - 2)) / 2;
    lanes.push(i % 3 === 1 ? \`M\${n1(x0)} \${n1(yy)}H\${n1(mid - 3 * u)}\${meander(mid - 3 * u, yy, 6 * u, 0.9 * u, 3)}H\${n1(x1)}\` : \`M\${n1(x0)} \${n1(yy)}H\${n1(x1)}\`);
    if (ws) { const xl = X(xs.filter((x) => x < sx)[i % 4] + 3.2); lanes.push(\`M\${n1(ilm.x)} \${n1(yy)}H\${n1(xl)}\`); }
  }
  if (cards.length) for (let i = 0; i < 16; i++) { const xx = X(sx - 19 + i * 2.3); lanes.push(\`M\${n1(xx)} \${n1(ilm.y + ilm.h)}V\${n1(Y(pcb0 - 3.75))}\`); }
  P.trace.push(\`<path class="vb-trace vb-thinner" d="\${lanes.join('')}"/>\`);
  // ── the screen that says what runs here, and the key that opens the work
  if (wide) {
    // where it would stand, or the nearest place to the right of it (then lower) that no lead crosses and nothing holds
    const sx2 = rad ? rad.x + rad.w + 16 * u : X(qx + 60), sy2 = rad ? Y(0) : Y(z0 + 2), xMax = cx + cw - 12 - 88 * u;
    const fp = (x: number, yy: number): R => ({ x, y: yy - 14, w: Math.max(88 * u, 26 * u + 70), h: 52 * u + 35 * u + 36 });
    const free = (q: R) => !ways.some((o) => hit(o, q, 3)) && !P.taken.some((o) => hit(o, q, 4)) && !P.parts.some((o) => hit(o.r, q, 4));
    let sp: Pt = { x: sx2, y: sy2 };
    find: for (let dy = 0; dy <= 240 * u; dy += 8 * u) for (let x = sx2; x <= xMax; x += 8 * u) if (free(fp(x, sy2 + dy))) { sp = { x, y: sy2 + dy }; break find; }
    const d: R = take({ x: sp.x, y: sp.y, w: 88 * u, h: 52 * u }, 12), glass: R = { x: d.x + 4 * u, y: d.y + 5 * u, w: d.w - 8 * u, h: d.h - 15 * u };
    P.top.push(box(d, 'vb-body', 3), box(glass, 'vb-die', 1));
    say(d.x, d.y - 6, \`DS · WHAT RUNS · \${name}\`, d.w);
    SOL({ k: 'screen', r: d, glass, id: \`\${id}-oled\` });
    ctl({ id: \`\${id}-oled\`, kind: 'screen', r: glass, label: 'What runs', act: 'screen' });
    P.faces.push({ id: \`\${id}-oled\`, ch: id, y: d.y, kind: 'rig' });
    const bs = 13 * u, bc = { x: d.x + bs / 2 + 2, y: d.y + d.h + 22 * u };
    take({ x: bc.x - bs, y: bc.y - bs, w: bs * 2 + 70, h: bs * 2 + 20 }, 4);
    P.top.push(box({ x: bc.x - bs / 2, y: bc.y - bs / 2, w: bs, h: bs }, 'vb-body', 1.5), ring(bc.x, bc.y, bs * 0.3), T(bc.x, bc.y + bs / 2 + 12, 'OPEN', 'vt', 'middle'));
    SOL({ k: 'button', c: bc, s: bs, id: \`\${id}-open\` });
    ctl({ id: \`\${id}-open\`, kind: 'button', r: { x: bc.x - bs / 2 - 6, y: bc.y - bs / 2 - 6, w: bs + 12, h: bs + 12 }, label: \`Open \${it.name}\`, act: \`go:\${pid}\` });
    const lid2 = \`\${id}-ready\`;
    P.top.push(box({ x: bc.x + bs + 6, y: bc.y - 2.2, w: 8, h: 4.4 }, 'vb-small', 0.8), T(bc.x + bs + 18, bc.y + 3, 'READY'));
    SOL({ k: 'led', c: { x: bc.x + bs + 10, y: bc.y }, id: lid2 });
    P.lights.push({ id: lid2, ch: id, y: bc.y, p: 0 });
    low(d, 40);
  }
  // ── the studies' board: every study a cartridge, each in its own socket on a backplane, its name running on its
  //    display; the backplane's copper from every socket to the controller, the flash and the DMA at its head
  if (crt) {
    const yS = (bottom - oy) / u + 30, wd = narrow ? 416 : 575, cols = narrow ? 3 : 6, cellW = wd / cols, bw = cellW - 14, bh = Math.round(bw * 1.18), pitch = 12 + bh + 24;
    const ctrl = take(M(0, yS, 52, 52), 6), fla = take(M(70, yS + 6, 44, 40), 6), dma = take(M(132, yS + 8, 36, 36), 6);
    P.top.push(box(ctrl, 'vb-body', 2), box(fla, 'vb-body', 2), box(dma, 'vb-body', 2));
    SOL({ k: 'chip', r: ctrl, h: 2.4 * u, legs: 4, n: 64, marks: ['CART CTRL', \`BDP-C\${experiments.length}\`] });
    SOL({ k: 'chip', r: fla, h: 2 * u, legs: 2, n: 24, marks: ['FLASH', '1 TB'] });
    SOL({ k: 'chip', r: dma, h: 2 * u, legs: 4, n: 32, marks: ['DMA', '64 CH'] });
    say(ctrl.x, ctrl.y - 6, 'U1 · CART CTRL · U2 · FLASH · U3 · DMA', 300 * u);
    const y0 = yS + 80, tr: Array<{ pts: Pt[]; w: number }> = [], pt = (x: number, yy: number) => ({ x: X(x), y: Y(yy) });
    const bus = (n: number, gap: number, w: number, path: Array<[number, number]>, ax: 'x' | 'y' = 'y') => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; tr.push({ pts: path.map(([x, yy]) => pt(x + (ax === 'x' ? o : 0), yy + (ax === 'y' ? o : 0))), w }); } };
    let lastY = y0;
    experiments.forEach((st, i) => {
      const cx = (i % cols) * cellW + 7, cy = y0 + Math.floor(i / cols) * pitch + 12, body = M(cx, cy, bw, bh), slot = M(cx - 3, cy - 7, bw + 6, 14), pid = \`\${id}-c\${i}\`, title = plain(st.title);
      // (its socket's two latches stand beside it, in the gap to the next)
      take({ x: slot.x - 3.4 * u, y: slot.y, w: slot.w + 6.8 * u, h: body.y + body.h - slot.y }, 4);
      P.top.push(box(body, 'vb-body', 3));
      SOL({ k: 'cart', r: body, slot, id: pid, u, title, n: i, srcs: [st.src, ...st.more] });
      part({ id: pid, ref: \`C\${i + 1}\`, name: title, note: 'a study, its pictures on its screen · press to open it', r: body, act: { k: 'study', key: \`s/\${st.id}\` } });
      ctl({ id: \`\${id}-cart\${i}\`, kind: 'row', r: body, label: \`\${st.title} · open it\`, act: \`go:\${pid}\` });
      say(body.x, body.y + body.h + 12, \`J\${i + 1} · \${title}\`, body.w);
      // its socket's lines up to the row's bus
      bus(4, 2, 0.45, [[cx + bw / 2, cy - 7], [cx + bw / 2, cy - 10]], 'x');
      lastY = Math.max(lastY, cy + bh + 24);
    });
    // every row's bus along over its sockets, and down the board's side to the controller
    const rows = Math.ceil(experiments.length / cols);
    for (let k = 0; k < rows; k++) { const yy = y0 + k * pitch + 2; bus(4, 2, 0.45, [[wd - 4, yy], [-4 - k * 9, yy], [-4 - k * 9, yS + 26], [0, yS + 26]]); }
    bus(8, 2, 0.45, [[52, yS + 26], [70, yS + 26]]); bus(8, 2, 0.45, [[114, yS + 26], [132, yS + 26]]);
    const cr0 = ((r: R) => { const edge = (P.board?.x ?? -Infinity) + 6 * u; if (r.x < edge) { r.w -= edge - r.x; r.x = edge; } return r; })(M(-6 - rows * 9, yS - 12, wd + 12 + rows * 9, lastY - yS + 18)), dr = [[cr0.x + 8 * u, cr0.y + 8 * u], [cr0.x + cr0.w - 8 * u, cr0.y + 8 * u], [cr0.x + 8 * u, cr0.y + cr0.h - 8 * u], [cr0.x + cr0.w - 8 * u, cr0.y + cr0.h - 8 * u]].map(([x, yy]) => ({ x, y: yy }));
    SOL({ k: 'carrier', r: cr0, z: 1.2 * u, u, drills: dr, traces: tr, mark: \`BDP-STUDIES · CARTRIDGE CARRIER · \${experiments.length} SLOTS · REV 0.21\` });
    take(cr0, 4);
    low(cr0, 30);
  }
  // ── the last board's own, under its machine: the conductor's lab. The machine's fire suppression (a cylinder of
  //    clean agent, its actuator, its nozzle, its detectors and its panel); the bank on its cold plate and its loop (a
  //    radiator, a serpentine, a reservoir on its pump); a sign that says what it does; a screen for every board of the
  //    site and one over them all.
  // ── the conductor's orchestra (the last board only): four AMD Threadripper PRO (AMD makes Xbox's processors and
  //    Azure's; a Microsoft partner) in their sockets under water blocks, joined socket to socket in the copper; on one
  //    loop built as a workstation's is: the reservoir on its pump, a second pump in series after it, a manifold that
  //    gives each block its own branch (the four in parallel, each at the same temperature), a manifold that gathers
  //    them, two radiators in series and back over the top to the reservoir. Every part that runs has its lead: a supply
  //    feeds a distribution board under the sockets, an EPS lead from it up into each socket's header; each pump's and
  //    fan's lead into its header on the board; the loop's controller on the board's USB. The board's own processor
  //    stays: it conducts
  if (fin) {
    // On a phone (Braz, 2026-11-29: "repensar completamente a arquitetura de hardware do maestro para mobile apenas…
    // os radiadores que caibam na tela") the board is 456 mm wide and this was still laid on a desk's 600: the second
    // pump, the manifolds' ends, the controller and the way back ran off its edge, and four sockets stood closer than
    // their own headers. There the loop is a column: the first radiator, under its end the reservoir with the second
    // pump at its left, the manifold that gives, the four sockets (each one's power from under it, not beside it), the
    // board that feeds them, the manifold that gathers (its way out between the second and third), the supply and the
    // controller, the second radiator; and the way back up the right edge, clear of everything, into the first.
    const wdT = narrow ? 456 : 600, a = (bottom - oy) / u + 34, nT = 4, cellW = narrow ? 104 : (wdT - 64) / nT, brr = 30;
    const RX = narrow ? 28 : 0, sd = narrow ? -1 : 1;
    say(X(0), Y(a), fitWords(\`COMPUTE · \${nT} × AMD THREADRIPPER PRO 9995WX · \${nT * 96} CORES · CONDUCTED BY U\${100 + n}\`, wdT * u, 'vt'), wdT * u, 'vt');
    const zf = 7 * u + 40 * u + 5.5 * u * 1.6, zm0 = zf - 13 * u, zm = zf, rvh2 = 70, sc = (5 * u) / 3.9, q = 0.62 * brr;
    let glM = 0;
    const glass = (p: Pt, b2: Pt, za: number, zb: number, via: Pt[] = [], up?: number) => reserve(cables[cables.push({ id: \`\${id}-gl\${glM++}\`, a: p, da: { x: 0, y: 0 }, b: b2, db: { x: 0, y: 0 }, za, zb, via, up, of: [id, id], kind: 'glass', ea: 'fit', eb: 'fit', sc }) - 1]);
    // a lead from a part into its four-pin header on the board
    const lead = (lid: string, from: Pt, d: Pt, za: number, hd: R, label: string, of: string) => plugAt({ id: lid, a: from, da: d, za, b: { x: hd.x + hd.w / 2, y: hd.y + hd.h / 2 }, db: { x: -d.x, y: -d.y }, eb: 'top', zb: 2.75 * u, sb: [hd.w, hd.h, 4, 1], kind: 'fan', sc: u, of: [of, of], plug: 'b', feeds: \`fan:\${of}\`, label });
    const radiator = (rid: string, x: number, yy: number, name: string) => {
      const rr = low(take(M(x, yy, 3 * 120 + 37, 120), 6));
      P.top.push(box(rr, 'vb-body', 3));
      SOL({ k: 'rad', r: rr, n: 3, id: rid, tank: 18 * u, ht: 27 * u, u, fit: 'r' });
      talls.push([rr, 39 * u]);
      say(rr.x, rr.y - 10 * u, \`\${name} · 360 MM · 3 × 120 · COPPER\`, rr.w);
      // its fans' leads, each down off the radiator's edge into its header under it
      for (let i = 0; i < 3; i++) {
        const fid = \`\${rid}-f\${i}\`, fcx = x + 18 + 60 + 120 * i, hd = M(fcx + 33.6 - 5.1, yy + 120 + 19, 10.2, 5.1);
        ctl({ id: fid, kind: 'fan', r: M(fcx - 55, yy + 5, 110, 110), label: \`\${name} · fan \${i + 1} · press to stop it\`, act: 'fan', z: 39 * u });
        header(hd, 4, 1, \`\${name.replace(' ', '')}_FAN\${i + 1}\`, 'right', { latch: { x: 0, y: 1 }, kind: 'kk', p: 2.54 });
        lead(\`\${rid}-c\${i}\`, { x: X(fcx + 33.6), y: Y(yy + 120) }, { x: 0, y: 1 }, 22 * u, hd, \`\${name} · fan \${i + 1} · its lead: pull it out\`, fid);
      }
      return { in: { x: X(x + 388), y: Y(yy + 72) }, out: { x: X(x + 388), y: Y(yy + 103.2) }, r: rr };
    };
    // the first radiator, the reservoir on its pump, the second pump; each pump's lead into its header
    const rA = radiator(\`\${id}-radA\`, RX, a + 34, 'RAD 1');
    const rv2 = narrow ? { x: rA.out.x - 11 * u, y: Y(a + 266) } : { x: X(447), y: rA.out.y };
    take({ x: rv2.x - 32 * u, y: rv2.y - 32 * u, w: 64 * u, h: 64 * u }, 4);
    SOL({ k: 'res', c: rv2, r: 22 * u, h: rvh2 * u, u, id: \`\${id}-res2\` });
    talls.push([{ x: rv2.x - 32 * u, y: rv2.y - 32 * u, w: 64 * u, h: 64 * u }, rvh2 * u]);
    if (narrow) say(rv2.x - 100 * u, rv2.y + 52 * u, 'RES 150 · D5 A', 64 * u); else say(rv2.x - 32 * u, rv2.y - 49 * u, 'RES 150 · D5 A', 64 * u);
    {
      const hd = M((narrow ? (rv2.x - X(0)) / u : 447) - 5.1, (rv2.y + 32 * u - Y(0)) / u + 12, 10.2, 5.1);
      header(hd, 4, 1, 'PUMP_A', narrow ? 'left' : 'right', { latch: { x: 0, y: 1 }, kind: 'kk', p: 2.54 });
      lead(\`\${id}-pa\`, { x: rv2.x, y: rv2.y + 32 * u }, { x: 0, y: 1 }, 12 * u, hd, 'D5 A · its lead: pull it out', \`\${id}-res2\`);
    }
    const pbX = narrow ? 316 : 540, fromD5 = narrow ? pbX - q : 558.6;
    const PB = { x: X(pbX), y: (narrow ? rv2.y : rA.out.y) - q * u }, pid2 = \`\${id}-pmp\`;
    {
      const hb = [[-40, -40], [40, -40], [-40, 40], [40, 40]].map(([dx, dy]) => ({ x: PB.x + dx * u, y: PB.y + dy * u }));
      const pk2: R = { x: PB.x - 44 * u, y: PB.y - 44 * u, w: 88 * u, h: 88 * u };
      take(pk2, 4);
      P.top.push(box(pk2, 'vb-keep', 3));
      for (const h of hb) { P.drills += circ(h.x, h.y, 2 * u); P.rings += circ(h.x, h.y, 4 * u); }
      SOL({ k: 'pump', c: PB, r: brr * u, id: pid2, holes: hb, plate: 7 * u, h: 40 * u });
      P.faces.push({ id: pid2, ch: id, y: PB.y, kind: 'pump' });
      ctl({ id: pid2, kind: 'screen', r: { x: PB.x - brr * u, y: PB.y - brr * u, w: 2 * brr * u, h: 2 * brr * u }, label: 'D5 B · the second pump, in series · its screen', act: 'screen', z: 47 * u });
      talls.push([{ x: PB.x - brr * u, y: PB.y - brr * u, w: 2 * brr * u, h: 2 * brr * u }, 50 * u]);
      const hd = M(pbX - 5.1, (pk2.y - Y(0)) / u - 14, 10.2, 5.1);
      header(hd, 4, 1, narrow ? 'PUMP_B' : 'PUMP_B · D5 IN SERIES', 'right', { latch: { x: 0, y: -1 }, kind: 'kk', p: 2.54 });
      lead(\`\${id}-pb\`, { x: PB.x, y: PB.y - brr * u }, { x: 0, y: -1 }, 20 * u, hd, 'D5 B · its lead: pull it out', pid2);
    }
    // the manifold that gives, the four sockets under it, the board that feeds them, the manifold that gathers
    const yIn = a + (narrow ? 340 : 206), yS = yIn + 90, yP = yS + (narrow ? 100 : 64), yOut = narrow ? yP + 44 : yS + 108, cxs = Array.from({ length: nT }, (_, i) => (narrow ? -2 : 8) + cellW * (i + 0.5));
    const inX = cxs.map((c) => c - q), outX = cxs.map((c) => c + q), toRad = narrow ? (outX[1] + outX[2]) / 2 : 388;
    const mi = take(narrow ? M(14, yIn, 422, 26) : M(30, yIn, 545, 26), 3), mo = take(narrow ? M(14, yOut, 422, 26) : M(30, yOut, 545, 26), 3);
    const tIn = narrow ? 404 : 520, drain = narrow ? 120 : 560;
    P.top.push(box(mi, 'vb-body', 3), box(mo, 'vb-body', 3));
    talls.push([mi, zf], [mo, zf]);
    SOL({ k: 'mani', r: mi, h: 12 * u, z0: zm0, u, id: \`\${id}-mi\`, ports: [...inX, fromD5].map(X), plugs: [X(tIn)], tags: [[X(tIn), 'T IN'], ...inX.map((x, i) => [X(x), \`TO U\${i + 1}\`] as [number, string]), [X(fromD5), 'FROM D5']], rows: [] });
    SOL({ k: 'mani', r: mo, h: 12 * u, z0: zm0, u, id: \`\${id}-mo\`, ports: [...outX, toRad].map(X), plugs: [X(drain)], tags: [...outX.map((x, i) => [X(x), \`FROM U\${i + 1}\`] as [number, string]), [X(toRad), 'TO RAD 2'], [X(drain), 'DRAIN']], rows: [] });
    say(X(0), Y(yIn - 6), 'MANIFOLDS · 4 BRANCHES IN PARALLEL · POM · G1/4', 300 * u);
    // the distribution board: its copper bus along it, its two inputs at its end, an EPS socket under each processor
    const pdb = take(M(4, yP, narrow ? 432 : 571, 26), 2);
    P.top.push(box(pdb, 'vb-body', 2));
    SOL({ k: 'box', r: pdb, h: 1.6 * u, round: 2 });
    SOL({ k: 'engr', r: { x: pdb.x + 90 * u, y: pdb.y + pdb.h - 6 * u, w: 220 * u, h: 4 * u }, z: 1.6 * u + 0.05, rows: ['PDB · 12 V · 2 × 12V-2×6 IN · 4 × EPS 8-PIN OUT · 2 OZ COPPER'] });
    {
      const bus: string[] = [];
      for (let k = 0; k < 6; k++) { const yy = Y(yP + 4 + k * 1.6); bus.push(\`M\${n1(X(narrow ? 60 : 80))} \${n1(yy)}H\${n1(X(cxs[nT - 1] + 40))}\`); }
      P.trace.push(\`<path class="vb-trace" d="\${bus.join('')}"/>\`);
    }
    for (const sx of [pdb.x + 4 * u, pdb.x + pdb.w - 4 * u]) SOL({ k: 'screw', c: { x: sx, y: pdb.y + pdb.h / 2 }, s: 0.3 * u, z: 1.6 * u });
    const inP = (narrow ? [8, 36] : [24, 54]).map((x) => M(x, yP + 7, 20.4, 11));
    for (const r of inP) SOL({ k: 'box', r, h: 14, round: 1.2, top: 'hole', id: \`\${id}-pdb\` });
    for (let i = 0; i < nT; i++) {
      const cxm = cxs[i], C2 = { x: X(cxm), y: Y(yS) }, tid = \`\${id}-tr\${i}\`;
      const pk = M(cxm - 29, yS - 37.5, 58, 75), lid2: R = { x: pk.x + 3 * u, y: pk.y + 4 * u, w: pk.w - 6 * u, h: pk.h - 8 * u };
      take(M(cxm - 44, yS - 50, 88, 100), 4);
      P.top.push(box(M(cxm - 44, yS - 50, 88, 100), 'vb-keep', 3));
      SOL({ k: 'chip', r: pk, h: 1.6 * u, legs: 0, n: 0, marks: [], id: tid });
      SOL({ k: 'ihs', r: lid2, z: 1.6 * u, h: 2.6 * u, id: tid, marks: ['AMD', 'THREADRIPPER PRO', '9995WX · 96 C'] });
      SOL({ k: 'socket', r: pk, lid: lid2, id: tid });
      const holes2 = [[-40, -40], [40, -40], [-40, 40], [40, 40]].map(([dx, dy]) => ({ x: C2.x + dx * u, y: C2.y + dy * u }));
      for (const h of holes2) { P.drills += circ(h.x, h.y, 2 * u); P.rings += circ(h.x, h.y, 4 * u); }
      SOL({ k: 'pump', c: C2, r: brr * u, id: tid, holes: holes2, plate: 7 * u, h: 40 * u });
      P.faces.push({ id: tid, ch: id, y: C2.y, kind: 'pump' });
      ctl({ id: tid, kind: 'screen', r: { x: C2.x - brr * u, y: C2.y - brr * u, w: 2 * brr * u, h: 2 * brr * u }, label: \`U\${i + 1} · THREADRIPPER PRO 9995WX · 350 W · its block’s screen\`, act: 'screen', z: 47 * u });
      talls.push([{ x: C2.x - brr * u, y: C2.y - brr * u, w: 2 * brr * u, h: 2 * brr * u }, 50 * u]);
      // its branch: down from the manifold into its block, out of it down into the other
      glass({ x: X(inX[i]), y: Y(yIn + 9) }, { x: X(inX[i]), y: Y(yS - q) }, zm, zf);
      glass({ x: X(outX[i]), y: Y(yS + q) }, { x: X(outX[i]), y: Y(yOut + 9) }, zf, zm);
      // its block's pump: its lead out of the block's side into its header in the gap beside it
      const ph = M(cxm - 58, yS - 11.5, 10.2, 5.1);
      header(ph, 4, 1, '', 'right', { latch: { x: 0, y: -1 }, kind: 'kk', p: 2.54 });
      lead(\`\${tid}-pl\`, { x: C2.x - brr * u * 0.98, y: Y(yS - 9) }, { x: -1, y: 0 }, 27 * u, ph, \`U\${i + 1} · its pump’s lead: pull it out\`, tid);
      // its power: eight wires from the distribution board up into its EPS header beside it
      // (on a phone its header lies under it, over the board's socket: beside it there is the next one's pump's)
      const eh = narrow ? M(cxm + 28, yS + 56, 18.4, 9.6) : M(cxm + 47, yS - 9.2, 9.6, 18.4), er = M(cxm + (narrow ? 28 : 42.8), yP + 7, 18.4, 9.6);
      header(eh, narrow ? 4 : 2, narrow ? 2 : 4, \`EPS\${i + 1}\`, 'right', { latch: narrow ? { x: 0, y: -1 } : { x: 1, y: 0 }, p: 4.2 });
      SOL({ k: 'box', r: er, h: 12, round: 1.2, top: 'hole', id: \`\${id}-pdb\` });
      plugAt({ id: \`\${tid}-eps\`, a: { x: er.x + er.w / 2, y: er.y + er.h / 2 }, da: { x: 0, y: -1 }, ea: 'top', za: 12 + 0.8 * u, sa: [er.w, er.h], b: { x: eh.x + eh.w / 2, y: eh.y + eh.h / 2 }, db: { x: 0, y: 1 }, eb: 'top', zb: 8.6 * u, sb: [eh.w, eh.h], kind: 'eps', sc: u, of: [\`\${id}-pdb\`, tid], plug: 'b', feeds: \`eps:\${tid}\`, label: \`U\${i + 1} · EPS · its power: pull it out\` });
      // the link to the next socket: thirty-two lanes in the copper, between the sockets' keep-outs
      if (i + 1 < nT) {
        const lanes: string[] = [], x0 = X(cxm + 44), x1 = X(cxs[i + 1] - 44);
        for (let k = 0; k < 8; k++) { const yy = Y(yS + 16 + k * 2.2); lanes.push(\`M\${n1(x0)} \${n1(yy)}H\${n1(x1)}\`); }
        P.trace.push(\`<path class="vb-trace vb-thinner" d="\${lanes.join('')}"/>\`);
      }
    }
    if (narrow) say(X(cxs[0] - 44), Y(yS + 66), 'xGMI', 50 * u); else say(X(cxs[0] + 46), Y(yS + 42), 'xGMI · 64 GT/S', 46 * u);
    // the supply under the manifold, its two leads up under it into the board's inputs; the loop's controller beside it
    const yQ = yOut + 50, hh = 86 * u, ps = take(M(0, yQ, 150, 140), 6);
    const socks = inP.map((r) => ({ c: { x: r.x + r.w / 2, y: ps.y }, w: 20.4 * u, h: 8.4 * u, z: 20 * u, label: '', side: 't' as const }));
    P.top.push(box(ps, 'vb-body', 3));
    SOL({ k: 'psu', r: ps, id: \`\${id}-psu2\`, h: hh, u, sockets: socks, watts: 2400 });
    talls.push([ps, hh]);
    P.faces.push({ id: \`\${id}-psu2-lcd\`, ch: id, y: ps.y, kind: 'psu' });
    if (narrow) say(ps.x, ps.y + ps.h + 14, 'PSU · 2400 W · FEEDS THE PDB', 190 * u); else say(ps.x + ps.w + 8 * u, ps.y + 10 * u, 'PSU · 2400 W · FEEDS THE PDB', 160 * u);
    inP.forEach((r, k) => plugAt({ id: \`\${id}-pdb\${k}\`, a: socks[k].c, da: { x: 0, y: -1 }, ea: 'side', za: 20 * u, sa: [20.4 * u, 8.4 * u], b: { x: r.x + r.w / 2, y: r.y + r.h / 2 }, db: { x: 0, y: 1 }, eb: 'top', zb: 14 + 0.8 * u, sb: [r.w, r.h], kind: 'hpwr', sc: u, of: [\`\${id}-psu2\`, \`\${id}-pdb\`], plug: 'b', feeds: \`pdb:\${id}\`, label: \`PDB · input \${k + 1}: pull it out\` }));
    low(ps, 40);
    const lcX = narrow ? 244 : 420, lc = take(M(lcX, yQ + 10, 160, 64), 4), lg2: R = { x: lc.x + 3 * u, y: lc.y + 3 * u, w: lc.w - 6 * u, h: lc.h - 6 * u };
    SOL({ k: 'screen', r: lc, glass: lg2, id: \`\${id}-loop\` });
    P.faces.push({ id: \`\${id}-loop\`, ch: id, y: lc.y, kind: 'loop' });
    say(lc.x, lc.y - 6, 'LOOP CONTROLLER · 2 × T · FLOW', lc.w);
    {
      const hd = M(lcX + 75, yQ + 104, 10.2, 5.1);
      header(hd, 4, 1, 'USB_LOOP', 'right', { latch: { x: 0, y: 1 }, kind: 'kk', p: 2.54 });
      lead(\`\${id}-lcu\`, { x: X(lcX + 80), y: lc.y + lc.h }, { x: 0, y: 1 }, 6 * u, hd, 'The controller’s USB: pull it out', \`\${id}-loop\`);
    }
    // the second radiator under them
    const rB = radiator(\`\${id}-radB\`, RX, yQ + 140 + (narrow ? 54 : 40), 'RAD 2');
    // (room under it for its fans' headers and their names, before the patch panel)
    low({ x: rB.r.x, y: rB.r.y + rB.r.h, w: wdT * u, h: 40 * u });
    // the loop, in order: the reservoir's pump into the second, the second down into the manifold; the gathered
    // water into the second radiator, out of it, up the side and over the top into the first, out into the reservoir
    glass({ x: rv2.x + sd * 11 * u, y: rv2.y }, { x: PB.x - sd * q * u, y: PB.y + q * u }, rvh2 * u, zf);
    glass({ x: PB.x + sd * q * u, y: PB.y + q * u }, { x: X(fromD5), y: Y(yIn + 9) }, zf, zm);
    if (narrow) {
      // (the gathered water down between the supply and the controller, along over the second radiator's head and
      //  into its end; out of it, up the board's right edge and into the first)
      const yT = yQ + 156, xB = 446;
      glass({ x: X(toRad), y: Y(yOut + 9) }, rB.in, zm, 35 * u, [{ x: X(toRad), y: Y(yT) }, { x: rB.in.x, y: Y(yT) }], 60 * u);
      glass(rB.out, rA.in, 35 * u, 35 * u, [{ x: X(xB), y: rB.out.y }, { x: X(xB), y: rA.in.y }], 60 * u);
    } else {
      glass({ x: X(toRad), y: Y(yOut + 9) }, rB.in, zm, 35 * u);
      glass(rB.out, rA.in, 35 * u, 35 * u, [{ x: X(594), y: rB.out.y }, { x: X(594), y: Y(a + 16) }, { x: rA.in.x, y: Y(a + 16) }], 60 * u);
    }
    glass(rA.out, { x: rv2.x - sd * 11 * u, y: rv2.y }, 35 * u, rvh2 * u);
  }
  if (fin) {
    // the bus comes in: its duct down the board's margin turns under a patch panel, a jack for every board before this
    // one, a cord out of a slot into each; each jack's light on while its board runs and its lead is in
    const mz = measures(_F0.W), B0 = P.board!, dw = ductW(narrow), wd0 = narrow ? 456 : 600, yP = (bottom - oy) / u + 24, nJ = _ci;
    const xd = _F0.W - mz.RAIL - mz.SLOT - 6 - dw, pnl = take(M(-4, yP, wd0 + 8, 40), 6), yDuct = pnl.y + pnl.h + 22 * u, pitch = (wd0 - 16) / nJ;
    SOL({ k: 'duct', r: { x: xd, y: B0.y - mz.SLOT / 2, w: dw, h: yDuct + dw - (B0.y - mz.SLOT / 2) }, h: 12, along: 'y', label: \`BUS · \${nJ} LEADS\` });
    SOL({ k: 'duct', r: { x: X(-4), y: yDuct, w: xd - X(-4), h: dw }, h: 12, along: 'x', label: \`BUS · \${nJ} LEADS · A JACK FOR EACH\`, cap0: true });
    take({ x: X(-4), y: yDuct - 4, w: xd - X(-4) + dw, h: dw + 8 });
    P.top.push(box(pnl, 'vb-body', 2));
    SOL({ k: 'box', r: pnl, h: 3 * u, round: 1.5 });
    // its rack ears' screws, its maker's marks along its foot
    for (const sx of [pnl.x + 5 * u, pnl.x + pnl.w - 5 * u]) for (const sy of [pnl.y + 8 * u, pnl.y + pnl.h - 8 * u]) SOL({ k: 'screw', c: { x: sx, y: sy }, s: 0.3 * u, z: 3 * u });
    SOL({ k: 'engr', r: { x: pnl.x + pnl.w - 120 * u, y: pnl.y + pnl.h - 5.6 * u, w: 100 * u, h: 4.4 * u }, z: 3 * u + 0.05, rows: [\`PP-\${nJ} · CAT 6A · 1U · SN 2611-0021\`] });
    SOL({ k: 'numbers', r: pnl, z: 3 * u, n: nJ, pitch: pitch * u, x0: X(4), band: 11 * u });
    say(pnl.x, pnl.y - 8, \`PATCH · \${nJ} JACKS · A BOARD EACH\`, 300 * u);
    for (let j = 0; j < nJ; j++) {
      const jx = X(4 + pitch * (j + 0.5)), jc = { x: jx, y: pnl.y + 20 * u }, jw = Math.min(12 * u, pitch * u * 0.62);
      SOL({ k: 'jack', c: jc, w: jw, h: jw * 1.15, z: 3 * u, id: \`\${id}-jk\${j}\` });
      SOL({ k: 'led', c: { x: jx, y: pnl.y + pnl.h - 5 * u }, id: \`\${id}-jl\${j}\` });
      P.cables.push({ id: \`jw-\${id}-\${j}\`, a: { x: jx, y: yDuct - 0.5 }, da: { x: 0, y: -1 }, ea: 'none', za: 13, b: jc, db: { x: 0, y: 1 }, eb: 'top', zb: 3 * u + jw * 0.9, sb: [jw * 0.7, jw * 0.7], kind: 'wire', sc: Math.max(1.4, u * 0.9), red: j % 5 === 0, of: [id, id] });
    }
    const yA = (yDuct + dw - oy) / u + 30;
    const hose = (a: Pt, b: Pt, za: number, zb: number, r: number, via: Pt[], of: string[], eb: CableEnd = 'fit', kind: CableKind = 'glass') => reserve(cables[cables.push({ a, da: { x: 0, y: 0 }, b, db: { x: 0, y: 0 }, za: za * u, zb: zb * u, via, of, kind, ea: 'fit', eb, sc: (r * u) / 3.9 }) - 1]);
    // the emergency of the whole machine: a cylinder of clean agent (FK-5-1-12, safe on electronics) in its straps, its
    //    valve with its manual lever and safety pin, its solenoid actuator and gauge; its discharge hose up to a nozzle
    const cyl = take(M(0, yA + 12, 300, 76), 6), reg = take(M(334, yA + 34, 44, 46), 4), vlv = { x: X(369), y: Y(yA + 44) };
    take(M(304, yA + 2, 30, 32), 2); take(M(302, yA + 64, 36, 16), 2);
    P.top.push(box(cyl, 'vb-body', 38 * u));
    SOL({ k: 'h2', r: cyl, u, id: \`\${id}-h2\`, valve: vlv, reg, agent: true });
    talls.push([cyl, 80 * u], [reg, 50 * u]);
    ctl({ id: \`\${id}-h2v\`, kind: 'toggle', r: { x: vlv.x - 12 * u, y: vlv.y - 6 * u, w: 24 * u, h: 40 * u }, label: 'The manual release: pull the pin, throw the lever', act: 'srelease', z: 60 * u });
    P.faces.push({ id: \`\${id}-h2-g0\`, ch: id, y: Y(yA + 48), kind: 'gauge' });
    say(cyl.x, cyl.y - 8, 'FS1 · FK-5-1-12 · 4.2 KG · 25 BAR · CLEAN AGENT', cyl.w);
    const nz = { x: X(396), y: Y(yA + 14) };
    take(M(384, yA + 2, 24, 30), 2);
    SOL({ k: 'nozzle', c: nz, u, id: \`\${id}-nozzle\`, z: 18 * u });
    talls.push([M(386, yA + 4, 20, 20), 24 * u]);
    // the discharge hose from the valve's side outlet up and over to the nozzle
    hose({ x: X(316), y: Y(yA + 25) }, { x: nz.x - 6 * u, y: nz.y }, 38, 10, 2.4, [{ x: X(330), y: Y(yA + 14) }], [\`\${id}-h2\`, \`\${id}-nozzle\`], 'none', 'hose');
    // the screen over every board (on a phone, after the lab)
    const master = (ms: R) => {
      take(ms, 10);
      const mg: R = { x: ms.x + 5 * u, y: ms.y + 6 * u, w: ms.w - 10 * u, h: ms.h - 18 * u };
      P.top.push(box(ms, 'vb-body', 3), box(mg, 'vb-die', 1));
      say(ms.x, ms.y - 6, 'DS · MAESTRO · EVERY BOARD', ms.w);
      SOL({ k: 'screen', r: ms, glass: mg, id: \`\${id}-master\` });
      ctl({ id: \`\${id}-master\`, kind: 'screen', r: mg, label: 'Every board, at once', act: 'screen' });
      P.faces.push({ id: \`\${id}-master\`, ch: id, y: ms.y, kind: 'master' });
      return ms;
    };
    if (!narrow) master(M(410, yA, 190, 104));
    // its control panel: the LCD, its lamps, ABORT and RELEASE under their covers, RESET; its detectors on the board
    const yB = yA + 124, fx1 = 164, wdL = narrow ? 456 : 600;
    // (on a phone the panel is the board's width, its own millimetre 2.4 of the board's, and what follows it stands
    //  under it: the detectors beside the coolant's reserve; the converter and the bank at the right over their own loop,
    //  so the bank's two lines come down out of it as they do on a desk; the sign beside them)
    const sp = narrow ? SPM : SP, pu = narrow ? SPM_U : 1, bg = sp.big ?? 1;
    const fc = take(narrow ? M(0, yB + 8, 190 * pu, 112 * pu) : M(0, yB + 8, 170, 92), 6), lcd = narrow ? M(8 * pu, yB + 8 + 8 * pu, 174 * pu, 33.5 * pu) : M(7, yB + 15, 156, 30);
    const yF = narrow ? yB + 8 + 112 * pu + 30 : yB, fx0 = narrow ? 0 : 190, yR = yF + 140, bx0 = narrow ? 276 : 420;
    P.top.push(box(fc, 'vb-body', 2));
    SOL({ k: 'spanel', r: fc, u: u * pu, id: \`\${id}-sp\`, lcd, at: sp });
    talls.push([fc, 22 * u * pu]);
    P.faces.push({ id: \`\${id}-sp-lcd\`, ch: id, y: fc.y, kind: 'supp' });
    [['sabort', 'ABORT · hold the release'], ['srelease', 'RELEASE · lift its cover, then press it: the agent goes']].forEach(([act, label], i) => ctl({ id: \`\${id}-sp-b\${i}\`, kind: 'button', r: M((sp.btn0 + i * sp.btnStep - 9 * bg) * pu, yB + 8 + (sp.btns - 9 * bg) * pu, 18 * bg * pu, 18 * bg * pu), label, act, z: (14 + 10 * bg) * pu * u }));
    ctl({ id: \`\${id}-sp-reset\`, kind: 'button', r: narrow ? M((sp.reset - 9) * pu, yB + 8 + (sp.lamps - 9) * pu, 18 * pu, 18 * pu) : M(SP.reset - 5, yB + 8 + SP.lamps - 5, 10, 10), label: 'RESET · arm it again, the power back', act: 'sreset', z: 16 * u * pu });
    say(fc.x, fc.y + fc.h + 12, 'FS1 · CONTROL · EN 12094-1 · 10 S TO RELEASE', fc.w);
    // the solenoid's lead, a fire circuit's cable (two cores in a red fire-resistant sheath): out of its gland in the
    // solenoid's side, down under the cylinder's end and along, into its gland in the panel's top wall. The panel fires
    // the valve through it
    reserve(cables[cables.push({ id: \`\${id}-sol\`, a: { x: X(349), y: Y(yA + 62) }, da: { x: 0, y: 1 }, ea: 'gland', za: 38 * u, b: { x: X(150), y: Y(yB + 8) }, db: { x: 0, y: -1 }, eb: 'gland', zb: (narrow ? 16 : 7) * u, via: [{ x: X(349), y: Y(yA + 102) }, { x: X(150), y: Y(yA + 102) }], kind: 'fire', sc: u, of: [\`\${id}-h2\`, \`\${id}-sp\`] }) - 1]);
    const yDt = narrow ? yF + 20 : yB;
    for (const [i, kind, xx] of [[0, 'heat', narrow ? 320 : 532], [1, 'smoke', narrow ? 400 : 577]] as Array<[number, 'heat' | 'smoke', number]>) {
      const c = { x: X(xx), y: Y(yDt + 22) };
      take(M(xx - 15, yDt + 7, 30, 38), 2);
      SOL({ k: 'detector', c, u, id: \`\${id}-det\${i}\`, kind });
      ctl({ id: \`\${id}-det\${i}\`, kind: 'button', r: M(xx - 13, yDt + 9, 26, 26), label: \`The \${kind} detector · press to test it\`, act: 'stest', z: 14 * u });
    }
    // the coolant's reserve, lying on its cradles: the loop is filled from it
    const tl = narrow ? 244 : 214, fl = { x: X(fx0 + tl / 2), y: Y(yF + 42) }, flr = 27 * u, fll = tl * u;
    take({ x: fl.x - fll / 2 - 2, y: fl.y - flr - 7 * u, w: fll + 4, h: 2 * flr + 14 * u }, 4);
    SOL({ k: 'flask', c: fl, r: flr, h: fll, u, id: \`\${id}-flask\` });
    talls.push([{ x: fl.x - fll / 2, y: fl.y - flr, w: fll, h: 2 * flr }, 58 * u]);
    P.faces.push({ id: \`\${id}-water\`, ch: id, y: fl.y, kind: 'water' });
    const wl = take(M(fx0 + 24, yF + 88, 150, 22), 4), wg: R = { x: wl.x + 3 * u, y: wl.y + 3 * u, w: wl.w - 6 * u, h: wl.h - 6 * u };
    SOL({ k: 'screen', r: wl, glass: wg, id: \`\${id}-h2o\` });
    P.faces.push({ id: \`\${id}-h2o\`, ch: id, y: wl.y, kind: 'h2o' });
    say(wl.x + wl.w + 8, wl.y + wl.h / 2 + 3, 'RESERVE · 250 ML · COOLANT', 160 * u);
    // the bank's loop, under it all: off the bank's cold plate to the radiator, through the glass serpentine, into the
    // reservoir on its pump, and back to the bank; the coolant blue in the glass, its bubbles running with it
    const yC = narrow ? yR + 160 : yB + 162, nr = narrow ? 1 : 2, rw = nr * 140 + 37, yBk = narrow ? yR + 124 : yB + 126;
    const rd = take(M(0, yC, rw, 140), 6);
    P.top.push(box(rd, 'vb-body', 3));
    SOL({ k: 'rad', r: rd, n: nr, id: \`\${id}-rad2\`, tank: 18 * u, ht: 27 * u, u, fit: 'r' });
    talls.push([rd, 41 * u]);
    for (let i = 0; i < nr; i++) ctl({ id: \`\${id}-rad2-f\${i}\`, kind: 'fan', r: M(18 + 140 * i + 70 - 64, yC + 6, 128, 128), label: \`The bank’s radiator, fan \${i + 1} · press to stop it\`, act: 'fan', z: 41 * u });
    say(rd.x, rd.y + rd.h + 12, \`RAD · \${nr * 140} MM · \${nr} × 140 · THE BANK’S LOOP\`, rd.w);
    const rv = { x: X(wdL - 34), y: Y(yC + 64) }, rvr = 29 * u, rvh = 84;
    take({ x: rv.x - 34 * u, y: rv.y - 34 * u, w: 68 * u, h: 68 * u }, 4);
    SOL({ k: 'res', c: rv, r: rvr, h: rvh * u, u, id: \`\${id}-res\` });
    talls.push([{ x: rv.x - rvr, y: rv.y - rvr, w: 2 * rvr, h: 2 * rvr }, rvh * u]);
    say(rv.x - 34 * u, rv.y + 48 * u, 'RES · D5 PUMP', 90 * u);
    // (from the radiator's outlet down its side to the lowest pass, then up the passes to the reservoir)
    const sx0 = rw + 36, sx1 = wdL - 34 - 44, runs = [168, 144, 120, 96, 72, 48, 24], via: Pt[] = [];
    runs.forEach((ry, k) => { const [xa, xb] = k % 2 ? [sx1, sx0] : [sx0, sx1]; if (k) via.push({ x: X(xa), y: Y(yC + ry) }); via.push({ x: X(xb), y: Y(yC + ry) }); });
    via.push({ x: X(wdL - 34 - 11), y: Y(yC + 24) });
    take({ x: X(rw + 2), y: Y(yC + 14), w: (sx1 - rw + 6) * u, h: 164 * u }, 2);
    talls.push([{ x: X(sx0 - 8), y: Y(yC + 14), w: (sx1 - sx0 + 16) * u, h: 164 * u }, rvh * u]);
    for (const ry of runs) for (const cx of [sx0 + 14, (sx0 + sx1) / 2, sx1 - 14]) SOL({ k: 'clip', c: { x: X(cx), y: Y(yC + ry) }, z: rvh * u, r: 6.2 * u, u });
    say(X(sx0), Y(yC + 4), \`SERPENTINE · BOROSILICATE · \${runs.length} PASSES\`, (sx1 - sx0) * u);
    ctl({ id: \`\${id}-serp\`, kind: 'button', r: { x: X(sx0 - 8), y: Y(yC + 14), w: (sx1 - sx0 + 16) * u, h: 164 * u }, label: 'The serpentine’s glass · flick it', act: 'tap', z: rvh * u });
    // the converter and the bank: the lab's 48 V into the converter, the converter into the bank
    // under the loop, where its water would fall, a leak's sensing cable round it, laid on the board in its clips, from
    // the detector under it and back to its end: water anywhere on it and the detector says where (its distance along)
    {
      const lbx = sx0 + 4, ld = take(M(lbx, yC + 194, 84, 46), 4), lg = M(lbx + 6, yC + 199, 52, 15);
      P.top.push(box(ld, 'vb-body', 3));
      SOL({ k: 'leakbox', r: ld, glass: lg, u, id: \`\${id}-ld\` });
      talls.push([ld, 18 * u]);
      P.faces.push({ id: \`\${id}-ld\`, ch: id, y: ld.y, kind: 'leak' });
      ctl({ id: \`\${id}-ld-test\`, kind: 'button', r: M(lbx + 62, yC + 199, 16, 14), label: 'LD1 · TEST · a drop on the cable', act: 'ltest', z: 18 * u });
      ctl({ id: \`\${id}-ld-reset\`, kind: 'button', r: M(lbx + 62, yC + 218, 16, 12), label: 'LD1 · RESET · dry again', act: 'lreset', z: 18 * u });
      say(ld.x + ld.w + 12, ld.y + 14, 'LD1 · LEAK DETECTION', 150 * u); say(ld.x + ld.w + 12, ld.y + 28, 'ZONE 1 · THE CABLE UNDER THE LOOP', 150 * u);
      const lx0 = sx0 - 12, lx1 = sx1 + 9, ly0 = yC + 12, ly1 = yC + 182;
      // (plugged into the detector's left side, its connector screwed on, it runs left into the loop's left run)
      cables.push({ id: \`\${id}-leak\`, a: { x: X(lbx), y: Y(yC + 203) }, da: { x: -1, y: 0 }, ea: 'conn', za: 8 * u, via: [{ x: X(lx0), y: Y(yC + 203) }, { x: X(lx0), y: Y(ly0) }, { x: X(lx1), y: Y(ly0) }, { x: X(lx1), y: Y(ly1) }], b: { x: X(sx0 + 34), y: Y(ly1) }, db: { x: 1, y: 0 }, eb: 'none', zb: 2 * u, kind: 'sense', sc: u, of: [\`\${id}-ld\`, \`\${id}-ld\`] });
      // its clips, a distance marked on every other one; its end, capped
      let mark = 0;
      const clip = (x: number, yy: number, along: 'x' | 'y') => { mark++; SOL({ k: 'rclip', c: { x: X(x), y: Y(yy) }, along, u, mark: mark % 2 ? undefined : \`\${(mark * 0.06).toFixed(2)} M\` }); };
      for (const yy of [ly0 + 40, ly0 + 90, ly0 + 140]) clip(lx0, yy, 'y');
      for (const xx of [lx0 + 50, (lx0 + lx1) / 2, lx1 - 50]) clip(xx, ly0, 'x');
      for (const yy of [ly0 + 50, ly0 + 110]) clip(lx1, yy, 'y');
      for (const xx of [lx1 - 50, (lx0 + lx1) / 2 + 20]) clip(xx, ly1, 'x');
      SOL({ k: 'rclip', c: { x: X(sx0 + 34) - 3 * u, y: Y(ly1) }, along: 'x', u, end: true });
    }
    const yE = yC + 252, dc = take(narrow ? M(bx0, yR, 85, 46) : M(420, yB + 2, 85, 46), 4), bt = take(narrow ? M(bx0, yR + 52, 180, 72) : M(420, yB + 54, 180, 72), 6);
    P.top.push(box(dc, 'vb-body', 1), box(bt, 'vb-body', 3));
    SOL({ k: 'dcdc', r: dc, u, id: \`\${id}-dc\` });
    SOL({ k: 'cells', r: bt, u, id: \`\${id}-bat\` });
    talls.push([bt, 40 * u]);
    P.faces.push({ id: \`\${id}-bat\`, ch: id, y: bt.y, kind: 'bat' });
    const dx = (dc.x - ox) / u, dy = (dc.y - oy) / u;
    say(dc.x, dc.y - 6, 'DC/DC · 48 → 33.6 V', 120 * u);
    say(bt.x, bt.y + bt.h + 12, 'BANK · SOLID-STATE 8S8P · 29.6 V · ON ITS COLD PLATE', 200 * u);
    const hin = M(dx + 3, dy + 5, 10.3, 6.4), hout = M(dx + 64, dy + 5, 10.3, 6.4), jin = narrow ? M(bx0 - 40, yR - 10, 10.3, 6.4) : M(380, yB - 8, 10.3, 6.4);
    header(hin, 2, 1, '', 'above', { latch: { x: 0, y: 1 }, p: 3.96 });
    header(hout, 2, 1, '', 'above', { latch: { x: 0, y: -1 }, p: 3.96 });
    header(jin, 2, 1, 'J · 48 V BUS', 'left', { latch: { x: 0, y: 1 }, p: 3.96 });
    plugAt({ id: \`\${id}-fcp\`, a: { x: jin.x + jin.w / 2, y: jin.y + jin.h / 2 }, da: { x: 1, y: 0 }, ea: 'top', za: 8.6 * u, sa: [jin.w, jin.h], via: [{ x: X(dx + 8.15), y: jin.y + jin.h / 2 }], b: { x: hin.x + hin.w / 2, y: hin.y + hin.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 8.6 * u, sb: [hin.w, hin.h], kind: 'pair', sc: u, of: [\`\${id}-dc\`, \`\${id}-dc\`], plug: 'b', feeds: \`fc:\${id}\`, label: 'The 48 V into the converter: pull it out' });
    plugAt({ id: \`\${id}-batp\`, a: { x: hout.x + hout.w / 2, y: bt.y }, da: { x: 0, y: -1 }, ea: 'side', za: 12 * u, sa: [10.3 * u, 6.4 * u], via: undefined, b: { x: hout.x + hout.w / 2, y: hout.y + hout.h / 2 }, db: { x: 0, y: 1 }, eb: 'top', zb: 8.6 * u, sb: [hout.w, hout.h], kind: 'pair', sc: u, of: [\`\${id}-bat\`, \`\${id}-dc\`], plug: 'b', feeds: \`bat:\${id}\`, label: 'The bank’s lead: pull it out' });
    // the loop: off the bank's cold plate down into the radiator, the serpentine into the reservoir, back up to the plate
    hose({ x: X(bx0 + 20), y: Y(yBk) }, { x: X(rw - 9), y: Y(yC + 84) }, 20, 35, 3.2, [{ x: X(bx0 + 20), y: Y(yC - 12) }, { x: X(rw - 9), y: Y(yC - 12) }], [\`\${id}-bat\`, \`\${id}-rad2\`]);
    const serp = cables.push({ id: \`\${id}-serp\`, a: { x: X(rw - 9), y: Y(yC + 120) }, da: { x: 0, y: 0 }, b: { x: X(wdL - 34 - 11), y: Y(yC + 64) }, db: { x: 0, y: 0 }, za: 35 * u, zb: rvh * u, via: [{ x: X(rw + 12), y: Y(yC + 120) }, { x: X(rw + 12), y: Y(yC + 168) }, ...via], of: [\`\${id}-rad2\`, \`\${id}-res\`], kind: 'glass', ea: 'fit', eb: 'fit', sc: (6.2 * u) / 3.9 });
    reserve(cables[serp - 1]);
    const back = cables.push({ id: \`\${id}-loop\`, a: { x: X(wdL - 34 + 11), y: Y(yC + 64) }, da: { x: 0, y: 0 }, b: { x: X(bx0 + 166), y: Y(yBk) }, db: { x: 0, y: 0 }, za: rvh * u, zb: 20 * u, up: 96 * u, via: [{ x: X(wdL - 34 + 11), y: Y(yC + 10) }, { x: X(bx0 + 166), y: Y(yC + 10) }], of: [\`\${id}-res\`, \`\${id}-bat\`], kind: 'glass', ea: 'fit', eb: 'fit', sc: (3.2 * u) / 3.9 });
    reserve(cables[back - 1]);
    // what it does, in lights
    const sg = take(narrow ? M(0, yR + 30, 256, 60) : M(0, yE, 600, 56), 6);
    P.top.push(box(sg, 'vb-body', 2));
    SOL({ k: 'bar', r: sg, id: \`\${id}-sign\`, n: 0 });
    P.faces.push({ id: \`\${id}-sign\`, ch: id, y: sg.y, kind: 'sign' });
    const top3 = narrow ? master(M(0, yE + 8, 456, 100)) : sg;
    let last = 0;
    // a screen for every board of the site
    const yD = (top3.y + top3.h - oy) / u + 34, per = narrow ? 3 : 5, sw = (narrow ? 456 : 600) / per;
    CHAPTERS.forEach(([cid, cname], i) => {
      const r = take(M((i % per) * sw, yD + Math.floor(i / per) * (narrow ? 84 : 70), sw - 10, 52), 6), g: R = { x: r.x + 4 * u, y: r.y + 5 * u, w: r.w - 8 * u, h: r.h - 15 * u };
      P.top.push(box(r, 'vb-body', 3), box(g, 'vb-die', 1));
      say(r.x, r.y - 6, \`\${String(i).padStart(2, '0')} · \${plain(cname)}\`, r.w);
      SOL({ k: 'screen', r, glass: g, id: \`\${id}-chap\${i}\` });
      P.faces.push({ id: \`\${id}-chap\${i}\`, ch: id, y: r.y, kind: \`chap:\${cid}\` });
      low(r, 30);
      last = Math.max(last, (r.y + r.h - oy) / u);
    });
    low(sg, 30); low(rd, 40); low(bt, 30);
    // the lab's own board under all of it, and its copper: buses from what measures to the screens, power to the bank,
    // the screens' bus along their rows and up to the one over them all
    const wd = narrow ? 456 : 600, tr: Array<{ pts: Pt[]; w: number }> = [], pt = (x: number, yy: number) => ({ x: X(x), y: Y(yy) });
    const bus = (n: number, gap: number, w: number, path: Array<[number, number]>, ax: 'x' | 'y' = 'y') => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; tr.push({ pts: path.map(([x, yy]) => pt(x + (ax === 'x' ? o : 0), yy + (ax === 'y' ? o : 0))), w }); } };
    bus(3, 2.4, 0.5, [[fx0 + 100, yF + 58], [fx0 + 100, yF + 66], [fx0 + 96, yF + 70]], 'x');
    if (!narrow) {
      bus(4, 2.4, 0.5, [[384, yA + 46], [396, yA + 46], [402, yA + 40], [410, yA + 40]]);
      bus(2, 4, 2.2, [[394, yB + 24], [420, yB + 24]]);
      bus(4, 2.4, 0.5, [[594, yB + 6], [594, yA + 104]], 'x');
    }
    // the screens' bus: along under each row, a drop to every screen, up the edge to the master
    const rowsN = Math.ceil(CHAPTERS.length / per);
    for (let k = 0; k < rowsN; k++) {
      const yy = yD + k * (narrow ? 84 : 70) + 58;
      bus(4, 1.8, 0.45, [[2, yy], [wd + 2, yy]]);
      for (let i = 0; i < per && k * per + i < CHAPTERS.length; i++) bus(4, 1.8, 0.45, [[i * sw + sw / 2 - 5, yy - 6], [i * sw + sw / 2 - 5, yy - 3.5]], 'x');
    }
    if (!narrow) bus(4, 1.8, 0.45, [[wd + 4, yD + (rowsN - 1) * 70 + 58], [wd + 4, yA + 52], [600, yA + 52]], 'x');
    const cr0 = M(-8, yA - 12, wd + 16, last - yA + 40), dr = [[cr0.x + 8 * u, cr0.y + 8 * u], [cr0.x + cr0.w - 8 * u, cr0.y + 8 * u], [cr0.x + 8 * u, cr0.y + cr0.h - 8 * u], [cr0.x + cr0.w - 8 * u, cr0.y + cr0.h - 8 * u]].map(([x, yy]) => ({ x, y: yy }));
    SOL({ k: 'carrier', r: cr0, z: 1.2 * u, u, drills: dr, traces: tr });
    take(cr0, 4);
    low(cr0, 30);
    // the last thing on the panel, at its very foot, after all of it (layBoard calls it): a keyboard, full size,
    // plugged in, its strip of light over it with what is typed
    P.foot = (yy: number) => {
      // the power for all of it, before the keyboard: a toroidal transformer on its pad, its six leads out of the winding
      // together in their sleeve and into a barrier strip; the mains in at its top; the secondary straight across to the
      // bridge that rectifies it, the two capacitors after it in a row
      const yT = (yy - oy) / u + 64, TR = narrow ? 96 : 118, tcU = yT + TR + 12, tc = { x: X(TR + 6), y: Y(tcU) };
      take(M(-10, yT - 40, wd + 20, 2 * TR + 80));
      SOL({ k: 'toroid', c: tc, r: TR * u, ri: TR * 0.44 * u, h: 72 * u, u, label: ['TR1 · TOROIDAL', '2.5 KVA · 50/60 HZ', '127/220 V → 2 × 48 V'] });
      talls.push([{ x: tc.x - TR * u, y: tc.y - TR * u, w: 2 * TR * u, h: 2 * TR * u }, 82 * u]);
      P.top.push(T(X(0), Y(yT - 8), fitWords(\`TR1 · TOROIDAL · 2.5 KVA · \${narrow ? '' : 'PRIMARY 127/220 V · SECONDARY 2 × 48 V · '}FOR ALL OF IT\`, wd * u, 'vt'), 'vt'));
      const tbx = 2 * TR + 44, row = 18, tb = M(tbx, tcU - 3 * row, 34, 6 * row), rowY = (i: number) => Y(tcU + (i - 2.5) * row);
      SOL({ k: 'tblock', r: tb, n: 6, u, id: \`\${id}-tb\` });
      // its name under it, where no lead comes down over it
      P.top.push(T(tb.x, tb.y + tb.h + 9 * u + 10, 'TB1 · L N · S1 S1 · S2 S2', 'vm'));
      // the leads: out of the winding at one place, side by side in their sleeve, fanned to their screws only at the strip
      const xe = 2 * TR + 4, sleeve = M(xe, tcU - 11, 12, 22);
      SOL({ k: 'box', r: sleeve, h: 44 * u, z: 30 * u, round: 3 });
      for (let i = 0; i < 6; i++) {
        const ye = Y(tcU + (i - 2.5) * 3.4);
        cables.push({ a: { x: X(xe + 12), y: ye }, da: { x: 1, y: 0 }, ea: 'none', za: 40 * u, via: [{ x: X(xe + 18), y: ye }], b: { x: tb.x + 1 * u, y: rowY(i) }, db: { x: 1, y: 0 }, eb: 'none', zb: 6 * u, kind: 'wire', sc: 1.4 * u, of: [\`\${id}-tb\`, \`\${id}-tb\`] });
      }
      // the secondary's two returns joined across the strip: its centre tap
      cables.push({ a: { x: tb.x + tb.w - 2 * u, y: rowY(3) }, da: { x: 1, y: 0 }, ea: 'none', za: 6 * u, via: [{ x: tb.x + tb.w + 6 * u, y: rowY(3) }, { x: tb.x + tb.w + 6 * u, y: rowY(5) }], b: { x: tb.x + tb.w - 2 * u, y: rowY(5) }, db: { x: -1, y: 0 }, eb: 'none', zb: 6 * u, kind: 'wire', sc: 1.4 * u, of: [\`\${id}-tb\`, \`\${id}-tb\`] });
      // the bridge, level with the secondary's screws, the two wires straight to it and ending on its top
      const bx = tbx + 34 + 26, br0 = take(M(bx, tcU - 18, 58, 58), 4);
      SOL({ k: 'box', r: br0, h: 22 * u, round: 2, top: 'hole' });
      SOL({ k: 'engr', r: { x: br0.x + 4 * u, y: br0.y + br0.h - 10 * u, w: br0.w - 8 * u, h: 7 * u }, z: 22 * u + 0.05, rows: ['KBPC5010 · 50 A 1000 V'] });
      SOL({ k: 'engr', r: { x: br0.x + 13 * u, y: br0.y + 3 * u, w: 8 * u, h: 6 * u }, z: 22 * u + 0.05, rows: ['~'] });
      P.top.push(T(br0.x, br0.y - 8, 'BR1 · 50 A', 'vm'));
      for (const i of [2, 4]) cables.push({ a: { x: tb.x + tb.w - 2 * u, y: rowY(i) }, da: { x: 1, y: 0 }, ea: 'none', za: 6 * u, b: { x: br0.x + 6 * u, y: rowY(i) }, db: { x: -1, y: 0 }, eb: 'none', zb: 22 * u, kind: 'wire', sc: 1.4 * u, of: [\`\${id}-tb\`, \`\${id}-tb\`] });
      // the capacitors in a row after it, their leads from its + and −, from one to the next
      // (their terminals one over the other, + over −: the bridge's two outputs run straight across into them, and the
      // two cans are joined by a copper bar along their + and another along their −, so that nothing crosses)
      const cr2 = (narrow ? 26 : 30), cy2 = tcU + 11, caps = narrow ? [{ x: bx + 29, y: tcU + 90 }, { x: bx + 29 + 2 * cr2 + 8, y: tcU + 90 }] : [{ x: bx + 58 + 26 + cr2, y: cy2 }, { x: bx + 58 + 26 + 3 * cr2 + 18, y: cy2 }];
      caps.forEach((c, k2) => {
        const cc = { x: X(c.x), y: Y(c.y) };
        SOL({ k: 'cyl', c: cc, r: cr2 * u, h: 80 * u, top: 'terms', vert: true });
        talls.push([{ x: cc.x - cr2 * u, y: cc.y - cr2 * u, w: 2 * cr2 * u, h: 2 * cr2 * u }, 80 * u]);
      });
      P.top.push(T(X(caps[0].x - cr2), Y(caps[0].y + cr2) + 14, narrow ? 'C1 · C2 · 22 000 µF · 100 V' : 'C1 · C2 · 22 000 µF · 100 V · BUS BARS · R3 10 K BLEEDER', 'vm'));
      // (where its screws are: the wires end on them)
      const term = (c: Pt, s: number) => ({ x: X(c.x), y: Y(c.y - s * cr2 * 0.42) });
      for (const [s, red] of [[1, true], [-1, false]] as Array<[number, boolean]>) {
        // the bridge's output straight across into C1's terminal, ending in a ring lug under its screw
        const t0 = term(caps[0], s), t1 = term(caps[1], s);
        cables.push({ a: { x: br0.x + br0.w - 6 * u, y: t0.y }, da: { x: 1, y: 0 }, ea: 'none', za: 22 * u, b: { x: t0.x - 4 * u, y: t0.y }, db: { x: -1, y: 0 }, eb: 'none', zb: 80 * u, kind: 'wire', red, sc: 1.6 * u, of: [\`\${id}-tb\`, \`\${id}-tb\`] });
        SOL({ k: 'box', r: { x: t0.x - 6 * u, y: t0.y - 3.4 * u, w: 9.4 * u, h: 6.8 * u }, z: 80 * u, h: 0.8 * u, round: 3.4 * u });
        // the bar, C1 to C2, bolted down on both terminals
        SOL({ k: 'box', r: { x: t0.x - 4.6 * u, y: t0.y - 4.6 * u, w: t1.x - t0.x + 9.2 * u, h: 9.2 * u }, z: 80.8 * u, h: 1.6 * u, round: 2 * u });
        for (const t of [t0, t1]) SOL({ k: 'screw', c: t, s: 0.36 * u, z: 82.4 * u });
        SOL({ k: 'engr', r: { x: (t0.x + t1.x) / 2 - 12 * u, y: t0.y - 1.8 * u, w: 24 * u, h: 3.6 * u }, z: 82.45 * u, rows: [red ? 'DC + · 68 V' : 'DC −'] });
      }
      // the bleeder across the bank: a power resistor bolted between the two bars' far ends
      { const tp = term(caps[1], 1), tn = term(caps[1], -1), rb: R = { x: tp.x + 5.4 * u, y: tp.y - 3 * u, w: 7 * u, h: tn.y - tp.y + 6 * u }; SOL({ k: 'box', r: rb, z: 80.8 * u, h: 3.2 * u, round: 3 * u }); for (const t of [tp, tn]) SOL({ k: 'box', r: { x: t.x + 4.4 * u, y: t.y - 1.4 * u, w: 2 * u, h: 2.8 * u }, z: 80.8 * u, h: 1.6 * u }); }
      // the mains: off the strip's first two screws, up over everything and out at the board's edge, broken there
      const iec = M(wd - 34, (tb.y - oy) / u - 36, 30, 22);
      SOL({ k: 'box', r: iec, h: 16 * u, round: 2.5 });
      SOL({ k: 'engr', r: { x: iec.x + 3 * u, y: iec.y + iec.h - 7 * u, w: iec.w - 6 * u, h: 5 * u }, z: 16 * u + 0.05, rows: ['IEC C14 · 10 A 250 V'] });
      for (const [sx, sy] of [[0.3, 0.32], [0.5, 0.32], [0.7, 0.32]]) SOL({ k: 'engr', r: { x: iec.x + iec.w * sx - 1.2 * u, y: iec.y + iec.h * sy - 2.4 * u, w: 2.4 * u, h: 4.8 * u }, z: 16 * u + 0.05, rows: ['▮'] });
      for (const sx of [iec.x - 4 * u, iec.x + iec.w + 4 * u]) SOL({ k: 'screw', c: { x: sx, y: iec.y + iec.h / 2 }, s: 0.3 * u, z: 2 * u });
      P.top.push(T(iec.x, iec.y - 8, 'J · MAINS IN', 'vm'));
      cables.push({ a: { x: tb.x + tb.w - 2 * u, y: (rowY(0) + rowY(1)) / 2 }, da: { x: 1, y: 0 }, ea: 'none', za: 6 * u, via: [{ x: tb.x + tb.w + 14 * u, y: (rowY(0) + rowY(1)) / 2 }, { x: tb.x + tb.w + 14 * u, y: iec.y + iec.h / 2 }], b: { x: iec.x - 1 * u, y: iec.y + iec.h / 2 }, db: { x: -1, y: 0 }, eb: 'none', zb: 8 * u, kind: 'bundle', sc: 1.6 * u, of: [\`\${id}-tb\`, \`\${id}-tb\`] });
      const yy0 = (Y(Math.max(yT + 2 * TR + 40, narrow ? tcU + 90 + 30 + 40 : 0)) - oy) / u;
      // the board's foot: the rack water's radiator at its left, what the rack's water gives its heat to (the rack's two
      // pipes come down the side into it, waterOut), its fan's lead to its header; beside it the strip of light with what
      // is typed, and under the strip, at the board's edge, the keyboard's header: the keyboard itself lies off the
      // board, under it (P.desk)
      const yC = yy0 + 14, kw = wd + 8, kx = (wd - kw) / 2, ku = u * (kw / 446), kh = 142 * (kw / 446), portX = narrow ? 210 : 236;
      take(M(-10, yC - 20, wd + 20, 150));
      const cdu = take(M(0, yC, 157, 120), 6);
      P.top.push(box(cdu, 'vb-body', 3));
      SOL({ k: 'rad', r: cdu, n: 1, id: \`\${id}-cdu\`, tank: 18 * u, ht: 27 * u, u, fit: 'l' });
      talls.push([cdu, 39 * u]);
      ctl({ id: \`\${id}-cdu-f0\`, kind: 'fan', r: M(18 + 5, yC + 5, 110, 110), label: 'The rack water’s radiator, its fan · press to stop it', act: 'fan', z: 39 * u });
      P.top.push(T(cdu.x, cdu.y + cdu.h + 14, narrow ? 'CDU · 120 MM' : 'CDU · RACK WATER · 120 MM', 'vm'));
      { const hd = M(18 + 60 + 33.6 - 5.1, yC + 120 + 19, 10.2, 5.1); header(hd, 4, 1, 'CDU_FAN', 'right', { latch: { x: 0, y: 1 }, kind: 'kk', p: 2.54 }); plugAt({ id: \`\${id}-cduc\`, a: { x: X(18 + 60 + 33.6), y: Y(yC + 120) }, da: { x: 0, y: 1 }, za: 22 * u, b: { x: hd.x + hd.w / 2, y: hd.y + hd.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 2.75 * u, sb: [hd.w, hd.h, 4, 1], kind: 'fan', sc: u, of: [\`\${id}-cdu-f0\`, \`\${id}-cdu-f0\`], plug: 'b', feeds: \`fan:\${id}-cdu-f0\`, label: 'CDU_FAN · its lead: pull it out' }); }
      P.cdu = { in: { x: X(9), y: Y(yC + 72) }, out: { x: X(9), y: Y(yC + 103.2) }, z: 35 * u };
      const lx = narrow ? 180 : 200, led = take(M(lx, yC + 24, Math.min(kw * 0.64, wd - lx), 26), 6);
      P.top.push(box(led, 'vb-body', 3));
      SOL({ k: 'bar', r: led, id: \`\${id}-keys\`, n: 0 });
      P.faces.push({ id: \`\${id}-keys\`, ch: id, y: led.y, kind: 'keys' });
      P.top.push(T(led.x, led.y - 8, 'DS · WHAT IS TYPED', 'vm'));
      const jh = take(M(portX - 6, yC + 118, 12, 6), 2);
      // (its cable's way down off the board: nothing set on it, no sticker, no via)
      take(M(portX - 12, yC + 118, 24, 400));
      P.top.push(box(jh, 'vb-body', 0.8), T(jh.x + jh.w + 8, jh.y + jh.h / 2 + 3, 'J · KBD', 'vm'));
      SOL({ k: 'hdr', r: jh, cols: 4, rows: 1, h: 8.6 * u, latch: { x: 0, y: -1 }, kind: 'kk', p: 2.54 * u, u });
      // off the board, under it, the last on the panel: the keyboard, as wide as the board, its keys their real size at
      // that scale; its cable out of its top edge, coiled, through its aviator plug and up into its header on the board.
      // A pad of notes slid under its edge, its lower half out; a pencil beside it, that can be picked up and written with
      P.desk = (yy: number, dx0: number, dx1: number, g0: number, g1: number) => {
        // (as wide as the tray lets it be, in its middle: its keys their real size at that scale)
        // On a phone, a phone's keyboard (Braz, 2026-11-29: "precisamos de um teclado dedicado para mobile, menos
        // horizontal, pegada teclado iPhone nos moldes de um teclado mecânico"): ten keys across in four rows, as an
        // iPhone's, each a mechanical cap on its switch, big enough for a finger (versosolid.ts, keyboard())
        const phoneKb = narrow, LWmm = phoneKb ? 10 * 19.05 + 18 : 446, LHmm = phoneKb ? 5.45 * 19.05 + 18 : 142;
        const kw2 = phoneKb ? (dx1 - dx0) / u - 4 : Math.min(kw, (dx1 - dx0) / u - 24), kx2 = ((dx0 + dx1) / 2 - X(0)) / u - kw2 / 2, ku2 = u * (kw2 / LWmm), kh2 = LHmm * (kw2 / LWmm); // (a phone's as wide as the drawer holds: a finger's keys)
        const yK = (yy - oy) / u + 40, kb = M(kx2, yK, kw2, kh2);
        P.top.push(box(kb, 'vb-body', 6 * ku2), T(kb.x, kb.y + kb.h + 16, phoneKb ? 'KB · 31 KEYS · TACTILE · A PHONE’S ROWS' : 'KB · 104 KEYS · TACTILE', 'vm'));
        SOL({ k: 'kbd', r: kb, u: ku2, phone: phoneKb });
        // its cable from the rack to the drawer in a cable arm, as a rack's drawer has one: two links folded behind the
        // drawer, hinged at their elbow, the one bolted to the rack (under the board's header), the other to the
        // drawer's back; the cable along the first, round the elbow, back along the second, down into the drawer
        const cw = narrow ? 18 : 34, F = { x: X(portX), y: g0 + cw / 2 + 3 }, yA = F.y, yB = yA + cw + 4, ex = Math.min(F.x + (narrow ? 150 : 330), dx1 - cw * 2), Tq = { x: F.x + (narrow ? 26 : 48), y: yB };
        SOL({ k: 'cma', f: F, ex, t: Tq, yA, yB, cw, th: 2 * 0.72 * u + 0.6, g1, rim: narrow ? 4 : 6, u: narrow ? 0.6 : 1 });
        P.deskOut = { cable: Tq.x, u };
        ctl({ id: \`\${id}-kbd\`, kind: 'button', r: kb, label: 'The keyboard · press its keys', act: 'kbd' });
        // (its cord out of its top edge, up and round to the left, lying along the drawer's floor into its aviator
        // plug, which lies across: the cable from the arm comes down and round into the plug's front. Out of the plug's
        // front it runs on along the plug's own line, then turns up on the radius it bends no tighter than (versosolid,
        // centre: Rb), never out of the plug's side at a slant (Braz, 2026-11-29: "cabo do teclado meio dando uma
        // quebra"): the plug stands far enough from the arm's way down for that bend, on a phone too)
        const port = { x: Tq.x + (narrow ? 80 : 104) * u, y: kb.y }, av = { x: Tq.x + (narrow ? 36 : 26) * u, y: Y(yK - 22) };
        SOL({ k: 'coil', a: port, b: av, da: { x: 0, y: -1 }, db: { x: -1, y: 0 }, r: 4.2 * u, wire: 1.3 * u, z: 10 * u, bow: 0.05 });
        cables.push({ id: \`\${id}-kbdc\`, a: { x: av.x - 12 * u, y: av.y }, da: { x: -1, y: 0 }, ea: 'none', za: 10 * u, via: [{ x: Tq.x, y: av.y }, { x: Tq.x, y: yB + cw * 0.15 }, { x: ex - cw * 0.35, y: yB }, { x: ex + cw * 0.1, y: (yA + yB) / 2 }, { x: ex - cw * 0.35, y: yA }, { x: F.x + cw * 0.2, y: yA }], b: { x: jh.x + jh.w / 2, y: jh.y + jh.h / 2 }, db: { x: 0, y: 1 }, eb: 'top', zb: 2.75 * u, sb: [jh.w, jh.h], kind: 'fan', sc: u, of: [id, id] });
        const yKb = (kb.y + kb.h - oy) / u, px0 = kx2 + kw2 * 0.12, pad = M(px0, yKb - 34, 150, 150), vis = kb.y + kb.h, pen = M(px0 + 172, yKb + (narrow ? 46 : 24), narrow ? 200 : 240, 12);
        SOL({ k: 'notes', r: pad, vis, pen, u, id: \`\${id}-notes\`, kb });
        ctl({ id: \`\${id}-paper\`, kind: 'paper', r: { x: pad.x + 4 * u, y: vis + 2 * u, w: pad.w - 8 * u, h: pad.y + pad.h - vis - 6 * u }, label: 'The notes · take a sheet by its middle to move it, by a corner to fold it · the pencil writes', act: 'write' });
        ctl({ id: \`\${id}-pencil\`, kind: 'pencil', r: { x: pen.x, y: pen.y - 8 * u, w: pen.w, h: pen.h + 16 * u }, label: 'The pencil · pick it up', act: 'pencil', z: 8 * u });
        P.top.push(narrow ? T(pad.x + pad.w + 14, pad.y + pad.h - 4, 'NOTES · HB', 'vm') : T(pad.x, pad.y + pad.h + 18 * u, 'NOTES · STICKY · CANARY AND BABY BLUE · PENCIL HB', 'vm'));
        let foot = pad.y + pad.h + (narrow ? 0 : 22 * u);
        if (!narrow) {
          const kxR = kx2 + kw2;
          // a parts tray, as a workbench has one: six compartments in a moulded box on its magnetic base, each named on
          // its front lip, each holding what the boards are put together with (the board screws that come out drop in
          // the first)
          const tr = M(kx2 + 250, yKb + 60, 188, 72);
          SOL({ k: 'parts', r: tr, u, id: \`\${id}-dish\` });
          ctl({ id: \`\${id}-dish\`, kind: 'button', r: tr, label: 'The parts tray · six compartments · the screws out of the boards drop in its first', act: 'dish', z: 2 * u });
          P.top.push(T(tr.x, tr.y + tr.h + 14, 'PARTS TRAY · 6 COMPARTMENTS · MAGNETIC BASE', 'vm'));
          // the wrist strap, laid open on the pad: its band (its buckle, its snap, its tip), its coiled cord from the snap
          // to its plug in the ground point screwed to the drawer's floor
          const band = M(kxR - 156, yKb + 98, 150, 20), snap = { x: X(kxR - 64), y: Y(yKb + 108) }, gp = M(kxR - 58, yKb + 30, 52, 30);
          SOL({ k: 'esd', plate: gp, band, snap, u, id: \`\${id}-esd\` });
          SOL({ k: 'coil', a: { x: snap.x, y: snap.y - 4 * u }, b: { x: gp.x + 15 * u, y: gp.y + gp.h / 2 + 1 * u }, r: 2.3 * u, wire: 0.75 * u, z: 6 * u });
          ctl({ id: \`\${id}-esd\`, kind: 'button', r: band, label: 'The wrist strap · ground yourself to the rack before you touch its parts', act: 'esd', z: 6 * u });
          P.top.push(T(gp.x - 4, gp.y - 8, 'ESD · GROUND POINT', 'vm'), T(band.x, band.y + band.h + 14, 'WRIST STRAP · 1 MΩ · COILED CORD', 'vm'));
          foot = Math.max(foot, tr.y + tr.h + 20, band.y + band.h + 20);
        }
        return foot + 40;
      };
      return Math.max(cdu.y + cdu.h + 40, jh.y + jh.h + 20) + 20;
    };
  }
  // ── the case's own screen: the same module on every case's board, wherever the board has room for it, its ribbon
  //    down to a header; on it the case's page as the site sets it, scrolling (versosolid.ts, pageOn())
  if (it.kind === 'CASE') {
    const cols = 128, rows = 80, mw = narrow ? Math.min(236, (cw - 24) / u) : 156, gw = mw - 12, gh = (gw * rows) / cols, mh = 6 + gh + 16, fh = mh + 44;
    const span = (cx + cw - 12 - ox) / u, clear = (q: R) => !P.taken.some((o) => hit(o, q, 4)) && !P.keep.some((o) => hit(o, q, 4)) && !P.parts.some((o) => hit(o.r, q, 4)) && !ways.some((o) => hit(o, q, 2)) && !labels.some(([lx, ly, , mx]) => hit({ x: lx, y: ly - 10, w: Math.min(mx, 160), h: 12 }, q, 2));
    let at: R | null = null;
    for (let yy = 0; !at && Y(yy) + fh * u < bottom; yy += 6) for (let xx = span - mw; xx >= 0; xx -= 6) { const q = M(xx, yy, mw, fh); if (clear(q)) { at = q; break; } }
    const d = take(at ? { x: at.x, y: at.y, w: mw * u, h: mh * u } : M(narrow ? (span - mw) / 2 : 0, (bottom - oy) / u + 30, mw, mh), 8);
    low({ ...d, h: fh * u });
    const glass: R = { x: d.x + 6 * u, y: d.y + 6 * u, w: gw * u, h: gh * u };
    P.top.push(box(d, 'vb-body', 3), box(glass, 'vb-die', 1));
    say(d.x, d.y - 6, \`DS · THE CASE, AS IT READS · \${cols} × \${rows} · MONO\`, d.w);
    SOL({ k: 'screen', r: d, glass, id: \`\${id}-page\`, page: { key: it.key, cols, rows } });
    part({ id: \`\${pid}-page\`, ref: 'DS', name: \`\${name} · its page\`, note: 'its page, as it scrolls · press to open it', r: glass, act: it.act });
    const hb = take({ x: d.x + d.w / 2 - 8.5 * u, y: d.y + d.h + 26 * u, w: 17 * u, h: 9 * u }, 2);
    SOL({ k: 'hdr', r: hb, cols: 5, rows: 2, h: 9 * u, p: 2.54 * u, u, kind: 'box', latch: { x: 0, y: 1 } });
    say(hb.x + hb.w + 12 * u, hb.y + hb.h / 2 + 3, 'J · DS', 60);
    plugAt({ id: \`\${id}-pagec\`, a: { x: d.x + d.w / 2, y: d.y + d.h - 7 * u }, da: { x: 0, y: 1 }, ea: 'idc', za: 9, b: { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 }, db: { x: 0, y: -1 }, eb: 'idc', zb: 10 * u, kind: 'ribbon', sc: u, of: [\`\${id}-page\`, id], plug: 'b', feeds: \`page:\${id}\`, label: 'Its screen’s ribbon: pull it out' });
  }
  low({ x: 0, y: Y(z0 + 152), w: 1, h: 1 }, 30);
  low(atx, 30);
  // ── a bodge, as a board that has been used carries one: a thin wire soldered from one pad to another, over the
  //    board, held down in its middle by a blob of hot glue; its rev written beside it in the silkscreen's hand
  if (!narrow && tier >= 2) {
    find: for (let yy = z0 + 150; yy < z0 + 300; yy += 12) for (let xx = 80; xx < 520; xx += 14) {
      const r0 = M(xx, yy, 46, 16);
      if (P.taken.some((q) => hit(q, r0, 3)) || P.keep.some((q) => hit(q, r0, 3)) || ways.some((q) => hit(q, r0, 3)) || P.parts.some((q) => hit(q.r, r0, 3))) continue;
      const a = { x: X(xx + 2), y: Y(yy + 12) }, b = { x: X(xx + 40), y: Y(yy + 4) }, m = { x: X(xx + 22), y: Y(yy + 9) };
      for (const q of [a, b]) SOL({ k: 'cyl', c: q, r: 1.3 * u, h: 0.9 * u });
      SOL({ k: 'cyl', c: m, r: 2.6 * u, h: 1.6 * u, top: 'vent' });
      cables.push({ id: \`\${id}-bodge\`, a, da: { x: 1, y: 0 }, ea: 'none', za: 1 * u, via: [m], b, db: { x: -1, y: 0 }, eb: 'none', zb: 1 * u, kind: 'wire', red: false, sc: 0.5 * u, of: [id, id] });
      say(X(xx), Y(yy + 26), 'BODGE · REV 0.21 · W1', 120 * u);
      take(r0, 2);
      break find;
    }
  }
  // ── what holds the hard lines up: a line that runs over the machine, level and high, is held where it runs long by a
  //    clip on a post from the board (every 90 mm or so of its straight runs), wherever the post stands on bare board
  //    and on no other line's way
  holdLines(cables, ways);
  for (const [x, y, s0, max, cls, anchor] of labels) {
    const t = fitWords(s0, max, cls), w = textW(t, cls), bx = { x: anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x, y: y - 9, w, h: 11 };
    // and where a tall part, leaning out as the panel runs past the eye, would not stand over them
    if (!ways.some((q) => hit(q, bx, 1)) && !(P.solid && talls.some(([q, h]) => hit(q, bx, h * 0.2)))) P.top.push(T(x, y, t, cls, anchor));
  }
  return bottom;
}
/** The rail down the panel's right edge that the carriage with the back button runs on (verso.ts): its two flanges,
 *  the raised channel between them, and every so often a slot in the channel with the screw that holds it down. */
function railOf(W: number, RAIL: number, y0: number, y1: number, narrow: boolean): string {
  // (the rail as the 3D stands it, versosolid.ts lrail(): its base plate's two edges, the rail's two, a cap screw in a
  // counterbore every pitch; until 2026-11-29 a slot and a slotted screw every 144 and a fourth pair of lines)
  const xr = W - RAIL / 2, fw = RAIL - (narrow ? 3 : 6), wr = narrow ? 9 : 17, pitch = narrow ? 40 : 60, rb = wr * 0.3;
  let d = '', out = '';
  for (const x of [xr - fw / 2, xr + fw / 2, xr - wr / 2, xr + wr / 2]) d += \`M\${n1(x)} \${n1(y0)}V\${n1(y1)}\`;
  out += path(d, 'vb-thin');
  for (let yy = y0 + pitch / 2; yy < y1 - 4; yy += pitch) out += ring(xr, yy, rb) + ring(xr, yy, rb * 0.78);
  return out;
}
/** A meander, as boards lengthen a lane to match its neighbours: n turns of height h, w wide, from (x, y) along +x. */
function meander(x: number, y: number, w: number, h: number, n: number): string {
  const p = w / n;
  let d = '';
  for (let i = 0; i < n; i++) d += \`V\${n1(y - h)}H\${n1(x + p * (i + 0.5))}V\${n1(y + h)}H\${n1(x + p * (i + 1))}V\${n1(y)}\`;
  return d;
}

// ── 00 BOOT ──────────────────────────────────────────────────────────────────
function boot(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
    const ks = Math.round((narrow ? 110 : 210) * k);
  const key = take({ x: hw.x + 4, y: hw.y + 18, w: ks, h: ks }, 18);
  const kc = { x: key.x + ks / 2, y: key.y + ks / 2 };
  P.top.push(\`<g class="vb-part" data-part="sw0">\${box(key, 'vb-body', 6)}\${box({ x: key.x + ks * 0.1, y: key.y + ks * 0.1, w: ks * 0.8, h: ks * 0.8 }, 'vb-die', 5)}\${ring(kc.x, kc.y, ks * 0.3, 'vb-body')}\${ring(kc.x, kc.y, ks * 0.22)}\${path(\`M\${n1(key.x - 10)} \${n1(key.y + ks * 0.2)}h10M\${n1(key.x - 10)} \${n1(key.y + ks * 0.8)}h10M\${n1(key.x + ks)} \${n1(key.y + ks * 0.2)}h10M\${n1(key.x + ks)} \${n1(key.y + ks * 0.8)}h10\`)}</g>\`,
    T(key.x, key.y - 9, 'SW0 · THE VERSO KEY · TACTILE 12 × 12', 'vt'), T(key.x, key.y + ks + 18, 'PRESSED, TURNS THE SHEET · ESC TURNS IT BACK'));
  part({ id: 'sw0', ref: 'SW0', name: 'THE KEY', note: 'Esc, or the key, turns the sheet back', r: key });
  SOL({ k: 'box', r: key, h: 9, round: 6, id: 'sw0' }); SOL({ k: 'cyl', c: kc, r: ks * 0.3, h: 12, z: 9, id: 'sw0' });
  const rr = take({ x: key.x + ks + (narrow ? 64 : 110 * k), y: key.y + 8, w: (narrow ? 96 : 180) * k, h: (narrow ? 90 : 130) * k }, 40);
  P.top.push(qfp(rr, 'U0 · 25Q16', 'BOOT ROM', ['VCC', 'HOLD#', 'SCK', 'SI', 'CS#', 'SO', 'WP#', 'GND'], { sides: 2, id: 'rom0' }));
  part({ id: 'rom0', ref: 'U0', name: 'BOOT ROM', note: 'The cover sentence, stored as it is read', r: rr });
  const xt = take({ x: key.x, y: key.y + ks + 44, w: 64 * k, h: 22 * k }, 20);
  P.top.push(\`<g class="vb-part" data-part="xtal">\${box(xt, 'vb-body vb-xtal', 11 * k)}</g>\`, T(xt.x, xt.y - 7, fitWords('Y0 · 1.000 HZ · THE CLOCK ON U1', 50 * k + xt.w - 8)), path(\`M\${n1(xt.x - 8)} \${n1(xt.y + xt.h / 2)}h8M\${n1(xt.x + xt.w)} \${n1(xt.y + xt.h / 2)}h8\`));
  part({ id: 'xtal', ref: 'Y0', name: 'CLOCK', note: 'One tick a second', r: xt });
  SOL({ k: 'stadium', r: xt, h: 7, id: 'xtal' });
  const rs = take({ x: xt.x + xt.w + 50 * k, y: xt.y - 2, w: 30, h: 18 }, 16);
  SOL({ k: 'small', kind: 'sot', x: rs.x + rs.w / 2, y: rs.y + rs.h / 2, w: 16, h: 10 });
  P.top.push(box(rs, 'vb-body', 1.5) + path(\`M\${n1(rs.x + 6)} \${n1(rs.y + 18)}v6M\${n1(rs.x + 24)} \${n1(rs.y + 18)}v6M\${n1(rs.x + 15)} \${n1(rs.y - 6)}v6\`) + T(rs.x, rs.y - 9, 'U0B · RESET · 2.93 V'));
  bus([{ x: key.x + ks + 10, y: key.y + ks * 0.2 }, { x: key.x + ks + 10, y: key.y + ks * 0.8 }], [{ x: rr.x - 7, y: rr.y + rr.h * 0.33 }, { x: rr.x - 7, y: rr.y + rr.h * 0.55 }], true, 'sw0', 6);
  bus([{ x: rs.x + rs.w, y: rs.y + 9 }], [{ x: rr.x + rr.w / 2, y: rr.y + rr.h + 7 }], true, 'rom0');
  // the matrix of lights, spelling what the probe is on and what is typed
  // on a wide window the matrix stands beside the key and its ROM, the timing under all three
  const lx = wide ? rr.x + rr.w + 110 * k : hw.x;
  const L = take(wide ? { x: lx, y: key.y + 10, w: hw.x + hw.w - lx, h: 84 } : { x: hw.x, y: xt.y + xt.h + 64 * k, w: hw.w, h: 84 }, 24);
  P.top.push(\`<g class="vb-part" data-part="led">\${box(L, 'vb-body', 3)}<g class="vb-leds"></g></g>\`, T(L.x, L.y - 9, fitWords(\`D1 · MATRIX 7 × \${Math.floor((L.w - 16) / 8)} · WHAT THE PROBE IS ON, AND WHAT IS TYPED\`, L.w, 'vt'), 'vt'));
  part({ id: 'led', ref: 'D1', name: 'MATRIX', note: 'It spells what the probe is on, and what is typed', r: L });
  let bottom = Math.max(L.y + L.h, xt.y + xt.h) + 30;
  // the cover, in time
  const tr: R = { x: hw.x, y: bottom + 50, w: hw.w, h: 7 * (wide ? 38 : 34) * k };
  const words = say();
  let t = 30;
  const reelBus = cuts.map((c) => { const a = t, b = t + (c.dur / reelSecs()) * 62; t = b; return [a, b, cutName(c)] as [number, number, string]; });
  P.top.push(timing(tr, [
    { name: 'CLK', sub: 'Y0 · 1 HZ, SHOWN FAST', clock: 2.5 },
    { name: 'PWR_OK', on: [[4, 100]] },
    { name: 'RST#', on: [[9, 100]] },
    { name: 'BOOT', sub: 'U0 READ', on: [[11, 19]], marks: [[11, 'ROM']] },
    { name: 'COVER', sub: 'THE SENTENCE', on: [[19, 100]], marks: [[19, plain(words).slice(0, Math.floor(tr.w / 8))]] },
    { name: 'REEL', sub: \`\${cuts.length} CUTS · \${reelSecs()} S\`, bus: reelBus },
    { name: 'WORK', sub: \`\${WORK_ROWS.length} ROWS\`, on: [[92, 100]] },
  ], 0, 100, Array.from({ length: narrow ? 6 : 11 }, (_, i) => [i * (narrow ? 20 : 10), \`\${i * (narrow ? 20 : 10)} MS\`] as [number, string])));
  take(tr, 20);
  part({ id: 'clk', ref: 'LA1', name: 'THE COVER, IN TIME', note: 'The sentence first, then the reel', r: tr });
  bottom = Math.max(bottom, tr.y + tr.h + 34);
  // the sentence as it is stored, and the log of the boot
  const hx = hw.x;
  P.top.push(T(hx, bottom, 'U0 · 0x0000 · THE COVER, AS STORED', 'vt'));
  if (!narrow) P.top.push(hexdump(hx, bottom + 18, words, 0));
  const lines = Math.ceil(new TextEncoder().encode(words).length / 16);
  let ly = bottom + (narrow ? 18 : 24 + lines * 12);
  const log = [
    \`[0.000] BDP BOOT · REV \${rev()} · \${today()}\`,
    \`[0.004] U1 \${plain(story.name)} · \${plain(story.role)}\`,
    \`[0.011] COVER "\${plain(words.split(/(?<=[.!?])\\s+/)[0])}"\`,
    \`[0.019] REEL \${cuts.length} CUTS · \${reelSecs()} S · \${(reelData as unknown as { fps: number }).fps} FPS\`,
    \`[0.023] WORK \${WORK_ROWS.length} ROWS · \${work.pieces.length} PIECES · \${experiments.length} STUDIES\`,
    \`[0.027] ARTICLES \${articles.list.length} · \${articles.list.at(-1)!.date.slice(0, 4)} TO \${articles.list[0].date.slice(0, 4)} · EACH READ ON ITS PAGE HERE\`,
    \`[0.028] HOME · ENDS ON \${(story.close?.ways ?? []).map((w) => w.k.toUpperCase()).join(' · ')}\`,
    \`[0.029] \${contact.title.toUpperCase()} · OPEN TO \${contact.open.map((x) => x.t.toUpperCase()).join(' · ')}\`,
    \`[0.030] RÉSUMÉ \${resume.note.toUpperCase()} · TOOLS \${kit.map((g) => \`\${g.k.toUpperCase()} \${g.list.length}\`).join(' · ')}\`,
    \`[0.031] CASES \${Object.keys(cases).length} · ASK READY · SEALED\`,
    \`[0.040] VERSO · THE SHEET TURNED\`,
  ];
  // each line of the log within its column (half the board on a desk), its last parts dropped, never a word cut
  const logW = (wide ? hw.w * 0.5 : hw.w) - 8;
  for (const l of log) { P.top.push(T(hx, ly, narrow ? l.slice(0, 52) : fitWords(l, logW, 'vm'), 'vm vb-pre')); ly += 12; }
  take({ x: hx, y: bottom - 12, w: wide ? hw.w * 0.5 : hw.w, h: ly - bottom + 12 }, 10);
  const lr = take(wide ? { x: hw.x + hw.w * 0.54, y: bottom - 14, w: hw.w * 0.46, h: Math.max(176, ly - bottom + 14) } : { x: hx, y: ly + 26, w: hw.w, h: 150 }, 12);
  P.top.push(listing(lr, 'main.ts', 'function renderHome'));
  bottom = lr.y + lr.h;
  // the sheets: the drawing's own title, and the map of the panel
  const mapRows = CHAPTERS.map(([cid, nm, ln], i) => ({ cells: [addrOf(i), \`\${String(i).padStart(2, '0')} \${nm}\`, ln], ch: cid }));
  const bits: Array<[string, number]> = [['CH', 4], ['BOARD', 4], ['PART', 8]];
  if (wide) {
    const a: R = { x: sz.x + 4, y: sz.y - 40 * k, w: Math.min(sz.w - 4, 470 * k), h: 520 * k };
    sheet(a, 't', -0.012, { kind: 'title', no: 'BDP-0000', t: 'Verso', jp: '裏面図', d: 'The back of the site, drawn as hardware. Scroll it down: every chapter of the site is a board.', calls: [['sw0', 'The key that turned it'], ['rom0', 'Where the cover is stored'], ['clk', 'The cover, in time']], sheet: '1 OF 2' });
    sheet({ x: sz.x + sz.w * 0.1, y: a.y + 520 * k, w: sz.w * 0.9, h: 330 * k }, 'l', 0.016, { kind: 'map', t: 'Memory map', jp: '記憶配置', bits, head: ['Addr', 'Chapter', 'Holds'], rows: mapRows });
    sheet({ x: sz.x + sz.w * 0.5, y: a.y + 430 * k, w: 200 * k, h: 110 }, 'l', -0.07, { kind: 'tag', code: \`QC \${rev()}\`, jp: '検査済', line: \`\${today()} · Passed\`, back: ['THREE INKS ......... OK', 'ONE WEIGHT ......... OK', 'NOTHING CROPPED .... OK', 'MOTION IS THE WORK . OK', 'NOTHING NEEDED HERE  OK'] });
  } else {
    const a: R = { x: sz.x + 4, y: bottom - 60, w: sz.w * 0.94, h: 380 };
    sheet(a, 't', -0.01, { kind: 'title', no: 'BDP-0000', t: 'Verso', jp: '裏面図', d: 'The back of the site, drawn as hardware. Scroll it down.', calls: [['sw0', 'The key'], ['rom0', 'The cover, stored'], ['led', 'The matrix']], sheet: '1 OF 2' });
    sheet({ x: sz.x + sz.w * 0.06, y: a.y + 350, w: sz.w * 0.92, h: 320 }, 'l', 0.014, { kind: 'map', t: 'Memory map', jp: '記憶配置', bits, head: ['Addr', 'Chapter', 'Holds'], rows: mapRows });
  }
  return bottom;
}

// ── 01 CORE ──────────────────────────────────────────────────────────────────
function core(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  const S = wide ? Math.min(hw.w * 0.5, 600 * k) : hw.w * 0.78;
  const F = S * 1.16;
  const fr = take({ x: hw.x + (wide ? 70 * k : (hw.w - F) / 2), y: hw.y + 40 * k, w: F, h: F }, 30);
  const c = { x: fr.x + F / 2, y: fr.y + F / 2 };
  // the pipes leave the fin stack and come back into it, two to a side
  for (let i = 0; i < 4; i++) {
    const yy = fr.y + F * (0.2 + i * 0.2), left = i % 2 === 0, ex = left ? fr.x : fr.x + F, o = left ? -1 : 1, d = 34 * k;
    SOL({ k: 'pipe', r: 5 * k, z: 14 * k, pts: [{ x: ex - o * 20, y: yy }, { x: ex + o * d * 0.6, y: yy }, { x: ex + o * d * 1.15, y: yy + d * 0.18 }, { x: ex + o * d * 1.3, y: yy + d * 0.7 }, { x: ex + o * d * 1.3, y: yy + F * 0.1 - d * 0.7 }, { x: ex + o * d * 1.15, y: yy + F * 0.1 - d * 0.18 }, { x: ex + o * d * 0.6, y: yy + F * 0.1 }, { x: ex - o * 20, y: yy + F * 0.1 }] });
    if (!P.solid) P.top.push(pipe(\`M\${n1(ex - o * 20)} \${n1(yy)}H\${n1(ex + o * d * 0.6)}Q\${n1(ex + o * d * 1.3)} \${n1(yy)} \${n1(ex + o * d * 1.3)} \${n1(yy + d * 0.7)}V\${n1(yy + F * 0.1 - d * 0.7)}Q\${n1(ex + o * d * 1.3)} \${n1(yy + F * 0.1)} \${n1(ex + o * d * 0.6)} \${n1(yy + F * 0.1)}H\${n1(ex - o * 20)}\`, 10 * k));
  }
  const nf = Math.floor(F / ((P.solid ? 8 : 5) * k));
  P.top.push(fins(fr, nf, 'x', 46 * k), T(fr.x, fr.y - 12, \`HS1 · FIN STACK · \${nf} FINS · 4 HEAT PIPES · Ø8\`, 'vt'));
  P.top.push(\`<g class="vb-part" data-part="fan1">\${fan(c, S, 'fan1', { z: 46 * k })}</g>\`);
  part({ id: 'fan1', ref: 'FAN1', name: 'THE COOLER', note: 'Its fan turns as fast as the panel is scrolled', r: { x: c.x - S / 2, y: c.y - S / 2, w: S, h: S } });
  P.top.push(dim(fr.x, fr.y, fr.x + F, fr.y, -30 * k), dim(fr.x, fr.y, fr.x, fr.y + F, -(wide ? 48 : 22) * k));
  P.top.push(T(fr.x, fr.y + F + 30 * k, 'FAN1 · PWM', 'vt'));
  P.top.push(caution(fr.x + F - 150, fr.y + F + 32 * k, '高温注意', 'HOT SURFACE'));
  if (P.solid) {
    // the fan's own cable: out of its frame's foot, down past the fins, into the header under the stack
    const at = { x: fr.x + F * 0.3, y: fr.y + F + 40 }, d = { x: 0, y: -1 }, f = (s: number, u: number): Pt => ({ x: at.x + d.x * s - d.y * u, y: at.y + d.y * s + d.x * u });
    P.top.push(header(f, 'CPU_FAN'));
    take({ x: at.x - 10, y: at.y - 16, w: 70, h: 18 });
    P.cables.push({ a: { x: at.x, y: c.y + S / 2 }, da: { x: 0, y: 1 }, za: 46 * k + S * 0.05, up: 46 * k + S * 0.05, b: at, db: d, of: ['fan1', 'fan1'], id: 'core-cpuf', plug: 'b', feeds: 'fan:fan1' });
    ctl({ id: 'core-cpuf', kind: 'plug', r: { x: at.x - 12, y: at.y - 24, w: 24, h: 24 }, label: 'CPU_FAN · its lead: pull it out', act: 'plug' });
  }
  let bottom = fr.y + F + 50 * k;
  const ex: R = wide ? { x: fr.x + F + 90 * k, y: hw.y + 10, w: hw.x + hw.w - (fr.x + F + 90 * k), h: F + 40 * k } : { x: hw.x, y: bottom + 30, w: hw.w, h: 470 };
  take(ex, 6);
  P.top.push(T(ex.x, ex.y - 2, fitWords('EXPLODED · THE COOLER ON U1, TAKEN APART ALONG ITS AXIS', ex.w - 50, 'vt'), 'vt'));
  P.top.push(exploded({ x: ex.x, y: ex.y + 18, w: ex.w, h: ex.h - 22 }, [
    ['FAN', 'NINE BLADES · TURNS WITH THE SCROLL'], ['HEAT PIPES', '4 × Ø8 · COPPER, SINTERED WICK'], ['FIN STACK', 'ALUMINIUM · 0.4 MM FINS'],
    ['BASE', 'COPPER · NICKEL'], ['TIM', 'PASTE · 0.1 MM'], ['U1 · BDP', \`\${plain(story.name)} · 2005–2026\`], ['SOCKET', 'LGA · 1 OF 1'], ['PCB', 'CORE · 6 LAYERS'],
  ]));
  bottom = Math.max(bottom, ex.y + ex.h + 50 * k);
  // the processor, its lid marked, and its die laid out from his own facts
  const Pk = wide ? Math.min(300 * k, hw.w * 0.3) : hw.w * 0.47;
  const cp = take({ x: hw.x, y: bottom + 20, w: Pk, h: Pk }, 24);
  const lid = { x: cp.x + Pk * 0.1, y: cp.y + Pk * 0.1, w: Pk * 0.8, h: Pk * 0.8 };
  let caps = '';
  for (let i = 0; i < 12; i++) caps += \`<rect class="vb-small" x="\${n1(cp.x + 6 + (i * (Pk - 16)) / 11)}" y="\${n1(cp.y + Pk - 12)}" width="5" height="3"/>\`;
  P.top.push(\`<g class="vb-part" data-part="cpu">\${box(cp, 'vb-body', 4)}\${caps}\${box(lid, 'vb-die', 12)}<path class="vb-balls" d="M\${n1(cp.x + 6)} \${n1(cp.y + 6)}l10 0l-10 10z"/>\` +
    T(lid.x + lid.w / 2, lid.y + lid.h * 0.42, 'BDP', 'vb-big', 'middle') + T(lid.x + lid.w / 2, lid.y + lid.h * 0.58, plain(story.name), 'vt', 'middle') +
    T(lid.x + lid.w / 2, lid.y + lid.h * 0.66, fitWords(plain(story.role), lid.w - 10), 'vm', 'middle') + T(lid.x + lid.w / 2, lid.y + lid.h * 0.73, fitWords(\`\${plain(story.place)} · 2005–2026\`, lid.w - 10), 'vm', 'middle') +
    T(lid.x + lid.w / 2, lid.y + lid.h * 0.86, fitWords('BATCH X0521 · REV 0.21', lid.w - 10, 'vt'), 'vt', 'middle') + '</g>', T(cp.x, cp.y - 9, 'U1 · THE PROCESSOR · LGA', 'vt'));
  part({ id: 'cpu', ref: 'U1', name: plain(story.name), note: story.role, r: cp, act: { k: 'stop', id: 'about' } });
  SOL({ k: 'chip', r: cp, h: 3, legs: 0, n: 0, marks: [], id: 'cpu' });
  SOL({ k: 'ihs', r: lid, z: 3, h: 5, id: 'cpu', marks: ['BDP', plain(story.name), clipC(plain(story.role), 34), \`\${plain(story.place)} · 2005–2026\`] });
  if (P.solid && wide) {
    SOL({ k: 'socket', r: cp, lid, id: 'cpu' });
    ctl({ id: 'socket-cpu', kind: 'socket', r: { x: cp.x + Pk + 6, y: cp.y - 30, w: 28, h: Pk + 34 }, label: 'The lever: open the socket', act: 'socket' });
  }
  const D = Pk;
  const dr = take({ x: cp.x + Pk + (wide ? 50 : 14) * k, y: cp.y, w: D, h: D }, 24);
  // the cover's first sentence in its three parts (his, 2026-11-27: "I'm a multidisciplinary creative being, designing
  // product, for people."): the die's cores, and the pins of its sheet
  const parts3 = say().split(/(?<=[.!?])\\s+/)[0].replace(/^I(?:['’]m| am) an?\\s+|^I design\\s+/i, '').replace(/[.!?]$/, '').split(/,\\s*|\\s+and\\s+/).map(plain).filter(Boolean).slice(0, 3);
  const g = 4, cwd = (D - 20 - 2 * g) / 3;
  let tex = '', pads = '';
  for (let i = 0; i < 3; i++) { const bx = dr.x + 10 + i * (cwd + g), by = dr.y + 10; for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) tex += \`M\${n1(bx + 6 + a * ((cwd - 12) / 6))} \${n1(by + D * 0.12 + b * D * 0.045)}h\${n1((cwd - 12) / 6 - 2)}\`; }
  for (let i = 0; i < 9; i++) tex += \`M\${n1(dr.x + 14)} \${n1(dr.y + D * 0.47 + i * D * 0.022)}H\${n1(dr.x + D - 14)}\`;
  for (let i = 0; i < 30; i++) { const tt = (i / 30) * 4; const side = Math.floor(tt), f = tt % 1; const px = side === 0 ? dr.x + f * D : side === 1 ? dr.x + D - 4 : side === 2 ? dr.x + D - f * D : dr.x; const py = side === 0 ? dr.y : side === 1 ? dr.y + f * D : side === 2 ? dr.y + D - 4 : dr.y + D - f * D; pads += \`M\${n1(px)} \${n1(py)}h4v4h-4z\`; }
  const facts3 = story.facts;
  P.top.push(\`<g class="vb-part" data-part="die">\${box(dr, 'vb-body', 2)}\${path(pads, 'vb-balls')}\` +
    parts3.map((p, i) => box({ x: dr.x + 10 + i * (cwd + g), y: dr.y + 10, w: cwd, h: D * 0.36 }, 'vb-die') + T(dr.x + 14 + i * (cwd + g), dr.y + 22, \`CORE \${i}\`, 'vm') + T(dr.x + 14 + i * (cwd + g), dr.y + D * 0.36 + 4, clipC(p, Math.floor(cwd / 5.4)), 'vm')).join('') +
    box({ x: dr.x + 10, y: dr.y + D * 0.42, w: D - 20, h: D * 0.24 }, 'vb-die') + T(dr.x + 14, dr.y + D * 0.42 + 11, clipC(\`L3 · \${facts3[0]?.n ?? ''} \${plain(facts3[0]?.k ?? '')}\`, Math.floor(D / 5.4)), 'vm') +
    box({ x: dr.x + 10, y: dr.y + D * 0.7, w: (D - 24) / 2, h: D * 0.2 }, 'vb-die') + T(dr.x + 14, dr.y + D * 0.7 + 11, \`IMC · \${facts3[1]?.n ?? ''}\`, 'vm') + T(dr.x + 14, dr.y + D * 0.7 + 23, clipC(plain(facts3[1]?.k ?? ''), Math.floor(D / 11)), 'vm') +
    box({ x: dr.x + 14 + (D - 24) / 2, y: dr.y + D * 0.7, w: (D - 24) / 2, h: D * 0.2 }, 'vb-die') + T(dr.x + 18 + (D - 24) / 2, dr.y + D * 0.7 + 11, \`PHY · \${facts3[2]?.n ?? ''}\`, 'vm') + T(dr.x + 18 + (D - 24) / 2, dr.y + D * 0.7 + 23, clipC(plain(facts3[2]?.k ?? ''), Math.floor(D / 11)), 'vm') +
    path(tex, 'vb-thinner') + T(dr.x + 10, dr.y + D - 6, \`NPU · \${plain(story.role.split(',').pop() ?? '').trim()}\`, 'vm') + \`</g>\`, T(dr.x, dr.y - 9, 'U1 · DIE · FLOOR PLAN', 'vt'));
  part({ id: 'die', ref: 'U1 DIE', name: 'THREE CORES', note: \`\${parts3.join(', ').toLowerCase()}\`, r: dr });
  bottom = Math.max(bottom, cp.y + Pk + 30);
  // the regulators, eight phases, and their controller; the tachometer of the fan
  const vx = wide ? dr.x + D + 70 * k : hw.x, vy = wide ? cp.y : bottom + 40, vw = wide ? hw.x + hw.w - vx : hw.w;
  const ph = narrow ? 4 : 8, pw = vw / ph;
  for (let i = 0; i < ph; i++) {
    const x = vx + i * pw;
    P.top.push(inductor({ x: x + 4, y: vy + 10, w: Math.min(46 * k, pw - 10), h: Math.min(46 * k, pw - 10) }, textW(\`L\${i + 1} · PH\${i + 1}\`) < pw - 10 ? \`L\${i + 1} · PH\${i + 1}\` : \`PH\${i + 1}\`));
    for (const mx of [x + 4, x + 30 * k]) SOL({ k: 'box', r: { x: mx, y: vy + 70 * k, w: 22 * k, h: 16 * k }, h: 3.5, round: 1 });
    P.top.push(box({ x: x + 4, y: vy + 70 * k, w: 22 * k, h: 16 * k }, 'vb-small', 1) + box({ x: x + 30 * k, y: vy + 70 * k, w: 22 * k, h: 16 * k }, 'vb-small', 1) + T(x + 4, vy + 98 * k, textW(\`Q\${i * 2 + 1}·Q\${i * 2 + 2}\`) < pw - 8 ? \`Q\${i * 2 + 1}·Q\${i * 2 + 2}\` : \`Q\${i * 2 + 1}\`));
  }
  take({ x: vx, y: vy, w: vw, h: 104 * k }, 10);
  const vrm = take({ x: vx + vw * 0.18, y: vy + 150 * k, w: 120 * k, h: 120 * k }, 50);
  P.top.push(qfp(vrm, 'U2 · VRM', '8 PHASES', ['PWM1', 'PWM2', 'PWM3', 'PWM4', 'PWM5', 'PWM6', 'PWM7', 'PWM8', 'VID0', 'VID1', 'VID2', 'EN', 'PG', 'VCC', 'GND', 'TSENSE'], { sides: 4 }));
  for (let i = 0; i < ph; i++) P.trace.push(\`<path class="vb-trace" d="\${route({ x: vrm.x + (vrm.w * (i + 1)) / 5, y: vrm.y - 7 }, { x: vx + i * pw + 15, y: vy + 86 * k }, false, i * 3)}"/>\`);
  // beside the regulator where the board has room for it, under it where it has not (never past the board's edge)
  const sx0 = vrm.x + vrm.w + 110 * k, side = wide && hw.x + hw.w - sx0 >= 200;
  const sc = take({ x: side ? sx0 : hw.x, y: side ? vrm.y - 10 : vrm.y + vrm.h + 70, w: side ? Math.min(hw.x + hw.w - sx0, Math.max(200, vx + vw - sx0)) : hw.w - (wide && P.solid ? 230 * k : 0), h: 120 * k }, 20);
  // beside it, the links the host's memory and storage come in on, up the duct from their boards
  if (!side && wide && P.solid) hostLinks(sc.x + sc.w + 46 * k, sc.y + 26, narrow);
  const grid = Array.from({ length: 5 }, (_, i) => \`M\${n1(sc.x)} \${n1(sc.y + (sc.h * (i + 1)) / 6)}h\${n1(sc.w)}\`).join('') + Array.from({ length: 9 }, (_, i) => \`M\${n1(sc.x + (sc.w * (i + 1)) / 10)} \${n1(sc.y)}v\${n1(sc.h)}\`).join('');
  P.top.push(\`<g class="vb-part" data-part="scope">\${box(sc, 'vb-body', 3)}\${path(grid, 'vb-scope-grid')}<polyline class="vb-wave" points=""/></g>\`, T(sc.x, sc.y - 9, fitWords('SC1 · TACH · FAN1 · THE SCROLL’S SPEED', sc.w, 'vt'), 'vt'));
  part({ id: 'scope', ref: 'SC1', name: 'TACHOMETER', note: 'The fan’s speed, which is the scroll’s', r: sc });
  // what moves is a screen: the trace on a graphic LCD in its frame (verso.ts draws it)
  SOL({ k: 'screen', r: sc, glass: { x: sc.x + 10, y: sc.y + 12, w: sc.w - 20, h: sc.h - 24 }, id: 'scope-lcd' });
  bottom = Math.max(bottom, sc.y + sc.h + 40, vrm.y + vrm.h + 50);
  const lr = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 160 : 200 }, 12);
  P.top.push(listing(lr, 'content.ts', 'export const story'));
  bottom = lr.y + lr.h;
  const apps = parts3.map((a) => a.charAt(0) + a.slice(1).toLowerCase());
  const data: SheetKind = {
    kind: 'data', band: 'BDP · U1', pn: 'U1 BDP-2005', sub: story.role, jp: '仕様書', calls: [['cpu', 'The kernel is Braz'], ['fan1', 'Its cooler, drawn whole'], ['die', 'Three cores, as the cover says']],
    features: [...story.facts.map((f) => \`\${f.n} \${f.k.toLowerCase()}\`), 'Since 2005', story.place], apps: apps.map((a) => a.replace(/^Ai /, 'AI ')),
    pins: [...apps.map((a, i): [string, string, string, string] => [String(i + 1), plain(a.split(' ').pop() ?? a), 'I/O', a.replace(/^Ai /, 'AI ')]), ['4', 'VCC', 'PWR', 'Since 2005'], ['5', 'GND', 'PWR', story.place]],
  };
  if (wide) {
    const a: R = { x: sz.x, y: sz.y + 20 * k, w: Math.min(sz.w, 460 * k), h: 600 * k };
    sheet(a, 't', 0.01, data);
    sheet({ x: sz.x + sz.w * 0.42, y: a.y + 590 * k, w: 240 * k, h: 170 }, 'r', -0.03, { kind: 'card', k: 'Since', n: '2005', unit: '', line: 'An advertising agency and a newspaper, while studying design in Brazil.', jp: '開始' });
  } else {
    const a: R = { x: sz.x + 6, y: bottom - 40, w: sz.w * 0.92, h: 560 };
    sheet(a, 'r', 0.01, data);
  }
  return bottom;
}

// ── 02 PATH ──────────────────────────────────────────────────────────────────
function pathCh(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  const stops = [...(story.route?.stops ?? [])].sort((a, b) => a.from - b.from);
  let y = hw.y + 20;
  if (!narrow) {
    // the places as a chain of registers, each holding its years, the bus running through them
    const n = stops.length, gap = 26 * k, cw = (hw.w - (n - 1) * gap) / n, ch = 70 * k;
    stops.forEach((s, i) => {
      const r = take({ x: hw.x + i * (cw + gap), y: y + 30, w: cw, h: ch }, 26);
      P.top.push(qfp(r, clipC(plain(s.name), Math.floor(cw / 7.5)), \`\${s.from}–\${s.now ? 'NOW' : s.to}\`, ['D', 'CLK', 'EN', 'Q', 'Q#', 'RST'], { sides: 2, label: false, id: \`p-\${s.id}\` }));
      P.top.push(T(r.x, r.y - 10, \`U\${30 + i} · \${clipC(plain(s.role), Math.floor(cw / 5.4))}\`, 'vm'));
      part({ id: \`p-\${s.id}\`, ref: \`U\${30 + i}\`, name: plain(s.name), note: \`\${s.role} · \${s.from}–\${s.now ? 'now' : s.to}\`, r, act: { k: 'stop', id: 'experience' } });
      if (i < n - 1) bus([0, 1, 2].map((j) => ({ x: r.x + r.w + 7, y: r.y + r.h * (0.3 + j * 0.2) })), [0, 1, 2].map((j) => ({ x: r.x + r.w + gap - 7, y: r.y + r.h * (0.3 + j * 0.2) })), true, \`p-\${s.id}\`);
    });
    y += ch + 100 * k;
  }
  // the logic analyser: a lane to a place, high while the work was done there
  const lanes: Lane[] = [{ name: 'YEAR', sub: 'CLOCK, ONE TICK A YEAR', clock: 1 }, ...stops.map((s) => ({ name: s.name, sub: s.role, on: [[s.from, s.now ? 2027 : s.to]] as Array<[number, number]>, marks: [[s.from, String(s.from)]] as Array<[number, string]> })),
    { name: 'PLACE', sub: 'DECODED', bus: stops.map((s) => [s.from, s.now ? 2027 : s.to, s.name] as [number, number, string]) }];
  const la = take({ x: hw.x, y: y + 20, w: hw.w, h: lanes.length * (narrow ? 34 : 40 * k) }, 20);
  P.top.push(T(la.x, la.y - 22, 'LA2 · LOGIC ANALYSER · 2005 → NOW · A LANE TO A PLACE', 'vt'));
  P.top.push(timing(la, lanes, 2005, 2027, Array.from({ length: 12 }, (_, i) => [2005 + i * 2, \`’\${String((5 + i * 2) % 100).padStart(2, '0')}\`] as [number, string])));
  part({ id: 'la2', ref: 'LA2', name: 'THE PATH', note: 'Where the work was done, from 2005 to now', r: la, act: { k: 'stop', id: 'experience' } });
  let bottom = la.y + la.h + 50;
  const lr = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 150 : 170 }, 12);
  P.top.push(listing(lr, 'content.ts', 'stops: ['));
  bottom = lr.y + lr.h;
  const rows = story.chapters.map((c) => ({ cells: [c.when.replace(/^From /, ''), c.title, c.role] }));
  const first = stops[0], last = stops[stops.length - 1];
  const calls: Array<[string, string]> = [[\`p-\${first?.id}\`, \`\${first?.from}, \${first?.name}\`], [\`p-\${last?.id}\`, \`Now, \${last?.name}\`], ['la2', 'A lane to a place']];
  if (wide) {
    sheet({ x: sz.x + sz.w - 128 * k, y: sz.y - 34 * k, w: 124 * k, h: 520 * k }, 't', 0.012, { kind: 'strip', jp: '経歴', en: 'Path', rows: stops.map((x) => [String(x.from), plain(x.name)] as [string, string]) });
    sheet({ x: sz.x, y: sz.y + 70 * k, w: sz.w - 150 * k, h: 360 * k }, 'l', -0.012, { kind: 'bom', t: 'Experience', jp: '職歴', head: ['When', 'Where', 'Role'], rows, calls });
  } else {
    sheet({ x: sz.x + sz.w * 0.04, y: bottom - 40, w: sz.w * 0.92, h: 340 }, 'l', -0.012, { kind: 'bom', t: 'Experience', jp: '職歴', head: ['When', 'Where', 'Role'], rows });
  }
  return bottom;
}

// ── 03 WORK ──────────────────────────────────────────────────────────────────
function workCh(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  // Work as memory: DDR5 registered modules to scale (133.35 × 31.25 mm), lying in right-angle sockets as a low server
  // holds them. A row is a DRAM chip; eight a module, four a side of the register, its ECC beside it. The modules fill
  // in order, so the last one has bare pads: room for the work to come (a module more once they are full)
  const rows = WORK_ROWS, per = 8, nm = Math.max(4, Math.ceil(rows.length / per));
  const mw = Math.min(hw.w - 90, 700), s = mw / 133.35, mh = 31.25 * s, zp = 3.4 * s, zt = zp + 1.27 * s;
  let y = hw.y + 20, idx = 0;
  const socks: Pt[] = [];
  for (let m = 0; m < nm; m++) {
    const mine = rows.slice(m * per, (m + 1) * per), mod: R = { x: hw.x + (hw.w - mw) / 2, y: y + 22 + 2 * s, w: mw, h: mh };
    const at = (x: number, yy: number, w: number, h: number): R => ({ x: mod.x + x * s, y: mod.y + yy * s, w: w * s, h: h * s });
    take({ x: mod.x - 9 * s, y, w: mw + 18 * s, h: mod.y + mh + 6 * s - y }, 6);
    const left = [0, 1, 2, 3].map((i) => at(7.5 + i * 11, 7, 9, 11)), right = [1, 2, 3, 4].map((i) => at(73 + i * 11, 7, 9, 11)), eccA = at(51.5, 7, 9, 11), eccB = at(73, 7, 9, 11), rcd = at(62.3, 7.8, 8.8, 9.4);
    const data = [...left, ...right], free: R[] = [], svg: string[] = [];
    data.forEach((r, j) => {
      const row = mine[j];
      if (!row) { free.push(r); svg.push(box(r, 'vb-keep', 1)); return; }
      idx++;
      const ref = \`R\${String(idx).padStart(2, '0')}\`, keys = row.map(([kk]) => kk), name = keys.map((kk) => plain(workName(kk).replace(/-/g, ' '))).join(' · ');
      svg.push(\`<g class="vb-part" data-part="w-\${idx}">\${box(r, 'vb-body', 1)}\${P.solid ? '' : T(r.x + 3, r.y + 12, ref, 'vm')}</g>\`);
      part({ id: \`w-\${idx}\`, ref, name, note: \`Row \${idx} of Work\`, r, act: actOf(keys[0]) });
      SOL({ k: 'chip', r, h: 1.2 * s, z: zt, legs: 0, n: 0, marks: [ref, clipC(name.split(' · ')[0], 8)], id: \`w-\${idx}\` });
      SOL({ k: 'engr', r: { x: r.x, y: r.y + r.h + 0.5 * s, w: r.w, h: 1.5 * s }, z: zt + 0.02, rows: [hex(0x3000 + idx * 0x40, 4)] });
    });
    // the register in the middle, its ECC either side; the power manager under it with its coils; the table of its rows
    // (SPD) and its two temperature sensors along the top
    SOL({ k: 'chip', r: rcd, h: 1.3 * s, z: zt, legs: 0, n: 0, marks: ['RCD', \`DIMM\${m + 1}\`], big: true });
    for (const [r, n] of [[eccA, 'A'], [eccB, 'B']] as Array<[R, string]>) SOL({ k: 'chip', r, h: 1.2 * s, z: zt, legs: 0, n: 0, marks: ['ECC', \`SUB \${n}\`] });
    SOL({ k: 'chip', r: at(64.2, 21.2, 5, 5), h: 0.9 * s, z: zt, legs: 4, n: 12, marks: ['PMIC'] });
    for (const [x, yy] of [[53.8, 21.6], [58.6, 21.6], [71.4, 21.6]]) SOL({ k: 'box', r: at(x, yy, 4, 4), h: 2.2 * s, z: zt, round: 0.5 * s, top: 'coil' });
    const spd = at(65.3, 3.2, 3.4, 2.8);
    SOL({ k: 'chip', r: spd, h: 0.8 * s, z: zt, legs: 2, n: 8, marks: ['SPD'], id: m === 0 ? 'spd' : undefined });
    for (const x of [52.5, 79]) SOL({ k: 'chip', r: at(x, 3.6, 2.2, 2), h: 0.6 * s, z: zt, legs: 0, n: 0, marks: [] });
    if (m === 0) part({ id: 'spd', ref: 'U40', name: 'THE TABLE OF ITS ROWS', note: \`\${rows.length} rows, \${experiments.length} studies, \${work.pieces.length} pieces\`, r: spd, act: { k: 'work' } });
    const r0 = m * per + 1, r1 = Math.min(rows.length, (m + 1) * per);
    SOL({ k: 'rdimm', r: mod, s, z: zp, pos: [...data, eccA, eccB], free, lab: at(8, 2.9, 40, 3.4), label: ['WORK · 32 GB · DDR5-6400 · RDIMM', mine.length ? \`2RX4 · ROWS \${String(r0).padStart(2, '0')}–\${String(r1).padStart(2, '0')} · \${yyww}\` : \`2RX4 · EMPTY · \${yyww}\`], id: \`dimm\${m + 1}\` });
    P.top.push(\`<g class="vb-part" data-part="dimm\${m + 1}">\${box(mod, 'vb-body', 3)}</g>\`, ...svg, box({ x: mod.x - 6 * s, y: mod.y + mh - 3.4 * s, w: mw + 12 * s, h: 7.6 * s }, 'vb-body', 2));
    P.top.push(T(mod.x - 7 * s, y + 6, mine.length ? \`DIMM\${m + 1} · ROWS \${String(r0).padStart(2, '0')}–\${String(r1).padStart(2, '0')} · \${hex(0x3000 + r0 * 0x40, 4)} · DDR5-6400 RDIMM · RIGHT-ANGLE SOCKET\${free.length ? \` · \${free.length} PADS FREE\` : ''}\` : \`DIMM\${m + 1} · NO ROWS YET · \${per} PADS FREE\`, 'vt'));
    part({ id: \`dimm\${m + 1}\`, ref: \`DIMM\${m + 1}\`, name: 'WORK', note: mine.length ? \`Rows \${r0} to \${r1} of Work\` : 'Room for the work to come', r: mod, act: { k: 'work' } });
    socks.push({ x: mod.x - 6 * s, y: mod.y + mh + 0.4 * s });
    y = mod.y + mh + 10 * s + (narrow ? 30 : 34 * k);
  }
  // what the modules hang on: a CXL memory controller under its heat sink, a channel up to every socket along the
  // column's edge, and its link to the duct, up to the kernel: the host reaches its memory through it, as a rack's
  // memory expander is reached
  {
    const x0 = hw.x + (hw.w - mw) / 2, hs: R = { x: x0 + 20 * k, y: y + 26, w: 150 * k, h: 104 * k }, pkg: R = { x: hs.x + 12 * k, y: hs.y + 10 * k, w: hs.w - 24 * k, h: hs.h - 20 * k };
    take({ x: hs.x - 10, y: y, w: hw.w - (hs.x - hw.x) - 40, h: hs.h + 50 }, 4);
    P.top.push(box(pkg, 'vb-body', 2), box(hs, 'vb-keep', 2), T(hs.x, hs.y - 10, 'U50 · CXL 3.1 · TYPE 3 · MEMORY EXPANDER · 4 × DDR5', 'vt'));
    SOL({ k: 'chip', r: pkg, h: 2.6, legs: 0, n: 0, marks: [] });
    SOL({ k: 'fins', r: hs, n: 17, along: 'x', h: 22, z: 2.6 });
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) SOL({ k: 'screw', c: { x: hs.x + 6 + sx * (hs.w - 12), y: hs.y + 6 + sy * (hs.h - 12) }, s: 0.32, z: 5 });
    SOL({ k: 'decal', r: { x: hs.x + 8, y: hs.y + hs.h + 6, w: hs.w - 16, h: 9 }, z: 0.1, rows: ['BDP-CXL · 64 GT/S · ×16'] });
    // its four channels up the edge, two pairs a module, into each socket's end
    socks.forEach((sk, m) => {
      for (let q = 0; q < 2; q++) {
        const o = m * 2 + q, lx = hw.x - 12 + o * 3, ly = hs.y + 14 + o * 3;
        P.trace.push(\`<path class="vb-trace" data-of="dimm\${m + 1}" d="M\${n1(hs.x)} \${n1(ly)}H\${n1(lx)}V\${n1(sk.y - 4 + q * 3)}H\${n1(sk.x)}"/>\`);
      }
    });
    take({ x: hw.x - 14, y: socks[0].y - 10, w: 28, h: hs.y + 40 - socks[0].y }, 0);
    // its two MCIO sockets toward the duct, the traces to them; their twinax leads off the board
    const bd = P.board, xin = bd ? bd.x + bd.w - 6 - ductW(narrow) - 0.5 : hw.x + hw.w;
    [0, 1].forEach((j) => {
      const mc: R = { x: hs.x + hs.w + 90 * k, y: hs.y + 18 + j * 42 * k, w: 46 * k, h: 16 * k };
      P.top.push(box(mc, 'vb-body', 1.5));
      SOL({ k: 'box', r: mc, h: 8, round: 1.2, top: 'perf' });
      for (let q = 0; q < 6; q++) P.trace.push(\`<path class="vb-trace" d="M\${n1(hs.x + hs.w)} \${n1(mc.y + 3 + q * 2)}H\${n1(mc.x)}"/>\`);
      P.cables.push({ a: { x: mc.x + mc.w, y: mc.y + mc.h / 2 }, da: { x: 1, y: 0 }, b: { x: xin, y: mc.y + mc.h / 2 - 30 }, db: { x: -1, y: 0 }, of: ['cxl', 'cxl'], kind: 'ribbon', ea: 'idc', eb: 'none', za: 6, zb: 13, sc: 1.3, up: 18 + j * 4 });
    });
    P.top.push(T(hs.x + hs.w + 90 * k, hs.y + 18 + 84 * k + 4, 'J50 · J51 · MCIO 8I · CXL × 16', 'vm'), T(hs.x + hs.w + 90 * k, hs.y + 18 + 84 * k + 14, 'UP THE DUCT TO THE KERNEL', 'vm'));
    y = hs.y + hs.h + 40;
  }
  // the memory map, every row's address
  const cols = narrow ? 1 : 2, perCol = Math.ceil(rows.length / cols), cwid = hw.w / cols;
  P.top.push(T(hw.x, y + 6, \`MEMORY MAP · WORK · \${hex(0x3000, 4)}–\${hex(0x3fff, 4)}\`, 'vt'));
  rows.forEach((row, i) => {
    const c = Math.floor(i / perCol), r = i % perCol, x = hw.x + c * cwid, yy = y + 26 + r * 13;
    P.top.push(T(x, yy, \`\${hex(0x3000 + (i + 1) * 0x40, 4)}  R\${String(i + 1).padStart(2, '0')}  \${row.map(([kk, cc]) => \`\${kk}:\${cc}\`).join(' ')}\`.slice(0, Math.floor(cwid / 5.2)), 'vm vb-pre'));
  });
  take({ x: hw.x, y, w: hw.w, h: 30 + perCol * 13 }, 6);
  let bottom = y + 40 + perCol * 13;
  const lr = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 150 : 176 }, 12);
  P.top.push(listing(lr, 'main.ts', 'function layoutWork'));
  bottom = lr.y + lr.h + 50;
  const workRows = rows.slice(0, wide ? 14 : 8).map((row, i) => ({ cells: [hex(0x3000 + (i + 1) * 0x40, 4), \`R\${String(i + 1).padStart(2, '0')}\`, row.map(([kk]) => kk.replace(/^[sp]\\//, '')).join(' · ')], work: true }));
  const wbits: Array<[string, number]> = [['ROW', 5], ['COLS', 4], ['KIND', 3], ['SET', 4]];
  if (wide) {
    const a: R = { x: sz.x, y: sz.y + 20 * k, w: Math.min(sz.w, 450 * k), h: 470 * k };
    sheet(a, 't', 0.012, { kind: 'map', t: 'Work', jp: '作品', bits: wbits, head: ['Addr', 'Row', 'Holds'], rows: workRows, calls: [['dimm1', 'Modules lying in their sockets'], ['w-1', 'A row, a chip'], ['spd', 'The table of its rows']] });
    sheet({ x: sz.x + sz.w * 0.38, y: a.y + 470 * k, w: 240 * k, h: 170 }, 'l', -0.025, { kind: 'card', k: 'Rows', n: String(rows.length), unit: 'rows', line: \`\${work.pieces.length} pieces · \${experiments.length} studies. Press a row to open Work.\`, jp: '記憶' });
  } else {
    sheet({ x: sz.x + 6, y: bottom - 40, w: sz.w * 0.92, h: 380 }, 'r', 0.012, { kind: 'map', t: 'Work', jp: '作品', bits: wbits, head: ['Addr', 'Row', 'Holds'], rows: workRows });
  }
  return bottom;
}

// ── 04 CASES ─────────────────────────────────────────────────────────────────
/** A case's drive: an M.2 2280 NVMe to the cell's width, its socket at the left, its screw at the right; the case on its
 *  label, a partition for every part. */
function module(cell: R, f: Fact, i: number, k: number): void {
  const sc = cell.w / 89.5, r: R = { x: cell.x + 6 * sc, y: cell.y + 24, w: 80 * sc, h: 22 * sc };
  P.cur = f.id;
  const parts = f.secs.map((q) => plain(q)).filter((q) => q && !['VCC', 'GND', 'CLK', 'RST#', 'SDA', 'SCL', 'TX', 'RX'].includes(q));
  SOL({ k: 'ssd', r, s: sc, id: f.id, name: plain(f.name), year: f.year, parts: parts.length ? parts : ['CASE'], ctrl: [\`BDP-NV\${String(i + 1).padStart(2, '0')}\`, f.year], sn: \`SN BDP-\${f.ref}-\${f.year}-\${String(f.pins).padStart(2, '0')}\` });
  P.cur = undefined;
  const sock: R = { x: r.x - 5.5 * sc, y: r.y - sc, w: 6.6 * sc, h: r.h + 2 * sc };
  P.top.push(\`<g class="vb-part vb-mod" data-part="\${esc(f.id)}">\${box(r, 'vb-body', 2)}\${box(sock, 'vb-body', 1)}\${P.solid ? '' : T(r.x + r.w * 0.42, r.y + r.h * 0.4, plain(f.name), 'vt')}</g>\`);
  P.top.push(T(cell.x, cell.y + 10, clipC(\`M2_\${String(i + 1).padStart(2, '0')} · \${f.ref} · \${plain(f.name)} · \${f.pins} PARTS · \${f.year}\`, Math.floor(cell.w / 5.4)), 'vm'));
  part({ id: f.id, ref: f.ref, name: plain(f.name), note: \`\${f.pins} parts · \${f.year}\`, r, act: { k: 'case', id: f.id } });
}
/** What the drives hang on: a PCIe switch under its heat sink, its lanes to every drive in the board's inner layers,
 *  its two uplinks to the duct, up to the kernel. */
function storageSwitch(cell: R, n: number, k: number): void {
  const hs: R = { x: cell.x + 10, y: cell.y + 26, w: 130 * k, h: 96 * k }, pkg: R = { x: hs.x + 10 * k, y: hs.y + 9 * k, w: hs.w - 20 * k, h: hs.h - 18 * k };
  take({ x: cell.x, y: cell.y, w: cell.w, h: hs.h + 46 }, 2);
  P.top.push(box(pkg, 'vb-body', 2), box(hs, 'vb-keep', 2), T(cell.x, cell.y + 10, \`U90 · PCIE 7.0 SWITCH · \${n * 4 + 16} LANES · \${n} DRIVES × 4 + 16 UP\`, 'vm'));
  SOL({ k: 'chip', r: pkg, h: 2.6, legs: 0, n: 0, marks: [] });
  SOL({ k: 'fins', r: hs, n: 15, along: 'x', h: 22, z: 2.6 });
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) SOL({ k: 'screw', c: { x: hs.x + 6 + sx * (hs.w - 12), y: hs.y + 6 + sy * (hs.h - 12) }, s: 0.32, z: 5 });
  SOL({ k: 'decal', r: { x: hs.x + 6, y: hs.y + hs.h + 5, w: hs.w - 12, h: 9 }, z: 0.1, rows: ['BDP-SW · LANES IN THE INNER LAYERS'] });
  const bd = P.board, xin = bd ? bd.x + bd.w - 6 - ductW(false) - 0.5 : cell.x + cell.w;
  [0, 1].forEach((j) => {
    const mc: R = { x: hs.x + hs.w + 40 * k, y: hs.y + 14 + j * 40 * k, w: 46 * k, h: 16 * k };
    P.top.push(box(mc, 'vb-body', 1.5));
    SOL({ k: 'box', r: mc, h: 8, round: 1.2, top: 'perf' });
    for (let q = 0; q < 6; q++) P.trace.push(\`<path class="vb-trace" d="M\${n1(hs.x + hs.w)} \${n1(mc.y + 3 + q * 2)}H\${n1(mc.x)}"/>\`);
    P.cables.push({ a: { x: mc.x + mc.w, y: mc.y + mc.h / 2 }, da: { x: 1, y: 0 }, b: { x: xin, y: mc.y + mc.h / 2 - 24 }, db: { x: -1, y: 0 }, of: ['nvsw', 'nvsw'], kind: 'ribbon', ea: 'idc', eb: 'none', za: 6, zb: 13, sc: 1.3, up: 18 + j * 4 });
  });
  P.top.push(T(hs.x + hs.w + 40 * k, hs.y + 14 + 80 * k + 4, 'J90 · J91 · MCIO 8I', 'vm'), T(hs.x + hs.w + 40 * k, hs.y + 14 + 80 * k + 14, 'UP THE DUCT TO THE KERNEL', 'vm'));
}
function casesCh(A: R, sz: R, k: number, wide: boolean, narrow: boolean, fs: Fact[]): number {
  // the cases as storage: an NVMe drive each, in rows; the switch they hang on in the first free cell after them
  const cols = wide ? 3 : narrow ? 1 : 2, gap = 34 * k, mw = (A.w - (cols - 1) * gap) / cols, mh = (22 * mw) / 89.5 + 24, rgap = 30 * k;
  const y0 = A.y + (wide ? 40 * k : 20), cellOf = (i: number): R => ({ x: A.x + (i % cols) * (mw + gap), y: y0 + Math.floor(i / cols) * (mh + rgap), w: mw, h: mh });
  fs.forEach((f, i) => { const c = take(cellOf(i), 8); module(c, f, i, k); });
  const sw = cellOf(fs.length);
  storageSwitch({ ...sw, h: Math.max(sw.h, 150 * k) }, fs.length, k);
  let bottom = Math.max(sw.y + Math.max(sw.h, 150 * k), y0 + Math.ceil(fs.length / cols) * (mh + rgap)) + 10;
  const lr = take({ x: A.x, y: bottom, w: wide ? A.w * 0.62 : A.w, h: narrow ? 150 : 176 }, 12);
  P.top.push(listing(lr, 'main.ts', 'function renderCase'));
  bottom = lr.y + lr.h;
  if (wide) {
    const b0: R = { x: A.x + A.w - 500 * k, y: A.y - 70 * k, w: 480 * k, h: 560 * k };
    sheet(b0, 't', 0.012, { kind: 'bom', t: 'Bill of materials', jp: '部品表', head: ['#', 'Ref', 'Case', 'Parts', 'Year'], rows: fs.map((f, i) => ({ cells: [String(i + 1), f.ref, cases[f.id].name, String(f.pins), f.year], go: f.id, num: [0, 3] })), foot: 'A row opens its case.' });
    sheet({ x: b0.x - 130 * k, y: b0.y + 480 * k, w: 210 * k, h: 110 }, 'l', 0.06, { kind: 'tag', code: 'ESD', jp: '静電気注意', line: 'Handle by the edges', back: ['TOUCH THE RAIL FIRST', 'HOLD A DRIVE BY ITS EDGES', 'A CASE OPENS WHEN PRESSED'] });
    sheet({ x: A.x + A.w * 0.6, y: bottom - 200 * k, w: 380 * k, h: 320 * k }, 'r', -0.02, { kind: 'note', no: 'EN-04', subj: 'Cases', jp: '技術メモ', notes: ['A drive for every case, a partition for every part.', 'The year is when it was made, or LIVE.', 'Press a drive to open its case.'], checks: [['Parts partitioned', true], ['Years read', true]] });
  } else {
    sheet({ x: A.x + 4, y: bottom - 30, w: A.w * 0.94, h: 440 }, 't', 0.012, { kind: 'bom', t: 'Bill of materials', jp: '部品表', head: ['Ref', 'Case', 'Parts', 'Year'], rows: fs.map((f) => ({ cells: [f.ref, cases[f.id].name, String(f.pins), f.year], go: f.id, num: [2] })) });
  }
  return bottom;
}

// ── 05 REEL ──────────────────────────────────────────────────────────────────
function reelCh(A: R, sz: R, k: number, wide: boolean, narrow: boolean, side: 'l' | 'r'): number {
  // (over the card, on a wide window, a band for its power: the card is fed from the spine by a converter of its own)
  // The card at the machine's own scale (the rigs' millimetre, rig()): a 304 × 137 mm card, as the cards in the rigs
  // are to theirs, not a picture of one as wide as the board. Its details were drawn at 4.2 px a millimetre: q brings
  // every one of them to this scale, kq is k at it.
  const um = narrow ? (A.w - 20) / 416 : Math.min(2.6 * k, (A.w - 40) / 575), q = um / 4.2, kq = k * q;
  const brw = 12 * um, pw = Math.min(304 * um, A.w - brw), gh = pw * (137 / 304), gw = brw + pw, tb = P.solid && wide ? 140 * k : 0;
  const br = take({ x: A.x, y: A.y + 30 + tb, w: brw, h: gh * 1.12 }, 6);
  const pcb = take({ x: br.x + br.w, y: br.y + gh * 0.05, w: pw, h: gh }, 30 * q);
  // the bracket, its outputs
  let ports = '';
  const pn = ['DP', 'DP', 'DP', 'HDMI'];
  // (a DP shell 16 mm long, an HDMI 15 mm and a little deeper; one every 31 mm down the bracket)
  const portH = (p: string) => (p === 'HDMI' ? 15 : 16) * um, portY = (i: number) => br.y + 16 * um + i * (gh * 0.24);
  pn.forEach((p, i) => { const ph = portH(p), py = portY(i), e = 2.4 * um; ports += path(\`M\${n1(br.x + e)} \${n1(py)}h\${n1(br.w - 2 * e)}v\${n1(ph)}h\${n1(-(br.w - 2 * e) + e * 0.8)}l\${n1(-e * 0.8)} \${n1(-e * 0.8)}z\`, 'vb-body') + TR(br.x - 4, py + ph, \`\${p}\${i + 1}\`, 'vm'); });
  P.top.push(\`<g class="vb-part" data-part="dp">\${box(br, 'vb-body', 2)}\${ports}</g>\`, narrow ? '' : \`<text class="vj" x="\${n1(br.x - 14)}" y="\${n1(br.y + br.h - 46)}" style="writing-mode:vertical-rl">映像出力</text>\`);
  part({ id: 'dp', ref: 'J20', name: 'OUTPUTS', note: 'Four of them; DP1 drives the front: the site is its screen', r: br });
  {
    const holes: Pt[][] = [];
    pn.forEach((p, i) => { const ph = portH(p), py = portY(i); holes.push([{ x: br.x + 6, y: py }, { x: br.x + br.w - 6, y: py }, { x: br.x + br.w - 6, y: py + ph }, { x: br.x + 11, y: py + ph }, { x: br.x + 6, y: py + ph - 5 }]); });
    for (let i = 0; i < 3; i++) { const vy = portY(i) + 22 * um; for (let q = 0; q < 2; q++) { const vx = br.x + br.w * (0.3 + q * 0.4); holes.push(Array.from({ length: 12 }, (_, t) => ({ x: vx + Math.cos((t / 12) * Math.PI * 2) * 2.5, y: vy + 6 + Math.sin((t / 12) * Math.PI * 2) * 8 }))); } }
    void holes;
    // the bracket: a steel wall at the card's end, as deep as the card; its outputs through it, their shells standing
    // out of its face (the first is the front's: the site is its screen); its tab folded over at its top, screwed down
    const ZB = 86, wx = br.x + br.w - 1.2 * um;
    SOL({ k: 'box', r: { x: wx, y: br.y, w: 1.2 * um, h: br.h }, h: ZB, round: 0.5, id: 'dp' });
    SOL({ k: 'box', r: { x: br.x - 1, y: br.y, w: br.w - 0.4 * um, h: 2 * um }, h: ZB, round: 0.5, id: 'dp' });
    SOL({ k: 'screw', c: { x: br.x + br.w / 2 - um, y: br.y + um }, s: 0.3, z: ZB });
    pn.forEach((p, i) => {
      const ph = portH(p), py = portY(i), sh: R = { x: br.x + 1.2 * um, y: py, w: br.w - 2.6 * um, h: ph };
      SOL({ k: 'box', r: sh, h: 22, z: 4, round: 0.8, id: 'dp' });
      SOL({ k: 'box', r: { x: sh.x + 0.8 * um, y: sh.y + 1.2 * um, w: sh.w - 1.4 * um, h: sh.h - 2.4 * um }, h: 1.2, z: 26, round: 0.5 });
      SOL({ k: 'engr', r: { x: sh.x + 0.8 * um, y: sh.y + 2 * um, w: sh.w - 1.6 * um, h: sh.h - 4 * um }, z: 27.3, rows: [i === 0 ? \`\${p}1 · FRONT\` : \`\${p}\${i + 1}\`], rot: true });
    });
  }
  // the board, its fingers, its power, the shroud and its two fans, the fins at its end
  const S = Math.min(gh * 0.74, pw * 0.31), f1 = { x: pcb.x + pcb.w * 0.3, y: pcb.y + gh / 2 }, f2 = { x: pcb.x + pcb.w * 0.64, y: pcb.y + gh / 2 };
  let shroud = \`M\${n1(pcb.x + 14 * q)} \${n1(pcb.y + 30 * q)}L\${n1(pcb.x + 44 * q)} \${n1(pcb.y + 12 * q)}H\${n1(pcb.x + pcb.w * 0.8)}L\${n1(pcb.x + pcb.w * 0.83)} \${n1(pcb.y + 30 * q)}V\${n1(pcb.y + gh - 30 * q)}L\${n1(pcb.x + pcb.w * 0.8)} \${n1(pcb.y + gh - 12 * q)}H\${n1(pcb.x + 44 * q)}L\${n1(pcb.x + 14 * q)} \${n1(pcb.y + gh - 30 * q)}Z\`;
  // the shroud, built: its fans' openings, a field of vents, a section broken out between the fans to show what it covers
  // (fins over the board; the memory and a phase of the supply beside the die), its screws, its name, its light
  const sp: Pt[] = [{ x: pcb.x + 14 * q, y: pcb.y + 30 * q }, { x: pcb.x + 44 * q, y: pcb.y + 12 * q }, { x: pcb.x + pcb.w * 0.8, y: pcb.y + 12 * q }, { x: pcb.x + pcb.w * 0.83, y: pcb.y + 30 * q }, { x: pcb.x + pcb.w * 0.83, y: pcb.y + gh - 30 * q }, { x: pcb.x + pcb.w * 0.8, y: pcb.y + gh - 12 * q }, { x: pcb.x + 44 * q, y: pcb.y + gh - 12 * q }, { x: pcb.x + 14 * q, y: pcb.y + gh - 30 * q }];
  const slot = (cx: number, cy: number, w: number, h: number): Pt[] => {
    const r = w / 2, out: Pt[] = [];
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; out.push({ x: cx + Math.cos(a) * r, y: cy - h / 2 + r + Math.sin(a) * r }); }
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; out.push({ x: cx + Math.cos(a) * r, y: cy + h / 2 - r + Math.sin(a) * r }); }
    return out;
  };
  const vents: Pt[][] = [], vx0 = pcb.x + 60 * q, vx1 = f1.x - S / 2 - 20 * q, vy0 = pcb.y + gh * 0.56, vy1 = pcb.y + gh - 40 * q, vh = 30 * kq, vw = 7 * q;
  for (let vy = vy0; vy + vh <= vy1; vy += vh + 10 * kq) for (let vx = vx0; vx + vw <= vx1; vx += 14 * kq) vents.push(slot(vx + vw / 2, vy + vh / 2, vw, vh));
  const cx0 = f1.x + S / 2 + 16 * q, cx1 = f2.x - S / 2 - 16 * q, cy0 = pcb.y + gh * 0.15, cy1 = pcb.y + gh * 0.85, cut: Pt[] = [];
  const zig = (xa: number, xb: number, yy: number, n: number) => { for (let i = 0; i <= n; i++) cut.push({ x: xa + ((xb - xa) * i) / n, y: yy + (i % 2 ? 4 : -4) * q * (i > 0 && i < n ? 1 : 0) }); };
  const broken = cx1 - cx0 > 50 * q;
  if (broken) { zig(cx0, cx1, cy0, 8); zig(cx1, cx0, cy1, 8); }
  // built to a card's depth (it lies face up on its riser): a lip round its foot, its body to 66 with a well for each
  // fan, its top plate to 80 with a step round each well, the panel its name is set in. Down each well, under its fan,
  // the fins of the heat sink; at its far end the fin stack bare between two rails (the air goes through it)
  const well = S * 0.475 + 16 * kq, Rw = S * 0.475, ZT = 80, l3 = 3 * q;
  SOL({ k: 'box', r: pcb, h: 2.4, round: 5 * q });
  SOL({ k: 'shroud', id: 'gpu', z: 2.4, h: 9, pts: sp.map((v) => ({ x: v.x + (v.x < f1.x ? -l3 : l3), y: v.y + (v.y < f1.y ? -l3 : l3) })), holes: [], polys: [sp] });
  SOL({ k: 'shroud', id: 'gpu', z: 2.4, h: 63.6, pts: sp, holes: [{ c: f1, r: Rw }, { c: f2, r: Rw }], polys: broken ? [cut] : [] });
  SOL({ k: 'shroud', id: 'gpu', z: 66, h: ZT - 66, pts: sp.map((v) => ({ x: v.x + (v.x < f1.x ? l3 : -l3), y: v.y + (v.y < f1.y ? l3 : -l3) })), holes: [{ c: f1, r: well }, { c: f2, r: well }], polys: broken ? [cut] : [] });
  { const pr: R = { x: vx0 - 10 * q, y: pcb.y + 40 * q, w: vx1 - vx0 + 20 * q, h: gh - 80 * q }; SOL({ k: 'shroud', id: 'gpu', z: ZT, h: 4, pts: [{ x: pr.x, y: pr.y }, { x: pr.x + pr.w, y: pr.y }, { x: pr.x + pr.w, y: pr.y + pr.h }, { x: pr.x, y: pr.y + pr.h }], holes: [], polys: vents }); }
  for (const fc of [f1, f2]) {
    SOL({ k: 'bezel', c: fc, r: Rw, w: 7 * kq, z: 66, h: 4.5 });
    SOL({ k: 'fins', r: { x: fc.x - Rw + 2 * q, y: fc.y - Rw + 2 * q, w: 2 * Rw - 4 * q, h: 2 * Rw - 4 * q }, n: Math.floor((2 * Rw) / (7 * kq)), along: 'x', h: 30, z: 2.4, disk: true });
  }
  {
    const x0 = pcb.x + pcb.w * 0.83, x1 = pcb.x + pcb.w * 0.985;
    SOL({ k: 'fins', r: { x: x0 + 4 * q, y: pcb.y + 24 * q, w: x1 - x0 - 12 * q, h: gh - 48 * q }, n: Math.floor((x1 - x0) / (6.5 * kq)), along: 'x', h: ZT - 6, z: 2.4 });
    for (const ry of [pcb.y + 12 * q, pcb.y + gh - 24 * q]) SOL({ k: 'box', r: { x: x0 - 6 * q, y: ry, w: x1 - x0 + 6 * q, h: 12 * q }, h: ZT, round: 2 * q, id: 'gpu' });
    SOL({ k: 'box', r: { x: x1 - 8 * q, y: pcb.y + 12 * q, w: 10 * q, h: gh - 24 * q }, h: ZT, round: 2 * q, id: 'gpu' });
    for (const yy of [pcb.y + 18 * q, pcb.y + gh - 18 * q]) SOL({ k: 'screw', c: { x: x1 - 3 * q, y: yy }, s: 0.5 * q, z: ZT });
    // the heat pipes through it, seen between its fins
    for (let i = 0; i < 3; i++) SOL({ k: 'pipe', r: 4 * kq, z: 34 + i * 4, pts: [{ x: x0 - 4 * q, y: pcb.y + gh * (0.36 + i * 0.14) }, { x: x1 - 10 * q, y: pcb.y + gh * (0.36 + i * 0.14) }] });
  }
  // its facets, the creases where its planes meet: from its corners in to the wells, and down between the fans
  {
    const ridge = (a: Pt, b: Pt) => SOL({ k: 'pipe', r: Math.max(0.9, 1.6 * q), z: ZT, pts: [a, b] });
    const xl = pcb.x + 44 * q, xr = pcb.x + pcb.w * 0.8;
    ridge({ x: xl, y: pcb.y + 15 * q }, { x: vx0 - 14 * q, y: pcb.y + 40 * q });
    ridge({ x: xl, y: pcb.y + gh - 15 * q }, { x: vx0 - 14 * q, y: pcb.y + gh - 40 * q });
    ridge({ x: xr, y: pcb.y + 15 * q }, { x: f2.x + well * 0.72, y: f2.y - well * 0.72 });
    ridge({ x: xr, y: pcb.y + gh - 15 * q }, { x: f2.x + well * 0.72, y: f2.y + well * 0.72 });
    if (!broken) ridge({ x: (f1.x + f2.x) / 2, y: pcb.y + 15 * q }, { x: (f1.x + f2.x) / 2, y: pcb.y + gh - 15 * q });
  }
  // what the card carries printed: round each fan's ring what the fan is, under them its cooling and its rating
  const fanMm = Math.round((S * 0.95) / um / 5) * 5;
  [f1, f2].forEach((fc, i) => SOL({ k: 'ringtext', c: fc, r: Rw + Math.max(5.2, 11 * kq), z: 66.1, fs: Math.max(3.8, 4.8 * kq), text: \`FAN \${i + 1} · \${fanMm} MM AXIAL · RINGED · FLUID DYNAMIC BEARING · 12 V · 0.45 A · 0 DB BELOW 50 °C\` }));
  {
    const yb0 = pcb.y + gh / 2 + well + 4 * q, yb1 = pcb.y + gh - 14 * q, xm = (f1.x + f2.x) / 2;
    if (yb1 - yb0 > 8) {
      SOL({ k: 'engr', r: { x: f1.x - S * 0.32, y: yb0, w: xm - 18 * q - (f1.x - S * 0.32), h: yb1 - yb0 }, z: ZT + 0.05, rows: [\`2 × \${fanMm} MM AXIAL · 3 HEAT PIPES · FLOW-THROUGH\`, 'VAPOUR CHAMBER · 0 DB BELOW 50 °C'] });
      SOL({ k: 'engr', r: { x: xm + 18 * q, y: yb0, w: pcb.x + pcb.w * 0.8 - 40 * q - (xm + 18 * q), h: yb1 - yb0 }, z: ZT + 0.05, rows: ['16 GB GDDR7 · 256-BIT · 360 W', \`PCIE 5.0 × 16 · 12V-2×6 · SN BDP-\${yyww}-0021\`] });
    }
  }
  // mounted flat, as a card on a vertical mount is, its fingers in the riser's socket, the riser's shielded ribbon
  // folded down to the slot on the board it is plugged into
  {
    const mm = um, fx0 = pcb.x + pcb.w * 0.1, fl = 89 * mm, ys = pcb.y + gh + 150 * kq;
    const sock = take({ x: fx0 - 6 * mm, y: pcb.y + gh - 4 * mm, w: fl + 12 * mm, h: 12 * mm }, 2), slotR = take({ x: fx0, y: ys, w: fl, h: 7.5 * mm }, 4);
    SOL({ k: 'box', r: sock, h: 11 * mm, round: 1.5 * mm });
    SOL({ k: 'box', r: { x: sock.x + sock.w - 7 * mm, y: sock.y - 2 * mm, w: 6 * mm, h: sock.h + 4 * mm }, h: 13 * mm, round: 1 * mm });
    SOL({ k: 'slot', r: slotR, kind: 'pcie', h: 11 * mm, u: mm });
    P.top.push(box(sock, 'vb-body', 2), box(slotR, 'vb-body', 1));
    const rsr: R = { x: fx0 + 3 * mm, y: sock.y + sock.h - 1 * mm, w: fl - 6 * mm, h: slotR.y - (sock.y + sock.h) + 4 * mm };
    take(rsr, 4);
    SOL({ k: 'riser', r: rsr, u: mm });
    P.top.push(T(fx0, slotR.y + slotR.h + 18, 'PCIEX16_1 · RISER · PCIE 5.0 × 16 · 200 MM · SHIELDED', 'vm'));
  }
  const under: string[] = [];
  if (broken) {
    // what the section shows, down its pit: the fin stack's plates over the board, then the board with a memory chip
    // and a phase of its supply
    const fy1 = cy0 + (cy1 - cy0) * 0.52;
    SOL({ k: 'fins', r: { x: cx0 - 6 * q, y: cy0 - 8 * q, w: cx1 - cx0 + 12 * q, h: fy1 - cy0 + 8 * q }, n: Math.max(6, Math.floor((cx1 - cx0) / (6 * q))), along: 'x', h: 52, z: 2 });
    // (a GDDR7 package is 14 × 12 mm; the phase's coil 10 mm square)
    const mem: R = { x: cx0 + 4 * q, y: fy1 + 18 * q, w: Math.min(cx1 - cx0 - 8 * q, 14 * um), h: 12 * um }, coil: R = { x: cx0 + 4 * q, y: mem.y + mem.h + 14 * q, w: 10 * um, h: 10 * um };
    SOL({ k: 'chip', r: mem, h: 1.4, z: 2.4, legs: 0, n: 0, marks: ['GDDR7', '2 GB', yyww], id: 'gpu' });
    SOL({ k: 'box', r: coil, h: 6, z: 2.4, round: 2 * q, top: 'coil', id: 'gpu' });
    under.push(box(mem, 'vb-body', 1), box(coil, 'vb-body', 2), T(cx0 + 4 * q, fy1 + 12 * q, 'A–A', 'vm'));
    SOL({ k: 'decal', r: { x: cx0 - 6 * q, y: cy0 - 22 * q, w: Math.min(150 * q * 1.6, cx1 - cx0 + 12 * q), h: Math.max(8, 14 * q) }, z: ZT, rows: ['A–A · BROKEN OUT'], id: 'gpu' });
  }
  for (const [sx, sy] of [[pcb.x + 38 * q, pcb.y + 46 * q], [pcb.x + 38 * q, pcb.y + gh - 46 * q], [pcb.x + pcb.w * 0.8 - 24 * q, pcb.y + 46 * q], [pcb.x + pcb.w * 0.8 - 24 * q, pcb.y + gh - 46 * q], [(f1.x + f2.x) / 2, pcb.y + 30 * q], [(f1.x + f2.x) / 2, pcb.y + gh - 30 * q]]) SOL({ k: 'screw', c: { x: sx, y: sy }, s: 0.95 * q, z: ZT });
  SOL({ k: 'decal', r: { x: vx0 + 3 * kq, y: pcb.y + gh * 0.36, w: Math.min(vx1 - vx0 - 6 * kq, 200 * kq), h: gh * 0.15 }, z: ZT + 4, rows: ['GEFORCE RTX 2026', '16 GB GDDR7 · 360 W'], mark: 'nvidia-1993', stack: true, id: 'gpu' });
  SOL({ k: 'decal', r: { x: vx0, y: pcb.y + 52 * q, w: Math.max(80 * q, vx1 - vx0), h: gh * 0.3 }, z: ZT + 4, rows: ['REEL', \`BDP · \${cuts.length} CUTS · \${reelSecs()} S\`], big: true, id: 'gpu' });
  SOL({ k: 'strip', r: { x: pcb.x + 70 * q, y: pcb.y + 13 * q, w: pcb.w * 0.6 - 150 * q, h: Math.max(6, 9 * q) }, z: ZT, id: 'gpu-strip', text: \`THE REEL · \${cuts.length} CUTS · \${reelSecs()} S · BDP · \` });
  // three heat pipes out of the stack and back, over the card's top edge, at the height of the vapour chamber
  for (let i = 0; i < 3; i++) { const x0 = pcb.x + pcb.w * (0.37 + i * 0.075), d = 44 * kq; SOL({ k: 'pipe', r: 4.5 * kq, z: 34, pts: [{ x: x0, y: pcb.y + 26 * q }, { x: x0, y: pcb.y - 6 * q }, { x: x0 + d * 0.15, y: pcb.y - 20 * q }, { x: x0 + d * 0.5, y: pcb.y - 25 * q }, { x: x0 + d * 0.85, y: pcb.y - 20 * q }, { x: x0 + d, y: pcb.y - 6 * q }, { x: x0 + d, y: pcb.y + 26 * q }] }); }
  // its power: one 12V-2×6 in its top plate, its lead to the card's own converter over it, which the spine feeds
  // (a 12V-2×6 header: 21 × 9 mm)
  const pin: R = { x: pcb.x + pcb.w * 0.66, y: pcb.y + 20 * q, w: 21 * um, h: 9 * um };
  SOL({ k: 'box', r: pin, h: 8, z: ZT, round: 1, top: 'hole', id: 'gpu' });
  SOL({ k: 'engr', r: { x: pin.x + pin.w + 4, y: pin.y + 1, w: pcb.x + pcb.w * 0.8 - (pin.x + pin.w + 8), h: Math.max(7, pin.h - 2) }, z: ZT + 0.05, rows: ['J21 · 12V-2×6 · 600 W'] });
  if (tb) {
    const bd = P.board, bk = take({ x: pcb.x + pcb.w * 0.5, y: A.y + 34, w: 190 * k, h: 84 * k }, 8), tbk: R = { x: bk.x - 40 * k, y: bk.y + bk.h / 2 - 18 * k, w: 26 * k, h: 36 * k }, out: R = { x: bk.x + bk.w + 8, y: bk.y + bk.h / 2 - 11 * k, w: 30 * k, h: 22 * k };
    take({ x: tbk.x - 6, y: tbk.y - 14, w: tbk.w + 12, h: tbk.h + 28 }, 2);
    P.top.push(box(bk, 'vb-body', 3), box(tbk, 'vb-body', 1), box(out, 'vb-body', 1), T(bk.x, bk.y - 10, 'PS2 · IBC · 48 → 12 V · 1.2 KW · THE CARD’S OWN SUPPLY', 'vt'));
    SOL({ k: 'box', r: bk, h: 12, round: 3 });
    SOL({ k: 'fins', r: { x: bk.x + 8, y: bk.y + 6, w: bk.w - 16, h: bk.h - 12 }, n: 22, along: 'x', h: 30, z: 12 });
    SOL({ k: 'decal', r: { x: bk.x + 10, y: bk.y + bk.h + 4, w: bk.w - 20, h: 9 }, z: 0.1, rows: ['QUARTER BRICK · 96 % · FUSED 32 A'] });
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) SOL({ k: 'screw', c: { x: bk.x + 5 + sx * (bk.w - 10), y: bk.y + 5 + sy * (bk.h - 10) }, s: 0.32, z: 12 });
    SOL({ k: 'tblock', r: tbk, n: 2, u: 1.4 });
    SOL({ k: 'box', r: out, h: 14, round: 1.5, top: 'hole' });
    P.top.push(T(tbk.x - 4, tbk.y + tbk.h + 20, '48 V IN', 'vm'));
    // fed from the spine: a tap clamped on the bars, its pair along the band to the terminals
    if (bd) {
      const ty = tbk.y + tbk.h / 2;
      // (its lane along the band kept: the board's own tap, below, finds another place than across it)
      take({ x: bd.x, y: ty - 8, w: tbk.x - bd.x, h: 16 }, 4);
      SOL({ k: 'box', r: { x: bd.x + 3, y: ty - 6, w: 22, h: 12 }, h: 4, z: 26, round: 1.2 });
      for (const bx of [bd.x + 7.5, bd.x + 16.5]) SOL({ k: 'screw', c: { x: bx, y: ty }, s: 0.18, z: 30 });
      P.cables.push({ a: { x: bd.x + 25, y: ty }, da: { x: 1, y: 0 }, ea: 'none', za: 28, b: { x: tbk.x + tbk.w / 2, y: ty }, db: { x: -1, y: 0 }, eb: 'none', zb: 16, kind: 'pair', sc: 2.4, of: ['gpu', 'gpu'] });
    }
    P.cables.push({ a: { x: out.x + out.w / 2, y: out.y + out.h }, da: { x: 0, y: 1 }, ea: 'pcie', za: 14, b: { x: pin.x + pin.w / 2, y: pin.y + pin.h / 2 }, db: { x: 0, y: -1 }, eb: 'pcie', zb: ZT + 8, kind: 'pcie', of: ['gpu', 'gpu'], up: ZT + 20 });
  }
  const facets = \`M\${n1(pcb.x + 44)} \${n1(pcb.y + 12)}L\${n1(f1.x - S * 0.5)} \${n1(pcb.y + gh * 0.5)}L\${n1(pcb.x + 44)} \${n1(pcb.y + gh - 12)}M\${n1((f1.x + f2.x) / 2)} \${n1(pcb.y + 12)}V\${n1(pcb.y + gh - 12)}M\${n1(pcb.x + pcb.w * 0.8)} \${n1(pcb.y + 12)}L\${n1(f2.x + S * 0.52)} \${n1(pcb.y + gh * 0.5)}L\${n1(pcb.x + pcb.w * 0.8)} \${n1(pcb.y + gh - 12)}\`;
  if (P.solid) P.top.push(\`<g class="vb-part" data-part="gpu">\${box(pcb, 'vb-body', 5)}</g>\`);
  else P.top.push(\`<g class="vb-part" data-part="gpu">\${box(pcb, 'vb-body', 5)}\${fingers(pcb.x + pcb.w * 0.1, pcb.y + gh - 2, (pcb.w / 300) * 89, 'x', 82, 14, 11)}\` +
    \`\${fins({ x: pcb.x + pcb.w * 0.85, y: pcb.y + 18, w: pcb.w * 0.13, h: gh - 36 }, Math.floor(pcb.w * 0.13 / 10), 'x', 34)}<path class="vb-body" d="\${shroud}"/>\${path(facets, 'vb-thin')}\${under.join('')}\` +
    \`\${[0, 1].map((j) => box({ x: pcb.x + pcb.w * 0.7 + j * 54 * k, y: pcb.y - 10, w: 46 * k, h: 26 * k }, 'vb-body', 2) + path(Array.from({ length: 4 }, (_, q) => \`M\${n1(pcb.x + pcb.w * 0.7 + j * 54 * k + 6 + q * 10 * k)} \${n1(pcb.y - 4)}h\${n1(6 * k)}v\${n1(6 * k)}h\${n1(-6 * k)}z\`).join(''), 'vb-thin')).join('')}\` +
    T(pcb.x + pcb.w * 0.7 - 10, pcb.y - 6, 'J21 · J22 · PCIE 8-PIN', 'vm', 'end') + \`</g>\`);
  P.top.push(\`<g class="vb-part" data-part="fan2">\${fan(f1, S, 'fan2', { frame: false, blades: 11, label: 'BDP · THE REEL · FAN 2 · 11 BLADES ·', z: 30 })}</g>\`, \`<g class="vb-part" data-part="fan3">\${fan(f2, S, 'fan3', { frame: false, blades: 11, label: 'BDP · THE REEL · FAN 3 · 11 BLADES ·', z: 30 })}</g>\`);
  // (on a phone, over the card, where its fans leave it no room)
  P.top.push(narrow ? T(pcb.x, A.y + 20, fitWords(\`GPU · THE REEL · \${cuts.length} CUTS · \${reelSecs()} S\`, A.w - 10, 'vt'), 'vt') : T(pcb.x + 60, pcb.y + 30, fitWords(\`GPU · THE REEL · \${cuts.length} CUTS · \${reelSecs()} S · PCIE ×16\`, pcb.w - 120, 'vt'), 'vt'));
  part({ id: 'gpu', ref: 'GPU', name: 'THE REEL', note: 'The films of the cover, cut together', r: pcb, act: { k: 'stop', id: 'about' } });
  part({ id: 'fan2', ref: 'FAN2', name: 'TWO FANS', note: 'They turn as fast as the panel is scrolled', r: { x: f1.x - S / 2, y: f1.y - S / 2, w: S, h: S } });
  part({ id: 'fan3', ref: 'FAN3', name: 'TWO FANS', note: 'They turn as fast as the panel is scrolled', r: { x: f2.x - S / 2, y: f2.y - S / 2, w: S, h: S } });
  if (!narrow) P.top.push(dim(pcb.x + pcb.w * 0.5, pcb.y + gh, pcb.x + pcb.w, pcb.y + gh, 70 * k));
  // under the card its riser and slot; beside it, on a wide window, what it does: the frame buffer and the scan, the
  // curve of its fans (the card is drawn to the machine's scale, so the board has room for them at its side)
  const side0 = wide ? pcb.x + pcb.w + 70 * k : A.x, sideW = wide ? A.x + A.w - side0 : A.w, under0 = pcb.y + gh + 150 * kq + 7.5 * um + 60;
  let y = wide ? A.y + 30 : under0 + 20 * k;
  // the frame buffer: the cover's cuts, in order, and the scan that shows them
  const fw = wide ? sideW : A.w - 16;
  P.top.push(T(side0, y, 'FRAME BUFFER · THE CUTS OF THE COVER', 'vt'));
  let t0 = 0;
  cuts.forEach((c, i) => { P.top.push(T(side0, y + 20 + i * 14, \`FB\${i} · \${hex(0x5000 + i * 0x100, 4)} · \${cutName(c).padEnd(10, ' ')} · \${plain(c.act ?? '').padEnd(8, ' ')} · \${t0.toFixed(1).padStart(5, ' ')} S · \${c.dur.toFixed(1)} S\`, 'vm vb-pre')); t0 += c.dur; });
  const sc = take({ x: side0, y: y + 30 + cuts.length * 14, w: fw, h: 90 }, 10);
  let a = 0;
  P.top.push(timing(sc, [{ name: 'VSYNC', clock: reelSecs() / 24 }, { name: 'SCANOUT', bus: cuts.map((c) => { const s = a; a += c.dur; return [s, a, cutName(c)] as [number, number, string]; }) }], 0, reelSecs(), [[0, '0 S'], [reelSecs(), \`\${reelSecs()} S\`]]));
  // the curve of the fans: how fast they turn for how hot the card runs
  const cv: R = wide ? { x: side0, y: sc.y + sc.h + 56, w: sideW, h: 150 * k } : { x: A.x, y: sc.y + sc.h + 50, w: A.w, h: 160 };
  take(cv, 20);
  const pts: Array<[number, number]> = [[30, 0], [45, 600], [60, 1100], [70, 1500], [80, 1850], [90, 2000]];
  const X = (t: number) => cv.x + 40 + ((t - 20) / 70) * (cv.w - 50), Y = (r: number) => cv.y + cv.h - 20 - (r / 2000) * (cv.h - 30);
  P.top.push(path(\`M\${n1(cv.x + 40)} \${n1(cv.y)}V\${n1(cv.y + cv.h - 20)}H\${n1(cv.x + cv.w)}\`, 'vb-thin'), path(\`M\${pts.map(([t, r]) => \`\${n1(X(t))} \${n1(Y(r))}\`).join('L')}\`, 'vb-wavei'),
    ...pts.map(([t, r]) => ring(X(t), Y(r), 2.6, 'vb-body') + T(X(t) + 5, Y(r) - 5, \`\${r}\`)), ...[20, 40, 60, 80].map((t) => T(X(t), cv.y + cv.h - 6, \`\${t}°C\`, 'vm', 'middle')), T(cv.x, cv.y - 8, 'FAN CURVE · RPM FOR °C', 'vt'));
  let bottom = Math.max(sc.y + sc.h + 40, cv.y + cv.h + 40, under0);
  const lr = take({ x: A.x, y: bottom, w: wide ? A.w * 0.6 : A.w, h: narrow ? 150 : 176 }, 12);
  P.top.push(listing(lr, 'main.ts', 'const reelEl'));
  bottom = lr.y + lr.h;
  const tbl = cuts.map((c, i) => ({ cells: [\`FB\${i}\`, cutName(c), plain(c.act ?? ''), \`\${c.dur.toFixed(1)} s\`], num: [3] }));
  if (wide) {
    const x = side === 'l' ? A.x + A.w * 0.02 : A.x + A.w - 440 * k;
    sheet({ x, y: bottom - 290 * k, w: 260 * k, h: 190 }, 'b', -0.02, { kind: 'card', k: 'Runs', n: String(reelSecs()), unit: 's', line: \`\${cuts.length} cuts, hard, no sound.\`, jp: '映像' });
    sheet({ x: A.x + A.w * 0.6, y: bottom - 240 * k, w: 410 * k, h: 280 * k }, 'r', 0.016, { kind: 'bom', t: 'Frame buffer', jp: 'フレーム', head: ['FB', 'Cut', 'Act', 'Runs'], rows: tbl, calls: [['fan2', 'Two fans'], ['gpu', 'The card'], ['dp', 'Its outputs']] });
  } else {
    sheet({ x: A.x + 4, y: bottom - 30, w: A.w * 0.92, h: 300 }, 'b', -0.012, { kind: 'bom', t: 'Frame buffer', jp: 'フレーム', head: ['FB', 'Cut', 'Act', 'Runs'], rows: tbl });
  }
  return bottom;
}

// ── 06 ASK ───────────────────────────────────────────────────────────────────
function askCh(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  const fw = wide ? hw.w * 0.52 : hw.w, fh = fw * (wide ? 0.78 : 0.86);
  const pk = take({ x: hw.x, y: hw.y + 30, w: fw, h: fh }, 30);
  const fab: R = { x: pk.x + 34, y: pk.y + 40, w: fw - 68, h: fh - 74 };
  // the fabric: logic cells in rows, two columns of block memory, one of arithmetic, banks of I/O around it all
  const cell = narrow ? 9 : 12, cols = Math.floor(fab.w / cell), rows = Math.floor(fab.h / cell);
  let d = '', io = '';
  const bram = [Math.floor(cols * 0.28), Math.floor(cols * 0.68)], dsp = Math.floor(cols * 0.48);
  for (let i = 0; i < cols; i++) {
    if (bram.includes(i) || i === dsp) continue;
    for (let j = 0; j < rows; j++) d += \`M\${n1(fab.x + i * cell + 1.5)} \${n1(fab.y + j * cell + 1.5)}h\${cell - 4}v\${cell - 4}h\${-(cell - 4)}z\`;
  }
  const blocks = [...bram.map((i) => [i, 'BRAM'] as [number, string]), [dsp, 'DSP'] as [number, string]].map(([i, nm]) => Array.from({ length: Math.floor(rows / 4) }, (_, j) => box({ x: fab.x + i * cell + 1, y: fab.y + j * cell * 4 + 1, w: cell - 2, h: cell * 4 - 3 }, 'vb-die') + (j % 3 === 0 && cell >= 12 ? TR(fab.x + i * cell + cell * 0.7, fab.y + j * cell * 4 + cell * 3.6, nm, 'vm') : '')).join('')).join('');
  for (let i = 0; i < Math.floor(fab.w / 8); i++) io += \`M\${n1(fab.x + i * 8)} \${n1(fab.y - 14)}h5v6h-5zM\${n1(fab.x + i * 8)} \${n1(fab.y + fab.h + 8)}h5v6h-5z\`;
  for (let j = 0; j < Math.floor(fab.h / 8); j++) io += \`M\${n1(fab.x - 14)} \${n1(fab.y + j * 8)}h6v5h-6zM\${n1(fab.x + fab.w + 8)} \${n1(fab.y + j * 8)}h6v5h-6z\`;
  // a net through the fabric: the way a question takes
  const rand = rng(6006);
  const net: Pt[] = [{ x: fab.x, y: fab.y + fab.h * 0.5 }];
  for (let i = 1; i < 9; i++) net.push({ x: fab.x + (fab.w * i) / 9, y: fab.y + fab.h * (0.15 + rand() * 0.7) });
  net.push({ x: fab.x + fab.w, y: fab.y + fab.h * 0.5 });
  let nd = \`M\${n1(net[0].x)} \${n1(net[0].y)}\`;
  for (let i = 1; i < net.length; i++) nd += \`H\${n1(net[i].x)}V\${n1(net[i].y)}\`;
  P.top.push(\`<g class="vb-part" data-part="fpga">\${box(pk, 'vb-body', 6)}\${box({ x: pk.x + 12, y: pk.y + 12, w: pk.w - 24, h: pk.h - 24 }, 'vb-die', 4)}\${path(d, 'vb-cells')}\${blocks}\${path(io, 'vb-balls')}\` +
    \`<path class="vb-trace" data-of="fpga" d="\${nd}"/>\` + ['BANK 0', 'BANK 1', 'BANK 2', 'BANK 3'].map((b, i) => T(i % 2 ? pk.x + pk.w - 70 : pk.x + 20, i < 2 ? pk.y + 26 : pk.y + pk.h - 21, b, 'vm')).join('') +
    \`</g>\`, T(pk.x, pk.y - 10, \`U70 · ASK · GATE ARRAY · \${cols * rows - (bram.length + 1) * rows} CELLS · SEALED · 論理回路\`, 'vt'));
  part({ id: 'fpga', ref: 'U70', name: 'THE QUESTION ENGINE', note: 'Questions answered from the site; the rest is sealed', r: pk, act: { k: 'stop', id: 'about' } });
  // the package, built: its substrate on its balls, the die bare in a window of it (its fabric is what the drawing
  // shows), the die's edge a rim standing proud, decoupling capacitors in rows round it on the substrate
  if (P.solid) {
    const rc = (q: R): Pt[] => [{ x: q.x, y: q.y }, { x: q.x + q.w, y: q.y }, { x: q.x + q.w, y: q.y + q.h }, { x: q.x, y: q.y + q.h }];
    const D: R = { x: pk.x + 14, y: pk.y + 14, w: pk.w - 28, h: pk.h - 28 }, Di: R = { x: D.x + 3, y: D.y + 3, w: D.w - 6, h: D.h - 6 };
    SOL({ k: 'shroud', id: 'fpga', z: 0.8, h: 2.6, pts: rc(pk), holes: [], polys: [rc(D)] });
    SOL({ k: 'shroud', id: 'fpga', z: 3.4, h: 1, pts: rc(D), holes: [], polys: [rc(Di)] });
    for (let x = pk.x + 22; x < pk.x + pk.w - 26; x += 18) for (const yy of [pk.y + 4, pk.y + pk.h - 10]) SOL({ k: 'box', r: { x, y: yy, w: 8, h: 4.4 }, h: 0.9, z: 3.4, round: 0.4 });
    for (let y = pk.y + 22; y < pk.y + pk.h - 26; y += 18) for (const xx of [pk.x + 4, pk.x + pk.w - 10]) SOL({ k: 'box', r: { x: xx, y, w: 4.4, h: 8 }, h: 0.9, z: 3.4, round: 0.4 });
  }
  let bottom = pk.y + pk.h + 40;
  // the states of an answer, as the engine's own functions call one another
  const fr: R = wide ? { x: pk.x + pk.w + 70 * k, y: pk.y, w: hw.x + hw.w - (pk.x + pk.w + 70 * k), h: pk.h } : { x: hw.x, y: bottom + 30, w: hw.w, h: 420 };
  take(fr, 10);
  const nodes: Array<[string, number, number]> = [['reply', 0.5, 0.06], ['answer', 0.5, 0.26], ['link', 0.16, 0.5], ['names', 0.5, 0.5], ['sentences', 0.84, 0.5], ['go', 0.3, 0.76], ['quote', 0.7, 0.76], ['persona', 0.16, 0.94]];
  const at = (id: string) => { const n = nodes.find((x) => x[0] === id)!; return { x: fr.x + fr.w * n[1], y: fr.y + fr.h * n[2] }; };
  const edges: Array<[string, string, string]> = [['reply', 'answer', 'Q'], ['answer', 'link', 'NAMES'], ['answer', 'names', 'PLACES'], ['answer', 'sentences', 'WORDS'], ['link', 'go', 'ACT'], ['names', 'go', 'ACT'], ['sentences', 'quote', 'SAY'], ['answer', 'persona', 'WHO']];
  const rn = 30 * k;
  const fsm: string[] = [];
  for (const [a, b, l] of edges) {
    const pa = at(a), pb = at(b), dx = pb.x - pa.x, dy = pb.y - pa.y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
    const s = { x: pa.x + ux * rn, y: pa.y + uy * rn }, e = { x: pb.x - ux * rn, y: pb.y - uy * rn };
    fsm.push(\`<path class="vb-trace" data-of="fsm" d="M\${n1(s.x)} \${n1(s.y)}L\${n1(e.x)} \${n1(e.y)}"/>\`, path(\`M\${n1(e.x - ux * 7 - uy * 3.5)} \${n1(e.y - uy * 7 + ux * 3.5)}L\${n1(e.x)} \${n1(e.y)}L\${n1(e.x - ux * 7 + uy * 3.5)} \${n1(e.y - uy * 7 - ux * 3.5)}\`), T((s.x + e.x) / 2 + 5, (s.y + e.y) / 2 - 3, l));
  }
  for (const [id] of nodes) { const p = at(id); fsm.push(ring(p.x, p.y, rn, 'vb-body'), ring(p.x, p.y, rn - 4), T(p.x, p.y + 3, \`\${id}()\`, 'vm', 'middle', textW(\`\${id}()\`) < 2 * rn - 12 ? '' : \` style="font-size:\${n1(Math.max(4.4, (7.5 * (2 * rn - 12)) / textW(\`\${id}()\`)))}px"\`)); }
  P.top.push(\`<g class="vb-part" data-part="fsm">\${fsm.join('')}</g>\`, T(fr.x, fr.y - 10, 'ASK.TS · THE STATES OF AN ANSWER', 'vt'));
  part({ id: 'fsm', ref: 'FSM', name: 'THE STATES OF AN ANSWER', note: 'reply → answer → names, places, words → act or say', r: fr });
  bottom = Math.max(bottom, fr.y + fr.h + 40);
  const lr = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 150 : 190 }, 12);
  P.top.push(listing(lr, 'ask.ts', 'export function reply'));
  bottom = lr.y + lr.h;
  bottom = wordStore(hw, bottom + 40, k, narrow);
  const askNote: SheetKind = { kind: 'note', no: 'EN-06', subj: 'Ask, sealed', jp: '技術メモ', calls: [['fpga', 'The engine, as a gate array'], ['fsm', 'The states of an answer']], notes: ['A question comes in; an answer goes out.', 'Names open what they name.', 'Places and years answer where and when.', 'What it cannot answer, it says.'], checks: [['Sealed', true], ['Answers from this site', true]] };
  if (wide) {
    const a: R = { x: sz.x + sz.w - Math.min(sz.w, 430 * k), y: sz.y + 10 * k, w: Math.min(sz.w, 430 * k), h: 460 * k };
    sheet(a, 't', -0.01, askNote);
    sheet({ x: sz.x, y: a.y + 420 * k, w: 210 * k, h: 110 }, 'r', 0.05, { kind: 'tag', code: 'SEALED', jp: '質問', line: 'Answers from this site', back: ['ASKED, IT ANSWERS', 'FROM THIS SITE ONLY', 'SEALED · NO GUESS', 'TYPE: IT RUNS ON THE MATRIX'] });
  } else {
    sheet({ x: sz.x + 6, y: bottom - 30, w: sz.w * 0.92, h: 420 }, 't', -0.01, askNote);
  }
  return bottom;
}

// ── the Ask board's word store: the site's words kept as an old machine kept its data, on hard drives under clear
//    covers (each its share of the words, written round its platter in tracks), on a floppy in its drive in its box,
//    a controller that reads them, its display saying what is sought. The drives seek when the visitor types.
function wordStore(hw: R, y0: number, k: number, narrow: boolean): number {
  if (!P.solid) return y0;
  // its drives at the machines' scale (the boards' slots and supplies, ~2.2 px a millimetre on a desk): two and the floppy
  const n = 2, wd = n * 116 + 120, u = Math.min(3 * k, (hw.w - 10) / wd), X = (v: number) => hw.x + v * u, Y = (v: number) => y0 + v * u;
  const M = (x: number, y: number, w: number, h: number): R => ({ x: X(x), y: Y(y), w: w * u, h: h * u });
  const kept = [...Object.values(cases).map((c) => c.name), ...experiments.map((e) => e.title), ...(story.route?.stops ?? []).map((s) => s.name), ...plain(say()).split(/[\\s,.]+/).filter((w) => w.length > 3)];
  const words = [...new Set(kept.map((w) => plain(w).toUpperCase().trim()).filter((w) => /^[A-Z0-9]/.test(w) && w.length < 26))].sort(), share = Math.ceil(words.length / n);
  P.top.push(T(X(0), Y(0) + 4, fitWords(\`HD0–HD\${n - 1} · FD0 · THE WORDS, KEPT · \${words.length} WORDS · 単語\`, hw.w - 4, 'vt'), 'vt'));
  const cables = P.cables, tr: Array<{ pts: Pt[]; w: number }> = [], H0 = 56, cy = 262;
  // the whole store kept clear: the drives, their leads down to the controller, the controller
  take(M(-6, 14, wd + 4, cy + 84 - 14), 2);
  for (let i = 0; i < n; i++) {
    const grp = words.slice(i * share, (i + 1) * share), label = \`WORDS \${grp[0]?.[0] ?? 'A'}–\${grp[grp.length - 1]?.[0] ?? 'Z'}\`, r = take(M(i * 116, H0, 101.6, 147), 6), hid = \`ask-hdd\${i}\`;
    SOL({ k: 'hdd', r, id: hid, u, words: grp, label, n: i });
    ctl({ id: hid, kind: 'button', r, label: \`HD\${i} · \${label} · press: it seeks\`, act: 'seek' });
    // its data in a ribbon, its power in a lead, both straight down to the controller; its light by its header
    const ide = M(i * 116 + 15.5, cy, 56, 9), pw = M(i * 116 + 78, cy + 1.5, 21, 6.4);
    SOL({ k: 'hdr', r: ide, cols: 20, rows: 2, h: 9 * u, p: 2.54 * u, u, kind: 'box', latch: { x: 0, y: 1 } });
    SOL({ k: 'hdr', r: pw, cols: 4, rows: 1, h: 9 * u, p: 5.08 * u, u, latch: { x: 0, y: 1 } });
    SOL({ k: 'led', c: { x: X(i * 116 + 8), y: Y(cy + 4.5) }, id: \`\${hid}-led\`, along: 'y' });
    cables.push({ id: \`ask-ide\${i}\`, a: { x: X(i * 116 + 43.5), y: Y(H0 + 147 + 6) }, da: { x: 0, y: 1 }, ea: 'idc', za: 9 * u, b: { x: ide.x + ide.w / 2, y: ide.y + ide.h / 2 }, db: { x: 0, y: -1 }, eb: 'idc', zb: 10 * u, kind: 'ide', sc: u, of: [hid, 'ask-ctl'], plug: 'b', feeds: \`ide:\${i}\` });
    ctl({ id: \`ask-ide\${i}\`, kind: 'plug', r: { x: ide.x - 4, y: ide.y - 10, w: ide.w + 8, h: ide.h + 20 }, label: \`HD\${i} · its ribbon: pull it out\`, act: 'plug', z: 14 * u });
    cables.push({ a: { x: X(i * 116 + 88.5), y: Y(H0 + 147) }, da: { x: 0, y: 1 }, ea: 'side', za: 4 * u, sa: [21 * u, 7 * u], b: { x: pw.x + pw.w / 2, y: pw.y + pw.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 9 * u, sb: [pw.w, pw.h], kind: 'molex', sc: u, of: [hid, 'ask-ctl'] });
    tr.push({ pts: [{ x: ide.x + ide.w / 2, y: ide.y + ide.h + 2 * u }, { x: ide.x + ide.w / 2, y: Y(cy + 16 + i * 1.6) }, { x: X(30), y: Y(cy + 16 + i * 1.6) }, { x: X(30), y: Y(cy + 24) }], w: 0.5 });
  }
  // the floppy: its drive in its box, the disk in it; its ribbon (the twist in it) and its power
  const fx = n * 116 - 2, box0 = take(M(fx, H0, 118, 176), 6), dvx = fx + 8, drv = M(dvx, H0, 102, 147);
  SOL({ k: 'fdd', r: box0, drive: drv, id: 'ask-fdd', u, label: \`INDEX.IDX · \${words.length} WORDS · BDP · 2026\` });
  ctl({ id: 'ask-fdd', kind: 'button', r: M(dvx, H0 - 4, 102, 60), label: 'FD0 · eject the disk, or put it back', act: 'eject' });
  const fdc = M(dvx + 7, cy, 48.5, 9), bg = M(dvx + 77, cy + 2, 10.2, 5.1);
  SOL({ k: 'hdr', r: fdc, cols: 17, rows: 2, h: 9 * u, p: 2.54 * u, u, kind: 'box', latch: { x: 0, y: 1 } });
  SOL({ k: 'hdr', r: bg, cols: 4, rows: 1, h: 8.6 * u, kind: 'kk', p: 2.54 * u, u, latch: { x: 0, y: 1 } });
  cables.push({ id: 'ask-fdc', a: { x: X(dvx + 31.5), y: Y(H0 + 147 + 6) }, da: { x: 0, y: 1 }, ea: 'idc', za: 9 * u, b: { x: fdc.x + fdc.w / 2, y: fdc.y + fdc.h / 2 }, db: { x: 0, y: -1 }, eb: 'idc', zb: 10 * u, kind: 'fdc', sc: u, of: ['ask-fdd', 'ask-ctl'], plug: 'b', feeds: 'fdc:0' });
  ctl({ id: 'ask-fdc', kind: 'plug', r: { x: fdc.x - 4, y: fdc.y - 10, w: fdc.w + 8, h: fdc.h + 20 }, label: 'FD0 · its ribbon: pull it out', act: 'plug', z: 14 * u });
  cables.push({ a: { x: X(dvx + 83), y: Y(H0 + 147) }, da: { x: 0, y: 1 }, ea: 'side', za: 4 * u, sa: [11 * u, 5 * u], b: { x: bg.x + bg.w / 2, y: bg.y + bg.h / 2 }, db: { x: 0, y: -1 }, eb: 'top', zb: 2.75 * u, sb: [bg.w, bg.h], kind: 'fan', sc: u, of: ['ask-fdd', 'ask-ctl'] });
  // the controller: its board under its headers, its processor, its ROM of the index, its memory, its display
  const ctlR = take(M(-4, cy - 8, wd, 84), 6), cz = cy + 34;
  P.top.push(T(ctlR.x, ctlR.y + ctlR.h + 14, fitWords('U80 · Z80 · U81 · INDEX ROM · U82 · SRAM · DS80 · WHAT IS SOUGHT', ctlR.w - 24, 'vt'), 'vt'));
  const chips: Array<[number, number, string[]]> = [[6, 52, ['Z80 CPU', 'Z84C0020']], [64, 37, ['INDEX', '27C512']], [107, 37, ['SRAM', '62256']]];
  for (const [cx, cw, mk] of chips) SOL({ k: 'chip', r: M(cx, cz, cw, 15), h: 3.4 * u, legs: 2, n: cw > 40 ? 40 : 28, marks: mk });
  const vf = M(152, cz - 4, Math.min(240, wd - 162), 30), vg: R = { x: vf.x + 4 * u, y: vf.y + 5 * u, w: vf.w - 8 * u, h: vf.h - 11 * u };
  SOL({ k: 'screen', r: vf, glass: vg, id: 'ask-vfd' });
  P.faces.push({ id: 'ask-vfd', ch: 'ask', y: vf.y, kind: 'vfd' });
  for (const [cx] of chips) tr.push({ pts: [{ x: X(cx + 3), y: Y(cz) }, { x: X(cx + 3), y: Y(cz - 6) }, { x: X(148), y: Y(cz - 6) }, { x: X(148), y: Y(cz + 10) }, { x: vf.x, y: Y(cz + 10) }], w: 0.5 });
  SOL({ k: 'carrier', r: ctlR, z: 1.2 * u, u, drills: [[ctlR.x + 4 * u, ctlR.y + 4 * u], [ctlR.x + ctlR.w - 4 * u, ctlR.y + 4 * u], [ctlR.x + 4 * u, ctlR.y + ctlR.h - 4 * u], [ctlR.x + ctlR.w - 4 * u, ctlR.y + ctlR.h - 4 * u]].map(([x, y]) => ({ x, y })), traces: tr, mark: 'BDP-ASK · WORD STORE CONTROLLER · 2 LAYERS · REV 0.21' });
  return ctlR.y + ctlR.h + 40;
}

// ── 07 I/O ───────────────────────────────────────────────────────────────────
function ioCh(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  const ph = narrow ? 300 : 170 * k;
  const pl = take({ x: hw.x, y: hw.y + 40, w: hw.w, h: ph }, 30);
  let springs = '';
  for (let x = pl.x + 20; x < pl.x + pl.w - 20; x += 26) springs += \`M\${n1(x)} \${n1(pl.y)}v-7h10v7M\${n1(x)} \${n1(pl.y + pl.h)}v7h10v-7\`;
  P.top.push(box(pl, 'vb-body', 4), P.solid ? '' : path(springs, 'vb-thin'), T(pl.x, pl.y - 16, 'J1–J4 · THE REAR PLATE · THE WAYS IN · 入出力', 'vt'));
  // the plate, built: a steel panel on four standoffs, the connectors mounted through it face up, its grounding fingers
  // along both edges, a screw at each corner
  const ZP = 9;
  if (P.solid) {
    SOL({ k: 'box', r: pl, h: 3, z: ZP - 3, round: 4 });
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = { x: pl.x + 12 + sx * (pl.w - 24), y: pl.y + 12 + sy * (pl.h - 24) }; SOL({ k: 'cyl', c, r: 6, h: ZP - 3 }); SOL({ k: 'screw', c, s: 0.5, z: ZP }); }
    for (let x = pl.x + 20; x < pl.x + pl.w - 20; x += 26) for (const fy of [pl.y - 6, pl.y + pl.h - 1]) SOL({ k: 'box', r: { x, y: fy, w: 10, h: 7 }, h: 2.2, z: ZP - 1.6, round: 1 });
  }
  if (!narrow) { P.top.push(caution(pl.x + pl.w - 170, pl.y + pl.h + 40, '静電気注意', 'ESD SENSITIVE')); take({ x: pl.x + pl.w - 190, y: pl.y + pl.h + 20, w: 190, h: 40 }); }
  const links: Array<[string, string, Act, string]> = [['J1', 'ASK', { k: 'stop', id: 'about' }, 'Questions, answered from this site'], ...site.social.map((x, i): [string, string, Act, string] => [\`J\${i + 2}\`, x.label.toUpperCase(), { k: 'url', href: x.url }, x.url.replace(/^https?:\\/\\/(www\\.)?/, '').replace(/\\/$/, '')])];
  const kinds = ['2 × 3.5 MM', 'RJ45', 'USB-C × 2', 'HDMI'];
  const slotW = pl.w / (narrow ? 2 : links.length);
  links.forEach(([ref, name, act, note], i) => {
    const col = narrow ? i % 2 : i, row = narrow ? Math.floor(i / 2) : 0;
    const cx = pl.x + slotW * (col + 0.5), cy = pl.y + (narrow ? ph * (0.3 + row * 0.46) : ph * 0.52);
    let g = '';
    if (i === 0) g = [-1, 1].map((s) => box({ x: cx + s * 30 * k - 20 * k, y: cy - 20 * k, w: 40 * k, h: 40 * k }, 'vb-body', 6) + ring(cx + s * 30 * k, cy, 12 * k, 'vb-body') + ring(cx + s * 30 * k, cy, 5 * k)).join('');
    if (i === 1) g = box({ x: cx - 34 * k, y: cy - 28 * k, w: 68 * k, h: 56 * k }, 'vb-body', 3) + box({ x: cx - 12 * k, y: cy + 18 * k, w: 24 * k, h: 10 * k }, 'vb-die') + box({ x: cx - 30 * k, y: cy - 24 * k, w: 10 * k, h: 6 * k }, 'vb-die') + box({ x: cx + 20 * k, y: cy - 24 * k, w: 10 * k, h: 6 * k }, 'vb-die') + path(Array.from({ length: 8 }, (_, q) => \`M\${n1(cx - 21 * k + q * 6 * k)} \${n1(cy - 12 * k)}v\${n1(12 * k)}\`).join(''), 'vb-thin');
    if (i === 2) g = [-1, 1].map((s) => box({ x: cx - 22 * k, y: cy + s * 16 * k - 7 * k, w: 44 * k, h: 14 * k }, 'vb-body', 7 * k) + box({ x: cx - 13 * k, y: cy + s * 16 * k - 2 * k, w: 26 * k, h: 4 * k }, 'vb-die', 2)).join('');
    if (i === 3) g = path(\`M\${n1(cx - 34 * k)} \${n1(cy - 11 * k)}h\${n1(68 * k)}v\${n1(14 * k)}l\${n1(-6 * k)} \${n1(8 * k)}h\${n1(-56 * k)}l\${n1(-6 * k)} \${n1(-8 * k)}z\`, 'vb-body') + path(Array.from({ length: 10 }, (_, q) => \`M\${n1(cx - 26 * k + q * 5.6 * k)} \${n1(cy - 6 * k)}v\${n1(6 * k)}\`).join(''), 'vb-thin');
    const r: R = { x: cx - slotW * 0.4, y: cy - 34 * k, w: slotW * 0.8, h: 68 * k };
    const z0 = P.solid ? ZP : 0;
    // (each as it is made: the jacks' barrels in their housings; the RJ45's shield, its latch's slot and its two
    // lights; the USB-C shells, the tongue in each; the HDMI's tapered shell)
    if (i === 0) for (const sx of [-1, 1]) { SOL({ k: 'box', r: { x: cx + sx * 30 * k - 20 * k, y: cy - 20 * k, w: 40 * k, h: 40 * k }, h: 12, z: z0, round: 6, id: ref }); SOL({ k: 'cyl', c: { x: cx + sx * 30 * k, y: cy }, r: 12 * k, h: 7, z: z0 + 12, top: 'hole', id: ref }); }
    if (i === 1) {
      // its mouth as the plug's: square, the latch's notch under it; the contacts at the floor of it
      const mo: Pt[] = [{ x: cx - 22 * k, y: cy - 18 * k }, { x: cx + 22 * k, y: cy - 18 * k }, { x: cx + 22 * k, y: cy + 12 * k }, { x: cx + 8 * k, y: cy + 12 * k }, { x: cx + 8 * k, y: cy + 19 * k }, { x: cx - 8 * k, y: cy + 19 * k }, { x: cx - 8 * k, y: cy + 12 * k }, { x: cx - 22 * k, y: cy + 12 * k }];
      SOL({ k: 'shroud', id: ref, z: z0, h: 24, pts: [{ x: cx - 34 * k, y: cy - 28 * k }, { x: cx + 34 * k, y: cy - 28 * k }, { x: cx + 34 * k, y: cy + 28 * k }, { x: cx - 34 * k, y: cy + 28 * k }], holes: [], polys: [mo] });
      SOL({ k: 'box', r: { x: cx - 21 * k, y: cy - 17 * k, w: 42 * k, h: 28 * k }, h: 8, z: z0, round: 1 });
      for (let q = 0; q < 8; q++) SOL({ k: 'box', r: { x: cx - 17 * k + q * 4.6 * k, y: cy - 16 * k, w: 2 * k, h: 9 * k }, h: 0.8, z: z0 + 8 });
      for (const sx of [-1, 1]) SOL({ k: 'box', r: { x: cx + sx * 25 * k - 5 * k, y: cy - 25 * k, w: 10 * k, h: 6 * k }, h: 1.2, z: z0 + 24, round: 1 });
    }
    if (i === 2) for (const sy of [-1, 1]) { SOL({ k: 'stadium', r: { x: cx - 22 * k, y: cy + sy * 16 * k - 7 * k, w: 44 * k, h: 14 * k }, h: 8, z: z0, id: ref }); SOL({ k: 'box', r: { x: cx - 13 * k, y: cy + sy * 16 * k - 2 * k, w: 26 * k, h: 4 * k }, h: 1.5, z: z0 + 8, round: 1 }); }
    if (i === 3) {
      const t = (dx: number, dy: number, w2: number, h2: number, sl: number): Pt[] => [{ x: cx - w2 + dx, y: cy - h2 + dy }, { x: cx + w2 + dx, y: cy - h2 + dy }, { x: cx + w2 + dx, y: cy + h2 * 0.3 + dy }, { x: cx + w2 - sl + dx, y: cy + h2 + dy }, { x: cx - w2 + sl + dx, y: cy + h2 + dy }, { x: cx - w2 + dx, y: cy + h2 * 0.3 + dy }];
      SOL({ k: 'shroud', id: ref, z: z0, h: 11, pts: t(0, 0, 34 * k, 11 * k, 6 * k), holes: [], polys: [t(0, 0, 29 * k, 7 * k, 4 * k)] });
      SOL({ k: 'box', r: { x: cx - 24 * k, y: cy - 3 * k, w: 48 * k, h: 4 * k }, h: 6, z: z0, round: 1 });
    }
    if (P.solid) {
      P.top.push(\`<g class="vb-part" data-part="\${ref}">\${g}</g>\`);
      SOL({ k: 'decal', r: { x: cx - slotW * 0.4, y: cy - 54 * k, w: slotW * 0.8, h: 13 }, z: ZP + 0.05, rows: [\`\${ref} · \${name} · \${kinds[i] ?? ''}\`] });
      SOL({ k: 'engr', r: { x: cx - slotW * 0.4, y: cy + 44 * k, w: slotW * 0.8, h: 10 }, z: ZP + 0.05, rows: [clipC(note, Math.floor(slotW / 4.4))] });
    } else P.top.push(\`<g class="vb-part" data-part="\${ref}">\${g}</g>\`, T(cx, cy - 44 * k, \`\${ref} · \${name} · \${kinds[i] ?? ''}\`, 'vt', 'middle'), T(cx, cy + 50 * k, clipC(note, Math.floor(slotW / 5.2)), 'vm', 'middle'));
    part({ id: ref, ref, name, note, r, act });
  });
  let bottom = pl.y + pl.h + 60 * k;
  // the antenna, a meander on its own small board
  const an = take({ x: hw.x, y: bottom, w: Math.min(hw.w, 420 * k), h: 100 * k }, 16);
  let md = \`M\${n1(an.x + 20)} \${n1(an.y + an.h * 0.7)}\`;
  for (let i = 0; i < 14; i++) md += \`V\${n1(an.y + (i % 2 ? an.h * 0.7 : an.h * 0.25))}h\${n1(((an.w - 90) / 14))}\`;
  P.top.push(box(an, 'vb-body', 4), path(md, 'vb-wavei'), ring(an.x + an.w - 34, an.y + an.h / 2, 10, 'vb-body'), ring(an.x + an.w - 34, an.y + an.h / 2, 4), T(an.x, an.y - 9, 'ANT1 · MEANDER · 2.4 GHZ · U.FL', 'vt'));
  bottom = an.y + an.h + 40;
  const lr = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 130 : 140 }, 12);
  P.top.push(listing(lr, 'content.ts', 'social: ['));
  bottom = lr.y + lr.h;
  const rows = links.map(([ref, name, act], i) => ({ cells: [ref, name, kinds[i] ?? ''], href: act.k === 'url' ? act.href : undefined }));
  if (wide) {
    sheet({ x: sz.x, y: sz.y + 10, w: Math.min(sz.w, 420 * k), h: 300 * k }, 'r', 0.012, { kind: 'bom', t: 'Ports', jp: '入出力', head: ['Port', 'Way in', 'Kind'], rows, calls: [['J2', 'LinkedIn'], ['J3', 'Behance'], ['J4', 'Instagram']], foot: 'A row opens it.' });
    sheet({ x: sz.x + sz.w * 0.45, y: sz.y + 300 * k, w: 200 * k, h: 110 }, 'l', -0.05, { kind: 'tag', code: 'J1–J4', jp: '接続', line: 'The ways in', back: ['J1 · ASK', 'J2 · LINKEDIN', 'J3 · BEHANCE', 'J4 · INSTAGRAM'] });
  } else {
    sheet({ x: sz.x + 6, y: bottom - 30, w: sz.w * 0.92, h: 280 }, 'r', 0.012, { kind: 'bom', t: 'Ports', jp: '入出力', head: ['Port', 'Way in', 'Kind'], rows, foot: 'A row opens it.' });
  }
  return bottom;
}

// ── 08 RULES ─────────────────────────────────────────────────────────────────
const RULES: Array<[string, string]> = [['+3V3', 'Three inks: paper, ink and red'], ['+5V0', 'One weight'], ['+12V', 'No picture is ever cropped'], ['+1V8', 'Motion is the work moving'], ['+2V5', 'No gradient, anywhere']]; // (the fifth, 2026-11-29: "gradiente é uma coisa que não pode existir nesse site em lugar nenhum")
function pwrCh(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  const sc = take({ x: hw.x, y: hw.y + 40, w: hw.w, h: narrow ? 70 + 90 + RULES.length * 70 + 10 : 300 * k }, 20);
  const out: string[] = [];
  const midY = sc.y + (narrow ? 70 : sc.h * 0.36);
  const step = narrow ? sc.w / 3.2 : sc.w / 7;
  let x = sc.x + 10;
  // in: the plug, the fuse, the transformer, the bridge, the bulk capacitor
  out.push(ring(x + 8, midY - 12, 5, 'vb-body'), ring(x + 8, midY + 12, 5, 'vb-body'), T(x, midY - 26, 'J0 · 48 V IN'));
  out.push(path(\`M\${n1(x + 13)} \${n1(midY - 12)}H\${n1(x + step * 0.6)}M\${n1(x + 13)} \${n1(midY + 12)}H\${n1(x + step * 1.3)}\`, 'vb-wavei'));
  out.push(box({ x: x + step * 0.6, y: midY - 18, w: step * 0.4, h: 12 }, 'vb-body', 6), path(\`M\${n1(x + step * 0.6)} \${n1(midY - 12)}h\${n1(step * 0.4)}\`, 'vb-thin'), T(x + step * 0.6, midY - 24, 'F1 · 10 A'));
  x += step * 1.3;
  let coil = '';
  for (let i = 0; i < 4; i++) coil += \`M\${n1(x)} \${n1(midY - 24 + i * 12)}a6 6 0 0 1 0 12\`;
  let coil2 = '';
  for (let i = 0; i < 4; i++) coil2 += \`M\${n1(x + 26)} \${n1(midY - 24 + i * 12)}a6 6 0 0 0 0 12\`;
  out.push(path(\`M\${n1(x - step * 0.3)} \${n1(midY - 12)}H\${n1(x)}V\${n1(midY - 24)}M\${n1(x)} \${n1(midY + 24)}V\${n1(midY + 12)}H\${n1(x - step * 0.02)}\`, 'vb-wavei'), path(coil + coil2, 'vb-wavei'), path(\`M\${n1(x + 11)} \${n1(midY - 30)}v60M\${n1(x + 15)} \${n1(midY - 30)}v60\`, 'vb-thin'), T(x - 4, midY - 36, narrow || step < 120 ? 'T1' : 'T1 · 48:12'));
  x += 26;
  const bx = x + step * 0.5;
  const dio = (x1: number, y1: number, x2: number, y2: number) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a); return path(\`M\${n1(x1)} \${n1(y1)}L\${n1(x2)} \${n1(y2)}M\${n1(mx - 5 * c - 5 * s)} \${n1(my - 5 * s + 5 * c)}L\${n1(mx + 5 * c)} \${n1(my + 5 * s)}L\${n1(mx - 5 * c + 5 * s)} \${n1(my - 5 * s - 5 * c)}ZM\${n1(mx + 5 * c - 5 * s)} \${n1(my + 5 * s + 5 * c)}L\${n1(mx + 5 * c + 5 * s)} \${n1(my + 5 * s - 5 * c)}\`, 'vb-wavei'); };
  const dt = 30;
  out.push(path(\`M\${n1(x)} \${n1(midY - 24)}H\${n1(bx)}V\${n1(midY - dt)}M\${n1(x)} \${n1(midY + 24)}H\${n1(bx)}V\${n1(midY + dt)}\`, 'vb-wavei'));
  out.push(dio(bx - dt, midY, bx, midY - dt), dio(bx, midY + dt, bx + dt, midY), dio(bx - dt, midY, bx, midY + dt), dio(bx, midY - dt, bx + dt, midY), T(bx - dt, midY - dt - 8, 'BR1'));
  x = bx + dt + step * 0.4;
  out.push(path(\`M\${n1(bx + dt)} \${n1(midY)}H\${n1(x)}V\${n1(midY + 14)}M\${n1(x - 12)} \${n1(midY + 14)}h24M\${n1(x - 12)} \${n1(midY + 22)}q12 -6 24 0M\${n1(x)} \${n1(midY + 22)}V\${n1(midY + 40)}M\${n1(x - 10)} \${n1(midY + 40)}h20M\${n1(x - 6)} \${n1(midY + 44)}h12M\${n1(x - 2)} \${n1(midY + 48)}h4\`, 'vb-wavei'), narrow ? T(x - 14, midY + 44, 'C1 · 4700 µF', 'vm', 'end') : T(x + 16, midY + 20, 'C1 · 4700 µF'));
  // (on a phone the capacitor stands by the board's edge: its name goes under the bridge, on its left)
  // the regulators, a rail each, every rail a rule of the house
  const busX = x, regX = narrow ? sc.x + 20 : x + step * 0.8, regW = Math.min(110 * k, step * 1.1);
  const ry0 = narrow ? midY + 90 : sc.y + 16, rgap = narrow ? 70 : (sc.h - 32) / RULES.length;
  out.push(path(\`M\${n1(busX)} \${n1(midY)}H\${n1(narrow ? sc.x + 6 : regX - 30)}V\${n1(ry0 + 14 + (RULES.length - 1) * rgap)}\`, 'vb-wavei'));
  RULES.forEach(([rail, rule], i) => {
    const ry = ry0 + i * rgap;
    // (a buck a rail from the 12 V bus, the 12 V itself through an electronic fuse: no linear regulator drops 12 V to
    // 1.8 at these currents, and none makes 12 from 12)
    out.push(path(\`M\${n1(narrow ? sc.x + 6 : regX - 30)} \${n1(ry + 14)}H\${n1(regX)}\`, 'vb-wavei'), box({ x: regX, y: ry, w: regW, h: 30 }, 'vb-body', 2), T(regX + 6, ry + 12, \`U\${71 + i} · \${rail === '+12V' ? 'EFUSE' : 'BUCK'}\`, 'vm'), T(regX + 6, ry + 24, 'IN  GND  OUT', 'vm'));
    const fx = regX + regW + 40, fl = Math.min(sc.x + sc.w - fx - 10, 380 * k);
    out.push(path(\`M\${n1(regX + regW)} \${n1(ry + 14)}H\${n1(fx)}\`, 'vb-wavei'), path(\`M\${n1(fx)} \${n1(ry + 4)}h\${n1(fl - 12)}l12 10l-12 10h\${n1(-(fl - 12))}z\`, 'vb-body'), T(fx + 8, ry + 18, fitWords(\`\${rail} · \${plain(rule)}\`, fl - 24, 'vt'), 'vt'));
  });
  P.top.push(\`<g class="vb-part" data-part="psu">\${out.join('')}</g>\`, T(sc.x, sc.y - 16, 'PS1 · THE REGULATORS · 48 V FROM THE SPINE, ITS RAILS THE HOUSE RULES · 電源', 'vt'));
  if (!narrow) P.top.push(caution(sc.x + 24, midY + 90, '感電注意', 'SHOCK'));
  part({ id: 'psu', ref: 'PS1', name: 'THE RULES', note: RULES.map(([, r]) => r).join(' · '), r: sc });
  let bottom = sc.y + sc.h + 50;
  // the same, as parts, under it and named as in it: the isolated stage (J0, F1, T1, BR1, C1), then a stage a rail, its
  // controller, its coil and its output capacitor
  const pr = take({ x: hw.x, y: bottom, w: hw.w, h: 150 * k }, 10);
  if (narrow) {
    for (let i = 0; i < 3; i++) { const xx = pr.x + (i * pr.w) / 3; if (i % 2 === 0) P.top.push(inductor({ x: xx + 10, y: pr.y + 20, w: 62 * k, h: 62 * k }, \`L\${80 + i} · 10 µH\`)); else P.top.push(can(xx + 44 * k, pr.y + 52 * k, 30 * k, \`C\${80 + i} · 1000 µF\`)); }
  } else {
    const yc = pr.y + 60 * k, lab = (x0: number, t: string) => P.top.push(T(x0, pr.y + pr.h - 8, t, 'vm'));
    const j0: R = { x: pr.x, y: yc - 22 * k, w: 30 * k, h: 44 * k };
    P.top.push(box(j0, 'vb-body', 1)); SOL({ k: 'tblock', r: j0, n: 2, u: 1.4 }); lab(j0.x, 'J0 · 48 V');
    // fed straight off the spine beside it: a clamp on the bars, its pair into the terminal
    { const bd = P.board; if (bd) { SOL({ k: 'box', r: { x: bd.x + 3, y: yc - 6, w: 22, h: 12 }, h: 4, z: 26, round: 1.2 }); for (const bx of [bd.x + 7.5, bd.x + 16.5]) SOL({ k: 'screw', c: { x: bx, y: yc }, s: 0.18, z: 30 }); P.cables.push({ a: { x: bd.x + 25, y: yc }, da: { x: 1, y: 0 }, ea: 'none', za: 28, b: { x: j0.x + j0.w * 0.3, y: yc }, db: { x: -1, y: 0 }, eb: 'none', zb: 17, kind: 'pair', sc: 2.2, of: ['psu', 'psu'] }); } }
    const f1: R = { x: j0.x + 70 * k, y: yc - 9 * k, w: 56 * k, h: 18 * k };
    P.top.push(box(f1, 'vb-body', 9 * k)); SOL({ k: 'stadium', r: f1, h: 12 }); lab(f1.x, 'F1 · 10 A');
    const t1: R = { x: f1.x + f1.w + 40 * k, y: yc - 40 * k, w: 90 * k, h: 80 * k };
    P.top.push(box(t1, 'vb-body', 2));
    SOL({ k: 'box', r: t1, h: 10, round: 2 });
    SOL({ k: 'box', r: { x: t1.x + 8 * k, y: t1.y + 14 * k, w: t1.w - 16 * k, h: t1.h - 28 * k }, h: 18, z: 10, round: 2, top: 'coil' });
    for (const sy of [t1.y + 4 * k, t1.y + t1.h - 12 * k]) SOL({ k: 'box', r: { x: t1.x + 14 * k, y: sy, w: t1.w - 28 * k, h: 8 * k }, h: 4, z: 10, round: 1 });
    lab(t1.x, 'T1 · 48:12 · PLANAR');
    const br1: R = { x: t1.x + t1.w + 40 * k, y: yc - 18 * k, w: 36 * k, h: 36 * k };
    P.top.push(box(br1, 'vb-body', 1)); SOL({ k: 'chip', r: br1, h: 5, legs: 2, n: 4, marks: ['BR1', 'SYNC'] }); lab(br1.x, 'BR1');
    const c1 = { x: br1.x + br1.w + 52 * k, y: yc };
    SOL({ k: 'cyl', c: c1, r: 28 * k, h: 44, top: 'vent' }); P.top.push(ring(c1.x, c1.y, 28 * k + 2, 'vb-body')); lab(c1.x - 28 * k, 'C1 · 4700 µF');
    // the rails' stages: each its controller, its coil and its output capacitor; the 12 V its fuse chip only
    const rx0 = c1.x + 60 * k, rw = (pr.x + pr.w - rx0) / RULES.length;
    RULES.forEach(([rail], i) => {
      const x0 = rx0 + i * rw, u = { x: x0, y: yc - 12 * k, w: 24 * k, h: 24 * k };
      P.top.push(box(u, 'vb-body', 1)); SOL({ k: 'chip', r: u, h: 2, legs: 4, n: 12, marks: [\`U\${71 + i}\`] });
      if (rail !== '+12V') {
        P.top.push(inductor({ x: x0 + 34 * k, y: yc - 24 * k, w: 48 * k, h: 48 * k }, ''));
        const cc = { x: x0 + 34 * k + 48 * k + 22 * k, y: yc };
        SOL({ k: 'cyl', c: cc, r: 14 * k, h: 26, top: 'vent' }); P.top.push(ring(cc.x, cc.y, 14 * k + 2, 'vb-body'));
      } else SOL({ k: 'chip', r: { x: x0 + 40 * k, y: yc - 8 * k, w: 30 * k, h: 16 * k }, h: 1.5, legs: 2, n: 8, marks: ['EFUSE'] });
      lab(x0, \`U\${71 + i} · \${rail} · \${rail === '+12V' ? 'EFUSE' : 'BUCK'}\`);
    });
    P.trace.push(\`<path class="vb-trace" d="M\${n1(j0.x + j0.w)} \${n1(yc)}H\${n1(f1.x)}M\${n1(f1.x + f1.w)} \${n1(yc)}H\${n1(t1.x)}M\${n1(t1.x + t1.w)} \${n1(yc)}H\${n1(br1.x)}M\${n1(br1.x + br1.w)} \${n1(yc)}H\${n1(c1.x - 28 * k)}M\${n1(c1.x + 28 * k)} \${n1(yc + 30 * k)}H\${n1(pr.x + pr.w - 10)}"/>\`);
  }
  bottom = pr.y + pr.h + 30;
  const lr = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 130 : 150 }, 12);
  P.top.push(listing(lr, 'main.ts', 'const isReduced'));
  bottom = lr.y + lr.h;
  const ruleNote: SheetKind = { kind: 'note', no: 'EN-08', subj: 'House rules', jp: '規則', notes: [...RULES.map(([, r]) => \`\${r}.\`), 'Nothing here is needed to read the site.'] };
  if (wide) {
    sheet({ x: sz.x + sz.w - Math.min(sz.w, 400 * k), y: sz.y + 20, w: Math.min(sz.w, 400 * k), h: 380 * k }, 'l', -0.014, ruleNote);
    sheet({ x: sz.x, y: sz.y - 10, w: 124 * k, h: 470 * k }, 't', 0.012, { kind: 'strip', jp: '電源規則', en: 'Rails', rows: RULES.map(([rail, r]) => [rail, r.split(':')[0]] as [string, string]) });
  } else {
    sheet({ x: sz.x + 6, y: bottom - 30, w: sz.w * 0.92, h: 360 }, 'l', -0.012, ruleNote);
  }
  return bottom;
}

// ── 09 VERSO ─────────────────────────────────────────────────────────────────
function versoCh(hw: R, sz: R, k: number, wide: boolean, narrow: boolean): number {
  // the map of the panel, drawn after it is all laid out (build), with the window's place on it
  const mr = take({ x: hw.x, y: hw.y + 40, w: wide ? hw.w * 0.3 : hw.w * 0.4, h: (wide ? 380 : 300) * k }, 24);
  P.map = { r: mr, s: 0 };
  P.top.push(T(mr.x, mr.y - 12, 'THE PANEL · WHERE THE WINDOW IS', 'vt'));
  // the revisions, and the live window of the verso's own source
  const rv = take({ x: mr.x + mr.w + 50 * k, y: mr.y, w: hw.x + hw.w - (mr.x + mr.w + 50 * k), h: 110 }, 12);
  const cols = [0, 44 / rv.w, 112 / rv.w];
  P.top.push(box(rv, 'vb-body', 2), path(\`M\${n1(rv.x)} \${n1(rv.y + 20)}H\${n1(rv.x + rv.w)}\${[1, 2, 3, 4].map((i) => \`M\${n1(rv.x)} \${n1(rv.y + 20 + i * 18)}H\${n1(rv.x + rv.w)}\`).join('')}\${cols.slice(1).map((c) => \`M\${n1(rv.x + rv.w * c)} \${n1(rv.y)}V\${n1(rv.y + rv.h)}\`).join('')}\`, 'vb-thin'),
    T(rv.x + 6, rv.y + 14, 'REV', 'vm'), T(rv.x + rv.w * cols[1] + 6, rv.y + 14, 'DATE', 'vm'), T(rv.x + rv.w * cols[2] + 6, rv.y + 14, 'WHAT', 'vm'),
    T(rv.x + 6, rv.y + 33, rev(), 'vm'), T(rv.x + rv.w * cols[1] + 6, rv.y + 33, today(), 'vm'), T(rv.x + rv.w * cols[2] + 6, rv.y + 33, fitWords('VERSO · HARDWARE THAT WORKS · EVERY PART PRESSED DOES SOMETHING', rv.w * (1 - cols[2]) - 12), 'vm'));
  const lr = take(narrow ? { x: hw.x, y: mr.y + mr.h + 40, w: hw.w, h: 150 } : { x: rv.x, y: rv.y + rv.h + 40, w: rv.w, h: mr.y + mr.h - (rv.y + rv.h + 40) }, 12);
  P.top.push(listing(lr, 'verso.ts', 'export function openVerso'));
  part({ id: 'rom', ref: 'ROM', name: 'SOURCE', note: 'The code of this drawing, running', r: lr });
  // the source that runs is read on a screen: a graphic LCD in its frame, the lines in dots (verso.ts scrolls them)
  SOL({ k: 'screen', r: lr, glass: { x: lr.x + 10, y: lr.y + 12, w: lr.w - 20, h: lr.h - 24 }, id: 'rom-lcd' });
  let bottom = Math.max(mr.y + mr.h, lr.y + lr.h) + 60;
  const lr2 = take({ x: hw.x, y: bottom, w: hw.w, h: narrow ? 150 : 200 }, 12);
  P.top.push(listing(lr2, 'versoblocks.ts', 'export function lay'));
  bottom = lr2.y + lr2.h;
  // the bench it is made on: a programmer, the drawing's ROM in its ZIF socket (its lever down, locked), its controller,
  // its supply for the programming voltage, its port to the machine that writes it; what it writes is this drawing
  if (wide && P.solid) {
    const pg = take({ x: hw.x + hw.w * 0.28, y: bottom + 70 * k, w: 520 * k, h: 230 * k }, 16), at = (x: number, y: number, w: number, h: number): R => ({ x: pg.x + x * k, y: pg.y + y * k, w: w * k, h: h * k });
    P.top.push(box(pg, 'vb-body', 6), T(pg.x, pg.y - 12, \`PG1 · THE BENCH PROGRAMMER · IT WRITES THIS DRAWING TO ITS ROM · REV \${rev()}\`, 'vt'));
    SOL({ k: 'carrier', r: pg, z: 10, u: k, drills: [[pg.x + 10 * k, pg.y + 10 * k], [pg.x + pg.w - 10 * k, pg.y + 10 * k], [pg.x + 10 * k, pg.y + pg.h - 10 * k], [pg.x + pg.w - 10 * k, pg.y + pg.h - 10 * k]].map(([x, y]) => ({ x, y })), traces: [], mark: 'BDP-PG1 · UNIVERSAL PROGRAMMER · 48 PIN ZIF' });
    // the ZIF socket: its body, its two rows of contacts' windows, its lever along its side, down; the chip in it
    const zf = at(30, 40, 230, 92), zz = 10 + 1.2 * k;
    SOL({ k: 'box', r: zf, h: 9, z: zz - 1.2, round: 2 });
    for (const yy of [zf.y + 8 * k, zf.y + zf.h - 14 * k]) for (let i = 0; i < 20; i++) SOL({ k: 'box', r: { x: zf.x + 26 * k + i * 9.6 * k, y: yy, w: 5 * k, h: 6 * k }, h: 0.4, z: zz + 7.8, round: 0.6 });
    SOL({ k: 'cyl', c: { x: zf.x + 12 * k, y: zf.y + zf.h - 8 * k }, r: 6 * k, h: 10, z: zz - 1.2 });
    SOL({ k: 'box', r: { x: zf.x + 8 * k, y: zf.y + 4 * k, w: 8 * k, h: zf.h - 12 * k }, h: 4, z: zz + 8, round: 4 * k });
    SOL({ k: 'cyl', c: { x: zf.x + 12 * k, y: zf.y + 6 * k }, r: 5 * k, h: 5, z: zz + 8 });
    SOL({ k: 'chip', r: { x: zf.x + 22 * k, y: zf.y + 18 * k, w: zf.w - 30 * k, h: zf.h - 36 * k }, h: 4, z: zz + 8.4, legs: 2, n: 40, marks: ['BDP-VERSO', \`27C4096 · REV \${rev()}\`], big: true, id: 'pgrom' });
    part({ id: 'pgrom', ref: 'U1', name: 'THE DRAWING’S ROM', note: 'This drawing, written to a chip', r: zf });
    // its controller, its crystal, its programming supply (a boost and its coil), its USB-C to the host
    SOL({ k: 'chip', r: at(300, 40, 54, 54), h: 2, z: zz, legs: 4, n: 32, marks: ['PG · MCU', 'VPP 12.5 V'] });
    SOL({ k: 'stadium', r: at(300, 104, 34, 11), h: 4, z: zz });
    SOL({ k: 'box', r: at(380, 40, 40, 40), h: 10, z: zz, round: 3, top: 'coil' });
    SOL({ k: 'cyl', c: { x: pg.x + 400 * k, y: pg.y + 112 * k }, r: 14 * k, h: 20, z: zz, top: 'vent' });
    SOL({ k: 'chip', r: at(430, 46, 24, 24), h: 1.4, z: zz, legs: 4, n: 12, marks: ['BOOST'] });
    const uc = at(470, 140, 36, 22);
    SOL({ k: 'stadium', r: uc, h: 9, z: zz });
    SOL({ k: 'box', r: { x: uc.x + 6 * k, y: uc.y + 8 * k, w: uc.w - 12 * k, h: 6 * k }, h: 1.2, z: zz + 9, round: 1 });
    // its lights: busy, verified
    for (const [i, t] of [['0', 'BUSY'], ['1', 'VERIFIED']] as Array<[string, string]>) { const c = { x: pg.x + (300 + Number(i) * 60) * k, y: pg.y + 160 * k }; SOL({ k: 'led', c, id: \`pg-led\${i}\` }); P.lights.push({ id: \`pg-led\${i}\`, ch: 'verso', y: c.y, p: i === '0' ? 0 : 3 }); SOL({ k: 'engr', r: { x: c.x + 8 * k, y: c.y - 4 * k, w: 50 * k, h: 8 * k }, z: zz + 0.05, rows: [t] }); }
    SOL({ k: 'decal', r: at(30, 150, 230, 14), z: zz + 0.05, rows: ['READ · BLANK · WRITE · VERIFY · LOCK'] });
    bottom = pg.y + pg.h + 30;
  }
  const vtitle: SheetKind = { kind: 'title', no: 'BDP-0009', t: 'Verso', jp: '裏面', d: 'This drawing: its map, its revisions, its source, and his name on it.', calls: [['rom', 'The source, running']], block: true, sheet: '2 OF 2' };
  if (wide) {
    const a: R = { x: sz.x + 6, y: sz.y + 10, w: Math.min(sz.w - 6, 460 * k), h: 640 * k };
    sheet(a, 'b', 0.012, vtitle);
    sheet({ x: sz.x + sz.w * 0.3, y: a.y + 600 * k, w: 360 * k, h: 300 * k }, 'l', -0.02, { kind: 'note', no: \`ECN-\${rev()}\`, subj: \`Revision \${rev()}\`, jp: '変更通知', notes: ['The back of the site, drawn as hardware.', 'Every chapter of the site, a board.', 'Tracing paper, in three dimensions.'] });
  } else {
    sheet({ x: sz.x + 6, y: bottom - 30, w: sz.w * 0.92, h: 520 }, 'b', 0.012, vtitle);
  }
  return bottom;
}
`;export{e as default};