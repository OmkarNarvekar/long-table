// Writes docs/FILEMAP.md: every source file with its size and the one-line purpose from its header comment, and every
// headless check with the npm script that runs it. Run from the repo root after adding or moving files:
//   node scripts/filemap.mjs
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const tracked = execSync('git ls-files src scripts', { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !/\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|svg)$/.test(f))
  .sort();
const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;

// Files with no header comment of their own.
const SAY = {
  'src/sim/types.ts': 'Every shape in the game: Person, World, Job, Thread, Metrics and the rest',
  'src/sim/world.ts': 'Ctx ({ w, rng }), ids, the world index, remember() for memories',
  'src/sim/gen.ts': 'Makes a person: heritage, traits, ambition, first name',
  'src/sim/memory.ts': 'Memories fade, grievances pass to heirs, the Telling',
  'src/sim/data/names.ts': 'First names, surnames and nicknames by heritage',
  'src/sim/data/places.ts': 'The five boroughs, their neighbourhoods and map outlines',
  'src/sim/data/traits.ts': 'Every trait, its group and what it leans toward',
  'src/ui/App.tsx': 'App shell: nav, which screen shows, save and export',
  'src/ui/art.tsx': 'Vignette drawings for letters (ArtKey, Vignette, LETTER_ART)',
  'src/ui/components.tsx': 'Shared UI parts and the Screen and Nav types',
  'src/ui/hooks.ts': 'useQuery: reads from the sim through the client',
  'src/ui/main.tsx': 'Entry point',
  'src/ui/screens/BackRoom.tsx': 'The Back Room (R): cheats and sandbox, closed in ironman books',
  'src/ui/screens/Board.tsx': "The Board: the investigator's wall, your family and the threads between people",
  'src/ui/screens/Chronicle.tsx': 'The Chronicle (N): the house as a book, with the last chapter',
  'src/ui/screens/City.tsx': 'New Harrow: the city and the Times page',
  'src/ui/screens/Decision.tsx': 'The letter on the desk: title, text, options',
  'src/ui/screens/Dossier.tsx': 'One person: reputation, what you know, the actions you can take',
  'src/ui/screens/Epilogue.tsx': 'The last chapter',
  'src/ui/screens/Factions.tsx': 'Factions inside the outfit and their demands',
  'src/ui/screens/Family.tsx': 'The family: orders, wars, handing parts of the house to your people',
  'src/ui/screens/House.tsx': "A house's page: name, founding, motto, money",
  'src/ui/screens/Law.tsx': 'The Department (W): the captains, their terms, the sides downtown, the hunt, the fight for the chair, open files',
  'src/ui/screens/Ledger.tsx': 'The Ledger: your money, the places you answer for, the favour book',
  'src/ui/screens/OrgChart.tsx': 'The outfit as a chart',
  'src/ui/screens/Seats.tsx': 'Seats of Power',
  'src/ui/screens/Spend.tsx': 'Spending: ways to spend money, in groups',
  'src/ui/screens/Start.tsx': 'The start screen',
  'src/ui/screens/Threads.tsx': 'Threads (T): the stories that run for months',
  'src/ui/screens/WarRoom.tsx': 'The War Room (X): wars and crackdowns',
  'src/ui/screens/Work.tsx': 'The Work: jobs, approach, crew and split',
  'src/ui/screens/Yard.tsx': 'The Yard: prison (Halloran Island, Coldwater, the federal pen)',
};

const NOTE = {
  'src/sim': 'the simulation: pure TypeScript, deterministic, no DOM',
  'src/sim/data': 'content tables of text and numbers. Open only when the task is about what they say',
  'src/sim/director': 'the Director: asks, chooses, picks the day. Names no mechanic',
  'src/sim/directors': 'who works for the Director, and the parts and facts they cast with',
  'src/sim/cards': 'letters, a folder for each subject (docs/CARDS.md)',
  'src/sim/threads': 'stories that run for months (shape in kit.ts)',
  'src/ui': 'React UI and the client that talks to the worker',
  'src/ui/screens': 'one file per screen',
};

