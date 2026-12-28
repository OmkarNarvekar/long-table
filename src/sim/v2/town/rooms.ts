// Three sorts of table. Two crews can sit down with somebody between them. A neighbourhood has a table of its own, and anybody who holds a
// place there has a chair at it. The big one has to be earned: they talk about him, one of them wants a look at him, somebody brings him
// along, somebody asks what he thinks, and then there's a chair. Until he has got that far, nobody means anything by not asking him.
import { evOpt as opt, registerSpecs } from '../../events';
import { He, he, nm } from '../../text';
import { remember } from '../../world';
import { patronOf } from '../affiliates';
import { hurt } from '../chairs/kit';
import { COMMUNITIES, communityOf } from '../data/tables';
import { DOOR } from '../data/trades';
import { nameOf, rate, regardOf } from '../regard';
import { ASKED, seated, sponsor, voices } from '../tables';
import type { Question } from '../types';
import { acts, anew, big, boss, cap, cred, era, free, isAlive, known, leads, lim, loyalty, me, mine, orgOf, orgs, P, raise, skill, tell, v2, venuesOf, type Ctx, type Outfit, type Person, type World, type Z } from '../kit';
import { openPledges, outfitAt, town } from './kit';
import { answerOf, push, questionAt } from './questions';
import { standingOfPlayer, tell as story } from './tales';
import { best, myScore, KEYS } from './trades';

