// Ways to cool the heat. A man who is watched cannot trade, scheme or sleep, so there is always a price at which the
// watching can be eased: a word to a guard, a quiet week, a priest, a lawyer, a hole in the wall for what he keeps.
import { price } from '../../stories/kit';
import { registerMove, sectionDef, type Mv } from '../kit';
import { recent } from '../juice';
import { meOf, staffAt } from '../state';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const my = (m: Mv) => meOf(m.me.inside!);
const watched = (m: Mv) => my(m).scrut >= 8 || m.ps.sec![m.sec].scrut >= 40 || (my(m).record ?? 0) > 0;

registerMove({
  key: 'quiet_word', group: 'guards', hours: 1, art: 'telephone',
  offers: (m) => staffAt(m.ps, m.sec).filter((g) => !g.owner).map((g) => {
    const p = price(m.w, Math.round(g.price * 0.5));
    return { target: g.id, label: `A quiet word with ${g.name}`, hint: `$${p}, once. He looks the other way for a few weeks, and the heat on you and on this place drops. It is not the same as owning him.`, hard: g.trait === 'straight' || g.trait === 'oldhand', enabled: m.me.wealth >= p, reason: `You do not have $${p}.` };
  }),
  odds: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return g.trait === 'bent' ? 0.92 : g.trait === 'lazy' ? 0.85 : g.trait === 'sadistic' ? 0.6 : g.trait === 'green' ? 0.6 : 0.15; },
  win: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return [{
    w: 1, text: `${g.name} found he had somewhere to be. For three weeks the ${sectionDef(m.sec) ? 'door' : 'place'} he walks has been very easy to forget.`,
    fx: [{ k: 'cash', d: -price(m.w, Math.round(g.price * 0.5)) }, { k: 'scrut', d: -22 }, { k: 'scrutHere', d: -14 }],
  }]; },
  lose: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return [{ w: 1, text: `${g.name} gave the money back without a word. The way he did it was a kind of answer.`, fx: [{ k: 'scrut', d: 10 }, { k: 'do', run: () => { g.grudge = Math.min(100, g.grudge + 10); } }] }]; },
});

registerMove({
  key: 'lie_low', group: 'self', hours: 2, art: 'bars',
  offers: (m) => (m.sec === 'hole' ? [] : [{ label: 'Lie low', hint: 'Work your shift, speak to nobody, eat early. Heat on you falls, and less each time you try it in the same month.', enabled: watched(m), reason: 'Nobody is looking at you. There is nothing to lie low from.' }]),
  win: (m) => [{
    w: 1, text: 'A week of being nobody. You ate with your head down, went to bed at lock-up and said good morning to the guard like a man who had never thought about anything else.',
    fx: [{ k: 'do', run: (x) => {
      const f = 1 / (1 + recent(x.w, x.me, 'lie_low') * 0.8);
      my(x).scrut = Math.max(0, my(x).scrut - 12 * f); x.ps.sec![x.sec].scrut = Math.max(0, x.ps.sec![x.sec].scrut - 4 * f);
      my(x).fear = Math.max(0, my(x).fear - 1);
      my(x).log.lie_low = { n: recent(x.w, x.me, 'lie_low') + 1, d: x.w.day };
    } }],
  }],
});

registerMove({
  key: 'pray', group: 'self', hours: 1, art: 'bars', where: ['chapel'],
  offers: () => [{ label: 'Sit in the chapel', hint: 'Whether you believe is nobody\'s business. The guards leave a man alone in here, and a priest has been known to write a letter.' }],
  win: () => [{
    w: 1, text: 'You sat at the back through the whole service and stood when the others stood. The priest nodded at you on the way out, as he does to anyone who stays to the end.',
    fx: [{ k: 'scrut', d: -9 }, { k: 'tension', d: -1 }, { k: 'do', run: (x) => { if (x.c.rng.chance(0.2) && (my(x).record ?? 0) > 0) { my(x).record = (my(x).record ?? 1) - 1; } } }],
  }],
});

registerMove({
  key: 'clean_record', group: 'self', hours: 2, art: 'court', where: ['library', 'visiting'],
  offers: (m) => {
    const p = price(m.w, 80);
    return [{ label: 'Have a lawyer lose a report', hint: `$${p}. A letter goes to the board, a clerk finds a form incomplete, and a mark on your record is misfiled.`, enabled: (my(m).record ?? 0) > 0 && m.me.wealth >= p, reason: (my(m).record ?? 0) > 0 ? `You do not have $${p}.` : 'Your record is clean.' }];
  },
  odds: () => 0.72,
  win: (m) => [{ w: 1, text: 'It took three weeks and a stranger in a good coat. When the board next looks, one of the pages will not be there.', fx: [{ k: 'cash', d: -price(m.w, 80) }, { k: 'scrut', d: -8 }, { k: 'do', run: (x) => { my(x).record = Math.max(0, (my(x).record ?? 1) - 1); } }] }],
  lose: (m) => [{ w: 1, text: 'The clerk took the money and lost nothing. Your lawyer sends his regrets and his bill.', fx: [{ k: 'cash', d: -price(m.w, 30) }] }],
});

registerMove({
  key: 'dump_stash', group: 'self', hours: 1, art: 'alley', where: ['laundry', 'showers', 'yard', 'shop', 'block'],
  offers: (m) => ((my(m).stash.blades ?? 0) > 0 ? [{ label: 'Get rid of what you are keeping', hint: 'Down a drain, into the laundry. Safe from a shakedown, and you will have to buy another.' }] : []),
  win: () => [{ w: 1, text: 'It went down a drain that has swallowed worse. You will sleep better, and sleep with nothing under your hand.', fx: [{ k: 'scrut', d: -5 }, { k: 'do', run: (x) => { my(x).stash.blades = 0; } }] }],
});

void clamp;
