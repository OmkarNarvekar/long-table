// His job in the daytime: a place, a boss, and two or three people who work there. It pays by itself. What matters is the rest of it.
// He can borrow something for a night, somebody will swear that he was there, and he sees how the place works. In the end he can go up
// in it, or rob it. Robbing it is the best job he will ever hear of, and the whole trade finds out what he is if it goes wrong.
import { JOB } from '../../data/jobs';
import { evOpt as opt, registerSpecs } from '../../events';
import { labelOf, liveDef, makeJob, placeFit } from '../../jobs';
import { jail } from '../../prison';
import { newcomer, somebody } from '../../somebody';
import { addPay } from '../openly';
import { He, he, nm } from '../../text';
import type { Job } from '../../types';
import { remember } from '../../world';
import { kindOf } from '../craft';
import { GOOD_FROM } from '../data/goodwill';
import { NOTICED, PAYDAY, POST, POSTS, QUIT, STAGES, SWORE, UNSWORN, type PostDef } from '../data/posts';
import { NIGHT } from '../data/craft';
import { isHome, jobMade, learn, work } from '../heard';
import { caseAt, hands, jot } from '../trail';
import type { PostV2 } from '../types';
import { acts, anew, cap, era, free, isAlive, isInside, known, lim, me, mine, noise, offers, P, pay, raise, skill, tell, v2, yearOf, $, type Ctx, type Part, type Person, type World, type Z } from '../kit';
import { bossOf, dayOf, fill, goodIn, jotDay, moveGood } from './kit';

const post = (w: World): PostV2 | undefined => v2(w).day?.post;
const def = (x: PostV2): PostDef => POST[x.key];
const months = (w: World, x: PostV2) => Math.floor((w.day - x.since) / 30.44);
const live = (w: World, d: PostDef) => (d.from ?? 0) <= yearOf(w.day) && (d.to ?? 9999) >= yearOf(w.day);
export const wage = (w: World, x: PostV2) => era(w, def(x).pay * STAGES[x.stage].mult);
export const owns = (x?: PostV2) => !!x && x.stage >= 3;
const line = (w: World, x: PostV2, s: string) => fill(w, s, { b: bossOf(w), m: P(w, x.mates[0]), f: x.name, hood: x.hood });

/** Somebody who works there. He lives near it, and from now on it's his job. */
function hire(c: Ctx, d: PostDef, hood: number, years: [number, number], not: number[], role: string): Person {
  const { w, rng } = c, p = somebody(c, { age: years, also: (q) => q.hood === hood && !['priest', 'patrolman', 'detective', 'sergeant', 'captain', 'judge', 'bishop', 'student'].includes(q.role) }, { hood, not })
    ?? newcomer(c, { role, heritage: rng.pick(w.hoods[hood].heritage), years: rng.int(...years), hood });
  p.role = role; return p;
}
/** What's going at the moment: four places, one of them round the corner. */
function openings(c: Ctx) {
  const { w, rng } = c, d = dayOf(w), all = rng.shuffle(POSTS.filter((x) => live(w, x) && x.key !== d.post?.key && (d.barred[x.key] ?? 0) <= w.day));
  d.openAt = w.day + 100; d.openings = all.slice(0, 5).map((x, i) => ({ key: x.key, name: rng.pick(x.names), hood: i < 2 ? me(w).hood : rng.pick(w.hoods).id }));
}
export function start(c: Ctx, o: { key: string; name: string; hood: number }): PostV2 {
  const { w } = c, d = POST[o.key], b = hire(c, d, o.hood, [36, 62], [], d.small ? 'shopkeeper' : 'clerk'), m1 = hire(c, d, o.hood, [20, 50], [b.id], d.role), m2 = hire(c, d, o.hood, [20, 50], [b.id, m1.id], d.role);
  const x = dayOf(w); x.goings = x.goings.filter((g) => g.who !== x.post?.boss && !x.post?.mates.includes(g.who)); x.books = [];
  return (x.post = { key: o.key, name: o.name, hood: o.hood, since: w.day, boss: b.id, mates: [m1.id, m2.id], trust: 22, inside: 0, stage: 0, made: 0, missed: 0, sworn: [] });
}
function leave(w: World, why: string) { const d = dayOf(w), x = d.post; if (!x) return; jotDay(w, `${cap(x.name)}. ${why}`); d.goings = d.goings.filter((g) => g.who !== x.boss && !x.mates.includes(g.who)); d.post = undefined; d.books = []; d.lent = undefined; }

