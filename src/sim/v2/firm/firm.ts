// The long run. This only says when: each of the three things in it is on its own, and knows nothing about the other two.
import { director } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { somebody } from '../../somebody';
import { acts, boss, free, leads, me, mine, offers, orgOf, P, raise, yearOf, type Ctx, type Part, type World, type Z } from '../kit';
import { standing } from '../honest/state';
import { anyOf } from '../lives/kit';
import { ownLife } from '../lives/lives';
import { ownPractice } from '../practice/state';
import { LAWS, WANTS } from './data/laws';
import { FIRM_LETTERS } from './letters';
import { firm, mark, since } from './state';
import { STRAIGHT_CALLS, straightMonth, straightView } from './straight';
import { lastWord, totalMonth, totalView } from './total';
import { lawMonth, lawful, openVote, pressVote, sponsor, voteAlone, voteView } from './vote';

export const voting = (w: World): boolean => !!w.v2?.firm?.vote;
/** Would nine councillors open the door to him? */
export const heard = (w: World): boolean => { const o = mine(w), p = me(w); return !!p && ((leads(w, o) && orgOf(w, o!).tier <= 3) || p.rank === 'underboss' || p.rank === 'consigliere' || standing(w) > 45 || (ownLife(w)?.of(w)?.name ?? 0) > 34 || !!ownPractice(w)); };
const open = (w: World) => Object.entries(LAWS).filter(([k, d]) => { const y = yearOf(w.day); return (!d.years || (y >= d.years[0] && y <= d.years[1])) && !lawful(w, k) && w.day - (firm(w).had[`law:${k}`] ?? -9999) > 730; });
const may = (z: Z) => (!heard(z.w) ? 'They wouldn\'t know who you were. Run something, or be known for something, and then ask.' : voting(z.w) ? '' : since(z.w, 'vote') < 300 ? 'They only sit down for something new about once a year.' : undefined);
acts('vt', {
  ask: { label: 'Have something put to the vote', hint: 'You choose what. There are nine of them, and you need five.', hours: 2, hard: true, tip: 'It\'s the night before. You\'ve got eight hours to go round and see them. Then they stand up one at a time and say yes or no, and you sit there and count. A law is for the whole city, and so for everybody who\'s in the same business as you.', can: may, subs: (z) => open(z.w).map(([key, d]) => ({ key, label: d.label, hint: d.does })), run: (z, _t, a) => { openVote(z.c, a); return ''; } },
  down: { label: 'Have a law taken down', hint: 'Whoever got it passed won\'t like it.', hours: 2, hard: true, can: (z) => (firm(z.w).laws.length ? may(z) : ''), subs: (z) => firm(z.w).laws.map((l) => ({ key: l.key, label: LAWS[l.key].label, hint: LAWS[l.key].does })), run: (z, _t, a) => { openVote(z.c, a, { down: true }); return ''; } },
});
function month(c: Ctx) {
  const { w } = c, f = firm(w), p = me(w); if (!p) return; const before = f.total.heads[f.total.heads.length - 1]; totalMonth(c); lawMonth(c); straightMonth(c); f.promises = f.promises.filter((x) => P(w, x.id)?.died === undefined);
  if (before !== p.id && P(w, before)?.died !== undefined && !f.had[`book:${before}`] && director.room(w) && free(w, p)) { f.had[`book:${before}`] = w.day; f.total.ends.push({ id: before, d: w.day, line: lastWord(w, before) }); raise(c, 'v2_z_book', { dead: before } as never); }
}
/** Who comes about a law: somebody that he owes for a vote, somebody that it has happened to, and somebody who wants one of their own. */
export const FIRM_CALLS = new Caller('the nine, and what they pass', {
  offers: (c) => {
    const { w, rng } = c, p = me(w); if (!w.v2 || !free(w, p)) return []; const f = firm(w), out: Offer[] = [];
    if (since(w, 'owed') > 40) out.push(...anyOf(f.promises.filter((x) => !x.asked && w.day - x.d > 70 && P(w, x.id)?.died === undefined), (x) => ({ kind: 'v2_v_owed', with: { who: x.id }, weight: 4, matters: 0.9, taken: () => { x.asked = true; mark(w, 'owed'); } })));
    if (since(w, 'after') > 300 && rng.chance(0.165)) { const l = f.laws.find((x) => !x.told && x.by === p.id && w.day - x.since > 500), q = l && somebody(c, { age: [24, 70] }); if (q) out.push({ kind: 'v2_v_after', with: { who: q.id, key: l.key }, matters: 0.7, taken: () => { l.told = true; mark(w, 'after'); } }); }
    if (heard(w) && since(w, 'rival') > 1500 && since(w, 'vote') > 200 && f.total.since < w.day - 700 && rng.chance(0.055)) { const o = sponsor(c); if (o) out.push(...anyOf(open(w).filter(([, d]) => d.rackets && Object.values(d.rackets).some((n) => n > 0)), ([key]) => ({ kind: 'v2_v_rival', with: { who: boss(w, o)!.id, key }, matters: 0.7, taken: () => mark(w, 'rival') }))); }
    return out;
  },
});
export function firmView(z: Z) {
  const { w } = z, f = firm(w); return {
    laws: f.laws.map((l) => ({ key: l.key, label: LAWS[l.key].label, does: LAWS[l.key].does, year: yearOf(l.since), soft: !!l.soft, by: l.by >= 0 ? { id: l.by } : undefined })), heard: heard(w), acts: offers(z, 0, 'vt.ask', 'vt.down'), promises: f.promises.map((p) => ({ id: p.id, label: WANTS[p.want].label })), off: f.nine.filter((n) => n.off).map((n) => ({ id: n.id })),
    straight: straightView(z), total: totalView(w), log: [...f.log].reverse().slice(0, 12), inRoom: [...f.promises.map((p) => p.id), ...totalView(w).inRoom],
  };
}
export const theFirm: Part = {
  key: 'firm', wire: () => { for (const x of FIRM_LETTERS) director.add(x); director.hire(FIRM_CALLS, STRAIGHT_CALLS); }, month, holding: voting, day: (c) => { if (voting(c.w) && (c.w.player.auto || !free(c.w, me(c.w)))) voteAlone(c); },
  pages: { firm: (z) => firmView(z), firmnow: (z) => voteView(z.w) }, commands: { firm: (c, arg) => pressVote(c, arg) },
  keep: (w) => { const f = w.v2?.firm; return f ? [...f.nine.map((n) => n.id), ...f.promises.map((p) => p.id), ...f.laws.map((l) => l.by), ...f.total.heads, ...(f.straight?.placed.map((x) => x.id) ?? [])].filter((x) => x >= 0) : []; },
};