const LOCAL = new Set<Question['k']>(['street', 'ward', 'captain', 'parish', 'block', 'bars', 'strike']);
/** Whoever holds a place there. */
export const localCrews = (w: World, hood: number): Outfit[] => orgs(w).filter((o) => isAlive(boss(w, o)) && venuesOf(w, o).some((v) => v.hood === hood));
const topTrade = (w: World) => Math.max(...KEYS.map((k) => myScore(w, k)));
/** Somebody with a chair who'd bring him along. */
export function friendAt(w: World): Person | undefined {
  const o = mine(w); if (!o) return undefined; const vs = voices(w, communityOf(o.heritage)).filter((q) => q !== o), pat = patronOf(w, o), s = sponsor(w, o);
  return boss(w, s ?? vs.find((q) => q === pat) ?? vs.find((q) => { const b = boss(w, q)!; return loyalty(w, b.id, me(w).id) > 14 || openPledges(w).some((p) => !p.mine && p.who === b.id) || (v2(w).work?.rates ?? []).some((r) => r.who === b.id && r.n >= 30); }));
}
export function monthly(c: Ctx) {
  const { w, rng } = c, t = town(w), o = mine(w); if (!o || !leads(w, o)) { if (t.door === 4 && !o) t.door = 0; return; }
  if (seated(w, o)) { t.door = 4; return; } if (t.door === 4) t.door = 3; if (w.player.auto || !free(w, me(w))) return;
  const name = nameOf(w, o), trade = topTrade(w), k = communityOf(o.heritage), vs = voices(w, k).filter((q) => q !== o && free(w, boss(w, q))); if (!vs.length) return;
  if (t.door === 0 && (name >= 15 || trade >= 25)) { t.door = 1; return; }
  if (t.door === 1 && (name >= 25 || trade >= 40 || regardOf(w) >= 20) && rng.chance(0.3) && big(w)) { const b = boss(w, rng.weighted(vs, (q) => 1 + (patronOf(w, o) === q ? 6 : 0) + Math.max(0, loyalty(w, q.boss!, me(w).id)) / 10))!; raise(c, 'v2_sent_for', { who: b.id }); return; }
  const f = friendAt(w); if (t.door === 2 && f && free(w, f) && rng.chance(0.3) && big(w)) { raise(c, 'v2_brought', { who: f.id }); return; }
  if (t.door === 3 && (name >= ASKED || myScore(w, 'peace') >= 62) && f && rng.chance(0.4) && big(w)) { t.door = 4; known(w, o, 6, 8); tell(c, 'A chair', `${nm(f)} said it as if ${he(f)} were asking for the salt. "They ought to have a chair," ${he(f)} said, and somebody went and got one from the kitchen.\n\n${DOOR[4].line} You have a voice at ${COMMUNITIES[k].label} now.${venuesOf(w, o).length ? '' : ' You\'re the only one there without a street.'}`); return; }
  // they sat down without him, and by now he might have expected otherwise
  const sat = v2(w).rulings.filter((r) => r.who === k && w.day - r.d < 31); if (sat.length && t.door === 3 && (t.left ?? -999) < w.day - 300 && rng.chance(0.4) && big(w)) { t.left = w.day; raise(c, 'v2_left_out', { who: rng.pick(vs).boss! }); }
}
export function wire() {
  const p = (c: Ctx, x: Record<string, unknown>) => P(c.w, Number(x.who));
  registerSpecs({
    v2_sent_for: {
      title: (c) => anew(c, 'v2:sentfor', ['Somebody wants a look at you', 'You\'re to come with them']), text: (c, x) => { const b = p(c, x); return `Two men in good coats were waiting by your door, and they were very polite about it. ${b ? nm(b) : 'Somebody'} would like to see you. It was a room with a carpet. ${b?.sex === 'f' ? 'She' : 'He'} was eating an egg.\n\n"So you're the one," ${b ? he(b) : 'he'} said. "I thought you'd be taller. What is it that you want?"`; },
      options: () => [opt('work', '"Work."', 'It\'s true, and it\'s what he\'d like to hear.'), opt('left', '"To be left alone."', 'He may respect it. He may wonder what you\'re hiding.'), opt('chair', '"Your chair, one day."', 'It\'s a risk. Some of them would laugh.')], auto: () => 'work',
      resolve: (c, x, k) => {
        const { w, rng } = c, b = p(c, x), t = town(w); if (!isAlive(b)) return 'Nobody came back for you.'; t.door = 2;
        if (k === 'work') { rate(w, b, 14, 'talk', 'came when he was sent for, and didn\'t talk too much.'); remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_on_carpet', w: 8 }); return `"Everybody wants work," said ${nm(b)}, and finished the egg. ${He(b)} told somebody to write your name down.`; }
        if (k === 'left') { known(w, mine(w), 0, 3); return `${nm(b)} looked at you for a good while. "So would I," ${he(b)} said. You were given a lift home.`; }
        if (rng.chance(lim(0.3 + (skill(me(w), 'presence') - 8) * 0.05, 0.08, 0.9))) { remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_on_carpet', w: 18 }); known(w, mine(w), 4, 3); return `Nobody moved. Then ${nm(b)} laughed, and couldn't stop, and had to be hit on the back. ${He(b)} has been telling everybody.`; }
        remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_carpet_bad', w: 9 }); return `Nobody moved. ${nm(b)} put down the spoon. "Take him home," ${he(b)} said, "and let him walk some of it."`;
      },
    },
    v2_brought: {
      title: () => 'You can stand by the wall', text: (c, x) => { const { w } = c, b = p(c, x), k = COMMUNITIES[communityOf(mine(w)?.heritage ?? me(w).heritage)]; return `${b ? nm(b) : 'Somebody'} has brought you along. It's ${k.where}. You're to stand by the wall, and not to touch the food. ${k.custom}\n\nThey were on the third thing when somebody looked round. "What does your friend think?" he said. It was meant as a joke, and then nobody laughed, and they all waited.`; },
      options: () => [opt('short', 'Say something short and sensible', 'You\'ll be thought sound.'), opt('true', 'Tell them what everybody has been too polite to say', 'It\'ll be remembered, one way or the other.'), opt('nothing', '"I\'m only here to hold the coats."', 'They\'ll like you. They won\'t think about you.')], auto: () => 'short',
      resolve: (c, x, k) => {
        const { w, rng } = c, b = p(c, x), o = mine(w), t = town(w), vs = o ? voices(w, communityOf(o.heritage)).filter((q) => q !== o) : []; t.door = 3; if (b) remember(w, me(w).id, b.id, { kind: 'debt', act: 'v2_brought_me', w: 14 });
        if (k === 'short') { known(w, o, 2, 5); for (const q of vs.slice(0, 5)) rate(w, boss(w, q), 5, 'talk', 'was asked what he thought, and it took him nine words.'); return 'You said it in nine words. Somebody nodded, and they went on to the fourth thing. On the way out a man whom you\'d never met did up your top button.'; }
        if (k === 'true') { if (rng.chance(lim(0.4 + (skill(me(w), 'presence') + skill(me(w), 'cunning') - 16) * 0.03, 0.15, 0.9))) { known(w, o, 6, 7); for (const q of vs.slice(0, 6)) rate(w, boss(w, q), 11, 'talk', 'said it, in front of everybody, and was right.'); return 'You said it. There was a silence that you could have hung a coat on. Then the oldest one there said that he\'d been waiting eleven years for somebody to say that.'; } known(w, o, 4, -4); if (b) remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_shown_up', w: 9 }); return `You said it. ${b ? nm(b) : 'Your friend'} shut ${b?.sex === 'f' ? 'her' : 'his'} eyes. It was true, and there was somebody in the room that it was true about.`; }
        for (const q of vs.slice(0, 4)) { const y = boss(w, q); if (y) remember(w, y.id, me(w).id, { kind: 'esteem', act: 'v2_on_carpet', w: 5 }); } return 'They all laughed, and somebody gave you his coat. He came back for it at the end, and gave you a dollar, and you kept it.';
      },
    },
    v2_left_out: {
      title: () => 'They sat down without you', text: (c, x) => { const { w } = c, b = p(c, x), r = v2(w).rulings.filter((q) => q.who === communityOf(mine(w)?.heritage ?? 'italian')).slice(-1)[0]; return `You heard about it from the man who does the fish. They'd all been there. ${r ? r.t : ''}\n\nA year ago you wouldn't have expected to be asked. ${b ? `${nm(b)} saw you across the street afterwards, and looked in a shop window. It was a shop that sells trusses.` : ''}`; },
      options: (c, x) => { const b = p(c, x); return [opt('swallow', 'Say nothing', 'They\'ll notice that you said nothing.'), opt('ask', `Go and ask ${b ? nm(b) : 'one of them'} why`, 'To his face, with your hat on.'), opt('sorry', 'Make them sorry', 'Something of theirs could go missing. Everybody will know why.')]; }, auto: () => 'swallow',
      resolve: (c, x, k) => {
        const { w, rng } = c, b = p(c, x), o = mine(w), t = town(w); if (!o) return ''; if (k === 'swallow') { known(w, o, 0, 3); return 'You sent the fish man a bottle, and asked him to keep his ears open. By the end of the week two people had told you how well you\'d taken it.'; }
        if (!isAlive(b)) return 'By the time that you got there, he was past asking.'; if (k === 'ask') { if (rng.chance(lim(0.45 + loyalty(w, b.id, me(w).id) / 150 + (skill(me(w), 'presence') - 8) * 0.03, 0.12, 0.92))) { known(w, o, 3, 5); rate(w, b, 9, 'talk', 'came and asked him to his face.'); return `${nm(b)} went red. "It was nobody's idea," ${he(b)} said. "It was that nobody had the idea." You'll be told, the next time.`; } known(w, o, 2, -3); return `"Were you expecting to be?" said ${nm(b)}. ${He(b)} seemed really to want to know.`; }
        const e = outfitAt(w, b.outfitId ?? undefined); if (e) { hurt(e, o, 20); hurt(o, e, 6); e.cash -= era(w, 300); } known(w, o, 9, -3); t.door = 2; story(c, { k: 'crooks', what: e ? `a truck of ${e.name}'s, over a chair` : 'a truck, over a chair', hood: me(w).hood }); return `It was only a truck. It was found the next day in a field, with a kitchen chair on its roof. Everybody in the city understood it, and ${nm(b)} understood it best.`;
      },
    },
  });
}

// ------------------------------------------------------------------ the two smaller ones

const Q = (z: Z, t: number) => questionAt(z.w, t);
/** What the crews who hold something there would say, all together. */
const lean = (w: World, q: Question): number => localCrews(w, q.hood!).filter((o) => o !== mine(w)).reduce((n, o) => { const s = q.ps.find((p) => p.o === o.id), k = s ? s.n / 100 : ((o.id + q.id) % 3) - 1; return n + k * (2 + cred(orgOf(w, o)) / 25); }, 0);
const localOdds = (z: Z, q: Question) => { const s = q.said ?? 1; return lim(0.42 + (lean(z.w, q) * s) / 16 + standingOfPlayer(z.w, 'crews', q.hood) / 160 + standingOfPlayer(z.w, 'street', q.hood) / 220 + (skill(z.me, 'presence') - 8) * 0.03 + myScore(z.w, 'peace') / 260, 0.06, 0.93); };
const sitOdds = (z: Z, q: Question, who?: Person) => { const e = outfitAt(z.w, q.a === z.o?.id ? q.b : q.a), b = boss(z.w, e); return b ? lim(0.3 + loyalty(z.w, b.id, z.me.id) / 180 + (skill(z.me, 'presence') - 8) * 0.03 + standingOfPlayer(z.w, 'bosses') / 260 - (e?.grudges?.[z.o!.id] ?? 0) / 170 + (who ? 0.18 : 0), 0.06, 0.9) : 0; };
const between = (z: Z, q: Question): Outfit[] => { const own = [q.a, q.b]; return orgs(z.w).filter((o) => !own.includes(o.id) && isAlive(boss(z.w, o)) && ((best(z.w, o.id)?.k === 'peace' && best(z.w, o.id)!.n >= 15) || (patronOf(z.w, z.o!) === o))).sort((a, b) => (best(z.w, b.id)?.n ?? 0) - (best(z.w, a.id)?.n ?? 0)).slice(0, 5); };
acts('rm', {
  local: { label: 'Call the neighbourhood together', hint: 'Everybody who has a place there, in somebody\'s back room. It could be yours.', hours: 3, price: (z) => era(z.w, 25), tip: 'The neighbourhood\'s own table. Any crew that holds a place there has a chair at it, however small. What it decides counts for a lot. If they go against you, it counts for the other side.', can: (z, t) => { const q = Q(z, t); return !q || q.hood === undefined || !LOCAL.has(q.k) || !z.o || !localCrews(z.w, q.hood).includes(z.o) ? '' : !q.said ? 'Decide what you think first.' : localCrews(z.w, q.hood).length < 3 ? 'There aren\'t three of you with a place there.' : undefined; }, odds: (z, t) => localOdds(z, Q(z, t)!),
    run: (z, t) => { const q = Q(z, t)!, s = q.said!, n = localCrews(z.w, q.hood!).length, h = z.w.hoods[q.hood!].name; if (z.rng.chance(localOdds(z, q))) { push(z.w, q, s * 18, `The crews in ${h} met, and most of them said “${answerOf(z.w, q, s)}”.`); q.hand = (q.hand ?? 0) + s * 9; known(z.w, z.o, 2, 3); return `There were ${n} of you, and six chairs. It took two hours, and one of those was about whose turn it was to pay. They came round to “${answerOf(z.w, q, s)}”.`; } push(z.w, q, -s * 11, `The crews in ${h} met, and it went against whoever had called them.`); return `There were ${n} of you, and six chairs. You'd called it, so you had to listen to all of it. They went home thinking “${answerOf(z.w, q, s > 0 ? -1 : 1)}”, and they'd each had two sandwiches.`; } },
  sit: { label: 'Sit down with them', hint: 'You and the other side, and somebody that you both trust in the middle.', hours: 3, tip: 'If it works, the street is shared, and nobody loses a place. Whoever sits in the middle makes it likelier, and gets the credit.', can: (z, t) => { const q = Q(z, t); return q?.k === 'street' && z.o && leads(z.w, z.o) && [q.a, q.b].includes(z.o.id) ? undefined : ''; }, subs: (z, t) => [{ key: 'none', label: 'Nobody in the middle', hint: 'Just the two of you, and the soup.' }, ...between(z, Q(z, t)!).map((o) => ({ key: String(o.id), label: cap(o.name), hint: `${nm(boss(z.w, o)!)}. It'd cost you ${era(z.w, 60)} dollars.` }))],
    run: (z, t, a) => {
      const { w } = z, q = Q(z, t)!, m = a === 'none' ? undefined : outfitAt(w, Number(a)), mb = m && boss(w, m), e = outfitAt(w, q.a === z.o!.id ? q.b : q.a)!, b = boss(w, e)!; if (m) { z.me.wealth -= era(w, 60); m.cash += era(w, 60); }
      if (!z.rng.chance(sitOdds(z, q, mb))) { push(w, q, (q.a === z.o!.id ? -1 : 1) * 7, `${cap(e.name)} and ${z.o!.name} sat down, and got up again.`); hurt(e, z.o!, 5); return `${nm(b)} ate everything, and agreed to nothing. ${mb ? `${nm(mb)} has asked for the money anyway.` : 'You paid for the soup.'}`; }
      town(w).questions = town(w).questions.filter((x) => x !== q); (v2(w).buffers ??= []).push({ hood: q.hood!, a: z.o!.id, b: e.id, until: w.day + 700 }); hurt(e, z.o!, -20); hurt(z.o!, e, -20); known(w, z.o, 2, 5); const said = `${z.o!.name} and ${e.name} have shared out ${w.hoods[q.hood!].name}, street by street`; town(w).done.push({ d: w.day, k: 'street', t: `${cap(said)}.`, yes: true, mine: q.said }); if (m) story(z.c, { k: 'peace', of: m.id, what: `the business in ${w.hoods[q.hood!].name}`, hood: q.hood! });
      return `${nm(b)} drew it on the tablecloth. You have the side with the baker, and they have the side with the pump. ${mb ? `${nm(mb)} wrote it down, and then ate the pencil end.` : 'You both signed the tablecloth, and the restaurant charged you for it.'}`;
    } },
});
export function roomsView(z: Z) {
  const { w } = z, t = town(w), o = z.o, d = o && seated(w, o) ? 4 : t.door, f = o ? friendAt(w) : undefined;
  return { door: d, rungs: DOOR.map((x, i) => ({ ...x, on: i === d, done: i < d })), name: o ? nameOf(w, o) : 0, need: ASKED, friend: f?.id, trade: topTrade(w), local: [...new Set([z.me.hood, ...(o?.turf ?? [])])].slice(0, 4).map((h) => ({ hood: w.hoods[h].name, crews: localCrews(w, h).map((q) => ({ id: q.id, name: q === o ? 'You' : q.name, mine: q === o, small: orgOf(w, q).tier >= 3 })) })) };
}