// ------------------------------------------------------------------ the months

function month(c: Ctx) {
  const { w, rng } = c, p = me(w); if (!isAlive(p) || w.player.auto) return; const d = dayOf(w);
  if (d.openAt <= w.day) openings(c);
  if (d.lent && d.lent.until <= w.day) d.lent = undefined;
  const x = d.post; if (!x) return; const t = def(x);
  x.mates = x.mates.filter((id) => isAlive(w.people[id]) && !isInside(w, w.people[id]) && w.people[id].outfitId === null); while (x.mates.length < 2) x.mates.push(hire(c, t, x.hood, [20, 50], [x.boss, ...x.mates], t.role).id);
  d.books = d.books.filter((id) => isAlive(w.people[id]));
  if (!isAlive(bossOf(w)) && !owns(x)) { const was = P(w, x.boss), b = hire(c, t, x.hood, [30, 60], x.mates, t.small ? 'shopkeeper' : 'clerk'); x.boss = b.id; x.trust = lim(x.trust * 0.5, 10); tell(c, `Somebody new at ${x.name}`, `${was ? nm(was) : 'The old boss'} is dead. They shut for a day, and then for half a day. ${nm(b)} has the office now. ${He(b)} has moved the desk, and ${he(b)} doesn't know what you were promised.`); }
  if (!free(w, p)) {
    if (owns(x)) { pay(w, Math.round(wage(w, x) * 0.6), x.name); return; }
    if (++x.missed > (x.trust >= 60 ? 6 : 1)) { tell(c, 'Your coat was on the hook', `They've taken your name off the board at ${x.name}. ${fill(w, '{b} said that {he} was sorry, and that there were fourteen people outside.', { b: bossOf(w) })}`); leave(w, 'They got tired of waiting for you.'); } return;
  }
  x.missed = 0; const n = wage(w, x); x.made += n; pay(w, n, x.name); noise(w, mine(w), 'jobs', -2 - x.stage); learn(w, x.hood, 3);
  x.inside = lim(x.inside + 3 + Math.max(0, skill(p, 'cunning') - 8) * 0.3); if (x.trust < 58) x.trust = lim(x.trust + 2);
  if (rng.chance(0.2)) jotDay(w, line(w, x, anew(c, 'v2:payday', PAYDAY)));
  if (x.stage === 0 && x.trust >= 45 && months(w, x) >= 5) { x.stage = 1; x.up = w.day; tell(c, 'They\'ve given you a pencil', line(w, x, `{b} called you into the office at ${x.name}, and you thought that it was about something else. It was a pencil. You say who works on Saturday now, and where they stand.\n\nIt's half as much again every month. You can put one of your own people on the books as well, and nobody will ask what he does.`)); }
  if (x.stage === 3 && w.day - (x.up ?? w.day) > 1400 && goodIn(w, me(w).hood) >= 35) { x.stage = 4; x.up = w.day; known(w, mine(w), 3, 10); tell(c, 'They\'ve put a chain round your neck', 'It was the trade\'s dinner, at the Hotel Belvoir, with eleven speeches. Somebody proposed you, and somebody seconded him, and they were both sober. There\'s a chain that goes with it. It weighs four pounds and it leaves a green mark.\n\nThe bishop was on your left. He asked you what you did in the evenings.'); }
}

