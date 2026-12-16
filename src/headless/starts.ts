// Every way into the life, at every bookmark: builds each entry path in 1920, 1946 and 1970, checks the house, the
// ties and the prologue it promises, opens every screen for the new player, and plays a little while answering every
// letter at random. Usage: npx tsx src/headless/starts.ts [seed=4242] [years=2]
import { SimHost } from '../sim/host';
import { newWorld } from '../sim/gen';
import { ctxOf, ensureIndex, isAlive, kinLabel, P } from '../sim/world';
import { beginLife, BOOKMARKS, heritagesFor, PATHS, type PathKey } from '../sim/paths';
import { advanceDay } from '../sim/tick';
import { dayOf, yearOf } from '../sim/calendar';
import { eraKey } from '../sim/era';
import { members } from '../sim/outfits';
import type { Heritage, World } from '../sim/types';
import { wire } from '../sim/wire';
import { cmdLegit, otherSideView } from '../sim/legit';
import { holdOf, seatsOf } from '../sim/seats';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 2);
wire();
let rs = seed * 7919 + 13;
const rand = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };

const ERA_AT: Record<number, string> = { 1920: 'dry', 1946: 'boom', 1970: 'bad' };
let failures = 0;
const rows: string[] = [];

function base(year: number): string {
  const w = newWorld({ seed });
  const c = ctxOf(w);
  if (year > 1920) {
    w.player.auto = true;
    const t0 = Date.now();
    while (w.day < dayOf(year)) advanceDay(c);
    w.pending = [];
    w.player.auto = false;
    console.log(`  history to ${year}: ${((Date.now() - t0) / 1000).toFixed(1)}s, ${ensureIndex(w).full.size} in full`);
  }
  return JSON.stringify(w);
}

/** What each path promises, checked on the world it built. */
function promises(w: World, path: PathKey): string[] {
  const bad: string[] = [];
  const p = w.people[w.player.charId];
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const boss = o ? P(w, o.boss) : undefined;
  const rels = ensureIndex(w).relsBy.get(p.id) ?? new Set<number>();
  const mem = (holder: number, subject: number, act: string) => !!w.rels[`${holder}>${subject}`]?.mems.some((m) => m.act === act);
  if (!isAlive(p)) bad.push('hero dead');
  if (p.houseId !== w.player.houseId || !w.houses[p.houseId]) bad.push('hero not of the player house');
  if (rels.size < 2) bad.push(`only ${rels.size} relationships`);
  switch (path) {
    case 'soldier': { const f = P(w, p.father); if (!f || f.outfitId === null) bad.push('no father in the family'); break; }
    case 'street': { const n = [...rels].filter((id) => mem(p.id, id, 'grew_up_together')).length; if (n < 3) bad.push(`${n} friends from the stoop`); break; }
    case 'born': { if (!boss || kinLabel(w, p, boss) !== 'uncle') bad.push(`the boss is not his uncle (${boss ? kinLabel(w, p, boss) : 'no boss'})`); if (!p.traits.includes('made') && o?.kind === 'family') bad.push('not made'); break; }
    case 'married': { const sp = P(w, p.spouse); const fil = sp ? P(w, sp.father) : undefined; if (!sp) bad.push('no wife'); else if (!fil || fil.outfitId !== p.outfitId) bad.push('wife is not a family man\'s daughter'); break; }
    case 'godson': { const m = P(w, p.mentor); if (!m || !mem(p.id, m.id, 'raised_me')) bad.push('no godfather'); break; }
    case 'recognised': { if (!boss || !w.favours.some((f) => f.creditor === p.id && f.debtor === boss.id && f.status === 'open')) bad.push('the boss owes nothing'); break; }
    case 'professional': { if (!((p.noMakeUntil ?? 0) > w.day)) bad.push('can be made at once'); const friends = [...rels].filter((id) => mem(p.id, id, 'friends')).length; if (friends < 2) bad.push(`${friends} friends in the seats`); break; }
    case 'boat': { if (p.outfitId !== null) bad.push('already in an outfit'); break; }
    case 'inside': { if (!p.inside) bad.push('not inside'); break; }
    case 'defector': {
      const old = w.player.fromOutfit !== undefined ? w.outfits[w.player.fromOutfit] : undefined;
      if (!old) bad.push('no old family'); else { const ob = P(w, old.boss); if (ob && isAlive(ob) && ob.vendetta?.target !== p.id && !members(w, old).some((m) => mem(m.id, p.id, 'turncoat'))) bad.push('old family does not care'); }
      if (o && old && o.id === old.id) bad.push('defected to the same family');
      break;
    }
  }
  return bad;
}

