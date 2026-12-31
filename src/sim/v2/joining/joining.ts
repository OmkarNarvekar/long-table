// Going in with somebody bigger, on terms: who can be asked, what can be pressed at the table, and the table as he sees it.
import { bumpGen } from '../../world';
import { acts, boss, free, hands, leads, me, members, offers, oddsWord, orgOf, orgs, P, v2, type Ctx, type Outfit, type Part, type World, type Z } from '../kit';
import { patronOf } from '../affiliates';
import { TIERS } from '../data/tiers';
import { ARGS, SOFT } from './data/lines';
import { argue, argument, joiningOf, put, shut, sides, sitDown, stop, take, words } from './talk';
import type { ArgKey, Place, Terms } from './types';
import { asks, brings, chance, costs, fit, limits, speaker } from './worth';

export const joining1 = (w: World) => !!joiningOf(w);
/** Whose door he can knock on: whoever is bigger than he is, the one he pays first, and then whoever is near. */
export function doors(z: Z): Outfit[] {
  const { w, o } = z; if (!o || !leads(w, o)) return [];
  const org = orgOf(w, o), pat = patronOf(w, o), near = (g: Outfit) => Number(g.id === pat?.id) * 4 + Number(g.turf.includes(org.hood)) * 2 + Number(orgOf(w, g).tier === 1);
  return orgs(w, 1, 2).filter((g) => g.id !== o.id && orgOf(w, g).tier < org.tier && !hands(w, g) && !!speaker(w, g)).sort((a, b) => near(b) - near(a) || orgOf(w, b).presence - orgOf(w, a).presence).slice(0, 7);
}
const ARG_KEYS = Object.keys(ARGS) as ArgKey[];
const at = (z: Z) => { const s = sides(z.w); return s?.j.stage === 'talking' ? s : undefined; };
acts('jn', {
  ask: {
    label: 'Ask to sit down', hint: 'You\'d say what you want for bringing everybody in, and they\'d say what you\'re worth.', hours: 2, tip: 'Your gang would end, and you\'d all be theirs. Your place, your men, your places and the cut are talked over first. Nothing is agreed until somebody shakes hands.',
    can: (z, t) => { const g = z.w.outfits[t]; if (!g || joiningOf(z.w) || !doors(z).includes(g)) return ''; const sore = g.grudges?.[z.o!.id] ?? 0; return (z.v.tried?.[t] ?? 0) > z.w.day ? 'They won\'t sit down again so soon.' : sore > 45 ? 'They\'d sooner bury you.' : z.w.wars.some((x) => !x.ended && [x.a, x.b].includes(t) && [x.a, x.b].includes(z.o!.id)) ? 'You\'re at war with them.' : undefined; },
    run: (z, t) => { sitDown(z.c, z.w.outfits[t], 'asked'); return ''; },
  },
  say: { label: (z, t) => { const k = ARG_KEYS[t], s = at(z), f = argument(z.w, k)?.f; return s ? words(ARGS[k].label, s.who, s.to, f) : ''; }, hint: (_z, t) => ARGS[ARG_KEYS[t]].hint, anywhere: true, can: (z, t) => { const k = ARG_KEYS[t], a = k && argument(z.w, k); return a ? a.off : ''; } , run: (z, t) => { argue(z.c, ARG_KEYS[t]); return ''; } },
  take: { label: 'Take what they\'re offering', hint: 'It\'s done when you shake on it.', anywhere: true, can: (z) => (at(z)?.j.his ? undefined : ''), run: (z) => { take(z.c); return ''; } },
  leave: { label: 'Get up and leave', hint: 'Nobody is offended. They won\'t sit down again for a few months.', anywhere: true, can: (z) => (joiningOf(z.w)?.stage === 'talking' ? undefined : ''), run: (z) => { stop(z.c); return ''; } },
  done: { label: 'Go home', hint: '', anywhere: true, can: (z) => { const j = joiningOf(z.w); return j && j.stage !== 'talking' ? undefined : ''; }, run: (z) => { shut(z.w); return ''; } },
});

