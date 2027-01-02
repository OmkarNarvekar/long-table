// Other people's things, as far as the player can see them: what's been bought lately, who has what, and what can be done about it.
import { addHeat } from '../../law';
import { fmtMonth } from '../../calendar';
import { He, he, him, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, anew, cap, era, free, has, lim, loyalty, me, offers, P, pay, skill, type Person, type World, type Z, $ } from '../kit';
import { intelOn } from '../../view';
import { DEALER } from './data/dealers';
import { SORTS, THING } from './data/things';
import { SHY } from './spots';
import { showOf } from './show';
import { add, family, ownOf, use } from './state';
import { listOf, lose, about, price } from './theirs';
import type { Theirs } from './types';

const find = (w: World, id: number): [Person, Theirs] | undefined => { for (const [k, l] of Object.entries(ownOf(w).theirs ?? {})) { const x = l.find((y) => y.id === id), p = w.people[Number(k)]; if (x && p) return [p, x]; } return undefined; };
/** What's out where anybody can see it, and what's only seen by somebody who has been asked in. */
const outside = (x: Theirs) => { const s = SORTS[THING[x.k].sort]; return !!s.worn || THING[x.k].sort === 'car'; };
const visits = (w: World, p: Person) => family(w).some((q) => q.id === p.id) || intelOn(w, p.id).level >= 2;
export const seenOn = (w: World, p: Person) => listOf(w, p).filter((x) => !SHY.includes(THING[x.k].sort) && (outside(x) || visits(w, p)));