const QUERIES = (id: number) => [
  { q: 'house' }, { q: 'dossier', id }, { q: 'board' }, { q: 'family' }, { q: 'city' }, { q: 'map' }, { q: 'ledger' },
  { q: 'work' }, { q: 'seats' }, { q: 'law' }, { q: 'yard' }, { q: 'war' }, { q: 'chronicle', limit: 50 },
] as const;

for (const bm of BOOKMARKS) {
  const Y = bm.year;
  console.log(`\n${Y}, ${bm.era}`);
  const snap = base(Y);
  const hers = heritagesFor(Y);
  PATHS.forEach((pd, i) => {
    const heritage: Heritage = i === 0 ? 'italian' : hers[(i + Y) % hers.length];
    const host = new SimHost();
    host.load(JSON.parse(snap));
    const c = host.c!; const w = host.w!;
    const fails: string[] = [];
    let letters = 0;
    try {
      beginLife(c, { path: pd.key, heritage, firstName: 'Tester' }, Y > 1920 ? Y : undefined);
      const p = w.people[w.player.charId];
      if (eraKey(w) !== ERA_AT[Y]) fails.push(`era ${eraKey(w)}`);
      if (!(pd.key === 'soldier' && heritage === 'italian' && Y === 1920) && p.first !== 'Tester') fails.push('name not used');
      fails.push(...promises(w, pd.key));
      if (!w.pending.some((d) => d.kind === `pl_${pd.key}`)) fails.push('no prologue');
      for (const q of QUERIES(p.id)) host.query(q as never);
      // play: answer everything, a day at a time
      const end = w.day + Math.round(years * 365.25);
      while (w.day < end) {
        let guard = 0;
        while (w.pending.length && guard++ < 20) {
          const d = w.pending[0];
          const opts = d.options.filter((o) => !o.off);
          const o = (opts.length ? opts : d.options)[Math.floor(rand() * Math.max(1, (opts.length ? opts : d.options).length))];
          host.command({ c: 'decide', id: d.id, key: o?.key ?? 'ok' });
          letters++;
        }
        const pl = w.people[w.player.charId];
        if (!pl || !isAlive(pl)) break;
        host.step(1);
        if (w.day % 120 === 0) for (const q of QUERIES(pl.id)) host.query(q as never);
      }
    } catch (e) {
      fails.push(`threw: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`);
    }
    const p = w.people[w.player.charId];
    const line = `  ${fails.length ? 'FAIL' : 'ok  '} ${pd.label.padEnd(18)} ${heritage.padEnd(12)} ${p ? `${p.first} ${p.last}, ${p.rank}${p.inside ? ', inside' : ''}${isAlive(p) ? '' : ', dead'} in ${yearOf(w.day)}` : 'nobody'} · ${letters} letters${fails.length ? ` · ${fails.join('; ')}` : ''}`;
    console.log(line);
    rows.push(line);
    if (fails.length) failures++;
  });
}