const MOOD = (n: number) => (n > 70 ? 'In no hurry' : n > 45 ? 'Listening' : n > 22 ? 'Looking at the clock' : 'About to stand up');
export const joinView = (z: Z) => { const { w } = z; return doors(z).map((g) => ({ gang: g.id, name: g.name, boss: boss(w, g)?.id, size: TIERS[orgOf(w, g).tier].label, men: members(w, g).length, yours: patronOf(w, z.o)?.id === g.id, acts: offers(z, g.id, 'jn.ask') })).filter((x) => x.acts.length && x.boss !== undefined); };
/** The table. `arg` is what he is thinking of asking for: the page tries it out here before he says it. */
export function tableView(z: Z, arg?: unknown) {
  const { w } = z, j = joiningOf(w); if (!j) return null;
  const to = w.outfits[j.to], base = { stage: j.stage, to: to.name, toId: to.id, me: { id: z.me.id }, them: { id: j.who }, log: j.log, deal: j.deal, lunch: j.via === 'lunch' }, s = at(z);
  if (!s) return { ...base, talk: undefined };
  const { o, who } = s, first: Partial<Terms> = j.his ?? j.last ?? { place: 'soldier', crew: true, box: 100, keep: Math.min(1, limits(w, o, to, 'soldier').keep), years: 2 }, t = fit(w, o, to, (arg as Partial<Terms> | undefined) ?? first), L = limits(w, o, to, t.place), seen = j.knows ? j.soft : undefined;
  const rows = brings(w, o, to, who), known = rows.reduce((n, r) => n + r.n, 0) + j.said, each = costs(w, o, to, seen, t), cost = asks(w, o, to, seen, t), p = chance(known, cost);
  return {
    ...base,
    talk: {
      mood: j.mood, moodWord: MOOD(j.mood), round: j.round, rows: [...rows, ...(j.said ? [{ k: 'What you\'ve said', n: j.said, why: 'Things you told them that they believed.' }] : [])], known, cost: Math.round(cost), p, word: j.last && same(j.last, t) && j.round ? 'They\'ve said no to that' : oddsWord(p),
      each: Object.fromEntries(Object.entries(each).map(([k, n]) => [k, Math.round(n)])) as Record<keyof Terms, number>,
      t, limits: { ...L, people: members(w, o).length - 1 }, soft: j.knows ? { key: j.soft, word: words(SOFT[j.soft].word, who, to) } : undefined,
      his: j.his && { t: j.his, lines: said(j.his, L.keep, members(w, o).length - 1, L.sworn) },
      say: ARG_KEYS.map((k, i) => ({ i, a: argument(w, k), k })).filter((x) => x.a).map(({ i, a, k }) => ({ ...offers(z, i, 'jn.say')[0], tip: ARGS[k].tip, odds: a!.p !== undefined && !a!.off ? oddsWord(a!.p) : undefined })), acts: offers(z, 0, 'jn.take', 'jn.leave'),
    },
  };
}
const same = (a: Terms, b: Terms) => (Object.keys(a) as (keyof Terms)[]).every((k) => a[k] === b[k]);
export const PLACE: Record<Place, string> = { associate: 'An associate', soldier: 'A made man', capo: 'A capo, with your own crew' };
const said = (t: Terms, places: number, men: number, sworn: boolean) => [
  t.place === 'soldier' && sworn ? 'A made man, as you are now' : PLACE[t.place], t.made ? `${t.made} of your men made` : 'Nobody else made', ...(places ? [t.keep >= places ? (places === 1 ? 'You keep your place' : 'You keep your places') : t.keep ? `You keep ${t.keep} of ${places} places` : 'They run your places'] : []),
  ...(men && t.place !== 'capo' ? [t.crew ? 'Your men stay with you' : 'Your men are shared out'] : []), ...(t.place === 'capo' ? [`${t.cut}% goes up`] : []), t.box === 100 ? 'They get the box' : t.box ? 'They get half the box' : 'You keep the box', t.years ? `${t.years} ${t.years === 1 ? 'year' : 'years'} before a vote` : 'A vote from the first day',
];

type Press = { do: 'put'; t: Partial<Terms> };
export const joining: Part = {
  key: 'joining', holding: joining1, pages: { joining: tableView }, commands: { joining: (c: Ctx, a) => { const x = a as Press; if (x?.do === 'put') put(c, x.t ?? {}); bumpGen(c.w); return ''; } },
  day: (c) => { const { w } = c, j = joiningOf(w); if (!j) return; if (w.player.auto || !free(w, me(w)) || (j.stage === 'talking' && !sides(w))) { stop(c); shut(w); } },
  begin: (c) => { delete v2(c.w).joining; return false; },
  keep: (w) => { const j = joiningOf(w); return j && P(w, j.who) ? [j.who] : []; },
};