const read = (f) => readFileSync(f, 'utf8').split('\n');

function header(f) {
  const ls = read(f);
  let i = 0;
  while (i < ls.length && (!ls[i].trim() || ls[i].startsWith('#!'))) i++;
  const first = (ls[i] ?? '').trim();
  const cm = [];
  if (/^(\/\/|#)/.test(first)) {
    for (let j = i; j < ls.length && /^\s*(\/\/|#)/.test(ls[j]); j++) cm.push(ls[j].replace(/^\s*(\/\/+|#+)\s?/, '').trim());
  } else if (first.startsWith('/*')) {
    for (let j = i; j < ls.length; j++) {
      cm.push(ls[j].replace(/^\s*(\/\*+|\*+\/?|\*)\s?/, '').replace(/\*\/\s*$/, '').trim());
      if (ls[j].includes('*/')) break;
    }
  }
  const text = cm.find((t) => /[A-Za-z]{3}/.test(t)) ?? '';
  return text.length > 130 ? text.slice(0, 127).trimEnd() + '...' : text;
}

const size = (f) => { const ls = read(f); return ls.length - (ls[ls.length - 1] === '' ? 1 : 0); };
const missing = [];
const describe = (f) => {
  const d = header(f) || SAY[f] || '';
  if (!d) missing.push(f);
  return d || '(no description)';
};
const entry = (f, strip) => `${f.slice(strip)} [${size(f)}] ${describe(f)}`;

const byDir = new Map();
for (const f of tracked) {
  if (f.startsWith('src/headless/')) continue;
  const d = f.slice(0, f.lastIndexOf('/'));
  if (!byDir.has(d)) byDir.set(d, []);
  byDir.get(d).push(f);
}
const dirs = [...byDir.keys()].sort((a, b) => {
  const ia = Object.keys(NOTE).indexOf(a), ib = Object.keys(NOTE).indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
});

const out = [
  '# File map',
  '',
  'Generated by `node scripts/filemap.mjs` from each file\'s header comment. Do not edit by hand.',
  'Find a file with `grep -n -i <word> docs/FILEMAP.md`. Paths are under `src/` unless they start with `scripts/`. The number is the line count: read a big file by range (`grep -n` for the name, then `sed -n \'a,bp\'`), not whole.',
];
for (const d of dirs) {
  out.push('', `## ${d}${NOTE[d] ? ` (${NOTE[d]})` : ''}`);
  for (const f of byDir.get(d)) out.push(entry(f, f.startsWith('src/') ? 4 : 0));
}

// The headless checks, with the npm script that runs each.
const byFile = new Map();
for (const [name, cmd] of Object.entries(scripts)) {
  const m = /src\/headless\/([\w-]+\.tsx?)/.exec(cmd);
  if (m) byFile.set(`src/headless/${m[1]}`, name);
  else if (/check-centuries/.test(cmd)) byFile.set('scripts/check-centuries.sh', name);
}
out.push('', '## Checks (src/headless: tsx scripts that build worlds, play them and lint the text; there are no unit tests)');
for (const f of tracked.filter((x) => x.startsWith('src/headless/'))) {
  const s = byFile.get(f);
  out.push(`${s ? `npm run ${s}` : '(no npm script)'} | ${f.slice(4)} [${size(f)}] ${describe(f)}`);
}
out.push(`./scripts/check-centuries.sh N YEARS | N seeds of a YEARS-year world in parallel, against the 42 criteria (npm run ${byFile.get('scripts/check-centuries.sh')} is 20 x 100)`);

mkdirSync('docs', { recursive: true });
writeFileSync('docs/FILEMAP.md', out.join('\n') + '\n');
console.log(`docs/FILEMAP.md: ${out.length} lines, ${tracked.length} files${missing.length ? `; no description for: ${missing.join(', ')}` : ''}`);
