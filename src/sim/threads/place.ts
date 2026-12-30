// An open place among the Button Men or the Bag Men. The small brother of the race for a capo's chair (ladder.ts): the word goes
// round, men put their names up, and a month later the underboss or the consigliere takes one of them. Each of the two
// crews has its own. Losing costs a man nothing, and there is another place along soon enough. The rest of the city fills
// its places the same way without a story about it (pickedMonthly in crews.ts).
import { director } from '../director';
import type { Outfit, Person, Thread, World } from '../types';
import { chron, isAlive, loyalty, remember, skill, type Ctx } from '../world';
import { Cap, first, he, him, his, nm, He } from '../text';
import { raise } from '../events';
import { crewMen, isPicked, PICK_STANDING, pickable, PICKED_NAME, pickedRoom, pickMan, placeField, placeRoom, placeScore, placeWhy } from '../crews';
import { isInside } from '../world';
import { members } from '../outfits';
import { esteem } from '../scenekit';
import { bump, close, go, live, me, num, openThread, per, registerArc, vary, type Arc, type Beat, type TOpt } from './kit';

const SEATS = ['underboss', 'consigliere'] as const;
const outfitOf = (w: World, t: Thread): Outfit | undefined => (t.outfit !== undefined ? w.outfits[t.outfit] : undefined);
const crewOf = (t: Thread) => PICKED_NAME[String(t.vars.seat)] ?? PICKED_NAME.underboss;
const button = (t: Thread) => t.vars.seat === 'underboss';
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');

/** Can the player put his own name up for this one? */
const canStand = (w: World, p: Person, o: Outfit) => p.outfitId === o.id && pickable(w, p) && !isPicked(w, p) && !isInside(w, p);
const stands = (c: Ctx, t: Thread) => { const p = me(c), o = outfitOf(c.w, t); return !!p && !!o && num(t, 'in', -1) === p.id && canStand(c.w, p, o); };

/** The men who have put their names up and still could have it. */
function names(w: World, t: Thread): Person[] {
  return [0, 1, 2].map((i) => per(w, num(t, `c${i}`, -1))).filter((q): q is Person => isAlive(q) && q.id !== w.player.charId && q.outfitId === t.outfit && pickable(w, q) && !isPicked(w, q) && !isInside(w, q));
}
/** Everybody in it, best first in the eyes of the man who chooses. The luck was thrown when the place came open, so this reads the same every time. */
function field(c: Ctx, t: Thread): Person[] {
  const { w } = c, k = per(w, t.a);
  if (!k) return [];
  const all = names(w, t).map((q) => ({ q, s: placeScore(w, q, k) + num(t, `l${[0, 1, 2].find((i) => num(t, `c${i}`, -1) === q.id)}`) }));
  const p = me(c);
  if (p && stands(c, t)) all.push({ q: p, s: placeScore(w, p, k) + num(t, 'lp') + num(t, 'marks') });
  return all.sort((a, b) => b.s - a.s || a.q.id - b.q.id).map((x) => x.q);
}

function take(c: Ctx, t: Thread, x: Person) {
  const k = per(c.w, t.a)!;
  pickMan(c.w, x, k);
  x.standing = Math.min(100, x.standing + 2);
  remember(c.w, x.id, k.id, { kind: 'debt', act: 'picked_him', w: 8 });
  if (x.id !== c.w.player.charId) chron(c.w, { kind: 'promotion', text: `${nm(k)} took ${nm(x)} on as ${crewOf(t).one}.`, people: [k.id, x.id], houses: [x.houseId], weight: 1, public: false });
}

const nobody = (c: Ctx, t: Thread, k: Person) => { close(c, t, 'nobody', `${nm(k)} looked the names over and took none of them. The place is still open.`); };

