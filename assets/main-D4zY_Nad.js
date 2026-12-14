var e=`import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';
import './drafts'; // a case still being made, in the dev server only and only when asked for: before anything reads the cases
import { site, home, story, cases, experiments, studies, live, notes, tools, work, articles, contact, people, places, resume, type CaseId, type Media, type Tool, type Live } from './content';
import { stageHigh } from './uistage';
import { mountAsk, OPEN } from './askui';
import type { Act } from './ask';
import { diagramHtml, fitDiagram } from './diagram';
import { track } from './track';
import { isGraph, isUnder, underOf } from './flow';
import { coverSvg, COVER_A } from './artcover';
import { mountLive } from './artlive';
import { watchRims, rimOf } from './corners';
import backstageData from './backstage.json';
import reelData from './reel.json';
import { fontMetrics, type FontMetrics } from './typeset';
import { makeGrid, pack, hang, stack, workRank, workKeys, workRowsFor, areaOf, WORK_COLS, WORK_ROWS, type Cell, type Grid, type Hang, type Shape } from './layout';
import { COMPACT } from './need';
import { glide, grow, type Glide } from './glide';

// The page has three kinds of sheet.
//   home    the story: a cover, then chapters from now back to the start
//   work    everything, in three runs: cases and films, sites that run, studies
//   a case  a legend that stays, and a gallery that scrolls on the grid
// A piece that is not a case opens a sheet of its own: a card held to it by a
// leader line, saying what it is. A site among them can be run, whole.
// Every sheet is drawn the way its back is drawn: the grid shows in the
// margins, empty modules are outlined, and a tag follows the pointer and reads
// off what it is over.
type View = 'home' | 'work' | 'articles' | 'contact' | 'article' | CaseId;
type Pt = { x: number; y: number };
/** keep: the band of its height that its subject never leaves, as fractions from its top, measured over the whole
    film (scripts/import-media.mjs): a picture out to the window's edges may be cut top and foot outside it, never inside. */
type Fact = { folder: string; file: string; bytes: number; w: number; h: number; dur?: number; ow?: number; oh?: number; cut: string; keep?: [number, number] };

const CASE_IDS = Object.keys(cases) as CaseId[];
const isCase = (v: string | null | undefined): v is CaseId => !!v && (CASE_IDS as string[]).includes(v);
/** The case a name opens: itself, or the first project of a company the story names ('uber'). */
/** A company's own mark, painted in the ink of the page, so it reads on paper and on ink alike. Where marks stand
    side by side they are evened by eye (--mo): a long one a little lower, a compact one a little taller. */
const MARK_RATIO: Record<string, number> = { uber: 926.906 / 321.777, ebay: 1000 / 400.751, microsoft: 337.6 / 72, nubank: 263.842 / 145.567, wolffolins: 140 / 22 };
/** How tall a mark stands beside the others where they are shown large, so that none looks larger: near one amount
    of ink each (a height of 1 / √(proportion × how much of its box is ink)), then set by eye. */
const MARK_OPT: Record<string, number> = { uber: 0.95, ebay: 1.13, microsoft: 0.8, nubank: 1 };
// (the mark's address is written whole: a url() carried by a custom property is read against the stylesheet that uses
// it, which in the built site is assets/, and there the marks were not found: seen on the published site, 2026-11-28)
const markHtml = (m: string) => { const r = MARK_RATIO[m] ?? 3; return \`<span class="ch-mark" aria-hidden="true" style="--mk:url(\${new URL(\`media/marks/\${m}.svg\`, document.baseURI).href});--mr:\${r.toFixed(3)};--mo:\${MARK_OPT[m] ?? 1}"></span>\`; };

const caseOf = (v: string | null | undefined): CaseId | null => (isCase(v) ? v : (v && CASE_IDS.find((c) => cases[c].group === v)) || null);
const SCAN = 560; // one pass of the scan line, in milliseconds
const backstage = backstageData as unknown as Record<string, Fact>;

const params = new URLSearchParams(location.search);
const compactMQ = matchMedia(COMPACT);
/** A tablet upright: the desk's template, but a third of the sheet is too narrow for a rail of notes beside the story. */
const uprightMQ = matchMedia('(min-width: 760px) and (max-width: 1023px) and (min-height: 560px)');
const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
const hoverMQ = matchMedia('(hover: hover) and (pointer: fine)');
const isCompact = () => compactMQ.matches;
const isReduced = () => reducedMQ.matches || params.has('nomotion');
const hasHover = () => hoverMQ.matches;
const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const centerOf = (r: DOMRect): Pt => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** A sentence set large breaks where its sense does. \`||\` in its words marks a line of sense and \`|\` a lesser break,
    for where that line does not fit; a sentence without marks breaks after its full stops, then after its commas.
    Each part stands whole on a line while the measure holds it (.u, styles.css); \`head\` opens the first and \`tail\`
    closes the last, inside them, so that a mark never stands on a line of its own. */
const sense = (t: string, tail = '', head = ''): string => {
  const marked = t.includes('|'), cut = (s: string, re: RegExp) => s.replace(re, '$1\\u0000').split('\\u0000');
  const lines = (marked ? t.split(/\\s*\\|\\|\\s*/) : cut(t, /([.!?])\\s+/g)).map((l) => (marked ? l.split(/\\s*\\|\\s*/) : cut(l, /([,;:])\\s+/g)));
  return lines.map((us, i) => \`<span class="u">\${us.map((u, k) => {
    const x = (i + k ? '' : head) + esc(u) + (i === lines.length - 1 && k === us.length - 1 ? tail : '');
    return us.length > 1 ? \`<span class="u">\${x}</span>\` : x;
  }).join(' ')}</span>\`).join(' ');
};
const Q_O = '<span class="q-o" aria-hidden="true">“</span>', Q_C = '<span class="q-c" aria-hidden="true">”</span>'; // a quotation's marks
const num = (v: number, d = 2) => String(Number(v.toFixed(d)));
/** A sign's ball: a disc, and in it the arrow of the way on. d: 1 to the right, -1 to the left. */
const ball = (d: 1 | -1) => \`<svg class="ball" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24"/><path d="M12.5 24H35M26 15l9 9-9 9"\${d < 0 ? ' transform="rotate(180 24 24)"' : ''}/></svg>\`;
const factOf = (src: string): Fact | undefined => backstage[src.replace(/^media\\//, '')];
/** A drawing of a product that works, with its own ways to walk it (Dotetsu's bench, its graphs, its counts, the scene
    Cinema 4D receives): it takes the whole sheet, as a stage does. */
// A drawing across the whole sheet: one with a list of its own beside what it shows (Dotetsu's sixty-eight graphs), or
// columns of words set on the grid's own columns (its counts, its Cinema 4D scene), or a film drawn in lines (the
// Beacon's box). A single window with its words over and under it (the bench, the way out) stays on the body: across
// the sheet it is held by its height and floats in paper (Braz, 2026-11-27: "tenha inteligência para saber o que deve
// ser deslocado ou não, esse aqui ficou péssimo").
const isWire = (k: string | undefined) => !!k && (k === 'dt-graphs' || k === 'dt-index' || k === 'dt-c4d' || k === 'beacon-pack');
const SHARP = 1.5; // a picture is never set wider than its own pixels and half again: past that it is soft
const HEAD_LINES = 7.27; // the tallest head of a case, in lines of the reading size: what every opening picture is sized under
// Proportions (Braz, 2026-11-26: "manter um padrão de proporção em todas as imagens hero de todos os cases, e alguma
// regra de proporção nas demais"). The picture a case opens on is 16:9, always, cut from its middle (or its
// \`position\`). Every other picture stands in one of six: 2:1, 16:9, 3:2, 1:1, 4:5, 2:3, the nearest, where that cuts
// no more than an eighth of it; one further off (a band of type, a strip, a panorama) keeps its own. What must stay
// whole keeps its own too: a recording of a screen, a sheet with its edge, a film in a drawn device, posters in a
// row, sheets cut from one slide, a run's pictures.
const HERO_A = 16 / 9, SCALE = [2, 16 / 9, 3 / 2, 1, 4 / 5, 2 / 3], CUT = 0.125;
const HEROES = new WeakSet<Media>(), WHOLE = new WeakSet<Media>();
const snapOf = (m: Media, a: number) => {
  if (HEROES.has(m)) return HERO_A;
  if (m.whole || m.edge || m.device || m.three || m.frames || WHOLE.has(m)) return a;
  let best = a, d = Infinity;
  for (const k of SCALE) { const e = Math.abs(Math.log(k / a)); if (e < d) { d = e; best = k; } }
  return 1 - Math.min(a, best) / Math.max(a, best) <= CUT ? best : a;
};
/** The proportion and width of a file as it is served: as it stands on the page (snapOf), and the width of the part
    of the file that shows. */
const shapeOf = (m: Media): Shape => {
  // on a phone each line of a panel of words stands over its meaning, which may take two lines: room for them
  if (m.kind === 'words') return { a: isCompact() ? Math.min(m.a ?? 2.4, G.W / ((m.lines?.length ?? 1) * 3.2 * G.lh)) : m.a ?? 2.4, px: 1e5, span: m.span, text: true };
  if (m.kind === 'quote') return { a: 4, px: 1e5, span: [12, 2], text: true }; // its rows are measured when it is laid out
  if (m.kind === 'run') return { a: 2, px: 1e5, span: [12, 8], text: true }; // and a run's from its pictures
  if (m.kind === 'diagram') return { a: isCompact() ? (m.a ?? 0.8) : 2, px: 1e5, span: m.span };
  const f = factOf(m.src);
  if (!f && m.da) return { a: m.da, px: 2000, span: m.full ? [12, isCompact() ? 6 : 8] : m.span, three: m.three }; // a file with no facts says its own proportion
  const w = f?.ow ?? f?.w ?? 1600, h = f?.oh ?? f?.h ?? 1000, a = snapOf(m, w / h);
  return { a, px: a < w / h ? h * a : w, span: m.full ? [12, isCompact() ? 6 : 8] : m.span, three: m.three };
};
/** The widest a picture or a film may stand; anything else is drawn, and has no such width. */
const sharpOf = (m: Media): number => (m.kind === 'image' || m.kind === 'video') ? SHARP * (shapeOf(m).px ?? 1e5) : Infinity;
/** How many figures open a section: three sheets hung in a row when the first three are posters, else one. */
const leadOf = (figs: Fig[]) => (figs.length >= 3 && figs.slice(0, 3).every((f) => f.m.three) ? 3 : 1);
/** Every case opens on its picture: the first figure of its first section, where that is one. */
const heroOf = (figs: Fig[]) => figs.length > 0 && leadOf(figs) === 1 && !['words', 'quote', 'run'].includes(figs[0].m.kind);
const stillOf = (m: Media) => (m.kind === 'video' ? m.poster ?? m.src : m.src);
const minutes = (s: number) => \`\${Math.floor(s / 60)}:\${pad(Math.round(s % 60))}\`;

// ── The model ─────────────────────────────────────────────────────────────────
// Figures are numbered through a case, across its sections.

interface Fig { m: Media; sec: number; n: number }
interface Model { id: CaseId; figs: Fig[]; from: number[]; to: number[]; multi: boolean }
const MODELS = {} as Record<CaseId, Model>;
for (const id of CASE_IDS) {
  const figs: Fig[] = [], from: number[] = [], to: number[] = [];
  cases[id].sections.forEach((s, si) => {
    from.push(figs.length + 1);
    for (const m of s.media) figs.push({ m, sec: si, n: figs.length + 1 });
    to.push(figs.length);
  });
  MODELS[id] = { id, figs, from, to, multi: cases[id].sections.length > 1 };
  const f0 = figs.filter((f) => f.sec === 0);
  if (heroOf(f0) && (f0[0].m.kind === 'image' || f0[0].m.kind === 'video')) HEROES.add(f0[0].m);
  // sheets cut from one slide, and what they stand beside; a run's pictures
  figs.forEach((f, i) => { if (f.m.beside) { WHOLE.add(f.m); if (figs[i - 1]) WHOLE.add(figs[i - 1].m); } for (const it of f.m.items ?? []) WHOLE.add(it); });
}

/** What hangs on the Work sheet: a case, or a section of one under its own name. */
interface Tile { key: string; of: CaseId; sec: number; num: string; label: string; cover: Media; count: number }
const TILES: Tile[] = CASE_IDS.flatMap((id): Tile[] => {
  const c = cases[id];
  const own = c.sections.map((s, i) => ({ s, i })).filter(({ s }) => s.tile);
  if (!own.length || c.company) {
    const s = c.sections[0];
    return [{ key: id, of: id, sec: -1, num: c.index, label: c.name, cover: c.thumb ?? s.thumb ?? s.media[s.cover ?? 0], count: MODELS[id].figs.length }];
  }
  return own.map(({ s, i }) => ({ key: \`\${id}/\${s.id}\`, of: id, sec: i, num: \`\${c.index}.\${i + 1}\`, label: s.title, cover: s.thumb ?? s.media[s.cover ?? 0], count: s.media.length }));
}).sort((a, b) => workRank(a.key) - workRank(b.key));
/** The runs of the Work sheet: one, the cases with the studies among them. */
type WSec = 'cases';
/** What else hangs there: studies and films, which open nothing; and the sites that run, which hang nowhere now but
    keep the sheet a name in the story opens ({{mai|…}}). A study seen more than once has \`frames\` after its first. */
interface Piece { key: string; sec: WSec | 'live'; obj: number; title: string; of: string; kind: string; media: Media; note?: string; live?: Live; frames?: Media[]; about?: { text: string; by: string; url: string } }
/** What the rows of W.1 name (layout.ts). */
const named = new Set(workKeys());
const PIECES: Piece[] = [
  ...live.map((l): Piece => ({ key: \`l/\${l.id}\`, sec: 'live', obj: 0, title: l.name, of: l.of, kind: l.path ? 'Site, live' : 'Site', media: l.film ? { kind: 'video', src: \`media/\${l.film}.mp4\`, poster: l.film.startsWith('live/') ? \`media/\${l.film}-film.jpg\` : \`media/\${l.film}.jpg\`, caption: l.name, whole: true } : { kind: 'image', src: l.still, caption: l.name }, note: l.line, live: l })),
  ...experiments.map((e): Piece => ({ key: \`s/\${e.id}\`, sec: 'cases', obj: 0, title: e.title, of: 'Study', kind: 'Render', media: e.src.endsWith('.mp4') ? { kind: 'video', src: e.src, poster: e.src.replace(/\\.mp4$/, '.jpg'), caption: e.title } : { kind: 'image', src: e.src, caption: e.title },
    frames: e.more.map((src): Media => (src.endsWith('.mp4') ? { kind: 'video', src, poster: src.replace(/\\.mp4$/, '.jpg'), caption: e.title } : { kind: 'image', src, caption: e.title })), about: e.about })),
  ...work.pieces.map((p): Piece => ({ key: \`p/\${p.key}\`, sec: 'cases', obj: 0, title: p.title ?? p.media.caption, of: p.of, kind: p.kind ?? 'Film', media: p.media, note: p.note, frames: p.frames, live: p.live ? live.find((l) => l.id === p.live) : undefined })),
];
/** Everything on the Work sheet, in the order it is read. */
// W.1 is the table of rows in layout.ts: a picture, a tile or a film, and right after it the text under it ('t:').
// A case the table does not name hangs after it, with its text. One more figure of a case ('#n', '@file') is the
// story's: it hangs on the home, never here.
interface Item { key: string; sec: WSec; media: Media; kind: 'tile' | 'text' | 'more' | 'piece'; tile?: Tile; piece?: Piece; fig?: number }
const tileByKey = new Map(TILES.map((t) => [t.key, t]));
const sectionOf = (t: Tile) => cases[t.of].sections[Math.max(0, t.sec)];
/** The reel on the cover (reel.json): its cuts in order, each the film of one figure of a case or the film a case
    is shown by on Work (then it opens the case at its top), where it starts in the reel, how long it runs, and its
    act: the kind of work it shows. A film no case shows still keeps its time, unnamed. */
interface Cut { t?: Tile; piece?: string; name?: string; fig: number; m: Media; at: number; dur: number }
const CUTS: Cut[] = [];
{
  let at = 0;
  for (const c of reelData.cuts) {
    const src = \`media/\${c.src}.\${'still' in c && c.still ? 'jpg' : 'mp4'}\`, id = CASE_IDS.find((k) => MODELS[k].figs.some((f) => f.m.src === src));
    const f = id && MODELS[id].figs.find((x) => x.m.src === src), t = id && TILES.find((x) => x.of === id);
    const own = TILES.find((x) => x.cover.src === src);
    // A film made for the reel and shown nowhere else names its case and what it is (\`case\`, \`caption\`): it opens the
    // case at its top.
    const named = 'case' in c && c.case ? TILES.find((x) => x.key === c.case) : undefined;
    // A study names its piece on Work (\`piece\`): pressed, it opens Work there.
    const study = 'piece' in c && c.piece ? PIECES.find((x) => x.key === c.piece) : undefined;
    if (study) CUTS.push({ piece: study.key, name: study.title, fig: 0, m: { kind: 'image', src, caption: 'caption' in c ? String(c.caption) : study.kind }, at, dur: c.dur });
    else if (t && f) CUTS.push({ t, fig: f.n, m: f.m, at, dur: c.dur });
    else if (own) CUTS.push({ t: own, fig: 0, m: own.cover, at, dur: c.dur });
    else if (named) CUTS.push({ t: named, fig: 0, m: { kind: 'video', src, caption: 'caption' in c ? String(c.caption) : named.label }, at, dur: c.dur });
    at += c.dur;
  }
}
const REEL_DUR = reelData.cuts.reduce((s, c) => s + c.dur, 0);
const REEL_A = reelData.size[0] / reelData.size[1];
/** Selected work: the cases the cover's row runs through, in its order. */
const PICKS: Tile[] = story.selected.keys.flatMap((k) => { const t = tileByKey.get(k), own = story.selected.covers[k]; return t ? [own ? { ...t, cover: own } : t] : []; });
/** What a case is called on the home: the name selected work gives it, or its own. */
const homeName = (t: Tile) => story.selected.names[t.key] ?? t.label;
/** What a cut of the reel is called: its case as the story names it, or a study's own title. */
const cutName = (c: Cut) => (c.t ? homeName(c.t) : c.name ?? '');
/** A key as Work and the story name it: a tile, the text under a tile or a film ('t:'), one of a case's figures ('#n', counted from 0
    across the whole case), or a piece. */
function itemOf(k: string): Item | undefined {
  if (k.startsWith('t:')) {
    const t = tileByKey.get(k.slice(2)), p = t ? undefined : PIECES.find((x) => x.key === k.slice(2));
    return t ? { key: k, sec: 'cases', media: t.cover, kind: 'text', tile: t } : p ? { key: k, sec: 'cases', media: p.media, kind: 'text', piece: p } : undefined;
  }
  // A picture by its file ('key@uber/77/103'): one of the case's figures, or one picture of a run, with the run's number.
  const at = /^(.+)@(.+)$/.exec(k);
  if (at) {
    const t = tileByKey.get(at[1]), src = \`media/\${at[2]}.jpg\`;
    for (const f of t ? MODELS[t.of].figs : []) {
      const hit = f.m.src === src ? f.m : f.m.items?.find((x) => x.src === src);
      if (t && hit) return { key: k, sec: 'cases', media: hit, kind: 'more', tile: t, fig: f.n };
    }
    return undefined;
  }
  const m = /^(.+)#(\\d+)$/.exec(k);
  if (m) {
    const t = tileByKey.get(m[1]), f = t && MODELS[t.of].figs[Number(m[2])];
    return t && f ? { key: k, sec: 'cases', media: f.m, kind: 'more', tile: t, fig: f.n } : undefined;
  }
  const t = tileByKey.get(k);
  if (t) return { key: k, sec: 'cases', media: t.cover, kind: 'tile', tile: t };
  const p = PIECES.find((x) => x.key === k);
  return p ? { key: k, sec: 'cases', media: p.media, kind: 'piece', piece: p } : undefined;
}
const ITEMS: Item[] = [
  ...workKeys().flatMap((k): Item[] => { const it = itemOf(k); return it ? [{ ...it, sec: 'cases' }] : []; }),
  ...TILES.filter((t) => !named.has(t.key)).flatMap((t): Item[] => [{ key: t.key, sec: 'cases', media: t.cover, kind: 'tile', tile: t }, { key: \`t:\${t.key}\`, sec: 'cases', media: t.cover, kind: 'text', tile: t }]),
];
/** The kinds of work (content.ts, work.kinds): each a set of Work's keys ('s/*' is every study), and the one on show
    (Braz, 2026-12-01: the island's Work opens them on the pointer; a kind pressed shows Work with only its pieces). */
const KINDS = work.kinds.map((k) => ({ ...k, set: new Set(ITEMS.filter((it) => it.kind !== 'text').map((it) => it.key).filter((key) => k.keys.includes(key) || (k.keys.includes('s/*') && key.startsWith('s/')))) }));
const kindOf = (id: string | null | undefined) => KINDS.find((k) => k.id === id) ?? null;
let workKind: string | null = null;
/** Whether a key of Work (a piece, or the text under one) is shown with the kind on show. */
const inKindOf = (id: string | null, key: string) => { const k = kindOf(id); return !k || k.set.has(key.replace(/^t:/, '')); };
const inKind = (key: string) => inKindOf(workKind, key);
const HUNG_ALL = ITEMS.filter((it) => it.kind !== 'text').length;
// The pieces are numbered as they are read, like objects in a catalogue.
ITEMS.forEach((it, i, all) => { if (it.kind === 'piece' && it.piece) it.piece.obj = all.slice(0, i + 1).filter((x) => x.kind === 'piece').length; });
/** What hangs on Work: its pictures, without the texts under them. */
const HUNG = ITEMS.filter((it) => it.kind !== 'text').length;
const objOf = (p: Piece) => \`OBJ. \${pad(p.obj)}\`;
const liveOf = (id: string) => live.find((l) => l.id === id);
const toolOf = (id: string | undefined): Tool | undefined => tools.find((t) => t.id === id);

// ── Render ────────────────────────────────────────────────────────────────────

/** The title of a sheet that scrolls: its name in capitals, a module high, and a line at its foot.
    On a phone the title stands at the top of the legend instead. */
const titleOf = (name: string, line: string) => \`<header class="c-title"><h2 class="tt">\${esc(name)}</h2><p class="tt-k">\${esc(line)}</p></header>\`;
const yearOf = (id: CaseId) => cases[id].meta.find(([k]) => k === 'Years')?.[1].replace(/^\\D*/, '') ?? cases[id].meta.find(([k]) => k === 'Status')?.[1] ?? '';

/** A case's credits: its words as they are, and a person with a place of their own (content \`people\`) as a way there
    (its arrow held to the name's last word, never alone at the start of a line). */
const credited = (t: string) => Object.entries(people).reduce((h, [name, url]) => h.split(esc(name)).join(\`<a href="\${esc(url)}" target="_blank" rel="noopener">\${esc(name)}\\u00a0↗</a>\`), esc(t));
/** A text of the story: its words as they are, and a name in {{id|Label}} as a button. */
/** A name with a site of its own (content.ts, places) opens it wherever it is printed in words that are not already
    a way somewhere: an escaped string in, its names as links out. */
const placed = (html: string) => Object.entries(places).reduce((h, [name, url]) => h.split(esc(name)).join(\`<a href="\${esc(url)}" target="_blank" rel="noopener">\${esc(name)}</a>\`), html);
// (a word that opens a thing is a button, and a line may break after a button: the mark that follows it, a comma, a
// full stop, is held to it, or it starts the next line by itself. Found on a phone's lead, 2026-11-29.)
const richText = (t: string) => placed(esc(t)).replace(/\\{\\{([\\w/]+)\\|([^}]+)\\}\\}/g, (_m, id: string, label: string) => \`<button class="trigger" type="button" data-trigger="\${id}">\${label}</button>\`).replace(/(<button class="trigger"[^>]*>[^<]*<\\/button>)([,.;:!?)’”]+)/g, '<span class="nb">$1$2</span>');

const shortName = (f: string) => {
  const dot = f.lastIndexOf('.');
  const stem = dot > 0 ? f.slice(0, dot) : f;
  return stem.length > 14 ? \`\${stem.slice(0, 10)}…\${dot > 0 ? f.slice(dot) : ''}\` : f;
};
const megabytes = (b: number) => (b >= 1e6 ? \`\${(b / 1e6).toFixed(1)} MB\` : \`\${Math.round(b / 1e3)} KB\`);
const timecode = (s: number) => (Number.isFinite(s) ? \`\${pad(Math.floor(s / 60))}:\${(s % 60).toFixed(1).padStart(4, '0')}\` : '00:00.0');

/** A figure: the picture, its number, and one line of caption under it. */
function renderFig(f: Fig): string {
  const m = f.m, fact = factOf(m.src);
  if (m.kind === 'words') {
    // Lines rebuilt in the page's own type: each at title size, on its rule; the few words that went under each in
    // small type are left out (Braz, 2026-11-27: "sem subtitles, quero deixar mais limpo"), kept in the content.
    return \`<div class="fig" data-fig="\${f.n}"><figure class="plate words" data-kind="words" aria-label="Figure \${f.n}. \${esc(m.caption)}">\` +
      \`<div class="wd">\${(m.lines ?? []).map(([big]) => \`<p class="wd-l"><span class="wd-b">\${esc(big)}</span></p>\`).join('')}</div>\` +
      \`<span class="tab" aria-hidden="true">\${pad(f.n)}</span></figure><p class="f-cap"><span class="t">\${esc(m.caption)}</span><span class="k"></span></p></div>\`;
  }
  if (m.kind === 'run') {
    // A row of pictures that runs sideways while its frame stands: the one in the middle the largest, a rule under them.
    const its = m.items ?? [];
    return \`<div class="fig run" data-fig="\${f.n}"><figure class="plate run" data-kind="run" aria-label="Figure \${f.n}. \${esc(m.caption)}, \${its.length} pictures"><div class="rn-pin">\` +
      \`<div class="rn-track">\${its.map((x, j) => \`<span class="rn-it" data-a="\${num(shapeOf(x).a, 4)}"\${x.edge ? ' data-edge' : ''}><img src="\${x.src}" alt="\${esc(x.caption)}" loading="lazy" decoding="async" draggable="false"><span class="tab" aria-hidden="true">\${pad(f.n)}.\${pad(j + 1)}</span></span>\`).join('')}</div>\` +
      \`<div class="rn-foot"><p class="rn-now"><span class="n"></span><span class="t"></span></p><div class="rn-rule" style="--n:\${its.length}"><ol aria-hidden="true">\${its.map((_, j) => \`<li><span class="n">\${pad(j + 1)}</span></li>\`).join('')}</ol><i class="rn-ph" aria-hidden="true"></i></div></div>\` +
      \`</div></figure><p class="f-cap"><span class="t">\${esc(m.caption)}</span><span class="k"></span></p></div>\`;
  }
  if (m.kind === 'quote') {
    // A sentence said in review, set as the story sets its quotations: capitals, red marks, whose words under them.
    return \`<div class="fig" data-fig="\${f.n}"><figure class="plate quote" data-kind="quote" aria-label="Figure \${f.n}. \${esc(m.caption)}"><div class="q-in"><blockquote class="say q">\${sense(m.caption, Q_C, Q_O)}</blockquote>\` +
      \`<figcaption class="q-from"><span class="n">—</span> \${esc(story.name)}\${m.from ? \`, \${esc(m.from)}\` : ''}</figcaption></div></figure></div>\`;
  }
  if (m.kind === 'diagram') {
    // A drawing that works: it is drawn once its cell is known, and runs while it is in view.
    return \`<div class="fig" data-fig="\${f.n}"><figure class="plate diagram" data-kind="diagram" aria-label="Figure \${f.n}. \${esc(m.caption)}">\${diagramHtml(m)}<span class="tab" aria-hidden="true">\${pad(f.n)}</span></figure>\` +
      \`<p class="f-cap"><span class="t">\${esc(m.caption)}</span><span class="k"></span></p></div>\`;
  }
  if (m.frames) {
    // A poster that changes in place: the sheet on show and, under it, the one to come (series). Its label names
    // the sheet on show and keeps the width of the longest, so the caption beside it never moves.
    return \`<div class="fig" data-fig="\${f.n}"><figure class="plate" data-kind="image" data-series data-src="\${m.src}" data-edge tabindex="0" role="button" aria-label="Figure \${f.n}. \${esc(m.caption)}: \${m.frames.length} sheets, one after another. Press for the next.">\` +
      \`<img src="\${m.src}" alt="" loading="lazy" decoding="async" draggable="false"><img alt="" decoding="async" draggable="false"><span class="tab" aria-hidden="true">\${pad(f.n)}</span></figure>\` +
      \`<p class="f-cap" data-series><span class="t">\${esc(m.caption)}</span><span class="k" style="--kw:\${Math.max(...m.frames.map((x) => x[1].length))}ch">\${esc(m.frames[0][1])}</span></p></div>\`;
  }
  const inner = m.kind === 'video'
    ? \`<video src="\${m.src}\${m.start ? \`#t=\${m.start}\` : ''}" poster="\${m.poster ?? ''}" muted loop playsinline preload="none"></video>\`
    : \`<img src="\${m.src}" alt="" loading="lazy" decoding="async" draggable="false">\`;
  const kind = m.tag ?? '';
  return \`<div class="fig" data-fig="\${f.n}"><figure class="plate" data-host="plate" data-kind="\${m.kind}" data-src="\${m.src}"\${m.whole ? ' data-whole' : ''}\${m.edge ? ' data-edge' : ''}\${m.arrive ? ' data-arrive' : ''} aria-label="Figure \${f.n}. \${esc(m.caption)}"\${m.position ? \` style="--pos:\${m.position}"\` : ''}>\` +
    \`\${inner}<span class="tab" aria-hidden="true">\${pad(f.n)}</span></figure>\` +
    \`<p class="f-cap"><span class="t">\${esc(m.caption)}</span><span class="k">\${esc(kind)}</span></p></div>\`;
}

/** A live tool: a bar, and a frame that stays empty until it is run. */
/** The monitor a site stands in, wherever it stands (device.ts, desk): its screen in CSS pixels and its address. */
/** A play button: a disc and a triangle, drawn. */
const PLAY = \`<svg class="s-pl" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19.5"/><path d="M16 12.5 28 20 16 27.5Z"/></svg>\`;
/** A site that runs here: its screen in its own proportion, a still of the site and a play button, until it is run;
    then the site itself on that screen, rendered at the screen's own width and scaled to it. Full gives it the page. */
function renderStage(t: Tool, si: number): string {
  const inner = \`\${t.still ? \`<img class="s-poster" src="\${t.still}" alt="" loading="lazy" decoding="async" draggable="false">\` : ''}\` +
    \`<button class="s-start" type="button" aria-label="Run \${esc(t.name)} live">\${PLAY}</button>\`;
  // The screen first, its bar under it as a figure's caption.
  return \`<div class="stage" data-tool="\${t.id}" data-sec="\${si}" role="group" aria-label="\${esc(t.name)}, live">\` +
    \`<div class="s-body"><div class="s-mon">\${inner}</div>\` +
    \`<iframe title="\${esc(t.name)}, live" allow="autoplay; fullscreen; clipboard-write" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>\` +
    \`<div class="s-bar"><span class="s-tab">\${esc(t.name)} · \${esc(t.status)}</span><span class="s-acts"><button class="s-run" type="button" aria-pressed="false">Run live</button><button class="s-full" type="button" aria-pressed="false">Full</button><a href="\${t.url}" target="_blank" rel="noopener">Open ↗</a></span></div></div>\`;
}

/** A part of the case template that is not written yet: shown as a slot to fill, or not at all. */
const slot = (what: string) => (site.slots ? \`<span class="slot"><span class="sl-k">TO WRITE</span> \${esc(what)}</span>\` : '');
/** A case, told by the template. A head: labels, the name and what it was, the facts and the
    projects. Then every project the same way: its head, an overview in four parts, a live tool
    if it has one, the main picture, its story beside notes, its other pictures, what it changed. */
function renderCase(id: CaseId): string {
  const c = cases[id], M = MODELS[id];
  const at = CASE_IDS.indexOf(id);
  const prev = cases[CASE_IDS[(at + CASE_IDS.length - 1) % CASE_IDS.length]], next = cases[CASE_IDS[(at + 1) % CASE_IDS.length]];
  const metaOf = (k: string) => c.meta.find(([x]) => x === k)?.[1] ?? '';
  const role = metaOf('Role') || metaOf('Status');
  const facts = c.meta.map(([k, v]) => \`<div><dt>\${esc(k)}</dt><dd>\${esc(v)}</dd></div>\`).join('');
  // Every case opens the same way: its number and mark, its name and what it was, its facts; then its picture. The
  // index of a case in chapters is the bar's.
  const head = \`<header class="k-head"><div class="kh-in">\` +
    // a partner's mark beside the company's, × between (Uber Rebrand 2018 with Wolff Olins, 2026-11-29)
    \`<div class="k-l"><p class="k-n">CASE \${c.index}</p>\${c.mark && c.partner ? \`<p class="k-ms" role="img" aria-label="\${esc(c.company ?? c.name)} with \${esc(c.partner.name)}">\${markHtml(c.mark)}<span class="k-x" aria-hidden="true">×</span>\${markHtml(c.partner.mark).replace('class="ch-mark"', 'class="ch-mark k-pm"')}</p>\` : c.mark ? markHtml(c.mark) : ''}</div>\` +
    \`<div class="k-t"><h2 class="tt">\${esc(c.name)}</h2><p class="ps">\${esc(c.description)}</p></div>\` +
    \`<div class="k-f"><dl class="sp-rows">\${facts}</dl></div></div></header>\`;
  // With the slots off, a part that is not written yet is left out, and its place closes up. A case in
  // chapters asks for its overview once, in the first, and for its impact once, wherever it is written.
  const told = c.sections.some((x) => x.impact?.length);
  // A case in one part does not say its name twice: its band is the rule alone.
  const one = c.sections.length === 1;
  let si0 = 0;
  const cell = (k: string, v: string | undefined, hint: string) => (v || (site.slots && si0 === 0) ? \`<div class="ov"><p class="ov-k">\${k}</p><p class="ov-v">\${v ? esc(v) : slot(hint)}</p></div>\` : '');
  const projects = c.sections.map((s, si) => {
    si0 = si;
    const t = toolOf(s.tool), figs = M.figs.filter((f) => f.sec === si), ov = s.overview ?? {};
    // On a phone a long story keeps two paragraphs under the main picture and the rest stand among the other
    // pictures; on a desk the whole story stands in its column.
    const words = s.text ?? [], lead = words.length > 3 ? words.slice(0, 2) : words, aside = words.length > 3 ? words.slice(2) : [];
    const over = cell('Context', ov.context, 'The problem, for whom, and why it mattered.') + (ov.role || !role ? cell('Role', ov.role, 'Your role, and who you worked with.') : '') + (ov.approach ? cell('Approach', ov.approach, '') : '') + cell('Outcome', ov.outcome, 'What shipped, and what changed.');
    const heroFig = si === 0 && heroOf(figs) ? renderFig(figs[0]) : '';
    return heroFig + \`<header class="k-sec" data-sec="\${si}"\${si ? ' data-rule' : ''}\${one ? ' data-one' : ''}><div class="ks-in"><p class="ks-n">\${c.index}.\${si + 1}</p><div class="ks-t"><h3 class="ks-h">\${esc(s.title)}</h3></div></div></header>\` +
      (over ? \`<div class="k-over" data-sec="\${si}"><div class="ko-in">\${over}</div></div>\` : '') +
      (t ? renderStage(t, si) : '') +
      (heroFig ? '' : figs.slice(0, leadOf(figs)).map(renderFig).join('')) +
      (s.quote ? \`<div class="k-state" data-sec="\${si}"><div class="kx-in"><p class="say kx">\${sense(s.quote[0])}</p><p class="q-from">\${esc(s.quote[1])}</p></div></div>\` : '') +
      (words.length || (site.slots && !s.shown) ? \`<div class="k-text" data-sec="\${si}"><div class="kt-in">\${words.length ? words.map((x, k) => \`<p class="ps"\${k >= lead.length ? ' data-aside' : ''}>\${esc(x)}</p>\`).join('') : \`<p class="ps">\${slot('The story, from the problem to the result, in three to six paragraphs.')}</p>\`}</div></div>\` : '') +
      \`<div class="k-note" data-sec="\${si}"><div class="kn-in"><dl class="sp-rows">\${s.credits ? \`<div><dt>With</dt><dd>\${credited(s.credits)}</dd></div>\` : ''}\${t ? \`<div><dt>Live</dt><dd><a href="\${t.url}" target="_blank" rel="noopener">\${esc(t.name)} ↗</a></dd></div>\` : ''}\${s.paper ? \`<div><dt>Paper</dt><dd><a href="\${s.paper}" target="_blank" rel="noopener">The working paper ↗</a></dd></div>\` : ''}</dl>\${(s.lists ?? []).map(([lt, rows]) => \`<div class="kn-l"><p class="kn-t">\${esc(lt)}</p><dl>\${rows.map(([w, m]) => \`<div><dt>\${esc(w)}</dt><dd>\${esc(m)}</dd></div>\`).join('')}</dl></div>\`).join('')}</div></div>\` +
      figs.slice(leadOf(figs)).map(renderFig).join('') +
      aside.map((x, k) => \`<div class="k-para" data-sec="\${si}" data-p="\${k}"><div class="kt-in"><p class="ps">\${esc(x)}</p></div></div>\`).join('') +
      (s.impact?.length || (site.slots && !told && si === 0) ? \`<div class="k-impact" data-sec="\${si}"><div class="ki-in"><p class="ov-k">Impact</p><div class="ki-v">\${s.impact?.length ? s.impact.map(([n, l]) => \`<div class="ki-c"><p class="say kn">\${esc(n)}</p><p class="ki-t">\${esc(l)}</p></div>\`).join('') : \`<p>\${slot('One to three numbers, and what each one measures.')}</p>\`}</div></div></div>\` : '');
  }).join('');
  return \`<div class="view case" data-view="\${id}"><div class="pan k-scroll" tabindex="-1"><div class="c-gallery k-grid">\${head}\${projects}
    <footer class="c-end c-turn"><div class="tn-in"><button type="button" class="tn-b" data-case-go="-1" aria-label="Previous case: \${prev.index} \${esc(prev.name)}">\${ball(-1)}<span class="tn-w"><span class="tn-n">\${prev.index}</span><span class="tn-t">\${esc(prev.name)}</span></span></button><button type="button" class="tn-all" data-go="work">All \${esc(work.title.toLowerCase())}</button><button type="button" class="tn-b" data-case-go="1" aria-label="Next case: \${next.index} \${esc(next.name)}"><span class="tn-w"><span class="tn-n">\${next.index}</span><span class="tn-t">\${esc(next.name)}</span></span>\${ball(1)}</button></div></footer>
  </div></div></div>\`;
}

const still = (m: Media) => m.kind === 'video'
  ? \`<video src="\${m.src}\${m.start ? \`#t=\${m.start}\` : ''}" poster="\${m.poster ?? ''}" muted loop playsinline preload="none" aria-hidden="true"></video>\`
  : \`<img src="\${m.src}" alt="" loading="lazy" decoding="async" draggable="false">\`;
const pos = (m: Media) => (m.position ? \` style="--pos:\${m.position}"\` : '');
/** A piece of Work, wherever it hangs: a tile that opens its case, one more of its figures, the text under a picture, or a piece with a sheet. */
function itemHtml({ kind, sec: run, tile: t, piece: p, media: md, fig }: Item): string {
  if (kind === 'text') {
    // Under a picture on Work: its name, which opens it, one line on what it is, then its labels: where it was
    // made in a square one, what was made in round ones.
    const under = (key: string, open: string, name: string, line: string, where: string | undefined, scope: string[], step = '') =>
      \`<article class="w-text" data-text="\${key}"><div class="wt-in"><h3 class="wt-t">\${open ? \`<button type="button" \${open}>\${esc(name)}</button>\` : \`<span>\${esc(name)}</span>\`}</h3>\${step}\` +
      (line ? \`<p class="wt-b">\${placed(esc(line))}</p>\` : '') +
      \`<p class="wt-k">\${where ? \`<span class="w">\${placed(esc(where))}</span>\` : ''}\${scope.map((s) => \`<span>\${esc(s)}</span>\`).join('')}</p></div></article>\`;
    if (t) {
      const c = cases[t.of], sec = sectionOf(t);
      // What was made: the project's own words, else the case's. Three labels beside a place, four without one.
      const scope = (c.scope ?? c.meta.find(([k]) => k === 'Scope')?.[1] ?? '').split(' · ').filter(Boolean).slice(0, c.where ? 3 : 4);
      // One line on Work: what the project is. The case tells the rest.
      return under(t.key, \`data-tile-open="\${t.key}"\`, t.label, c.company ? c.description : c.line ?? sec.line ?? c.description, c.where, scope);
    }
    const q = p!;
    // A study or a film is shown, not opened: its name, what it is; the name hangs its sheet from it, as the picture
    // does. One with more pictures has, at the right of its name, under its picture's right edge, where it is among
    // them and a ball that shows the next.
    const n = (q.frames?.length ?? 0) + 1;
    const step = n > 1 ? \`<p class="w-step"><span class="n">1/\${n}</span><button class="b3-ball w-next" type="button" data-step="\${q.key}" aria-label="\${esc(q.title)}: the next of its \${n} pictures">\${ball(1)}</button></p>\` : '';
    return under(q.key, \`data-piece-open="\${q.key}" aria-haspopup="dialog"\`, q.title, q.note ?? '', q.of, [q.kind], step);
  }
  if (kind === 'more' && t) {
    return \`<button class="w-more" type="button" data-tile="\${t.key}" data-fig="\${fig}" aria-label="\${esc(md.caption)}. Figure \${fig} of \${esc(cases[t.of].name)}. Open the case there.">\` +
      \`<span class="t-img"\${pos(md)} data-a="\${num(shapeOf(md).a, 3)}">\${still(md)}</span><span class="t-cap"><span class="t">\${esc(md.caption)}</span><span class="k">Fig. \${pad(fig ?? 0)}</span></span></button>\`;
  }
  if (t) {
    const c = cases[t.of];
    const k = \`\${c.company ? \`\${c.company} · \` : t.sec >= 0 ? \`\${c.name} · \` : ''}\${t.count} fig. →\`;
    return \`<button class="tile" type="button" data-tile="\${t.key}" aria-label="\${esc(c.name)}\${t.sec >= 0 ? \`, \${esc(t.label)}\` : ''}. \${t.count} figures. Open the case.">\` +
      \`<span class="t-img"\${pos(t.cover)} data-a="\${num(shapeOf(t.cover).a, 3)}">\${still(t.cover)}<span class="tab" aria-hidden="true">\${t.num}</span></span>\` +
      \`<span class="t-cap"><span class="t">\${esc(t.label)}</span><span class="k">\${esc(k)}</span></span></button>\`;
  }
  const q = p!;
  // A study or a film among the cases is a showcase: it stands, it plays, it opens nothing. One seen more than once
  // holds its pictures one over another and changes in place (the studies' posters, below).
  const layers = (q.frames ?? []).map((m) => (m.kind === 'video'
    ? \`<video class="wf" src="\${m.src}" poster="\${m.poster ?? ''}" muted playsinline preload="none" aria-hidden="true" hidden></video>\`
    : \`<img class="wf" src="\${m.src}" alt="" loading="lazy" decoding="async" draggable="false" hidden>\`)).join('');
  // Under the pointer it comes up a fifth larger to be looked at (styles.css); pressed, it hangs its sheet beside it:
  // what it is, in a published source's words and whose (content.ts, the studies), or in his (specOfPiece).
  const img = \`<span class="t-img"\${pos(q.media)} data-a="\${num(shapeOf(q.media).a, 3)}">\${still(q.media)}\${layers}<span class="tab o" aria-hidden="true">\${objOf(q)}</span></span>\`;
  return \`<figure class="w-piece" data-piece="\${q.key}" data-w1 tabindex="0"\${layers ? \` data-frames="\${(q.frames?.length ?? 0) + 1}"\` : ''} aria-label="\${esc(q.title)}, \${esc(q.kind.toLowerCase())}">\` + img +
    \`<figcaption class="t-cap"><span class="t">\${esc(q.title)}</span><span class="k">\${esc(q.of)}</span></figcaption></figure>\`;
}

/** The kinds of work as buttons, each with how many pieces it holds, and All at the end (the island's and Work's). */
function kindButtons(cls: string, slot = false): string {
  // (the island's card holds each row's words in a slot of their own, .ik-r, which they come down into: setKinds)
  const one = (id: string, label: string, n: number, i: number) => \`<button class="\${cls}" type="button" data-wkind="\${id}" aria-pressed="false" style="--i:\${i}">\${slot ? '<span class="ik-r">' : ''}<span class="l">\${esc(label)}</span><span class="n">\${n}</span>\${slot ? '</span>' : ''}</button>\`;
  return KINDS.map((k, i) => one(k.id, k.label, k.set.size, i)).join('') + one('', 'All', HUNG_ALL, KINDS.length);
}
/** Work: its title, then one run: the cases, with the studies and films among them, each over its text. */
function renderWork(): string {
  const body = ITEMS.map((it) => itemHtml(it)).join('');
  return \`<div class="view work" data-view="work"><div class="pan w-scroll" tabindex="-1">
    <div class="c-gallery w-grid">
      <header class="w-head"><div class="c-title"><h2 class="tt">\${esc(work.title)}</h2></div></header>
      <div class="w-intro"><div class="wi-in"><p class="ps">\${esc(work.intro)}</p><p class="wi-k" role="group" aria-label="Kinds of work">\${kindButtons('wk')}</p></div></div>\${body}
      <footer class="c-end"><div class="e-in"><span class="e-k">End of \${esc(work.title)}</span><button type="button" data-jump-wsec="cases">Back to the top ↑</button><button type="button" data-go="home">Return to the \${esc(home.title.toLowerCase())}</button></div></footer>
    </div>
  </div></div>\`;
}


/** A date as the rows say it: Oct 19, 2026. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayOf = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return \`\${MONTHS[m - 1]} \${d}, \${y}\`; };
/** Articles, set as a magazine sets its contents (Braz, 2026-11-27: "tinhamos q ter thumbnail, grid organizada"): the
    title and his line under it; the newest piece as the lead, its picture on two thirds of the sheet and its words
    beside it; the two after it side by side; the rest three to a row. Each is its picture over its number, where and
    when, and its title; the lead and the two after it add a sentence of it. Every picture is the piece's cover cut to
    16:9 in the file (scripts/import-articles.mjs), so a row stands level. A piece opens on its page here. */
const artHref = (id: string) => \`?s=articles/\${id}\`;
/** Two to a line, always (Braz, 2026-11-28: "deixe sempre 2 em 2 a grid, nada de um grande, 2, e depois 3"). */
const artKind = (_i: number) => 'half';
function renderArticles(): string {
  const tiles = articles.list.map((a, i) => {
    const kind = artKind(i);
    const line = kind !== 'third' && (a.line || a.note) ? \`<span class="at-x">\${a.line ? \`“\${esc(a.line)}”\` : esc(a.note ?? '')}</span>\` : '';
    return \`<li class="at" data-at="\${i}" data-kind="\${kind}"><a class="at-a" href="\${artHref(a.id)}" data-art="\${a.id}">\` +
      // its cover, drawn by rule from what the piece is about (artcover.ts), in place of the picture it was published with
      \`<span class="at-pic" style="--a:\${num(COVER_A, 4)}">\${coverSvg(a, i + 1, { hidden: true })}</span>\` +
      \`<span class="at-w"><span class="at-k"><span class="n">\${pad(i + 1)}</span><span>\${esc(a.venue)}\${a.kind ? \` · \${esc(a.kind)}\` : ''}</span><span>\${esc(dayOf(a.date))}</span></span>\` +
      \`<span class="at-t\${kind === 'lead' ? ' say' : ''}">\${kind === 'lead' ? sense(a.title) : esc(a.title)}</span>\${line}</span></a></li>\`;
  }).join('');
  return \`<div class="view articles" data-view="articles"><div class="pan a-scroll" tabindex="-1"><div class="c-gallery a-grid">\` +
    \`<header class="a-head"><div class="c-title"><h2 class="tt">\${esc(articles.title)}</h2></div></header>\` +
    \`<div class="a-intro"><div class="ai-in"><p class="ps">\${esc(articles.intro)}</p></div></div>\` +
    \`<ol class="a-list" aria-label="\${esc(articles.title)}">\${tiles}</ol>\` +
    \`<footer class="c-end"><div class="e-in"><span class="e-k">End of \${esc(articles.title)}</span><button type="button" data-a-top>Back to the top ↑</button><button type="button" data-go="home">Return to the \${esc(home.title.toLowerCase())}</button></div></footer>\` +
    \`</div></div></div>\`;
}

/** Contact: the title; his portrait in black and white, his name and where he is under it; beside it his sentence set
    large, what he is open to, a row to each under a hairline, then the way to write: the address set large, where he
    posts (Braz, 2026-11-27: "a página de contact também está deprimente… quero usar a minha foto… em pb"). */
/** About, in Contact's place (2026-11-28): the title; his portrait beside a sentence of who; his story a part to a place,
    each its name and years in the margin and his words on the body; Experience, the résumé the home kept until then;
    what he is open to and the way to write. */
function renderContact(): string {
  const rows = contact.open.map((x, i) => \`<li class="co"><p class="co-n">\${pad(i + 1)}</p><h3 class="co-t">\${esc(x.t)}</h3><p class="co-x">\${esc(x.d)}</p></li>\`).join('');
  const links = site.social.map((x) => \`<a href="\${x.url}" target="_blank" rel="noopener">\${esc(x.label)} ↗</a>\`).join('');
  const part = (x: (typeof contact.parts)[number], i: number) => \`<section class="ab-p" data-ab="\${i}"\${x.after ? ' data-after' : ''} aria-labelledby="ab-\${i}"><header class="ab-h"><div class="abh-in"><h3 class="ab-k" id="ab-\${i}">\${esc(x.k)}</h3><p class="ab-w">\${esc(x.when)}</p></div></header>\` +
    \`<div class="ab-t"><div class="abt-in">\${x.text.map((t) => \`<p class="ps">\${esc(t)}</p>\`).join('')}</div></div></section>\`;
  // who and what he does now, then Experience, then how he works (the parts marked \`after\`)
  const parts = contact.parts.map((x, i) => (x.after ? '' : part(x, i))).join(''), partsAfter = contact.parts.map((x, i) => (x.after ? part(x, i) : '')).join('');
  const xp = story.experience;
  const xrows = story.chapters.map((c) => \`<li class="xp" data-ch="\${c.id}"><p class="xp-w">\${esc(c.years ?? whenOf(c))}</p><h3 class="xp-t" id="ch-\${c.id}">\${placed(esc(c.title))}</h3><p class="xp-r">\${esc(c.role)}</p><p class="xp-x">\${richText(c.text)}</p></li>\`).join('');
  return \`<div class="view contact" data-view="contact"><div class="pan ct-scroll" tabindex="-1"><div class="c-gallery ct-grid">\` +
    \`<header class="ct-head"><div class="c-title"><h2 class="tt">\${esc(contact.title)}</h2></div></header>\` +
    \`<figure class="ct-pic"><span class="ct-ph"><img src="\${contact.portrait.src}" alt="\${esc(contact.portrait.alt)}" decoding="async" draggable="false"></span>\` +
    \`<figcaption class="ct-cap"><span>\${esc(site.name)}</span><span>\${esc(story.place)}</span></figcaption></figure>\` +
    \`<div class="ct-say"><div class="cs-in"><p class="say">\${esc(contact.say)}</p></div></div>\` +
    // the way down, where the portrait and the sentence fill the first sheet (layoutContact)
    \`<button class="ct-down" type="button" data-ab-down aria-label="Down to \${esc(contact.parts[0].k)}" hidden><span class="cd-a" aria-hidden="true">\\u2193<i class="cd-base"></i></span></button>\` +
    // the flag in the paper beside the way down (layoutContact; flag.ts)
    \`<div class="ct-flag" hidden></div>\` + parts +
    \`<section class="hc-xp ct-xp" aria-labelledby="xp-h"><div class="xp-in"><header class="xp-head"><h2 class="hn-h" id="xp-h"><span class="t">\${esc(xp.label)}</span></h2><p class="xp-line">\${esc(xp.line)}</p></header>\` +
    \`<ol class="xp-rows">\${xrows}</ol></div></section>\` + partsAfter +
    \`<section class="ct-open" aria-labelledby="co-h"><div class="co-in"><h3 class="hn-h" id="co-h"><span class="t">\${esc(contact.label)}</span></h3><ol class="co-list">\${rows}</ol></div></section>\` +
    \`<section class="ct-write" aria-labelledby="cw-h"><div class="cw-in"><h3 class="hn-h" id="cw-h"><span class="t">\${esc(contact.write)}</span></h3>\` +
    \`<p class="cw-mail"><a class="say" href="mailto:\${site.email}">\${esc(site.email)}</a></p><p class="hw-links">\${links}</p>\` +
    // the résumé, to take away: the last thing on the page (content.ts, resume)
    \`<p class="cw-cv"><a class="btn" href="\${resume.pdf}" download>\${ball(1)}<span class="cw-w"><span class="l">\${esc(resume.label)}</span><span class="cw-k">\${esc(resume.note)}</span></span></a></p></div></section>\` +
    \`</div></div></div>\`;
}

/** The story: a cover, who, the selected work, Experience from now back to the start, and the way to write. */
// The story names pictures of its own: what Work does not hang is drawn from the case all the same.
const itemFor = (k: string) => ITEMS.find((x) => x.key === k) ?? itemOf(k);

/** A sentence set large (the fourth size): in capitals between red quotation marks, the open one hanging in the
    margin, and under it whose words they are. */
const quoteHtml = (cls: string, text: string, from: string) => \`<figure class="\${cls}"><div class="q-in"><blockquote class="say q">\${sense(text, Q_C, Q_O)}</blockquote>\` +
  \`<figcaption class="q-from"><span class="n">—</span> \${esc(story.name)}, \${esc(from)}</figcaption></div></figure>\`;
/** A chapter's year: when it began, or the word it goes by ('Now'). */
const whenOf = (c: { when: string }) => c.when.replace(/^From /, '');
function renderHome(): string {
  const ch = story.chapters;

  const links = site.social.map((x) => \`<a href="\${x.url}" target="_blank" rel="noopener">\${esc(x.label)} ↗</a>\`).join('');
  // The cover: the sentence in capitals and, beside it, who this is; then the reel, and under it the case on the
  // screen, the time, and the cuts on a rule, each as long as it runs.
  const cuts = CUTS.map((c, i) => \`<li style="--d:\${c.dur}"><button type="button" data-cut="\${i}" aria-current="false" aria-label="Cut \${i + 1}: \${esc(cutName(c))}, \${esc(c.m.caption)}"><i aria-hidden="true"></i></button></li>\`).join('');
  const cover = \`<header class="hc-say"><div class="hy-in"><p class="say">\${sense(story.say)}</p>\` +
    \`<div class="hy-who"><h1 class="hy-name">\${esc(story.name)}</h1><p>\${esc(story.role)}</p></div></div></header>\` +
    // (the line to ask stood here, on the reel, from 2026-11-22 to 2026-12-11: it comes after Selected work now, and the
    // reel follows the sentence, in the room it leaves)
    \`<section class="hc-reel" aria-label="\${esc(story.reel.label)}"><div class="hr-pin">\` +
    \`<button class="hr-film" type="button" aria-label="\${esc(story.reel.label)}: \${CUTS.length} cuts from the cases. Press to open the case on the screen.">\` +
    \`<video src="\${story.reel.src}" poster="\${story.reel.poster}" muted loop playsinline preload="metadata" aria-hidden="true"></video><span class="s-start hr-play" aria-hidden="true">\${PLAY}<span class="s-l">Play the reel</span></span></button>\` +
    \`<div class="hr-cue"><div class="hq-in">\` +
    \`<p class="hq-now"><button type="button" data-cut-open><span class="t"></span><span class="k"></span><span class="a">→</span></button>\` +
    \`<span class="hq-tc"><span class="tc"></span><button type="button" data-reel-play aria-pressed="false">Pause</button></span></p>\` +
    \`<ol class="hq-cuts" aria-label="Cuts">\${cuts}</ol></div></div></div></section>\`;
  // The second sheet: who, in a paragraph beside three facts; under them the companies, by their own marks and
  // nothing else, in the order they came. A mark goes to its row in Experience.
  const facts = story.facts.map((f) => \`<div class="hf"><dt class="hf-n">\${esc(f.n)}</dt><dd class="hf-k">\${placed(esc(f.k))}</dd></div>\`).join('');
  const firms = ch.filter((c) => c.mark && c.id !== 'now').reverse();
  const marks = firms.map((c) => \`<li><button type="button" data-jump-ch="\${c.id}" aria-label="\${esc(c.title)}, \${esc(c.role)}, \${esc(whenOf(c))}. To its place in \${esc(story.experience.label)}.">\` +
    \`<span class="hk-box">\${markHtml(c.mark!)}</span></button></li>\`).join('');
  const about = \`<header class="hc-mast"><div class="hm-in"><p class="hn-h"><span class="t">\${esc(story.intro)}</span></p><p>\${esc(story.place)}</p><p class="hw-links">\${links}</p></div></header>\` +
    \`<div class="hc-lead"><div class="hl-in"><p class="ps">\${richText(story.lead)}</p><p class="hl-go"><button type="button" data-go="contact">\${esc(story.aboutMe)} →</button></p></div></div>\` +
    \`<div class="hc-facts"><dl class="hf-in">\${facts}</dl></div>\` +
    \`<nav class="hc-marks" aria-label="\${esc(story.marks)}"><ol class="hk-in">\${marks}</ol></nav>\`;

  // Selected work: the cases as lines of capitals, each name with its picture after it the size of a capital, and the
  // case's line under the picture, read when it is open (fitPicks, placePicks).
  const sel = story.selected;
  const picks = \`<section class="hc-work" aria-labelledby="hp-h"><div class="hp-pin"><header class="hp-in"><h2 class="hn-h" id="hp-h"><span class="t">\${esc(sel.label)}</span></h2><p class="hp-line">\${esc(sel.line)}</p></header><ol class="hp-list">\` +
    PICKS.map((t, i) => {
      const c = cases[t.of], a = shapeOf(t.cover).a, s = sectionOf(t), metaOf = (k: string) => c.meta.find(([m]) => m === k)?.[1];
      // Its facts, a line each, in place of a sentence (Braz, 2026-11-28: "problemas que acontecem no Selected works, as
      // legendas… não sei se é a melhor forma de falar sobre o projeto, tá mal diagramado"): where, what, when.
      const facts = [c.where ?? c.company ?? c.name, (s.tile && s.scope) || c.scope || metaOf('Scope'), (s.tile && s.year) || metaOf('Years')].filter(Boolean) as string[];
      return \`<li class="hp-it" data-pick="\${i}"><button class="hp-b" type="button" data-tile-open="\${t.key}">\` +
        \`<span class="hp-n">\${pad(i + 1)}</span><span class="hp-t say">\${esc(homeName(t))}</span>\` +
        \`<span class="t-img" data-a="\${num(a, 3)}"\${t.cover.edge ? ' data-edge' : ''}\${t.cover.position ? \` style="--pos:\${t.cover.position}"\` : ''}>\${still(t.cover)}</span>\` +
        \`<span class="hp-x">\${facts.map((f) => \`<span>\${esc(f)}</span>\`).join('')}</span></button></li>\`;
    }).join('') + \`</ol></div></section>\` +
    (story.quote ? quoteHtml('hc-quote', story.quote.text, story.quote.from) : '');
  // Ask, after Selected work (2026-12-11): its head as the experiments' is set, then the line to ask on, the questions
  // on the cases just passed and who is asking under it (askui.ts); an answer opens under it (askGrow).
  const ak = story.ask;
  const asking = \`<header class="hc-akh"><div class="stu-in"><h2 class="hn-h" id="akh-h"><span class="t">\${esc(ak.label)}</span></h2><div class="stu-line"><p>\${esc(ak.line)}</p></div></div></header>\` +
    \`<div class="hc-ask" role="group" aria-labelledby="akh-h"></div><div class="hc-ans"></div>\`;
  // A second cover: a case the size of the sheet, its picture drawn in from small as the sheet brings it up (placeHero).
  const hz = story.hero, hc = hz ? cases[hz.key] : undefined;
  const hero = !hz || !hc ? '' : \`<section class="hc-hero" aria-labelledby="hh-n"><div class="hh-stage"><button class="hh-film" type="button" data-tile-open="\${hz.key}" aria-label="\${esc(hc.name)}: open the case">\` +
    (hz.film ? \`<video src="\${hz.film}" poster="\${hz.poster ?? ''}" muted loop playsinline preload="none" aria-hidden="true"></video>\` : \`<img src="\${hz.img}" alt="\${esc(hz.alt)}" decoding="async" draggable="false">\`) + \`</button></div>\` +
    \`<div class="hh-cap"><div class="hhc-in"><p class="hh-k">\${esc(hc.index)}</p><h2 class="hh-n" id="hh-n">\${esc(hc.name)}</h2><p class="hh-l">\${esc(hc.description)}</p><p class="hh-go"><button type="button" data-tile-open="\${hz.key}">Open the case →</button></p></div></div></section>\`;
  // Selected experiments: where he posts them, the way there, and four of them, 4 : 5, under their head.
  const ex = story.experiments;
  const stu = \`<header class="hc-stu"><div class="stu-in"><h2 class="hn-h" id="stu-h"><span class="t">\${esc(ex.label)}</span></h2><div class="stu-line"><p>\${esc(ex.line)}</p>\` +
    \`<p class="stu-go"><a href="\${ex.url}" target="_blank" rel="noopener">\${esc(ex.handle)} ↗</a></p></div></div></header>\`;
  const play = \`<section class="hc-play" aria-labelledby="stu-h"><div class="hy-grid">\${story.play.map((x, i) => \`<div class="hy-f" data-f="\${i}"><span class="t-img hm-v"><video src="\${x.film}" poster="\${x.poster}" muted loop playsinline preload="none" aria-label="\${esc(x.alt)}"></video></span></div>\`).join('')}</div></section>\`;
  // The close (story.close): a last paragraph, and under it the three parts of the site one under another in the
  // headline's size, all from the headline's left edge: the end goes on from the sentence the home opens with
  // (layoutHome). Each part is a way there, its arrow after it.
  const cl = story.close;
  const closeHtml = \`<section class="hc-close" aria-label="\${esc(cl.label)}"><div class="hcl-in"><p class="hcl-t">\${esc(cl.text)}</p>\` +
    \`<ol class="hcl-ways">\${cl.ways.map((w) => \`<li><button type="button" data-go="\${w.go}"><span class="hcl-k">\${esc(w.k)}</span><span class="hcl-a" aria-hidden="true">\\u2192</span></button></li>\`).join('')}</ol></div></section>\`;
  // The route, where it is drawn (site.route).
  const rt = story.route;
  const route = !site.route ? '' : \`<section class="ch" data-ch="route" aria-labelledby="ch-route"><i class="ch-rule" aria-hidden="true"></i><header class="ch-head"><div class="ch-l"><p class="ch-n">MAP</p><p class="ch-w">\${esc(rt.when)}</p><p class="ch-r">\${esc(rt.line)}</p></div></header>\` +
    \`<div class="ch-text"><div class="cht-in"><h2 class="tt" id="ch-route">\${esc(rt.title)}</h2></div></div>\` +
    \`<figure class="ch-route"><svg class="rt" role="group" aria-label="\${esc(rt.title)}: \${esc(rt.stops.map((x) => \`\${x.name}, \${x.from}\`).join('; '))}"></svg><figcaption class="rt-note">\${esc(rt.note)}</figcaption></figure></section>\`;
  // The foot: one thin line on a rule: the address, the links out, the time where he lives. (The way to all the work,
  // set large, is the last of the statements above since 2026-11-28; the six films under it went: "esse tanto de
  // informação". Before 2026-11-28 it had a label, a line under the big one and a column for contact: "meio apertado,
  // muita informação". Experience is on About; the key to the page is gone: "esse KEY, Open, Press e etc não precisa disso".)
  const end = \`<footer class="h-end"><div class="he-in">\` +
    \`<div class="he-foot"><p class="he-mail"><a href="mailto:\${site.email}">\${esc(site.email)}</a></p><p class="hw-links">\${links}</p>\` +
    \`<p class="he-time"><span class="he-c">\${esc(site.rights)}</span><span>\${esc(story.clock.place)} <time class="he-clock"></time></span></p></div></div></footer>\`;

  return \`<div class="view home on" data-view="home"><div class="pan h-scroll" data-host="sheet" tabindex="-1"><div class="c-gallery h-grid">\${cover}\${about}\${picks}\${asking}\${hero}\${stu}\${play}\${closeHtml}\${route}\${end}</div></div></div>\`;
}

/** A sheet: what a piece is. The card, and the line that holds it to what was pressed. */
interface Spec { n: string; kind: string; title: string; rows: Array<[string, string]>; text?: string; run?: Live; link?: { label: string; url: string } }
function specOfPiece(p: Piece): Spec {
  const f = factOf(p.media.src) ?? (p.media.poster ? factOf(p.media.poster) : undefined), v = p.media.kind === 'video' ? factOf(p.media.src) : undefined;
  const rows: Array<[string, string]> = [['Of', p.of]];
  if (p.live) { rows.push(['Year', p.live.year], ['Status', p.live.status]); if (p.live.path) rows.push(['Runs', 'Here, whole · its own build']); }
  else {
    if (f) rows.push(['File', \`\${f.w} × \${f.h} px\${v?.dur ? \` · \${minutes(v.dur)}\` : ''}\`]);
    if (f) rows.push(['Src', shortName(f.file)]);
  }
  // a study says what it is in a published source's words, and links to it; a piece in his own (its note)
  return { n: objOf(p), kind: p.kind, title: p.title, rows, text: p.about?.text ?? p.note, run: p.live?.path ? p.live : undefined, link: p.about ? { label: \`\${p.about.by} ↗\`, url: p.about.url } : undefined };
}
function specOfName(id: string): Spec | null {
  const nt = notes[id];
  if (nt) return { n: 'NOTE', kind: \`\${nt.kind}, no case yet\`, title: nt.name, rows: nt.rows, text: nt.text };
  const l = liveOf(id), p = PIECES.find((x) => x.live?.id === id);
  return l && p ? specOfPiece(p) : null;
}

/** The island's signs: Fluent System Icons, Home, Search and Dismiss (20, regular), their paths as published (MIT). */
const HOME_20 = 'M9 2.39a1.5 1.5 0 0 1 2 0l5.5 4.94c.32.28.5.69.5 1.12v7.05c0 .83-.67 1.5-1.5 1.5H13a1.5 1.5 0 0 1-1.5-1.5V12a.5.5 0 0 0-.5-.5H9a.5.5 0 0 0-.5.5v3.5c0 .83-.67 1.5-1.5 1.5H4.5A1.5 1.5 0 0 1 3 15.5V8.45c0-.43.18-.84.5-1.12L9 2.39Zm1.33.74a.5.5 0 0 0-.66 0l-5.5 4.94a.5.5 0 0 0-.17.38v7.05c0 .28.22.5.5.5H7a.5.5 0 0 0 .5-.5V12c0-.83.67-1.5 1.5-1.5h2c.83 0 1.5.67 1.5 1.5v3.5c0 .28.22.5.5.5h2.5a.5.5 0 0 0 .5-.5V8.45a.5.5 0 0 0-.17-.38l-5.5-4.94Z';
/** Fluent UI System Icons, Developer Board 20 regular: Backend where the window has no room for its word. */
const BOARD_20 = 'M10 7C8.34315 7 7 8.34315 7 10C7 11.6569 8.34315 13 10 13C11.6569 13 13 11.6569 13 10C13 8.34315 11.6569 7 10 7ZM8 10C8 8.89543 8.89543 8 10 8C11.1046 8 12 8.89543 12 10C12 11.1046 11.1046 12 10 12C8.89543 12 8 11.1046 8 10ZM7.5 2C7.77614 2 8 2.22386 8 2.5V4H9.5V2.5C9.5 2.22386 9.72386 2 10 2C10.2761 2 10.5 2.22386 10.5 2.5V4H12V2.5C12 2.22386 12.2239 2 12.5 2C12.7761 2 13 2.22386 13 2.5V4H13.5C14.8807 4 16 5.11929 16 6.5V7H17.5C17.7761 7 18 7.22386 18 7.5C18 7.77614 17.7761 8 17.5 8H16V9.5H17.5C17.7761 9.5 18 9.72386 18 10C18 10.2761 17.7761 10.5 17.5 10.5H16V12H17.5C17.7761 12 18 12.2239 18 12.5C18 12.7761 17.7761 13 17.5 13H16V13.5C16 14.8807 14.8807 16 13.5 16H13V17.5C13 17.7761 12.7761 18 12.5 18C12.2239 18 12 17.7761 12 17.5V16H10.5V17.5C10.5 17.7761 10.2761 18 10 18C9.72386 18 9.5 17.7761 9.5 17.5V16H8V17.5C8 17.7761 7.77614 18 7.5 18C7.22386 18 7 17.7761 7 17.5V16H6.5C5.11929 16 4 14.8807 4 13.5V13H2.5C2.22386 13 2 12.7761 2 12.5C2 12.2239 2.22386 12 2.5 12H4V10.5H2.5C2.22386 10.5 2 10.2761 2 10C2 9.72386 2.22386 9.5 2.5 9.5H4V8H2.5C2.22386 8 2 7.77614 2 7.5C2 7.22386 2.22386 7 2.5 7H4V6.5C4 5.11929 5.11929 4 6.5 4H7V2.5C7 2.22386 7.22386 2 7.5 2ZM15 6.5C15 5.67157 14.3284 5 13.5 5H6.5C5.67157 5 5 5.67157 5 6.5V13.5C5 14.3284 5.67157 15 6.5 15H13.5C14.3284 15 15 14.3284 15 13.5V6.5Z';
const SEARCH_20 = 'M13.73 14.44a6.5 6.5 0 1 1 .7-.7l3.42 3.4a.5.5 0 0 1-.63.77l-.07-.06-3.42-3.41Zm-.71-.71A5.54 5.54 0 0 0 15 9.5a5.5 5.5 0 1 0-1.98 4.23Z';
const DISMISS_20 = 'm4.09 4.22.06-.07a.5.5 0 0 1 .63-.06l.07.06L10 9.29l5.15-5.14a.5.5 0 0 1 .63-.06l.07.06c.18.17.2.44.06.63l-.06.07L10.71 10l5.14 5.15c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L10 10.71l-5.15 5.14a.5.5 0 0 1-.63.06l-.07-.06a.5.5 0 0 1-.06-.63l.06-.07L9.29 10 4.15 4.85a.5.5 0 0 1-.06-.63l.06-.07-.06.07Z';
/** Fluent UI System Icons, Navigation 20 regular (MIT): a phone's menu sign. Its three bars as the file has them, each
    its own path here (the three subpaths of the one published path, each from its own start), so that the two outer
    ones can cross as a close while the middle one draws in (styles.css, .isle-m). */
const NAV_BARS = ['M2 4.5c0-.28.22-.5.5-.5h15a.5.5 0 0 1 0 1h-15a.5.5 0 0 1-.5-.5Z', 'M2 9.5c0-.28.22-.5.5-.5h15a.5.5 0 0 1 0 1h-15a.5.5 0 0 1-.5-.5Z', 'M2.5 14a.5.5 0 0 0 0 1h15a.5.5 0 0 0 0-1h-15Z'];
const icon = (d: string) => \`<svg class="ic" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="\${d}" fill="currentColor"/></svg>\`;
/** The index of the island: the way home, Work, Articles, Contact. Drawn twice, the second time in ink on a paper ground that
    is cut to the one current (styles.css, the island): as the cut slides, each letter changes colour where it passes. */
const INDEX: Array<{ go: View; label?: string; d?: string }> = [{ go: 'home', d: HOME_20 }, { go: 'work', label: work.title }, { go: 'articles', label: articles.title }, { go: 'contact', label: contact.title }];
const indexItem = (x: (typeof INDEX)[number], live: boolean) => {
  // a word; the way home a sign, with its word beside it for a phone's menu, where every page is a row (styles.css, .hl)
  const inner = x.d ? \`\${icon(x.d)}<span class="hl">Home</span>\` : \`<span class="l">\${esc(x.label!)}</span>\`, i = x.d ? ' i' : '';
  return live ? \`<button class="isle-it\${i} \${x.d ? 'go-home' : 'idx'}" type="button" data-go="\${x.go}" aria-current="false"\${x.d ? ' aria-label="Home"' : ''}>\${inner}</button>\` : \`<span class="isle-it\${i}">\${inner}</span>\`;
};
const app = document.getElementById('app')!;
app.innerHTML = \`
<header class="nav">
  <a class="name" href="mailto:\${site.email}">\${esc(site.email)}</a>
  <button class="be" type="button" aria-pressed="false" aria-label="Backend: turn the site over">\${icon(BOARD_20).replace('class="ic"', 'class="ic be-ic"')}<span class="l">Backend</span></button>
  <button class="rs" type="button" hidden aria-label="Reset system: the back as a new page has it, every board on again">Reset system</button>
  <div class="isle">
    <i class="isle-g" aria-hidden="true"></i>
    <div class="isle-top">
      <button class="isle-it i isle-m" type="button" aria-label="Menu" aria-expanded="false" aria-controls="isle-ix"><svg class="ic" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">\${NAV_BARS.map((d, k) => \`<path class="b\${k + 1}" d="\${d}" fill="currentColor"/>\`).join('')}</svg></button>
      <div class="isle-ix" id="isle-ix">
        <nav class="isle-go" aria-label="Index">\${INDEX.map((x) => indexItem(x, true)).join('')}</nav>
        <span class="isle-on" aria-hidden="true">\${INDEX.map((x) => indexItem(x, false)).join('')}</span>
      </div>
      <button class="isle-it i isle-q" type="button" aria-label="Search the site" aria-expanded="false" aria-controls="ak-b">\${icon(SEARCH_20)}</button>
      <div class="isle-f"><div class="isle-fi"></div><button class="isle-it i isle-x" type="button" aria-label="Close the search">\${icon(DISMISS_20)}</button></div>
    </div>
    <div class="isle-out"></div>
  </div>
</header>
<main class="sheet" id="stage">
  \${renderHome()}
  \${renderWork()}
  \${renderArticles()}
  \${renderContact()}
  <div class="view article" data-view="article"><div class="pan ap-scroll" tabindex="-1"><div class="c-gallery ap-grid"></div></div></div>
  \${CASE_IDS.map(renderCase).join('')}
  <canvas class="marks" aria-hidden="true"></canvas>
</main>
<svg class="leader" aria-hidden="true"></svg>
<aside class="spec" role="dialog" aria-labelledby="sp-t" hidden><div class="sp-bar"><span class="sp-n"></span><span class="sp-k"></span><button class="sp-x" type="button" aria-label="Close the sheet">×</button></div>
  <h3 class="sp-t" id="sp-t"></h3><dl class="sp-rows"></dl><p class="sp-text"></p><p class="sp-acts"></p></aside>
<section class="live" aria-label="A site, live" hidden><div class="s-bar"><span class="s-tab"></span><span class="s-acts"><a class="lv-open" href="" target="_blank" rel="noopener">Open ↗</a><button class="lv-x" type="button">Close ×</button></span></div><iframe title="" allow="autoplay; fullscreen; clipboard-write"></iframe></section>
<section class="ask" aria-labelledby="ak-t" hidden></section>
<i class="scanline" aria-hidden="true"></i>
<i class="edge" aria-hidden="true">\${ball(1)}</i>
<canvas class="probe" aria-hidden="true"></canvas>
\`;

// ── Handles ───────────────────────────────────────────────────────────────────

const body = document.body;
body.toggleAttribute('data-nocap', !site.captions); // no line under a figure (site.captions)
const rootStyle = document.documentElement.style;
const $ = <T extends HTMLElement>(sel: string, root: ParentNode = app) => root.querySelector<T>(sel)!;
const $$ = <T extends HTMLElement>(sel: string, root: ParentNode = app) => Array.from(root.querySelectorAll<T>(sel));

const nav = $('.nav');
const beSw = $<HTMLButtonElement>('.be', nav);
/** The bar with the scroll (styles.css, data-big): a step larger at the top and whenever the page comes back up, the
 *  small size going down, the address and Backend only at rest or coming back up (Braz, 2026-11-28). Each sheet opens
 *  at rest. */
let barY = 0, menuChose = 0;
const barRest = (on: boolean) => nav.toggleAttribute('data-big', on);
document.addEventListener('scroll', (e) => {
  const t = e.target;
  if (!(t instanceof HTMLElement) || !t.classList.contains('pan') || !t.closest('.view.on')) return;
  const y = t.scrollTop, dy = y - barY;
  if (nav.hasAttribute('data-find')) { barY = y; return; } // searching, the bar keeps the size it has
  barY = y;
  if (Math.abs(dy) > 3 && performance.now() - menuChose > 600) setMenu(false); // a page that moves lets a phone's menu go (not the page just chosen in it, set at its top: the cut lands first)
  if (y <= 8) barRest(true);
  else if (nav.hasAttribute('data-top') && t.scrollHeight - t.clientHeight - y < 24) barRest(true); // (a phone's head back at a page's end, where the next way is chosen)
  else if (dy > 3 && y > 56) barRest(false);
  else if (dy < -5) barRest(true);
}, { capture: true, passive: true });
barRest(true);
/** Reset system: shown on the front only while the back is left with a fault the visitor made (the agent released, a
 *  board off, a lead out); pressed, every board is on again and what was read as text is the page again (Braz,
 *  2026-11-27: "preciso de um botão reset system, botão vermelho retangular com corner radius, do lado do back end"). */
const rsBtn = $<HTMLButtonElement>('.rs', nav);
async function syncReset(): Promise<void> {
  const { faulted } = await import('./verso');
  const was = rsBtn.hidden;
  rsBtn.hidden = !faulted();
  if (was !== rsBtn.hidden) sizeIsle();
}
rsBtn.addEventListener('click', async () => {
  const { resetAll } = await import('./verso');
  resetAll();
  rsBtn.hidden = true;
  sizeIsle();
  // the page back from text: its signal failing a moment, then a part at a time (resetRead)
  void resetRead();
});
const stage = $('#stage');
const views = Object.fromEntries($$('.view', stage).map((v) => [v.dataset.view!, v])) as Record<View, HTMLElement>;
const pans = Object.fromEntries($$('.view', stage).map((v) => [v.dataset.view!, $('.pan', v)])) as Record<View, HTMLElement>;
const homePan = pans.home;
// Every sheet glides under the wheel; a wide picture in view grows into place as it rises (glide.ts).
const framesInView = new Set<HTMLElement>();
let driftRaf = 0;
const queueDrift = () => { if (!driftRaf) driftRaf = requestAnimationFrame(() => { driftRaf = 0; if (body.hasAttribute('data-grow')) { grow(framesInView, innerHeight); workDrift(); } }); };
const glides = new Map<HTMLElement, Glide>(Object.values(pans).map((pan) => [pan, glide(pan, { reduced: isReduced, frame: () => { queueDrift(); if (pan === homePan) homeScroll(); else syncRuns(pan); } })]));
const glideTo = (pan: HTMLElement, top: number, instant = false) => glides.get(pan)?.to(top, instant);
const seenFrames = new IntersectionObserver((entries) => {
  for (const e of entries) { if (e.isIntersecting) framesInView.add(e.target as HTMLElement); else framesInView.delete(e.target as HTMLElement); }
  queueDrift();
});
$$('.plate, .t-img', stage).forEach((f) => { if (f.querySelector('img, video')) seenFrames.observe(f); });
const homeGrid = $('.h-grid');
const triggers = $$<HTMLButtonElement>('.trigger', homeGrid);
const workPan = pans.work;
const workGrid = $('.w-grid');
const tileEls = $$<HTMLButtonElement>('.tile', workGrid);
const itemEls = $$('.tile, .w-more, .w-text, .w-piece', workGrid);
const articlesPan = pans.articles;
const articlesGrid = $('.a-grid');
// the covers alive (artlive.ts): each drawn when it comes near, running under the pointer
articlesGrid.querySelectorAll<HTMLElement>('.at-pic').forEach((pic, i) => mountLive(pic, articles.list[i], 'hover'));
// every picture takes its step of the corner scale (corners.ts)
watchRims(document.body);
const contactGrid = $('.ct-grid');
const articlePan = pans.article;
const articleGrid = $('.ap-grid');
// The island: the index (the way home, Work, Articles) with its current cut over it, the back's button, the search.
const isle = $('.isle', nav), isleGo = $('.isle-go', isle), isleOn = $('.isle-on', isle), isleOut = $('.isle-out', isle), isleG = $('.isle-g', isle);
let onL: number | null = null; // where the paper cut stands now, its left in the index's own pixels
/** The spring the cut slides on (styles.css --spring), as its points: the island's rubber keeps its beat. */
const SPRING = (getComputedStyle(document.documentElement).getPropertyValue('--spring').match(/-?\\d*\\.?\\d+/g) ?? ['0', '1']).map(Number);
const ON_ROOM = 16; // the paper's room past the index on each side (styles.css .isle-on), so a bounce past an end keeps its corners
const isleQ = $<HTMLButtonElement>('.isle-q', isle), isleM = $<HTMLButtonElement>('.isle-m', isle);
const idxEls = $$<HTMLButtonElement>('.idx', isleGo), navHome = $<HTMLButtonElement>('.go-home', isleGo);
const specEl = $('.spec');
const leader = document.querySelector<SVGSVGElement>('.leader')!;
const liveEl = $('.live');
const askEl = $('.ask');
const scanline = $('.scanline');
const reelEl = $('.hc-reel');
const reelPin = $('.hr-pin', reelEl);
const reelFilm = $<HTMLButtonElement>('.hr-film', reelEl);
const reelVideo = $<HTMLVideoElement>('video', reelFilm);
const reelCue = $('.hr-cue', reelEl);
const cutEls = $$<HTMLButtonElement>('[data-cut]', reelEl);
let cut = -1; // the cut on the screen
let reelSeen = true; // the reel is on the screen
let reelWant: boolean | null = null; // asked for by hand: play or pause; until then it runs unless motion is reduced
const pickEls = $$('.hp-it', homeGrid);
const marks = $<HTMLCanvasElement>('.marks');
const probe = $<HTMLCanvasElement>('.probe');

const trigOf = (s: string) => triggers.find((t) => t.dataset.trigger === s) ?? null;
const laidOut = (el: Element) => el.getClientRects().length > 0;
const panOf = (v: View): HTMLElement => pans[v];
const UNIT = work.unit;

// ── State ─────────────────────────────────────────────────────────────────────

let view: View = 'home';
let origin: 'home' | 'work' = 'home'; // where a case was opened from, and where closing it returns
let workTop = 0; // where Work was left
let homeTop = 0; // where the story was left
let pinFig = 0; // a figure asked for by number stays the current one while it is in view
let G: Grid = makeGrid(1200, 700, false, 0.71);
let FM: FontMetrics = { asc: 0.92, desc: 0.22, cap: 0.71 };
let margin = 24;

/** What the packer made of a case: where its sections and figures stand, in rows. */
interface Rec { rows: number; off: number; secRow: number[]; figRow: Array<{ row: number; r: number; col: number; c: number }> }
const recs: Partial<Record<CaseId, Rec>> = {};
const cur = Object.fromEntries(CASE_IDS.map((id) => [id, { fig: 1, sec: 0, top: 1 }])) as Record<CaseId, { fig: number; sec: number; top: number }>;
const dirty = new Set<View>(['home', 'work', 'articles', 'contact', 'article', ...CASE_IDS]);

// ── The story at work ─────────────────────────────────────────────────────────

/** From the top of a line's box down to the top of its capitals. */
/** A letter of the reading size, as wide as it runs on average: what a measure is counted in. */
const letter = () => (parseFloat(rootStyle.getPropertyValue('--ps-fs')) || G.size) * 0.465;
const riseOf = (size: number, lh: number) => (lh - (FM.asc + FM.desc) * size) / 2 + (FM.asc - FM.cap) * size;

function setNavHeight(): void {
  // On a phone the bar is a head of its own (styles.css, data-top; Braz, 2026-11-29: "vamos fazer um hambúrguer menu
  // no topo superior esquerdo… search vai ficar do lado direito"): the menu's sign at the top left, the search and
  // Backend at the top right, the page running under them; --navh is the room they take at the top, as on a desk.
  // (From 2026-11-28 to 2026-11-29 it was a dock at the window's foot: "não tá rolando esse menu na base".)
  const top = isCompact();
  body.toggleAttribute('data-top', top);
  nav.toggleAttribute('data-top', top);
  if (!top) setMenu(false);
  seatWho();
  rootStyle.setProperty('--navh', \`\${top ? nav.offsetHeight : Math.max(nav.offsetHeight, navClear)}px\`);
  rootStyle.setProperty('--navh-x', \`\${top ? 0 : Math.max(0, navClear - nav.offsetHeight)}px\`);
}
/** On a desk the room the bar keeps over every sheet (Braz, 2026-11-29: "veja a distância para a navbar, meça tudo no
    site"): at rest the island stands a step larger than the bar's own height (--bar-k), and what stood on a sheet's
    first line came 5 to 12 pixels under it. The room is now what the island takes at rest and a line of paper under
    it, less the page's margin (relayout measures it once the island is sized; tools/probes/clearance.mjs checks every
    page). */
let navClear = 0, navFixing = false;
// What the window shows over a phone's keyboard (the visual viewport): what the search answers ends over it (--vvh).
{
  const vv = window.visualViewport;
  const lift = () => { if (vv) rootStyle.setProperty('--vvh', \`\${Math.round(vv.height)}px\`); };
  vv?.addEventListener('resize', lift); vv?.addEventListener('scroll', lift);
  lift();
}

/** The route: a box for each place, from its year to the next; inside it a circle for each
    project, which opens it; a dashed step down from one place to the next; the years on a rule
    below. A box holds the place's own mark where it has one. Now is red. */
function drawRoute(): void {
  const svg = document.querySelector<SVGSVGElement>('.rt')!;
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
  const stops = story.route.stops, compact = isCompact();
  const y0 = Math.min(...stops.map((x) => x.from)), y1 = Math.max(...stops.map((x) => x.to));
  const axis = 3 * G.lh, laneH = (H - axis) / stops.length, gap = Math.min(G.lh, laneH * 0.25);
  const X = (yr: number) => ((yr - y0) / (y1 - y0)) * (W - 1) + 0.5;
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag: string, attrs: Record<string, string | number>, text?: string) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); if (text) e.textContent = text; return e; };
  const h2 = (v: number) => Math.round(v) + 0.5;
  const parts: SVGElement[] = [];
  measure.font = \`400 \${G.size}px "Geist Variable"\`;
  const wSans = (t: string) => measure.measureText(t).width;
  stops.forEach((st, i) => {
    const x0 = X(st.from), x1 = X(st.to), y = i * laneH + gap / 2, h = laneH - gap, cy = y + h / 2;
    parts.push(el('rect', { class: st.now ? 'rt-box now' : 'rt-box', x: h2(x0), y: h2(y), width: Math.round(x1 - x0), height: Math.round(h) }));
    for (const [hx, hy] of [[x0, y], [x1, y], [x0, y + h], [x1, y + h]]) parts.push(el('rect', { class: \`rt-h\${st.now ? ' now' : ''}\`, x: Math.round(hx) - 2, y: Math.round(hy) - 2, width: 5, height: 5 }));
    // The projects: circles in a chain, each opening what it names. Side by side where the box
    // allows; overlapping, like keyframes, where it does not; never past the edge of the drawing.
    const r = Math.max(8, Math.min(h / 2 - 3, compact ? 12 : 18));
    const n = st.projects.length, room = x1 - x0 - 2 * r - 8;
    const step = n > 1 ? Math.max(1.3 * r, Math.min(2 * r + 3, room / (n - 1))) : 0;
    const first = Math.min(x0 + r + 4, W - 1 - r - (n - 1) * step);
    st.projects.forEach((k, j) => {
      const t = tileByKey.get(k), l = liveOf(k.replace(/^l\\//, '')), nt = notes[k], pc = t ? undefined : PIECES.find((x) => x.key === k && x.sec === 'cases');
      const cx = first + j * step;
      const attr: Record<string, string | number> = { class: \`rt-p\${st.now ? ' now' : ''}\`, tabindex: 0, role: 'button' };
      let label = '', name = '';
      if (t) { attr['data-tile-open'] = t.key; label = step && step < 2 * r ? \`.\${t.num.split('.').pop()}\` : t.num; name = \`\${t.label}, \${cases[t.of].name}. Open the case.\`; }
      else if (pc) { attr['data-open'] = pc.key; label = pad(pc.obj); name = \`\${pc.title}, \${pc.kind.toLowerCase()}. Show it on Work.\`; }
      else if (l) { attr['data-open'] = l.id; label = objOf(PIECES.find((x) => x.live?.id === l.id)!).replace('OBJ. ', ''); name = \`\${l.name}. Open its sheet.\`; }
      else if (nt) { attr['data-open'] = k; label = '—'; name = \`\${nt.name}. Open its sheet.\`; }
      attr['aria-label'] = name;
      const g = el('g', attr);
      g.append(el('circle', { cx: h2(cx), cy: h2(cy), r: Math.round(r) }), el('text', { class: 'mono', x: Math.round(cx), y: Math.round(cy + 3), 'text-anchor': 'middle' }, label));
      parts.push(g);
    });
    // The place: its mark, or its name; the role and the years. Beside the box where there is room.
    const mh = compact ? 10 : 14, mw = st.mark ? mh * (MARK_RATIO[st.mark] ?? 3) : wSans(st.name);
    const years = \`\${st.from}–\${st.now ? 'now' : st.to}\`;
    const roleLine = st.mark && st.name.toLowerCase() !== st.mark ? \`\${st.name} · \${st.role}\` : st.role;
    measure.font = \`400 \${G.size * (10 / 13)}px "Geist Mono Variable"\`;
    const lw = Math.max(mw, measure.measureText(roleLine).width, measure.measureText(years).width);
    measure.font = \`400 \${G.size}px "Geist Variable"\`;
    const right = x1 + 10 + lw <= W;
    const chainL = n ? Math.min(x0 + 4, W - 1 - 2 * r - (n - 1) * step) : x0;
    const lx = right ? x1 + 10 : Math.min(x0, chainL) - 10 - lw, ly = y + 2;
    const anchor = right ? 'start' : 'end', tx = right ? lx : lx + lw;
    if (st.mark) parts.push(el('image', { href: \`media/marks/\${st.mark}.svg\`, x: Math.round(right ? lx : lx + lw - mw), y: Math.round(ly), width: Math.round(mw), height: mh, preserveAspectRatio: 'xMinYMin meet' }));
    else parts.push(el('text', { class: \`rt-name\${st.now ? ' now' : ''}\`, x: Math.round(tx), y: Math.round(ly + mh - 2), 'text-anchor': anchor }, st.name));
    parts.push(el('text', { class: \`mono\${st.now ? ' now' : ''}\`, x: Math.round(tx), y: Math.round(ly + mh + G.lh * 0.9), 'text-anchor': anchor }, roleLine));
    parts.push(el('text', { class: \`mono\${st.now ? ' now' : ''}\`, x: Math.round(tx), y: Math.round(ly + mh + G.lh * 1.8), 'text-anchor': anchor }, years));
    if (stops[i + 1]) parts.push(el('path', { class: 'rt-step', d: \`M\${h2(x1)},\${h2(y + h)}V\${h2((i + 1) * laneH + gap / 2)}\` }));
  });
  // The rule of years: where a place begins, read from now backwards; a year that would sit on its neighbour is left out.
  const ay = H - axis + G.lh / 2;
  parts.push(el('path', { class: 'rt-axis', d: \`M0,\${h2(ay)}H\${W}\` }));
  let lastX = Infinity;
  for (let yr = y1; yr >= y0; yr--) {
    const major = stops.some((x) => x.from === yr), x = X(yr);
    parts.push(el('path', { class: 'rt-axis', d: \`M\${h2(x)},\${h2(ay)}V\${h2(ay + (major ? 7 : 3))}\` }));
    if (!major || lastX - x < 36) continue;
    lastX = x;
    parts.push(el('text', { class: 'mono', x: Math.round(x), y: Math.round(ay + 7 + G.lh * 0.8), 'text-anchor': x > W - 30 ? 'end' : x < 30 ? 'start' : 'middle' }, String(yr)));
  }
  svg.setAttribute('viewBox', \`0 0 \${W} \${H}\`);
  svg.replaceChildren(...parts);
}

/** The story. The first sheet is the cover: who this is and the sentence in capitals, at its top; then the reel.
    Where the reel does not stand whole on that sheet it follows the sentence, from one edge of the window to the
    other, and draws in to the size it is whole at while the sheet brings it to the top (placeReel).
    Then who, in a paragraph beside three facts, and the marks of the companies; selected work, the cases as lines
    of capitals that open one after another while the section stands (fitPicks); a sentence in capitals; the
    route, where it is drawn; Experience, a table of places; the contact. On a phone, and under reduced motion, the
    reel stands as it ends; under reduced motion selected work stands with every case open. */
let homeRows = 1;
const chRow: Record<string, number> = {};
/** The row of Experience a mark last sent the sheet to, until the reader moves it: where the table ends with the
    sheet, that row is still Experience in the bar, not the contact under it. */
let homeAim = '';
/** The reel in its frame, at the fold and settled (left, width; its top is the frame's), the scroll over which it
    settles (none where it does not move), the scroll that brings it to the top of the sheet, and the width of the
    columns. */
let reelGeo = { travel: 0, top: 0, W: 1, s: { x: 0, w: 1 }, e: { x: 0, w: 1 } };
function layoutHome(): void {
  const compact = isCompact(), cols = compact ? 6 : 12, moves = !compact && !isReduced();
  park(homeGrid);
  homeGrid.querySelectorAll<HTMLElement>('.ch').forEach((sec) => Array.from(sec.children as HTMLCollectionOf<HTMLElement>).forEach((el, i) => { el.style.gridArea = \`\${3000 + i} / 1 / span 1 / -1\`; }));
  const put = (el: HTMLElement, c: Cell) => { el.style.gridArea = areaOf(c); };
  const W = cols * G.cu - G.g;
  let row = 1;
  // The cover. Who in the margin, under the name in the bar; the sentence on the body beside it, in the lines of
  // its sense (sense).
  // Then the reel, as large as a sheet lets it be whole with its cue: from one edge of the window to the other where
  // the sheet is tall enough, centred where it is not. It follows the sentence, on a phone as at a desk: a row of
  // paper after it, or the half of its own row a sentence on one line leaves, and never a hole between the two.
  // Where the first sheet does not hold it whole it runs from one edge of the window to the other, and draws in to
  // its size while the sheet brings it to the top (placeReel). On a phone, and where nothing moves, the reel stands
  // as it ends.
  const say = $('.hc-say', homeGrid), sayIn = $('.hy-in', say), sayP = $('.say', sayIn), cueIn = $('.hq-in', reelCue);
  const sayLh = parseFloat(getComputedStyle(sayP).lineHeight) || G.ru / 2;
  chRow.cover = 1;
  const panW = homePan.clientWidth, air = G.lh;
  const rowsOf = (px: number) => Math.max(1, Math.ceil((px + G.g) / G.ru - 1e-3));
  // Who stands at the end of the sentence's row while the sentence keeps to one line beside it, and under the
  // sentence where it does not.
  sayIn.style.width = '';
  sayIn.removeAttribute('data-stack');
  // On a phone the sentence's longest word stands whole on its line: where it would not ("MULTIDISCIPLINARY", his
  // headline of 2026-11-27), the sentence alone gives up the size it must, on the same leading; a word is never broken.
  sayP.style.fontSize = ''; sayP.style.lineHeight = '';
  if (compact) {
    const cs = getComputedStyle(sayP), pen = document.createElement('canvas').getContext('2d')!, fs = parseFloat(cs.fontSize);
    pen.font = \`\${cs.fontWeight} \${cs.fontSize} \${cs.fontFamily}\`;
    const ls = parseFloat(cs.letterSpacing) || 0;
    const widest = Math.max(0, ...(sayP.textContent ?? '').toUpperCase().split(/\\s+/).map((w) => pen.measureText(w).width + ls * w.length));
    if (widest > sayP.clientWidth) sayP.style.fontSize = \`\${((fs * sayP.clientWidth) / widest - 0.5).toFixed(2)}px\`;
  }
  // (stacked unless the sentence stands on one line beside who: with its last sentence gone, 2026-11-29, two lines beside
  // who began to happen at 1920 and moved the sentence off the left edge Braz knows; the three-line sentence never did)
  sayIn.toggleAttribute('data-stack', !say.hasAttribute('data-read') && sayP.getBoundingClientRect().height > 1.5 * sayLh);
  say.removeAttribute('data-flush'); sayIn.style.removeProperty('--say-top');
  let sayR = block(say, 1, compact ? 1 : 2, cols, sayIn);
  // A tablet upright: where the sentence, a column in and a line under the bar, would push the reel off the first
  // screen, it stands from the margin instead, and keeps under the bar only the paper its own rows have to spare
  // (found at 820 × 1180 and 834 × 1194, 2026-11-28).
  if (!compact && sayR + 3 > G.rows - 1) {
    say.setAttribute('data-flush', '');
    sayR = block(say, 1, 1, cols, sayIn);
    const spare = sayR * G.ru - G.g - sayIn.getBoundingClientRect().height;
    sayIn.style.setProperty('--say-top', \`\${Math.max(0, Math.min(sayLh, Math.floor(spare))).toFixed(0)}px\`);
  }
  /** The cue set as wide as a reel, never wider than the columns; its height then. */
  const under = (w: number) => {
    const cw = Math.min(W, w);
    Object.assign(reelCue.style, { left: \`\${(W - cw) / 2}px\`, width: \`\${cw}px\` });
    return cueIn.getBoundingClientRect().height;
  };
  /** Where a reel no wider than w stands: on the window's edges, on the columns, or clearly inside them (half a
      column a side at least: a reel almost on the columns reads as a mistake). */
  // (on the columns at most since 2026-11-28, never the window's edges: "nenhuma imagem pode sangrar")
  const seat = (w: number) => w >= W ? W : Math.max(4 * G.cu, Math.min(w, W - G.cu));
  let ws = W, cueH = under(ws);
  if (!compact) for (let k = 0; k < 2; k++) { ws = seat((G.rows * G.ru - 2 * G.g - cueH) * REEL_A); cueH = under(ws); }
  // (on a phone the row of paper after it is the air: its rows are two lines, 2026-11-30)
  const fr = rowsOf(ws / REEL_A + G.g + cueH + (compact ? 0 : air));
  // The reel follows the sentence: a row of paper after it on a desk, on a phone the paper its two-line rows leave.
  // (From 2026-11-22 to 2026-12-11 the line to ask stood between them, and the reel began under it, near the fold:
  // "eu daria ao reel o espaço que o campo ocupa hoje… ele é o melhor primeiro convite". The line is after Selected
  // work now, below.) \`askR\` stays 0: the phone's arithmetic below was written with a line on the reel in mind.
  const askR = 0;
  let a0 = compact ? sayR + 1 : sayR + 2;
  let r0 = a0 + askR;
  // On a phone where the reel and its cue cannot both stand on the first screen, the film stands whole at its foot,
  // the line on it, and its cue starts under the fold instead of being cut by it.
  // (Under the fold means under the window's foot, the sheet's padding below its last whole row: a film that ended
  // on that row left the first line of its cue in the foot, cut by the window. Found at 412 × 915, 414 × 896 and
  // 430 × 932 on 2026-11-28; there the film now stands a row lower, the fold on it, as on the other phones.)
  // A phone: the sentence, the film and its cue whole on the first screen with no band of paper between them (Braz,
  // 2026-11-30: "algumas partes extras de espaço em branco, na home mesmo"; until then the film stood at the screen's
  // foot wherever its cue did not fit, a hundred pixels of paper over it at 390 × 664, what Safari leaves an iPhone
  // with its bars). The film never stands closer to the role than a line: where the sentence fills its rows to the
  // last, a row of paper comes between. Where the screen is a few lines short of all that, the sentence gives up a
  // little of its size, never under five sixths of it; shorter still, the film stands at the foot as before.
  if (compact && !say.hasAttribute('data-read')) {
    const cs = getComputedStyle(sayP), fs0 = parseFloat(cs.fontSize), lh0 = parseFloat(cs.lineHeight) || fs0, was = [sayP.style.fontSize, sayP.style.lineHeight];
    let fit = false;
    for (let k = 1; k >= 0.83 && !fit; k -= 0.02) {
      if (k < 1) { sayP.style.fontSize = \`\${(fs0 * k).toFixed(2)}px\`; sayP.style.lineHeight = \`\${(lh0 * k).toFixed(2)}px\`; }
      const r = block(say, 1, 1, cols, sayIn), air1 = r * G.ru - G.g - sayIn.getBoundingClientRect().height < 0.75 * G.lh ? 1 : 0;
      if (r + air1 + fr <= G.rows) { fit = true; sayR = r; a0 = r + 1 + air1; r0 = a0 + askR; }
    }
    if (!fit) { [sayP.style.fontSize, sayP.style.lineHeight] = was; sayR = block(say, 1, 1, cols, sayIn); }
  }
  if (compact && r0 - 1 + fr > G.rows) {
    const foot = parseFloat(getComputedStyle(homePan).paddingBottom) || 0;
    const at = Math.ceil(G.rows + 1 - (ws / REEL_A + 2 * G.g - foot + 1) / G.ru);
    // A short phone (375 × 667, 360 × 640): where the sentence at its size leaves the film no room on the first screen,
    // the sentence gives up the size it must, its leading with it, never under two thirds of its own (the film in
    // sight on the first screen was open since 2026-11-27; the dock at the foot, 2026-11-28, took sixteen pixels more).
    if (at - askR <= sayR && !say.hasAttribute('data-read')) {
      const cs = getComputedStyle(sayP), fs0 = parseFloat(cs.fontSize), lh0 = parseFloat(cs.lineHeight) || fs0;
      for (let k = 0.95; k >= 0.66 && at - askR <= sayR; k -= 0.05) {
        sayP.style.fontSize = \`\${(fs0 * k).toFixed(2)}px\`; sayP.style.lineHeight = \`\${(lh0 * k).toFixed(2)}px\`;
        sayR = block(say, 1, 1, cols, sayIn);
      }
    }
    if (at - askR > sayR) { a0 = at - askR; r0 = a0 + askR; }
  }
  for (const el of $$<HTMLElement>(HOME_HUNG, homeGrid)) Object.assign(el.style, { marginTop: '', alignSelf: '' });
  if (!compact && !site.route) { layoutHomeDesk(say, ws, fr, cueH, W, cols, moves, sayP); return; }
  const whole = r0 - 1 + fr <= G.rows;
  put(reelEl, [1, r0, cols, r0 + fr - 1]);
  reelPin.style.height = \`\${fr * G.ru - G.g}px\`;
  row = r0 + fr;
  // (at its largest the page's width, never the window's: nothing crosses the margins, 2026-11-28)
  const grows = !whole && moves && ws < W - 0.5;
  const centred = (w: number) => ({ x: (W - w) / 2, w });
  reelGeo = { travel: grows ? (r0 - 1) * G.ru : 0, top: (r0 - 1) * G.ru, W, s: centred(grows ? W : ws), e: centred(ws) };
  // The film stands at its largest and is scaled down to where it is (placeReel): only a transform changes.
  Object.assign(reelFilm.style, { left: \`\${reelGeo.s.x}px\`, top: '0', width: \`\${reelGeo.s.w}px\`, height: \`\${reelGeo.s.w / REEL_A}px\` });
  row += 1;
  /** Nothing starts in the foot of the first screen, where the window would cut its first line: on a phone the dock
      makes that foot deeper than a row (found at 390 × 844, 412 × 915 and 430 × 932 once the headline lost its last
      sentence, 2026-11-29). */
  const padB = parseFloat(getComputedStyle(homePan).paddingBottom) || 0;
  const clear = (r: number) => { while (r > G.rows && (r - 1) * G.ru > G.H + 1 && (r - 1) * G.ru < G.H + padB - 1) r++; return r; };
  row = clear(row);
  // Who: the label, the paragraph, the facts side by side; then the marks of the companies, four across.
  const mast = $('.hc-mast', homeGrid), lead = $('.hc-lead', homeGrid), facts = $('.hc-facts', homeGrid), marks = $('.hc-marks', homeGrid);
  /** The rows a block takes with the paper after it: a row of paper, unless its last row is mostly paper already. */
  const aired = (n: number, ...inner: HTMLElement[]) => n + (n * G.ru - Math.max(...inner.map((el) => el.getBoundingClientRect().height)) > 0.6 * G.ru ? 0 : 1);
  chRow.about = row;
  if (!compact) {
    // The paragraph on as many columns as keep a line under seventy-five letters, and a column of paper before the rail.
    let ln = 5;
    while (ln > 3 && (ln * G.cu - G.g) / letter() > 75) ln--;
    const R = Math.max(block(mast, row, 1, 3, $('.hm-in', mast)), block(lead, row, 4, 3 + ln, $('.hl-in', lead)), block(facts, row, 10, 12, $('.hf-in', facts)));
    put(mast, [1, row, 3, row + R - 1]); put(lead, [4, row, 3 + ln, row + R - 1]); put(facts, [10, row, 12, row + R - 1]);
    row += aired(R, $('.hm-in', mast), $('.hl-in', lead), $('.hf-in', facts));
  } else {
    row += aired(block(mast, row, 1, cols, $('.hm-in', mast)), $('.hm-in', mast));
    row = clear(row);
    row += aired(block(lead, row, 1, cols, $('.hl-in', lead)), $('.hl-in', lead));
    row = clear(row);
    row += aired(block(facts, row, 1, cols, $('.hf-in', facts)), $('.hf-in', facts));
  }
  row = clear(row);
  row += aired(block(marks, row, 1, cols, $('.hk-in', marks)), $('.hk-in', marks));
  // Selected work: the cases as lines of capitals, opening one after another while the section stands (fitPicks).
  chRow.work = row;
  row += fitPicks(row, cols) + 1;
  // Ask (2026-12-11, after Selected work: the visitor has seen the cases and has questions of them). Its head as the
  // experiments' head is set; then the line on the lead's column, its + hung in the gutter before it, the questions
  // and who is asking under it; an answer, when there is one, under them.
  // Where the open question would not stand whole on the line from the lead's column (a tablet upright), the line and
  // what answers it take the sheet from the margin, as on a phone: its + on the line, no gutter being left to hang it
  // in. (A phone's cover has had no line since 2026-11-29, "vamos retirá-la, e esperar que o usuário clique em search":
  // that was the cover; here, after the cases, the phone has it too.)
  {
    const akh = $('.hc-akh', homeGrid), askEl = $('.hc-ask', homeGrid), ansEl = $('.hc-ans', homeGrid), ansIn = $('.ak-out', ansEl);
    chRow.ask = row;
    row = clear(row);
    row += block(akh, row, 1, cols, $('.stu-in', akh));
    let ac = compact ? 1 : 4;
    askEl.toggleAttribute('data-margin', ac === 1);
    let n = block(askEl, row, ac, cols, $('.ak-top', askEl));
    if (ac > 1) {
      const i = $('.ak-i', askEl), cs = getComputedStyle(i), pen = document.createElement('canvas').getContext('2d')!;
      pen.font = \`\${cs.fontWeight} \${cs.fontSize} \${cs.fontFamily}\`;
      if (pen.measureText(OPEN).width > $('.ak-field', askEl).clientWidth) { ac = 1; askEl.setAttribute('data-margin', ''); n = block(askEl, row, ac, cols, $('.ak-top', askEl)); }
    }
    row += n;
    ansEl.style.display = ansIn.childElementCount ? '' : 'none';
    if (ansIn.childElementCount) row += block(ansEl, row, ac, cols, ansIn);
    row += 1;
  }
  // The second cover: a case the size of the sheet, its film as large as the sheet holds it whole with its words under
  // it; drawn in from smaller as the sheet brings it up (placeHero).
  if (story.hero) {
    const hero = $('.hc-hero', homeGrid), film = $('.hh-film', hero), cap = $('.hh-cap', hero), capIn = $('.hhc-in', cap), a = story.hero.a;
    chRow.hero = row;
    put(hero, [1, row, cols, row]);
    const capH = capIn.getBoundingClientRect().height;
    const n = compact ? rowsOf(W / a + G.lh + capH) : G.rows;
    const fw = Math.min(W, (n * G.ru - G.g - G.lh - capH) * a), fh = fw / a;
    Object.assign(film.style, { width: \`\${fw.toFixed(2)}px\`, height: \`\${fh.toFixed(2)}px\`, left: \`\${((W - fw) / 2).toFixed(2)}px\` });
    Object.assign(cap.style, { top: \`\${(fh + G.lh).toFixed(2)}px\` });
    put(hero, [1, row, cols, row + n - 1]);
    heroAt = { row, n };
    row += n + 1;
  }
  // Selected experiments: their head across the sheet, then the films, each 4 : 5, all in one row on a desk and two to
  // a row on a phone (a width floored to the hundredth, so four never spill onto a second line).
  {
    const pl = $('.hc-play', homeGrid), su = $('.hc-stu', homeGrid);
    chRow.play = row;
    row += block(su, row, 1, cols, $('.stu-in', su));
    row += block(pl, row, 1, cols, $('.hy-grid', pl)) + 1;
  }
  // The close: the last sheet. Its paragraph and the stack of the site's parts stand on the lead's column, where the
  // line to ask stands (Braz, 2026-11-29: "na coluna que tem o I'm a Principal Designer at Microsoft AI"), at the top of
  // the window as the sentence stands on the first, and the foot at the window's foot (paper between where the window
  // is taller than both). The paragraph in the ask line's size ("do tamanho da What would you like to know?"), its
  // capitals on the row's top, on eight columns; the stack in the headline's size: on a phone the headline may have
  // given up some of its size to hold its longest word, and the stack gives up the same.
  const closeEl = $('.hc-close', homeGrid), closeIn = $('.hcl-in', closeEl), endEl = $('.h-end', homeGrid);
  {
    const c0 = compact ? 1 : 4, t = $('.hcl-t', closeIn);
    closeIn.style.paddingLeft = '';
    closeIn.style.setProperty('--cl-fs', sayP.style.fontSize || '');
    closeIn.style.setProperty('--cl-lh', sayP.style.lineHeight || '');
    t.style.maxWidth = compact ? '' : \`\${(Math.min(8, cols - c0 + 1) * G.cu - G.g).toFixed(2)}px\`;
    t.style.marginTop = '';
    { const cs = getComputedStyle(t), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.2; t.style.marginTop = \`\${(-riseOf(fs, lh)).toFixed(2)}px\`; }
    chRow.close = row;
    let n = block(closeEl, row, c0, cols, closeIn);
    const footN = block(endEl, row + n, 1, cols, $('.he-in', endEl));
    if (!compact && n + footN < G.rows) { n = G.rows - footN; put(closeEl, [c0, row, cols, row + n - 1]); }
    else if (compact) n += 1; // on a phone a row of paper before the foot, not a sheet: the window is too tall for three words
    row += n;
  }

  // The route, where it is drawn: its rule in the row of paper above, its labels and its name, then the drawing.
  if (site.route) {
    const sec = $('.ch[data-ch="route"]', homeGrid), head = $('.ch-head', sec), txt = $('.ch-text', sec), fig = $('.ch-route', sec);
    chRow.route = row;
    put($('.ch-rule', sec), [1, row - 1, cols, row - 1]);
    if (compact) {
      row += block(head, row, 1, cols, $('.ch-l', head));
      row += block(txt, row, 1, cols, $('.cht-in', txt)) + 1;
    } else {
      const R = Math.max(block(head, row, 1, 3, $('.ch-l', head)), block(txt, row, 4, 9, $('.cht-in', txt)));
      put(head, [1, row, 3, row + R - 1]); put(txt, [4, row, 9, row + R - 1]);
      row += R + 1;
    }
    const n = compact ? 9 : 6;
    put(fig, [1, row, cols, row + n - 1]);
    row += n + 1;
    drawRoute();
  }
  chRow.contact = row;

  if (!site.route) chRow.contact = chRow.close; // the close, and the foot under it
  const end = $('.h-end', homeGrid);
  row += block(end, row, 1, cols, $('.he-in', end));
  homeRows = Math.max(row - 1, G.rows);
  homeScroll(true);
}

// ── The home on a desk, set in pixels ─────────────────────────────────────────
// (Braz, 2026-12-11, of the paper between the role and the reel: "is this extra space cool? I think is a bit too
// much… make sure we dont have numeros impares, q temos padroes… uma auditoria de produção". Measured that day,
// tools/probes/spaceaudit.mjs: every part of the home stood on whole rows with a row of paper after it, so the paper
// between two parts was a row and whatever its last row left: 3 to 31 lines, growing with the window, 7 lines between
// the role and the reel at 1440 × 900 and 13.5 at 1600 × 1200. The cases had been set in pixels since 2026-11-21, and
// keep one scale at every window: a line and a half inside a part, three and a half between a head and what it heads,
// seven between parts. The home now keeps the same, measured from ink to ink: from the last baseline or picture's
// foot above to the next capitals' top or picture's top.)
const HOME_HUNG = '.hc-say, .hc-reel, .hc-mast, .hc-lead, .hc-facts, .hc-marks, .hc-work, .hc-akh, .hc-ask, .hc-ans, .hc-stu, .hc-play, .hc-close, .h-end';
/** Paper, in lines: between a head and what it heads, and between two parts (the cases' own: layoutCase). */
const UNDER_HEAD = 3.5, BETWEEN_PARTS = 7;
const inkPen = document.createElement('canvas').getContext('2d')!, inkMetric = new Map<string, { a: number; d: number; cap: number }>();
/** Where the ink of some parts starts and ends, in pixels from the grid's top: text from its capitals' top to its
    baseline, pictures, films and drawn marks whole, hairlines. What is not drawn (hidden, or a label clipped to
    nothing for a screen reader) is not ink. */
function inkOf(els: HTMLElement[], grid: HTMLElement): { top: number; bottom: number } {
  const g0 = grid.getBoundingClientRect().top;
  let top = Infinity, bottom = -Infinity;
  const take = (a: number, b: number) => { if (b - a > 0.5) { top = Math.min(top, a - g0); bottom = Math.max(bottom, b - g0); } };
  const shown = (el: Element) => { for (let e: Element | null = el; e && e !== grid; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || (e as HTMLElement).hidden || cs.clipPath.includes('inset(50%')) return false; } return true; };
  for (const root of els) {
    if (!shown(root)) continue;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent?.trim()) continue;
      const el = n.parentElement!;
      if (el.closest('svg') || !shown(el)) continue;
      const cs = getComputedStyle(el), k = \`\${cs.fontSize} \${cs.fontFamily}\`;
      let m = inkMetric.get(k);
      if (!m) { inkPen.font = \`400 \${cs.fontSize} \${cs.fontFamily}\`; const t = inkPen.measureText('H'); m = { a: t.fontBoundingBoxAscent, d: t.fontBoundingBoxDescent, cap: t.actualBoundingBoxAscent }; inkMetric.set(k, m); }
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) { if (q.width < 1) continue; const base = q.top + (q.height - (m.a + m.d)) / 2 + m.a; take(base - m.cap, base); }
    }
    for (const el of root.querySelectorAll<HTMLElement>('img, video, canvas, svg, .ch-mark')) {
      if (el.parentElement?.closest('svg') || !shown(el)) continue;
      const q = el.getBoundingClientRect();
      if (q.width >= 12 && q.height >= 12) take(q.top, q.bottom);
    }
    // hairlines: a drawn border, a rule
    for (const el of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
      const cs = getComputedStyle(el), bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth);
      if (!(bt > 0 && cs.borderTopStyle !== 'none') && !(bb > 0 && cs.borderBottomStyle !== 'none')) continue;
      if (!shown(el)) continue;
      const q = el.getBoundingClientRect();
      if (q.width < 12) continue;
      if (bt > 0 && cs.borderTopStyle !== 'none') take(q.top, q.top + Math.max(1, bt));
      if (bb > 0 && cs.borderBottomStyle !== 'none') take(q.bottom - Math.max(1, bb), q.bottom);
    }
  }
  return { top, bottom };
}
/** A part with its top y pixels down the sheet across columns c0–c1: on the row y falls in, a margin inside it, as a
    case's parts stand (layoutCase, \`at\`). Its foot in pixels. */
function hangAt(el: HTMLElement, y: number, c0: number, c1: number, inner: HTMLElement = el): number {
  const r0 = Math.floor(y / G.ru + 1e-6) + 1, dy = y - (r0 - 1) * G.ru;
  el.style.gridArea = \`\${r0} / \${c0} / span 1 / \${c1 + 1}\`;
  Object.assign(el.style, { marginTop: \`\${dy.toFixed(2)}px\`, alignSelf: 'start' });
  const h = inner.getBoundingClientRect().height;
  el.style.gridArea = \`\${r0} / \${c0} / span \${Math.max(1, Math.ceil((dy + h + G.g) / G.ru - 1e-3))} / \${c1 + 1}\`;
  return y + h;
}
/** Parts set \`lines\` of paper under the ink that ends at \`b\`: placed, their ink's top read, placed again by the
    difference. Their box's top. */
function follow(b: number, lines: number, els: HTMLElement[], place: (y: number) => void, grid: HTMLElement = homeGrid): number {
  let y = b + lines * G.lh;
  place(y);
  const t = inkOf(els, grid).top;
  if (Number.isFinite(t) && Math.abs(b + lines * G.lh - t) > 0.25) { y += b + lines * G.lh - t; place(y); }
  return y;
}
function layoutHomeDesk(say: HTMLElement, ws: number, fr: number, cueH: number, W: number, cols: number, moves: boolean, sayP: HTMLElement): void {
  const fix = (y: number) => y / G.ru + 1; // a part's place as a row, for the ways to it (jumpTo: (row - 1) × ru)
  // The reel, three and a half lines under the role, as a case's picture under its head.
  say.style.alignSelf = 'start'; // (its box its words, not its rows: the reel may start inside its last row)
  let b = inkOf([say], homeGrid).bottom;
  const y0 = b + UNDER_HEAD * G.lh, restH = ws / REEL_A + G.g + cueH;
  const whole = y0 + restH <= G.H;
  // (its stand as tall as the film at rest and its cue: the film drawn larger at the top of the sheet runs over it)
  { const r0 = Math.floor(y0 / G.ru) + 1, dy = y0 - (r0 - 1) * G.ru; reelEl.style.gridArea = \`\${r0} / 1 / span \${Math.max(1, Math.ceil((dy + restH + G.g) / G.ru - 1e-3))} / \${cols + 1}\`; Object.assign(reelEl.style, { marginTop: \`\${dy.toFixed(2)}px\`, alignSelf: 'start' }); }
  reelPin.style.height = \`\${restH.toFixed(2)}px\`;
  const grows = !whole && moves && ws < W - 0.5;
  const centred = (w: number) => ({ x: (W - w) / 2, w });
  reelGeo = { travel: grows ? y0 : 0, top: y0, W, s: centred(grows ? W : ws), e: centred(ws) };
  Object.assign(reelFilm.style, { left: \`\${reelGeo.s.x}px\`, top: '0', width: \`\${reelGeo.s.w}px\`, height: \`\${reelGeo.s.w / REEL_A}px\` });
  // the reel at rest: the film at its size, its cue under it (the cue's own ink read where it stands: only its place moves)
  { const cq = reelCue.getBoundingClientRect().top - homeGrid.getBoundingClientRect().top; b = y0 + ws / REEL_A + G.g + (inkOf([reelCue], homeGrid).bottom - cq); }
  // Who: the label, the paragraph, the facts side by side; then the companies' marks.
  const mast = $('.hc-mast', homeGrid), lead = $('.hc-lead', homeGrid), facts = $('.hc-facts', homeGrid), marks = $('.hc-marks', homeGrid);
  let ln = 5;
  while (ln > 3 && (ln * G.cu - G.g) / letter() > 75) ln--;
  const yA = follow(b, BETWEEN_PARTS, [mast, lead, facts], (y) => { hangAt(mast, y, 1, 3, $('.hm-in', mast)); hangAt(lead, y, 4, 3 + ln, $('.hl-in', lead)); hangAt(facts, y, 10, 12, $('.hf-in', facts)); });
  chRow.about = fix(yA);
  b = inkOf([mast, lead, facts], homeGrid).bottom;
  follow(b, BETWEEN_PARTS, [marks], (y) => hangAt(marks, y, 1, cols, $('.hk-in', marks)));
  b = inkOf([marks], homeGrid).bottom;
  // Selected work: its section stands for the travel while the cases open, the sheet held (fitPicks); its ink ends
  // where the last case's ends once it is open and the sheet lets the section go.
  const sec = $('.hc-work', homeGrid), pin = $('.hp-pin', sec);
  let pr = 0;
  const yW = follow(b, BETWEEN_PARTS, [$('.hp-in', sec)], (y) => {
    const r0 = Math.floor(y / G.ru + 1e-6) + 1;
    if (r0 !== pr) { fitPicks(r0, cols, UNDER_HEAD); pr = r0; }
    Object.assign(sec.style, { marginTop: \`\${(y - (r0 - 1) * G.ru).toFixed(2)}px\`, alignSelf: 'start' });
    pickGeo.top = y;
  });
  chRow.work = fix(yW);
  // (the first case's ink, its name or its picture, read where it stands, and the list moved by what is left over)
  {
    drawPicks(0, true);
    const want = inkOf([$('.hp-in', sec)], homeGrid).bottom + UNDER_HEAD * G.lh, got = inkOf([pickEls[0]], homeGrid).top;
    if (Number.isFinite(got) && Math.abs(want - got) > 0.25) { pickGeo.y0 += want - got; drawPicks(0, true); }
  }
  {
    if (pickGeo.moves) drawPicks(pickEls.length - 1, true);
    const p0 = pin.getBoundingClientRect().top - homeGrid.getBoundingClientRect().top, inPin = inkOf([pin], homeGrid).bottom - p0;
    b = pickGeo.moves ? yW + sec.getBoundingClientRect().height - pin.getBoundingClientRect().height + inPin : inkOf([sec], homeGrid).bottom;
    // the held sheet and the section both end where its ink ends, by the same amount, so the travel is the same and
    // no empty box of it stands over what comes next
    if (pickGeo.moves) {
      // (the frame holds every state: the case open at each step has a height of its own)
      let most = inPin;
      for (let i = 0; i < pickEls.length - 1; i++) { drawPicks(i, true); most = Math.max(most, inkOf([pin], homeGrid).bottom - p0); }
      const ph = pin.getBoundingClientRect().height, cut = Math.max(0, ph - Math.ceil(most + G.g));
      if (cut > 0) { pin.style.height = \`\${(ph - cut).toFixed(2)}px\`; sec.style.height = \`\${(sec.getBoundingClientRect().height - cut).toFixed(2)}px\`; }
    }
  }
  // Ask: its head, the line three and a half lines under it, an answer under the line.
  {
    const akh = $('.hc-akh', homeGrid), askEl = $('.hc-ask', homeGrid), ansEl = $('.hc-ans', homeGrid), ansIn = $('.ak-out', ansEl);
    const yK = follow(b, BETWEEN_PARTS, [akh], (y) => hangAt(akh, y, 1, cols, $('.stu-in', akh)));
    chRow.ask = fix(yK);
    b = inkOf([akh], homeGrid).bottom;
    let ac = 4;
    askEl.toggleAttribute('data-margin', false);
    const field = () => { const i = $('.ak-i', askEl), cs = getComputedStyle(i), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.2; return $('.ak-field', askEl).getBoundingClientRect().top - homeGrid.getBoundingClientRect().top + riseOf(fs, lh); };
    const placeAsk = (y: number) => {
      hangAt(askEl, y, ac, cols, $('.ak-top', askEl));
      const i = $('.ak-i', askEl), cs = getComputedStyle(i), pen = document.createElement('canvas').getContext('2d')!;
      pen.font = \`\${cs.fontWeight} \${cs.fontSize} \${cs.fontFamily}\`;
      if (ac > 1 && pen.measureText(OPEN).width > $('.ak-field', askEl).clientWidth) { ac = 1; askEl.setAttribute('data-margin', ''); hangAt(askEl, y, ac, cols, $('.ak-top', askEl)); }
    };
    // (the line's ink is its question, typed out only once it is seen: its capitals' top is read off the field)
    let y = b + UNDER_HEAD * G.lh;
    placeAsk(y);
    y += b + UNDER_HEAD * G.lh - field();
    placeAsk(y);
    let foot = y + $('.ak-top', askEl).getBoundingClientRect().height;
    ansEl.style.display = ansIn.childElementCount ? '' : 'none';
    if (ansIn.childElementCount) foot = hangAt(ansEl, foot, ac, cols, ansIn);
    b = inkOf([askEl, ansEl], homeGrid).bottom;
  }
  // Selected experiments: their head, and the films three and a half lines under it.
  {
    const pl = $('.hc-play', homeGrid), su = $('.hc-stu', homeGrid);
    chRow.play = fix(follow(b, BETWEEN_PARTS, [su], (y) => hangAt(su, y, 1, cols, $('.stu-in', su))));
    b = inkOf([su], homeGrid).bottom;
    follow(b, UNDER_HEAD, [pl], (y) => hangAt(pl, y, 1, cols, $('.hy-grid', pl)));
    b = inkOf([pl], homeGrid).bottom;
  }
  // The close: the last sheet, seven lines under the experiments; its paragraph at the window's top once it is reached,
  // the foot at the window's foot (paper between where the window is taller than both; three and a half lines at
  // least).
  const closeEl = $('.hc-close', homeGrid), closeIn = $('.hcl-in', closeEl), endEl = $('.h-end', homeGrid);
  {
    const c0 = 4, t = $('.hcl-t', closeIn);
    closeIn.style.paddingLeft = '';
    closeIn.style.setProperty('--cl-fs', sayP.style.fontSize || '');
    closeIn.style.setProperty('--cl-lh', sayP.style.lineHeight || '');
    t.style.maxWidth = \`\${(Math.min(8, cols - c0 + 1) * G.cu - G.g).toFixed(2)}px\`;
    t.style.marginTop = '';
    { const cs = getComputedStyle(t), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.2; t.style.marginTop = \`\${(-riseOf(fs, lh)).toFixed(2)}px\`; }
    const yC = follow(b, BETWEEN_PARTS, [closeEl], (y) => hangAt(closeEl, y, c0, cols, closeIn));
    chRow.close = chRow.contact = fix(yC);
    const inkC = inkOf([closeEl], homeGrid).bottom, footH = $('.he-in', endEl).getBoundingClientRect().height;
    const yE = Math.max(yC + G.H - footH, inkC + UNDER_HEAD * G.lh);
    const end = hangAt(endEl, yE, 1, cols, $('.he-in', endEl));
    homeRows = Math.max(Math.ceil((end + G.g) / G.ru - 1e-3), G.rows);
  }
  homeScroll(true);
}

/** How many row units a block of whole lines needs. */
const rowsFor =(el: HTMLElement) => Math.max(1, Math.ceil((el.getBoundingClientRect().height - 1) / G.ru));
/** The width a picture of Work's rows stands at in its cell: its columns', or less where the rows are too few
    for its height under \`above\` of paper. */
const thumbW = (cell: HTMLElement, a: number, above: number): number => {
  const W = cell.clientWidth, H = cell.clientHeight - G.lh - above;
  return W / a > H + 1 ? H * a : W;
};
/** Drop parts of a legend, least needed first, until it holds. */
function tighten(legend: HTMLElement, inner: HTMLElement): void {
  legend.removeAttribute('data-tight');
  for (const t of ['1', '2', '3']) {
    if (inner.scrollHeight <= inner.clientHeight + 1) break;
    legend.dataset.tight = t;
  }
}

/** Work. The cases and the films among them stand in rows: on a desk two to a row (WORK_ROWS), the first picture
    on the left edge and the second on the right, or a hero alone in the middle; on a phone one at a time, the
    width of the sheet. The title
    stands in the paper above the first picture. No row takes more rows than the sheet shows, and the first
    screen cuts neither a picture nor a text. Then the sites and the studies, each run after a row of paper
    and its own head. */
let workRows = 1;
let wsecRow: Record<WSec, number> = { cases: 1 };
function layoutWork(): void {
  const compact = isCompact(), cols = compact ? 6 : WORK_COLS;
  const head = $('.w-head', workGrid), end = $('.c-end', workGrid);
  const of = (sec: WSec) => ITEMS.map((it, i) => ({ it, el: itemEls[i] })).filter((x) => x.it.sec === sec);
  const put = (el: HTMLElement, c: Cell) => { el.style.gridArea = areaOf(c); };
  const rows: Record<WSec, number> = { cases: 1 };
  // (the pieces not of the kind on show stand nowhere: data-out, styles.css)
  for (const x of of('cases')) x.el.toggleAttribute('data-out', !inKind(x.it.key));
  const one = of('cases').filter((x) => inKind(x.it.key)), elOf = new Map(one.map((x) => [x.it.key, x]));
  // The least paper a picture keeps above it: half a row less the gutter, never under a line. The title's
  // capitals stand two lines tall less the gutter (sizeTitles).
  const paper = Math.max(G.lh, G.ru / 2 - G.g), title = 2 * G.lh - G.g;
  // A picture's feet stand a line above the last line of its cell: the rows that hold one \`h\` tall under \`above\` of paper.
  const rowsOf = (h: number, above: number) => Math.ceil((h + G.lh + G.g + above - 0.5) / G.ru);
  head.style.gridArea = \`1 / 1 / span 1 / span \${cols}\`;
  // His line under the title, as Articles' stands (2026-12-01): on the story's paragraph columns, the kinds under it,
  // a row of paper after it; the pictures start under that.
  const intro = $('.w-intro', workGrid);
  const introR = block(intro, 2, compact ? 1 : 4, compact ? cols : 9, $('.wi-in', intro));
  // (a row of paper after it, unless its last row is mostly paper already)
  const row0 = 2 + introR + (introR * G.ru - $('.wi-in', intro).getBoundingClientRect().height > 0.6 * G.ru ? 0 : 1);
  let row = row0;
  if (!compact) {
    const table = (workKind ? workRowsFor(inKind) : WORK_ROWS).map((r) => r.filter(([k]) => elOf.has(k)));
    // A case the table does not name hangs after it, two to a row.
    const rest = one.filter((x) => x.it.kind !== 'text' && !table.some((r) => r.some(([k]) => k === x.it.key)));
    for (let i = 0; i < rest.length; i += 2) table.push(rest.slice(i, i + 2).map((x, j): [string, number] => [x.it.key, j ? 5 : 6]));
    // Where every column of the sheet is free from: a picture starts as soon as its own columns are, so a pair set off
    // leaves no hole for the next to fall short of. A picture alone in its row starts under everything and closes it.
    const free: number[] = Array(cols + 2).fill(row0);
    const freeIn = (a: number, b: number) => { let m = 1; for (let c = a; c <= b; c++) m = Math.max(m, free[c]); return m; };
    const take = (a: number, b: number, r: number) => { for (let c = a; c <= b; c++) free[c] = Math.max(free[c], r); };
    // the rows each picture stands on, so that no two side by side end on one line
    const stood: Array<{ top: number; end: number }> = [];
    table.filter((r) => r.length).forEach((pair, i) => {
      // Every picture as wide as its columns and as tall as its own proportion asks: never covered, never cut.
      const hs = pair.map(([k, c]) => (c * G.cu - G.g) / shapeOf(elOf.get(k)!.it.media).a);
      if (i && pair.length === 2) {
        // A pair is set off on purpose, each picture on a row of its own: each starts where its columns are free, and
        // where the two would start together the shorter hangs lower than the taller's top, so neither tops nor feet
        // meet; two of a height are set apart, one side then the other from pair to pair. Each text under its picture.
        const air = Math.max(paper, G.ru - G.g); // a whole row of paper over each, so the sheet breathes as it runs
        const prs = hs.map((h) => rowsOf(h, air)), capped = prs.map((r) => r > G.rows);
        const pr = prs.map((r) => Math.min(r, G.rows));
        const tall = pr[0] >= pr[1] ? 0 : 1, short = 1 - tall, diff = pr[tall] - pr[short];
        const cs = pair.map(([, c], j) => (j ? cols + 1 - c : 1));
        // its own columns and the one on each side must be free: two pictures never stand closer than a column of paper
        const at = pair.map(([, c], j) => freeIn(Math.max(1, cs[j] - 1), Math.min(cols, cs[j] + c)));
        // where the two would start within a row of each other, they are set off on purpose
        if (Math.abs(at[0] - at[1]) < 2) {
          const top = Math.max(...at);
          at[0] = at[1] = top;
          if (diff >= 4) at[short] += Math.round(diff / 2);
          else at[i % 2 ? 0 : 1] += Math.max(3, Math.round(G.rows * 0.15));
        }
        capped.forEach((c, j) => { if (c) at[j] += 1; }); // a picture that fills its rows keeps a row of paper over it
        pair.forEach(([k, c], j) => {
          // feet never on a line beside another's: a row lower at a time until the two stand two rows apart
          for (let n = 0; n < 4 && stood.some((q) => q.top < at[j] + pr[j] && at[j] < q.end && Math.abs(q.end - (at[j] + pr[j])) < 2); n++) at[j] += 1;
          stood.push({ top: at[j], end: at[j] + pr[j] });
          const x = elOf.get(k)!, a = shapeOf(x.it.media).a, col = cs[j], r0 = at[j];
          put(x.el, [col, r0, col + c - 1, r0 + pr[j] - 1]);
          const ti = x.el.querySelector<HTMLElement>('.t-img');
          if (ti) Object.assign(ti.dataset, { box: num(a, 4), above: '0', right: j ? '1' : '', mid: '' });
          const t = elOf.get(\`t:\${k}\`), tc = Math.min(c, 4);
          if (!t) { take(col, col + c - 1, r0 + pr[j]); return; }
          const w = thumbW(x.el, a, 0), off2 = x.el.clientWidth - w, over = tc * G.cu - G.g - w;
          // the text's columns start where its picture does: the whole columns of the lead move its cell, only what is
          // left is margin (2026-11-29: a picture set in from its cell's edge squeezed its text to a sliver)
          let lead = off2 > 0 && j ? off2 : 0;
          const sh = Math.max(0, Math.min(cols - tc + 1 - col, Math.floor((lead + 0.5) / G.cu))), tcol = col + sh;
          lead = Math.max(0, lead - sh * G.cu);
          t.el.style.marginLeft = lead ? \`\${num(lead)}px\` : '';
          t.el.style.marginRight = !j && over > 1 ? \`\${num(over)}px\` : '';
          t.el.style.setProperty('--pic-w', \`\${num(w)}px\`);
          t.el.toggleAttribute('data-wide', w > tc * G.cu - G.g + 1);
          t.el.style.gridArea = \`\${r0 + pr[j]} / \${tcol} / span 1 / \${tcol + tc}\`;
          const R = rowsFor($('.wt-in', t.el));
          put(t.el, [tcol, r0 + pr[j], tcol + tc - 1, r0 + pr[j] + R - 1]);
          take(col, col + c - 1, r0 + pr[j] + R);
        });
        row = freeIn(1, cols);
        return;
      }
      row = freeIn(1, cols);
      // The first row, and a hero: the taller sets the rows; both stand on the row's last line, and their texts start
      // together under it.
      // (the first row no longer holds the title in its paper: his line stands between them since 2026-12-01)
      let pr = rowsOf(Math.max(...hs), i ? paper : 0);
      // Never more rows than a sheet shows: a picture too tall for them at the width of its columns stands
      // narrower, fitted by its height (fitThumbs), after a row of paper. The title keeps its paper over the first.
      let full = pr > G.rows;
      if (full) { pr = G.rows; if (i) row += 1; }
      // (the first stands at its own size under his line, cut by the first screen's fold where it is taller than what
      //  is left of it, its words at the distance every name keeps from its picture: Braz, 2026-12-01, "pode dar um crop
      //  no fold do kuroko e manter o padrão de distância do nome para o projeto, não tem problema cropar")
      const tg = 0;
      const place = (): number => {
        let R = 0;
        const texts: Array<{ el: HTMLElement; col: number; c: number }> = [];
        pair.forEach(([k, c], j) => {
          const hero = pair.length === 1, x = elOf.get(k)!, a = shapeOf(x.it.media).a;
          const col = hero ? (cols - c) / 2 + 1 : j ? cols + 1 - c : 1;
          const above = 0;
          put(x.el, [col, row, col + c - 1, row + pr - 1]);
          // The second picture keeps the sheet's right edge where it stands narrower than its columns, a hero the middle.
          const ti = x.el.querySelector<HTMLElement>('.t-img');
          if (ti) Object.assign(ti.dataset, { box: num(a, 4), above: num(above), right: j ? '1' : '', mid: hero ? '1' : '' });
          // The text keeps a reading measure: four columns at most and never wider than its picture, under the
          // picture's left edge.
          const t = elOf.get(\`t:\${k}\`), tc = Math.min(c, 4);
          if (!t) return;
          const w = thumbW(x.el, a, above), off = x.el.clientWidth - w, over = tc * G.cu - G.g - w;
          // the text's columns start where its picture does: the whole columns of the lead move its cell, only what is
          // left is margin (2026-11-29: Dotetsu, a hero fitted by its height at 1280 × 720, had its text 53 px wide)
          let lead = off > 0 ? (hero ? off / 2 : j ? off : 0) : 0;
          const sh = Math.max(0, Math.min(cols - tc + 1 - col, Math.floor((lead + 0.5) / G.cu))), tcol = col + sh;
          lead = Math.max(0, lead - sh * G.cu);
          t.el.style.marginLeft = lead ? \`\${num(lead)}px\` : '';
          t.el.style.marginRight = !j && over > 1 ? \`\${num(over)}px\` : '';
          // a picture wider than its text keeps the way through its pictures at its own right edge (styles.css)
          t.el.style.setProperty('--pic-w', \`\${num(w)}px\`);
          t.el.toggleAttribute('data-wide', w > tc * G.cu - G.g + 1);
          t.el.style.gridArea = \`\${row + pr + tg} / \${tcol} / span 1 / \${tcol + tc}\`;
          R = Math.max(R, rowsFor($('.wt-in', t.el)));
          texts.push({ el: t.el, col: tcol, c: tc });
        });
        texts.forEach((t) => put(t.el, [t.col, row + pr + tg, t.col + t.c - 1, row + pr + tg + R - 1]));
        return R;
      };
      const R = place();
      row += pr + tg + R;
      take(1, cols, row);
    });
  } else {
    // A phone reads one project at a time: its picture the width of the sheet, in its own proportion, then its text.
    // Never more rows than a sheet shows with the name under it: a taller picture is fitted to them by its height.
    // (the rows the first name takes, measured: two until its title went up a size on a phone, 2026-11-29; a phone
    // lying down then cut it at the first screen's foot)
    const t1 = one.find((x) => x.it.kind === 'text');
    let nameRows = 2;
    if (t1) { t1.el.style.margin = ''; t1.el.removeAttribute('data-wide'); t1.el.style.gridArea = \`1 / 1 / span 1 / span \${cols}\`; nameRows = Math.max(2, rowsFor($('.wt-in', t1.el))); }
    const most = Math.max(2, G.rows - nameRows);
    // (the first picture stands under his line at its own size, cut by the fold where it must be: 2026-12-01)
    let first = false, firstPic = true;
    for (const x of one) {
      if (x.it.kind === 'text') {
        x.el.style.margin = '';
        x.el.removeAttribute('data-wide'); // a phone's text is as wide as its picture
        x.el.style.gridArea = \`\${row} / 1 / span 1 / span \${cols}\`;
        const R = rowsFor($('.wt-in', x.el));
        put(x.el, [1, row, cols, row + R - 1]);
        row += R;
        continue;
      }
      const h = (cols * G.cu - G.g) / shapeOf(x.it.media).a;
      let pr = rowsOf(h, first || firstPic ? 0 : paper);
      if (first) {
        // The title stands in the paper above the first picture; where the picture leaves none, on rows of its own.
        while (pr * G.ru - G.g - G.lh - h < title + paper) pr += 1;
        if (pr > most) {
          const hr = Math.ceil((title + paper) / G.ru);
          head.style.gridArea = \`1 / 1 / span \${hr} / span \${cols}\`;
          row += hr;
          pr = Math.max(2, most - hr);
        }
      } else if (pr > most) { row += 1; pr = most; } // a row of paper before a picture that fills its rows
      firstPic = false;
      put(x.el, [1, row, cols, row + pr - 1]);
      row += pr;
      first = false;
    }
  }
  const last = compact ? row : Math.max(row, G.rows);
  end.style.gridArea = \`\${last} / 1 / span 1 / span \${cols}\`;
  workRows = last;
  wsecRow = rows;
}

/** Contact: the title in the paper of its first row; his sentence from the fourth column, as the story's quotation
    stands; the rows of what he is open to, to the margins; then the way to write, its address set large from the
    fourth column, as large as the width it has lets it stand on one line. */
/** Contact, laid out: the title on the first row; from the second, his portrait on the four columns at the left, as
    tall as its proportion asks and the sheet allows, his name and where he is under it; the words from the sixth
    column, each part on the reading line after the one before it. On one column, the portrait across, the words under
    it. */
function layoutContact(): void {
  const compact = isCompact(), cols = compact ? 6 : 12, { lh, g, cu, ru } = G;
  park(contactGrid);
  const head = $('.ct-head', contactGrid), pic = $('.ct-pic', contactGrid), say = $('.ct-say', contactGrid), open = $('.ct-open', contactGrid), write = $('.ct-write', contactGrid), xp = $('.ct-xp', contactGrid);
  head.style.gridArea = \`1 / 1 / span 1 / span \${cols}\`;
  head.style.alignSelf = compact ? '' : 'start'; // (on a desk its box its words, read for the paper under it)
  const at = (el: HTMLElement, y: number, h: number, ca: number, cb: number) => {
    const r0 = Math.floor(y / ru) + 1, dy = y - (r0 - 1) * ru, n = Math.max(1, Math.ceil((dy + h + g) / ru));
    el.style.gridArea = \`\${r0} / \${ca} / span \${n} / \${cb + 1}\`;
    Object.assign(el.style, { marginTop: \`\${dy.toFixed(2)}px\`, height: \`\${h.toFixed(2)}px\`, alignSelf: 'start' });
  };
  const high = (el: HTMLElement, ca: number, cb: number, inner: HTMLElement) => {
    el.style.gridArea = \`3000 / \${ca} / span 1 / \${cb + 1}\`;
    Object.assign(el.style, { marginTop: '', height: '', alignSelf: 'start' });
    return inner.getBoundingClientRect().height;
  };
  // the portrait, whole, in its own proportion; on a desk its top and the sentence's capitals three and a half lines
  // under the title's ink, as every head stands over what it heads (2026-12-11; until then on the second row, three and
  // a half to six and a half lines under it by the window), its foot still the first sheet's
  const top0 = compact ? ru : inkOf([head], contactGrid).bottom + UNDER_HEAD * lh;
  const capH = lh * 1.5, room = compact ? Infinity : G.rows * ru - g - top0 - capH;
  let ph = 0;
  const setPic = (pc: number) => {
    ph = Math.min((pc * cu - g) / contact.portrait.a, room);
    const pw = ph * contact.portrait.a;
    Object.assign($('.ct-ph', pic).style, { width: \`\${pw.toFixed(2)}px\`, height: \`\${ph.toFixed(2)}px\` });
    $('.ct-cap', pic).style.width = \`\${pw.toFixed(2)}px\`;
    at(pic, top0, ph + capH, 1, pc);
  };
  setPic(compact ? cols : 4);
  // who, beside it (under it on a phone)
  const c0 = compact ? 1 : 6;
  let y = compact ? top0 + ph + capH + 2 * lh : top0;
  let sh = high(say, c0, cols, $('.cs-in', say));
  // A tablet upright: where the sentence beside the portrait would run far past its foot (a narrow column, a great
  // many short lines), the portrait stands on half the sheet and the sentence under it, across the sheet (found at
  // 820 × 1180, 2026-11-28).
  const under = !compact && sh > (ph + capH) * 1.25;
  if (under) { setPic(6); y = top0 + ph + capH + 2 * lh; sh = high(say, 1, cols, $('.cs-in', say)); at(say, y, sh, 1, cols); }
  else at(say, y, sh, c0, cols);
  // The way down (Braz, 2026-11-29: "No about, como temos um fit perfeito ali, deixa uma seta apontando para baixo,
  // alinhado à esquerda do headline"): where the portrait and the sentence share the first sheet, an arrow in the
  // sentence's size, its ink on the sentence's left edge and its foot on the portrait's foot, measured from the
  // letters' own outlines (canvas), the baseline from the line itself. Not where the sentence comes down near the
  // portrait's foot, nor where the two stand one under the other.
  {
    const down = $('.ct-down', contactGrid), a = $('.cd-a', down), sp = $('.say', say);
    const fit = !compact && !under;
    down.hidden = !fit;
    if (fit) {
      const cs = getComputedStyle(sp);
      Object.assign(down.style, { fontSize: cs.fontSize, lineHeight: cs.lineHeight });
      high(down, c0, cols, a);
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = \`\${cs.fontWeight} \${cs.fontSize} \${cs.fontFamily}\`;
      const ar = pen.measureText('\\u2193'), first = pen.measureText((sp.textContent ?? 'I').trim().charAt(0).toUpperCase());
      a.style.transform = \`translateX(\${(ar.actualBoundingBoxLeft - first.actualBoundingBoxLeft).toFixed(2)}px)\`;
      const box = down.getBoundingClientRect(), base = $('.cd-base', down).getBoundingClientRect().top - box.top;
      const foot = base + ar.actualBoundingBoxDescent, inkTop = base - ar.actualBoundingBoxAscent, h = box.height;
      const top = top0 + ph - foot;
      if (top + inkTop < y + sh + 2 * lh) down.hidden = true;
      else at(down, top, h, c0, cols);
    }
  }
  // The flag (Braz, 2026-11-29: "uma bandeira do Brasil wireframe… maior, meio sangrando nos textos mesmo… um lençol ou
  // cobertor floating… entre o headline e o restante, tem que ser alinhada à esquerda do texto, mas meio que livre"): a
  // sheet of paper with Brazil's lines on it (flag.ts, fetched with three.js the first time About is laid out with room
  // for it), its left edge on the sentence's, as wide as nine tenths of the sentence's columns, held about midway between
  // the sentence's middle and the portrait's foot, under the words. Its canvas runs half as high again as the flag, for
  // its waves and its turn.
  // On a phone, and where the portrait and the sentence stand one under the other (Braz, 2026-11-29: "a bandeira não
  // está aparecendo no meu iPhone também"): under the sentence, between it and the rest, its left edge on the text's,
  // nine tenths of the text's width; its canvas runs out to the window's two edges and up into the sentence's last
  // lines, and what comes after starts under it.
  let flagRoom = 0;
  {
    const fl = $('.ct-flag', contactGrid);
    const fit = !compact && !under;
    fl.hidden = false;
    if (!fit) {
      const mg = Math.max(0, Math.round(contactGrid.getBoundingClientRect().left - contactGrid.closest<HTMLElement>('.pan')!.getBoundingClientRect().left));
      const sw = cols * cu - g, fw = Math.min(sw * 0.9, 560), fh = fw / 1.43, top = y + sh * 0.5, tall = sh * 0.5 + fh * 1.42;
      at(fl, top, tall, 1, cols);
      Object.assign(fl.style, { marginLeft: \`\${-mg}px\`, width: \`calc(100% + \${2 * mg}px)\`, justifySelf: 'start' });
      flagRoom = fh * 1.2;
      const frame = { x: mg, cy: sh * 0.5 + fh * 0.66, w: fw };
      void import('./flag').then((m) => { if (!fl.hidden) m.flagIn(fl, frame); }, () => { fl.hidden = true; });
    }
    if (fit) {
      // The canvas is its room to float, much larger than the flag (2026-11-29: "não quero que a bandeira dê o crop no
      // lado esquerdo, a área útil dela deve ser bem maior"): from the column between the portrait and the sentence to
      // the right margin, from a line over the sentence to a line before the next part (it never comes down into it).
      // The flag at rest: its left edge on the sentence's, nine tenths of the sentence's width (less where the room down
      // to the next part is short), its middle about midway between the sentence's middle and the portrait's foot.
      const limit = Math.max(top0 + ph + capH, y + sh) + 2 * lh, top = Math.max(top0, y - lh), tall = limit - top;
      const sw = (cols - c0 + 1) * cu - g, fw = Math.min(sw * 0.9, ((limit - (y + sh * 0.3)) / 1.35) * 1.43), fh = fw / 1.43;
      const mid = Math.min((y + sh * 0.55 + top0 + ph + capH) / 2, limit - fh * 0.68);
      at(fl, top, tall, c0 - 1, cols);
      Object.assign(fl.style, { marginLeft: '', width: '', justifySelf: '' });
      const frame = { x: cu, cy: mid - top, w: fw };
      void import('./flag').then((m) => { if (!fl.hidden) m.flagIn(fl, frame); }, () => { fl.hidden = true; });
    }
  }
  // his story, a part to a place: its name and years in the margin, his words on the body, on a measure that reads
  // (six columns of the twelve), each part under the last
  y = compact || under ? y + sh + flagRoom + 3 * lh : Math.max(top0 + ph + capH, y + sh) + 3 * lh;
  const t0 = compact ? 1 : 6, t1 = compact ? cols : 11;
  // (on a desk since 2026-12-11 the paper is read from ink to ink, on the scale of the home and the cases: three and a
  // half lines between two parts of one kind, seven between one kind and the next. Until then three, four and three
  // and one lines between boxes, which read as 3.5, 4.5 and 5 lines: tools/probes/spaceaudit.mjs)
  let prev: HTMLElement[] = [];
  /** Set what comes next: on a desk \`lines\` of paper under the ink of what stood last; on a phone where y is. */
  const next = (lines: number, els: HTMLElement[], place: (y: number) => void) => {
    if (!compact && prev.length) y = follow(inkOf(prev, contactGrid).bottom, lines, els, place, contactGrid); else place(y);
    prev = els;
  };
  const setParts = (sel: string, first: number) => {
    $$<HTMLElement>(sel, contactGrid).forEach((part, i) => {
      const h0 = part.querySelector<HTMLElement>('.ab-h')!, t = part.querySelector<HTMLElement>('.ab-t')!;
      part.style.display = 'contents';
      const hh = high(h0, 1, compact ? cols : 4, h0.querySelector<HTMLElement>('.abh-in')!);
      const th = high(t, t0, t1, t.querySelector<HTMLElement>('.abt-in')!);
      const off = compact ? hh + lh / 2 : 0;
      next(i ? UNDER_HEAD : first, [h0, t], (yy) => { at(h0, yy, hh, 1, compact ? cols : 4); at(t, yy + off, th, t0, t1); });
      y = Math.max(y + hh, y + off + th) + 3 * lh;
    });
  };
  setParts('.ab-p:not([data-after])', BETWEEN_PARTS);
  // Experience, the résumé, across the sheet
  const xh = high(xp, 1, cols, $('.xp-in', xp));
  next(BETWEEN_PARTS, [xp], (yy) => at(xp, yy, xh, 1, cols));
  y += xh + 4 * lh;
  // how he works, after what he did
  setParts('.ab-p[data-after]', BETWEEN_PARTS);
  y += lh;
  // what he is open to, and the way to write, on the body
  const oh = high(open, c0, cols, $('.co-in', open));
  next(BETWEEN_PARTS, [open], (yy) => at(open, yy, oh, c0, cols));
  y += oh + 3 * lh;
  // the address as large as its column holds it on one line
  const mail = $<HTMLAnchorElement>('.cw-mail a', write);
  mail.style.fontSize = '';
  write.style.gridArea = \`3000 / \${c0} / span 1 / \${cols + 1}\`;
  const roomW = mail.parentElement!.clientWidth, wide = mail.scrollWidth;
  if (wide > roomW) mail.style.fontSize = \`\${((parseFloat(getComputedStyle(mail).fontSize) * roomW) / wide - 0.5).toFixed(2)}px\`;
  const wh = high(write, c0, cols, $('.cw-in', write));
  next(BETWEEN_PARTS, [write], (yy) => at(write, yy, wh, c0, cols));
}

/** Articles: the title in the paper of its first row, as Work's; his line under it on the columns the story's
    paragraph takes; then the pieces on a grid of their own with the sheet's rows and columns (.a-list), a row of
    paper between one line of them and the next. On a desk the lead (its picture on eight columns, its words on the
    four after), two to a line, then three; on a phone the lead across, then a list: each picture on two columns, its
    words on the four after it. */
let articlesRows = 1;
function layoutArticles(): void {
  const compact = isCompact(), cols = compact ? 6 : 12;
  park(articlesGrid);
  const head = $('.a-head', articlesGrid), intro = $('.a-intro', articlesGrid), list = $('.a-list', articlesGrid), end = $('.c-end', articlesGrid);
  head.style.gridArea = \`1 / 1 / span 1 / span \${cols}\`;
  for (const el of [head, intro, list, end, ...$$<HTMLElement>('.at', list)]) Object.assign(el.style, { marginTop: '', alignSelf: '', height: '' });
  if (!compact) { layoutArticlesDesk(head, intro, list, end, cols); return; }
  let row = 2;
  // his line stands over the pieces as a standfirst does, with a row of paper under it
  row += block(intro, row, compact ? 1 : 4, compact ? cols : 9, $('.ai-in', intro)) + 1;
  const tiles = $$<HTMLElement>('.at', list);
  list.style.gridArea = \`\${row} / 1 / span 1 / span \${cols}\`;
  // the lines: [first tile, how many, columns each]
  const lines: Array<[number, number, number]> = [];
  for (let i = 0; i < tiles.length;) {
    const k = tiles[i].dataset.kind, n = compact ? 1 : k === 'lead' ? 1 : k === 'half' ? 2 : 3;
    const take = Math.min(n, tiles.length - i);
    lines.push([i, take, compact ? cols : cols / n]);
    i += take;
  }
  let r = 1;
  for (const [i0, n, w] of lines) {
    const set = tiles.slice(i0, i0 + n);
    set.forEach((t, j) => { t.style.setProperty('--n', String(w)); t.style.gridArea = \`\${r} / \${1 + j * w} / span 1 / span \${w}\`; });
    const R = Math.max(...set.map((t) => Math.max(1, Math.ceil(($('.at-a', t).getBoundingClientRect().height + G.g - 1) / G.ru))));
    set.forEach((t, j) => { t.style.gridArea = \`\${r} / \${1 + j * w} / span \${R} / span \${w}\`; });
    // a row of paper between lines; in the phone's list, under a hairline, none
    r += R + (compact && i0 > 0 ? 0 : 1);
  }
  const R = r - 1 - (compact ? 0 : 1);
  list.style.gridArea = \`\${row} / 1 / span \${Math.max(1, R)} / span \${cols}\`;
  row += Math.max(1, R) + 1;
  const last = compact ? row : Math.max(row, G.rows);
  end.style.gridArea = \`\${last} / 1 / span 1 / span \${cols}\`;
  articlesRows = last;
}

/** Articles on a desk, set in pixels as the home and the cases are (2026-12-11, the paper audit: on whole rows the
    paper between his line and the pieces ran from 6 to 14 lines by the window, and between two lines of pieces the
    same): his line three and a half lines under the title, the pieces seven under it, seven lines between one line of
    pieces and the next, the way back seven under the last. */
function layoutArticlesDesk(head: HTMLElement, intro: HTMLElement, list: HTMLElement, end: HTMLElement, cols: number): void {
  head.style.alignSelf = 'start';
  let b = inkOf([head], articlesGrid).bottom;
  follow(b, UNDER_HEAD, [intro], (y) => hangAt(intro, y, 4, 9, $('.ai-in', intro)), articlesGrid);
  b = inkOf([intro], articlesGrid).bottom;
  // the pieces, in lines, inside the list's own rows (its top is their 0)
  const tiles = $$<HTMLElement>('.at', list);
  list.style.gridArea = \`1 / 1 / span 1 / span \${cols}\`;
  const lines: HTMLElement[][] = [];
  for (let i = 0; i < tiles.length;) {
    const k = tiles[i].dataset.kind, n = k === 'lead' ? 1 : k === 'half' ? 2 : 3, set = tiles.slice(i, i + Math.min(n, tiles.length - i));
    set.forEach((t) => t.style.setProperty('--n', String(cols / n)));
    lines.push(set);
    i += set.length;
  }
  const lineAt = (set: HTMLElement[], y: number) => set.forEach((t, j) => {
    const w = Number(t.style.getPropertyValue('--n')), r0 = Math.floor(y / G.ru + 1e-6) + 1, dy = y - (r0 - 1) * G.ru;
    t.style.gridArea = \`\${r0} / \${1 + j * w} / span 1 / span \${w}\`;
    Object.assign(t.style, { marginTop: \`\${dy.toFixed(2)}px\`, alignSelf: 'start' });
    const h = $('.at-a', t).getBoundingClientRect().height;
    t.style.gridArea = \`\${r0} / \${1 + j * w} / span \${Math.max(1, Math.ceil((dy + h + G.g) / G.ru - 1e-3))} / span \${w}\`;
  });
  let foot = 0;
  lines.forEach((set, i) => {
    if (!i) lineAt(set, 0);
    else follow(foot, BETWEEN_PARTS, set, (y) => lineAt(set, y), list);
    foot = inkOf(set, list).bottom;
  });
  const boxFoot = Math.max(...tiles.map((t) => t.getBoundingClientRect().bottom)) - list.getBoundingClientRect().top;
  const yL = follow(b, BETWEEN_PARTS, [tiles[0]], (y) => { hangAt(list, y, 1, cols); list.style.height = \`\${boxFoot.toFixed(2)}px\`; hangAt(list, y, 1, cols); }, articlesGrid);
  b = yL + foot;
  let yE = follow(b, BETWEEN_PARTS, [end], (y) => hangAt(end, y, 1, cols), articlesGrid);
  if (yE < (G.rows - 1) * G.ru) { yE = (G.rows - 1) * G.ru; hangAt(end, yE, 1, cols); } // never above the first sheet's last row
  const eb = yE + end.getBoundingClientRect().height;
  articlesRows = Math.max(Math.ceil((eb + G.g) / G.ru - 1e-3), G.rows);
}

// ── A piece of Articles, on a page of its own ─────────────────────────────────
// His published pieces, read here whole (Braz, 2026-11-27: "os artigos vão viver dentro do site, não é link para
// outro lugar, vamos precisar as páginas internas"). scripts/import-articles.mjs brought in each one's words and
// pictures as published; the page reads its text.json, beside its pictures, when the piece opens.

interface ArtPic { kind: 'image' | 'video'; src: string; poster?: string; w: number; h: number; caption?: string; credit?: string }
type ArtItem = string | { lead: string; t: string };
type ArtBlock =
  | { k: 'p' | 'q' | 'quote'; t: string; voice?: 'publisher' | 'him' }
  | { k: 'h'; t: string; level?: number }
  | { k: 'ul' | 'ol'; items: ArtItem[] }
  | { k: 'hr' }
  | ({ k: 'img' } & ArtPic);
interface ArtText { id: string; subtitle: string | null; by: string | null; cover: ArtPic | null; youtube?: string; blocks: ArtBlock[]; words: number; edit?: string }

let articleId = articles.list[0].id; // the piece the sheet is for
let articleText: ArtText | null = null;
let articleShown = ''; // the piece the sheet holds now
let articleRows = 1;
const artIndexOf = (id: string) => articles.list.findIndex((a) => a.id === id);
const artIndex = () => Math.max(0, artIndexOf(articleId));
const artTexts = new Map<string, Promise<ArtText | null>>();
/** A piece's words, fetched once, as soon as a way to it is pointed at; a fetch that failed is tried again. */
function textOf(id: string): Promise<ArtText | null> {
  let p = artTexts.get(id);
  if (!p) {
    p = fetch(\`media/articles/\${id}/text.json\`).then((r) => (r.ok ? (r.json() as Promise<ArtText>) : null)).catch(() => null);
    artTexts.set(id, p);
    void p.then((t) => { if (!t) artTexts.delete(id); });
  }
  return p;
}
/** Open a piece: its words fetched, then its sheet wiped in as any other is; over another piece, from its side. */
async function openArticle(id: string, o: { silent?: boolean; side?: 1 | -1 } = {}): Promise<void> {
  if (artIndexOf(id) < 0) return;
  const t = await textOf(id);
  if (view === 'article' && articleShown === id) { glideTo(articlePan, 0); return; }
  if (view !== 'article') articleShown = ''; // a piece opened from elsewhere opens at its top
  articleId = id; articleText = t;
  dirty.add('article');
  go('article', { silent: o.silent, side: o.side, renew: view === 'article' });
}
/** The piece before or after this one on Articles, newest first; past the last, the first. */
function stepArticle(d: number): void {
  const n = articles.list.length;
  void openArticle(articles.list[(artIndex() + d + n) % n].id, { side: d > 0 ? 1 : -1 });
}
/** The interview plays where its still was, from YouTube, once it is asked for: nothing of YouTube loads before. */
function playInterview(b: HTMLElement): void {
  const pic = b.closest<HTMLElement>('.ap-pic'), id = b.dataset.yt;
  if (!pic || !id) return;
  const f = document.createElement('iframe');
  f.src = \`https://www.youtube-nocookie.com/embed/\${id}?autoplay=1&rel=0\`;
  f.title = articles.list[artIndex()].title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  pic.replaceChildren(f);
}

/** A line of his as published: an address in it a link out, a line he broke broken. */
const artLine = (t: string) => esc(t)
  .replace(/(^|\\s)((?:https?:\\/\\/|www\\.)\\S*[^\\s.,;:!?)])/g, (_m, sp: string, u: string) => \`\${sp}<a href="\${u.startsWith('http') ? u : \`https://\${u}\`}" target="_blank" rel="noopener">\${u} ↗</a>\`)
  .replace(/\\n/g, '<br>');
/** A quotation short enough to stand large, as the page's own quotations do: the page's red marks round it, whose
    words they are under it. A longer one stays in the text, set in a column. */
function pullOf(t: string): { q: string; from?: string } | null {
  const m = /^“([^”]+)”\\s*[—–]\\s*(.+)$/.exec(t.trim());
  const q = m ? m[1].trim() : t.trim().replace(/^“([^”]*)”$/, '$1');
  return q.length <= 130 ? { q, from: m?.[2] } : null;
}
const artCap = (m: ArtPic) => {
  const credit = m.credit && !(m.caption ?? '').includes(m.credit) ? m.credit : '';
  return m.caption || credit ? \`<figcaption class="ap-cap">\${m.caption ? \`<span class="t">\${esc(m.caption)}</span>\` : ''}\${credit ? \`<span class="k">\${m.caption ? ' — ' : ''}\${esc(credit)}</span>\` : ''}</figcaption>\` : '';
};
/** A picture of a piece in its own proportion; an animated one as the film it was made into; the interview's still
    with the way to play it. */
const artPic = (m: ArtPic, o: { cover?: boolean; rule?: boolean; yt?: string } = {}) => \`<figure class="ap-fig"\${o.cover ? ' data-cover' : ''}\${o.rule ? ' data-rule' : ''} data-a="\${num(m.w / m.h, 4)}" data-ow="\${m.w}"><span class="ap-pic">\` +
  (m.kind === 'video' ? \`<video src="\${m.src}" poster="\${m.poster ?? ''}" muted loop playsinline preload="none" aria-hidden="true"></video>\`
    : \`<img src="\${m.src}" alt="\${esc(m.caption ?? '')}" loading="\${o.cover ? 'eager' : 'lazy'}" decoding="async" draggable="false">\`) +
  (o.yt ? \`<button type="button" class="s-start ap-play" data-yt="\${o.yt}" aria-label="Play the interview, from YouTube">\${PLAY}<span class="s-l">Play the interview</span></button>\` : '') +
  \`</span>\${artCap(m)}</figure>\`;

/** A piece's page, set as a magazine sets a feature (Braz, 2026-11-27: "melhorar profundamente a diagramação dos
    artigos, bem inspirado por revista, editorial"). The opening: its number in the column of labels, its title in the
    fourth size across the sheet from the fourth column, the line under it and, beside that, its facts; then its
    cover, drawn (artcover.ts), out to the window's edges. Then its words as published, on the reading measure, a line
    of paper between paragraphs, no letter dropped (Braz, 2026-11-27: "não quero usar capitulares"); each part a heading opens
    under a hairline, the heading in the column of labels; a short quotation large; a picture after the text it
    follows, its words beside it in the column of labels; pictures one after another, near in proportion, in lines
    across the sheet; a red square where the text ends. Then where it was published, and the pieces before and after. */
function renderArticleView(): void {
  const i = artIndex(), a = articles.list[i], t = articleText, n = articles.list.length;
  articleShown = articleId;
  const mins = t?.words ? Math.max(1, Math.round(t.words / 230)) : 0;
  const facts: Array<[string, string]> = [['Date', dayOf(a.date)], ['On', a.venue], ...(a.kind ? [['Kind', a.kind] as [string, string]] : []), ...(mins ? [['Read', \`\${mins} min\`] as [string, string]] : [])];
  const parts: string[] = [\`<header class="ap-head"><div class="ah-in"><p class="k-n ap-no">ARTICLE \${pad(i + 1)}</p>\` +
    \`<h2 class="say ap-tt">\${sense(a.title)}</h2>\${t?.subtitle ? \`<p class="ps ap-sub">\${esc(t.subtitle)}</p>\` : ''}\` +
    \`<dl class="sp-rows ap-f">\${facts.map(([k, v]) => \`<div><dt>\${esc(k)}</dt><dd>\${esc(v)}</dd></div>\`).join('')}</dl></div></header>\`];
  // its cover, drawn by rule (artcover.ts), in place of the picture it was published with; the interview plays over it
  parts.push(\`<figure class="ap-fig" data-cover data-a="\${num(COVER_A, 4)}" data-ow="100000"><span class="ap-pic">\${coverSvg(a, i + 1, { fine: true })}\` +
    (t?.youtube ? \`<button type="button" class="s-start ap-play" data-yt="\${t.youtube}" aria-label="Play the interview, from YouTube">\${PLAY}<span class="s-l">Play the interview</span></button>\` : '') + '</span></figure>');
  type Run = { head: string; label: string; voice: string; html: string[]; rule: boolean };
  let run: Run | null = null, rule = false, qn = 0;
  const runHtml = (r: Run) => \`<section class="ap-run"\${r.rule ? ' data-rule' : ''}><div class="ap-in">\` +
    (r.head ? \`<h3 class="ks-h ap-h">\${esc(r.head)}</h3>\` : r.label ? \`<p class="k-n ap-lb">\${esc(r.label)}</p>\` : '') +
    (r.html.length ? \`<div class="ap-tx">\${r.html.join('')}</div>\` : '') + '</div></section>';
  const flush = () => { if (run && (run.html.length || run.head)) parts.push(runHtml(run)); run = null; };
  const start = (head = '', label = '', voice = '', ruled = !!head) => { flush(); run = { head, label, voice, html: [], rule: rule || ruled }; rule = false; return run; };
  const add = (html: string) => (run ?? start()).html.push(html);
  // Pictures one after another: runs of those near each other in proportion (the larger at most a third more, the
  // upright with the upright) stand as a set; of an odd number of wide ones the first stands alone before the others.
  let pics: ArtPic[] = [], picsRule = false;
  const near = (x: ArtPic, y: ArtPic) => { const p = x.w / x.h, q = y.w / y.h; return (p < 1) === (q < 1) && Math.max(p, q) / Math.min(p, q) <= 1.34; };
  const flushPics = () => {
    const runs: ArtPic[][] = [];
    for (const m of pics) { const last = runs.at(-1); if (last && near(last.at(-1)!, m)) last.push(m); else runs.push([m]); }
    let first = true;
    for (const r of runs) {
      const groups = r.length > 1 && r.length % 2 && r[0].w >= r[0].h ? [[r[0]], r.slice(1)] : [r];
      for (const g of groups) {
        const ruled = first && picsRule;
        parts.push(g.length === 1 ? artPic(g[0], { rule: ruled }) : \`<div class="ap-set"\${ruled ? ' data-rule' : ''}>\${g.map((m) => artPic(m)).join('')}</div>\`);
        first = false;
      }
    }
    pics = []; picsRule = false;
  };
  for (const b of t?.blocks ?? []) {
    if (b.k !== 'img' && pics.length) flushPics();
    // (a divider before anything of the body divides it from the head, which stands apart already)
    if (b.k === 'hr') { flush(); rule = parts.length > (t?.cover ? 2 : 1); }
    else if (b.k === 'h') start(b.t);
    // an interview's question: a part of its own, numbered in the column before it
    else if (b.k === 'q') start('', \`Q \${pad(++qn)}\`, '', true).html.push(\`<h3 class="ap-qq">\${esc(b.t)}</h3>\`);
    else if (b.k === 'img') { flush(); if (!pics.length) { picsRule = rule; rule = false; } pics.push(b); }
    else if (b.k === 'quote') {
      const pq = pullOf(b.t);
      if (!pq) add(\`<blockquote class="ap-bq ps">\${artLine(b.t)}</blockquote>\`);
      else {
        flush();
        parts.push(\`<figure class="ap-pq"\${rule ? ' data-rule' : ''}><div class="q-in"><blockquote class="say q">\${sense(pq.q, Q_C, Q_O)}</blockquote>\${pq.from ? \`<figcaption class="q-from"><span class="n">—</span> \${esc(pq.from)}</figcaption>\` : ''}</div></figure>\`);
        rule = false;
      }
    } else if (b.k === 'ul' || b.k === 'ol') {
      const loose = b.items.some((x) => typeof x !== 'string' || x.length > 90);
      add(\`<\${b.k} class="ap-l ps"\${loose ? ' data-loose' : ''}>\${b.items.map((x, k) => \`<li>\${b.k === 'ol' ? \`<span class="ap-n" aria-hidden="true">\${pad(k + 1)}</span>\` : ''}\` +
        \`\${typeof x === 'string' ? artLine(x) : \`<span class="ap-lead">\${esc(x.lead)}</span><br>\${artLine(x.t)}\`}</li>\`).join('')}</\${b.k}>\`);
    } else {
      // the publisher's own words (an interview's introduction) stand apart, under its name
      const p = b as { t: string; voice?: string }, pub = p.voice === 'publisher', was = (run as Run | null)?.voice;
      if (pub && was !== 'publisher') start('', a.venue, 'publisher');
      else if (!pub && was === 'publisher') start();
      add(\`<p class="ps">\${artLine(p.t)}</p>\`);
    }
  }
  if (pics.length) flushPics();
  // the interview has no text: its words on Articles
  if (!t?.blocks.length && a.note) add(\`<p class="ps">\${esc(a.note)}</p>\`);
  flush();
  const there = a.venue === 'YouTube' ? 'Watch it there' : 'Read it there';
  parts.push(\`<section class="ap-run ap-src" data-rule><div class="ap-in"><p class="k-n ap-lb">\${a.venue === 'YouTube' ? 'Recorded' : 'Published'}</p>\` +
    \`<div class="ap-tx"><p class="ps">On \${esc(a.venue)}, \${esc(dayOf(a.date))}. <a href="\${esc(a.url)}" target="_blank" rel="noopener">\${there} ↗</a></p></div></div></section>\`);
  const prev = articles.list[(i + n - 1) % n], next = articles.list[(i + 1) % n];
  parts.push(\`<footer class="c-end c-turn"><div class="tn-in"><button type="button" class="tn-b" data-art-go="-1" aria-label="The piece before: \${esc(prev.title)}">\${ball(-1)}<span class="tn-w"><span class="tn-n">\${pad((i + n - 1) % n + 1)}</span><span class="tn-t">\${esc(prev.title)}</span></span></button>\` +
    \`<button type="button" class="tn-all" data-go="articles">All \${esc(articles.title.toLowerCase())}</button>\` +
    \`<button type="button" class="tn-b" data-art-go="1" aria-label="The piece after: \${esc(next.title)}"><span class="tn-w"><span class="tn-n">\${pad((i + 1) % n + 1)}</span><span class="tn-t">\${esc(next.title)}</span></span>\${ball(1)}</button></div></footer>\`);
  articleGrid.innerHTML = parts.join('');
  // its cover alive while it is in view (artlive.ts)
  const livePic = articleGrid.querySelector<HTMLElement>('.ap-fig[data-cover] .ap-pic');
  if (livePic) mountLive(livePic, a, 'view');
  // where the text ends, a small red square, as a magazine ends a feature
  const ps = $$('.ap-run:not(.ap-src) .ap-tx > p, .ap-run:not(.ap-src) .ap-tx li', articleGrid);
  ps.at(-1)?.insertAdjacentHTML('beforeend', '<span class="ap-end" aria-hidden="true"></span>');
}

/** Stand a picture of a piece from row \`row\` across columns ca-cb: as wide as they are (out to the window's edges, a
    bleed), never wider than its pixels allow sharp, nor taller than \`hMax\` with its words; \`side\`: its words beside
    it, in the column of labels, their foot on its foot, where they are no taller than it (else under it). Its height,
    words and all; layoutArticle stands it. */
function placeArtFig(fig: HTMLElement, ca: number, cb: number, hMax: number, o: { bleed?: boolean; side?: boolean } = {}): number {
  const a = Number(fig.dataset.a), ow = Number(fig.dataset.ow), pic = $('.ap-pic', fig), cap = fig.querySelector<HTMLElement>(':scope > .ap-cap');
  fig.style.gridArea = \`3000 / \${ca} / span 1 / \${cb + 1}\`;
  Object.assign(fig.style, { position: '', left: '', top: '', width: '', marginTop: '', height: '', alignSelf: 'start' });
  const W = o.bleed ? articlePan.clientWidth : (cb - ca + 1) * G.cu - G.g;
  const size = (room: number) => {
    let w = Math.min(W, ow * SHARP), h = w / a;
    if (h > room) { h = room; w = h * a; }
    Object.assign(pic.style, { width: \`\${w.toFixed(2)}px\`, height: \`\${h.toFixed(2)}px\`, marginLeft: o.bleed ? \`\${(-(W - G.W) / 2).toFixed(2)}px\` : '' });
    return { w, h };
  };
  let { w, h } = size(hMax), under = !!cap;
  if (cap) {
    cap.removeAttribute('data-side');
    Object.assign(cap.style, { width: '', top: '' });
    if (o.side) {
      cap.setAttribute('data-side', '');
      cap.style.width = \`\${(3 * G.cu - G.g - G.lh).toFixed(2)}px\`;
      const ch = cap.getBoundingClientRect().height;
      if (ch <= h) { cap.style.top = \`\${(h - ch).toFixed(2)}px\`; under = false; }
      else cap.removeAttribute('data-side');
    }
    if (under) {
      ({ w, h } = size(hMax - 2 * G.lh));
      // (under a picture across the window, its words stay on the grid: from the margin, never past the other one)
      cap.style.width = \`\${Math.min(o.bleed ? G.W : W, Math.max(w, 16 * G.lh)).toFixed(2)}px\`;
    }
  }
  ruleAcross(fig, ca, cb);
  return h + (cap && under ? cap.getBoundingClientRect().height + G.lh / 2 : 0);
}
/** A set of pictures, in lines across the sheet: on a desk two wide ones or four upright to a line, on a phone one
    wide or two upright; in a line the pictures as tall as each other, a gutter between them, the line as wide as the
    sheet unless their pixels or the sheet's height hold it narrower (then from the left margin); their words under
    each. Its height; layoutArticle stands it. */
function placeArtSet(set: HTMLElement, hMax: number): number {
  const compact = isCompact(), cols = compact ? 6 : 12, figs = $$<HTMLElement>(':scope > .ap-fig', set);
  set.style.gridArea = \`3000 / 1 / span 1 / span \${cols}\`;
  Object.assign(set.style, { marginTop: '', height: '', alignSelf: 'start' });
  const W = cols * G.cu - G.g, up = Number(figs[0].dataset.a) < 1, per = up ? (compact ? 2 : 4) : compact ? 1 : 2;
  let y = 0;
  for (let i = 0; i < figs.length; i += per) {
    const line = figs.slice(i, i + per), as = line.map((f) => Number(f.dataset.a));
    const caps = line.some((f) => f.querySelector('.ap-cap'));
    // a short last line keeps the height a full one would have
    const k = Math.max(line.length, Math.min(per, figs.length)), share = (W - (k - 1) * G.g) / k;
    let h = line.length < k ? share / Math.max(...as) : (W - (line.length - 1) * G.g) / as.reduce((x, v) => x + v, 0);
    h = Math.min(h, ...line.map((f) => (Number(f.dataset.ow) * SHARP) / Number(f.dataset.a)), hMax - (caps ? 2 * G.lh : 0));
    let x = 0, capH = 0;
    line.forEach((f, j) => {
      const w = h * as[j], pic = $('.ap-pic', f), cap = f.querySelector<HTMLElement>(':scope > .ap-cap');
      Object.assign(f.style, { position: 'absolute', left: \`\${x.toFixed(2)}px\`, top: \`\${y.toFixed(2)}px\`, width: \`\${w.toFixed(2)}px\`, gridArea: '' });
      Object.assign(pic.style, { width: \`\${w.toFixed(2)}px\`, height: \`\${h.toFixed(2)}px\`, marginLeft: '' });
      if (cap) { cap.removeAttribute('data-side'); Object.assign(cap.style, { width: \`\${w.toFixed(2)}px\`, top: '' }); capH = Math.max(capH, cap.getBoundingClientRect().height + G.lh / 2); }
      x += w + G.g;
    });
    y += h + capH + (i + per < figs.length ? G.g : 0);
  }
  return y;
}
/** A part's hairline from margin to margin, whatever columns the part takes. */
function ruleAcross(el: HTMLElement, ca: number, cb: number): void {
  if (!el.hasAttribute('data-rule')) return;
  el.style.setProperty('--rule-l', \`\${(-(ca - 1) * G.cu).toFixed(2)}px\`);
  el.style.setProperty('--rule-r', \`\${(-((isCompact() ? 6 : 12) - cb) * G.cu).toFixed(2)}px\`);
}
/** A piece's page, laid out. The opening on the sheet's first rows and the cover on the row after it, as every sheet
    opens; then the piece runs as a page of a magazine runs, part after part on the reading line, not on rows: a line of
    paper between its paragraphs, two round a picture or a quotation, three before a part a heading opens, its hairline
    in the middle of them (Braz, 2026-11-27: "textos ainda mal diagramados": each part had stood on rows of its own,
    whole rows of paper between them). The sheet ends on a whole row. */
function layoutArticle(): void {
  if (articleShown !== articleId) { renderArticleView(); articlePan.scrollTop = 0; }
  const compact = isCompact(), cols = compact ? 6 : 12, { lh, g, ru } = G;
  park(articleGrid);
  // The reading measure from the fourth column, as many columns as keep a line under seventy-five letters, four at least.
  let ln = 9;
  while (ln > 4 && (ln * G.cu - G.g) / letter() > 75) ln--;
  const c0 = compact ? 1 : 4, c1 = compact ? cols : c0 + ln - 1;
  // A picture is never taller than the sheet with a row to spare (two on a phone); the cover may take the whole sheet.
  const hMax = (compact ? G.rows - 2 : G.rows - 1) * ru - g, sheetH = G.rows * ru - g, winW = articlePan.clientWidth;
  // the reading line: the text's own leading, the measure of the paper between the parts
  const pl = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ps-lh')) || lh;
  /** Stand a part with its top y pixels down the sheet, h tall, across columns ca-cb (as a case stands its parts). */
  const at = (el: HTMLElement, y: number, h: number, ca: number, cb: number) => {
    const r0 = Math.floor(y / ru) + 1, dy = y - (r0 - 1) * ru, n = Math.max(1, Math.ceil((dy + h + g) / ru));
    el.style.gridArea = \`\${r0} / \${ca} / span \${n} / \${cb + 1}\`;
    Object.assign(el.style, { marginTop: \`\${dy.toFixed(2)}px\`, height: \`\${h.toFixed(2)}px\`, alignSelf: 'start' });
  };
  /** The height a part's words take across columns ca-cb. */
  const high = (el: HTMLElement, ca: number, cb: number, inner: HTMLElement) => {
    el.style.gridArea = \`3000 / \${ca} / span 1 / \${cb + 1}\`;
    Object.assign(el.style, { marginTop: '', height: '', alignSelf: 'start' });
    return inner.getBoundingClientRect().height;
  };
  const kids = Array.from(articleGrid.children as HTMLCollectionOf<HTMLElement>).filter((el) => !el.classList.contains('c-end'));
  let foot = 0;
  kids.forEach((el, k) => {
    const cover = el.hasAttribute('data-cover'), ruled = el.hasAttribute('data-rule');
    // where it stands: the opening at the top; the cover on the row after it; the rest on the reading line
    const y = k === 0 ? 0 : cover ? Math.ceil((foot + 2 * lh) / ru) * ru : foot + (ruled ? 3 : 2) * pl;
    let h: number, ca = 1, cb = cols;
    if (el.classList.contains('ap-set')) {
      h = placeArtSet(el, hMax);
      ruleAcross(el, 1, cols);
    } else if (el.classList.contains('ap-fig')) {
      const a = Number(el.dataset.a), ow = Number(el.dataset.ow), capped = !!el.querySelector('.ap-cap'), room = hMax;
      // out to the window's edges: a wide picture whose pixels hold the window's width and whose height the sheet holds
      const bleed = false; // within the page's margins, always (2026-11-28)
      // else the cover in the middle of the sheet, on its six middle columns, its left edge the text's (Braz, 2026-11-28:
      // "quando abre o arquivo, a capa não precisa ficar gigante, a estrela é o texto, a capa fica lá, centralizada, mas
      // não ocupando todas as grids"; until then it took the twelve columns and the sheet's height); a wide picture with
      // the pixels for it from the text's edge to the margin; any other on the measure
      [ca, cb] = compact || bleed ? [1, cols] : cover ? [4, 9] : a >= 1.2 && ow >= 1000 ? [c0, cols] : [c0, c1];
      h = placeArtFig(el, ca, cb, room, { bleed, side: !compact && ca > 1 && !cover });
    } else {
      const inner = el.querySelector<HTMLElement>(':scope > .ah-in, :scope > .ap-in, :scope > .q-in')!;
      const tx = el.querySelector<HTMLElement>(':scope > .ap-in > .ap-tx');
      if (tx) tx.style.gridColumn = compact ? '' : \`\${c0} / \${c1 + 1}\`;
      ca = el.classList.contains('ap-pq') && !compact ? c0 : 1;
      h = high(el, ca, cols, inner);
      ruleAcross(el, ca, cols);
    }
    at(el, y, h, ca, cb);
    foot = y + h;
  });
  // the end on the row after the last part, two lines of paper at least between them; on a desk never above the sheet's foot
  const last = Math.max(Math.ceil((foot + 2 * lh + g) / ru) + 1, compact ? 0 : G.rows);
  $('.c-end', articleGrid).style.gridArea = \`\${last} / 1 / span 1 / span \${cols}\`;
  articleRows = last;
  seeArticleFilms();
}

/** Stand a block across columns c0-c1 from row r, as many rows as the lines of \`inner\` need. */
function block(el: HTMLElement, r: number, c0: number, c1: number, inner: HTMLElement = el): number {
  el.style.gridArea = \`\${r} / \${c0} / span 1 / \${c1 + 1}\`;
  const n = rowsFor(inner);
  el.style.gridArea = \`\${r} / \${c0} / span \${n} / \${c1 + 1}\`;
  return n;
}

/** Before anything is measured, every part of a sheet stands on a row of its own across the whole
    width: a part the browser places by itself can squeeze the columns of the grid to nothing. */
function park(grid: HTMLElement): void {
  Array.from(grid.children as HTMLCollectionOf<HTMLElement>).forEach((el, i) => { el.style.gridArea = \`\${2000 + i} / 1 / span 1 / -1\`; });
}

/** The lines a figure's caption takes at the width it stands at now, up to three. Where its words would need a
    fourth beside their tag, the tag goes and the words take the whole width. */
const capLines = (fig: HTMLElement, under = isCompact()) => {
  const cap = fig.querySelector<HTMLElement>(':scope > .f-cap'), t = cap?.querySelector<HTMLElement>('.t');
  if (!cap || !t) return 1;
  if (!site.captions) return 0; // (no line under a figure: site.captions)
  const lines = () => Math.round(t.getBoundingClientRect().height / G.lh);
  if (cap.hasAttribute('data-series')) {
    // A poster that changes keeps its label: beside its sentence where both fit on one line, and on a line of its
    // own under it where they do not, as on a phone.
    cap.toggleAttribute('data-under', under);
    if (!under && lines() > 1) cap.setAttribute('data-under', '');
    return clamp(lines(), 1, 3) + (cap.hasAttribute('data-under') ? 1 : 0);
  }
  cap.removeAttribute('data-plain');
  if (lines() > 3) cap.setAttribute('data-plain', '');
  return clamp(lines(), 1, 3);
};
/** A case, laid out by the template, the same for every case. On one column (a phone, a tablet upright, a low window)
    its parts stand one under another across the sheet, set in pixels: head, the picture it opens on, then each
    section's band, overview, sentence, story, notes and figures; where the sheet is wide the story runs in columns
    and no line of words passes a measure that reads. On a desk it stands on the grid's column lines: the margin
    (columns 1-3) holds a section's number and title, and the caption of whatever hangs alone; the column (from 4) its
    story, at a measure that reads, in columns of the grid where the window is wide; the rail (10-12) the overview and
    the notes; the body (4-12) every figure, hung from the story's left edge (layout.ts, hang). Only the picture a
    case opens on and a run cross the whole sheet. */
function layoutCase(id: CaseId): void {
  const v = views[id], compact = isCompact(), M = MODELS[id], c = cases[id];
  const grid = $('.k-grid', v), cols = compact ? 6 : 12;
  const figEls = $$('.fig', grid);
  // What the last layout wrote on the parts goes first: a desk sets them in pixels, a phone on rows.
  for (const el of Array.from(grid.children) as HTMLElement[]) {
    Object.assign(el.style, { marginTop: '', marginLeft: '', height: '', width: '', alignSelf: '', justifySelf: '' });
    el.removeAttribute('data-indent');
  }
  for (const fe of figEls) { const cap = fe.querySelector<HTMLElement>(':scope > .f-cap'); if (cap) cap.style.top = ''; }
  park(grid);
  // A name wider than the sheet ("HYPERCOMMUTE", "UBER ELEVATE" on a small phone) takes the size that keeps it whole
  // on its line, never cut or broken.
  const tt = $('.k-t .tt', grid);
  tt.style.fontSize = '';
  if (tt.scrollWidth > tt.clientWidth + 1) tt.style.fontSize = \`\${Math.floor(((parseFloat(getComputedStyle(tt).fontSize) * tt.clientWidth) / tt.scrollWidth) * 2) / 2}px\`;
  const secRow: number[] = [], figRow: Rec['figRow'] = [];
  const hung = new Set<number>(); // on a desk, the figures hung from the body: they stand as they are placed
  // A caption is never cut short: it takes the lines it needs, up to three, and its plate gives them up.
  const setLines = (fig: HTMLElement, n: number) => { if (n !== 1) fig.style.setProperty('--cap-n', String(n)); else fig.style.removeProperty('--cap-n'); };
  const { lh, g, cu, ru } = G;
  /** Stand a part with its top y pixels down the sheet, h tall, across columns c0-c1; from x and w wide inside them, where it is narrower. */
  const at = (el: HTMLElement, y: number, h: number, c0: number, c1: number, x = 0, w = 0) => {
    const r0 = Math.floor(y / ru) + 1, dy = y - (r0 - 1) * ru, n = Math.max(1, Math.ceil((dy + h + g) / ru));
    el.style.gridArea = \`\${r0} / \${c0} / span \${n} / \${c1 + 1}\`;
    Object.assign(el.style, { marginTop: \`\${dy}px\`, height: \`\${h}px\`, alignSelf: 'start', marginLeft: w ? \`\${x}px\` : '', width: w ? \`\${w}px\` : '', justifySelf: w ? 'start' : '' });
  };
  /** The height a block takes by itself across columns c0-c1. */
  const high = (el: HTMLElement, c0: number, c1: number) => {
    el.style.gridArea = \`3000 / \${c0} / span 1 / \${c1 + 1}\`;
    Object.assign(el.style, { marginTop: '', height: '', alignSelf: 'start' });
    return el.getBoundingClientRect().height;
  };
  /** A hung figure's plate and caption take their place from the figure's own box. */
  const bare = (fe: HTMLElement) => {
    const plate = fe.querySelector<HTMLElement>(':scope > .plate'), cap = fe.querySelector<HTMLElement>(':scope > .f-cap');
    if (plate) { plate.removeAttribute('data-grow'); Object.assign(plate.style, { width: '', height: '', top: '', left: '', transform: '' }); }
    if (cap) Object.assign(cap.style, { left: '', right: '', width: '', top: '' });
    return cap;
  };
  /** What a case changed stands three across, unless a number's longest word would leave its third ("4 months",
      "50,000" on a tablet upright): then one under another. Read once the block has its width. */
  const fitImpact = (ki: HTMLElement) => {
    const v = $('.ki-v', ki);
    v.removeAttribute('data-one');
    if ($$('.kn', v).some((n) => n.scrollWidth > n.clientWidth + 1)) v.setAttribute('data-one', '');
  };
  /** A photograph or a film, which hangs at its own proportion; anything else is drawn in the cell it is given. */
  const isPic = (m: Media) => m.kind === 'image' || m.kind === 'video';
  /** Whether a picture across the whole sheet runs out to the window's edges: a wide one on a desk; on a phone the one a case opens on. */
  // (a screen kept whole crosses the window only when asked to, \`bleed\`: it is never cut there, it narrows where it must)
  // (nothing crosses the page's margins any more, Braz, 2026-11-28: "nenhuma imagem pode sangrar, o máximo agora é o
  // limite da página, incluindo o bloco de cores do design system"; \`bleed\` now only takes a drawing's frame away)
  const edged = (_m: Media, _a: number) => false;
  let end = 1;
  if (compact) {
    // A phone: the desk's template on one column. Every part takes the sheet's whole width, one under another, set in
    // pixels: three lines of paper between two things, two under a title, and a section's rule six lines under what
    // came before it. Only the picture a case opens on leaves the sheet, for the window's edges.
    const W = cols * cu - g, GAP = 2 * lh, SEC = 4 * lh, NEXT = 1.5 * lh;
    // The story's measure, as on a desk. Where the sheet holds two columns of forty letters or more (a tablet upright,
    // a low window) a story stands whole, in columns: as many as it fills four lines deep, up to four, or three lines
    // deep in no more than cross the sheet (\`kfill\`: a column may run to eighty-two letters to reach the sheet's
    // edge). What does not cross the sheet stands at seventy-five letters a line.
    const ch = letter(), CG = g + lh, LINE = Math.ceil(75 * ch), FILL = 82 * ch;
    const kmax = clamp(Math.floor((W + CG) / (40 * ch + CG)), 1, 4);
    const colW = (k: number) => (W - (k - 1) * CG) / k, across = (k: number) => (colW(k) <= FILL ? W : k * LINE + (k - 1) * CG);
    let kfill = 1;
    while (kfill < kmax && colW(kfill) > FILL) kfill++;
    // What a case changed stands three across where the sheet holds two columns, the desk's own count; the overview's
    // answers stand by their number (below).
    grid.style.setProperty('--ik', kmax > 1 ? '3' : '1');
    const kh = $('.k-head', grid);
    let y = high(kh, 1, cols);
    at(kh, 0, y, 1, cols);
    /** A drawn figure across the sheet from \`top\`: its caption on the lines it needs, under a plate as tall as its
        kind asks, within \`room\`. A run keeps its frame, a quotation its own lines. Returns its foot. */
    const draw = (f: Fig, top: number, room = G.H): number => {
      const fe = figEls[f.n - 1], m = f.m;
      bare(fe);
      let h: number;
      if (m.kind === 'run') { at(fe, top, G.H, 1, cols); const n = capLines(fe); h = runHigh(fe, m) + n * lh; setLines(fe, n); } // its caption under its foot
      else if (m.kind === 'quote') { fe.setAttribute('data-indent', ''); fe.style.gridArea = \`3000 / 1 / span 1 / \${cols + 1}\`; h = $('.q-in', fe).getBoundingClientRect().height; }
      else {
        at(fe, top, G.H, 1, cols);
        const n = capLines(fe), sh = shapeOf(m);
        // a drawing that says how tall it stands at this width (need.ts) gets that: nothing of it cut, no paper inside
        const need = Number(fe.querySelector<HTMLElement>(':scope > .plate')?.dataset.need) || 0;
        // a flow or a graph may take nearly the sheet: the product is the picture
        h = (need || Math.min(W / sh.a, Math.min(G.H - ru, room) - n * lh)) + n * lh;
        setLines(fe, n);
      }
      at(fe, top, h, 1, cols);
      figRow[f.n - 1] = { row: top / ru + 1, r: (h + g) / ru, col: 1, c: cols };
      return top + h;
    };
    c.sections.forEach((_s, si) => {
      const q = (cls: string) => grid.querySelector<HTMLElement>(\`.\${cls}[data-sec="\${si}"]\`);
      const figs = M.figs.filter((f) => f.sec === si);
      // Every case opens on its picture: its first figure under its head, before its first section opens.
      const hero = si === 0 && heroOf(figs);
      if (hero) {
        const f = figs[0], fe = figEls[f.n - 1], top = Math.round(y + GAP);
        if (isPic(f.m)) {
          // A photograph or a film: from one edge of the window to the other (standFig), at its own proportion.
          const a = shapeOf(f.m).a, pw = Math.min(edged(f.m, a) ? stage.clientWidth : W, sharpOf(f.m)), hp = Math.ceil(Math.min(pw / a, rowsHigh(6)) + 0.5);
          bare(fe);
          at(fe, top, hp + lh, 1, cols);
          const n = capLines(fe);
          at(fe, top, hp + n * lh, 1, cols);
          figRow[f.n - 1] = { row: top / ru + 1, r: (hp + n * lh + g) / ru, col: 1, c: cols };
          y = top + hp + n * lh;
        } else y = draw(f, top, Math.max(G.H - top, rowsHigh(5))); // a drawing: in what the head leaves of the first screen
      }
      // The band: a rule across the sheet and, a line under it, the section's number and title.
      const ks = q('k-sec')!, ko = q('k-over'), kx = q('k-state'), kt = q('k-text'), kn = q('k-note')!, ki = q('k-impact');
      const yr = Math.round(y + SEC), yb = Math.round(yr + lh);
      secRow.push((yr - lh) / ru + 1);
      ks.style.setProperty('--up', \`\${yb - yr}px\`);
      const hks = ks.hasAttribute('data-one') ? 0 : high(ks, 1, cols);
      at(ks, yb, hks, 1, cols);
      let foot = yb + hks, gap = hks ? NEXT : 0;
      /** Stand a part under the last, across the sheet; \`w\` wide from the left edge, where its measure is narrower. */
      const stand = (el: HTMLElement, w = 0) => {
        const t = Math.round(foot + gap), wide = w && w < W - 1 ? w : 0;
        let h = high(el, 1, cols);
        if (wide) { Object.assign(el.style, { width: \`\${wide}px\`, justifySelf: 'start' }); h = el.getBoundingClientRect().height; }
        at(el, t, h, 1, cols, 0, wide);
        foot = t + h; gap = GAP;
      };
      if (ko) {
        // The overview's answers: all of them across where the sheet holds as many columns, else four across on a
        // sheet of four and two on a narrower; an answer left over by itself takes its row.
        // (and one under another where two across would leave each a line of some twenty letters: a phone upright)
        const n = ko.querySelectorAll('.ov').length, ok0 = n <= kmax ? n : kmax >= 4 ? 4 : 2, ok = (W + G.g) / ok0 - G.g < 28 * letter() ? 1 : ok0;
        ko.style.setProperty('--ok', String(ok));
        ko.toggleAttribute('data-odd', n % ok === 1);
        stand(ko);
      }
      if (kx) stand(kx);
      // The figures, in the rows the sheet's one column gives them (layout.ts, stack).
      const rest = figs.slice(hero ? 1 : 0);
      const rows = stack(rest.map((f): Hang => (isPic(f.m) ? { kind: f.m.three ? 'three' : 'pic', a: shapeOf(f.m).a, alone: !!f.m.full || !!f.m.whole, mw: sharpOf(f.m) } : { kind: 'solo', a: 2 })), W, g, G.H - 3 * lh, lh);
      let ri = 0;
      const hangOne = () => {
        const r = rows[ri++], fs = r.is.map((i) => rest[i]), top = Math.round(foot + gap);
        if (r.margin) foot = draw(fs[0], top);
        else {
          // Pictures: each caption under its own, all of a row on the same lines.
          const fes = fs.map((f) => figEls[f.n - 1]);
          fes.forEach((fe, j) => { bare(fe); at(fe, top, r.hs[j] + lh, 1, cols, r.x[j], r.w[j]); });
          const n = Math.max(...fes.map((fe) => capLines(fe)));
          fes.forEach((fe, j) => {
            at(fe, top, r.hs[j] + n * lh, 1, cols, r.x[j], r.w[j]);
            setLines(fe, n);
            figRow[fs[j].n - 1] = { row: top / ru + 1, r: (r.hs[j] + n * lh + g) / ru, col: 1, c: cols };
            hung.add(fs[j].n);
          });
          foot = top + r.h + n * lh;
        }
        gap = GAP;
      };
      /** A row and the rows tied to it: a set stands whole. */
      const hangRow = () => { do hangOne(); while (rows[ri]?.tied); };
      if (!hero && rows.length) hangRow(); // a section opens on its first figures, its story under them
      // The story: two paragraphs here and the rest among the pictures that follow; whole, where none does or where
      // the sheet sets it in columns.
      const paras = $$(\`.k-para[data-sec="\${si}"]\`, grid), whole = ri >= rows.length || kmax > 1;
      for (const p of paras) p.style.display = whole ? 'none' : '';
      let kw = Math.min(W, LINE); // the story's column: what a note's rows stand at, so that their rules end on its edge
      if (kt) {
        kt.toggleAttribute('data-whole', whole);
        const kin = $('.kt-in', kt), line = parseFloat(getComputedStyle(kin.firstElementChild ?? kin).lineHeight) || lh;
        /** How many lines the story runs to on a column of \`k\` to the sheet. */
        const lines = (k: number) => {
          kt.style.setProperty('--k', '1');
          high(kt, 1, cols);
          Object.assign(kt.style, { width: \`\${across(k) < W ? LINE : colW(k)}px\`, justifySelf: 'start' });
          return Math.round(kin.getBoundingClientRect().height / line);
        };
        let k = kmax;
        while (k > 1 && lines(k) < (k > kfill ? 4 * k : 3 * k - 1)) k--;
        kt.style.setProperty('--k', String(k));
        Object.assign(kt.style, { width: '', justifySelf: '' }); // what the count was taken at is not what it stands at
        stand(kt, across(k));
        kw = Math.min(W, across(k) < W ? LINE : colW(k));
      }
      const noted = !!kn.querySelector('dt');
      kn.style.display = noted ? '' : 'none'; // nothing to note: it takes no place
      kn.style.setProperty('--line', \`\${num(kw, 2)}px\`);
      // Its lists: on one column a row a thing, each under its rule; where the sheet holds more columns, cells across
      // in rows of one count, and a last row of fewer shares the sheet's width between them.
      for (const dl of $$('.kn-l dl', kn)) {
        const cells = Array.from(dl.children) as HTMLElement[], n = cells.length, rws = Math.ceil(n / kmax), per = Math.ceil(n / rws), last = n - per * (rws - 1);
        dl.toggleAttribute('data-cells', kmax > 1);
        dl.style.setProperty('--kc', String(per * last));
        cells.forEach((el, i) => el.style.setProperty('--sp', String(i < n - last ? last : per)));
      }
      if (noted) { if (kt) gap = NEXT; stand(kn); }
      let pk = whole ? paras.length : 0;
      for (let k = 1; ri < rows.length; k++) { hangRow(); if (k % 2 === 0 && pk < paras.length) stand(paras[pk++], across(1)); }
      while (pk < paras.length) stand(paras[pk++], across(1));
      if (ki) { high(ki, 1, cols); fitImpact(ki); stand(ki); }
      y = foot;
    });
    end = Math.max(Math.ceil((y + SEC) / ru) + 1, G.rows);
  } else {
    const Wb = 9 * cu - g, third = 3 * cu - g; // the body, and a third of it
    const GAP = 3 * lh, SEC = 6 * lh, UNDER = 4 * lh; // paper between two things, before a section's rule, and kept for captions under a row
    const ch = letter(); // a letter of the reading size
    const kh = $('.k-head', grid);
    let y = high(kh, 1, 12);
    at(kh, 0, y, 1, 12);
    c.sections.forEach((_s, si) => {
      const q = (cls: string) => grid.querySelector<HTMLElement>(\`.\${cls}[data-sec="\${si}"]\`);
      const figs = M.figs.filter((f) => f.sec === si);
      const hero = si === 0 && heroOf(figs);
      if (hero) {
        // The picture a case opens on: across the sheet under the head, in what the head leaves of the first sheet, so
        // the sheet ends on its caption. A drawing that works takes the window's whole height.
        // (every case's opening picture the same size, whatever its head holds: the room the tallest head leaves, seven
        // lines and a quarter, four rows of facts with one of them on two lines; so turning from case to case the
        // picture keeps its size, its place only following the head)
        const f = figs[0], top = Math.round(y + GAP), sh = shapeOf(f.m), room = clamp(G.H - Math.round(Math.max(y, HEAD_LINES * lh) + GAP), 4 * ru - g, 7 * ru - g);
        // (and no taller than it stands across the sheet: on a tall, narrow window, 820 × 1180, the room was taller than
        // the film across the sheet, and the film stood at the foot of it, twenty lines of paper over it; 2026-12-11)
        const across = f.m.tall || !isPic(f.m) ? Infinity : Math.ceil(Math.min(12 * cu - g, sharpOf(f.m)) / sh.a) + (site.captions ? lh : 0);
        const h = f.m.tall ? G.H : Math.min(room, across, Math.max(4 * ru - g, Math.ceil(sharpOf(f.m) / sh.a))); // no taller than its own pixels fill
        at(figEls[f.n - 1], top, h, 1, 12);
        figRow[f.n - 1] = { row: top / ru + 1, r: (h + g) / ru, col: 1, c: 12 };
        y = top + h;
      }
      // The band: a rule across the sheet and, on one line of capitals under it, the title in the margin, the story in
      // its column (under the section's sentence, where it has one) and the rail.
      const ks = q('k-sec')!, ko = q('k-over'), kx = q('k-state'), kt = q('k-text'), kn = q('k-note')!, ki = q('k-impact');
      const st = grid.querySelector<HTMLElement>(\`.stage[data-sec="\${si}"]\`);
      const yr = Math.round(y + SEC), yb = Math.round(yr + lh);
      secRow.push((yr - lh) / ru + 1);
      ks.style.setProperty('--up', \`\${yb - yr}px\`);
      const hks = ks.hasAttribute('data-one') ? 0 : high(ks, 1, 3);
      at(ks, yb, hks, 1, 3);
      let ys = yb, foot = yb + hks;
      if (kx) { const h = high(kx, 4, 12); at(kx, yb, h, 4, 12); foot = Math.max(foot, yb + h); ys = Math.round(yb + h + 2 * lh); }
      const noted = !!kn.querySelector('dt'), rail = !!ko || noted;
      kn.style.display = noted ? '' : 'none'; // nothing to note: it takes no place
      kn.toggleAttribute('data-lead', !ko);
      // On a tablet upright the rail goes under the story, on its columns; on a desk it stands beside it.
      const under = uprightMQ.matches;
      let yn = ys;
      if (!under) {
        if (ko) { const h = high(ko, 10, 12); at(ko, yn, h, 10, 12); yn = Math.round(yn + h); }
        if (noted) { const h = high(kn, 10, 12); at(kn, yn, h, 10, 12); yn += h; }
        if (rail) foot = Math.max(foot, yn);
      }
      if (kt) {
        // The story's measure. Where a column of the grid's three holds forty letters, a story long enough runs in two
        // or three of them, each from a column line, none shorter than five lines; else it is one column, on as many of
        // the grid's as keep its lines under seventy-five letters.
        const colW = third - lh, chars = (kt.textContent ?? '').length;
        let k = 1, n = under ? 9 : 6;
        if (colW / ch >= 40) k = clamp(Math.floor(chars / ((colW / ch) * 0.92) / 5), 1, rail && !under ? 2 : 3);
        if (k > 1) n = 3 * k; else while (n > 3 && (n * cu - g - lh) / ch > 75) n--;
        kt.style.setProperty('--k', String(k));
        const h = high(kt, 4, 3 + n);
        at(kt, ys, h, 4, 3 + n);
        foot = Math.max(foot, ys + h);
      }
      if (under && rail) {
        let yu = kt ? Math.round(foot + 2 * lh) : ys;
        if (ko) { const h = high(ko, 4, 12); at(ko, yu, h, 4, 12); yu = Math.round(yu + h); }
        if (noted) { const h = high(kn, 4, 12); at(kn, yu, h, 4, 12); yu += h; }
        foot = Math.max(foot, yu);
      }
      // A band that holds its title alone: what follows stands beside it, a margin caption under the title.
      const alone = !kx && !kt && !rail;
      let top = alone ? yb : Math.round(foot + GAP), capTop = alone ? hks + lh : 0, gap = GAP;
      if (st) {
        // A site that runs: its screen on the body, whole, its bar under it.
        const [sw, sh] = toolOf(st.dataset.tool)?.screen ?? [1440, 900], h = Math.min((Wb * sh) / sw + lh, G.H), w = ((h - lh) * sw) / sh;
        st.setAttribute('data-indent', '');
        at(st, top, h, 4, 12, (Wb - w) / 2, w < Wb - 1 ? w : 0);
        foot = top + h; top = Math.round(foot + GAP); capTop = 0;
      }
      // Every figure hangs from the body: a drawing, a panel of words or a group at the height it asks; pictures at
      // their own proportion, in rows that fill it.
      const rest0 = figs.slice(hero ? 1 : 0);
      const itemOf = (f: Fig): Hang => {
        const fe = figEls[f.n - 1], m = f.m;
        if (m.kind === 'run') return { kind: 'wide', a: 2, h: runHigh(fe, m) };
        // A product in use, on a stage: across the whole sheet, its flows in the column of labels and the device in the
        // nine after it, as tall as the sheet lets it (Braz, 2026-11-27: "toda vez que tivermos um wireframe assim pode
        // usar tela inteira para fazer o wireframe mais funcional, não tem pq fazer deslocado… info de flow da esquerda e
        // wireframe da direita, mas utilizando toda a grid"); and the drawings \`isWire\` names
        if (m.stage) return { kind: 'wide', a: 2, h: stageHigh(m, 12 * cu - g, g, G.H, 3 * cu - g) };
        if (m.kind === 'diagram' && isWire(m.diagram)) return { kind: 'wide', a: 2, h: m.da ? clamp((12 * cu - g) / m.da, 3 * ru - g, G.H) : Math.min(G.rows, m.span?.[1] ?? G.rows) * ru - g };
        // a graph apart from its wide screens: the graph across the sheet, the screen under it on the body (flow.ts)
        if (m.kind === 'diagram' && isUnder(m.diagram)) return { kind: 'wide', a: 2, h: underOf(cu, ru, g, lh, G.H).h };
        // a graph takes the whole sheet, so its boxes and the screen beside them have room
        if (m.kind === 'diagram' && isGraph(m.diagram) && !m.da) return { kind: 'wide', a: 2, h: Math.min(G.rows - 1, m.span?.[1] ?? G.rows - 1) * ru - g };
        // a drawing asked to cross the window takes the whole sheet and the window's height (the Beacon's, 2026-11-28)
        if (m.kind === 'diagram' && m.bleed) return { kind: 'wide', a: 2, h: G.H - (site.captions ? G.lh : 0) };
        if (m.kind === 'diagram') return { kind: 'solo', a: 2, h: m.da ? clamp(Wb / m.da, 3 * ru - g, G.H) : Math.min(G.rows - 1, m.span?.[1] ?? G.rows - 1) * ru - g };
        if (m.kind === 'quote') { fe.setAttribute('data-indent', ''); fe.style.gridArea = '3000 / 4 / span 1 / 13'; return { kind: 'solo', a: 2, h: $('.q-in', fe).getBoundingClientRect().height }; }
        if (m.kind === 'words') return { kind: 'text', a: 2, h: (m.lines?.length ?? 1) * 4 * lh };
        const sh = shapeOf(m);
        // a picture asked to cross the window (\`bleed\`) takes the whole sheet, as tall as the window's width gives it,
        // and never taller than the sheet: on a window wider than its proportion it is cut (standFig)
        if (m.bleed) return { kind: 'wide', a: sh.a, h: Math.min(Math.min(stage.clientWidth, sharpOf(m)) / sh.a, G.H - (site.captions ? G.lh : 0)) };
        return { kind: m.three ? 'three' : 'pic', a: sh.a, alone: !!m.full || !!m.whole, mw: sharpOf(m), beside: !!m.beside };
      };
      /** Hang figures from the body, in rows (layout.ts, hang). */
      const hangBody = (rest: Fig[], lead: boolean) => {
      const items = rest.map(itemOf);
      for (const r of hang(items, Wb, g, G.H, UNDER, lead)) {
        const fs = r.is.map((i) => rest[i]), fes = fs.map((f) => figEls[f.n - 1]);
        if (r.wide) {
          // A run crosses the whole sheet, so it starts under the title.
          if (capTop) top = Math.round(yb + hks + GAP);
          // (a graph across the sheet: its caption under it, on the lines it needs)
          let h = r.h;
          // (no taller than the picture stands: one held to its own pixels, narrower than the sheet, is shorter too, and
          // stood at the foot of a taller box under a line of paper too many; 2026-12-11, the paper audit, at 1600 × 1200)
          { const m0 = rest[r.is[0]].m; if (isPic(m0)) h = Math.min(h, Math.ceil(Math.min(12 * cu - g, sharpOf(m0)) / shapeOf(m0).a)); }
          // (a picture across the window: its caption under it; it stands as every picture does, out to the edges)
          // (a drawing given the window's height for what it holds, Dotetsu's Counted, that says it holds less: only
          // what it says, never paper inside its frame; 2026-12-11, the paper audit: eighteen lines under the index)
          { const m0 = rest[r.is[0]].m, nd = Number(fes[0].querySelector<HTMLElement>(':scope > .plate')?.dataset.need) || 0; if (m0.tall && isWire(m0.diagram) && nd > 0 && nd < h) h = nd; }
          if (isPic(rest[r.is[0]].m)) { bare(fes[0]); at(fes[0], top, h + lh, 1, 12); h += capLines(fes[0]) * lh; }
          else if (rest[r.is[0]].m.kind !== 'run') { bare(fes[0]); at(fes[0], top, h, 1, 12); const n = capLines(fes[0]); h += n * lh; setLines(fes[0], n); hung.add(fs[0].n); }
          at(fes[0], top, h, 1, 12);
          figRow[fs[0].n - 1] = { row: top / ru + 1, r: (h + g) / ru, col: 1, c: 12 };
          foot = top + h; gap = GAP;
        } else if (r.margin) {
          // Alone on the body: its caption in the margin, its capitals on the figure's top.
          const fe = fes[0], cap = bare(fe);
          fe.setAttribute('data-indent', '');
          at(fe, top, r.h, 4, 12, r.x[0], r.w[0] < Wb - 1 ? r.w[0] : 0);
          setLines(fe, 0);
          if (cap && capTop) cap.style.top = \`calc(\${capTop}px - var(--cap-off))\`;
          figRow[fs[0].n - 1] = { row: top / ru + 1, r: (r.h + g) / ru, col: 4, c: 9 };
          hung.add(fs[0].n);
          foot = top + Math.max(r.h, cap ? capTop + cap.getBoundingClientRect().height : 0); gap = GAP;
        } else {
          // Side by side: each caption under its own picture, all of them on the same lines and in the same form.
          fes.forEach((fe, j) => { bare(fe); at(fe, top, r.hs[j] + lh, 4, 12, r.x[j], r.w[j]); });
          let ns = fes.map((fe) => capLines(fe, false));
          if (fes.some((fe) => fe.querySelector(':scope > .f-cap')?.hasAttribute('data-under'))) ns = fes.map((fe) => capLines(fe, true));
          const n = Math.max(...ns);
          fes.forEach((fe, j) => {
            const t = top + r.h - r.hs[j];
            at(fe, t, r.hs[j] + n * lh, 4, 12, r.x[j], r.w[j]);
            setLines(fe, n);
            figRow[fs[j].n - 1] = { row: t / ru + 1, r: (r.hs[j] + n * lh + g) / ru, col: 4, c: 9 };
            hung.add(fs[j].n);
          });
          foot = top + r.h + n * lh; gap = 2 * lh;
        }
        top = Math.round(foot + gap); capTop = 0;
      }
      };
      // A case told as a gallery (Case.gallery): its pictures across the whole sheet as Work hangs its cases, two at a
      // time, the first against the left edge and the second against the right, set off from each other, each as large
      // as its columns allow and its caption under it; whatever else it shows hangs from the body between them.
      const galPic = (m: Media) => !!c.gallery && isPic(m) && !m.three && !m.bleed && !m.frames && !m.beside;
      const hangGallery = (fs: Fig[]) => {
        if (capTop) { top = Math.round(yb + hks + GAP); capTop = 0; }
        const free: number[] = Array(14).fill(top), maxH = G.H - 2 * lh;
        const freeIn = (c0: number, c1: number) => Math.max(...free.slice(Math.max(0, c0 - 1), Math.min(13, c1 + 1) + 1));
        /** A picture's columns by its proportion, more when it leads its pair. */
        const span = (a: number, lead: boolean) => (a >= 1.45 ? (lead ? 7 : 6) : a >= 0.9 ? (lead ? 6 : 5) : (lead ? 5 : 4));
        let bottom = top;
        const place = (f: Fig, col: number, cs: number, t: number, right: boolean) => {
          const fe = figEls[f.n - 1], a = shapeOf(f.m).a, cw = cs * cu - g;
          let w = Math.min(cw, sharpOf(f.m)), h = w / a;
          if (h > maxH) { h = maxH; w = h * a; }
          const x = (col - 1) * cu + (right ? cw - w : 0);
          bare(fe); at(fe, t, h + lh, 1, 12, x, w);
          const n = capLines(fe, true);
          at(fe, t, h + n * lh, 1, 12, x, w); setLines(fe, n);
          figRow[f.n - 1] = { row: t / ru + 1, r: (h + n * lh + g) / ru, col, c: cs };
          hung.add(f.n);
          const end = t + h + n * lh;
          for (let k = col; k < col + cs; k++) free[k] = end + GAP;
          bottom = Math.max(bottom, end);
          return h + n * lh;
        };
        for (let i = 0, p = 0; i < fs.length; i += 2, p++) {
          const pair = fs.slice(i, i + 2);
          if (pair.length === 1) {
            // one left over stands alone in the middle, as a hero on Work
            const a = shapeOf(pair[0].m).a, cs = a >= 1.45 ? 10 : a >= 0.9 ? 6 : 5, col = (12 - cs) / 2 + 1; // (a wide one as large as the picture the case opens on)
            place(pair[0], Math.round(col), cs, freeIn(1, 12), false);
            break;
          }
          const lead = p % 2; // which side leads: the left first, then the right
          let cs: number[] = pair.map((f, j) => span(shapeOf(f.m).a, j === lead));
          if (cs[0] + cs[1] > 11) cs = cs.map((v, j) => (j === lead ? v : 11 - cs[lead]));
          const col = [1, 13 - cs[1]];
          const hs = pair.map((f, j) => Math.min((cs[j] * cu - g) / shapeOf(f.m).a, maxH));
          const ts = [freeIn(col[0], col[0] + cs[0] - 1), freeIn(col[1], col[1] + cs[1] - 1)];
          // where the two would start together they are set off on purpose: the shorter lower, by half the difference,
          // or, of one height, one side then the other from pair to pair
          if (Math.abs(ts[0] - ts[1]) < 2 * ru) {
            const t0 = Math.max(...ts), tall = hs[0] >= hs[1] ? 0 : 1, diff = hs[tall] - hs[1 - tall];
            ts[0] = ts[1] = t0;
            if (diff >= 4 * ru) ts[1 - tall] += Math.round(diff / 2);
            else ts[p % 2 ? 0 : 1] += Math.max(3 * ru, Math.round(G.H * 0.15));
          }
          pair.forEach((f, j) => place(f, col[j], cs[j], Math.round(ts[j]), j === 1));
        }
        foot = bottom; top = Math.round(bottom + GAP); gap = GAP;
      };
      // the pictures of a gallery in their runs, what else between them on the body
      for (let i = 0; i < rest0.length;) {
        let j = i;
        const pics = galPic(rest0[i].m);
        while (j < rest0.length && galPic(rest0[j].m) === pics) j++;
        if (pics) hangGallery(rest0.slice(i, j)); else hangBody(rest0.slice(i, j), i === 0 && !st && !hero);
        i = j;
      }
      // What it changed: its label in the margin, its numbers on the body's thirds.
      if (ki) { high(ki, 1, 12); fitImpact(ki); const t = Math.round(foot + GAP), h = high(ki, 1, 12); at(ki, t, h, 1, 12); foot = t + h; }
      y = foot;
    });
    // (the way to the neighbours a section's paper under the last part, in pixels as every part above it, and never
    // above the first sheet's last row; until 2026-12-11 on the row after the next whole row, its signs at that row's
    // foot: 9.6 to 18.5 lines of paper, by the window. tools/probes/spaceaudit.mjs)
    const ce = $('.c-end', grid), eh = high(ce, 1, cols), t = Math.max(Math.round(y + SEC + 0.75 * lh), (G.rows - 1) * ru);
    at(ce, t, eh, 1, cols);
    end = Math.max(Math.ceil((t + eh + g) / ru - 1e-3), G.rows);
  }
  if (compact) $('.c-end', grid).style.gridArea = \`\${end} / 1 / span 1 / span \${cols}\`;
  // A panel of words whose lines do not fit sets them at the reading size, each meaning under its line. On one
  // column its rows are then as tall as what they hold, and the panel says how tall that makes it (need.ts): whether
  // it fits is read there from what its lines measure against the row its kind gives, never from the height it has.
  // Before that, on a sheet of several columns, a line too long to keep its meaning beside it keeps its size and takes
  // the meaning under it, if every row still holds the two.
  for (const p of $$('.plate.words', grid)) {
    p.removeAttribute('data-tight');
    p.removeAttribute('data-stack');
    const wd = $('.wd', p), ls = $$('.wd-l', p), one = isCompact(), m = M.figs[Number(p.closest<HTMLElement>('.fig')?.dataset.fig) - 1]?.m;
    const slot = one && m ? G.W / shapeOf(m).a / Math.max(1, ls.length) : 0;
    const wide = (l: HTMLElement) => l.scrollWidth > l.clientWidth + 1 || $$('.wd-b, .wd-s', l).some((x) => x.scrollWidth > x.clientWidth + 1);
    const tall = (l: HTMLElement) => (slot ? $$('.wd-b, .wd-s', l).some((x) => x.offsetHeight > slot - 1) : l.scrollHeight > l.clientHeight + 1);
    const fails = () => (!slot && wd.scrollHeight > wd.clientHeight + 1) || ls.some((l) => wide(l) || tall(l));
    let tight = fails();
    if (tight && !one) { p.setAttribute('data-stack', ''); tight = fails(); if (tight) p.removeAttribute('data-stack'); }
    p.toggleAttribute('data-tight', tight);
    const need = tight && one ? Math.ceil(ls.reduce((n, l) => n + l.getBoundingClientRect().height, 0) + p.offsetHeight - wd.offsetHeight) : 0, was = Number(p.dataset.need ?? 0);
    if (Math.abs(need - was) >= 2) { if (need) p.dataset.need = String(need); else delete p.dataset.need; p.dispatchEvent(new CustomEvent('fig:need', { bubbles: true })); }
  }
  // A picture is never cut: its plate takes the file's own proportion inside the cell, its feet on the cell's
  // last line, against the side of the sheet it stands on; the caption follows its width.
  const standFig = (f: Fig, from = site.captions ? 1 : 0, under?: boolean) => {
    const fig = figEls[f.n - 1];
    if (f.m.kind === 'words' || f.m.kind === 'diagram' || f.m.kind === 'quote' || f.m.kind === 'run') { setLines(fig, capLines(fig)); return; }
    const plate = $('.plate', fig), cap = $('.f-cap', fig), a = shapeOf(f.m).a, k = figRow[f.n - 1], sharp = sharpOf(f.m);
    // A wide picture across the whole sheet runs out to the edges of the window, as tall as its proportion asks
    // within its rows, and grows into place as it rises (glide.ts, grow). Its caption keeps to the sheet.
    const W = fig.clientWidth;
    const bleed = !!k && k.c === cols && edged(f.m, a);
    const WW = bleed ? stage.clientWidth : W;
    plate.toggleAttribute('data-grow', bleed && !f.m.arrive);
    if (!bleed || f.m.arrive) plate.style.transform = '';
    // The caption follows the picture's width, so the lines it needs are counted again once the picture has stood.
    // Out to the edges on a window wider than its proportion (a 16:9 film on a 16:9 window, under the bar), it keeps
    // the window's width and is cut top and foot, never inside the band its subject keeps to (keep, from its file's
    // facts), the cut shared between the two in proportion to the room each side leaves; where even that band would
    // stand taller than the sheet, it narrows to it. Braz, 2026-11-27: "prefiro sangrar e cortar, desde que vc tenha
    // atenção no crop e não corte coisa importante". A picture with no band is never cut: it narrows, as before.
    const [k0, k1] = (bleed && factOf(f.m.src)?.keep) || [0, 1];
    let held = '';
    for (let n = from, i = 0; i < 3; i++) {
      const H = fig.clientHeight - n * G.lh;
      let pw = Math.min(WW, sharp), ph = pw / a;
      if (ph > H) {
        const band = k1 - k0;
        if (band < 0.999 && ph * band <= H) { held = \`50% \${num((k0 / (k0 + 1 - k1)) * 100, 2)}%\`; ph = H; }
        else if (band < 0.999) { held = \`50% \${num((k0 / (k0 + 1 - k1)) * 100, 2)}%\`; ph = H; pw = (H * a) / band; }
        else { ph = H; pw = H * a; }
      }
      // In a cell in the middle of the sheet it stands in the middle; in one against the right edge, against it.
      const x = bleed || (k && k.col - 1 === cols - (k.col + k.c - 1)) ? (W - pw) / 2 : k && k.col > 1 && k.col + k.c - 1 === cols ? W - pw : 0;
      Object.assign(plate.style, { width: \`\${pw}px\`, height: \`\${ph}px\`, top: \`\${H - ph}px\`, left: \`\${x}px\` });
      if (held) plate.style.setProperty('--pos', held); else if (!f.m.position) plate.style.removeProperty('--pos');
      // The caption follows the picture's width, but never narrower than four columns: a tall, narrow picture on a
      // short sheet keeps a caption that reads in a line or two. A poster that changes keeps its label under its
      // own edge, so its caption is exactly as wide as it is.
      const cw = f.m.frames ? Math.min(pw, W) : Math.min(W, Math.max(pw, 4 * G.cu - G.g));
      Object.assign(cap.style, { left: \`\${Math.min(Math.max(0, x), W - cw)}px\`, right: 'auto', width: \`\${cw}px\` });
      const need = capLines(fig, under);
      setLines(fig, Math.max(n, need));
      if (need <= n) break;
      n = need;
    }
  };
  for (const f of M.figs) if (!hung.has(f.n)) standFig(f);
  // A drawing asked to cross the window (\`bleed\`) and laid across the sheet runs out to its edges with no frame: the
  // Beacon's 3D, its type and its box (Braz, 2026-11-28: "tudo em full screen vai ficar legal").
  for (const f of M.figs) {
    if (f.m.kind !== 'diagram') continue;
    const fig = figEls[f.n - 1], pl = $('.plate', fig);
    pl.toggleAttribute('data-bleed', !!f.m.bleed);
    Object.assign(pl.style, { left: '', width: '' });
  }
  // Posters that change, hung together, keep one form of caption and one count of lines: where one of them needs
  // its label under its sentence, or a line more, they all take it, and their feet stay on one line.
  const loose = (i: number) => !!M.figs[i]?.m.frames && !hung.has(M.figs[i].n);
  for (let i = 0; i < M.figs.length; i++) {
    if (!loose(i)) continue;
    let j = i;
    while (loose(j + 1)) j++;
    const set = M.figs.slice(i, j + 1), linesOf = () => Math.max(...set.map((f) => { const v = figEls[f.n - 1].style.getPropertyValue('--cap-n'); return v === '' ? 1 : Number(v); }));
    const under = set.some((f) => $('.f-cap', figEls[f.n - 1]).hasAttribute('data-under'));
    if (under) set.forEach((f) => standFig(f, site.captions ? 1 : 0, true));
    const n = linesOf();
    set.forEach((f) => standFig(f, n, under));
    i = j;
  }
  // A drawing fits its cell once the cell is placed.
  const fx = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fx')) || 10;
  for (const f of M.figs) if (f.m.kind === 'diagram') fitDiagram($('.plate', figEls[f.n - 1]), f.m, G.lh, fx);
  recs[id] = { rows: end, off: 0, secRow, figRow };
  for (const f of M.figs) if (f.m.kind === 'run') fitRun(figEls[f.n - 1], figRow[f.n - 1].row);
  syncRuns(pans[id]);
  fitScreens(grid);
  if (liveStage) fitStage();
}

function layoutView(v: View): void {
  dirty.delete(v);
  if (v === 'home') layoutHome();
  else if (v === 'work') layoutWork();
  else if (v === 'articles') layoutArticles();
  else if (v === 'contact') layoutContact();
  else if (v === 'article') layoutArticle();
  else layoutCase(v);
  fitThumbs(v);
  if (v === 'work') { driftsDirty = true; queueDrift(); }
}
/** A thumbnail is never cut either: its picture stands in the file's own proportion inside its cell, feet on the
    cell's last line, the caption under it at its width. In Work's rows on a desk a picture is as wide as its columns
    (\`data-box\`, its own proportion, set by layoutWork), or narrower where its rows are too few for its height under
    the paper it keeps above (\`data-above\`): then the second of a row stands on the right edge (\`data-right\`) and a
    hero in the middle (\`data-mid\`). A selected case on the home is not a cell: its picture stands in the flow, as wide
    as its columns. */
function fitThumbs(v: View): void {
  for (const ti of $$<HTMLElement>(\`.view[data-view="\${v}"] .t-img[data-a]\`)) {
    const cell = ti.parentElement!, cap = cell.querySelector<HTMLElement>(':scope > .t-cap'), a = Number(ti.dataset.a);
    if (cell.classList.contains('hp-b')) continue;
    const box = v === 'work' && !isCompact() ? Number(ti.dataset.box) || 0 : 0;
    const W = cell.clientWidth, C = cell.clientHeight - G.lh;
    if (!(W > 0 && a > 0 && (box || C > 0))) continue;
    let w = W, h = W / a;
    if (box) { w = thumbW(cell, box, Number(ti.dataset.above) || 0); h = w / box; }
    else if (h > C) { h = C; w = C * a; }
    const left = box && W - w > 0 && (ti.dataset.right || ti.dataset.mid) ? \`\${ti.dataset.mid ? (W - w) / 2 : W - w}px\` : '';
    Object.assign(ti.style, { width: \`\${w}px\`, height: \`\${h}px\`, top: \`\${C - h}px\`, left });
    if (cap) Object.assign(cap.style, { left, right: 'auto', width: \`\${w}px\` });
  }
}

/** What the screen keeps clear at its left and right (a notch, a rounded corner): the larger of the two, in pixels. */
const safeProbe = document.createElement('i');
safeProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:0 env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)';
document.body.append(safeProbe);
function safeSides(): number { const cs = getComputedStyle(safeProbe); return Math.max(parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0); }
/** Build the grid from the sheet and lay out the sheet that is open. The others wait until they are opened. */
function relayout(): void {
  if (body.hasAttribute('data-full')) return;
  // a phone lying down with a notch: the page's margin is at least what the screen keeps clear at its sides (the page
  // runs to the glass's edges, viewport-fit=cover; the dock stands on the same margin)
  const side = isCompact() ? safeSides() : 0;
  if (side > 16) rootStyle.setProperty('--m', \`\${Math.ceil(side)}px\`); else rootStyle.removeProperty('--m');
  margin = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--m')) || 16;
  const W = stage.clientWidth - 2 * margin, Hmax = stage.clientHeight - 2 * margin;
  if (W < 40 || Hmax < 40) return;
  G = makeGrid(W, Hmax, isCompact(), FM.cap);
  const rise = riseOf(G.size, G.lh);
  rootStyle.setProperty('--g', \`\${G.g}px\`);
  rootStyle.setProperty('--lh', \`\${G.lh}px\`);
  rootStyle.setProperty('--fs', \`\${G.size}px\`);
  // labels in mono: four fifths of the small text, never under eleven pixels (it was a fixed ten)
  rootStyle.setProperty('--fx', \`\${Math.max(11, Math.round(G.size * 0.8 * 2) / 2)}px\`);
  rootStyle.setProperty('--cap-off', \`\${rise.toFixed(2)}px\`);
  rootStyle.setProperty('--cap-low', \`\${(G.g - rise).toFixed(2)}px\`);
  rootStyle.setProperty('--gw', \`\${W}px\`);
  rootStyle.setProperty('--gh', \`\${G.H}px\`);
  rootStyle.setProperty('--foot', \`\${stage.clientHeight - margin - G.H}px\`);
  rootStyle.setProperty('--ru', \`\${G.ru}px\`);
  rootStyle.setProperty('--cu', \`\${G.cu}px\`);
  // The text of the story: a reading size whose leading divides the row unit, so its lines keep the grid, about a
  // quarter larger than the small text. On a phone the two would stand within a few pixels of each other, which
  // reads as a mistake, not a level: there it is the small text itself.
  const k = Math.max(2, Math.floor(G.ru / (1.25 * G.size * 1.2)));
  const plh = isCompact() ? G.lh : G.ru / k, pfs = isCompact() ? G.size : plh / 1.2;
  rootStyle.setProperty('--ps-lh', \`\${plh.toFixed(3)}px\`);
  rootStyle.setProperty('--ps-fs', \`\${pfs.toFixed(2)}px\`);
  rootStyle.setProperty('--ps-rise', \`\${riseOf(pfs, plh).toFixed(2)}px\`);
  // A phone's middle size (Braz, 2026-11-29: "dá um tapa geral na tipografia do mobile… espaçamento, type ramp").
  // Measured that day: 42, 15 and 12 px in use, nothing between a headline and what is read (2.8 times apart), and a
  // thing's name told from its text by capitals alone. One step, a quarter over the text and on a quarter more of its
  // leading (four of its lines stand on five of the text's, so it keeps the grid; the labels stand a quarter under
  // the text, so the three are one scale): what opens a page or a part, and the names of things (styles.css, "A
  // phone's type"). On a desk it is the reading size, which is that step already.
  const mlh = isCompact() ? G.lh * 1.25 : plh, mfs = isCompact() ? Math.round(G.size * 1.25 * 4) / 4 : pfs;
  rootStyle.setProperty('--md-lh', \`\${mlh.toFixed(3)}px\`);
  rootStyle.setProperty('--md-fs', \`\${mfs.toFixed(2)}px\`);
  rootStyle.setProperty('--md-rise', \`\${riseOf(mfs, mlh).toFixed(2)}px\`);
  // The fourth size, for a sentence set large: on a desk two lines of capitals to a row, on a phone capitals on two
  // lines of the small text; a gutter between one line of capitals and the next.
  // Two lines of capitals to a row; a gutter between one line and the next, and never less than a comma falls.
  const slh = isCompact() ? 2 * G.lh : G.ru / 2, sfs = Math.min((slh - G.g) / FM.cap, slh / (FM.cap + 0.2));
  rootStyle.setProperty('--say-lh', \`\${slh}px\`);
  rootStyle.setProperty('--say-fs', \`\${sfs.toFixed(2)}px\`);
  rootStyle.setProperty('--say-rise', \`\${riseOf(sfs, slh).toFixed(2)}px\`);
  sizeTitles();
  for (const k of ['home', 'work', 'articles', 'contact', 'article', ...CASE_IDS] as View[]) dirty.add(k);
  const held = isCase(view) && pans[view].scrollTop > 2 ? cur[view].fig : 0;
  layoutView(view);
  if (isCase(view)) {
    const rec = recs[view]!;
    pans[view].scrollTop = held ? (rec.off + rec.figRow[held - 1].row - 1) * G.ru : 0;
    syncCase(true);
  }
  drawMarks();
  syncChrome();
  sizeIsle();
  markLoc(true);
  // the bar's room, measured from the island as it stands at rest; where it changes, the sheets are set again once
  if (!isCompact() && !navFixing) {
    const bk = parseFloat(nav.style.getPropertyValue('--bar-k')) || 1;
    const need = Math.ceil(isle.offsetTop + isle.offsetHeight * bk + Math.max(24, G.lh) - margin);
    if (Math.abs(need - navClear) > 0.5) { navClear = need; navFixing = true; setNavHeight(); relayout(); navFixing = false; }
  }
  edgeR = parseFloat(getComputedStyle(edgeBall).width) / 2 || 28;
}

/** One size for every title: its capitals as tall as a module, or as many lines of the
    small text as still let the longest name stand on the width it has. */
const measure = document.createElement('canvas').getContext('2d')!;
function sizeTitles(): void {
  // A title is set in capitals that stand on two lines of the small text: about three times its size, never more.
  const size = (2 * G.lh - G.g) / FM.cap;
  rootStyle.setProperty('--tt-size', \`\${size.toFixed(2)}px\`);
  rootStyle.setProperty('--tt-m', '2');
  rootStyle.setProperty('--tt-up', \`\${(G.n - 2) * G.lh}px\`);
  rootStyle.setProperty('--tt-shift', \`\${(-riseOf(size, size)).toFixed(2)}px\`);
}

// ── Where a case stands ───────────────────────────────────────────────────────

const figInView = (rec: Rec, n: number, top: number) => { const f = rec.figRow[n - 1]; return f.row + f.r - 1 >= top && f.row <= top + G.rows - 1; };

/** Read the scroll of the open case: which row is at the top, which figure and section are current. */
function syncCase(force = false): void {
  if (!isCase(view)) return;
  const rec = recs[view];
  if (!rec) return;
  const pan = pans[view], M = MODELS[view], st = cur[view];
  const top = Math.round(pan.scrollTop / G.ru) + 1 - rec.off; // the gallery row at the top of the sheet
  let n = 0;
  if (pinFig && figInView(rec, pinFig, top)) n = pinFig;
  else {
    pinFig = 0;
    n = M.figs.find((f) => { const fr = rec.figRow[f.n - 1]; return fr.row + fr.r - 1 >= top + Math.min(1, fr.r - 1); })?.n ?? M.figs.length;
    // At the end of a case the last section in view is the current one, though an earlier one may still show.
    if (pan.scrollTop > 2 && pan.scrollTop >= pan.scrollHeight - pan.clientHeight - 2) {
      const last = [...M.figs].reverse().find((f) => figInView(rec, f.n, top));
      const first = last && M.figs.find((f) => f.sec === last.sec && figInView(rec, f.n, top));
      if (first && first.n > n) n = first.n;
    }
  }
  const sec = M.figs[n - 1].sec;
  if (!force && n === st.fig && sec === st.sec && top === st.top) return;
  st.fig = n; st.sec = sec; st.top = top;
  const v = views[view];
  $$('[data-jump-sec]', v).forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.jumpSec) === sec)));
  $$('[data-jump-fig]', v).forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.jumpFig) === n)));
  if (M.multi) $$('.i-fig', v).forEach((li) => li.toggleAttribute('data-open', Number(li.dataset.sec) === sec));
  markLoc();
  syncURL();
}

function jumpRow(id: CaseId, row: number, instant = false): void {
  const rec = recs[id];
  if (!rec) return;
  glideTo(pans[id], Math.max(0, (rec.off + row - 1) * G.ru), instant);
}
function jumpSec(id: CaseId, si: number, instant = false): void {
  const rec = recs[id];
  if (!rec) return;
  pinFig = 0;
  if (si <= 0) glideTo(pans[id], 0, instant);
  else jumpRow(id, rec.secRow[si], instant);
}
function jumpFig(id: CaseId, n: number): void {
  const rec = recs[id];
  if (!rec?.figRow[n - 1]) return;
  pinFig = n;
  jumpRow(id, rec.figRow[n - 1].row);
  syncCase();
}

// ── The scan ──────────────────────────────────────────────────────────────────
// A sheet is never rearranged in view. The next sheet is laid under the one
// that is open, complete, and a line passes down the page once: above it the
// new sheet, below it the old. Nothing moves and nothing crosses anything. A sheet runs under the bar, so the line
// starts at the window's top and comes out from under the bar's ground. A case's neighbours stand beside it: from
// one case to the next the line stands upright and passes across the page, from the side the neighbour is on.

const boxOut = [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }];
const boxIn = [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }];
const sideOut = (d: number) => [boxOut[0], { clipPath: d > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }];
const sideIn = (d: number) => [{ clipPath: d > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, boxIn[1]];
/** A picture goes by sideways, as slides do: the one on show slides out to the left while the next slides in from the
    right, inside the frame that holds them. The animation of the one coming in is returned. */
function slideBy(on: HTMLElement, to: HTMLElement, duration: number, delay = 0): Animation {
  const o: KeyframeAnimationOptions = { duration, delay, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' };
  const out = on.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], o);
  const a = to.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], o);
  a.finished.then(() => out.cancel(), () => out.cancel());
  return a;
}
let endScan: (() => void) | null = null;

/** Run the red line down a region of the screen, or across it from one side: 1 from the right, -1 from the left. */
function runLine(top: number, bottom: number, left: number, right: number, duration: number, side = 0): Animation {
  Object.assign(scanline.style, side
    ? { left: '0px', top: \`\${top}px\`, width: '1px', height: \`\${bottom - top}px\` }
    : { left: \`\${left}px\`, top: '0px', width: \`\${right - left}px\`, height: '1px' });
  scanline.style.visibility = 'visible';
  const x = (v: number) => ({ transform: \`translateX(\${v}px)\` });
  const way = side ? (side > 0 ? [x(right), x(left)] : [x(left), x(right)]) : [{ transform: \`translateY(\${top}px)\` }, { transform: \`translateY(\${bottom}px)\` }];
  const a = scanline.animate(way, { duration, easing: 'linear', fill: 'both' });
  a.finished.then(() => { scanline.style.visibility = 'hidden'; a.cancel(); }).catch(() => { scanline.style.visibility = 'hidden'; });
  return a;
}

interface GoOptions { silent?: boolean; sec?: string; origin?: 'home' | 'work'; focus?: HTMLElement | null; side?: 1 | -1; renew?: boolean } // renew: the sheet open gets new words (a piece after a piece), wiped in like another

/** Open another sheet. */
function go(next: View, o: GoOptions = {}): void {
  const prev = view;
  const si = isCase(next) && o.sec ? Math.max(0, cases[next].sections.findIndex((s) => s.id === o.sec)) : 0;
  if (next === prev && !o.renew) {
    if (isCase(next)) { if (o.origin) origin = o.origin; jumpSec(next, si); markLoc(); }
    else if (next === 'home') { glideTo(homePan, 0); }
    else glideTo(pans[next], 0);
    return;
  }
  endScan?.();
  stopTool();
  hideProbe();
  barY = 0; barRest(true);
  if (prev === 'work') workTop = workPan.scrollTop;
  if (prev === 'home') homeTop = homePan.scrollTop;
  if (prev === 'article' && next !== 'article' && articleGrid.querySelector('iframe')) { articleGrid.querySelectorAll('iframe').forEach((f) => f.remove()); articleShown = ''; dirty.add('article'); }
  if (isCase(next)) origin = o.origin ?? (isCase(prev) ? origin : prev === 'work' ? 'work' : 'home');
  closeSpec();
  const cut = !!o.silent || isReduced();
  const from = views[prev], to = views[next];
  const hadFocus = from.contains(document.activeElement);

  let ghost: HTMLElement | null = null, ghostMarks: HTMLCanvasElement | null = null;
  if (!cut) {
    // The old sheet stays as a copy that cannot be reached, and is wiped away.
    ghost = from.cloneNode(true) as HTMLElement;
    ghost.classList.remove('on');
    ghost.classList.add('ghost');
    ghost.removeAttribute('data-view');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    ghost.querySelectorAll('iframe').forEach((f) => f.remove());
    ghost.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    ghost.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    from.before(ghost);
    const was = Array.from(from.querySelectorAll<HTMLElement>('.pan, .scroller'));
    Array.from(ghost.querySelectorAll<HTMLElement>('.pan, .scroller')).forEach((el, i) => { el.style.scrollSnapType = 'none'; el.scrollTop = was[i].scrollTop; el.scrollLeft = was[i].scrollLeft; });
    ghostMarks = document.createElement('canvas');
    ghostMarks.className = 'marks';
    ghostMarks.setAttribute('aria-hidden', 'true');
    ghostMarks.width = marks.width; ghostMarks.height = marks.height;
    if (marks.width && marks.height) ghostMarks.getContext('2d')!.drawImage(marks, 0, 0);
    marks.before(ghostMarks);
  }

  from.classList.remove('on');
  to.classList.add('on');
  view = next;
  body.dataset.view = isCase(next) ? 'case' : next;
  if (dirty.has(next)) layoutView(next);
  if (isCase(next)) { pinFig = 0; jumpSec(next, si, true); syncCase(true); }
  else if (next === 'work') workPan.scrollTop = workTop;
  else if (next === 'home') homePan.scrollTop = homeTop;
  syncChrome();
  syncURL();
  drawMarks();
  if (o.focus && laidOut(o.focus)) o.focus.focus({ preventScroll: true });
  else if (hadFocus) panOf(next).focus({ preventScroll: true });

  if (ghost && ghostMarks) {
    const timing: KeyframeAnimationOptions = { duration: SCAN, easing: 'linear', fill: 'both' };
    // The marks stand on the stage, which starts under the bar: their wipe starts that much later.
    const R = to.getBoundingClientRect(), lead = stage.getBoundingClientRect().top - R.top;
    const marksOut = [{ clipPath: \`inset(\${-lead}px 0 0 0)\` }, boxOut[1]], marksIn = [{ clipPath: \`inset(0 0 calc(100% + \${lead}px) 0)\` }, boxIn[1]];
    const out = o.side ? sideOut(o.side) : boxOut, into = o.side ? sideIn(o.side) : boxIn;
    const anims = [ghost.animate(out, timing), ghostMarks.animate(o.side ? out : marksOut, timing), to.animate(into, timing), marks.animate(o.side ? into : marksIn, timing)];
    anims.push(runLine(R.top, R.bottom, R.left, R.right, SCAN, o.side));
    const g = ghost, gm = ghostMarks;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      endScan = null;
      anims.forEach((a) => a.cancel());
      scanline.style.visibility = 'hidden';
      g.remove(); gm.remove();
      queueEdge();
    };
    endScan = finish;
    anims[0].finished.then(finish).catch(() => {});
  }
}

const tileOf = (id: CaseId, sec: number) => tileEls[Math.max(0, TILES.findIndex((t) => t.of === id && (t.sec < 0 || t.sec === sec)))] ?? null;
function openTile(i: number): void {
  const t = TILES[i];
  if (!t) return;
  go(t.of, { origin: view === 'home' ? 'home' : 'work', sec: t.sec > 0 ? cases[t.of].sections[t.sec].id : undefined });
}
/** Close a case: back to where it was opened from, with the focus on what opened it. */
/** Open a case at one of its figures. */
function openFigure(key: string, n: number): void {
  const t = TILES.find((x) => x.key === key);
  if (!t) return;
  openTile(TILES.indexOf(t));
  const rec = recs[t.of];
  if (rec?.figRow[n - 1]) { pinFig = n; jumpRow(t.of, rec.figRow[n - 1].row, true); syncCase(true); }
}

function leaveCase(): void {
  if (!isCase(view)) return;
  const id = view;
  go(origin, { focus: origin === 'work' ? tileOf(id, cur[id].sec) : trigOf(id) ?? trigOf(cases[id].group ?? '') });
}
function stepCase(d: number): void {
  if (!isCase(view)) return;
  const i = CASE_IDS.indexOf(view);
  go(CASE_IDS[(i + d + CASE_IDS.length) % CASE_IDS.length], { side: d > 0 ? 1 : -1 });
}

// ── A case on a phone: a swipe to the next, or to the one before ──────────────
// Braz, 2026-11-29: "No mobile, quando tivermos em Work, dentro de um case, usuário pode dar um swipe to right or left
// para ir pro próximo projeto, entende? Tipo vendo carrossel no Instagram". A finger that goes sideways more than down
// carries the case with it, the next one (to the left) or the one before (to the right) coming in attached at its edge,
// laid out as it is first shown; let go past a quarter of the width, or flicked that way, it goes on to it; else both
// come back. A finger that goes down scrolls as ever; what takes a finger of its own (a field, a site running, a
// picture's own pages) is left to it, and so are the glass's edges, where the browser keeps its own way back.
{
  type Swipe = { x: number; y: number; dx: number; mode: 'wait' | 'side' | 'off'; to: CaseId | null; d: number; pts: Array<{ t: number; x: number }> };
  let sw: Swipe | null = null, busy = false;
  const OFF = 'input, textarea, select, iframe, .live, .stage, .s-mon, .ak-pan, [data-noswipe]';
  const near = (d: number): CaseId => { const i = CASE_IDS.indexOf(view as CaseId); return CASE_IDS[(i + d + CASE_IDS.length) % CASE_IDS.length]; };
  const put = (el: HTMLElement, x: number) => { el.style.transform = x ? \`translate3d(\${num(x)}px, 0, 0)\` : ''; };
  /** The case coming in: shown beside the one on show, at its top, laid out where it has not been yet. */
  /** Under a finger each of the two cases is a page of its own: its own tone and ground on itself (the page's tone is
      the case on show's: the one coming in was drawn in it, a case in ink as a paper one, and turned over as it landed;
      and a sheet with no ground of its own let the other's words show through it). */
  const own = (id: CaseId, on: boolean) => {
    const v = views[id], c = cases[id];
    if (!on) { v.removeAttribute('data-sw'); v.style.removeProperty('--sw-ground'); return; }
    v.dataset.sw = c.tone === 'ink' ? 'ink' : 'paper';
    if (c.ground) v.style.setProperty('--sw-ground', c.ground); else v.style.removeProperty('--sw-ground');
  };
  const peek = (id: CaseId) => {
    const v = views[id];
    v.classList.add('peek');
    own(id, true);
    if (dirty.has(id)) layoutView(id);
    pans[id].scrollTop = 0;
    return v;
  };
  const unpeek = (id: CaseId | null) => { if (!id) return; const v = views[id]; v.classList.remove('peek'); own(id, false); put(v, 0); };
  const can = () => isCompact() && isCase(view) && !body.hasAttribute('data-vs') && !body.hasAttribute('data-full') && !busy;
  stage.addEventListener('touchstart', (e) => {
    sw = null;
    if (!can() || e.touches.length !== 1) return;
    const t = e.touches[0], el = e.target as Element;
    if (t.clientX < 18 || t.clientX > innerWidth - 18 || el.closest?.(OFF)) return;
    sw = { x: t.clientX, y: t.clientY, dx: 0, mode: 'wait', to: null, d: 0, pts: [] };
  }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (!sw || sw.mode === 'off' || e.touches.length !== 1) return;
    const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (sw.mode === 'wait') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.4) { sw.mode = 'off'; return; }
      sw.mode = 'side';
      marks.style.visibility = 'hidden';
      endScan?.(); // a wipe still running leaves a copy of the sheet before it standing under the finger's
      own(view as CaseId, true);
    }
    e.preventDefault();
    const now = performance.now(), W = stage.clientWidth;
    // where the finger was over the last tenth of a second: its speed at the end is read from these
    sw.pts.push({ t: now, x: t.clientX });
    while (sw.pts.length > 2 && now - sw.pts[0].t > 100) sw.pts.shift();
    const d = dx < 0 ? 1 : -1;
    if (d !== sw.d) { unpeek(sw.to); sw.d = d; sw.to = near(d); peek(sw.to); }
    sw.dx = Math.max(-W, Math.min(W, dx));
    put(views[view], sw.dx);
    put(views[sw.to!], sw.dx + d * W);
  }, { passive: false });
  const end = () => {
    const s = sw;
    sw = null;
    if (!s || s.mode !== 'side' || !s.to || !isCase(view)) { marks.style.visibility = ''; if (isCase(view)) own(view, false); return; }
    const from = views[view], into = views[s.to], W = stage.clientWidth, d = s.d;
    const p0 = s.pts[0], p1 = s.pts[s.pts.length - 1], dt = p1 && p0 ? p1.t - p0.t : 0, vx = dt > 16 ? (p1.x - p0.x) / dt : 0;
    const flick = Math.abs(vx) > 0.45 && Math.sign(vx) === -d;
    const on = Math.abs(s.dx) > W * 0.25 || (flick && Math.abs(s.dx) > 24);
    if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __swLast: unknown }).__swLast = { dx: Math.round(s.dx), vx: +vx.toFixed(3), on, W };
    const fromEnd = on ? -d * W : 0, intoEnd = on ? 0 : d * W;
    const left = Math.abs((on ? -d * W : 0) - s.dx);
    const ms = isReduced() ? 0 : Math.round(Math.max(180, Math.min(420, flick ? left / Math.abs(vx) : left * 1.1)));
    busy = true;
    const was = view as CaseId;
    const settle = () => {
      busy = false;
      put(from, 0);
      marks.style.visibility = '';
      if (on) { const id = s.to!; into.classList.remove('peek'); put(into, 0); go(id, { side: d > 0 ? 1 : -1, silent: true }); own(id, false); }
      else unpeek(s.to);
      own(was, false);
    };
    if (!ms) { settle(); return; }
    const o: KeyframeAnimationOptions = { duration: ms, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'forwards' };
    const a = from.animate([{ transform: \`translate3d(\${num(s.dx)}px, 0, 0)\` }, { transform: \`translate3d(\${num(fromEnd)}px, 0, 0)\` }], o);
    const b = into.animate([{ transform: \`translate3d(\${num(s.dx + d * W)}px, 0, 0)\` }, { transform: \`translate3d(\${num(intoEnd)}px, 0, 0)\` }], o);
    a.finished.then(() => { settle(); a.cancel(); b.cancel(); }).catch(() => { settle(); });
  };
  stage.addEventListener('touchend', end, { passive: true });
  stage.addEventListener('touchcancel', end, { passive: true });
}

// ── Tools: a live stage ───────────────────────────────────────────────────────
// A stage loads its site only when it is asked to, one at a time, and lets it
// go when it is scrolled away, when another runs, or when the case closes.

let liveStage: HTMLElement | null = null;

/** Every stage's screen in the site's own proportion, as large as its stage allows, feet on the bar under it,
    which takes the screen's width. */
function fitScreens(scope: ParentNode): void {
  for (const st of $$<HTMLElement>('.stage', scope as HTMLElement)) {
    const [sw, sh] = toolOf(st.dataset.tool)?.screen ?? [1440, 900], box = $('.s-body', st), W = box.clientWidth, H = box.clientHeight;
    const w = Math.min(W, (H * sw) / sh), h = (w * sh) / sw, x = st.hasAttribute('data-indent') ? 0 : (W - w) / 2;
    Object.assign($('.s-mon', st).style, { left: \`\${x}px\`, top: \`\${H - h}px\`, width: \`\${w}px\`, height: \`\${h}px\` });
    Object.assign($('.s-bar', st).style, { marginLeft: \`\${x}px\`, width: \`\${w}px\` });
  }
}
/** The site runs on the stage's screen, rendered at the screen's own width (or the width it insists on) and scaled
    into it; at full, it takes the stage, scaled only if it insists on a wider desktop. */
function fitStage(): void {
  if (!liveStage) return;
  const t = toolOf(liveStage.dataset.tool), frame = liveStage.querySelector('iframe')!, box = $('.s-body', liveStage);
  const full = body.hasAttribute('data-full');
  let x = 0, y = 0, w = box.clientWidth, h = box.clientHeight, render = t?.minWidth ?? 0;
  if (!full) {
    const scr = $('.s-mon', liveStage).getBoundingClientRect(), b = box.getBoundingClientRect();
    x = scr.left - b.left; y = scr.top - b.top; w = scr.width; h = scr.height;
    render = Math.max(render, (t?.screen ?? [1440, 900])[0]);
  }
  Object.assign(frame.style, { left: \`\${x}px\`, top: \`\${y}px\` });
  let k = 1;
  if (render && w > 0 && w < render) {
    k = w / render;
    Object.assign(frame.style, { width: \`\${render}px\`, height: \`\${Math.round(h / k)}px\`, transform: \`scale(\${k})\` });
  } else Object.assign(frame.style, { width: \`\${w}px\`, height: \`\${h}px\`, transform: '' });
  // on its screen the site keeps the screen's corner, in its own pixels (scaled with it); clipped too, since Safari does
  // not cut a frame to its rounded box. Full, it has the page's square edges.
  const rr = full ? 0 : Math.round((rimOf(w, h) / k) * 100) / 100;
  Object.assign(frame.style, { borderRadius: rr ? \`\${rr}px\` : '', clipPath: rr ? \`inset(0 round \${rr}px)\` : '' });
}
function markStage(st: HTMLElement): void {
  const live = st === liveStage, full = live && body.hasAttribute('data-full');
  const run = $<HTMLButtonElement>('.s-run', st), fl = $<HTMLButtonElement>('.s-full', st);
  run.setAttribute('aria-pressed', String(live)); run.textContent = live ? 'Stop' : 'Run live';
  fl.setAttribute('aria-pressed', String(full)); fl.textContent = full ? 'Exit full' : 'Full';
}
function runTool(st: HTMLElement): void {
  const t = toolOf(st.dataset.tool);
  if (!t || liveStage === st) return;
  stopTool();
  hideProbe();
  liveStage = st;
  st.setAttribute('data-live', '');
  markStage(st);
  fitStage();
  st.querySelector('iframe')!.src = t.url;
}
function stopTool(): void {
  const st = liveStage;
  if (!st) return;
  const wasFull = body.hasAttribute('data-full');
  body.removeAttribute('data-full');
  liveStage = null;
  st.removeAttribute('data-live');
  const f = st.querySelector('iframe')!;
  f.src = 'about:blank';
  f.removeAttribute('src');
  f.style.width = f.style.height = f.style.transform = f.style.left = f.style.top = '';
  markStage(st);
  if (wasFull) { relayout(); syncChrome(); }
}
/** The stage takes the whole page under the bar, or gives it back. A cut: nothing travels. */
function setFull(on: boolean): void {
  if (!liveStage || isCompact() || on === body.hasAttribute('data-full')) return;
  hideProbe();
  body.toggleAttribute('data-full', on);
  markStage(liveStage);
  fitStage();
  if (!on) relayout();
  drawMarks();
  syncChrome();
}

// ── Films ─────────────────────────────────────────────────────────────────────
// A film runs while it is on the sheet in view, and rests otherwise.

function syncVideo(): void {
  for (const v of $$<HTMLVideoElement>('.view video', stage)) {
    if (v.closest('.fa-host, .fl-dv')) continue; // a figure that runs itself (a stage, Dotetsu's flows, a flow's filmed step) keeps its own film
    if (v.classList.contains('wf')) continue; // a later picture of a study's poster plays when the poster turns to it
    // A film plays while it is in view. With reduced motion it stays on its poster; the reel too, unless it is asked
    // to play.
    const reel = v === reelVideo;
    const seen = reel ? reelSeen : !!v.closest('.fig, .tile, .w-piece, .hp-it, .ap-fig, .hc-hero, .hy-f')?.hasAttribute('data-inview');
    const play = !body.hasAttribute('data-live') && !body.hasAttribute('data-ask') && (reel ? reelPlays() : !isReduced()) && !!v.closest('.view.on') && seen && !v.closest('[data-read]');
    if (play) { if (v.paused) v.play().catch(() => {}); }
    else if (!v.paused) v.pause();
  }
  syncPosters();
}
for (const id of CASE_IDS) {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const el = e.target as HTMLElement;
      if (el.classList.contains('stage')) { if (!e.isIntersecting && el === liveStage && !body.hasAttribute('data-full')) stopTool(); }
      else {
        const on = e.intersectionRatio >= 0.35;
        if (on && !el.hasAttribute('data-inview')) restSeries(el);
        el.toggleAttribute('data-inview', on);
      }
    }
    syncVideo();
    syncSeries();
  }, { root: pans[id], threshold: [0, 0.35] });
  $$('.fig, .stage', views[id]).forEach((el) => { if (el.classList.contains('stage') || el.querySelector('video, .plate[data-series]')) seen.observe(el); });
}
const seenOnWork = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const el = e.target as HTMLElement, on = e.intersectionRatio >= 0.25;
    if (on) readyPoster(el);
    el.toggleAttribute('data-inview', on);
  }
  syncVideo();
}, { root: workPan, threshold: [0, 0.25] });
itemEls.forEach((el) => { if (el.querySelector('video') || el.hasAttribute('data-frames')) seenOnWork.observe(el); });
// A piece's films: the sheet is made anew for each piece, so they are looked for each time it is laid out.
const seenOnArticle = new IntersectionObserver((entries) => {
  for (const e of entries) (e.target as HTMLElement).toggleAttribute('data-inview', e.intersectionRatio >= 0.35);
  syncVideo();
}, { root: articlePan, threshold: [0, 0.35] });
function seeArticleFilms(): void {
  seenOnArticle.disconnect();
  $$('.ap-fig', articleGrid).forEach((f) => { if (f.querySelector('video')) seenOnArticle.observe(f); });
}

// ── Work in motion ────────────────────────────────────────────────────────────
// The index moves with the hand. A picture coming up from under the fold rises the last stretch of its way and grows to
// its size as it reaches the reading line, its text with it; the second of a row arrives a little later, so a pair
// comes together on its line as it is read. Lower on the sheet is never higher on the way, so nothing passes over
// anything. The scroll drives it, nothing moves by itself: no fade, no cut, the first
// screen and the end of the sheet stand still, and with reduced motion everything does. Where every picture stands is
// read once a layout (layoutWork), and written each frame of the scroll.
interface Drift { pic: HTMLElement; txt: HTMLElement | null; top: number; late: boolean; last: string }
let drifts: Drift[] = [], driftsDirty = true;
function measureDrift(): void {
  driftsDirty = false;
  for (const d of drifts) { d.pic.style.removeProperty('--rise'); d.pic.style.removeProperty('--sc'); d.txt?.style.removeProperty('--rise'); }
  drifts = [];
  if (isReduced()) return;
  const top0 = workPan.getBoundingClientRect().top - workPan.scrollTop, vh = workPan.clientHeight;
  for (const el of $$<HTMLElement>('.tile, .w-piece', workGrid)) {
    const pic = el.querySelector<HTMLElement>(':scope > .t-img');
    if (!pic || !el.getClientRects().length) continue;
    const top = pic.getBoundingClientRect().top - top0;
    if (top < vh) continue; // the first screen is read as it stands
    // the text cell itself, which already holds the count and the ball where they stand (an inner box moved would take them)
    const tx = el.nextElementSibling instanceof HTMLElement && el.nextElementSibling.classList.contains('w-text') ? el.nextElementSibling : null;
    drifts.push({ pic, txt: tx, top, late: !!pic.dataset.right, last: '' });
  }
}
function workDrift(): void {
  if (view !== 'work' || isReduced()) return;
  if (driftsDirty) measureDrift();
  const vh = workPan.clientHeight, st = workPan.scrollTop, end = workPan.scrollHeight - vh, R = Math.round(Math.min(96, vh * 0.08));
  // the last stretch of the sheet settles everything still under way, so its end is never left half risen
  const close = Math.max(0, Math.min(1, 1 - (end - st) / (vh * 0.3)));
  for (const d of drifts) {
    const y = d.top - st + (d.late ? vh * 0.12 : 0);
    if (y > vh * 1.6 && d.last) continue; // far under the fold: already set down
    const q = Math.max(close, Math.min(1, Math.max(0, (vh - y) / (vh * 0.55)))), rest = (1 - q) ** 3;
    const rise = \`\${num(rest * R)}px\`, sc = num(1 - rest * 0.05, 4), key = \`\${rise} \${sc}\`;
    if (key === d.last) continue;
    d.last = key;
    d.pic.style.setProperty('--rise', rise); d.pic.style.setProperty('--sc', sc);
    d.txt?.style.setProperty('--rise', rise);
  }
}
workPan.addEventListener('scroll', queueDrift, { passive: true });

// ── The studies' posters ──────────────────────────────────────────────────────
// A study seen more than once holds its pictures one over another and changes when the visitor asks: the ball under
// its picture, at the right, slides the next one in from the right as the one on show goes out to the left; the
// count beside it says where it is. A film among its pictures plays while it is on and in view. Nothing changes by
// itself.
interface Poster { el: HTMLElement; layers: HTMLElement[]; i: number; busy: boolean }
const POSTERS: Poster[] = $$<HTMLElement>('.w-piece[data-frames]', workGrid).map((el) => ({ el, layers: $$<HTMLElement>(':scope > img, :scope > video', $('.t-img', el)), i: 0, busy: false }));

/** A poster in view fetches the picture that comes next, so a press shows it at once. */
function readyPoster(el: HTMLElement): void {
  const p = POSTERS.find((x) => x.el === el), next = p?.layers[(p.i + 1) % p.layers.length];
  if (next instanceof HTMLImageElement) next.loading = 'eager';
}
function stepPoster(p: Poster): void {
  if (p.busy) return;
  const j = (p.i + 1) % p.layers.length, on = p.layers[p.i], to = p.layers[j], film = to instanceof HTMLVideoElement ? to : null;
  p.busy = true;
  to.hidden = false;
  on.style.zIndex = '0'; to.style.zIndex = '1';
  const count = workGrid.querySelector(\`.w-text[data-text="\${p.el.dataset.piece}"] .w-step .n\`);
  if (count) count.textContent = \`\${j + 1}/\${p.layers.length}\`;
  const ready = film ? (film.currentTime = 0, film.play().catch(() => {})) : (to as HTMLImageElement).decode().catch(() => {});
  void Promise.resolve(ready).then(() => {
    const done = () => {
      on.hidden = true; // covered now, and out of the way until its turn comes round
      if (on instanceof HTMLVideoElement && on.classList.contains('wf')) on.pause();
      p.i = j; p.busy = false;
      readyPoster(p.el);
    };
    if (isReduced()) { done(); return; }
    const a = slideBy(on, to, SERIES_DRAW);
    const end = () => { done(); a.cancel(); };
    a.finished.then(end, end);
  });
}
/** A film a poster shows plays while its study is in view on the open Work sheet, and holds otherwise. */
function syncPosters(): void {
  const run = !document.hidden && view === 'work' && !body.hasAttribute('data-ask');
  for (const p of POSTERS) {
    const v = p.layers[p.i];
    if (!(v instanceof HTMLVideoElement && v.classList.contains('wf'))) continue;
    if (run && p.el.hasAttribute('data-inview') && !isReduced()) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }
}
document.addEventListener('visibilitychange', syncPosters);
const seenOnHome = new IntersectionObserver((entries) => {
  for (const e of entries) (e.target as HTMLElement).toggleAttribute('data-inview', e.intersectionRatio >= 0.25);
  syncVideo();
}, { root: homePan, threshold: [0, 0.25] });
$$('.tile, .w-more, .w-piece, .hc-hero, .hy-f', homeGrid).forEach((el) => { if (el.querySelector('video')) seenOnHome.observe(el); });
// the time in Redmond at the foot of the home (story.clock), written into its one text node a minute at a time; its colon
// beats the seconds (styles.css)
{
  const el = $<HTMLTimeElement>('.he-clock', homeGrid), fmt = new Intl.DateTimeFormat('en-US', { timeZone: story.clock.zone, hour: 'numeric', minute: '2-digit', hour12: true });
  const node = document.createTextNode(''), colon = document.createElement('i'), node2 = document.createTextNode('');
  colon.className = 'he-beat'; colon.textContent = ':'; el.append(node, colon, node2);
  const tick = () => { const d = new Date(), p = fmt.formatToParts(d), h = p.find((x) => x.type === 'hour')?.value ?? '', m = p.find((x) => x.type === 'minute')?.value ?? '', ap = p.find((x) => x.type === 'dayPeriod')?.value ?? ''; node.data = h; node2.data = \`\${m} \${ap}\`; el.dateTime = d.toISOString(); setTimeout(tick, 60000 - (d.getTime() % 60000) + 50); };
  tick();
}

// ── The cover ─────────────────────────────────────────────────────────────────
// The reel runs while it is on the screen, unless motion is reduced or it is paused by hand. Under it the case on
// the screen, the time, and the cuts on a rule, how far the cut on the screen has run in red. Pressed, the reel opens
// its case at the figure the cut comes from; a cut on the rule is played from its start.
// A reel that starts at the fold runs there from one edge of the window to the other: scrolled, it draws in to the
// size it is whole at, and has it when the sheet has brought it to the top.

const cutAt = (t: number) => { let i = 0; CUTS.forEach((c, k) => { if (t >= c.at - 0.02) i = k; }); return i; };
const reelPlays = () => reelWant ?? !isReduced();
function syncCue(): void {
  const t = reelVideo.currentTime || 0, i = cutAt(t), c = CUTS[i];
  if (!c) return;
  if (i !== cut) {
    cutEls[cut]?.style.removeProperty('--p');
    cut = i;
    $('.hq-now .t', reelCue).textContent = cutName(c);
    // (what the cut shows is not said under it where the captions are off: the case's name is the way in, and the
    // caption stays in the label for whoever cannot see the film)
    $('.hq-now .k', reelCue).textContent = site.captions ? c.m.caption : '';
    $('[data-cut-open]', reelCue).setAttribute('aria-label', \`\${cutName(c)}, \${c.m.caption}. \${c.piece ? 'Show it on Work.' : 'Open the case at this figure.'}\`);
    cutEls.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  }
  cutEls[i].style.setProperty('--p', num(clamp((t - c.at) / c.dur, 0, 1), 3));
  // (the figures written into the text it has, never a new one: a node put into the page each frame makes the page
  // ask all its rules again)
  const tc = $('.hq-tc .tc', reelCue), said = \`\${timecode(t)} / \${timecode(REEL_DUR)}\`;
  if (tc.firstChild?.nodeType === 3) { if ((tc.firstChild as Text).data !== said) (tc.firstChild as Text).data = said; } else tc.textContent = said;
}
let cueRaf = 0;
const cueLoop = () => { syncCue(); cueRaf = reelVideo.paused ? 0 : requestAnimationFrame(cueLoop); };
function syncReelState(): void {
  const on = reelPlays();
  reelFilm.toggleAttribute('data-paused', !on);
  const b = $<HTMLButtonElement>('[data-reel-play]', reelCue);
  b.textContent = on ? 'Pause' : 'Play';
  b.setAttribute('aria-pressed', String(!on));
}
reelVideo.addEventListener('play', () => { if (!cueRaf) cueRaf = requestAnimationFrame(cueLoop); });
reelVideo.addEventListener('seeked', syncCue);
reelVideo.addEventListener('loadedmetadata', syncCue);
// The film's backing goes once a frame shows: drawn in, its sides fall between pixels and the ink behind them would
// rule a hairline beside a pale cut.
const lit = () => reelFilm.setAttribute('data-lit', '');
if (reelVideo.readyState >= 2) lit(); else reelVideo.addEventListener('loadeddata', lit, { once: true });
/** Play the reel from a cut. */
function showCut(i: number): void {
  const n = CUTS.length, k = ((i % n) + n) % n;
  reelVideo.currentTime = CUTS[k].at + 0.04;
  if (reelWant === false) reelWant = null;
  syncReelState();
  syncVideo();
  syncCue();
}
function openCut(): void {
  const c = CUTS[Math.max(0, cut)];
  if (c?.piece) showStudy(c.piece);
  else if (c?.t) openFigure(c.t.key, c.fig);
}
function pressReel(): void {
  if (!reelPlays()) { reelWant = true; syncReelState(); syncVideo(); return; }
  openCut();
}
new IntersectionObserver((entries) => {
  for (const e of entries) reelSeen = e.isIntersecting && e.intersectionRatio >= 0.1; // at the fold a part of it is all there is
  syncVideo();
}, { root: homePan, threshold: [0, 0.1, 0.5] }).observe(reelFilm);

/** The reel at p of its way from the fold to the top of the sheet: the film scaled about the middle of its top,
    the cue under its feet and as wide as it is, never wider than the columns. */
function placeReel(p: number): void {
  const { s, e, W } = reelGeo;
  const w = s.w + (e.w - s.w) * p, x = s.x + (e.x - s.x) * p, cw = Math.min(W, w);
  reelFilm.style.transform = p ? \`translate3d(\${num(x - s.x, 2)}px, 0, 0) scale(\${num(w / s.w, 5)})\` : '';
  Object.assign(reelCue.style, { left: \`\${num((W - cw) / 2, 2)}px\`, width: \`\${num(cw, 2)}px\`, transform: \`translate3d(0, \${num(w / REEL_A + G.g, 2)}px, 0)\` });
}

/** A row at f, a fractional index: each picture as tall as its distance from the middle allows, side by side a line
    apart, f in the middle of the track, every foot on the track's last line. Whole, always: only sizes and places change. */
function placeRow(track: HTMLElement, els: HTMLElement[], f: number, hc: number): void {
  const n = els.length, W = track.clientWidth, gap = G.lh;
  const hs = els.map((_, i) => hc * (0.42 + 0.58 * Math.max(0, 1 - Math.abs(i - f))));
  const ws = hs.map((h, i) => h * Number(els[i].dataset.a));
  const cx: number[] = [];
  let x = 0;
  ws.forEach((w) => { cx.push(x + w / 2); x += w + gap; });
  const k = clamp(Math.floor(f), 0, n - 1), k1 = Math.min(n - 1, k + 1), off = W / 2 - (cx[k] + (cx[k1] - cx[k]) * (f - k));
  els.forEach((el, i) => {
    const l = off + cx[i] - ws[i] / 2;
    el.style.width = \`\${num(ws[i], 2)}px\`;
    el.style.height = \`\${num(hs[i], 2)}px\`;
    el.style.transform = \`translate3d(\${num(l, 2)}px, 0, 0)\`;
    el.style.visibility = l > W + 40 || l + ws[i] < -40 ? 'hidden' : '';
  });
}
['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { homeAim = ''; }, { passive: true, capture: true }));

// ── A run, in a case ──────────────────────────────────────────────────────────
// Many pictures of one kind (a device's views, a system's presets) in one row that runs sideways while its frame stands,
// two rows of scroll from one picture to the next, the one in the middle the largest, all of them whole. Under them
// which one, of how many, and a rule. On a phone and under reduced motion the row is a strip that scrolls by itself.
const RUN_STEP = 2;
const RUN_REST = 0.5; // how much a run lingers on each picture: 0 runs evenly with the sheet, 1 would stop on every one
const runMoves = () => !isCompact() && !isReduced();
/** How high a run stands: its frame (the sheet's height on a desk) and its travel; still, four rows of picture and
    its foot: a row on a desk, on one column the two lines the foot is (which one, and the rule). */
function runHigh(fig: HTMLElement, m: Media): number {
  const n = m.items?.length ?? 1;
  fig.toggleAttribute('data-still', !runMoves());
  if (runMoves()) return (G.rows + (n - 1) * RUN_STEP) * G.ru - G.g;
  return isCompact() ? runPics((m.items ?? [m]).map((x) => shapeOf(x).a), 4) + G.g + 2 * G.lh : 5 * G.ru - G.g;
}
/** How high a picture of a run stands on the rows given: on one column no higher than lets it stand whole in the
    column, so a wide one is the column wide; and the highest of a run's pictures. */
const runPic = (a: number, rows: number) => (!runMoves() && isCompact() ? Math.min(rowsHigh(rows), G.W / a) : rows * G.ru - G.g);
/** How high \`n\` rows of a one-column sheet let a picture stand. Where the rows are short for the sheet's width (a low
    window), a picture may still lie sixteen to ten across the sheet, within the sheet's height and its caption's lines. */
const rowsHigh = (n: number) => Math.max(n * G.ru - G.g, Math.min(G.H - 2 * G.lh, G.W / 1.6));
const runPics = (as: number[], rows: number) => Math.max(...as.map((a) => runPic(a, rows)));
/** Set a run's frame on the rows it was given: the track above, the foot below, and its pictures' sizes. */
function fitRun(fig: HTMLElement, row: number): void {
  const pin = $('.rn-pin', fig), track = $('.rn-track', fig), foot = $('.rn-foot', fig), els = $$('.rn-it', fig);
  const moves = runMoves(), pics = moves ? G.rows - 1 : 4; // the rows its pictures stand on: the foot under them
  const hc = runPics(els.map((el) => Number(el.dataset.a)), pics);
  pin.style.height = \`\${!moves && isCompact() ? hc + G.g + 2 * G.lh : (pics + 1) * G.ru - G.g}px\`;
  Object.assign(track.style, { top: '0px', height: \`\${hc}px\` });
  foot.style.top = \`\${hc + G.g}px\`;
  fig.dataset.hc = String(hc);
  fig.dataset.top = String((row - 1) * G.ru);
  fig.dataset.travel = String(Math.max(1, (els.length - 1) * RUN_STEP * G.ru));
  const wide = (el: HTMLElement) => { const a = Number(el.dataset.a); return runPic(a, pics) * a; };
  els.forEach((el) => Object.assign(el.style, { width: \`\${wide(el)}px\`, height: \`\${runPic(Number(el.dataset.a), pics)}px\`, transform: '', visibility: '' }));
  if (!moves) {
    const first = wide(els[0]), last = wide(els[els.length - 1]), W = track.clientWidth;
    Object.assign(track.style, { paddingLeft: \`\${Math.max(0, (W - first) / 2)}px\`, paddingRight: \`\${Math.max(0, (W - last) / 2)}px\` });
    track.onscroll = () => readRun(fig);
  } else Object.assign(track.style, { paddingLeft: '', paddingRight: '' });
}
/** Which picture of a run is in the middle: its number, its caption, the red mark on the rule. */
function markRun(fig: HTMLElement, f: number): void {
  const els = $$('.rn-it', fig), n = els.length, i = clamp(Math.round(f), 0, n - 1);
  $('.rn-rule', fig).style.setProperty('--f', num(f / n, 4));
  if (fig.dataset.on === String(i)) return;
  fig.dataset.on = String(i);
  $('.rn-now .n', fig).textContent = \`\${pad(i + 1)} / \${pad(n)}\`;
  $('.rn-now .t', fig).textContent = $<HTMLImageElement>('img', els[i]).alt;
  $$('li', $('.rn-rule', fig)).forEach((li, k) => li.toggleAttribute('data-on', k === i));
}
function readRun(fig: HTMLElement): void {
  const track = $('.rn-track', fig), r = track.getBoundingClientRect(), mid = r.left + r.width / 2, els = $$('.rn-it', fig);
  let best = 0, d = Infinity;
  els.forEach((el, i) => { const q = el.getBoundingClientRect(), dd = Math.abs(q.left + q.width / 2 - mid); if (dd < d) { d = dd; best = i; } });
  markRun(fig, best);
}
/** The sheet scrolled: every run on it reads where it stands. */
function syncRuns(pan: HTMLElement): void {
  for (const fig of $$('.fig.run', pan)) {
    if (fig.hasAttribute('data-still')) { readRun(fig); continue; }
    // Evenly with the sheet, less a wave that is nought on every picture and halfway between two: slow by a picture, quick between them.
    const els = $$('.rn-it', fig), lin = clamp((pan.scrollTop - Number(fig.dataset.top)) / Number(fig.dataset.travel), 0, 1) * (els.length - 1);
    const f = lin - (RUN_REST * Math.sin(2 * Math.PI * lin)) / (2 * Math.PI);
    placeRow($('.rn-track', fig), els, f, Number(fig.dataset.hc));
    markRun(fig, f);
  }
}

/** The sheet scrolled: the reel and selected work read where they stand. */
function homeScroll(force = false): void {
  if (view !== 'home' && !force) return;
  const st = homePan.scrollTop;
  if (homePan.scrollLeft) homePan.scrollLeft = 0; // nothing brought into view by its focus moves the sheet sideways
  placeReel(reelGeo.travel ? clamp(st / reelGeo.travel, 0, 1) : 0);
  placePicks(st, force);
  placeHero(st);
}
/** The second cover (story.hero): from the moment its top comes into the window until it reaches the top of the sheet,
    its film grows from three fifths of its size to the whole of it, about its top's middle, and its words come under it
    when it is whole. Only a transform changes. Where nothing moves it stands whole. */
let heroAt = { row: 1, n: 1 };
const heroFilm = document.querySelector<HTMLElement>('.hc-hero .hh-film'), heroEl = document.querySelector<HTMLElement>('.hc-hero');
let heroK = -1;
function placeHero(st: number): void {
  if (!heroFilm || !heroEl) return; // no second cover (story.hero null)
  const vh = homePan.clientHeight, top = (heroAt.row - 1) * G.ru;
  const p = isReduced() ? 1 : clamp((st + vh - top) / (vh * 0.92), 0, 1), e = 1 - Math.pow(1 - p, 3), k = Math.round((0.6 + 0.4 * e) * 1000) / 1000;
  if (k === heroK) return;
  heroK = k;
  heroFilm.style.transform = k >= 1 ? '' : \`scale(\${k})\`;
  heroEl.toggleAttribute('data-whole', k >= 0.995);
}

// ── Selected work ─────────────────────────────────────────────────────────────
// The cases as lines of capitals, each name with its picture after it, the size of a capital. As the sheet brings
// them up the first opens: its picture grows out of its line to the size the sheet allows, the case's line comes
// under it, and the names after it make way. Then the section stands while the sheet runs on, and the cases open
// one after another, the picture of one going back into its line as the next grows out of its own. On a desk a
// picture goes from its name to the right margin as it grows; on a phone to the width of the columns, under the
// name. Only places and sizes change, every picture whole. Under reduced motion every case stands open.
// A low window has no height for a picture among the names: there the list stands still, a line a case, and the
// picture of the case open stands beside it at the right margin, as tall as the sheet allows; the next is drawn
// over the one on show from the top, and the name of the case open is in red.
const PICK_REST = 0.6; // how much the sheet lingers on an open case: 0 runs evenly, 1 would stop on every one
interface PickBox { x: number; y: number; h: number }
let pickGeo = {
  moves: false, low: false, side: false, x0: 0, top: 0, travel: 1, arrive: 1, y0: 0, rest: 0, f: NaN,
  open: [] as number[], r0: [] as PickBox[], r1: [] as PickBox[],
};
/** Set selected work on the rows from \`row\`: the head, the names, each picture at its largest and where it is at
    the size of a capital and open; the rows the section takes. */
function fitPicks(row: number, cols: number, headGap?: number): number {
  const sec = $('.hc-work', homeGrid), pin = $('.hp-pin', sec), head = $('.hp-in', sec);
  const compact = isCompact(), moves = !isReduced(), n = pickEls.length, W = cols * G.cu - G.g, sheetH = G.rows * G.ru - G.g;
  sec.style.height = ''; // (set by layoutHomeDesk to where its ink ends)
  sec.style.gridArea = \`\${row} / 1 / span 1 / \${cols + 1}\`;
  // The names start on the first row line that leaves a line of paper under the head.
  const names = pickEls.map((el) => $('.hp-t', el)), x0 = compact ? 0 : 3 * G.cu;
  let y0 = Math.max(1, Math.ceil((head.getBoundingClientRect().height + G.lh - 1) / G.ru)) * G.ru;
  const as = pickEls.map((el) => Number($('.t-img', el).dataset.a) || 1);
  const caps = pickEls.map((el) => $('.hp-x', el));
  // The names in the fourth size, unless the longest with its picture after it is wider than the columns: then all
  // of them a little smaller, on the same lines.
  // (a name read as text, its picture's line after it, is no measure for the others: it keeps to the columns, cut
  // short where it is longer, and the names that are the page keep their size and their lines)
  names.forEach((t) => { t.style.left = \`\${x0}px\`; t.style.fontSize = ''; });
  const asPage = names.filter((t) => !t.closest('[data-read]'));
  const cs = getComputedStyle(asPage[0] ?? names[0]), rest = parseFloat(cs.lineHeight);
  let fs = parseFloat(cs.fontSize);
  const need = Math.max(0, ...names.map((t, i) => (asPage.includes(t) ? t.getBoundingClientRect().width + fs * (0.25 + FM.cap * as[i]) : 0)));
  if (need > W - x0) {
    fs = Math.floor(fs * ((W - x0) / need) * 0.98 * 10) / 10;
    names.forEach((t) => { t.style.fontSize = \`\${fs}px\`; });
  }
  const capH = fs * FM.cap, space = 0.25 * fs;
  // (on a desk since 2026-12-11 the first name's capitals stand \`headGap\` lines under the head's ink, as every head stands
  // over what it heads on the home and in the cases (layoutHomeDesk); before, on the first row line a line under it)
  if (headGap !== undefined) {
    const t0 = getComputedStyle(names[0]), hb = inkOf([head], homeGrid).bottom + homeGrid.getBoundingClientRect().top - sec.getBoundingClientRect().top;
    y0 = hb + headGap * G.lh - riseOf(fs, parseFloat(t0.lineHeight) || rest);
  }
  const wordOf = (t: HTMLElement) => { if (asPage.includes(t) || !t.firstChild) return t.getBoundingClientRect().width; const r = document.createRange(); r.selectNodeContents(t.firstChild); return r.getBoundingClientRect().width; };
  const ends = names.map((t) => x0 + wordOf(t) + space);
  /** The lines the case's line takes at a width. */
  const linesAt = (el: HTMLElement, w: number) => { el.style.width = \`\${w}px\`; return Math.max(1, Math.round(el.getBoundingClientRect().height / G.lh)); };
  /** The height a sheet gives the one picture open, with the other names at a line each, \`above\` over the picture
      in its row and k lines of the case's line under it. */
  const most = (above: number, k: number) => Math.floor((sheetH - y0 - (n - 1) * rest) / rest) * rest - (above + G.lh / 2 + k * G.lh + G.lh);
  // Beside: the picture goes from its name to the right margin as it opens, all of them to one height, never over
  // its name. Under: it goes under its name, as wide as the columns from the name's edge, or as the sheet allows.
  // A phone has it under; elsewhere it opens beside its name unless it would be much smaller there.
  // Beside, every picture opens from one column line, the first clear of the longest name, so all of them hang from
  // the same edge; the case's facts stand under its name, in the room the picture leaves there.
  const xL = Math.ceil((Math.max(...ends) + G.g) / G.cu) * G.cu, factW = Math.max(G.cu, xL - x0 - G.g);
  let hb = most(0, 0);
  as.forEach((a) => { hb = Math.min(hb, (W - xL) / a); });
  const kb = Math.max(...caps.map((el) => linesAt(el, factW)));
  const top = rest + G.lh / 2;
  let ku = Math.max(...caps.map((el) => linesAt(el, W - x0)));
  let hu = as.map((a) => Math.min((W - x0) / a, most(top, ku)));
  // (a picture made narrower by the sheet's height gives its case's line less width, which may take a line more:
  // the picture then gives that line up too, or the last name's picture left the frame; found at 320 × 568, 2026-11-30)
  // (its line is as wide as its picture, never under three fifths of the columns: a small picture would squeeze it
  // into more lines, which would make the picture smaller again)
  const lineW = (i: number) => Math.max(hu[i] * as[i], 0.6 * (W - x0));
  for (let it = 0; it < 3; it++) {
    const k2 = Math.max(...caps.map((el, i) => linesAt(el, lineW(i))));
    if (k2 === ku) break;
    ku = k2; hu = as.map((a) => Math.min((W - x0) / a, most(top, ku)));
  }
  // Beside the list: on a low window, where the names stand a line each under the head and the picture has the
  // sheet's height from the first name down, clear of the longest name; all of them to one height.
  let hs = 0, ks = 1;
  for (let it = 0; it < 3; it++) {
    hs = sheetH - y0 - (G.lh / 2 + ks * G.lh + G.lh);
    as.forEach((a) => { hs = Math.min(hs, (W - Math.max(...ends) - G.g - G.lh) / a); });
    ks = Math.max(...caps.map((el, i) => linesAt(el, Math.max(G.lh, hs * as[i]))));
  }
  const low = compact && y0 + n * rest <= sheetH && hs > Math.min(...hu), list = low && moves;
  const under = !low && (compact || hb < 0.8 * Math.min(...hu));
  if (low) hb = hs;
  const side = !under && !list;
  const r1: PickBox[] = under ? hu.map((h) => ({ x: x0, y: top, h })) : as.map((a, i) => ({ x: list ? W - hb * a : xL, y: list ? -i * rest : 0, h: hb }));
  const open = r1.map((b) => (list ? rest : side ? Math.max(b.y + b.h, rest + G.lh / 2 + kb * G.lh) + G.lh : b.y + b.h + G.lh / 2 + (under ? ku : ks) * G.lh + G.lh));
  const r0 = list ? r1 : ends.map((x) => ({ x, y: 0, h: capH }));
  pickEls.forEach((el, i) => {
    Object.assign($('.t-img', el).style, { width: \`\${r1[i].h * as[i]}px\`, height: \`\${r1[i].h}px\`, clipPath: '', visibility: '' });
    caps[i].style.width = \`\${side ? factW : under ? lineW(i) : r1[i].h * as[i]}px\`;
    // a name read as text runs to its picture's place where that opens beside it (beside the list, any of them),
    // to the margin where it opens under it
    names[i].style.setProperty('--pick-w', \`\${Math.max(G.cu, (under ? W : list ? Math.min(...r1.map((b) => b.x)) - G.g : r1[i].x - G.g) - x0)}px\`);
  });
  sec.toggleAttribute('data-under', under);
  sec.toggleAttribute('data-list', list);
  // While it moves the section is the sheet's height and stands for the travel; still, it is as long as its cases open.
  const step = Math.max(2, Math.round((0.32 * sheetH) / G.ru));
  const rows = moves ? G.rows + (n - 1) * step : Math.ceil((y0 + open.reduce((a, b) => a + b, 0) + G.g) / G.ru);
  pin.style.height = \`\${(moves ? G.rows : rows) * G.ru - G.g}px\`;
  sec.style.gridArea = \`\${row} / 1 / span \${rows} / \${cols + 1}\`;
  sec.toggleAttribute('data-still', !moves);
  pickGeo = { moves, low: list, side, x0, top: (row - 1) * G.ru, travel: Math.max(1, (n - 1) * step * G.ru), arrive: 0.6 * sheetH, y0, rest, f: NaN, open, r0, r1 };
  return rows;
}
/** Selected work where the sheet stands: which case is open, from -1 where none is yet to the last. */
function picksAt(st: number): number {
  const g = pickGeo, n = pickEls.length;
  if (!g.moves) return NaN;
  const lin = st < g.top ? clamp((st - g.top) / g.arrive, -1, 0) : clamp((st - g.top) / g.travel, 0, 1) * (n - 1);
  return lin - (PICK_REST * Math.sin(2 * Math.PI * lin)) / (2 * Math.PI);
}
function placePicks(st: number, force = false): void {
  const f = picksAt(st);
  if (!force && (f === pickGeo.f || (Number.isNaN(f) && Number.isNaN(pickGeo.f)))) return;
  drawPicks(f, !pickGeo.moves || (st > pickGeo.top - homePan.clientHeight && st < pickGeo.top + pickGeo.travel + homePan.clientHeight));
}
/** Selected work with the case f open (between two, both partly), its film running where the section is seen. */
function drawPicks(f: number, seen: boolean): void {
  const g = pickGeo;
  g.f = f;
  let y = g.y0, played = false;
  const at = g.low ? Math.max(0, f) : f; // beside the list the first stands open as the section comes up
  pickEls.forEach((el, i) => {
    const w = g.moves ? Math.max(0, 1 - Math.abs(i - at)) : 1, lerp = (a: number, b: number) => a + (b - a) * w;
    const r0 = g.r0[i], r1 = g.r1[i], h = lerp(g.rest, g.open[i]);
    // A picture that opens under its name (a phone) first steps down out of the line, clear of the name, and then
    // grows to the columns' width; one that opens beside it (a desk) grows and travels at once. Its edges move
    // evenly either way, so it never leaves the columns.
    const down = r1.y > r0.y, wy = down ? Math.sin((Math.PI / 2) * clamp(w / 0.35, 0, 1)) : w, wx = down ? clamp((w - 0.2) / 0.8, 0, 1) : w;
    const px = r0.x + (r1.x - r0.x) * wx, py = r0.y + (r1.y - r0.y) * wy, ph = r0.h + (r1.h - r0.h) * wx;
    Object.assign(el.style, { transform: \`translateY(\${num(y, 2)}px)\`, height: \`\${num(h, 2)}px\` });
    const ti = $('.t-img', el);
    ti.style.transform = \`translate(\${num(px, 2)}px, \${num(py, 2)}px) scale(\${num(ph / r1.h, 4)})\`;
    if (g.low) {
      // Beside the list a picture neither moves nor grows: it is drawn from the top over the one before it, which
      // leaves from the top as it comes, so that two of different widths never show one beside the other.
      const inn = clamp(at - i + 1, 0, 1), out = clamp(at - i, 0, 1);
      Object.assign(ti.style, { clipPath: inn >= 1 && out <= 0 ? '' : \`inset(\${num(out * 100, 2)}% 0 \${num((1 - inn) * 100, 2)}% 0 round var(--rim))\`, visibility: inn > 0 && out < 1 ? '' : 'hidden' });
    }
    // The case's facts: under its name beside a picture, under the picture where it opens under the name; shown
    // whole once the picture is all but open, never cut half way.
    const x = $('.hp-x', el), fx = g.side ? g.x0 : r1.x, fy = g.side ? g.rest + G.lh / 2 : py + ph + G.lh / 2;
    Object.assign(x.style, { transform: \`translate(\${num(fx, 2)}px, \${num(fy, 2)}px)\`, clipPath: '', visibility: w >= 0.82 ? '' : 'hidden' });
    const on = w > 0.5;
    el.toggleAttribute('data-on', on && g.moves); // the case open, in red, where one opens after another
    // The film of the case open runs; the others rest on their first frame.
    const run = on && seen;
    if (run !== el.hasAttribute('data-inview')) { el.toggleAttribute('data-inview', run); played = true; }
    y += h;
  });
  if (played) syncVideo();
}
/** A case in selected work brought in by the keyboard is opened where the section stands. */
homeGrid.addEventListener('focusin', (e) => {
  const it = (e.target as HTMLElement).closest<HTMLElement>('.hp-it');
  if (!it || !pickGeo.moves) return;
  const i = Number(it.dataset.pick);
  // A frame later: the browser brings what takes the focus into view first, and that would stop the sheet's glide.
  requestAnimationFrame(() => glideTo(homePan, pickGeo.top + (i / Math.max(1, pickEls.length - 1)) * pickGeo.travel));
});
syncReelState();
syncCue();

// ── A series: a poster that changes in place ─────────────────────────────────
// A poster with several sheets shows them in turn. The next is drawn over the one on show from the top, as the
// engine would set it, and then it is the one on show. Posters hung in a row keep one beat: one after another by
// their turn, or together where they share it. A row rests while it is out of view; a press brings the next sheet
// at once. Without motion nothing changes by itself, and a press cuts.

const SERIES_HOLD = 2700; // how long a poster holds a sheet, in milliseconds
const SERIES_DRAW = 620; // how long the next one takes to be drawn over it
const SERIES_LAG = 120; // and between posters that change together, left to right
interface Sheets { plate: HTMLElement; fig: HTMLElement; imgs: HTMLImageElement[]; tag: HTMLElement | null; frames: Array<[string, string]>; turn: number; i: number; top: number; busy: boolean }
interface SeriesRow { its: Sheets[]; turns: number[]; step: number; due: number }
const seriesRows: SeriesRow[] = [];
for (const id of CASE_IDS) {
  let row: SeriesRow | undefined, last = -1;
  for (const plate of $$('.plate[data-series]', views[id])) {
    const fig = plate.closest<HTMLElement>('.fig')!, n = Number(fig.dataset.fig), m = MODELS[id].figs[n - 1].m;
    if (!row || n !== last + 1) seriesRows.push((row = { its: [], turns: [], step: 0, due: 0 }));
    last = n;
    row.its.push({ plate, fig, imgs: $$<HTMLImageElement>(':scope > img', plate), tag: fig.querySelector<HTMLElement>('.f-cap .k'), frames: m.frames ?? [], turn: m.turn ?? 0, i: 0, top: 0, busy: false });
    row.turns = [...new Set(row.its.map((x) => x.turn))].sort((a, b) => a - b);
  }
}
const rowOfSeries = (el: HTMLElement) => seriesRows.find((r) => r.its.some((x) => x.plate === el || x.fig === el));
/** The next sheet of a poster: slid in from the right once its file is read, or cut to where nothing moves. */
function nextSheet(s: Sheets, delay = 0): void {
  if (s.busy || s.frames.length < 2) return;
  const j = (s.i + 1) % s.frames.length, [src, label] = s.frames[j], on = s.imgs[s.top], to = s.imgs[1 - s.top];
  s.busy = true;
  to.src = src;
  const name = () => { if (s.tag) s.tag.textContent = label; };
  const stand = () => {
    on.style.zIndex = '0'; to.style.zIndex = '1';
    s.top = 1 - s.top; s.i = j; s.busy = false;
    s.plate.dataset.src = src;
    name();
    new Image().src = s.frames[(j + 1) % s.frames.length][0]; // and the one after is fetched while this one holds
  };
  to.decode().then(() => {
    if (isReduced() || !laidOut(s.plate)) { stand(); return; }
    on.style.zIndex = '0'; to.style.zIndex = '1';
    const a = slideBy(on, to, SERIES_DRAW, delay);
    window.setTimeout(name, delay + SERIES_DRAW / 2);
    const done = () => { stand(); a.cancel(); };
    a.finished.then(done, done);
  }).catch(() => { s.i = j; s.busy = false; }); // a sheet that cannot be read is passed over, and the poster keeps its beat
}
/** The posters of a row that share a turn go to their next sheet as one, left to right; none starts while another
    of them is still being drawn, so they never fall out of step. */
function stepTurn(row: SeriesRow, turn: number): boolean {
  const its = row.its.filter((x) => x.turn === turn);
  if (its.some((x) => x.busy)) return false;
  its.forEach((x, k) => nextSheet(x, k * SERIES_LAG));
  return true;
}
let seriesClock = 0;
function tickSeries(): void {
  const now = performance.now();
  for (const row of seriesRows) {
    if (now < row.due || !row.its.some((x) => x.fig.hasAttribute('data-inview'))) continue;
    // A row that changes as one tells a sequence: it holds its last sheets twice as long before it starts over.
    const end = row.turns.length === 1 && row.its.every((x) => (x.i + 2) % x.frames.length === 0);
    if (!stepTurn(row, row.turns[row.step % row.turns.length])) continue;
    row.step++;
    row.due = now + (end ? SERIES_HOLD * 2 : SERIES_HOLD / row.turns.length);
  }
}
/** A row that has just come into view holds its first sheets a moment before it starts. */
function restSeries(fig: HTMLElement): void {
  const row = rowOfSeries(fig);
  if (!row) return;
  row.due = Math.max(row.due, performance.now() + 900);
  for (const x of row.its) if (x.frames.length > 1) new Image().src = x.frames[(x.i + 1) % x.frames.length][0]; // its next sheets are fetched meanwhile
}
/** The clock of the series runs while one of them is on the sheet in view and motion is wanted. */
function syncSeries(): void {
  const run = !isReduced() && !document.hidden && seriesRows.some((r) => r.its.some((x) => x.fig.hasAttribute('data-inview')));
  if (run && !seriesClock) seriesClock = window.setInterval(tickSeries, 80);
  else if (!run && seriesClock) { clearInterval(seriesClock); seriesClock = 0; }
}
document.addEventListener('visibilitychange', syncSeries);
/** A press on a poster of a series: its next sheet at once, with those that change with it, and the row rests on it. */
function pressSeries(plate: HTMLElement): void {
  const row = rowOfSeries(plate), s = row?.its.find((x) => x.plate === plate);
  if (!row || !s) return;
  if (stepTurn(row, s.turn)) row.due = performance.now() + SERIES_HOLD * 1.5;
}

// ── Helpers for drawing on canvases, and the window a box makes on a file ───────
// (The cord that fell on a pressed figure and turned it over, and the sheet's back, were taken out on 2026-11-28:
// Braz, "precisamos deletar todos os resquícios no site desse feature antigo de clicar em algo e cair esse cabo".)

/** Size a canvas to a box, in device pixels, and hand back a cleared context in CSS pixels. */
function prep(cv: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
const tone = (name: string) => getComputedStyle(body).getPropertyValue(name).trim();
const px = (v: number) => Math.round(v) + 0.5;
const MONO = '"Geist Mono Variable", ui-monospace, monospace';

/** How much of a file a box of this proportion shows, and where the window sits on it. */
function windowOn(host: HTMLElement, f: Fact): { r: number; cw: number; ch: number; x: number; y: number; share: number; pos: string } {
  const media = host.querySelector<HTMLElement>(':scope > img, :scope > video');
  const r = (f.ow ?? f.w) / (f.oh ?? f.h), rs = host.clientWidth / Math.max(1, host.clientHeight);
  const W = 100, H = 100 / r;
  let cw = W, ch = H;
  if (rs > r) ch = W / rs; else cw = H * rs;
  const pos = media ? getComputedStyle(media).objectPosition : '50% 50%';
  const [ax, ay] = pos.split(' ').map((v) => parseFloat(v) / 100);
  const x = (W - cw) * (Number.isFinite(ax) ? ax : 0.5), y = (H - ch) * (Number.isFinite(ay) ? ay : 0.5);
  return { r, cw, ch, x, y, share: Math.round(((cw * ch) / (W * H)) * 100), pos };
}

// ── The sheet of a piece ──────────────────────────────────────────────────────
// A card on the paper, held by a leader line to the point that was pressed: a
// cross there with its coordinates, an elbow, the length of the line. It
// stands beside the piece where there is room, and on a phone at the foot of
// the screen. It goes when the sheet moves, on Esc, or on a press elsewhere.

let specHost: HTMLElement | null = null, specFrom: HTMLElement | null = null, specAt: Pt | null = null, specTop = 0;
/** Where a sheet hangs from: the picture of its piece, not the paper of the cell around it. */
const hostBox = (host: HTMLElement) => (host.querySelector('.t-img') ?? host).getBoundingClientRect();
/** \`from\` is what was pressed where that is not the piece itself, its name under it: the focus goes back there. */
function openSpec(sp: Spec, host: HTMLElement, at?: Pt, from: HTMLElement = host): void {
  hideProbe();
  $('.sp-n', specEl).textContent = sp.n;
  $('.sp-k', specEl).textContent = sp.kind.toUpperCase();
  $('.sp-t', specEl).textContent = sp.title;
  $('.sp-rows', specEl).innerHTML = sp.rows.map(([k, v]) => \`<div><dt>\${esc(k)}</dt><dd>\${placed(esc(v))}</dd></div>\`).join('');
  const txt = $('.sp-text', specEl);
  txt.innerHTML = placed(esc(sp.text ?? ''));
  txt.hidden = !sp.text;
  const acts = $('.sp-acts', specEl);
  acts.innerHTML = sp.run ? \`<button type="button" data-run="\${sp.run.id}">Run live</button><a href="\${sp.run.path}" target="_blank" rel="noopener">Open in a new tab ↗</a>\`
    : sp.link ? \`<a href="\${esc(sp.link.url)}" target="_blank" rel="noopener">\${esc(sp.link.label)}</a>\` : '';
  acts.hidden = !sp.run && !sp.link;
  specHost?.removeAttribute('aria-expanded');
  specHost = host; specFrom = from;
  host.setAttribute('aria-expanded', 'true');
  const r = hostBox(host);
  specAt = at ? { x: clamp(at.x, r.left + 4, r.right - 4), y: clamp(at.y, r.top + 4, r.bottom - 4) } : { x: r.left + Math.min(28, r.width / 2), y: r.top + Math.min(28, r.height / 2) };
  specTop = panOf(view)?.scrollTop ?? 0;
  specEl.hidden = false;
  body.setAttribute('data-spec', '');
  placeSpec();
  $('.sp-x', specEl).focus({ preventScroll: true });
}
function closeSpec(back = false): void {
  if (!specHost) return;
  const from = specFrom ?? specHost;
  specHost.removeAttribute('aria-expanded');
  specHost = null; specFrom = null; specAt = null;
  specEl.hidden = true;
  body.removeAttribute('data-spec');
  leader.replaceChildren();
  if (back && laidOut(from)) from.focus({ preventScroll: true });
}
function placeSpec(): void {
  if (!specHost || !specAt) return;
  const vw = innerWidth, vh = innerHeight, m = margin, navh = nav.offsetHeight, compact = isCompact();
  const hr = hostBox(specHost), at = specAt;
  const w = specEl.offsetWidth, h = specEl.offsetHeight, gap = 2 * G.cu - G.g > 160 ? G.cu : 3 * G.g;
  let x: number, y: number;
  if (compact) { x = m; y = vh - m - h; }
  else {
    // Beside the piece where there is room; over its far corner where there is none.
    if (hr.right + gap + w <= vw - m) x = hr.right + gap;
    else if (hr.left - gap - w >= m) x = hr.left - gap - w;
    else x = clamp(hr.right - w - G.g, m, vw - m - w);
    y = clamp(at.y - G.lh, navh + m, vh - m - h);
  }
  specEl.style.left = \`\${Math.round(x)}px\`;
  specEl.style.top = \`\${Math.round(y)}px\`;
  // The line: from the cross, across, then down or up to the card.
  const cx = at.x < x ? x : at.x > x + w ? x + w : at.x;
  const ey = compact ? y : clamp(at.y, y + G.lh / 2, y + h - G.lh / 2);
  const pts: Pt[] = compact ? [at, { x: at.x, y: ey }] : [at, { x: cx === at.x ? at.x : (at.x + cx) / 2, y: at.y }, { x: cx === at.x ? at.x : (at.x + cx) / 2, y: ey }, { x: cx, y: ey }];
  const len = Math.round(pts.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - pts[i].x, q.y - pts[i].y), 0));
  const R0 = stage.getBoundingClientRect();
  const gx = Math.round(at.x - R0.left - margin), gy = Math.round(at.y - R0.top - margin + (panOf(view)?.scrollTop ?? 0));
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag: string, attrs: Record<string, string | number>, text?: string) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); if (text) e.textContent = text; return e; };
  const h2 = (v: number) => Math.round(v) + 0.5;
  const mid = pts[Math.floor(pts.length / 2)];
  leader.replaceChildren(
    el('polyline', { class: 'ld', points: pts.map((q) => \`\${h2(q.x)},\${h2(q.y)}\`).join(' ') }),
    el('path', { class: 'x', d: \`M\${h2(at.x - 7)},\${h2(at.y)}H\${h2(at.x + 7)}M\${h2(at.x)},\${h2(at.y - 7)}V\${h2(at.y + 7)}\` }),
    el('rect', { class: 'end', x: Math.round(pts[pts.length - 1].x) - 2, y: Math.round(pts[pts.length - 1].y) - 2, width: 5, height: 5 }),
    el('text', { class: 'xy', x: Math.round(at.x) + 9, y: Math.round(at.y) - 6 }, \`X \${pad(gx, 4)}  Y \${pad(gy, 4)}\`),
    el('text', { class: 'len', x: Math.round(mid.x) + 5, y: Math.round(mid.y) + (compact ? 0 : -5) }, \`L \${len}\`),
  );
}

// ── A site, live ──────────────────────────────────────────────────────────────
// It takes the sheet, under the bar, with its own bar above it.

function runLive(l: Live): void {
  if (!l.path) return; // shown, never run (MAI's site and the Deck: Microsoft's work)
  closeSpec();
  stopTool();
  $('.s-tab', liveEl).textContent = \`\${l.name} · \${l.status}\`;
  $<HTMLAnchorElement>('.lv-open', liveEl).href = l.path;
  const f = $<HTMLIFrameElement>('iframe', liveEl);
  f.title = \`\${l.name}, live\`;
  f.src = l.path;
  liveEl.hidden = false;
  body.setAttribute('data-live', l.id);
  syncVideo();
  $('.lv-x', liveEl).focus({ preventScroll: true });
}
function closeLive(): void {
  if (liveEl.hidden) return;
  const id = body.getAttribute('data-live');
  liveEl.hidden = true;
  $<HTMLIFrameElement>('iframe', liveEl).src = 'about:blank';
  body.removeAttribute('data-live');
  syncVideo();
  const back = itemEls.find((e) => e.dataset.piece === \`l/\${id}\`) ?? null;
  if (back && view === 'work' && laidOut(back)) back.focus({ preventScroll: true });
}

// ── Ask ───────────────────────────────────────────────────────────────────────
// A question about the site, answered from it (ask.ts) on a line (askui.ts): on the cover under the sentence, and
// from the bar anywhere, its rule dropping to make room. What an answer opens, it opens here: a case at a chapter, a
// stop of the story, Work, a site that runs, a flow on KUROKO's stage of apps.

const askSheet = mountAsk(askEl, { act: askAct, from: () => (isCase(view) ? view : undefined), shut: (r) => closeAsk(r) }, 'bar');
// The bar's line is the island's field, and what it answers hangs in the island under it (askui keeps its handles).
// A press on it clears what it says for writing, as the cover's line does; so does a letter typed (styles.css).
const isleForm = $('.ak-form', askEl);
$('.isle-fi', isle).append(isleForm);
isleOut.append($('.ak-pan', askEl));
// (on a phone, who is asking stands in the island's answers until something is found or answered: styles.css,
// .isle[data-answers])
{ const out = isleOut.querySelector<HTMLElement>('.ak-out'); if (out) new MutationObserver(() => isle.toggleAttribute('data-answers', out.childElementCount > 0)).observe(out, { childList: true }); }
for (const ev of ['pointerdown', 'input'] as const) isleForm.addEventListener(ev, () => isleForm.setAttribute('data-armed', ''));
// (what stands under the home's line, after Selected work since 2026-12-11; until then everything after the cover)
const AFTER_ASK = '.hc-hero, .hc-stu, .hc-play, .hc-close, .ch-head, .ch-text, .ch-route, .h-end';
/** Ask on the home: the answer takes room under the line, and what stands under it moves down to give it: the
    sheet laid out again, everything after the line drawn from where it stood to where it stands now. Then the sheet
    glides down as far as the answer needs to be read whole, never so far that its question leaves the window. */
function askGrow(change: () => void): void {
  const after = $$<HTMLElement>(AFTER_ASK, homeGrid).filter(laidOut), y0 = after.map((el) => el.getBoundingClientRect().top);
  change();
  layoutView('home');
  drawMarks();
  homeScroll(true);
  if (!isReduced()) after.forEach((el, i) => {
    const dy = y0[i] - el.getBoundingClientRect().top;
    if (Math.abs(dy) > 0.5) el.animate([{ transform: \`translateY(\${dy.toFixed(1)}px)\` }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
  });
  const x = $('.hc-ans .ak-x', homeGrid) as HTMLElement | null;
  if (!x || view !== 'home') return;
  // its room as it will be once grown: the rows it was given
  const pr = homePan.getBoundingClientRect(), r = x.getBoundingClientRect(), top = pr.top + nav.offsetHeight + G.lh;
  const need = r.top + x.scrollHeight - (pr.bottom - G.ru), room = r.top - top;
  if (need > 0) glideTo(homePan, homePan.scrollTop + Math.min(need, Math.max(0, room)));
}
const coverAsk = mountAsk($('.hc-ask', homeGrid), { act: askAct, from: () => undefined, shut: () => {}, grow: askGrow }, 'cover', story.ask.qs);
$('.hc-ans', homeGrid).append($('.hc-ask .ak-out', homeGrid)); // the answer has rows of its own, under the line
function askOpen(): boolean { return askSheet.isOpen; }
function openAsk(q?: string): void {
  if (askOpen()) { if (q) askSheet.open(q); return; }
  closeSpec();
  closeLive();
  stopTool();
  openIsle();
  askSheet.open(q);
  body.setAttribute('data-ask', '');
  syncVideo();
}
function closeAsk(refocus = false): void {
  if (!askOpen()) return;
  askSheet.close();
  shutIsle();
  body.removeAttribute('data-ask');
  markLoc();
  syncVideo();
  if (refocus) isleQ.focus({ preventScroll: true });
}
function askAct(a: Act): void {
  if (a.k === 'url') { window.open(a.href, '_blank', 'noopener'); return; }
  if (a.k === 'ask' || a.k === 'persona') return;
  closeAsk();
  if (a.k === 'case') go(a.id, { sec: a.sec });
  else if (a.k === 'stop') goStop(a.id);
  else if (a.k === 'work') goTo('work');
  else if (a.k === 'articles') goTo('articles');
  else if (a.k === 'article') void openArticle(a.id);
  else if (a.k === 'contact') goTo('contact');
  else if (a.k === 'study') showStudy(a.key);
  else if (a.k === 'live') { const l = liveOf(a.id); if (l) runLive(l); }
  else if (a.k === 'flow') playFlow(a.g, a.j);
  else if (a.k === 'back') void turnVerso(); // the back of the site, asked for by name ("show me the backend")
  else if (a.k === 'home') go('home'); // ("home", typed into the line)
}
/** A study on Work: the sheet opened and glided to the row it hangs on. */
function showStudy(key: string): void {
  goTo('work');
  const el = itemEls.find((x) => x.dataset.piece === key);
  if (el) glideTo(workPan, Math.max(0, el.offsetTop - G.ru));
}
/** KUROKO's stage of apps, at a flow: the case opened at its chapter, the stage brought into the window, the flow played. */
/** KUROKO's apps, each its own part of the case, in the order Ask counts them. */
const KUROKO_APPS = ['kizami', 'yurumi', 'awase', 'dos'];
function playFlow(g: number, j: number): void {
  const id = 'kuroko' as CaseId, sec = KUROKO_APPS[g];
  if (!isCase(id) || !sec) return;
  go(id, { sec });
  const si = cases[id].sections.findIndex((x) => x.id === sec), f = MODELS[id].figs.find((x) => x.sec === si && x.m.diagram === 'ui-stage');
  if (!f) return;
  jumpFig(id, f.n);
  views[id]?.querySelector<HTMLElement>(\`.fig[data-fig="\${f.n}"] .us\`)?.dispatchEvent(new CustomEvent('us:show', { detail: { g: 0, j } }));
}

// ── Chrome ────────────────────────────────────────────────────────────────────

/** The one current in the island: the way home on the home, Work on Work and in a case, Articles on Articles. */
const currentOf = (b: HTMLElement) => (b.dataset.go === 'work' ? view === 'work' || isCase(view) : b.dataset.go === 'articles' ? view === 'articles' || view === 'article' : b.dataset.go === view);
let isleCur: HTMLElement | null | undefined;
/** Mark the current, and slide the paper cut to it (cut: at once, measured again). */
function markLoc(cut = false): void {
  const b = [navHome, ...idxEls].find(currentOf) ?? null;
  if (b === isleCur && !cut) return;
  const was = isleCur ?? null;
  isleCur = b;
  for (const x of [navHome, ...idxEls]) x.setAttribute('aria-current', String(x === b));
  if (cut) isle.setAttribute('data-cut', '');
  const q = getComputedStyle(isle).getPropertyValue('--ri').trim() || '7px'; // the corners within the island
  // (a phone's menu: its pages one under another, the cut on the current row, sliding down or up to the next)
  if (nav.hasAttribute('data-top')) {
    if (b) { const T = b.offsetTop, B = isleGo.offsetHeight - b.offsetTop - b.offsetHeight; isleOn.style.clipPath = \`inset(\${num(T)}px 0 \${num(B)}px 0 round \${q})\`; onL = null; }
    else isleOn.style.clipPath = \`inset(50% 0 50% 0 round \${q})\`;
  } else if (b) {
    const L = b.offsetLeft, R = isleGo.offsetWidth - b.offsetLeft - b.offsetWidth;
    if (!cut && onL !== null && Math.abs(L - onL) > 0.5) rubber(onL, L, R);
    isleOn.style.clipPath = \`inset(0 \${num(R + ON_ROOM)}px 0 \${num(L + ON_ROOM)}px round \${q})\`;
    onL = L;
  } else { isleOn.style.clipPath = \`inset(0 50% 0 50% round \${q})\`; onL = null; }
  if (cut) requestAnimationFrame(() => requestAnimationFrame(() => isle.removeAttribute('data-cut')));
}
/** A phone's menu, open or shut (styles.css, data-menu): the sign's square grown into its card, the pages under it;
    shut again by its sign, by a page chosen, by a press or a scroll of the page under it, by Escape. */
function setMenu(on: boolean): void {
  if (!nav.hasAttribute('data-top')) on = false;
  if (nav.hasAttribute('data-menu') === on) return;
  nav.toggleAttribute('data-menu', on);
  isleM.setAttribute('aria-expanded', String(on));
  isleM.setAttribute('aria-label', on ? 'Close the menu' : 'Menu');
  if (on) barRest(true);
}
// (a press on the page under the open menu shuts it and presses nothing: the click that follows it is taken; a press
// on the head's other things, the search or Backend, shuts it and does what it asks)
let menuAte = 0;
document.addEventListener('pointerdown', (e) => {
  const t = e.target as Element;
  if (!nav.hasAttribute('data-menu') || t.closest('.isle-m, .isle-ix')) return;
  setMenu(false);
  if (!t.closest('.nav')) menuAte = performance.now();
}, { capture: true, passive: true });
document.addEventListener('click', (e) => { if (menuAte && performance.now() - menuAte < 700) { e.preventDefault(); e.stopPropagation(); } menuAte = 0; }, true);
/** Who is asking (the three signs the cover's line has under it) stands in the island's answers on a phone, where
    the cover has no line of its own; on a desk, under the bar's line as it was. */
function seatWho(): void {
  const who = askEl.querySelector<HTMLElement>('.ak-who') ?? isleOut.querySelector<HTMLElement>('.ak-who'), opts = askEl.querySelector<HTMLElement>('.ak-opts'), pan = isleOut.querySelector<HTMLElement>('.ak-pan');
  if (!who || !opts || !pan) return;
  if (nav.hasAttribute('data-top')) { if (who.parentElement !== pan) pan.prepend(who); }
  else if (who.parentElement !== opts) opts.prepend(who);
}

/** The island as rubber (Braz, 2026-11-28: "o ideal é que a própria barra interativa agisse como uma borracha… no
    bounce de um lado como do outro, ela dá uma leve aumentada de tamanho na hora que o box de seletor chega"): when the
    paper cut runs to an end of the island and its spring carries it past, the island's ground gives way on that side,
    as far as the cut goes past and a little more, on the spring's own points, and comes back with it. The cut never
    leaves the island, and never loses a corner. */
function rubber(from: number, to: number, toR: number): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || SPRING.length < 3) return;
  const left = to < from, ix = isleGo.parentElement as HTMLElement;
  // between the cut's edge and the island's edge on the side it runs to: the island's edge alone means it is at an end
  const room = left ? ix.offsetLeft + to : isle.offsetWidth - ix.offsetLeft - ix.offsetWidth + toR;
  if (room > 4) return;
  const top = Math.max(...SPRING) - 1, past = Math.abs(to - from) * top; // how far the spring carries the cut past
  if (top <= 0) return;
  const give = Math.min(9, Math.max(4, 2 * past)); // the island gives at least what the cut goes past
  isleG.getAnimations().forEach((a) => a.cancel());
  isleG.animate(SPRING.map((v) => ({ [left ? 'left' : 'right']: \`\${num(-give * Math.max(0, v - 1) / top)}px\` })), { duration: 560, easing: 'linear' });
}

/** A case may ask for its whole page in ink: the paper and the ink change places, red stays. */
function syncTone(): void {
  const tone = isCase(view) ? cases[view].tone : undefined, ground = isCase(view) ? cases[view].ground : undefined;
  if (isCase(view)) body.dataset.case = view; else body.removeAttribute('data-case'); // what a case may style for itself
  if (ground) body.style.setProperty('--ink-ground', ground); else body.style.removeProperty('--ink-ground');
  if ((body.dataset.tone ?? '') === (tone ?? '')) return;
  if (tone) body.dataset.tone = tone;
  else body.removeAttribute('data-tone');
  drawMarks();
}
function syncChrome(): void {
  syncTone();
  markLoc();
  syncVideo();
  queueEdge();
}

// ── The island ────────────────────────────────────────────────────────────────
// The bar is an island in the middle of the top, in ink on the page (in paper on a page in ink): the way home,
// Work, Articles, the back's button and the search; nothing else (Braz, 2026-11-27: "uma ilha no meio, com o ícone
// do home, work, article… e backend, é tipo uma ilha dinâmica… super elegante. não precisa aparecer o botão back").
// The one current stands in paper, a cut that slides to the next. The address stands free at the left margin,
// outside it, where it leaves the island room. The search opens in the island itself: it dilates, the index pushed
// to the left, the room it gains the field (Braz: "o search transforma a ilha dinâmica em um campo para pesquisar…
// sem apagar os botões, ele dilata a ilha, empurrando os botões para esquerda… liberando o espaço para escrever").
// Where the window cannot hold the field beside them, it opens on a line of its own under them. What it answers
// hangs in the island, under its line.

const FIELD_MIN = 240, FIELD_MAX = 420; // the field's least and largest width, its close included
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const navName = $('.name', nav);
/** The island closed, as wide as what it holds; open, as wide as the field it gains allows: on its own line beside
    the index where that holds the field's least width (the address giving way where it must), else under it. */
function sizeIsle(): void {
  // A phone's head: nothing to fit but the menu's card, as wide as its longest word and as tall as its rows
  // (styles.css reads --mw and --mh: the ground is laid at that size and cut to the sign's square until it opens).
  if (nav.hasAttribute('data-top')) {
    isle.removeAttribute('data-measure'); isle.removeAttribute('data-tight');
    isle.style.setProperty('--isle-dx', '0px');
    isle.style.removeProperty('--w0'); isle.style.removeProperty('--w1');
    nav.setAttribute('data-bedot', ''); nav.style.setProperty('--bar-k', '1');
    nav.setAttribute('data-noname', ''); nav.setAttribute('data-noname-open', '');
    isle.dataset.mode = 'head';
    const its = Array.from(isleGo.children) as HTMLElement[];
    const word = Math.max(0, ...its.map((e) => e.querySelector<HTMLElement>('.l, .hl')?.getBoundingClientRect().width ?? 0));
    const cs = getComputedStyle(nav), row = parseFloat(cs.getPropertyValue('--hd-row')) || 46, hd = parseFloat(cs.getPropertyValue('--hd')) || 44;
    // (never wider than the head leaves beside the search and Backend)
    const room = nav.clientWidth - 2 * margin - 2 * (hd + 8);
    isle.style.setProperty('--mw', \`\${Math.min(room, Math.ceil(word) + 2 * 12 + 2 * 3 + 28)}px\`);
    isle.style.setProperty('--mh', \`\${hd + its.length * row + (its.length - 1) * 2 + 3}px\`);
    if (!rsBtn.hidden) rsBtn.setAttribute('data-under', '');
    return;
  }
  const W = nav.clientWidth, m = margin, air = 2 * G.g;
  isle.setAttribute('data-measure', '');
  // its words closer on a window too narrow for them as they stand (the smallest phones)
  isle.removeAttribute('data-tight');
  // (its layout widths, not its drawn ones: at rest it is drawn a step larger, scaled)
  if (isle.offsetWidth > W - 2 * m) isle.setAttribute('data-tight', '');
  // Backend stands beside it at least as its dot, a button as tall as the island's (30): where the island leaves no
  // room for that, its words closer
  if (!isle.hasAttribute('data-tight') && isle.offsetWidth / 2 + air + 30 > W / 2 - m) isle.setAttribute('data-tight', '');
  // (Backend is a button of its own since 2026-11-28, as wide as its word: on a phone the island makes room for it)
  const w0 = Math.ceil(isle.offsetWidth);
  isle.removeAttribute('data-measure');
  // where even then Backend's dot would touch it, the island stands that much left of the middle (a phone)
  const dx = Math.max(0, Math.min(W / 2 - m - w0 / 2, w0 / 2 + 8 + 30 - (W / 2 - m)));
  isle.style.setProperty('--isle-dx', \`\${dx.toFixed(1)}px\`);
  // what stands free beside it, the address at the left and Backend at the right: the island in the middle clears the
  // wider; where it cannot, the address gives way, and on the narrowest Backend is its dot alone
  const beside = (w: number) => W - 2 * (m + w + air), room = W - 2 * m;
  // (Backend is its sign on a desk too, the one a phone's head carries: Braz, 2026-11-29, "vamos substituir a palavra
  //  back end na versão desktop pelo mesmo ícone que você usou no mobile, achei bem bom"; its word stays where the bar
  //  is read as text and in its name for a screen reader)
  nav.setAttribute('data-bedot', '');
  let clear = beside(Math.max(navName.offsetWidth, beSw.offsetWidth));
  const named = w0 <= clear;
  if (!named) clear = beside(beSw.offsetWidth);
  // the step up at rest (styles.css, data-big): the reading size over the small one, as far as the island and what
  // stands beside it hold it in the window; on a phone, where the two sizes are one, none
  const ratio = (parseFloat(rootStyle.getPropertyValue('--ps-fs')) || G.size) / G.size;
  const side = named ? Math.max(navName.offsetWidth, beSw.offsetWidth) : beSw.offsetWidth;
  const bk = Math.max(1, Math.min(ratio, (W / 2 - m - air) / (w0 / 2 + side)));
  nav.style.setProperty('--bar-k', bk.toFixed(3));
  // searching, the island keeps the size it stands at (Braz, 2026-11-28: "se estou no modo grande, ela tem que se manter
  // grande"): its widths in its own pixels, the window's room divided by its size
  const kk = nav.hasAttribute('data-big') ? bk : 1, roomK = room / kk, clearK = clear / kk;
  let mode = 'line', w1 = roomK, namedOpen = false;
  if (named && clearK - w0 >= FIELD_MIN) { w1 = Math.min(w0 + FIELD_MAX, clearK); namedOpen = true; }
  else if (roomK - w0 >= FIELD_MIN) w1 = Math.min(w0 + FIELD_MAX, roomK);
  else mode = 'stack';
  isle.style.setProperty('--w0', \`\${w0}px\`);
  isle.style.setProperty('--w1', \`\${w1}px\`);
  isle.dataset.mode = mode;
  nav.toggleAttribute('data-noname', !named);
  nav.toggleAttribute('data-noname-open', !namedOpen);
  // Reset system, where it shows: beside Backend where the island leaves it room, else under Backend
  if (!rsBtn.hidden) {
    const beW = beSw.offsetWidth, gap = 14;
    rsBtn.style.setProperty('--be-w', \`\${beW}px\`);
    rsBtn.toggleAttribute('data-under', W / 2 + w0 / 2 + air > W - m - beW - gap - rsBtn.offsetWidth);
  }
}
function openIsle(): void {
  setMenu(false);
  if (nav.hasAttribute('data-top')) barRest(true);
  sizeIsle();
  nav.setAttribute('data-find', '');
  isleQ.setAttribute('aria-expanded', 'true');
}
function shutIsle(): void {
  nav.removeAttribute('data-find');
  isleQ.setAttribute('aria-expanded', 'false');
  isleForm.removeAttribute('data-armed');
}
isle.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (askOpen()) { e.preventDefault(); e.stopPropagation(); closeAsk(true); }
  else if (nav.hasAttribute('data-menu')) { e.preventDefault(); e.stopPropagation(); setMenu(false); isleM.focus({ preventScroll: true }); }
});

// ── The kinds of work (2026-12-01) ────────────────────────────────────────────
// Braz: "se eu der hover em work, expande ali só a parte do work, pode até ser desconectado da barra de menu com os
// tipos de projeto… o hover deve mostrar os 4 principais tipos de trabalho que tenho e um all no fim, naturalmente se
// clicar, o usuário vai para página de work, rearranjada com apenas aquilo, sempre super dinâmico, se clicar em work,
// vai para a página que já temos." On a desk, the pointer on the island's Work hangs a card under it, apart from the
// island by its gutter, in the island's colours: the four kinds and All, each with how many pieces it holds, the one
// on show cut in paper. It is uncovered by a cut on the island's spring and taken back on its settle, its words rising
// into their rows one after another, as a phone's menu does. A kind pressed shows Work with only its pieces, the
// pieces that stay travelling to their new places and the others cut away; Work pressed shows all of it. The same
// kinds stand under his line on Work, the only way to them on a phone.
const isleK = document.createElement('div');
isleK.className = 'isle-k';
isleK.id = 'isle-k';
isleK.setAttribute('role', 'group');
isleK.setAttribute('aria-label', 'Kinds of work');
isleK.innerHTML = \`<span class="ik-g" aria-hidden="true"></span><div class="ik-in">\${kindButtons('isle-it ik', true)}</div>\`;
const isleKG = isleK.firstElementChild as HTMLElement;
isle.appendChild(isleK);
const workBtn = isleGo.querySelector<HTMLElement>('[data-go="work"]')!;
workBtn.setAttribute('aria-controls', 'isle-k');
workBtn.setAttribute('aria-expanded', 'false');
const kindsOK = () => hoverMQ.matches && !nav.hasAttribute('data-top') && !nav.hasAttribute('data-find') && !body.hasAttribute('data-vs');
let kindsTimer = 0;
/** The kinds' card shown or taken back, under the island's Work. */
function setKinds(on: boolean): void {
  clearTimeout(kindsTimer);
  if (on && !kindsOK()) on = false;
  if (on === isle.hasAttribute('data-kinds')) return;
  if (on) isle.style.setProperty('--kx', \`\${(isleGo.parentElement as HTMLElement).offsetLeft + workBtn.offsetLeft - 3}px\`);
  markKinds();
  morphKinds(on); // (first: the rows' times are set before the attribute starts their words moving)
  isle.toggleAttribute('data-kinds', on);
  workBtn.setAttribute('aria-expanded', String(on));
}
/** The card is one shape that changes (Braz, 2026-12-01: "o colapsável desse menu expansível tinha que ser melhor, você
    basicamente está mascarando o menu, eu queria que ele diminuísse de tamanho de forma magnífica, vai encolhendo até
    virar uma pílula, some… cada motion da barra… feita de forma cuidadosa, pensada e com propósito"; and the same day
    again: "tem uns bugs rolando… tá meio socadinho a animação disso").
    Its ground (.ik-g) is a box of its own that holds nothing, moved frame by frame on the island's two curves
    (springAt, settleAt: --spring and --settle), each edge on its own stretch of the time. Opened, a pill over Work's
    middle drops out from under the island's ground (the card stands under it: z-index), widens to a bar as wide as
    the card, and its foot unrolls down to the card's height, past it on the spring and back. Shut, the foot rolls up
    to the bar, the bar draws in to the pill, and the pill goes up under the island. Each row's words ride that foot
    in a slot of their own (.ik-r, cut by the row's corners): down into their row as the foot crosses it, back up as it
    rolls up; so no word is ever cut by the shape, and the shape is never empty where it has room for one. A movement
    under way is taken over from where the shape stands.
    (Until the second word of that day the card was one box cut by an animated clip-path with its words moving
    inside it: Chrome draws such a cut as a mask of its own, the words moving in layers of theirs could be left under
    a mask that no longer matched, an empty card of ink; the cut also sat still in the gutter as a dash, stopped dead
    where the spring would have carried it past the box, and passed through the words, cutting them in half. The
    ground and the words both move by layout now, the box and \`top\`, so every engine draws them in the same frame.) */
type KBox = { t: number; b: number; l: number; r: number; rad: number };
const SPRING_PTS = (() => {
  const m = /^linear\\((.*)\\)$/.exec(getComputedStyle(document.documentElement).getPropertyValue('--spring').trim());
  const p = m ? m[1].split(',').map((s) => parseFloat(s)) : [];
  return p.length > 2 && p.every(Number.isFinite) ? p : null;
})();
const settleAt = (() => {
  const m = /cubic-bezier\\(([^)]+)\\)/.exec(getComputedStyle(document.documentElement).getPropertyValue('--settle'));
  const [x1, y1, x2, y2] = m ? m[1].split(',').map((s) => parseFloat(s)) : [0.32, 0.72, 0, 1];
  const X = (s: number) => 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s, Y = (s: number) => 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  return (t: number) => { if (t <= 0) return 0; if (t >= 1) return 1; let a = 0, b = 1; for (let i = 0; i < 22; i++) { const h = (a + b) / 2; if (X(h) < t) a = h; else b = h; } return Y((a + b) / 2); };
})();
function springAt(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (!SPRING_PTS) return settleAt(t);
  const n = SPRING_PTS.length - 1, f = t * n, i = Math.floor(f);
  return SPRING_PTS[i] + (SPRING_PTS[i + 1] - SPRING_PTS[i]) * (f - i);
}
function morphKinds(on: boolean): void {
  const el = isleK, g = isleKG, rows = [...el.querySelectorAll<HTMLElement>('.ik')], ins = rows.map((r) => r.firstElementChild as HTMLElement);
  const stop = () => [g, ...ins].forEach((x) => x.getAnimations().forEach((a) => a.cancel()));
  if (isReduced()) { stop(); el.toggleAttribute('data-shown', on); return; }
  // where the shape stands now, if it is moving (read before it is let go)
  const cs = getComputedStyle(g), was = g.getAnimations().length ? [cs.top, cs.left, cs.width, cs.height, cs.borderTopLeftRadius].map((v) => parseFloat(v)) : null;
  stop();
  el.setAttribute('data-shown', '');
  // the card's box, in its own pixels (under the island's scale)
  const W = el.offsetWidth, H = el.offsetHeight, ww = workBtn.offsetWidth;
  const R = parseFloat(getComputedStyle(isle).getPropertyValue('--r')) || 10;
  // the pill: over Work's middle, under the island's ground, clear of the gutter
  const ph = 12, pw = Math.max(28, Math.round(ww * 0.66)), c = 3 + ww / 2;
  const pill: KBox = { t: -(6 + ph + 3), b: -(6 + 3), l: c - pw / 2, r: c + pw / 2, rad: ph / 2 };
  const card: KBox = { t: 0, b: H, l: 0, r: W, rad: R };
  const from: KBox = was && was.every(Number.isFinite) ? { t: was[0], l: was[1], r: was[1] + was[2], b: was[0] + was[3], rad: was[4] } : on ? pill : card;
  const to = on ? card : pill;
  const curve = on ? springAt : settleAt;
  const span = (a: number, len: number) => (ms: number) => curve((ms - a) / len);
  const h0 = from.b - from.t, h1 = to.b - to.t, w0 = from.r - from.l, w1 = to.r - to.l, c0 = (from.l + from.r) / 2, c1 = (to.l + to.r) / 2;
  const shape = (yP: (ms: number) => number, wP: (ms: number) => number, hP: (ms: number) => number) => (ms: number): KBox => {
    const t = from.t + (to.t - from.t) * yP(ms), h = h0 + (h1 - h0) * hP(ms), w = w0 + (w1 - w0) * wP(ms), cx = c0 + (c1 - c0) * wP(ms);
    return { t, b: t + h, l: cx - w / 2, r: cx + w / 2, rad: from.rad + (to.rad - from.rad) * (on ? wP(ms) : hP(ms)) };
  };
  // the edges' stretches (ms): opened, the drop, the width, the foot; shut, the foot, then the width once the rows are
  // empty, then the rise
  let D: number, at: (ms: number) => KBox;
  if (on) { D = 680; at = shape(span(0, 260), span(10, 200), span(100, 580)); }
  else {
    const LH = 220, LW = 200, LY = 180;
    let tw = 0;
    while (tw < LH && settleAt(tw / LH) < 0.985) tw += 4;
    const ty = tw + LW * 0.5;
    D = ty + LY; at = shape(span(ty, LY), span(tw, LW), span(0, LH));
  }
  // a row's words stand with their foot on the shape's, less a margin (G) that closes as the card comes to its height:
  // at the bar no row has any of its words out, so the bar narrows and widens empty
  const G = ph + 3, slots = rows.map((row) => ({ top: row.offsetTop, h: row.offsetHeight }));
  const shown = (k: KBox, s: { top: number; h: number }) => {
    const p = Math.min(1, Math.max(0, (k.b - k.t - ph) / Math.max(1, H - ph)));
    return Math.min(1, Math.max(0, (k.b - G * (1 - p) - s.top) / s.h));
  };
  // (sampled every 8 ms, and each row also at the very moments its words begin and end crossing: drawn straight
  // between samples, a turn missed between two of them would set the words a few pixels past a foot moving fast)
  const N = Math.round(D / 8), frames: Keyframe[] = [], grid = Array.from({ length: N + 1 }, (_, i) => (i / N) * D);
  for (const ms of grid) {
    const k = at(ms);
    frames.push({ top: \`\${num(k.t)}px\`, left: \`\${num(k.l)}px\`, width: \`\${num(k.r - k.l)}px\`, height: \`\${num(k.b - k.t)}px\`, borderRadius: \`\${num(k.rad)}px\` });
  }
  const words = slots.map((s) => {
    const turns: number[] = [];
    let prev = shown(at(0), s);
    for (let ms = 0.5; ms <= D; ms += 0.5) { const v = shown(at(ms), s); if ((v > 0) !== (prev > 0) || (v < 1) !== (prev < 1)) turns.push(ms); prev = v; }
    return [...new Set([...grid, ...turns])].sort((x, y) => x - y).map((ms): Keyframe => ({ offset: ms / D, top: \`\${num((shown(at(ms), s) - 1) * 100)}%\` }));
  });
  const fill: FillMode = on ? 'none' : 'forwards';
  const a = g.animate(frames, { duration: D, easing: 'linear', fill });
  ins.forEach((x, j) => x.animate(words[j], { duration: D, easing: 'linear', fill }));
  if (!on) a.finished.then(() => { if (!isle.hasAttribute('data-kinds')) { el.removeAttribute('data-shown'); stop(); } }, () => undefined);
}
const kindsLater = (on: boolean, ms: number) => { clearTimeout(kindsTimer); kindsTimer = window.setTimeout(() => setKinds(on), ms); };
workBtn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') kindsLater(true, 60); });
workBtn.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') kindsLater(false, 240); });
isleK.addEventListener('pointerenter', () => clearTimeout(kindsTimer));
isleK.addEventListener('pointerleave', () => kindsLater(false, 240));
// the keyboard: ↓ on Work opens the card at its first kind, ↑ ↓ walk it, Esc and leaving it put it back
workBtn.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowDown' || !hoverMQ.matches || nav.hasAttribute('data-top')) return;
  e.preventDefault(); setKinds(true); isleK.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
});
isleK.addEventListener('keydown', (e) => {
  const all = [...isleK.querySelectorAll<HTMLElement>('button')], at = all.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setKinds(false); workBtn.focus({ preventScroll: true }); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const to = e.key === 'ArrowDown' ? all[at + 1] : at <= 0 ? workBtn : all[at - 1]; to?.focus({ preventScroll: true }); if (to === workBtn) setKinds(false); }
});
isleK.addEventListener('focusout', (e) => { if (!isleK.contains(e.relatedTarget as Node) && e.relatedTarget !== workBtn) setKinds(false); });
/** Which kind is on show, said on every button of it: the card's and Work's own. */
function markKinds(): void {
  const on = view === 'work' ? workKind ?? '' : null;
  for (const b of document.querySelectorAll<HTMLElement>('[data-wkind]')) {
    const cur = on !== null && (b.dataset.wkind ?? '') === on;
    b.setAttribute('aria-pressed', String(cur));
    if (b.classList.contains('ik')) b.setAttribute('aria-current', String(cur));
  }
}
/** Work with only the pieces of a kind (null: all of it). On Work the pieces move to their places; elsewhere Work
    opens on it. */
function showKind(k: string | null): void {
  setKinds(false);
  closeLive();
  if (view !== 'work') {
    workKind = k; dirty.add('work'); workTop = 0; workPan.scrollTop = 0;
    go('work');
    markKinds();
    return;
  }
  if (k === workKind) { glideTo(workPan, 0); return; }
  reflowKind(k);
}
/** Work laid again for another kind, in place: the pieces that leave are cut away from the foot up, those that stay
    travel from where they stood to their new places on the island's spring, the new ones are uncovered from the top,
    one after another; the sheet back at its top. */
let reflowing = 0;
const SPRING_EASE = (() => { const v = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim(); return v && CSS.supports('transition-timing-function', v) ? v : 'cubic-bezier(0.32, 0.72, 0, 1)'; })();
function reflowKind(k: string | null): void {
  const els = [...itemEls, $('.c-end', workGrid)];
  const top0 = () => workPan.getBoundingClientRect().top - workPan.scrollTop;
  const vh = workPan.clientHeight;
  const was = new Map<HTMLElement, DOMRect>();
  for (const el of els) if (!el.hasAttribute('data-out') && el.getClientRects().length) was.set(el, el.getBoundingClientRect());
  const keepNow = (el: HTMLElement) => { const key = el.dataset.tile ?? el.dataset.piece ?? (el.dataset.text ? \`t:\${el.dataset.text}\` : ''); return !key || inKindOf(k, key); };
  const going = [...was.keys()].filter((el) => !keepNow(el) && was.get(el)!.bottom > 0 && was.get(el)!.top < innerHeight);
  const t = ++reflowing, still = isReduced();
  const lay = () => {
    if (t !== reflowing) return;
    for (const el of els) { el.getAnimations().forEach((a) => a.cancel()); el.style.clipPath = ''; }
    workKind = k;
    markKinds();
    syncURL();
    layoutView('work');
    workPan.scrollTop = 0;
    if (still) return;
    const base = top0();
    let n = 0;
    for (const el of els) {
      if (el.hasAttribute('data-out') || !el.getClientRects().length) continue;
      const now = el.getBoundingClientRect(), old = was.get(el);
      if (now.top - base > vh * 1.4) continue; // far under the fold: it is read as it stands
      // (one that stood in sight, or near it, travels; one that came from far away, or was not shown, is uncovered)
      const from = old && old.top > -vh * 0.5 && old.top < vh * 1.5 ? old : null;
      if (from) {
        const dx = from.left - now.left, dy = from.top - now.top;
        if (Math.abs(dx) + Math.abs(dy) > 1) el.animate([{ translate: \`\${num(dx)}px \${num(dy)}px\` }, { translate: '0 0' }], { duration: 760, easing: SPRING_EASE, fill: 'backwards' });
      } else el.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 620, delay: 140 + 45 * n++, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
    }
  };
  if (still || !going.length) { lay(); return; }
  for (const el of going) el.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 220, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
  window.setTimeout(lay, 200);
}

function syncURL(): void {
  const q = new URLSearchParams();
  if (view !== 'home') {
    q.set('s', view === 'article' ? \`articles/\${articleId}\` : view === 'contact' ? 'about' : view === 'work' && workKind ? \`work/\${workKind}\` : view);
    if (isCase(view) && MODELS[view].multi && pans[view].scrollTop > 2) q.set('sec', cases[view].sections[cur[view].sec].id);
  }
  for (const k of ['nomotion', 'debug']) if (params.has(k)) q.set(k, params.get(k) || '1');
  const s = q.toString().replace(/%2F/gi, '/'); // ?s=articles/copilot-dock, as it is written
  history.replaceState(null, '', s ? \`?\${s}\` : location.pathname);
  nameSheet();
}
// Each sheet under its own name for whoever keeps its address: a tab, a bookmark, and Google, which reads a page as it
// is drawn (Braz, 2026-11-29: "sobre o google sim, prepare"). Its title, what it is in a sentence from the site's own
// words, and the address that is its own (never a part's, never a probe's). The page as it is fetched carries the
// home's, which is what a link shared in a message shows; it names no canonical address itself, so the one written
// here is the only one. The addresses are listed for a crawler in public/sitemap.xml (scripts/resume.mjs).
const HOME_SAYS = document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? '';
function nameSheet(): void {
  const c = isCase(view) ? cases[view] : undefined, a = view === 'article' ? articles.list.find((x) => x.id === articleId) : undefined;
  const wk = view === 'work' ? kindOf(workKind) : null;
  const name = c ? c.name : a ? a.title : wk ? \`\${wk.label} · Work\` : view === 'work' ? 'Work' : view === 'articles' ? articles.title : view === 'contact' ? contact.title : '';
  const says = c ? c.description : a ? a.line ?? articles.intro : wk ? wk.line : view === 'articles' ? articles.intro : view === 'contact' ? contact.say : view === 'work' ? work.intro : HOME_SAYS;
  const at = view === 'home' ? '' : \`?s=\${view === 'article' ? \`articles/\${articleId}\` : view === 'contact' ? 'about' : wk ? \`work/\${wk.id}\` : view}\`;
  document.title = name ? \`\${name} · \${site.name}\` : site.name;
  document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute('content', says);
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
  link.href = \`https://brazdepina.com/\${at}\`;
}

// ── The marks ─────────────────────────────────────────────────────────────────
// What the back of the sheet shows is on the front too, in the margins: the
// baselines, the tops of the modules with their numbers, the edges of the
// columns, and a tag naming what the sheet holds. Beside a sheet that scrolls
// the ruler moves with it.

let marksRaf = 0;
const queueMarks = () => { if (!marksRaf) marksRaf = requestAnimationFrame(() => { marksRaf = 0; drawMarks(); }); };

function drawMarks(): void {
  const w = stage.clientWidth, h = stage.clientHeight;
  const ctx = prep(marks, w, h);
  if (body.hasAttribute('data-full')) return;
  const red = tone('--red'), paper = tone('--paper');
  if (!site.marks) return; // The margins stay paper.
  const m = margin, compact = isCompact(), roomy = m >= 20;
  const pan = panOf(view);
  const st = pan ? pan.scrollTop : 0;
  const lh = G.lh, cap = FM.cap * G.size;
  const tick = 3, long = roomy ? 6 : 5;
  const xl = m - 2, xr = m + G.W + 2;
  ctx.strokeStyle = red; ctx.fillStyle = red; ctx.lineWidth = 1;
  ctx.font = \`400 9px \${MONO}\`;
  ctx.textBaseline = 'middle';

  // One ruler: baselines, module tops, row numbers. \`off\` is how far the sheet has scrolled under it.
  const ruler = (off: number, left: boolean) => {
    const x0 = left ? xl : xr, d = left ? -1 : 1;
    ctx.beginPath();
    const j0 = Math.floor(off / lh);
    for (let j = j0; ; j++) {
      const y = m + j * lh + cap - off;
      if (y > m + G.H + 0.5) break;
      if (y < m - 0.5) continue;
      ctx.moveTo(x0, px(y)); ctx.lineTo(x0 + d * tick, px(y));
    }
    const k0 = Math.floor(off / G.ru);
    for (let k = k0; ; k++) {
      const y = m + k * G.ru - off;
      if (y > m + G.H - 1) break;
      if (y < m - 0.5) continue;
      ctx.moveTo(x0, px(y)); ctx.lineTo(x0 + d * long, px(y));
      if (roomy) { ctx.textAlign = left ? 'left' : 'right'; ctx.fillText(pad(k + 1), left ? 4 : w - 4, Math.round(y) + 1); }
    }
    ctx.stroke();
  };
  ruler(pan && (compact || view === 'work') ? st : 0, true);
  ruler(st, false);

  // The edges of the columns, above the sheet; their numbers, below it.
  ctx.beginPath();
  for (let c = 0; c < G.cols; c++) {
    const a = m + c * G.cu, b = a + G.cu - G.g;
    ctx.moveTo(px(a), m - 2 - tick); ctx.lineTo(px(a), m - 2);
    ctx.moveTo(px(b) - 1, m - 2 - tick); ctx.lineTo(px(b) - 1, m - 2);
  }
  ctx.stroke();
  if (roomy) {
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const y = m + G.H + Math.min(14, m - 6);
    for (let c = 0; c < G.cols; c++) ctx.fillText(pad(c + 1), m + c * G.cu, y);
    // The tag: what stands on the sheet.
    const label = view === 'home' ? \`S · \${story.chapters.length} ch.\` : view === 'work' ? \`W · \${HUNG} pc.\` : view === 'articles' ? \`A · \${articles.list.length} pc.\` : view === 'contact' ? \`K · \${contact.open.length} ways\` : view === 'article' ? \`A\${pad(artIndex() + 1)} · \${articleText?.words.toLocaleString('en') ?? 0} words\` : \`C\${cases[view].index} · \${MODELS[view].figs.length} fig.\`;
    const tw = Math.ceil(ctx.measureText(label).width) + 8;
    const tx = Math.round(m + G.W) - tw;
    ctx.fillStyle = tone('--ink'); ctx.fillRect(tx, 3, tw, 13);
    ctx.fillStyle = paper; ctx.fillText(label, tx + 4, 12.5); ctx.fillStyle = red;
  }

  // How far the sheet has scrolled, and how much of it is in view.
  if (pan && pan.scrollHeight > pan.clientHeight + 2) {
    const k = G.H / pan.scrollHeight;
    ctx.fillRect(w - 2, Math.round(m + st * k), 2, Math.max(8, Math.round(pan.clientHeight * k)));
  }
}

// ── The probe ─────────────────────────────────────────────────────────────────
// With a mouse, a tag follows the pointer over a sheet and reads off what it
// is over: a word, a project, a figure, an empty module, or the paper itself.

let probeAt: Pt | null = null;
let probeRaf = 0;
const queueProbe = () => { if (!probeRaf) probeRaf = requestAnimationFrame(() => { probeRaf = 0; drawProbe(); }); };
function hideProbe(): void { probeAt = null; queueProbe(); }

interface Reading { label: string; box?: { left: number; top: number; width: number; height: number } }

function readAt(x: number, y: number, R: DOMRect): Reading | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  if (!el || !stage.contains(el) || el.closest('iframe, .stage[data-live], .ghost, .b3-host, .tx-host, .af-host, .rg-host')) return null;
  const up = (s: string) => s.toUpperCase();
  const trig = el.closest<HTMLElement>('.trigger');
  if (trig) {
    const id = trig.dataset.trigger!, r = trig.getBoundingClientRect();
    const cid = caseOf(id);
    const label = cid ? \`CASE \${cases[cid].index}   \${up(cases[cid].name)}   \${MODELS[cid].figs.length} FIG.\`
      : id === 'work' ? \`\${up(work.title)}   \${TILES.length} \${up(UNIT)}\`
      : notes[id] ? \`\${up(notes[id].kind)}   \${up(notes[id].name)}   SHEET\`
      : liveOf(id) ? \`SITE   \${up(liveOf(id)!.name)}   LIVE\` : up(id);
    return { label, box: { left: r.left, top: r.top, width: r.width, height: r.height } };
  }
  const ps = el.closest<HTMLElement>('.ps');
  if (ps) {
    const r = ps.getBoundingClientRect();
    return { label: \`TEXT   \${ps.closest('.hc-lead') ? up(story.intro) : 'END'}   LINE \${pad(Math.floor((y - r.top) / parseFloat(getComputedStyle(ps).lineHeight)) + 1)}\`, box: { left: r.left, top: r.top, width: r.width, height: r.height } };
  }

  const wp = el.closest<HTMLElement>('.w-piece');
  if (wp) {
    const p = PIECES.find((x) => x.key === wp.dataset.piece);
    if (p) return { label: \`\${objOf(p)}   \${up(p.kind)}   \${up(p.of)}\`, box: $('.t-img', wp).getBoundingClientRect() };
  }
  const wm = el.closest<HTMLElement>('.w-more');
  if (wm) {
    const t = TILES.find((x) => x.key === wm.dataset.tile);
    if (t) return { label: \`FIG. \${pad(Number(wm.dataset.fig))}   \${up(cases[t.of].name)}   \${up(t.label)}\`, box: $('.t-img', wm).getBoundingClientRect() };
  }
  if (el.closest('.hr-film')) {
    const c = CUTS[Math.max(0, cut)];
    return { label: \`REEL \${timecode(reelVideo.currentTime || 0)}   \${c.t ? \`CASE \${c.t.num}   FIG. \${pad(c.fig)}\` : 'STUDY'}   \${up(cutName(c))}\`, box: reelFilm.getBoundingClientRect() };
  }
  const hi = el.closest<HTMLElement>('.hp-it');
  if (hi) {
    const t = PICKS[Number(hi.dataset.pick)];
    return { label: \`CASE \${t.num}   \${up(t.label)}   \${t.count} FIG.\`, box: $('.t-img', hi).getBoundingClientRect() };
  }
  const tile = el.closest<HTMLElement>('.tile');
  if (tile) {
    const t = tileByKey.get(tile.dataset.tile ?? '');
    if (t) return { label: \`CASE \${t.num}   \${up(t.label)}   \${t.count} FIG.\`, box: $('.t-img', tile).getBoundingClientRect() };
  }
  const plate = el.closest<HTMLElement>('.fig .plate');
  if (plate) {
    const n = Number(plate.closest<HTMLElement>('.fig')!.dataset.fig), f = factOf(plate.dataset.src ?? '');
    const tail = f ? \`\${f.w} × \${f.h}   \${windowOn(plate, f).share} %\` : '';
    return { label: \`FIG. \${pad(n)}   \${tail}\`, box: plate.getBoundingClientRect() };
  }
  const st = el.closest<HTMLElement>('.stage');
  if (st) {
    const t = toolOf(st.dataset.tool);
    if (t) return { label: \`TOOL   \${up(t.name)}   \${up(t.status)}\`, box: st.getBoundingClientRect() };
  }
  // The paper: which module, and where on the grid.
  const gx = x - R.left - margin, gy = y - R.top - margin;
  if (gx < 0 || gy < 0 || gx > G.W || gy > G.H) return { label: \`X \${Math.round(gx)}   Y \${Math.round(gy)}\` };
  return { label: \`C \${pad(Math.floor(gx / G.cu) + 1)}   R \${pad(Math.floor(gy / G.ru) + 1)}   X \${Math.round(gx)}   Y \${Math.round(gy)}\` };
}

function drawProbe(): void {
  const W = innerWidth, H = innerHeight;
  const ctx = prep(probe, W, H);
  const at = probeAt;
  if (!at || !site.probe || !hasHover() || specHost || body.hasAttribute('data-full') || body.hasAttribute('data-live')) return;
  const R = stage.getBoundingClientRect();
  if (at.x < R.left || at.x > R.right || at.y < R.top || at.y > R.bottom) return;
  const got = readAt(at.x, at.y, R);
  if (!got) return;
  const ink = tone('--ink'), ground = tone('--paper'), red = tone('--red');
  const m = margin;
  // Where the pointer stands, carried to the two rulers.
  ctx.strokeStyle = red; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(R.left, px(at.y)); ctx.lineTo(R.left + m - 1, px(at.y));
  ctx.moveTo(px(at.x), R.top); ctx.lineTo(px(at.x), R.top + m - 1);
  ctx.stroke();
  if (got.box) {
    const b = got.box;
    const top = Math.max(b.top, R.top), bottom = Math.min(b.top + b.height, R.bottom);
    if (bottom > top) ctx.strokeRect(px(b.left) - 1, px(top) - 1, Math.round(b.width) + 1, Math.round(bottom - top) + 1);
  }
  // The tag, drawn as the cord draws its own.
  ctx.font = \`400 9.5px \${MONO}\`;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const tw = Math.ceil(ctx.measureText(got.label).width) + 14, th = 17;
  const right = at.x + 16 + tw < W - 6, below = at.y + 18 + th < H - 6;
  const tx = Math.round(right ? at.x + 16 : at.x - 16 - tw), ty = Math.round(below ? at.y + 18 : at.y - 18 - th);
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(px(at.x), at.y + (below ? 6 : -6));
  ctx.lineTo(px(at.x), ty + th / 2 + 0.5);
  ctx.lineTo(right ? tx : tx + tw, ty + th / 2 + 0.5);
  ctx.stroke();
  ctx.fillStyle = ground; ctx.fillRect(tx, ty, tw, th);
  ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, th - 1);
  ctx.fillStyle = ink;
  ctx.fillText(got.label, tx + 7, ty + th / 2 + 0.5);
}

// ── Pointer ───────────────────────────────────────────────────────────────────

document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  probeAt = edgeAt = { x: e.clientX, y: e.clientY };
  edgeIn = true;
  queueProbe();
  queueEdge();
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { hideProbe(); hideEdge(); });
stage.addEventListener('pointerover', (e) => { if ((e.target as HTMLElement).tagName === 'IFRAME') { hideProbe(); hideEdge(); } });

// ── The edge of a case ────────────────────────────────────────────────────────
// A case's neighbours stand beside it. Near the window's left or right edge the
// pointer is the sign itself: a ball with the arrow of the neighbour on that
// side, and a press there opens it. It keeps off whatever takes a press of its
// own: a control, a link, a stage, and a figure that would not keep two thirds
// of its width. A mouse only; the keys and the case's last line do the same.

const EDGE = 0.08; // of the window's width, on each side
const EDGE_MS = 220;
const edgeEl = $('.edge'), edgeBall = edgeEl.querySelector<SVGSVGElement>('.ball')!, edgeArrow = edgeEl.querySelector<SVGPathElement>('path')!;
let edgeAt: Pt | null = null, edgeIn = false, edgeSide = 0, edgeR = 0, edgeQ = 0;
let edgeK = 0, edgeAim = 0, edgeRaf = 0, edgeRun: { from: number; t0: number; dur: number } | null = null;
const edgeZone = () => clamp(innerWidth * EDGE, 56, 144);

/** The side whose neighbour a press at this point opens: -1 the case (or piece) before, 1 the one after, 0 neither. */
function edgeOf(at: Pt | null): number {
  if (!at || !(isCase(view) || view === 'article') || !hasHover() || specHost) return 0;
  if (body.hasAttribute('data-live') || body.hasAttribute('data-full')) return 0;
  const W = innerWidth, zone = edgeZone(), side = at.x < zone ? -1 : at.x >= W - zone ? 1 : 0;
  if (!side || at.y < nav.offsetHeight) return 0;
  if (endScan) return side; // a sheet is passing: the sign holds where it is, and a press goes on to the next
  const el = document.elementFromPoint(at.x, at.y) as HTMLElement | null;
  // (nor over a drawing that walks itself, a stage or a bench: its own ways stand at its edge, and the ball hid them.
  // Braz, 2026-11-27: "a navegação em telas assim são difíceis pq temos o hover do mouse que aparece para ir para next")
  if (!el || !views[view].contains(el) || el.closest('a, button, input, select, textarea, iframe, video[controls], .trigger, [data-open], .stage, .dg [data-do], .b3-host, .tx-host, .af-host, .rg-host, .fa-host, .mn-host')) return 0;
  const plate = el.closest<HTMLElement>('.plate[data-host], .plate[data-series]');
  if (plate) {
    const r = plate.getBoundingClientRect();
    if ((side < 0 ? zone - r.left : r.right - (W - zone)) > r.width / 3) return 0;
  }
  return side;
}
function drawEdge(): void {
  if (edgeK <= 0 || !edgeAt) { edgeEl.style.visibility = 'hidden'; return; }
  const r = edgeR + 4, x = clamp(edgeAt.x, r, innerWidth - r), y = clamp(edgeAt.y, nav.offsetHeight + r, innerHeight - r);
  edgeEl.style.transform = \`translate(\${num(x, 1)}px, \${num(y, 1)}px) scale(\${num(edgeK, 4)})\`;
  edgeEl.style.visibility = 'visible';
}
function stepEdge(now: number): void {
  edgeRaf = 0;
  if (!edgeRun) return;
  const t = clamp((now - edgeRun.t0) / edgeRun.dur, 0, 1);
  edgeK = edgeRun.from + (edgeAim - edgeRun.from) * inOut(t);
  drawEdge();
  if (t < 1) edgeRaf = requestAnimationFrame(stepEdge);
  else edgeRun = null;
}
function syncEdge(): void {
  const side = edgeIn ? edgeOf(edgeAt) : 0;
  edgeSide = side;
  body.toggleAttribute('data-edge', side !== 0);
  if (side) edgeArrow.setAttribute('transform', side < 0 ? 'rotate(180 24 24)' : '');
  const aim = side ? 1 : 0;
  if (aim !== edgeAim) {
    edgeAim = aim;
    if (isReduced()) { cancelAnimationFrame(edgeRaf); edgeRaf = 0; edgeRun = null; edgeK = aim; }
    else {
      edgeRun = { from: edgeK, t0: performance.now(), dur: Math.max(90, EDGE_MS * Math.abs(aim - edgeK)) };
      if (!edgeRaf) edgeRaf = requestAnimationFrame(stepEdge);
    }
  }
  drawEdge();
}
const queueEdge = () => { if (!edgeQ) edgeQ = requestAnimationFrame(() => { edgeQ = 0; syncEdge(); }); };
/** The pointer is gone, into a frame or off the window: the ball draws in where it was last. */
function hideEdge(): void {
  edgeIn = false;
  if (edgeSide || edgeAim) syncEdge();
}

function onTrigger(t: HTMLElement, at?: Pt): void { open(t.dataset.trigger!, t, at); }
function open(id: string, from?: HTMLElement, at?: Pt): void {
  if (id === 'work') go('work');
  else if (caseOf(id)) go(caseOf(id)!, { origin: 'home' });
  // a piece on Work, named by the route: shown there
  else if (id.startsWith('p/') && PIECES.some((x) => x.key === id)) showStudy(id);
  else {
    const sp = specOfName(id);
    if (sp && from) { if (specHost === from) closeSpec(true); else openSpec(sp, from, at); }
  }
}

/** Work, Articles or the home, by name: the sheet opens at its top. A way back (Esc) returns it where it was left. */
function goTo(id: string): void {
  closeLive();
  if (id === 'work' && workKind) { showKind(null); return; }
  const next: View = id === 'work' || id === 'articles' || id === 'contact' ? id : 'home';
  if (next !== view) { if (next === 'work') workTop = 0; else if (next === 'home') homeTop = 0; else pans[next].scrollTop = 0; }
  go(next);
}
/** About, at its top or at one of Experience's rows (a company's mark on the home, Ask). */
function goAbout(row?: string): void {
  closeLive();
  if (view !== 'contact') { pans.contact.scrollTop = 0; go('contact'); }
  const el = row ? contactGrid.querySelector<HTMLElement>(row === 'experience' ? '.ct-xp' : \`.xp[data-ch="\${row}"]\`) : null;
  if (!el) return;
  requestAnimationFrame(() => {
    const pan = pans.contact, pad = parseFloat(getComputedStyle(pan).paddingTop) || 0;
    glideTo(pan, Math.max(0, pan.scrollTop + el.getBoundingClientRect().top - pan.getBoundingClientRect().top - pad));
  });
}
/** A stop of the home, from any sheet. */
function goStop(id: string): void {
  if (id === 'experience' || id === 'contact' || story.chapters.some((c) => c.id === id)) { goAbout(id === 'contact' ? undefined : id); return; }
  closeLive();
  homeAim = id;
  if (view === 'home') { glideTo(homePan, ((chRow[id] ?? 1) - 1) * G.ru); markLoc(); return; }
  go('home');
  homePan.scrollTop = ((chRow[id] ?? 1) - 1) * G.ru;
  markLoc();
}

/** Work: scroll to the first row of a run. */
function jumpWork(sec: WSec): void {
  closeSpec();
  glideTo(workPan, sec === 'cases' ? 0 : (wsecRow[sec] - 1) * G.ru);
}

// A way to a piece, pointed at or reached by the keys: its words are fetched before it is pressed.
for (const ev of ['pointerover', 'focusin'] as const) stage.addEventListener(ev, (e) => { const a = (e.target as HTMLElement).closest?.<HTMLElement>('[data-art]'); if (a) void textOf(a.dataset.art!); });
stage.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const at = { x: e.clientX, y: e.clientY };
  // At a case's edge, under the ball, a press opens the neighbour on that side.
  if (edgeSide && e.detail && getSelection()?.isCollapsed !== false) { const d = edgeOf(at); if (d) { if (view === 'article') stepArticle(d); else stepCase(d); return; } }
  const trig = t.closest<HTMLElement>('.trigger');
  if (trig) { onTrigger(trig, e.detail === 0 ? undefined : at); return; }
  const ko = t.closest<HTMLElement>('[data-open]');
  if (ko) { open(ko.dataset.open!, ko, e.detail === 0 ? undefined : at); return; }
  const sb = t.closest<HTMLElement>('[data-step]');
  if (sb) { const p = POSTERS.find((x) => x.el.dataset.piece === sb.dataset.step); if (p) stepPoster(p); return; }
  // A study or a film: shown, not opened. A press hangs its sheet from where it was pressed, or takes it down.
  const wp = t.closest<HTMLElement>('.w-piece');
  if (wp) { const p = PIECES.find((x) => x.key === wp.dataset.piece); if (p) { if (specHost === wp) closeSpec(true); else openSpec(specOfPiece(p), wp, e.detail === 0 ? undefined : at); } return; }
  // A film's name under it opens the same sheet, hung from the film.
  const po = t.closest<HTMLElement>('[data-piece-open]');
  if (po) {
    const host = itemEls.find((x) => x.dataset.piece === po.dataset.pieceOpen), p = PIECES.find((x) => x.key === po.dataset.pieceOpen);
    if (host && p) { if (specHost === host) closeSpec(true); else openSpec(specOfPiece(p), host, undefined, po); }
    return;
  }
  const jc = t.closest<HTMLElement>('[data-jump-ch]');
  if (jc) { closeSpec(); goAbout(jc.dataset.jumpCh!); return; }
  const jw = t.closest<HTMLElement>('[data-jump-wsec]');
  if (jw) { jumpWork(jw.dataset.jumpWsec as WSec); return; }
  if (specHost) closeSpec();
  if (t.closest('.hr-film')) { pressReel(); return; }
  if (t.closest('[data-cut-open]')) { openCut(); return; }
  const ct = t.closest<HTMLElement>('[data-cut]');
  if (ct) { showCut(Number(ct.dataset.cut)); return; }
  if (t.closest('[data-reel-play]')) { reelWant = !reelPlays(); syncReelState(); syncVideo(); return; }
  const tile = t.closest<HTMLButtonElement>('.tile');
  if (tile) { const i = TILES.findIndex((x) => x.key === tile.dataset.tile); if (i >= 0) openTile(i); return; }
  const to = t.closest<HTMLElement>('[data-tile-open]');
  if (to) { openTile(TILES.findIndex((x) => x.key === to.dataset.tileOpen)); return; }
  const more = t.closest<HTMLElement>('.w-more');
  if (more) { openFigure(more.dataset.tile!, Number(more.dataset.fig)); return; }
  if (t.closest('.close')) { leaveCase(); return; }
  const cg = t.closest<HTMLElement>('[data-case-go]');
  if (cg) { stepCase(Number(cg.dataset.caseGo)); return; }
  if (t.closest('[data-a-top]')) { glideTo(articlesPan, 0); return; }
  if (t.closest('[data-ab-down]')) { const h = $('.ab-h', contactGrid); glideTo(pans.contact, Math.max(0, h.offsetTop - G.ru)); return; }
  // A piece of Articles opens here; with a key held, or the middle button, where the browser opens a link.
  const art = t.closest<HTMLElement>('[data-art]');
  if (art) { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { e.preventDefault(); void openArticle(art.dataset.art!); } return; }
  const ag = t.closest<HTMLElement>('[data-art-go]');
  if (ag) { stepArticle(Number(ag.dataset.artGo)); return; }
  const yt = t.closest<HTMLElement>('[data-yt]');
  if (yt) { playInterview(yt); return; }
  const wk = t.closest<HTMLElement>('[data-wkind]');
  if (wk) { showKind(wk.dataset.wkind || null); return; }
  const g = t.closest<HTMLElement>('[data-go]');
  if (g) { goTo(g.dataset.go!); return; }
  const oc = t.closest<HTMLElement>('[data-open-case]');
  if (oc) { go(oc.dataset.openCase as CaseId, { origin: 'work' }); return; }
  const js = t.closest<HTMLElement>('[data-jump-sec]');
  if (js) { if (isCase(view)) jumpSec(view, Number(js.dataset.jumpSec)); return; }
  const jf = t.closest<HTMLElement>('[data-jump-fig]');
  if (jf) { if (isCase(view)) jumpFig(view, Number(jf.dataset.jumpFig)); return; }
  const stg = t.closest<HTMLElement>('.stage');
  if (stg) {
    if (t.closest('.s-run')) { if (liveStage === stg) stopTool(); else runTool(stg); }
    else if (t.closest('.s-start')) runTool(stg);
    else if (t.closest('.s-full')) { if (liveStage !== stg) runTool(stg); setFull(!body.hasAttribute('data-full')); }
    return;
  }
  if (t.closest('a, button')) return;
  const sheets = t.closest<HTMLElement>('.plate[data-series]');
  if (sheets) { pressSeries(sheets); return; }
});

specEl.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('.sp-x')) { closeSpec(true); return; }
  const run = t.closest<HTMLElement>('[data-run]');
  if (run) { const l = liveOf(run.dataset.run!); if (l) runLive(l); }
});
liveEl.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.lv-x')) closeLive(); });

nav.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  // the search's own: its field and what it answers keep it open; its close lets it go
  if (t.closest('.isle-f, .isle-out')) { if (t.closest('.isle-x')) closeAsk(true); return; }
  closeSpec();
  if (t.closest('.isle-q')) { if (askOpen()) askSheet.open(); else openAsk(); return; }
  closeAsk();
  // a phone's menu: its sign opens and shuts it; a page chosen, the cut slides to its row and the card shuts after it
  if (t.closest('.isle-m')) { setMenu(!nav.hasAttribute('data-menu')); return; }
  const wk = t.closest<HTMLElement>('[data-wkind]');
  if (wk) { showKind(wk.dataset.wkind || null); return; }
  const g = t.closest<HTMLElement>('[data-go]');
  if (g) { const open = nav.hasAttribute('data-menu'); if (open) menuChose = performance.now(); goTo(g.dataset.go!); if (open) window.setTimeout(() => setMenu(false), isReduced() ? 0 : 320); }
});

for (const [id, pan] of Object.entries(pans) as Array<[View, HTMLElement]>) {
  pan.addEventListener('scroll', () => {
    if (view !== id) return;
    if (specHost && Math.abs(pan.scrollTop - specTop) > 4) closeSpec();
    queueMarks();
    queueProbe();
    queueDrift();
    if (isCase(id)) { syncCase(); syncRuns(pan); }
    else markLoc();
    if (id === 'home') homeScroll();
    queueEdge();
  }, { passive: true });
  // A scroll made by hand lets go of the figure that was asked for by number.
  for (const ev of ['wheel', 'touchstart', 'pointerdown'] as const) pan.addEventListener(ev, () => { pinFig = 0; }, { passive: true });
}

/** Glide a sheet by whole rows, and land on a row. Pressed again on the way, it goes on from where it was going. */
function scrollRows(pan: HTMLElement, d: number): void {
  pinFig = 0;
  const g = glides.get(pan), to = (Math.round((g ? g.target() : pan.scrollTop) / G.ru) + d) * G.ru;
  glideTo(pan, to);
}

// ── Read as text ──────────────────────────────────────────────────────────────
// The back's hardware feeds the front (versomachine.ts, down()). A board left with no power when the site is turned
// back (switched off, its lead out, its agent released, too hot to run, a module, a card or a drive out) leaves what
// it feeds to be read the way a model reads a page: one face at one size, in the page's own letters (no capitals the
// style sets), the markup that says what each line is, in red, and in the place of every picture what reaches a
// model of it: its words, its file, its size. No pixels. A comment at its head says which board and why. Back on, it
// is the page again. What each board feeds:
//   Boot the cover · Kernel who (About) · Path Experience · Work all of Work · Cases every case, wherever it hangs ·
//   Reel the reel · Ask Ask · I/O the ways out · Rules (the house rules) and the Maestro (every board conducted): all
//   of it · a case's own board, that case · the studies' board, the studies. The Verso board is the drawing itself.
const FEEDS: Record<string, string> = { boot: 'cover', core: 'about', path: 'experience', work: 'work', cases: 'cases', reel: 'reel', ask: 'ask', io: 'contact', pwr: 'all' };
const BOARDS: Record<string, string> = { boot: 'Boot', core: 'Kernel', path: 'Path', work: 'Work', cases: 'Cases', reel: 'Reel', ask: 'Ask', io: 'I/O', pwr: 'Rules' };
/** What a board feeds; past the chapters a board for every case in the order the back lays them (versoboard.ts,
 *  expItem: Object.keys(cases)), then the studies, then the Maestro. */
const feedOf = (ch: string): string => { const m = /^x(\\d+)$/.exec(ch); if (!m) return FEEDS[ch] ?? ''; const n = +m[1]; return n < CASE_IDS.length ? \`case:\${CASE_IDS[n]}\` : n === CASE_IDS.length ? 'studies' : 'all'; };
const boardOf = (ch: string): string => { const m = /^x(\\d+)$/.exec(ch); if (!m) return BOARDS[ch] ?? ch; const n = +m[1]; return n < CASE_IDS.length ? \`\${cases[CASE_IDS[n]].name}'s board\` : n === CASE_IDS.length ? 'The studies\\' board' : 'Maestro'; };
/** Where a part stands on the front: blocks of the home, a sheet, a picture and the text under it, the bar. */
function regionsOf(part: string): HTMLElement[] {
  const q = (sel: string, root: ParentNode) => [...root.querySelectorAll<HTMLElement>(sel)];
  const withText = (els: HTMLElement[]) => els.flatMap((el) => { const t = el.nextElementSibling; return t instanceof HTMLElement && t.classList.contains('w-text') ? [el, t] : [el]; });
  // (the close goes on from the sentence the home opens with: the cover's)
  if (part === 'cover') return q('.hc-say, .hc-close', homeGrid);
  if (part === 'about') return q('.hc-mast, .hc-lead, .hc-facts, .hc-marks', homeGrid);
  if (part === 'experience') return q('.hc-xp, .ch[data-ch="route"]', homeGrid);
  if (part === 'work') return [views.work];
  if (part === 'reel') return q('.hc-reel', homeGrid);
  if (part === 'ask') return q('.hc-ask, .hc-ans', homeGrid);
  if (part === 'contact') return [...q('.h-end, .hc-mast .hw-links', homeGrid), views.contact, ...q(':scope > .name', nav)];
  // the studies: Work's, and the experiments the home shows
  if (part === 'studies') return [...withText(q('.w-piece[data-piece^="s/"]', workGrid)), ...q('.hc-stu, .hc-play', homeGrid)];
  if (part === 'cases') return [...q('.hc-work, .hc-hero', homeGrid), ...CASE_IDS.flatMap((id) => regionsOf(\`case:\${id}\`))];
  if (part.startsWith('case:')) {
    const id = part.slice(5);
    return [views[id], ...withText(q(\`.tile[data-tile="\${id}"]\`, workGrid)), ...q('.hp-it', homeGrid).filter((li) => li.querySelector(\`[data-tile-open="\${id}"]\`))].filter(Boolean);
  }
  // Articles, the piece open and the bar: only the whole goes to them (the Rules, the Maestro: every part of every page,
  // Braz, 2026-11-29: "tudo virar AI view quando extintor é acionado")
  if (part === 'articles') return [views.articles, views.article];
  if (part === 'bar') return [nav];
  if (part === 'all') return ['cover', 'about', 'experience', 'reel', 'ask', 'contact', 'work', 'cases', 'studies', 'articles', 'bar'].flatMap(regionsOf);
  return [];
}
/** What reaches a model of a picture: its words and its file's, never a pixel of it. */
const rdTok = (t: string) => Math.max(1, Math.round(t.length / 4));
/** A picture's place, its lines: the first says what it is and stays (in the shorter form \`short\` where even it alone
 *  is more than the place holds); a list's lines (from, to) give way from its end where the place is short, then the
 *  lesser ones (fitRd). */
const rdLines = (lines: string[], list: [number, number] = [0, 0], short = '') => \`<span class="rd" aria-hidden="true">\${lines.map((l, i) => \`<span class="rd-l\${l.startsWith('≈') ? ' rd-n' : i >= list[0] && i < list[1] ? ' rd-x' : i ? ' rd-s' : ''}">\${!i && short ? \`<span class="rd-f">\${l}</span><span class="rd-sh">\${short}</span>\` : l}</span>\`).join('')}</span>\`;
/** The shortest a picture's first line says it: the sign of a picture and its file's name, or the tag it is. */
const rdShort = (src: string, tag = '') => (src ? \`<b>![](</b>\${esc(src.split('/').pop() ?? '')}<b>)</b>\` : \`<b>&lt;\${tag}&gt;</b>\`);
function rdOf(m: Media): string[] {
  if (m.kind === 'diagram') return [\`<b>&lt;canvas</b> aria-label="\${esc(m.caption)}"<b>&gt;</b>\`, 'a drawing that runs: no words in it to read', \`≈&nbsp;\${rdTok(m.caption)}&nbsp;tokens · 0&nbsp;pixels\`];
  if (m.kind === 'run') return [...(m.items ?? []).map((x) => \`<b>![</b>\${esc(x.caption)}<b>](</b>\${esc(x.src)}<b>)</b>\`), \`≈&nbsp;\${rdTok((m.items ?? []).map((x) => x.caption + x.src).join(''))}&nbsp;tokens · 0&nbsp;pixels\`];
  if (m.kind !== 'image' && m.kind !== 'video') return [];
  const f = factOf(m.src) ?? (m.poster ? factOf(m.poster) : undefined), more = m.frames?.length ? m.frames.length - 1 : 0;
  const tag = m.kind === 'video' ? 'video' : 'img', size = f ? \`\${f.ow ?? f.w} × \${f.oh ?? f.h}\` : '', dur = m.kind === 'video' && f?.dur ? \` · \${f.dur} s\` : '';
  return [\`<b>![</b>\${esc(m.caption)}<b>](</b>\${esc(m.src)}<b>)</b>\`, \`<b>&lt;\${tag}&gt;</b> \${size}\${dur}\${more ? \` · and \${more} more\` : ''}\`, ...(m.note ? [esc(m.note)] : []), \`≈&nbsp;\${rdTok(m.caption + m.src + (m.note ?? ''))}&nbsp;tokens · 0&nbsp;pixels\`];
}
/** The picture a place on the page stands for: a figure of a case, a tile, a piece, one more figure, a pick. */
function mediaOfHost(host: HTMLElement): Media | undefined {
  const fig = host.closest<HTMLElement>('.fig'), v = host.closest<HTMLElement>('.view')?.dataset.view;
  if (fig && v && isCase(v)) { const m = MODELS[v].figs[Number(fig.dataset.fig) - 1]?.m; return m && m.kind !== 'words' && m.kind !== 'quote' ? m : undefined; }
  const tile = host.closest<HTMLElement>('.tile'), piece = host.closest<HTMLElement>('.w-piece'), more = host.closest<HTMLElement>('.w-more'), pick = host.closest<HTMLElement>('.hp-it');
  if (tile) return tileByKey.get(tile.dataset.tile!)?.cover;
  if (piece) { const p = PIECES.find((x) => x.key === piece.dataset.piece); return p && (p.about ? { ...p.media, note: \`“\${p.about.text}” \${p.about.by}\` } : p.media); }
  if (more) { const t = tileByKey.get(more.dataset.tile!); return t ? MODELS[t.of].figs[Number(more.dataset.fig) - 1]?.m : undefined; }
  if (pick) return PICKS[Number(pick.dataset.pick)]?.cover;
  return undefined;
}
/** Where a tile of a case goes, as the address bar says it (syncURL). */
const hrefOf = (t: Tile) => \`?s=\${t.of}\${MODELS[t.of].multi && t.sec > 0 ? \`&sec=\${sectionOf(t).id}\` : ''}\`;
/** A picture's lines; a tile's or a pick's picture opens its case, so its first line is a linked picture. */
function linesOf(host: HTMLElement): string[] {
  const m = mediaOfHost(host), lines = m ? rdOf(m) : [];
  const tile = host.closest<HTMLElement>('.tile'), pick = host.closest<HTMLElement>('.hp-it');
  const t = tile ? tileByKey.get(tile.dataset.tile!) : pick ? PICKS[Number(pick.dataset.pick)] : undefined;
  if (t && lines.length) lines[0] = \`<b>[</b>\${lines[0]}<b>](</b>\${esc(hrefOf(t))}<b>)</b>\`;
  return lines;
}
/** A picture the page draws for itself, with no figure of a case behind it (the portrait, a piece's cover and its
 *  pictures, an experiment, the interview once it plays): what reaches a model of it, read from what is in its place. */
function rdOfEl(host: HTMLElement): string[] {
  const tok = (t: string) => \`≈&nbsp;\${rdTok(t)}&nbsp;tokens · 0&nbsp;pixels\`;
  const fr = host.querySelector<HTMLIFrameElement>('iframe');
  if (fr) return [\`<b>&lt;iframe</b> src="\${esc(fr.src)}" title="\${esc(fr.title)}"<b>&gt;</b>\`, 'a film that plays from elsewhere: nothing to read in it', tok(fr.title)];
  const v = host.querySelector<HTMLVideoElement>('video'), im = host.querySelector<HTMLImageElement>('img');
  if (v || im) {
    const src = (v ?? im)!.getAttribute('src') ?? '', f = factOf(src);
    const alt = (v ? v.getAttribute('aria-label') : im!.getAttribute('alt')) || host.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || '';
    const w = f ? f.ow ?? f.w : v ? v.videoWidth : im!.naturalWidth, h = f ? f.oh ?? f.h : v ? v.videoHeight : im!.naturalHeight;
    return [\`<b>![</b>\${esc(alt)}<b>](</b>\${esc(src)}<b>)</b>\`, \`<b>&lt;\${v ? 'video' : 'img'}&gt;</b>\${w && h ? \` \${w} × \${h}\` : ''}\${v && f?.dur ? \` · \${f.dur} s\` : ''}\`, tok(alt + src)];
  }
  const d = host.querySelector('svg') ?? host.querySelector('canvas');
  if (!d) return [];
  const label = d.getAttribute('aria-label') ?? '', tag = d.tagName.toLowerCase();
  return label ? [\`<b>&lt;\${tag}</b> role="img" aria-label="\${esc(label)}"<b>&gt;</b>\`, 'drawn by rule: no words in it to read', tok(label)]
    : [\`<b>&lt;\${tag}</b> aria-hidden="true"<b>&gt;</b>\`, 'drawn by rule, and hidden from what reads the page', '≈&nbsp;0&nbsp;tokens · 0&nbsp;pixels'];
}
function rdFor(host: HTMLElement): string {
  if (host.classList.contains('hr-film')) return rdLines([\`<b>&lt;video</b> src="\${esc(story.reel.src)}" muted loop<b>&gt;</b>\`, ...CUTS.map((c) => \`\${timecode(c.at)}  \${esc(cutName(c))} · \${esc(c.m.caption)}\`), \`<b>&lt;/video&gt;</b>\`, \`≈&nbsp;\${rdTok(CUTS.map((c) => cutName(c) + c.m.caption).join(''))}&nbsp;tokens · 0&nbsp;pixels\`], [1, 1 + CUTS.length], rdShort(story.reel.src));
  if (host.classList.contains('s-body')) {
    const t = toolOf(host.closest<HTMLElement>('.stage')?.dataset.tool);
    return t ? rdLines([\`<b>&lt;iframe</b> src="\${esc(t.url)}" title="\${esc(t.name)}"<b>&gt;</b>\`, esc(t.line), 'a site that runs here: nothing to read in it until it runs']) : '';
  }
  // a figure of a case, a tile, a piece, a pick: its Media; anything else, what is in its place
  if (host.closest('.fig, .tile, .w-piece, .w-more, .hp-it')) {
    const m = mediaOfHost(host), lines = linesOf(host), run = m?.kind === 'run';
    return lines.length ? rdLines(lines, run ? [0, (m.items ?? []).length] : [0, 0], m?.kind === 'diagram' ? rdShort('', 'canvas') : rdShort((run ? m.items?.[0]?.src : m?.src) ?? '', 'img')) : '';
  }
  const own = rdOfEl(host), pic = host.querySelector('img, video');
  return own.length ? rdLines(own, [0, 0], rdShort(pic?.getAttribute('src') ?? '', host.querySelector('iframe') ? 'iframe' : host.querySelector('svg') ? 'svg' : 'canvas')) : '';
}
/** Where a region says why it is read as text: the head of a case, of Work, of a block of the home; a picture and
 *  its text on Work, or a pick, in the place of the picture. */
const rdHead = (el: HTMLElement) => (el.matches('.hc-ask') ? el.querySelector<HTMLElement>('.ak-top') : el.querySelector<HTMLElement>('.k-t, .w-head .c-title, .a-head .c-title, .ah-in, .ct-head .c-title, .hy-in, .hm-in, .xp-in, .he-go, .hp-line, .cht-in'));
let readNow = new Map<HTMLElement, string>();
/** In the place of each picture of a region, what reaches a model of it (kept once made: shown only while read). */
/** A sign of the bar in words: the first word of its label (Home, Search, Close); a sign beside its own word, none. */
const signOf = (s: Element): string => {
  const it = s.closest<HTMLElement>('.isle-it, .be');
  if (!it || it.querySelector('.l')) return '';
  const twin = it.closest('.isle-on') ? isleGo.children[[...it.parentElement!.children].indexOf(it)] : it;
  return (twin?.getAttribute('aria-label') ?? '').split(/[\\s:]/)[0];
};
/** What stands in a picture's place: a picture, a film, a drawing (the hosts the page reads in place). */
const RD_HOSTS = '.plate, .t-img, .hr-film, .s-body, .ct-ph, .at-pic, .ap-pic, .hh-film';
function fillRead(el: HTMLElement): void {
  const all = (sel: string) => [...(el.matches(sel) ? [el] : []), ...el.querySelectorAll<HTMLElement>(sel)];
  // a pick of the home: its picture's line after its name, as a list has it, in the longest of its forms the room
  // after the name holds (fitPick: the linked picture, its file, the file's name, the sign of a picture); its
  // picture's place, where the pick opens, the same as any other
  for (const it of all('.hp-it')) {
    const t = it.querySelector<HTMLElement>('.hp-t'), line = t && !t.querySelector('.rd-in') ? linesOf(it)[0] : '';
    if (!line) continue;
    const m = mediaOfHost(it), src = (m?.kind === 'run' ? m.items?.[0]?.src : m?.src) ?? '';
    const forms = [line, \`<b>![](</b>\${esc(src)}<b>)</b>\`, \`<b>![](</b>\${esc(src.split('/').pop() ?? '')}<b>)</b>\`, '<b>![]</b>'];
    t!.insertAdjacentHTML('beforeend', \`<span class="rd-in" aria-hidden="true">\${forms.map((f, k) => \`<span class="rd-v"\${k ? '' : ' data-on'}> \${f}</span>\`).join('')}</span>\`);
  }
  for (const h of all(RD_HOSTS)) if (!h.querySelector(':scope > .rd')) { const html = rdFor(h); if (html) { h.insertAdjacentHTML('beforeend', html); h.setAttribute('data-rd', ''); } }
  // signs read as the words they stand for, the drawing gone: the bar's, by their labels (its words where it folds to
  // signs, on a phone, stay words); an arrow's, the arrow
  for (const s of all('svg.ic, svg.ball')) {
    if (s.nextElementSibling?.classList.contains('rd-w')) continue;
    const w = s.classList.contains('ball') ? (s.querySelector('path')?.hasAttribute('transform') ? '←' : '→') : signOf(s);
    if (w) s.insertAdjacentHTML('afterend', \`<span class="rd-w" aria-hidden="true">\${esc(w)}</span>\`);
  }
  // (Backend's word as wide as it is, where the dock gives it a sign's square: styles.css)
  if (el === nav) nav.style.setProperty('--be-n', String(beSw.querySelector('.l')?.textContent?.trim().length ?? 7));
  // a piece on Articles is a link round its cover and its words: its marks round its words, where they are read (the
  // cover is hidden from what reads the page), not at the corners of the tile
  for (const a of all('a.at-a')) {
    const w = a.querySelector<HTMLElement>('.at-w'), t = a.querySelector<HTMLElement>('.at-t');
    if (!w || !t || t.querySelector(':scope > .rd-w')) continue;
    t.insertAdjacentHTML('afterbegin', '<span class="rd-w" aria-hidden="true"><b>[</b></span>');
    w.insertAdjacentHTML('beforeend', \`<span class="rd-w" aria-hidden="true"><b>](</b>\${esc(a.getAttribute('href') ?? '')}<b>)</b></span>\`);
  }
  // two marks as one picture (a case done with a partner, Uber Rebrand with Wolff Olins): their names and their files
  for (const p of all('.k-ms')) {
    const c = cases[p.closest<HTMLElement>('.view')?.dataset.view as CaseId];
    if (p.querySelector(':scope > .rd-w') || !c?.mark || !c.partner) continue;
    const img = (name: string, mark: string) => \`<b>![</b>\${esc(name)}<b>](</b>media/marks/\${mark}.svg<b>)</b>\`;
    p.insertAdjacentHTML('beforeend', \`<span class="rd-w" aria-hidden="true">\${img(c.company ?? c.name, c.mark)} × \${img(c.partner.name, c.partner.mark)}</span>\`);
  }
}
/** Every line of a picture's place inside it, at the one size (Braz, 2026-11-29: no text cut): where the place is
 *  short, a list's lines give way from its end and a line says how many more, then the count of tokens and the lesser
 *  lines; what it is, its first line, and why it is read, its comment, stay. */
function fitRd(rd: HTMLElement): void {
  rd.querySelector(':scope > .rd-more')?.remove();
  rd.removeAttribute('data-tight'); rd.removeAttribute('data-short');
  const ls = [...rd.querySelectorAll<HTMLElement>(':scope > .rd-l')];
  ls.forEach((l) => l.classList.remove('rd-off'));
  const over = () => rd.scrollHeight > rd.clientHeight + 1;
  if (!rd.clientHeight) return;
  // a place too narrow for a word of its first line (that line broken inside a word): its first line the shortest
  const first = ls[0];
  if (first?.querySelector('.rd-sh')) {
    first.style.overflowWrap = 'normal';
    if (first.scrollWidth > first.clientWidth + 1) rd.setAttribute('data-short', '');
    first.style.overflowWrap = '';
  }
  if (!over()) return;
  const list = ls.filter((l) => l.classList.contains('rd-x'));
  if (list.length > 1) {
    const more = document.createElement('span');
    more.className = 'rd-l rd-s rd-more';
    list.at(-1)!.after(more);
    for (let k = list.length - 1; k >= 1 && over(); k--) { list[k].classList.add('rd-off'); more.textContent = \`and \${list.length - k} more\`; }
    if (!more.textContent) more.remove();
  }
  for (const sel of ['.rd-n', '.rd-s', '.rd-c']) for (const l of [...rd.querySelectorAll<HTMLElement>(\`:scope > \${sel}\`)].reverse()) { if (!over()) return; l.classList.add('rd-off'); }
  // a place smaller still (a thumbnail): its hairline closer to the words, then the first line in its shortest form
  if (over()) rd.setAttribute('data-tight', '');
  if (over()) rd.setAttribute('data-short', '');
}
/** A pick's picture's line, the longest of its forms the room after its name holds. */
function fitPick(t: HTMLElement): void {
  const vs = [...t.querySelectorAll<HTMLElement>(':scope > .rd-in > .rd-v')];
  for (const [k, v] of vs.entries()) {
    vs.forEach((x) => x.toggleAttribute('data-on', x === v));
    if (k === vs.length - 1 || t.scrollWidth <= t.clientWidth + 1) return;
  }
}
/** Fitted where they are read, and again whenever their places change size. */
let rdSized: ResizeObserver | null = null;
function fitRead(): void {
  rdSized ??= new ResizeObserver((es) => { for (const e of es) { const t = e.target as HTMLElement; if (t.closest('[data-read]')) { if (t.classList.contains('rd')) fitRd(t); else fitPick(t); } } });
  for (const el of readNow.keys()) {
    el.querySelectorAll<HTMLElement>('.rd').forEach((rd) => { rdSized!.observe(rd); fitRd(rd); });
    el.querySelectorAll<HTMLElement>('.hp-t').forEach((t) => { if (t.querySelector(':scope > .rd-in')) { rdSized!.observe(t); fitPick(t); } });
  }
}
/** What the page builds again while it is read (a piece opened, the interview played, a cover come alive): read as
 *  well, and said again where what said it went with what was built over (sayRead). What changes inside a place
 *  already read (a drawing that runs) is not looked at. */
let rdRaf = 0, rdSay = false;
const rdWatch = new MutationObserver((ms) => {
  if (!readNow.size) return;
  let fill = false;
  for (const m of ms) {
    const t = m.target as Element;
    if (!(t instanceof Element) || !t.closest('[data-read]') || t.closest(\`.rd, .rd-in, [data-rd]:has(> .rd)\`)) continue;
    for (const n of m.addedNodes) if (n instanceof Element && !n.matches('.rd, .rd-in, .rd-w, .rd-why, .rd-c, .rd-more') && (n.matches(\`\${RD_HOSTS}, img, video, iframe, canvas, svg, .hp-it, .k-ms\`) || n.querySelector(\`\${RD_HOSTS}, img, video, iframe, canvas, svg\`))) fill = true;
    for (const n of m.removedNodes) if (n instanceof Element && !n.matches('.rd-why, .rd-c') && n.querySelector('.rd-why, .rd-c')) rdSay = fill = true;
  }
  if (fill && !rdRaf) rdRaf = requestAnimationFrame(() => {
    rdRaf = 0;
    for (const el of readNow.keys()) fillRead(el);
    if (rdSay) { rdSay = false; sayRead(readNow); }
    fitRead();
  });
});
/** How much a region is to a model, about four letters a token: its words and its pictures' (never the comments or
 *  the counts). */
function tokensOf(el: HTMLElement): number {
  let n = 0;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) if (!t.parentElement?.closest('.rd-why, .rd-c, .rd-n, svg, .rd-v + .rd-v')) n += (t.textContent ?? '').trim().length;
  return Math.max(1, Math.round(n / 4));
}
/** An HTML comment that never breaks inside its marks, nor leaves one alone on a line. */
const rdCmt = (t: string) => \`<span class="rd-nw">&lt;!--</span>&nbsp;\${t}&nbsp;<span class="rd-nw">--&gt;</span>\`;
/** Which board leaves a region down and why, said once on each page where it shows: at the head of the first of its
 *  regions there, counting all of them; a region with no head before it on its page says it in the place of each of
 *  its pictures. One inside another region down for the same reason is that region's. */
function sayRead(next: Map<HTMLElement, string>): void {
  app.querySelectorAll('.rd-why, .rd-c').forEach((x) => x.remove());
  const els = [...next.keys()].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const open = new Map<string, { head: HTMLElement; why: string; n: number }>(), heads: Array<{ head: HTMLElement; why: string; n: number }> = [];
  for (const el of els) {
    const why = next.get(el)!, outer = els.find((o) => o !== el && o.contains(el));
    if (outer && next.get(outer) === why) continue;
    const key = \`\${el.closest<HTMLElement>('.view')?.dataset.view ?? ''} \${why}\`;
    const head = rdHead(el), n = outer ? 0 : tokensOf(el);
    const g = open.get(key);
    if (g) { g.n += n; continue; }
    if (head) { const h = { head, why, n }; open.set(key, h); heads.push(h); continue; }
    // (a pick says it under its name: its picture's place, when it opens, needs not say it again)
    for (const rd of el.querySelectorAll<HTMLElement>(':scope .t-img > .rd, :scope .hr-film > .rd, :scope .plate > .rd, :scope .hp-t')) if (rd.matches('.hp-t') || !rd.closest('.hp-it')) rd.insertAdjacentHTML('beforeend', \`<span class="rd-l rd-c">\${rdCmt(esc(why))}</span>\`);
  }
  for (const g of heads) {
    const html = \`<span class="rd-why" aria-hidden="true">\${rdCmt(\`\${esc(g.why)}. Read as text: ≈&nbsp;\${g.n.toLocaleString('en')}&nbsp;token\${g.n === 1 ? '' : 's'}\`)}</span>\`;
    // a sheet's title on a phone stands on a row too short for the comment over it (Work, Articles, About): the comment a
    // row of its own over the sheet, the sheet a row down (styles.css, .rd-top)
    const pan = isCompact() && g.head.matches('.c-title') ? g.head.closest<HTMLElement>('.pan') : null;
    if (pan) pan.insertAdjacentHTML('afterbegin', html.replace('class="rd-why"', 'class="rd-why rd-top"'));
    else g.head.insertAdjacentHTML('afterbegin', html);
  }
}
/** Read as text what the back has left down; the rest as the page. The regions that changed. */
function applyRead(down: Array<{ ch: string; why: string }>): HTMLElement[] {
  // (a picture still keeping its words after Reset system gives them up: the page is read again from here)
  app.querySelectorAll('[data-rd-hold]').forEach((h) => h.removeAttribute('data-rd-hold'));
  const next = new Map<HTMLElement, string>();
  for (const d of down) {
    const part = feedOf(d.ch);
    if (!part) continue;
    for (const el of regionsOf(part)) if (el && !next.has(el)) next.set(el, \`\${boardOf(d.ch)}: \${d.why}\`);
  }
  const changed: HTMLElement[] = [];
  for (const [el] of readNow) if (!next.has(el)) { el.removeAttribute('data-read'); changed.push(el); }
  for (const [el, why] of next) { if (readNow.get(el) === why) continue; el.setAttribute('data-read', ''); fillRead(el); changed.push(el); }
  readNow = next;
  if (changed.length) { sayRead(next); relayout(); syncVideo(); fitRead(); }
  if (next.size) rdWatch.observe(app, { childList: true, subtree: true }); else rdWatch.disconnect();
  return changed;
}
// (for the probes: boards left down by hand, as the back would leave them; [] gives the page back)
if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) Object.assign(window, { __read: (chs: string[], why = 'switched off') => applyRead(chs.map((ch) => ({ ch, why }))).length, __reset: () => resetRead() });
/** Reset system, on the front (Braz, 2026-11-29: "tem que ser mais sexy quando aperto o botão Reset system, tem que ter
 *  um glitch e um load mais interessante"): the picture's signal fails a moment, as on the way to the back (its rows
 *  torn sideways and shaken, small pixels flashing, never large ones); then the page comes back from text: its type at
 *  once under the red line, then each picture in the window in the order it is read, its words run off its place by
 *  a red line of its own, as the back's boards light one after another. About a second and a half, nothing waiting on
 *  it; with less motion asked for, at once. */
let resetRun = 0;
async function resetRead(): Promise<void> {
  const run = ++resetRun;
  if (isReduced() || !readNow.size) { applyRead([]); return; }
  const f = fade, shake = () => (Math.random() < 0.4 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2));
  // [tears, how far its rows are pushed, in small pixels]
  for (const [nt, tear, px] of [[3, 1, 0], [0, 2, 1], [2, 1, 1], [0, 0, 1], [1, 1, 0]] as const) {
    if (run !== resetRun) break;
    pictureAt(true, nt ? tears(nt) : '', shake(), tear, !!px);
    if (f && px) { const p = f.lo + Math.random() * (f.hi - f.lo) * 0.9; burnAt(f, p, p + 0.04); }
    await frame(); await hold(26);
  }
  pictureAt(false); burnAt(null);
  if (run !== resetRun) return;
  // the type at once, and the red line down the window, slower than a page read again; each picture in the window (not
  // the smallest, a capital's) keeps its words until the line reaches it, and they leave it under the line, as it
  // passes, one picture after another down the window
  const changed = applyRead([]);
  const S = slow(), top = body.hasAttribute('data-top') ? 0 : nav.offsetHeight, bottom = innerHeight, H = Math.max(1, bottom - top);
  const D = Math.max(700, Math.min(1400, H * 1.4)) * S;
  if (changed.length) runLine(top, bottom, 0, innerWidth, D);
  const seen = (h: HTMLElement) => { const r = h.getBoundingClientRect(); return r.width >= 48 && r.height >= 48 && r.bottom > top && r.top < bottom && r.right > 0 && r.left < innerWidth && !!h.querySelector(':scope > .rd') && getComputedStyle(h).visibility !== 'hidden'; };
  const held = [...app.querySelectorAll<HTMLElement>('[data-rd]')].filter(seen);
  for (const h of held) {
    const rd = h.querySelector<HTMLElement>(':scope > .rd')!, r = h.getBoundingClientRect();
    h.setAttribute('data-rd-hold', '');
    // its words cut away from the top at the line's own pace, from the moment the line reaches it (already past its
    // top, as far on as the line is); what of it is under the window's foot, at once when the line gets there
    const seenH = Math.max(1, Math.min(r.bottom, bottom) - r.top), run1 = (seenH / H) * D, tail = r.bottom > bottom ? 60 * S : 0;
    const a = rd.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: \`inset(\${((seenH / r.height) * 100).toFixed(2)}% 0 0 0)\`, offset: run1 / (run1 + tail) }, { clipPath: 'inset(100% 0 0 0)' }],
      { duration: run1 + tail, delay: ((r.top - top) / H) * D, easing: 'linear', fill: 'both' });
    const done = () => { if (run === resetRun || !h.hasAttribute('data-rd-hold')) h.removeAttribute('data-rd-hold'); a.cancel(); };
    void a.finished.then(done, done);
  }
}
/** The red line runs down what has just changed, where the window shows it: it is being read again. */
function scanRead(els: HTMLElement[]): void {
  if (isReduced() || !els.length) return;
  const rs = els.filter((el) => el.closest('.view.on') || el.closest('.nav')).map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.bottom > nav.offsetHeight && r.top < innerHeight);
  if (!rs.length) return;
  const top = Math.max(nav.offsetHeight, Math.min(...rs.map((r) => r.top))), bottom = Math.min(innerHeight, Math.max(...rs.map((r) => r.bottom)));
  runLine(top, bottom, Math.max(0, Math.min(...rs.map((r) => r.left))), Math.min(innerWidth, Math.max(...rs.map((r) => r.right))), Math.max(420, Math.min(1100, (bottom - top) * 1.1)));
}

// ── Verso ─────────────────────────────────────────────────────────────────────
// The back of the site (verso.ts, loaded the first time it is asked for). The bar's red button, a latching push
// button, turns it over: pressed, it stays down and the back opens from it; pressed again (or the back's own BACK,
// or Esc), it comes up and the site is turned back. v turns it over. A part pressed on the back is done once it is turned back.
let versoOn: import('./verso').Verso | null = null, versoBusy = false;
/** What of the site the back covers: all of it but the bar, which stays and works (a word in it turns the site back
 *  first, then goes). */
const behind = () => [...app.children].filter((c) => c !== nav) as HTMLElement[];
/** While the back is turned the site under it sleeps: once the back covers it, nothing of it is styled, laid out,
 *  painted or played (its films paused where they were); woken, it is as it was. */
let asleep: HTMLVideoElement[] = [], sleepT = 0;
const sleep = () => {
  asleep = [...app.querySelectorAll('video')].filter((v) => !v.paused);
  for (const v of asleep) v.pause();
  body.setAttribute('data-asleep', '');
};
const wake = () => {
  body.removeAttribute('data-asleep');
  for (const v of asleep) void v.play().catch(() => {});
  asleep = [];
};
/** The site is a picture the hardware makes. Pressed, its signal fails: for a moment its rows tear sideways and the
 *  picture shakes, then it drops to small pixels and they go out, from the button outward and in bands of rows, a few
 *  flashing as they die, and the hardware stands behind it. Back, the other way. It is the page itself that goes out
 *  (masked, never a copy of it). The mask is painted by a worklet from one rule (goesAt), so nothing is loaded while it
 *  runs; where there are no worklets, the same rule is drawn into masks beforehand, as the button is approached. */
const PX = 3, FRAMES = 14;
/** When the pixel at block (x, y) goes out (about −0.1 to 1): mostly its distance from where it was pressed (ox, oy),
 *  a little noise, and the bands of rows it lies in. Self-contained: the worklet carries its source. */
function goesAt(x: number, y: number, ox: number, oy: number, far: number): number {
  const h = (a: number, b: number) => { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + 1013904223) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
  return 0.62 * Math.min(1, Math.hypot(x - ox, (y - oy) * 1.4) / far) + 0.3 * h(x, y) + 0.1 * (h(-7, y >> 1) - 0.5) + 0.12 * (h(-3, Math.floor(y / 9)) - 0.5);
}
const PAINT = \`const goesAt = (\${goesAt.toString()});
let seen = '', t = new Float32Array(0);
registerPaint('vs-picture', class {
  static get inputProperties() { return ['--vs-p', '--vs-ox', '--vs-oy']; }
  paint(g, size, props) {
    const p = parseFloat(String(props.get('--vs-p'))), ox = parseFloat(String(props.get('--vs-ox'))), oy = parseFloat(String(props.get('--vs-oy')));
    const q = \${PX}, cols = Math.ceil(size.width / q), rows = Math.ceil(size.height / q), key = cols + ' ' + rows + ' ' + ox + ' ' + oy;
    if (key !== seen) {
      const far = Math.hypot(Math.max(ox, cols - ox), 1.4 * Math.max(oy, rows - oy));
      t = new Float32Array(cols * rows); seen = key;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) t[y * cols + x] = goesAt(x, y, ox, oy, far);
    }
    g.fillStyle = '#000';
    for (let y = 0; y < rows; y++) { const r = y * cols; let x = 0; while (x < cols) { while (x < cols && t[r + x] < p) x++; const x0 = x; while (x < cols && t[r + x] >= p) x++; if (x > x0) g.fillRect(x0 * q, y * q, (x - x0) * q, q + 0.5); } }
  }
});\`;
const paintable = typeof CSS !== 'undefined' && 'paintWorklet' in CSS;
let painter: Promise<boolean> | null = null;
interface Fade { key: string; t: Float32Array; cols: number; rows: number; ox: number; oy: number; lo: number; hi: number; order: Uint32Array; at: Uint32Array; urls: string[] }
const BUCKETS = 512;
let fade: Fade | null = null, fading: Promise<Fade> | null = null;
const prepareFade = (): Promise<Fade> => {
  const w = innerWidth, h = innerHeight, b = beSw.getBoundingClientRect();
  const ox = Math.floor((b.left + b.width / 2) / PX), oy = Math.floor((b.top + b.height / 2) / PX), key = \`\${w}x\${h}@\${ox},\${oy}\`;
  if (fade?.key === key) return Promise.resolve(fade);
  if (fading) return fading;
  fading = (async () => {
    if (paintable && !painter) {
      // the moment and the button's place belong to the page alone: not inherited, so that changing them each frame
      // restyles nothing under it
      for (const name of ['--vs-p', '--vs-ox', '--vs-oy']) { try { CSS.registerProperty({ name, syntax: '<number>', inherits: false, initialValue: '0' }); } catch { /* registered */ } }
      painter = (CSS as unknown as { paintWorklet: { addModule(u: string): Promise<void> } }).paintWorklet.addModule(URL.createObjectURL(new Blob([PAINT], { type: 'text/javascript' }))).then(() => true, () => false);
    }
    const ok = paintable && (await painter);
    if (fade) for (const u of fade.urls) URL.revokeObjectURL(u);
    const cols = Math.ceil(w / PX), rows = Math.ceil(h / PX), far = Math.hypot(Math.max(ox, cols - ox), 1.4 * Math.max(oy, rows - oy));
    const t = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) t[y * cols + x] = goesAt(x, y, ox, oy, far);
    // the first and the last pixels to go (all but a few in two hundred between them): the way runs from one to the other
    const some = Float32Array.from({ length: Math.ceil(t.length / 7) }, (_, i) => t[i * 7]).sort();
    const lo = some[Math.floor(some.length * 0.005)], hi = some[Math.floor(some.length * 0.995)];
    const bucket = (v: number) => Math.min(BUCKETS - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * BUCKETS)));
    const at = new Uint32Array(BUCKETS + 1), order = new Uint32Array(t.length);
    for (let i = 0; i < t.length; i++) at[bucket(t[i]) + 1]++;
    for (let k = 0; k < BUCKETS; k++) at[k + 1] += at[k];
    const fill = at.slice(0, BUCKETS);
    for (let i = 0; i < t.length; i++) order[fill[bucket(t[i])]++] = i;
    const urls: string[] = [];
    if (!ok) {
      // no worklet here: the same rule drawn into masks, one for each of a few moments
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d')!;
      for (let k = 1; k < FRAMES; k++) {
        const p = lo + ((hi - lo) * k) / FRAMES;
        g.clearRect(0, 0, w, h); g.fillStyle = '#000';
        for (let y = 0; y < rows; y++) { let x = 0; while (x < cols) { while (x < cols && t[y * cols + x] < p) x++; const x0 = x; while (x < cols && t[y * cols + x] >= p) x++; if (x > x0) g.fillRect(x0 * PX, y * PX, (x - x0) * PX, PX); } }
        const blob = await new Promise<Blob | null>((res) => cv.toBlob(res));
        urls.push(blob ? URL.createObjectURL(blob) : '');
        await new Promise((res) => setTimeout(res, 0)); // the page keeps its frames between two masks
      }
      await Promise.all(urls.map((u) => { const im = new Image(); im.src = u; return im.decode().catch(() => undefined); }));
    }
    fade = { key, t, cols, rows, ox, oy, lo, hi, order, at, urls };
    fading = null;
    warm(fade);
    return fade;
  })();
  return fading;
};
/** The mask that leaves lit what has not gone out at p. */
const litAt = (f: Fade, p: number) => {
  if (p <= f.lo - 0.01) return '';
  if (!f.urls.length) { app.style.setProperty('--vs-p', p.toFixed(4)); app.style.setProperty('--vs-ox', String(f.ox)); app.style.setProperty('--vs-oy', String(f.oy)); return 'paint(vs-picture)'; }
  const k = Math.min(FRAMES - 2, Math.max(0, Math.round(((p - f.lo) / (f.hi - f.lo)) * FRAMES) - 1));
  return \`url(\${f.urls[k]})\`;
};
/** The picture's own failures, as filters on the page: its rows torn sideways (each band of rows displaced, the
 *  hardware seen where a row has left), and the picture coarsened to the pixels it goes out in (each block the mean of what it covers, as a screen of
 *  fewer pixels would show it). */
const fx = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
fx.setAttribute('aria-hidden', 'true'); fx.setAttribute('width', '0'); fx.setAttribute('height', '0');
fx.style.position = 'absolute';
// (the tear's bands come from noise running down the page only, cut into steps: most rows stay, a few are pushed)
fx.innerHTML = \`<filter id="vs-tear" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0 0.03" numOctaves="2" seed="1"/><feComponentTransfer result="m"><feFuncR type="discrete" tableValues="0.5 0.5 0.2 0.32 0.62 0.5 0.5 0.5 0.5 0.5 0.5 0.4 0.7 0.84 0.5 0.5"/><feFuncG type="linear" slope="0" intercept="0.5"/></feComponentTransfer><feDisplacementMap in="SourceGraphic" in2="m" scale="80" xChannelSelector="R" yChannelSelector="G"/></filter>\`
  + \`<filter id="vs-px" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="0.9" result="s"/><feFlood x="1" y="1" width="1" height="1"/><feComposite width="\${PX}" height="\${PX}"/><feTile result="a"/><feComposite in="s" in2="a" operator="in"/><feMorphology operator="dilate" radius="1"/></filter>\`;
const [tearNoise, tearShift] = [fx.querySelector('feTurbulence')!, fx.querySelector('feDisplacementMap')!];
/** A new tear: other rows, pushed as far as asked (1 a little, 2 more); 0, none (the filter stays, pushing nothing,
 *  so that the picture's chain of filters is never made again while it fails). */
const tearOf = (n: number) => {
  if (n) { tearNoise.setAttribute('seed', String(1 + Math.floor(Math.random() * 9999))); tearNoise.setAttribute('baseFrequency', \`0 \${(0.015 + Math.random() * 0.03).toFixed(3)}\`); }
  tearShift.setAttribute('scale', String(n > 1 ? 80 : n ? 40 : 0));
};
/** The pixels going out between two moments (or coming on), flashing for that frame: a few of them, mostly ink,
 *  now and then red. */
const burnCv = document.createElement('canvas');
burnCv.className = 'burn'; burnCv.setAttribute('aria-hidden', 'true');
const burnAt = (f: Fade | null, a = 0, b = 0) => {
  if (!f) { burnCv.remove(); return; }
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (!burnCv.isConnected) { body.appendChild(burnCv); burnCv.width = Math.round(innerWidth * dpr); burnCv.height = Math.round(innerHeight * dpr); }
  const g = burnCv.getContext('2d')!, q = PX * dpr, lo = Math.min(a, b), hi = Math.max(a, b), t = f.t, cols = f.cols;
  g.clearRect(0, 0, burnCv.width, burnCv.height);
  const ink = new Path2D(), red = new Path2D();
  const k = (v: number) => Math.min(BUCKETS, Math.max(0, Math.floor(((v - f.lo) / (f.hi - f.lo)) * BUCKETS)));
  for (let j = f.at[k(lo)], end = f.at[Math.min(BUCKETS, k(hi) + 1)]; j < end; j++) {
    const i = f.order[j];
    if (t[i] < lo || t[i] >= hi) continue;
    const r = Math.imul(i, 2654435761) >>> 24; // 0–255, the pixel's own
    if (r > 100) continue;
    (r < 6 ? red : ink).rect((i % cols) * q, Math.floor(i / cols) * q, q, q);
  }
  g.fillStyle = '#0d0d0c'; g.fill(ink);
  g.fillStyle = '#e0281a'; g.fill(red);
};
/** The picture's filters and mask drawn once beforehand, on a speck of paper on paper in the window's corner, so that
 *  what draws them is made (the first frame of a filter would otherwise hold the window while it is). */
let warmed = false;
const warm = (f: Fade) => {
  if (warmed) return;
  warmed = true;
  if (!fx.isConnected) body.appendChild(fx);
  const w = document.createElement('div');
  w.setAttribute('aria-hidden', 'true');
  Object.assign(w.style, { position: 'fixed', right: '0', bottom: '0', width: '6px', height: '6px', background: 'var(--paper)', pointerEvents: 'none', zIndex: '1', filter: 'url(#vs-tear) url(#vs-px)', maskImage: \`\${tears(1)}, \${f.urls.length ? \`url(\${f.urls[0]})\` : 'paint(vs-picture)'}\`, maskComposite: 'intersect' });
  w.style.setProperty('--vs-p', '0.5');
  tearOf(1);
  body.appendChild(w);
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { w.remove(); if (!app.style.position) fx.remove(); })));
};
/** Tears: thin strips of the picture gone for a frame (the hardware seen through them), as a mask layer. */
const tears = (n: number) => {
  const cuts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) { const y = Math.random() * innerHeight, hh = PX * (1 + Math.floor(Math.random() * 3)); cuts.push([y, y + hh]); }
  cuts.sort((a2, b2) => a2[0] - b2[0]);
  const stops = ['#000 0px'];
  for (const [a2, b2] of cuts) stops.push(\`#000 \${a2.toFixed(0)}px\`, \`transparent \${a2.toFixed(0)}px\`, \`transparent \${b2.toFixed(0)}px\`, \`#000 \${b2.toFixed(0)}px\`);
  return \`linear-gradient(to bottom, \${stops.join(', ')})\`;
};
/** The page as the picture over the hardware: above the back while it goes out or comes on; its mask (what is lit,
 *  intersected with the tears), its shake, its tear and its pixels. */
const pictureAt = (on: boolean, mask = '', dx = 0, tear = 0, px = false) => {
  if (!on) { for (const k of ['position', 'inset', 'zIndex', 'background', 'transform', 'filter', 'maskImage', 'maskSize', 'maskRepeat', 'maskComposite', '--vs-p', '--vs-ox', '--vs-oy']) app.style.removeProperty(k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => \`-\${c.toLowerCase()}\`)); fx.remove(); return; }
  if (!fx.isConnected) body.appendChild(fx);
  tearOf(tear);
  const f = \`url(#vs-tear)\${px ? ' url(#vs-px)' : ''}\`;
  Object.assign(app.style, { position: 'fixed', inset: '0', zIndex: '100', background: 'var(--paper)', transform: dx ? \`translateX(\${dx}px)\` : '', filter: f, maskImage: mask, maskSize: '100% 100%', maskRepeat: 'no-repeat', maskComposite: 'intersect' });
};
// (in development a probe may slow it down to see it frame by frame: window.__slow)
const slow = () => ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV ? (window as unknown as { __slow?: number }).__slow ?? 1 : 1);
const frame = () => new Promise<number>((res) => requestAnimationFrame(res));
const hold = (ms: number) => new Promise<void>((res) => setTimeout(res, ms * slow()));
const GOES_MS = 560;
/** The picture failing and going out (out), or coming on and settling (back). */
async function signal(f: Fade, out: boolean): Promise<void> {
  const shake = () => (Math.random() < 0.4 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 3));
  const join = (a: string, b: string) => [a, b].filter(Boolean).join(', ');
  if (out) {
    // the signal fails for good: rows torn sideways, the picture shaken
    for (let i = 0; i < 4; i++) { pictureAt(true, i === 1 ? tears(2 + Math.floor(Math.random() * 3)) : '', shake(), i === 2 ? 0 : i === 3 ? 2 : 1); await frame(); await hold(22); }
  }
  // the picture in small pixels going out (or coming on), those passing flashing for a frame; torn at first
  const t0 = await frame();
  let was = out ? f.lo - 0.01 : f.hi + 0.01, n = 0;
  for (;;) {
    const now = await frame(), u = Math.min(1, (now - t0) / (GOES_MS * slow()));
    // out, from the button and quicker as it goes (the ring it runs round grows); back, the same played backwards
    const p = f.lo + (f.hi - f.lo) * (out ? u ** 1.4 : (1 - u) ** 1.4) + (u >= 1 ? (out ? 0.2 : -0.2) : 0);
    const torn = out ? u < 0.3 && n % 3 === 0 : u > 0.85 && n % 3 === 0;
    pictureAt(true, join(torn ? tears(1 + Math.floor(Math.random() * 2)) : '', litAt(f, p) || 'linear-gradient(#000, #000)'), 0, torn ? 1 : 0, true);
    burnAt(f, was, p); was = p; n++;
    if (u >= 1) break;
  }
  burnAt(null);
  if (!out) {
    // sharp again, with a last tear
    for (let i = 0; i < 3; i++) { pictureAt(true, '', i === 1 ? shake() : 0, i === 2 ? 0 : 1); await frame(); await hold(22); }
  }
  pictureAt(false);
}
/** The board the back opens at: a case's own where a case is on the screen (its board on the back, versoboard.ts,
 *  expItem: Object.keys(cases)), Work's on Work; anywhere else its top. (Braz, 2026-11-27: "se eu clicar no modo back
 *  end dentro do case, a pagina de back end tem q ser automaticamente carregada no mesmo case".) */
const versoAt = (): string | undefined => (isCase(view) ? \`x\${CASE_IDS.indexOf(view)}\` : view === 'work' ? 'work' : undefined);
// ── The back made ready before it is asked for (Braz, 2026-11-28: "otimizar o modo backend sem retirar nenhum feature…
//    dar a ilusão de que é super smooth"): its code fetched, and its board laid aside in a worker (verso.ts, prepare),
//    once the site has rested a while on a desk, or as soon as the pointer or a finger nears Backend. A press then
//    finds both made. Not where the reader saves data.
let versoWarm: Promise<typeof import('./verso')> | null = null;
function warmVerso(): Promise<typeof import('./verso')> | null {
  if (versoWarm) return versoWarm;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return null;
  const w = import('./verso');
  versoWarm = w;
  w.then((m) => { m.prepare(isReduced()); if (!isReduced()) void import('./versosolid').catch(() => undefined); }, () => { if (versoWarm === w) versoWarm = null; });
  return w;
}
for (const ev of ['pointerenter', 'focus', 'touchstart'] as const) beSw.addEventListener(ev, () => { warmVerso(); }, { passive: true });
// (a phone too, since 2026-11-28, a little later and never on a slow line: until then a tap there found nothing made, and
// the whole of it was fetched and laid under the failing picture: "super travado")
const FINE_POINTER = matchMedia('(hover: hover) and (pointer: fine)').matches;
setTimeout(() => {
  if (document.visibilityState !== 'visible') return;
  const net = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType;
  if (!FINE_POINTER && net && /2g|3g/.test(net)) return;
  const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(() => { warmVerso(); }, { timeout: 4000 }); else warmVerso();
}, FINE_POINTER ? 3500 : 6000);
async function turnVerso(after?: () => void, from: HTMLElement = beSw): Promise<void> {
  if (versoBusy) return;
  versoBusy = true;
  const reduced = isReduced();
  try {
    if (versoOn) {
      // the hardware stops where it is and the picture comes on over it
      const v = versoOn; versoOn = null;
      v.leave();
      beSw.setAttribute('aria-pressed', 'false');
      clearTimeout(sleepT); wake(); for (const c of behind()) c.inert = false;
      // what the back has left down is read as text before the picture comes back on (applyRead)
      const changed = applyRead(v.down());
      if (!reduced) {
        const f = await prepareFade();
        pictureAt(true, litAt(f, f.hi + 0.2), 0, 0, true);
        app.style.visibility = '';
        body.removeAttribute('data-vs');
        await signal(f, false);
      } else { body.removeAttribute('data-vs'); app.style.visibility = ''; }
      await v.close();
      // (its board laid aside again, for the next time)
      setTimeout(() => { void warmVerso()?.then((m) => m.prepare(isReduced())); }, 800);
      scanRead(changed);
      void syncReset();
      after?.();
    } else {
      // pressed, the signal fails at once: the picture torn and shaken, and failing now and then while the hardware is
      // built under it (a picture held torn while the page is busy building is a signal lost, not a page stuck); then
      // it goes out over the hardware
      beSw.setAttribute('aria-pressed', 'true');
      await frame(); await frame();
      let built = false;
      const failing = reduced ? Promise.resolve() : (async () => {
        pictureAt(true, '', 2, 2); await frame(); await frame();
        for (let i = 0; !built; i++) { const torn = Math.random() < 0.45; pictureAt(true, torn && Math.random() < 0.4 ? tears(1 + Math.floor(Math.random() * 3)) : '', torn ? (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 2) : 0, torn ? 1 : 0); await frame(); await hold(40 + Math.random() * 80); }
      })();
      if (!reduced) await new Promise<void>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res())));
      const vm = await (warmVerso() ?? import('./verso'));
      // (its board, laid aside in a worker: waited for while the picture fails, never long: the panel then lays its own)
      if (!reduced) await vm.prepared(reduced, 700);
      const { openVerso } = vm;
      versoOn = openVerso({
        act: (a) => { void turnVerso(() => askAct(a)); },
        back: () => { void turnVerso(); },
        reduced: isReduced,
        origin: () => { const r = from.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
        turn: true,
        at: versoAt(),
      });
      const v = versoOn;
      for (const c of behind()) c.inert = true;
      if (!reduced) {
        const t1 = performance.now(), wait = (ms: number) => new Promise<void>((res) => setTimeout(res, Math.max(0, ms)));
        // (a phone builds four or five times slower: the picture fails up to a second and a half longer there, so that
        // what the back opens on, and the two screens after it, stand before it shows)
        const slow = !FINE_POINTER;
        const [f] = await Promise.all([prepareFade(), Promise.race([v.ready, wait(slow ? 4000 : 2600)])]);
        // The picture fails a little longer while the two screens after the first are built under it (Braz, 2026-11-28:
        // "uma ideia seria demorar mais um segundo no glitch para carregar mais coisa"): 900 ms more at most, and never
        // past three seconds in all. Then nothing is built while it goes out, so every frame of that is whole.
        await Promise.race([v.more, wait(Math.min(slow ? 1500 : 900, (slow ? 4600 : 3000) - (performance.now() - t1)))]);
        v.pace('rest');
        built = true; await failing;
        await signal(f, true);
      }
      app.style.visibility = 'hidden';
      body.setAttribute('data-vs', '');
      v.pace('idle'); // shown: the rest in the moments the frames spare
      // asleep, now that the hardware stands where it was
      if (versoOn) sleep();
    }
  } finally {
    versoBusy = false;
    beSw.setAttribute('aria-pressed', String(!!versoOn));
    beSw.setAttribute('aria-label', versoOn ? 'Frontend: turn the site back' : 'Backend: turn the site over');
  }
}
beSw.addEventListener('click', () => { void turnVerso(undefined, beSw); });
// for the probes in development: the picture over the open back in one state of its going out (k < 0: whole)
if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __vsPicture?: (k: number, tear?: number, px?: boolean) => Promise<void> }).__vsPicture = async (k, tear = 0, px = false) => {
  const f = await prepareFade(); wake(); app.style.visibility = ''; body.removeAttribute('data-vs');
  const p = f.lo + (f.hi - f.lo) * k; // k: 0–1 of the way out
  pictureAt(true, litAt(f, p), 0, tear, px); burnAt(k <= 0 ? null : f, p - 0.03, p);
};
// the back fetched as its word is approached, so that the turn starts at once
let fetched = false;
const fetchBack = () => { void prepareFade(); if (fetched) return; fetched = true; void import('./verso').catch(() => { fetched = false; }); void import('./versosolid').catch(() => {}); };
beSw.addEventListener('pointerenter', fetchBack);
beSw.addEventListener('focus', fetchBack);
// over the back, a word of the bar turns the site back before it goes where it says
nav.addEventListener('click', (e) => {
  if (!versoOn || beSw.contains(e.target as Node)) return;
  const b = (e.target as Element).closest('button');
  if (!b) return;
  e.stopPropagation(); e.preventDefault();
  void turnVerso(() => b.click());
}, true);

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const el = document.activeElement as HTMLElement | null;
  // What is typed into a field is the field's: no key of the page answers it.
  if (el?.matches('input, textarea, [contenteditable]')) return;
  // The verso has its own keys (what is typed runs on its matrix); Esc turns the sheet back, v turns it over.
  if (versoOn) { if (e.key === 'Escape') { e.preventDefault(); void turnVerso(); } return; }
  if (e.key === 'v') { void turnVerso(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && el?.matches('.rt-p')) {
    e.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && el?.matches('.plate[data-series]')) {
    e.preventDefault();
    pressSeries(el);
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && el?.matches('.w-piece')) {
    e.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return;
  }
  if (askOpen()) return; // Ask keeps its own keys (askui.ts)
  if (e.key === '/' && !e.shiftKey) {
    e.preventDefault();
    // on the cover, its own line while it is in the window; anywhere else the bar's
    const cl = view === 'home' ? $('.hc-ask .ak-line', homeGrid).getBoundingClientRect() : null;
    if (cl && cl.top > nav.offsetHeight && cl.bottom < innerHeight) coverAsk.open(); else openAsk();
    return;
  }
  const pan = panOf(view);
  const onControl = !!el?.closest('button, a, iframe');
  if (e.key === 'Escape' && !liveEl.hidden) { closeLive(); return; }
  if (e.key === 'Escape' && specHost) { closeSpec(true); return; }
  if (!liveEl.hidden) return;
  switch (e.key) {
    case 'Escape':
      if (body.hasAttribute('data-full')) setFull(false);
      else if (isCase(view)) leaveCase();
      else if (view === 'work') go('home', { focus: trigOf('work') });
      else if (view === 'article') go('articles'); // to the list where it was left
      else if (view === 'articles' || view === 'contact') go('home');
      break;
    case 'ArrowRight': case 'ArrowLeft': {
      const d = e.key === 'ArrowRight' ? 1 : -1;
      if (body.hasAttribute('data-full')) break;
      if (isCase(view)) { e.preventDefault(); stepCase(d); }
      else if (view === 'article') { e.preventDefault(); stepArticle(d); }
      else if (view === 'home' && reelSeen) { e.preventDefault(); showCut(cut + d); }
      break;
    }
    case 'ArrowDown': case 'ArrowUp': if (pan) { e.preventDefault(); scrollRows(pan, e.key === 'ArrowDown' ? 1 : -1); } break;
    case 'PageDown': case 'PageUp': if (pan) { e.preventDefault(); scrollRows(pan, (e.key === 'PageDown' ? 1 : -1) * (G.rows - 1)); } break;
    case ' ': if (pan && !onControl) { e.preventDefault(); scrollRows(pan, (e.shiftKey ? -1 : 1) * (G.rows - 1)); } break;
    case 'Home': case 'End': if (pan) { e.preventDefault(); pinFig = 0; glideTo(pan, e.key === 'Home' ? 0 : pan.scrollHeight); } break;
  }
});

let resizeRaf = 0;
function onResize(): void {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    endScan?.();
    hideProbe();
    setNavHeight();
    relayout();
    if (liveStage) fitStage();
    closeSpec();
  });
}
addEventListener('resize', onResize);
// a drawing has said how tall it stands (need.ts): the sheet is set again round it
let needRaf = 0;
// (on a desk a case is set again only where a drawing given more than it holds says so: layoutCase, isWire; 2026-12-11)
document.addEventListener('fig:need', (e) => {
  const p = e.target as HTMLElement;
  cancelAnimationFrame(needRaf);
  needRaf = requestAnimationFrame(() => {
    if (isCompact()) relayout();
    else if (isCase(view) && p.closest('.view.on') && Number(p.dataset.need) > 0 && Number(p.dataset.need) + 2 < p.getBoundingClientRect().height) { layoutView(view); syncCase(true); }
  });
});
compactMQ.addEventListener('change', () => { if (isCompact()) stopTool(); onResize(); });

// ── Boot ──────────────────────────────────────────────────────────────────────

if (params.has('nomotion')) body.setAttribute('data-nomotion', '');
const syncDrift = () => {
  body.toggleAttribute('data-grow', !isReduced());
  if (isReduced()) { $$<HTMLElement>('.plate[data-grow]', stage).forEach((p) => { p.style.transform = ''; }); $$<HTMLElement>('.plate[data-arrive] > video', stage).forEach((v) => { v.style.transform = ''; }); }
  driftsDirty = true; if (isReduced()) measureDrift();
  queueDrift();
};
syncDrift();
reducedMQ.addEventListener('change', syncDrift);

body.dataset.view = 'home';
nameSheet();
track();
setNavHeight();
relayout();

const fonts = [document.fonts.load('400 32px "Geist Variable"'), document.fonts.load('400 11px "Geist Mono Variable"')];
Promise.all(fonts).catch(() => {}).then(() => document.fonts.ready).then(async () => {
  FM = fontMetrics('"Geist Variable"');
  setNavHeight();
  relayout();
  const initial = params.get('s');
  // Microsoft and BR/BAUEN were cases until their best pictures hung on Work (2026-11-27): an address of either, or of
  // a part of Microsoft's from before (?s=microsoft/copilot, ?s=microsoft&sec=windcrest), opens Work at its piece there.
  const RETIRED: Record<string, string> = { brbauen: 'p/layla', microsoft: 'p/copilot', 'microsoft/now': 'p/vstudio', 'microsoft/advertising': 'p/vstudio', 'microsoft/experiments': 'p/frontier', 'microsoft/frontier': 'p/frontier' };
  const was = initial ? RETIRED[params.get('sec') ? \`\${initial}/\${params.get('sec')}\` : initial] ?? RETIRED[initial] ?? RETIRED[initial.split('/')[0]] : undefined;
  // eBay was a case before its print hung on Work.
  if (initial === 'work' || initial === 'experimentation' || initial === 'ebay' || initial === 'uber/elevate') go('work', { silent: true });
  // a kind of work by its address: ?s=work/brand (2026-12-01)
  else if (initial?.startsWith('work/') && kindOf(initial.slice(5))) { workKind = initial.slice(5); markKinds(); dirty.add('work'); go('work', { silent: true }); }
  else if (initial === 'articles' || initial === 'writing') go('articles', { silent: true });
  // a piece of Articles, by its address: ?s=articles/copilot-dock
  else if (initial?.startsWith('articles/') && artIndexOf(initial.slice(9)) >= 0) await openArticle(initial.slice(9), { silent: true });
  else if (initial === 'contact' || initial === 'about') go('contact', { silent: true });
  else if (was) {
    go('work', { silent: true });
    requestAnimationFrame(() => { const el = itemEls.find((x) => x.dataset.piece === was); if (el) glideTo(workPan, Math.max(0, el.offsetTop - G.ru), true); });
  } else {
    // An address from before projects were cases of their own: ?s=uber&sec=77things.
    const old = initial && params.get('sec') ? \`\${initial}/\${params.get('sec')}\` : '';
    const id = isCase(old) ? old : caseOf(initial);
    // A case and one of its parts in one address: ?s=kuroko/kizami.
    const [head, sec] = (initial ?? '').split('/');
    if (id) go(id, { silent: true, origin: 'work', sec: id === old ? undefined : params.get('sec') ?? undefined });
    else if (isCase(head) && cases[head].sections.some((x) => x.id === sec)) go(head, { silent: true, origin: 'work', sec });
  }
  if (params.has('ask')) openAsk(params.get('ask') || undefined);
  body.setAttribute('data-ready', '');
});

// ── Dev checks ────────────────────────────────────────────────────────────────
// __check: everything on the open sheet stands inside the grid, nothing on
// anything else, nothing overflowing, every scroll a whole number of rows.
// __audit: the house rules, read off the page as it is: three solid colours, one
// weight, no transparency, no gradient, no shadow, no filter.
const dev = window as unknown as { __check: () => string[]; __fit: () => unknown; __audit: () => string[]; __grid: () => unknown; __layout: () => unknown; __view: () => string };
// The text of the story is set by the browser now; __fit reads its size and leading.
dev.__fit = () => { const p = $('.ps', homeGrid), cs = getComputedStyle(p); return { size: num(parseFloat(cs.fontSize)), lh: num(parseFloat(cs.lineHeight), 3), rows: homeRows, chapters: story.chapters.length }; };
dev.__grid = () => ({ ...G, cap: FM.cap, rise: riseOf(G.size, G.lh), margin });
dev.__view = () => view;
dev.__layout = () => (isCase(view) ? { view, ...recs[view], cur: cur[view] } : view === 'articles' ? { view, rows: articlesRows } : view === 'article' ? { view, id: articleId, rows: articleRows } : view === 'contact' ? { view } : view === 'work' ? { view, rows: workRows, items: itemEls.map((t) => \`\${t.dataset.tile ?? t.dataset.piece ?? \`t:\${t.dataset.text}\`}: \${t.style.gridArea}\`) } : { view, fit: dev.__fit() });
dev.__check = () => {
  const issues: string[] = [];
  body.setAttribute('data-still', ''); // pictures read where they stand, not where the scroll is carrying them
  const nameOf = (el: HTMLElement) => \`\${el.className.split(' ')[0]}\${el.dataset.fig ? \` \${el.dataset.fig}\` : ''}\${el.dataset.tile ? \` \${el.dataset.tile}\` : ''}\${el.dataset.sec ? \` §\${el.dataset.sec}\` : ''}\${el.dataset.c ? \` \${el.dataset.c},\${el.dataset.r}\` : ''}\`;
  /** Every part inside the box, and no two on each other. */
  const standing = (parts: HTMLElement[], box: DOMRect, what: string) => {
    const rs = parts.map((p) => p.getBoundingClientRect());
    rs.forEach((r, i) => {
      if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) issues.push(\`\${what}: \${nameOf(parts[i])} is off the grid\`);
      for (let j = i + 1; j < rs.length; j++) {
        const q = rs[j];
        if (r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) issues.push(\`\${what}: \${nameOf(parts[i])} stands on \${nameOf(parts[j])}\`);
      }
    });
  };
  const whole = (v: number) => Math.abs(v - Math.round(v)) < 0.03;
  const sheet = G.H + G.g + 1; // the rows a sheet shows at its top, and the gutter under them: a scroller is taller, by its margins
  if (!body.hasAttribute('data-full') && liveEl.hidden) {
    if (view === 'home') {
      standing([...$$('.hc-say, .hc-ask, .hc-ans, .hc-reel, .hc-mast, .hc-lead, .hc-facts, .hc-marks, .hc-work, .hc-quote, .hc-close, .hc-xp, .ch-head, .ch-text, .ch-route, .h-end', homeGrid)].filter(laidOut), homeGrid.getBoundingClientRect(), 'home');
      // The route, where it is drawn: every label inside the drawing, the circles drawn.
      if (site.route) {
        const rt = $('.rt', homeGrid), rb = rt.getBoundingClientRect();
        for (const t of Array.from(rt.querySelectorAll('text, image'))) { const r = t.getBoundingClientRect(); if (r.left < rb.left - 1 || r.right > rb.right + 1 || r.bottom > rb.bottom + 1) issues.push(\`home: the route's "\${t.textContent || t.getAttribute('href')}" leaves the drawing\`); }
        if (rt.querySelectorAll('.rt-p').length < 5) issues.push('home: the route has not been drawn');
      }

      // Every text in its cell.
      const fits = (el: HTMLElement, inner: HTMLElement, what: string) => {
        const over = inner.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom - G.g;
        if (over > 1) issues.push(\`home: \${what} overflows by \${Math.round(over)}px\`);
      };
      $$('.ch-text', homeGrid).forEach((el) => fits(el, $('.cht-in', el), \`the text of \${el.closest<HTMLElement>('.ch')?.dataset.ch}\`));
      $$('.ch-head', homeGrid).forEach((el) => fits(el, $('.ch-l', el), \`the labels of \${el.closest<HTMLElement>('.ch')?.dataset.ch}\`));
      $$('.hc-quote', homeGrid).forEach((el) => fits(el, $('.q-in', el), 'a sentence in capitals'));
      // The close: its paragraph and every part of the stack inside the columns, and the whole inside its rows.
      { const c = $('.hc-close', homeGrid), r = c.getBoundingClientRect();
        $$('.hcl-t, .hcl-ways button', c).forEach((el) => { if (el.getBoundingClientRect().right > r.right + 1) issues.push('home: the close runs out of its columns'); });
        fits(c, $('.hcl-in', c), 'the close'); }

      fits($('.hc-say', homeGrid), $('.hy-in', homeGrid), 'the sentence on the cover');
      $$('.hy-in .say', homeGrid).forEach((el) => { if (el.scrollWidth > el.clientWidth + 1) issues.push('home: the sentence on the cover runs out of its columns'); });
      fits($('.hc-mast', homeGrid), $('.hm-in', homeGrid), 'the masthead');
      fits($('.hc-lead', homeGrid), $('.hl-in', homeGrid), 'the paragraph on who');
      fits($('.hc-facts', homeGrid), $('.hf-in', homeGrid), 'the facts');
      fits($('.hc-marks', homeGrid), $('.hk-in', homeGrid), 'the marks of the companies');
      // the second cover's words under its film, inside its rows; the experiments whole (2026-11-28)
      if (story.hero) { const hero = $('.hc-hero', homeGrid), cap = $('.hhc-in', hero), film = $('.hh-film', hero);
        if (cap.getBoundingClientRect().bottom > hero.getBoundingClientRect().bottom + 1) issues.push('home: the second cover’s words leave its rows');
        if (film.offsetLeft < -0.5 || film.offsetLeft + film.offsetWidth > hero.clientWidth + 0.5) issues.push('home: the second cover’s film leaves the columns'); }
      $$('.hc-play .t-img', homeGrid).forEach((el) => { const r = el.getBoundingClientRect(), b = $('.hc-play', homeGrid).getBoundingClientRect(); if (r.right > b.right + 1 || r.bottom > b.bottom + 1) issues.push('home: an experiment leaves its place'); });
      // The marks whole in their boxes, none on its neighbour.
      $$('.hk-in > li', homeGrid).filter((li) => !li.closest('[data-read]')).forEach((li) => {
        const m = $('.ch-mark', li).getBoundingClientRect(), b = $('.hk-box', li).getBoundingClientRect(), r = li.getBoundingClientRect();
        if (m.width < 8 || m.right > r.right + 1 || m.top < b.top - 1 || m.bottom > b.bottom + 1) issues.push(\`home: the mark of \${$('button', li).dataset.jumpCh} does not stand whole in its box\`);
      });


      // The cover: the sentence whole on the first screen and the reel in sight under it, the fold on the film or
      // on nothing, never on its cue; the reel whole in its proportion, and whole with its cue in the window when
      // the sheet has brought it to the top.
      const fr = reelFilm.getBoundingClientRect();
      if (fr.width > 0 && Math.abs(fr.width / fr.height / REEL_A - 1) > 0.02) issues.push('home: the reel is cut');
      fits(reelCue, $('.hq-in', reelCue), 'the cue of the reel');
      const fold = homeGrid.getBoundingClientRect().top + G.H + G.g, foot = fold - G.g + parseFloat(getComputedStyle(homePan).paddingBottom);
      const cb = $('.hq-in', reelCue).getBoundingClientRect(), sb = $('.hy-in', homeGrid).getBoundingClientRect();
      if (homePan.scrollTop < 1 && sb.bottom > fold) issues.push('home: the sentence on the cover is cut at the foot of the first screen');
      // (an answer under the line to ask on comes before the reel and takes it down: then it need not be in sight)
      if (homePan.scrollTop < 1 && fr.top > fold - G.ru && !$('.hc-ans .ak-out', homeGrid).childElementCount) issues.push('home: the reel is not in sight on the first screen');
      if (homePan.scrollTop < 1 && cb.top < foot - 1 && cb.bottom > fold) issues.push('home: the cue of the reel is cut at the foot of the first screen');
      if (Math.abs(homePan.scrollTop - reelGeo.top) < 2 && cb.bottom > homePan.getBoundingClientRect().bottom + 1) issues.push('home: the reel at the top of the sheet runs past the window with its cue');
      for (const el of Array.from(homeGrid.children as HTMLCollectionOf<HTMLElement>).filter(laidOut)) { const t = el.getBoundingClientRect().top; if (t > fold - G.g + 1 && t < foot - 1) issues.push(\`home: \${nameOf(el)} starts in the foot of the first screen\`); }
      if (fr.top < sb.bottom - 1 && fr.bottom > sb.top + 1) issues.push('home: the reel stands on the sentence');
      if (fr.left < -1 || fr.right > homePan.clientWidth + 1) issues.push('home: the reel leaves the window');
      // Selected work: its head holds its lines. From none open, as it comes up, to the last, an eighth of a case at a
      // time: each name on one line, every picture whole and in its own proportion, inside the columns and the
      // section's frame, over no name, and the case's line, where it is whole, inside the frame and over no name.
      fits($('.hc-work', homeGrid), $('.hc-work .hp-in', homeGrid), 'the head of selected work');
      {
        const frame = $('.hp-pin', homeGrid).getBoundingClientRect(), gl = homeGrid.getBoundingClientRect(), was = pickGeo.f;
        const over = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        for (const f of pickGeo.moves ? Array.from({ length: 8 * pickEls.length + 1 }, (_, k) => k / 8 - 1) : [NaN]) {
          drawPicks(f, false);
          const at = Number.isNaN(f) ? 'still' : f < 0 ? \`coming up (\${f})\` : \`at \${f}\`;
          const names = pickEls.map((el) => $('.hp-t', el).getBoundingClientRect());
          pickEls.forEach((el, i) => {
            const ti = $('.t-img', el), r = ti.getBoundingClientRect(), x = $('.hp-x', el), read = !!el.closest('[data-read]');
            // (read as text, a name may carry the comment of its board on a line under it, and has no picture)
            if (names[i].height > pickGeo.rest * (read && el.querySelector('.hp-t .rd-c') ? 2 : 1) + 1 || names[i].right > gl.right + 1) issues.push(\`home: selected work \${at}: the name of case \${i} does not stand on its line\`);
            if (!read) {
              if (Math.abs(r.width / r.height / Number(ti.dataset.a) - 1) > 0.02) issues.push(\`home: selected work \${at}: the picture of case \${i} is cut\`);
              if (r.right > gl.right + 1 || r.bottom > frame.bottom + 1) issues.push(\`home: selected work \${at}: the picture of case \${i} leaves the frame\`);
              names.forEach((q, k) => { if (over(r, q)) issues.push(\`home: selected work \${at}: the picture of case \${i} stands on the name of case \${k}\`); });
            }
            if (x.style.visibility !== 'hidden' && !x.style.clipPath) {
              const xr = x.getBoundingClientRect();
              if (xr.bottom > frame.bottom + 1 || xr.right > gl.right + 1) issues.push(\`home: selected work \${at}: the line of case \${i} leaves the frame\`);
              names.forEach((q, k) => { if (over(xr, q)) issues.push(\`home: selected work \${at}: the line of case \${i} stands on the name of case \${k}\`); });
            }
          });
        }
        drawPicks(was, false);
        placePicks(homePan.scrollTop, true);
      }
      if (homePan.scrollWidth > homePan.clientWidth + 1) issues.push('home: the sheet scrolls sideways');
      if (!whole((homeGrid.getBoundingClientRect().height + G.g) / G.ru)) issues.push('home: the story is not a whole number of rows');
    } else if (view === 'work') {
      standing([...itemEls, ...$$('.w-sec, .c-end', workGrid)].filter(laidOut), workGrid.getBoundingClientRect(), 'work');
      // The title stands in the paper above the first picture: clear of every picture by a gutter. And every
      // picture is whole, its box in its own proportion.
      const tr = document.createRange();
      tr.selectNodeContents($('.w-head .tt', workGrid));
      const tb = tr.getBoundingClientRect(), foot = $('.w-head', workGrid).getBoundingClientRect().top + 2 * G.lh - G.g;
      for (const ti of $$('.t-img', workGrid).filter(laidOut)) {
        const r = ti.getBoundingClientRect(), of = ti.parentElement!.dataset.tile ?? ti.parentElement!.dataset.piece;
        if (r.left < tb.right + G.g && r.right > tb.left - G.g && r.top < foot + G.g && r.bottom > tb.top) issues.push(\`work: the title stands on \${of}\`);
        if (r.width > 0 && Math.abs(r.width / r.height / Number(ti.dataset.a) - 1) > 0.005) issues.push(\`work: the picture of \${of} is cut\`);
      }
      // On a desk a row is two pictures, each on a row of its own: never on each other, a column of paper at least
      // between two that stand side by side. A hero stands alone in the middle of the sheet.
      if (!isCompact()) {
        const pics = $$('.tile, .w-piece[data-w1]', workGrid).filter(laidOut).map((el) => ({ el, of: el.dataset.tile ?? el.dataset.piece, r: $('.t-img', el).getBoundingClientRect() }));
        const mid = workGrid.getBoundingClientRect().left + workGrid.clientWidth / 2;
        for (const x of pics) if ($('.t-img', x.el).dataset.mid && Math.abs(x.r.left + x.r.width / 2 - mid) > 1) issues.push(\`work: \${x.of} does not stand in the middle\`);
        pics.forEach((x, i) => pics.slice(i + 1).forEach((y) => {
          if (Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top) <= 0) return;
          const [l, r] = x.r.left < y.r.left ? [x.r, y.r] : [y.r, x.r];
          if (r.left - l.right < G.cu - 1) issues.push(\`work: \${x.of} and \${y.of} stand closer than a column of paper\`);
          // set off on purpose: two side by side never end on one line, or nearly
          if (Math.abs(x.r.bottom - y.r.bottom) < G.ru - 1) issues.push(\`work: \${x.of} and \${y.of} end on one line\`);
        }));
      }
      // Nothing stands taller than the sheet's rows. And the first screen cuts neither a picture of the first row
      // nor its text: the text stands whole over the fold, or starts under the foot of the window.
      const stood = $$('.tile, .w-piece', workGrid).filter(laidOut);
      const fold = workGrid.getBoundingClientRect().top + G.H + G.g, edge = fold - G.g + parseFloat(getComputedStyle(workPan).paddingBottom);
      const y0 = Math.min(...stood.map((el) => el.getBoundingClientRect().top));
      for (const el of stood) {
        const of = el.dataset.tile ?? el.dataset.piece, r = el.getBoundingClientRect(), tx = el.nextElementSibling;
        if (r.height > sheet + 1) issues.push(\`work: \${of} is taller than the sheet\`);
        if (r.top > y0 + 1) continue;
        // (since his line stands over the first picture, 2026-12-01, the fold may cut it and its words: "não tem problema
        //  cropar", the picture at its own size and the name at its distance)
        void tx; void edge; void fold;
      }
      for (const tx of $$('.w-text', workGrid)) {
        const over = $('.wt-in', tx).getBoundingClientRect().bottom - tx.getBoundingClientRect().bottom - G.g;
        if (over > 1) issues.push(\`work: the text of \${tx.dataset.text} overflows by \${Math.round(over)}px\`);
      }
      if (workPan.scrollWidth > workPan.clientWidth + 1) issues.push('work: the sheet scrolls sideways');
      if (!whole((workGrid.getBoundingClientRect().height + G.g) / G.ru)) issues.push('work: the gallery is not a whole number of rows');
      if (!whole((workPan.scrollHeight - workPan.clientHeight) / G.ru)) issues.push('work: the scroll is not a whole number of rows');
    } else if (view === 'articles') {
      standing($$('.a-head, .a-intro, .a-list, .c-end', articlesGrid).filter(laidOut), articlesGrid.getBoundingClientRect(), 'articles');
      const intro = $('.a-intro', articlesGrid), list = $('.a-list', articlesGrid);
      if ($('.ai-in', intro).getBoundingClientRect().bottom - intro.getBoundingClientRect().bottom - G.g > 1) issues.push('articles: the line under the title overflows');
      const tiles = $$('.at', list);
      standing(tiles, list.getBoundingClientRect(), 'articles');
      for (const t of tiles) {
        // every piece whole in its rows: its picture in its file's proportion, its words under or beside it
        const r = t.getBoundingClientRect(), a = $('.at-a', t).getBoundingClientRect(), pic = $('.at-pic', t).getBoundingClientRect(), cv = t.querySelector('svg.cv');
        if (a.bottom > r.bottom + 1) issues.push(\`articles: piece \${Number(t.dataset.at) + 1} runs out of its rows by \${Math.round(a.bottom - r.bottom)}px\`);
        if (!cv) issues.push(\`articles: piece \${Number(t.dataset.at) + 1} has no cover\`);
        else if (pic.width > 0 && Math.abs(pic.width / pic.height / COVER_A - 1) > 0.01) issues.push(\`articles: piece \${Number(t.dataset.at) + 1} cuts its cover\`);
        if (pic.width < 40) issues.push(\`articles: piece \${Number(t.dataset.at) + 1} has no picture\`);
      }
      if (articlesPan.scrollWidth > articlesPan.clientWidth + 1) issues.push('articles: the sheet scrolls sideways');
      if (!whole((articlesGrid.getBoundingClientRect().height + G.g) / G.ru)) issues.push('articles: the sheet is not a whole number of rows');
      if (!whole((articlesPan.scrollHeight - articlesPan.clientHeight) / G.ru)) issues.push('articles: the scroll is not a whole number of rows');
    } else if (view === 'article') {
      const parts = Array.from(articleGrid.children as HTMLCollectionOf<HTMLElement>).filter(laidOut);
      standing(parts, articleGrid.getBoundingClientRect(), 'article');
      for (const el of parts) {
        const inner = el.querySelector<HTMLElement>(':scope > .ah-in, :scope > .ap-in, :scope > .q-in');
        const over = (inner ?? el).getBoundingClientRect().bottom - el.getBoundingClientRect().bottom - G.g;
        if (inner && over > 1) issues.push(\`article: \${nameOf(el)} overflows by \${Math.round(over)}px\`);
      }
      // every picture whole in its rows, its words under it or beside it, never wider than it is sharp, nor taller
      // than the sheet; out to the window's edges only where it bleeds
      for (const f of $$('.ap-fig', articleGrid)) {
        const box = (f.closest('.ap-set') ?? f).getBoundingClientRect(), pic = $('.ap-pic', f).getBoundingClientRect(), cap = f.querySelector<HTMLElement>(':scope > .ap-cap');
        const cr = cap?.getBoundingClientRect(), side = !!cap?.hasAttribute('data-side');
        const name = (f.querySelector('img, video')?.getAttribute('src') ?? '').split('/').slice(-2).join('/');
        if (pic.bottom > box.bottom + 1 || (cr && !side && cr.bottom > box.bottom + 1)) issues.push(\`article: \${name} runs out of its rows\`);
        if (pic.width < 8 || pic.height < 8) issues.push(\`article: \${name} is not sized\`);
        if (pic.width > Number(f.dataset.ow) * SHARP + 1) issues.push(\`article: \${name} stands wider than its pixels allow\`);
        if (pic.height > G.rows * G.ru + 1) issues.push(\`article: \${name} is taller than the sheet\`);
        if (Math.abs(pic.width / pic.height / Number(f.dataset.a) - 1) > 0.01) issues.push(\`article: \${name} is not in its proportion\`);
        if (pic.left < -0.5 || pic.right > innerWidth + 0.5) issues.push(\`article: \${name} runs past the window\`);
        if (side && cr && (cr.left < articleGrid.getBoundingClientRect().left - 1 || cr.top < pic.top - 1 || cr.bottom > pic.bottom + 1)) issues.push(\`article: the words of \${name} are not beside it\`);
      }
      for (const tx of $$('.ap-tx', articleGrid)) if (tx.scrollWidth > tx.clientWidth + 1) issues.push('article: a line of the text runs past its column');
      if (articlePan.scrollWidth > articlePan.clientWidth + 1) issues.push('article: the sheet scrolls sideways');
      if (!whole((articleGrid.getBoundingClientRect().height + G.g) / G.ru)) issues.push('article: the sheet is not a whole number of rows');
      if (!whole((articlePan.scrollHeight - articlePan.clientHeight) / G.ru)) issues.push('article: the scroll is not a whole number of rows');
    } else if (view === 'contact') {
      const pan = pans.contact;
      standing($$('.ct-head, .ct-pic, .ct-say, .ct-down:not([hidden]), .ab-h, .ab-t, .ct-xp, .ct-open, .ct-write', contactGrid).filter(laidOut), contactGrid.getBoundingClientRect(), 'contact');
      // his story, a part to a place, every part's words inside their place; Experience, every place a row, no word out
      // of its column (on About since 2026-11-28)
      $$('.ab-p', contactGrid).forEach((p) => {
        for (const [el, inner] of [['.ab-h', '.abh-in'], ['.ab-t', '.abt-in']]) {
          const over = $(inner, p).getBoundingClientRect().bottom - $(el, p).getBoundingClientRect().bottom - G.g;
          if (over > 1) issues.push(\`contact: \${el} of \${p.dataset.ab} overflows by \${Math.round(over)}px\`);
        }
      });
      { const over = $('.xp-in', contactGrid).getBoundingClientRect().bottom - $('.ct-xp', contactGrid).getBoundingClientRect().bottom - G.g; if (over > 1) issues.push(\`contact: Experience overflows by \${Math.round(over)}px\`); }
      if ($$('.xp', contactGrid).length !== story.chapters.length) issues.push('contact: Experience does not list every place');
      $$('.xp', contactGrid).forEach((li) => {
        const r = li.getBoundingClientRect(), kids = Array.from(li.children) as HTMLElement[];
        kids.forEach((el) => { const q = el.getBoundingClientRect(); if (q.right > r.right + 1 || q.bottom > r.bottom + 1 || el.scrollWidth > el.clientWidth + 1) issues.push(\`contact: in Experience, \${li.dataset.ch}: \${el.className} leaves its row\`); });
      });
      // his portrait whole, in its own proportion
      const ph = $('.ct-ph', contactGrid).getBoundingClientRect();
      if (ph.width < 40 || Math.abs(ph.width / ph.height / contact.portrait.a - 1) > 0.01) issues.push('contact: the portrait is not in its proportion');
      for (const [el, inner] of [['.ct-say', '.cs-in'], ['.ct-open', '.co-in'], ['.ct-write', '.cw-in']]) {
        const over = $(inner, contactGrid).getBoundingClientRect().bottom - $(el, contactGrid).getBoundingClientRect().bottom - G.g;
        if (over > 1) issues.push(\`contact: \${el} overflows by \${Math.round(over)}px\`);
      }
      const ml = $('.cw-mail a', contactGrid);
      if (ml.scrollWidth > ml.parentElement!.clientWidth + 1) issues.push('contact: the address runs past its column');
      if (pan.scrollWidth > pan.clientWidth + 1) issues.push('contact: the sheet scrolls sideways');
      if (!whole((contactGrid.getBoundingClientRect().height + G.g) / G.ru)) issues.push('contact: the sheet is not a whole number of rows');
      if (!whole((pan.scrollHeight - pan.clientHeight) / G.ru)) issues.push('contact: the scroll is not a whole number of rows');
    } else {
      const v = views[view], pan = pans[view], gallery = $('.c-gallery', v);
      const parts = $$('.k-head, .k-sec, .k-over, .fig, .stage, .k-text, .k-para, .k-note, .k-impact, .c-end', gallery).filter(laidOut);
      standing(parts, gallery.getBoundingClientRect(), view);
      for (const p of parts) {
        if (!p.classList.contains('fig') || p.classList.contains('run')) continue;
        // a graph apart from its wide screen is two things one under the other: each of them within the sheet
        const under = p.querySelector<HTMLElement>(':scope > .plate[data-under]');
        if (under) { const u = underOf(G.cu, G.ru, G.g, G.lh, G.H); if (u.gh > sheet + 1 || u.h - u.top + 1.6 * G.lh > sheet + 1) issues.push(\`\${view}: \${nameOf(p)}, its graph or its screen, is taller than the sheet\`); continue; }
        if (p.getBoundingClientRect().height > sheet + 1) issues.push(\`\${view}: \${nameOf(p)} is taller than the sheet\`);
      }
      // A run's frame stands inside its figure, the height of the sheet; its pictures are whole.
      for (const r of $$('.fig.run', gallery)) {
        if ($('.rn-pin', r).getBoundingClientRect().height > sheet + 1) issues.push(\`\${view}: the frame of run \${r.dataset.fig} is taller than the sheet\`);
        for (const it of $$('.rn-it', r)) { const q = it.getBoundingClientRect(); if (q.width > 0 && Math.abs(q.width / q.height / Number(it.dataset.a) - 1) > 0.02) issues.push(\`\${view}: a picture of run \${r.dataset.fig} is cut\`); }
      }
      // Every block of the template holds its lines.
      for (const [cls, inner] of [['k-head', '.kh-in'], ['k-sec', '.ks-in'], ['k-over', '.ko-in'], ['k-text', '.kt-in'], ['k-para', '.kt-in'], ['k-note', 'dl'], ['k-impact', '.ki-in']]) {
        for (const el of $$(\`.\${cls}\`, gallery)) {
          const inn = $(inner, el);
          if (!laidOut(inn)) continue; // a case in one part does not show its part's name
          const over = inn.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom - G.g;
          if (over > 1) issues.push(\`\${view}: \${cls}\${el.dataset.sec ? \` §\${el.dataset.sec}\` : ''} overflows by \${Math.round(over)}px\`);
        }
      }
      for (const p of $$('.plate.words', gallery)) { const wd = $('.wd', p); if (wd.scrollHeight > wd.clientHeight + 1) issues.push(\`\${view}: a panel of words overflows (\${p.closest<HTMLElement>('.fig')?.dataset.fig})\`); }
      // A caption is never cut short, and a quotation keeps its words inside its cell.
      for (const t of $$('.f-cap .t', gallery).filter(laidOut)) if (t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().height > t.parentElement!.clientHeight + 1) issues.push(\`\${view}: the caption of figure \${t.closest<HTMLElement>('.fig')?.dataset.fig} is cut ("\${t.textContent!.slice(0, 24)}…")\`);
      for (const q of $$('.plate.quote', gallery)) if ($('.q-in', q).getBoundingClientRect().bottom > q.closest('.fig')!.getBoundingClientRect().bottom + 1) issues.push(\`\${view}: quotation \${q.closest<HTMLElement>('.fig')?.dataset.fig} runs out of its cell\`);
      for (const f of MODELS[view].figs) {
        // A picture is never cut: its plate stands in the file's own proportion. A bleed with a band its subject keeps to
        // (keep) may be cut top and foot (standFig), so long as the whole band stays in sight.
        if (f.m.kind === 'image' || f.m.kind === 'video') {
          const pl = $('.plate', $$('.fig', gallery)[f.n - 1]).getBoundingClientRect(), a = shapeOf(f.m).a, keep = factOf(f.m.src)?.keep;
          if (pl.width > 0 && Math.abs(pl.width / pl.height / a - 1) > 0.02) {
            const drawn = pl.width / a, off = (drawn - pl.height) * (keep ? keep[0] / (keep[0] + 1 - keep[1]) : 0);
            const kept = !!keep && pl.width / pl.height > a && off / drawn <= keep[0] + 0.002 && (off + pl.height) / drawn >= keep[1] - 0.002;
            if (!kept) issues.push(\`\${view}: figure \${f.n} cuts its picture (\${num(pl.width / pl.height)} for \${num(a)})\`);
          }
        }
        // A screen on a stage is never cut either: it is drawn in the proportion of the film, or the stills, it holds.
        for (const w of f.m.stage?.groups.flatMap(([, ws]) => ws) ?? []) for (const src of w.stills ?? [w.src]) {
          const fc = factOf(src), a = w.screen[0] / w.screen[1];
          if (fc && Math.abs(a / ((fc.ow ?? fc.w) / (fc.oh ?? fc.h)) - 1) > 0.005) issues.push(\`\${view}: figure \${f.n} cuts \${w.name} (\${src.split('/').pop()})\`);
        }
      }
      if (pan.scrollWidth > pan.clientWidth + 1) issues.push(\`\${view}: the sheet scrolls sideways\`);
      if (!whole((gallery.getBoundingClientRect().height + G.g) / G.ru)) issues.push(\`\${view}: the gallery is not a whole number of rows\`);
      if (!whole((pan.scrollHeight - pan.clientHeight) / G.ru)) issues.push(\`\${view}: the scroll is not a whole number of rows\`);
    }
  }
  if (specHost) {
    // The sheet of a piece: on the screen, clear of the bar, and held by its line.
    const r = specEl.getBoundingClientRect();
    if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || r.top < nav.offsetHeight - 0.5) issues.push('the sheet of a piece leaves the screen');
    if (specEl.scrollHeight > specEl.clientHeight + 1) issues.push('the sheet of a piece overflows');
    if (!leader.querySelector('polyline')) issues.push('the sheet of a piece has no line');
  }
  // The island: inside the margins, its line whole, clear of the address where that stands.
  {
    const ir = isle.getBoundingClientRect(), nr = navName.getBoundingClientRect(), top = $('.isle-top', isle);
    if (ir.left < margin - 0.5 || ir.right > innerWidth - margin + 0.5) issues.push('the island leaves the margins');
    if (getComputedStyle(navName).visibility !== 'hidden' && nr.right > ir.left - 1) issues.push('the address stands on the island');
    if (top.scrollWidth > top.clientWidth + 1) issues.push(\`the island overflows by \${top.scrollWidth - top.clientWidth}px\`);
  }
  const d = document.documentElement;
  if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) issues.push('the document scrolls');
  body.removeAttribute('data-still');
  return issues;
};
dev.__audit = () => {
  const allowed = new Set(['--paper', '--ink', '--red'].map((v) => { const p = document.createElement('i'); p.style.color = \`var(\${v})\`; body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; }));
  const bad = new Map<string, number>();
  const note = (el: Element, what: string) => { const k = \`\${el.tagName.toLowerCase()}.\${(el.getAttribute('class') ?? '').split(' ')[0]}: \${what}\`; bad.set(k, (bad.get(k) ?? 0) + 1); };
  const solid = (c: string) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent' || allowed.has(c);
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('body, body *'))) {
    // (another product drawn in its own material, as a film or a live site shows it: DOS's design system, dossystem.ts)
    if (!el.getClientRects().length || el.closest('iframe, .ds-host')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') continue;
    if (cs.opacity !== '1') note(el, \`opacity \${cs.opacity}\`);
    if (!solid(cs.color)) note(el, \`colour \${cs.color}\`);
    if (!solid(cs.backgroundColor)) note(el, \`ground \${cs.backgroundColor}\`);
    if (cs.backgroundImage !== 'none') note(el, 'background image');
    if (cs.boxShadow !== 'none') note(el, 'shadow');
    if (cs.textShadow !== 'none') note(el, 'text shadow');
    if (cs.filter !== 'none') note(el, 'filter');
    if (cs.mixBlendMode !== 'normal') note(el, 'blend');
    if (cs.fontWeight !== '400') note(el, \`weight \${cs.fontWeight}\`);
    for (const s of ['Top', 'Right', 'Bottom', 'Left'] as const) if (parseFloat(cs[\`border\${s}Width\`]) > 0 && !solid(cs[\`border\${s}Color\`])) note(el, \`border \${cs[\`border\${s}Color\`]}\`);
  }
  // A page in ink is dark: its paper must be near black.
  if (body.dataset.tone === 'ink') {
    const p = document.createElement('i'); p.style.color = 'var(--paper)'; body.appendChild(p);
    const [r, g, b] = (getComputedStyle(p).color.match(/\\d+/g) ?? ['255', '255', '255']).map(Number); p.remove();
    if (r + g + b > 90) bad.set(\`the ink page's paper is not dark (\${r}, \${g}, \${b})\`, 1);
  }
  return Array.from(bad, ([k, n]) => \`\${k} ×\${n}\`);
};
`;export{e as default};