/** Something from work that suits the night, if he has it with him. */
export const lentOdds = (w: World, job: Job): number => { const l = v2(w).day?.lent; return l && l.until > w.day && kindOf(JOB[job.def]) === l.night ? 0.1 : 0; };
export const onBooks = (w: World, id: number): boolean => !!v2(w).day?.books.includes(id);

/** A job is over. If it was the place where he works, somebody there has to pay for it. */
export function dayJobOver(c: Ctx, job: Job): string[] {
  const { w } = c, d = v2(w).day, f = work(w).faces[job.id]; if (!d || !f || job.leader !== me(w).id) return []; const out: string[] = [], loud = job.result !== 'clean', came = job.result === 'clean' || job.result === 'messy';
  if (came && isHome(w, job.hood)) moveGood(w, job.hood, GOOD_FROM[f.whose][loud ? 1 : 0]);
  if (d.lent && kindOf(JOB[job.def]) === d.lent.night) { const l = POST[d.lent.key]?.lend.label.replace(/^Borrow /, ''); d.lent = undefined; if (l) out.push(`${cap(l)} went back before anybody was up.`); }
  const x = d.post; if (!x || x.robbed !== job.id) return out; x.robbed = undefined; const b = bossOf(w);
  if (!loud && came && !w.player.auto) { const m = x.mates.map((id) => w.people[id]).find((q) => free(w, q)); if (m) raise(c, 'v2_blamed', { who: m.id, take: job.take ?? 0 }); out.push(`At ${x.name} they've got everybody in a line, and you're in it.`); return out; }
  if (!loud) { out.push(`At ${x.name} nobody knows that anything nearly happened. You were in at eight.`); return out; }
  if (b && isAlive(b)) { remember(w, b.id, me(w).id, { kind: 'betrayal', act: 'v2_trusted', w: 26 }); out.push(`${nm(b)} knows that it was you. ${He(b)} had told people that you were like a son to ${b.sex === 'f' ? 'her' : 'him'}. Nobody in the trade will take you on for ten years.`); }
  d.barred[x.key] = w.day + 3650; if (def(x).small) moveGood(w, x.hood, -14); known(w, mine(w), 1, -6); leave(w, 'You robbed them, and they know.'); return out;
}

// ------------------------------------------------------------------ what can be pressed

