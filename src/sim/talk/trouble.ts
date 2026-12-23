// What is really wrong in his life (troubles.ts), brought to the table: he puts it to the player himself, or the player,
// having heard, offers. Whatever is done is done by `helpWith`, so the money, the odds and the debt are the same as on his page.
import type { Person, Talk, TalkMove, Trouble, World } from '../types';
import { feel, has, isInside, remember, type Ctx } from '../world';
import { He, he, him, his } from '../text';
import { hasHeard, helpWith, openTroubleOf, troubleAsk, troubleLine, troubleTopic, waysToHelp } from '../troubles';
import { got, hear, registerMatters, registerTopics, room, shift } from './kit';
import { line } from './voice';

const byId = (w: World, id: number | undefined): Trouble | undefined => (w.troubles ?? []).find((t) => t.id === id && !t.end);
/** His own trouble, if the player is not the cause of it. */
const troubleOf = (w: World, me: Person, x: Person): Trouble | undefined => {
  const t = openTroubleOf(w, x);
  return t && t.about !== me.id && t.other !== me.id ? t : undefined;
};
const cash = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** The ways to mend it, as moves. At most four, the ones that can really be done first. */
function moves(w: World, me: Person, t: Trouble): TalkMove[] {
  const ways = waysToHelp(w, me, t).sort((a, b) => Number(!!a.block) - Number(!!b.block)).slice(0, 4);
  return ways.map((y) => {
    const parts = [y.cost ? `${cash(y.cost)}.` : '', y.hint, y.odds === undefined ? '' : `About ${Math.round(y.odds * 100)} in 100.`];
    const mv: TalkMove = { key: y.key, label: y.label, hint: parts.filter(Boolean).join(' ') };
    if (y.block) { mv.req = `Not now: ${y.block}.`; mv.off = true; }
    return mv;
  });
}

function help(c: Ctx, me: Person, x: Person, t: Talk, q: Trouble, key: string) {
  const topic = troubleTopic(c.w, q);
  const r = helpWith(c, me, q, key);
  if (r.text) room(t, r.text);
  if (r.good) {
    hear(t, line(c, x, 'glad'));
    shift(t, -18, -14, 20);
    got(t, `${He(x)} owes you for ${topic}.`);
    return;
  }
  hear(t, line(c, x, 'no_good'));
  shift(t, -4, 0, 4);
  got(t, r.over ? 'You tried, and it did not come off.' : 'It has not worked yet.');
}

registerMatters([{
  k: 'trouble',
  weight: (w, me, x, t) => {
    const q = troubleOf(w, me, x);
    if (!q || isInside(w, me) || t.guard >= (has(x, 'proud') ? 44 : 70)) return 0;
    if (!moves(w, me, q).some((y) => !y.off)) return 0;
    return 3.1 + Math.max(0, 30 - (q.due - w.day)) / 20;
  },
  open: (c, me, x, t) => {
    const q = troubleOf(c.w, me, x);
    if (!q) return;
    q.heard = true;
    hear(t, `${line(c, x, 'm_trouble')} ${troubleAsk(c.w, q)}`.trim());
    return { ref: q.id };
  },
  answers: (w, me, x, _t, m) => {
    const q = byId(w, m.ref), close = feel(w, x.id, me.id).affection > 20;
    return [
      ...(q ? moves(w, me, q) : []),
      { key: 'think', label: 'Say you will think about it' },
      { key: 'no', label: 'Say it is not your affair', hint: close ? `${He(x)} did not come to a stranger with it.` : undefined },
    ];
  },
  run: (c, me, x, t, m, key) => {
    const q = byId(c.w, m.ref);
    if (key === 'think' || !q) { hear(t, line(c, x, 'no_good')); shift(t, 2, 2, -2); return; }
    if (key === 'no') {
      hear(t, line(c, x, 'no_bad'));
      remember(c.w, x.id, me.id, { kind: 'slight', act: 'told_no', w: feel(c.w, x.id, me.id).affection > 20 ? 9 : 5 });
      shift(t, 12, 10, -10);
      return;
    }
    help(c, me, x, t, q, key);
  },
}]);

registerTopics([{
  key: 'trouble', tone: 'give',
  weight: (w, me, x, t) => {
    const q = troubleOf(w, me, x);
    if (!q || isInside(w, me) || t.raised.includes('trouble') || !hasHeard(w, q, me)) return 0;
    return moves(w, me, q).length ? 2.6 : 0;
  },
  label: (w, me, x) => { const q = troubleOf(w, me, x); return q ? `Say you have heard about ${troubleTopic(w, q)}` : 'Ask how things are at home'; },
  hint: (w, me, x) => { const q = troubleOf(w, me, x); return q ? troubleLine(w, q) : undefined; },
  subs: (w, me, x) => { const q = troubleOf(w, me, x); return q ? moves(w, me, q) : []; },
  said: (w, me, x) => { const q = troubleOf(w, me, x); return q ? `You say you have heard about ${troubleTopic(w, q)}. You let ${him(x)} finish ${his(x)} drink before you say the rest.` : 'You ask how things are at home.'; },
  run: (c, me, x, t, sub) => {
    const q = troubleOf(c.w, me, x);
    if (!q || !sub) return;
    if (has(x, 'proud')) { room(t, `${He(x)} looked at the wall while you talked, and then ${he(x)} looked at you.`); shift(t, 6, 6, 0); }
    help(c, me, x, t, q, sub);
  },
}]);