/** What it would take. Something that was left or given to them has somebody's hand still on it. */
const dear = (x: Theirs) => x.how === 'left' || x.how === 'gift';
const asks = (w: World, p: Person, x: Theirs) => Math.max(1, Math.round(price(w, THING[x.k]) * (dear(x) ? 2.2 : 1.35) * (has(p, 'greedy') ? 1.2 : 1)));
const sells = (z: Z, p: Person, x: Theirs) => lim(0.5 + loyalty(z.w, p.id, z.me.id) * 0.004 + (skill(z.me, 'presence') - 9) * 0.025 + (has(p, 'greedy') ? 0.2 : 0) - (has(p, 'proud') ? 0.15 : 0) - (dear(x) ? 0.25 : 0) + (p.wealth < era(z.w, 60) ? 0.25 : 0), 0.05, 0.95);
const lifts = (z: Z, p: Person, x: Theirs) => lim(0.5 + (skill(z.me, 'cunning') - Math.max(skill(p, 'cunning'), 7)) * 0.035 - (THING[x.k].sort === 'car' ? 0.08 : 0) - (has(p, 'paranoid') ? 0.15 : 0) - (p.rank === 'boss' ? 0.2 : 0), 0.08, 0.85);
const over = (z: Z, x: Theirs, p: Person, paid: number, say: string, whose?: number) => { const w = z.w; lose(w, p, x); const it = add(w, x.k, { paid, say, whose }); it.had = [p.id, z.me.id]; return it; };
const canHave = (z: Z, t: number) => { const f = find(z.w, t); return f && !SORTS[THING[f[1].k].sort].self && !['drink', 'beast'].includes(THING[f[1].k].sort) ? f : undefined; };
acts('op', {
  say: {
    label: (z, t) => { const f = find(z.w, t); return f ? `Tell ${him(f[0])} that it suits ${him(f[0])}` : ''; }, hint: 'It costs nothing. Everybody who spends money wants to be told.', tip: 'They think a little better of you. It works once in half a year for each person.',
    can: (z, t) => { const f = find(z.w, t); return !f || !outside(f[1]) ? '' : !free(z.w, f[0]) ? `You can't get to ${him(f[0])}.` : z.w.day - (ownOf(z.w).had[`said:${f[0].id}`] ?? -999) < 180 ? `You've told ${him(f[0])} already, and ${he(f[0])}'s still pleased.` : undefined; },
    run: (z, t) => { const [p, x] = find(z.w, t)!, n = THING[x.k].n; ownOf(z.w).had[`said:${p.id}`] = z.w.day; remember(z.w, p.id, z.me.id, { kind: 'bond', act: 'v2_o_praised', w: has(p, 'proud') ? 7 : 4, what: n }); return anew(z.c, 'own:praised', [`"This?" said ${nm(p)}, and told you what it cost, and where, and what ${he(p)} had said to the man.`, `${nm(p)} said that it was nothing. ${He(p)} has gone past the same shop window twice since, slowly.`, `"You think so?" said ${nm(p)}. ${He(p)} stood up straighter for the rest of the day.`]); },
  },
  offer: {
    label: 'Offer to buy it', hours: 1, price: (z, t) => { const f = canHave(z, t); return f ? asks(z.w, f[0], f[1]) : 0; }, tip: 'It goes by what they think of you, whether they need the money, and how they came by it. Something that was left to them costs more, and they may not part with it at all. If they won\'t sell, you keep your money, and you can ask again in a year.',
    hint: (z, t) => { const f = find(z.w, t); return !f ? '' : dear(f[1]) ? `${He(f[0])} didn't buy it, so ${he(f[0])}'ll want more for it.` : 'More than it cost, and it would be yours today.'; }, odds: (z, t) => { const f = canHave(z, t); return f ? sells(z, f[0], f[1]) : 0; },
    can: (z, t) => { const f = canHave(z, t); return !f ? '' : !free(z.w, f[0]) ? `You can't get to ${him(f[0])}.` : z.w.day - (ownOf(z.w).had[`offer:${t}`] ?? -999) < 365 ? `${He(f[0])} has said no. Try next year.` : undefined; },
    run: (z, t) => {
      const { w } = z, [p, x] = find(w, t)!, n = asks(w, p, x), name = THING[x.k].n; if (!z.rng.chance(sells(z, p, x))) { ownOf(w).had[`offer:${t}`] = w.day; pay(w, n, `the ${name}, not for sale`); return dear(x) ? `"It was given to me," said ${nm(p)}. ${He(p)} put ${his(p)} hand over it. You put your money away.` : `"I like it," said ${nm(p)}. ${He(p)} looked at the money for some time first.`; }
      p.wealth += n; over(z, x, p, n, `You bought it from ${nm(p)}, for ${$(n)}.`); return anew(z.c, 'own:sold', [`${nm(p)} counted it, and handed over the ${name}, and looked smaller at once.`, `"Take it," said ${nm(p)}. "I only bought it because I was in the shop."`, `${nm(p)} asked if ${he(p)} could have it until the weekend. Then ${he(p)} looked at the money again, and ${he(p)} didn't need the weekend.`]);
    },
  },
  lift: {
    label: (z, t) => { const f = canHave(z, t); return !f ? '' : THING[f[1].k].sort === 'car' ? 'Drive it away one night' : `Have it off ${him(f[0])}, quietly`; }, hard: true, hours: 3, tip: 'It goes by your cunning against theirs. It would be a stolen thing, and if they ever see you with it, they\'ll know it. If you\'re caught at it, they won\'t forget, and neither will the police.',
    hint: (z, t) => { const f = find(z.w, t); return f ? `It'd cost you nothing, as long as ${he(f[0])} never sees it again.` : ''; }, odds: (z, t) => { const f = canHave(z, t); return f ? lifts(z, f[0], f[1]) : 0; },
    can: (z, t) => { const f = canHave(z, t); return !f || THING[f[1].k].sort === 'place' ? '' : family(z.w).some((q) => q.id === f[0].id) ? '' : z.w.day - (ownOf(z.w).had[`lift:${f[0].id}`] ?? -999) < 120 ? `${He(f[0])}'s sleeping with one eye open.` : undefined; },
    run: (z, t) => {
      const { w } = z, [p, x] = find(w, t)!, name = THING[x.k].n, car = THING[x.k].sort === 'car'; ownOf(w).had[`lift:${p.id}`] = w.day;
      if (!z.rng.chance(lifts(z, p, x))) { addHeat(z.me, 9); remember(w, p.id, z.me.id, { kind: 'slight', act: 'v2_o_caught', w: 20, what: name }); return car ? `It wouldn't start. ${nm(p)} came down in ${his(p)} socks, and stood in the road, and watched you try it again. ${He(p)} has told everybody what you said.` : `The lamp went on. ${nm(p)} was sitting up in bed with the ${name} on. "Good evening," ${he(p)} said. You left by the door, like a guest.`; }
      addHeat(z.me, 2); const it = over(z, x, p, 0, `You took it from ${nm(p)}, one night.`, p.id); use(w, it, false);
      return car ? `It started the first time. You were across the bridge before the curtain moved. ${nm(p)} has been walking round the neighbourhood since, looking up every alley.` : anew(z.c, 'own:lifted', [`It was on the back of a chair. ${nm(p)} was asleep in the next room, and ${he(p)} talks in ${his(p)} sleep, mostly about you.`, `It took four minutes, and you were eating an apple for one of them. ${nm(p)} has accused three people since, and you were sorry for all of them.`, `The window wasn't locked. ${nm(p)} thinks that ${he(p)} left it on the tram, and has written to the company.`]);
    },
  },
});