const X = (z: Z) => post(z.w)!, has = (z: Z) => (post(z.w) ? undefined : '');
const slyly = (z: Z) => lim(0.55 + (skill(z.me, 'discretion') - 8) * 0.04, 0.15, 0.95);
const vouch = (w: World, x: PostV2) => (owns(x) ? 0.8 : lim(0.25 + x.trust / 130, 0.1, 0.95));
/** What somebody who works there could take out of it. */
const insideJobs = (z: Z) => { const { w } = z, x = X(z), all = def(x).jobs.map((k) => JOB[k]).filter((d) => d && liveDef(w, d, z.o)), fit = all.filter((d) => placeFit(w, d, x.hood, z.o) > 0); return fit.length ? fit : all; };
const price = (w: World, x: PostV2) => era(w, def(x).pay * (def(x).small ? 9 : 14) * (x.stage === 1 ? 1 : 2.6));
const room = (x: PostV2) => [0, 1, 3, 8, 15][x.stage];
acts('po', {
  take: { label: (z) => (post(z.w) ? 'Look for another place' : 'Get a job'), hint: 'An honest one, in the daytime.', hours: 3, tip: 'It pays by itself every month. Each place lends you one thing for a night, knows about certain kinds of work, and has somebody who can say where you were. What\'s going changes every few months.',
    can: (z) => (dayOf(z.w).openings.length ? (post(z.w)?.robbed !== undefined ? 'Do what you\'re planning first.' : owns(post(z.w)) ? 'You own one. Sell brooms.' : undefined) : ''),
    subs: (z) => dayOf(z.w).openings.map((o, i) => { const d = POST[o.key]; return { key: String(i), label: `${d.label}: ${o.name}`, hint: `${z.w.hoods[o.hood].name}. ${$(era(z.w, d.pay))} a month. Good for ${NIGHT[d.lend.night].label.toLowerCase()}: ${d.lend.label.replace(/^Borrow /, '')}.` }; }),
    run: (z, _t, a) => { const d = dayOf(z.w), o = d.openings[Number(a)]; if (!o) return ''; if (d.post) leave(z.w, 'You left for something else.'); d.openings = d.openings.filter((q) => q !== o); const x = start(z.c, o); return line(z.w, x, `{b} looked at your hands, and then at your boots, and said Monday. You ${POST[x.key].does}. {m} showed you where to hang your coat, and which of the others not to lend money to.`); } },
  drink: { label: (z) => `Stand ${bossOf(z.w)?.first ?? 'the boss'} a drink`, hint: 'After work, and let the talking be done for you.', hours: 1, price: (z) => era(z.w, 1), can: (z) => (post(z.w) && !owns(post(z.w)) && isAlive(bossOf(z.w)) ? undefined : ''), run: (z) => { const x = X(z), n = 4 + Math.max(0, skill(z.me, 'presence') - 8) * 0.7; x.trust = lim(x.trust + n); return line(z.w, x, anew(z.c, 'v2:bossdrink', ['{b} told you about the war. It was a different war from the one that you\'d been told about last time.', '{b} has a bad knee and a worse brother-in-law. You heard about both, with diagrams.', '{b} said that you were the only one of them who ever asked. Then {he} lost eleven matches to you at dominoes.', '{b} paid for the second one. The others would never believe it.'])); } },
  look: { label: 'Have a look round', hint: 'The office, the back stairs, the list on the wall.', hours: 2, can: (z) => has(z) ?? (X(z).inside >= 100 ? 'You know it better than they do.' : undefined), odds: slyly, tip: 'You find out how the place really works. If you\'re seen doing it, you\'re trusted less.',
    run: (z) => { const x = X(z); if (z.rng.chance(slyly(z))) { x.inside = lim(x.inside + 11); return line(z.w, x, anew(z.c, 'v2:look', ['The key to the office is on a nail, behind a calendar from a fish merchant.', 'You were looking for a mop. You looked for it in nine drawers.', 'There\'s a door that everybody says is a cupboard. It isn\'t a cupboard.', 'You read the whole of Friday, upside down, while {m} was telling you about a dog.', 'You offered to carry the post up. It took you some time.'])); } x.trust = lim(x.trust - 8); return line(z.w, x, anew(z.c, 'v2:lookbad', ['{b} asked what you were doing in there. You said that you were lost. It has two rooms.', 'You were behind the desk when the light went on. You said that you\'d dropped something. {b} helped you to look for it.', '{m} saw you, and said nothing, and has begun carrying {b}\'s keys.'])); } },
  lend: { label: (z) => (post(z.w) ? def(X(z)).lend.label : ''), hint: 'For one night. It has to be back by the morning.', hours: 1, tip: 'It makes the next night of that kind go better, and then it goes back. Somebody may notice, and the less they trust you the likelier that is.',
    can: (z) => { const x = post(z.w), l = dayOf(z.w).lent; return !x ? '' : l && l.until > z.w.day ? 'It\'s under your bed already.' : undefined; },
    run: (z) => { const x = X(z), d = def(x), low = !owns(x) && z.rng.chance(lim(0.42 - x.trust / 240, 0.04, 0.5)); dayOf(z.w).lent = { key: x.key, night: d.lend.night, until: z.w.day + 45 }; if (low) x.trust = lim(x.trust - 9); return `${d.lend.out}${low ? ` ${line(z.w, x, anew(z.c, 'v2:noticed', NOTICED))}` : ''}`; } },
  inside: { label: 'Rob the place', hint: 'You know what\'s there and when, and who has gone home. They trust you.', hours: 2, hard: true, tip: 'It goes on The Work page with nothing left to be surprised by, and pays half as much again. If it\'s loud they\'ll know that it was you, and nobody in the trade will have you for ten years. If it\'s quiet, somebody else who works there will be blamed.',
    can: (z) => { const x = post(z.w); return !x || owns(x) ? '' : x.robbed !== undefined ? 'It\'s on The Work page.' : x.inside < 45 ? 'You don\'t know enough about how it works yet.' : undefined; },
    subs: (z) => insideJobs(z).map((d) => ({ key: d.key, label: d.label, hint: `${$(Math.round(era(z.w, d.pay[0]) * 1.5))} to ${$(Math.round(era(z.w, d.pay[1]) * 1.5))}, or near it.` })),
    run: (z, _t, a) => {
      const { w, c } = z, x = X(z), d = insideJobs(z).find((q) => q.key === a); if (!d) return ''; const j = makeJob(c, d, z.me, x.hood, 'own'); jobMade(c, j); if (!(w.jobs ??= []).includes(j)) w.jobs.push(j);
      j.payMod = (j.payMod ?? 1) * 1.5; j.mod = (j.mod ?? 0) + 0.1; j.luck = Math.max(j.luck ?? 0, 0.7); j.expires = w.day + 90; x.robbed = j.id; const f = work(w).faces[j.id];
      if (f) { f.seen = f.scenes.length; f.known = true; f.by = undefined; f.want = undefined; if (f.whose === 'firm' || f.whose === 'small' || f.whose === 'own' || f.whose === 'coming') { f.whose = def(x).small ? (isHome(w, x.hood) ? 'own' : 'small') : 'firm'; f.firm = def(x).small ? undefined : x.name; f.loser = def(x).small ? x.boss : undefined; } }
      return line(w, x, `You'd known for weeks that you were going to think about it. “${labelOf(j)}” is on The Work page. {b} asked you this morning how your mother was.`);
    } },
  buy: { label: (z) => (X(z).stage === 1 ? 'Buy a share' : 'Buy the rest of it'), hint: 'With a paper, and two signatures.', hours: 2, price: (z) => price(z.w, X(z)), tip: 'A partner is paid three times what a hand is, and an owner seven times. An owner has a reason to have money, can give eight of his men a pay slip, and doesn\'t have to ask anybody for the keys.',
    can: (z) => { const x = post(z.w); return !x || x.stage < 1 || x.stage > 2 ? '' : x.robbed !== undefined ? 'You\'re about to rob it. Choose one.' : x.trust < (x.stage === 1 ? 55 : 65) ? 'They don\'t know you well enough to sell.' : undefined; },
    run: (z) => { const x = X(z), b = bossOf(z.w); if (b) b.wealth += price(z.w, x); x.stage++; x.up = z.w.day; if (b) remember(z.w, b.id, z.me.id, { kind: 'esteem', act: 'v2_bought_in', w: 10 }); return line(z.w, x, x.stage === 2 ? '{b} read the paper aloud, with {his} finger under the words. Then {he} poured something out of a drawer. Part of it is yours now. Neither of you is sure which part.' : `{b} gave you the keys one at a time, and told you what each one stuck on. ${cap(x.name)} is yours. {He} came back in the afternoon for {his} hat, and stood about.`); } },
  books: { label: 'Put somebody on the books', hint: 'A pay slip, and a hook for his coat. He needn\'t come in.', hours: 1, tip: 'A man with a pay slip can explain a new hat, so nobody follows his spending back to you.', can: (z) => { const x = post(z.w); return !x || x.stage < 1 ? '' : dayOf(z.w).books.length >= room(x) ? `There\'s room for ${room(x)}, and it's full.` : undefined; },
    subs: (z) => hands(z.w).filter((p) => !onBooks(z.w, p.id)).slice(0, 10).map((p) => ({ key: String(p.id), label: nm(p) })), run: (z, _t, a) => { const p = z.w.people[Number(a)]; dayOf(z.w).books.push(p.id); const l = work(z.w); l.loose = l.loose.filter((q) => !(q.kind === 'spender' && q.who === p.id)); return `${nm(p)} is down as an assistant. ${He(p)} asked what ${he(p)} was assisting. You told ${p.sex === 'f' ? 'her' : 'him'} to wear a tie on Fridays.`; } },
  swear: { label: 'Have them say that you were at work', hint: 'All night, in front of witnesses.', hours: 1, tip: 'Somebody where you work tells the detective that you were there. The more they trust you, the likelier they are to say it as if they meant it. It can be done once for each job.',
    can: (z, t) => { const x = post(z.w), k = caseAt(z.w, t); return !x || !k || k.man === undefined || x.since > k.day ? '' : x.sworn.includes(t) ? 'They\'ve been asked already.' : undefined; }, odds: (z) => vouch(z.w, X(z)),
    run: (z, t) => { const { w, c, rng } = z, x = X(z), k = caseAt(w, t)!, ok = rng.chance(vouch(w, x)), y = work(w); x.sworn.push(t); if (x.sworn.length > 20) x.sworn.shift();
      if (!ok) { k.hot = lim(k.hot + 6); x.trust = lim(x.trust - 9); return line(w, x, anew(c, 'v2:unsworn', UNSWORN)); }
      const l = y.loose.filter((q) => q.job === t && (q.kind === 'face' || q.kind === 'known')).sort((a, b) => b.step - a.step)[0]; if (l) y.loose = y.loose.filter((q) => q !== l); k.hot = lim(k.hot - 22); x.trust = lim(x.trust - 3); jot(w, k, `They say at ${x.name} that you were there all night.`);
      return owns(x) ? `Everybody who works for you was quite sure of it, and they'd all used the same words. He wrote it down anyway.` : line(w, x, anew(c, 'v2:swore', SWORE)); } },
  quit: { label: 'Give it up', hint: 'And hand in the apron.', can: (z) => { const x = post(z.w); return !x ? '' : x.robbed !== undefined ? 'Not until you\'ve done what you\'re planning.' : undefined; }, hard: true, run: (z) => { const x = X(z), own = owns(x), s = line(z.w, x, anew(z.c, 'v2:quit', QUIT)); if (own) pay(z.w, Math.round(price(z.w, { ...x, stage: 2 }) * 0.8), `${x.name}, sold`); leave(z.w, own ? 'You sold it.' : 'You left.'); return own ? 'You sold it to a man with a cigar, who has plans. You kept the first pencil.' : s; } },
});

