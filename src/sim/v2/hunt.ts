// A crew that was robbed wants to know who. It gives one of its own men the job, and he has a list and a day. Trails that were
// never cut put the player's name up; old grudges put up everybody else's. He can be seen at a christening, pay his envelope with a
// straight face, leave somebody's glove on the step, or go round with the man and help him look. When the day comes they believe
// something, and it need not be true. What really happened is kept by whoever was there.
import { evOpt as opt, registerSpecs } from '../events';
import { groundOf, labelOf } from '../jobs';
import { He, he, nm, his } from '../text';
import { remember } from '../world';
import type { Job } from '../types';
import { AFTER, BLAMED, EARED, ENVELOPE, GAVE, HELPED, NEVER, OWNED, placed, PLANTED, SEEN, TELLS, UNHELPED, UNPLANTED } from './data/hunt';
import { dealOf, strike } from './affiliates';
import { gameOf } from './small';
import { work } from './heard';
import { caseAt, cases, jot, live } from './trail';
import type { Case, Hunt, Tell, Truth } from './types';
import { acts, anew, big, cap, cred, era, free, has, heeds, isAlive, isInside, known, lim, loyalty, me, members, mine, nid, note, offers, orgOf, orgs, P, pay, raise, skill, tell, v2, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

export const put = (s: string, o?: Outfit, n?: Person, b?: Outfit, v?: Person) => cap(s.replace(/\{o\}/g, o?.name ?? 'they').replace(/\{b\}/g, b?.name ?? 'somebody').replace(/\{n\}/g, n ? nm(n) : 'their man').replace(/\{v\}/g, v ? nm(v) : 'one of them')).replace(/([.?!] )([a-z])/g, (_m, a: string, d: string) => a + d.toUpperCase());
const grudge = (a: Outfit, b: Outfit, n: number) => { (a.grudges ??= {})[b.id] = Math.max(0, (a.grudges[b.id] ?? 0) + n); };
const standing = (o?: Outfit): o is Outfit => !!o && !o.dissolved;

/** Whose ground it is, when they are people one would ask. */
export function askable(w: World, job: Job): Outfit | undefined {
  const o = mine(w), g = groundOf(w, job.hood, o?.id), f = work(w).faces[job.id]; if (!o || !g || !f || (f.whose === 'crooks' && f.loser === g.boss) || o.turf.includes(job.hood)) return undefined;
  return orgOf(w, g).tier <= orgOf(w, o).tier ? g : undefined;
}
export const tellOf = (w: World, job: Job): Tell => (askable(w, job) ? work(w).faces[job.id]?.tell ?? 'nothing' : 'nothing');
export const tellView = (w: World, job: Job) => { const g = askable(w, job); return g && { them: g.name, rows: (Object.keys(TELLS) as Tell[]).map((k) => ({ key: k, ...TELLS[k], on: tellOf(w, job) === k })) }; };
/** They let you be there, so nobody asks what you're doing. */
export const leave = (w: World, job: Job) => (tellOf(w, job) === 'nothing' ? 0 : 0.05);
export const FEE = (w: World) => era(w, 12);

/** What was promised to the people whose ground it was. Goods in a cellar pay when they are sold. */
export function promised(c: Ctx, job: Job): string[] {
  const { w } = c, g = askable(w, job), t = tellOf(w, job), take = job.take ?? 0; if (!g || take <= 0 || (t !== 'share' && t !== 'lie')) return [];
  const part = t === 'share' ? 0.2 : 0.2 / 3, h = work(w).hauls.find((q) => q.job === job.id); if (h) { h.owe = { to: g.id, part }; return [`${cap(g.name)} will want their fifth when it's sold.`]; }
  return [paid(c, g, take * part, t === 'share')];
}
export function paid(c: Ctx, g: Outfit, n: number, fair: boolean): string {
  const { w } = c, x = Math.min(me(w).wealth, n), b = P(w, g.boss); pay(w, -x, `${g.name}, for working on their ground`); g.cash += Math.round(x); if (fair) { grudge(g, mine(w)!, -6); known(w, mine(w), 1, 3); if (b && isAlive(b)) remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_asked_first', w: 6 }); }
  return fair ? `${cap(g.name)} had ${$(x)}, in an envelope, before they'd thought of asking.` : `${cap(g.name)} had ${$(x)}, and said that it was a pity it had been such a poor night.`;
}

/** Somebody has lost by it, and can't go to the police. */
export function wanted(c: Ctx, job: Job, k: Case | undefined, o: { loud: boolean; came: boolean; crooks?: Outfit }): string[] {
  const { w, rng } = c, us = mine(w), told = tellOf(w, job), g = o.crooks ?? askable(w, job), take = job.take ?? 0; if (!us || !standing(g) || g === us) return [];
  const minds = o.crooks ? (o.came ? 0.92 : o.loud ? 0.6 : 0.2) : told === 'share' ? 0 : !o.came && !o.loud ? 0 : told === 'lie' ? (o.loud ? 0.4 : 0.2) : take < era(w, 80) && !o.loud ? 0 : (o.loud ? 0.8 : 0.3) + Math.min(0.2, take / era(w, 20000));
  if (!rng.chance(minds)) return [];
  const men = members(w, g).filter((p) => p.id !== g.boss && free(w, p)).sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning')), man = men[0] ?? P(w, g.boss); if (!man || !isAlive(man)) return [];
  const list: Record<number, number> = {}, foes = new Set(w.wars.filter((q) => q.ended === undefined && (q.a === g.id || q.b === g.id)).map((q) => (q.a === g.id ? q.b : q.a)));
  const others = orgs(w).filter((q) => q !== g && q !== us && isAlive(P(w, q.boss))).map((q) => ({ q, n: (g.grudges?.[q.id] ?? 0) * 0.5 + (foes.has(q.id) ? 22 : 0) + (q.turf.includes(job.hood) ? 9 : 0) + orgOf(w, q).noise.jobs / 12 + rng.next() * 6 })).sort((a, b) => b.n - a.n).slice(0, 5);
  for (const { q, n } of others) list[q.id] = Math.min(34, 8 + n);
  list[us.id] = lim((o.loud ? 17 : 4) + (told === 'small' && take > era(w, 250) ? 22 : 0) + (told === 'lie' ? 9 : 0) + (g.grudges?.[us.id] ?? 0) * 0.3 + (us.turf.some((h) => h === job.hood) ? 8 : 0));
  const hunt: Hunt = { of: g.id, man: man.id, due: w.day + rng.int(45, 75), told, list, did: [] };
  const x = k ?? { job: job.id, label: labelOf(job), hood: job.hood, day: w.day, take, crew: [job.leader, ...job.crew].filter((id) => id !== w.player.charId), hot: 0, noise: 0, got: [], log: [] }; if (!k) cases(w).push(x);
  x.hunt = hunt; const line = put(anew(c, 'v2:gave', GAVE), g, man); jot(w, x, line); return [line];
}

const others = (w: World, h: Hunt) => Object.entries(h.list).map(([id, n]) => ({ o: w.outfits[Number(id)], n })).filter((q) => standing(q.o)).sort((a, b) => b.n - a.n);
/** Somebody on that side who would tell him. */
const friendIn = (w: World, h: Hunt): Person | undefined => { const g = w.outfits[h.of]; return g && members(w, g).find((p) => p.id !== h.man && free(w, p) && loyalty(w, p.id, me(w).id) > 25); };
const hears = (w: World, h: Hunt) => (h.heard !== undefined && w.day - h.heard < 21) || !!friendIn(w, h);
const shut = (w: World, k: Case) => { k.hunt = undefined; if (k.man === undefined) work(w).cases = cases(w).filter((q) => q !== k); };

function week(c: Ctx) {
  const { w, rng } = c, us = mine(w); if (!isAlive(me(w)) || w.player.auto) return;
  for (const k of [...cases(w)]) {
    const h = k.hunt; if (!h) continue; const g = w.outfits[h.of]; if (!standing(g) || !us || g === us) { shut(w, k); continue; }
    let man = P(w, h.man); if (!man || !free(w, man) || man.outfitId !== g.id) { const next = members(w, g).filter((p) => p.id !== g.boss && free(w, p)).sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0]; if (!next) { shut(w, k); continue; } jot(w, k, `${nm(next)} has it now. ${He(next)} is starting again from the beginning.`); man = next; h.man = next.id; h.list[us.id] = (h.list[us.id] ?? 0) * 0.7; }
    const sharp = lim(0.6 + (skill(man, 'cunning') - 8) * 0.07, 0.5, 1.5), n = live(w, k), hot = work(w).loose.filter((l) => l.job === k.job).reduce((s, l) => s + 1 + l.step, 0);
    h.list[us.id] = lim((h.list[us.id] ?? 0) + (n ? (1.2 + hot * 1.1) * sharp : -2));
    for (const id of Object.keys(h.list)) if (Number(id) !== us.id) h.list[Number(id)] = lim(h.list[Number(id)] + rng.next() * 5.4 - 1.2);
    if (h.due <= w.day || others(w, h)[0]?.n >= 82) ends(c, k, h, g, man);
  }
}
function remembers(w: World, k: Case, of: number, blamed?: number) { const who = k.crew.filter((id) => isAlive(w.people[id])); if (who.length) (work(w).truths ??= []).push({ id: nid(w), label: k.label, of, blamed, who, day: k.day, take: k.take }); }
/** The day has come, and they believe something. */
function ends(c: Ctx, k: Case, h: Hunt, g: Outfit, man: Person) {
  const { w, rng } = c, us = mine(w)!, top = others(w, h)[0]; shut(w, k); const x = work(w), log = (t: string) => { x.gone.push({ d: w.day, t: `${k.label}. ${t}` }); if (x.gone.length > 12) x.gone.shift(); };
  if (!top || top.n < 36) { log(put(anew(c, 'v2:never', NEVER), g, man)); known(w, us, 0, 1); remembers(w, k, g.id); return; }
  if (top.o === us) { raise(c, 'v2_found', { of: g.id, man: man.id, label: k.label, take: k.take, lied: h.told === 'lie' || h.told === 'small' ? 1 : 0 }); return; }
  const hit = members(w, top.o).filter((p) => p.id !== top.o.boss && free(w, p)), v = hit.length ? rng.pick(hit) : P(w, top.o.boss);
  if (v && isAlive(v)) { v.health = Math.max(12, v.health - 38); remember(w, v.id, man.id, { kind: 'wound', act: 'beaten_for_it', w: 22 }); }
  grudge(g, top.o, 34); grudge(top.o, g, 26); remembers(w, k, g.id, top.o.id); const t = put(anew(c, 'v2:blamed', BLAMED), g, man, top.o, v);
  log(`${cap(g.name)} settled on ${top.o.name}.`); note(w, `${cap(g.name)} have hurt somebody from ${top.o.name} over “${k.label}”. ${cap(top.o.name)} say that they had nothing to do with it.`, [man, v], 1, true);
  tell(c, `They think it was ${top.o.name}`, `${t}\n\n${AFTER}`);
}

// ------------------------------------------------------------------ years later

const truthAt = (w: World, id: unknown) => (work(w).truths ?? []).find((t) => t.id === Number(id));
function month(c: Ctx) {
  const { w, rng } = c, x = work(w), p = me(w); if (!x.truths?.length || !isAlive(p) || isInside(w, p) || w.player.auto) return;
  x.truths = x.truths.filter((t) => standing(w.outfits[t.of]) && t.of !== mine(w)?.id && (t.who = t.who.filter((id) => isAlive(w.people[id]) && id !== p.id)).length > 0);
  for (const t of x.truths) {
    if (w.day - t.day < 300) continue;
    const q = t.who.map((id) => w.people[id]).find((q) => { const l = loyalty(w, q.id, p.id), poor = q.wealth < era(w, 150); return rng.chance(0.0015 + (l < 0 ? 0.01 : l < 20 ? 0.003 : 0) + (poor ? 0.003 : 0) + (has(q, 'greedy') ? 0.003 : 0)); });
    if (q && free(w, q) && big(w)) { raise(c, 'v2_truth', { id: t.id, who: q.id }); return; }
  }
}
/** It is out. The ones who were robbed mind, and so do the ones who were hurt for it. */
function out(c: Ctx, t: Truth, n = 1): string {
  const { w } = c, x = work(w), us = mine(w), g = w.outfits[t.of], b = t.blamed === undefined ? undefined : w.outfits[t.blamed]; x.truths = (x.truths ?? []).filter((q) => q !== t); if (!us || !standing(g)) return '';
  grudge(g, us, 30 * n); known(w, us, 5, n < 1 ? 5 : -6); if (standing(b) && b !== us) { grudge(b, us, 20 * n); grudge(g, b, -30); grudge(b, g, -14); return ` ${cap(b.name)} have heard too. They had a man in bed for a month over it.`; } return '';
}
const asks = (w: World, t: Truth) => Math.max(era(w, 90), Math.round((t.take * 0.15) / 5) * 5);
const X = (x: Record<string, unknown>, k: string) => Number(x[k]);
const firm = (w: World, p: Person) => lim(heeds(w, p, me(w)) / 110, 0.08, 0.9), hard = (w: World) => lim(0.42 + (skill(me(w), 'nerve') + skill(me(w), 'presence') - 16) * 0.03, 0.1, 0.92), face = (w: World) => lim(0.34 + (skill(me(w), 'presence') + skill(me(w), 'cunning') - 16) * 0.03, 0.08, 0.88);
const back = (x: Record<string, unknown>) => Math.round((X(x, 'take') * 1.25) / 5) * 5;
function wire() {
  registerSpecs({
    v2_found: {
      title: (c, x) => `${cap(c.w.outfits[X(x, 'of')]?.name ?? 'They')} know`,
      text: (c, x) => { const { w } = c, g = w.outfits[X(x, 'of')], p = w.people[X(x, 'man')]; return `${nm(p)} sat down across from you and took ${his(p)} hat off, and put it on ${his(p)} knee. ${He(p)} told you about “${String(x.label)}”. ${He(p)} told you all of it, in order, including what the weather was like. ${He(p)} had one or two of the names wrong and ${he(p)} had yours right.\n\n${x.lied ? `"You came to us," he said. "You sat there. You said it would be a small thing." He seemed more hurt than angry. ` : ''}"${cap(g?.name ?? 'they')} would like to know what you think should happen," ${he(p)} said.`; },
      options: (c, x) => { const { w } = c, n = back(x), o = mine(w); return [opt('pay', `Give it all back, and a quarter on top: ${$(n)}`, 'It\'s over, and they\'ll say that you behaved well.', me(w).wealth >= n ? undefined : 'You haven\'t got it.'), opt('work', '"You need somebody who can do that."', o && !dealOf(w, o.id) ? 'You\'d be theirs, for a cut of what you make.' : 'You owe them one job, and a good one.'), opt('deny', '"Who told you that?"', face(w) > 0.55 ? 'He might believe you. You\'re good at this.' : 'He has come a long way to hear it.'), opt('no', 'Ask him what they mean to do about it', 'Everybody will hear that you said it.')]; }, auto: (c, x) => (me(c.w).wealth >= back(x) ? 'pay' : 'work'),
      resolve: (c, x, k) => {
        const { w, rng } = c, g = w.outfits[X(x, 'of')], o = mine(w), p = w.people[X(x, 'man')], b = P(w, g?.boss); if (!standing(g) || !o) return 'By the time that you had an answer there was nobody to give it to.'; const d = dealOf(w, o.id); if (d && d.to === g.id) d.leash = lim(d.leash - 15);
        const hunted = () => { if (v2(w).small) gameOf(w).hunted = { by: g.id, due: w.day + 25 }; };
        if (k === 'pay') { const n = Math.min(me(w).wealth, back(x)); pay(w, -n, `${g.name}, who had found out`); g.cash += n; grudge(g, o, -10); known(w, o, 4, 5); return `${nm(p)} counted it, and gave you back a ten that you'd put in twice. ${put('{o} have told people that you made a mistake and paid for it. In some streets that\'s a compliment.', g)}`; }
        if (k === 'work') { known(w, o, 5, 1); if (!d) { strike(c, o, g, { depth: 'record', leash: 46, cut: 0.2 }); return `He thought about that for as long as it takes to smoke one. "You'd ask first," he said. You said that you would. You're with ${g.name} now, and a fifth of everything goes up the hill.`; } grudge(g, o, 6); if (b && isAlive(b)) remember(w, b.id, me(w).id, { kind: 'debt', act: 'v2_owes_job', w: 6 }); return `"One," he said, "and it had better be beautiful." ${cap(g.name)} haven't said when.`; }
        if (k === 'deny') { if (rng.chance(face(w))) { grudge(g, o, 5); return `${nm(p)} looked at you, and then at ${his(p)} notes. There was a gap in them and you'd found it. "I'll have to go back," ${he(p)} said. ${He(p)} won't. ${He(p)}'s sixty pages in and ${he(p)} hates it.`; } grudge(g, o, 32); known(w, o, 3, -8); if (isAlive(p)) remember(w, p.id, me(w).id, { kind: 'slight', act: 'lied_to', w: 14 }); hunted(); return `${He(p)} wrote that down too. "I said that you'd say that," said ${nm(p)}, and put ${his(p)} hat back on. "I was hoping you'd be better at it."`; }
        grudge(g, o, 42); known(w, o, 9, 1); hunted(); return `${nm(p)} smiled for the first time. "I'll tell them you asked," ${he(p)} said. ${He(p)} finished ${his(p)} coffee and ${he(p)} paid for it, and ${he(p)} paid for yours.`;
      },
    },
    v2_truth: {
      title: (c, x) => `${c.w.people[X(x, 'who')]?.first ?? 'Somebody'} remembers`,
      text: (c, x) => { const { w } = c, t = truthAt(w, x.id), p = w.people[X(x, 'who')], g = w.outfits[t?.of ?? -1], b = w.outfits[t?.blamed ?? -1], y = t ? Math.max(1, Math.round((w.day - t.day) / 365)) : 1; if (!t || !g) return `${nm(p)} wanted to talk about old times, and then couldn't think of any.`; return `${nm(p)} has been thinking about “${t.label}”. It was ${y === 1 ? 'a year' : `${y} years`} ago. ${He(p)} laughed about it, and wiped ${p.sex === 'f' ? 'her' : 'his'} eyes. "${cap(g.name)} never did find out, did they?" ${standing(b) ? `${he(p)} said. "They still think it was ${b.name}. That poor bastard with the bad leg." ` : `${he(p)} said. `}Then ${he(p)} looked into ${p.sex === 'f' ? 'her' : 'his'} glass, and told you what the rent was.`; },
      options: (c, x) => { const { w } = c, t = truthAt(w, x.id), p = w.people[X(x, 'who')]; if (!t) return [opt('drop', 'Buy a round')]; const n = asks(w, t); return [opt('pay', `See to the rent: ${$(n)}`, 'He\'ll be happy for years, or for a while.'.replace('He', He(p)), me(w).wealth >= n ? undefined : 'You haven\'t got it.'), opt('word', '"You were there too, remember."', firm(w, p) > 0.6 ? 'That ought to be enough.' : 'It may not be enough.'), opt('scare', 'Walk home with ' + (p.sex === 'f' ? 'her' : 'him'), 'And talk about stairs, and how steep they are.'), opt('first', 'Go and tell them yourself, before anybody else does', 'They\'ll mind less, if it comes from you.')]; }, auto: () => 'word',
      resolve: (c, x, k) => {
        const { w, rng } = c, t = truthAt(w, x.id), p = w.people[X(x, 'who')]; if (!t || !p) return 'It was a good evening. Nobody said anything.'; const g = w.outfits[t.of], forget = () => { t.who = t.who.filter((id) => id !== p.id); };
        const spilt = () => `Three weeks later somebody from ${g.name} didn't shake your hand.${out(c, t)}`;
        if (k === 'pay') { const n = asks(w, t); pay(w, -n, `${nm(p)}, who has a good memory`); p.wealth += n; remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_paid_quiet', w: 9 }); if (!has(p, 'greedy')) forget(); return `${nm(p)} was so grateful that it was hard to watch. ${has(p, 'greedy') ? `${He(p)} has bought a new glass to look into.` : `${He(p)} has gone back to telling people about the fire.`}`; }
        if (k === 'word') { if (rng.chance(firm(w, p))) { forget(); return `${nm(p)} thought about where ${he(p)} had been standing that night. ${He(p)} asked if you wanted another.`; } return `"I was only holding the door," ${he(p)} said. ${spilt()}`; }
        if (k === 'scare') { if (rng.chance(hard(w))) { forget(); remember(w, p.id, me(w).id, { kind: 'dread', act: 'threatened', w: 18 }); return `You saw ${p.sex === 'f' ? 'her' : 'him'} right to the door. ${He(p)} went up holding the rail with both hands.`; } remember(w, p.id, me(w).id, { kind: 'slight', act: 'v2_leant', w: 12 }); return `${He(p)} said good night very politely, and went straight out again by the back. ${spilt()}`; }
        if (k === 'first') { const more = out(c, t, 0.35); return `You told it well, against yourself, and left in the part about the dog. ${cap(g.name)} were quiet for a while. Then the old man said that he'd paid for a new lock.${more}`; } return '';
      },
    },
  });
}

// ------------------------------------------------------------------ what can be pressed

const H = (z: Z, t: number) => caseAt(z.w, t)?.hunt, on = (z: Z, h: Hunt, id: number, n: number) => { h.list[id] = lim((h.list[id] ?? 0) + n); }, us = (z: Z, h: Hunt, n: number) => { if (z.o) on(z, h, z.o.id, n); };
const plants = (z: Z) => lim(0.42 + (skill(z.me, 'cunning') - 8) * 0.045, 0.1, 0.92);
const helps = (z: Z, h: Hunt) => lim(0.5 + (skill(z.me, 'presence') - 8) * 0.03 + (skill(z.me, 'cunning') - 8) * 0.025 + loyalty(z.w, h.man, z.me.id) / 250 - h.did.filter((d) => d === 'help').length * 0.1, 0.08, 0.92);
const whom = (z: Z, h: Hunt) => orgs(z.w).filter((o) => o !== z.o && o.id !== h.of && isAlive(P(z.w, o.boss))).sort((a, b) => (h.list[b.id] ?? -1) - (h.list[a.id] ?? -1) || cred(orgOf(z.w, b)) - cred(orgOf(z.w, a))).slice(0, 8).map((o) => ({ key: String(o.id), label: cap(o.name), hint: hears(z.w, h) && h.list[o.id] !== undefined ? `They're ${placed(h.list[o.id])}.` : undefined }));
acts('hn', {
  ear: { label: 'Find out who is on the list', hint: 'Somebody over there talks, for a bottle.', hours: 2, price: (z) => era(z.w, 15), can: (z, t) => { const h = H(z, t); return !h ? '' : hears(z.w, h) ? '' : undefined; }, tip: 'You\'ll know for about three weeks. If you have a friend among them, you always know.', run: (z, t) => { H(z, t)!.heard = z.w.day; return anew(z.c, 'v2:eared', EARED); } },
  seen: { label: 'Have been somewhere else', hint: 'A christening, a card game, a priest. A room full of people who\'ll swear to it.', hours: 3, price: (z) => era(z.w, 14), can: (z, t) => { const h = H(z, t), k = caseAt(z.w, t); return !h ? '' : h.did.includes('seen') ? 'You\'ve been in two places that night already. Three would be greedy.' : z.w.day - k!.day > 35 ? 'It\'s too long ago. Nobody could say which night it was.' : undefined; }, run: (z, t) => { const h = H(z, t)!; h.did.push('seen'); us(z, h, -15); return anew(z.c, 'v2:seen', SEEN); }, tip: 'It takes you a good way down their list. It has to be done while people could still mix up one Thursday with another.' },
  usual: { label: 'Bring the usual envelope, and be sorry for them', hint: 'On Friday, on time, with your hat off.', hours: 1, price: (z) => era(z.w, 30), can: (z, t) => { const h = H(z, t); return !h ? '' : h.did.includes('usual') ? 'You\'ve been sorry once. If you were any sorrier they\'d wonder.' : undefined; }, run: (z, t) => { const h = H(z, t)!, g = z.w.outfits[h.of]; h.did.push('usual'); us(z, h, -10); g.cash += era(z.w, 30); return put(anew(z.c, 'v2:env', ENVELOPE), g, P(z.w, h.man)); }, tip: 'A man who has robbed somebody doesn\'t usually bring them money. It takes you a little way down their list, once.' },
  plant: { label: 'Leave something of somebody else\'s behind', hint: 'A glove, a matchbook. He finds it, and thinks that he\'s clever.', hours: 3, price: (z) => era(z.w, 20), hard: true, can: (z, t) => (H(z, t) ? undefined : ''), odds: plants, subs: (z, t) => whom(z, H(z, t)!), tip: 'If he takes it, somebody who had nothing to do with it goes to the top of the list. Somebody may be hurt for it, and two crews may go to war. If he doesn\'t, you go up it yourself.',
    run: (z, t, a) => { const h = H(z, t)!, b = z.w.outfits[Number(a)], g = z.w.outfits[h.of], m = P(z.w, h.man); if (z.rng.chance(plants(z))) { on(z, h, b.id, 30); us(z, h, -10); return put(anew(z.c, 'v2:planted', PLANTED), g, m, b); } us(z, h, 16); return put(UNPLANTED, g, m); } },
  help: { label: 'Offer to help them look', hint: 'You go round with him, and say what he\'s thinking.', hours: 3, hard: true, can: (z, t) => (H(z, t) ? undefined : ''), odds: (z, t) => helps(z, H(z, t)!), subs: (z, t) => whom(z, H(z, t)!), tip: 'You see the list, and you can put a name into his head. Each time you do it he has longer to look at you.',
    run: (z, t, a) => { const h = H(z, t)!, b = z.w.outfits[Number(a)], g = z.w.outfits[h.of], m = P(z.w, h.man), ok = z.rng.chance(helps(z, h)); h.did.push('help'); h.heard = z.w.day; if (ok) { on(z, h, b.id, 16); us(z, h, -12); return put(anew(z.c, 'v2:helped', HELPED), g, m, b); } us(z, h, 15); return put(UNHELPED, g, m); } },
  own: { label: 'Go and own up', hint: 'With the money, before he works it out.', hours: 2, price: (z, t) => Math.round((caseAt(z.w, t)!.take * 1.1) / 5) * 5, can: (z, t) => (H(z, t) ? undefined : ''), tip: 'It costs all of it and a tenth more. They\'ll think better of you than they did before, and nobody else is hurt.',
    run: (z, t) => { const k = caseAt(z.w, t)!, h = k.hunt!, g = z.w.outfits[h.of], b = P(z.w, g.boss); g.cash += Math.round(k.take * 1.1); if (z.o) grudge(g, z.o, -8); known(z.w, z.o, 3, 7); if (b && isAlive(b)) remember(z.w, b.id, z.me.id, { kind: 'esteem', act: 'v2_owned_up', w: 9 }); shut(z.w, k); return OWNED[0]; } },
});

export function huntView(z: Z, k: Case) {
  const { w } = z, h = k.hunt!, g = w.outfits[h.of], hear = hears(w, h), f = friendIn(w, h), mineN = z.o ? h.list[z.o.id] ?? 0 : 0;
  return { them: g?.name ?? 'Somebody', who: h.man, days: Math.max(1, h.due - w.day), told: h.told === 'nothing' ? undefined : TELLS[h.told].label, friend: f?.id, list: hear ? others(w, h).slice(0, 6).map((q) => ({ name: q.o === z.o ? 'You' : cap(q.o.name), you: q.o === z.o, n: Math.round(q.n), word: placed(q.n).replace(/^on it, /, '') })) : undefined, bad: hear && mineN >= 38, acts: offers(z, k.job, 'hn.ear', 'hn.seen', 'hn.usual', 'hn.plant', 'hn.help', 'hn.own') };
}
export const hunt: Part = {
  key: 'hunt', wire, week, month,
  keep: (w) => (v2(w).work?.truths ?? []).flatMap((t) => t.who),
};
