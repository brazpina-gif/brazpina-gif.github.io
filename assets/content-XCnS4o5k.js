var e=`// ─────────────────────────────────────────────────────────────────────────────
// Content. Everything the reader sees as words or media lives here.
// Facts and first-person copy come from brazdepina.com (the Readymag export in
// Portfolio26/Experiments): the timeline, the roles, the names of the projects.
// What describes the page itself, and every caption, is provisional English.
//
// The page has three places:
//   the story    a cover, then chapters from now back to the start
//   Work         everything: magazine pages, sites that run here, studies
//   a case       a legend that stays, and a gallery that scrolls
//
// A case is a list of sections. A section may carry a line, running text
// (paragraphs, set in two columns beside its title), figures, and a live tool.
// So a case can be as short as three pictures or as long as an article:
//
//   { id: 'process', title: 'From model to render', line: 'One sentence under the title.',
//     text: ['First paragraph.', 'Second paragraph.'],
//     media: [{ kind: 'image', src: 'media/article/01.jpg', caption: 'Wireframe' }, …] },
//
// The page decides how the figures of a section stand: it reads the proportion
// of every file and builds rows on the grid. To force one, give it
// span: [columns, rows]. Media files are written by scripts/import-media.mjs;
// edit its manifest to swap one.
// ─────────────────────────────────────────────────────────────────────────────

import { leonida } from './leonida.ts';

export type CaseId = string; // a company told as one body of work ('brbauen'), or one project of a company ('uber/77things')
export type MediaKind = 'image' | 'video' | 'words' | 'diagram' | 'quote' | 'run'; // words: a few lines rebuilt in the page's own type, in place of a slide; diagram: a drawing that works (diagram.ts); quote: a sentence set large, between red marks; run: pictures in a row that runs sideways while the sheet scrolls
export type Device = 'desk' | 'tab' | 'phone' | 'laptop' | 'display';
/** A ruler beside a screen, for what moves it. A page: its height and the screen's, in CSS pixels, where its
    scenes start, and the scroll the film follows as [seconds, from, to], each step eased. A recorded flow: its
    length in seconds and where its steps start. Measured, never drawn by eye. */
export interface Rule { total: number; unit: 'px' | 's'; marks: Array<[number, string]>; view?: number; path?: Array<[number, number, number]> }

/** A flow of a product on a stage (uistage.ts): its name, its film (or stills of the product, in turn), the device
    it ran on and its screen in CSS pixels, and its steps as a rule. */
export interface Way { name: string; src: string; poster?: string; stills?: string[]; device: Device; screen: [number, number]; rule: Rule }
/** A stage: the flows it shows, grouped (a product each, or one group with no name); what its count opens on
    (\`lead\`), or the whole of it (\`count\`); \`clock\` where its flows are one film at several sizes, and keep the time;
    \`max\` the tallest its device may stand, where its pictures have only so many pixels; \`apps\`, where its groups are
    products, how each is known: the way from one to another stands over the stage. */
export interface Stage { groups: Array<[string, Way[]]>; lead?: string; count?: string; clock?: boolean; max?: number; apps?: App[] }
/** A product of a stage of several, in the order of its groups: its own icon, and what it is for in a word. */
export interface App { icon: string; kind: string }

export interface Media {
  kind: MediaKind;
  src: string;
  poster?: string;
  caption: string; // the figure number is added by the page
  position?: string; // object-position, when the crop should favour a region
  note?: string; // a line for the back of the figure: process, context, credit
  span?: [number, number]; // columns and rows, when the figure must stand a certain way
  start?: number; // a film starts playing here, in seconds, when its opening is not the best of it
  lines?: Array<[string, string]>; // for words: each line large, and what it means, small
  a?: number; // for words: the proportion of the panel; for a diagram, its proportion on a phone
  device?: Device; // a film shown in a drawn device: the device holds still, only its screen moves
  screen?: [number, number]; // that screen, in CSS pixels
  rule?: Rule; // and the ruler beside it
  diagram?: string; // for a diagram: which record it replays (diagram.ts)
  whole?: boolean; // a recording of a screen: every pixel shown, never moved by the drift
  edge?: boolean; // a sheet whose pale ground would melt into the paper: a hairline round it, as a print has an edge
  tag?: string; // what the caption's right-hand label says instead of Image or Film
  three?: boolean; // hangs with the two pictures after it, three in a row, their feet on one line
  beside?: boolean; // stands in the row of the picture before it, at its height: sheets cut from one slide, and what they were set beside
  frames?: Array<[string, string]>; // a picture that changes in place: its sheets in turn, each a file and what the label reads for it
  turn?: number; // and its turn in the row: 0, 1, 2 change one after another; the same number, together
  from?: string; // for a quote: whose words
  arrive?: boolean; // a film on white (a mockup printed on the paper): what is in it floats up into place as it rises
  bleed?: boolean; // for the picture a case opens on: out to the window's edges, or not; unsaid, a wide one is. Said of
  //                   another picture: it leaves the body for the whole sheet and runs out to the window's edges
  items?: Media[]; // for a run: its pictures, in order
  full?: boolean; // a row to itself, never beside another picture; opening a case, out to the window's edges
  tall?: boolean; // a drawing that works (a model to turn, take apart, press): the window's whole height, so it can be used
  da?: number; // a drawing's proportion on a desk, when it has one: the body's width, at that height
  stage?: Stage; // a product in use, one screen at a time (uistage.ts)
}

export interface Section {
  id: string;
  title: string;
  partner?: { mark: string; name: string; with: string }; // a project's partner, carried to its case (Case.partner)
  line?: string;
  text?: string[];
  media: Media[];
  tool?: string; // id of a tool that runs live at the head of the section
  tile?: boolean; // the section hangs on the Work sheet under its own name
  cover?: number; // which of its media is shown there; the first, if not said
  thumb?: Media; // what stands on the Work sheet instead, when another of its pictures reads better there
  scope?: string; // what was made, a few words set apart by ' · ': the labels under its picture on the Work sheet
  blurb?: string; // a few lines on the project, written when Work printed them: kept, and printed nowhere now
  // The case template. Every project is told the same way: an overview in four parts, its
  // pictures, the story in a few paragraphs (\`text\`), and what it changed. What is not written
  // yet shows as a slot to fill (see site.slots).
  overview?: { context?: string; role?: string; approach?: string; outcome?: string };
  impact?: Array<[string, string]>; // a number, and what it measures
  credits?: string; // who it was made with
  year?: string; // when, for a project of its own
  tone?: 'ink'; // the whole page in ink, its words in paper, for pictures that ask for it
  ground?: string; // that ink, when the pictures' own black is not pure black
  chapters?: Section[]; // a project told at length: its own sections, in order
  paper?: string; // a written account at length, served beside the site (public/paper)
  shown?: boolean; // a chapter its pictures tell alone: no story is asked of it (no slot to fill)
  quote?: [string, string]; // a sentence set large, and where it was said
  lists?: Array<[string, Array<[string, string]>]>; // in the margin: a title, and its rows, a few words and what they mean
}

export interface Case {
  index: string;
  name: string;
  company?: string; // a project's company, when the case is one project of it
  group?: string; // that company's id, which the story's names still use
  tone?: 'ink';
  ground?: string;
  mark?: string; // the company's own mark, in public/media/marks
  partner?: { mark: string; name: string; with: string }; // who it was made with, by their own mark beside the company's (the case's head) and named in its facts
  where?: string; // where it was made, when the name does not say it: the first label under its picture on the Work sheet
  scope?: string; // a project's own scope; without one the Scope among its facts is what the Work sheet shows
  description: string;
  line?: string; // the one line under its picture on Work and on the home, where its first section's would not say it
  thumb?: Media; // its face on Work and the home, where it is not its first section's
  meta: Array<[string, string]>;
  link?: string;
  hero?: boolean; // the first section's first figure stands under the case's head, before the section opens: a case to be shared on its own
  gallery?: boolean; // its pictures hang across the whole sheet as Work hangs its cases: two at a time, set off, large
  sections: Section[];
}

export interface Tool {
  id: string;
  name: string;
  url: string;
  line: string;
  status: string;
  minWidth?: number; // the site insists on a desktop width; the stage renders it that wide and scales it
  // Its stage is the site's screen in its own proportion (device.ts, desk), a still of the site and a play button
  // until it runs: the still, and the screen in CSS pixels (the still's proportion; the site renders that wide in it).
  still?: string; screen?: [number, number];
}

/** People the credits name who have a place of their own: wherever a case's credits name them, the name opens it.
    (Braz, 2026-11-27, of KODŌ-7's device in 3D: "Pedro Leitin https://leit.in/") */
export const people: Record<string, string> = {
  'Pedro Leitin': 'https://leit.in/',
  // (their own sites, 2026-11-29)
  'Wolff Olins': 'https://www.wolffolins.com/',
  'Peter Markatos': 'https://www.markatos.com/',
  'Jeremy Mickel': 'https://mckltype.com/',
};
/** Names that open their own site wherever the page prints them in running words, a label or a row's head (Braz,
    2026-11-28: "toda vez que aparecer o nome brbauen, deixar lincado para o site da brbauen. brbauen.com"). */
export const places: Record<string, string> = {
  'BR/BAUEN': 'https://brbauen.com/',
};

export const site = {
  name: 'Braz De Pina',
  // Google Analytics 4's measurement id (track.ts; counted on brazdepina.com only). His property, made in his Google
  // account; handed over 2026-11-30 ("o que você precisa para ativar meu analytics?"). Empty: nothing counted or fetched.
  ga: 'G-KHPLS49JP5',
  // What stands at the top left of every sheet in place of the name (Braz, 2026-11-26: the address already says who)
  email: 'oi@brazdepina.com',
  // How the site and its words were made (Braz, 2026-11-28: "O site como o texto foram criados com o suporte de IA, mas
  // quero falar isso de uma forma legal, tipo a simbiotic work with AI directed and guided by myself"). Ask says it.
  made: 'The site and its words are a symbiotic work with AI, directed and guided by me.',
  // Whose it is, in the home's foot beside the clock (Braz, 2026-12-02, after a friend downloaded the whole site:
  // "anything we can do to avoid such a easy way to copy it?"): no lock, a notice; the grounds to have a copy taken down.
  rights: '© 2026 Braz De Pina. All rights reserved.',
  // Whether what is asked of the search is kept (asklog.ts; Braz, 2026-12-03: "como q faco para o search bar do site ir
  // aprendendo as interacoes, a busca e ir memorizando salvando… e depois treinamos respostas?", then "vamos fazer
  // entao"): the question, what kind of answer it had, without a name, an address or a cookie, so that he writes
  // answers to what it could not. It needs the site on Cloudflare (functions/api/ask.ts, a D1 base): false until the
  // move, and Ask says what is true either way (askself.ts, \`privacy\` and \`privacyKept\`).
  asklog: false,
  draft: 'Draft 0.21',
  // What leads out of the page, under About and at the contact. LinkedIn and Behance as given; Instagram as linked from brazdepina.com.
  social: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/braz-de-pina-67352923/' },
    { label: 'Behance', url: 'https://www.behance.net/brazdepina' },
    { label: 'Instagram', url: 'https://www.instagram.com/brazdepina.exp' },
  ],
  // The tag that follows the pointer and reads off what it is over. false removes it.
  probe: false,
  // The rulers in the margins, their row and column numbers, and the scroll mark. false leaves the margins paper.
  marks: false,
  // Show what the case template still needs, as slots marked TO WRITE. false hides them.
  slots: false,
  // The route: the places of the work drawn as a diagram, before Experience on the home. false leaves the rows alone.
  route: false,
  // The line under a figure that says what it shows, and the name a run gives the picture on show. false leaves the
  // pictures alone (Braz, 2026-11-27: "essas legendas de algo q o usuario ta vendo tb… tem muito textinho aqui outro
  // ali, meio pequeno que soh serve para enxer linguica e criar ruido visual"); their words stay for whoever reads
  // the page without seeing it (alt, aria-label, a figure's back, the page read as text).
  captions: false,
};

// The story sheet, as the bar names it.
export const home = {
  title: 'Story',
  line: 'From now back to the start',
  // (the key to the page at its foot went on 2026-11-28: Braz, "esse KEY, Open, Press e etc não precisa disso")
};

// The story. The home reads like a magazine: a cover, who, the selected work, then
// Experience: a row to a place, from now back to the start, each a line cut from the narrative's own words. Inside a text,
// {{id|Label}} is a name that opens something: a case, Work, a sheet ('nubank')
// or a site ('mai'). \`show\` names pictures from Work by their keys (a tile,
// 'key#n' for one more of its figures, 'l/id' for a site); \`links\` names what the
// chapter opens. Roles and years are the ones published; Microsoft AI is read
// from the Behance profile and the dates of the sites, and needs confirming.
export interface Chapter { id: string; when: string; years?: string; title: string; role: string; text: string; mark?: string; quote?: string } // years: from and to, as Experience shows them
/** A fact on the second sheet: a number, and what it counts. */
export interface Proof { n: string; k: string }
// The route: where the work was done, from the start to now, drawn as a diagram after the cover.
// A stop runs from its year to the next stop's; \`mark\` is a company's own mark, cleaned to one ink
// (public/media/marks). \`projects\` are what the stop opens: tiles, sites ('l/id'), sheets ('nubank') or pieces on
// Work ('p/key'), which it shows there.
export interface Stop { id: string; name: string; mark?: string; role: string; from: number; to: number; projects: string[]; now?: boolean }
export const story = {
  name: 'Braz De Pina',
  role: 'Principal Designer, Microsoft AI',
  // where he lives, and where he works (Braz, 2026-11-29: "By the way, I live in Seattle, work in Redmond, tá errada essa
  // info"; until then the site said he lived in Redmond)
  place: 'Seattle, WA',
  office: 'Redmond, WA',
  // The cover. One sentence in capitals first, and who. Then the reel, near the fold: the cases' own films cut one
  // after another (src/reel.json, built by scripts/reel.mjs), from one edge of the window to the other where the
  // sheet lets it. Under it, which case is on the screen, the time and the cuts on a rule.
  cover: 'Cover',
  // Braz, 2026-11-27: "headline do site é: I'm a multidisciplinary creative being, designing product, for people.
  // Currently working at Microsoft AI." His words as he wrote them. The last sentence went on 2026-11-29: "Retire o
  // Currently working at Microsoft AI. do headline do topo para ficar menor o texto" (the role under it says where).
  say: 'I’m a multidisciplinary | creative being, || designing product, | for people.', // || a line of sense, | a lesser break (main.ts, sense)
  reel: { label: 'Reel', src: 'media/reel.mp4', poster: 'media/reel.jpg' },
  // The second sheet: who, in a paragraph; beside it three facts, each a number and what it counts; under them the
  // marks of the companies (the chapters that carry one) and nothing else, each going to its row in Experience.
  intro: 'About',
  // Who he is as a recruiter needs it, in his own plain first person (Braz, 2026-11-28: "quero profissionalismo com
  // meu tom de voz"): the title and what the work is (his LinkedIn entry of 2026: "AI-driven experiences, rapid
  // prototyping workflows, and design systems within Microsoft's AI and Advertising ecosystem"), the arc from brand to
  // product he tells himself ("The first half of my journey was rooted in brand design", Designing for the Brain,
  // 2025), and what he does now (his account of 2026-11-23: prototypes "designed and built with AI").
  lead: 'I’m a Principal Designer at {{mai|Microsoft AI}}, working on AI experiences, prototypes and design systems for advertising and monetization. I started in branding, with my own studio in Brazil and then on Uber’s core brand team, and moved into product at Microsoft and Nubank. Most of what I design now, I also build.',
  facts: [
    { n: '20', k: 'Years in design' },
    { n: '100+', k: 'Brands launched at BR/BAUEN' },
    { n: '10+', k: 'Countries they reached' },
  ] as Proof[],
  marks: 'Companies',
  // Experience: the chapters as rows, where the work was done: the years, the name and the role, and what he was
  // responsible for there, as a LinkedIn entry says it and in his first person (Braz, 2026-11-28: "a minha experience
  // tá muito jornadinha, tem que ser algo mais linkedin… quero profissionalismo com meu tom de voz"; before it,
  // 2026-11-27, of rows with one count of words: "robotizada e mal escrita"). No story of the move, the language or
  // the pandemic here: scope, team, what he made. Facts only from his own accounts: his LinkedIn and Behance résumés,
  // brazdepina.com, the Medium story of 2020, Microsoft Design's profile of 2025, his account of 2026-11-23.
  experience: { label: 'Experience', line: 'Where I’ve worked, newest first.' },
  outro: 'Contact',
  // The home's end. Braz, 2026-11-29, of the four facts set large one at a time on the scroll that stood here since
  // 2026-11-28 (Uber's rebrand, the Copilot icon, forty prototypes, eleven objects; before them Practice's six cells and
  // six films): "não curti a home, a solução ali dos textos, realmente não sei o que fazer, talvez possamos adicionar um
  // parágrafo final e depois um menu stack, alinhado à esquerda tudo, Work, Articles, About, ou seja, essa parte vai
  // ser meio que continuação do headline da página". So: a last paragraph on the headline's measure, in his first
  // person and from what the site already says (About, How I work: "In twenty years I've made brand identities, a book,
  // campaigns, product interfaces, design systems, 3D objects and software"), and under it the three parts of the site
  // one under another in the headline's size, from the headline's left edge.
  // Then, the same day: "achei meio tímido esse texto final, conteúdo e diagramação na página, quero um estilo que não
  // grite mas que também não soe tão mal diagramado, ele tem que ficar na coluna que tem o I'm a Principal Designer at
  // Microsoft AI etc., mas com uma tipografia do tamanho da What would you like to know?". So the paragraph stands on
  // the lead's column at the ask line's size, and its second sentence asks instead of describing the menu under it
  // (until then: "The cases are on Work, what I write is in Articles, and the rest of my story is on About."); the ask
  // is About's own Open to: "Conversations: about design, product, or something you're making."
  close: {
    label: 'The rest of the site',
    text: 'In twenty years I’ve made brand identities, a book, campaigns, product interfaces, design systems, 3D objects and software. If you’re making something, I’d like to hear about it.',
    ways: [
      { k: 'Work', go: 'work' },
      { k: 'Articles', go: 'articles' },
      { k: 'About', go: 'contact' },
    ] as Array<{ k: string; go: 'work' | 'articles' | 'contact' }>,
  },
  // (The four facts, kept for the record: "Uber’s 2018 rebrand, with Wolff Olins." · "The Copilot icon, on its core
  // design team." · "More than forty prototypes, built with AI in ten months." · "Eleven objects Yanko Design has written
  // about." Each a fact the site prints elsewhere; the Yanko count is the eleven studies on Work with a Yanko source.)
  clock: { place: 'Seattle', zone: 'America/Los_Angeles' }, // he lives in Seattle (About; Redmond until 2026-11-29)
  aboutMe: 'More about me',
  // Selected work: a few cases as lines of capitals, each name with its picture after it, opening one after another
  // as the sheet runs, the line Work gives the case under its picture. The keys are the cases, in the order they
  // stand; \`names\` gives a case the name it goes by here where its own leaves out where it was made. \`all\` names the
  // way to all of Work at the foot of the story.
  selected: {
    // (Monetization Deck in Microsoft's place when Microsoft stopped being a case, 2026-11-27: the work he does now)
    // (five since 2026-11-28, the Monetization Deck out: Braz, "selected work, tire o monetization deck, deixar só 5")
    label: 'Selected work', line: 'Five cases.', all: 'See all work',
    // (KUROKO first, DOS one down, 2026-11-30: "kuroko pode meio q ser o projeto principal, descendo DOS em um")
    keys: ['kuroko', 'dos', 'uber/rebrand', 'dotetsu', 'uber/beacon'],
    names: { 'uber/rebrand': 'Uber Rebrand' } as Record<string, string>,
    // \`covers\`: the picture a case stands by here where it is not the one Work shows (DOS: his sofa mockup here, the
    // engine's fields on Work and in the reel; Braz, 2026-11-26)
    covers: { dos: { kind: 'video', src: 'media/dos/m/sofa.mp4', poster: 'media/dos/m/sofa.jpg', caption: 'DOS in hand: a sprint’s pages, logged', whole: true } } as Record<string, Media>,
  },
  // Ask, after Selected work (2026-12-11: "mover o campo grande de Ask about Braz and the work para logo depois de
  // Selected Work, antes de Selected Experiments… depois de passar por DOS, Dotetsu e o rebrand da Uber, já tenho
  // curiosidades concretas… com duas ou três perguntas clicáveis… e eu daria ao reel o espaço que o campo ocupa hoje").
  // From 2026-11-22 it stood on the cover, between the sentence and the reel; the island's search stays at the top.
  // \`qs\`: questions on the cases just passed, in their order there, each one Ask answers from the case's own words
  // (checked in tools/probes/ask.mjs); in his third person, as the rest of Ask's questions are.
  ask: {
    label: 'Ask', line: 'Ask about Braz and the work. Answered from this site.',
    qs: ['What went wrong first in DOS?', 'What was his role in the Uber Rebrand?', 'How did he build Dotetsu?'],
  },
  // A sentence of the story set large, in capitals between quotation marks, with whose words they are. It stands after
  // the selected work (Braz, 2026-11-27: "escrever mais coisa depois do selected works, algo mais sobre mim, mais
  // editorial"): a sentence of his on how he leads, from the takeaways of "Vague Leadership Became More Expensive"
  // (June 2026), as published. (Until 2026-11-28 it was "AI doesn't replace intuition. It amplifies it.", Microsoft
  // Design 2025: his too, but a "not this, that" sentence is the first thing that reads as written by a machine.)
  quote: null as { text: string; from: string } | null,
  // (Three sentences of his on being many things at once stood between the parts on 2026-11-28, and went the same day:
  // "algumas frases muito óbvias… todos falamos frases óbvias né ;)", and the home "muito personalístico".)
  // A second cover, further down, a case set the size of the window when it is reached (Braz, 2026-11-28: "pode ter mais
  // um thumbnail da parte de trabalho mais num hero moment que aparece animado no scroll, tipo um segundo slide mas mais
  // serendipity e inesperado, algum projeto importante"; then, of the Dotetsu film on cyan first set here, "essa tela azul,
  // não sei, não é legal. Acho que alguma foto do 77 Things do Uber"): the book's poster, folded, from the case. (The
  // yellow spread he sent that night stood here an hour and went to the reel, where he asked for it: "vamos substituir a
  // imagem do MAI site do slide, podemos colocar a do 77 Things"; one picture is not shown twice on the home.)
  // Gone the same night ("podemos tirar aquela imagem do 77 Things na home, a imagem extra"): null leaves it out; the
  // last one was { key: 'uber/77things', img: 'media/uber/77/479.jpg', a: 2000 / 1333, alt: 'The 77 Things poster, folded' }.
  hero: null as { key: string; img?: string; film?: string; poster?: string; a: number; alt: string } | null,
  // Selected experiments (Braz, 2026-11-28: "fala do meu Instagram em uma parte onde faço experimentos e aí uns selected
  // experimentos incluindo a animação do tijolo"), 4 : 5 as he posts them: the brick (Downloads/tijolo.mp4), the END
  // button (Downloads/Botao.mp4), the Ferrari Nintendo wheel (Downloads/ferrari-nintendo, since 2026-11-29, in a robotic
  // arm's place) and Power Particles 2 (Desktop/INSTANOVO, from his Instagram). The
  // package in bubble wrap (NOVO MOCK/323.mp4) stood here before and went: NASA's mark, which the site keeps out until
  // NASA approves (Dotetsu's case). No names given, so none printed.
  play: [
    { film: 'media/studies/brick-1.mp4', poster: 'media/studies/brick-1.jpg', alt: 'A concrete block swelling into a soft blue mass' },
    { film: 'media/studies/end-1.mp4', poster: 'media/studies/end-1.jpg', alt: 'A red button marked END, pressed' },
    // (the Ferrari Nintendo wheel in the robotic arm's place, 2026-11-29: Braz, "no lugar desse, vamos colocar o vídeo do
    // volante da Nintendo"; his Instagram film, Downloads/ferrari-nintendo/3-…-576.mp4, 576 × 720, 4 : 5 as posted)
    { film: 'media/studies/ferrari-nintendo-film.mp4', poster: 'media/studies/ferrari-nintendo-film.jpg', alt: 'The Ferrari Nintendo racing wheel, turning' },
    { film: 'media/studies/power-particles-1.mp4', poster: 'media/studies/power-particles-1.jpg', alt: 'Green particles running through a clear vessel' },
  ],
  // their head: where he posts them (his words above), and the way there (site.social's Instagram)
  experiments: { label: 'Selected experiments', line: 'Instagram is where I post my experiments.', handle: '@brazdepina.exp', url: 'https://www.instagram.com/brazdepina.exp' },
  // Practice (on the home until 2026-11-28, when the statements took its place; printed now on the résumé, and read
  // by Ask): what he does, a cell to a discipline: its name, one or two sentences of what he has done in
  // it, and where to see it (\`to\`: a case, a piece on Work 'p/key', or 'articles'; \`see\`: what the way there reads).
  // It stands where six sentences from his articles stood until 2026-11-28 (Braz: "aquelas notes estão só trechos
  // meio óbvios, meio coach style"): every clause here is a published fact (his LinkedIn and Behance résumés, his
  // credits on the cases, Yanko Design's ten pieces, Microsoft Design's profile). The six sentences are kept in
  // backups/content.2026-11-28-before-copy-rewrite.ts.
  notes: {
    // (a record by discipline, in the past tense, never an offer of services: Tom Scott, who places designers, 2026,
    // "Don't present yourself like an agency selling services"; docs/research/readers-2026-11-28.md)
    label: 'Practice', line: 'The work, by discipline.', all: 'All articles',
    items: [
      { k: 'Brand identity', text: 'More than a hundred brands at BR/BAUEN, the studio co-founded in 2012. At Uber, the 2018 rebrand, Uber Money and the IPO campaign.', to: 'uber/rebrand', see: 'Uber Rebrand' },
      { k: 'Design systems', text: '77 Things, Uber’s new identity system pushed through a whole book. At Microsoft, the design system of WindCrest, a caregiving app.', to: 'uber/77things', see: '77 Things' },
      { k: 'Product design', text: 'Visual, UI and UX for the Microsoft 365 Copilot app. Then design vision and strategy for Nubank’s global app, with its Chief Design Officer.', to: 'p/copilot', see: 'Copilot' },
      { k: 'AI tools', text: 'Products designed, then built by directing AI agents: a studio of twenty agents, a deck kit for a team, a 3D tool with an assistant inside.', to: 'kuroko', see: 'KUROKO 01' },
      { k: '3D and motion', text: 'Objects modelled in Plasticity, lit and animated in Cinema 4D and Redshift. Yanko Design has written about eleven of them.', to: 'dotetsu', see: 'Dotetsu' },
      { k: 'Writing and talks', text: 'Pieces on design, leadership and working with AI, and talks in English and Portuguese. A profile by Microsoft Design in 2025.', to: 'articles', see: 'All articles' },
    ] as Array<{ k: string; text: string; to: string; see: string }>,
  },
  route: {
    title: 'Route', when: '2005 to now', line: 'Where the work was done',
    note: 'Boxes are places, circles projects. Press one to open it.',
    stops: [
      { id: 'start', name: 'Study, agencies', role: 'Graphic design, PUC Goiás', from: 2005, to: 2012, projects: [] },
      { id: 'brbauen', name: 'BR/BAUEN', role: 'Co-founder', from: 2012, to: 2017, projects: ['p/layla', 'p/peppino'] },
      { id: 'uber', name: 'Uber', mark: 'uber', role: 'Lead Brand Designer', from: 2017, to: 2020, projects: ['uber/rebrand', 'uber/77things', 'uber/money', 'uber/beacon'] },
      { id: 'ebay', name: 'eBay', mark: 'ebay', role: 'Senior Lead Designer', from: 2020, to: 2021, projects: [] },
      { id: 'microsoft', name: 'Microsoft', mark: 'microsoft', role: 'Principal Product Designer', from: 2021, to: 2025, projects: ['p/copilot', 'p/frontier'] },
      { id: 'nubank', name: 'Nubank', mark: 'nubank', role: 'Principal Designer', from: 2025, to: 2026, projects: ['nubank'] },
      { id: 'now', name: 'Microsoft AI', mark: 'microsoft', role: 'Principal Designer', from: 2026, to: 2027, projects: ['p/vstudio', 'deck'], now: true },
    ] as Stop[],
  },
  chapters: [
    // (LinkedIn, 2026: "AI-driven experiences, rapid prototyping workflows, and design systems within Microsoft's AI
    // and Advertising ecosystem"; his account of 2026-11-23: "I turn complex ideas into interactive prototypes,
    // designed and built with AI, so a team can test a concept early and agree sooner"; his LinkedIn post of October
    // 2026, as search engines show it: "Since returning to Microsoft 10 months ago… I've built more than 40
    // prototypes" (docs/research/projects-2026-11-28.md; an index fragment: to confirm with him)
    { id: 'now', mark: 'microsoft', when: 'Now', years: '2026–Now', title: 'Microsoft AI', role: 'Principal Designer',
      text: 'I design AI experiences, prototyping workflows and design systems for Microsoft’s AI and advertising products. In my first ten months back I built more than forty prototypes with AI, so teams could test a concept early and agree sooner. Two are here: {{mai|my team’s studio site}} and the {{deck|Monetization Deck}}.' },
    // (LinkedIn: "Principal Designer – Global Experience Team", Seattle; brazdepina.com: "helping drive the future of
    // Nubank's global app experience and supporting the company's expansion into new markets. Partnering with the
    // Chief Design Officer, I help shape design vision and strategy")
    { id: 'nubank', mark: 'nubank', when: '2025', years: '2025–2026', title: 'Nubank', role: 'Principal Designer',
      text: 'On the Global Experience team, based in Seattle. I worked with the Chief Design Officer on design vision and strategy for the global app as Nubank expanded into new markets.' },
    // (Microsoft Design, 2025: "Principal Product Designer for Microsoft's Experience Collective Horizontal Design
    // Studio"; Behance: "contributed to the global development of the visual identity for Copilot and other Microsoft
    // 365 products"; LinkedIn: "contributed to the creation of the Copilot icon as part of the core design team…
    // Launched the Artefact Studio brand… Led the creation of the Windcrest caregiving app brand… Designed and
    // launched the Windcrest Design System". What he led is in Microsoft Design's own words of him, 29 July 2025:
    // "he leads visual, UI, and UX initiatives for the Microsoft 365 Copilot app".)
    { id: 'microsoft', mark: 'microsoft', when: 'From 2021', years: '2021–2025', title: 'Microsoft', role: 'Principal Product Designer',
      text: 'On the Experience Collective, the design studio that works across Microsoft 365. I led visual, UI and UX initiatives for the Microsoft 365 Copilot app and was on the core team for {{p/copilot|the Copilot icon}}. I also launched the Artefact studio brand, and the brand and design system of WindCrest, a caregiving app.' },
    // (LinkedIn: "As Lead Designer of eBay's core design team, I helped define the visual direction for the future
    // global brand"; brazdepina.com: "evolving the brand and enhancing product design, partnering with cross-functional
    // teams to improve consistency")
    { id: 'ebay', mark: 'ebay', when: 'From 2020', years: '2020–2021', title: 'eBay', role: 'Senior Lead Designer',
      text: 'On eBay’s core design team, I helped define the visual direction of its future global brand. I worked with product teams to make brand and product more consistent.' },
    // (Behance résumé: "one of the lead brand designers for Uber's core global brand team"; Medium, 2020: "lead brand
    // designer of Uber's IPO campaign and activation"; LinkedIn: "Directed visual design for key initiatives including
    // Uber Money, Uber Beacon, and the Uber Elevate Summit (2019). Developed brand guidelines for Uber Jump and Uber
    // Eats' global social media program")
    { id: 'uber', mark: 'uber', when: 'From 2017', years: '2017–2020', title: 'Uber', role: 'Lead Brand Designer',
      text: 'One of the lead brand designers on Uber’s core global brand team. I worked on the {{uber/rebrand|2018 rebrand}} with Wolff Olins. I led brand design for the IPO campaign, as the bridge between the brand, marketing and experience teams. I directed visual design for {{uber/money|Uber Money}}, {{uber/beacon|Uber Beacon}} and the Elevate Summit, and wrote the brand guidelines for Jump.' },
    // (Behance résumé: founder with Rodrigo Francisco, "creative director of its foundation in 2012 until November
    // 2017"; LinkedIn: "shaped and launched more than 100 brands across 10+ countries"; the press on his Behance
    // profile: Brand New, The Dieline, the 10th and 12th Brazilian Graphic Design Biennials)
    { id: 'brbauen', when: 'From 2012', years: '2012–2017', title: 'BR/BAUEN', role: 'Co-founder, Creative Director',
      text: 'I co-founded the studio and led it as creative director. We launched more than a hundred brands in over ten countries. The work was selected for the Brazilian Graphic Design Biennial and featured on Brand New and The Dieline.' },
    { id: 'start', when: '2005', years: '2005–2010', title: 'PUC Goiás', role: 'BA, Graphic Design',
      text: 'Bachelor’s degree in graphic design. During it I interned at Getop, an advertising agency, and as a layout designer at the daily newspaper Diário da Manhã.' },
  ] as Chapter[],
};

export const tools: Tool[] = [
  { id: 'kodo7', name: 'KODŌ-7', url: 'https://www.kodo7.com/', line: 'A UI odyssey: sci-fi terminal animations, generated.', status: 'V2.0 · Beta', minWidth: 1040, still: 'media/tools/k7/home.jpg', screen: [1600, 900] },
  { id: '3tonic', name: '3TONIC', url: 'https://3tonic.com/', line: 'Build your chord: pick notes, hear them, learn what they are.', status: 'Beta 1.5', still: 'media/tools/3t/home.jpg', screen: [1440, 900] },
  { id: 'gryd8', name: 'gryd8', url: 'https://gryd8.com/', line: 'A workshop that turns design taste into machine instructions.', status: 'Proof of concept', still: 'media/tools/g8/home.jpg', screen: [1600, 900] },
  { id: 'kuroko', name: 'KUROKO 01', url: 'app/depinabraz-_f8z6o/index.html', line: 'An AI studio, under construction.', status: 'In development', still: 'media/live/kuroko.jpg', screen: [1440, 900] },
  // (the Monetization Deck ran here until 2026-11-28: Microsoft's work, film and pictures only on the public site)
  // (Dotetsu's web preview ran here until 2026-11-27: Braz, "é um app tão pesado, que o run it não dá, fica muito
  // pesado. vamos ter que tirar")
];

const img = (src: string, caption: string, more: Partial<Media> = {}): Media => ({ kind: 'image', src: \`media/\${src}.jpg\`, caption, ...more });
const film = (src: string, caption: string, more: Partial<Media> = {}): Media => ({ kind: 'video', src: \`media/\${src}.mp4\`, poster: \`media/\${src}.jpg\`, caption, ...more });
/** A few lines set in the page's own type, where the source had a slide of words: large, and what each means. */
const words = (caption: string, lines: Array<[string, string]>, a = 2.4): Media => ({ kind: 'words', src: '', caption, lines, a });
/** A scene of a screen, filmed: shown whole, never moved. */
const scene = (src: string, caption: string): Media => film(src, caption, { whole: true });
/** A mission replayed from its own record, batch by batch: the master's delegations as they were made. */
/** A figure of DOS's design system, drawn in its own material (dossystem.ts): its rows on a desk, its proportion on a phone. */
const system = (key: string, caption: string, a: number): Media => ({ kind: 'diagram', src: '', caption, diagram: key, span: [12, 8], a, bleed: true, tall: true });
const replay = (mission: string, caption: string): Media => ({ kind: 'diagram', src: '', caption, diagram: mission, span: [12, 7] });
/** A product's flow, drawn from its own steps and running (flow.ts); \`a\` is its proportion on a phone. */
const flow = (key: string, caption: string, a = 0.8, rows = 6): Media => ({ kind: 'diagram', src: '', caption, diagram: key, span: [12, rows], a });
/** A model that works, the whole window high: turned, taken apart, pressed (beacon3d.ts, cad.ts). */
const model = (key: string, caption: string, a = 0.72): Media => ({ ...flow(key, caption, a, 8), tall: true });
/** A film in a drawn device, its screen in CSS pixels, and the rule of what moves it: a flow for a stage (way). */
const screen = (src: string, caption: string, device: Device, size: [number, number], rule: Rule): Media => ({ ...film(src, caption), device, screen: size, rule });
/** A flow for a stage, from a film in its device: the name it goes by in the stage's list. */
const way = (name: string, m: Media): Way => ({ name, src: m.src, poster: m.poster, device: m.device!, screen: m.screen!, rule: m.rule! });
/** A flow made of stills of the product, each held \`each\` seconds: a file under media/ and what it shows. A picture
    that carries its own phone stands bare (\`device\` 'desk'), and the stage no taller than its pixels (\`max\`). */
const shots = (name: string, sheets: Array<[string, string]>, size: [number, number] = [402, 874], each = 2.6, device: Device = 'phone'): Way => ({ name, src: \`media/\${sheets[0][0]}.jpg\`, stills: sheets.map(([f]) => \`media/\${f}.jpg\`), device, screen: size, rule: { total: sheets.length * each, unit: 's', marks: sheets.map(([, t], i): [number, string] => [i * each, t]) } });
/** A product in use on a stage (uistage.ts): one screen at a time, its flows to choose from and their steps. */
const stage = (caption: string, groups: Array<[string, Way[]]>, more: Partial<Stage> = {}): Media => ({ kind: 'diagram', src: '', caption, diagram: 'ui-stage', span: [12, 7], a: 0.6, stage: { groups, ...more } });
// KUROKO 01, filmed scrolling top to bottom (kscroll, kept with the films in portfolio-press/cases/kuroko/docs):
// the page's height, the screen's, where its six scenes start, and the path of the film.
const SCENES = ['Signal', 'Prompt', 'System', 'Object', 'In use', 'Unfinished'];
const scroll = (total: number, view: number, tops: number[], path: Array<[number, number, number]>, names = SCENES): Rule => ({ total, unit: 'px', view, marks: tops.map((t, i): [number, string] => [t, names[i]]), path });
const steps = (total: number, marks: Array<[number, string]>): Rule => ({ total, unit: 's', marks });
/** A poster that changes in place (main.ts, series): its sheets in turn, each a file under \`dir\` (DOS's by default)
    and what the label beside the caption reads while it shows. Hung as the posters are, three in a row. */
const series = (caption: string, sheets: Array<[string, string]>, turn = 0, dir = 'dos'): Media => ({ ...img(\`\${dir}/\${sheets[0][0]}\`, caption, { edge: true, three: true, tag: sheets[0][1] }), frames: sheets.map(([f, t]): [string, string] => [\`media/\${dir}/\${f}.jpg\`, t]), turn });
const two = (n: number) => String(n).padStart(2, '0');
// The engine's fourteen compositions and eleven palettes, in its own order and by its own names.
const COMPOSITIONS = ['Stack', 'Foot', 'Vertical', 'Initial', 'Seam', 'Numeral', 'Stair', 'Disc', 'Quadrant', 'Progression', 'Square', 'Cross', 'Rings', 'Field'];
const PALETTES = ['Racing silk', 'Night', 'Sun', 'Cobalt', 'Lilac', 'Olive', 'Sage', 'Signal', 'Forest', 'Kraft', 'Oxblood'];
// Demons by its seed: variant 000 and eleven re-rolls, each with the seed it was drawn from.
const SEEDS = ['4fe77f52', '50e780e5', '4de77c2c', '4ee77dbf', '4be77906', '4ce77a99', '49e775e0', '4ae77773', '57e78bea', '58e78d7d', '316fcf4f', '306fcdbc'];
// Three past commits of the engine that still draw, and the one that draws now.
const COMMITS = ['4 Sep · a1832c8', '5 Sep · 864a5c4', '5 Sep · 75c3e46', 'Now · ef69b1a'];
const drawn = (book: string): Array<[string, string]> => COMMITS.map((c, i): [string, string] => [i < 3 ? \`s/\${book}-g\${i + 1}\` : \`p/\${book}\`, c]);
/** Pictures of one kind, many of them, in a row that runs sideways while its sheet stands: the one in the middle the
    largest, each whole, a rule under them and a red mark for where the row stands (main.ts, placeRow). */
const run = (caption: string, items: Media[]): Media => ({ kind: 'run', src: items[0].src, caption, items });
/** DOS filmed on an iPhone 17 Pro (402 × 874), 2026-11-26: a flow of it, its steps on the ruler (media/dos/17). */
const ip17 = (name: string, src: string, total: number, marks: Array<[number, string]>): Way => way(name, screen(\`dos/17/\${src}\`, name, 'phone', [402, 874], steps(total, marks)));
const D17 = {
  today: ip17('Today', 'today', 9.6, [[0, 'Good morning: the book in hand'], [1.9, 'Chapter 58, and a sprint for it'], [4.6, 'Progress and the club'], [7.6, 'Back to the top']]),
  chapter: ip17('A chapter read', 'chapter', 6.4, [[0, 'Chapter 58, Terms'], [1, 'The next ones, one by one'], [3.6, 'Swiped: read'], [4.4, 'The day’s pages, counted down']]),
  sprint: ip17('A sprint', 'sprint', 8.7, [[0, 'A sprint for today’s pages'], [1, 'Short, steady, deep or long'], [3.6, 'Deep: 52 minutes, running'], [6, 'Paused, and on again']]),
  pages: ip17('Pages logged', 'pages', 7.3, [[0, 'The sprint, ended'], [1, 'Stopped at page 764'], [2.5, 'No, 768'], [4, '+57 pages today'], [6.3, 'A chapter ahead']]),
  swap: ip17('Another book', 'switch', 4.5, [[0, 'Oathbringer in hand'], [1.1, 'The Gambler, at chapter 4'], [3, 'And back']]),
  sessions: ip17('Earlier days', 'sessions', 5.2, [[0, 'Today'], [1, 'Yesterday: to page 711'], [2.4, '1 September'], [3.8, 'Today again']]),
  library: ip17('Library', 'library', 16.8, [[0, 'Today'], [1, 'The year so far'], [2.4, 'Shelves: reading, up next'], [5, 'Finished, sideways'], [14, 'Index'], [15.4, 'Timeline']]),
  shelf: ip17('A shelf rearranged', 'shelf', 4.75, [[0, 'The finished shelf'], [1.5, 'A cover taken and moved'], [3, 'Set in its new place']]),
  book: ip17('A book’s page', 'book', 14.4, [[0, 'Today'], [0.7, 'Oathbringer, its page'], [2.2, 'Reading: 46%'], [4.9, 'Every session'], [8.8, 'Contents: its parts'], [10.3, 'Chapter notes, to the reader’s spoiler level'], [12.8, 'The next chapter']]),
  plan: ip17('Plan a book', 'plan', 9.45, [[0, 'The plan, day by day'], [1, 'When to finish'], [4, 'When to read'], [6.3, 'The plan'], [8, 'The days, again']]),
  finish: ip17('A book finished', 'finish', 7.4, [[0, 'The library’s index'], [1, 'The Gambler: finished'], [2, 'Its stars'], [4.1, 'Marked'], [5.4, 'Twenty finished']]),
  explore: ip17('Explore', 'explore', 13.1, [[0, 'Today'], [1, 'Find your next book'], [4.4, 'Featured'], [7, 'From the shelves you finished'], [8.5, 'By shelf, by author'], [11.6, 'Fantasy']]),
  club: ip17('Club', 'club', 13.7, [[0, 'Today'], [1, 'Orders & Oaths: the reading room'], [3, 'One schedule for all'], [6.1, 'Discussion'], [7.1, 'A spoiler, behind its gate'], [9.5, 'Revealed'], [12.1, 'Agenda']]),
  studio: ip17('The Cover studio', 'studio', 15.45, [[0, 'Today'], [0.7, 'The menu'], [2, 'Oathbringer, by the seed'], [5.4, 'Fourteen compositions'], [8.3, 'Eleven palettes'], [12.5, 'Field, set']]),
  custom: ip17('A cover, customised', 'cover-custom', 13.15, [[0, 'Oathbringer'], [1, 'Customise its cover'], [2.5, 'Every composition'], [5.8, 'Palettes'], [7.8, 'Disc, in cobalt'], [11.3, 'On its page']]),
  inks: ip17('Type and inks', 'cover-type', 7.3, [[0, 'Type and inks'], [2, 'Bold'], [5, 'The inks swapped']]),
  series: ip17('A series', 'cover-series', 13.2, [[0, 'Series'], [1, 'A series from this cover'], [3.5, 'For all of Sanderson'], [4.6, 'The library'], [9.8, 'Every Sanderson, one style']]),
  colour: ip17('Shelves by colour', 'cover-colour', 17, [[0, 'The finished shelf'], [1.2, 'The menu: Cover studio'], [3.2, 'How shelves are ordered'], [6.2, 'By colour'], [7.2, 'The shelf, by colour']]),
  roll: ip17('Roll it', 'cover-roll', 8.6, [[0, 'Every cover'], [1.4, 'Tudo É Rio: Initial, cobalt'], [2.5, 'Rolled: Seam, burgundy'], [3.4, 'Initial, kraft'], [4.3, 'Rolled again'], [7.2, 'Back to its seed']]),
};
/** KUROKO's three apps filmed again on an iPhone 17 Pro (402 × 874), 2026-11-27, numbered as Braz numbered them: a
    flow of one, its steps on the ruler (media/kuroko/kz, yu, aw). */
const k17 = (dir: string) => (name: string, n: string, total: number, marks: Array<[number, string]>): Way => way(name, screen(\`kuroko/\${dir}/\${n}\`, name, 'phone', [402, 874], steps(total, marks)));
const kz = k17('kz'), yu = k17('yu'), aw = k17('aw');
/** The deck kit's studio in use, filmed by Braz on a MacBook Pro (its screen 1512 × 982, recorded at twice that),
    2026-11-27, numbered as he numbered them (Desktop/Deck-App-Clips; portfolio-press cases/deck/files): a flow in a
    drawn laptop, its steps on the ruler (media/deck/d). */
const dk = (name: string, n: string, total: number, marks: Array<[number, string]>): Way => way(name, screen(\`deck/d/\${n}\`, name, 'laptop', [1512, 982], steps(total, marks)));
const DK = [
  dk('Edit text and layout', '01', 17, [[0, 'Make the message clear'], [1.2, 'Edit'], [2.8, 'Clear becomes matter'], [6, 'Another layout'], [9.2, 'On the grid'], [12.2, 'Presented']]),
  dk('Compose a chart', '02', 20, [[0, 'Ranked bars'], [1.2, 'The chart, opened'], [4.2, 'A donut'], [5.2, 'In purple'], [7, 'Work, by stage'], [8.8, 'Inserted'], [11, 'The page retitled'], [16.9, 'Presented']]),
  dk('Photography and crop', '03', 17, [[0, 'Made for a conversation'], [1.8, 'Its picture'], [3.4, 'Another photograph'], [6, 'Cut to 4:5'], [7, 'Zoomed in'], [10.5, 'On the page'], [12, 'Presented']]),
  dk('Reorder and present', '04', 17, [[0, 'The pages'], [1.4, 'One taken'], [2.2, 'Moved up'], [3.7, 'Undone'], [5.2, 'Done again'], [6.7, 'Presented'], [9.4, 'The next page'], [12.2, 'Numbers that count up']]),
  dk('Motion and character', '05', 17, [[0, 'Say it clearly. Make it count.'], [1.2, 'Animate: Editorial'], [2.6, 'Launch'], [5.3, 'Boardroom'], [7.9, 'Launch again'], [10.1, 'Played'], [12.2, 'Presented'], [14.2, 'The next page, line by line']]),
  dk('Colour and identity', '06', 17, [[0, 'Say it clearly, on black'], [1.1, 'Its colour'], [2.6, 'Navy'], [4.5, 'Purple'], [5.8, 'Identity'], [7.3, 'The name: Studio'], [11.2, 'Presented'], [13.4, 'The next page']]),
  dk('Add text and grid', '07', 17, [[0, 'A system, not a blank canvas'], [1.2, 'A text box'], [2.7, 'Make room for better ideas'], [7.9, 'Set in place'], [10.3, 'On the grid'], [13.4, 'Presented']]),
  dk('Export to Figma', '08', 16, [[0, 'Make it matter'], [1.1, 'Send this deck to Figma'], [2.8, 'Measured: 10 pages, 102 objects'], [5.5, 'Ready to download'], [8.9, 'Back to the deck'], [10.7, 'Presented']]),
];
/** Dotetsu's desktop app, filmed by Braz as he used it, 2026-11-27, numbered as he numbered them (Desktop/Dotetsu-clipes;
    portfolio-press cases/dotetsu/files): on a MacBook Pro (its window 1728 × 1117) or on a Studio Display (1920 × 1080),
    a flow in its drawn device, its steps on the ruler (media/dotetsu/d). */
const dtm = (name: string, n: string, total: number, marks: Array<[number, string]>): Way => way(name, screen(\`dotetsu/d/\${n}\`, name, 'laptop', [1728, 1117], steps(total, marks)));
const dtd = (name: string, n: string, total: number, marks: Array<[number, string]>): Way => way(name, screen(\`dotetsu/d/\${n}\`, name, 'display', [1920, 1080], steps(total, marks)));
const DT = {
  template: dtm('A template from the library', '01', 14.83, [[0, 'Dot 22 on the machine'], [2.48, 'The library, at Templates'], [4.5, 'Down the collections'], [8.45, 'Art & Design: six templates'], [9.98, 'Pop 19, picked'], [11.07, 'Opening Pop 19'], [11.53, 'Pop 19 on the machine']]),
  templates: dtd('Thirty-five templates', '02', 12.9, [[0, 'Dot 22, the first'], [0.8, 'Cromo 52, graphite'], [2, 'Fábrica 50, black and yellow'], [4.33, 'Pop 19, yellow and blue'], [7, 'Prova 39, pink'], [8.67, 'Tropicália 32, green and purple'], [12, 'Pensão 18, the last']]),
  nodes: dtd('Cream and rust, from nodes', '03', 19.53, [[0, 'Dot 22 and its graph'], [1.47, 'A new surface: three nodes'], [4.77, 'The ramp into Base Color'], [6.77, 'Cream and rust'], [9.9, 'The ramp narrowed'], [13.38, 'Noise scale, 42'], [16.27, 'Close on the shell']]),
  red: dtm('Red controls', '04', 19.77, [[0, 'Calma 31'], [1.42, 'Copilot, opened'], [3.12, 'Asked in Portuguese'], [10.2, 'Its plan'], [12.32, 'The controls turn red'], [14.82, 'Close on the knob'], [17.6, 'Done, and a question back']]),
  // his second take (2026-11-27, 18:51), read on its frames: the panel's own values (portfolio-press notes.md)
  sticker: dtd('Stickers', '05', 31.03, [[0, 'Cromo 52, its side panel'], [3.6, 'A sticker: ASA'], [5.7, 'Retyped: CAFÉ'], [7.6, '40 by 40 mm'], [9.5, 'Die-cut: burst'], [11.7, 'Die-cut: perforated'], [13.9, 'Kraft paper'], [15.4, 'Close on the sticker'], [17.6, 'A corner lifted, 12 mm'], [20.1, 'Curled, 3 mm'], [23.3, 'LOTE 07, GRÃO, 52: kraft, paper, foil'], [26.3, 'CROMO, ETIÓPIA, ASA: clear, matte, gloss']]),
  cut: dtd('Cut into the mesh', '06', 21.65, [[0, 'The vented side panel'], [3.53, 'New text: CAFÉ'], [5.62, 'Deboss, 0.56 mm deep'], [10.93, 'Cut'], [12.43, 'The mesh, in wireframe'], [17.07, 'Back to Material / PBR'], [18.65, 'An angled close-up']]),
  write: dtm('Writing on the product', '07', 17.33, [[0, 'The side panel'], [1.22, 'Markings'], [2.25, 'The text tool'], [3.53, 'A click on the surface'], [4.68, 'Noto JP'], [6.7, 'Size and ink'], [9.73, '珈琲, typed'], [12.27, 'Applied'], [13.25, 'Close on 珈琲']]),
  arc: dtd('Text on an arc', '08', 22.05, [[0, 'The Pop 19 side panel'], [3.53, 'CALMA · ASA 31 · TORRA MÉDIA'], [6.58, 'Size, 5 mm'], [8.47, 'Applied, straight'], [10.43, 'On an arc, 13 mm'], [13.12, 'Foil: gold, satin'], [17.55, 'Close on the ring']]),
  library: dtm('The material library', '09', 22.67, [[0, 'Calma 31'], [2.3, 'Terrazzo Bold, from the library'], [5.4, 'On the top deck'], [8.1, 'Anodised Forest'], [11, 'On the side panels'], [13.7, 'Brass Brushed'], [16.5, 'On the lid'], [18.6, 'Around the machine']]),
  light: dtd('Light from the library', '10', 14.52, [[0, 'Cromo 52'], [2, 'Render settings'], [3.3, 'The library, at Environments'], [5.3, 'Cloud City'], [8.2, 'Three more, in turn'], [12.4, 'The last, a studio']]),
  navy: dtd('Navy and cream, from nodes', '11', 29.05, [[0, 'Calma 31, its graph open'], [1.3, 'A new surface'], [3.5, 'Noise into the colour'], [6.7, 'Navy and cream'], [9.9, 'The ramp narrowed'], [13.3, 'Scale 28, detail 7, seed 19'], [20.9, 'Baked at 2K'], [22.9, 'The graph closed'], [24.7, 'Around the machine']]),
};

// Names of cases and projects, roles and start years are the ones published on
// brazdepina.com. Captions and running text are PROVISIONAL: they say what the
// file shows and nothing more.
const companies: Record<string, Case> = {
  uber: {
    mark: 'uber',
    index: '01',
    name: 'Uber',
    where: 'Uber',
    description: 'Global brand initiatives, design systems and product experiences.',
    meta: [['Role', 'Lead Brand Designer'], ['Years', 'From 2017'], ['Scope', 'Brand · System · Campaign']],
    sections: [
      {
        // Told at length, in chapters, each opening on its part of the launch film (cut where the film cuts). Facts and
        // press images: ~/projects/portfolio-press/cases/uber-2018 (notes.md, sources.json). The role is Braz's own account.
        // (Braz, 2026-11-29: "aqui no Rebrand 2018, é Uber Rebrand 2018, preciso que você adicione a logo da Wolff Olins no
        // cabeçalho e tente achar o crédito do time da Wolff Olins que trabalhou nisso e as pessoas do Uber, quero ser bem
        // honesto e rigoroso nesse sentido". The mark is Wolff Olins' own file (wolffolins.com/images/logo-black.svg, in
        // one ink); the credits are what the published sources say, read 2026-11-29: MCKL (mckltype.com/custom/uber):
        // "Direction by Forest Young, Matt Delbridge, Mason Field and Taylor Simpson, Wolff Olins, and Peter Markatos,
        // Uber"; Adweek and The Brand Inquirer (2018): Peter Markatos, "Uber's executive director of brand", Forest Young,
        // "creative director at Wolff Olins"; Branding Style Guides: "designed by Jeremy Mickel (MCKL Type)"; Fast Company,
        // Creative Bloq, Typewolf: Uber Move drawn by Jeremy Mickel of MCKL. Design Week names one more at Wolff Olins, but
        // its page refuses scripts: not here until read.)
        id: 'rebrand', title: 'Uber Rebrand 2018', tile: true, scope: 'Identity · System · Type', year: '2018',
        partner: { mark: 'wolffolins', name: 'Wolff Olins', with: 'Wolff Olins · MCKL' },
        // (his interview with Marcelo Kimura, 2023: "cheguei, estava iniciando o rebrand, trabalhando com o Wolff Olins")
        line: 'I joined Uber as its 2018 rebrand began, and stress-tested the new identity before launch.',
        media: [],
        chapters: [
          {
            id: 'heard', title: 'What we heard', cover: 0, thumb: scene('uber/r/wordmark', 'The wordmark, in the launch film'),
            // (the credits, first: who made it, as the sources name them; until 2026-11-29 they stood on the last chapter)
            credits: 'At Uber, Peter Markatos, executive director of brand, and the Brand Experience team, with Braz De Pina as senior brand designer. At Wolff Olins, Forest Young, creative director, with Matt Delbridge, Mason Field and Taylor Simpson, credited with him for direction. Uber Move by Jeremy Mickel, MCKL.',
            line: 'Uber had outgrown its 2016 identity.',
            overview: {
              context: 'Uber was moving beyond rides, and most people did not connect its 2016 symbol with the name.',
              role: 'Senior Brand Designer on the Brand Experience team, working with Wolff Olins and MCKL.',
              outcome: 'A wordmark in Uber Move, black and white, and the U as a frame. Launched in September 2018.',
            },
            media: [
              film('uber/r/listen', 'The research, in the launch film’s own words'),
            ],
          },
          {
            id: 'wordmark', title: 'A wordmark', cover: 0,
            line: 'The symbol was replaced by the name.',
            text: [
              // (Uber's own account of the redesign: embrace black, invest in a wordmark, bring back the U; Dezeen, 2018)
              'Three things came back from the research: embrace black, invest in a wordmark over a symbol, and bring back the U. People had been unsure where the U went in 2016. So the symbol gave way to the name.',
            ],
            media: [
              film('uber/r/wordmark', 'The wordmark, in the launch film', { bleed: true }),
              img('uber/r/products', 'The name, and every product after it · MCKL'),
              img('uber/r/icons-app', 'The app icons, Uber and Uber Eats · Uber, via Dezeen'),
              img('uber/37', 'The sticker on the car · Wolff Olins'),
              img('uber/36', 'Window sticker and rider app · MCKL'),
            ],
          },
          {
            id: 'move', title: 'Uber Move', cover: 0,
            line: 'A typeface drawn from the lettering of transport.',
            text: [
              'Jeremy Mickel of MCKL drew Uber Move with Wolff Olins, from early twentieth-century sans serifs such as Futura and from the lettering of transport. It has four weights, in two optical sizes.',
            ],
            media: [
              film('uber/r/move', 'Uber Move, in the launch film'),
              img('uber/r/alphabet', 'The alphabet · MCKL'),
              img('uber/r/g-arrow-a', 'An arrow drawn to stand between the letters · MCKL'),
              img('uber/r/cities', 'City to city, the arrow in the line · MCKL', { bleed: true }),
              img('uber/r/statement', 'Display, set tight · MCKL'),
              img('uber/r/optical', 'Two optical sizes, Display and Text · MCKL'),
            ],
          },
          {
            id: 'frame', title: 'Black, white and the U', cover: 0,
            line: 'Black and white for contrast, and the U as a frame.',
            text: [
              'In Uber’s research, 88% of people tied black to the brand in a good way. So the system is black and white, Safety Blue is kept for moments of care, and the U frames the layouts.',
            ],
            media: [
              film('uber/r/u', 'Bring back the U: a frame for local content'),
              film('uber/r/light', 'Embrace black, and let in the light'),
              img('uber/30', 'Out of home: Move the way you want · Wolff Olins', { bleed: true }),
              img('uber/32', 'Billboard, Echo Park to Malibu · MCKL'),
              img('uber/33', 'Bus shelter and app icon · MCKL'),
              img('uber/34', 'Wayfinding, National Express · Wolff Olins'),
              img('uber/35', 'Signage on a building · Wolff Olins'),
              img('uber/38', 'Print: Where to, Jessica? · Wolff Olins'),
            ],
          },
          {
            id: 'test', title: 'Stress-tested', cover: 0,
            line: 'My part: testing the system on real things before the launch.',
            text: [
              'I put the wordmark, type, colour and U on everything before launch: the app, stickers, billboards, signage, print and the guidelines. I was looking for where the rules held and where they broke, often with Jeremy Mickel while he was still drawing Uber Move.',
            ],
            media: [
              film('uber/03', 'The guidelines, laid out as one board'),
              film('uber/r/icons', 'Icons and illustration, in the launch film'),
            ],
          },
          {
            id: 'launch', title: 'The launch', cover: 0,
            line: 'Launched in September 2018.',
            text: [
              // (his Medium post of 2019: the book "would be the first artifact produced after the launch of our new visual identity system")
              'It launched on 13 September 2018, nine months after the first findings. The first thing we made with it afterwards was a book, 77 Things. The mission was new too: “We ignite opportunity by setting the world in motion.”',
            ],
            impact: [['9 months', 'from the first findings to the launch'], ['88%', 'of people in Uber’s research tied black to the brand in a good way'], ['4 × 2', 'weights and optical sizes of Uber Move']],
            credits: 'Launch film: Uber. Launch images: Wolff Olins, MCKL; the app icons via Dezeen.',
            media: [
              film('uber/r/end', 'The launch film, its last line'),
            ],
          },
        ],
      },
      {
        // The model case: one project told at length, in chapters, on a page in ink. Pictures: Braz's Behance
        // page, kept in ~/projects/portfolio-press/cases/uber-77things (be-NNN, in the page's order). The words
        // are rewritten from that page and from notes.md there, not copied.
        id: '77things', title: '77 Things', tile: true, scope: 'Book · Type · Print', tone: 'ink', year: '2018', // when the Behance case went up
        line: 'The first thing made with Uber’s new identity: a book of Michael Gough’s seventy-seven design principles.',
        media: [],
        chapters: [
          {
            // (its face on Work is the reel's own picture, the yellow spread: Braz, 2026-11-29, "thumb no Work do 77 Things tem
            // que ser o mesmo que usamos no slide"; until then the poster, folded, which stays in the case)
            id: 'book', title: 'The book', cover: 0, thumb: img('uber/77/392', 'Uber Yellow: 49 Tools are meant to be improved.'),
            line: 'A primer for Uber Design, with a foreword by John Maeda.',
            overview: {
              context: 'Uber’s new head of design had seventy-seven principles to share. The brand team had a new identity to test.',
              role: 'Senior Brand Designer. With Chad Balanza and Mason Field, directed by Peter Markatos.',
              outcome: 'Printed in four months and never sold: given to the team and at Uber design events.',
            },
            text: [
              'It was first called Designing for Pattern, after an essay by Wendell Berry. We chose 77 Things because it sounds like a book you pick up again.',
            ],
            media: [
              img('uber/77/119', 'The cover: the sentence pressed blind, the title in ink'),
              run('The book, one after another', [
                img('uber/77/128', 'The embossing, close'),
                img('uber/77/136', 'Covers'),
                img('uber/77/103', 'The spine'),
                img('uber/77/111', 'A stack, ready for the team'),
                img('uber/77/144', 'Foreword, by John Maeda'),
                img('uber/77/160', 'Seventy-seven, a fair place to start'),
                img('uber/77/168', 'Who the book is for'),
                img('uber/77/176', '77 Things, and the first lesson showing through'),
              ]),
            ],
          },
          {
            id: 'type', title: 'Type and hierarchy', cover: 0,
            // (his post: the grid on multiples of seven, the 7 pt baseline, a principle at its body's size or twice it,
            // and "We didn't try to reinvent the wheel")
            line: 'A grid built on sevens, down to the baseline.',
            text: [
              'We didn’t try to reinvent the wheel: Vignelli, Müller-Brockmann, Aicher and Wollner were the references. The baseline is 7 pt, which is tight. A principle is set at the size of its body copy or at least twice it, because anything in between feels sloppy.',
            ],
            media: [
              img('uber/77/184', '01 Great design happens in the open.'),
              film('uber/77/032', 'Uber Move, the whole set'),
              img('uber/77/192', '02, 03 and 04'),
              img('uber/77/216', 'Uber Move Display Medium, 44 point'),
              img('uber/77/224', '06 and 07'),
              img('uber/77/232', '08 Create constellations, not stars.'),
              img('uber/77/208', '05 Everyone is creative.'),
            ],
          },
          {
            id: 'pattern', title: 'Seven colours, seven photographs', cover: 0,
            line: 'Seven sections, each with its own colour and photograph.',
            text: [
              'A book of design principles had better live up to them, and one of them is pattern. So everything comes in sevens: seven sections, each with its colour, seven photographs chosen for what repeats in them, a grid on multiples of seven.',
            ],
            media: [
              img('uber/77/456', 'The edge of the book: six colours and black', { bleed: true }),
              run('The colours, the first five', [
                img('uber/77/248', 'Uber Brown: 10, 11, and a page to breathe'),
                img('uber/77/256', 'Surf on rock, across the spread'),
                img('uber/77/272', 'Uber Orange: 20 Uber is a verb. Uber is a noun.'),
                img('uber/77/280', 'Uber Orange, PMS 164'),
                img('uber/77/304', 'Uber Purple: 30 Much of your success is determined by your context.'),
              ]),
              run('and the other five', [
                img('uber/77/352', 'Uber Green'),
                img('uber/77/392', 'Uber Yellow: 49 Tools are meant to be improved.'),
                img('uber/77/384', 'Uber Yellow, close'),
                img('uber/77/408', 'Uber Red: 57, 58 and 59'),
                img('uber/77/400', '56 Connect with your craft.'),
              ]),
            ],
          },
          {
            id: 'interactions', title: 'Interactions', cover: 0,
            line: 'Pages to turn sideways, flaps to lift, inserts between the lessons.',
            text: [
              'We didn’t want a book that insists on being read front to back. It reads as well opened at any page. So some pages ask for something: turn the book, lift a short page, find what a cut-out hides.',
            ],
            media: [
              img('uber/77/200', 'Turn the book: a lesson on its side'),
              img('uber/77/240', '09 We can be Uber’s moral compass.', { full: true }),
              img('uber/77/288', 'A short page over 21 and 22', { full: true }),
              img('uber/77/296', 'Lifted: a container yard', { full: true }),
              img('uber/77/328', 'Over 32 and 33', { full: true }),
              img('uber/77/336', 'Lifted: an interchange', { full: true }),
              img('uber/77/344', 'The interchange, close', { full: true }),
              img('uber/77/416', 'Move →', { full: true }),
              img('uber/77/424', 'Lifted: the freeway', { full: true }),
              img('uber/77/360', 'A black insert in 43', { full: true }),
              img('uber/77/368', 'Sir Ken Robinson, on the insert', { full: true }),
              img('uber/77/376', 'Diana Gabaldon, on another', { full: true }),
              img('uber/77/320', '31 Trust your instincts.', { full: true }),
              img('uber/77/312', 'Through the sections', { full: true }),
              img('uber/77/264', '12, close', { full: true }),
            ],
          },
          {
            id: 'finale', title: 'The finale', cover: 0,
            line: 'The last page folds out into a poster of all seventy-seven.',
            text: [
              'The seventy-sixth principle leads into the last one, which gets an interaction of its own. After it, a folded page detaches and opens into a poster of all seventy-seven.',
            ],
            media: [
              img('uber/77/448', '77 Design for pattern.'),
              run('The finale, one after another', [
                img('uber/77/432', '76, folded'),
                img('uber/77/440', '76, opened toward 77'),
                img('uber/77/463', 'The poster comes out'),
                img('uber/77/479', 'The poster, folded'),
                img('uber/77/487', 'The poster: all seventy-seven'),
                img('uber/77/471', 'The back cover: the wordmark, pressed blind'),
              ]),
            ],
          },
          {
            id: 'print', title: 'On press', cover: 0,
            line: 'Four months from the first idea to print.',
            text: [
              'Our first favourite cover was craft paper with white foil, like a workbook. It wasn’t the new Uber, so it went. On press we tried CMYK to save money and the first print just didn’t look right. The colours are Pantone, and one fold-out took several tries to match.',
            ],
            impact: [['77', 'principles, in seven sections'], ['7', 'colours, seven photographs, seven layouts'], ['4 months', 'from the first concept to the final print']],
            credits: 'Words by Michael Gough. Foreword by John Maeda. Design by Braz De Pina, Chad Balanza and Mason Field; direction by Peter Markatos. Pictures from Braz De Pina’s Behance page.',
            media: [
              img('uber/77/009', 'The embossing, under the light'),
            ],
          },
        ],
      },
      {
        // Uber Money, told at length on a page in ink. Pictures: Braz's Behance page saved whole
        // (portfolio-press/cases/uber-money, bh-NNN); facts and credits in that case's notes.md. Its slides of words
        // are rewritten here; the launch film in the app is from brazdepina.com. Fuller's map is drawn again and folded
        // (money-fuller.ts, from scripts/fuller.mjs); the product playbook's numbers, once played on its own card (money-figures.ts), are
        // hung nowhere since 2026-11-27. The card's four renders change in place; the playbook page on white (286) and the still of light (013) are kept in the manifest, hung nowhere.
        id: 'money', title: 'Uber Money', tile: true, scope: 'Identity · Type · Card', tone: 'ink', year: '2019',
        line: 'Uber Money’s identity: a finish instead of a colour, a typeface for figures, and a card.',
        media: [],
        chapters: [
          {
            // (its face on Work is the product demo, from the $280.00 of a transfer on: Braz, 2026-11-29, "Uber Money queria que
            // tivesse outro thumb, o vídeo do product demo dá um bom thumb"; cut from its 1080p source, the same film the case
            // shows at 1280 in Figures; until then the figures set as posters)
            id: 'brief', title: 'The brief', cover: 0, thumb: film('uber/money/demo', 'The app: a transfer, set in Uber Move Mono'),
            line: 'A wallet, a debit card and a credit card, under one name.',
            overview: {
              context: 'In 2019 Uber brought its wallet, debit card and credit card under one name.',
              role: 'Lead Brand Designer. Under the creative direction of Peter Markatos.',
              outcome: 'Launched on 28 October 2019: Uber Wallet, the debit card with instant pay, and the Barclays credit card.',
            },
            media: [
              film('uber/money/010', 'The film for drivers'),
            ],
          },
          {
            id: 'system', title: 'A system inside a system', cover: 0,
            line: 'Built on the nine elements of the Uber brand.',
            text: [
              'Uber Money stays inside the Uber brand. It keeps the nine elements of the master system and adds only four things: a finish, a typeface for figures, a glyph and a card.',
            ],
            media: [
              img('uber/money/047', 'The master system: nine elements'),
              img('uber/money/064', 'Uber Money’s own elements'),
              img('uber/money/073', 'Lockups, stacked and in a line'),
            ],
          },
          {
            id: 'light', title: 'A finish', cover: 0,
            line: 'Light on the planes of Buckminster Fuller’s map.',
            text: [
              // (the page's own words: "A finish, not a color", "amplified reflection")
              'Uber Money has no colour of its own. It has a finish: reflected light, in every background and in motion. The planes the light falls on come from Buckminster Fuller’s Dymaxion map, which unfolds the globe onto twenty triangles.',
            ],
            media: [
              flow('money-fuller', 'Fuller’s map, folded back into its solid', 1, 7),
              film('uber/money/004', 'Planes of light, in motion', { bleed: true }),
              film('uber/money/001', 'A warmer light'),
              film('uber/money/007', 'The planes, in daylight'),
              img('uber/money/117', 'Six compositions of light'),
              film('uber/money/109', 'A prism over the city'),
              film('uber/money/109b', 'A plane of light'),
              img('uber/money/126', 'Photography'),
              img('uber/money/135-1', 'A photograph, as a poster', { beside: true }),
              img('uber/money/135-2', 'The light, as a poster', { beside: true }),
            ],
          },
          {
            id: 'figures', title: 'Figures', cover: 0,
            line: 'Uber Move Mono for numbers, and a glyph for money.',
            text: [
              'Jeremy Mickel drew Uber Move Mono, a monospaced Uber Move for numbers, so amounts line up and change cleanly, with every currency sign. For small spaces, a glyph: the U crossed like a currency sign.',
            ],
            media: [
              img('uber/money/143', 'Uber Move Mono'),
              img('uber/money/152-1', 'Figures, as a poster'),
              img('uber/money/152-2', 'An amount, as a poster', { beside: true }),
              film('uber/12', 'In the app: a balance set in Uber Move Mono', { beside: true }),
              img('uber/money/160', 'The glyph, in the app'),
            ],
          },
          {
            id: 'card', title: 'The card', cover: 0,
            line: 'The finish, as a material.',
            text: [
              'Three rules: materials and finishes first, clear information, and no graphics in place of real reflection. It was checked on press, proof by proof.',
            ],
            media: [
              series('The debit card, in the light', [['money/223', 'Close'], ['money/203', 'Turned'], ['money/213', 'Two cards'], ['money/233', 'Front and back']], 0, 'uber'),
              film('uber/money/177', 'A proof of the card, in the hand', { bleed: true }),
              img('uber/money/185', 'Press sheets, run in line'),
            ],
          },
          {
            id: 'app', title: 'In the app', cover: 0,
            line: 'Reflection only where it matters, and numbers that move.',
            text: [
              // (the product playbook: the reflection attached to the gyroscope "so the user has this feel of being in control")
              'In the app the reflection is rationed: the card, the top of a detail view, the most important buttons, and the moment money is earned. It follows the phone’s gyroscope, so it feels like yours to move. Balances roll to their new figure.',
            ],
            impact: [['70%', 'of US driver payments already went through instant pay at launch'], ['9', 'elements of the master system, carried into the sub-brand'], ['3', 'products at launch: a wallet, a debit card, a credit card']],
            credits: 'Creative direction: Peter Markatos. Lead brand design: Braz De Pina. Art direction, brand design and project management: Kevin Funkhouser. Art direction: April Larivee. Brand product design: Joan Pons. Illustration: Aldo Hernandez. Typography: Jeremy Mickel. With Uber’s product, creative and payment design teams. Pictures and films from Braz De Pina’s Behance page; Fuller’s map drawn again for this site, from Natural Earth.',
            // (the playbook's card played again, drawn here, went: Braz, 2026-11-27, "uber money, deleta aquele esquema que
            // vc fez tentando refazer o app")
            media: [
              stage('Six screens of the app, one at a time', [['', [
                shots('Uber Money', [['uber/money/303-1', 'Home'], ['uber/money/303-2', 'Cash back'], ['uber/money/303-3', 'Wallet'], ['uber/money/303-4', 'Further down'], ['uber/money/303-5', 'Uber Credit Card'], ['uber/money/303-6', 'Uber Cash']], [452, 902], 2.6, 'desk'),
              ]]], { max: 902 }),
              film('uber/money/295', 'One phone, then four'),
            ],
          },
        ],
      },
      {
        // Braz's Behance case for the Beacon, kept in ~/projects/portfolio-press/cases/uber-beacon (be-NNN), with
        // the facts from Whipsaw and IDSA in notes.md there. The hardware is Whipsaw's; the brand of it is Braz's.
        id: 'beacon', title: 'Uber Beacon', tile: true, scope: 'Brand · Type · Packaging', tone: 'ink', year: '2020', // when the Behance case went up
        line: 'The brand of the new Uber Beacon: its light, its type, its box and its launch.',
        media: [],
        chapters: [
          {
            id: 'light', title: 'The light', cover: 0, thumb: film('uber/beacon/150', 'The Beacon on colour'),
            line: 'The U of the wordmark, lit in the colour the rider chose.',
            overview: {
              context: 'The first Beacon, in 2016, put the rider’s colour on the windshield, to help find the car.',
              role: 'Design direction, the pixel type, the packaging and the renders. Hardware by Whipsaw.',
              outcome: 'The U lit in the rider’s colour, an LED matrix that speaks to riders, and a launch on the street.',
            },
            media: [
              // (full screen from here to the box, 2026-11-28: "faz isso aqui full screen, é charmoso, deixar mais imersivo na página,
              // seguido pelo 3d e do mockup tudo em full screen")
              { ...model('beacon-device', 'The Beacon, drawn again: a trip in five steps', 0.5), bleed: true },
              film('uber/beacon/009', 'The U, in the rider’s colour'),
              film('uber/beacon/001', 'From grey to white'),
              film('uber/beacon/142', 'In the car, at night, in colour', { bleed: true }),
              film('uber/beacon/134', 'Lit inside the cabin'),
            ],
          },
          {
            // Second, after the light: the face is the Beacon's back, and the product is not shown without it.
            id: 'pxl', title: 'Uber Move PXL', cover: 0,
            line: 'Uber Move, cut to the grid of the matrix.',
            text: [
              'An LED matrix has no curves. With Erik Gomes, I cut Uber Move down to its grid, five lights tall. We also made a bag for it that says: “You should never use this font. Maybe sometimes.”',
            ],
            media: [
              { ...flow('beacon-type', 'Uber Move PXL, in its own pixels', 0.82, 7), bleed: true, tall: true },
              film('uber/beacon/051', 'Hello', { bleed: true }),
              film('uber/beacon/059', 'Exit curbside, close the door gently', { bleed: true }),
              img('uber/beacon/043', 'You should never use this font'),
            ],
          },
          {
            id: 'prototypes', title: 'Prototypes', cover: 0,
            line: 'Tested on bare boards and real windshields.',
            text: [
              'Before any of it was final, the messages ran on a bare LED board, then on real dashboards.',
            ],
            media: [
              img('uber/beacon/017', 'The work, as it went'),
              img('uber/beacon/027', 'EXPRESS POOL, on a bare board'),
            ],
          },
          {
            id: 'box', title: 'The box', cover: 0,
            line: 'A black box with the device lit inside.',
            text: [
              // (the lid's words, read on his capture of the open box)
              'The box speaks to drivers. Under the lid: “On long trips and late nights, during rush hours and airport pickups, you go above and beyond.” Under the Beacon, a card pairs it with the app in four steps.',
            ],
            // His renders of the box went for an animation in lines, drawn faithful to them (Braz, 2026-11-27: "eu odeio
            // os 3ds que fiz, gostaria que vc fizesse uma animação wireframe, super fiel a esse package que eu fiz");
            // the interactive box (beacon-box) with them. The tray in white card is a photograph, and stays.
            media: [
              { ...model('beacon-pack', 'The box, played; press it to take it in hand', 1.15), bleed: true },
              img('uber/beacon/067', 'The tray, in white card', { bleed: true }),
            ],
          },
          {
            id: 'launch', title: 'Lighting the way', cover: 0,
            line: 'Posters and films on the brand’s colours.',
            text: [
              'The launch says what the light is for. Posters and billboards carry two lines, “Lighting the way” and “Safety first. Follow the light.”, each on one of the brand’s secondary colours.',
            ],
            impact: [['2016', 'the first Beacon, a colour on the windshield'], ['1', 'pixel cut of Uber Move, for the matrix'], ['2021', 'an International Design Award for the hardware, listed by Whipsaw']],
            credits: 'Design direction: Braz De Pina, under the creative direction of Monina Dolan, Nikolai Cornell and Dan Schwer. Pixel type with Erik Gomes. Packaging, renders and animations: Braz De Pina; further 3D renders by Laundry. Industrial design: Whipsaw (Dan Harden, Elliot Ortiz, Britt Jensen, Kellee Kimbro) for Uber.',
            media: [
              img('uber/beacon/158', 'A wall: The Beacon, Lighting the way'),
              img('uber/beacon/169', 'A billboard'),
              img('uber/beacon/180', 'Under a bridge'),
              film('uber/beacon/150', 'The Beacon on colour', { bleed: true }),
            ],
          },
        ],
      },
    ],
  },
  tools: {
    index: '02',
    name: 'Tools',
    where: 'Personal',
    description: 'Personal experiments that anyone can open. Each runs live in its section.',
    // (each project's own role and year in their place; a year it does not give is left out, not guessed)
    meta: [['Role', 'Concept, design, code'], ['Years', ''], ['Status', 'Live'], ['Scope', 'Product · Interface · Code']],
    sections: [
      {
        // KODŌ-7, told from the live site (https://www.kodo7.com/): its panels, its manual (About) and its own
        // numbers, read on 17 November 2026. Films recorded from the site frame by frame with its clock held
        // (portfolio-press/cases/kodo7/docs/k7film.mjs); posters cut to the sheet; the film of a hand and the device
        // renders come from the earlier KODŌ-7 page. The instrument runs live at the head of the case.
        id: 'kodo7', title: 'KODŌ-7', tile: true, scope: 'Generative · Interface · Code', tone: 'ink', ground: '#05050c', year: '2025', // launched in December 2025 (Braz, 2026-11-28; his posts of 7 and 8 December 2025); the site's own footer still reads © 2024
        line: 'It began as a way to make sci-fi code animations for my 3D renders, and kept growing.',
        media: [],
        chapters: [
          {
            id: 'instrument', title: 'The instrument', cover: 0, tool: 'kodo7', thumb: scene('tools/k7/terrain', 'Mountains, volcanic, canyon'),
            line: 'One cockpit for every generator.',
            overview: {
              context: 'I wanted a fast way to make sci-fi code animations for the screens in my 3D renders.',
              // (Braz, 2026-11-28: "lançado em 2025 como parte do meu segundo experimento vibecoding")
              role: 'Design and development. My second experiment in vibe coding, built with Lovable.',
              outcome: 'Version 2.0, live at kodo7.com: ten generators, five 3D modes, 27 scenes and 62 posters.',
            },
            media: [
              film('tools/k7/tour', 'In use: a generator, a scene, a poster, a colour'),
            ],
          },
          {
            // his renders from Instagram (Desktop/INSTANOVO, 2026-11-28), its animations on their screens; the one of the
            // device the case already shows (How it is made) left out. In 3D with Pedro Leitin by Braz's word of
            // 2026-11-27 ("os 3ds do kodo7 foi parceria com o Pedro Leitin"), the walkie-talkie lettered Kodō-7 as well.
            id: 'renders', title: 'Where it runs', cover: 0,
            line: 'What it was made for: the screens of my 3D objects.',
            text: [
              'I wanted sci-fi code animations, made fast, for the screens in my renders. Here they run where they were meant to: a handheld, a walkie-talkie, a hologram.',
            ],
            media: [
              img('tools/k7/render-1', 'A green walkie-talkie, its screen in orange, in 3D with Pedro Leitin'),
              film('tools/k7/render-holo', 'A hologram over its base, in 3D with Pedro Leitin'),
              film('tools/k7/render-device', 'The handheld, its screen running, in 3D with Pedro Leitin'),
              img('tools/k7/render-3', 'The walkie-talkie, its antenna lit, in 3D with Pedro Leitin'),
              film('tools/k7/render-pyramid', 'A hologram over a pyramid, in 3D with Pedro Leitin'),
              img('tools/k7/render-4', 'A screen of green code, close, in 3D with Pedro Leitin'),
              film('tools/k7/render-door', 'A screen at night, by a door, in 3D with Pedro Leitin'),
            ],
          },
          {
            id: 'generators', title: 'Ten generators', cover: 0,
            line: 'Code, clouds, waves, particles, circuit, glitch, sound, grid, sigil, lines.',
            // (his post of 8 December 2025: "It started as a simple code generator, but one idea led to another")
            text: [
              'It started as one generator, for code. Clouds, waves, particles and the rest came one at a time, each because the last one suggested it.',
            ],
            media: [
              scene('tools/k7/code', 'Code, typing'),
              scene('tools/k7/clouds', 'Clouds'),
              scene('tools/k7/waves', 'Waves'),
              scene('tools/k7/circuit', 'Circuit'),
              scene('tools/k7/glitch', 'Glitch'),
              scene('tools/k7/sound', 'Sound'),
              scene('tools/k7/grid', 'Grid'),
              scene('tools/k7/sigil', 'Sigil'),
              scene('tools/k7/lines', 'Lines'),
            ],
          },
          {
            id: 'particles', title: 'Fifty thousand particles', cover: 0,
            line: 'Points under physics, moved by the pointer, a sound or a hand.',
            media: [
              scene('tools/k7/particles', 'Fifty thousand particles, under the pointer'),
              film('tools/kodo7-09', 'A hand, through the camera'),
            ],
          },
          {
            id: 'space', title: 'Space', cover: 0,
            line: 'The planets at J2000, the zodiac, a galaxy and a black hole.',
            media: [
              scene('tools/k7/solar', 'The solar system'),
              scene('tools/k7/constellation', 'Constellation'),
              film('tools/k7/galaxy', 'Galaxy', { whole: true, bleed: true }),
              scene('tools/k7/blackhole', 'Black hole'),
            ],
          },
          {
            id: 'neural', title: 'A brain, to scale', cover: 0,
            line: 'Fifty neurons and six mental states, drawn as they fire.',
            text: [
              'Its sliders start from real values of the cortex, and the panel notes that fifty neurons are one minicolumn, against 86 billion in a brain.',
            ],
            media: [
              scene('tools/k7/neural', 'Euthymia, then mania, then depression'),
            ],
          },
          {
            id: 'geometry', title: 'Geometry, data, ground', cover: 0,
            line: 'Twenty solids, six charts, and terrain swept by a radar.',
            media: [
              scene('tools/k7/objects', 'A Klein bottle, a gyroid, a trefoil knot'),
              scene('tools/k7/charts', 'Charts'),
              scene('tools/k7/terrain', 'Mountains, volcanic, canyon'),
            ],
          },
          {
            id: 'scenes', title: 'Twenty-seven scenes', cover: 0,
            line: 'Presets that combine the rest, named after films, scientists and bands.',
            media: [
              scene('tools/k7/presets', 'Eight scenes, one after another'),
              words('Five families of scenes', [['Atmosphere', 'Tyrell Corp, Nostromo, Kelvin Station, Construct, Kanagawa, Ambient 1, Midnight Rain'], ['Neural', 'Puppet Master, Ava, Cajal, Neural Storm, Quiet Mind'], ['Cosmic', 'Gargantua, Hawking, Kepler, Vangelis, Deep Space, Zodiac, Stellar'], ['Data', 'Data Matrix'], ['Creative', 'Neo-Tokyo, Tesla Coil, Attractor, Kraftwerk, Aphex, Synthwave, Mainframe']], 1.6),
            ],
          },
          {
            id: 'posters', title: 'Sixty-two posters', cover: 0,
            line: 'A3 compositions on a Müller-Brockmann baseline grid.',
            text: [
              'Sixty-two, in six fields, from Heisenberg and Turing to Coltrane and Ando: one sign each, with a few lines in Japanese and English.',
            ],
            media: [
              scene('tools/k7/posters', 'Seven posters, chosen in turn'),
              series('Science, literature', [['poster-heisenberg', 'Heisenberg'], ['poster-fibonacci', 'Fibonacci'], ['poster-turing', 'Turing'], ['poster-borges', 'Borges']], 0, 'tools/k7'),
              series('Philosophy, cinema', [['poster-enso', 'Ensō'], ['poster-wabi-sabi', 'Wabi-sabi'], ['poster-kubrick', 'Kubrick'], ['poster-solaris', 'Solaris']], 1, 'tools/k7'),
              series('Music, architecture', [['poster-coltrane', 'Coltrane'], ['poster-cage', 'Cage'], ['poster-bauhaus', 'Bauhaus'], ['poster-ando', 'Ando']], 2, 'tools/k7'),
            ],
          },
          {
            id: 'skin', title: 'The skin', cover: 0,
            line: 'Fourteen colours, a light mode, CRT glass and a status panel.',
            media: [
              scene('tools/k7/skin', 'Colours and CRT modes'),
            ],
          },
          {
            id: 'made', title: 'How it is made', cover: 0,
            line: 'React, Three.js and GLSL, on one page made to be recorded.',
            text: [
              'I launched it in December 2025, all of it vibe-coded with Lovable. Underneath it is React, TypeScript and Three.js, with GLSL shaders for the 3D modes and the CRT glass.',
            ],
            impact: [['10', 'generators, and five 3D modes'], ['62', 'posters, in six fields'], ['50,000', 'particles at once, under a pointer or a hand']],
            // the device in 3D, a partnership (Braz, 2026-11-27: "os 3ds do kodo7 foi parceria com o Pedro Leitin")
            credits: 'Designed and developed by Braz De Pina. The device and its scenes in 3D, in partnership with Pedro Leitin. Films recorded from kodo7.com in November 2026; the film of a hand and the renders of the device from the earlier KODŌ-7 page; the renders and films of its screens at work from his Instagram.',
            media: [
              img('tools/kodo7', 'The device, in 3D with Pedro Leitin'),
              img('tools/kodo7-02', 'The device, its other side, in 3D with Pedro Leitin'),
              film('work/spiral', 'Spiral'),
              film('work/terrain', 'Terrain'),
              film('work/sphere', 'Sphere'),
            ],
          },
        ],
      },
      {
        // Braz's Behance case for 3TONIC, kept in ~/projects/portfolio-press/cases/tools-3tonic (be-NNN): its films
        // are the 1080p cuts assembled from the saved streams. The tool itself runs live at the head of the case.
        // (2025: his Behance case was published on 8 August 2025, the domain registered on 3 August)
        id: '3tonic', title: '3TONIC', tile: true, scope: 'Instrument · Interface · Code', year: '2025',
        line: 'An instrument for building chords and learning them, coded with AI.',
        media: [],
        chapters: [
          {
            id: 'instrument', title: 'The instrument', cover: 0, tool: '3tonic', thumb: img('tools/3t/132', 'The device on its poster'),
            line: 'Pick notes, hear them, learn what you made.',
            overview: {
              context: 'I wanted beginner musicians to have an easy way into music theory, starting with harmony.',
              role: 'Idea, design and code. My Figma design, rebuilt with AI in Lovable.',
              outcome: 'Live at 3tonic.com, in beta: pick notes, and it names the chord and plays its progressions.',
            },
            media: [
              film('tools/3t/004', 'On a laptop: Select Notes, C major, its progressions'),
              stage('In use, in three places', [['', [
                way('In the browser', screen('tools/3t/016', 'In the browser, beta 1.5', 'desk', [1280, 782], steps(35.5, [[0, 'Select Notes'], [5, 'C, E, G: C major'], [11, 'Again, to Cmaj7'], [18, 'About the chord'], [22, 'Its progressions, played']]))),
                way('On a display', screen('tools/3t/007', 'Typing a chord', 'desk', [1280, 718], steps(28.58, [[0, 'Notes, to Cmaj7'], [7, 'About the chord'], [10, 'Its progressions, played'], [19, 'One of them, read']]))),
                way('On a phone', screen('tools/3t/001', 'On a phone', 'desk', [1280, 1024], steps(12.2, [[0, 'Select Notes'], [1.5, 'F, then B'], [5.5, 'About the chord'], [9, 'A progression, played']]))),
              ]]]),
              img('tools/3t/096', 'Select Notes. Only on desktop'),
            ],
          },
          {
            id: 'device', title: 'The device', cover: 0,
            line: 'The tool as a device, after Teenage Engineering: twelve keys, two dials.',
            text: [
              'Then I designed the hardware it could be: twelve keys, two dials and a screen that names the chord, in the spirit of Teenage Engineering. It exists only as renders.',
            ],
            media: [
              img('tools/3t/042', 'Standing: C major'),
              run('The device, one after another', [
                img('tools/3t/051', 'Front'),
                img('tools/3t/033', 'The dials: 4/4, 120'),
                img('tools/3t/060', 'Metre and tempo'),
                img('tools/3t/069', 'Select Notes'),
                img('tools/3t/078', 'Play'),
                img('tools/3t/087', 'Designed in Goiás, Brazil'),
              ]),
            ],
          },
          {
            id: 'paper', title: 'On paper', cover: 0,
            line: 'Progressions, chord cards, staff paper.',
            text: [
              'The printed pieces teach the same thing away from the screen. There is a poster of the pop and rock progressions, chord cards, and staff paper for writing your own.',
            ],
            impact: [['12', 'notes in two rows'], ['2', 'dials: metre and tempo'], ['1.5', 'the beta, live at 3tonic.com']],
            credits: 'Idea, design and code by Braz De Pina, written with AI. Pictures and films from his Behance page.',
            media: [
              img('tools/3t/114', 'Progressions: pop and rock'),
              img('tools/3t/024', 'A chord card: Cm7♭5'),
              img('tools/3t/105', 'A song card: While My Guitar Gently Weeps'),
              img('tools/3t/123', 'Staff paper, #selectnotes'),
              img('tools/3t/132', 'The device on its poster'),
            ],
          },
        ],
      },
      {
        // gryd8, told from the live site (https://gryd8.com/): its steps, its own note (the "i" panel), its tips and
        // glossary, and the prompts it writes, read on 17 November 2026. Films recorded step by step from the site
        // with its clock held (portfolio-press/cases/gryd8/docs/g8film.mjs); the twelve preset previews cut to their
        // panel. The workshop runs live at the head of the case.
        // (2026: launched in his LinkedIn post of 20 February 2026, the day the domain was registered)
        id: 'gryd8', title: 'gryd8', tile: true, scope: 'Tool · Design systems · Code', year: '2026',
        line: 'A workshop that turns design taste into machine instructions.',
        media: [],
        chapters: [
          {
            id: 'workshop', title: 'A workshop', cover: 0, tool: 'gryd8', thumb: scene('tools/g8/colors', 'Background, primary, secondary, accent'),
            line: 'Pick the design decisions; it writes the prompt.',
            overview: {
              context: 'Many good designers still feel intimidated by coding with AI. I wanted to help with the first step.',
              role: 'Design and code. Built with Claude in VS Code, without a Figma file.',
              outcome: 'A proof of concept at gryd8.com: twelve tools, twelve preset systems, prompts of about 19,000 characters.',
            },
            media: [
              film('tools/g8/intro', 'The first screen, then the first question'),
              flow('gryd8-path', 'The path: eleven steps, a preset or every token', 0.3, 5),
            ],
          },
          {
            id: 'reader', title: 'The reader', cover: 0,
            line: 'Twelve AI tools, and a prompt written for each.',
            text: [
              'Each AI tool wants a different prompt, so the first question is which one you use. For Claude it asks for a single React component; for v0, Tailwind and shadcn/ui.',
            ],
            media: [
              film('tools/g8/tools', 'Twelve tools; Claude'),
              scene('tools/g8/where', 'Where it lives: web app, website, mobile, desktop'),
              words('One choice, four prompts', [['Claude', 'a single React component, inline styles, a short list of imports'], ['Cursor', 'React and TypeScript, a folder of tokens, components by kind'], ['v0', 'Tailwind and shadcn/ui, Next.js conventions'], ['Lovable', 'a full-stack application with routing, ready to deploy']], 1.6),
            ],
          },
          {
            id: 'presets', title: 'Twelve systems', cover: 0,
            line: 'Twelve complete systems, from Swiss to Japanese.',
            media: [
              film('tools/g8/presets', 'Twelve systems, then Swiss', { bleed: true }),
              run('Twelve systems: Swiss to Editorial', [
                img('tools/g8/preset-swiss', 'Swiss'),
                img('tools/g8/preset-brutalist', 'Brutalist'),
                img('tools/g8/preset-glassmorphism', 'Glassmorphism'),
                img('tools/g8/preset-neo-brutalism', 'Neo-Brutalism'),
                img('tools/g8/preset-minimalist', 'Minimalist'),
                img('tools/g8/preset-editorial', 'Editorial'),
              ]),
              run('and Cyberpunk to Japanese', [
                img('tools/g8/preset-cyberpunk', 'Cyberpunk'),
                img('tools/g8/preset-scandinavian', 'Scandinavian'),
                img('tools/g8/preset-retro-futurism', 'Retro-Futurism'),
                img('tools/g8/preset-organic', 'Organic'),
                img('tools/g8/preset-dark-mode', 'Dark Mode'),
                img('tools/g8/preset-japanese', 'Japanese'),
              ]),
              scene('tools/g8/building', 'What are you building?'),
            ],
          },
          {
            id: 'layout', title: 'Layout', cover: 0,
            line: 'Breakpoints, columns, density, gutter and margin.',
            media: [
              scene('tools/g8/custom', 'The long path, in six steps'),
              scene('tools/g8/layout', 'Breakpoints, then densities'),
            ],
          },
          {
            id: 'type', title: 'Type', cover: 0,
            line: 'Twelve families, a modular scale and eight icon libraries.',
            media: [
              scene('tools/g8/type', 'Specimens, a scale, a set of icons'),
            ],
          },
          {
            id: 'colour', title: 'Colour', cover: 0,
            line: 'Thirty-two swatches, four roles, and everything derived from them.',
            media: [
              scene('tools/g8/colors', 'Background, primary, secondary, accent'),
            ],
          },
          {
            id: 'surfaces', title: 'Surfaces', cover: 0,
            line: 'Radius, elevation, borders, and the anatomy of a card.',
            media: [
              scene('tools/g8/surfaces', 'Radius, elevation, borders, cards'),
            ],
          },
          {
            id: 'motion', title: 'Motion', cover: 0,
            line: 'Curves, durations, entrances and page orchestration.',
            media: [
              scene('tools/g8/motion', 'Entrances, then a page in cascade, wave and centre'),
            ],
          },
          {
            id: 'prompt', title: 'The prompt', cover: 0,
            line: 'About 19,000 characters, written from every choice.',
            text: [
              'It opens with the stack and the platform, then hands over the design system with one rule: use only these tokens.',
              'The prompt is a starting point. A good designer takes the output and reshapes it: questions the spacing, adjusts the hierarchy, breaks the grid where it needs breaking.',
            ],
            quote: ['The machine gives you a foundation. You give it a point of view.', 'From gryd8’s own note'],
            media: [
              film('tools/g8/prompt', 'The prompt, from its stack to its tokens'),
              flow('gryd8-prompt', 'Eight decisions and the prompt sections they write', 0.62),
            ],
          },
          {
            id: 'learn', title: 'On the way', cover: 0,
            line: 'Seventeen tips and a glossary of twenty-nine words.',
            text: [
              'Along the way it teaches: seventeen tips on prompting and a glossary of twenty-nine words. I built all of it in Claude and VS Code, with no Figma file. I wanted to see what happens when vibe coding is treated as a real design process.',
            ],
            impact: [['12', 'tools, each written for differently'], ['12', 'complete preset systems, or every token by hand'], ['19,284', 'characters in one generated prompt']],
            credits: 'Designed and built by Braz De Pina, in Claude and VS Code. gryd8 is a proof of concept. Films recorded from gryd8.com in November 2026.',
            media: [
              scene('tools/g8/tips', 'Tips, then the glossary'),
              scene('tools/g8/about', 'The note on the first panel'),
            ],
          },
        ],
      },
    ],
  },
  // Monetization Deck, told from the kit in ~/projects/deck-template (v1.064): its README, AGENTS.md, its nineteen skills
  // (.github/skills), its laws (src/laws), its tools (check, review, canon, publish) and its site (src/site), which the
  // portfolio serves whole at app/depinabraz-utjrgv. Two parts, as Braz asked (2026-11-26): the deck maker and its
  // agent, then the site. Pictures: his three MacBook mockups, the kit's own film of its studio (tools/film.mjs), and two
  // films made here frame by frame: the template deck as a talk (decktalk.mjs) and the site top to bottom
  // (decksite.mjs). The agent is drawn from the kit's own files (deck-flow.json). Sources: portfolio-press/cases/deck.
  // 2026-11-27, "mais uns vídeos para melhorar o case do Monetization deck": his eight films of the studio in use play
  // in a drawn MacBook in The page is the code (DK).
  deck: {
    index: '03',
    name: 'Monetization Deck',
    where: 'Microsoft AI',
    scope: 'AI agent · Product · Site',
    hero: true,
    // The words (2026-11-28, Braz: "textos curtos mas que construam narrativa", never what is on the screen): the
    // problem is the template deck's own thesis ("Nobody ships bad design on purpose. We ship nearly-right design under
    // a deadline"; "quality is a schedule decision rather than a taste one"), the rest from the kit's site, AGENTS.md
    // and src/laws (portfolio-press cases/deck/notes.md). Not on record, and so not said: who wrote the code, how long
    // it took, who uses it.
    description: 'A presentation kit for my Microsoft team: an agent writes the deck from your notes, on a design already decided.',
    meta: [['Role', 'Concept, design, direction'], ['Years', '2026'], ['Status', 'Beta · v1.064'], ['Scope', 'AI agent · Presentation engine · Studio · Site']],
    sections: [
      {
        id: 'deck', title: 'Monetization Deck', cover: 0, thumb: film('deck/m/air', 'The studio, with the template deck open'),
        line: 'A deck kit where an agent writes on a design already decided.',
        overview: {
          context: 'Under a deadline, a deck comes out nearly right, and each one decides its type, grid and colour again.',
          role: 'Concept, design and direction, for Microsoft Advertising & Monetization.',
          outcome: 'A kit you open in VS Code. Drop in your notes and an agent returns a finished deck, checked against six laws.',
        },
        // (Braz, 2026-11-28: "usado pelo time de forma em geral por PMs e pessoas que não possuem uma proficiência visual
        // na construção de decks")
        text: [
          'My team uses it now, mostly PMs and people without a visual background. They work on what the deck says, and the design is already there.',
        ],
        media: [
          film('deck/m/air', 'The studio, with the template deck open'),
        ],
      },
      {
        id: 'talk', title: 'A deck, as a talk', cover: 0,
        line: 'Sixty-seven pages, written as a talk somebody could give.',
        text: [
          'The template is a real talk: sixty-seven pages arguing that design quality is a schedule decision more than a taste one. Every kind of page the kit has appears in it. A page holds only its content; size, colour and position come from the kit.',
        ],
        media: [
          stage('The template deck, page by page, with its own entrances', [['', [
            way('Design that holds up', screen('deck/talk', 'Design that holds up', 'desk', [1920, 1080], steps(42.13, [[0, 'Cover'], [2.63, 'Contents'], [5.27, 'Statement'], [7.9, 'Full bleed'], [10.53, 'Ranked bars'], [13.17, 'Half picture'], [15.8, 'Run-on'], [18.43, 'Donut'], [21.07, 'Three pictures'], [23.7, 'Masthead'], [26.33, 'The ramp'], [28.97, 'A family of colours'], [31.6, 'Funnel'], [34.23, 'Gauge'], [36.87, 'Full bleed, again'], [39.5, 'Closing']]))),
          ]]], { count: '16 of 67 pages · 42 s' }),
        ],
      },
      {
        id: 'agent', title: 'Your notes are the request', cover: 0,
        line: 'Drop in your notes and say nothing.',
        text: [
          'There is no prompt to write. Whatever you drop in the folder is the request: rough notes, a document, last year’s deck. The agent works out the argument, writes the pages, checks them, and hands back an address where the deck is already running.',
        ],
        media: [
          flow('deck-run', 'From notes to a folder, in the kit’s own files', 0.5, 7),
          flow('deck-done', 'From a folder to an address: the source read, the page measured', 0.5, 7),
        ],
      },
      {
        id: 'skills', title: 'Nineteen skills', cover: 0,
        line: 'The design system, written for the agent.',
        text: [
          'The design system is written for the agent, as nineteen short skills. Each one answers a single question, like which kind of page a thought needs or where it sits on the grid. VS Code loads a skill only when its question comes up.',
        ],
        media: [
          words('Nineteen skills, in four families', [['The argument', 'narrative, page kinds'], ['The look', 'grid, chrome, typography, palette, imagery, charts, motion, icons'], ['The work around it', 'new, studio, canon, publish, Figma, film, the kit'], ['The wider system', 'Fluent Flex, Fluent icons']], 1.9),
        ],
      },
      {
        id: 'laws', title: 'Six laws', cover: 0,
        line: 'One check reads the code; the other measures the page.',
        text: [
          'Reading the code can’t tell you whether a page looks right. So the kit opens every page in a browser and measures it against six laws: nothing leaves the page, two pieces of text never touch. A deck is done when nothing breaks them.',
        ],
        media: [
          words('Six laws, every page measured against them', [['Nothing leaves the page', 'breaks it'], ['Two pieces of text never touch', 'breaks it'], ['A line stops before it is too long to return from', 'weakens it'], ['A wrapped line never ends on a single word', 'weakens it'], ['Text is legible against what it sits on', 'breaks it'], ['A page speaks in a few voices, not many', 'weakens it']], 1.9),
        ],
      },
      {
        id: 'studio', title: 'Edit on the page', cover: 0,
        line: 'Change it on the page, and the file changes.',
        text: [
          // (Braz, 2026-11-28: the studio is there to "facilitar edição de deck sem precisar sempre vibecodar e gastar tokens")
          'Somebody always wants to change one word, and that shouldn’t cost a prompt and tokens every time. In the studio you fix it on the page, and the edit is written into the deck’s source. One command sends the deck to Figma as editable pages.',
        ],
        media: [
          film('deck/studio', 'The studio, filmed by the kit: a headline rewritten, a picture swapped', { bleed: true }),
          stage('The studio in use: words, a chart, a picture, motion, colour, the order, Figma', [['', DK]], { count: '8 flows · 2:18' }),
          flow('deck-canon', 'An edit, and where it goes', 0.5, 7),
        ],
      },
      {
        id: 'site', title: 'The site', cover: 0,
        line: 'A page that does what it describes.',
        text: [
          'The site sells the kit by using it. Its films were shot by the kit’s own camera tool, and the demos on the page are the real engine running.',
        ],
        media: [
          film('deck/m/front', 'The site, from the studio to the download', { bleed: true, arrive: true }),
          stage('The site, top to bottom', [['', [
            way('Desk', screen('deck/site', 'Desk, 1440 × 900', 'desk', [1440, 900], scroll(13423, 900, [0, 1385, 2114, 6362, 7265, 8569, 9317, 10061, 11270],
            [[2.6, 0, 0], [2.4, 0, 1385], [2.6, 1385, 1385], [1.6, 1385, 2114], [1.2, 2114, 2114], [10, 2114, 5462], [1.4, 5462, 6362], [2.6, 6362, 6362], [1.6, 6362, 7265], [3.4, 7265, 7525], [1.2, 7525, 7525], [1.6, 7525, 8569], [2.2, 8569, 8569], [1.4, 8569, 9317], [2.4, 9317, 9317], [1.4, 9317, 10061], [3, 10061, 10361], [1.8, 10361, 11270], [3.2, 11270, 12523], [2.4, 12523, 12523]],
            ['Say what you mean', 'Ask for the deck', 'You change the page', 'A repertoire', 'In Figma', 'Try the template', 'Take the whole thing', 'How you use it', 'What is in the download']))),
          ]]], { count: '1 page · 50 s' }),
          film('deck/m/stand', 'The thesis, edited where it is read', { bleed: true }),
        ],
      },
      {
        id: 'moving', title: 'Still moving', cover: 0,
        line: 'In beta, and updated every week.',
        text: [
          'It is in beta and changes often. A deck you made stays your own folder, and an update never reaches into it. The site lists what is still missing: two chart kinds, a rebuilt picture window, and a few edits the studio still hands to the agent.',
        ],
        impact: [['19', 'skills an agent reads before it writes a page'], ['171', 'page layouts, across the kinds a deck needs'], ['6', 'laws every page is measured against']],
        credits: 'Conceived, designed and directed by Braz De Pina for Microsoft Advertising & Monetization, on Fluent Flex. The studio’s film shot by the kit’s own camera; the studio in use filmed by him; the template deck and the site filmed frame by frame for this page; the agent drawn from the kit’s own files.',
        media: [],
      },
    ],
  },
  // An AI agent of Braz's own: the case is the agent, Studio B (KUROKO 01 in public), and what it made; the site is
  // one of its products. Facts from the installed agent (its files in VS Code's prompts folder and ~/.studio-b, read,
  // never changed), the products' own files and records, and the site's source record
  // (studio-b-landing/kuroko-01/SOURCES.md); captures, films and stills in portfolio-press/cases/kuroko. The flows
  // are drawn from the agent's files and from Kizami 16's record (src/kuroko-flow.json).
  kuroko: {
    index: '04',
    name: 'KUROKO 01',
    where: 'Personal',
    // The words (2026-11-28, Braz: "textos curtos mas que construam narrativa", never what is on the screen): the
    // story is the working paper's (public/paper/kuroko-01, its sections 1, 3, 4 and 6, from the installation's own
    // records): the first version's twenty-two apps and what the audit of 7 September found, the structure that
    // answered it, the contract, the gates, what it learns, what it made, and what is not proven yet.
    description: 'A studio of AI agents I designed: one director and nineteen specialists that design and build apps inside VS Code.',
    meta: [['Role', 'Concept, design, direction'], ['Years', '2026'], ['Scope', 'AI agent · Apps · Site']],
    // It opens on the agent at work, from its own record, whole under its head.
    hero: true,
    sections: [
      {
        id: 'studio', title: 'The agent', cover: 0, thumb: { ...scene('kuroko/constellation-ink', 'Kizami 16’s 49 delegations, in order'), da: 16 / 9 }, // in ink, its lines in paper (Braz, 2026-11-28: "inverta a cor do thumb do KUROKO, o branco meio que deixa sem contraste a tela"); the paper original is kuroko/constellation paper: 'paper/kuroko-01/index.html',
        line: 'An AI agent that works as a design studio.',
        // (the audit, the paper's Table 1: a navigation stack over a list at eleven identical sites, one .tint() per
        // app, no bundled font in any project)
        overview: {
          context: 'My first agent made twenty-two apps. An audit found one layout copied eleven times and the system font everywhere.',
          role: 'Concept, design and direction. The agents are text files that GitHub Copilot runs in VS Code.',
          outcome: 'Studio B 2.10, public as KUROKO 01: a director, nineteen specialists, three apps built from the first line, and a site.',
        },
        media: [
          replay('kizami', 'The agent making Kizami 16: 49 delegations, replayed'),
        ],
      },
      {
        id: 'editor', title: 'A different structure', cover: 0,
        line: 'Twenty agent files, run by Copilot in VS Code.',
        // (the paper, section 1: "The response was not a better prompt but a different structure"; section 4.1: from
        // the first master prompts on 7 September 2026 to version 2.10 on the 9th)
        text: [
          'A better prompt wouldn’t fix it, so I changed the structure. A director reviews the work and keeps the record; nineteen specialists each get one written task. The whole studio is text files, and it went from the first prompt to version 2.10 in three days.',
        ],
        media: [
          flow('kuroko-run', 'Three ways a message goes', 0.5, 7),
          words('Ten principles, the whole studio in one page', [['A product exists because it deserves to', 'a thesis someone could disagree with'], ['The accent is shared', 'the language is the product’s own'], ['Structure before style', 'the map and lo-fi skeletons come first'], ['No document names missing files', 'tokens, fonts and grid exist as code first'], ['Nothing claimed that was not seen', 'unseen states are not_run'], ['Type is measured, space is counted', 'words carry state'], ['Colour is a code', 'fields, not tints'], ['Names are designations', 'one Japanese word and a number with a reason'], ['The critic judges by evidence', 'no score is ever a target'], ['Accessibility is never traded', 'finished when it is proven']], 1.6),
        ],
      },
      {
        id: 'works', title: 'One task', cover: 0,
        line: 'The director assigns, and only the director keeps the record.',
        // (the paper, 4.3: "A worker that cannot meet its acceptance conditions returns blocked; it does not lower
        // the bar"; 4.4: concurrent workers share one terminal, so at most three, one holding the build)
        text: [
          'Every task is a written contract: what the specialist may read, what it may change, and what would make the work pass. If it can’t pass, it reports blocked and the bar stays where it was. Three work at once at most, because they share one terminal.',
        ],
        media: [
          flow('kuroko-task', 'One task, three ways it ends', 0.5, 7),
        ],
      },
      {
        id: 'gates', title: 'Structure before style', cover: 0,
        line: 'Structure first, then one finished screen, then the rest.',
        // (the audit: "Art direction written but never checked against code"; the paper, 4.4: the five gates, the
        // critic reading the specimen cold, before the brief)
        text: [
          'The first version wrote art direction the code never followed. So the order is fixed. Structure comes first, in grey, then the visual language as code, then one difficult screen judged by a critic who hasn’t read the brief. Only then does it spread to the other screens.',
        ],
        media: [
          flow('kuroko-gates', 'Kizami 16 through the gates, from its own files', 0.5, 7),
          stage('Kizami 16 at three gates: grey, one real screen, every screen', [['', [
            shots('In grey: the structure', [['kuroko/s/ui-kz-lofi-tracks', 'Four tracks'], ['kuroko/s/ui-kz-lofi-bass', 'Bass, open'], ['kuroko/s/ui-kz-lofi-step', 'A note added']]),
            shots('Gate 4: the specimen', [['kuroko/s/kz-spec-empty', 'Untitled'], ['kuroko/s/kz-spec-populated', 'Night sequence'], ['kuroko/s/kz-spec-selected', 'A step selected'], ['kuroko/s/kz-spec-synth', 'Synth'], ['kuroko/s/kz-spec-editor', 'The editor']]),
            shots('Gate 5: every screen', [['kuroko/s/kz-final-release', 'Release'], ['kuroko/s/kz-final-mix', 'Mix'], ['kuroko/s/kz-final-projects', 'Projects'], ['kuroko/s/kz-final-export', 'Export']]),
          ]]], { count: '3 gates · 12 screens' }),
        ],
      },
      {
        id: 'memory', title: 'What it learns', cover: 0,
        line: 'A correction becomes a rule only when the director keeps it.',
        text: [
          'A rule I state for the whole studio counts at once. A pattern it infers on its own needs three separate decisions, on at least two products, before the director keeps it.',
        ],
        media: [
          flow('kuroko-memory', 'What the agent learns', 0.5, 7),
        ],
      },
      {
        id: 'apps', title: 'What it made', cover: 0,
        line: 'Four apps, filmed in use.',
        // ("sotaque sem uniforme", his own phrase for the studio's canon; the paper, 4.5: twelve laws, a product may
        // override at most two, each with a reason)
        text: [
          'Three apps came out of it from the first line, and a fourth, already under way, was finished with it. The studio gives its products an accent without a uniform: each may break two of its twelve laws, with a reason on record.',
        ],
        media: [],
      },
      {
        // Each app its own part (he refused the row of icons as a way to choose one): its iPhone 18 held in a hand across
        // the window, then its flows on the stage, filmed on an iPhone 17 Pro (2026-11-27, "novos kizami clips … com um
        // mockup para enriquecer"), the phone at the size of a hand, its first flow playing
        id: 'kizami', title: 'Kizami 16', cover: 0,
        line: 'Composes a phrase on four tracks.',
        // (the paper, 6.1: the request, "like a GarageBand… with something of Teenage Engineering"; 109 core checks
        // and 43 on the editor; "blocked on one item: physical recording verification")
        text: [
          'I asked for a portable music studio, something like GarageBand with a little Teenage Engineering in it. The studio narrowed that to four tracks and sixteen steps and built it in 49 delegations. It passes 152 simulator checks and is still marked blocked: nobody has recorded on a real iPhone.',
        ],
        media: [
          film('kuroko/m/kizami', 'Kizami 16 in hand', { bleed: true }),
          stage('Kizami 16, in use', [['Kizami 16', [
            kz('The loop', '01', 8.03, [[0, 'A phrase on sixteen steps'], [1.55, 'Play the loop'], [7.08, 'Stop']]),
            kz('Compose a phrase', '02', 14.4, [[0, 'The phrase so far'], [0.77, 'Pick a step'], [1.27, 'Add a note'], [1.98, 'Three more notes'], [8.05, 'Play the phrase'], [13.45, 'Stop']]),
            kz('A chord', '03', 10.43, [[0, 'The synth phrase'], [1.07, 'Pick the chord on step 1'], [2.28, 'Up an octave'], [3.38, 'Down to its three notes'], [5.85, 'C4 up to D4'], [9.2, 'Hear the chord']]),
            kz('Four tracks', '04', 10.1, [[0, 'The synth track'], [0.87, 'Microphone'], [2.25, 'Back to the synth'], [3.45, 'Bass'], [4.63, 'Drums'], [6.02, 'Swipe back to the synth']]),
            kz('Drums', '05', 10.97, [[0, 'The drum pattern'], [0.77, 'Add a hat'], [1.35, 'Four more hats'], [3.23, 'Snares on 14 and 16'], [4.62, 'Play the loop'], [10.02, 'Stop']]),
            kz('Bass', '06', 15.03, [[0, 'The bass line'], [0.77, 'Notes on steps 3 and 7'], [3.22, 'A2 on step 11'], [3.92, 'Slide the keys to A'], [8.8, 'Play the loop'], [14.08, 'Stop']]),
            kz('Bars', '07', 16.1, [[0, 'Bar 1 of 2'], [1.2, 'Bar 2 and back'], [4.33, 'Slide to bar 2'], [6.73, 'Down to the bar tools'], [10.88, 'Duplicate the bar twice'], [13.4, 'Back up to bar 4 of 4']]),
            kz('Copy a bar', '08', 15.77, [[0, 'Bar 1 of 2'], [1.15, 'Down to the bar tools'], [5.25, 'Copy bar 1'], [10.38, 'Replace bar 2'], [11.48, 'Back to the top'], [14.02, 'Bar 2 is now a copy']]),
            kz('Tempo', '09', 9.27, [[0, 'The phrase at 96 BPM'], [0.77, 'Up to 104 BPM'], [3.93, 'Play at 104'], [8.32, 'Stop']]),
            kz('Shape a note', '10', 11.2, [[0, 'The phrase'], [1.17, 'Down to the note'], [4.63, 'G4 up to A4'], [6.7, 'A longer gate'], [7.9, 'More velocity'], [9.97, 'Hear it']]),
            kz('Undo', '11', 6.2, [[0, 'The synth phrase'], [0.67, 'Pick a step'], [1.2, 'Stack three notes'], [3.33, 'Undo'], [4.07, 'Undo again'], [4.82, 'Back to an empty step']]),
            kz('Mix', '12', 8.8, [[0, 'The phrase'], [0.77, 'Open the mix'], [2.73, 'Synth up'], [4.87, 'Bass muted'], [6.23, 'Bass back on'], [7.25, 'Back to the phrase']]),
            kz('Keep and export', '13', 9.4, [[0, 'Unsaved changes'], [0.78, 'Open projects'], [2.72, 'Save on the phone'], [4.37, 'Export a WAV'], [7.87, 'Back to the phrase']]),
            kz('Larger text', '14', 18.5, [[0, 'The synth in larger text'], [1.28, 'Steps grouped by beat'], [6.9, 'Beats 3 and 4'], [10.15, 'Down to step 7'], [12.82, 'Down to the note'], [17.25, 'G4 up to G#4']]),
          ]]]),
        ],
      },
      {
        id: 'yurumi', title: 'Yurumi 01', cover: 0,
        line: 'Replans a day around a booking that cannot move.',
        text: [
          'A travel day planner. When you run late, it replans the visits around the one booking that can’t move. You see the new day before you accept it, and you can undo.',
        ],
        media: [
          film('kuroko/m/yurumi', 'Yurumi 01 in hand', { bleed: true }),
          stage('Yurumi 01, in use', [['Yurumi 01', [
            yu('The day', '01', 11.8, [[0, 'The day, five minutes to spare'], [1.67, 'Down to the visits'], [5.02, 'Down to the day ruler'], [8.45, 'Back to the top']]),
            yu('Log a delay', '02', 6.87, [[0, 'The day, five minutes to spare'], [1.6, 'Running late'], [3.22, 'Thirty minutes'], [4.52, 'Saved: twenty-five minutes late']]),
            yu('Preview and apply', '03', 10.33, [[0, 'Twenty-five minutes late'], [1.58, 'Preview the change'], [3.78, 'Down to the choice'], [7.77, 'Apply']]),
            yu('Undo', '04', 4.27, [[0, 'The day, ten minutes to spare'], [1.72, 'Undo: the order as it was']]),
            yu('Booking in focus', '05', 12.2, [[0, 'The 12:00 booking'], [1.6, 'View the booking'], [3.8, 'Down to the visits'], [7.03, 'Back up to the booking'], [10.43, 'Close the booking']]),
            yu('Choose a day', '06', 9.77, [[0, 'The first day'], [1.5, 'Choose a day'], [3.38, 'The second day'], [5.93, 'Choose again'], [7.62, 'The third day']]),
            yu('The day ruler', '07', 10.77, [[0, 'The day ruler'], [1.52, 'Drag to Friday 11 September'], [5.22, 'Drag back to Wednesday 9 September'], [9.42, 'Next day, Thursday 10 September']]),
            yu('The map', '08', 14.8, [[0, 'The day'], [1.38, 'Open the map'], [4.57, 'Museu Nacional de Arte Antiga'], [9.85, 'Transit'], [11.6, 'Drive'], [13.35, 'Walk again']]),
            yu('Complete a visit', '09', 5.83, [[0, 'Mercado da Ribeira is next'], [1.5, 'Complete the visit'], [3.27, 'Confirm']]),
            yu('Places', '10', 9.93, [[0, 'Ten saved places'], [1.43, 'Open Mercado da Ribeira'], [3.03, 'Down to the scheduled places'], [6.42, 'Down to the day 2 places']]),
            yu('Place categories', '11', 8.4, [[0, 'Places, all categories'], [1.32, 'Open the categories'], [3, 'Museums only'], [5.03, 'Search Apple Maps'], [6.95, 'Back to saved places']]),
            yu('Bookings', '12', 10.8, [[0, 'Bookings'], [1.07, 'Down to 10 and 11 Sep'], [4.47, 'Down to the last booking'], [8.45, 'Open the day, 11 Sep']]),
            yu('Trips and settings', '13', 14.6, [[0, 'Your trips'], [1.07, 'Down the trip and back'], [7.68, 'Settings'], [9.7, 'Clock, 24 or 12 hour'], [11.47, 'Keep 24 hour'], [13.15, 'Close settings']]),
            yu('New trip', '14', 14.2, [[0, 'Your trips'], [1.32, 'New trip'], [3.33, 'Start date'], [5.38, 'Starts 28 Nov'], [10.2, 'End date'], [12.25, 'Ends 30 Nov']]),
            yu('Edit a visit', '15', 17.83, [[0, 'The day'], [0.87, 'Down to the visits'], [4.38, 'Edit Mercado da Ribeira'], [6.65, 'Queue range off and on'], [9.88, 'Down the sheet and back'], [16.18, 'Close']]),
            yu('Dark mode', '16', 12.23, [[0, 'The day in dark mode'], [1.37, 'Down to the visits'], [4.9, 'Back to the top'], [8.58, 'Places'], [10.57, 'Bookings']]),
            yu('Larger text', '17', 11.73, [[0, 'The day in larger text'], [1.37, 'Down to the booking'], [4.73, 'Arrival 11:45, check-in 11:50'], [8.03, 'Down to the check-in timeline']]),
            yu('Four tabs', '18', 8.3, [[0, 'Day'], [1.52, 'Places'], [3.3, 'Bookings'], [5.07, 'Trips'], [6.83, 'Back to the day']]),
          ]]]),
        ],
      },
      {
        id: 'awase', title: 'Awase 2', cover: 0,
        line: 'Keeps a feeling in a private journal.',
        text: [
          'A private journal for feelings. Instead of filling in a form, you place the feeling in a field of particles, then refine it with a word if you want one.',
        ],
        media: [
          film('kuroko/m/awase', 'Awase 2 in hand', { bleed: true }),
          stage('Awase 2, in use', [['Awase 2', [
            aw('The particle field', '01', 11.97, [[0, 'The field'], [2.27, 'Hold the field'], [5.17, 'Move toward pleasant'], [7.82, 'Move toward calm'], [10.02, 'Let go']]),
            aw('Keep a feeling', '02', 17.3, [[0, 'The field'], [1.28, 'Hold the field'], [5.33, 'Refine'], [7.33, 'A word'], [11.75, 'Keep private'], [14.65, 'In the journal']]),
            aw('Refine a feeling', '03', 20.4, [[0, 'The field'], [0.98, 'Hold the field'], [4.98, 'Refine'], [12.17, 'Slide to neutral'], [15.73, 'Not sure of activation'], [18.55, 'Done']]),
            aw('Share a feeling', '04', 16.33, [[0, 'The field'], [4.42, 'Share feeling'], [7.05, 'Visible details'], [8.98, 'Without activation'], [12.55, 'Circle text post'], [14.6, 'The card']]),
            aw('A week of moments', '05', 10.67, [[0, 'The journal'], [1.27, 'Down the week'], [4.28, 'To the weekend'], [7.3, 'Peaceful, Friday evening']]),
            aw('Open a moment', '06', 12.5, [[0, 'The journal'], [1.5, 'Proud, Wednesday afternoon'], [3.8, 'Share, edit or delete'], [7.23, 'Back to the top'], [10.67, 'Back to the journal']]),
            aw('Search the journal', '07', 8.63, [[0, 'The journal'], [1.4, 'Search'], [3.87, 'New, 2 moments'], [5.98, 'Curious, Saturday morning']]),
            aw('Add a note', '08', 15.93, [[0, 'Tired, Wednesday night'], [1.38, 'Edit'], [3.85, 'Down to the note'], [8.33, 'A private note'], [13.28, 'Save']]),
            aw('Pause the field', '09', 8.4, [[0, 'The field'], [2.48, 'Pause the field'], [5.55, 'Resume']]),
            aw('Preferences', '10', 17.8, [[0, 'Your choices'], [1.32, 'Preferences'], [3.37, 'Your focus'], [5.13, 'Find words, make space'], [12.4, 'Listening as support'], [15.97, 'Preferences saved']]),
            aw('Support', '11', 12.57, [[0, 'The field'], [1.58, 'Get support'], [3.82, 'Choose a country'], [8.18, 'Numbers for Brazil'], [10.83, 'Done']]),
            aw('Four tabs', '12', 9.6, [[0, 'Today'], [1.92, 'Journal'], [3.93, 'Circle'], [5.9, 'You'], [7.85, 'Back to Today']]),
            aw('Larger text', '13', 13.03, [[0, 'The journal'], [1.37, 'Calm, Thursday morning'], [4.12, 'Tired, Wednesday night'], [6.87, 'Proud, Wednesday afternoon'], [9.65, 'Restless, Tuesday evening']]),
            aw('Reduced motion', '14', 8.2, [[0, 'A still field'], [1.4, 'Hold the field'], [4.48, 'Move toward calm'], [6.58, 'Let go']]),
          ]]]),
        ],
      },
      {
        id: 'dos', title: 'Dos', cover: 0,
        line: 'A reading app with a poster for every book.',
        text: [
          'DOS, my reading app, was already under way when the studio began. I finished and improved it with the studio. It has a case of its own.',
        ],
        media: [
          film('dos/m/sprint', 'Dos in hand: a sprint started from Today', { bleed: true }),
          stage('Dos, in use', [['Dos', [D17.today, D17.sprint, D17.pages, D17.plan, D17.library, D17.explore, D17.club, D17.studio]]]),
        ],
      },
      {
        id: 'site', title: 'The site', cover: 0, tool: 'kuroko',
        line: 'A site that shows the agent at work.',
        // (the paper, 7: the graph "an authored dependency model", the films recordings, "no live AI calls")
        text: [
          'The site follows one real request, from a sentence to a working instrument. It labels what it shows: the graph is a model, the films are recordings, and no agent is called while you watch.',
        ],
        media: [
          stage('The site on desk, tablet and iPhone, on one clock', [['', [
            way('Desk', screen('kuroko/scroll-desk', 'Desk, 1440 × 900', 'desk', [1440, 900], scroll(13998, 900, [0, 768, 2658, 4548, 6438, 13098],
            [[2.4, 0, 0], [2.6, 0, 768], [2.2, 768, 768], [5, 768, 1758], [2, 1758, 2658], [2.4, 2658, 2658], [5, 2658, 3648], [2, 3648, 4548], [5, 4548, 5538], [2.6, 5538, 6726], [3, 6726, 6726], [1.8, 6726, 7878], [3, 7878, 7878], [1.8, 7878, 9030], [3, 9030, 9030], [1.8, 9030, 10182], [3, 10182, 10182], [1.8, 10182, 11334], [3, 11334, 11334], [3, 11334, 13098], [2.6, 13098, 13098]]))),
            way('Tablet', screen('kuroko/scroll-tab', 'Tablet, 834 × 1194', 'tab', [834, 1194], scroll(18614, 1194, [0, 1062, 3569, 6077, 8584, 17420],
            [[2.4, 0, 0], [2.6, 0, 1062], [2.2, 1062, 1062], [5, 1062, 2375], [2, 2375, 3569], [2.4, 3569, 3569], [5, 3569, 4882], [2, 4882, 6077], [5, 6077, 7390], [2.6, 7390, 8966], [3, 8966, 8966], [1.8, 8966, 10495], [3, 10495, 10495], [1.8, 10495, 12023], [3, 12023, 12023], [1.8, 12023, 13551], [3, 13551, 13551], [1.8, 13551, 15080], [3, 15080, 15080], [3, 15080, 17420], [2.6, 17420, 17420]]))),
            way('iPhone', screen('kuroko/scroll-phone', 'iPhone, 393 × 852', 'phone', [393, 852], scroll(13252, 852, [0, 728, 2517, 4306, 6096, 12400],
            [[2.4, 0, 0], [2.6, 0, 728], [2.2, 728, 728], [5, 728, 1665], [2, 1665, 2517], [2.4, 2517, 2517], [5, 2517, 3454], [2, 3454, 4306], [5, 4306, 5243], [2.6, 5243, 6369], [3, 6369, 6369], [1.8, 6369, 7459], [3, 7459, 7459], [1.8, 7459, 8550], [3, 8550, 8550], [1.8, 8550, 9640], [3, 9640, 9640], [1.8, 9640, 10731], [3, 10731, 10731], [3, 10731, 12400], [2.6, 12400, 12400]]))),
          ]]], { clock: true, count: '1 page · 3 screens · 59 s' }),
          scene('kuroko/system', 'The nineteen specialists, as the site draws them'),
          scene('kuroko/ai', 'The page as a machine reads it'),
        ],
      },
      {
        id: 'unfinished', title: 'Unfinished', cover: 0, paper: 'paper/kuroko-01/index.html',
        line: 'In development, with what is not proven yet written down.',
        // (the paper, 5 and 9: 220 delegations over twelve missions; one practitioner; simulator only)
        text: [
          'It is a research project and I am its only user so far. No app has run on a physical device yet. The studio keeps its own list of what it can’t prove: of 45 capabilities, 27 are verified.',
        ],
        impact: [['19', 'specialists under one director'], ['220', 'delegations on record, across twelve missions'], ['3', 'days from the first prompt to version 2.10']],
        credits: 'Conceived, designed and directed by Braz De Pina. Studio B runs as custom agents in VS Code with GitHub Copilot. The replay and the flows are drawn from the agent’s own files and records; the films are recordings of the apps and the site.',
        media: [
        ],
      },
    ],
  },
  // A robot, told from Braz's Behance page as he saved it (portfolio-press/cases/a79, bh-NNN, in the page's
  // order). Every fact is read from the pictures: the software in the screenshots, the names of the parts and the
  // layers, the dates on their clocks (July and November 2024), the takes in Cinema 4D. His part, in his own
  // words, and the film at the head of the page (Vimeo) are still to come. The clay and paint pairs and the trunk's
  // layers are drawn again (a79.ts); the portraits hang as three that change in place; the capture of Cartwheel's own
  // site (bh-337: someone else's page, a cartoon on white) and the two split pictures (the cut does their work) are
  // kept in the manifest, hung nowhere.
  a79: {
    index: '05',
    name: 'A_79',
    tone: 'ink',
    // The credits and how it was made are his own: the Behance page as a search showed it (2026-11-28), then his own
    // account, sent on 2026-11-28 (docs/research/a79-2026-11-29.md: how Cartwheel came to him, the rigid first robot,
    // Cleiton's surface for a robot that tests movement, Pedro's scenes in Cinema 4D, the credits as he gives them).
    description: 'A robot I modelled for fun and made to move with Cartwheel, then finished with two friends.',
    meta: [['Role', 'Creative direction, robot modelling'], ['Years', '2024'], ['Scope', 'Model · Surface · Light · Motion']],
    sections: [
      {
        id: 'robot', title: 'A_79', cover: 0, thumb: img('a79/329', 'Close, in the sun'),
        line: 'A robot I modelled and directed, animated with Cartwheel.',
        overview: {
          context: 'I had a robot I’d modelled for fun, and I knew nothing about rigging or animation.',
          role: 'Creative direction and the robot’s model, with Pedro Leitin and Cleiton Hendges.',
          outcome: 'A short film, portraits and shots in a lab. What began as a quick test became a whole project.',
        },
        media: [
          film('a79/321', 'In the lab, under its own name'),
          img('a79/329', 'Close, in the sun'),
        ],
      },
      {
        id: 'dark', title: 'In the dark', cover: 0,
        line: 'First, the shape and how it moves.',
        text: [
          'Jonathan, Cartwheel’s co-founder and CEO, showed me his platform. I described each move in words, downloaded it as an animation file and brought it into Blender. A walk, a turn, a crouch and a leap all began as a sentence.',
        ],
        media: [
          film('a79/001', 'The same walk twice: on concrete, and in the dark'),
          film('a79/009', 'Guard up'),
          film('a79/014', 'A crouch, and back'),
          film('a79/045', 'Blue light across the joints'),
          film('a79/053', 'A hand, in blue light'),
          film('a79/061', 'Red lights in the chest'),
          film('a79/069', 'A walk, and a leap', { bleed: true }),
        ],
      },
      {
        id: 'model', title: 'The model', cover: 0,
        line: 'Rigid joints first, then a body that bends.',
        text: [
          'The first version had rigid joints, and they held back what Cartwheel’s skeleton could do. We made the shape rounder and looser, and the moves came out smoother, closer to something alive. I modelled it in parts, each numbered and named.',
        ],
        media: [
          film('a79/019', 'The model in Cinema 4D, part by part'),
        ],
      },
      {
        id: 'surface', title: 'The surface', cover: 0,
        line: 'The marks of a robot made to test movement.',
        text: [
          'A robot built to test movement would fall often, and the falls had to show. Cleiton Hendges painted it in Substance 3D Painter with scratches, worn paint and dirt in the seams. The name is painted on the visor by hand, so it wears with the paint.',
        ],
        media: [
          scene('a79/077', 'Baking the neck, at 4096'),
          scene('a79/085', 'The trunk, layer by layer'),
          flow('a79-layers', 'The trunk’s layers, from the metal up', 0.74, 6),
          scene('a79/093', 'The head, half painted'),
          scene('a79/102', 'The head, rendered in the painter'),
          scene('a79/111', 'An arm'),
          img('a79/131', 'The maps of one part'),
          film('a79/119', 'The trunk, turning'),
          film('a79/124', 'The head, turning'),
          flow('a79-paint', 'Clay and paint: one body, two cameras', 0.42, 7),
        ],
      },
      {
        id: 'light', title: 'Portraits', cover: 0,
        line: 'On grey, in the dark, among leaves, in water.',
        text: [
          'Pedro Leitin took it into Cinema 4D, his tool of choice, and built the scenes: a grey studio, darkness, leaves, water. He lit them to feel natural and alive, and used proxies so the heavy scenes still rendered fast.',
        ],
        media: [
          series('On grey', [['147', 'Head and shoulders'], ['138', 'The lens, turned'], ['156', 'The visor, from above'], ['165', 'Half length'], ['174', 'Standing']], 0, 'a79'),
          series('The light turned down', [['201', 'In the dark'], ['210', 'The red slit'], ['219', 'The visor, in the dark'], ['228', 'Almost nothing'], ['237', 'Among leaves']], 1, 'a79'),
          series('In water', [['246', 'Kneeling in water'], ['256', 'In muddy water'], ['266', 'In water, on white']], 2, 'a79'),
        ],
      },
      {
        id: 'lab', title: 'In the lab', cover: 0,
        line: 'Motion from Cartwheel, in a lab full of sun.',
        text: [
          // (the takes panel of a79/292: fourteen takes under Main, S01 to S15 with gaps, then BOSSA and BREAK)
          'The lab shots put it together, fourteen takes set up in Cinema 4D. Then I started thinking about Unreal or Unity, even VR. With the moves in Blender, the robot could leave the film for something interactive.',
        ],
        impact: [['3', 'people: the model and direction, the look and animation, the textures'], ['14', 'takes of motion, set up in Cinema 4D'], ['4096', 'pixels a side, the maps baked for each part']],
        credits: 'Creative direction and robot modelling: Braz De Pina. Art direction, look development, environment design and animation: Pedro Leitin. Robot texturing: Cleiton Hendges. Rigged by Cartwheel. Made in Blender, Cinema 4D with Redshift, and Adobe Substance 3D Painter. Pictures and films from the Behance page; the clay and the layers drawn again for this site.',
        media: [
          scene('a79/292', 'The takes, in Cinema 4D'),
          film('a79/300', 'The head, close'),
          film('a79/305', 'Across the lab'),
          film('a79/313', 'Against the windows', { bleed: true }),
        ],
      },
    ],
  },
  // DOS, the reading companion in ~/projects/dos (its wordmark inside the app reads Index), told as a product from the
  // app as it runs, its README, its design log (passes 0 to 22, 3 to 8 September 2026) and its code: the seven flows
  // are read from it (dos-flow.json), every poster was drawn by its own engine, the past generations come from git
  // archives of three commits, the films from the app on a phone of 440 × 956 with its clock held. Its posters are
  // hung three in a row and change in place (series): the words stay few, the covers do the showing.
  // Sources, scripts and facts: portfolio-press/cases/dos.
  dos: {
    index: '06',
    name: 'DOS',
    where: 'Experiment',
    scope: 'Product · UX · Generative type',
    hero: true,
    // The words (2026-11-28, Braz: "não quero que o texto do projeto seja simplesmente descrevendo o que está na tela…
    // textos curtos mas que construam narrativa"): each part says why, what was decided or what went wrong first, from
    // the app's own record (~/projects/dos README.md and design-audit/design-log.md, passes 0 to 24; portfolio-press
    // cases/dos/notes.md). The app was begun on 3 September 2026, before the first Studio B prompt (7 September), and
    // "finalizado e melhorado com kuroko" (Braz, 2026-11-28): so it is said to be finished and improved with KUROKO 01,
    // not made with it from the start. Which agent wrote the first passes is not on record.
    description: 'A reading app that plans a book by its chapters and draws a poster for each, built with AI agents.',
    line: 'A reading app that plans by chapter and draws its own covers.',
    meta: [['Role', 'Concept, product design, direction'], ['Years', '2026'], ['Status', 'Prototype · iOS and web'], ['Scope', 'Product · UX · Interface · Generative type']],
    // Filmed on an iPhone 17 Pro and set in Braz's own mockups (2026-11-26, portfolio-press cases/dos, "The iPhone 17
    // films"): the case opens on the sofa (and Selected work shows it); Work and the reel keep the engine's fields in
    // motion (dos/cover), which also opens the posters. Each section opens on its mockup across the window (all cut to
    // 16:9; those on white float into place, \`arrive\`: "parece muito estático"), then its flows play in the drawn phone,
    // their steps on the ruler. The app's own words are Portuguese; the captions say what they show in English.
    // 2026-11-27, "novo mockup para esse case em específico … e vídeos para substituir nosso wireframe": the iPhone 18
    // sprint opens One task a day (the woman's hands, the same sprint, close the case), and the graphs play the films
    // at the steps they show (dos-flow.json, flow.ts).
    sections: [
      {
        id: 'reader', title: 'The idea', cover: 0, thumb: scene('dos/cover', 'DOS, in the language of its covers'),
        line: 'My own reading year, turned into an app.',
        // (the log, pass 5: "The user shared their 2026 reading log. The app's data is that log: nineteen books…";
        // pass 6: "The user restated the reason for the app: the daily task must be obvious")
        overview: {
          context: 'I wanted one screen that says what to read today. It runs on my 2026 log: nineteen books, 10,534 pages.',
          role: 'Concept, product, UX and visual design. AI agents wrote the code under my direction.',
          outcome: 'A working prototype for iOS and the web: plans by chapter, 298 books, and a poster for each.',
        },
        media: [
          film('dos/m/sofa', 'DOS in hand: a sprint’s pages, logged'),
          stage('The four places: Today, Library, Explore, Club', [['', [D17.today, D17.library, D17.explore, D17.club]]], { count: '4 places · 53 s' }),
          film('dos/m/orange', 'Today, then the book’s own page', { bleed: true }),
          flow('dos-map', 'DOS: four tabs, and what opens from each', 0.5, 7),
        ],
      },
      {
        id: 'today', title: 'One task a day', cover: 0,
        line: 'The chapter in hand, and one key to mark it read.',
        text: [
          'The daily task has to be obvious. Once a book has a calendar, Today asks for one thing: tick the chapters you read, or start a sprint. Everything technical, like pace and the notes on focus, stays folded below.',
        ],
        media: [
          film('dos/m/sprint', 'A deep sprint: 52 minutes, then 17 of break', { bleed: true }),
          stage('Today: a chapter read, a sprint, the pages logged, the days before', [['', [D17.today, D17.chapter, D17.sprint, D17.pages, D17.swap, D17.sessions]]], { count: '6 flows · 42 s' }),
          flow('dos-day', 'A day with DOS, three ways it ends', 0.5, 7),
        ],
      },
      {
        id: 'plan', title: 'A calendar made of chapters', cover: 0,
        line: 'A plan where every day ends at a chapter.',
        // (pace.ts, the log's pass 5: "fantasy about 76 pages a day, classics about 51", from his finished books)
        text: [
          'Each day in the plan ends where a chapter ends. The pace comes from the books I had already finished that year: about 76 pages a day for fantasy, 51 for the classics. Fall behind and the calendar rebuilds itself, by pace or by finish date.',
        ],
        media: [
          film('dos/m/perspective', 'A book’s page: its progress, every session, its chapters', { bleed: true, arrive: true }),
          stage('Oathbringer planned in three steps; its page; The Gambler, finished', [['', [D17.plan, D17.book, D17.finish]]]),
          flow('dos-plan', 'Planning a book, the short way and the long', 0.5, 7),
        ],
      },
      {
        id: 'library', title: 'Shelves and the year', cover: 0,
        line: 'Reading, up next and finished, as covers, an index or a timeline.',
        media: [
          film('dos/m/two', 'The library and its shelves, on two phones', { bleed: true, arrive: true }),
          stage('The library: the year, the shelves, an index, a shelf rearranged', [['', [D17.library, D17.shelf]]]),
          flow('dos-shelf', 'A book on its shelves', 0.5, 7),
        ],
      },
      {
        id: 'catalog', title: 'Nothing invented', cover: 0,
        line: '298 books, none invented, and a search that forgives spelling.',
        // (README, Catalog, Search and Explore: "no model of any kind"; recommendations "never from a model")
        text: [
          'Thirty-one books were built by hand, with all sixteen of Dostoevsky’s works counted chapter by chapter. The rest come from Open Library, and where a chapter count is an estimate the app says so. Search and recommendations use no AI, and “dostoievski” still finds Dostoevsky.',
        ],
        media: [
          stage('Explore: what to read next, by shelf, by author, by genre', [['', [D17.explore]]]),
          flow('dos-search', 'Finding a book, and beyond the index', 0.5, 7),
        ],
      },
      {
        id: 'club', title: 'Reading together', cover: 0,
        line: 'One schedule, a lane for each reader, and spoilers kept hidden.',
        text: [
          'A club shares one schedule and shows where each reader is. The talk about a chapter stays closed until you have read it. For now it runs on sample data.',
        ],
        media: [
          stage('The club: each reader’s chapter, one schedule, the talk behind its gate', [['', [D17.club]]]),
          flow('dos-club', 'A club around one book', 0.5, 7),
        ],
      },
      {
        // (2026-11-28, Braz: "uma sessão de design system, mas algo realmente bonito, cheio de animação, das cores, a
        // iconografia… pairing the type, corner radius… coisa fina e bem feita": four figures drawn in the app's own
        // material from its own tokens, dossystem.ts)
        id: 'laws', title: 'Design system',
        line: 'One ground, five fields, three registers, sixty-nine symbols, four radii.',
        // (the log's pass 19, "what a pill means"; his rule of pass 13: never a gradient, under any circumstance)
        text: [
          'One screen ended up with three pills in a row, and I couldn’t tell which was a button. So shape got a job: a filled pill is a status and is never pressed; anything you press is at least 44 points tall. No capitals, and never a gradient.',
          // (Braz, 2026-11-28: "conectar isso com a ajuda que o KUROKO deu e como esse projeto também ajudou a treinar o
          // KUROKO"; the dates are the two records', the three laws are in KUROKO's playbooks as the last figure shows)
          'I began DOS four days before KUROKO’s first prompt, and its laws trained the studio: three of them stand in KUROKO’s playbooks. Then KUROKO helped me finish it.',
        ],
        // (no sentences from his reviews with the AI: Braz, 2026-11-27, "isso aqui é o tipo de conteúdo que não quero em
        // nenhum case, minhas conversas com a IA")
        media: [
          system('dos-colour', 'The colours: every token, its value, its job, its text', 0.62),
          system('dos-type', 'The type: three faces as a foundry shows them, then the ramp', 0.62),
          system('dos-radius', 'The corners: four radii, and a concentric nav', 0.7),
          system('dos-icons', 'The symbols: Material Symbols, Rounded, at weight 400, by Google', 0.7),
          system('dos-motion', 'The motion: two curves, and what each moves', 0.7),
          system('dos-kuroko', 'The same laws, in DOS and in KUROKO’s playbooks', 0.55),
        ],
      },
      {
        id: 'covers', title: 'A poster for every book', cover: 0,
        line: 'A poster for every book, from one engine.',
        text: [
          'No cover is borrowed. The app sets each one as a poster on a single grid, from the book’s title, author, year and genre. Where a book has a famous jacket, the poster keeps its colour.',
        ],
        media: [
          // the engine's fields in motion: the reel's first cut, and the case's picture on Work
          film('dos/cover', 'DOS, in the language of its covers', { bleed: true }),
          series('Fourteen compositions', COMPOSITIONS.map((c, i): [string, string] => [\`s/crime-c\${two(i + 1)}\`, \`\${two(i + 1)} \${c}\`]), 0),
          series('Eleven palettes', PALETTES.map((c, i): [string, string] => [\`s/kings-p\${two(i + 1)}\`, \`\${two(i + 1)} \${c}\`]), 1),
          series('Twelve seeds', SEEDS.map((c, i): [string, string] => [\`s/demons-v\${two(i)}\`, \`0\${two(i)} · \${c}\`]), 2),
        ],
      },
      {
        id: 'posters', title: 'The posters', cover: 0,
        line: 'Three families: type alone, one figure, a field.',
        // (the log's pass 22, "fill the measure": the engine scales each line until its ends touch the margins)
        text: [
          'The engine measures every word and scales each line until it touches both margins, so “Demons” runs the full width of the sheet. A figure is a shape on the grid: The Brothers Karamazov gets a disc, a bar and a red point.',
        ],
        media: [
          series('Type alone', [['p/demons', 'Stack · Signal'], ['p/anna-karenina', 'Vertical · Lilac'], ['p/remains-of-the-day', 'Initial · Racing silk'], ['p/humiliated-and-insulted', 'Vertical · Night'], ['p/tudo-e-rio', 'Initial · Cobalt'], ['p/chronicle-of-a-death-foretold', 'Stair · Sun'], ['p/rebecca', 'Numeral · Racing silk'], ['p/half-a-war', 'Foot · Night']], 0),
          series('One figure', [['p/the-brothers-karamazov', 'Disc · Night'], ['p/fahrenheit-451', 'Progression · Signal'], ['p/shutter-island', 'Square · Racing silk'], ['p/rhythm-of-war', 'Quadrant · Night'], ['p/love-in-the-time-of-cholera', 'Quadrant · Sun'], ['p/the-selfish-gene', 'Cross · Sage'], ['p/best-served-cold', 'Square · Night'], ['p/mrs-dalloway', 'Disc · Kraft']], 1),
          series('A field', [['p/one-hundred-years-of-solitude', 'Field · Sun'], ['p/snow-crash', 'Field · Night'], ['p/hamnet', 'Field · Racing silk'], ['p/words-of-radiance', 'Field · Signal'], ['p/the-great-gatsby', 'Field · Kraft'], ['p/tress-of-the-emerald-sea', 'Field · Forest'], ['p/1984', 'Field · Signal'], ['p/mistborn-the-final-empire', 'Field · Oxblood']], 2),
          img('dos/wall', 'The whole catalog: 298 posters from one engine', { span: [12, 8], tag: '298 covers' }),
        ],
      },
      {
        id: 'studio', title: 'Cover studio', cover: 0,
        line: 'The reader can change any choice the engine made.',
        text: [
          'Then the reader gets the controls I had. Composition, palette, inks and weight can be changed for one book or pinned to a whole series. A shelf can be sorted by the colour of its covers.',
        ],
        media: [
          img('dos/m/poster', 'The Brothers Karamazov, as the engine drew it, held up', { bleed: true }),
          film('dos/m/portrait', 'The Cover studio: one book in every composition and palette', { bleed: true, arrive: true }),
          // (Braz, 2026-11-28: "repetição da parte de customização de capa": the two flows that walked the same
          // compositions and palettes again, A cover customised and Type and inks, are out; D17 keeps them)
          stage('The Cover studio: one cover changed, a series, colours, a dice roll', [['', [D17.studio, D17.series, D17.colour, D17.roll]]], { count: '4 flows · 54 s' }),
          flow('dos-cover', 'A cover from a seed', 0.5, 7),
        ],
      },
      {
        id: 'generations', title: 'Five generations', cover: 0,
        line: 'Five versions of the cover engine, in three days.',
        // (the log: pass 3 flat primitives; pass 9 motifs, "Crime and Punishment as an axe on oxblood"; pass 10 "The
        // user found the second-generation covers ugly"; passes 21 and 22, 5 September, the poster engine; the header
        // of covers.ts: "After Bill, Aicher, Wollner, Müller-Brockmann and Crouwel")
        text: [
          'The first covers were flat shapes on a grid. The second drew the plot, an axe for Crime and Punishment, and I found them ugly. By the fifth version, three days in, the engine had stopped illustrating and was setting type, after Bill, Aicher, Wollner, Müller-Brockmann and Crouwel.',
        ],
        media: [
          series('The Idiot', drawn('the-idiot'), 0),
          series('Anna Karenina', drawn('anna-karenina'), 0),
          series('The Brothers Karamazov', drawn('the-brothers-karamazov'), 0),
          // (the cover lab's two captures stood here until 2026-11-28: "esse cover lab final, que usa até uma UI antiga
          // antes de eu corrigir"; media/dos/lab-0903 and lab-0904)
        ],
      },
      {
        id: 'made', title: 'How it was made', cover: 0,
        line: 'More than twenty passes, each checked on three phone widths.',
        // (the log's pass 5, "The critique workflow": eleven critic agents, 197 findings, 144 confirmed by verifiers)
        text: [
          'I designed it and AI agents wrote the code, in more than twenty passes. In one round, eleven critic agents each read the app through a single lens, such as typography or accessibility. They raised 197 problems; 144 survived a second check and were fixed.',
          // (Braz, 2026-11-28: "DOS foi finalizado e melhorado com kuroko")
          'I finished and improved it with KUROKO 01, the agent studio I was building at the same time.',
        ],
        impact: [['298', 'books, each with a poster drawn by one engine'], ['5', 'versions of the cover engine in three days'], ['144', 'problems confirmed and fixed in one round of review']],
        media: [
          film('dos/m/hands', 'DOS in hand', { bleed: true }),
        ],
      },
    ],
  },
  // Dotetsu, told from Braz's private repository BRZ3D (its README, its diary in CLAUDE.md, ASA.md, CAVEA.md and the
  // desktop shell), every fact with its line in portfolio-press cases/dotetsu/facts.md, and for the desktop app as it
  // stands on 2026-11-27 (Copilot inside, the Mac window) in cases/dotetsu/research-1127. Product first: the coffee
  // machine opens it, then the bench as itself, the desktop window kept in fourteen states (desk.mjs), then each thing
  // it does, filmed by Braz on his MacBook Pro and Studio Display and played in drawn devices, his mockups across the
  // window ("refaça o case dotetsu com o último UI… a última interface é a que tem o símbolo do copilot como
  // assistente", 2026-11-27). The watch the tool began with is named once, in the story, and not shown (Braz,
  // 2026-11-21). The templates are the library's previews, the NASA series left out (NASA's marks, a study until NASA
  // approves). D1 MILANO is named nowhere: the files say only that W1 "was presented as a partnership", and elsewhere
  // "not an official or affiliated product". Who wrote what: the files credit Claude for code and Braz for the CAD and
  // the direction; the words say so and no more.
  dotetsu: {
    index: '07',
    name: 'Dotetsu',
    where: 'Personal',
    hero: true,
    // The words (2026-11-28, Braz: "textos curtos mas que construam narrativa", never what is on the screen): his own
    // account, from "From model to render" (LinkedIn, 19 October 2026; portfolio-press articles/from-model-to-render)
    // and his posts of the same days as search engines show them (docs/research/projects-2026-11-28.md); how the tool
    // began, from the repository's dated record (cases/dotetsu/facts.md, section 1).
    description: 'I built my own 3D tool for the part I care about, the surface. It sits between model and render.',
    meta: [['Role', 'Concept, design, CAD, direction'], ['Years', '2026'], ['Status', 'Desktop app · web preview'], ['Scope', '3D tool · UX · AI assistant · Product CAD']],
    sections: [
      {
        // on Work and the home: the Studio Display on a desk, cut a little closer (Braz, 2026-11-27: "não gostei do
        // thumbnail do dotetsu, fiz um novo vídeo… um cropezinho pouco mais próximo que não comprometa o visual")
        id: 'studio', title: 'From model to render', cover: 0, thumb: film('dotetsu/m/desk', 'Dotetsu on a Studio Display on a desk, the coffee machine changing finishes'),
        line: 'The tool I wanted between my model and Cinema 4D.',
        // (his article: "I started learning 3D because I love modelling things… Every step is a separate skill and
        // often a separate app"; "I built Dotetsu with AI pair programmers, Claude Code and GitHub Copilot… I set the
        // direction and judged every result in the viewport and in Redshift")
        overview: {
          context: 'I love modelling. After it come six separate jobs, often in separate apps, before a model looks like a product.',
          role: 'Concept, design, CAD, direction. Built with AI pair programmers; I judged every result in the viewport.',
          outcome: 'Dotetsu, 土鉄, earth and iron: one desktop app for all six, and a scene that reaches Cinema 4D ready to render.',
        },
        quote: ['Modelling came naturally. What came after it did not.', 'From his article “From model to render”, 2026'],
        // his mockup of it on a Studio Display, the machine changing templates (NOVO MOCK, 2026-11-27), the case's
        // opening picture; then what disappears, as a graph
        media: [
          film('dotetsu/m/angle', 'Dotetsu on a Studio Display, the coffee machine changing templates'),
          flow('dt-fold', 'What disappears', 0.5, 4),
        ],
      },
      {
        id: 'product', title: 'The bench', cover: 0,
        line: 'Panels a designer already knows.',
        // (facts.md, section 1: INK Watch Studio from 22 September 2026; ASA registered on 9 October, "First non-watch
        // object in the studio"; 15 October, "a local object, material and mesh workstation, not a watch configurator")
        text: [
          'It began in September as a studio for a single watch. A coffee machine was the first object that wasn’t a watch, and within a week the tool had become a bench for any model. I laid it out like the software I already use, down to Cinema 4D’s navigation.',
        ],
        media: [
          { ...model('dt-ui', 'The bench, as itself', 0.62), da: 1.3 },
        ],
      },
      {
        id: 'system', title: 'Under the bench', cover: 0,
        line: 'One engine, with heavy work running beside the window.',
        text: [
          'The heavy work, meshing and the Cinema 4D export, runs in a second process, so the window never freezes while I keep working.',
        ],
        media: [
          model('dt-system', 'Under the bench', 0.5),
        ],
      },
      // (no part on UVs: Braz, 2026-11-27, "não quero a parte de UV no case, é um defeito do produto")
      {
        id: 'type', title: 'Type cut into the geometry', cover: 0,
        line: 'The feature that started the project.',
        text: [
          'This is the feature that started the project. Most tools fake engraving with a normal map, which falls apart in a close-up. Here the type is cut into the mesh, and every edge gets a small bevel so it catches light like a machined part.',
        ],
        // his mockups of two of them on the Studio Display (NOVO MOCK, 2026-11-27): CAFÉ cut into the panel, then type on
        // a circle, the flows between them
        media: [
          film('dotetsu/m/cut', 'CAFÉ, debossed into the side panel, then the mesh in wireframe', { bleed: true }),
          stage('Words on the machine: written, on an arc, cut into the mesh', [['', [DT.write, DT.arc, DT.cut]]], { count: '3 flows · 61 s' }),
          film('dotetsu/m/arc', 'CALMA · ASA 31 · TORRA MÉDIA, set on a circle on the Pop 19 panel', { bleed: true }),
        ],
      },
      // Stickers, a part of their own (Braz, 2026-11-27: "Novo vídeo, 05-sticker-studio-display-3840x2160.mp4 sobre o
      // sticker, esse vai ficar sensacional, adicione um capítulo sobre sticker"): his second take, on a drawn Studio
      // Display; the line and the last sentence are his, from "From model to render" (facts.md, section 10)
      {
        id: 'stickers', title: 'Stickers', cover: 0,
        line: 'Real sheets that sit on the surface.',
        text: [
          'Stickers are real sheets that sit on the surface. Each has a die-cut and a paper, from gloss vinyl to kraft and foil. A corner can lift and curl the way a real label does.',
        ],
        media: [
          stage('Stickers: one laid on the machine and changed, then six more in turn', [['', [DT.sticker]]]),
        ],
      },
      {
        id: 'graphs', title: 'Materials', cover: 0,
        line: 'Node graphs, editable in the app.',
        text: [
          'I built 283 procedural materials for it, and it also reads the libraries I already pay for, so everything sits in one browser. Each material is a node graph I can open and change: the brushed metal on the control knob is eleven nodes.',
        ],
        // (his mockup of the node editor went: Braz, 2026-11-27, "remova essa imagem que tá em materials, pq tenho o
        // wireframe")
        media: [
          stage('Materials: two from nodes, three from the library, then the light', [['', [DT.nodes, DT.navy, DT.library, DT.light]]], { count: '4 flows · 86 s' }),
          model('dt-graphs', 'Sixty-eight graphs', 0.5),
        ],
      },
      {
        id: 'templates', title: 'Visual templates', cover: 0,
        line: 'Fifty-four languages for one machine.',
        text: [
          'Some days I want to explore before I decide. Dotetsu reads the object first, 68 parts sorted by role, then dresses every surface in one visual language. Four finished designs took under three minutes on my machine.',
        ],
        media: [
          film('dotetsu/m/templates', 'The library’s templates on a MacBook Pro: one picked, the machine dressed in it', { bleed: true }),
          stage('Templates: one from the library, then thirty-five in a row', [['', [DT.template, DT.templates]]], { count: '2 flows · 28 s' }),
          img('dotetsu/dressed/dot-22', 'Four of the fifty-four, dressed in the web build', { frames: [['media/dotetsu/dressed/dot-22.jpg', 'Dot 22'], ['media/dotetsu/dressed/celuloide-44.jpg', 'Celuloide 44'], ['media/dotetsu/dressed/neon-45.jpg', 'Néon 45'], ['media/dotetsu/dressed/gigante-60.jpg', 'Gigante 60']], turn: 0, da: 3200 / 2133 }),
          // (the Visual templates dialog went: Braz, 2026-11-27, "pode deletar essa imagem aqui tb do visual template import")
        ],
      },
      {
        id: 'assistant', title: 'An assistant inside', cover: 0,
        line: 'Copilot, asked in Portuguese, operating the scene.',
        // (his article: the graphite body and the orange lid; his reply on LinkedIn, as indexed: "The app is pretty
        // much self-sufficient. You don't need AI to use any of its features")
        text: [
          'When I’d rather describe than click, I ask, in Portuguese. I once asked for a graphite body and an orange lid. It applied the colours, looked at the viewport, saw the body was still white because a texture covered the colour, and fixed it another way.',
          'Underneath it is Claude Code, limited to Dotetsu’s own tools. It can’t touch files, the shell or the web, and the app doesn’t depend on it: every feature also works by hand.',
        ],
        media: [
          film('dotetsu/m/macbook', 'Copilot on a MacBook Pro: the controls, red, and the view on them', { bleed: true }),
          stage('Copilot, asked for red controls', [['', [DT.red]]]),
        ],
      },
      {
        id: 'c4d', title: 'Cinema 4D, ready to render', cover: 0,
        line: 'Eight studios, twelve lenses, four formats.',
        text: [
          'Export builds the Redshift scene with a studio and a lens already chosen. Then Cinema 4D itself opens it, saves it and reopens it to check UVs, normals, transforms and materials before I see it. My time in the render goes to light and composition.',
        ],
        quote: ['This is where the time comes back.', 'From “From model to render”'],
        media: [
          flow('dt-c4d', 'The scene Cinema 4D receives', 0.5, 4),
          { ...model('dt-ui:export', 'The way out', 1.6), da: 1.6 },
        ],
      },
      {
        id: 'counted', title: 'Counted', cover: 0,
        shown: true,
        line: 'What the product holds.',
        media: [
          model('dt-index', 'Dotetsu, counted', 0.5),
        ],
      },
      {
        id: 'unfinished', title: 'Unfinished', cover: 0,
        line: 'Built for my own work.',
        text: [
          'It is my personal tool for now, tuned for hard-surface and CAD models, and maybe one day I’ll release it. I’m sharing it because the surface is where a product starts to feel real, and the tools should let designers stay there.',
        ],
        impact: [['6', 'jobs between a model and a render, in one place'], ['283', 'procedural materials built for it'], ['54', 'visual templates, in twelve themes']],
        credits: 'Conceived, designed and directed by Braz De Pina; the CAD of the coffee machine modelled by him. Built with AI pair programmers, Claude Code and GitHub Copilot. The interface shown from its own pages, the flows filmed by him in the desktop app, the templates from the library’s previews.',
        media: [],
      },
      // ASA closes the case, with his renders of it (Braz, 2026-11-27: "a sessão dedicada para o asa coffee deixa por
      // último, e vou te mandar as imagens renders dele, não precisa mostrar o produto"): the tool's own view of it
      // went; its pictures are his to send.
      {
        id: 'asa', title: 'ASA 朝', cover: 0,
        line: 'The object every flow was tried on.',
        // (ASA.md: the name is "morning" in Japanese, his own request; his post of October 2026, as indexed: "100%
        // hand modeled in Plasticity", "capsules filled with whole beans, freshly ground inside the machine")
        text: [
          'ASA means morning. It is a coffee machine I’m designing, modelled by hand in Plasticity. The beans stay whole in a sealed canister until you dock it and turn it. Every flow on this page was tried on it.',
        ],
        // his renders of it (Desktop/INSTANOVO, from Instagram, 2026-11-28), dressed in the bench's templates, none of
        // the three Work's study shows (s/coffee). NASA's first and large, as he asked (Braz, 2026-11-28: "dê destaque para
        // o render da cafeteira da NASA, que você nem subiu ele"); Apollo's and Correio's still out
        media: [
          img('dotetsu/asa/asa-nasa', 'ASA in NASA’s white, on a plinth', { full: true }),
          run('ASA, dressed', [
            img('dotetsu/asa/asa-nasa-side', 'ASA in white, with NASA’s patches'),
            img('dotetsu/asa/asa-01', 'ASA in sage, its tray in violet'),
            img('dotetsu/asa/asa-04', 'ASA in black, on a plinth'),
            img('dotetsu/asa/asa-06', 'ASA in white, 56'),
            img('dotetsu/asa/asa-08', 'ASA in dark green, from the front'),
          ]),
          img('dotetsu/asa/asa-02', 'ASA in sage, its side clear to the tanks inside'),
          img('dotetsu/asa/asa-07', 'The canister of whole beans, docked'),
        ],
      },
      {
        // (Braz, 2026-11-28: "depois que fizer do DOS, faça do Dotetsu": its design system drawn as DOS's is, every value
        // read from the web build's stylesheet and font files, dtdesign.ts; the departures are its README's, the islands
        // eight apart its desktop README's); the case's last part, a curiosity after ASA (Braz, 2026-11-28: "repense o
        // posicionamento do design system no case do Dotetsu. Pode meio que ser a última coisa, como uma curiosidade")
        id: 'design', title: 'Design system', cover: 0,
        line: 'Two themes in greys, three faces for the geometry, five radii.',
        text: [
          'The bench is built on Fluent Flex, less its glow, its luminous borders and its accent strips. The interface stays in greys, its panels rounded islands eight pixels apart.',
        ],
        media: [
          system('dt-panels', 'Sheet 1: the panels, in five of the bench’s states', 0.62),
          system('dt-colour', 'Sheet 2: the bench painted by its tokens, dark, then light', 0.62),
          system('dt-type', 'Sheet 3: the faces it cuts into the mesh, and its sizes', 0.62),
          system('dt-radius', 'Sheet 4, the corners: five radii, each where the bench uses it', 0.7),
          system('dt-icons', 'Sheet 5: its Fluent icons, on their grid of 20', 0.7),
          system('dt-motion', 'Sheet 6, the motion: three curves, beside what each moves', 0.7),
        ],
      },
    ],
  },
  // Leonida Phone (2026-12-14, published at his word after three rounds as a draft): its words, figures and facts are
  // built in src/leonida.ts from its own JSON beside it and the facts in backstage.json (keys leonida/…)
  leonida: leonida(),
};

// A case is one project. A company whose sections are projects (tile: true) gives one case for each,
// numbered under the company's own number; a company told as one body of work stays one case. A
// project told at length keeps its chapters as the sections of its case.
export const cases: Record<CaseId, Case> = Object.fromEntries(Object.entries(companies).flatMap(([cid, co]): Array<[CaseId, Case]> => {
  const projects = co.sections.filter((x) => x.tile);
  if (!projects.length) return [[cid, co]];
  return projects.map((x, i): [CaseId, Case] => {
    const role = x.overview?.role?.split('.')[0] ?? x.chapters?.[0]?.overview?.role?.split('.')[0];
    const meta = co.meta.map(([k, v]): [string, string] => [k, k === 'Role' && role ? role : k === 'Years' && x.year ? x.year : v]).filter(([, v]) => v);
    if (x.partner) meta.splice(1, 0, ['With', x.partner.with]);
    const sections = x.chapters ? x.chapters.map((ch, j) => (j ? ch : { ...ch, blurb: ch.blurb ?? x.blurb })) : [{ ...x, tile: false }];
    return [\`\${cid}/\${x.id}\`, { ...co, index: \`\${co.index}.\${i + 1}\`, name: x.title, company: co.name, group: cid, tone: x.tone, ground: x.ground, scope: x.scope, description: x.line ?? co.description, meta, sections, partner: x.partner }];
  });
}));

// Work: the cases on one sheet, mixed, not grouped by where they were made.
// A case hangs once, unless its sections ask for tiles of their own.
// On a desk the sheet is an index in rows of two (WORK_ROWS in layout.ts): a picture, and under it the name, one
// line and the labels (\`where\`, \`scope\`).
export const work = {
  title: 'Work',
  line: 'The cases, hung together',
  // His line under the title, as Articles has its own (Braz, 2026-12-01: "assim como temos duas linhas de frase no
  // Articles… as most of my work at Microsoft is confidential, you will see a lot of my personal projects… melhore essa
  // frase para ficar mais profissional, não soar como se meus projetos fossem experimentos vazios"). Every clause is a
  // fact the site prints: Microsoft's work under NDA (Experience), "Most of what I design now, I also build" (the
  // home's lead); the last clause his ("and sometimes pure curiosity manifestation… tipo isso é melhor", 2026-12-01), in
  // the words About gives his ideas ("I fish some out and make them into real things"). On two lines at 1440, as
  // Articles' is: a version with Yanko Design's eleven write-ups took three.
  intro: 'My Microsoft work is mostly confidential. Much of this is my own: products I design and build, and sometimes pure curiosity, made real.',
  // The kinds of work, for the island's Work and the line under his (Braz, 2026-12-01: "se eu der hover em work,
  // expande… com os tipos de projeto, AI, UI, Brand, 3d, motion… os 4 principais tipos de trabalho que tenho e um all
  // no fim"). Four, as a studio's index has them, each a set of Work's keys read off what the site says of each piece:
  // AI where its case or note says it was made with or for AI (3TONIC "coded with AI", gryd8 writes prompts for AI
  // tools, the Copilot studies are AI devices; KODŌ-7 says nothing of AI and is not in it); Product, the digital
  // products and tools; Brand, identities, print, events and the Copilot icon; 3D and motion, the renders, the films
  // and the tools made for them. A piece may be in more than one.
  kinds: [
    { id: 'ai', label: 'AI', line: 'Made with AI or for it: an agent studio, tools built by directing agents, and devices for Copilot.',
      keys: ['kuroko', 'dos', 'dotetsu', 'deck', 'leonida', 'tools/gryd8', 'tools/3tonic', 'p/vstudio', 'p/copilot', 's/copilot-dock', 's/copilot-home', 's/copilot-fellow', 's/copilot-veja'] },
    { id: 'product', label: 'Product', line: 'Apps, tools and sites, designed and built.',
      keys: ['kuroko', 'dos', 'dotetsu', 'deck', 'leonida', 'tools/gryd8', 'tools/3tonic', 'tools/kodo7', 'p/vstudio'] },
    { id: 'brand', label: 'Brand', line: 'Identities, a book, packaging, campaigns and events.',
      keys: ['uber/rebrand', 'uber/77things', 'uber/money', 'uber/beacon', 'p/layla', 'p/peppino', 'p/ebay-posters', 'p/ebay-book', 'p/elevate', 'p/frontier', 'p/copilot'] },
    { id: '3d', label: '3D and motion', line: 'Objects modelled, lit and animated, and the films made of them.',
      keys: ['a79', 'dotetsu', 'tools/kodo7', 'p/copilot', 'p/frontier', 'p/elevate', 'p/keycaps', 'p/disc', 'p/pendants', 's/*'] },
  ] as Array<{ id: string; label: string; line: string; keys: string[] }>,
  unit: 'projects', // what the numbered pieces on the sheet are called
  // The foot of the sheet, as on brazdepina.com.
  contact: 'I’m always eager to connect and talk about life and design.',
  // The runs of the sheet, in order. Pieces that are not cases open a sheet of their own.
  sections: [
    // One run: the cases, and among them the objects made along the way, which exist only as renders and open nothing.
    { id: 'cases', n: 'W.1', title: 'Cases and studies', line: 'The cases, and among them the studies: objects that exist only as renders, each testing one idea about form, material or interface.' },
  ],
  // A piece's note says what the picture cannot (whose it is, what came of it), or it is left empty: a line that only
  // names what is seen is not written (Braz, 2026-11-28: "legendas bobas de imagens que às vezes nem precisa ter
  // legenda"). The awards are BR/BAUEN's, from its own recognition page (docs/research/braz-2026-11-27.md, B5).
  // Pieces that hang beside the cases and open no case: films, and eBay's print, which is not told as a case (its
  // book turning, and two posters of its campaign that change in place, as the studies do).
  // \`of\` says where a piece comes from. Titles are PROVISIONAL, like the captions. \`live\` names a site of \`live\` below
  // that the piece is a picture of: its name opens the site's sheet, and the site runs from there.
  pieces: [
    // Microsoft and BR/BAUEN were cases until 2026-11-27; their best pictures hang here instead (Braz: "vai ser melhor
    // assim do q procurar imagens defasadas para manter um case"). The cases are kept whole in
    // archive/retired-microsoft-brbauen-2026-11-27. The words are his, from those cases (his account, 2026-11-23).
    { key: 'copilot', of: 'Microsoft', kind: 'Icon, render', title: 'Copilot', media: img('microsoft/01', 'Copilot, a composition'), note: 'Still on WindCrest, I was asked to help with Copilot’s icon. We sketched hundreds of ideas in days. This 3D illustration is mine.' }, // (the last sentence: Braz, 2026-11-29, of this picture, "aqui eu fiz a ilustração 3D dessa imagem")
    // his render of the site he made for his team, on a laptop under an arch: square, as it was rendered
    { key: 'vstudio', of: 'Microsoft AI', kind: 'Site', title: 'MAI Monetization Visual Studio', live: 'mai', media: film('microsoft/j/vstudio', 'MAI Monetization Visual Studio, on a laptop'), note: 'The site I made for my team, designed and built with AI.' },
    { key: 'frontier', of: 'Microsoft', kind: 'Film', title: 'Frontier', media: film('microsoft/11', 'Frontier, the film'), note: 'A quick project between larger ones at Microsoft.' },
    // BR/BAUEN's client work (each named on it, or by its source file: brbauen/03 is okbalsamico)
    { key: 'layla', of: 'BR/BAUEN', kind: 'Identity', title: 'Layla Monteiro', media: img('brbauen/01', 'Layla Monteiro'), note: 'Our first project at BR/BAUEN, in 2012. Behance featured it, and Allnorth, an engineering firm in North America, got in touch.' },
    { key: 'peppino', of: 'BR/BAUEN', kind: 'Identity', title: 'Peppino', media: img('brbauen/07', 'Peppino, a bar in São Paulo'), note: 'An Italian bar in São Paulo. Its identity took bronze at the Brasil Design Award in 2018.' },
    // (Balsamico's film was here until 2026-11-28; Braz: "pode tirar o video do balsamico da pagina de works")
    { key: 'ebay-posters', of: 'eBay', kind: 'Campaign posters', title: 'eBay, the campaign', media: img('ebay/01', 'Day by day'), frames: [img('ebay/02', 'Any way you want it')], note: '' },
    { key: 'ebay-book', of: 'eBay', kind: 'Book, film', title: 'eBay, the design book', media: film('ebay/03', 'The book'), note: '' },
    // two studies of Dieter Rams's work for Braun, in motion (identified by the objects: the Tonarmwaage of 1963, held
    // from its top over the stylus; the HLD 4 of 1970, in its red, yellow and blue)
    { key: 'disc', of: 'Study', title: 'Braun Tonarmwaage', media: film('work/disc', 'Braun Tonarmwaage'), note: 'Dieter Rams’s stylus pressure gauge for Braun, 1963.' },
    { key: 'pendants', of: 'Study', title: 'Braun HLD 4', media: film('work/pendants', 'Braun HLD 4'), note: 'Dieter Rams’s hair dryer for Braun, 1970.' },
    // the Uber Elevate Summit: an event, told by its film alone (no case)
    { key: 'elevate', of: 'Uber', kind: 'Event, film', title: 'Uber Elevate Summit', media: film('uber/11', 'Uber Elevate Summit'), note: 'The Uber Elevate Summit, Washington DC, 2019. I directed its visual design.' },
    { key: 'keycaps', of: 'Study', media: film('work/keycaps', 'Keycaps, falling'), note: '' },
  ] as Array<{ key: string; of: string; media: Media; note: string; title?: string; kind?: string; frames?: Media[]; live?: string }>,
};

// Articles: what he has written, and said in public, newest first (Braz, 2026-11-27: "article, pq quero ter uma página
// sobre pensamentos, textos e etc"). Titles, dates and places as published; each line is a sentence of the piece as it
// stands there (the research of 2026-11-26, portfolio-press). Each lives here, whole, on a page of its own (Braz,
// 2026-11-27: "os artigos vão viver dentro do site, não é link para outro lugar"): its text and pictures as published,
// brought in by scripts/import-articles.mjs into src/article-texts.json and public/media/articles.
export interface Article { id: string; date: string; title: string; venue: string; url: string; line?: string; note?: string; kind?: string } // id: its page here (articles/<id>); line: a sentence of it, quoted; note: what it is, in the site's words
export const articles = {
  title: 'Articles',
  // the standfirst, in his words, and where they are from
  intro: 'I’m not here to discover the light or write a grand thesis. I use this space to consolidate some thoughts.',
  from: 'Selling Simplicity Over Complexity, 2025',
  // (a piece that tells a case is read in the case, not here: From model to render is Dotetsu, 77 Things About Uber
  // Design is 77 Things; Braz, 2026-11-27: "não quero repetir artigos que eu tenha case")
  list: [
    { id: 'vague-leadership-became-more-expensive', date: '2026-06-03', title: 'Vague Leadership Became More Expensive', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/vague-leadership-became-more-expensive-braz-de-pina-ycfbc', line: 'Taste without language becomes vague. Taste without repertoire becomes preference. Taste without context becomes noise.' },
    { id: 'breaking-the-mold', date: '2025-07-29', title: 'Breaking the mold', kind: 'Q&A', venue: 'Microsoft Design', url: 'https://microsoft.design/articles/breaking-the-mold-braz-de-pina-on-the-evolution-of-creativity-and-design-in-this-ai-era/', line: 'Designers will thrive if they are radically curious.' },
    { id: 'selling-simplicity-over-complexity', date: '2025-06-30', title: 'Selling Simplicity Over Complexity', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/selling-simplicity-over-complexity-braz-de-pina-7sfbc', line: 'Over-innovation can become a form of vanity—an attempt to impress ourselves rather than serve our users.' },
    { id: 'from-chaos-to-clarity', date: '2025-05-29', title: 'From Chaos to Clarity', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/from-chaos-clarity-braz-de-pina-vhpwe', line: 'Sometimes, the best interface is no interface at all.' },
    { id: 'copilot-dock', date: '2025-05-26', title: 'Copilot Dock: Designing a More Human Interface for AI', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/copilot-dock-designing-more-human-interface-ai-braz-de-pina-qqtwc', line: 'There was no brief, no funding—just years of observation, practice, and a desire to rethink how AI can feel when designed for humans rather than engineers.' },
    { id: 'the-quiet-skill-that-changed-everything', date: '2025-05-06', title: 'The Quiet Skill That Changed Everything', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/quiet-skill-changed-everything-braz-de-pina-v06df', line: 'Being conciliatory doesn’t mean being passive. It means knowing how to disagree with kindness.' },
    { id: 'designing-for-the-brain', date: '2025-04-30', title: 'Designing for the Brain: What Cognitive Load Teaches Us About Better UX', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/designing-brain-what-cognitive-load-teaches-us-better-braz-de-pina-tnpsc', line: 'As a generalist designer and creative director, I’ve spent my career balancing beauty and function.' },
    { id: 'the-invisible-foundations-of-good-design', date: '2025-04-28', title: 'The Invisible Foundations of Good Design', venue: 'LinkedIn', url: 'https://www.linkedin.com/pulse/invisible-foundations-good-design-braz-de-pina-ntnmc', line: 'Contrast captures attention, but consistency sustains it.' },
    { id: 'a-trajetoria', date: '2023-11-16', title: 'A Trajetória de um designer brasileiro até a Microsoft', kind: 'Interview', venue: 'YouTube', url: 'https://www.youtube.com/watch?v=wd8ZufsWFWE', note: 'With Marcelo Kimura, in Portuguese.' },
    { id: 'the-nature-of-the-things', date: '2020-07-24', title: 'The nature of the things', venue: 'Medium', url: 'https://medium.com/@brazpina/the-nature-of-the-things-88d3e4dba8aa', line: 'Peter Markatos, my manager during most of my time at Uber, believed in me since the beginning.' },
  ] as Article[],
};

// About, in Contact's place (Braz, 2026-11-28: "Contact, ao invés de ser uma página de contact simples, vai ser About,
// e ali realmente vamos descer a caneta, falar sobre mim, minha trajetória, do Brasil aos EUA, moro em Redmond";
// "um About que me venda como mais que um designer, mas um ser humano criativo e que usa a criatividade para viver").
// The page keeps its address (?s=contact, and ?s=about) and its name in the code. His story in his first person,
// plain and in order, each part a place: every sentence is his own account in public (the source beside it), from
// docs/research/braz-2026-11-27.md: his Medium post "The nature of the things" (24 July 2020), his interview with Marcelo
// Kimura (16 November 2023, in Portuguese; read from its captions, so a word may differ), his LinkedIn articles and
// posts, his Behance pages, Microsoft Design's profile (29 July 2025) and his résumés. Then Experience, as a résumé,
// and the ways to write.
export interface AboutPart { k: string; when: string; text: string[]; after?: boolean } // after: it stands after Experience
/** The résumé (Braz, 2026-11-28: "Vamos desenhar um CV/resume na linguagem do site, super otimizado para AI, recruiters e
    etc, mas super designístico, botão de download no about final da página, e disponível no search engine"): two
    sheets made from this file's own words by scripts/resume.mjs (run it again when Experience, About, Practice, the
    selected cases or the articles change), kept in public/resume: the PDF a person downloads, the page, and the same
    as Markdown and JSON Resume for a machine. About ends with the way to the PDF; Ask gives it when asked. */
/** The tools he works in (Braz, 2026-11-29: "cv, adobe suit illustrator, photoshop, premiere, substance painter, figma,
    e mais alguma, manjo várias coisas, ferramentas são importantes até certo ponto, já que hoje em dia o mundo é da AI,
    então proficiência em vscode, claudecode, e etc."). AI first, as he puts it; GitHub Copilot as Studio B and Dotetsu
    name it, Lovable as 3TONIC does; Plasticity, Blender, Cinema 4D and Redshift as About and Practice name them. The
    résumé prints them (scripts/resume.mjs) and Ask answers from them. */
export const kit: Array<{ k: string; list: string[] }> = [
  { k: 'AI and code', list: ['VS Code', 'Claude Code', 'GitHub Copilot', 'Lovable'] },
  { k: 'Design', list: ['Figma', 'Illustrator', 'Photoshop', 'Premiere Pro'] },
  { k: '3D', list: ['Plasticity', 'Blender', 'Cinema 4D', 'Redshift', 'Substance 3D Painter'] },
];
export const resume = { label: 'Download résumé', note: 'PDF · 2 pages', pdf: 'resume/Braz-De-Pina-Resume.pdf', page: 'resume/index.html' };
export const contact = {
  title: 'About',
  // About, rewritten on 2026-11-28 (late). Braz, of the story a part to a place that stood here (Goiás, BR/BAUEN, San
  // Francisco, Seattle, Redmond, Things I love; kept in backups/content.2026-11-29-before-pass11.ts): "o texto sobre o
  // about tá extremamente personalista, muito ruim, não tá profissional. Tem que ter a minha voz, mas mais como um
  // currículo profissional… uma coisa é o que eu fiz, isso é objetivo; tem coisa que é mais poético, que é como me tornei
  // um profissional híbrido capaz de produzir tantas coisas diferentes, modelagem hard surface não só Plasticity,
  // Blender, C4D, mas tudo são ferramentas apenas, como IA, ferramentas como estradas que guio para chegar no meu
  // caminho. Essa multitude de coisas que vem à existência: nisso me encontrei com IA, que transforma as ideias que
  // flutuam e que pesco e que trago à realidade sem pretensão nenhuma de que elas são únicas, e nem me pergunto se é
  // original; já dizia Dostoiévski em O Idiota e sua crítica voraz à ambição ao pensamento original. Eu misturo tudo
  // isso e acho que isso é importante, tão importante quanto minha carreira. Não falar de minha mãe, a minha amada vó,
  // Rodrigo, Behance e essas coisas."
  // So: who and what he does now (objective), Experience (the résumé), then how he works, in the words he gave above.
  // (twenty years: story.facts; Seattle and Redmond: his words of 2026-11-29, "I live in Seattle, work in Redmond"; the
  // title: LinkedIn 2026)
  say: 'I’ve been a designer for twenty years, across brand, product, 3D and code. I live in Seattle and work at Microsoft AI in Redmond.',
  parts: [
    { k: 'Now', when: 'Microsoft AI', text: [
      // (story.lead and the first row of Experience)
      'I’m a Principal Designer at Microsoft AI. I design AI experiences, prototypes and design systems for advertising and monetization, and I build most of what I design.',
      'I started in brand identity, with my own studio in Brazil and then on Uber’s core brand team. I moved into product at Microsoft and Nubank.',
    ] },
    { k: 'Hybrid', when: 'How I work', after: true, text: [
      // (what the cases show; Designing for the Brain, 2025: "I've always been more curious than specialized"; interview
      // 00:55:50: "eu tenho orgulho de ser um generalista")
      // (2026-11-29, the last review: "In twenty years" left this sentence; the page's own first sentence has just said it)
      'I’ve made brand identities, a book, campaigns, product interfaces, design systems, 3D objects and software. I’ve always been more curious than specialized, and I’m proud to be a generalist.',
    ] },
    // Tools and Ideas made one part on 2026-11-29 (the two as they stood: backups/content.2026-11-29-before-ideas.ts).
    // Braz: "os textos, eu gosto, mas acho meio dated falar de tools, e especificamente de AI, acho que dá para
    // misturar ali e falar mais sobre ideias e tal, dá um toque que as ferramentas que uso são as estradas e todo dia
    // muda: Illustrator, Figma, C4D, Blender, Plasticity, Claude Code, etc." So: the ideas first, in his images (they
    // float, he fishes them out); the tools named once, as the roads, and as what changes; AI no longer a subject of
    // its own, one of the roads in the list. The roads sentence stands by itself: the résumé prints it after Hybrid
    // (scripts/resume.mjs) and Ask quotes it (ask.ts).
    // Kept from the last review of that day: no great name beside the modest claim (Dostoevsky left it: "achei a parte
    // do Dostoiévski meio pretensioso"), and his Portuguese said plainly, never word for word into grand English.
    { k: 'Ideas', when: 'Before the tools', after: true, text: [
      'Ideas float past all the time. I fish some out and make them into real things.',
      'The tools are roads I drive to get where I’m going, and the roads change every day: Illustrator, Figma, Cinema 4D, Blender, Plasticity, Claude Code, whatever comes next.',
      'I make no claim that the ideas are unique, and I don’t ask whether they are original. I mix all of this, and it matters to me as much as my career.',
    ] },
  ] as AboutPart[],
  // what he is open to, at the foot, as he asked on 2026-11-27 ("aberto a conversar, palestras e mentoria de uma forma
  // elegante"). Talks left it for some hours (2026-11-28, read from "não quero isso explícito") and came back at his word
  // (2026-11-28: "você tirou o talks da parte que eu estou aberto para, acho importante").
  label: 'Open to',
  open: [
    { t: 'Conversations', d: 'About design, product, or something you’re making.' },
    { t: 'Talks', d: 'Talks, panels and podcasts, in English or Portuguese.' },
    { t: 'Mentoring', d: 'One to one, for designers at any stage.' },
  ],
  write: 'Write',
  // his badge portrait, in black and white (Braz, 2026-11-27: "No contact, quero usar a minha foto, Badge - Braz de
  // Pina.png - mas transforme ela em pb"); portfolio-press cases/contact
  portrait: { src: 'media/contact/braz.jpg', alt: 'Braz De Pina, in black and white', a: 1418 / 2127 },
};

// Sites that run here, whole. Each is a build copied by scripts/import-live.mjs into
// public/app/<id>/, the path it was made for. The lines are the sites' own words.
export interface Live { id: string; name: string; of: string; year: string; status: string; path?: string; still: string; line: string; film?: string } // film: the site in use, as its thumbnail; no path: shown, never run
// (MAI's site and the Monetization Deck lost their paths on 2026-11-28: Microsoft's work, filmed and pictured here but
// not to be opened by anyone at brazdepina.com; Braz: "só filme e foto". Their builds: .private-apps/, which git ignores and no build publishes.)
export const live: Live[] = [
  { id: 'mai', name: 'MAI/M Visual Studio', of: 'Microsoft AI', year: '2026', status: 'Live', still: 'media/live/mai.jpg', film: 'live/mai',
    line: 'MAI Monetization Visual Studio. Crafting experiences where intelligence feels human, trustworthy, and cohesive.' },
  { id: 'deck', name: 'Monetization Deck', of: 'Microsoft AI', year: '2026', status: 'Beta', still: 'media/live/deck.jpg', film: 'live/deck',
    line: 'A project you open in VS Code and hand to your agent, with the material you already have. It writes the whole deck, because the grid, the ramp, the palette and the motion were decided before you arrived.' },
  { id: 'kuroko', name: 'KUROKO 01', of: 'Personal', year: '2026', status: 'In development', path: 'app/depinabraz-_f8z6o/index.html', still: 'media/live/kuroko.jpg', film: 'kuroko/scroll-desk',
    line: 'An experimental AI studio for research, design and engineering. Under construction.' },
  // (Dotetsu's web preview ran here until 2026-11-27: too heavy to run, Braz: "vamos ter que tirar")
];

// Names in the text that have no case open a sheet instead. Facts as given on
// brazdepina.com; the year is when that site named it.
export const notes: Record<string, { name: string; kind: string; rows: Array<[string, string]>; text: string }> = {
  nubank: {
    name: 'Nubank', kind: 'Role',
    rows: [['Role', 'Principal Designer'], ['Year', '2025'], ['Scope', 'Global app · New markets']],
    text: 'Design vision and strategy for Nubank’s global app and its expansion into new markets, with the Chief Design Officer.',
  },
};

// The studies: objects that exist only as renders, shown among the cases on Work. They open nothing; one with more
// than one picture changes in place (main.ts, the studies' posters). \`about\` is what a published source says the
// object is, close to its words, and who said it: portfolio-press/cases/studies keeps the quotes (sources.json) and
// how each was checked (notes.md). A study no source describes gives its name and nothing else.
export const studies = { medium: 'Study, render' };
export interface Study { id: string; title: string; src: string; more: string[]; about?: { text: string; by: string; url: string } }
/** A study published with n pictures, media/studies/<id>-1 … <id>-n; \`films\` names the ones that move; \`cover\` the one
    it is shown by on Work (his choice), the others following in their order. */
const study = (id: string, title: string, n: number, about?: Study['about'], films: number[] = [], cover = 1): Study => {
  const at = (k: number) => \`media/studies/\${id}-\${k}.\${films.includes(k) ? 'mp4' : 'jpg'}\`;
  const order = [cover, ...Array.from({ length: n }, (_, i) => i + 1).filter((k) => k !== cover)];
  return { id, title, src: at(order[0]), more: order.slice(1).map(at), about };
};
const yanko = (y: number, url: string) => ({ by: \`Yanko Design, \${y}\`, url: \`https://www.yankodesign.com/\${url}/\` });
export const experiments: Study[] = [
  study('copilot-dock', 'Copilot Dock', 5, { text: 'A concept for heavy Copilot users: the prompts you use most, one button away.', ...yanko(2025, '2025/05/16/copilot-dock-concept-channels-retro-calculators-for-smarter-ai-access') }),
  study('copilot-home', 'Copilot Home', 3, { text: 'A personal exploration of bringing AI closer to everyday life: a device to house Copilot, after sci-fi, anime and functionalist design. Not an official product.', by: 'Design Uplift', url: 'https://www.designuplift.com/featured-projects/copilot' }),
  study('copilot-fellow', 'Copilot Fellow', 5, { text: 'A pill-shaped device, smooth and minimal: tap it and you are connected to your AI assistant.', ...yanko(2025, '2025/07/04/copilot-fellow-concept-is-an-ai-pendant-that-feels-more-like-a-friend-than-a-gadget') }),
  study('copilot-veja', 'Copilot Veja', 5, { text: 'A pair of ear-worn devices with cameras and built-in AI: an AI that sees what you see.', ...yanko(2025, '2025/08/18/these-microsoft-copilot-wearables-are-what-i-imagined-google-glass-would-look-like-in-2025') }, [], 2),
  study('kaminari', 'Kaminari SuperBike', 1, { text: 'A sci-fi concept ride that draws its cues from cyberpunk, anime and metal heroes.', by: 'designboom, 2025', url: 'https://www.designboom.com/technology/kaminari-superbike-cyberpunk-anime-metal-heroes-sci-fi-inspired-design-braz-de-pina-02-06-2025/' }),
  study('isekai', 'ISEKAI Deck_01', 5, { text: 'A modular handheld console: its display rotates and tilts even with the controllers snapped on.', ...yanko(2025, '2025/06/01/this-wild-nintendo-switch-concept-turns-modular-gaming-into-sci-fi-fantasy') }, [], 3),
  study('iphone-ultra', 'iPhone Ultra–Vision', 6, { text: 'A thicker iPhone: the cameras sit flush, and it grips without a case. “Why do we buy a beautiful product only to cover it up?”', ...yanko(2025, '2025/02/05/iphone-ultra-concept-visualizes-apples-smartphone-in-rubber-body-with-straight-camera-array') }, [4], 4), // the cameras coming out first
  study('iphone-brutal', 'iPhone Brutal', 5, { text: 'A flip phone with two screens, of “reduction, structure, and unapologetic geometry”.', ...yanko(2025, '2025/12/02/iphone-brutal-is-vibrant-sharp-edged-concept-you-cant-look-beyond') }),
  study('macbook-brutal', 'MacBook Brutal', 5, { text: 'The familiar clamshell, given a more assertive character without pretending to introduce new technology.', ...yanko(2026, '2026/10/14/this-macbook-concept-brings-workshop-styling-to-a-familiar-laptop') }, [], 4),
  study('a77', 'a_77', 5, { text: 'A tiny laptop: “think Flipper Zero, but in laptop form”, powered over USB-C.', ...yanko(2025, '2025/05/05/tiny-colorpunk-laptop-brings-fun-and-flavor-to-the-world-of-boring-metallic-laptops') }),
  study('ferrari-nintendo', 'Ferrari Nintendo', 3, { text: 'A racing wheel with an arcade-styled theme, for a supercar fan who keeps a Nintendo Switch handy.', ...yanko(2023, '2023/07/03/ferrari-nintendo-steering-wheel-for-intense-racing-action-on-and-off-the-circuit') }),
  study('powerwatch', 'A_001 PowerWatch', 4, { text: 'A smartwatch inspired by the Japanese metal heroes Jaspion, Jiban and Winspector.', ...yanko(2024, '2024/10/01/this-optimus-prime-inspired-smartwatch-borrows-its-body-frame-design-from-the-cybertruck') }),
  study('bm1', 'BM1 Mouse', 4, { text: 'A mouse modelled on the Lambda-class T-4A Shuttle from Star Wars.', ...yanko(2024, '2024/03/31/a-mouse-that-enhances-your-gaming-experience-inspired-by-star-wars') }, [], 2),
  // named by their Behance folders (and NeuralPedal by brazdepina.com): no published description found
  study('senna-will', 'Senna Will', 5),
  study('power-glass', 'Power Glass 001 Ferrari', 5, undefined, [], 2),
  study('neuralpedal', 'NeuralPedal', 4, undefined, [], 4),
  study('neuegutenberg', 'NeueGutenberg Y', 2),
  study('mission-x', 'Mission X Steering Wheel', 3),
  study('posters', '6 Posters 6 Heroes', 5),
  study('collection', 'Experiments Collection Vol. 1', 13),
  study('coffee', 'ASA coffee machine', 3), // three Instagram posts of ASA, the coffee machine Dotetsu's case closes on (its name is on the blue one); the case shows six others
  // the pictures of brazdepina.com's Experiments page, from the collection's folder at full size; the titles say what
  // they show, placeholders until Braz names them
  study('letter', 'Letter as object', 1),
  study('hand', 'Mechanical hand', 1),
  // (from his Instagram, Desktop/INSTANOVO, 2026-11-28: the soap dish he made, and a robotic hand with its film)
  study('soap-dish', 'Soap dish', 4),
  study('robot-hand', 'Robotic hand', 6, undefined, [6], 2),
  // the home's experiments on Work as well (Braz, 2026-11-28: "na parte de trabalho, pode pôr também as animações da
  // home, dos experimentos que não estão na galeria de trabalho"); named by what they show, Power Particles 2 by its own
  // label
  study('brick', 'Brick', 1, undefined, [1]),
  study('end', 'END button', 1, undefined, [1]),
  study('power-particles', 'Power Particles 2', 1, undefined, [1]),
  study('tyre', 'Tyre', 1),
  study('oil-can', 'Oil can', 1),
  study('waldi', 'Waldi 1972, poster', 1),
  study('coqueiro', 'Coqueiro, tins', 1),
  study('radio', 'Braun T3', 2, { text: 'A study of the T3, the pocket radio Dieter Rams designed for Braun in 1958, at its own measure: 8.26 × 14.92 × 4.13 cm.', by: 'LACMA, the T3', url: 'https://collections.lacma.org/object/242170' }),
];
// ISEKAI turning, from Portfolio26 (a GIF cut to a film), after its Behance slides
experiments.find((s) => s.id === 'isekai')!.more.push('media/experiments/06b.mp4');
// the tins of Coqueiro, falling, from brazdepina.com
{ const q = experiments.find((s) => s.id === 'coqueiro')!; q.more.unshift(q.src); q.src = 'media/work/tins.mp4'; } // the tins moving are its cover
`;export{e as default};