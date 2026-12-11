var e=`// ─────────────────────────────────────────────────────────────────────────────
// Ask: a conversation about this site, with no model behind it. Everything it says is read from content.ts, which is
// laid out here as a graph: the cases and their parts, the places he worked (with their years), the studies and films
// on Work, the apps KUROKO made and their flows, the tools the cases name, the kinds of work, and every sentence the
// site prints, each with where it stands. A question is folded (case, accents; English and Portuguese alike) and read
// three ways at once: what it names (a case, a part, a place, a study, an app, a tool, a kind, a year, a number, "the
// second one", "it"), what it asks of it (what, when, which role, with whom, what it changed, why, how, with what, how
// many, which is newer, how they compare) and whether it asks for something to be done (open, play, show, take me).
// The answer is planned from that: facts read off the graph and set in a sentence, rows that act, and, where a thing is
// asked for, the thing done. What the graph has no field for is answered with the site's own sentence, quoted, and a
// way to the place it stands. What the site does not say, it says it does not say. Nothing is made up. What is not a
// question of the site at all (a greeting, "are you an AI?", the time, a sum, a joke, the weather) is asktalk.ts's:
// answered where it truly can be, and otherwise turned, kindly and with some play, back to the one subject kept here
// (Braz, 2026-11-28: "quase como um LLM mas sem AI… tudo com humor e carinho"). What he thinks is answered with his own
// sentences, from the pieces Articles keeps (ask-said.json, read when the line is first used).
// ─────────────────────────────────────────────────────────────────────────────
import { resume, kit as KIT, cases, story, site, notes, experiments, work, live, articles, contact, people, type Article, type CaseId, type Section } from './content';
import { GLOSS } from './askself';
import { bankIntent, bankFollow, bankControl, bankSay, bankAnother, bankRefs, bankFallback, bankCare, BANK_ENGINE, bankGroup } from './askbank';
import { chat, away, subjectOf, langOf, type Kit, type Lang } from './asktalk';
import { BOOKS } from './asklines';
import { introOf, calc, AGENT, SAME, SKY, oneOf, type Who } from './askagent';
import { think, finish, type World, type Mind, type Thought } from './askmind';
import { PT_EN } from './asklex';

export type Persona = 'recruiter' | 'director' | 'visitor';
/** What a row (or the answer itself) does. */
export type Act =
  | { k: 'case'; id: CaseId; sec?: string }
  | { k: 'stop'; id: 'about' | 'work' | 'experience' | 'contact' }
  | { k: 'work' }
  | { k: 'articles' }
  | { k: 'article'; id: string }
  | { k: 'contact' }
  | { k: 'url'; href: string }
  | { k: 'live'; id: string }
  | { k: 'study'; key: string }
  | { k: 'flow'; g: number; j: number }
  | { k: 'persona'; p: Persona }
  | { k: 'back' }
  | { k: 'home' }
  | { k: 'ask'; q: string };
/** A row of an answer: what it is, a few words on it, and what pressing it does. */
export interface Row { t: string; d?: string; act: Act }
/** \`joke\`: an aside, off the subject. \`meta\`: said of the answer before it ("say that again", "are you sure?"), which
    stays the answer in hand. */
export interface Reply { say: string; rows?: Row[]; go?: Act; joke?: boolean; meta?: boolean; persona?: Persona; /** the line's earlier answers are taken away */ clear?: boolean;
  /** what it really looked through for this answer, said in one short line (askagent: "how did you find that?") */ trail?: string;
  /** asked in Portuguese and framed in it already (askpt.ts, askmind.ts): the site's English stands in it as quotation */ framed?: boolean }
/** What an answer was found with: the names its question gave (or the conversation lent), where it looked, how many of
    the site's sentences it weighed, whether the words were its own lines or his, and how long it took. */
export interface Trail { found: string[]; ctx?: string; looked: string[]; read: number; own?: 'talk' | 'his'; ms: number; worked?: boolean; /** who said they are asking, kept */ noted?: string; /** an aside that quotes him: where the quote stands */ quoted?: string; /** what it did besides looking (askmind.ts): counted, compared, answered in turn */ did?: string }
/** What the conversation is about now: the last thing named, so "when?", "who else?" and "open it" land on it. */
export type Focus =
  | { k: 'case'; id: CaseId }
  | { k: 'part'; id: CaseId; sec: string }
  | { k: 'place'; i: number }
  | { k: 'study'; key: string }
  | { k: 'app'; g: number };
/** What the conversation keeps: who is asking, what was last spoken of, the rows last offered (for "the second one"),
    the list last given (for "more"), where the visitor came from. */
export interface AskState {
  persona?: Persona; from?: CaseId; told: Set<string>;
  last?: { id?: CaseId; topic?: string; terms?: string[]; page?: number };
  focus?: Focus; rows?: Row[]; list?: { rows: Row[]; label: string; page: number };
  // the talk around the facts (asktalk.ts): the language of the last question, a name given, the first question and
  // how many were asked, how many in a row were off the subject, a knock at the door or a riddle left open, what was
  // offered last, and which lines of each pool were already said
  lang?: Lang; name?: string; first?: string; count?: number; off?: number; kk?: number; riddle?: string; lastKind?: string; sug?: number;
  bag?: Record<string, number[]>; lastOf?: Record<string, number>;
  // what was said last (for "say that again", "shorter", "where does it say that"), a question it offered to answer
  // (for "yes"), what it asked the visitor, a quiz left open, and whether it has said the site is written in English
  /** how long the last answer took to find, in milliseconds */ took?: number;
  pair?: [CaseId, CaseId]; prev?: { q: string; say: string; rows?: Row[]; joke?: boolean }; offer?: string; asked?: string; quiz?: { name: string; fig: string }; enTold?: boolean;
  /** the answer bank's last answer (askbank.ts) and the question it was given on, for its follow-ups */ bank?: { id: string; n: number };
  /** (askagent.ts) who said they are asking; what the last answer was found with; what it has said (not to say it
      twice word for word); the language the next answer is asked in; its own lines' last picks */
  who?: Who; trail?: Trail; said?: string[]; langNext?: Lang; picks?: Record<string, number>;
  /** (askmind.ts) the conversation as it went: the things spoken of in turn, the last question and its shape */ mind?: Mind;
}

// ── Words ─────────────────────────────────────────────────────────────────────

/** Lower case, no accents, no punctuation but what a sum or a name needs. */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[’'\`]/g, '').replace(/[_/]/g, ' ').replace(/[^a-z0-9+\\-*.#& ]+/g, ' ').replace(/\\s+/g, ' ').trim();
const plain = (w: string) => w.replace(/[.]+$/, '');
/** The plural off, so 'cases' finds 'case' and 'marcas' finds 'marca'. */
const stem = (w: string) => (w.length > 4 && w.endsWith('ies') ? \`\${w.slice(0, -3)}y\` : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const words = (s: string) => fold(s).split(' ').map(plain).filter(Boolean);
/** Words that carry no subject, English and Portuguese: dropped before the index is read. */
const STOP = new Set(\`a an the of to in on for and or is are was were be been being do does did done he his him braz de pina you your
  i me my we us our it its this that these those what which who whom how why when where can could would should will about with from by at as
  any some show tell give please let lets see look find want like get got have has had there here than then also just really very more most
  o os as da do das dos em no na nos nas um uma uns umas e ou que qual quais quem como por porque quando onde ele dele seu sua seus suas
  voce eu mim meu minha com para pra pro sobre mais muito tem ter teve foi era ser esta este essa esse isso me mostra mostre quero queria
  gostaria pode poderia fala fale algo alguma algum coisa coisas trabalho work works worked working job design designer project projects
  case cases projeto projetos one ones thing things stuff specifically especificamente exactly exatamente particular
  actually sentence frase briefly brevemente resumidamente nutshell tldr
  if so too am im hes shes dont doesnt didnt isnt arent wasnt cant wont whats thats theres not ever still yet into out up over under again
  because while but they them their she her whose much many few each both own same such only anything something everything
  ja la aqui ali so tambem ate entre sem mas se ao aos pela pelo num numa eles elas vc ta tinha vai vou sao estao estava foram faz fez
  nao sim tudo qualquer\`.split(/\\s+/));
/** A word's subject: nothing where the word carries none (read before the plural comes off: 'does' is not 'doe'). */
const subjects = (ws: string[]) => ws.filter((w) => !STOP.has(w)).map(stem).filter((w) => !STOP.has(w));

/** How far two words are, letter by letter (a swap counts once). */
function dist(a: string, b: string, cap = 2): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let low = cap + 1;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      low = Math.min(low, d[i][j]);
    }
    if (low > cap) return cap + 1;
  }
  return d[a.length][b.length];
}
/** A typed word is this word: the same, or, past four letters, one letter off (two past seven). */
const near = (typed: string, word: string) => typed === word || (typed.length > 4 && word.length > 4 && dist(typed, word, typed.length > 7 ? 2 : 1) <= (typed.length > 7 ? 2 : 1));
/** A sentence that says what the first try was; one that says what broke; and one that says what would not work. */
const FIRST_TRY = /\\b(my|our|the) first (\\w+ )?(version|agent|covers?|print|pass|try|build|attempt|draft|prototype)\\b/i;
const FAILED = new RegExp(\`\${FIRST_TRY.source}|\\\\bwent wrong\\\\b|\\\\bfailed\\\\b|\\\\bbroke\\\\b\`, 'i');
const FELL = /\\b(didn[’']t|wouldn[’']t|couldn[’']t|never (followed|worked|shipped)|still (marked )?blocked|still missing|ugly|several tries|too (slow|heavy|many|much))\\b/i;
/** A month as it is asked for, in the order of MONTHS, and as Portuguese writes it. */
const MONTH_ASK: Array<[string[], string]> = [[['january', 'janeiro'], 'janeiro'], [['february', 'fevereiro'], 'fevereiro'], [['march', 'marco'], 'março'], [['april', 'abril'], 'abril'], [['may', 'maio'], 'maio'], [['june', 'junho'], 'junho'], [['july', 'julho'], 'julho'], [['august', 'agosto'], 'agosto'], [['september', 'setembro'], 'setembro'], [['october', 'outubro'], 'outubro'], [['november', 'novembro'], 'novembro'], [['december', 'dezembro'], 'dezembro']];
/** 'a', 'a and b', 'a, b and c'. */
const and = (xs: string[], w = 'and') => (xs.length < 2 ? xs.join('') : \`\${xs.slice(0, -1).join(', ')} \${w} \${xs[xs.length - 1]}\`);
const NUMW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = (n: number, one: string, many = \`\${one}s\`) => \`\${n < NUMW.length ? NUMW[n] : n} \${n === 1 ? one : many}\`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A label in running text: 'Product and UX' → 'product and UX'; 'AI' and '3D' stay as they are. */
const low = (s: string) => s.replace(/\\b[A-Z](?=[a-z])/g, (m) => m.toLowerCase());
const end = (s: string) => (/[.!?”]$/.test(s.trim()) ? s.trim() : \`\${s.trim()}.\`);
/** A place's words, as Experience says them: in his voice, so quoted, where they say I or we. */
const told = (t: string) => (/\\b(I|my|we|our)\\b/.test(t) ? \`“\${end(t)}”\` : end(t));
const clean = (s: string) => s.replace(/\\{\\{[^|}]+\\|([^}]+)\\}\\}/g, '$1');

// ── The graph: what the site holds, by name ───────────────────────────────────

const NOW = 2026;
const year = (s?: string) => Number(s?.match(/(19|20)\\d\\d/)?.[0] ?? 0);
const metaOf = (id: CaseId, k: string) => cases[id].meta.find(([key]) => key === k)?.[1];
const CASES = Object.keys(cases) as CaseId[];
/** Who it was made for: its company, or where it says it was made (Personal, a design exercise). */
const orgOf = (id: CaseId): string => cases[id].company ?? (id.startsWith('tools/') ? 'Personal' : cases[id].where ?? metaOf(id, 'For')?.split(',')[0] ?? '');
const personal = (id: CaseId) => /personal|experiment/i.test(orgOf(id)) || id.startsWith('tools/') || /personal|experiment/i.test(cases[id].where ?? '');
const scopeOf = (id: CaseId) => cases[id].scope ?? metaOf(id, 'Scope') ?? '';
const yearsOf = (id: CaseId) => metaOf(id, 'Years') ?? cases[id].sections.find((s) => s.year)?.year ?? metaOf(id, 'Status') ?? '';
const roleOf = (id: CaseId) => metaOf(id, 'Role') ?? '';
const yearOf = (id: CaseId) => year(yearsOf(id)) || year(cases[id].sections.map((s) => s.year ?? '').join(' '));
const partsOf = (id: CaseId) => (cases[id].sections.length < 2 ? [] : cases[id].sections);
const partOf = (id: CaseId, sec: string) => cases[id].sections.find((s) => s.id === sec);

/** Other names a case is asked for by: its words, its company's, what people call it. */
const ALIAS: Record<string, string[]> = {
  'uber/rebrand': ['rebrand', 'uber rebrand', 'uber 2018', 'rebranding uber', 'uber brand', 'uber identity', 'uber wordmark', 'wordmark', 'uber move', 'rebranding', 'identidade da uber', 'marca da uber'],
  'uber/77things': ['77 things', '77things', 'seventy seven things', '77 coisas', 'the uber book', 'design book uber'],
  'uber/money': ['uber money', 'uber card', 'money card', 'uber credit card', 'cartao da uber', 'uber debit'],
  'uber/beacon': ['beacon', 'uber beacon', 'the beacon'],
  'tools/kodo7': ['kodo', 'kodo7', 'kodo 7', 'kodo-7', 'sci-fi textures', 'texture generator'],
  'tools/3tonic': ['3tonic', 'tritonic', '3 tonic', 'chord instrument', 'chords app'],
  'tools/gryd8': ['gryd8', 'gryd', 'grid8', 'gryd 8', 'grid tool'],
  deck: ['deck', 'monetization deck', 'deck kit', 'deck template', 'presentation', 'presentations', 'slides', 'apresentacao', 'apresentacoes', 'montador de deck'],
  kuroko: ['kuroko', 'kuroko 01', 'studio b', 'his agent', 'design agent', 'the agent', 'ai agent', 'agente'],
  a79: ['a79', 'a 79', 'a_79', 'the character'],
  dos: ['dos', 'reading companion', 'reading app', 'app de leitura', 'the reading app'],
  dotetsu: ['dotetsu', 'brz3d', 'the 3d tool', '3d studio', 'ferramenta 3d'],
};
/** KUROKO's apps, in the order its parts tell them: their names, what each is for, their flows, their part. */
/** A part of KUROKO's flows, as its stage lists them (content.ts): the names it plays them by, in that order. */
const stageFlows = (sec: string): string[] => partOf('kuroko', sec)?.media.find((m) => m.diagram === 'ui-stage')?.stage?.groups.flatMap(([, ws]) => ws.map((w) => w.name)) ?? [];
const APPS: Array<{ name: string; alias: string[]; kind: string; flows: string[]; sec: string }> = [
  { name: 'Kizami 16', alias: ['kizami', 'kizami 16', 'sequencer', 'music app'], kind: 'composes a phrase on four tracks', sec: 'kizami' },
  { name: 'Yurumi 01', alias: ['yurumi', 'yurumi 01', 'travel app'], kind: 'replans a day around a booking that cannot move', sec: 'yurumi' },
  { name: 'Awase 2', alias: ['awase', 'awase 2', 'feelings app', 'journal app'], kind: 'keeps a feeling in a private journal', sec: 'awase' },
  { name: 'Dos', alias: [], kind: 'is a reading companion', sec: 'dos' },
].map((a) => ({ ...a, flows: stageFlows(a.sec) }));
/** The places he worked, from the story's route (with their years) and its chapters (with what was done there). */
interface Place { id: string; name: string; role: string; from: number; to: number; now?: boolean; cases: CaseId[]; text: string; when: string; alias: string[] }
const ROUTE = (story.route?.stops ?? []) as Array<{ id: string; name: string; role: string; from: number; to: number; now?: boolean; projects: string[] }>;
const PLACE_ALIAS: Record<string, string[]> = {
  now: ['microsoft ai', 'mai', 'monetization', 'monetisation', 'microsoft ai monetization', 'his current job', 'current company'],
  nubank: ['nubank', 'nu bank', 'nu'],
  microsoft: ['microsoft', 'msft'],
  ebay: ['ebay', 'e bay'],
  uber: ['uber'],
  brbauen: ['br bauen', 'brbauen', 'bauen', 'br/bauen', 'his studio', 'the studio he founded', 'his own studio'],
  start: ['puc goias', 'puc', 'goias', 'brazil', 'brasil', 'school', 'university', 'faculdade', 'agency', 'newspaper'],
};
const PLACES: Place[] = ROUTE.map((st) => {
  const ch = story.chapters.find((c) => c.id === st.id);
  return { id: st.id, name: st.id === 'now' ? 'Microsoft AI' : ch?.title ?? st.name, role: st.role, from: st.from, to: st.to, now: st.now, cases: st.projects.filter((x): x is CaseId => x in cases), text: clean((st.id === 'nubank' ? notes.nubank?.text : undefined) ?? ch?.text ?? ''), when: ch?.when ?? String(st.from), alias: PLACE_ALIAS[st.id] ?? [fold(st.name)] };
});
const placeOf = (id: string) => PLACES.findIndex((p) => p.id === id);
const yearsAt = (p: Place) => (p.now ? \`\${p.from} to now\` : \`\${p.from} to \${p.to}\`);
const spanAt = (p: Place) => Math.max(1, (p.now ? NOW : p.to) - p.from);

/** Kinds of work, every word they are asked for by, and the words of the site that show them. */
const KINDS: Array<{ k: string; label: string; pt: string; ask: string[]; finds: string[]; scope: string[]; not?: string[] }> = [
  { k: 'brand', label: 'Identity and brand', pt: 'identidade e marca', ask: ['brand', 'branding', 'identity', 'identidade', 'logo', 'logotipo', 'logomarca', 'marca', 'mark', 'wordmark', 'rebrand', 'visual identity', 'identidade visual', 'brand identity', 'brand design', 'logotype', 'identities', 'id visual', 'design de marca', 'identidades'], finds: ['brand', 'identity', 'wordmark', 'mark', 'logo', 'naming', 'system'], scope: ['identity', 'brand'] },
  { k: 'type', label: 'Type', pt: 'tipografia', ask: ['type', 'typography', 'typeface', 'font', 'fonte', 'tipografia', 'lettering', 'letter', 'letra', 'kerning', 'typefaces', 'type design', 'typographic', 'tipografico', 'tipografica', 'tipos', 'design de tipos'], finds: ['type', 'typeface', 'alphabet', 'letter', 'move', 'pxl', 'hierarchy', 'cut into'], scope: ['type', 'typeface', 'generative type'], not: ['type of', 'kind of', 'tipo de'] },
  { k: 'motion', label: 'Motion and film', pt: 'motion e filme', ask: ['motion', 'animation', 'animated', 'animacao', 'film', 'filme', 'video', 'movie', 'movimento', 'motion design', 'motion graphics', 'mograph', 'animacoes', 'animate', 'animates', 'anima', 'animado'], finds: ['film', 'motion', 'light', 'launch', 'summit', 'portraits'], scope: ['film', 'motion', 'light'] },
  { k: '3d', label: '3D and renders', pt: '3D e renders', ask: ['3d', 'render', 'cgi', 'cad', 'model', 'modeling', 'modelling', 'modelagem', 'cinema 4d', 'c4d', 'redshift', 'blender', 'objects', 'objetos', 'renders', 'rendering', 'three dimensional', 'tridimensional', '3d modeling', 'modelagem 3d', 'renderizacao'], finds: ['model', 'render', 'surface', 'cad', 'objects', 'material', 'mesh', 'geometry', 'study'], scope: ['model', 'surface', '3d', 'cad', 'product cad'] },
  { k: 'product', label: 'Product and UX', pt: 'produto e UX', ask: ['product', 'produto', 'ui', 'ux', 'interface', 'app', 'apps', 'aplicativo', 'mobile', 'ios', 'web', 'usability', 'flow', 'fluxo', 'product design', 'ux design', 'ui design', 'prototype', 'prototyping', 'prototypes', 'prototipo', 'prototipar', 'interaction design', 'design de interacao', 'design de produto', 'usabilidade', 'digital products', 'produtos digitais'], finds: ['product', 'interface', 'ux', 'app', 'flow', 'screen', 'prototype'], scope: ['product', 'interface', 'ux', 'apps', 'app'] },
  { k: 'system', label: 'Design systems', pt: 'design systems', ask: ['design system', 'systems', 'sistemas', 'sistema', 'tokens', 'components', 'componentes', 'guidelines', 'library', 'design systems', 'design tokens', 'component library', 'style guide', 'styleguide', 'guia de estilo', 'sistemas de design', 'sistema de design'], finds: ['system', 'tokens', 'grid', 'layout', 'colour', 'surfaces'], scope: ['system'] },
  { k: 'ai', label: 'AI', pt: 'IA', ask: ['ai', 'ia', 'agent', 'agents', 'agentic', 'llm', 'gpt', 'artificial intelligence', 'inteligencia artificial', 'assistant', 'machine learning', 'generative ai', 'agentes', 'llms', 'genai', 'gen ai', 'prompting', 'prompts', 'ia generativa'], finds: ['ai', 'agent', 'copilot', 'assistant', 'kuroko', 'monetization'], scope: ['ai agent', 'ai assistant', 'ai'] },
  { k: 'print', label: 'Print, books and packaging', pt: 'impressos, livros e embalagem', ask: ['physical', 'fisico', 'fisicos', 'fisica', 'tangible', 'print', 'impresso', 'book', 'livro', 'editorial', 'packaging', 'embalagem', 'box', 'caixa', 'card', 'cartao', 'publication', 'poster', 'cartaz'], finds: ['book', 'press', 'print', 'packaging', 'box', 'card', 'poster'], scope: ['print', 'packaging', 'book'] },
  { k: 'campaign', label: 'Campaigns', pt: 'campanhas', ask: ['campaign', 'campanha', 'advertising', 'publicidade', 'ads', 'launch', 'lancamento', 'marketing'], finds: ['campaign', 'launch', 'advertising', 'summit'], scope: ['campaign'] },
  { k: 'illustration', label: 'Illustration', pt: 'ilustração', ask: ['illustration', 'illustrations', 'ilustracao', 'ilustracoes', 'drawing', 'desenho'], finds: ['illustration', 'musea', 'drew'], scope: ['illustration'] },
  { k: 'code', label: 'Tools he built, in code', pt: 'ferramentas que ele programou', ask: ['tools he made', 'ferramentas que ele criou', 'programou', 'coded', 'code', 'coding', 'codigo', 'programming', 'programar', 'programador', 'programacao', 'codar', 'coda', 'developer', 'frontend', 'front end', 'engineering', 'javascript', 'typescript', 'three.js', 'webgl', 'tools he built', 'ferramentas que ele fez'], finds: ['code', 'instrument', 'generators', 'workshop', 'tool'], scope: ['code'] },
  { k: 'research', label: 'Research', pt: 'pesquisa', ask: ['research', 'pesquisa', 'interviews', 'insight', 'insights', 'user research', 'discovery'], finds: ['research', 'heard', 'brief'], scope: ['research'] },
  { k: 'naming', label: 'Naming', pt: 'naming', ask: ['naming', 'names', 'brand name', 'nomes', 'naming a'], finds: ['name', 'naming'], scope: ['naming'] },
  { k: 'generative', label: 'Generative work', pt: 'trabalho generativo', ask: ['generative', 'generativo', 'procedural', 'particles', 'particulas', 'algorithm'], finds: ['generative', 'generators', 'particles', 'seed', 'poster'], scope: ['generative'] },
];

/** Tools a case says it was made with: only what its own sentences name. */
const TOOLS: Array<{ name: string; alias: string[] }> = [
  ['Cinema 4D', 'cinema 4d|c4d|cinema4d'], ['Redshift', 'redshift'], ['Octane', 'octane'], ['Substance 3D Painter', 'substance 3d painter|substance painter|substance'],
  ['Cartwheel', 'cartwheel'], ['Blender', 'blender'], ['Claude Code', 'claude code'], ['Claude', 'claude|anthropic'], ['VS Code', 'vs code|vscode|visual studio code'],
  ['Figma', 'figma'], ['After Effects', 'after effects'], ['Photoshop', 'photoshop'], ['Illustrator', 'illustrator'], ['Three.js', 'three.js|threejs|three js'],
  ['React', 'react'], ['Swift', 'swift|swiftui'], ['Xcode', 'xcode'], ['Electron', 'electron'], ['WebGL', 'webgl'], ['Fluent Flex', 'fluent flex|fluent'],
  ['Manifold', 'manifold'], ['QuadriFlow', 'quadriflow'], ['xatlas', 'xatlas'], ['Readymag', 'readymag'], ['GitHub Copilot', 'github copilot'], ['Copilot', 'copilot'], ['Unreal Engine', 'unreal engine|unreal'],
  // (his list, 2026-11-29: content.ts, kit)
  ['Premiere Pro', 'premiere pro|premiere|adobe premiere'], ['Plasticity', 'plasticity'], ['Lovable', 'lovable'],
].map(([name, a]) => ({ name, alias: a.split('|') }));
/** The group of his list a tool is in (content.ts, kit), and the others in it. */
const kitOf = (name: string) => { const g = KIT.find((x) => x.list.includes(name)); return g ? { k: g.k, others: g.list.filter((t) => t !== name) } : undefined; };
/** His list, said: each group with what it is for. */
const kitSaid = (pt: boolean) => KIT.map((g) => \`\${and(g.list, pt ? 'e' : 'and')} \${pt ? ({ 'AI and code': 'em AI e código', Design: 'em design', '3D': 'em 3D' } as Record<string, string>)[g.k] ?? \`em \${g.k}\` : \`for \${g.k === 'AI and code' ? 'AI and code' : g.k === '3D' ? '3D' : g.k.toLowerCase()}\`}\`).join('; ');

// ── Every sentence the site prints, with where it stands ─────────────────────

interface Sent { s: string; id?: CaseId; sec?: string; field: string; label: string; act: Act; w: Map<string, number>; len: number }
const SENTS: Sent[] = [];
const split = (t?: string) => clean(t ?? '').split(/(?<=[.!?”])\\s+(?=[A-Z“‘0-9])/).map((x) => x.trim()).filter((x) => x.length > 12);
function addSent(s: string, at: Omit<Sent, 's' | 'w' | 'len'>): void {
  const w = new Map<string, number>(); let len = 0;
  for (const t of subjects(words(s))) { w.set(t, (w.get(t) ?? 0) + 1); len++; }
  if (len) SENTS.push({ s, ...at, w, len });
}
for (const id of CASES) {
  const c = cases[id], name = c.name, top: Act = { k: 'case', id };
  for (const s of split(c.description)) addSent(s, { id, field: 'description', label: name, act: top });
  for (const sec of c.sections) {
    const at: Act = partsOf(id).length ? { k: 'case', id, sec: sec.id } : top, label = partsOf(id).length ? \`\${name}, “\${sec.title}”\` : name;
    const put = (t: string | undefined, field: string) => { for (const s of split(t)) addSent(s, { id, sec: sec.id, field, label, act: at }); };
    put(sec.line, 'line'); put(sec.blurb, 'blurb');
    for (const t of sec.text ?? []) put(t, 'text');
    for (const [k, v] of Object.entries(sec.overview ?? {})) put(v, k);
    if (sec.quote) put(sec.quote[0], 'quote');
    put(sec.credits, 'credits');
    for (const [title, rows] of sec.lists ?? []) for (const [a, b] of rows) addSent(\`\${a}: \${b}.\`, { id, sec: sec.id, field: \`list:\${title}\`, label, act: at });
    for (const [n, k] of sec.impact ?? []) addSent(\`\${n} \${k}.\`, { id, sec: sec.id, field: 'impact', label, act: at });
  }
}
PLACES.forEach((p) => { for (const s of split(p.text)) addSent(s, { field: 'place', label: p.name, act: { k: 'stop', id: 'experience' } }); });
for (const e of experiments) if (e.about) addSent(e.about.text, { field: 'study', label: e.title, act: { k: 'study', key: \`s/\${e.id}\` } });
for (const p of work.pieces) addSent(p.note, { field: 'piece', label: p.title ?? p.media.caption, act: { k: 'study', key: \`p/\${p.key}\` } });
for (const l of live) for (const s of split(l.line)) addSent(s, { field: 'site', label: l.name, act: l.path ? { k: 'live', id: l.id } : { k: 'work' } });
for (const it of (story.notes?.items ?? []) as Array<{ k: string; text: string }>) for (const s of split(clean(it.text))) addSent(s, { field: 'practice', label: \`Practice, \${low(it.k)}\`, act: { k: 'stop', id: 'about' } });
for (const s of split(clean(story.lead))) addSent(s, { field: 'about', label: 'About', act: { k: 'stop', id: 'about' } });
// About's parts: what he does now and how he works (the page itself opens on them)
for (const pt of contact.parts) for (const t of pt.text) for (const s of split(clean(t))) addSent(s, { field: 'about', label: \`About, \${low(pt.k)}\`, act: { k: 'contact' } });
const SN = SENTS.length, SDF = new Map<string, number>();
for (const x of SENTS) for (const t of x.w.keys()) SDF.set(t, (SDF.get(t) ?? 0) + 1);
const AVG = SENTS.reduce((n, x) => n + x.len, 0) / Math.max(1, SN);
const SVOCAB = [...SDF.keys()];
const sidf = (t: string) => Math.log(1 + (SN - (SDF.get(t) ?? 0) + 0.5) / ((SDF.get(t) ?? 0) + 0.5));
/** The site's words a typed word stands for: itself, or the nearest few if it is not printed anywhere. */
function vocab(x: string): Array<[string, number]> {
  const s = stem(x);
  if (SDF.has(s)) return [[s, 1]];
  // (a Portuguese word of the trade, as the site prints it in English: asklex.ts)
  const en = PT_EN[s] ?? PT_EN[x];
  if (en && SDF.has(stem(en))) return [[stem(en), 0.9]];
  if (s.length < 5) return [];
  return SVOCAB.filter((v) => near(s, v)).slice(0, 3).map((v): [string, number] => [v, 0.8]);
}
/** Sentences for some words, best first (BM25), within what \`only\` keeps. */
/** What the answer in hand has looked through (askagent.ts): its sentences weighed, counted as they are. */
const SEEN = { read: 0 };
function sentences(terms: Array<[string, number]>, only?: (x: Sent) => boolean): Array<[Sent, number]> {
  const out: Array<[Sent, number]> = [];
  for (const x of SENTS) {
    if (only && !only(x)) continue;
    SEEN.read++;
    let s = 0, hit = 0;
    for (const [t, k] of terms) { const f = x.w.get(t); if (!f) continue; hit++; s += k * sidf(t) * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (x.len / AVG)))); }
    if (s > 0) out.push([x, s * (1 + 0.3 * (hit - 1)) * (x.field === 'credits' ? 0.6 : x.field === 'practice' ? 0.8 : 1)]);
  }
  return out.sort((a, b) => b[1] - a[1]);
}

// ── Reading a question ────────────────────────────────────────────────────────

interface Q { raw: string; f: string; ws: string[]; terms: string[]; alt?: Q[] }
const read = (raw: string): Q => { const ws = words(raw); return { raw, f: \` \${ws.join(' ')} \`, ws, terms: subjects(ws) }; };
/** A phrase in the question, word after word, each word as forgiving as a word alone. */
const phrase = (q: Q, x: string) => {
  if (q.f.includes(\` \${x} \`)) return true;
  const xs = x.split(' ');
  for (let i = 0; i + xs.length <= q.ws.length; i++) if (xs.every((w, k) => near(q.ws[i + k], w) || (w.length > 3 && stem(q.ws[i + k]) === stem(w)))) return true;
  return false;
};
/** One of these words or phrases is in the question, exactly (for words a typo would turn into others: 'resumo', 'studies'). */
const exact0 = (q: Q, list: string[]) => list.some((x) => (x.includes(' ') ? q.f.includes(\` \${x} \`) : q.ws.includes(x)));
/** (a question that says his name is also read with "he" and "ele" in its place: \`alt\`) */
const exact = (q: Q, list: string[]) => exact0(q, list) || !!q.alt?.some((a) => exact0(a, list));
/** One of these words or phrases is in the question (a word past four letters may be one letter off). */
const any0 = (q: Q, list: string[]) => list.some((x) => (x.includes(' ') ? phrase(q, x) : q.ws.some((w) => near(w, x) || (x.length > 3 && stem(w) === stem(x)))));
const any = (q: Q, list: string[]) => any0(q, list) || !!q.alt?.some((a) => any0(a, list));
/** Words that put a question in the present, and words that ask for a job: together, a question about him today. */
const NOW_WORDS = ['now', 'right now', 'current', 'currently', 'today', 'these days', 'nowadays', 'at the moment', 'presently', 'at present', 'agora', 'atual', 'atualmente', 'hoje', 'hoje em dia', 'no momento', 'nos dias de hoje'];
const JOB_WORDS = ['role', 'roles', 'job', 'position', 'title', 'occupation', 'employer', 'cargo', 'funcao', 'emprego', 'profissao', 'ocupacao', 'what does he do', 'what is he doing', 'whats he doing', 'what he does', 'where does he work', 'where is he working', 'who does he work for', 'o que ele faz', 'o que ele esta fazendo', 'onde ele trabalha', 'onde trabalha', 'pra quem ele trabalha', 'para quem ele trabalha'];
/** Every name in the question, longest first, none inside another. */
function names<T>(q: Q, table: Array<[string, T]>): Array<{ v: T; at: number; len: number }> {
  const hits: Array<{ v: T; at: number; len: number }> = [];
  for (const [alias, v] of table) {
    const a = fold(alias); if (!a) continue;
    const xs = a.split(' ');
    for (let i = 0; i + xs.length <= q.ws.length; i++) {
      const ok = xs.every((w, k) => q.ws[i + k] === w || (w.length > 4 && near(q.ws[i + k], w)));
      if (ok) hits.push({ v, at: i, len: a.length });
    }
  }
  hits.sort((x, y) => y.len - x.len);
  const taken: boolean[] = [], out: typeof hits = [];
  for (const h of hits) {
    const n = h.len, span = fold(table.find(([, v]) => v === h.v)?.[0] ?? '').split(' ').length || 1;
    if (Array.from({ length: span }, (_, k) => taken[h.at + k]).some(Boolean)) continue;
    for (let k = 0; k < span; k++) taken[h.at + k] = true;
    if (!out.some((o) => o.v === h.v)) out.push(h);
    void n;
  }
  return out.sort((x, y) => x.at - y.at);
}

/** Every name in the question, across every kind of thing, the longest first, none inside another: "copilot dock" is
    the study, not the part called Copilot; a name a place and a case share keeps both. */
type Hit = { k: 'case' | 'part' | 'study' | 'app' | 'place' | 'live' | 'tool'; v: unknown; at: number; span: number };
const ORDER_K: Hit['k'][] = ['study', 'part', 'app', 'case', 'place', 'live', 'tool'];
/** (the names of the last few questions, kept: one turn reads the same words several times over, askmind.ts) */
const LINKED = new Map<string, Hit[]>();
function link(q: Q): Hit[] {
  const was = LINKED.get(q.f);
  if (was) return was;
  const tables: Array<[Hit['k'], Array<[string, unknown]>]> = [['case', CASE_NAMES], ['part', PART_NAMES], ['study', STUDY_NAMES], ['app', APP_NAMES], ['place', PLACE_NAMES], ['live', LIVE_NAMES], ['tool', TOOL_NAMES]];
  const hits: Array<Hit & { len: number }> = [];
  for (const [k, table] of tables) for (const [alias, v] of table) {
    const xs = words(alias), a = xs.join(' '); if (!a) continue;
    for (let i = 0; i + xs.length <= q.ws.length; i++) if (xs.every((w, j) => q.ws[i + j] === w || (w.length > 4 && !KNOWN.has(q.ws[i + j]) && near(q.ws[i + j], w)))) {
      // ("dos" is also Portuguese for "of the": "qual dos dois", "um dos cases", "dos últimos anos" name no case)
      if (a === 'dos' && k === 'case' && (DOS_AFTER.has(q.ws[i + 1] ?? '') || DOS_BEFORE.has(q.ws[i - 1] ?? ''))) continue;
      hits.push({ k, v, at: i, span: xs.length, len: a.length });
    }
  }
  hits.sort((x, y) => y.len - x.len || ORDER_K.indexOf(x.k) - ORDER_K.indexOf(y.k));
  const kept: Array<Hit & { len: number }> = [];
  for (const h of hits) {
    const clash = kept.find((o) => h.at < o.at + o.span && o.at < h.at + h.span);
    // a name two kinds of thing share keeps both: a place and a case of one name, an app and its part ("kizami 16")
    const pairOk = (a: Hit['k'], b: Hit['k']) => (a === 'case' && b === 'place') || (a === 'place' && b === 'case') || (a === 'part' && b === 'app') || (a === 'app' && b === 'part');
    if (clash && !(clash.at === h.at && clash.span === h.span && pairOk(clash.k, h.k))) continue;
    if (kept.some((o) => o.k === h.k && o.v === h.v)) continue;
    kept.push(h);
  }
  const out = kept.sort((x, y) => x.at - y.at);
  if (LINKED.size > 80) LINKED.clear();
  LINKED.set(q.f, out);
  return out;
}

const DOS_AFTER = new Set(['dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'doze', 'cases', 'projetos', 'trabalhos', 'anos', 'ultimos', 'outros', 'seus', 'meus', 'nossos', 'estudos', 'artigos', 'creditos', 'apps', 'quais', 'primeiros', 'mais', 'melhores', 'tempos', 'dias', 'filmes', 'textos']);
const DOS_BEFORE = new Set(['qual', 'quais', 'um', 'uma', 'cada', 'nenhum', 'algum', 'alguns', 'dois', 'tres', 'muitos', 'varios', 'maioria', 'parte', 'resto', 'todos', 'depois', 'antes', 'dentro', 'fora', 'alem', 'metade', 'quantos', 'primeiro', 'ultimo']);
/** Words that mean something by themselves (a kind of work, a question word): never read as a misspelt name. */
const KNOWN = new Set<string>();

/** The words of the questions, by what they ask. */
const ASKS = {
  when: ['when', 'what year', 'which year', 'year', 'date', 'dates', 'how long ago', 'quando', 'que ano', 'qual ano', 'em que ano', 'ano', 'data', 'periodo', 'period'],
  long: ['how long', 'how many years at', 'quanto tempo', 'quantos anos na', 'quantos anos no', 'duration', 'duracao'],
  role: ['role', 'his role', 'what did he do', 'what was his part', 'his part', 'responsible', 'responsibility', 'position', 'title', 'papel', 'funcao', 'o que ele fez', 'qual foi o papel', 'cargo', 'responsavel', 'contribuicao', 'contribution', 'what did braz do', 'his job'],
  team: ['who wrote', 'written by', 'author', 'authors', 'quem escreveu', 'autor', 'team', 'who worked', 'who else', 'with whom', 'credits', 'credit', 'collaborators', 'partners', 'agency', 'equipe', 'com quem', 'quem fez', 'quem mais', 'quem trabalhou', 'quem participou', 'creditos', 'colaboradores', 'parceiros', 'agencia', 'worked with', 'work with', 'made with whom', 'who designed', 'who drew', 'who made', 'who built', 'who did', 'designed by', 'drawn by', 'made by', 'quem desenhou', 'quem criou', 'quem projetou'],
  impact: ['impact', 'result', 'results', 'outcome', 'numbers', 'metrics', 'kpi', 'kpis', 'success', 'what changed', 'resultado', 'resultados', 'impacto', 'numeros', 'metricas', 'sucesso', 'o que mudou', 'deu certo', 'figures'],
  why: ['why', 'problem', 'context', 'challenge', 'brief', 'goal', 'objective', 'porque', 'por que', 'problema', 'contexto', 'desafio', 'objetivo', 'motivo', 'what was the problem', 'point of', 'purpose', 'whats it for', 'what is it for', 'para que serve', 'pra que serve', 'proposito', 'finalidade', 'why does it exist'],
  how: ['how did he', 'how was it', 'how it was', 'process', 'approach', 'method', 'steps', 'how was it made', 'how did they', 'processo', 'abordagem', 'metodo', 'como foi feito', 'como ele fez', 'como foi', 'etapas', 'how does it work', 'como funciona o', 'como funciona a'],
  tools: ['tools', 'tool', 'software', 'stack', 'made with', 'built with', 'technology', 'tech', 'program', 'programs', 'ferramentas', 'ferramenta', 'feito com', 'tecnologia', 'programa', 'programas', 'usou', 'what did he use', 'using what'],
  parts: ['chapters', 'parts', 'sections', 'what is in it', 'contents', 'capitulos', 'partes', 'secoes', 'conteudo', 'what s inside', 'table of contents'],
  status: ['app store', 'play store', 'testflight', 'download', 'install', 'open source', 'is it free', 'is it public', 'baixar', 'instalar', 'status', 'shipped', 'launched', 'released', 'finished', 'in development', 'prototype', 'lancado', 'pronto', 'terminado', 'em desenvolvimento', 'is it live', 'does it run', 'can i try', 'posso testar', 'funciona aqui',
    'real', 'real product', 'actual product', 'exist', 'exists', 'existe', 'can i use it', 'can i buy', 'for sale', 'a venda', 'concept', 'just a concept', 'conceito', 'de verdade', 'funciona', 'existe mesmo'],
  where: ['which company', 'for whom', 'for which company', 'client', 'qual empresa', 'para quem', 'para qual empresa', 'cliente', 'who is it for', 'who is this for', 'who its for', 'who uses it', 'who is the audience', 'audience', 'for who', 'pra quem', 'quem usa'],
  count: ['how many', 'number of', 'quantos', 'quantas', 'numero de', 'how much work', 'count'],
  compare: ['compare', 'comparison', 'versus', 'vs', 'difference', 'differences', 'differ', 'diferenca', 'diferencas', 'comparar', 'compara', 'contra', 'or which'],
  recommend: ['best', 'where to start', 'where should i start', 'recommend', 'should i see', 'should i look', 'highlight', 'highlights', 'favorite', 'favourite', 'top', 'melhor', 'melhores', 'comecar', 'por onde', 'recomenda', 'destaque', 'destaques', 'favorito', 'principais', 'must see', 'strongest', 'most important', 'mais importante', 'start with', 'to start', 'para comecar', 'impressive', 'most impressive', 'impressionante', 'not miss', 'dont miss',
    'shouldnt miss', 'nao perder', 'nao posso perder', 'imperdivel', 'proudest', 'proud of', 'orgulho', 'worth seeing', 'worth a look', 'vale a pena', 'standout', 'stand out'],
  newest: ['newest', 'latest', 'most recent', 'recent', 'last project', 'mais recente', 'ultimo projeto', 'recente', 'recentes', 'novo', 'new'],
  oldest: ['oldest', 'first project', 'earliest', 'mais antigo', 'primeiro projeto', 'mais velho'],
  name: ['why is it called', 'why the name', 'what does the name mean', 'name meaning', 'meaning of the name', 'por que o nome', 'o que significa o nome', 'why named', 'where does the name come from', 'de onde vem o nome'],
  more: ['more', 'what else', 'another', 'next', 'others', 'other', 'e mais', 'mais', 'outro', 'outros', 'proximo', 'continue', 'go on', 'anything else', 'after that', 'and then', 'then what', 'e depois', 'depois disso', 'seguinte'],
  list: ['list', 'which', 'examples', 'all', 'every', 'lista', 'quais', 'exemplos', 'todos', 'todas', 'show me'],
  what: ['what is', 'whats', 'what s', 'what are', 'tell me about', 'explain', 'describe', 'about', 'overview', 'summary', 'summarise', 'summarize', 'o que e', 'me fala', 'fala sobre', 'fala do', 'fala da', 'explica', 'descreve', 'sobre o', 'sobre a', 'resumo', 'resume', 'who is', 'quem e'],
};
for (const list of [...Object.values(ASKS), ...KINDS.map((k) => k.ask)]) for (const x of list) for (const w of x.split(' ')) if (w.length > 4) KNOWN.add(w);
// (words of their own that stand one letter from a name: "gente" is people, not "agente")
for (const w of ['gente', 'pessoas', 'people', 'kudos', 'others', 'outros']) KNOWN.add(w);
const DO = ['open', 'show', 'see', 'view', 'go', 'take', 'play', 'run', 'watch', 'start', 'launch', 'bring', 'abre', 'abrir', 'abra', 'mostra', 'mostre', 'mostrar', 'ver', 'veja', 'toca', 'tocar', 'toque', 'roda', 'rodar', 'leva', 'me leva', 'ir', 'vai', 'quero ver', 'navigate'];
const imperative = (q: Q) => DO.includes(q.ws[0]) || DO.includes(\`\${q.ws[0]} \${q.ws[1]}\`) || /^ (bring up|open up|me leva|me mostra|pode abrir|pode mostrar|can you (open|show|play)|could you (open|show|play)|i want to (see|open|watch)|navigate to) /.test(q.f) || (q.ws[0] === 'let' && q.ws[1] === 'me') || (q.ws[0] === 'please' && DO.includes(q.ws[1])) || /^ (i want to|i d like to|i would like to|quero|can you|could you|pode) (see|ver|open|abrir|play|tocar|show|mostrar|watch)/.test(q.f);
/** "the second one", "o terceiro", "number 2": a place in the last rows offered. */
const ORD: Array<[string[], number]> = [[['first', '1st', 'primeiro', 'primeira'], 0], [['second', '2nd', 'segundo', 'segunda'], 1], [['third', '3rd', 'terceiro', 'terceira'], 2], [['fourth', '4th', 'quarto', 'quarta'], 3], [['fifth', '5th', 'quinto', 'quinta'], 4], [['sixth', '6th', 'sexto', 'sexta'], 5], [['last', 'ultimo', 'ultima'], -1]];
const ordinal = (q: Q): number | undefined => {
  for (const [ws, i] of ORD) if (q.ws.some((w, k) => ws.includes(w) && !/^\\d+$/.test(q.ws[k - 1] ?? ''))) return i;
  const m = q.f.match(/ (?:number|numero|n|#) ?(\\d) /);
  return m ? Number(m[1]) - 1 : undefined;
};
const NUMS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
const amount = (q: Q): number | undefined => { for (const w of q.ws) { if (/^\\d{1,2}$/.test(w) && Number(w) > 0 && Number(w) <= 12) return Number(w); if (NUMS[w]) return NUMS[w]; } return undefined; };
/** A prize: asked for exactly ('win' is also "the biggest win"). */
const AWARD = ['award', 'awards', 'prize', 'prizes', 'win', 'won', 'winner', 'premio', 'premios', 'ganhou', 'premiado', 'premiada', 'recognition', 'reconhecimento'];
const AWARDED = /\\b(award|prize|won|winner|premi)/i;
const MEANS = / (mean|means|meaning|significa|significado|quer dizer|stand for|stands for) /;
const PRONOUN = ['it', 'this', 'that', 'its', 'this one', 'that one', 'this case', 'this project', 'the case', 'the project', 'isso', 'isto', 'esse', 'este', 'essa', 'esta', 'nele', 'nela', 'disso', 'desse', 'deste', 'dessa', 'there', 'la'];

// The names, by kind of thing
const CASE_NAMES: Array<[string, CaseId]> = CASES.flatMap((id) => [[cases[id].name, id] as [string, CaseId], ...(ALIAS[id] ?? []).map((a): [string, CaseId] => [a, id])]);
// (Microsoft's parts were parts of a case until 2026-11-27; its pictures that hang on Work are found as pieces now)
const PART_ALIAS: Array<[string, { id: CaseId; sec: string }]> = ([['coffee machine', 'dotetsu', 'asa'], ['asa coffee machine', 'dotetsu', 'asa'], ['espresso machine', 'dotetsu', 'asa'], ['asa', 'dotetsu', 'asa'], ['pxl', 'uber/beacon', 'pxl'], ['pixel type', 'uber/beacon', 'pxl'], ['uber logo', 'uber/rebrand', 'wordmark'], ['ubers logo', 'uber/rebrand', 'wordmark'], ['uber wordmark', 'uber/rebrand', 'wordmark'], ['uber logotype', 'uber/rebrand', 'wordmark'], ['logo da uber', 'uber/rebrand', 'wordmark'], ['logo do uber', 'uber/rebrand', 'wordmark'], ['logotipo da uber', 'uber/rebrand', 'wordmark']] as Array<[string, string, string]>)
  .filter(([, id, sec]) => cases[id as CaseId]?.sections.some((x) => x.id === sec)).map(([n, id, sec]): [string, { id: CaseId; sec: string }] => [n, { id: id as CaseId, sec }]);
const PART_NAMES: Array<[string, { id: CaseId; sec: string }]> = [...PART_ALIAS, ...CASES.flatMap((id) => partsOf(id)
  .filter((s) => fold(s.title) !== 'the site' && fold(s.title) !== fold(cases[id].name) && ((fold(s.title).split(' ').length > 1 && !/^(a|an|one|on|in|what) \\w+$/.test(fold(s.title))) || fold(s.title).length > 9))
  .map((s): [string, { id: CaseId; sec: string }] => [s.title, { id, sec: s.id }]))];
const PLACE_NAMES: Array<[string, number]> = PLACES.flatMap((p, i) => p.alias.map((a): [string, number] => [a, i]));
/** The first word of a study's name, where no other name on the site begins with it and it is no common word. */
const lone = (titles: Array<[string, string]>): Array<[string, string]> => {
  const first = (t: string) => fold(t).split(' ')[0], all = titles.map(([t]) => first(t)), taken = new Set([...CASES.flatMap((id) => words(cases[id].name)), ...PLACES.flatMap((x) => words(x.name)), 'power', 'coffee', 'letter', 'mechanical', 'experiments', 'posters', 'mission', 'braun', 'copilot', 'iphone', 'uber', 'ebay', 'ferrari', 'senna', 'macbook', 'nintendo']);
  return titles.filter(([t]) => { const f = first(t); return f.length >= 5 && !taken.has(f) && !STOP.has(f) && all.filter((x) => x === f).length === 1 && fold(t) !== f; }).map(([t, k]): [string, string] => [first(t), k]);
};
const STUDY_NAMES: Array<[string, string]> = [
  ...lone([...experiments.map((e): [string, string] => [e.title, \`s/\${e.id}\`]), ...work.pieces.map((x): [string, string] => [x.title ?? x.media.caption, \`p/\${x.key}\`])]),
  ...experiments.flatMap((e): Array<[string, string]> => [[e.title, \`s/\${e.id}\`], [e.title.replace(/[–-].*$/, '').trim(), \`s/\${e.id}\`]]),
  ...work.pieces.flatMap((p): Array<[string, string]> => [[p.title ?? p.media.caption, \`p/\${p.key}\`], [p.media.caption, \`p/\${p.key}\`]]),
  ...([['braun', 'g/braun'], ['dieter rams', 'g/braun'], ['rams', 'g/braun'], ['braun studies', 'g/braun'], ['hld 4', 'p/pendants'], ['tonarmwaage', 'p/disc'], ['braun t3', 's/radio'], ['keycaps', 'p/keycaps'], ['elevate', 'p/elevate'], ['elevate summit', 'p/elevate'], ['ebay posters', 'p/ebay-posters'], ['ebay campaign', 'p/ebay-posters'], ['ebay book', 'p/ebay-book'], ['ebay design book', 'p/ebay-book'], ['copilot icon', 'p/copilot'], ['copilot logo', 'p/copilot'], ['icone do copilot', 'p/copilot'], ['visual studio', 'p/vstudio'], ['mai visual studio', 'p/vstudio'], ['frontier film', 'p/frontier'], ['layla', 'p/layla'], ['peppino bar', 'p/peppino']] as Array<[string, string]>),
].filter(([a]) => fold(a).length > 2);
/** Names several studies answer to at once. */
const STUDY_GROUPS: Record<string, string[]> = { 'g/braun': ['s/radio', 'p/disc', 'p/pendants'] };
const APP_NAMES: Array<[string, number]> = APPS.flatMap((a, g) => [a.name, ...a.alias].filter((x) => fold(x) !== 'dos').map((x): [string, number] => [x, g]));
const TOOL_NAMES: Array<[string, number]> = TOOLS.flatMap((t, i) => t.alias.map((a): [string, number] => [a, i]));
const LIVE_NAMES: Array<[string, string]> = live.filter((l) => !CASES.some((id) => fold(cases[id].name) === fold(l.name))).flatMap((l): Array<[string, string]> => [[l.name, l.id], [l.name.replace(/\\/.*$/, ''), l.id]]);
const studyOf = (key: string) => {
  if (key.startsWith('s/')) { const e = experiments.find((x) => \`s/\${x.id}\` === key); return e ? { title: e.title, text: e.about?.text, by: e.about?.by, kind: 'Study, render' } : undefined; }
  const p = work.pieces.find((x) => \`p/\${x.key}\` === key);
  return p ? { title: p.title ?? p.media.caption, text: p.note, by: undefined, kind: p.kind ?? \`\${p.of}, film\` } : undefined;
};

/** Which kinds of work a case is, by its scope and its words. */
const KIND_OF: Record<CaseId, Set<string>> = Object.fromEntries(CASES.map((id) => {
  const sc = fold(scopeOf(id)), set = new Set<string>();
  for (const k of KINDS) if (k.scope.some((w) => sc.includes(w))) set.add(k.k);
  const txt = \` \${SENTS.filter((x) => x.id === id).map((x) => fold(x.s)).join(' ')} \`;
  for (const k of KINDS) if (k.finds.filter((w) => txt.includes(\` \${w}\`)).length >= 3) set.add(k.k);
  return [id, set];
})) as Record<CaseId, Set<string>>;
/** The tools each case names, with the sentence that names them. */
const TOOL_IN: Array<Array<{ id: CaseId; s: Sent }>> = TOOLS.map((t) => SENTS.filter((x) => x.id && t.alias.some((a) => \` \${fold(x.s)} \`.includes(\` \${a} \`))).map((s) => ({ id: s.id!, s })));

// ── People the credits name: asked for by name ("who is Peter Markatos"), or all at once ("who has he worked with")
const NOT_PEOPLE = new Set(['braz de pina', 'uber brand experience', 'brand experience', 'uber move', 'natural earth', 'microsoft advertising', 'fluent flex', 'claude code', 'adobe substance', 'brand new', 'the dieline', 'brazilian graphic design',
  'chief design officer', 'experience collective', 'global experience', 'elevate summit', 'diario da manha', 'yanko design']);
const STUDIOS = new Set(['wolff olins']);
interface Person { name: string; f: string; last: string; at: Sent[] }
const PEOPLE: Person[] = (() => {
  const by = new Map<string, Person>(), taken = new Set([...CASES.map((id) => fold(cases[id].name)), ...PLACES.map((x) => fold(x.name))]);
  for (const x of SENTS) {
    if (x.field !== 'credits' && x.field !== 'place') continue;
    for (const m of x.s.matchAll(/(?<![A-Za-zà-ÿ])[A-Z][a-zà-ÿ]+(?: (?:[A-Z][a-zà-ÿ]+|de|da|do|De|Da|Do)){1,2}(?![a-zà-ÿ])/g)) { // (from a word's start: "GitHub Copilot" read as a "Hub Copilot" until 2026-11-29)
      const name = m[0], f = fold(name);
      if (NOT_PEOPLE.has(f) || taken.has(f) || /^(the|on|in|at|one|two|during|with|made|built|films|pictures|launch|uber|microsoft|ebay|nubank) /.test(f)) continue;
      const one = by.get(f) ?? { name, f, last: f.split(' ').pop()!, at: [] };
      if (!one.at.includes(x)) one.at.push(x);
      by.set(f, one);
    }
  }
  return [...by.values()];
})();
/** What the record says he led: BR/BAUEN as its creative director; the IPO campaign's brand design (Medium, 2020);
    "visual, UI, and UX initiatives for the Microsoft 365 Copilot app" (Microsoft Design, 2025). */
const LED = 'He co-founded BR/BAUEN and led it as creative director. At Uber he led brand design for the IPO campaign and directed visual design for Uber Money and the Beacon. At Microsoft he led visual, UI and UX initiatives for the Microsoft 365 Copilot app; at Nubank he worked on design vision and strategy with the Chief Design Officer.';

// ── Rows ──────────────────────────────────────────────────────────────────────

const LI = site.social.find((s) => s.label === 'LinkedIn')!;
const social = (): Row[] => site.social.map((s) => ({ t: s.label, d: s.url.replace(/^https?:\\/\\/(www\\.)?/, '').replace(/\\/$/, ''), act: { k: 'url', href: s.url } }));
const ask = (q: string, d?: string): Row => ({ t: q, d, act: { k: 'ask', q } });
/** Where the answer bank's ways back lead (its \`target\`): a question the site answers with its own pages, in EN and PT. */
const BANK_TO: Record<string, [string, string]> = {
  work: ['Show me the work', 'Mostre os trabalhos'], experiments: ['Show me the studies', 'Mostre os estudos'], process: ['How does he work?', 'Como ele trabalha?'],
  objects: ['Dotetsu', 'Dotetsu'], packaging: ['Uber Beacon', 'Uber Beacon'], '3d': ['Dotetsu', 'Dotetsu'], visual: ['Brand and identity work', 'Trabalhos de marca e identidade'],
  digital: ['Digital products', 'Produtos digitais'], motion: ['Motion work', 'Trabalhos com movimento'], type: ['Typography work', 'Trabalhos de tipografia'], about: ['Who is Braz?', 'Quem é o Braz?'],
};
const caseRow = (id: CaseId, p?: Persona): Row => {
  const co = orgOf(id), name = cases[id].name;
  const parts = p === 'recruiter' ? [co && co !== name ? co : '', roleOf(id), yearsOf(id)] : [co && co !== name ? co : '', scopeOf(id), yearsOf(id)];
  return { t: name, d: parts.filter(Boolean).join(' · '), act: { k: 'case', id } };
};
const partRow = (id: CaseId, sec: string): Row => { const s = partOf(id, sec)!; return { t: s.title, d: \`\${cases[id].name}\${s.line ? \` · \${s.line}\` : ''}\`, act: { k: 'case', id, sec } }; };
/** A part's first sentence past its line, long enough to say something. */
const partMore = (id: CaseId, sec: string) => { const line = clean(partOf(id, sec)?.line ?? ''); return SENTS.find((x) => x.id === id && x.sec === sec && x.field !== 'line' && x.field !== 'credits' && x.s.length > 30 && !line.includes(x.s))?.s; };
const partSay = (id: CaseId, sec: string) => {
  const s = partOf(id, sec)!, line = clean(s.line ?? ''), more = line.length < 70 ? partMore(id, sec) : undefined;
  // (a part named as its case is said once: "Monetization Deck", not "“Monetization Deck”, in Monetization Deck")
  const head = fold(s.title) === fold(cases[id].name) ? \`\${cases[id].name}.\` : \`“\${s.title}”, in \${cases[id].name}.\`;
  return \`\${head} \${line}\${more ? \` \${more}\` : ''}\`.trim();
};
const studyRow = (key: string): Row => { const x = studyOf(key)!; return { t: x.title, d: \`\${x.kind} · on Work\`, act: { k: 'study', key } }; };
/** What of a place hangs on Work as pieces (Microsoft's and BR/BAUEN's pictures, eBay's print, Uber's Elevate). */
const piecesAt = (p: Place): Row[] => work.pieces.filter((x) => fold(x.of) === fold(p.name)).map((x) => studyRow(\`p/\${x.key}\`));
const placeRow = (p: Place): Row => ({ t: p.name, d: \`\${p.role} · \${yearsAt(p)}\`, act: p.cases.length || piecesAt(p).length ? { k: 'ask', q: \`What did he do at \${p.name}?\` } : { k: 'stop', id: 'experience' } });
const flowRows = (g: number): Row[] => APPS[g].flows.map((t, j) => ({ t, d: APPS[g].name, act: { k: 'flow', g, j } as Act }));
const EXPERIENCE: Row = { t: 'Experience', d: 'From now back to 2005', act: { k: 'stop', id: 'experience' } };
const RESUME: Row = { t: 'Résumé (PDF)', d: 'Two pages, to download', act: { k: 'url', href: resume.pdf } };
const RESUME_PAGE: Row = { t: 'Résumé, as a page', d: 'Also as text and JSON', act: { k: 'url', href: resume.page } };
const BACK_ROW: Row = { t: 'Backend', d: 'The back of the site, drawn as hardware', act: { k: 'back' } };
const LINKEDIN: Row = { t: 'LinkedIn', d: 'The fastest way to him', act: { k: 'url', href: LI.url } };
// What he has written (content.ts, articles): his own pieces, and what others asked him (\`kind\`).
const ESSAYS = articles.list.filter((a) => !a.kind), TALKED = articles.list.filter((a) => a.kind);
const yearIn = (a: Article) => a.date.slice(0, 4);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (a: Article) => \`\${MONTHS[Number(a.date.slice(5, 7)) - 1]} \${yearIn(a)}\`;
/** What About says he is open to, in Portuguese (its rows are English). */
const OPEN_PT = ((w: string[]) => (w.length > 1 ? \`\${w.slice(0, -1).join(', ')} e \${w.at(-1)}\` : w[0] ?? ''))(contact.open.map((x) => ({ conversations: 'conversas', talks: 'palestras', mentoring: 'mentoria' } as Record<string, string>)[x.t.toLowerCase()] ?? x.t.toLowerCase()));
const CONTACT: Row = { t: contact.title, d: and(contact.open.map((x) => x.t.toLowerCase())), act: { k: 'contact' } };
const ARTICLES: Row = { t: 'Articles', d: \`\${articles.list.length} pieces, \${yearIn(articles.list.at(-1)!)} to \${yearIn(articles.list[0])}\`, act: { k: 'articles' } };
// a piece opens on its page here (main.ts, openArticle)
const artRow = (a: Article): Row => ({ t: a.title, d: \`\${a.kind ? \`\${a.kind} · \` : ''}\${a.venue} · \${yearIn(a)}\`, act: { k: 'article', id: a.id } });
const talkedOf = (a: Article) => (a.kind === 'Interview' ? \`an interview on \${a.venue}\` : \`a \${a.kind} with \${a.venue}\`);
/** A piece is asked for by its title: three of its words, or its first two in a row, or all of a short one's. */
const ARTS = articles.list.map((a) => ({ a, terms: subjects(words(a.title)) }));

// ── What he has said: the pieces of Articles, sentence by sentence (ask-said.json, from scripts/ask-said.mjs), read
// when the line is first used and not with the page. "What does he think of simplicity?" is answered from these.
interface Said { s: string; a: Article; w: Map<string, number>; len: number }
let SAID: Said[] | null = null, SAID_AVG = 1, warming: Promise<void> | null = null;
const SAID_DF = new Map<string, number>();
/** Read what he has said, once: called as the line is opened, so the first question finds it there. */
export function warm(): Promise<void> {
  return (warming ??= import('./ask-said.json').then((m) => {
    const out: Said[] = [];
    for (const { id, s } of m.default as Array<{ id: string; s: string[] }>) {
      const a = articles.list.find((x) => x.id === id); if (!a) continue;
      for (const x of s) { const w = new Map<string, number>(); let len = 0; for (const t of subjects(words(x))) { w.set(t, (w.get(t) ?? 0) + 1); len++; } if (len > 2) out.push({ s: x, a, w, len }); }
    }
    for (const x of out) for (const t of x.w.keys()) SAID_DF.set(t, (SAID_DF.get(t) ?? 0) + 1);
    SAID_AVG = out.reduce((n, x) => n + x.len, 0) / Math.max(1, out.length);
    SAID = out;
  }).catch(() => { warming = null; }));
}
/** A subject asked for in Portuguese, as his pieces (written in English) say it. */
const SAID_EN: Record<string, string> = { ia: 'ai', simplicidade: 'simplicity', simple: 'simplicity', simples: 'simplicity', lideranca: 'leadership', lider: 'leader', lidere: 'leader', consistencia: 'consistency', contraste: 'contrast', gosto: 'taste', criatividade: 'creativity', curiosidade: 'curious', curiosity: 'curious',
  futuro: 'future', ferramenta: 'tool', equipe: 'team', gentileza: 'kindness', humildade: 'humility', repertorio: 'repertoire', complexidade: 'complexity', usuario: 'user', marca: 'brand', tipografia: 'typography', cor: 'color', colour: 'color', inovacao: 'innovation',
  colaboracao: 'collaboration', carreira: 'career', aprender: 'learning', aprendizado: 'learning', generalista: 'generalist', confianca: 'trust', friccao: 'friction', psicologia: 'psychology', dado: 'data', restricao: 'constraint', limite: 'constraint', agente: 'agent', critica: 'feedback', hierarquia: 'hierarchy', espaco: 'space' };
/** His sentences on some words, the best first. */
function saidOn(terms: string[]): Array<[Said, number]> {
  if (!SAID) return [];
  const all = SAID, N = all.length, df = (t: string) => SAID_DF.get(t) ?? 0, idf = (t: string) => Math.log(1 + (N - df(t) + 0.5) / (df(t) + 0.5));
  const ts = [...new Set(terms.map((t) => stem(SAID_EN[t] ?? t)))].filter((t) => SAID_DF.has(t));
  if (!ts.length) return [];
  const out: Array<[Said, number]> = [];
  for (const x of all) {
    let v = 0, hit = 0;
    for (const t of ts) { const f = x.w.get(t); if (!f) continue; hit++; v += idf(t) * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (x.len / SAID_AVG)))); }
    // a sentence in his first person says what he thinks; a short one quotes better
    if (v > 0) out.push([x, v * (1 + 0.4 * (hit - 1)) * (/\\b(I|my|we|our)\\b/.test(x.s) ? 1.15 : 1) * (x.s.length < 150 ? 1.1 : 1) * (/^(And|But|So|Or|Yet|Because|Then|It|They|This|That)\\b/.test(x.s) ? 0.6 : 1) * (x.len < 5 ? 0.7 : 1)]);
  }
  return out.sort((a, b) => b[1] - a[1]);
}

// ── The copy ──────────────────────────────────────────────────────────────────

const PERSONAS: Row[] = [
  { t: 'I’m hiring', d: 'Roles, years, scope, how to reach him', act: { k: 'persona', p: 'recruiter' } },
  { t: 'I direct art', d: 'Identity, type, motion, product, 3D', act: { k: 'persona', p: 'director' } },
  { t: 'Just looking', d: 'Ask anything, or let me pick', act: { k: 'persona', p: 'visitor' } },
];
/** What is offered to ask, by who is asking. */
export const SUGGEST: Record<Persona | 'none', string[]> = {
  none: ['What does he do now?', 'Three cases to start with', 'Show me identity work', 'How do I reach him?'],
  recruiter: ['What is his role now?', 'How many years of experience?', 'Where has he worked?', 'Has he led teams?', 'Three cases to start with', 'Where is he based?', 'How do I reach him?'],
  director: ['Show me identity work', 'Typography', 'Motion and film', '3D and renders', 'How does he work?', 'His AI work', 'Something experimental'],
  visitor: ['Surprise me', 'What is KUROKO?', 'Play one of the apps', 'What is his newest project?'],
};
/** The same, asked in Portuguese (each is a question this file answers: tools/probes/ask.mjs asks them all). */
export const SUGGEST_PT: Record<Persona | 'none', string[]> = {
  none: ['O que ele faz hoje?', 'Três cases para começar', 'Mostra o trabalho de identidade', 'Como falo com ele?'],
  recruiter: ['Qual o cargo dele hoje?', 'Quantos anos de experiência?', 'Onde ele trabalhou?', 'Ele já liderou equipes?', 'Três cases para começar', 'Onde ele mora?', 'Como falo com ele?'],
  director: ['Mostra o trabalho de identidade', 'Tipografia', 'Motion e filme', '3D e renders', 'Como ele trabalha?', 'O trabalho dele com IA', 'Algo experimental'],
  visitor: ['Me surpreenda', 'O que é o KUROKO?', 'Toca um dos apps', 'Qual o projeto mais recente dele?'],
};
/** Said once in a while, never the same twice running: a few ways to say one thing. */
const vary = (st: AskState, tag: string, list: string[]) => {
  const fresh = list.map((_, i) => i).filter((i) => !st.told.has(\`\${tag}\${i}\`));
  const i = (fresh.length ? fresh : list.map((_, k) => k))[0];
  if (!fresh.length) for (let k = 0; k < list.length; k++) st.told.delete(\`\${tag}\${k}\`);
  st.told.add(\`\${tag}\${i}\`);
  return list[i];
};
/** Subjects the site has a real thing for, though the question was not about the work. */
const TOPICS: Array<{ ask: string[]; say: string; rows: () => Row[] }> = [
  { ask: ['hardware', 'industrial design', 'design industrial', 'device', 'devices', 'dispositivo', 'dispositivos'], say: 'Hardware itself, no: the Uber Beacon’s hardware is Whipsaw’s. His part was the brand of it: what it says, the type it says it in, the box and the launch. The objects he models are studies, on Work.', rows: () => [caseRow('uber/beacon'), { t: 'The studies', d: 'Among the cases, on Work', act: { k: 'work' } }] },
  { ask: ['music', 'song', 'songs', 'playlist', 'spotify', 'beat', 'musica', 'cancao', 'sequencer', 'synth'], say: 'Music on this site: Kizami 16, an app KUROKO made, composes a phrase on four tracks.', rows: () => flowRows(0).slice(0, 3) },
  { ask: ['travel', 'trip', 'vacation', 'holiday', 'flight', 'hotel', 'viagem', 'viajar', 'ferias', 'voo', 'itinerary'], say: 'Travel on this site: Yurumi 01, an app KUROKO made, replans a day around a booking that cannot move.', rows: () => flowRows(1).slice(0, 3) },
  { ask: ['money', 'finance', 'budget', 'bank', 'banking', 'bitcoin', 'crypto', 'dinheiro', 'financas', 'orcamento', 'banco'], say: 'Money on this site: Uber Money, a card. And he worked at Nubank.', rows: () => [caseRow('uber/money'), placeRow(PLACES[placeOf('nubank')] ?? PLACES[0])] },
  { ask: ['wireframe', 'wireframes', 'lo-fi', 'lofi', 'low fidelity', 'skeleton', 'skeletons', 'esqueleto', 'esqueletos', 'baixa fidelidade'], say: 'Wireframes on this site: KUROKO 01 puts structure first, in grey, before any style.', rows: () => [...(partOf('kuroko', 'gates') ? [partRow('kuroko', 'gates')] : []), caseRow('kuroko')] },
  { ask: ['feeling', 'feelings', 'mood', 'journal', 'diary', 'sentimento', 'sentimentos', 'humor', 'diario'], say: 'Feelings on this site: Awase 2, an app KUROKO made, keeps a feeling in a private journal.', rows: () => flowRows(2).slice(0, 3) },
  { ask: ['book', 'books', 'reading', 'read', 'livro', 'livros', 'leitura', 'ler'], say: 'Books on this site: DOS, a reading companion; 77 Things, Uber’s design book; and eBay’s design book, on Work.', rows: () => [caseRow('dos'), caseRow('uber/77things'), studyRow('p/ebay-book')] },
  { ask: ['car', 'cars', 'motorcycle', 'motorbike', 'bike', 'carro', 'moto', 'racing', 'formula 1', 'f1', 'ferrari', 'senna'], say: 'Cars on this site, all studies, all renders: a superbike, three steering wheels and a tyre.', rows: () => ['s/kaminari', 's/ferrari-nintendo', 's/senna-will', 's/power-glass', 's/tyre'].filter(studyOf).map(studyRow) },
  { ask: ['game', 'games', 'gaming', 'console', 'nintendo', 'playstation', 'xbox', 'jogo', 'jogos', 'videogame'], say: 'Games on this site, as studies: a modular handheld and a Ferrari Nintendo wheel.', rows: () => ['s/isekai', 's/ferrari-nintendo'].map(studyRow) },
  { ask: ['coffee', 'cafe', 'espresso', 'coffee machine', 'cafeteira'], say: 'Coffee on this site: ASA, the coffee machine he modelled, which Dotetsu dresses; and three coffee machines among the studies.', rows: () => [{ t: 'ASA 朝', d: 'Dotetsu', act: { k: 'case', id: 'dotetsu', sec: 'asa' } as Act }, studyRow('s/coffee')] },
  { ask: ['phone', 'iphone', 'smartphone', 'celular'], say: 'Phones on this site, as studies: iPhone Ultra–Vision and iPhone Brutal.', rows: () => ['s/iphone-ultra', 's/iphone-brutal'].map(studyRow) },
  { ask: ['watch', 'smartwatch', 'relogio'], say: 'Watches on this site: A_001 PowerWatch, a study.', rows: () => [studyRow('s/powerwatch')] },
  { ask: ['laptop', 'macbook', 'computer', 'computador', 'notebook'], say: 'Laptops on this site, as studies: MacBook Brutal and a_77.', rows: () => ['s/macbook-brutal', 's/a77'].map(studyRow) },
  { ask: ['space', 'sci fi', 'scifi', 'science fiction', 'ficcao cientifica', 'cyberpunk'], say: 'Science fiction on this site: KODŌ-7 generates the screens of it, and the Kaminari SuperBike draws on it.', rows: () => [caseRow('tools/kodo7'), studyRow('s/kaminari')] },
];
/** The subject of them a question names, word for word (a word one letter off is another word: "monkey", "money"). */
const topicOf = (q: Q) => TOPICS.find((t) => exact(q, t.ask) || q.ws.some((w) => w.length > 3 && t.ask.includes(stem(w))));
/** How the site is made, said of itself: what it is written in, and what its back is. */
const BUILT: Record<Lang, string> = {
  en: 'A symbiotic work with AI, directed and guided by him: TypeScript, with no framework. The back of the site is drawn as hardware: a board for every part of it, cables that plug in, screens that run; three.js draws it. And this search line keeps its own secret.',
  pt: 'Um trabalho em simbiose com IA, dirigido e guiado por ele: TypeScript, sem framework. O verso do site é desenhado como hardware: uma placa para cada parte dele, cabos que encaixam, telas que rodam; o three.js desenha. E esta linha de busca guarda o próprio segredo.',
};
/** What he thinks, asked: the words of the asking, and the ones that only ask. */
const OPINE = ['what does he think', 'what he thinks', 'what does braz think', 'his opinion', 'his view', 'his views', 'his take', 'his thoughts', 'his stance', 'his philosophy', 'his principles', 'his beliefs', 'does he think', 'does he believe', 'does he like', 'does he prefer', 'what has he said', 'what did he say', 'has he said', 'he said', 'he says', 'in his words', 'thoughts on', 'opinion on', 'opinion about', 'opinions on', 'view on', 'take on', 'think about', 'thinks about', 'think of', 'thinks of',
  'o que ele acha', 'o que ele pensa', 'opiniao dele', 'a opiniao', 'visao dele', 'ele acha', 'ele pensa', 'ele acredita', 'ele gosta', 'o que ele disse', 'o que ele diz', 'o que ele fala', 'nas palavras dele', 'filosofia dele', 'pensa sobre', 'acha de', 'acha sobre', 'acha do', 'acha da', 'acha das', 'acha dos'];
const OPINE_W = new Set(['think', 'thinks', 'opinion', 'view', 'take', 'thought', 'stance', 'philosophy', 'principle', 'belief', 'believe', 'said', 'say', 'says', 'word', 'acha', 'pensa', 'opiniao', 'visao', 'acredita', 'gosta', 'disse', 'diz', 'palavra', 'filosofia', 'prefer', 'like', 'fala']);
/** His life, where the site keeps to his work. */
const PRIVATE = ['for fun', 'free time', 'spare time', 'weekends', 'tempo livre', 'horas vagas', 'se diverte', 'married', 'wife', 'husband', 'kids', 'children', 'casado', 'esposa', 'marido', 'filhos', 'age', 'idade', 'how old', 'birthday', 'aniversario', 'girlfriend', 'boyfriend', 'namorada', 'namorado', 'family', 'familia', 'parents', 'mother', 'mom', 'father', 'dad', 'grandmother', 'grandma', 'brother', 'sister', 'mae', 'pai', 'avo', 'irmao', 'irma', 'height', 'how tall', 'altura', 'weight', 'peso', 'home address', 'endereco', 'religion', 'religiao', 'religioso', 'religious', 'vote', 'vota', 'rich', 'rico', 'net worth', 'single', 'solteiro', 'zodiac', 'signo', 'pets', 'hobbies', 'hobby', 'favorite food', 'favourite food', 'comida favorita', 'time de futebol', 'team does he support'];
/** Not the site's to answer: said plainly, with a way back. */
const OFF = ['weather', 'rain', 'forecast', 'tempo', 'chuva', 'clima', 'football', 'soccer', 'basketball', 'futebol', 'sport', 'sports', 'esporte', 'world cup', 'election', 'president', 'politics', 'politica', 'eleicao', 'religion', 'religiao', 'god', 'deus', 'war', 'guerra', 'news', 'noticias', 'stock market', 'bolsa', 'married', 'wife', 'husband', 'kids', 'children', 'casado', 'esposa', 'marido', 'filhos', 'age', 'idade', 'how old', 'birthday', 'aniversario', 'girlfriend', 'boyfriend', 'namorada', 'namorado', 'recipe', 'receita', 'joke', 'piada', 'funny', 'engracado'];

// ── Facts, set in sentences ───────────────────────────────────────────────────

/** What a case is, in its own words: its line, or, where that is only a role, its first chapter's. */
const blurbOf = (id: CaseId) => { const c = cases[id], s = c.sections[0]; return [c.description, s?.line, s?.blurb, s?.text?.[0]?.split(/(?<=\\.)\\s/)[0]].find((x) => x && x.length >= 40) ?? c.description; };
const head = (id: CaseId) => { const co = orgOf(id), y = yearsOf(id); return [cases[id].name, co && co !== cases[id].name ? co : '', y].filter(Boolean).join(', '); };
const sayCase = (id: CaseId, p?: Persona): string => {
  const r = roleOf(id);
  return p === 'recruiter' && r ? \`\${head(id)}. \${r}. \${end(blurbOf(id))}\` : \`\${head(id)}. \${end(blurbOf(id))}\${r ? \` Role: \${end(r)}\` : ''}\`;
};
/** A case's first words for a field, from its overview, wherever a part has one. */
const overview = (id: CaseId, k: 'context' | 'role' | 'approach' | 'outcome', sec?: string): string | undefined => {
  const ss = sec ? [partOf(id, sec)!] : cases[id].sections;
  for (const s of ss) { const v = s?.overview?.[k]; if (v) return clean(v); }
  return undefined;
};
const teamOf = (id: CaseId, sec?: string): string[] => {
  const ss = sec ? [partOf(id, sec)!] : cases[id].sections;
  return ss.flatMap((s) => (s?.credits ?? '').split(/(?<=\\.)\\s+/).filter((x) => x && !/Behance|this site|drawn again|Pictures|screenshots|films from|filmed|shown from|the interface shown/i.test(x)));
};
const impactOf = (id: CaseId, sec?: string) => (sec ? [partOf(id, sec)!] : cases[id].sections).flatMap((s) => (s?.impact ?? []).map(([n, k]) => ({ n, k, sec: s.id })));
const toolsOf = (id: CaseId) => TOOLS.map((t, i) => ({ t, at: TOOL_IN[i].filter((x) => x.id === id) })).filter((x) => x.at.length);

/** The sentence the site says about something, when no field answers: the best of it, quoted, and where it stands. */
function quote(q: Q, only?: (x: Sent) => boolean, boost: string[] = []): { say: string; rows: Row[] } | null {
  const terms: Array<[string, number]> = [...q.terms.flatMap((t) => vocab(t)), ...boost.flatMap((b) => subjects(words(b)).map((t): [string, number] => [t, 0.6]))];
  if (!terms.length) return null;
  const found = sentences(terms, only);
  if (!found.length || found[0][1] < 2.2) return null;
  const [best] = found[0], seen = new Set([best.label]), rows: Row[] = [{ t: best.label, d: 'Where the site says it', act: best.act }];
  for (const [x, s] of found.slice(1, 12)) { if (seen.has(x.label) || s < found[0][1] * 0.55) continue; seen.add(x.label); rows.push({ t: x.label, d: x.s.length > 90 ? \`\${x.s.slice(0, 88).trim()}…\` : x.s, act: x.act }); if (rows.length >= 4) break; }
  return { say: \`\${best.label}: “\${best.s}”\`, rows };
}

// ── Answers ───────────────────────────────────────────────────────────────────

/** The answer to one question. */
// ── The agent around the engine (askagent.ts; Braz, 2026-11-29: "realmente dar a impressão do usuário estar falando
//    com um agente") ─────────────────────────────────────────────────────────
// Before the engine: a sum typed as a sum; a visitor introducing themselves (and a question after it); "how did you
// find that?"; "are you an agent?"; the weather in his city (the clock it can read, the sky it cannot); the last answer
// again in the other language; "another" after a joke; and the conversation's own subject lent to a question that
// leaves it out ("how long was he there?", "why did he leave?", "tell me more"), a place's years worked out, and a
// question that could mean two things asked back. After it: what the answer was found with, in one line (\`trail\`),
// and an answer already given said again only in short.
const DE_PT: Record<string, string> = { uber: 'da', microsoft: 'da', now: 'da', nubank: 'do', ebay: 'do', brbauen: 'da', start: 'da' };
const dePt = (pl: Place) => \`\${DE_PT[pl.id] ?? 'de'} \${pl.name}\`;
const NUM_PT = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'];
const countPt = (n: number, one: string, many: string) => \`\${n < NUM_PT.length ? NUM_PT[n] : n} \${n === 1 ? one : many}\`;
const yearsPt = (pl: Place) => (pl.now ? \`de \${pl.from} até agora\` : \`de \${pl.from} a \${pl.to}\`);
const andPt = (xs: string[]) => and(xs, 'e');
const HOW_FOUND = / (how did you (find|know|get|work out) (that|this|it)|where did you (look|find)|what did you (search|look|read|check)|show (me )?your (work|steps|reasoning)|your sources|how did you answer|como (voce|vc) (achou|encontrou|chegou|respondeu)|onde (voce|vc) (procurou|achou|olhou)|o que (voce|vc) (procurou|leu|consultou|pesquisou)|de onde (voce|vc) tirou|mostra (o seu |seu |o )?(caminho|raciocinio)) /;
const AGENT_Q = /^ (so |then |wait |hey |e |entao )?(are you|r u|you are|youre|is this|voce e|vc e|voce eh|isso e|tu es|e voce) (really |actually |mesmo |de verdade )?(an? |um |uma )?(ai |ia |real |little |small |pequeno )?(agent|agente)( de ia| de verdade)? /;
const LANG_AGAIN = /^\\s*(?:and |e |agora |now |so |then )?(?:(?:say it|say that|answer|reply|responde|responda|fala|diz|repete)\\s+)?(?:in|em)\\s+(english|ingl[eê]s|portuguese|portugu[eê]s)(?:\\s+(?:please|por favor|pls|pf))?\\s*[?!.]*\\s*$/i;
const LONG_Q = / (how long|how many years|how much time|for how long|quanto tempo|quantos anos|ha quanto tempo|por quanto tempo) /;
const THERE = / (there|that job|that company|that place|that role|it|la|ali|nessa empresa|naquela empresa|nesse lugar|nesse emprego|nesse cargo|nela|nele) /;
const LEAVE = / (why did he (leave|quit|go|stop)|why he (left|quit)|why leave|why would he leave|por que (ele )?(saiu|deixou|largou)|porque (ele )?(saiu|deixou)|pq (ele )?(saiu|deixou)) /;
const MORE = /^ (tell me more|more|more about (it|this|that|there)|go on|and|e|e ai|e entao|say more|go deeper|elaborate|conta mais|me conta mais|fala mais|mais|me fala mais|e mais|continua) $/;
const DID_THERE = / (what did he do|what was his (role|job|title)|what did he make|what did he work on|o que ele fez|qual (era )?(o )?cargo|qual era o papel|no que ele trabalhou) /;
const ONE_MORE = /^(?:outra|outro|another|another one|one more|mais uma|mais um|next|pr[oó]xima|again|de novo|again please)[.!?]*$/i;
const hhmm = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Los_Angeles' }).format(new Date());
/** A place's years, worked out: how long, from when to when, as what; and, of Microsoft, its AI years after it. */
function tenure(i: number, lang: Lang): string {
  const pl = PLACES[i], yNow = new Date().getFullYear(), n = pl.now ? yNow - pl.from : pl.to - pl.from;
  const one = (x: Place, k: number) => (x.now && k < 1
    ? (lang === 'pt' ? \`\${x.name}: desde \${x.from}, o primeiro ano dele lá, como \${x.role}. É onde ele está agora.\` : \`\${x.name}: since \${x.from}, his first year there, as \${x.role}. It’s where he is now.\`)
    : lang === 'pt' ? \`\${x.name}: \${countPt(Math.max(1, k), 'ano', 'anos')}, \${yearsPt(x)}, como \${x.role}.\${x.now ? ' É onde ele está agora.' : ''}\` : \`\${x.name}: \${count(Math.max(1, k), 'year')}, \${yearsAt(x)}, as \${x.role}.\${x.now ? ' It’s where he is now.' : ''}\`);
  const sib = PLACES.find((x, j) => j !== i && fold(x.name).startsWith(\`\${fold(pl.name)} \`));
  if (!sib) return one(pl, n);
  const ks = sib.now ? yNow - sib.from : sib.to - sib.from;
  const when = (x: Place, pt: boolean) => (x.now ? (pt ? \`desde \${x.from}, onde ele está agora\` : \`from \${x.from}, where he is now\`) : pt ? yearsPt(x) : yearsAt(x));
  return \`\${one(pl, n)} \${lang === 'pt' ? \`Depois, \${sib.name}, \${when(sib, true)}: mais de \${countPt(n + ks, 'ano', 'anos')} com a \${pl.name}, somando os dois.\` : \`Then \${sib.name}, \${when(sib, false)}: more than \${count(n + ks, 'year')} with \${pl.name}, the two together.\`}\`;
}
/** What an answer stands on, by what its rows and its act do: a case, Experience, Work, Articles, a link's site. */
const srcOf = (a?: Act): string | null => !a ? null : a.k === 'case' ? cases[a.id].name : a.k === 'stop' ? ({ experience: 'Experience', about: 'About', work: 'Work', contact: 'About' } as Record<string, string>)[a.id] ?? null
  : a.k === 'study' || a.k === 'work' ? 'Work' : a.k === 'articles' || a.k === 'article' ? 'Articles' : a.k === 'contact' ? 'About' : a.k === 'flow' ? APPS[a.g]?.name ?? null
  : a.k === 'live' ? live.find((x) => x.id === a.id)?.name ?? null : a.k === 'url' ? a.href.replace(/^https?:\\/\\/(www\\.)?/, '').split('/')[0] : null;
const hitName = (h: Hit): string => h.k === 'case' ? cases[h.v as CaseId].name : h.k === 'place' ? PLACES[h.v as number].name : h.k === 'app' ? APPS[h.v as number].name : h.k === 'tool' ? TOOLS[h.v as number].name
  : h.k === 'part' ? partOf((h.v as { id: CaseId }).id, (h.v as { sec: string }).sec)?.title ?? '' : h.k === 'study' ? studyOf(h.v as string)?.title ?? '' : h.k === 'live' ? live.find((x) => x.id === h.v)?.name ?? '' : '';
const msSaid = (ms: number, lang: Lang) => (ms < 0.1 ? (lang === 'pt' ? 'menos de 0,1 ms' : 'under 0.1 ms') : \`\${lang === 'pt' ? String(ms).replace('.', ',') : ms} ms\`);
/** The trail, in one line: what it found, where the answer stands, how much it read, how long it took. */
function trailSaid(t: Trail, lang: Lang): string {
  const pt = lang === 'pt', ms = msSaid(t.ms, lang), bits: string[] = [];
  if (t.own === 'talk') return pt ? \`Fora do site · falas minhas\${t.quoted ? \` · a frase dele, de \${t.quoted}\` : ''} · \${ms}\` : \`Off the site · my own lines\${t.quoted ? \` · his words, from \${t.quoted}\` : ''} · \${ms}\`;
  if (t.own === 'his') return pt ? \`Respostas dele, escritas para mim · \${ms}\` : \`His own answers, written for me · \${ms}\`;
  if (t.worked) return pt ? \`Calculado aqui · sem consulta · \${ms}\` : \`Worked out here · no lookup · \${ms}\`;
  if (t.noted) bits.push(\`\${pt ? 'Anotei quem pergunta' : 'Noted who’s asking'}: \${t.noted}\`);
  if (t.found.length) bits.push(\`\${pt ? 'Achei' : 'Found'} \${t.found.join(', ')}\`);
  if (t.ctx) bits.push(pt ? \`\${t.ctx}, guardado da conversa\` : \`\${t.ctx}, kept from before\`);
  const from = t.looked.filter((x) => !t.found.includes(x) && x !== t.ctx);
  if (from.length) bits.push(\`\${pt ? 'em' : 'in'} \${from.join(', ')}\`);
  if (t.did) bits.push(t.did);
  if (t.read) bits.push(pt ? \`\${t.read.toLocaleString('pt-BR')} frases pesadas\` : \`\${t.read.toLocaleString('en-US')} sentences weighed\`);
  if (!bits.length) bits.push(pt ? 'Pelas palavras da pergunta' : 'By the words of the question');
  // (its own words open with a capital; a name keeps its own: eBay)
  if (/^(in|em|\\d)/.test(bits[0])) bits[0] = bits[0].charAt(0).toUpperCase() + bits[0].slice(1);
  return [...bits, ms].join(' · ');
}
/** "How did you find that?": the last trail, told in a sentence. */
function howFound(t: Trail | undefined, q: string, lang: Lang): string {
  const pt = lang === 'pt';
  if (!t) return pt ? 'Ainda não procurei nada: me pergunta algo sobre ele, e depois eu conto como achei.' : 'I haven’t looked anything up yet. Ask me something about him, then ask me how I found it.';
  const tail = pt ? \` Levou \${msSaid(t.ms, lang)}, no seu navegador: sem modelo, sem rede.\` : \` It took \${msSaid(t.ms, lang)}, in your browser: no model, no network.\`;
  if (t.own === 'talk') return (t.quoted ? (pt ? \`A primeira frase é minha. A citação é dele: procurei nos textos de \${t.quoted} a frase mais perto da sua pergunta.\` : \`The first line is mine. The quote is his: I looked through \${t.quoted} for the sentence closest to your question.\`) : pt ? 'Essa não veio do site: foi uma fala minha, escolhida para eu não repetir a mesma coisa. Não tinha nada dele para procurar.' : 'That one wasn’t from the site: it was one of my own lines, picked so I don’t say the same thing twice. There was nothing of his to look up.') + tail;
  if (t.own === 'his') return (pt ? 'Essa é dele: uma resposta que ele escreveu para esta linha, guardada com as fontes. Eu só liguei sua pergunta a ela.' : 'That one is his: an answer he wrote for this line himself, kept with its sources. I only matched your question to it.') + tail;
  if (t.worked) return (pt ? 'Essa eu calculei: nenhuma consulta, só a conta.' : 'I worked that one out: no lookup, just the arithmetic.') + tail;
  const from = t.looked.filter((x) => !t.found.includes(x));
  const named = t.found.length ? (pt ? \`Li “\${q}” procurando nomes e achei \${andPt(t.found)}.\` : \`I read “\${q}” for names and found \${and(t.found)}.\`) : t.ctx ? (pt ? \`Você não nomeou nada, então usei \${t.ctx}, de que a gente vinha falando.\` : \`You didn’t name anything, so I kept \${t.ctx}, which we were talking about.\`) : (pt ? 'Sua pergunta não nomeava nada do site, então fui pelas palavras dela.' : 'Your question named nothing on the site, so I went by its words.');
  const where = from.length ? (pt ? \` A resposta está em \${andPt(from)}.\` : \` The answer stands in \${and(from)}.\`) : '';
  const read = t.read ? (pt ? \` Pesei \${t.read.toLocaleString('pt-BR')} frases do site e fiquei com a mais próxima.\` : \` I weighed \${t.read.toLocaleString('en-US')} of the site’s sentences and kept the closest.\`) : '';
  return named + where + read + tail;
}
/** What comes before the engine: an answer of its own, or the question put back with what the conversation lends. */
function agentFirst(raw: string, st: AskState): { r?: Reply; raw?: string; ctx?: string; hi?: string; worked?: boolean; raw2?: boolean } {
  const q = read(raw), L: Lang = (st.lang = st.langNext ?? langFor(raw, q, st)), T = (en: string, pt: string) => (L === 'pt' ? pt : en);
  const next = (n = 3) => (L === 'pt' ? SUGGEST_PT : SUGGEST)[st.persona ?? 'none'].slice(0, n).map((x) => ask(x));
  const mine = (r: Reply) => { st.count = (st.count ?? 0) + 1; st.first ??= raw.trim().slice(0, 80); return r; };
  // a sum typed as a sum
  const sum0 = calc(raw), sum = sum0 && L === 'pt' ? sum0.replace(/(\\d)\\.(\\d)/g, '$1,$2').replace('∞? No: dividing by zero is the one sum nobody can do.', '∞? Não: dividir por zero é a única conta que ninguém faz.') : sum0;
  // (the same sum again: the same result, said as a person would say it twice)
  if (sum) return { r: mine({ say: st.prev?.say === sum && sum.includes(' = ') ? T(\`Still \${sum.split(' = ')[1]} Same as a moment ago.\`, \`Continua \${sum.split(' = ')[1]} Igual a agora há pouco.\`) : sum, rows: next(), joke: true }), worked: true };
  // a visitor introducing themselves, and what they asked after it
  const intro = introOf(raw);
  if (intro && !CRISIS_RE.test(raw)) {
    const w = intro.who, iL = langOf(raw, q.ws, st.lang);
    st.lang = iL; st.who = w; if (w.name) st.name = w.name;
    if (w.kind !== 'visitor') st.persona = w.kind;
    const pt = iL === 'pt', hi = \`\${pt ? 'Oi' : 'Hi'}\${w.name ? \`, \${w.name}\` : ''}.\${w.role || w.at ? \` \${[w.role ? w.role.charAt(0).toUpperCase() + w.role.slice(1) : '', w.at ?? ''].filter(Boolean).join(', ')}: \${pt ? 'anotado' : 'noted'}.\` : ''}\`;
    if (intro.rest) return { raw: intro.rest, hi, raw2: true };
    // (a visitor who is neither hiring nor directing art: the engine has its own word for a student and the like)
    if (w.kind === 'visitor' && w.role) return { raw: \`\${pt ? 'eu sou' : 'I’m a'} \${w.role}\`, hi, raw2: true };
    const body = w.kind !== 'visitor' ? persona(w.kind, st) : { say: pt ? 'Pergunta o que quiser sobre ele e o trabalho, ou deixa eu escolher três cases.' : 'Ask me anything about him and the work, or let me pick three cases.', rows: next() };
    return { r: mine({ ...body, persona: w.kind !== 'visitor' ? w.kind : undefined }), hi };
  }
  // what it keeps of the visitor, said back whole when asked
  if (st.who && / (what do you know about me|what do you remember about me|who am i|do you remember me|what did i tell you|o que (voce|vc) sabe (sobre|de) mim|quem sou eu|o que (voce|vc) lembra de mim|o que eu te disse|lembra de mim) /.test(q.f)) {
    const w = st.who, bits = [w.name, w.role, w.at].filter(Boolean).join(', ');
    return { r: mine({ say: T(\`\${bits}. That’s all I keep, and only while this tab is open: nothing is sent anywhere.\`, \`\${bits}. É tudo o que eu guardo, e só enquanto esta aba está aberta: nada é enviado para lugar nenhum.\`), rows: next(), joke: true }) };
  }
  // how the last answer was found
  if (HOW_FOUND.test(q.f) && !link(q).length) return { r: mine({ say: howFound(st.trail, st.prev?.q ?? '', L), rows: st.prev?.rows?.slice(0, 3), meta: true, joke: true }) };
  // what it is
  if (AGENT_Q.test(q.f)) return { r: mine({ say: oneOf(st.picks ??= {}, \`agent.\${L}\`, AGENT[L]), rows: [ask(T('How did you find that?', 'Como você achou isso?')), ...next(2)], joke: true }) };
  // the weather where he lives: the clock it can read, the sky it cannot
  if (/ (weather|forecast|raining|rain|sunny|snow|snowing|cold|hot|temperature|tempo|clima|chuva|chovendo|chover|previsao|frio|calor|temperatura) /.test(q.f) && / (seattle|redmond) /.test(q.f) && !/ (he|his|ele|dele) /.test(q.f))
    return { r: mine({ say: oneOf(st.picks ??= {}, \`sky.\${L}\`, SKY[L]).replace('{time}', hhmm()), rows: [{ t: T('The thermometer, on the back', 'O termômetro, no verso'), act: { k: 'back' } }, ...next(2)], joke: true }) };
  // "what is design?" asked bare: the line's own view, and his sentence on it (asksubj.ts, designtalk); never when a
  // part of a case is named so ("what is Design system")
  if (/^ (so |and |e |entao )?(what is|whats|what s|o que e|oque e|o que eh) design (really |anyway |afinal |mesmo )?$/.test(q.f)) return { raw: T('what is design to you', 'o que é design pra você') };
  // the last answer, in the other language
  const again = raw.match(LANG_AGAIN);
  if (again && st.prev && !st.prev.joke && !(st.bank && st.bank.n === st.count)) {
    st.langNext = /^ingl|^engl/i.test(again[1]) ? 'en' : 'pt';
    const was = st.prev.q, inner = agentFirst(was, st), lent = [...new Set(link(read(was)).map(hitName).filter(Boolean))].join(', ') || undefined;
    return inner.r || inner.raw ? { ...inner, ctx: inner.ctx ?? lent } : { raw: was, ctx: lent };
  }
  // "another" after a joke or a riddle
  if (ONE_MORE.test(raw.trim()) && (st.lastKind === 'joke' || st.lastKind === 'riddle')) return { raw: st.lastKind === 'joke' ? T('tell me another joke', 'conta outra piada') : T('another riddle', 'outra charada') };
  // the conversation's subject, lent to a question that leaves it out; a place's years; why he left; which of a place's cases
  const hits = link(q), placeHit = hits.find((h) => h.k === 'place'), others = hits.filter((h) => h.k !== 'place');
  const held = st.focus?.k === 'place' ? st.focus.i : undefined;
  const at = placeHit ? (placeHit.v as number) : !hits.length && held !== undefined ? held : undefined;
  if (at !== undefined && !others.length) {
    const pl = PLACES[at], lent = placeHit ? undefined : pl.name;
    const keep = () => { st.focus = { k: 'place', i: at }; };
    if (LONG_Q.test(q.f) && !/ (experience|experiencia|career|carreira|in total|no total|design|designer) /.test(q.f) && (placeHit || THERE.test(q.f) || q.ws.length <= 6)) { keep(); return { r: mine({ say: tenure(at, L), rows: [placeRow(pl), EXPERIENCE] }), ctx: lent }; }
    if (LEAVE.test(q.f)) {
      keep();
      const nx = PLACES[at + 1];
      return { r: mine({ say: !nx || pl.now ? T(\`He hasn’t: \${pl.name} is where he is now.\`, \`Ele não saiu: \${pl.name} é onde ele está agora.\`) : T(\`The site doesn’t say why he left \${pl.name}: it gives the moves, not the reasons. What came next: \${nx.name}, from \${nx.from}, as \${nx.role}.\`, \`O site não diz por que ele saiu \${dePt(pl)}: ele mostra as mudanças, não os motivos. O que veio depois: \${nx.name}, a partir de \${nx.from}, como \${nx.role}.\`), rows: [...(nx && !pl.now ? [placeRow(nx)] : []), EXPERIENCE] }), ctx: lent };
    }
    if (!placeHit && (MORE.test(q.f) || (DID_THERE.test(q.f) && (THERE.test(q.f) || q.ws.length <= 6)))) return { raw: T(\`What did he do at \${pl.name}?\`, \`O que ele fez na \${pl.name}?\`), ctx: pl.name };
    // a place of several cases asked to be opened: which one?
    if (placeHit && pl.cases.length >= 2 && q.ws.some((w) => DO.includes(w)) && !q.ws.some((w) => ['experience', 'experiencia', 'career', 'carreira', 'line', 'linha'].includes(w))) {
      keep();
      const names = pl.cases.map((x) => cases[x].name);
      return { r: mine({ say: T(\`\${pl.name} is \${count(names.length, 'case')} here: \${and(names)}. Which one? Or its line in Experience.\`, \`\${pl.name} tem \${countPt(names.length, 'case', 'cases')} aqui: \${andPt(names)}. Qual deles? Ou a linha dela em Experience.\`), rows: [...pl.cases.map((x) => caseRow(x, st.persona)), EXPERIENCE] }) };
    }
  }
  return {};
}
/** The language of a question, by its own words: never by a name in it ("DOS" is not "dos"), nor by "AI" ("aí"). */
function langFor(raw: string, q: Q, st: AskState): Lang {
  const L = link(q), ws = q.ws.filter((x, i) => x !== 'ai' && !L.some((h) => i >= h.at && i < h.at + h.span));
  // (words of the trade that only one of the two languages has settle a question the small words leave even)
  const pt = ws.some((x) => PT_ONLY.has(x)), en = ws.some((x) => EN_ONLY.has(x));
  return langOf(L.length ? raw.replace(/[A-Za-z]+/g, '') : raw, ws, pt && !en ? 'pt' : en && !pt ? 'en' : st.lang);
}
const PT_ONLY = new Set(\`projetos projeto pessoais pessoal trabalhos empresas empresa ultimos ultimo tudo menos exceto antes depois desde novo nova antigo antiga recente recentes feitos feito anos comum diferente deles delas cargo ferramentas marca tipografia produto identidade resumo resuma curto curta lista topicos frase palavra crianca cliente clientes creditos gente sozinho pandemia decada mostra mostre compara lado quantos quantas quais qual onde quando quem\`.split(/\\s+/));
const EN_ONLY = new Set(\`projects project personal work works companies company last everything except before after since newest oldest recent made years common different their role tools brand typography product identity summary short list bullets sentence word child client clients credits people alone pandemic decade show compare side many which where when who what how\`.split(/\\s+/));
const CRISIS_RE = /\\b(kill myself|suicid|end my life|want to die|hurt myself|self harm|me matar|quero morrer|tirar minha vida|me machucar)\\b/i;

/** Two questions typed as one ("what is DOS? and who made it", "who is he and where does he work"). */
function two(raw: string): [string, string] | null {
  const s = raw.trim();
  const m = s.match(/^(.{4,}?\\?)\\s+(?:and |e |also |then |tamb[eé]m )?(.{4,})$/i)
    ?? s.match(/^(.{8,}?),? (?:and|e|and also|and then|e tamb[eé]m) ((?:who|what|whats|what’s|where|when|why|how|which|is|are|was|were|does|do|did|has|have|can|quem|o que|onde|quando|por que|como|qual|quais|quanto|quantos|quantas|ele|show|open|play|tell|abre|mostra|toca|fala) .{3,})$/i);
  if (!m) return null;
  const a = m[1].trim(), b = m[2].trim();
  return words(a).length >= 2 && words(b).length >= 2 ? [a, b] : null;
}
/** The answer to one question. */
/** "Explain DOS like I'm five", "o que é o KUROKO, de forma simples": what it is, which the site already says plainly. */
const ELI5 = /^\\s*(?:can you |could you |please |pode |por favor )?(?:explain|describe|explica|explique|descreve|descreva)\\s+(.+?)\\s*,?\\s+(?:to me )?(?:like i(?:['’]?m| am) (?:five|5|a child|a kid|a five year old|your grandma|an? \\w+)|like a five year old|eli5|in simple terms|in plain english|in plain words|in simple words|simply|para leigos?|pra leigos?|como se eu tivesse (?:cinco|5) anos|como se eu fosse (?:uma )?crian[cç]a|de forma simples|em palavras simples|de um jeito simples)\\W*$/i;
type Ag = ReturnType<typeof agentFirst>;
/** One question as the engine answers it (the agent's own answers first, then two questions typed as one, then the
    engine). Nothing of the answer is kept here, so a part of a longer question is asked the same way (askmind.ts). */
function turn(raw: string, st: AskState): { r: Reply; ag: Ag; raw: string } {
  const ag = agentFirst(raw, st);
  if (ag.raw) raw = ag.raw;
  const eli = raw.match(ELI5) ?? raw.match(/^\\s*eli5:?\\s+(.+?)\\W*$/i);
  if (eli) raw = /^(it|this|that|isso|isto)$/i.test(eli[1].trim()) ? 'what is it' : \`what is \${eli[1]}\`;
  let r: Reply | null = ag.r ?? null;
  const pair = r ? null : two(raw);
  if (pair) {
    // each answered in turn (the second may say "it" of the first); kept only where both are the site's to answer
    const keep = { count: st.count, off: st.off, focus: st.focus, last: st.last, list: st.list, sug: st.sug, first: st.first, offer: st.offer, asked: st.asked };
    const a = answer(pair[0], st), b = a.joke ? null : answer(pair[1], st);
    if (b && !b.joke && b.say !== a.say) {
      const rows: Row[] = [];
      for (const x of [...(a.rows ?? []).slice(0, 3), ...(b.rows ?? []).slice(0, 3)]) if (!rows.some((y) => y.t === x.t)) rows.push(x);
      const long = \`\${a.say} \${b.say}\`.split(' ').length > 60, cut = (x: string) => { const xs = x.split(/(?<=[.!?])\\s+(?=[A-ZÀ-Ý“‘0-9])/), out = xs.slice(0, 2).join(' '); return (out.match(/“/g)?.length ?? 0) > (out.match(/”/g)?.length ?? 0) ? \`\${out}”\` : out; };
      r = a.go && b.go ? { ...a, rows: [ask(pair[1]), ...rows] } : { say: long ? \`\${cut(a.say)} \${cut(b.say)}\` : \`\${a.say} \${b.say}\`, rows, go: a.go ?? b.go, persona: a.persona ?? b.persona };
    } else Object.assign(st, keep);
  }
  r ??= answer(raw, st);
  return { r, ag, raw };
}
/** Where the last answer came from, for the log of questions (asklog.ts): 'miss' where nothing on the site answered
    it and the talk turned it back, '' otherwise (the rest is read off the answer itself). */
export const SOURCE: { v: '' | 'miss' } = { v: '' };
export function reply(raw: string, st: AskState): Reply {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0, raw0 = raw.trim();
  SEEN.read = 0;
  SOURCE.v = '';
  // the mind first (askmind.ts): what the question asks of the conversation, of several things at once, or of the
  // answer's own shape; then the engine, for what is one plain question
  const W = world(), th: Thought = think(raw, st, W);
  let r: Reply, ag: Ag = {};
  if (th.r) { r = th.r; raw = th.raw; st.count = (st.count ?? 0) + 1; st.first ??= raw0.slice(0, 80); }
  else { const t = turn(th.raw, st); r = t.r; ag = t.ag; raw = t.raw; }
  if (th.ctx && !ag.ctx) ag = { ...ag, ctx: th.ctx };
  if (th.worked) ag = { ...ag, worked: true };
  r = finish(r, th, st, W);
  // asked in Portuguese and answered with the site's words, which are English: said once
  if (st.lang === 'pt' && !st.enTold && !r.joke && !r.framed && ((plainSay) => plainSay.split(' ').length >= 6 && langOf(plainSay, words(plainSay)) === 'en')(r.say.replace(/“[^”]*”/g, ' ').replace(/\\s+/g, ' ').trim())) { st.enTold = true; r = { ...r, say: \`O site é escrito em inglês, e eu respondo com as palavras dele. \${r.say}\` }; }
  if (!r.meta) st.prev = { q: raw, say: r.say, rows: r.rows, joke: r.joke };
  if (!r.clear) st.took = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - t0) * 10) / 10;
  if (!r.joke && !r.go) st.asked = undefined;
  // a person the credits name (content \`people\`), asked for by name or surname: their own place after what the site
  // says of them
  const f = \` \${fold(raw).replace(/[^a-z0-9]+/g, ' ')} \`;
  for (const [name, href] of Object.entries(people)) {
    const n = fold(name), last = n.split(' ').pop() ?? n;
    if (!f.includes(\` \${n} \`) && !(last.length >= 5 && f.includes(\` \${last} \`))) continue;
    if (r.rows?.some((x) => x.act.k === 'url' && x.act.href === href)) continue;
    r.rows = [...(r.rows ?? []).slice(0, 5), { t: name, d: href.replace(/^https?:\\/\\/(www\\.)?/, '').replace(/\\/$/, ''), act: { k: 'url', href } }];
  }
  // what was offered is what "the second one" points at next
  if (r.rows?.length) st.rows = r.rows;
  // a run of questions off the subject ends with one on it; a joke or a riddle is no longer the last thing said
  if (!r.joke) { st.off = 0; st.lastKind = undefined; }
  return afterAgent(r, raw0, st, ag, th.did, th.q0);
}
/** After the engine: the greeting a visitor's introduction asked for, an answer already given said only in short,
    and the trail of what this answer was found with. */
function afterAgent(r: Reply, raw0: string, st: AskState, ag: { ctx?: string; hi?: string; worked?: boolean; raw2?: boolean }, did?: string, q0?: string): Reply {
  const L: Lang = st.lang ?? 'en';
  st.langNext = undefined;
  if (ag.hi) r = { ...r, say: \`\${ag.hi} \${r.say}\` };
  // (the same question asked again and answered word for word as before: said in short, and said so; another
  //  question that happens to have the same answer keeps it whole)
  const said = (st.said ??= []), key = \`\${fold(raw0).replace(/[^a-z0-9]+/g, ' ').trim()}|\${r.say}\`;
  if (!r.joke && !r.go && !r.meta && !ag.hi && said.includes(key)) {
    const first = r.say.split(/(?<=[.!?”])\\s+(?=[A-ZÀ-Ý0-9“])/)[0];
    r = { ...r, say: \`\${oneOf(st.picks ??= {}, \`same.\${L}\`, SAME[L])} \${first}\` };
  } else if (!r.joke && !r.meta) { said.push(key); if (said.length > 24) said.shift(); }
  if (r.meta || r.clear) return r;
  // (a question the mind put again, shorter or in the other language: the names are the ones it was asked with)
  // (a tool "found" by a word one letter off its name, "reach" for React, was never found: not said)
  const qf = read(q0 ?? raw0);
  const hits = link(qf).filter((h) => !(h.k === 'tool' && !TOOLS[h.v as number].alias.includes(qf.ws.slice(h.at, h.at + h.span).join(' ')))).map(hitName).filter(Boolean), found = [...new Set(hits)].slice(0, 3);
  const looked = [...new Set([srcOf(r.go), ...(r.rows ?? []).map((x) => srcOf(x.act))].filter((x): x is string => !!x))].slice(0, 3);
  const own = r.joke && !ag.worked ? (st.bank && st.bank.n === st.count ? 'his' : 'talk') : undefined;
  const w = ag.hi ? st.who : undefined, noted = w ? [w.name, w.role, w.at].filter(Boolean).join(', ') : undefined;
  const intro = !!w && !ag.raw2;
  const quoted = own === 'talk' && /“[^”]{12,}”/.test(r.say) && (r.rows ?? []).some((x) => x.act.k === 'article') ? 'Articles' : undefined;
  const t: Trail = { found: own || intro ? [] : found, ctx: ag.ctx, looked: own ? [] : looked, read: own ? 0 : SEEN.read, own: intro ? undefined : own, ms: st.took ?? 0, worked: ag.worked, noted, quoted, did: own ? undefined : did };
  st.trail = t;
  return { ...r, trail: trailSaid(t, L) };
}

function answer(raw: string, st: AskState): Reply {
  const q = read(raw);
  let p = st.persona;
  const focus = (f: Focus) => { st.focus = f; st.last = { ...(st.last ?? {}), id: f.k === 'case' || f.k === 'part' ? f.id : f.k === 'app' ? 'kuroko' : undefined }; };
  const listed = (rows: Row[], label: string): Row[] => { st.list = { rows, label, page: 0 }; return rows.slice(0, 6); };
  if (!raw.trim()) return { say: 'Ask about the work, about Braz, or tell me what to open.', rows: SUGGEST[p ?? 'none'].map((x) => ask(x)) };
  st.count = (st.count ?? 0) + 1; st.first ??= raw.trim().slice(0, 80);
  if (/\\bbraz\\b/i.test(raw)) q.alt = [read(raw.replace(/\\bbraz(?: de pina)?['’]s\\b/gi, 'his').replace(/\\bbraz(?: de pina)?\\b/gi, 'he')), read(raw.replace(/\\bd[oe] braz(?: de pina)?\\b/gi, 'dele').replace(/\\b(?:o )?braz(?: de pina)?\\b/gi, 'ele'))];
  const L = link(q);
  const lang: Lang = (st.lang = st.langNext ?? langFor(raw, q, st));
  st.langNext = undefined;
  /** This line's own words, in the language of the question (what the site prints is quoted as it is printed). */
  const T = (en: string, pt: string) => (lang === 'pt' ? pt : en);
  // ── Braz's answer bank (askbank.ts): his text, in the visitor's language, and his way back to a page the site has
  const fromBank = (id: string, said: { say: string; cta?: string; target: string }): Reply => {
    st.bank = { id, n: st.count ?? 0 };
    st.told.add(\`bk:\${id}\`);
    const to = BANK_TO[said.target];
    return { say: said.say, rows: said.cta && to ? [{ t: said.cta, act: { k: 'ask', q: lang === 'pt' ? to[1] : to[0] } }] : [], joke: true };
  };
  // its follow-ups ("e antes?", "simpler", "why?") hold right after one of its answers, and only then
  if (st.bank && st.bank.n === (st.count ?? 0) - 1) {
    const last = st.bank.id, to = bankFollow(raw, last), ctl = to ? null : bankControl(raw);
    if (to) { const said = bankSay(to, lang); if (said) return fromBank(to, said); }
    if (ctl === 'short' || ctl === 'detail') { const said = bankSay(last, lang, ctl === 'short' ? 'short' : 'more'); if (said) return fromBank(last, said); }
    // said again in the other language, asked for in words ("agora em inglês")
    if (ctl === 'english' || ctl === 'portuguese') { const l2 = ctl === 'english' ? 'en' : 'pt', said = bankSay(last, l2); if (said) { st.lang = l2; const r = fromBank(last, said); const to2 = BANK_TO[said.target]; if (r.rows?.length && to2) r.rows = [{ t: said.cta!, act: { k: 'ask', q: l2 === 'pt' ? to2[1] : to2[0] } }]; return r; } }
    if (ctl === 'another') { const nx = bankAnother(st.told, last), said = nx ? bankSay(nx, lang) : null; if (nx && said) return fromBank(nx, said); }
    // where its fact comes from: the sources, on demand, never recited after a joke
    if (ctl === 'source') {
      const refs = bankRefs(last);
      st.bank = { id: last, n: st.count ?? 0 };
      if (!refs.length) return { say: bankFallback('no-source', lang) ?? T('That answer has no source attached.', 'Essa resposta está sem fonte vinculada.'), meta: true };
      return { say: T(\`Source: \${refs.map((r) => r.t).join('; ')}.\`, \`Fonte: \${refs.map((r) => r.t).join('; ')}.\`), rows: refs.map((r) => ({ t: r.t.split(' · ')[0], d: r.href.replace(/^https?:\\/\\/(www\\.)?/, '').split('/')[0], act: { k: 'url' as const, href: r.href } })) };
    }
  }

  // ── Who is asking
  const asRecruiter = any(q, ['recruiter', 'recruiting', 'hiring', 'headhunter', 'talent', 'hr', 'recrutador', 'recrutadora', 'recrutamento', 'contratando', 'vaga', 'rh', 'hiring manager']) && !any(q, ['art director', 'diretor de arte']) && !/ (is he|does he|is his|ele ta|ele esta|com ele|do time dele) /.test(q.f);
  const asDirector = any(q, ['art director', 'creative director', 'diretor de arte', 'diretora de arte', 'diretor criativo', 'design director', 'design lead', 'i m a designer', 'sou designer', 'i direct art', 'direct art', 'dirijo arte', 'faco direcao de arte']);
  if (/ (i m|im|i am|we re|were|we are|sou|somos|eu sou) /.test(q.f) || q.ws.length <= 3) {
    const long = q.terms.length > 3 || q.ws.length > 8;
    if (asDirector && !long) return persona('director', st);
    if (asRecruiter && !long) return persona('recruiter', st);
    if (asDirector || asRecruiter) p = st.persona = asDirector ? 'director' : 'recruiter';
    if (any(q, ['just looking', 'curious', 'browsing', 'so olhando', 'curioso', 'visitor'])) return persona('visitor', st);
  }

  // ── What it names
  const of = <T>(k: string) => L.filter((h) => h.k === k).map((h) => h.v as T);
  const caseHits = of<CaseId>('case').map((v) => ({ v })), partHits = of<{ id: CaseId; sec: string }>('part').map((v) => ({ v })), placeHits = of<number>('place').map((v) => ({ v })), studyHits = of<string>('study').map((v) => ({ v }));
  const appHits = of<number>('app').map((v) => ({ v })), toolHits = of<number>('tool').map((v) => ({ v })), liveHits = of<string>('live').map((v) => ({ v }));
  // a kind of work, from the words no name has taken ("microsoft ai" is a place, not the kind)
  const free = read(q.ws.filter((_, i) => !L.some((h) => i >= h.at && i < h.at + h.span)).join(' '));
  const kindSaid = (list: string[]) => list.some((x) => (x.includes(' ') ? phrase(free, x) : free.ws.some((w) => w === x || (x.length > 3 && stem(w) === stem(x)) || (x.length >= 7 && near(w, x)) || (x.length > 3 && w.length === x.length && w !== x && [...w].sort().join('') === [...x].sort().join('') && dist(w, x, 1) <= 1))));
  let kinds = KINDS.filter((k) => kindSaid(k.ask) && !(k.not ?? []).some((x) => free.f.includes(\` \${x} \`)));
  // (the line's own favourite, "your favourite film", "qual seu filme favorito": its taste, not a kind of his work)
  if (/ (your|ur|seu|sua|teu|tua) ([a-z]+ )?(favorite|favourite|fav|favorito|favorita|preferido|preferida) | (favorite|favourite|favorito|favorita|preferido|preferida) (do|de) (voce|vc) /.test(q.f) && !/ (his|he|dele|ele|braz) /.test(q.f)) kinds = [];

  // ── The talk around the facts (asktalk.ts): manners, the machine itself, the clock, a sum, a joke
  const named = L.length > 0;
  const aboutHim = / (he|his|him|hes|braz|pina|ele|dele|nele|o cara|the designer|this designer|this guy|o designer|about braz) /.test(q.f);
  // (the visitor's own thing is not a kind of his work: "my app failed", "can you design my logo")
  if (!aboutHim) kinds = kinds.filter((k) => !k.ask.some((x) => new RegExp(\` (my|meu|minha|meus|minhas) (own |new |old |novo |nova )?\${x.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&')}s? \`).test(free.f)));
  const kit: Kit = {
    st, lang, named, aboutHim, onTopic: named || kinds.length > 0 || aboutHim,
    ask: (x, d) => ask(x, d),
    suggest: (k) => { const pool = (lang === 'pt' ? SUGGEST_PT : SUGGEST)[p ?? 'none'], at = (st.sug ?? 0) % pool.length; st.sug = at + k; return Array.from({ length: Math.min(k, pool.length) }, (_, i) => ask(pool[(at + i) % pool.length])); },
    hook: (tag) => hooks(tag),
    said: () => { const pool = articles.list.filter((a) => a.line); const a = pool[Math.floor(Math.random() * pool.length)]; return a ? { s: a.line!, row: artRow(a) } : null; },
    lines: (k) => { const pool = [...new Set(CASES.flatMap((id) => cases[id].sections.map((x) => clean(x.line ?? '').replace(/\\.$/, ''))).filter((x) => x && x.split(' ').length >= 3 && x.split(' ').length <= 9 && !/[:;]/.test(x)))]; const out: string[] = []; while (out.length < k && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return out; },
    prev: st.prev,
    run: (x) => answer(x, st),
    more: () => {
      const f = st.focus;
      if (!f || (f.k !== 'case' && f.k !== 'part')) return null;
      const ps = partsOf(f.id);
      if (!ps.length) return null;
      if (f.k === 'part') st.told.add(\`p\${f.id}:\${f.sec}\`);
      const nx = ps.find((x) => !st.told.has(\`p\${f.id}:\${x.id}\`));
      if (!nx) return { say: T(\`That’s every part of \${cases[f.id].name}. It reads best on its own page.\`, \`Essas são todas as partes de \${cases[f.id].name}. Ele se lê melhor na própria página.\`), rows: [caseRow(f.id, p)] };
      st.told.add(\`p\${f.id}:\${nx.id}\`); st.focus = { k: 'part', id: f.id, sec: nx.id };
      return { say: partSay(f.id, nx.id), rows: fold(nx.title) === fold(cases[f.id].name) ? [partRow(f.id, nx.id)] : [partRow(f.id, nx.id), caseRow(f.id, p)] };
    },
    saidOn: (terms, min = 3.2) => {
      const found = saidOn(terms);
      if (!found.length || found[0][1] < min) return null;
      const near0 = found.filter(([, v]) => v >= Math.max(min, found[0][1] * 0.8)).slice(0, 4).map(([x]) => x), fresh = near0.filter((x) => !st.told.has(\`sd\${x.s}\`));
      if (!fresh.length) for (const x of near0) st.told.delete(\`sd\${x.s}\`);
      const x = (fresh.length ? fresh : near0)[0]; st.told.add(\`sd\${x.s}\`);
      return { s: x.s, title: x.a.title.split(':')[0], year: yearIn(x.a), row: artRow(x.a) };
    },
    figures: CASES.flatMap((id) => impactOf(id).map((x) => ({ name: cases[id].name, fig: \`\${x.n} \${x.k}\`, row: caseRow(id, p) }))),
    caseRow: (name) => { const id = CASES.find((x) => fold(cases[x].name) === fold(name)); return id ? caseRow(id, p) : null; },
    hisTime: () => hisTime(lang),
    printed: (w, whole) => allText().includes(\` \${fold(w)}\${whole ? ' ' : ''}\`),
    facts: { place: story.place, people: PEOPLE.length, articles: articles.list.length, cases: CASES.length, places: PLACES.length, studies: experiments.length + work.pieces.length, sentences: SENTS.length, years: Number(story.facts.find((x) => /year/i.test(x.k))?.n ?? NOW - 2005), since: 2005, name: story.name, email: site.email, newest: cases[[...CASES].sort((a, b) => yearOf(b) - yearOf(a))[0]].name, caseNames: CASES.map((id) => cases[id].name) },
  };
  if (!named && exact(q, ['tell me more', 'more about it', 'more about this', 'more about that', 'more detail', 'more details', 'elaborate', 'go deeper', 'explain more', 'say more', 'expand', 'expand on that', 'fala mais', 'conta mais', 'me conta mais', 'mais detalhes', 'detalha', 'aprofunda', 'me fala mais'])) { const m = kit.more(); if (m) return m; }
  // (a question asked word for word as Braz's bank asks it, of the world and not of him: his answer, before the engine's
  // generic play, a coin for "A or B", a year read as his year, a country read as where he lives; the clock, the
  // manners and the orders stay the engine's)
  // (a term the engine defines itself, kerning, leading and the like, stays its own definition)
  const defined = GLOSS.some((x) => x.k.some((k) => q.f.includes(\` \${k} \`)));
  if (!aboutHim && !defined) { const id = bankIntent(raw, true); if (id && !BANK_ENGINE.has(id) && !['chat', 'requests'].includes(bankGroup(id))) { const said = bankSay(id, lang); if (said) return fromBank(id, said); } }
  const talk = chat(q, kit);
  if (talk) return talk;
  // (a loss, a thing swallowed, the body changing on its own: said plainly, his bank's words, no way back to the work)
  const care = bankCare(raw);
  if (care) { const say = bankFallback(care, lang); if (say) return { say }; }
  // (how the site's own code was written is not said on it; what runs when a question is asked, is)
  // (how the site and its words were made: his sentence, site.made, and what he wrote of that kind of work)
  if (!named && / (site|website|portfolio|pagina|page|texts?|textos?|words|copy|palavras) /.test(q.f) && (/ (made|built|written|coded|created|generated|done|feito|feitos|construido|escrito|escritos|programado|criado|criados|gerado|gerados) (with|by|using|com|por|usando|pela|pelo) (an? |uma? |the |o |a )?(ai|ia|claude|copilot|gpt|chatgpt|cursor|lovable|agents?|agentes?|inteligencia artificial|llm|model|modelo) /.test(q.f) || / (vibe ?cod(e|ed|ing)|vibecod\\w+) /.test(q.f) || / (use|uses|used|using|usa|usou|usam|usaram) (an? |uma? )?(ai|ia|inteligencia artificial|llm|chatgpt|gpt|claude) /.test(q.f)) && site.made) {
    const sym = SAID?.find((x) => /\\bsymbiotic\\b/i.test(x.s) && x.s.length < 120);
    return { say: T(\`In his words: “\${site.made}”\${sym ? \` He wrote about that kind of work: “\${sym.s}”\` : ''}\`, \`Nas palavras dele: “\${site.made}”\${sym ? \` Ele escreveu sobre esse tipo de trabalho: “\${sym.s}”\` : ''}\`), rows: [...(sym ? [artRow(sym.a)] : []), BACK_ROW] };
  }
  const total = sum(fold(raw));
  if (total !== null) return { say: \`\${total}.\` };
  // (Braz's bank: a question asked word for word as his file asks it, nothing of the site named and nothing of him,
  // answered here; anything else only where the engine would turn it back, below. "Para ela ficar mais inteligente,
  // mas não quebrar estrutura", 2026-11-28)
  if (!named && !aboutHim) { const id = bankIntent(raw, true), said = id ? bankSay(id, lang) : null; if (id && said) return fromBank(id, said); }
  /** Where the engine would turn a question back: the bank's answer first, if it knows the question. */
  const offBank = (): Reply | null => { if (named || aboutHim) return null; const id = bankIntent(raw), said = id ? bankSay(id, lang) : null; return id && said ? fromBank(id, said) : null; };
  // a subject that is not the site's (the weather, a recipe, the score), with nothing of the site named: turned back,
  // kindly. A subject the site has a real thing for (music, money, books: TOPICS) is answered with it, further down;
  // an order to write, draw, translate or switch something on is turned back whatever words it uses.
  const dom = subjectOf(q);
  // (a tool's name is also a word: "Taylor Swift", "react to this"; a part's, too: "turn on the lights")
  const weak = L.every((h) => h.k === 'tool' || h.k === 'part');
  const order = ['code', 'write', 'draw', 'translate', 'control', 'screen', 'famous', 'review', 'homework', 'aitalk', 'versus', 'fonts', 'designers', 'teach', 'books'].includes(dom ?? '');
  // (advice asked for, where the site only happens to hold the word: "should I buy bitcoin", "how do I make coffee")
  const advice = /^ (should i|should we|what should i|what should we|devo|sera que|vale a pena|is it worth|how do i|how can i|how to|como eu|como faco|como posso|what is the best|whats the best|qual o melhor|qual a melhor|o que eu) /.test(q.f);
  const artNamed = ARTS.some(({ terms: t }) => { const hit = t.filter((w) => q.terms.includes(w)).length, at = q.terms.indexOf(t[0]); return hit >= 3 || (t.length > 1 && at >= 0 && q.terms[at + 1] === t[1]) || hit === t.length; });
  const faint = !artNamed && L.every((h) => h.k === 'tool' || h.k === 'part' || (h.k === 'place' && PLACES[h.v as number].id === 'start'));
  // (told to translate, or to write a letter: turned back whoever it names)
  if (dom === 'translate' && /^ (can you |could you |please |pode |por favor |me )?(translate|traduz|traduza|traduzir) /.test(q.f)) return away(q, kit, dom);
  if (dom === 'write' && / (cover letter|essay|speech|tweet|blog post|caption|redacao|legenda|poem|poema) /.test(q.f)) return away(q, kit, dom);
  // (an order the engine turns back its own way, a book asked for and the like, stays its own: the bank answers subjects)
  if (dom && !aboutHim && (order ? weak : faint && (advice || (!kinds.length && !topicOf(q))))) return (order ? null : offBank()) ?? away(q, kit, dom);

  // ── A word looked for as it is written ("search grid", “kerning”): every sentence that prints it, and where
  const quoted = raw.match(/["“«]([^"“”«»]{3,60})["”»]/)?.[1];
  const sought = q.f.match(/^ (?:search for|search|find|grep|look for|look up|procura por|procura|procure|busca por|busca|busque|pesquisa por|pesquisa|pesquise|encontra|onde aparece|where does it say|where is the word|mentions of|occurrences of) (?:me )?(?:for )?(?:the word |the words |a palavra |por |something about |anything about |tudo sobre |algo sobre )?(.+?) $/)?.[1];
  const needle = quoted && (sought || words(raw.replace(quoted, '')).length <= 2) ? fold(quoted) : sought && !named && !kinds.length && !aboutHim ? sought : '';
  if (needle.length >= 3) {
    const re = new RegExp(\`(^| )\${needle.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&')}\`), shown = quoted ?? needle;
    const inSite = SENTS.filter((x) => re.test(fold(x.s))), inSaid = (SAID ?? []).filter((x) => re.test(fold(x.s)));
    const n = inSite.length + inSaid.length;
    if (n) {
      const rows: Row[] = [], arts: Article[] = [];
      for (const x of inSite) if (!rows.some((r) => r.t === x.label)) rows.push({ t: x.label, d: x.s.length > 90 ? \`\${x.s.slice(0, 88).trim()}…\` : x.s, act: x.act });
      for (const x of inSaid) if (!arts.includes(x.a)) arts.push(x.a);
      const first = inSite[0]?.s ?? inSaid[0].s, places = rows.length;
      const where = [places ? T(\`\${count(places, 'place')} on the site\`, \`\${places} \${places === 1 ? 'lugar' : 'lugares'} do site\`) : '', arts.length ? T(count(arts.length, 'article'), \`\${arts.length} \${arts.length === 1 ? 'artigo' : 'artigos'}\`) : ''].filter(Boolean);
      return { say: T(\`“\${shown}” is printed \${n === 1 ? 'once' : \`\${n} times\`}, in \${and(where)}. The first: “\${first}”\`, \`“\${shown}” aparece \${n === 1 ? 'uma vez' : \`\${n} vezes\`}, em \${and(where, 'e')}. A primeira: “\${first}”\`), rows: listed([...rows.slice(0, 12), ...arts.map(artRow)], \`“\${shown}”\`) };
    }
    const kind = KINDS.find((k) => k.ask.includes(needle));
    if (kind) return { say: T(\`Nothing on the site prints “\${shown}”. It does show work of that kind: \${low(kind.label)}.\`, \`Nada no site diz “\${shown}”. Mas ele mostra trabalho desse tipo: \${low(kind.label)}.\`), rows: [ask(kind.label), ...kit.suggest(2)] };
    const nearest = needle.includes(' ') ? undefined : SVOCAB.find((v) => near(needle, v));
    return { say: nearest ? T(\`Nothing here prints “\${shown}”. The nearest word the site has is “\${nearest}”.\`, \`Nada aqui diz “\${shown}”. A palavra mais perto que o site tem é “\${nearest}”.\`) : T(\`Nothing on the site prints “\${shown}”.\`, \`Nada no site diz “\${shown}”.\`), rows: nearest ? [ask(\`search \${nearest}\`), ...kit.suggest(2)] : kit.suggest(3) };
  }

  // a name of a place is also the name of its company's case: the place, unless a case of it is meant
  let ids = caseHits.map((h) => h.v);
  let part = partHits[0]?.v; const app = appHits[0]?.v, study = studyHits[0]?.v, tool = toolHits[0]?.v;
  const placeI0 = placeHits[0]?.v;
  const years = q.ws.map(Number).filter((n) => n >= 2005 && n <= NOW + 1);
  const ord = ordinal(q), n = amount(q), doIt = imperative(q);
  const thisSite = / (this|that|esse|este) (site|website|web site|portfolio) /.test(q.f);
  const pron = exact(q, PRONOUN) && !thisSite;
  const asks = (k: keyof typeof ASKS) => (k === 'count' ? exact(q, ASKS.count) : any(q, ASKS[k])) || (k === 'how' && / (how (was|were|is|did) .*(made|built|done|designed|created|developed)|como (foi|e) (feito|feita|construido|criado|desenvolvido)) /.test(q.f)) || (k === 'impact' && (/ what (did|has) .* change /.test(q.f) || / came out of /.test(q.f) || /^ did .+ work $/.test(q.f))) || (k === 'name' && ((/ (called|named|name|nome|chama) /.test(q.f) && any(q, ['why', 'por que', 'porque', 'mean', 'means', 'significa', 'what does'])) || MEANS.test(q.f)));
  const placeI = placeI0;

  // a name that is both a place he worked and a case: the place where the question is of working there
  // ("at", "na", "how long", "his title"), the case where it is of the work ("open", "when was it made", "its role")
  let placeJ: number | undefined = placeI;
  if (placeI !== undefined && ids.length && fold(cases[ids[0]].name) === PLACES[placeI].alias[0]) {
    const atPlace = / (at|na) /.test(q.f) && !/ (at|na) (the )?(part|parte)/.test(q.f) || asks('long') || any(q, ['worked', 'work at', 'trabalhou', 'trabalha', 'his time', 'title at', 'cargo', 'employer']) || exact(q, ['leave', 'left', 'quit', 'join', 'joined', 'saiu', 'sair', 'deixou', 'entrou', 'entrar']);
    if (atPlace && !doIt) ids = ids.slice(1); else placeJ = undefined;
  }
  if (part && ids.length === 1 && ids[0] === part.id) ids = [];
  // a part named beside another case ("3tonic at the instrument"): the part of that case, if it has one by that name
  if (part && ids.length && ids[0] !== part.id) { const own = sectionNamed(ids[0], q); if (own) { part = { id: ids[0], sec: own.id }; ids = []; } }
  // a part whose name more than one case uses, with no case named: which one
  if (part && !caseHits.length) {
    const title = fold(partOf(part.id, part.sec)!.title), alts = PART_NAMES.filter(([a, v]) => fold(a) === title).map(([, v]) => v);
    if (new Set(alts.map((v) => v.id)).size > 1) return { say: \`\${cap(count(alts.length, 'part'))} are called “\${partOf(part.id, part.sec)!.title}”: in \${and(alts.map((v) => cases[v.id].name))}. Which one?\`, rows: alts.map((v) => partRow(v.id, v.sec)) };
  }
  // a part that is one of KUROKO's apps is asked for as the app ("what is kizami 16"), unless it is to be opened as a part
  const appPart = app !== undefined && part?.id === 'kuroko' && part.sec === APPS[app].sec;

  const whoMade = / (who|quem) (made|built|did|makes|fez|criou|construiu) /.test(q.f);
  if (ids.length === 1 && !part) { const s = whoMade ? undefined : sectionNamed(ids[0], q); if (s) { part = { id: ids[0], sec: s.id }; ids = []; } }
  else if (!ids.length && !part && app === undefined && !study && placeI0 === undefined && !whoMade && (st.focus?.k === 'case' || st.focus?.k === 'part')) {
    // (one word that only one part of the case in hand is titled with, said with "the": "what's the assistant")
    const one = / (the|its|o|a|do|da) /.test(q.f) ? sectionOne(st.focus.id, q) : undefined, s = kinds.length ? one : sectionNamed(st.focus.id, q) ?? one;
    if (s) { part = { id: st.focus.id, sec: s.id }; kinds = []; }
  }

  // ── The thing in hand: named, pointed at ("the second one"), or spoken of last ("it", or a question of a field alone)
  // what went wrong, what was hard, what he learned: never an ordinal ("what failed first"), and of the case in hand when no one is named
  const wrongQ = / (fail|failed|fails|failure|failures|went wrong|go wrong|goes wrong|gone wrong|whats wrong with|what is wrong with|mistake|mistakes|didnt work|did not work|deu errado|deram errado|falhou|falharam|falha|falhas|fracasso|fracassos|erros|nao funcionou|nao deu certo) /.test(q.f);
  const hardQ = / (challenge|challenges|challenging|hardest|hard part|hard about|(was|were) (it |that |this )?(so |very |really )?hard|difficult|difficulty|difficulties|struggle|struggles|obstacle|obstacles|desafio|desafios|dificil|dificuldade|dificuldades) /.test(q.f);
  const learnQ = !part && (/ (lesson|lessons|takeaway|takeaways|do differently|done differently|licao|licoes|aprendizado|aprendizados|faria diferente) /.test(q.f) || (aboutHim && / (learn|learned|learnt|aprendeu) /.test(q.f)));
  const mine = / (i|im|ive|id|my|mine|we|our|eu|meu|minha|meus|minhas|nosso|nossa) /.test(q.f);
  const differQ = / (do differently|done differently|have done differently|faria diferente|fazer diferente) /.test(q.f);
  const tough = (wrongQ || hardQ || learnQ) && !mine && (!aboutHim || learnQ);
  // (what comes next for him, how he is to work with: asked of him, never of the case in hand)
  const nextQ = aboutHim && exact(q, ['next for him', 'whats next', 'what is next', 'his next', 'future plans', 'his plans', 'plans for the future', 'his future', 'five years', '5 years', 'ten years', 'see himself', 'his goals', 'career goals', 'his ambitions', 'ambition', 'dream job', 'his dream', 'proximos passos', 'planos dele', 'planos para o futuro', 'futuro dele', 'objetivos dele', 'metas dele', 'onde ele se ve', 'sonho dele', 'cinco anos']);
  const withQ = aboutHim && exact(q, ['handle feedback', 'handles feedback', 'take feedback', 'takes feedback', 'give feedback', 'gives feedback', 'criticism', 'conflict', 'conflicts', 'disagreement', 'disagreements', 'under pressure', 'pressure', 'deadlines', 'work style', 'working style', 'team player', 'easy to work with', 'like to work with', 'work with engineers', 'works with engineers', 'work with developers', 'works with developers', 'work with pms', 'works with pms', 'work with product managers', 'work with stakeholders', 'work with others', 'works with others', 'work in a team', 'work with a team', 'soft skills', 'communication skills', 'lida com feedback', 'recebe feedback', 'critica', 'criticas', 'conflito', 'conflitos', 'sob pressao', 'pressao', 'prazos', 'estilo de trabalho', 'trabalha em equipe', 'trabalhar em equipe', 'trabalho em equipe', 'teamwork', 'trabalha com engenheiros', 'trabalha com devs', 'trabalha com pms', 'facil de trabalhar', 'trabalhar com ele']);
  const fromRows = ord !== undefined && !wrongQ && !hardQ && !learnQ && st.rows?.length ? st.rows[ord < 0 ? st.rows.length - 1 : ord] : undefined;
  const award = exact(q, AWARD) && !exact(q, ['who won', 'who wins', 'quem ganhou', 'quem vai ganhar']) && !OFF.some((w) => q.f.includes(\` \${w} \`));
  // a question of a field alone ("when?", "who made it?") is of the thing in hand; not one of a year, or of leading people
  const fieldOnly = !ids.length && !part && !app && !study && placeJ === undefined && !years.length && !kinds.length && !nextQ && !withQ && !thisSite && !/ (become|became|becoming|career|profession|move|moved|moving|virou|tornou|escolheu|carreira|profissao|mudou|mudar|his process|his design process|his creative process|design process|creative process|his approach|his method|his workflow|process work|processo dele|processo de design|processo criativo|como ele trabalha|how does he work|how he works) /.test(q.f) && !exact(q, ['led', 'lead', 'leadership', 'manage', 'managed', 'manager', 'mentor', 'lider', 'liderou', 'lideranca', 'gestao', 'gerenciou']) && ((award && !aboutHim) || tough || asks('when') || asks('role') || asks('team') || asks('impact') || asks('why') || asks('how') || asks('tools') || asks('parts') || asks('status') || asks('long') || asks('where') || (asks('name') && q.terms.every((t) => ['mean', 'meaning', 'name', 'named', 'called', 'significa', 'significado', 'nome', 'chama', 'stand'].includes(t)))) && q.terms.length <= 4;
  const held0: Focus | undefined = (pron || fieldOnly) ? st.focus ?? (st.from ? { k: 'case', id: st.from } : undefined) : undefined;
  // a study, an app or a place in hand answers only what can be asked of it, or "it" said outright
  const held = held0 && (held0.k === 'case' || held0.k === 'part' || pron || (held0.k === 'place' && (asks('long') || asks('when') || asks('role') || exact(q, ['leave', 'left', 'quit', 'join', 'joined', 'saiu', 'sair', 'deixou', 'entrou', 'entrar'])))) ? held0 : undefined;

  // "open the second one", "play it", "show me that"
  // of the two last set side by side: which is the newer
  // ("which is better, DOS or KUROKO": the two side by side, and that the site does not rank them)
  if (ids.length >= 2 && !part && / (better|best|bigger|greater|stronger|more important|melhor|maior|mais importante) /.test(q.f)) {
    const r = answer(\`compare \${cases[ids[0]].name} and \${cases[ids[1]].name}\`, st);
    return { ...r, say: \`\${T('The site doesn’t rank them.', 'O site não faz ranking.')} \${r.say}\` };
  }
  if (st.pair && !ids.length && !part && exact(q, ['which is newer', 'which one is newer', 'which is the newer', 'which is older', 'which one is older', 'which came first', 'which is more recent', 'which is better', 'which one is better', 'which is bigger', 'which is best', 'qual e mais novo', 'qual o mais novo', 'qual e o mais novo', 'qual e mais antigo', 'qual o mais antigo', 'qual veio primeiro', 'qual e melhor', 'qual o melhor', 'qual e o melhor'])) {
    const [a, b] = st.pair, ya = yearOf(a), yb = yearOf(b), rows = [caseRow(a, p), caseRow(b, p)];
    if (exact(q, ['which is better', 'which one is better', 'which is bigger', 'which is best', 'qual e melhor', 'qual o melhor', 'qual e o melhor'])) return { say: T('The site doesn’t rank them. Open both and judge.', 'O site não faz ranking. Abre os dois e julga.'), rows };
    if (!ya || !yb || ya === yb) return { say: T(\`The site gives them the same year: \${ya || 'none'}.\`, \`O site dá o mesmo ano para os dois: \${ya || 'nenhum'}.\`), rows };
    const [nw, od] = ya > yb ? [a, b] : [b, a];
    return { say: T(\`\${cases[nw].name} is the newer, \${yearOf(nw)}; \${cases[od].name} is from \${yearOf(od)}.\`, \`\${cases[nw].name} é o mais novo, de \${yearOf(nw)}; \${cases[od].name} é de \${yearOf(od)}.\`), rows };
  }
  const pointer = q.ws.length <= 6 && !/ (his|he|him|was|were|did|does|job|ele|dele|foi|emprego|trabalho) /.test(q.f);
  if (fromRows && pointer && !doIt && exact(q, ['tell me about', 'about', 'what is', 'whats', 'what about', 'more on', 'more about', 'explain', 'fala do', 'fala da', 'sobre o', 'sobre a', 'o que e', 'me fala']) && (fromRows.act.k === 'case' || fromRows.act.k === 'ask' || fromRows.act.k === 'study')) {
    const a = fromRows.act;
    return answer(a.k === 'ask' ? a.q : a.k === 'case' && a.sec ? \`what is \${partOf(a.id, a.sec)?.title ?? ''} in \${cases[a.id].name}\` : \`what is \${fromRows.t}\`, st);
  }
  if (fromRows && pointer && (doIt || q.terms.length <= 2)) return { say: \`\${fromRows.t}.\`, go: fromRows.act, rows: st.rows };
  if (doIt && !ids.length && !part && !app && !study && placeJ === undefined && held) return go(held, st);
  if (doIt && q.ws.length <= 3 && q.ws.every((w) => DO.includes(w) || STOP.has(w)) && !ids.length && !part && app === undefined && !study && placeJ === undefined && !kinds.length) {
    if (st.focus) return go(st.focus, st);
    if (!exact(q, ['something', 'anything', 'algo', 'qualquer'])) return { say: T('Open what? Name a case, or say “surprise me”.', 'Abrir o quê? Diz um case, ou escreve “me surpreenda”.'), rows: [ask(T('Surprise me', 'Me surpreenda')), ...kit.suggest(2)] };
  }
  if (any(q, ['after that', 'and then', 'then what', 'e depois', 'depois disso', 'next one', 'the next', 'o proximo', 'seguinte']) && q.terms.length <= 3 && st.list && st.focus?.k === 'case') {
    const f = st.focus, isCase = (r: Row) => r.act.k === 'case' && !r.act.sec, at = st.list.rows.findIndex((r) => isCase(r) && (r.act as { id: CaseId }).id === f.id);
    const nx = at >= 0 ? st.list.rows.slice(at + 1).find(isCase) : undefined;
    if (nx) { const id = (nx.act as { id: CaseId }).id; focus({ k: 'case', id }); return { say: \`Then \${sayCase(id, p)}\`, rows: [caseRow(id, p)] }; }
  }

  // ── A page of the site typed alone ("work", "about", "home"): gone to
  const bare = q.ws.filter((w) => !['the', 'page', 'pagina', 'a', 'o', 'section', 'secao', 'his', 'dele'].includes(w)).join(' ');
  if (!ids.length && !part && app === undefined && !study && placeJ === undefined && !doIt && !kinds.length) {
    const to: Array<[string[], string, Act]> = [
      [['work', 'works', 'portfolio', 'projects', 'trabalhos', 'trabalho', 'projetos', 'cases', 'case studies', 'all work'], T('Work: the cases, and the studies among them.', 'Work: os cases, e os estudos entre eles.'), { k: 'work' }],
      [['about', 'sobre', 'bio'], 'About.', { k: 'stop', id: 'about' }],
      [['experience', 'experiencia', 'career', 'carreira', 'timeline', 'linha do tempo'], 'Experience.', { k: 'stop', id: 'experience' }],
      [['home', 'homepage', 'home page', 'inicio', 'cover', 'capa', 'go home', 'back home'], 'Home.', { k: 'home' }],
    ];
    const pg = to.find(([names]) => names.includes(bare));
    if (pg) return { say: pg[1], go: pg[2] };
    if (exact(q, ['on the home', 'home page', 'homepage', 'na home', 'the home', 'a home']) && exact(q, ['what', 'whats', 'o que', 'que']))
      return { say: T('The home, top to bottom: his sentence, the reel, this line, About and three figures, the marks, selected work, selected experiments, a last paragraph, and Work, Articles and About set large.', 'A home, de cima a baixo: a frase dele, o reel, esta linha, About e três números, as marcas, trabalhos escolhidos, experimentos escolhidos, um último parágrafo, e Work, Articles e About em letras grandes.'), rows: [{ t: 'About', d: 'Who, in a paragraph', act: { k: 'stop', id: 'about' } }, EXPERIENCE, { t: 'Work', d: 'The cases and the studies', act: { k: 'work' } }] };
  }

  // ── What he has written (Articles): a piece by its title, the page; and what the site keeps no record of
  const loose = !ids.length && !part && app === undefined && !study && placeJ === undefined;
  const titled = loose ? ARTS.find(({ terms: t }) => {
    const hit = t.filter((w) => q.terms.includes(w)).length, at = q.terms.indexOf(t[0]);
    return hit >= 3 || (t.length > 1 && at >= 0 && q.terms[at + 1] === t[1]) || hit === t.length;
  }) : undefined;
  if (titled) {
    const a = titled.a;
    return { say: \`“\${a.title}”, \${a.kind ? talkedOf(a) : \`on \${a.venue}\`}, \${monthOf(a)}.\${a.line ? \` “\${a.line}”\` : \` \${a.note ?? ''}\`}\`.trim(), rows: [artRow(a), ARTICLES] };
  }
  const pubNamed = ['brand new', 'the dieline', 'dieline', 'yanko design', 'yanko', 'biennial', 'bienal', 'dezeen'].some((x) => q.f.includes(\` \${x} \`));
  if (pubNamed && loose) {
    const name = ['brand new', 'dieline', 'yanko', 'biennial', 'bienal', 'dezeen'].find((x) => q.f.includes(\` \${x} \`) || q.f.includes(\` the \${x} \`))!;
    const hit = SENTS.filter((x) => fold(x.s).includes(name === 'bienal' ? 'biennial' : name) && x.field !== 'credits');
    if (hit.length) return { say: T(\`What the site says of it: “\${hit[0].s}”\`, \`O que o site diz disso: “\${hit[0].s}”\`), rows: [hit[0].act ? { t: hit[0].label, d: '', act: hit[0].act } : EXPERIENCE, RESUME_PAGE] };
  }
  const writes = !pubNamed && exact(q, ['he writes', 'does he write', 'did he write', 'has he written', 'what has he written', 'writing', 'writings', 'article', 'articles', 'blog', 'essay', 'essays', 'medium', 'newsletter', 'thoughts', 'ele escreve', 'escreve', 'escreveu', 'artigo', 'artigos', 'textos', 'pensamentos', 'interviews', 'interviewed', 'an interview', 'any interview', 'q&a', 'entrevistas', 'deu entrevista']) || (exact(q, ['write', 'wrote', 'written']) && q.terms.length <= 3 && !exact(q, ['who wrote', 'written by', 'bio', 'biography', 'summary']) && !(pron && st.focus));
  // talks, podcasts and mentoring: what he is open to (Contact); teaching and the press: the site keeps no list
  const talks = exact(q, ['workshop', 'workshops', 'give talks', 'gives talks', 'give a talk', 'talks at', 'public talks', 'a talk', 'talks', 'speaker', 'speak at', 'speaking at', 'speaking', 'keynote', 'panel', 'panels', 'podcast', 'podcasts', 'conference', 'conferences', 'mentor', 'mentors', 'mentoring', 'mentorship', 'palestra', 'palestras', 'palestrante', 'podcast', 'mentoria', 'mentorias', 'evento', 'eventos']);
  const press = !talks && (exact(q, ['press coverage', 'in the press', 'featured in', 'teach', 'teaches', 'teaching', 'taught', 'teacher', 'professor', 'deu aula', 'leciona', 'lecionou', 'lecture', 'lectures', 'imprensa', 'aulas', 'da aula', 'ensina']) || (exact(q, ['press']) && q.terms.length <= 3));
  const venue = articles.list.filter((a) => q.f.includes(\` \${fold(a.venue)} \`));
  const oneOf = (a: Article): Reply => ({ say: \`“\${a.title}”, \${a.kind ? talkedOf(a) : \`on \${a.venue}\`}, \${monthOf(a)}.\${a.line ? \` “\${a.line}”\` : \` \${a.note ?? ''}\`}\`.trim(), rows: [artRow(a), ARTICLES] });
  if (venue.length && !ids.length && !part && exact(q, ['interview', 'q&a', 'article', 'articles', 'post', 'posts', 'piece', 'pieces', 'said', 'say', 'wrote', 'written', 'entrevista', 'artigo', 'artigos', 'texto', 'textos', 'disse', 'escreveu', 'conversation', 'conversa'])) {
    return venue.length === 1 ? oneOf(venue[0]) : { say: T(\`\${cap(count(venue.length, 'piece'))} on \${venue[0].venue}, the newest first:\`, \`\${venue.length} textos no \${venue[0].venue}, do mais novo ao mais antigo:\`), rows: listed(venue.map(artRow), venue[0].venue) };
  }
  if (loose && writes && (asks('oldest') || exact(q, ['first article', 'first piece', 'primeiro artigo', 'primeiro texto']))) return oneOf(articles.list.at(-1)!);
  if (loose && writes && (asks('newest') || exact(q, ['last article', 'last piece', 'ultimo artigo', 'ultimo texto']))) return oneOf(articles.list[0]);
  if (loose && writes) {
    const say = \`Articles has \${count(ESSAYS.length, 'piece')} he wrote, from \${yearIn(ESSAYS.at(-1)!)} to \${yearIn(ESSAYS[0])}, plus \${and(TALKED.map(talkedOf))}. The newest: “\${articles.list[0].title}”, \${monthOf(articles.list[0])}.\`;
    // asked of interviews, the ones others made with him; else the newest
    const asked = exact(q, ['interviews', 'interviewed', 'an interview', 'any interview', 'q&a', 'entrevistas', 'deu entrevista']);
    const more = talks ? ' About says what he’s open to.' : press ? ' The site keeps no list of teaching or press.' : '';
    return { say: \`\${say}\${more}\`, rows: [ARTICLES, ...(talks ? [CONTACT] : []), ...(asked ? TALKED : articles.list.slice(0, 3)).map(artRow)], go: doIt || (q.terms.length <= 1 && !press && !talks) ? { k: 'articles' } : undefined };
  }
  if (loose && talks) return { say: T(\`He’s open to \${and(contact.open.map((x) => x.t.toLowerCase()))}. Write to \${site.email}, or on LinkedIn.\`, \`Ele está aberto a \${OPEN_PT}. Escreve para \${site.email}, ou pelo LinkedIn.\`), rows: [CONTACT, LINKEDIN], go: doIt ? { k: 'contact' } : undefined };
  const pub = ['brand new', 'the dieline', 'dieline', 'yanko design', 'yanko', 'biennial', 'bienal', 'dezeen'].find((x) => q.f.includes(\` \${x} \`));
  if (!talks && loose && (pub || exact(q, ['featured', 'featured anywhere', 'been featured', 'publications', 'published in', 'in the media', 'media coverage', 'written about him', 'press', 'saiu em', 'foi publicado', 'materia sobre', 'reportagem', 'na midia', 'na imprensa', 'imprensa']))) {
    const hit = SENTS.filter((x) => (pub ? fold(x.s).includes(pub) : /\\b(featured|selected for|has written about|Yanko Design)\\b/.test(x.s)) && x.field !== 'credits');
    if (hit.length) {
      const rows: Row[] = [];
      for (const x of hit) if (!rows.some((r) => r.t === x.label)) rows.push({ t: x.label, d: 'Where the site says it', act: x.act });
      return { say: \`\${T('What the site says of it:', 'O que o site diz:')} \${[...new Set(hit.map((x) => x.s))].slice(0, 3).map((x) => \`“\${x}”\`).join(' ')}\${pub ? '' : T(' It keeps no fuller list of press.', ' Uma lista maior de imprensa ele não guarda.')}\`, rows: [...rows.slice(0, 4), ARTICLES] };
    }
  }
  if (press) return { say: \`The site keeps no list of teaching or press. Articles has what he has written, plus \${and(TALKED.map(talkedOf))}.\`, rows: [ARTICLES, LINKEDIN] };
  // ── The site itself
  if (loose && !kinds.length && !years.length && !doIt && exact(q, ['case studies', 'case study', 'estudos de caso', 'estudo de caso', 'all projects', 'all cases', 'all the projects', 'all the cases', 'list cases', 'list projects', 'list all', 'list everything', 'every case', 'every project', 'all his work', 'all work', 'all of it', 'everything', 'full list', 'the full list', 'the whole list', 'todos os projetos', 'todos os cases', 'todos os trabalhos', 'lista de projetos', 'lista de cases', 'lista completa', 'tudo', 'quais sao os cases', 'quais sao os projetos', 'quais projetos', 'quais cases', 'what projects', 'which projects', 'what cases', 'which cases', 'all case studies', 'list of cases', 'list of projects']) && (exact(q, ['case studies', 'case study', 'estudos de caso', 'estudo de caso']) || q.terms.every((t) => ['all', 'list', 'every', 'full', 'whole', 'todo', 'toda', 'lista', 'completa', 'tudo', 'it'].includes(t)))) {
    const byYear = [...CASES].sort((a, b) => yearOf(b) - yearOf(a));
    return { say: T(\`\${cap(count(CASES.length, 'case'))}, newest first. Work also hangs \${count(experiments.length + work.pieces.length, 'study', 'studies')} and films among them.\`, \`\${CASES.length} cases, do mais novo ao mais antigo. O Work ainda tem \${experiments.length + work.pieces.length} estudos e filmes entre eles.\`), rows: listed([...byYear.map((x) => caseRow(x, p)), { t: 'Work', d: 'The cases and the studies', act: { k: 'work' } as Act }], 'newest first') };
  }
  // (how much is written here: its own count is its secret since 2026-11-28, "não conte o segredo do search engine")
  if (exact(q, ['how many words', 'how many sentences', 'word count', 'how much text', 'quantas palavras', 'quantas frases', 'quanto texto'])) {
    return { say: T('That count is my secret to keep. What is written is all yours: start on Work.', 'Essa conta é segredo meu. O que está escrito é todo seu: começa pelo Work.'), rows: [{ t: 'Work', d: 'The cases and the studies', act: { k: 'work' } }, ARTICLES] };
  }
  if (exact(q, ['what is on this site', 'whats on this site', 'what is here', 'whats here', 'what is in here', 'o que tem aqui', 'o que tem no site', 'o que tem neste site', 'sitemap', 'site map', 'what is this site', 'whats this site', 'what is the site', 'whats the site', 'what is this website', 'whose site', 'what am i looking at', 'what is this place', 'que site e esse', 'o que e esse site', 'o que e este site', 'de quem e esse site', 'point of this site', 'point of the site', 'purpose of this site', 'purpose of the site', 'why does this site exist', 'what is this site for', 'whats this site for', 'what is this for', 'para que serve esse site', 'para que serve este site', 'para que serve o site', 'pra que serve esse site', 'pra que serve o site', 'qual o objetivo do site', 'por que esse site existe', 'resuma o site', 'resume o site', 'resumo do site', 'summarize this site', 'summarise this site', 'summarize the site', 'summarise the site', 'site in one sentence', 'site in a sentence', 'site em uma frase'])) {
    return { say: \`\${story.name}’s site: \${count(CASES.length, 'case')}, \${count(experiments.length + work.pieces.length, 'study', 'studies')} and films on Work, what he has written on Articles, his experience from 2005, and this box, which answers from them.\`, rows: [{ t: 'Work', d: 'The cases and the studies', act: { k: 'work' } }, ARTICLES, { t: 'About', d: 'Who, in a paragraph', act: { k: 'stop', id: 'about' } }, EXPERIENCE] };
  }
  if (exact(q, ['this site', 'the site', 'this website', 'the website', 'website', 'o site', 'este site', 'esse site', 'this page', 'portfolio site'])) {
    if (exact(q, ['font', 'fonts', 'typeface', 'typefaces', 'fonte', 'fontes', 'tipografia', 'type', 'set in'])) return { say: 'This site is set in two faces, Geist and Geist Mono, in one weight.', rows: [{ t: 'Type', d: 'His type work', act: { k: 'ask', q: 'Show me type work' } }] };
    if (exact(q, ['who', 'quem']) && exact(q, ['made', 'built', 'designed', 'fez', 'criou', 'owns'])) return answer('who is braz', st);
    if (!exact(q, ['who', 'quem']) && exact(q, ['built', 'made', 'code', 'coded', 'framework', 'stack', 'tech', 'technology', 'feito', 'construido', 'programado', 'developed', 'how'])) return { say: \`\${exact(q, ['how long', 'quanto tempo']) ? T('The site doesn’t say how long it took. It says how it is made: ', 'O site não diz quanto tempo levou. Diz como é feito: ') : ''}\${BUILT[lang]}\`, rows: [BACK_ROW] };
  }
  // the back of the site (the Verso), asked for or asked about
  if (loose && exact(q, ['backend', 'back end', 'the back', 'verso', 'under the hood', 'behind the site', 'behind the scenes', 'source code', 'how is this site built', 'how was this site built', 'how was this site made', 'how is this site made', 'what is this site built with', 'what is this built with', 'how is it built', 'por tras do site', 'bastidores', 'codigo fonte', 'como esse site foi feito', 'como este site foi feito', 'como o site foi feito', 'o verso'])) {
    return { say: BUILT[lang], rows: [BACK_ROW], go: doIt && exact(q, ['backend', 'back end', 'the back', 'verso', 'o verso']) ? { k: 'back' } : undefined };
  }
  // ── What he thinks: his own sentences, from what he has written
  if (loose && exact(q, OPINE)) {
    const ts = q.terms.filter((t) => !OPINE_W.has(t)), found = saidOn(ts);
    if (found.length && found[0][1] > 1.2) {
      const [best] = found[0], rows: Row[] = [artRow(best.a)];
      for (const [x] of found.slice(1, 12)) { if (rows.some((r) => r.t === x.a.title)) continue; rows.push({ t: x.a.title, d: x.s.length > 90 ? \`\${x.s.slice(0, 88).trim()}…\` : x.s, act: { k: 'article', id: x.a.id } }); if (rows.length >= 4) break; }
      return { say: \`In “\${best.a.title.split(':')[0]}” (\${yearIn(best.a)}): “\${best.s}”\`, rows };
    }
    if (ts.length && !kinds.length) {
      const on = quote({ ...q, terms: ts });
      if (on) return on;
      return { say: T('He hasn’t written about that in the pieces kept here. What he has written is on Articles.', 'Ele não escreveu sobre isso nos textos guardados aqui. O que ele escreveu está em Articles.'), rows: [ARTICLES, LINKEDIN] };
    }
  }

  // ── Asked of him, or of the site itself, in ways no field holds
  const more = beyond();
  if (more) return more;

  // ── How to reach him, and what a recruiter asks before anything else
  if (any(q, ['email', 'e-mail', 'phone number', 'telephone', 'whatsapp', 'telefone', 'ligar'])) return { say: T(\`\${site.email}. No phone on the site; LinkedIn is the other way in.\`, \`\${site.email}. No site não tem telefone; o LinkedIn é o outro caminho.\`), rows: [CONTACT, ...social()] };
  if (exact(q, ['book a call', 'a call', 'call him', 'call with him', 'schedule', 'a meeting', 'meet him', 'meet with him', 'speak to him', 'speak with him', 'chat with him', 'coffee with him', 'marcar uma conversa', 'marcar um papo', 'agendar', 'reuniao', 'conversar com ele', 'bater um papo', 'falar com ele']) || exact(q, ['reach', 'reach him', 'reach out']) || any(q, ['contact', 'get in touch', 'talk to', 'message him', 'contato', 'contatar', 'falar com', 'falo com', 'como falo', 'como falar', 'entrar em contato', 'linkedin', 'hire him', 'contratar', 'need a designer', 'looking for a designer', 'preciso de um designer', 'procuro um designer', 'procurando um designer'])) {
    // told to open it ("open contact", "take me to contact"), the page itself
    return { say: T(\`Write to \${site.email}, or on LinkedIn, the fastest way. Behance and Instagram have more of the work.\`, \`Escreve para \${site.email}, ou pelo LinkedIn, o jeito mais rápido. O Behance e o Instagram têm mais do trabalho.\`), rows: [...social(), CONTACT], go: doIt && any(q, ['contact', 'contato']) ? { k: 'contact' } : undefined };
  }
  // his skills: the six disciplines of Practice, which the résumé prints under Skills (2026-11-28)
  if (exact(q, ['skills', 'his skills', 'skill set', 'skillset', 'hard skills', 'disciplines', 'his disciplines', 'habilidades', 'competencias', 'disciplinas']) && !ids.length && !part && app === undefined && !q.ws.includes('nineteen')) {
    const six = (story.notes.items as Array<{ k: string }>).map((x) => low(x.k)).join(', ');
    return { say: T(\`His résumé lists six: \${six}.\`, \`O currículo dele lista seis: \${six}.\`), rows: [RESUME_PAGE, RESUME, EXPERIENCE] };
  }
  // the résumé (2026-11-28: two sheets made from the site's words, public/resume; until then "The CV is this site… LinkedIn has the document")
  if (exact(q, ['cv', 'curriculum', 'curriculo', 'curriculum vitae', 'portfolio pdf', 'pdf', 'his resume', 'your resume', 'the resume', 'a resume', 'resume pdf', 'download resume', 'download the resume', 'baixar curriculo', 'baixar o curriculo', 'baixar cv']) || (lang !== 'pt' && exact(q, ['resume'])) || /r[ée]sum[ée]/i.test(q.raw) && /é/i.test(q.raw))
    return { say: T('His résumé is two pages, made from this site’s own words. The PDF is the first row; Experience here says the same.', 'O currículo dele tem duas páginas, feitas das palavras deste site. O PDF é a primeira linha; a Experience aqui diz o mesmo.'), rows: [RESUME, RESUME_PAGE, EXPERIENCE, LINKEDIN] };
  if (exact(q, ['salary', 'salario', 'compensation', 'how much does he charge', 'day rate', 'hourly rate', 'quanto cobra', 'remuneracao', 'pretensao'])) return { say: T('The site doesn’t talk about that. That conversation starts with him.', 'O site não fala disso. Essa conversa começa com ele.'), rows: [LINKEDIN] };
  if (!ids.length && !part && app === undefined && !study && exact(q, ['looking for work', 'looking for a new job', 'looking for a new role', 'open to opportunities', 'open to offers', 'open to new roles', 'job hunting', 'on the market', 'remotely', 'work from home', 'home office', 'procurando emprego', 'aberto a propostas', 'aberto a oportunidades', 'trabalha remoto', 'remotamente', 'available', 'availability', 'open to work', 'looking for a job', 'disponivel', 'disponibilidade', 'freelance', 'freela', 'notice period', 'start date', 'can he start', 'when can he start', 'start next', 'quando ele pode comecar', 'pode comecar', 'remote', 'remoto', 'relocate', 'relocation', 'mudaria', 'visa', 'visto', 'hybrid', 'hibrido', 'onsite', 'on site', 'in office', 'in the office', 'presencial', 'willing to travel', 'travel for work', 'can he travel', 'pode viajar', 'viajar a trabalho', 'work permit', 'green card', 'citizenship', 'cidadania', 'sponsorship', 'full time', 'part time', 'contract work', 'tempo integral', 'meio periodo'])) {
    return { say: T(\`The site doesn’t say. He’s based in \${story.place}; ask him directly.\`, \`O site não diz. Ele fica em \${story.place}; pergunta direto para ele.\`), rows: [LINKEDIN, CONTACT] };
  }
  if (exact(q, ['where is he', 'where does he live', 'based', 'location', 'located', 'which city', 'which country', 'onde mora', 'onde ele mora', 'cidade', 'pais', 'localizacao', 'lives', 'live in', 'living in', 'he live', 'mora', 'ele mora', 'vive em', 'nos eua', 'estados unidos', 'in the us', 'in the states', 'in america', 'no brasil', 'in brazil']) && !ids.length && !part) return { say: T(\`He’s based in \${story.place}.\`, \`Ele fica em \${story.place}.\`), rows: [EXPERIENCE] };
  if (!asks('count') && exact(q, ['education', 'degree', 'school', 'university', 'college', 'studied', 'did he study', 'faculdade', 'formacao', 'graduacao', 'estudou', 'graduated', 'formado', 'masters', 'master', 'mestrado', 'phd', 'doutorado', 'mba', 'pos graduacao'])) {
    const s = PLACES.find((x) => x.id === 'start'), grad = /(\\d{4})$/.exec(story.chapters.find((c) => c.id === 'start')?.years ?? '')?.[1];
    return { say: s ? \`\${s.role}\${grad ? \`, class of \${grad}\` : ''}. \${told(s.text)}\` : '', rows: [EXPERIENCE] };
  }
  if (!exact(q, ['programming', 'coding', 'code', 'program', 'programs', 'programacao', 'programar', 'programa']) && exact(q, ['languages', 'language', 'speak', 'speaks', 'idiomas', 'idioma', 'linguas', 'fala ingles', 'fala portugues', 'english', 'portuguese', 'portugues', 'ingles', 'spanish', 'espanhol', 'bilingual', 'bilingue'])) {
    // (what the home's Practice prints: "talks in English and Portuguese"; About offered talks in either until 2026-11-28)
    const both = story.notes.items.some((x) => /English and Portuguese/i.test(x.text)) || contact.open.some((x) => /English or Portuguese/i.test(x.d));
    return { say: both ? T('English and Portuguese: the home says he gives talks in both. The site itself is written in English.', 'Inglês e português: a home diz que ele dá palestras nos dois. O site em si é escrito em inglês.') : 'The site doesn’t list languages. It is written in English, by him.', rows: [CONTACT, LINKEDIN] };
  }

  // ── Studies asked for together ("dieter rams", "braun")
  if (study && STUDY_GROUPS[study]) {
    const keys = STUDY_GROUPS[study].filter((k) => studyOf(k));
    return { say: \`\${cap(count(keys.length, 'study', 'studies'))} of objects Dieter Rams designed for Braun: \${and(keys.map((k) => studyOf(k)!.title.replace(/^Braun /, '')))}.\`, rows: keys.map(studyRow) };
  }

  // ── The place before or after a place ("before microsoft", "depois da uber")
  const rel = / (before|prior to|antes|antes de|antes da|antes do|antes disso) /.test(q.f) ? -1 : / (after|next|depois|depois de|depois da|depois do|depois disso) /.test(q.f) ? 1 : 0;
  // (of a place named, or of the one in hand: "and before that?")
  const relAt = placeI0 ?? (rel && !named && !kinds.length && st.focus?.k === 'place' && q.terms.length <= 2 ? st.focus.i : undefined);
  if (rel && relAt !== undefined && !years.length) {
    const at = PLACES[relAt], pl = PLACES[relAt + rel];
    if (!pl) return { say: rel < 0 ? T(\`\${at.name} is where it starts.\`, \`\${at.name} é onde tudo começa.\`) : T(\`\${at.name} is where he is now.\`, \`\${at.name} é onde ele está agora.\`), rows: [EXPERIENCE] };
    focus({ k: 'place', i: relAt + rel });
    return { say: T(\`\${rel < 0 ? 'Before' : 'After'} \${at.name}: \${pl.id === 'start' ? \`\${pl.role}, \${yearsAt(pl)}\` : \`\${pl.name}, \${yearsAt(pl)}, as \${pl.role}\`}.\`, \`\${rel < 0 ? 'Antes' : 'Depois'} \${dePt(at)}: \${pl.id === 'start' ? \`\${pl.role}, \${yearsPt(pl)}\` : \`\${pl.name}, \${yearsPt(pl)}, como \${pl.role}\`}.\`) + \` \${told(pl.text)}\`, rows: [placeRow(pl), ...pl.cases.map((x) => caseRow(x, p)), EXPERIENCE] };
  }

  // ── Two places, side by side ("uber or microsoft")
  const plPair = [...new Set(placeHits.map((h) => h.v))];
  if (plPair.length >= 2 && !doIt && !exact(q, ['projects', 'cases', 'work', 'projetos', 'trabalhos']) && (asks('compare') || / (or|ou|and|e|vs|versus) /.test(q.f))) {
    const [a, b] = plPair.map((i) => PLACES[i]);
    const line = (x: Place) => \`\${x.name}, \${yearsAt(x)}: \${x.role}, \${count(spanAt(x), 'year')}\${x.cases.length ? \`, \${count(x.cases.length, 'case')} on the site\` : ''}.\`;
    const rank = any(q, ['bigger', 'better', 'more important', 'maior', 'melhor', 'mais importante']) ? ' The site doesn’t rank them.' : '';
    return { say: \`\${line(a)} \${line(b)}\${rank}\`, rows: [placeRow(a), placeRow(b), ...[...a.cases, ...b.cases].map((x) => caseRow(x, p))].slice(0, 6) };
  }

  // ── Two named things, set side by side
  const pair = [...ids, ...(held?.k === 'case' && asks('compare') && ids.length === 1 ? [held.id] : [])];
  if (pair.length >= 2 && (asks('compare') || / (and|e|or|ou) /.test(q.f) && !asks('list'))) {
    st.pair = [pair[0], pair[1]];
    const [a, b] = pair, ka = [...KIND_OF[a]], kb = [...KIND_OF[b]], both = ka.filter((k) => kb.includes(k)).map((k) => low(KINDS.find((x) => x.k === k)!.label));
    const ya = yearOf(a), yb = yearOf(b);
    const newer = ya && yb && ya !== yb ? T(\` \${ya > yb ? cases[a].name : cases[b].name} is the newer.\`, \` \${ya > yb ? cases[a].name : cases[b].name} é o mais novo.\`) : '';
    focus({ k: 'case', id: a });
    // (and what each is, in the site's one line for it: two names and their labels said nothing of what they do)
    const what = \`\${cases[a].name}: \${end(cases[a].description)} \${cases[b].name}: \${end(cases[b].description)}\`;
    return { say: \`\${head(a)}: \${scopeOf(a) || roleOf(a)}. \${head(b)}: \${scopeOf(b) || roleOf(b)}.\${both.length ? T(\` Both are \${and(both)}.\`, \` Os dois: \${and(both)}.\`) : ''}\${newer} \${what}\`, rows: [caseRow(a, p), caseRow(b, p)] };
  }

  // ── Something to be done: open, play, show
  if (doIt) {
    if (app !== undefined) { const a = APPS[app], j = Math.max(0, a.flows.findIndex((f) => q.f.includes(\` \${fold(f)} \`))); focus({ k: 'app', g: app }); return { say: \`\${T('Playing', 'Tocando')} \${a.name}: \${a.flows[j]}.\`, go: { k: 'flow', g: app, j }, rows: listed(flowRows(app), a.name) }; }
    if (part && !(ids.length && ids[0] !== part.id)) { focus({ k: 'part', ...part }); return { say: \`\${T('Opening', 'Abrindo')} \${cases[part.id].name}, “\${partOf(part.id, part.sec)!.title}”.\`, go: { k: 'case', id: part.id, sec: part.sec } }; }
    if (ids.length) {
      const id = ids[0], s = sectionNamed(id, q);
      focus({ k: 'case', id });
      return s ? { say: \`\${T('Opening', 'Abrindo')} \${cases[id].name}, “\${s.title}”.\`, go: { k: 'case', id, sec: s.id } } : { say: \`\${T('Opening', 'Abrindo')} \${cases[id].name}.\`, go: { k: 'case', id } };
    }
    if (study) { focus({ k: 'study', key: study }); return { say: \`\${studyOf(study)!.title}, on Work.\`, go: { k: 'study', key: study } }; }
    if (liveHits[0]) { const l = live.find((x) => x.id === liveHits[0].v)!; if (l.path) return { say: \`Running \${l.name}.\`, go: { k: 'live', id: l.id } }; }
    // ("show me the Uber projects": the cases of the place, not its line in Experience)
    if (placeJ !== undefined && !kinds.length && PLACES[placeJ].cases.length && exact(q, ['project', 'projects', 'work', 'cases', 'case', 'projeto', 'projetos', 'trabalho', 'trabalhos'])) return answer(\`What did he do at \${PLACES[placeJ].name}?\`, st);
    if (placeJ !== undefined && !kinds.length) { const ws = piecesAt(PLACES[placeJ]); return { say: \`\${PLACES[placeJ].name}, in Experience.\${ws.length ? \` On Work: \${and(ws.map((x) => x.t))}.\` : ''}\`, go: { k: 'stop', id: 'experience' }, rows: ws.length ? ws : undefined }; }
    if (kinds.length || tool !== undefined || years.length) { /* a kind of work to be shown: listed below, not a sheet opened */ }
    else if (any(q, ['contact', 'contato'])) return { say: 'Contact.', go: { k: 'contact' } };
    else if (any(q, ['about', 'sobre'])) return { say: 'About.', go: { k: 'stop', id: 'about' } };
    else if (any(q, ['experience', 'experiencia', 'career', 'carreira'])) return { say: 'Experience.', go: { k: 'stop', id: 'experience' } };
    else if (!any(q, ['process', 'processo', 'method', 'workflow', 'approach']) && any(q, ['work', 'trabalhos', 'all projects', 'todos os projetos', 'portfolio', 'studies', 'estudos'])) return { say: 'Work: the cases, and the studies among them.', go: { k: 'work' } };
    else if (any(q, ['apps', 'app', 'aplicativos', 'flow', 'fluxo']) || (any(q, ['something', 'anything', 'algo', 'qualquer']) && q.terms.length === 0)) { const g = Math.floor(Math.random() * APPS.length); focus({ k: 'app', g }); return { say: \`Playing \${APPS[g].name}.\`, go: { k: 'flow', g, j: 0 }, rows: listed(flowRows(g), APPS[g].name) }; }
  }

  if (!doIt && exact(q, ['what apps', 'which apps', 'the apps', 'apps it made', 'apps did it make', 'apps has it made', 'apps kuroko made', 'quais apps', 'que apps', 'os apps']) && !ids.some((x) => x !== 'kuroko') && !part && app === undefined) {
    return { say: T(\`KUROKO 01 made \${count(APPS.length, 'app')}. \${APPS.map((a) => \`\${a.name} \${a.kind}\`).join('; ')}.\`, \`O KUROKO 01 fez \${APPS.length} apps: \${and(APPS.map((a) => a.name), 'e')}.\`), rows: APPS.map((a, g) => ({ t: a.name, d: a.kind, act: { k: 'flow', g, j: 0 } as Act })) };
  }
  // ── How many
  if (asks('count')) {
    const set = filtered(q, kinds, placeJ, years, tool);
    if (any(q, ['apps', 'app', 'aplicativos'])) return { say: \`KUROKO 01 made \${count(APPS.length, 'app')}: \${and(APPS.map((a) => a.name))}. \${APPS.reduce((s, a) => s + a.flows.length, 0)} flows are filmed.\`, rows: APPS.map((a, g) => ({ t: a.name, d: a.kind, act: { k: 'flow', g, j: 0 } as Act })) };
    if (any(q, ['studies', 'study', 'estudos', 'renders', 'objects', 'objetos'])) { const own = work.pieces.filter((x) => x.of === 'Study').length; return { say: \`\${cap(count(experiments.length + own, 'study', 'studies'))}, and \${count(work.pieces.length - own, 'piece')} of what he made for companies, hang among the cases on Work.\`, rows: [{ t: 'Work', d: 'The cases and the studies', act: { k: 'work' } }] }; }
    if (any(q, ['companies', 'company', 'empresas', 'empresa', 'places', 'jobs', 'employers'])) { const ps = PLACES.filter((x) => x.id !== 'start'); return { say: \`\${cap(count(ps.length, 'place'))}, from 2012 to now: \${and(ps.map((x) => x.name))}.\`, rows: ps.map(placeRow) }; }
    if (any(q, ['years', 'anos', 'experience', 'experiencia'])) { const f = story.facts.find((x) => /year/i.test(x.k)); return { say: \`\${f?.n ?? NOW - 2005} \${(f?.k ?? 'years of design').toLowerCase()}: he started in 2005.\`, rows: [EXPERIENCE] }; }
    if (any(q, ['brands', 'marcas', 'clients', 'clientes']) && !any(q, ['projects', 'project', 'cases', 'case', 'work', 'projetos', 'trabalhos'])) { const f = story.facts.find((x) => /brand/i.test(x.k)); return { say: \`\${f?.n ?? '100+'} \${low(f?.k ?? 'Brands at BR/BAUEN')}, in \${story.facts.find((x) => /countr/i.test(x.k))?.n ?? 'ten'} countries.\`, rows: work.pieces.filter((x) => x.of === 'BR/BAUEN').map((x) => studyRow(\`p/\${x.key}\`)).concat(EXPERIENCE) }; }
    if (ids.length && any(q, ['parts', 'chapters', 'partes', 'capitulos', 'sections', 'part'])) { const id = ids[0], ps = partsOf(id); focus({ k: 'case', id }); return { say: \`\${cases[id].name}: \${count(ps.length || 1, 'part')}.\`, rows: ps.length ? ps.slice(0, 6).map((s) => partRow(id, s.id)) : [caseRow(id, p)] }; }
    const inHand = !ids.length && !part && !placeHits.length && (st.focus?.k === 'case' || st.focus?.k === 'part') ? st.focus.id : undefined;
    if ((ids.length || part || inHand) && app === undefined) {
      const id = (part?.id ?? ids[0] ?? inHand)!, rest = q.ws.filter((_, i) => !L.some((h) => i >= h.at && i < h.at + h.span) && !['how', 'many', 'much', 'number', 'of', 'does', 'do', 'did', 'have', 'has', 'had', 'are', 'is', 'there', 'in', 'quantos', 'quantas', 'quanto', 'numero', 'de', 'tem', 'teve', 'ha', 'no', 'na', 'o', 'a', 'count', 'the', 'it'].includes(_));
      const PT: Record<string, string> = { licoes: 'lessons', licao: 'lesson', paginas: 'pages', pagina: 'page', pecas: 'pieces', cores: 'colours', fotos: 'photographs', telas: 'screens', fluxos: 'flows', anos: 'years', meses: 'months', semanas: 'weeks', pessoas: 'people', marcas: 'brands', materiais: 'materials', ferramentas: 'tools', capitulos: 'chapters', partes: 'parts', paises: 'countries', principios: 'principles' };
      const typed = rest.find((w) => !STOP.has(stem(w)) && w.length > 2), unit = typed && (PT[typed] ?? typed);
      // (asked of the case in hand, never the things the whole site counts: cases, studies, apps, companies, years)
      const general = !!inHand && !!unit && ['case', 'project', 'study', 'studie', 'app', 'company', 'companie', 'year', 'brand', 'place', 'job', 'article', 'piece', 'award', 'client'].includes(stem(unit));
      if (unit && !general) {
        // a number and the thing counted, one word between at most, no comma: "77 lessons", "seventy-seven principles"
        const us = stem(unit) === 'agent' ? ['agent', 'specialist'] : [stem(unit)], re = new RegExp(\`(^|\\\\s)(\\\\d[\\\\d,.]*|\${NUMW.slice(1).join('|')}|nineteen|twenty|[a-z]+-[a-z]+) ([a-z]+ )?(\${us.join('|')})\`);
        const hit = SENTS.find((x) => x.id === id && (!part || x.sec === part.sec) && re.test(x.s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()));
        if (hit || !inHand || !kinds.length) {
          focus({ k: 'case', id });
          return hit ? { say: \`\${cases[id].name}: \${hit.s}\`, rows: [{ t: hit.label, d: 'Where the site says it', act: hit.act }] } : { say: T(\`\${cases[id].name}: the site doesn’t count its \${unit}.\`, \`\${cases[id].name}: o site não conta \${unit}.\`), rows: [caseRow(id, p)] };
        }
      }
    }
    if (app !== undefined && any(q, ['flows', 'flow', 'fluxos'])) return { say: \`\${APPS[app].name}: \${count(APPS[app].flows.length, 'flow')}, filmed in use.\`, rows: listed(flowRows(app), APPS[app].name) };
    const label = describeFilter(kinds, placeJ, years, tool);
    return { say: \`\${cap(count(set.length, 'case'))}\${label ? \` \${label}\` : ' on the site'}\${set.length ? ':' : '.'}\`, rows: set.length ? listed(set.map((x) => caseRow(x, p)), label) : SUGGEST[p ?? 'none'].slice(0, 3).map((x) => ask(x)) };
  }

  // ── What is made for companies, what is his own and how it stands, what is an exercise
  const shippedQ = exact(q, ['shipped', 'launched', 'released', 'in production', 'went live', 'real products', 'real projects', 'real work', 'out in the world', 'lancados', 'lancado', 'lancou', 'em producao', 'produzidos', 'live products']);
  const conceptQ = exact(q, ['concept', 'concepts', 'conceito', 'conceitos', 'conceptual', 'speculative', 'fictional', 'ficticio', 'ficticios', 'exercise', 'exercises', 'exercicio', 'unbuilt', 'not real']);
  if ((shippedQ || conceptQ) && !ids.length && !part && app === undefined && !study && (asks('list') || exact(q, ['projects', 'cases', 'ones', 'work', 'what', 'quais', 'projetos', 'trabalhos', 'which']))) {
    const exercise = CASES.filter((id) => /exercise|concept/i.test(metaOf(id, 'For') ?? ''));
    const forClients = (id: CaseId) => /\\bclients?\\b/i.test(\`\${cases[id].description ?? ''} \${blurbOf(id)}\`);
    const own = CASES.filter((id) => !exercise.includes(id) && (personal(id) || (!orgOf(id) && !forClients(id)))), made = CASES.filter((id) => !exercise.includes(id) && !own.includes(id));
    const stands = (id: CaseId) => { const st0 = metaOf(id, 'Status'), dev = SENTS.find((x) => x.id === id && /\\bis in development\\b/i.test(x.s)); const v = st0 ?? (dev ? 'in development' : roleOf(id)); return v.charAt(0).toLowerCase() + v.slice(1).replace(/ · /g, ', '); };
    const groups = new Map<string, CaseId[]>(); for (const id of own) groups.set(stands(id), [...(groups.get(stands(id)) ?? []), id]);
    const ownLine = [...groups].map(([v, xs]) => \`\${and(xs.map((x) => cases[x].name))} (\${v === 'live' ? 'live, here' : v})\`).join('; ');
    const exLine = exercise.length ? \`\${exercise.length === 1 ? 'A design exercise' : 'Design exercises'}: \${and(exercise.map((id) => \`\${cases[id].name}, for \${metaOf(id, 'For')!.split(',')[0]}\`))}.\` : '';
    // (his own studies are the renders and the films of studies; the other pieces on Work were made for companies)
    const studies = \`The \${count(experiments.length + work.pieces.filter((x) => x.of === 'Study').length, 'study', 'studies')} on Work are his own.\`;
    const forOrgs = [...new Set(work.pieces.filter((x) => x.of !== 'Study').map((x) => x.of))], hung = forOrgs.length ? \` Work also hangs pieces of what he made for \${and(forOrgs)}.\` : '';
    const say = shippedQ ? \`Made for companies and clients: \${and(made.map((x) => cases[x].name))}.\${hung} His own, as they stand: \${ownLine}. \${exLine} \${studies}\` : \`\${exLine} \${studies} His own products, as they stand: \${ownLine}.\`;
    const order = shippedQ ? [...made, ...own, ...exercise] : [...exercise, ...own, ...made];
    return { say: say.replace(/\\s+/g, ' ').trim(), rows: listed([...order.map((x) => caseRow(x, p)), { t: 'The studies', d: 'Among the cases, on Work', act: { k: 'work' } }], shippedQ ? 'made for companies first' : 'concepts first') };
  }

  // ── A field of the thing in hand: when, his role, with whom, what it changed, why, how, with what, its parts
  // (his role or his job today, asked with nothing named, is about him now and never the thing in hand: with Uber
  //  Rebrand 2018 in hand, "what is his role now?" answered the case's role, and the site said he worked at Uber;
  //  Braz, 2026-11-30: "do nada, o site falou que eu trabalho no uber")
  const nowHim = !ids.length && !part && app === undefined && !study && placeJ === undefined && any(q, NOW_WORDS) && any(q, JOB_WORDS);
  const subj: Focus | undefined = part && !appPart ? { k: 'part', ...part } : ids.length ? { k: 'case', id: ids[0] } : app !== undefined ? { k: 'app', g: app } : study ? { k: 'study', key: study } : placeJ !== undefined && !kinds.length && !years.length ? { k: 'place', i: placeJ } : nowHim ? undefined : held;
  if (subj && (subj.k === 'case' || subj.k === 'part')) {
    const id = subj.id, sec = subj.k === 'part' ? subj.sec : undefined, name = sec ? \`“\${partOf(id, sec)!.title}”, in \${cases[id].name}\` : cases[id].name;
    const back = sec ? partRow(id, sec) : caseRow(id, p);
    const field = (): Reply | null => {
      // ("was DOS built with AI": the case's own sentence that says so, or that none does)
      if (/ (made|built|written|coded|created|designed|feito|construido|escrito|programado|criado) (with|by|using|com|por|usando) (an? |the |uma? |o |a )?(ai|ia|agents?|agentes?|claude|copilot|gpt|chatgpt|lovable|cursor|inteligencia artificial) /.test(q.f) || / (vibe ?cod(e|ed|ing)|vibecod\\w+|use ai|uses ai|used ai|usa ia|usou ia) /.test(q.f)) {
        const own = SENTS.filter((x) => x.id === id && (!sec || x.sec === sec));
        const ai = own.find((x) => /\\b(built|rebuilt|made|wrote|written|coded|vibe[- ]cod\\w+)\\b[^.]*\\b(AI|agents?|Claude|Copilot|Lovable)\\b|\\b(AI|agents?|Claude|Copilot|Lovable)\\b[^.]*\\b(wrote|built|made|coded)\\b/.test(x.s)) ?? own.find((x) => /\\b(AI agents?|with AI|agents?|Claude|Copilot|Lovable|vibe[- ]cod\\w+)\\b/.test(x.s));
        return ai ? { say: \`\${name}: “\${ai.s}”\`, rows: [{ t: ai.label, d: 'Where the site says it', act: ai.act }, back] } : { say: T(\`\${name}: the site names no AI in it.\`, \`\${name}: o site não cita IA nele.\`), rows: [back] };
      }
      // (the books of DOS: how many it was built with, in its own sentence, and the posters the case hangs)
      if (id === 'dos' && !sec && / (book|books|livro|livros|titles|titulos) /.test(q.f) && / (what|which|whose|list|how many|quais|que|quantos|lista) /.test(q.f)) {
        const built = SENTS.find((x) => x.id === id && /\\bbooks were built\\b/i.test(x.s)), pick = ['Crime and Punishment', 'The Brothers Karamazov', 'Anna Karenina'].filter((b) => BOOKS.includes(b)), some = pick.length === 3 ? pick : BOOKS.slice(0, 3);
        const hung = partsOf(id).find((s) => /poster/i.test(s.title));
        return { say: \`\${built ? \`\${name}: “\${built.s}” \` : ''}\${T(\`The case hangs the posters of \${BOOKS.length} books, among them \${and(some)}.\`, \`O case mostra os pôsteres de \${BOOKS.length} livros, entre eles \${and(some, 'e')}.\`)}\`, rows: [...(hung ? [partRow(id, hung.id)] : []), back] };
      }
      // ("did he design the Uber logo": who drew it where the part says so, and his role in his own words)
      if ((/^ (so |and |but )?did (he|braz) (really |actually |also )?(design|make|create|draw|build|write|code) /.test(q.f) || /^ (foi )?(ele|o braz) (mesmo )?(que )?(fez|desenhou|criou|projetou|programou|escreveu) /.test(q.f)) && !asks('team') && !/ (alone|by himself|himself|sozinho|solo|o que|what|when|why|how|where|quando|por que|porque|como|onde) /.test(q.f)) {
        const ov = overview(id, 'role', sec) ?? overview(id, 'role');
        const by = SENTS.find((x) => x.id === id && (!sec || x.sec === sec) && !(ov ?? '').includes(x.s) && /\\b(?:[Dd]esigned|[Mm]ade|[Bb]uilt|[Dd]rawn|[Mm]odelled|[Ww]ritten|[Dd]irected|[Cc]onceived|[Dd]esign|[Dd]irection) by [A-Z]|\\b[A-Z][\\w.]+(?: [A-Z][\\w.]+)*(?: of [A-Z][\\w.]+)? (?:drew|designed|built|made|wrote)\\b/.test(x.s));
        const role = ov ? T(\`In his words: “\${ov}”\`, \`Nas palavras dele: “\${ov}”\`) : roleOf(id) ? \`Role: \${end(roleOf(id))}\` : '';
        if (by || role) return { say: [\`\${name}.\`, by?.s ?? '', role].filter(Boolean).join(' '), rows: [back, ask(T(\`Who worked on \${cases[id].name}?\`, \`Quem trabalhou em \${cases[id].name}?\`))] };
      }
      if (/ (pronounce|pronounced|pronunciation|pronuncia|pronunciar|how do you say|how to say|como se fala|como fala) /.test(q.f)) return { say: T(\`\${name}: the site writes the name and doesn’t say how to pronounce it.\`, \`\${name}: o site escreve o nome e não diz como se pronuncia.\`), rows: [back] };
      if (asks('name')) {
        // the sentence that glosses its name: beside a word in another script (土鉄, 朝), or saying what it means or why it
        // was chosen; a sentence that only happens to say "called" of something else is not one
        const own = SENTS.filter((x) => x.id === id && (!sec || x.sec === sec)), nm = fold(sec ? partOf(id, sec)!.title : cases[id].name).split(' ')[0];
        const gloss = own.find((x) => /[぀-ヿ一-鿿]/.test(x.s) && fold(x.s).includes(nm)) ?? own.find((x) => /\\b(means|stands for|named after|first called|we chose|is named)\\b/i.test(x.s) && (fold(x.s).includes(nm) || /\\bfirst called\\b/i.test(x.s)));
        if (gloss) return { say: \`\${sec ? partOf(id, sec)!.title : cases[id].name}: “\${gloss.s}”\`, rows: [{ t: gloss.label, d: 'Where the site says it', act: gloss.act }, back] };
        if (MEANS.test(q.f)) return { say: T(\`\${name}: the site doesn’t say what the name means.\`, \`\${name}: o site não diz o que o nome significa.\`), rows: [back] };
      }
      if (asks('long') && !sec) {
        const pl = PLACES.find((x) => x.cases.includes(id)), dur = impactOf(id).find((x) => /\\b(months?|weeks?|days|meses|semanas|dias)\\b/i.test(\`\${x.n} \${x.k}\`));
        if (dur && !/ (there|la|ali) /.test(q.f)) return { say: \`\${name}: \${dur.n} \${dur.k}.\`, rows: [back] };
        if (pl) return { say: \`At \${pl.name}: \${count(spanAt(pl), 'year')}, \${yearsAt(pl)}, as \${pl.role}.\`, rows: [placeRow(pl), back] };
      }
      if (asks('when')) return { say: \`\${name}: \${yearsOf(id) || 'the site gives no year'}\${orgOf(id) && orgOf(id) !== cases[id].name ? \`, \${orgOf(id)}\` : ''}.\`, rows: [back] };
      if (asks('role') && sec && !overview(id, 'role', sec)) { const ln = split(partOf(id, sec)!.line).find((x) => /\\b(designer|director|lead|founder|head)\\b/i.test(x)); if (ln) return { say: \`\${name}: \${end(ln)}\${partMore(id, sec) ? \` \${partMore(id, sec)}\` : ''}\`, rows: [back] }; }
      if (asks('role')) { const ov = overview(id, 'role', sec); return { say: ov ? \`\${name}. In his words: “\${ov}”\` : \`\${name}: \${roleOf(id) || 'the site gives no role'}.\`, rows: [back] }; }
      if (asks('team') && sec && !teamOf(id, sec).length) { const by = SENTS.find((x) => x.id === id && x.sec === sec && /\\b(drew|designed by|made by|built by)\\b|\\bby [A-Z]/.test(x.s)); if (by) return { say: \`\${name}: \${by.s}\`, rows: [back] }; const all = teamOf(id); if (all.length) return { say: \`\${cases[id].name}: \${all.join(' ')}\`, rows: [caseRow(id, p), back] }; }
      if (award) {
        // a part with no prize of its own: the case's
        const aw = SENTS.filter((x) => x.id === id && (!sec || x.sec === sec) && AWARDED.test(x.s)), all = sec && !aw.length ? SENTS.filter((x) => x.id === id && AWARDED.test(x.s)) : [];
        return aw.length ? { say: \`\${name}: \${aw[0].s}\`, rows: [back] } : all.length ? { say: \`\${cases[id].name}: \${all[0].s}\`, rows: [{ t: all[0].label, d: 'Where the site says it', act: all[0].act }] } : { say: \`\${cases[id].name}: the site names no award.\`, rows: [back] };
      }
      if (asks('team')) { const t = teamOf(id, sec), ov = overview(id, 'role', sec), mention = ov && /\\b(with|alongside|under)\\b/i.test(ov) ? ov : ''; return { say: t.length ? \`\${name}: \${t.join(' ')}\` : mention ? \`\${name}. In his words: “\${mention}”\` : personal(id) && roleOf(id) ? T(\`\${name}: his own. Role: \${end(roleOf(id))}\`, \`\${name}: é dele. Papel: \${end(roleOf(id))}\`) : \`\${name}: the site names no team.\`, rows: [back] }; }
      if (asks('impact')) { const im = impactOf(id, sec), out = overview(id, 'outcome', sec); return im.length ? { say: \`\${name}, in figures: \${and(im.slice(0, 4).map((x) => \`\${x.n} \${x.k}\`))}.\${out ? \` \${end(out)}\` : ''}\`, rows: [back, ...im.slice(0, 3).map((x) => ({ t: x.n, d: x.k, act: { k: 'case', id, sec: x.sec } as Act }))] } : out ? { say: \`\${name}. What it changed: \${end(out)}\`, rows: [back] } : { say: \`\${name}: no figures on the site yet.\`, rows: [back] }; }
      if (wrongQ || hardQ || learnQ) {
        const own = SENTS.filter((x) => x.id === id && (!sec || x.sec === sec) && x.field !== 'credits' && x.field !== 'line');
        const un = !sec && partOf(id, 'unfinished') ? [partRow(id, 'unfinished')] : [];
        // (what he learned: the sentence that opens with "So", after the one it follows)
        const so = learnQ && !differQ ? own.findIndex((x, i) => i > 0 && /^So\\b/.test(x.s) && own[i - 1].sec === x.sec && own[i - 1].field === x.field) : -1;
        if (so > 0) return { say: \`\${own[so].label}: “\${own[so - 1].s} \${own[so].s}”\`, rows: [{ t: own[so].label, d: 'Where the site says it', act: own[so].act }, back] };
        // (the sentence that says what the first try was, or what broke, and the one after it; then the ones that say what would not work)
        const hits = [...own.filter((x) => FAILED.test(x.s)), ...own.filter((x) => !FAILED.test(x.s) && FELL.test(x.s))], x = hits[0];
        if (differQ) return { say: T(\`\${name}: the site doesn’t say what he would do differently.\${x ? \` The nearest it comes: “\${x.s}”\` : ''}\`, \`\${name}: o site não diz o que ele faria diferente.\${x ? \` O mais perto disso: “\${x.s}”\` : ''}\`), rows: [...(x ? [{ t: x.label, d: 'Where the site says it', act: x.act } as Row] : []), back] };
        if (x) {
          const at = own.indexOf(x), nx = own[at + 1], after = nx && nx.sec === x.sec && nx.field === x.field && x.s.length + nx.s.length < 260 ? \` \${nx.s}\` : '';
          const more: Row[] = []; for (const h of hits.slice(1)) if (h.label !== x.label && !more.some((r) => r.t === h.label) && more.length < 2) more.push({ t: h.label, d: h.s.length > 90 ? \`\${h.s.slice(0, 88).trim()}…\` : h.s, act: h.act });
          return { say: \`\${x.label}: “\${x.s}\${after}”\`, rows: [{ t: x.label, d: 'Where the site says it', act: x.act }, ...more, ...un, back] };
        }
        const c = hardQ ? overview(id, 'context', sec) : undefined;
        if (c) return { say: \`\${name}. The context: \${end(c)}\`, rows: [back] };
        if (learnQ) return { say: T(\`\${name}: the site doesn’t say what he learned.\`, \`\${name}: o site não diz o que ele aprendeu.\`), rows: [back] };
        if (un.length) return { say: partSay(id, 'unfinished'), rows: [...un, back] };
        return { say: T(\`\${name}: the site doesn’t say what went wrong.\`, \`\${name}: o site não diz o que deu errado.\`), rows: [back] };
      }
      if (asks('why')) { const c = overview(id, 'context', sec); if (c) return { say: \`\${name}. The context: \${end(c)}\`, rows: [back] }; }
      // (how a case was made, where it has no approach written, as none has since the overviews were cut to Context, Role
      //  and Outcome on 2026-11-23: the story's own start, the first part that tells something, two of its sentences,
      //  with the parts as rows. Until 2026-12-11 it was the parts' names alone, "It is told in 13 parts", for "how did
      //  he build Dotetsu?", one of the questions the home now offers after Selected work.)
      if (asks('how') && !sec && !overview(id, 'approach')) {
        const ps = partsOf(id), told = ps.map((s) => ({ s, xs: SENTS.filter((x) => x.id === id && x.sec === s.id && x.field === 'text') })).find((x) => x.xs.length);
        if (told) return { say: \`\${name}, “\${told.s.title}”: “\${told.xs.slice(0, 2).map((x) => x.s).join(' ')}”\`, rows: [partRow(id, told.s.id), ...ps.filter((s) => s.id !== told.s.id).slice(0, 4).map((s) => partRow(id, s.id))] };
      }
      if (asks('how')) { const a = overview(id, 'approach', sec), ps = partsOf(id); if (a || ps.length) return { say: \`\${name}.\${a ? \` The approach: \${end(a)}\` : ''}\${ps.length && !sec ? \` It is told in \${count(ps.length, 'part')}: \${and(ps.slice(0, 5).map((s) => s.title))}\${ps.length > 5 ? ', and more' : ''}.\` : ''}\`, rows: sec ? [back] : ps.slice(0, 6).map((s) => partRow(id, s.id)) }; }
      if (asks('tools')) { const ts = toolsOf(id); return ts.length ? { say: \`\${name} names \${and(ts.map((x) => x.t.name))}. \${ts[0].at[0].s.s}\`, rows: [back] } : { say: \`\${name}: the case doesn’t name its tools.\`, rows: [back] }; }
      if (asks('parts') && !sec) { const ps = partsOf(id); return ps.length ? { say: \`\${name}, in \${count(ps.length, 'part')}:\`, rows: listed(ps.map((s) => partRow(id, s.id)), name) } : { say: \`\${name} is told in one part.\`, rows: [back] }; }
      if (asks('status') && sec) { const own = SENTS.find((x) => x.id === id && x.sec === sec && /\\b(I’m designing|is a (concept|model|study|prototype)|in development|shipped|launched|is live|blocked|not (built|real|released))\\b/i.test(x.s)); if (own) return { say: \`\${partOf(id, sec)!.title}: “\${own.s}”\`, rows: [back] }; }
      if (asks('status')) {
        const s = metaOf(id, 'Status'), runs = cases[id].sections.some((x) => x.tool), forWhom = metaOf(id, 'For');
        const said = SENTS.find((x) => x.id === id && /\\b(is in development|made to speed up)\\b/i.test(x.s));
        const who = forWhom ? \`for \${forWhom}\` : personal(id) || !orgOf(id) ? 'his own' : \`made for \${orgOf(id)}\`;
        return { say: \`\${name}: \${who}, \${s ? low(s).replace(/ · /g, ', ') : yearsOf(id)}.\${said ? \` In his words: “\${said.s}”\` : ''}\${runs ? ' It runs here, in the case.' : ''}\`, rows: [back] };
      }
      if (asks('where') && !sec) { const who = SENTS.find((x) => x.id === id && /\\b(my team|uses it|use it|for (designers|people|teams|PMs|anyone|readers)|people (who|without))\\b/i.test(x.s)); return { say: \`\${name}: \${orgOf(id) || T('his own', 'dele mesmo')}.\${who ? \` “\${who.s}”\` : ''}\`, rows: [back] }; }
      return null;
    };
    if (held && !ids.length && !part && ['what is it', 'what is this', 'what is that', 'whats this', 'whats that', 'whats it', 'what is this one', 'what is that one', 'and this', 'o que e isso', 'o que e isto', 'o que e esse', 'o que e essa', 'o que e', 'que e isso', 'e isso', 'isso e o que'].includes(q.ws.join(' '))) { focus(subj); return sec ? { say: partSay(id, sec), rows: [partRow(id, sec), caseRow(id, p)] } : { say: sayCase(id, p), rows: [caseRow(id, p), ...partsOf(id).slice(0, 4).map((x) => partRow(id, x.id))] }; }
    const f = field();
    if (f) { focus(subj); return f; }
    // a question of it the fields don't hold ("why the name?", "what is the bench?"): its own sentences
    if (held || ids.length || part) {
      const name0 = fold(cases[id].name), qq = read(q.ws.filter((_, i) => !L.some((h) => i >= h.at && i < h.at + h.span)).join(' '));
      // the words that only name the part ("what materials does dotetsu have") are not a question of it
      const own = sec ? words(partOf(id, sec)!.title).map(stem) : [], rest = { ...qq, terms: qq.terms.filter((t) => !own.includes(t)) };
      const qt = rest.terms.length ? quote(rest, (x) => x.id === id && (!sec || x.sec === sec)) : null;
      if (qt && fold(qt.say) !== name0) { focus(subj); return qt; }
    }
  }
  if (subj?.k === 'place') {
    const pl = PLACES[subj.i], nx = PLACES[subj.i + 1];
    focus(subj);
    const pieces = piecesAt(pl);
    if (exact(q, ['leave', 'left', 'quit', 'saiu', 'sair', 'deixou'])) {
      if (asks('why')) return { say: \`The site doesn’t say why. \${pl.name}: \${yearsAt(pl)}\${nx ? \`; then \${nx.name}\` : ''}.\`, rows: [placeRow(pl), EXPERIENCE] };
      return { say: pl.now ? \`\${pl.name}: he is there now, since \${pl.from}.\` : \`\${pl.name}: he left in \${pl.to}, after \${count(spanAt(pl), 'year')}\${nx ? \`; then \${nx.name}, as \${nx.role}\` : ''}.\`, rows: [placeRow(pl), ...(nx ? [placeRow(nx)] : []), EXPERIENCE] };
    }
    if (exact(q, ['join', 'joined', 'entrou', 'entrar'])) return { say: asks('why') ? \`The site doesn’t say why. \${pl.name}: he joined in \${pl.from}, as \${pl.role}.\` : \`\${pl.name}: he joined in \${pl.from}, as \${pl.role}.\`, rows: [placeRow(pl), EXPERIENCE] };
    if (asks('team')) {
      const there = PEOPLE.filter((x) => x.at.some((y) => (y.id && pl.cases.includes(y.id)) || (y.field === 'place' && y.label === pl.name)));
      return there.length ? { say: T(\`At \${pl.name}, the site names \${and(there.slice(0, 9).map((x) => x.name))}\${there.length > 9 ? \`, and \${there.length - 9} more\` : ''}.\`, \`Em \${pl.name}, o site cita \${and(there.slice(0, 9).map((x) => x.name), 'e')}\${there.length > 9 ? \`, e mais \${there.length - 9}\` : ''}.\`), rows: [...there.slice(0, 3).map((x) => ask(STUDIOS.has(x.f) ? x.name : \`Who is \${x.name}?\`)), ...pl.cases.slice(0, 3).map((x) => caseRow(x, p))] }
        : { say: T(\`The site names no one he worked with at \${pl.name}.\`, \`O site não cita ninguém com quem ele trabalhou em \${pl.name}.\`), rows: [placeRow(pl), EXPERIENCE] };
    }
    if (asks('long')) return { say: \`\${pl.name}: \${count(spanAt(pl), 'year')}, \${yearsAt(pl)}, as \${pl.role}.\`, rows: [placeRow(pl), EXPERIENCE] };
    if (asks('when')) return { say: \`\${pl.name}: \${yearsAt(pl)}, as \${pl.role}.\`, rows: [placeRow(pl), EXPERIENCE] };
    if (asks('role')) return { say: \`\${pl.name}: \${pl.role}, \${yearsAt(pl)}. \${told(pl.text)}\${pieces.length && !pl.cases.length ? \` On Work: \${and(pieces.map((x) => x.t))}.\` : ''}\`, rows: [...pl.cases.map((x) => caseRow(x, p)), ...pieces].concat(EXPERIENCE) };
    const intro = pl.id === 'start' ? \`\${pl.role}. \${told(pl.text)}\` : \`\${pl.name}, \${yearsAt(pl)}, as \${pl.role}. \${told(pl.text)}\`;
    const onWork = pieces.length && !pl.cases.length ? \` On Work: \${and(pieces.map((x) => x.t))}.\` : '';
    return { say: \`\${intro}\${onWork}\`, rows: pl.cases.length || pieces.length ? listed([...pl.cases.map((x) => caseRow(x, p)), ...pieces], pl.name) : [EXPERIENCE] };
  }
  if (subj?.k === 'app' && !doIt) {
    const a = APPS[subj.g]; focus(subj);
    if (asks('status')) { const own = SENTS.find((x) => x.id === 'kuroko' && x.sec === a.sec && /\\b(blocked|simulator|shipped|released|App Store|TestFlight|real iPhone|prototype)\\b/i.test(x.s)); if (own) return { say: \`\${a.name}: “\${own.s}”\`, rows: [{ t: \`\${a.name}, in KUROKO 01\`, d: 'Its part of the case', act: { k: 'case', id: 'kuroko', sec: a.sec } }, ...flowRows(subj.g).slice(0, 2)] }; }
    return { say: \`\${a.name} \${a.kind}: one of the \${NUMW[APPS.length]} apps KUROKO 01 made, filmed in \${count(a.flows.length, 'flow')}.\`, rows: [{ t: \`\${a.name}, in KUROKO 01\`, d: 'Its part of the case', act: { k: 'case', id: 'kuroko', sec: a.sec } }, ...listed(flowRows(subj.g), a.name).slice(0, 5)] };
  }
  if (subj?.k === 'study' && !doIt) {
    const x = studyOf(subj.key)!; focus(subj);
    // his own words on a piece are quoted as his; a piece of the work he did at a place gives the place too, and asked
    // for his part there ("what did he do for copilot"), says it first
    const pc = work.pieces.find((w) => \`p/\${w.key}\` === subj.key), pl = pc ? PLACES.find((y) => fold(y.name) === fold(pc.of)) : undefined;
    const said = x.text ? (/\\b(I|my|we|our)\\b/.test(x.text) ? \`“\${end(x.text)}”\` : end(x.text)) : '';
    const rows = [studyRow(subj.key), ...(pl ? [placeRow(pl)] : [])];
    if (pl && said && (asks('role') || / (what did he do|what he did|o que ele fez) /.test(q.f))) return { say: \`\${pl.name}, \${yearsAt(pl)}, as \${pl.role}. \${told(pl.text)} On Work, \${x.title}: \${said}\`, rows };
    return { say: said ? \`\${x.title}: \${said}\${x.by ? \` (\${x.by}.)\` : ''}\` : \`\${x.title}: a study, shown on Work. No published source describes it, so the site gives its name alone.\`, rows };
  }

  // ── The newest, the oldest
  if (asks('newest') || asks('oldest')) {
    const set = filtered(q, kinds, placeJ, years, tool).filter((x) => yearOf(x)).sort((a, b) => (asks('oldest') ? yearOf(a) - yearOf(b) : yearOf(b) - yearOf(a)));
    // (several of one year: the site dates its cases by the year, so it says which share it, and picks none)
    const top = set.filter((x) => yearOf(x) === yearOf(set[0]));
    if (top.length > 1 && !describeFilter(kinds, placeJ, years, tool)) {
      focus({ k: 'case', id: top[0] });
      const old = asks('oldest'), names = top.map((x) => cases[x].name), y = yearOf(top[0]);
      return { say: T(\`The \${old ? 'oldest' : 'newest'} year on the site is \${y}, and \${count(top.length, 'case')} share it: \${and(names)}.\`, \`O ano \${old ? 'mais antigo' : 'mais novo'} do site é \${y}, e \${countPt(top.length, 'case é', 'cases são')} dele: \${andPt(names)}.\`), rows: listed(set.map((x) => caseRow(x, p)), 'by year') };
    }
    if (set.length) { focus({ k: 'case', id: set[0] }); return { say: \`\${asks('oldest') ? T('The oldest', 'O mais antigo') : T('The newest', 'O mais novo')}\${describeFilter(kinds, placeJ, years, tool) ? \` \${describeFilter(kinds, placeJ, years, tool)}\` : ''}: \${head(set[0])}. \${end(blurbOf(set[0]))}\`, rows: listed(set.map((x) => caseRow(x, p)), 'by year') }; }
  }

  // ── What to see: by who is asking, and how much time there is
  if (asks('recommend') || any(q, ['tour', 'guide me', 'walk me through', 'minutes', 'minutos', 'quick look', 'quickly', 'rapido', 'first time'])) {
    const keys = (story.selected.keys as CaseId[]).filter((x) => cases[x]);
    let pool = kinds.length || placeJ !== undefined || years.length || tool !== undefined ? filtered(q, kinds, placeJ, years, tool) : keys;
    pool = [...keys.filter((x) => pool.includes(x)), ...pool.filter((x) => !keys.includes(x))];
    const k = n ?? (any(q, ['minutes', 'minutos', 'quick', 'rapido']) ? 3 : 3);
    const pick = pool.slice(0, k);
    if (pick.length) {
      focus({ k: 'case', id: pick[0] });
      const why = p === 'recruiter' ? 'by role and scope' : p === 'director' ? 'for the craft' : '';
      return { say: T(\`\${cap(count(pick.length, 'case'))} to start with\${why ? \`, \${why}\` : ''}: \${and(pick.map((x) => cases[x].name))}.\`, \`\${pick.length === 1 ? 'Um case' : \`\${pick.length} cases\`} para começar: \${and(pick.map((x) => cases[x].name), 'e')}.\`), rows: listed(pool.map((x) => caseRow(x, p)), 'to start with') };
    }
  }

  // ── A kind of work, a company, a year, a tool: where it shows
  if (kinds.length || tool !== undefined || (years.length && !ids.length) || (placeJ !== undefined && asks('list'))) {
    const set = filtered(q, kinds, placeJ, years, tool), label = describeFilter(kinds, placeJ, years, tool);
    // a tool named is the question, whatever kind of work its name also says (three.js, webgl)
    if (tool !== undefined && (!kinds.length || kinds.every((k) => k.k === 'code'))) {
      const at = TOOL_IN[tool], name = TOOLS[tool].name, g = kitOf(name);
      const yn = /^ (does|do|did|is|can|could|has|have|would|ele|sabe|usa|conhece|ja|manja) /.test(q.f); // a yes or no
      const onList = g ? T(\`\${yn ? 'Yes, ' : ''}\${name} is on his résumé, with \${and(g.others)}.\`, \`\${yn ? 'Sim, ' : ''}\${name} está no currículo dele, com \${and(g.others, 'e')}.\`) : '';
      if (!at.length) return g ? { say: onList, rows: [RESUME, RESUME_PAGE] } : { say: \`\${name}: no case names it.\`, rows: [LINKEDIN] };
      const byCase = [...new Set(at.map((x) => x.id))];
      return { say: g ? \`\${onList} \${T('A case names it', 'Um case cita')}: \${at[0].s.s}\` : \`\${name}, as the cases name it: \${at[0].s.s}\`, rows: listed([...byCase.map((x) => caseRow(x, p)), ...(g ? [RESUME] : [])], name) };
    }
    const kw = new Set(kinds.flatMap((k) => k.ask.filter((w) => !w.includes(' ')).map(stem)));
    const says = (t: string) => words(t).some((w) => kw.has(stem(w)));
    const pcs = !kinds.length || years.length || tool !== undefined ? [] : [
      ...work.pieces.filter((x) => (placeJ === undefined || fold(x.of ?? '') === fold(PLACES[placeJ].name)) && says(\`\${x.title ?? ''} \${x.kind ?? ''} \${x.media.caption}\`)).map((x) => studyRow(\`p/\${x.key}\`)),
      ...(placeJ === undefined ? experiments.filter((e) => says(e.title)).map((e) => studyRow(\`s/\${e.id}\`)) : []),
    ];
    const studies = [...pcs, ...(kinds.some((k) => k.k === '3d') && placeJ === undefined ? experiments.slice(0, 3).map((e) => studyRow(\`s/\${e.id}\`)) : [])].filter((r, i, a) => a.findIndex((x) => x.t === r.t) === i);
    // a year alone: where he was that year, then the cases of it
    const y = years[0], ats = years.length === 1 && !kinds.length && placeJ === undefined && tool === undefined ? PLACES.filter((x) => x.from <= y && y <= (x.now ? NOW + 1 : x.to)) : [];
    const where = ats.length ? \`In \${y} he was \${and(ats.map((x) => (x.id === 'start' ? (y <= Number(/(\\d{4})\\D*$/.exec(story.chapters.find((c) => c.id === 'start')?.years ?? '')?.[1] ?? x.to) ? 'studying design in Brazil' : 'in Brazil, between his degree and his own studio') : \`at \${x.name}\`)), 'then')}. \` : '';
    if (!set.length && pcs.length) return { say: \`\${cap(label)}: no case; on Work, \${and(pcs.map((x) => x.t))}.\`, rows: listed(pcs, label) };
    if (!set.length && !studies.length) return { say: where ? \`\${where}No case on the site is from \${y}.\` : \`\${label ? cap(label) : 'That'}: nothing on the site.\`, rows: where ? [...ats.map(placeRow), EXPERIENCE] : SUGGEST[p ?? 'none'].slice(0, 3).map((x) => ask(x)) };
    const lead = kinds.length === 1 && kinds[0].k === 'ai' && placeJ === undefined && !years.length ? T(\`Copilot at Microsoft, monetization at Microsoft AI, and his own agent, KUROKO 01, which made \${count(APPS.length, 'app')}.\`, \`Copilot na Microsoft, monetização na Microsoft AI, e o agente dele, o KUROKO 01, que fez \${APPS.length} apps.\`)
      : kinds.length === 1 && kinds[0].k === 'code' && placeJ === undefined ? T('He builds his own tools; three run here, whole.', 'Ele constrói as próprias ferramentas; três rodam aqui, inteiras.')
      : lang === 'pt' && placeJ === undefined && !years.length && tool === undefined ? \`\${set.length} \${set.length === 1 ? 'case' : 'cases'} de \${and(kinds.map((k) => k.pt), 'ou')}\${pcs.length ? \`, e \${pcs.length} \${pcs.length === 1 ? 'peça' : 'peças'} no Work\` : ''}.\`
      : \`\${where}\${cap(count(set.length, 'case'))} \${label}\${pcs.length ? \`, and \${count(pcs.length, 'piece')} on Work\` : ''}.\`;
    if (set[0]) focus({ k: 'case', id: set[0] });
    const biased = exact(q, ['is he good', 'is he any good', 'good at', 'ele e bom', 'manda bem', 'any good']) ? T('I’m his search bar, so I’m biased; judge by the work. ', 'Eu sou a busca do site dele, então sou suspeito; julga pelo trabalho. ') : '';
    return { say: \`\${biased}\${lead} \${T('Where it shows:', 'Onde aparece:')}\`, rows: listed([...set.map((x) => caseRow(x, p)), ...studies], label) };
  }

  // ── A named thing, asked about as a whole
  if (ids.length) {
    const id = ids[0], s = sectionNamed(id, q);
    focus(s ? { k: 'part', id, sec: s.id } : { k: 'case', id });
    if (s) return { say: partSay(id, s.id), rows: [partRow(id, s.id), caseRow(id, p)] };
    const ps = partsOf(id);
    return { say: sayCase(id, p), rows: [{ t: \`Open \${cases[id].name}\`, d: [orgOf(id), scopeOf(id)].filter(Boolean).join(' · '), act: { k: 'case', id } }, ...ps.slice(0, 5).map((x) => partRow(id, x.id))] };
  }
  if (part) { focus({ k: 'part', ...part }); return { say: partSay(part.id, part.sec), rows: [partRow(part.id, part.sec), caseRow(part.id, p)] }; }
  if (liveHits[0]) { const l = live.find((x) => x.id === liveHits[0].v)!; return { say: \`\${l.name}, \${l.of}, \${l.status.toLowerCase()}: \${end(l.line)}\`, rows: [{ t: \`Run \${l.name}\`, d: 'Here, whole', act: { k: 'live', id: l.id } }] }; }

  // ── Subjects the site has a real thing for
  const topic = topicOf(q);
  if (topic && !OFF.some((w) => q.f.includes(\` \${w} \`))) return { say: topic.say, rows: topic.rows() };

  if (award) {
    const aw = SENTS.filter((x) => (x.id || x.field === 'piece') && AWARDED.test(x.s));
    return aw.length ? { say: \`The site names \${aw.length === 1 ? 'one' : count(aw.length, 'award')}: \${aw[0].s}\`, rows: aw.slice(0, 6).map((x) => ({ t: x.label, d: x.s.length > 90 ? \`\${x.s.slice(0, 88).trim()}…\` : x.s, act: x.act })) } : { say: 'The site names no awards.', rows: [LINKEDIN] };
  }

  // ── About him
  if (any(q, ['type of designer', 'kind of designer', 'what does he design', 'que tipo de designer', 'what kind of work', 'what sort of designer', 'speciality', 'specialty', 'especialidade', 'what does he do best'])) {
    return { say: 'A multidisciplinary creative being, designing product, for people. The work keeps one shape: give a company a visual language, then carry it into everything it makes.', rows: KINDS.slice(0, 6).map((k) => ask(k.label)) };
  }
  if (['who is this', 'whos this', 'who is that', 'whos that', 'who dis'].includes(q.ws.join(' ')) || any(q, ['who is this guy', 'whos this guy', 'whos he', 'his deal', 'his story', 'his background', 'background', 'biography', 'bio', 'tell me about him', 'more about him', 'what is he like', 'whats he like', 'como ele e', 'historia dele', 'trajetoria dele', 'quem e esse cara', 'quem e esse', 'fala dele', 'me fala dele', 'who is he', 'who is braz', 'his name', 'quem e ele', 'quem e o braz', 'about him', 'sobre ele', 'tell me about braz', 'who made this site', 'quem fez o site', '30 second', '30 seconds', 'short version', 'quick version', 'elevator pitch', 'in short', 'tldr', 'tl dr', 'in a nutshell', 'resumo dele', 'versao curta', 'em resumo'])) {
    return { say: \`\${story.name}, \${story.role}, in \${story.office.split(',')[0]}; he lives in \${story.place}. In his words: “\${clean(story.lead)}”\`, rows: [{ t: 'About', d: 'Who, in a paragraph', act: { k: 'stop', id: 'about' } }, EXPERIENCE] };
  }
  if (any(q, ['been up to', 'up to lately', 'lately', 'ultimamente', 'anda fazendo', 'tem feito', 'now', 'current', 'currently', 'today', 'atual', 'atualmente', 'hoje', 'where does he work', 'onde trabalha', 'position', 'cargo', 'title', 'what does he do', 'o que ele faz', 'role', 'job', 'day to day', 'daily', 'dia a dia', 'nowadays', 'these days', 'hoje em dia', 'actually do', 'really do', 'working on', 'works on', 'esta trabalhando', 'trabalhando em', 'trabalhando no', 'trabalha com o que', 'com o que ele trabalha', 'com que ele trabalha', 'for a living', 'faz da vida', 'occupation', 'ocupacao'])) {
    const pl = PLACES.find((x) => x.now) ?? PLACES[0]; focus({ k: 'place', i: PLACES.indexOf(pl) });
    return { say: \`\${story.role}, in \${story.office}, since \${pl.from}. \${told(pl.text)}\`, rows: [EXPERIENCE, ask('Where has he worked?')] };
  }
  if (any(q, ['years', 'experience', 'how long', 'since', 'seniority', 'senior', 'anos', 'experiencia', 'quanto tempo', 'desde', 'when did he start', 'started', 'quando comecou', 'comecou'])) {
    const f = story.facts.find((x) => /year/i.test(x.k));
    return { say: yearsSaid(lang), rows: [EXPERIENCE, ...PLACES.slice(0, 3).map(placeRow)] };
  }
  if (any(q, ['industries', 'industry', 'sectors', 'setores', 'companies', 'company', 'clients', 'client', 'empresas', 'empresa', 'clientes', 'career', 'carreira', 'trajectory', 'history', 'historia', 'timeline', 'where has he worked', 'where did he work', 'where he worked', 'where he has worked', 'places he worked', 'worked before', 'onde trabalhou', 'onde ele trabalhou', 'onde ja trabalhou', 'worked at', 'ja trabalhou', 'employers'])) {
    return { say: T(\`\${cap(count(PLACES.length, 'chapter'))}, from now back to 2005. At BR/BAUEN alone, \${story.facts.find((x) => /brand/i.test(x.k))?.n ?? 'a hundred'} brands.\`, \`\${PLACES.length} capítulos, de hoje até 2005. Só na BR/BAUEN, \${story.facts.find((x) => /brand/i.test(x.k))?.n ?? 'cem'} marcas.\`), rows: listed(PLACES.map(placeRow), 'places') };
  }
  if (any(q, ['lead', 'leadership', 'led', 'manage', 'manager', 'management', 'mentor', 'mentoring', 'teams', 'lider', 'lideranca', 'liderou', 'gestao', 'gerente', 'equipes', 'principal', 'director', 'diretor'])) {
    return { say: LED, rows: PLACES.filter((x) => x.id !== 'start').map(placeRow) };
  }
  if (any(q, ['process', 'approach', 'method', 'methodology', 'how does he work', 'how he works', 'workflow', 'processo', 'metodo', 'como trabalha', 'como ele trabalha', 'abordagem', 'thinking'])) {
    const keys: Array<[CaseId, string]> = [['uber/rebrand', 'heard'], ['kuroko', 'gates'], ['deck', 'laws'], ['uber/beacon', 'prototypes'], ['uber/rebrand', 'stress'], ['dos', 'laws']];
    const rows = keys.map(([cid, s]) => { const x = cases[cid]?.sections.find((y) => y.id.includes(s) || fold(y.title).includes(s)); return x ? partRow(cid, x.id) : null; }).filter((r): r is Row => !!r);
    return { say: 'It is told in the cases, step by step: what was heard first, structure before style, then the thing tested in use. Where to see it:', rows };
  }
  if (any(q, ['experimental', 'experiment', 'experiments', 'studies', 'personal', 'side project', 'side projects', 'experimentos', 'estudos', 'pessoal', 'pessoais', 'autoral', 'his own'])) {
    const own = CASES.filter(personal);
    return { say: \`His own: \${count(own.length, 'case')} (an AI agent, a 3D tool, a reading app, a character, instruments), and \${count(experiments.length + work.pieces.length, 'study', 'studies')} and films among the cases on Work.\`, rows: listed([...own.map((x) => caseRow(x, p)), { t: 'The studies', d: 'Among the cases, on Work', act: { k: 'work' } }], 'his own') };
  }
  if ((any(q, ['surprise', 'surprising', 'surprise me', 'interesting', 'fun fact', 'curiosity', 'curiosidade', 'curioso', 'random', 'anything', 'whatever', 'qualquer', 'surpreenda', 'aleatorio', 'pick one', 'escolhe']) || exact(q, ['pick', 'pick something', 'choose', 'choose for me', 'give me one', 'one project', 'one case', 'a project', 'a case', 'any project', 'any case', 'recommend something', 'something good', 'something cool', 'something nice', 'um projeto', 'um case', 'me da um', 'escolha', 'escolhe um', 'recomenda algo', 'algo bom', 'algo legal', 'algo bonito']))
    && !q.terms.some((t) => !['surprise', 'surprising', 'interesting', 'fun', 'fact', 'curiosity', 'curiosidade', 'curioso', 'random', 'whatever', 'surpreenda', 'aleatorio', 'pick', 'escolhe', 'escolha', 'choose', 'give', 'recommend', 'recomenda', 'good', 'cool', 'nice', 'bom', 'legal', 'bonito'].includes(t) && vocab(t).length > 0)) {
    const pool = CASES.filter((x) => !st.told.has(\`c\${x}\`)), x = (pool.length ? pool : CASES)[Math.floor(Math.random() * (pool.length || CASES.length))];
    st.told.add(\`c\${x}\`); focus({ k: 'case', id: x });
    return { say: sayCase(x, p), rows: [{ t: \`Open \${cases[x].name}\`, d: [orgOf(x), scopeOf(x)].filter(Boolean).join(' · '), act: { k: 'case', id: x } }, ask('Surprise me again')] };
  }

  // ── More of the same
  if (asks('more') && q.terms.length <= 3) {
    const l = st.list;
    if (l) { const page = l.page + 1, rows = l.rows.slice(page * 6, page * 6 + 6); l.page = page; if (rows.length) return { say: \`More\${l.label ? \`, \${l.label}\` : ''}:\`, rows }; }
    const f = st.focus;
    if (f?.k === 'case') { const i = CASES.indexOf(f.id), nx = CASES[(i + 1) % CASES.length]; focus({ k: 'case', id: nx }); return { say: \`Next: \${sayCase(nx, p)}\`, rows: [caseRow(nx, p)] }; }
    return answer('surprise me', st);
  }

  if (q.ws.length <= 2 && /^(19|20)\\d\\d$/.test(q.ws[q.ws.length - 1])) {
    const y = Number(q.ws[q.ws.length - 1]);
    if (y < 2005) return { say: T(\`\${y} is before the site begins: he started in 2005.\`, \`\${y} é antes de o site começar: ele começou em 2005.\`), rows: [EXPERIENCE] };
    if (y > NOW + 1) return { say: T(\`Not yet. The newest work here is from \${NOW}.\`, \`Ainda não. O trabalho mais novo aqui é de \${NOW}.\`), rows: [ask(T('What is his newest project?', 'Qual o projeto mais recente dele?'))] };
  }
  // what is asked of his life, where the site keeps to his work: said plainly and kindly, never guessed
  if (aboutHim && PRIVATE.some((w) => (w.includes(' ') ? q.f.includes(\` \${w} \`) : q.ws.includes(w)))) return away(q, { ...kit, aboutHim: true }, null);
  if (OFF.some((w) => (w.includes(' ') ? q.f.includes(\` \${w} \`) : q.ws.includes(w)))) return offBank() ?? away(q, kit);

  // ── Whatever the site says about these words, quoted
  const known = q.terms.filter((t) => vocab(t).length > 0).length;
  const qt = q.terms.length && known / q.terms.length >= 0.6 ? quote(q) : null;
  if (qt) { const f = SENTS.find((x) => x.s === qt.say.replace(/^[^:]+: “|”$/g, '')); if (f?.id) focus(f.sec ? { k: 'part', id: f.id, sec: f.sec } : { k: 'case', id: f.id }); return qt; }

  // ── What he has said on these words, where the question is of him and nothing else answered
  if (aboutHim) { const found = saidOn(q.terms); if (found.length && found[0][1] > 4.2) { const [best] = found[0]; return { say: \`In “\${best.a.title.split(':')[0]}” (\${yearIn(best.a)}): “\${best.s}”\`, rows: [artRow(best.a), ARTICLES] }; } }
  // ── Nothing: said with some play, and a way back (asktalk.ts); of him, that the site does not say
  if (!aboutHim) { const his = offBank(); if (his) return his; }
  // (said to the log of questions, asklog.ts: nothing on the site answered this one, the list Braz writes answers from)
  SOURCE.v = 'miss';
  return aboutHim ? away(q, kit, null) : away(q, kit);

  /** Asked of him, or of the site itself, in ways no field of the graph holds: where he is from, what he works with,
      who the credits name, what a thing of the page is called. Read from the site, as everything here is; said in the
      language of the question where the words are this line's own, and in the site's where they are quoted. */
  function beyond(): Reply | null {
    const X = (list: string[]) => exact(q, list);
    const yrs = story.facts.find((x) => /year/i.test(x.k)), nYears = yrs?.n ?? String(NOW - 2005);
    const jobs = PLACES.filter((x) => x.id !== 'start').reverse(), now = jobs.find((x) => x.now) ?? jobs[0], before = jobs.filter((x) => x !== now);
    const keys = (story.selected.keys as CaseId[]).filter((x) => cases[x]), picks = keys.slice(0, 3);
    const own = (x: Place, pt = false) => (x.id === 'brbauen' ? (pt ? 'o próprio estúdio, a BR/BAUEN' : 'his own studio, BR/BAUEN') : x.name);
    const nothing = !ids.length && !part && app === undefined && !study;
    const free = nothing && placeJ === undefined;

    // (what he failed at, what was hardest, what he learned: no list of that, and the cases that tell how the first try went)
    if ((wrongQ || hardQ || learnQ) && !mine && (aboutHim || q.ws.length <= 4) && nothing && !held && !kinds.length && !/ (project|projects|case|cases|work|piece|job|projeto|projetos|trabalho|trabalhos) /.test(q.f)) {
      // (asked of a place, "what did he learn at Uber": looked for in that place's cases)
      const pool = placeJ !== undefined ? PLACES[placeJ].cases : CASES, at = placeJ !== undefined ? \`\${PLACES[placeJ].name}: \` : '';
      const firsts = pool.map((id) => SENTS.find((x) => x.id === id && x.field !== 'credits' && x.field !== 'line' && FIRST_TRY.test(x.s))).filter((x): x is Sent => !!x);
      if (firsts.length) {
        const names = firsts.map((x) => cases[x.id!].name), head = differQ ? T('The site doesn’t say what he would do differently.', 'O site não diz o que ele faria diferente.') : learnQ ? T('The site keeps no list of lessons.', 'O site não guarda uma lista de lições.') : T('The site keeps no list of failures.', 'O site não guarda uma lista de fracassos.');
        return { say: \`\${head} \${at}\${T(\`\${at ? count(firsts.length, 'case') : cap(count(firsts.length, 'case'))} \${firsts.length === 1 ? 'tells' : 'tell'} how the first try went: \${and(names)}.\`, \`\${firsts.length === 1 ? (at ? 'um case conta' : 'Um case conta') : \`\${firsts.length} cases contam\`} como foi a primeira tentativa: \${and(names, 'e')}.\`)}\`, rows: firsts.slice(0, 5).map((x) => ({ t: x.label, d: x.s.length > 90 ? \`\${x.s.slice(0, 88).trim()}…\` : x.s, act: x.act })) };
      }
    }
    // (who he reports to: not said; the one manager he names himself, in his own sentence)
    if (aboutHim && free && X(['report to', 'reports to', 'reported to', 'his boss', 'his manager', 'who manages him', 'chefe dele', 'gestor dele', 'gestora dele', 'se reporta', 'quem e o chefe', 'quem e o gestor', 'a quem ele responde', 'responde a quem', 'para quem ele responde', 'pra quem ele responde'])) {
      const his = SAID?.find((x) => /\\bmy manager\\b/i.test(x.s) && /^[A-Z][a-z]+ [A-Z]/.test(x.s) && x.s.length < 160);
      return { say: T(\`The site names no one he reports to now.\${his ? \` An earlier manager, in his own words: “\${his.s}”\` : ''}\`, \`O site não cita a quem ele responde hoje.\${his ? \` Um gestor de antes, nas palavras dele: “\${his.s}”\` : ''}\`), rows: [...(his ? [artRow(his.a)] : []), LINKEDIN] };
    }
    // (when he moved, and why: not on the site; what it does have is where the studio was and where he is)
    if (aboutHim && nothing && X(['move to', 'moved to', 'did he move', 'he move', 'he moved', 'relocated', 'immigrate', 'immigrated', 'emigrate', 'emigrated', 'leave brazil', 'left brazil', 'se mudou', 'ele mudou', 'mudou para', 'mudou pro', 'mudou pra', 'saiu do brasil', 'imigrou', 'emigrou'])) {
      const bb = PLACES.find((x) => x.id === 'brbauen'), nx = bb ? PLACES[PLACES.indexOf(bb) + 1] : undefined;
      if (bb && nx && (placeJ === undefined || PLACES[placeJ].id === 'start' || PLACES[placeJ] === bb)) return { say: T(\`When he moved, and why, the site leaves out. His studio, BR/BAUEN, was in Brazil, \${yearsAt(bb)}; \${nx.name} came in \${nx.from}; he is in \${story.place} now.\`, \`Quando ele se mudou, e por quê, o site não conta. O estúdio dele, a BR/BAUEN, ficava no Brasil, de \${bb.from} a \${bb.to}; a \${nx.name} veio em \${nx.from}; hoje ele está em \${story.place}.\`), rows: [EXPERIENCE, placeRow(nx)] };
    }
    // (a month: the cases are dated by the year; where the site prints the month, that sentence, and what he published in it)
    const mi = free && !years.length ? MONTH_ASK.findIndex(([ws]) => ws.some((w) => new RegExp(\` (in|during|on|last|this|em|no|de|desde|ate) \${w} \`).test(q.f) || (w !== 'may' && q.ws.join(' ') === w))) : -1;
    if (mi >= 0) {
      const mon = MONTHS[mi], re = new RegExp(\`\\\\b\${mon}\\\\b\`), found = SENTS.filter((x) => re.test(x.s)), rows: Row[] = [];
      const arts = articles.list.filter((a) => Number(a.date.slice(5, 7)) - 1 === mi);
      for (const x of found) if (!rows.some((r) => r.t === x.label)) rows.push({ t: x.label, d: x.s.length > 90 ? \`\${x.s.slice(0, 88).trim()}…\` : x.s, act: x.act });
      const wrote = arts.length ? T(\`In \${mon} he published \${and(arts.map((a) => \`“\${a.title}” (\${yearIn(a)})\`))}.\`, \`Em \${MONTH_ASK[mi][1]} ele publicou \${and(arts.map((a) => \`“\${a.title}” (\${yearIn(a)})\`), 'e')}.\`) : '';
      if (found.length) return { say: \`\${found[0].label}: “\${found[0].s}”\${wrote ? \` \${wrote}\` : ''}\`, rows: [...rows.slice(0, 3), ...arts.slice(0, 2).map(artRow)] };
      if (wrote) return { say: wrote, rows: arts.slice(0, 5).map(artRow) };
      return { say: T(\`The site prints no \${mon}. Its work is dated by the year: type one, from 2005 to now.\`, \`O site não fala de \${MONTH_ASK[mi][1]} em lugar nenhum. O trabalho é datado por ano: digita um, de 2005 até agora.\`), rows: [EXPERIENCE] };
    }
    // (what comes next for him: not on the site; what is now, is)
    if (nextQ && free) {
      const pl = PLACES.find((x) => x.now) ?? PLACES[0];
      return { say: T(\`The site stops at now: \${story.role}, since \${pl.from}. What comes next is his to say.\`, \`O site para no agora: \${story.role}, desde \${pl.from}. O que vem depois é ele quem diz.\`), rows: [placeRow(pl), CONTACT] };
    }
    // (how he is to work with: not described; the people are named, and he wrote on kindness)
    if (withQ && free) {
      const his = SAID?.find((x) => /\\bkindness is a skill\\b/i.test(x.s) && x.s.length < 140);
      return { say: T(\`No one describes working with him on this site. The credits name who did, case by case\${his ? \`, and he wrote: “\${his.s}”\` : '.'}\`, \`Ninguém descreve neste site como é trabalhar com ele. Os créditos dizem quem trabalhou, case a case\${his ? \`, e ele escreveu: “\${his.s}”\` : '.'}\`), rows: [ask(T('Who has he worked with?', 'Com quem ele já trabalhou?')), ...(his ? [artRow(his.a)] : []), LINKEDIN] };
    }
    // (his name; what he does away from work, which the site does not say; why he did a thing; what others say of him)
    if (aboutHim && free && X(['his name', 'full name', 'his full name', 'real name', 'whats his name', 'nome dele', 'nome completo', 'como ele se chama', 'qual o nome'])) return { say: \`\${story.name}, \${story.role}.\`, rows: [{ t: 'About', d: 'Who, in a paragraph', act: { k: 'stop', id: 'about' } }, EXPERIENCE] };
    if (aboutHim && free && X(['for fun', 'free time', 'spare time', 'weekends', 'hobbies', 'hobby', 'on vacation', 'vacation', 'on holiday', 'day off', 'tempo livre', 'horas vagas', 'se diverte', 'fim de semana', 'de ferias', 'ferias', 'de folga'])) return away(q, { ...kit, aboutHim: true }, null);
    if (aboutHim && free && !held && /^ (why|por que|porque) (did|does|is|was|has|would|ele|o braz) /.test(q.f) && !kinds.length) return { say: T('The site gives no reasons, only what he did, where and when.', 'O site não dá motivos, só o que ele fez, onde e quando.'), rows: [ARTICLES, EXPERIENCE] };
    if (aboutHim && free && X(['say about him', 'said about him', 'think of him', 'think about him', 'opinion of him', 'reputation', 'testimonials', 'testimonial', 'recommendations', 'falam dele', 'acham dele', 'pensam dele', 'reputacao', 'depoimentos', 'depoimento', 'recomendacoes'])) return { say: T('The site carries no testimonials. LinkedIn is where people say such things.', 'O site não traz depoimentos. O LinkedIn é onde as pessoas dizem essas coisas.'), rows: [LINKEDIN] };

    // ("this guy" is him, whatever was spoken of last)
    if (X(['who is this guy', 'whos this guy', 'who is this dude', 'whos this dude', 'who is this person', 'quem e esse cara', 'quem e esse sujeito', 'quem e essa pessoa']) || ['who is this', 'whos this', 'who is that', 'whos that', 'who dis'].includes(q.ws.join(' '))) return answer('who is he', st);

    // ── A person the credits name
    const who = PEOPLE.find((x) => q.f.includes(\` \${x.f} \`)) ?? PEOPLE.find((x) => x.last.length >= 5 && q.f.includes(\` \${x.last} \`) && PEOPLE.filter((y) => y.last === x.last).length === 1);
    if (who && nothing) {
      const labels = [...new Set(who.at.map((x) => x.label.replace(/, “.*$/, '')))], best = [...who.at].sort((a, b) => a.s.length - b.s.length)[0];
      const his = SAID?.find((x) => fold(x.s).includes(who.f));
      const head0 = labels.length > 1 ? T(\`\${who.name} is named in \${and(labels)}.\`, \`\${who.name} aparece em \${and(labels, 'e')}.\`) : T(\`\${who.name}, in \${labels[0]}.\`, \`\${who.name}, em \${labels[0]}.\`);
      const wrote = his ? T(\` And he wrote, in “\${his.a.title.split(':')[0]}” (\${yearIn(his.a)}): “\${his.s}”\`, \` E ele escreveu, em “\${his.a.title.split(':')[0]}” (\${yearIn(his.a)}): “\${his.s}”\`) : '';
      const rows: Row[] = [];
      for (const x of who.at) if (!rows.some((r) => r.t === x.label)) rows.push({ t: x.label, d: 'Where the site says it', act: x.act });
      const other = labels.length > 1 ? [...who.at].filter((x) => x.label.replace(/, “.*$/, '') !== best.label.replace(/, “.*$/, '')).sort((a, b) => a.s.length - b.s.length)[0] : undefined;
      const lines = other && best.s.length + other.s.length < 200 ? \`“\${best.s}” “\${other.s}”\` : \`“\${best.s}”\`;
      return { say: \`\${head0} \${lines}\${wrote}\`, rows: [...rows.slice(0, 4), ...(his ? [artRow(his.a)] : [])] };
    }

    // ── His age (never guessed), where he is from
    if (X(['how old is he', 'how old is braz', 'his age', 'when was he born', 'what year was he born', 'quantos anos ele tem', 'quantos anos o braz tem', 'idade dele', 'a idade dele', 'qual a idade', 'quando ele nasceu', 'que idade ele tem', 'ele tem quantos anos'])) {
      return { say: T(\`The site gives no age, only the years of work: \${nYears} years in design, from 2005.\`, \`O site não dá a idade dele, só os anos de trabalho: \${nYears} anos de design, desde 2005.\`), rows: [EXPERIENCE] };
    }
    if (X(['where is he from', 'where does he come from', 'where is braz from', 'is he brazilian', 'is braz brazilian', 'is he from brazil', 'nationality', 'where was he born', 'hometown', 'home town', 'born in', 'is he american', 'what country is he from', 'de onde ele e', 'de onde ele vem', 'de onde e o braz', 'ele e brasileiro', 'o braz e brasileiro', 'ele e do brasil', 'nacionalidade', 'onde ele nasceu', 'cidade natal', 'ele e americano', 'de que pais ele e'])) {
      const iv = articles.list.find((a) => /brasileiro/i.test(a.title)), born = X(['where was he born', 'born in', 'hometown', 'home town', 'onde ele nasceu', 'cidade natal']), school = PLACES.find((x) => x.id === 'start')?.name ?? 'PUC Goiás';
      return { say: T(\`\${born ? 'The site names no birthplace. ' : ''}Brazil\${iv ? \`: the interview on Articles is titled “\${iv.title}”\` : ''}. He took his degree at \${school} and founded his studio, BR/BAUEN, in Brazil. He’s based in \${story.place} now.\`,
        \`\${born ? 'O site não diz onde ele nasceu. ' : ''}Brasil\${iv ? \`: a entrevista em Articles se chama “\${iv.title}”\` : ''}. Ele se formou na \${school} e fundou no Brasil o estúdio dele, a BR/BAUEN. Hoje ele fica em \${story.place}.\`), rows: [...(iv ? [artRow(iv)] : []), EXPERIENCE] };
    }

    // ── Is he good, why him: his own sentence, the years, and where to look
    // (whether he leads well is not the site's to grade: what it says he led)
    if (free && X(['good manager', 'good leader', 'good boss', 'a good manager', 'bom gestor', 'bom lider', 'bom chefe', 'boa lideranca'])) return { say: \`\${T('I can’t grade that from here. What the site says he led:', 'Isso eu não tenho como avaliar daqui. O que o site diz que ele liderou:')} \${LED}\`, rows: before.map(placeRow) };
    // (whether he is kind: his own words on it)
    if (free && X(['is he nice', 'is he kind', 'is he friendly', 'is he humble', 'is he a nice guy', 'is he a good person', 'nice person', 'ele e legal', 'ele e gente boa', 'ele e gentil', 'ele e simpatico', 'ele e humilde', 'ele e boa pessoa'])) {
      const a = articles.list.find((x) => /kindness/i.test(x.line ?? ''));
      if (a) return { say: T(\`I only know him through what he made and wrote. On kindness, he wrote: “\${a.line}”\`, \`Eu só conheço ele pelo que ele fez e escreveu. Sobre gentileza, ele escreveu: “\${a.line}”\`), rows: [artRow(a), CONTACT] };
    }
    // (who took it: not said)
    if (free && X(['who took the photo', 'who took the picture', 'who took his photo', 'who took that photo', 'who shot the portrait', 'who shot the photo', 'photographer', 'photo credit', 'quem tirou a foto', 'quem fez a foto', 'fotografo', 'credito da foto']) && contact.portrait) return { say: T('There’s a portrait of him on About, in black and white. The site doesn’t say who took it.', 'Tem um retrato dele no About, em preto e branco. O site não diz quem tirou.'), rows: [CONTACT] };
    // (his face: the portrait on Contact)
    if (free && X(['what does he look like', 'look like', 'photo of him', 'picture of him', 'his photo', 'his picture', 'his face', 'his portrait', 'a photo', 'foto dele', 'tem foto', 'cara dele', 'retrato dele', 'rosto dele', 'como ele e fisicamente']) && contact.portrait) return { say: T('There’s a portrait of him on About, in black and white.', 'Tem um retrato dele no About, em preto e branco.'), rows: [CONTACT], go: doIt ? { k: 'contact' } : undefined };
    if (aboutHim && X(['pronounce his name', 'pronounce braz', 'say his name', 'how do you pronounce', 'como se pronuncia', 'como pronuncia']) && nothing) return { say: T(\`The site writes it \${story.name} and doesn’t say how to pronounce it.\`, \`O site escreve \${story.name} e não diz como se pronuncia.\`), rows: [CONTACT] };
    if (aboutHim && free && X(['in three words', 'in 3 words', 'three words', 'in one word', 'em tres palavras', 'em 3 palavras', 'em uma palavra'])) return { say: T('In three of his own, from the cover: multidisciplinary creative being.', 'Em três palavras dele mesmo, da capa: multidisciplinary creative being.'), rows: [{ t: 'About', d: 'Who, in a paragraph', act: { k: 'stop', id: 'about' } }, EXPERIENCE] };
    // (a favourite of his: the site names none; what it does show)
    if (aboutHim && free && X(['favorite', 'favourite', 'favorito', 'favorita', 'preferido', 'preferida']) && !X(['project', 'case', 'work', 'projeto', 'trabalho', 'designer', 'designers'])) {
      if (X(['color', 'colour', 'cor'])) return { say: T('The site names no favourite. It is printed in three inks, and the only colour among them is red.', 'O site não cita uma favorita. Ele é impresso em três tintas, e a única cor entre elas é o vermelho.'), rows: [BACK_ROW] };
      if (X(['font', 'typeface', 'fonte', 'tipografia'])) return { say: T('The site names no favourite. It is set in Geist, in one weight, and two of its cases are about Uber Move.', 'O site não cita uma favorita. Ele é composto em Geist, em um peso só, e dois dos cases falam da Uber Move.'), rows: [partRow('uber/rebrand', 'move'), partRow('uber/beacon', 'pxl')] };
      return away(q, { ...kit, aboutHim: true }, null);
    }
    const judge = X(['is he smart', 'is he funny', 'is he cool', 'is he creative', 'would you hire him', 'do you recommend him', 'recommend him', 'rate him', 'score him', 'out of 10', 'from 1 to 10', 'better than other designers', 'better than others', 'ele e inteligente', 'ele e criativo', 'ele e engracado', 'voce contrataria', 'voce recomenda ele', 'recomenda ele', 'nota pra ele', 'nota para ele', 'da uma nota', 'melhor que os outros', 'is he good', 'is he any good', 'is he talented', 'is he the best', 'is he great', 'is he a good designer', 'how good is he', 'is braz good', 'is he legit', 'is he worth it', 'ele e bom', 'ele manda bem', 'ele e talentoso', 'ele e o melhor', 'ele e bom mesmo']);
    const pitch = X(['why should i hire him', 'why hire him', 'why should we hire him', 'why should i hire braz', 'should i hire him', 'should we hire him', 'worth hiring', 'worth interviewing', 'worth a call', 'worth talking to', 'worth my time', 'vale a entrevista', 'vale a pena entrevistar', 'vale a pena conversar', 'special about him', 'different about him', 'unique about him', 'what makes him different', 'what makes him special', 'what makes him unique', 'what sets him apart', 'his strengths', 'strengths', 'sell me', 'convince me', 'pitch me', 'what is he good at', 'what is he best at', 'whats he good at', 'what would he bring', 'what does he bring', 'superpower', 'por que contratar', 'por que eu deveria contratar', 'vale a pena contratar', 'devo contratar', 'tem de especial', 'de especial', 'tem de bom', 'o que ele tem de diferente', 'diferencial', 'pontos fortes', 'ponto forte', 'me convence', 'no que ele e bom', 'superpoder']);
    const whyHim = ['why him', 'why braz', 'why he', 'por que ele', 'por que o braz', 'porque ele'].includes(q.ws.join(' '));
    if ((judge || pitch || whyHim) && free && !kinds.length) {
      const last = split(clean(story.lead)).at(-1) ?? '', fields = (story.notes.items as Array<{ k: string }>).slice(0, 5).map((x) => low(x.k)).join(', ');
      const say = T(\`\${judge ? 'I’m his search bar, so I’m biased; the work is the evidence. ' : ''}In his words: “\${last}” \${nYears} years across \${fields}: now at \${now.name}, after \${and(before.map((x) => own(x)))}. Three to start with: \${and(picks.map((x) => cases[x].name))}.\`,
        \`\${judge ? 'Eu sou a busca do site dele, então sou suspeito; o trabalho é a prova. ' : ''}Nas palavras dele: “\${last}” São \${nYears} anos de design: hoje na \${now.name}, depois de \${and(before.map((x) => own(x, true)), 'e')}. Três para começar: \${and(picks.map((x) => cases[x].name), 'e')}.\`);
      return { say, rows: listed(keys.map((x) => caseRow(x, p)), 'to start with') };
    }
    if (X(['weakness', 'weaknesses', 'flaws', 'his flaws', 'bad at', 'what is he bad at', 'failures', 'failure', 'failed', 'mistakes', 'what went wrong', 'ponto fraco', 'pontos fracos', 'fraqueza', 'fraquezas', 'defeito', 'defeitos', 'fracassos', 'fracasso', 'erros', 'o que deu errado']) && nothing && !held && !mine) {
      const open = CASES.filter((id) => partOf(id, 'unfinished')), his = SAID?.find((x) => /\\bweakness\\b/i.test(x.s) && x.s.length < 140);
      const shows = open.length ? T(\` It does show what isn’t finished: \${and(open.map((id) => cases[id].name))} \${open.length === 1 ? 'has' : 'each have'} a part called “Unfinished”.\`, \` Ele mostra o que não está pronto: \${and(open.map((id) => cases[id].name), 'e')} \${open.length === 1 ? 'tem' : 'têm, cada um,'} uma parte chamada “Unfinished”.\`) : '';
      const wrote = his ? T(\` And he wrote: “\${his.s}”\`, \` E ele escreveu: “\${his.s}”\`) : '';
      return { say: \`\${T('The site lists no weaknesses; a portfolio rarely does.', 'O site não lista pontos fracos; portfólio quase nunca lista.')}\${shows}\${wrote}\`, rows: [...open.map((id) => partRow(id, 'unfinished')), ...(his ? [artRow(his.a)] : [])] };
    }

    // ── What he believes, in his own key lines; who the work points at
    if (X(['philosophy', 'principles', 'beliefs', 'values', 'what does he believe', 'what he believes', 'design philosophy', 'manifesto', 'motto', 'mantra', 'point of view', 'worldview', 'what does he stand for', 'how does he think', 'how he thinks', 'filosofia', 'principios', 'valores', 'no que ele acredita', 'lema', 'ponto de vista', 'como ele pensa']) && free && !kinds.length) {
      const pool = ESSAYS.filter((a) => a.line), fresh = pool.filter((a) => !st.told.has(\`ph\${a.id}\`)), from = fresh.length >= 2 ? fresh : pool;
      if (from.length >= 2) {
        if (fresh.length < 2) for (const a of pool) st.told.delete(\`ph\${a.id}\`);
        const [a, b] = from; st.told.add(\`ph\${a.id}\`); st.told.add(\`ph\${b.id}\`);
        return { say: T(\`In his words: “\${a.line}” And: “\${b.line}”\`, \`Nas palavras dele: “\${a.line}” E: “\${b.line}”\`), rows: [artRow(a), artRow(b), ARTICLES] };
      }
    }
    if (X(['influences', 'influence', 'influenced', 'inspires him', 'inspire him', 'inspired him', 'his inspiration', 'his inspirations', 'inspirations', 'inspired by', 'his heroes', 'heroes', 'favorite designer', 'favourite designer', 'favorite designers', 'favourite designers', 'role models', 'role model', 'his references', 'references', 'who does he admire', 'admires', 'idols', 'influencias', 'influencia', 'inspira ele', 'inspiracao dele', 'inspiracoes', 'referencias', 'designer favorito', 'designers favoritos', 'idolos', 'quem ele admira', 'o que inspira', 'herois']) && free) {
      const about = (id: string) => experiments.find((e) => e.id === id)?.about?.text ?? '';
      const refs: Array<[boolean, string, string, string]> = [
        [!!studyOf('s/radio'), 'Dieter Rams’s objects for Braun', 'os objetos de Dieter Rams para a Braun', 's/radio'],
        [/Jaspion/.test(about('powerwatch')), 'the Japanese metal heroes Jaspion, Jiban and Winspector', 'os metal heroes japoneses Jaspion, Jiban e Winspector', 's/powerwatch'],
        [/cyberpunk/.test(about('kaminari')) && /anime/.test(about('kaminari')), 'cyberpunk and anime', 'cyberpunk e anime', 's/kaminari'],
        [/Star Wars/.test(about('bm1')), 'Star Wars', 'Star Wars', 's/bm1'],
      ];
      const has = refs.filter(([ok]) => ok);
      if (has.length) return { say: T(\`The site names no favourites. The studies show the references: \${has.map((x) => x[1]).join('; ')}.\`, \`O site não cita favoritos. Os estudos mostram as referências: \${has.map((x) => x[2]).join('; ')}.\`), rows: has.map((x) => studyRow(x[3])) };
    }

    // ── What he works with, across the cases
    if (aboutHim && !pron && nothing && X(['programming languages', 'programming language', 'what languages does he code', 'languages does he program', 'program in', 'programs in', 'code in', 'codes in', 'programa em que', 'em que linguagem', 'linguagens de programacao', 'linguagem de programacao', 'what software', 'which software', 'what tools', 'which tools', 'what programs', 'which programs', 'what does he use', 'his tools', 'his stack', 'his setup', 'tool stack', 'toolkit', 'what apps does he use', 'que ferramentas', 'quais ferramentas', 'que programas', 'quais programas', 'o que ele usa', 'softwares', 'que software'])) {
      const top = TOOLS.map((t, i) => ({ t, n: new Set(TOOL_IN[i].map((x) => x.id)).size })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 7);
      const d3 = split((story.notes.items as Array<{ k: string; text: string }>).find((x) => /3D/.test(x.k))?.text ?? '')[0];
      // (his list since 2026-11-29: "ferramentas são importantes até certo ponto, já que hoje em dia o mundo é da AI")
      const roads = split(contact.parts.flatMap((x) => x.text).join(' ')).find((x) => /roads/.test(x));
      if (KIT.length) return { say: T(\`He works in \${kitSaid(false)}.\${roads ? \` In his words: “\${roads}”\` : ''}\`, \`Ele trabalha com \${kitSaid(true)}.\${roads ? \` Nas palavras dele: “\${roads}”\` : ''}\`), rows: [RESUME, ...top.slice(0, 3).map((x) => ask(x.t.name, count(x.n, 'case')))] };
      if (top.length) return { say: T(\`The cases name \${and(top.map((x) => x.t.name))}.\${d3 ? \` In his words: “\${d3}”\` : ''}\`, \`Os cases citam \${and(top.map((x) => x.t.name), 'e')}.\${d3 ? \` Nas palavras dele: “\${d3}”\` : ''}\`), rows: top.slice(0, 5).map((x) => ask(x.t.name, count(x.n, 'case'))) };
    }

    // ── Designer or developer; how long; a company of his own; whether he hires; a student asking
    const handsOn = !held && X(['hands on', 'hands-on', 'handson', 'still design', 'still designs', 'still designing', 'individual contributor', 'ic or manager', 'manager or ic', 'design himself', 'mao na massa', 'ainda desenha', 'ainda faz design', 'ainda projeta']);
    if (aboutHim && nothing && (handsOn || (/(designer|design|desenha)/.test(q.f) && /(developer|engineer|coder|programmer| dev |code|coding|programa|desenvolvedor)/.test(q.f) && / (or|ou|and|e|both|ambos) /.test(q.f)))) {
      const last = split(clean(story.lead)).at(-1) ?? '', tools = CASES.filter((id) => id.startsWith('tools/'));
      return { say: T(\`\${handsOn ? '' : 'Both. '}In his words: “\${last}” \${cap(count(tools.length, 'tool'))} he designed and coded run here: \${and(tools.map((id) => cases[id].name))}.\`, \`\${handsOn ? '' : 'Os dois. '}Nas palavras dele: “\${last}” \${tools.length} ferramentas que ele desenhou e programou rodam aqui: \${and(tools.map((id) => cases[id].name), 'e')}.\`), rows: tools.map((id) => caseRow(id, p)) };
    }
    if (aboutHim && free && !kinds.length && X(['how long has he been', 'how many years has he', 'how long has he worked', 'how long has he designed', 'how experienced', 'years of experience', 'ha quanto tempo ele', 'quanto tempo ele trabalha', 'quantos anos ele trabalha', 'quanto tempo de carreira', 'anos de experiencia', 'quanto tempo de experiencia'])) return { say: yearsSaid(lang), rows: [EXPERIENCE] };
    if (free && X(['founder', 'cofounder', 'co-founder', 'co founder', 'founded', 'his own company', 'own company', 'own business', 'own agency', 'entrepreneur', 'empreendedor', 'fundador', 'cofundador', 'fundou', 'propria empresa', 'empresa propria', 'proprio negocio', 'teve empresa', 'dono de'])) {
      const pl = PLACES.find((x) => x.id === 'brbauen');
      if (pl) { focus({ k: 'place', i: PLACES.indexOf(pl) }); return { say: \`\${T('Yes:', 'Sim:')} \${pl.name}, \${yearsAt(pl)}. \${told(pl.text)}\`, rows: [...piecesAt(pl), EXPERIENCE] }; }
    }
    if (X(['is he hiring', 'does he hire', 'is his team hiring', 'jobs on his team', 'work for him', 'work with him', 'ele ta contratando', 'ele esta contratando', 'vaga no time dele', 'vaga com ele', 'trabalhar com ele', 'trabalhar para ele'])) return { say: T(\`The site lists no openings, and I can’t speak for his team. Ask him: \${site.email}.\`, \`O site não lista vagas, e eu não falo pelo time dele. Pergunta para ele: \${site.email}.\`), rows: [LINKEDIN, CONTACT] };
    if (/ (i m|im|i am|sou|eu sou) (a |an |um |uma )?(design |designer )?(student|junior|intern|learner|beginner|estudante|estagiario|estagiaria|iniciante|aprendiz|junior designer) /.test(q.f)) {
      return { say: T('Welcome. The cases say what was decided and what failed first, which is the useful part. He has written about craft, and he gives mentoring, one to one.', 'Que bom que você veio. Os cases contam o que foi decidido e o que deu errado primeiro, que é a parte útil. Ele escreveu sobre ofício, e dá mentoria, um a um.'), rows: [ask(T('How does he work?', 'Como ele trabalha?')), ARTICLES, CONTACT, ask(T('Three cases to start with', 'Três cases para começar'))] };
    }

    // ── A company he is asked to have worked at, that the site does not list
    const BIG: Record<string, string> = { google: 'Google', apple: 'Apple', meta: 'Meta', facebook: 'Facebook', amazon: 'Amazon', netflix: 'Netflix', airbnb: 'Airbnb', spotify: 'Spotify', tesla: 'Tesla', openai: 'OpenAI', anthropic: 'Anthropic', ideo: 'IDEO', pentagram: 'Pentagram', adobe: 'Adobe', samsung: 'Samsung', sony: 'Sony', nike: 'Nike', disney: 'Disney', ibm: 'IBM', twitter: 'Twitter', tiktok: 'TikTok', stripe: 'Stripe', shopify: 'Shopify', figma: 'Figma', nintendo: 'Nintendo', ferrari: 'Ferrari', braun: 'Braun', nvidia: 'Nvidia', intel: 'Intel', salesforce: 'Salesforce', ifood: 'iFood', itau: 'Itaú', bradesco: 'Bradesco', globo: 'Globo', natura: 'Natura', magalu: 'Magalu', petrobras: 'Petrobras', embraer: 'Embraer', linkedin: 'LinkedIn', pixar: 'Pixar', lego: 'LEGO', ikea: 'IKEA', nasa: 'NASA', starbucks: 'Starbucks', bmw: 'BMW', porsche: 'Porsche', lyft: 'Lyft', slack: 'Slack', notion: 'Notion', canva: 'Canva', dropbox: 'Dropbox', pinterest: 'Pinterest', oracle: 'Oracle', dell: 'Dell', frog: 'Frog', huge: 'Huge', accenture: 'Accenture', mckinsey: 'McKinsey', deloitte: 'Deloitte' };
    const co = Object.keys(BIG).find((k) => q.ws.includes(k));
    if (co && !ids.length && !part && placeJ === undefined && / (work|worked|works|working|job|jobs|employed|employee|client|clients|hired|for|trabalha|trabalhou|trabalhava|trabalhar|emprego|cliente|clientes|passou|pra|para) /.test(q.f) && (aboutHim || / (worked|trabalhou) /.test(q.f))) {
      const tie = co === 'apple' ? T(' The iPhones and the MacBook on Work are his own studies.', ' Os iPhones e o MacBook do Work são estudos dele.') : co === 'nintendo' || co === 'ferrari' ? T(' The Ferrari Nintendo wheel on Work is his own study.', ' O volante Ferrari Nintendo do Work é um estudo dele.') : co === 'braun' ? T(' The Braun objects on Work are his own studies.', ' Os objetos da Braun no Work são estudos dele.') : '';
      return { say: T(\`Not \${BIG[co]}, by this site. He’s at \${now.name} now; before it, \${and(before.map((x) => own(x)))}.\${tie}\`, \`\${BIG[co]}, não, pelo que o site diz. Hoje ele está na \${now.name}; antes, \${and(before.map((x) => own(x, true)), 'e')}.\${tie}\`), rows: listed(jobs.map(placeRow), 'places') };
    }

    // ── Everyone the credits name
    if (aboutHim && !pron && free && X(['who has he worked with', 'who did he work with', 'who does he work with', 'who he worked with', 'worked with whom', 'collaborators', 'his collaborators', 'collaborated with', 'who was on his team', 'his partners', 'com quem ele trabalhou', 'com quem ele trabalha', 'com quem ele ja trabalhou', 'colaboradores', 'parceiros dele', 'equipe dele'])) {
      const n = (x: Person) => new Set(x.at.map((y) => y.label.replace(/, “.*$/, ''))).size, top = [...PEOPLE].sort((a, b) => n(b) - n(a)).filter((x) => n(x) > 1).slice(0, 4);
      const most = top.length ? T(\` Most often: \${and(top.map((x) => \`\${x.name} (\${n(x)})\`))}.\`, \` Os mais citados: \${and(top.map((x) => \`\${x.name} (\${n(x)})\`), 'e')}.\`) : '';
      return { say: T(\`The credits name \${PEOPLE.length} people and studios.\${most} Ask for any of them by name.\`, \`Os créditos citam \${PEOPLE.length} pessoas e estúdios.\${most} Pode perguntar por qualquer um pelo nome.\`), rows: [...top.map((x) => ask(STUDIOS.has(x.f) ? x.name : \`Who is \${x.name}?\`)), ask('Who worked on Rebrand 2018?'), ask('Who worked on A_79?')].slice(0, 6) };
    }

    // ── Where else he is
    const soc = site.social.find((x) => q.ws.includes(fold(x.label)));
    if (soc && nothing && q.terms.length <= 3 && !co) {
      const row = (x: { label: string; url: string }): Row => ({ t: x.label, d: x.url.replace(/^https?:\\/\\/(www\\.)?/, '').replace(/\\/$/, ''), act: { k: 'url', href: x.url } });
      return { say: T(\`He’s on \${soc.label}: \${row(soc).d}.\`, \`Ele está no \${soc.label}: \${row(soc).d}.\`), rows: [row(soc), ...site.social.filter((x) => x !== soc).map(row), CONTACT] };
    }
    const NETS: Record<string, string> = { twitter: 'Twitter', github: 'GitHub', dribbble: 'Dribbble', tiktok: 'TikTok', facebook: 'Facebook', threads: 'Threads', bluesky: 'Bluesky', mastodon: 'Mastodon', vimeo: 'Vimeo', substack: 'Substack', pinterest: 'Pinterest', twitch: 'Twitch', discord: 'Discord', telegram: 'Telegram', youtube: 'YouTube', medium: 'Medium', snapchat: 'Snapchat' };
    const net = tool === undefined ? Object.keys(NETS).find((k) => q.ws.includes(k)) : undefined; // ("github copilot" is a tool, not a network)
    if ((net || X(['social media', 'socials', 'social networks', 'redes sociais', 'rede social', 'where can i follow', 'follow him', 'seguir ele', 'onde sigo', 'onde eu sigo'])) && free && !kinds.length && q.terms.length <= 4) {
      const venue = net ? articles.list.filter((a) => fold(a.venue) === net) : [];
      const none = net && !venue.length ? T(\`No \${NETS[net]} on the site. \`, \`\${NETS[net]} não está no site. \`) : '';
      const has = net && venue.length ? T(\`\${NETS[net]} has \${venue.length === 1 ? 'one piece of his' : \`\${count(venue.length, 'piece')} of his\`}, kept on Articles. \`, \`O \${NETS[net]} tem \${venue.length === 1 ? 'um texto dele' : \`\${venue.length} textos dele\`}, guardados em Articles. \`) : '';
      return { say: \`\${none}\${has}\${T(\`He’s on \${and(site.social.map((x) => x.label))}.\`, \`Ele está no \${and(site.social.map((x) => x.label), 'e')}.\`)}\`, rows: [...venue.map(artRow), ...social()] };
    }

    // ── His title now, and the ones before; how many people (the site gives none); where he began
    if (aboutHim && !pron && free && !/ (there|la|ali|then|na epoca|at the time) /.test(q.f) && X(['title', 'job title', 'his title', 'level', 'his level', 'what level', 'seniority', 'grade', 'rank', 'cargo', 'cargo dele', 'nivel', 'titulo', 'titles', 'cargos'])) {
      return { say: T(\`\${story.role}, in \${story.office}, since \${now.from}. Before: \${and(before.map((x) => \`\${x.role} at \${x.name}\`))}.\`, \`\${story.role}, em \${story.office}, desde \${now.from}. Antes: \${before.map((x) => \`\${x.role}, \${x.name}\`).join('; ')}.\`), rows: [EXPERIENCE] };
    }
    if (free && X(['how many people', 'how many reports', 'direct reports', 'team size', 'size of his team', 'how big is his team', 'how big was his team', 'headcount', 'quantas pessoas', 'tamanho do time', 'tamanho da equipe', 'quantos liderados'])) {
      return { say: \`\${T('The site gives no headcount. What it does say:', 'O site não dá o tamanho das equipes. O que ele diz:')} \${LED}\`, rows: before.map(placeRow) };
    }
    if (free && X(['first job', 'first role', 'first gig', 'how did he start', 'how did he get started', 'how he started', 'start his career', 'started his career', 'began his career', 'career start', 'where did he start', 'his beginnings', 'origin story', 'early career', 'early days', 'primeiro emprego', 'primeiro trabalho', 'como ele comecou', 'como o braz comecou', 'inicio da carreira', 'comeco da carreira', 'inicio de carreira', 'onde ele comecou', 'become a designer', 'became a designer', 'get into design', 'got into design', 'start designing', 'started designing', 'start in design', 'virou designer', 'se tornou designer', 'comecou no design', 'entrou no design', 'entrou para o design'])) {
      const s0 = PLACES.find((x) => x.id === 'start'), ch = story.chapters.find((c) => c.id === 'start'), nx = PLACES[placeOf('start') + 1];
      if (s0 && ch) return { say: \`\${ch.title}, \${ch.years}: \${ch.role}. \${told(s0.text)}\${nx ? T(\` Then, in \${nx.from}, \${nx.name}, as \${nx.role}.\`, \` Depois, em \${nx.from}: \${nx.name}, \${nx.role}.\`) : ''}\`, rows: [EXPERIENCE, ...(nx ? [placeRow(nx)] : [])] };
    }

    // ── The hour where he is
    if (/Redmond|Seattle|, WA/.test(story.place) && X(['time is it for him', 'time is it there', 'time is it for braz', 'time for him', 'his time zone', 'his timezone', 'time zone is he', 'timezone is he', 'what time zone', 'time where he is', 'time where he lives', 'is he awake', 'is he sleeping', 'is he asleep', 'is he online', 'is he up', 'good time to call', 'good time to write', 'horas sao pra ele', 'horas sao para ele', 'horas sao la', 'que horas sao ai', 'fuso dele', 'fuso horario dele', 'fuso horario', 'ele ta acordado', 'ele esta acordado', 'ele ta dormindo', 'ele esta dormindo', 'ele ta online'])) {
      const awake = X(['is he awake', 'is he sleeping', 'is he asleep', 'is he online', 'is he up', 'ele ta acordado', 'ele esta acordado', 'ele ta dormindo', 'ele esta dormindo', 'ele ta online']);
      return { say: \`\${awake ? T('I can’t see him. ', 'Eu não tenho como ver. ') : ''}\${hisTime(lang)}\`, rows: [CONTACT, LINKEDIN] };
    }

    // ── Which is the longest, the quickest, the biggest
    const longest = X(['took the longest', 'take the longest', 'longest project', 'longest case', 'longest', 'took longest', 'most time', 'mais demorado', 'mais longo', 'demorou mais', 'levou mais tempo']), fastest = X(['fastest', 'quickest', 'shortest', 'least time', 'mais rapido', 'mais curto', 'levou menos tempo']);
    if ((longest || fastest) && free && q.terms.every((t) => ['fastest', 'quickest', 'shortest', 'longest', 'long', 'took', 'take', 'time', 'built', 'made', 'make', 'build', 'done', 'finish', 'demorou', 'levou', 'tempo', 'rapido', 'curto', 'longo', 'demorado', 'feito'].includes(t))) {
      const unit: Record<string, number> = { y: 365, m: 30, w: 7, d: 1 };
      const dur = CASES.flatMap((id) => impactOf(id).map((x) => { const m = \`\${x.n} \${x.k}\`.match(/^(\\d+(?:\\.\\d+)?) (years?|months?|weeks?|days?)\\b/); return m ? { id, days: Number(m[1]) * unit[m[2][0]], fig: \`\${x.n} \${x.k}\` } : null; }).filter((x): x is { id: CaseId; days: number; fig: string } => !!x)).sort((a, b) => (longest ? b.days - a.days : a.days - b.days));
      if (dur.length) { const [a, b] = dur; focus({ k: 'case', id: a.id }); return { say: T(\`By what the site counts: \${cases[a.id].name}, \${a.fig}.\${b ? \` Then \${cases[b.id].name}: \${b.fig}.\` : ''}\`, \`Pelo que o site conta: \${cases[a.id].name}, \${a.fig}.\${b ? \` Depois, \${cases[b.id].name}: \${b.fig}.\` : ''}\`), rows: dur.slice(0, 4).map((x) => caseRow(x.id, p)) }; }
    }
    if (free && !kinds.length && !held && X(['biggest', 'largest', 'hardest', 'most complex', 'most difficult', 'most famous', 'most successful', 'most challenging', 'best known', 'most ambitious', 'crown jewel', 'masterpiece', 'magnum opus', 'greatest', 'maior', 'mais dificil', 'mais complexo', 'mais famoso', 'mais conhecido', 'mais ambicioso', 'obra prima'])) {
      return { say: T(\`The site doesn’t rank its work. He put these first: \${and(picks.map((x) => cases[x].name))}.\`, \`O site não faz ranking do trabalho. Ele pôs estes primeiro: \${and(picks.map((x) => cases[x].name), 'e')}.\`), rows: listed(keys.map((x) => caseRow(x, p)), 'to start with') };
    }

    // ── Something odd, asked for
    if (free && !kinds.length && X(['weird', 'weirdest', 'strange', 'strangest', 'odd', 'oddest', 'crazy', 'craziest', 'wild', 'wildest', 'unusual', 'bizarre', 'quirky', 'unexpected', 'estranho', 'estranha', 'esquisito', 'esquisita', 'bizarro', 'maluco', 'maluca', 'doido', 'inusitado', 'inusitada', 'diferentao'])) {
      const pool = ['iphone-brutal', 'a77', 'bm1', 'ferrari-nintendo', 'copilot-veja', 'isekai', 'powerwatch', 'kaminari', 'copilot-fellow'].filter((id) => experiments.find((e) => e.id === id)?.about), fresh = pool.filter((id) => !st.told.has(\`w\${id}\`)), id = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
      if (id) { st.told.add(\`w\${id}\`); const x = studyOf(\`s/\${id}\`)!; focus({ k: 'study', key: \`s/\${id}\` }); return { say: \`\${x.title}: \${end(x.text ?? '')}\`, rows: [studyRow(\`s/\${id}\`), ask(T('Something stranger', 'Algo mais estranho'))] }; }
    }

    // ── Things of the page, asked for by what they are called
    if (free && !aboutHim && !(pron && st.focus)) {
      if (X(['red dot', 'the dot', 'red circle', 'red button', 'ponto vermelho', 'bolinha vermelha', 'bolinha', 'botao vermelho'])) return { say: T('The red button at the top right is Backend. Press it and the picture of the site goes out, over the hardware that makes it.', 'O botão vermelho em cima à direita é o Backend. Aperta e a imagem do site se apaga, sobre o hardware que faz ela.'), rows: [BACK_ROW] };
      if (X(['the island', 'island', 'nav bar', 'navbar', 'navigation', 'the menu', 'menu', 'a ilha', 'ilha', 'barra de navegacao', 'o menu']) && q.terms.length <= 3) return { say: T('The island is the bar in the middle of the top: Home, Work, Articles, About and this search.', 'A ilha é a barra no meio do topo: Home, Work, Articles, About e esta busca.'), rows: [{ t: 'Work', d: 'The cases and the studies', act: { k: 'work' } }, ARTICLES, CONTACT] };
      if (X(['reset system', 'reset button', 'reset', 'resetar'])) return { say: T('Reset system shows beside Backend only after you have broken something at the back. It puts everything back as it was.', 'O Reset system aparece ao lado do Backend só depois que você quebra alguma coisa no verso. Ele põe tudo de volta como estava.'), rows: [BACK_ROW] };
      if (X(['the reel', 'reel', 'o reel', 'that film', 'the film on the home', 'the video on the home', 'o filme da home', 'o video da home']) && q.terms.length <= 2) return { say: T('The reel is the film at the fold of the home: hard cuts from the cases, each named as it plays.', 'O reel é o filme na dobra da home: cortes secos dos cases, cada um com o nome enquanto passa.'), rows: [ask(T('Three cases to start with', 'Três cases para começar'))] };
      if (X(['practice', 'the practice']) && q.terms.length <= 1) return { say: T('Practice is on his résumé, under Skills: six disciplines, each with what he has done in it.', 'Practice está no currículo dele, em Skills: seis disciplinas, cada uma com o que ele fez nela.'), rows: [RESUME_PAGE, RESUME, ...KINDS.slice(0, 3).map((k) => ask(k.label))] };
      if (X(['dark mode', 'light mode', 'dark theme', 'night mode', 'modo escuro', 'tema escuro', 'modo claro', 'modo noturno'])) return { say: T('No dark mode. The site has three inks: paper, ink and red.', 'Não tem modo escuro. O site tem três tintas: papel, preto e vermelho.'), rows: [BACK_ROW] };
      if (X(['what colors', 'what colours', 'which colors', 'which colours', 'color palette', 'colour palette', 'palette', 'hex codes', 'colors of this site', 'colours of this site', 'que cores', 'quais cores', 'paleta', 'paleta de cores', 'cores do site']) && !kinds.length) return { say: T('The site itself has three inks: paper #f3f2ee, ink #0d0d0c and red #e0281a. No grey, no gradient, one weight of type. The pictures bring their own colours.', 'O site em si tem três tintas: papel #f3f2ee, preto #0d0d0c e vermelho #e0281a. Sem cinza, sem degradê, um peso só de letra. As imagens trazem as cores delas.'), rows: [ask('Show me identity work')] };
      if (X(['what font', 'which font', 'what typeface', 'which typeface', 'font is this', 'typeface is this', 'font name', 'what fonts', 'which fonts', 'que fonte', 'qual fonte', 'qual a fonte', 'qual e a fonte', 'que tipografia', 'qual tipografia', 'qual a tipografia', 'fonte e essa', 'nome da fonte', 'que letra e essa'])) return { say: T('This site is set in two faces, Geist and Geist Mono, in one weight.', 'Este site é composto em duas famílias, Geist e Geist Mono, em um peso só.'), rows: [{ t: 'Type', d: 'His type work', act: { k: 'ask', q: 'Show me type work' } }] };
      if (!(held && asks('status')) && X(['open source', 'opensource', 'source code', 'copy this site', 'steal this site', 'clone this site', 'fork this', 'the repo', 'repository', 'a template', 'template', 'theme', 'wordpress', 'webflow', 'framer', 'squarespace', 'wix', 'codigo aberto', 'copiar esse site', 'copiar este site', 'copiar o site', 'repositorio', 'e um template', 'usa template', 'download the code', 'view source'])) return { say: T('The code isn’t public, and it isn’t a template: TypeScript, with no framework. Some of it is printed on the screens at the back of the site.', 'O código não é público, e não é template: TypeScript, sem framework. Uma parte dele aparece nas telas do verso do site.'), rows: [BACK_ROW] };
      if (X(['shortcut', 'shortcuts', 'keyboard', 'hotkeys', 'hotkey', 'keys', 'atalho', 'atalhos', 'teclado', 'teclas'])) return { say: T('Press / to ask from anywhere, v to turn the site over, Esc to come back, and ↑ on this line for your last question.', 'Aperta / para perguntar de qualquer lugar, v para virar o site, Esc para voltar, e ↑ nesta linha para a sua última pergunta.'), rows: [BACK_ROW] };
      if (X(['how long did it take', 'how long did this take', 'how long to build', 'how long to make', 'quanto tempo levou', 'quanto tempo demorou']) && X(['site', 'this', 'website', 'isso', 'portfolio'])) return { say: \`\${T('The site doesn’t say how long it took. It says how it is made:', 'O site não diz quanto tempo levou. Diz como é feito:')} \${BUILT[lang]}\`, rows: [BACK_ROW] };
    }
    if (free && X(['japanese', 'japones', 'japonesa', 'japoneses', 'japonesas', 'japan', 'japao', 'kanji', 'nihongo', 'em japones'])) {
      const d = SENTS.some((x) => x.s.includes('土鉄')), a = SENTS.some((x) => /ASA means morning/.test(x.s));
      const gl = [d ? T('Dotetsu, 土鉄, earth and iron', 'Dotetsu, 土鉄, terra e ferro') : '', a ? T('ASA, 朝, morning', 'ASA, 朝, manhã') : ''].filter(Boolean);
      return { say: T(\`Why the names are Japanese, the site leaves unsaid. \${cap(count(gl.length, 'name'))} it glosses: \${gl.join('; ')}. KUROKO, KODŌ, Kizami, Yurumi and Awase it leaves as names.\`, \`Por que os nomes são japoneses, o site não conta. \${gl.length === 1 ? 'Um' : 'Dois'} ele explica: \${gl.join('; ')}. KUROKO, KODŌ, Kizami, Yurumi e Awase ficam só como nomes.\`), rows: [caseRow('dotetsu', p), partRow('dotetsu', 'asa'), caseRow('kuroko', p)] };
    }
    return null;
  }

  /** Rows of the site that touch a subject the talk turns back from, and the few it always needs. */
  function hooks(tag: string): Row[] {
    const part = (id: CaseId, sec: string) => (cases[id] && partOf(id, sec) ? [partRow(id, sec)] : []), cs = (id: CaseId) => (cases[id] ? [caseRow(id, p)] : []), sd = (key: string) => (studyOf(key) ? [studyRow(key)] : []);
    switch (tag) {
      case 'who': return lang === 'pt' ? PERSONAS.map((x, i) => ({ ...x, t: ['Estou contratando', 'Eu dirijo arte', 'Só olhando'][i] ?? x.t })) : PERSONAS;
      case 'reach': return [LINKEDIN, CONTACT];
      case 'social': return social();
      case 'back': case 'weather': return [BACK_ROW];
      case 'show': { const keys = (story.selected.keys as CaseId[]).filter((x) => cases[x]); return cs(keys[Math.floor(Math.random() * keys.length)]); }
      case 'play': return [...flowRows(0).slice(0, 1), ask(lang === 'pt' ? 'Me surpreenda' : 'Surprise me')];
      case 'music': return [...flowRows(0).slice(0, 1), ...cs('tools/3tonic')];
      case 'career': return [ARTICLES, CONTACT, EXPERIENCE];
      case 'first': return cs('dos');
      case 'books': return part('dos', 'posters');
      case 'food': return [...part('dotetsu', 'asa'), ...sd('p/peppino')];
      case 'sports': return [...sd('s/waldi'), ...sd('s/kaminari'), ...sd('s/senna-will')];
      case 'finance': return cs('uber/money');
      case 'code': return [...cs('tools/gryd8'), ...cs('kuroko')];
      case 'science': return cs('tools/kodo7');
      case 'geo': return part('uber/money', 'light');
      case 'history': return (STUDY_GROUPS['g/braun'] ?? []).flatMap(sd);
      case 'screen': return [...cs('tools/kodo7'), ...cs('a79')];
      case 'love': return flowRows(2).slice(0, 1);
      case 'stars': return part('tools/kodo7', 'space');
      case 'write': return [ARTICLES];
      case 'draw': return cs('uber/rebrand');
      case 'animals': return sd('s/waldi');
      case 'travel': return flowRows(1).slice(0, 1);
      case 'books': return [...part('dos', 'posters'), ...cs('dos'), ...cs('uber/77things')];
      case 'game': return [BACK_ROW, ...sd('s/isekai'), ...sd('s/ferrari-nintendo')];
      case 'style': return cs('uber/rebrand');
      case 'teach': return [...cs('tools/gryd8'), ARTICLES, CONTACT];
      case 'review': return [CONTACT, LINKEDIN];
      case 'designers': case 'famous': return [...sd('s/radio'), ...part('tools/kodo7', 'posters'), ...part('uber/money', 'light')];
      case 'fonts': return [...part('uber/rebrand', 'move'), ...part('uber/beacon', 'pxl')];
      case 'work': return articles.list.filter((a) => /quiet-skill|vague-leadership/.test(a.id)).map(artRow);
      case 'cosmic': return [...part('tools/kodo7', 'space'), ...sd('s/kaminari')];
      case 'tech': case 'diy': case 'control': return tag === 'control' ? [...flowRows(0).slice(0, 1), BACK_ROW] : [BACK_ROW];
      case 'translate': return [...cs('dotetsu'), ...part('dotetsu', 'asa')];
      case 'force': return sd('s/bm1');
      case 'food2': return [...sd('p/peppino')];
      default: return [];
    }
  }
}

/** How long he has worked, as Experience says it: the degree from 2005, with its internships. */
function yearsSaid(lang: Lang): string {
  const f = story.facts.find((x) => /year/i.test(x.k)), n = f?.n ?? String(NOW - 2005);
  return lang === 'pt' ? \`\${n} anos de design: ele começou em 2005, na faculdade de design gráfico da PUC Goiás, com estágios numa agência de publicidade e num jornal.\` : \`\${n} years in design: he began in 2005, studying graphic design at PUC Goiás, with internships at an advertising agency and a newspaper.\`;
}
/** The hour where he is based (Seattle, WA: Pacific time), said. */
function hisTime(lang: Lang): string {
  const d = new Date(), hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  const day = new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : 'en-US', { timeZone: 'America/Los_Angeles', weekday: 'long' }).format(d);
  return lang === 'pt' ? \`São \${hm} de \${day} em \${story.place}, onde ele fica.\` : \`It’s \${hm} on \${day} in \${story.place}, where he’s based.\`;
}
// ── As a question is typed: what of the site its words begin to name ─────────
interface Cand { names: string[]; row: (p?: Persona) => Row; rank: number }
let CANDS: Cand[] | null = null;
function cands(): Cand[] {
  if (CANDS) return CANDS;
  const out: Cand[] = [], bare = (x: string) => fold(x).replace(/^(the|a|an|o|os|as) /, '');
  for (const id of CASES) out.push({ names: [cases[id].name, ...(ALIAS[id] ?? [])].map(bare), row: (p) => caseRow(id, p), rank: 0 });
  for (const pl of PLACES) if (pl.id !== 'start') out.push({ names: [pl.name, ...pl.alias].map(bare), row: () => placeRow(pl), rank: 1 });
  const pages: Array<[string[], Row]> = [[['work', 'studies', 'projects', 'trabalhos', 'estudos'], { t: 'Work', d: 'The cases and the studies', act: { k: 'work' } }], [['articles', 'writing', 'artigos', 'textos'], ARTICLES], [['contact', 'contato', 'email', 'mentoring', 'talks'], CONTACT],
    [['cv', 'resume', 'curriculo', 'curriculum', 'pdf', 'download'], RESUME], [['experience', 'career', 'experiencia', 'carreira'], EXPERIENCE], [['about', 'sobre', 'bio'], { t: 'About', d: 'Who, in a paragraph', act: { k: 'stop', id: 'about' } }], [['backend', 'back end', 'verso', 'hardware'], BACK_ROW]];
  for (const [names, row] of pages) out.push({ names, row: () => row, rank: 1 });
  APPS.forEach((a, g) => { if (!CASES.some((id) => fold(cases[id].name) === fold(a.name))) out.push({ names: [a.name, ...a.alias].map(bare), row: () => ({ t: a.name, d: \`\${cap(a.kind)} · KUROKO 01\`, act: { k: 'flow', g, j: 0 } }), rank: 2 }); });
  for (const id of CASES) for (const x of partsOf(id)) out.push({ names: [bare(x.title)], row: () => partRow(id, x.id), rank: 3 });
  for (const e of experiments) out.push({ names: [bare(e.title)], row: () => studyRow(\`s/\${e.id}\`), rank: 4 });
  for (const x of work.pieces) out.push({ names: [bare(x.title ?? x.media.caption)], row: () => studyRow(\`p/\${x.key}\`), rank: 4 });
  for (const a of articles.list) out.push({ names: [bare(a.title)], row: () => artRow(a), rank: 5 });
  for (const x of PEOPLE) out.push({ names: [x.f], row: () => ask(STUDIOS.has(x.f) ? x.name : \`Who is \${x.name}?\`, 'Named in the credits'), rank: 6 });
  for (const k of KINDS) out.push({ names: [bare(k.label), ...k.ask.filter((w) => w.length > 3)], row: () => ask(k.label, 'A kind of work'), rank: 6 });
  for (const t of TOOLS) out.push({ names: t.alias, row: () => ask(t.name, 'A tool the cases name'), rank: 7 });
  for (const x of [...new Set([...Object.values(SUGGEST).flat(), 'Who is he?', 'Where is he from?', 'What tools does he use?', 'Who has he worked with?', 'What time is it for him?', 'Tell me a joke', 'Quiz me', 'What can you do?'])]) out.push({ names: [fold(x)], row: () => ask(x), rank: 8 });
  return (CANDS = out);
}
/** As a question is typed: the things of the site its words begin to name, each a row that goes there. */
export function hint(raw: string, st: AskState, max = 5): Row[] {
  const ws = words(raw);
  if (!ws.length || ws.join('').length < 2) return [];
  const score = (typed: string, name: string): number => (name === typed ? 5 : name.startsWith(typed) ? 4 : name.split(' ').some((w) => w.startsWith(typed)) ? 3 : typed.length >= 4 && name.includes(typed) ? 2 : 0);
  const found = new Map<Cand, number>();
  // (its own name counts a little more than another name it goes by: "ub" is Uber Money before it is 77 Things)
  const tryOn = (typed: string, least: number, less: number) => { if (typed.length < 2) return; for (const c of cands()) { let s = 0; c.names.forEach((n, i) => { s = Math.max(s, score(typed, n) - (i ? 0.25 : 0)); }); if (s >= least - 0.25 && s - less > (found.get(c) ?? 0)) found.set(c, s - less); } };
  // the whole of it, then its last two words, then its last word (never a word that carries no subject: "the", "what")
  tryOn(ws.join(' '), 2, 0);
  const last = ws[ws.length - 1];
  if (ws.length > 2) tryOn(ws.slice(-2).join(' '), 3, 0.5);
  if (ws.length > 1 && !STOP.has(last)) tryOn(last, 3, 1);
  // a word one letter off, where nothing begins with it
  if (!found.size && last.length > 4 && !STOP.has(last)) for (const c of cands()) if (c.rank <= 4 && c.names.some((n) => n.split(' ').some((w) => near(last, w)))) found.set(c, 1);
  const rows: Row[] = [];
  for (const [c] of [...found].sort((a, b) => b[1] - a[1] || a[0].rank - b[0].rank || a[0].names[0].length - b[0].names[0].length)) { const r = c.row(st.persona); if (!rows.some((x) => x.t === r.t)) rows.push(r); if (rows.length >= max) break; }
  return rows;
}

/** Everything the site prints, folded, as one run of words: asked whether a word is anywhere in it. */
let ALL = '';
const allText = () => (ALL ||= \` \${SENTS.map((x) => fold(x.s)).join(' ')} \${CASES.map((id) => fold(\`\${cases[id].name} \${cases[id].sections.map((x) => x.title).join(' ')}\`)).join(' ')} \${fold(story.lead)} \${experiments.map((e) => fold(e.title)).join(' ')} \`);
/** Go to the thing in hand. */
function go(f: Focus, st: AskState): Reply {
  const pt = st.lang === 'pt', open = pt ? 'Abrindo' : 'Opening';
  if (f.k === 'case') return { say: \`\${open} \${cases[f.id].name}.\`, go: { k: 'case', id: f.id } };
  if (f.k === 'part') return { say: \`\${open} \${cases[f.id].name}, “\${partOf(f.id, f.sec)!.title}”.\`, go: { k: 'case', id: f.id, sec: f.sec } };
  if (f.k === 'app') return { say: \`\${pt ? 'Tocando' : 'Playing'} \${APPS[f.g].name}.\`, go: { k: 'flow', g: f.g, j: 0 }, rows: flowRows(f.g).slice(0, 6) };
  if (f.k === 'study') return { say: \`\${studyOf(f.key)!.title}, on Work.\`, go: { k: 'study', key: f.key } };
  const ws = piecesAt(PLACES[f.i]);
  return { say: \`\${PLACES[f.i].name}, in Experience.\${ws.length ? \` On Work: \${and(ws.map((x) => x.t))}.\` : ''}\`, go: { k: 'stop', id: 'experience' }, rows: ws.length ? ws : undefined };
}
/** A part of a case the question names by its own words ('deck laws', 'o filme do rebrand'). */
const EN: Record<string, string> = { pesquisa: 'research', marca: 'brand', identidade: 'identity', tipografia: 'type', filme: 'film', caixa: 'box', cartao: 'card', livro: 'book', lancamento: 'launch', nome: 'name', luz: 'light', fluxo: 'flow', prototipo: 'prototype', cor: 'colour', cores: 'colour', capa: 'cover', capas: 'cover', cartaze: 'poster', cartazes: 'poster', modelo: 'model', superficie: 'surface', resultado: 'result', processo: 'process' };
/** The one part of a case that a single word of the question names, and no other part of it does. */
function sectionOne(id: CaseId, q: Q): Section | undefined {
  const ps = partsOf(id);
  if (!ps.length || q.terms.length !== 1 || q.terms[0].length < 5) return undefined;
  const hits = ps.filter((x) => words(x.title).map(stem).includes(q.terms[0]));
  return hits.length === 1 ? hits[0] : undefined;
}
function sectionNamed(id: CaseId, q: Q): Section | undefined {
  const ps = partsOf(id); if (!ps.length) return undefined;
  const own = words(cases[id].name).map(stem);
  const titled = (ws: string[]) => ps.find((s) => { const tw = words(s.title).map(stem).filter((t) => !STOP.has(t) && !own.includes(t)); return tw.length > 0 && tw.every((t) => ws.some((x) => near(x, t))); });
  return titled(q.terms) ?? titled(q.terms.map((t) => EN[t]).filter((x): x is string => !!x));
}
/** A case told "from" a year runs to the end of its place, or on, when it carries a part about now. */
const open = (id: CaseId, y: number) => { const pl = PLACES.find((x) => x.cases.includes(id)); return !pl || pl.now || y <= pl.to || cases[id].sections.some((s) => s.id === 'now'); };
/** The cases a question keeps: of these kinds, at that place, in those years, naming that tool. */
function filtered(q: Q, kinds: typeof KINDS, placeI: number | undefined, years: number[], tool: number | undefined): CaseId[] {
  let set = [...CASES];
  if (kinds.length) {
    const byKind = new Set(CASES.filter((id) => kinds.some((k) => KIND_OF[id].has(k.k))));
    // where the kinds name no case outright, the cases whose words say them most
    if (!byKind.size) for (const [x] of sentences(kinds.flatMap((k) => k.finds.flatMap((w) => words(w).map(stem))).map((t): [string, number] => [t, 1])).slice(0, 12)) if (x.id) byKind.add(x.id);
    set = set.filter((id) => byKind.has(id));
  }
  if (placeI !== undefined) { const pl = PLACES[placeI]; set = set.filter((id) => pl.cases.includes(id) || fold(orgOf(id)) === fold(pl.name)); }
  if (years.length) {
    const since = any(q, ['since', 'after', 'desde', 'depois de', 'a partir de', 'onwards']), before = any(q, ['before', 'until', 'antes de', 'ate']);
    set = set.filter((id) => { const y = yearOf(id); if (!y) return false; return years.length === 2 ? y >= Math.min(...years) && y <= Math.max(...years) : since ? y >= years[0] : before ? y < years[0] : y === years[0] || (y <= years[0] && /^from/i.test(yearsOf(id)) && open(id, years[0])); });
  }
  if (tool !== undefined) { const has = new Set(TOOL_IN[tool].map((x) => x.id)); set = set.filter((id) => has.has(id)); }
  if (any(q, ['personal', 'his own', 'pessoal', 'pessoais', 'autoral', 'side'])) set = set.filter(personal);
  if (any(q, ['client', 'clients', 'cliente', 'clientes', 'company work', 'corporate'])) set = set.filter((id) => !personal(id));
  return set;
}
const describeFilter = (kinds: typeof KINDS, placeI: number | undefined, years: number[], tool: number | undefined): string => {
  const bits: string[] = [];
  if (kinds.length) bits.push(\`of \${and(kinds.map((k) => low(k.label)), 'or')}\`);
  if (placeI !== undefined) bits.push(\`at \${PLACES[placeI].name}\`);
  if (years.length === 2) bits.push(\`from \${Math.min(...years)} to \${Math.max(...years)}\`); else if (years.length) bits.push(\`in \${years[0]}\`);
  if (tool !== undefined) bits.push(\`made with \${TOOLS[tool].name}\`);
  return bits.join(' ');
};
const sum = (s: string): number | null => {
  // A sum and nothing else: digits, + - * / x and brackets, read by hand (no eval).
  const src = s.replace(/x/g, '*').replace(/\\s+/g, '');
  if (!/^[\\d.+\\-*/()]+$/.test(src) || !/\\d[+\\-*/]/.test(src) || src.length > 40) return null;
  let i = 0;
  const num = (): number => { if (src[i] === '(') { i++; const v = expr(); i++; return v; } if (src[i] === '-') { i++; return -num(); } const m = src.slice(i).match(/^\\d+(\\.\\d+)?/); if (!m) throw 0; i += m[0].length; return Number(m[0]); };
  const term = (): number => { let v = num(); while (src[i] === '*' || src[i] === '/') { const o = src[i++], r = num(); v = o === '*' ? v * r : v / r; } return v; };
  const expr = (): number => { let v = term(); while (src[i] === '+' || src[i] === '-') { const o = src[i++], r = term(); v = o === '+' ? v + r : v - r; } return v; };
  try { const v = expr(); return i === src.length && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : null; } catch { return null; }
};

/** Who is asking, said: what is offered changes with it. */
function persona(to: Persona, st: AskState): Reply {
  st.persona = to;
  const pt = st.lang === 'pt';
  const say = to === 'recruiter' ? (pt ? \`\${story.role}, em \${story.place}; vinte anos de design, desde 2005. Pergunta sobre cargos, empresas, escopo, ou como falar com ele.\` : \`\${story.role}, in \${story.place}; twenty years of design, from 2005. Ask about roles, companies, scope, or how to reach him.\`)
    : to === 'director' ? (pt ? 'Então você vai querer ver o trabalho: identidade, tipografia, motion, produto, 3D. Pede qualquer um, ou abre um case.' : 'Then you’ll want the work itself: identity, type, motion, product, 3D. Ask for any of it, or open a case.')
    : pt ? 'Fica à vontade. Pergunta qualquer coisa, ou deixa eu escolher.' : 'Look around. Ask for anything, or let me pick.';
  return { say, persona: to, rows: (pt ? SUGGEST_PT : SUGGEST)[to].map((x) => ask(x)) };
}
export const pickPersona = persona;

// ── The site as the mind reads it (askmind.ts): the cases and the places as rows of facts, the names a question
//    holds, and the engine itself, to ask a part of a longer question. Built once, when a line is first used.
let WORLD: World | null = null;
function world(): World {
  if (WORLD) return WORLD;
  const kindAsk = KINDS.map((k) => ({ k: k.k, label: k.label, pt: k.pt, ask: k.ask, not: k.not ?? [] }));
  return (WORLD = {
    now: Math.max(NOW, new Date().getFullYear()),
    cases: CASES.map((id) => ({
      id, name: cases[id].name, org: orgOf(id), year: yearOf(id), personal: personal(id), kinds: [...KIND_OF[id]], scope: scopeOf(id), role: roleOf(id), blurb: end(blurbOf(id)),
      parts: partsOf(id).map((x) => ({ id: x.id, title: x.title })), tools: toolsOf(id).map((x) => x.t.name), people: PEOPLE.filter((x) => x.at.some((s) => s.id === id && s.field === 'credits')).map((x) => x.name),
      credits: teamOf(id), wrong: SENTS.some((x) => x.id === id && x.field !== 'credits' && (FAILED.test(x.s) || FELL.test(x.s))), impact: impactOf(id).map((x) => \`\${x.n} \${x.k}\`), context: overview(id, 'context'), outcome: overview(id, 'outcome'), place: PLACES.findIndex((x) => x.cases.includes(id) || fold(orgOf(id)) === fold(x.name)), status: metaOf(id, 'Status'),
    })),
    places: PLACES.map((x, i) => ({ i, id: x.id, name: x.name, role: x.role, from: x.from, to: x.now ? Math.max(NOW, new Date().getFullYear()) : x.to, now: !!x.now, cases: [...x.cases], de: dePt(x), em: dePt(x).replace(/^d/, 'n'), school: x.id === 'start', text: x.text, pieces: piecesAt(x).map((r) => r.t) })),
    kinds: kindAsk,
    studies: experiments.length + work.pieces.length,
    articles: articles.list.length,
    words,
    // (\`loose\`: a tool found by a word one letter off its name, "reach" for React: a name, but never a filter)
    names: (raw) => { const q = read(raw); return link(q).map((h) => ({ k: h.k, v: h.v, at: h.at, span: h.span, name: hitName(h), loose: h.k === 'tool' && !TOOLS[h.v as number].alias.includes(q.ws.slice(h.at, h.at + h.span).join(' ')) })); },
    lead: split(clean(story.lead)),
    kindsAt: (ws, taken) => {
      const out: Array<{ k: string; at: number; span: number }> = [];
      for (const k of kindAsk) for (const x of k.ask) {
        const xs = x.split(' ');
        for (let i = 0; i + xs.length <= ws.length; i++) {
          if (xs.some((_, j) => taken[i + j])) continue;
          if (!xs.every((w, j) => ws[i + j] === w || (w.length > 3 && stem(ws[i + j]) === stem(w)))) continue;
          if (k.not.some((n) => \` \${ws.slice(i, i + 3).join(' ')} \`.includes(\` \${n} \`))) continue;
          if (!out.some((o) => o.k === k.k)) out.push({ k: k.k, at: i, span: xs.length });
        }
      }
      return out.sort((a, b) => a.at - b.at);
    },
    caseRow: (id, st) => caseRow(id as CaseId, st.persona),
    placeRow: (i) => placeRow(PLACES[i]),
    ask: (q, d) => ask(q, d),
    experience: EXPERIENCE,
    run: (raw, st) => turn(raw, st).r,
    focus: (st, f) => { st.focus = f; st.last = { ...(st.last ?? {}), id: f.k === 'case' || f.k === 'part' ? f.id : f.k === 'app' ? 'kuroko' : undefined }; },
    lang: (raw, st) => langFor(raw, read(raw), st),
    tenure: (i, lang) => tenure(i, lang),
    pt: {
      quotes: [...new Set(CASES.flatMap((id) => [end(blurbOf(id)), overview(id, 'context') ?? '', overview(id, 'outcome') ?? '', ...split(cases[id].description)]).filter((x) => x.length >= 24))].sort((a, b) => b.length - a.length),
      kinds: KINDS.map((k): [string, string] => [low(k.label), k.pt]),
      places: PLACES.map((x) => ({ name: x.name, em: dePt(x).replace(/^d/, 'n'), de: dePt(x) })),
    },
    design: Number(story.facts.find((x) => /year/i.test(x.k))?.n ?? NOW - 2005),
    tie: (a, b) => {
      // a sentence of one case that names the other and says which came first ("four days before KUROKO’s first prompt")
      // (its name without a number that ends it: "KUROKO 01" is "kuroko"; "77 Things" stays whole)
      const called = (id: CaseId) => fold(cases[id].name).replace(/( \\d+)+$/, '');
      const says = (x: CaseId, y: CaseId) => SENTS.find((s) => s.id === x && s.field !== 'credits' && \` \${fold(s.s)} \`.includes(\` \${called(y)}\`) && /\\b(before|after|first|next|later|earlier|days|weeks|months)\\b/i.test(s.s));
      const s = says(a as CaseId, b as CaseId) ?? says(b as CaseId, a as CaseId);
      return s ? { s: s.s, label: s.label, act: s.act } : null;
    },
    studyTitle: (key) => studyOf(key)?.title ?? '',
    appName: (g) => APPS[g]?.name ?? '',
    partTitle: (id, sec) => partOf(id as CaseId, sec)?.title ?? '',
  });
}
`;export{e as default};