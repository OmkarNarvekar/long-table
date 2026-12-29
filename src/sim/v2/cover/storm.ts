// A storm. Somebody with a clean collar has been told to find out who has been helping whom, and goes to see your people, one a week. Each
// time you hear who's next, and you choose what to do about it. Whoever talks says what he did, and it's all things that he really did.
import { newHouseFor } from '../../family';
import { makePerson } from '../../gen';
import { evOpt as opt } from '../../events';
import { Live, Notice, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import { PersonPart } from '../../directors/parts';
import { addEvidence, addOutfitHeat, casesAgainst, openCase } from '../../law';
import { jail } from '../../prison';
import { holderOf, seatsOf, vacate } from '../../seats';
import { nm } from '../../text';
import { remember } from '../../world';
import { director, type Cast } from '../../director';
import { holder } from '../desks';
import { $, anew, era, free, has, isAlive, known, leads, lim, list as listOf, me, members, mine, note, P, pay, raise, skill, yearOf, type Ctx, type Person, type World } from '../kit';
import { coverOf, friendOf, friends, holds, jotCover, sayC, away, didList, seatIn, steady } from './state';
import { postOf } from './data/posts';
import { fall } from './friends';
import type { FriendV2, StormV2, Turn } from './types';

export const ENOUGH_SAID = 4;
const YEARS = 365;
const deeds = (w: World) => friends(w).reduce((a, f) => a + (postOf(f.post).clean ? 0 : f.did.filter((x) => w.day - x.d < 12 * YEARS).length), 0);
/** What is in the sky: why it might come, and how likely this month. */
export function sky(w: World): { n: number; signs: string[] } {
  const o = mine(w), signs: string[] = []; let n = 0.002 + Math.min(20, deeds(w)) * 0.0013; const add = (k: number, t: string) => { n += k; signs.push(t); };
  if ((w.law?.reformUntil ?? 0) > w.day) add(0.02, 'There are reformers at City Hall.'); const foe = o && seatsOf(w).find((s) => s.crusade?.against === o.id && holderOf(w, s)); if (foe) add(0.04, `${nm(holderOf(w, foe)!)} has made you ${holderOf(w, foe)!.sex === 'f' ? 'her' : 'his'} business.`);
  if (w.v2?.cycle.phase === 'blood') add(0.012, 'There\'s too much blood in the newspapers.'); if ((w.law?.outrage ?? 0) > 55) add(0.012, 'People are writing letters to the editor.'); if (o && (o.heat ?? 0) > 55) add(0.01, 'Your name comes up at the Department.');
  const old = friends(w).filter((f) => f.load > 70).length; if (old) add(old * 0.004, `${old === 1 ? 'One of your people is' : 'Some of your people are'} carrying too much.`); return { n, signs };
}
function sender(c: Ctx): Person {
  const { w, rng } = c, o = mine(w), foe = o && seatsOf(w).filter((s) => s.crusade?.against === o.id).map((s) => holderOf(w, s)).find((p) => p && ['prosecutor', 'agent', 'captain', 'politician'].includes(p.role)); if (foe) return foe;
  const da = holderOf(w, seatsOf(w).find((s) => s.kind === (yearOf(w.day) >= 1970 ? 'usattorney' : 'da'))!); if (da && !friendOf(w, da.id) && da.houseId !== me(w).houseId && (has(da, 'honest') || rng.chance(0.4))) return da;
  const h = newHouseFor(c, 'anglo', me(w).hood), p = makePerson(c, { sex: yearOf(w.day) >= 1960 && rng.chance(0.4) ? 'f' : 'm', age: rng.int(31, 44), heritage: 'anglo', houseId: h.id, last: h.name, hood: h.id ? me(w).hood : 0, tier: 'full', role: 'prosecutor' }); h.head = p.id; if (!has(p, 'honest')) p.traits.push('honest'); return p;
}
export function brew(c: Ctx, days = c.rng.int(45, 80)): boolean { const x = coverOf(c.w); if (x.storm || x.clouds || friends(c.w).filter((f) => f.did.length).length < 2) return false; const s = sky(c.w).signs, by = sender(c); x.clouds = { since: c.w.day, at: c.w.day + days, by: by.id, why: s[0] ?? 'Somebody has been asked why nobody important is ever arrested.' }; raise(c, 'v2_clouds', { who: by.id }); return true; }
export function monthly(c: Ctx) { const { w, rng } = c, x = w.v2?.cover; if (!x || x.storm || x.clouds) return; if (w.day - (x.past[x.past.length - 1]?.d ?? -9999) < 900 || w.player.auto && !rng.chance(0.5)) return; if (rng.chance(sky(w).n)) brew(c); }

// ---------------------------------------------------------------- the weeks of it

const target = (w: World, s: StormV2) => friends(w).filter((f) => !s.seen.includes(f.id) && !away(w, f) && !postOf(f.post).clean && f.did.length > 0);
function choose(c: Ctx, s: StormV2, after?: FriendV2): FriendV2 | undefined { return c.rng.weighted(target(c.w, s), (f) => 1 + f.did.length + f.load / 22 + (after && (after.over === f.id || f.over === after.id) ? 9 : 0) + s.doubt / 20); }
/** What the odds are that he'll talk, if nothing is done. */
export function wouldTalk(w: World, f: FriendV2, s: StormV2): number { return lim((f.load * 0.6 + 22 + s.week * 4 + Math.min(6, f.did.length) * 3 - f.warm * 0.36 - steady(w.people[f.id]) - Math.min(3, f.stood) * 6) / 82, 0.04, 0.92); }
export const talkWord = (n: number) => (n > 0.65 ? '{He}\'ll tell them. {He} won\'t want to' : n > 0.42 ? '{He} might not get through it' : n > 0.2 ? '{He} ought to be all right' : '{He}\'ll give them tea, and nothing with it');
export function weekly(c: Ctx) {
  const { w } = c, x = w.v2?.cover; if (!x) return;
  if (x.clouds && x.clouds.at <= w.day) { const by = P(w, x.clouds.by); if (friends(w).filter((f) => f.did.length && !away(w, f)).length < 1 || !isAlive(by)) { x.clouds = undefined; return; } x.storm = { by: by.id, since: w.day, why: x.clouds.why, week: 0, of: 6, told: 0, doubt: 10, seen: [], lines: [] }; x.clouds = undefined; next(c, x.storm); return; }
  const s = x.storm; if (!s) return; if (s.next !== undefined && s.ready) visit(c, s); else if (s.next !== undefined && w.pending.some((d) => d.kind === 'v2_storm')) return; else if (s.next !== undefined) { s.ready = 'trust'; visit(c, s); }
  if (x.storm) next(c, s);
}
function next(c: Ctx, s: StormV2, after?: FriendV2) {
  const { w } = c; s.week++; if (s.told >= ENOUGH_SAID) { burst(c, s); return; } const f = s.week > s.of + Math.floor(s.doubt / 40) ? undefined : choose(c, s, after ?? friendOf(w, s.seen[s.seen.length - 1] ?? -1)); if (!f) { clear(c, s); return; }
  s.next = f.id; s.ready = undefined; if (w.player.auto) { s.ready = 'trust'; return; } raise(c, 'v2_storm', { who: f.id, by: s.by, week: s.week }, true);
}
const say = (s: StormV2, w: World, t: string, tone?: 'blood' | 'law') => { s.lines.push({ d: w.day, t, tone }); };
function visit(c: Ctx, s: StormV2) {
  const { w, rng } = c, f = friendOf(w, s.next!), k = s.ready!; s.next = undefined; s.ready = undefined; if (!f) return; const p = w.people[f.id], n = nm(p); s.seen.push(f.id);
  if (k === 'south') { say(s, w, `${n} had gone to the sea. Nobody could say when ${p.sex === 'f' ? 'she' : 'he'} would be back.`); s.doubt += 8; for (const q of holds(w, f)) q.load = lim(q.load + 8); return; }
  if (k === 'man' || k === 'up') return;
  const p0 = wouldTalk(w, f, s), odds = lim(p0 * (k === 'lawyer' ? 0.42 : 1) - (k === 'see' ? 0.16 + skill(me(w), 'presence') * 0.012 : 0), 0.02, 0.92);
  if (!rng.chance(odds)) { f.stood++; f.load = lim(f.load - 12); f.warm = lim(f.warm + 5); say(s, w, sayC(w, anew(c, 'cv:held', HELD), p)); if (k === 'lawyer') s.doubt += 14; return; }
  const what = f.did.slice(-3), size = 1 + Math.min(2, Math.floor(f.did.length / 3)); s.told += size; say(s, w, `${sayC(w, anew(c, 'cv:told', TOLD_C), p)} ${p.sex === 'f' ? 'She' : 'He'} told them that ${p.sex === 'f' ? 'she' : 'he'} ${didList(f)}.`, 'blood');
  const inv = evidence(c, s, f, what.map((q) => q.t)); void inv; const seat = seatIn(w, f.seat); if (seat && seat.holder === f.id) vacate(c, seat, 'removed'); fall(c, f, 'told'); remember(w, me(w).id, f.id, { kind: 'betrayal', act: 'v2_cover_told', w: 16 }); known(w, mine(w), 1, -2);
}
const HELD = ['{n} offered them a chair, and then talked about the chair.', '{n} asked if it was about the parking, and went on asking.', '{n} was in there for four hours, and came out with their umbrella.', '{n} cried, and then said nothing, and then asked for the date to be put on the page.', '{n} said that {he} knew hundreds of people, and began to name them, starting with the bishop.'];
const TOLD_C = ['{n} had it all written down. {He}\'d been waiting for somebody to ask.', '{n} got as far as the second question.', '{n} said your name, and then said it again more quietly.'];
/** What was said is written down, and goes wherever a case against you is, or would be. */
function evidence(c: Ctx, _s: StormV2, f: FriendV2, what: string[]) { const { w } = c, o = mine(w), inv = o && casesAgainst(w, o.id).find((v) => v.phase !== 'closed'); if (inv) for (const t of what.slice(-2)) addEvidence(inv, 'witness', me(w).id, 4, w.day, `what ${nm(w.people[f.id])} said: ${t.charAt(0).toLowerCase()}${t.slice(1)}`, f.id); return inv; }
function burst(c: Ctx, s: StormV2) {
  const { w } = c, x = coverOf(w), o = mine(w), by = w.people[s.by]; x.storm = undefined; x.past.push({ d: w.day, stood: friends(w).filter((f) => s.seen.includes(f.id)).length, fell: s.lines.filter((l) => l.tone === 'blood').length, broke: true }); jotCover(w, 'It came through.');
  const lines = s.lines.filter((l) => l.tone === 'blood').map((l) => l.t);
  if (o && leads(w, o)) { const inv = casesAgainst(w, o.id).find((v) => v.phase !== 'closed') ?? openCase(c, yearOf(w.day) >= 1970 ? 'federal' : 'da', o, 'what its friends downtown had to say'); if (inv) { for (const id of s.seen) { const p = w.people[id]; if (p && !friendOf(w, id) && isAlive(p)) addEvidence(inv, 'witness', me(w).id, 7, w.day, `what ${nm(p)} did for you, and when`, id); } if (!inv.targets.includes(me(w).id)) inv.targets.push(me(w).id); if (!inv.knownBy.includes(o.id)) inv.knownBy.push(o.id); } addOutfitHeat(o, 16); }
  else if (!w.player.auto) director.callOut(c, { what: 'arrested', about: { who: me(w).id, years: 2 } });
  known(w, o, 4, -8); note(w, `${nm(by)} has put it all in one room: the clerks, the captains and the telephone numbers. There's a chart on the wall, and a name in the middle of it.`, [by, me(w)], 3, true, 'Who was holding the umbrella', 'law');
  if (!w.player.auto) raise(c, 'v2_storm_over', { by: s.by, broke: 1, n: s.told, lines: lines.length }, true);
}
function clear(c: Ctx, s: StormV2) {
  const { w } = c, x = coverOf(w), left = friends(w).filter((f) => s.seen.includes(f.id)); x.storm = undefined; x.past.push({ d: w.day, stood: left.length, fell: s.lines.filter((l) => l.tone === 'blood').length, broke: false });
  for (const f of left) { f.load = lim(f.load - 22); f.warm = lim(f.warm + 8); } known(w, mine(w), 3, 8); jotCover(w, `The storm blew itself out.${left.length ? ` ${listOf(left.map((f) => w.people[f.id].first))} stood through it.` : ''}`); if (!w.player.auto) raise(c, 'v2_storm_over', { by: s.by, broke: 0, n: s.told, left: left.length }, true);
}

// ---------------------------------------------------------------- the letters

const patsy = (w: World): Person | undefined => { const o = mine(w); return o && leads(w, o) ? members(w, o).filter((p) => free(w, p) && p.id !== me(w).id && ['soldier', 'associate'].includes(p.rank)).sort((a, b) => (a.rank === 'associate' ? 0 : 1) - (b.rank === 'associate' ? 0 : 1) || b.standing - a.standing)[0] : undefined; };
/** The week that it is, and whoever has been sent for. */
class Weather extends Live<{ s: StormV2; f: FriendV2 }> {
  constructor(id: string, def: LiveDef<{ s: StormV2; f: FriendV2 }>) { super(id, { ...SKY, waits: null, ...def }); }
  protected matter(st: Stage) { const s = st.w.v2?.cover?.storm, f = friendOf(st.w, st.n('who')); return s && f ? { s, f } : undefined; }
  protected get over() { return { words: 'They\'d changed the day, and then they\'d changed their minds.' }; }
}
/** News of the sky, with something to do with the hands. */
class Forecast extends Notice {
  options(c: Ctx, x: Cast) { return super.options(c, x).map((o) => ({ ...o, hint: 'Everybody who\'s in your umbrella is on the page about the law.' })); }
}
const SKY = { stamp: 'THE STORM', art: 'paper' } as const;
const anybody = () => new PersonPart({ age: [0, 130], anywhere: true });

const WEATHER = [
  new Forecast('v2_clouds', {
    ...SKY,
    cast: { who: anybody() },
    title: (s) => anew(s.c, 'cv:clouds', ['It smells like rain', 'Somebody has bought a filing cabinet', 'A new broom']),
    words: (s) => { const { w, c } = s, p = s.p('who')!, q = coverOf(w).clouds, xs = friends(w).filter((f) => f.did.length).sort((a, b) => b.load - a.load)[0], who = xs && w.people[xs.id]; return `${q?.why ?? ''} ${sayC(w, anew(c, 'cv:cloudst', ['{n} has been given a room downtown with no name on the door, and four young men who don\'t drink.', 'They\'ve asked {n} to look into it, and {n} has asked for a bigger table.', '{n} was seen buying a box of coloured pins, and a map.']), p)} It isn't about anything that you did. It's about who was looking the other way.\n\nYou've got a month or two before the first of them is sent for.${who ? ` If it were up to you to worry about somebody, it'd be ${nm(who)}.` : ''}`; },
    ok: 'Get out your address book',
    chosen: () => 'You\'ve written the names on the back of a menu. Take the weight off the ones who are bending. Nobody ever mends a roof when it\'s dry.',
  }),

  new Weather('v2_storm', {
    cast: { who: anybody(), by: anybody() },
    title: (s) => sayC(s.w, anew(s.c, 'cv:storm', ['On Thursday they\'ll see {f}', '{f} has had a letter', 'They\'ve sent for {f}', 'It\'s {f}\'s turn']), s.p('who')!),
    words: ({ w, c, ...st }, { s, f }) => { const p = w.people[f.id], by = w.people[Number(st.x.by)], was = s.lines[s.lines.length - 1]; return `${was ? `${was.t}\n\n` : ''}${sayC(w, anew(c, 'cv:stormt', [`{n} is next. It's a small room with a big table, and ${nm(by)} sits with ${by.sex === 'f' ? 'her' : 'his'} back to the window.`, `A letter came for {n}, with a time on it. It said that it was only a conversation.`, `Two of ${nm(by)}'s young men stopped {n} outside a bakery, and were very polite, and said Thursday.`]), p)}${f.did.length ? ` ${p.sex === 'f' ? 'She' : 'He'} could tell them that ${p.sex === 'f' ? 'she' : 'he'} ${didList(f)}.` : ''}`; },
    choices: ({ w }, { s, f }) => { const p = w.people[f.id], o = mine(w), fee = era(w, 95), road = era(w, o && holder(w, o, 'road') ? 10 : 60), m = patsy(w), T = (t: string) => sayC(w, t, p), short = (n: number) => (me(w).wealth < n ? 'You haven\'t got it.' : undefined);
      return [opt('trust', T('Do nothing. {He} knows what to do'), T(`${talkWord(wouldTalk(w, f, s))}.`)), opt('see', T('Go and see {him} first'), 'It helps to be asked by somebody who came in person. If you\'re seen, they\'ll wonder why.', free(w, me(w)) ? undefined : 'Not from where you are.'), opt('lawyer', `Send a lawyer in as well: ${$(fee)}`, T('{He} won\'t have to say much. But everybody will know who pays for a lawyer like that.'), short(fee)), opt('south', `Put ${T('{him}')} on a train tonight: ${$(road)}`, T('Nobody can ask {him} anything there. You\'ll do without {him} until the summer, and whoever leans on {him} will feel it.'), short(road)),
        ...(m ? [opt('man', `Have ${nm(m)} say that it was ${m.sex === 'f' ? 'her' : 'his'} idea`, `A year inside, for something that ${m.sex === 'f' ? 'she' : 'he'} never did. ${T('{n} is out of it for good.')}`)] : []), opt('up', T('Give {him} up'), 'They\'ll be pleased, and go home a week sooner. The others will be watching.')]; },
    auto: 'trust',
    chosen: ({ w, c, rng }, { s, f }, k) => {
      const p = w.people[f.id], o = mine(w), T = (t: string) => sayC(w, t, p); s.ready = k as Turn;
      if (k === 'trust') return T('You didn\'t ring. {He}\'d have wondered why you had.');
      if (k === 'see') { if (rng.chance(0.18)) { s.doubt += 18; return T('You walked round the lake with {him}, twice. On the second time there was a man there feeding ducks, with nothing in his bag.'); } return T('You sat in {his} kitchen. You didn\'t tell {him} what to say. You asked about {his} children, by name.'); }
      if (k === 'lawyer') { pay(w, -era(w, 95), `a lawyer for ${nm(p)}`); return T('He\'s got silver hair and a watch chain. {n} has never stood next to anybody like that. {He}\'s had {his} shoes mended.'); }
      if (k === 'south') { pay(w, -era(w, o && holder(w, o, 'road') ? 10 : 60), `a railway ticket for ${nm(p)}`); f.south = w.day + 230; f.load = lim(f.load - 20); return T('{He} took one suitcase, and the cat. {He} waved from the wrong window.'); }
      if (k === 'man') { const m = patsy(w); if (m) { jail(c, m, 1, 'something that he says was his idea'.replace('he', m.sex === 'f' ? 'she' : 'he').replace('his', m.sex === 'f' ? 'her' : 'his')); remember(w, m.id, me(w).id, { kind: rng.chance(0.75) ? 'debt' : 'slight', act: 'v2_cover_took_it', w: 16 }); f.did = []; f.load = lim(f.load - 45); f.warm = lim(f.warm + 20); say(s, w, `${nm(m)} said that it had all been ${m.sex === 'f' ? 'her' : 'his'} idea, and that ${T('{n}')} had never known.`); return `${nm(m)} asked what to wear. ${m.sex === 'f' ? 'She' : 'He'} practised it on the way there. ${m.sex === 'f' ? 'She' : 'He'} was so good at it that the stenographer stopped typing.`; } return 'There wasn\'t anybody to ask.'; }
      const seat = seatIn(w, f.seat); if (seat?.holder === f.id) vacate(c, seat, 'removed'); fall(c, f, 'given'); jail(c, p, 1.5, 'helping somebody whom nobody could name'); remember(w, p.id, me(w).id, { kind: 'betrayal', act: 'v2_cover_gave', w: 30 }); for (const q of friends(w)) { q.warm = lim(q.warm - 14); q.load = lim(q.load + 6); } s.doubt = Math.max(0, s.doubt - 25); s.of--; known(w, o, 0, -5); say(s, w, `${nm(p)} was given to them, with a ribbon on.`); return T('Somebody left a folder on their step. It was about {n}, and it was all true. {He} saw you across the street when they brought {him} out, and {he} didn\'t say anything. {He} only looked at you for as long as {he} could.');
    },
  }),

  new Notice('v2_storm_over', {
    ...SKY,
    cast: { by: anybody() },
    title: (s) => (s.n('broke') ? 'It has come through' : s.n('n') ? 'It has stopped raining' : 'Not a drop'),
    words: (s) => { const { w, x } = s, by = w.people[Number(x.by)]; return Number(x.broke) ? `${nm(by)} has enough. There's a chart on the wall downtown, with string on it, and all of the string goes to one name. It's spelt correctly.\n\n${mine(w) && leads(w, mine(w)) ? 'It\'s a case now, with a number, and everybody who talked is a witness in it.' : 'They\'re on their way up the stairs.'}` : `${nm(by)} has gone back to where ${by.sex === 'f' ? 'she' : 'he'} came from, with ${by.sex === 'f' ? 'her' : 'his'} coloured pins. ${Number(x.n) ? 'They got a few names out of it, and none of them was the one that they\'d come for.' : 'Nobody told them anything. The room downtown is a shoe shop now.'}${Number(x.left) ? ' The ones who stood through it with you will be better for it. They know that they can.' : ''}`; },
    ok: 'Open a window',
  }),
];
export const wireStorm = () => director.add(...WEATHER);
