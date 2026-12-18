// The visiting room is the one door to the city. What goes out through it can be heard, and what comes in changes the
// block. Orders to the outfit, a parcel of cash, a peace asked for or a war kept going: each is paid for inside.
import { sitDown, warsOf } from '../../ops';
import { first } from '../../text';
import { registerMove, type Mv } from '../kit';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const outfitOf = (m: Mv) => (m.me.outfitId !== null ? m.w.outfits[m.me.outfitId] : undefined);
const wars = (m: Mv) => (m.me.outfitId !== null ? warsOf(m.w, m.me.outfitId) : []);
/** The listeners: scrutiny in the room itself, and how tight the block is. */
const heard = (m: Mv) => Math.min(0.5, (m.ps.sec!.visiting.scrut / 100) * 0.4 + (m.ps.tension / 100) * 0.1);

registerMove({
  key: 'orders', group: 'self', hours: 2, art: 'telephone', where: ['visiting'], home: () => 'visiting',
  offers: (m) => {
    const o = outfitOf(m);
    if (!o || m.sec !== 'visiting') return [];
    const out = [];
    if (o.cash >= 300) out.push({ label: 'Have a parcel sent in', target: 0, hint: `The outfit holds $${Math.round(o.cash)}. A parcel comes in as cartons and cash, and costs the outfit.` });
    if (wars(m).length) out.push({ label: 'Ask for a sit-down', target: 1, hint: 'Tell them to make peace. Men inside who lost brothers will hear of it, and not forgive it.' });
    if (wars(m).length) out.push({ label: 'Tell them to press the war', target: 2, hint: 'The block will feel it by Friday. So will you.', hard: true });
    return out;
  },
  odds: (m) => clamp(0.9 - heard(m)),
  win: (m, t) => {
    const o = outfitOf(m)!;
    const war = wars(m)[0];
    const boss = o.boss !== undefined ? m.w.people[o.boss] : undefined;
    if (t === 0 || !war) return [{ w: 1, text: 'A parcel came in with the Sunday visit: cartons, a roll of notes in a book of hymns, a pair of clean shoes. Your name moved up a tier of the block.', fx: [{ k: 'cash', d: 250 }, { k: 'inf', d: 6 }, { k: 'do', run: (x) => { const f = x.w.outfits[x.me.outfitId!]; f.cash = Math.max(0, f.cash - 300); } }] }];
    if (t === 1) return [
      { w: 1, text: `You said it plainly across the glass: end it. ${first(boss ?? m.me)} will find someone to carry the offer.`, fx: [{ k: 'tension', d: -3 }, { k: 'do', run: (x) => { sitDown(x.c, war, 'asked from inside'); } }] },
    ];
    return [
      { w: 1, text: 'You sent it out through your wife\'s hands: keep going. Men on the block who share a name with the other side looked at you differently that evening.', fx: [{ k: 'tension', d: 6 }, { k: 'fear', d: 4 }, { k: 'juice', act: 'press_war', base: 5 }, { k: 'scrut', d: 4 }] },
    ];
  },
  lose: () => [{ w: 1, text: 'You said what you meant to say. The new guard by the window wrote something down afterwards.', fx: [{ k: 'scrut', d: 7 }, { k: 'do', run: (x) => {
    const inv = (x.w.cases ?? []).find((y) => y.outfit === x.me.outfitId && y.phase !== 'closed');
    if (inv) inv.evidence.push({ kind: 'wiretap', against: x.me.id, w: x.c.rng.int(3, 7), day: x.w.day, what: 'orders given in the visiting room' });
  } }] }],
});