// the other side of the family: a career paid for, a match in politics, and the seat that comes to owe the house
{
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } });
  const w = host.w!, c = host.c!;
  w.pending = [];
  const pl = w.people[w.player.charId];
  pl.wealth = 20000;
  const fails: string[] = [];
  const v = otherSideView(w)!;
  const young = v.members.find((m) => m.actions.some((a) => a.key === 'lg_sponsor_law' && a.enabled));
  if (!young) fails.push('nobody to send to law school');
  else {
    const msg = cmdLegit(c, 'lg_sponsor_law', young.ref.id);
    const p = w.people[young.ref.id];
    if (p.career?.path !== 'law' || !p.legit) fails.push(`sponsor did nothing: ${msg}`);
  }
  const single = v.members.find((m) => m.actions.some((a) => a.key === 'lg_match' && a.enabled));
  let holder: number | undefined;
  if (!single) fails.push('no match in politics on offer');
  else {
    const msg = cmdLegit(c, 'lg_match', single.ref.id);
    const p = w.people[single.ref.id];
    const sp = p.spouse !== undefined ? w.people[p.spouse] : undefined;
    if (!sp) fails.push(`no wedding: ${msg}`);
    else { holder = sp.father ?? sp.mother; console.log(`  ${p.first} married ${sp.first} ${sp.last}: ${msg.slice(0, 90)}...`); }
  }
  if (holder !== undefined && pl.outfitId !== null) {
    const seat = seatsOf(w).find((s) => s.holder === holder);
    const hold = seat ? holdOf(w, seat, pl.outfitId) : 'none';
    if (hold === 'neutral' || hold === 'none') fails.push(`the in-law's seat does not lean our way (${hold})`);
    else console.log(`  ${seat!.title}: ${hold}`);
  }
  w.player.auto = true;
  // a courtroom comes at nine years, give or take fifteen in the hundred, and the yearly count only sees it when a year
  // turns: ten years is a toss of the coin (any change to the dice moves it), eleven is certain. Run twelve, ask for the sure thing.
  const end = w.day + Math.round(12 * 365.25);
  while (w.day < end) advanceDay(c);
  if (young) { const p = w.people[young.ref.id]; if (isAlive(p) && (p.career?.step ?? 0) < 2) fails.push(`twelve years on, still at step ${p.career?.step}`); else console.log(`  twelve years on, ${p.first} is ${p.role}${isAlive(p) ? '' : ' (dead)'}`); }
  console.log(`  ${fails.length ? 'FAIL' : 'ok  '} the other side of the family${fails.length ? ` · ${fails.join('; ')}` : ''}`);
  if (fails.length) failures++;
}

// a child at the head of the house: the street path's mother and hero both die, the kid brother inherits, the family
// keeps the house until he is sixteen, and then hands it to him
{
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path: 'street', heritage: 'irish' } });
  const w = host.w!;
  w.pending = [];
  const fails: string[] = [];
  const hero = w.people[w.player.charId];
  const mother = hero.mother !== undefined ? w.people[hero.mother] : undefined;
  if (mother) host.command({ c: 'cheat', cmd: { op: 'kill', id: mother.id } });
  host.command({ c: 'cheat', cmd: { op: 'kill', id: hero.id } });
  const letter = w.pending.find((d) => d.kind === 'succession');
  const heir = w.people[w.player.charId];
  if (!letter || heir.id === hero.id) fails.push(`no heir took the house (${w.pending.map((d) => d.kind).join(', ') || 'no letters'})`);
  else if (!letter.options.some((o) => o.key === 'regency')) fails.push(`no regency offered for ${heir.first}, ${Math.floor((w.day - heir.born) / 365.25)}`);
  else {
    host.command({ c: 'decide', id: letter.id, key: 'regency' });
    if (!w.player.auto || w.player.regencyUntil === undefined) fails.push('the regency did not start');
    else {
      const until = w.player.regencyUntil;
      w.pending = [];
      let guard = 0;
      while (w.day <= until && guard++ < 365 * 8) advanceDay(host.c!);
      const grown = w.people[w.player.charId];
      if (w.player.auto) fails.push('still on autopilot after the child came of age');
      else if (!w.pending.some((d) => d.kind === 'came_of_age')) fails.push(`no coming-of-age letter (${w.pending.map((d) => d.kind).join(', ')})`);
      else console.log(`  ${grown.first} ${grown.last} came of age in ${yearOf(w.day)} and took the house back`);
    }
  }
  console.log(`  ${fails.length ? 'FAIL' : 'ok  '} a child at the head of the house${fails.length ? ` · ${fails.join('; ')}` : ''}`);
  if (fails.length) failures++;
}

console.log(`\n${failures ? `${failures} start(s) failed` : 'every start works'} (${rows.length} starts)`);
process.exit(failures ? 1 : 0);
