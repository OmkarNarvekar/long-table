// The letters of the chairs (v2/chairs): an understanding that somebody would like, one that he is held to, and an envelope to carry.
import { addWords } from '../../cards/say';
import { He, he, nm } from '../../text';
import { remember } from '../../world';
import { ERRANDS, LOSE } from '../data/chairs';
import { rate } from '../regard';
import type { Errand } from '../types';
import { capos, stake } from '../chairs/captains';
import { city, hurt, isPower, put } from '../chairs/kit';
import { agree, askLine, breakIt, comeIn, type Terms, willing } from '../chairs/pacts';
import { $, anew, boss, cred, era, isAlive, known, me, mine, orgOf, P, raise } from '../kit';
import { letters, Offer, Plea, them, type Stage } from './kit';
import { bare, Of, OutfitOf, Shut, sumOf, then, TOLD } from './own_high';

const terms = (s: Stage) => JSON.parse(String(s.x.terms)) as Terms;
const errand = (x: Record<string, unknown>) => JSON.parse(String(x.e)) as Errand;
const theirWar = (s: Stage) => s.w.wars.find((q) => q.id === Number(s.x.war));
addWords({
  v2_asks: (s) => askLine(s.w, terms(s)),
  v2_offer_how: (s) => { const t = terms(s); return t.k === 'stand' ? 'If either of you ends up at war with them, the other one comes. That\'s all it says, and it\'s quite a lot.' : t.k === 'lend' ? 'You\'d get it back in a year and a half, with a quarter on top.' : 'It would be for four years, or thereabouts.'; },
  v2_carry_title: (s) => anew(s.c, 'v2:carry', ERRANDS[errand(s.x).k].titles),
  v2_carry_ask: (s) => { const e = errand(s.x), a = P(s.w, e.from)!, b = P(s.w, e.to)!; return put(s.w, anew(s.c, `v2:carry:${e.k}`, ERRANDS[e.k].ask), { n: a, m: b }, a); },
  v2_carry_why: (s) => { const o = mine(s.w); return city(s.w).carried ? 'You\'ve done this before, and nobody has heard about it. That\'s why it\'s you.' : o && cred(orgOf(s.w, o)) > 35 ? 'It\'s you because people will think that you\'re there about something else.' : 'It\'s you because nobody looks at you.'; },
  v2_days: (s) => { const e = errand(s.x); return String(e.due - e.day); },
  v2_lose: (s) => put(s.w, LOSE[0], { n: s.p('who'), sum: Number(s.x.pay) }, s.p('who')),
});

const table = letters({ stamp: 'THE CHAIRS', art: 'table' });
const street = letters({ stamp: 'THE CHAIRS', art: 'street' });
const GONE_ERRAND = 'It had been settled by then.';

