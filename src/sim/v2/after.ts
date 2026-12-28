// What a job leaves behind. Goods sit in a cellar until somebody buys them, and a buyer is a person. Somebody saw a face, somebody
// is spending, somebody wasn't paid. Whose money it was decides who minds, and who is quietly pleased. None of it is over when
// the night is.
import { townJobOver } from './town/page';
import { landed } from './high/line';
import { blind } from './day/block';
import { dayJobOver, onBooks } from './day/post';
import { jobOf } from '../connected';
import { FIRM_OF } from './data/whose';
import { JOB } from '../data/jobs';
import { labelOf, pickVictim, shareOut } from '../jobs';
import { addHeat } from '../law';
import { addHeat as streetHeat, moveSentiment } from '../street';
import { He, he, his, nm } from '../text';
import { remember } from '../world';
import type { Job } from '../types';
import { BUYERS, FAR, LOOSE, MET, SEARCHED } from './data/after';
import type { Buyer, Haul, Loose, Night } from './types';
import { about, askOf, isHome, jobAt, learn, work } from './heard';
import { gameOf, storyLine } from './small';
import { caseAt, gotOne, leaves } from './trail';
import { paid, promised, wanted } from './hunt';
import { acts, anew, cap, cred, era, free, has, heeds, isAlive, known, lim, me, mine, nid, noise, offers, orgOf, orgs, P, pay, raise, skill, tell, v2, type Ctx, type Part, type Person, type World, type Z, $ } from './kit';

const put = (p: Person, s: string, x: { firm?: string } = {}) => about(p, s).replace(/\{n\}/g, nm(p)).replace(/\{job\}/g, jobOf(p).toLowerCase()).replace(/\{f\}/g, x.firm ?? 'the insurers').replace(/\{F\}/g, cap(x.firm ?? 'the insurers'));

// ------------------------------------------------------------------ buyers and cellars

function meet(c: Ctx, hood: number, kind?: Buyer['kind']): Person | undefined {
  const { w, rng } = c, x = work(w), had = new Set(x.buyers.map((b) => b.who)), shop = w.venues.filter((v) => v.hood === hood && ['storefront', 'garage', 'pier', 'restaurant', 'warehouse'].includes(v.kind)).map((v) => P(w, v.proprietor)).filter((p): p is Person => isAlive(p) && !had.has(p.id) && p.outfitId === null && p.id !== w.player.charId);
  const p = rng.pick(shop) ?? pickVictim(c, hood, 'civilian'); if (!p || had.has(p.id)) return undefined;
  x.buyers.push({ who: p.id, kind: kind ?? rng.pick(['quick', 'talker', 'patient', 'patient', 'choosy'] as const), since: w.day, bought: 0 }); return p;
}
/** Who would take it off you, and what they'd say. Fresh goods are as hot as they'll ever be. */
export function buyersFor(c: Ctx, h?: Pick<Haul, 'hot' | 'worth'>) {
  const { w } = c, x = work(w); if (!x.buyers.some((b) => b.kind === 'quick' && free(w, P(w, b.who)))) meet(c, me(w).hood, 'quick');
  return rows(w, h);
}
function rows(w: World, h?: Pick<Haul, 'hot' | 'worth'>) {
  const hot = h?.hot ?? 85;
  return work(w).buyers.filter((b) => free(w, P(w, b.who))).map((b) => { const k = BUYERS[b.kind]; return { who: b.who, label: k.label, line: k.line, rate: k.rate + Math.min(0.1, b.bought * 0.02), bought: b.bought, block: hot > k.cool ? k.wait : h && k.from && h.worth < era(w, k.from) ? 'It isn\'t good enough for him.' : undefined }; });
}
function sell(c: Ctx, h: Haul, who: number, rate: number): string[] {
  const { w, rng } = c, x = work(w), job = jobAt(w, h.job), n = Math.round(h.worth * rate), b = x.buyers.find((q) => q.who === who), out: string[] = [];
  x.hauls = x.hauls.filter((q) => q !== h); if (b) b.bought++;
  if (job) shareOut(c, job, n); else pay(w, n, `what was in the cellar: ${h.label.toLowerCase()}`);
  const own = h.owe && w.outfits[h.owe.to]; if (own && !own.dissolved) out.push(paid(c, own, n * h.owe!.part, h.owe!.part > 0.15));
  if (job && h.tip) out.push(...tip(c, job, n));
  if (b?.kind === 'talker' && rng.chance(0.35)) { loose(c, 'face', who, h.label, h.hood, n, h.firm); out.push(put(w.people[who], '{n} has told {his} brother-in-law.')); }
  return out;
}
/** Sold before it was cold. */
export function sellNow(c: Ctx, job: Job, who: number): string[] {
  const h = work(c.w).hauls.find((q) => q.job === job.id), b = h && rows(c.w).find((q) => q.who === who); if (!h || !b) return [];
  const more = sell(c, h, who, b.rate); return [`${nm(c.w.people[who])} gave you ${$(h.worth * b.rate)} for it, and didn't come to the door.`, ...more];
}

