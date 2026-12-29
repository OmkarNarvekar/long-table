// The letters of the big chairs and of losing one (v2/high): the man at the door, and a captain's business with the one above him. The day
// that he loses it, and working for somebody after, are live cards in high/fall.ts.
import { addWords } from '../../cards/say';
import { SumPart } from '../../directors/parts';
import { murder } from '../../acts';
import { he, He, nm } from '../../text';
import { remember } from '../../world';
import * as D from '../data/high';
import { ASKS, QC, SLOW, YES } from '../data/high';
import { labelOf } from '../../jobs';
import { powers, hurt } from '../chairs/kit';
import { join } from '../gangs';
import { askOf, names, refuse } from '../high/captain';
import { fallOf, fights, letGo, outTalk, price, runs, walkOut } from '../high/fall';
import { high, say } from '../high/kit';
import { usId } from '../town/kit';
import { tell as tale } from '../town/tales';
import { $, anew, era, has, isAlive, known, lim, loyalty, me, mine, orgOf, P, pay, skill } from '../kit';
import { EVENT, him, letters, Order, Plea, Reckoning, sum, type Stage } from './kit';
import { bare, Of, OutfitOf, then, TOLD } from './own_high';

const pc = (n: number) => String(Math.round(n * 100));
addWords({
  v2_found: (s) => { const f = fallOf(s.w), q = s.p('man'); return `${say(anew(s.c, 'v2:caughtup', D.FOUND), { n: q })}${f && q && f.men.includes(q.id) ? ` ${say(D.FOUND_OLD, { n: q })}` : ''}`; },
  v2_letgo: (s) => pc(letGo(s.w, s.p('man')!)),
  v2_runs: (s) => pc(runs(s.w)),
  v2_fights: (s) => pc(fights(s.w, s.p('man')!)),
  v2_outtalk: (s) => pc(outTalk(s.w, s.p('by')!)),
  v2_washim: (s) => say(anew(s.c, 'v2:washim', D.YOUR_LIKE), { n: s.p('who'), x: String(s.x.of) }),
  v2_order_title: (s) => { const a = askOf(s.w); return a ? ASKS[a.k].label : 'Nothing'; },
  v2_order: (s) => { const a = askOf(s.w); return a ? `${say(anew(s.c, `v2:order:${a.k}`, ASKS[a.k].ask), names(s.w, a))}${a.k === 'hit' && a.job !== undefined ? ` “${labelOf(s.w.jobs!.find((j) => j.id === a.job)!)}” is on The Work page, if you can't think of anything better.` : ''}` : 'He has forgotten what he wanted.'; },
  v2_second: (s) => say(anew(s.c, 'v2:second', QC.found), { n: s.p('by') }),
  v2_handy: (s) => (skill(s.you, 'cunning') > 11 ? 'You\'re good at this.' : 'You aren\'t much good at this.'),
});

// ---- the fall, when somebody has found him
const found = letters({ stamp: 'AFTER IT', art: 'street' });
/** He has been found, and one of the ways out of it has been tried. */
const stairs = (how: (s: Stage, q: NonNullable<ReturnType<Stage['p']>>, f: NonNullable<ReturnType<typeof fallOf>>, beaten: (t: string) => string) => string) => then((s) => {
  const { w } = s, f = fallOf(w), q = s.p('man'), p = s.you; if (!f || !isAlive(q)) return 'There was nobody on the stairs after all.';
  return how(s, q, f, (t) => { p.health = Math.max(8, p.health - 34); pay(w, -Math.round(p.wealth * 0.5), 'what they took off you'); f.hot = 0; f.by = undefined; return say(t, { n: q }); });
});
const away = (s: Stage) => s.rng.pick(s.w.hoods.filter((h) => h.id !== s.you.hood)).id;

// ---- a captain
const above = letters({ stamp: 'THE FAMILY', art: 'table' });
const asked = (how: (s: Stage, a: NonNullable<ReturnType<typeof askOf>>) => string) => then((s) => { const a = askOf(s.w); return a ? how(s, a) : 'He had forgotten by the Monday.'; });

export const HIGH_LETTERS = [
  found('v2_caught_up', {
    formula: EVENT,
    cast: { man: him(), cost: new SumPart(({ w }) => price(w)) },
    title: 'They\'ve found you',
    words: '{v2_found}',
    gone: 'There was nobody on the stairs after all.',
    auto: 'run',
    answers: {
      ask: { say: 'Ask {man.him} to say that you weren\'t in', hint: 'About {v2_letgo} in 100.', ends: TOLD, does: stairs(({ w, rng, you }, q, f, beaten) => { const S = D.FOUND_SAY; if (!rng.chance(letGo(w, q))) return beaten(S.notlet); f.hot = lim(f.hot - 30); f.back += 2; remember(w, you.id, q.id, { kind: 'debt', act: 'v2_wrong_day', w: 22 }); return say(S.let, { n: q }); }) },
      run: { say: 'Run', hint: 'About {v2_runs} in 100.', ends: TOLD, does: stairs((s, _q, f, beaten) => { if (!s.rng.chance(runs(s.w))) return beaten(D.FOUND_SAY.caught); f.hot = lim(f.hot - 12); f.host = undefined; s.you.hood = away(s); return D.FOUND_SAY.ran; }) },
      pay: { say: 'Give {man.him} what you\'ve got', hint: '{cost}.', if: ({ w, you }) => you.wealth >= era(w, 90), ends: TOLD, does: stairs(({ w }, q, f) => { const n = price(w); pay(w, -n, `${nm(q)}, for not finding you`); q.wealth += n; f.hot = lim(f.hot - 36); return say(D.FOUND_SAY.paid, { n: q, v: $(n) }); }) },
      fight: { say: 'Go at {man.him}', hint: 'About {v2_fights} in 100. It could kill you.', ends: TOLD, does: stairs(({ c, w, rng, you }, q, f, beaten) => {
        if (rng.chance(fights(w, q))) { q.health = Math.max(10, q.health - 30); f.hot = lim(f.hot + 14); f.back += 6; remember(w, q.id, you.id, { kind: 'humiliation', act: 'beaten', w: 14 }); return say(D.FOUND_SAY.fought, { n: q }); }
        if (rng.chance(0.4)) { murder(c, q, you, { reason: `he'd lost ${f.name}` }); return `${nm(q)} was quicker.`; } return beaten(D.FOUND_SAY.caught);
      }) },
    },
  }),
  // ---- somebody at his own table means him harm
  found('v2_door', {
    stamp: 'THE FAMILY', art: 'table',
    formula: EVENT,
    cast: { by: him(), from: him() },
    title: 'Go home by another street',
    words: '{from.full} caught your sleeve in the corridor. "Don\'t go home by the bridge tonight," {from.he} said. "And don\'t come to dinner on Sunday." {from.He} looked at the door that {by.full} had just gone out of.',
    gone: 'It had been called off, or put off.',
    auto: 'stay',
    answers: {
      go: { say: 'Go now, over the back wall', hint: 'You lose all of it, and you\'re alive to miss it.', ends: TOLD, does: then((s) => plot(s, () => { walkOut(s.c, 'door'); return 'You didn\'t stop for your hat.'; })) },
      stay: { say: 'Go to dinner on Sunday', hint: 'And sit where you can see {by.full}.', ends: TOLD, does: then((s) => plot(s, () => 'You had the veal. Everybody was very attentive.')) },
      talk: { say: 'Have it out with {by.full}', hint: 'About {v2_outtalk} in 100. If it goes badly it\'ll be sooner.', ends: TOLD, does: then((s) => plot(s, (q, x) => {
        const { w, rng } = s; if (rng.chance(outTalk(w, q))) { x.done = true; remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_had_it_out', w: 10 }); return `You told ${nm(q)} what you'd heard, and waited. It was a long wait. Then ${he(q)} took something out of ${he(q) === 'he' ? 'his' : 'her'} coat and put it on the table, and you both looked at it, and it was finished.`; }
        x.progress = Math.min(99, x.progress + 25); return `${nm(q)} was very hurt that you could think so. ${He(q)} has asked what time you usually go to bed.`;
      })) },
    },
  }),
  // ---- a boss who has nothing now
  found('v2_was_somebody', {
    stamp: 'THE DOOR', art: 'street',
    formula: bare(new Plea('who')),
    cast: { who: him(), fare: sum(80), hater: new OutfitOf(({ w }) => powers(w).find((y) => y.id !== mine(w)?.id)?.id, true) },
    title: 'Somebody at the door',
    words: '{v2_washim}',
    gone: 'The step was empty when you looked again.',
    auto: 'no',
    answers: {
      in: { is: 'help', say: 'Take {who.him} in', hint: '{who.He}\'ll work for you. {who.He} knows a great deal.', ends: TOLD, does: then((s) => { const { c, w } = s, q = s.p('who')!, o = mine(w); if (!o) return say(D.YOUR_LIKE_SAY.no, { n: q }); join(c, o, q, orgOf(w, o).tier <= 2 ? 'soldier' : 'associate'); q.capo = me(w).id; q.standing = Math.max(q.standing, 35); remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_opened_door', w: 26 }); for (const y of powers(w)) if (y !== o && (y.grudges?.[q.id] ?? 0) > 10) hurt(y, o, 6); return say(D.YOUR_LIKE_SAY.in, { n: q }); }) },
      money: { is: 'half', say: 'Give {who.him} the fare to somewhere warm', hint: '{fare}. {who.He} won\'t forget it.', ends: TOLD, does: then((s) => { const { w } = s, q = s.p('who')!; pay(w, -Math.min(me(w).wealth, era(w, 80)), `${nm(q)}, for the fare`); remember(w, q.id, me(w).id, { kind: 'debt', act: 'v2_opened_door', w: 14 }); known(w, mine(w), 1, 3); return say(D.YOUR_LIKE_SAY.money, { n: q }); }) },
      tell: { is: 'refuse', if: 'hater', say: 'Tell {hater.name} where {who.he} is', hint: 'They\'d be grateful. Nobody else would.', ends: TOLD, does: then((s) => { const { c, w } = s, q = s.p('who')!, o = mine(w), y = powers(w).find((z) => z.id !== o?.id); if (y && o) { hurt(y, o, -10); known(w, o, 2, -7); remember(w, q.id, me(w).id, { kind: 'betrayal', act: 'v2_told_them', w: 24 }); tale(c, { k: 'broke', what: `${nm(q)}, who had come to your door`, hood: me(w).hood, of: usId(w) }); } return say(D.YOUR_LIKE_SAY.tell, { n: q, x: y?.name ?? 'them' }); }) },
      no: { is: 'refuse', say: 'Say that you\'re sorry', hint: 'And shut the door.', ends: TOLD, does: then((s) => say(D.YOUR_LIKE_SAY.no, { n: s.p('who') })) },
    },
  }),
  above('v2_order', {
    formula: bare(new Order('by')),
    cast: { by: new Of(({ w }) => askOf(w)?.by) },
    title: '{v2_order_title}',
    words: '{v2_order}',
    gone: 'He had forgotten by the Monday.',
    auto: 'yes',
    answers: {
      yes: { is: 'do', say: '"I\'ll see to it."', hint: 'It\'s on The Chairs page, with the day on it.', ends: TOLD, does: asked((s, a) => say(anew(s.c, 'v2:orderyes', YES), names(s.w, a))) },
      slow: { is: 'dodge', say: 'Say yes, and see how you feel', hint: '{by.He} may never ask. If {by.he} does, {by.he}\'ll know what you did.', ends: TOLD, does: asked((s, a) => { a.slow = true; return say(SLOW, names(s.w, a)); }) },
      no: { is: 'refuse', say: '"I can\'t."', hint: '{by.He} won\'t like it.', ends: TOLD, does: asked((s) => refuse(s.c)) },
    },
  }),
  above('v2_second', {
    formula: bare(new Reckoning('by')),
    cast: { by: him(), fine: sum(300) },
    title: 'How many men have you got?',
    words: '{v2_second}',
    gone: 'He never got the chance to ask you again.',
    auto: 'sorry',
    answers: {
      his: { is: 'own', say: '"They\'re yours, whenever you want them."', hint: '{by.He}\'ll use them. {by.He}\'ll also stop looking.', ends: TOLD, does: then((s) => { const { w } = s, b = s.p('by')!, p = me(w); high(w).ownKnown = true; p.standing = Math.min(100, p.standing + 8); remember(w, b.id, p.id, { kind: 'esteem', act: 'v2_offered_them', w: 12 }); return `${nm(b)} was pleased, and tried not to be. "Good," ${he(b)} said. "Then I'll know whom to ask." Nobody will look for them now, and nothing that they do will be a secret from ${nm(b)}.`; }) },
      sorry: { is: 'pay', say: 'Break it up, and bring {by.him} something', hint: '{fine}, and a long face.', ends: TOLD, does: then((s) => { const { w } = s, b = s.p('by')!, p = me(w); high(w).own = []; pay(w, -Math.min(p.wealth, era(w, 300)), `${nm(b)}, to say that you were sorry`); remember(w, b.id, p.id, { kind: 'slight', act: 'v2_second_crew', w: 5 }); return `${nm(b)} took the envelope and patted your cheek, slightly harder than was needed. They're all back on the books.`; }) },
      deny: { is: 'deny', say: '"Who told you that?"', hint: '{v2_handy} {by.He} may know already.', ends: TOLD, does: then((s) => {
        const { w, rng } = s, b = s.p('by')!, p = me(w);
        if (rng.chance(lim(0.35 + (skill(p, 'cunning') - 8) * 0.05 + loyalty(w, b.id, p.id) / 250 - (has(b, 'paranoid') ? 0.15 : 0), 0.08, 0.9))) return `"My barber," ${nm(b)} said, and laughed, and let it go. The barber has had a bad week.`;
        remember(w, b.id, p.id, { kind: 'betrayal', act: 'v2_second_crew', w: 22 }); p.standing = Math.max(0, p.standing - 15); high(w).own = []; return `${nm(b)} told you their names, one by one, and what each of them liked to eat. Then ${he(b)} told you to go home.`;
      }) },
    },
  }),
];
/** The man who was warned of, while there is still a plan against him. */
function plot(s: Stage, how: (q: NonNullable<ReturnType<Stage['p']>>, x: Stage['w']['schemes'][number]) => string): string {
  const { w } = s, q = P(w, s.p('by')?.id), x = w.schemes.find((y) => y.owner === q?.id && y.target === me(w).id && y.kind === 'murder' && !y.done);
  return !isAlive(q) || !x ? 'It had been called off, or put off.' : how(q, x);
}