export const CHAIR_LETTERS = [
  new Shut('v2_offer', {
    stamp: 'THE CHAIRS', art: 'table',
    formula: bare(new Offer('him')),
    needs: ['people of his own'],
    cast: { a: them(), him: new Of(({ w }, so) => boss(w, w.outfits[Number(so.a)])?.id) },
    title: '{a} would like a word',
    words: '{him.full} has sent somebody with a cake. Under the cake there\'s a card. {him.He} would like {v2_asks}. {v2_offer_how}\n\nYour own people think that {him.he} means it. They thought that about the last one.',
    gone: 'By the time that you had an answer, there was nobody to give it to.',
    auto: 'yes',
    answers: {
      yes: { is: 'take', say: 'Agree to it', hint: 'Everybody will know. That\'s part of what it\'s worth.', ends: TOLD, does: then((s) => offered(s, 'yes')) },
      quiet: { is: 'take', if: (s) => ['stand', 'leave'].includes(terms(s).k), say: 'Agree, and tell nobody', hint: 'It\'s worth more while nobody knows, and a good deal less on the day that they do.', ends: TOLD, does: then((s) => offered(s, 'quiet')) },
      no: { is: 'refuse', say: 'Send back the plate', hint: 'With thanks. {him.He}\'ll remember that there was no note.', ends: TOLD, does: then((s) => offered(s, 'no')) },
    },
  }, 'yes', 'The box hasn\'t got that much in it.', (s) => { const t = terms(s), o = mine(s.w); return t.k === 'lend' && (!o || o.cash < (t.sum ?? 0)); }),
  table('v2_stand', {
    formula: bare(new Plea('him')),
    cast: { side: them(), foe: new OutfitOf(({ w }, so) => { const war = w.wars.find((q) => q.id === Number(so.war)); return war && (war.a === Number(so.side) ? war.b : war.a); }) },
    title: '{side} have sent for you',
    words: 'It has started, between {side} and {foe}. You said that you\'d stand with them. A boy has come to remind you, very politely, and he\'s still in the hall. He\'s got his cap in his hands.\n\nIf you go, it\'s your war as well. If you don\'t, everybody will know what your word weighs.',
    gone: 'It was over before you\'d found your hat.',
    auto: 'go',
    answers: {
      go: { is: 'help', say: 'Go in with them', hint: 'It\'s what you said.', ends: TOLD, does: then((s) => stood(s, 'go')) },
      money: { is: 'half', say: 'Send money', hint: 'It isn\'t what you said. It\'s something.', ends: TOLD, does: then((s) => stood(s, 'money')) },
      no: { is: 'refuse', say: 'Send a ham', hint: 'And break your word.', ends: TOLD, does: then((s) => stood(s, 'no')) },
    },
  }),
  // ---- carrying
  street('v2_carry', {
    formula: bare(new Offer('from')),
    cast: { from: new Of((_c, so) => errand(so).from), to: new Of((_c, so) => errand(so).to), pay: sumOf((_c, so) => errand(so).pay) },
    title: '{v2_carry_title}',
    words: '{v2_carry_ask}\n\n{v2_carry_why} It\'s worth {pay}. You\'ve got {v2_days} days.',
    gone: 'By the time that you said yes, there was nobody at the other end.',
    auto: 'take',
    answers: {
      take: { is: 'take', say: 'Put it in your coat', hint: 'What you do with it after that is up to you.', ends: TOLD, does: then((s) => carried(s, true)) },
      no: { is: 'refuse', say: 'You\'d rather not', hint: '{from.He}\'ll find somebody else, and it\'ll get there without you.', ends: TOLD, does: then((s) => carried(s, false)) },
    },
  }),
  street('v2_lose', {
    formula: bare(new Offer('who')),
    cast: { who: new Of((_c, so) => Number(so.who)), from: new Of(({ w }, so) => city(w).errands.find((e) => e.id === Number(so.e))?.from) },
    title: ['Things get lost', 'It could blow away', '{who.He} was by your door'],
    words: '{v2_lose}',
    gone: GONE_ERRAND,
    auto: 'maybe',
    answers: {
      maybe: { is: 'take', say: '"I\'ve lost things before."', hint: 'It isn\'t a promise. {who.He}\'ll pay if it never gets there.', ends: TOLD, does: then((s) => asked(s, (e, p) => { e.lose = { who: p.id, pay: Number(s.x.pay) }; return `${nm(p)} put on ${he(p) === 'he' ? 'his' : 'her'} hat. "It's windy," ${he(p)} said.`; })) },
      no: { is: 'refuse', say: '"Not this week."', hint: '{who.He}\'ll remember it, and so will you.', ends: TOLD, does: then((s) => asked(s, (_e, p) => { remember(s.w, p.id, me(s.w).id, { kind: 'slight', act: 'v2_wouldnt_lose', w: 6 }); return `${He(p)} said that it had only been an idea.`; })) },
      tell: { is: 'refuse', say: 'Tell the man who sent it', hint: 'That one of {from.his} own captains was at your door.', ends: TOLD, does: then((s) => asked(s, (e, p) => {
        const { w } = s, a = P(w, e.from); if (isAlive(a)) { remember(w, a.id, me(w).id, { kind: 'debt', act: 'v2_told', w: 14 }); remember(w, a.id, p.id, { kind: 'betrayal', act: 'v2_border', w: 14 }); rate(w, a, 12, 'talk', 'came back up the stairs to tell him something that he needed to know'); } remember(w, p.id, me(w).id, { kind: 'betrayal', act: 'v2_told_boss', w: 26 }); p.standing = Math.max(0, p.standing - 10); return `${a ? nm(a) : 'He'} thanked you, and didn't look surprised. ${nm(p)} knows who said it.`;
      })) },
    },
  }),
];