// ------------------------------------------------------------------ the one who told you, and the ones who didn't get told

function tip(c: Ctx, job: Job, take: number): string[] {
  const { w } = c, a = askOf(w, work(w).faces[job.id]); if (!a) return []; const n = Math.max(era(w, 5), Math.round(take * a.x.cut));
  pay(w, -Math.min(n, me(w).wealth), `${nm(a.p)}, who told you about it`); a.p.wealth += n; remember(w, a.p.id, me(w).id, { kind: 'debt', act: 'v2_tip', w: 10 });
  return [`${nm(a.p)} has had ${a.ask}, and is listening for the next one.`];
}
export function tipPaid(c: Ctx, job: Job, yes: boolean, short: boolean): string[] {
  const { w, rng } = c, a = askOf(w, work(w).faces[job.id]), out: string[] = [], h = work(w).hauls.find((q) => q.job === job.id), o = mine(w);
  if (JOB[job.def].pay[1] <= 0) return out;
  if (a && yes) { if (h) { h.tip = true; out.push(`${nm(a.p)} will want ${a.ask} when it's sold.`); } else out.push(...tip(c, job, job.take ?? 0)); }
  else if (a) { remember(w, a.p.id, me(w).id, { kind: 'slight', act: 'v2_no_tip', w: 10 }); loose(c, 'unpaid', a.p.id, labelOf(job), job.hood, job.take ?? 0); out.push(`${nm(a.p)} hasn't had anything, and knows how much there was.`); }
  const b = P(w, o?.boss);
  if (short && b && b.id !== me(w).id) { if (rng.chance(0.28)) { remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_half', w: 14 }); out.push(`You told them that it was half. ${nm(b)} nodded, and asked you to say the number again.`); } else out.push('You told them that it was half, and they thanked you for it.'); }
  return out;
}
export function loose(c: Ctx, kind: Loose['kind'], who: number, label: string, hood: number, take: number, firm?: string, haul?: number, job?: number, told = false) {
  const { w, rng } = c, x = work(w); if (x.loose.some((l) => l.who === who && l.kind === kind)) return;
  // a pay slip explains a new hat, and a street that likes him has seen nothing
  if ((kind === 'spender' && onBooks(w, who)) || (kind === 'face' && !told && isHome(w, hood) && blind(c, hood))) return;
  x.loose.push({ id: nid(w), kind, who, label, hood, take, firm, haul, job: job ?? (x.cases ?? []).find((k) => k.label === label && w.day - k.day < 3)?.job, day: w.day, next: w.day + rng.int(...(kind === 'insurer' ? [25, 40] : [12, 24]) as [number, number]), step: 0 });
}

// ------------------------------------------------------------------ whose money it was

/** Heat stays where the job was. A little of it always comes home on somebody's shoes. */
export const follows = (w: World, job: Job): number => (job.leader !== w.player.charId || isHome(w, job.hood) ? 1 : job.result === 'clean' ? 0.35 : 0.6);
/** What the job does to the city, by whose money it was. Said in a few lines, for the morning or for the letter. */
export function jobOver(c: Ctx, job: Job): string[] {
  const { w, rng } = c, x = work(w), f = x.faces[job.id], o = mine(w), at = x.outing?.job === job.id ? x.outing : undefined, out: string[] = []; if (!f) return out;
  const came = job.result === 'clean' || job.result === 'messy', loud = job.result !== 'clean', take = job.take ?? 0, home = isHome(w, job.hood), loser = P(w, f.loser), label = labelOf(job), hood = w.hoods[job.hood].name;
  if (job.held && came) {
    x.hauls.push({ id: nid(w), job: job.id, label, what: label, worth: take, hot: f.whose === 'firm' ? 85 : f.whose === 'crooks' ? 60 : 50, since: w.day, hood: job.hood, firm: f.firm });
    if (at?.buyer === undefined) out.push('It\'s all in a cellar, under some coal. Nobody gets paid until it\'s sold.');
  } else job.held = undefined;
  if (at) x.low = undefined;
  const din = (home ? 1 : 0.4) * (f.whose === 'firm' ? 4 : f.whose === 'nobody' || f.whose === 'crooks' ? 1 : 2) * (loud ? 2.5 : 1) * (take > era(w, 2000) ? 1.6 : 1); noise(w, o, 'jobs', din);
  out.push(...dayJobOver(c, job), ...townJobOver(c, job, came, loud, at ? at.noise : loud ? 60 : 12), ...landed(c, job, came, loud));
  if (came) switch (f.whose) {
    case 'own': {
      if (loser && isAlive(loser) && rng.chance(loud ? 0.7 : 0.25)) { remember(w, loser.id, me(w).id, { kind: 'slight', act: 'v2_robbed_me', w: 16 }); known(w, o, 1, -5); if (o) moveSentiment(w, job.hood, o.id, -7, 3); out.push(`${nm(loser)} knows that it was you. ${He(loser)} hasn't said so. ${He(loser)} crosses the road now.`); }
      else if (loser && isAlive(loser)) { if (o) moveSentiment(w, job.hood, o.id, -2, 0); out.push(`${nm(loser)} has no idea. ${He(loser)} told you all about it ${loser.sex === 'f' ? 'herself' : 'himself'}, and you said how sorry you were.`); }
      else { if (o) moveSentiment(w, job.hood, o.id, loud ? -12 : -7, 3); known(w, o, 2, -6); out.push('Everybody on your street has lost something by it, and they\'re all wondering out loud who it was.'); }
      break;
    }
    case 'small': if (loser && isAlive(loser)) { if (loud) remember(w, loser.id, me(w).id, { kind: 'slight', act: 'v2_robbed_me', w: 8 }); out.push(`${nm(loser)} is having a new lock put on. ${anew(c, 'v2:far', FAR).replace('{h}', hood)}`); } break;
    case 'firm': if (o) moveSentiment(w, me(w).hood, o.id, 1, 0); out.push(loud ? `It was in the paper, on page two. ${cap(f.firm ?? 'they')} have offered a reward.` : home ? `It was in the paper, on page nine. Your street had a good laugh about ${f.firm ?? 'it'}.` : anew(c, 'v2:far', FAR).replace('{h}', hood)); break;
    case 'crooks': {
      const hit = Object.values(w.outfits).find((q) => !q.dissolved && q.boss === f.loser), others = orgs(w).filter((q) => q !== hit && q !== o);
      if (!hit || !o || !w.player.auto) break;
      if (rng.chance(loud ? 0.75 : 0.22)) { (hit.grudges ??= {})[o.id] = (hit.grudges[o.id] ?? 0) + 12; known(w, o, 5, 2); out.push(`${cap(hit.name)} know that it was you, and so does everybody that they've told.`); }
      else { const it = rng.weighted(others, (q) => (q.turf.includes(job.hood) ? 5 : 1) + (hit.grudges?.[q.id] ?? 0) / 5); if (it) { (hit.grudges ??= {})[it.id] = (hit.grudges[it.id] ?? 0) + 12; out.push(`${cap(hit.name)} think that it was ${it.name}. They're sure of it, and they've begun to say so.`); } }
      break;
    }
    case 'coming': if (o) moveSentiment(w, job.hood, o.id, 7, 1); known(w, o, 2, 4); out.push(loser && isAlive(loser) ? `Nobody is sorry for ${nm(loser)}. Somebody left a cake on your step, with no name on it.` : 'Nobody is sorry for him. Somebody left a cake on your step, with no name on it.'); if (rng.chance(0.35)) { const pal = pickVictim(c, job.hood, 'civilian'); if (pal) loose(c, 'friends', pal.id, label, job.hood, take); } break;
    case 'nobody': { known(w, o, 0.5, 2); const by = P(w, f.by); if (by && isAlive(by) && by.id !== me(w).id) remember(w, by.id, me(w).id, { kind: 'esteem', act: 'v2_did_it', w: 5 }); break; }
  }
  // who saw, who is spending, and who has been sent to ask
  const heard = at ? at.noise / 130 : loud ? 0.35 : 0.06, seen = rng.chance(heard) ? pickVictim(c, job.hood, 'civilian') : undefined;
  if (seen) { loose(c, 'face', seen.id, label, job.hood, take, f.firm); out.push(put(seen, LOOSE.face.step[0])); }
  if (came) {
    const flash = job.crew.map((id) => w.people[id]).filter((p) => isAlive(p) && ['greedy', 'drinker', 'gambler', 'addict'].some((t) => has(p, t))), who = at?.man?.key === 'spend' ? P(w, at.man.who) : take / (job.crew.length + 1) > era(w, 150) && rng.chance(0.35) ? rng.pick(flash) : undefined;
    if (who) loose(c, 'spender', who.id, label, job.hood, take, f.firm);
    if (f.whose === 'firm' && FIRM_OF[job.def] !== 'state' && take > era(w, 900) && (loud || rng.chance(0.45))) { const man = pickVictim(c, job.hood, 'civilian'); if (man) loose(c, 'insurer', man.id, label, job.hood, take, f.firm, x.hauls.find((h) => h.job === job.id)?.id); }
    if (job.result === 'clean' && take > era(w, 2000)) x.secret.push({ label, take, since: w.day, job: job.id });
    if (rng.chance(JOB[job.def].goods ? 0.35 : 0.1)) { const p = meet(c, job.hood); if (p) out.push(put(p, anew(c, 'v2:met', MET))); }
  }
  if (!w.player.auto) {
    const robbed = f.whose === 'crooks' ? Object.values(w.outfits).find((q) => !q.dissolved && q.boss === f.loser) : undefined;
    leaves(c, job, f, { loud, came, din: at ? at.noise : loud ? 60 : 15, noise: din }); out.push(...promised(c, job), ...wanted(c, job, caseAt(w, job.id), { loud, came, crooks: robbed }));
  }
  if (at) { at.marks.push(...out); return []; }
  return out;
}
/** The things that every night does, whatever it was: nerve, a name, and a line in the story. */
export function tally(c: Ctx, how: 'good' | 'poor' | 'bad', what: string, won: number) {
  const { w } = c, g = v2(w).small, o = mine(w);
  if (o) { const org = orgOf(w, o); org.hot = how === 'good' ? Math.min(3, Math.max(0, org.hot ?? 0) + 1) : how === 'bad' ? -2 : org.hot ?? 0; known(w, o, how === 'good' ? 1.5 : 0.8, how === 'good' ? 1.2 : how === 'bad' ? -1 : 0); }
  if (!g) return; const n = gameOf(w); n.nights++; n.nerve = lim(n.nerve + (how === 'good' ? 6 : how === 'bad' ? -12 : 0));
  storyLine(w, `${cap(what)}: ${how === 'bad' ? 'it went wrong' : won > 0 ? $(won) : 'it was done'}.`);
}
/** A small night has a morning after it too. */
export function afterFind(c: Ctx, n: Night, how: string, won: number): string[] {
  const { w, rng } = c, f = n.find; if (!f) return []; learn(w, f.hood, 5); const by = P(w, f.by), o = mine(w), label = w.hoods[f.hood].name;
  if (by && isAlive(by) && won > 0) { pay(w, -Math.min(me(w).wealth, won * 0.08), `${nm(by)}, who told you about it`); by.wealth += won * 0.08; }
  if (won > 0 && f.whose === 'own' && rng.chance(how === 'good' ? 0.2 : 0.5)) { if (o) moveSentiment(w, f.hood, o.id, -4, 1); known(w, o, 1, -3); return ['Somebody on your own street is short of something this morning, and they know who was out last night.']; }
  if (won > 0 && f.whose === 'coming') { if (o) moveSentiment(w, f.hood, o.id, 3, 0); known(w, o, 1, 2); return ['Nobody will be sorry for him. An old lady you\'ve never spoken to patted your cheek.']; }
  if (how !== 'good' && rng.chance(0.3)) { const p = pickVictim(c, f.hood, 'civilian'); if (p) { loose(c, 'face', p.id, `The night in ${label}`, f.hood, won); return [put(p, LOOSE.face.step[0])]; } }
  if (won > 0 && rng.chance(0.2)) { const p = meet(c, f.hood); if (p) return [put(p, anew(c, 'v2:met', MET))]; }
  return isHome(w, f.hood) ? [] : [anew(c, 'v2:far', FAR).replace('{h}', label)];
}

// ------------------------------------------------------------------ the weeks after

/** One of them has come to something. */
function comes(c: Ctx, l: Loose) {
  const { w, rng } = c, x = work(w), p = w.people[l.who], T = LOOSE[l.kind], o = mine(w), title = `${T.title}: ${p.first}`; x.loose = x.loose.filter((q) => q !== l);
  if (l.kind === 'friends') { const ours = [me(w), ...(v2(w).small?.friends.map((f) => w.people[f.id]) ?? [])].filter((q) => free(w, q)), hit = rng.pick(ours); if (!hit) return; hit.health = Math.max(20, hit.health - rng.int(12, 28)); tell(c, title, `${put(p, T.done, l)} ${hit.id === w.player.charId ? 'It was you. The eggs were all broken.' : `It was ${nm(hit)}. ${He(hit)}'ll be all right. The eggs were all broken.`} That's them satisfied.`); return; }
  addHeat(me(w), l.kind === 'spender' ? 8 : 14); streetHeat(w, l.hood, 8); noise(w, o, 'jobs', 11); gotOne(c, l, 11);
  if (l.kind === 'unpaid') { if (o) known(w, o, 1, -3); }
  tell(c, title, `${put(p, T.done, l)} This was about “${l.label}”.`);
  const s = x.secret.find((q) => q.label === l.label); if (s) { x.secret = x.secret.filter((q) => q !== s); const fam = rng.chance(0.5) ? orgs(w, 1).filter((q) => q !== o).sort((a, b) => Number(b.turf.includes(l.hood)) - Number(a.turf.includes(l.hood)))[0] : undefined; raise(c, 'v2_leak', { what: '', label: s.label, take: s.take, from: fam ? fam.id : -1 }); }
}
function weekly(c: Ctx) {
  const { w, rng } = c, x = work(w), p = me(w); if (!isAlive(p) || w.player.auto) return;
  for (const l of [...x.loose]) {
    const who = P(w, l.who); if (!isAlive(who) || ((l.kind === 'spender' || l.kind === 'known') && !free(w, who))) { x.loose = x.loose.filter((q) => q !== l); continue; }
    if (l.next > w.day) continue;
    const fades = l.kind === 'insurer' ? l.step >= 2 && rng.chance(0.6) : rng.chance((l.step ? 0.4 : 0.22) + ((x.low ?? 0) > w.day ? 0.25 : 0));
    if (fades) { x.loose = x.loose.filter((q) => q !== l); x.gone.push({ d: w.day, t: put(who, LOOSE[l.kind].fades, l) }); if (x.gone.length > 12) x.gone.shift(); continue; }
    if (l.step >= 2) { comes(c, l); continue; }
    l.step++; l.next = w.day + rng.int(14, 28);
  }
  for (const h of [...x.hauls]) {
    h.hot = Math.max(0, h.hot * 0.94 - 0.8);
    if (rng.chance(h.hot / 2600)) { h.worth = Math.round(h.worth * 0.66); h.hot = lim(h.hot + 20); noise(w, mine(w), 'jobs', 7); tell(c, 'Somebody has been in the cellar', `${anew(c, 'v2:searched', SEARCHED)} It was what came from “${h.label}”.`); }
  }
  for (const s of [...x.secret]) if (w.day - s.since > 540 && !x.loose.some((l) => l.label === s.label) && !x.hauls.some((h) => h.job === s.job)) {
    x.secret = x.secret.filter((q) => q !== s); const it = rng.pick(orgs(w, 1, 2).filter((o) => o !== mine(w))); v2(w).law.quietDone.push({ d: w.day, what: '', label: s.label, take: s.take, blamed: it?.id }); if (it) noise(w, it, 'jobs', 14); storyLine(w, `${s.label}. Nobody ever knew.`);
    tell(c, 'Nobody ever knew', `It's been eighteen months since “${s.label}”. The policeman who had the file has retired, and his son has been given it as a sort of joke. They think that it was ${it ? it.name : 'somebody from out of town'}. You could tell people, one day, when the name is worth more than the secret. You'd find that on this page, at the bottom of The Work.`);
  }
}

// ------------------------------------------------------------------ what can be pressed

const haulAt = (z: Z, t: number) => z.v.work?.hauls.find((h) => h.id === t), looseAt = (z: Z, t: number) => z.v.work?.loose.find((l) => l.id === t);
const priceOf = (z: Z, t: number) => { const l = looseAt(z, t); return l ? Math.max(era(z.w, 20), Math.round((l.take * (l.kind === 'unpaid' ? 0.14 : l.kind === 'friends' ? 0.1 : 0.05) * (1 + l.step * 0.4)) / 5) * 5) : 0; };
const done = (z: Z, l: Loose) => { const x = work(z.w); x.loose = x.loose.filter((q) => q !== l); };
acts('hl', {
  sell: { label: 'Sell it', hint: 'Now, for what it\'ll fetch today.', hours: 1, tip: 'Each buyer is a person with a price. The best prices come from people who won\'t touch anything that\'s still being looked for.', can: (z, t) => (haulAt(z, t) ? undefined : ''),
    subs: (z, t) => { const h = haulAt(z, t)!; return rows(z.w, h).filter((b) => !b.block).map((b) => ({ key: String(b.who), label: nm(z.w.people[b.who]), hint: `${$(h.worth * b.rate)}. ${b.line}` })); },
    run: (z, t, a) => { const h = haulAt(z, t)!, b = rows(z.w, h).find((q) => String(q.who) === a && !q.block); if (!b) return ''; const n = h.worth * b.rate, more = sell(z.c, h, b.who, b.rate), p = z.w.people[b.who]; return `${nm(p)} looked at all of it, one thing at a time, and said ${$(n)}. ${He(p)} counted it twice, and so did you. ${more.join(' ')}`; } },
  dump: { label: 'Put it in the river', hint: 'All of it. Nobody can find what isn\'t there, and nobody gets paid.', hours: 1, hard: true, can: (z, t) => (haulAt(z, t) ? undefined : ''), run: (z, t) => { const h = haulAt(z, t)!, x = work(z.w), j = jobAt(z.w, h.job); x.hauls = x.hauls.filter((q) => q !== h); x.loose = x.loose.filter((l) => l.label !== h.label || l.kind !== 'insurer'); noise(z.w, z.o, 'jobs', -8); for (const id of j?.crew ?? []) if (isAlive(z.w.people[id])) remember(z.w, id, z.me.id, { kind: 'slight', act: 'short_end', w: 7 }); if (j) { j.held = undefined; j.take = 0; } return 'It took three trips. The last box floated for a while, and you all stood there and watched it, not saying anything.'; } },
});
acts('le', {
  pay: { label: (z, t) => (looseAt(z, t)?.kind === 'unpaid' ? 'Pay what you owe' : looseAt(z, t)?.kind === 'spender' ? 'Buy him something himself, and hold on to the rest' : 'Pay for it to be forgotten'), hint: 'It nearly always works, and it costs what it costs.', hours: 1, price: priceOf, can: (z, t) => { const l = looseAt(z, t); return !l || ['insurer', 'known', 'style'].includes(l.kind) ? '' : undefined; },
    run: (z, t) => { const l = looseAt(z, t)!, p = z.w.people[l.who]; done(z, l); p.wealth += priceOf(z, t); remember(z.w, p.id, z.me.id, { kind: 'debt', act: 'v2_paid_quiet', w: 6 }); return l.kind === 'friends' ? `You sat in the car with ${nm(p)} for ten minutes. ${He(p)} said that it had only ever been business, and that ${he(p)} had never liked the man.` : `${nm(p)} put it away without looking at it, and asked after your mother.`; } },
  scare: { label: 'Explain what would happen', hint: 'It costs nothing. If it goes badly it brings things on.', hours: 1, hard: true, can: (z, t) => (['face', 'friends', 'unpaid', 'car', 'room'].includes(looseAt(z, t)?.kind ?? '') ? undefined : ''), odds: (z, t) => scareOdds(z, looseAt(z, t)!),
    run: (z, t) => { const l = looseAt(z, t)!, p = z.w.people[l.who]; if (z.rng.chance(scareOdds(z, l))) { done(z, l); remember(z.w, p.id, z.me.id, { kind: 'dread', act: 'threatened', w: 16 }); if (z.o) moveSentiment(z.w, l.hood, z.o.id, -2, 4); return `You didn't raise your voice. ${nm(p)} said that ${he(p)} had very bad eyes, and had been meaning to see somebody about them.`; } l.step = Math.min(2, l.step + 1); l.next = Math.min(l.next, z.w.day + 7); return `${nm(p)} heard you out. Then ${he(p)} said, quite loudly, "What did you say your name was?"`; } },
  word: { label: 'Have a word', hint: 'In private, about coats.', hours: 1, can: (z, t) => (looseAt(z, t)?.kind === 'spender' ? undefined : ''), odds: (z, t) => lim(heeds(z.w, z.w.people[looseAt(z, t)!.who], z.me) / 100 + 0.15, 0.1, 0.96),
    run: (z, t) => { const l = looseAt(z, t)!, p = z.w.people[l.who]; if (z.rng.chance(lim(heeds(z.w, p, z.me) / 100 + 0.15, 0.1, 0.96))) { done(z, l); return `${nm(p)} looked at ${his(p)} shoes. They were new as well. ${He(p)} has given you the rest of it to look after.`; } l.next = Math.min(l.next + 5, z.w.day + 14); return `${nm(p)} agreed with every word, and paid for the drinks.`; } },
  back: { label: 'Sell it back to them', hint: 'Nine tenths of what it\'s worth, in a railway locker, and no questions.', hours: 2, tip: 'It\'s cheaper for them than paying the claim. You need to have the goods still.', can: (z, t) => { const l = looseAt(z, t); return l?.kind !== 'insurer' ? '' : z.v.work!.hauls.some((h) => h.label === l.label) ? undefined : 'You haven\'t got it any more.'; },
    run: (z, t) => { const l = looseAt(z, t)!, h = z.v.work!.hauls.find((q) => q.label === l.label)!, p = z.w.people[l.who]; done(z, l); const n = h.worth * 0.9, more = sell(z.c, h, -1, 0.9); noise(z.w, z.o, 'jobs', -6); return `${nm(p)} put ${$(n)} in a locker at the station, and you put the key to a different locker in the post. ${He(p)} wrote to say that it had been a pleasure. ${more.join(' ')}`; } },
  lie: { label: 'Give him somebody else to look at', hint: 'A name, let slip over the soup.', hours: 2, hard: true, can: (z, t) => (looseAt(z, t)?.kind === 'insurer' ? undefined : ''), odds: (z) => lim(0.35 + (skill(z.me, 'cunning') - 8) * 0.045, 0.1, 0.9), subs: (z) => orgs(z.w, 2, 3).filter((o) => o !== z.o).sort((a, b) => cred(orgOf(z.w, b)) - cred(orgOf(z.w, a))).slice(0, 8).map((o) => ({ key: String(o.id), label: cap(o.name) })),
    run: (z, t, a) => { const l = looseAt(z, t)!, p = z.w.people[l.who], o = z.w.outfits[Number(a)]; if (z.rng.chance(lim(0.35 + (skill(z.me, 'cunning') - 8) * 0.045, 0.1, 0.9))) { done(z, l); noise(z.w, o, 'jobs', 14); return `${nm(p)} wrote it down, and thanked you, and paid for the soup. ${He(p)} is parked outside ${o.name}'s now.`; } l.step = Math.min(2, l.step + 1); if (z.o) (o.grudges ??= {})[z.o.id] = (o.grudges[z.o.id] ?? 0) + 8; return `${nm(p)} wrote it down. Then ${he(p)} went and asked them, and told them who had said so.`; } },
});
const scareOdds = (z: Z, l: Loose) => lim(0.4 + (skill(z.me, 'nerve') + skill(z.me, 'presence') - 16) * 0.03 + (z.o ? cred(orgOf(z.w, z.o)) / 300 : 0) - (l.kind === 'friends' ? 0.18 : 0), 0.08, 0.92);

export function afterView(z: Z) {
  const { w } = z, x = work(w);
  return {
    hauls: x.hauls.map((h) => ({ id: h.id, label: h.label, worth: h.worth, hot: Math.round(h.hot), word: h.hot > 60 ? 'They\'re looking for it everywhere' : h.hot > 32 ? 'People are still talking about it' : h.hot > 16 ? 'Nearly forgotten' : 'Nobody is looking', since: Math.round((w.day - h.since) / 30), acts: offers(z, h.id, 'hl.sell', 'hl.dump') })),
    loose: x.loose.map((l) => ({ id: l.id, who: l.who, job: l.job, title: LOOSE[l.kind].title, tip: LOOSE[l.kind].tip, line: put(w.people[l.who], LOOSE[l.kind].step[Math.min(2, l.step)], l), step: l.step, about: l.label, acts: offers(z, l.id, 'tr.sink', 'bk.hide', 'tr.cousin', 'tr.move', 'tr.teach', 'le.pay', 'le.word', 'le.back', 'le.lie', 'le.scare') })).sort((a, b) => b.step - a.step),
    buyers: rows(w, { hot: 0, worth: 1e9 }).map(({ who, label, line, rate, bought }) => ({ who, label, line, rate: Math.round(rate * 100), bought })), secrets: x.secret.map((s) => ({ label: s.label, take: s.take, months: Math.max(0, Math.ceil((540 - (w.day - s.since)) / 30)) })),
    told: v2(w).law.quietDone.map((d) => ({ label: d.label ?? d.what, take: d.take, claimed: !!d.claimed, blamed: d.blamed !== undefined ? w.outfits[d.blamed]?.name : undefined })).reverse(), claim: offers(z, 0, 'qj.claim'),
  };
}
export const after: Part = {
  key: 'after', week: weekly,
  keep: (w) => { const x = v2(w).work; return x ? [...x.loose.map((l) => l.who), ...x.buyers.map((b) => b.who)] : []; },
};