const place: Arc = {
  kind: 'place', noun: 'An open place', cap: 2,
  name: (_c, t) => `A place with ${crewOf(t).all}`,
  line: (c, t) => {
    const { w } = c, k = per(w, t.a), p = me(c), o = outfitOf(w, t);
    if (!k || !p || !o) return '';
    const rs = names(w, t).map(nm);
    const up = rs.length ? `${list(rs)} ${rs.length > 1 ? 'have put their names' : 'has put a name'} up.` : 'Nobody else has put a name up.';
    const you = k.id === p.id ? 'You choose.' : stands(c, t) ? 'So have you.' : canStand(w, p, o) ? 'You have not.' : p.rank === 'soldier' && !isPicked(w, p) && p.standing < PICK_STANDING ? `You would need a standing of ${PICK_STANDING}. Yours is ${Math.round(p.standing)}.` : '';
    return `${k.id === p.id ? 'You have' : `${nm(k)} has`} room for one more. ${rs.length ? up : stands(c, t) ? 'Yours is the only name up.' : up}${rs.length || !stands(c, t) ? ` ${you}` : ''}`.trim();
  },
  mine: (c, t) => me(c)?.outfitId === t.outfit,
  over: (c, t) => {
    const { w } = c, k = per(w, t.a), o = outfitOf(w, t), p = me(c);
    if (!p || p.outfitId !== t.outfit || !o || o.dissolved) return 'gone';
    if (!isAlive(k) || k.outfitId !== o.id || k.rank !== t.vars.seat || isInside(w, k)) return 'withdrawn';
    return placeRoom(w, o, k) < 1 ? 'filled' : undefined;
  },
  // every month, a look at both crews. One place at a time in each
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c), o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    if (!p || !isAlive(p) || !o || o.dissolved || w.player.auto) return;
    const cool = (w.player.cool ??= {});
    let asked = !director.room(w);
    for (const seat of SEATS) {
      const k = members(w, o).find((q) => q.rank === seat);
      if (!k || isInside(w, k) || placeRoom(w, o, k) < 1 || live(w, 'place').some((t) => t.vars.seat === seat)) continue;
      const own = k.id === p.id;
      if (own && (cool[`choose:${seat}`] ?? 0) > w.day) continue;
      const f = placeField(w, o, k).slice(0, 3), may = !own && canStand(w, p, o);
      if (!f.length && !may) continue;
      const ask = may && (cool[`place:${seat}`] ?? 0) <= w.day;
      const t = openThread(c, 'place', {
        a: k.id, b: f[0]?.id, c: f[1]?.id, outfit: o.id, stage: ask ? 'open' : 'settle', wait: ask ? [0, 0] : [18, 28], heat: 5,
        vars: { seat, c0: f[0]?.id ?? -1, c1: f[1]?.id ?? -1, c2: f[2]?.id ?? -1, l0: rng.int(-5, 5), l1: rng.int(-5, 5), l2: rng.int(-5, 5), lp: rng.int(-5, 5), in: -1, marks: 0 },
        line: `Word went round that ${own ? 'you have' : `${nm(k)} has`} room for one more among ${PICKED_NAME[seat].all}. ${f.length ? `${list(f.map(nm))} put ${f.length > 1 ? 'their names' : 'a name'} up.` : 'Nobody has said anything yet.'}`,
      });
      // the letter comes the same week. If there is already one on the desk, this one takes its turn next month
      if (ask && !asked) { asked = true; t.next = w.day + 40; raise(c, 'thread_beat', { th: t.id, st: 'open', a: k.id, b: t.b ?? -1, who: t.c ?? -1, art: 'table', stamp: 'AN OPEN PLACE' }); }
    }
  },
  beat: (c, t): Beat | undefined => {
    const { w } = c;
    const k = per(w, t.a), p = me(c), o = outfitOf(w, t);
    if (!k || !p || !o) return undefined;
    const crew = crewOf(t), rs = names(w, t);
    if (t.stage === 'open' && canStand(w, p, o)) {
      const sk = button(t) ? 'nerve' : 'cunning', n = skill(p, sk);
      const odds = Math.round(Math.max(0.15, Math.min(0.9, 0.55 + (n - 8) * 0.045)) * 100);
      const boss = per(w, p.capo);
      const into = (c2: Ctx) => { t.vars.in = p.id; go(c2, t, 'settle', [18, 28]); };
      const opts: TOpt[] = [
        { key: 'put', label: 'Put your name up', hint: `${Cap(he(k))} chooses in about a month. If it isn't you, nobody will hold it against you.${isAlive(boss) ? ` If it is, you leave ${nm(boss)}'s crew.` : ''}`, w: 2, run: (c2) => { into(c2); return `You said it to ${nm(k)} in the doorway, in about six words. ${Cap(he(k))} nodded and asked how your mother was.`; } },
        { key: 'show', label: button(t) ? 'Go and see a man for him first' : 'Carry an envelope for him first', hint: button(t) ? 'Somebody owes, and has stopped answering his door. Do it well and your name counts for more.' : 'A clerk at City Hall, and a sum he must not be seen counting. Do it well and your name counts for more.', w: 1,
          facts: { odds, basis: `${Cap(sk)} ${n}`, good: 'your name goes up, and it counts for more', bad: 'your name goes up, and it counts for less' },
          run: (c2) => {
            into(c2);
            const ok = c2.rng.chance(odds / 100); bump(t, 'marks', ok ? 8 : -5);
            if (button(t)) return ok ? `${He(k)} opened the door on the chain and saw who it was, and took the chain off ${him(k)}self. ${nm(k)} had the money by dinner.` : `He went out of the back window in his socks. You stood in his kitchen with the soup still on. ${nm(k)} had heard about the socks by the time you got back.`;
            return ok ? `You left your newspaper on the bench and he picked it up. He read the racing page first, which was a nice touch. ${nm(k)} asked if there had been any trouble, and there hadn't.` : `He opened it on the steps, in front of a school party, and licked his thumb. ${nm(k)} put ${his(k)} hand over ${his(k)} eyes when you told ${him(k)}.`;
          } },
        ...(rs[0] ? [{ key: 'back', label: `Say a word for ${nm(rs[0])}`, hint: `You stay where you are, and ${first(rs[0])} will know who spoke for ${him(rs[0])}.`, w: 0.5, run: (c2: Ctx) => { t.vars.l0 = num(t, 'l0') + 10; esteem(c2.w, rs[0], p, 'stood_aside', 8); go(c2, t, 'settle', [18, 28]); return `You told ${nm(k)} that ${first(rs[0])} was all right. That's most of what anybody ever says about anybody.`; } }] : []),
        { key: 'out', label: 'Leave it', hint: 'You are happy where you are. You won\'t get a letter about this crew for a year, and you can still put your name up on the Threads page.', w: 1, run: (c2) => { (c2.w.player.cool ??= {})[`place:${t.vars.seat}`] = c2.w.day + 365; go(c2, t, 'settle', [18, 28]); return 'You let it go by. Nobody remarked on it.'; } },
      ];
      const fond = loyalty(w, k.id, p.id) >= 8 ? ` ${Cap(he(k))} looked at you when ${he(k)} said it.` : '';
      return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, title: `Room for one more among ${crew.all}`,
        text: `${vary(t, 'o', button(t) ? [
          `${nm(k)} said it over cards, without looking up from them. ${Cap(he(k))} could use another man.${fond} ${Cap(crew.all)} don't collect and they don't stand around on corners. They get sent.`,
          `There's a fourth chair at the back table that nobody has sat in for weeks, and today ${nm(k)} hung ${his(k)} hat on it and said ${he(k)} was tired of looking at it.${fond} ${Cap(crew.all)} are the ones who get sent when somebody has stopped listening.`,
        ] : [
          `${nm(k)} was peeling an orange. ${Cap(he(k))} said ${he(k)} needed somebody who could carry a thing across town and forget what it weighed.${fond} ${Cap(crew.all)} know which judge has a boat, and who paid for it.`,
          `${nm(k)} has been doing ${his(k)} own errands, and ${his(k)} knees are bad. ${Cap(he(k))} mentioned the knees twice.${fond} ${Cap(crew.all)} take the envelopes round. The people who get them are always very glad to see them.`,
        ])} ${rs.length ? `${list(rs.map(nm))} ${rs.length > 1 ? 'have put their names' : 'has put a name'} up already.` : 'Nobody has put a name up yet.'} A place would bring in a fifth more with your name on it, and you could still stand for a chair when one comes open.`,
        opts,
      };
    }
    // the player is the one who chooses
    if (k.id === p.id) {
      if (!rs.length) return { stamp: 'AN OPEN PLACE', art: 'table', title: `The place with ${crew.all}`, text: `By the time you got to this, ${k.id === p.id ? 'nobody was asking for it any more' : `${nm(k)} was settling it without you`}.`, opts: [{ key: 'none', label: 'Leave it', run: (c2) => { nobody(c2, t, k); } }] };
      return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, title: `Who will be ${crew.one}?`,
        text: `You have room for one more, and ${rs.length > 1 ? `${rs.length === 2 ? 'two' : 'three'} men have` : 'one man has'} asked. ${rs.map((q) => `${nm(q)}: ${placeWhy(w, q, k)}.`).join(' ')}`,
        opts: [
          ...field(c, t).map((q, i) => ({ key: `take_${q.id}`, label: `Take ${nm(q)}`, hint: `${button(t) ? `Nerve ${skill(q, 'nerve')}` : `Cunning ${skill(q, 'cunning')}`}, discretion ${skill(q, 'discretion')}, standing ${Math.round(q.standing)}.`, w: 3 - i, run: (c2: Ctx) => { take(c2, t, q); close(c2, t, 'filled', `You took ${nm(q)}.`); return `You told ${first(q)} to be at the back table on Monday. ${Cap(he(q))} was there on Sunday, in case.`; } })),
          { key: 'none', label: 'None of them', hint: 'The place stays open. Nobody asks you about it again for six months.', w: 0.5, run: (c2) => { (c2.w.player.cool ??= {})[`choose:${t.vars.seat}`] = c2.w.day + 182; close(c2, t, 'nobody', 'You took none of them.'); return 'You said you\'d think about it. They have all said that to people themselves, and they know what it means.'; } },
        ],
      };
    }
    // he chooses
    const f = field(c, t), win = f[0];
    if (stands(c, t)) {
      const won = win?.id === p.id;
      if (won) return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, title: `${nm(k)} wants you`,
        text: `${button(t) ? `${nm(k)} sent a car for you, and there was nobody in it but ${him(k)}. "You free Monday?" ${he(k)} said.` : `${nm(k)} gave you an envelope and an address, and that was the whole of the interview.`} ${f.length > 1 ? `${list(f.slice(1).map(nm))} had ${f.length > 2 ? 'their names' : 'a name'} up too. ${f.length > 2 ? 'They bought' : `${first(f[1])} bought`} you a drink.` : 'Nobody else had asked.'}`,
        opts: [
          { key: 'yes', label: '"Monday is fine."', hint: `You answer to ${nm(k)} now, and to nobody else. A place brings in a fifth more with your name on it.`, w: 3, run: (c2) => { take(c2, t, p); close(c2, t, 'yours', `You are ${crew.one}.`); return button(t) ? 'By Tuesday men you had known for years were calling you by your last name.' : 'You went to four offices that week. Everybody was out, except to you.'; } },
          { key: 'no', label: '"I\'ve thought better of it."', hint: 'It goes to the next man. No harm done.', w: 0.3, run: (c2) => { t.vars.in = -1; const q = f[1]; if (q) { take(c2, t, q); close(c2, t, 'filled', `You thought better of it, and ${nm(q)} got the place.`); } else nobody(c2, t, k); return `"Sure," ${nm(k)} said. "It's a free country."`; } },
        ],
      };
      return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, title: `It went to ${first(win)}`,
        text: `${nm(k)} took ${nm(win)}. ${Cap(he(k))} told you so ${him(k) === 'him' ? 'himself' : 'herself'}, which ${he(k)} didn't have to. "There'll be another," ${he(k)} said, and there generally is.`,
        opts: [
          { key: 'shake', label: `Buy ${first(win)} a drink`, hint: 'It costs you a drink.', w: 3, run: (c2) => { take(c2, t, win); esteem(c2.w, win, p, 'stood_aside', 4); close(c2, t, 'filled', `The place went to ${nm(win)}.`); return `${first(win)} had a rye and then, since you were paying, another one.`; } },
          { key: 'ok', label: 'Go home', w: 1, run: (c2) => { take(c2, t, win); close(c2, t, 'filled', `The place went to ${nm(win)}.`); return 'There was soup. You\'d forgotten about it by the weekend.'; } },
        ],
      };
    }
    return { stamp: 'AN OPEN PLACE', art: 'table', title: `The place with ${crew.all}`, text: `By the time you got to this, ${k.id === p.id ? 'nobody was asking for it any more' : `${nm(k)} was settling it without you`}.`, opts: [{ key: 'pick', label: 'Leave it', run: (c2) => { if (!win) { nobody(c2, t, k); return; } take(c2, t, win); close(c2, t, 'filled', `${nm(k)} took ${nm(win)}.`); } }] };
  },
  acts: (c, t) => {
    const { w } = c, k = per(w, t.a), p = me(c), o = outfitOf(w, t);
    if (!k || !p || !o || k.id === p.id) return [];
    const inIt = stands(c, t), may = canStand(w, p, o);
    const rs = names(w, t);
    return [
      ...(inIt ? [{ key: 'drop', label: 'Take your name back', hint: 'Nobody will mind.', hours: 0, run: () => { t.vars.in = -1; return `You told ${nm(k)} you were all right where you were.`; } }]
        : !w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id) && p.rank === 'soldier' && !isPicked(w, p) ? [{ key: 'put', label: 'Put your name up', hint: `${nm(k)} chooses within the month. Losing costs you nothing.`, hours: 1, off: !may, req: may ? undefined : `You must be made, twenty-three, and have a standing of ${PICK_STANDING}`, run: (c2: Ctx) => { t.vars.in = p.id; if (t.stage === 'open') go(c2, t, 'settle', [18, 28]); return `You told ${nm(k)} you'd like to be thought of. ${Cap(he(k))} said ${he(k)} was thinking of you already, which ${he(k)} says to everybody.`; } }] : []),
      ...(rs.length ? [{ key: 'who', label: 'Ask who else wants it, and why', hint: 'The bartender knows.', hours: 1, run: () => `${rs.map((q) => `${nm(q)}: ${placeWhy(w, q, k)}.`).join(' ')}${inIt && field(c, t).length > 1 ? ` If ${he(k)} chose today it would be ${field(c, t)[0].id === p.id ? 'you' : nm(field(c, t)[0])}.` : ''}` }] : []),
    ];
  },
};
registerArc(place);

/** For the family's chart: how many places are open in this crew, and who has asked. */
export function openPlaces(w: World, o: Outfit, k: Person): { n: number; names: string[]; you: boolean } | undefined {
  const n = Math.max(0, pickedRoom(members(w, o).length) - crewMen(w, k.id).length);
  if (n < 1) return undefined;
  const t = live(w, 'place').find((x) => x.a === k.id);
  return { n, names: t ? names(w, t).map(nm) : [], you: !!t && num(t, 'in', -1) === w.player.charId };
}