function offered(s: Stage, k: 'yes' | 'quiet' | 'no'): string {
  const { c, w, x } = s, a = w.outfits[Number(x.a)], o = mine(w), t = terms(s); if (!isPower(w, a) || !o) return 'By the time that you had an answer, there was nobody to give it to.';
  if (k === 'no') { hurt(a, o, 5); return 'It went back washed. That was noticed, too.'; }
  const [l, r] = t.k === 'lend' ? [o, a] : [a, o]; agree(c, l, r, t, String(x.why), { secret: k === 'quiet' }); return k === 'quiet' ? 'You shook hands in a car. You got out first, and walked the wrong way for two streets.' : 'You had lunch, in a window, where people could see it.';
}
function stood(s: Stage, k: 'go' | 'money' | 'no'): string {
  const { c, w, x } = s, p = city(w).pacts.find((q) => q.id === Number(x.pact)), war = theirWar(s), side = w.outfits[Number(x.side)], o = mine(w); if (!p || !war || war.ended || !isPower(w, side) || !o) return 'It was over before you\'d found your hat.';
  if (k === 'go') return comeIn(c, o, war, side, 'You\'d said that you would.') ? 'The boy ran. You could hear him telling people all the way down the street.' : 'You were in it already.';
  if (k === 'money') { const n = Math.min(Math.max(0, o.cash) * 0.3, era(w, 3000)); o.cash -= n; side.cash += n; hurt(side, o, 10); known(w, o, 0, -4); p.over = { d: w.day, how: 'ended' }; return `${$(n)}, in a shoebox. They sent back the box, with a note in it that said thank you, and nothing else.`; }
  breakIt(c, p, o, 'You stayed at home.'); return 'It was a good ham. They sent it back.';
}
function carried(s: Stage, take: boolean): string {
  const { c, w, rng } = s, e = errand(s.x), a = P(w, e.from), b = P(w, e.to), o = w.outfits[e.fo], q = w.outfits[e.ao]; if (!isAlive(a) || !isAlive(b) || !isPower(w, o) || !isPower(w, q)) return 'By the time that you said yes, there was nobody at the other end.';
  if (!take) { if (e.k === 'offer' && rng.chance(willing(w, q, o, e.pact as Terms))) agree(c, o, q, e.pact as Terms, 'It was put to him in a letter, and somebody else had carried it.'); return `${He(a)} nodded. ${He(a)} has a nephew with a bicycle.`; }
  e.due += w.day - e.day; e.day = w.day; city(w).errands.push(e);
  const foe = e.pact?.against !== undefined ? w.outfits[e.pact.against] : e.k === 'last' ? q : undefined, m = foe && capos(w, o).filter((p) => p.id !== me(w).id && stake(w, p, foe) < 0).sort((p, y) => stake(w, p, foe) - stake(w, y, foe))[0]; if (m && rng.chance(0.55)) raise(c, 'v2_lose', { e: e.id, who: m.id, pay: Math.round((e.pay * 2.5) / 5) * 5 });
  return `It's in your coat. It's on the page called The Chairs as well, with everything that you could do about it.`;
}
/** Somebody has asked him to lose it, and it is still in his coat. */
function asked(s: Stage, how: (e: Errand, p: NonNullable<ReturnType<Stage['p']>>) => string): string {
  const e = city(s.w).errands.find((y) => y.id === Number(s.x.e)), p = s.p('who');
  return !e || !isAlive(p) ? GONE_ERRAND : how(e, p);
}
