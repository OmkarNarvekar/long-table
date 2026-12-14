// What a man is known for. The crew roles (a talker, muscle, a gun...) come from his skills and traits, and the Work screen
// has always shown them; the man's own page now says them too, to anyone who knows him at all, and says nothing about a stranger.
// Usage: npx tsx src/headless/roles.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members } from '../sim/outfits';
import { dossier } from '../sim/view';
import { roleScore, specialities } from '../sim/jobs';
import { ROLE_LABEL } from '../sim/data/jobs';
import { wire } from '../sim/wire';
import type { Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 45; i++) advanceDay(c);
w.player.auto = false;
w.pending = [];
const pl = w.people[w.player.charId];
const o = w.outfits[pl.outfitId as number];
const mates = members(w, o).filter((x) => x.id !== pl.id && isAlive(x));
const stranger = Object.values(w.people).find((x: Person) => isAlive(x) && x.outfitId !== null && x.outfitId !== pl.outfitId && x.rank === 'soldier' && x.houseId !== pl.houseId);
const labels = (id: number) => (dossier(w, id) as unknown as { knownFor?: { label: string }[] }).knownFor?.map((k) => k.label);

console.log('A. a man in your own outfit');
{
  const m = mates[0];
  m.skills.presence = 16; m.traits = m.traits.filter((t) => t !== 'plain' && t !== 'humble'); if (!m.traits.includes('handsome')) m.traits.push('handsome');
  say(specialities(m, 3).includes('talker'), 'he scores as a talker', `${roleScore(m, 'talker').toFixed(1)}`);
  const k = labels(m.id);
  say(!!k && k.includes(ROLE_LABEL.talker), 'his page says he is known for it', k ? k.join(', ') : 'nothing');
  const g = mates[1];
  g.skills.nerve = 14; if (!g.traits.includes('veteran')) g.traits.push('veteran'); g.kills = 3;
  const kg = labels(g.id);
  say(!!kg && kg.includes(ROLE_LABEL.gun), 'a veteran with nerve and kills is known as a gun', kg ? kg.join(', ') : 'nothing');
  const q = mates[2];
  q.skills = { nerve: 2, cunning: 2, acumen: 2, presence: 2, discretion: 2 } as Person['skills']; q.traits = []; q.kills = 0;
  const kq = labels(q.id);
  say(Array.isArray(kq) && kq.length === 0, 'a man with nothing to show is known for nothing', kq ? `[${kq.join(', ')}]` : 'no line at all');
  const d = dossier(w, m.id) as unknown as { knownFor?: { label: string; desc: string }[] };
  say(!!d.knownFor?.every((x) => x.desc.length > 8), 'each role says what it means', d.knownFor?.map((x) => x.desc).join(' | ') ?? '');
}

console.log('B. a stranger');
{
  if (!stranger) say(false, 'a soldier of another outfit to look at');
  else {
    stranger.skills.presence = 18; if (!stranger.traits.includes('handsome')) stranger.traits.push('handsome');
    const d = dossier(w, stranger.id)!;
    const k = labels(stranger.id);
    say(d.intel >= 1 ? true : k === undefined, 'a man you know nothing about shows no reputation', `intel ${d.intel}, ${k ? k.join(', ') : 'none shown'}`);
  }
}

if (failures) { console.log(`\nroles: ${failures} FAILED`); process.exit(1); }
console.log('\nroles: all well');