function wire() {
  addPay((w) => { const x = post(w); return x ? [{ t: cap(x.name), n: wage(w, x) }] : []; });
  registerSpecs({
    v2_blamed: {
      title: (c, x) => `They say that it was ${c.w.people[Number(x.who)]?.first ?? 'somebody else'}`,
      text: (c, x) => { const { w } = c, p = w.people[Number(x.who)], d = post(w), b = bossOf(w); return `${d ? cap(d.name) : 'The place'} was robbed by somebody who knew it. Everybody can see that. ${b ? nm(b) : 'The boss'} has thought about it for a week, and has settled on ${nm(p)}, who was late on the Tuesday and has a brother in prison. They came for ${p.sex === 'f' ? 'her' : 'him'} at dinner time. ${He(p)} still had ${p.sex === 'f' ? 'her' : 'his'} sandwich.\n\n${He(p)} looked round at all of you as ${he(p)} went. ${He(p)} wasn't looking for anybody in particular.`; },
      options: (c) => { const n = era(c.w, 110); return [opt('let', 'Go on with your work', 'It was a good job, and nobody is looking at you.'), opt('lawyer', `Send a lawyer, from nobody: ${$(n)}`, 'They haven\'t got much. A good one would have it thrown out.', me(c.w).wealth >= n ? undefined : 'You haven\'t got it.'), opt('own', 'Go into the office, and put the money on the desk', 'You\'d lose the job, and the money. You\'d be able to look at people.')]; },
      auto: () => 'let',
      resolve: (c, x, k) => {
        const { w, rng } = c, p = w.people[Number(x.who)], b = bossOf(w), d = post(w), g = v2(w).small; if (!isAlive(p)) return 'It was over before you had made up your mind.';
        if (k === 'lawyer') { pay(w, -era(w, 110), 'a lawyer, for somebody'); remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_lawyer', w: 18 }); if (d) d.trust = lim(d.trust - 4); return `${He(p)} was out in nine days. The lawyer had a stammer, and he used it. ${nm(p)} has been asking everybody who paid, and has begun to look at you when ${he(p)} asks.`; }
        if (k === 'own') { const n = Math.min(me(w).wealth, Number(x.take) || 0); pay(w, -n, `given back to ${d?.name ?? 'them'}`); if (b) remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_owned_up', w: 12 }); remember(w, p.id, me(w).id, { kind: 'debt', act: 'v2_owned_up', w: 24 }); moveGood(w, me(w).hood, 16); known(w, mine(w), 0, 9); leave(w, 'You told them that it was you.'); return `${b ? nm(b) : 'The boss'} counted it, and didn't say anything until the end. "Get out," ${b ? he(b) : 'he'} said, "before I shake your hand." ${nm(p)} was home for supper. By the morning the whole street had a version of it, and in all of them you come out rather well.`; }
        jail(c, p, rng.int(8, 20) / 12, 'a robbery that he had nothing to do with'); if (g) g.nerve = lim(g.nerve - 12); if (rng.chance(0.4)) remember(w, p.id, me(w).id, { kind: 'betrayal', act: 'v2_let_me', w: 24 });
        return `You went on with your work. ${nm(p)} got over a year. There's a new face at the next bench who whistles. The job's a good one, and nobody has asked you anything. You've stopped bringing sandwiches.`;
      },
    },
  });
}

export function postView(z: Z) {
  const { w } = z, d = dayOf(w), x = d.post, ops = offers(z, 0, 'po.take');
  if (!x) return { post: undefined, take: ops };
  const t = def(x), n = months(w, x);
  return { take: ops, post: {
    label: t.label, name: cap(x.name), hood: w.hoods[x.hood].name, home: isHome(w, x.hood), boss: owns(x) ? undefined : x.boss, bossIs: t.boss, mates: x.mates, mateIs: t.mate, months: n, does: t.does, pay: wage(w, x), made: x.made,
    trust: Math.round(x.trust), trustWord: owns(x) ? 'It\'s yours' : x.trust >= 80 ? 'Like one of the family' : x.trust >= 55 ? 'You could be left with the keys' : x.trust >= 32 ? 'You\'re a good worker' : x.trust >= 14 ? 'They\'re watching you' : 'One more thing, and you\'re out',
    inside: Math.round(x.inside), insideWord: x.inside >= 66 ? 'You could draw it' : x.inside >= 45 ? 'Enough to do something about it' : x.inside >= 33 ? 'You\'re beginning to see how it works' : 'You know where the mop is', learned: [...(x.inside >= 33 ? [t.learn[0]] : []), ...(x.inside >= 66 ? [t.learn[1]] : [])],
    stage: x.stage, stageLabel: STAGES[x.stage].label, stageLine: STAGES[x.stage].line, stages: STAGES.map((s) => s.label), books: d.books, room: room(x),
    lent: d.lent && d.lent.until > w.day ? { label: POST[d.lent.key].lend.label.replace(/^Borrow /, ''), night: NIGHT[d.lent.night].label.toLowerCase() } : undefined, good: NIGHT[t.lend.night].label.toLowerCase(),
    acts: offers(z, 0, 'po.lend', 'po.drink', 'po.look', 'po.buy', 'po.books', 'po.inside', 'po.quit'),
  } };
}
export const postPart: Part = { key: 'post', wire, month, keep: (w) => { const x = post(w); return x ? [x.boss, ...x.mates] : []; } };