// ---------------------------------------------------------------- the page

const HOW = (w: World, p: Person, x: Theirs) => { const q = x.from === undefined ? undefined : w.people[x.from], y = fmtMonth(x.day), you = q?.id === me(w).id; return x.how === 'bought' ? `Bought in ${y}, for ${$(x.paid)}` : x.how === 'gift' ? `From ${you ? 'you' : q ? nm(q) : 'somebody'}, in ${y}` : x.how === 'left' ? `${q ? nm(q) : 'Somebody'} left it to ${him(p)}, in ${y}` : `${He(p)}'s had it for years`; };
const rows = (z: Z, p: Person) => seenOn(z.w, p).map((x) => { const t = THING[x.k]; return { id: x.id, k: x.k, sort: t.sort, n: cap(t.n), line: t.line, show: t.show, how: HOW(z.w, p, x), sex: t.sex, acts: offers(z, x.id, 'op.say', 'op.offer', 'op.lift') }; }).sort((a, b) => b.show - a.show);
/** One person's, on his own file. */
export function theirsView(z: Z, arg?: unknown) { const p = P(z.w, Number(arg)), o = z.w.v2?.own; if (!p || !o || p.id === z.me.id || p.died !== undefined) return { id: 0, things: [] as ReturnType<typeof rows>, shut: false }; return { id: p.id, things: rows(z, p), shut: !visits(z.w, p) }; }
export type TheirsView = ReturnType<typeof theirsView>;
/** What's been bought lately, and the best dressed of the people he knows. */
export function townView(z: Z) {
  const { w } = z, o = ownOf(w), mine = about(w), up = w.player.charId;
  const folk = [...mine].map((id) => P(w, id)).filter((p): p is Person => free(w, p)).map((p) => ({ p, things: seenOn(w, p) })).filter((x) => x.things.length).map((x) => ({ ...x, n: x.things.reduce((s, y) => s + THING[y.k].show, 0) })).sort((a, b) => b.n - a.n).slice(0, 12);
  return {
    news: (o.town ?? []).filter((x) => w.people[x.who] && x.who !== up && THING[x.k]).slice(0, 10).map((x) => { const t = THING[x.k], q = x.to !== undefined ? w.people[x.to] : undefined; return { id: x.id, who: x.who, k: x.k, sort: t.sort, n: t.n, price: x.price, d: fmtMonth(x.d), shop: DEALER[x.shop].label.toLowerCase(), to: q && q.id !== up ? nm(q) : undefined, like: !!x.like, gone: !!x.gone }; }),
    folk: folk.map(({ p, n }) => ({ id: p.id, n, shows: Math.round(showOf(w, p)), things: rows(z, p) })),
  };
}
