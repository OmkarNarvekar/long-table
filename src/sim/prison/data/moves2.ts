// More moves: the guards, the weak, the blade, the threats. Each of them reads what the block is doing and costs
// something real: a purse, a name, a place in the hole.
import { beating, murder } from '../../acts';
import { remember, skill } from '../../world';
import { first, his, he, He, him } from '../../text';
import { YEAR } from '../../calendar';
import { registerMove, sectionName, sectionDef, type Mv } from '../kit';
import { catchOut, promise, tell } from '../danger';
import { earnJuice } from '../juice';
import { others, secName } from '../play';
import { buyable, carOf, hereIn, meOf, staffAt } from '../state';
import { price } from '../../stories/kit';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const my = (m: Mv) => meOf(m.me.inside!);
const weight = (m: Mv, x: { inside?: { juice: number } }) => ((m.me.inside!.juice - (x.inside?.juice ?? 0)) / 60);
const cost = (m: Mv, n: number) => price(m.w, n);

// ---------------------------------------------------------------- the weak

registerMove({
  key: 'lean', group: 'men', hours: 1, art: 'bars', where: ['yard', 'block', 'commissary', 'mess', 'laundry'],
  offers: (m) => {
    const mineKey = carOf(m.cars, m.me)?.key;
    return hereIn(m.w, m.ps, m.sec).filter((x) => x.id !== m.me.id && x.inside && x.sex === 'm' && x.inside.juice < m.me.inside!.juice - 10 && carOf(m.cars, x)?.key !== mineKey).slice(0, 2).map((x) => ({
      target: x.id, label: `Lean on ${x.first} ${x.last}`, hard: true,
      hint: `${x.first} has less weight than you and a carton or two to ${his(x)} name. The ones ${he(x)} runs with will hear how it went.`,
    }));
  },
  odds: (m, t) => clamp(0.55 + weight(m, m.w.people[t!]) * 0.3 + (skill(m.me, 'nerve') - 8) * 0.02),
  win: (m, t) => [{
    w: 1, text: `${first(m.w.people[t!])} looked at your hands, then at the men behind you, and found ${his(m.w.people[t!])} carton. Nobody said a word, and by lock-up the whole tier knew what a carton buys.`,
    fx: [{ k: 'cash', d: cost(m, 12) }, { k: 'fear', d: 4 }, { k: 'juice', act: `lean:${t}`, base: 4 }, { k: 'scrutHere', d: 3 }, { k: 'do', run: (x) => remember(x.w, t!, x.me.id, { kind: 'slight', act: 'leaned_on', w: 5 }) }],
  }],
  lose: (m, t) => [{
    w: 1, text: `${first(m.w.people[t!])} did not give way. ${He(m.w.people[t!])} said, loudly enough, that ${he(m.w.people[t!])} did not have what you were asking for, and the yard heard it.`,
    fx: [{ k: 'lose', juice: 4 }, { k: 'fear', d: -4 }, { k: 'do', run: (x) => { const by = x.w.people[t!]; if (by) promise(x.c, x.ps, by, x.me, 'beat', 'You tried a man who had friends.'); } }],
  }],
});

registerMove({
  key: 'shield', group: 'men', hours: 1, art: 'bars',
  offers: (m) => (m.ps.marks ?? []).filter((k) => !k.prot && m.w.people[k.id]?.inside).slice(0, 2).map((k) => {
    const x = m.w.people[k.id];
    const by = m.cars.find((c) => c.key === k.by);
    return { target: k.id, label: `Stand beside ${x.first} ${x.last}`, hard: true, hint: `${by?.name ?? 'Somebody'} means to make an example of him this month. Stand where he can be seen standing with you, and they will have to do it to you too.`, enabled: m.me.inside!.juice >= 15, reason: 'You do not have the weight to stand beside anyone yet.' };
  }),
  odds: (m, t) => {
    const k = (m.ps.marks ?? []).find((z) => z.id === t);
    const by = m.cars.find((c) => c.key === k?.by);
    const a = (carOf(m.cars, m.me)?.power ?? m.me.inside!.juice) + m.me.inside!.juice, b = by?.power ?? 40;
    return clamp(0.4 + (a - b) / (a + b) * 0.4 + my(m).fear / 400);
  },
  win: (m, t) => [{
    w: 1, text: `You walked the yard with ${first(m.w.people[t!])} at your shoulder, twice, slowly. Nobody touched ${him(m.w.people[t!])}. A man who had been told to do it looked at you, and put his hands back in ${his(m.w.people[t!])} pockets.`,
    fx: [{ k: 'juice', act: 'shield', base: 11 }, { k: 'fear', d: 3 }, { k: 'scrutHere', d: 2 }, { k: 'do', run: (x) => {
      const k = (x.ps.marks ?? []).find((z) => z.id === t); if (k) k.prot = true;
      remember(x.w, t!, x.me.id, { kind: 'bond', act: 'was_there', w: 22 });
    } }],
  }],
  lose: (m, t) => [{
    w: 1, text: `You stood beside ${first(m.w.people[t!])} and the yard saw that you were not enough. ${He(m.w.people[t!])} thanked you afterwards, in a voice that did not carry.`,
    fx: [{ k: 'lose', juice: 5 }, { k: 'fear', d: -3 }],
  }],
});

// ---------------------------------------------------------------- the guards

registerMove({
  key: 'bribe', group: 'guards', hours: 1, art: 'telephone',
  offers: (m) => staffAt(m.ps, m.sec).map((g) => ({
    target: g.id, label: g.owner ? `${g.name} is already paid` : `Put an envelope in ${g.name}'s hand`,
    hint: g.owner ? 'Somebody else got there first. He will notice if you try.' : `${g.trait === 'bent' ? 'He takes' : g.trait === 'lazy' ? 'He would rather not look' : g.trait === 'sadistic' ? 'He enjoys his work but he enjoys money more' : g.trait === 'green' ? 'He is new and frightened of everything' : 'He is the kind who writes it down'}. About $${cost(m, g.price)} to start, and the same every month.`,
    hard: !buyable(g), enabled: m.me.wealth >= cost(m, g.price) && !g.owner, reason: g.owner ? 'Already bought.' : `You do not have $${cost(m, g.price)}.`,
  })),
  odds: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return g.trait === 'bent' ? 0.88 : g.trait === 'lazy' ? 0.75 : g.trait === 'sadistic' ? 0.55 : g.trait === 'green' ? 0.5 : g.trait === 'oldhand' ? 0.12 : 0.08; },
  win: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return [{
    w: 1, text: `${g.name} took it without counting it, which is how you know a man has done this before. From now on the ${secName(m)} has a door that is open at the right hours.`,
    fx: [{ k: 'cash', d: -cost(m, g.price) }, { k: 'scrutHere', d: -8 }, { k: 'scrut', d: -4 }, { k: 'do', run: (x) => { g.owner = carOf(x.cars, x.me)?.key ?? 'loners'; } }],
  }]; },
  lose: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return [{
    w: 1, text: `${g.name} looked at the envelope as if it were a dead mouse. He did not say a word. By evening you could tell he had said some to somebody.`,
    fx: [{ k: 'scrut', d: 18 }, { k: 'do', run: (x) => { g.grudge = Math.min(100, g.grudge + 25); const t2 = catchOut(x.c, x.ps, x.me, 0.55, 'It was an offer to a straight man.'); void t2; } }],
  }]; },
});

registerMove({
  key: 'cultivate', group: 'guards', hours: 1, art: 'bars',
  offers: (m) => staffAt(m.ps, m.sec).slice(0, 1).map((g) => ({
    target: g.id, label: `Be civil to ${g.name}`, hint: 'Ask after his boy, laugh at the right moment, never ask for anything. Guards are men and long memories.',
    enabled: g.grudge >= 0 || true,
  })),
  win: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return [{
    w: 1, text: `You and ${g.name} talked about nothing for ten minutes: his boy's team, the heat, a car that would not start. He did not look at the clock once. Nobody in here will ever call that a favour.`,
    fx: [{ k: 'scrut', d: -3 }, { k: 'do', run: (x) => { g.grudge = Math.max(0, g.grudge - 6); } }],
  }]; },
});

registerMove({
  key: 'inform', group: 'guards', hours: 1, art: 'bars',
  offers: (m) => {
    const g = staffAt(m.ps, m.sec)[0];
    if (!g) return [];
    const mineKey = carOf(m.cars, m.me)?.key;
    const foes = hereIn(m.w, m.ps, m.sec).filter((x) => x.inside && carOf(m.cars, x)?.key !== mineKey && x.sex === 'm').slice(0, 2);
    return foes.map((x) => ({ target: x.id, label: `Give ${x.first} ${x.last} to ${g.name}`, hard: true, hint: 'A word to the right guard puts him in the hole. If it is ever known who said it, you will not be one of ours any more.' }));
  },
  odds: (m) => 0.8,
  win: (m, t) => [{
    w: 1, text: `By morning ${first(m.w.people[t!])}'s cell was turned over and what was found in it did not belong to anyone who could afford to say so. ${He(m.w.people[t!])} is in the hole for a month.`,
    fx: [{ k: 'juice', act: `inform:${t}`, base: 3 }, { k: 'scrutHere', d: -3 }, { k: 'do', run: (x) => {
      const u = x.w.people[t!]; if (!u?.inside) return;
      meOf(u.inside).hole = x.w.day + x.c.rng.int(20, 40);
      if (x.c.rng.chance(0.3)) { x.me.inside!.juice = Math.max(0, x.me.inside!.juice - 10); my(x).fear = Math.max(0, my(x).fear - 8); tell(x.me, 'Somebody saw you with the guard. By supper half the block was calling you what you are called.'); }
    } }],
  }],
  lose: () => [{ w: 1, text: 'The guard listened to all of it, wrote nothing down, and told you to go back to your cell. Everyone saw you talking to him.', fx: [{ k: 'lose', juice: 4 }, { k: 'fear', d: -4 }] }],
});

// ---------------------------------------------------------------- the blade

registerMove({
  key: 'arm', group: 'self', hours: 1, art: 'alley', where: ['shop', 'yard', 'showers', 'laundry', 'block'],
  offers: (m) => {
    const p = cost(m, 10 * (m.ps.market?.blades ?? 1));
    const has = my(m).stash.blades ?? 0;
    return [{ label: has ? 'Keep a second blade' : 'Get a blade', hint: `A sharpened spoon, a toothbrush with a razor in it. $${p}. It makes you harder to hurt, and it is a charge if it is found.`, enabled: m.me.wealth >= p && has < 2, reason: has >= 2 ? 'Two is plenty.' : `You do not have $${p}.`, hard: true }];
  },
  win: (m) => [{ w: 1, text: 'It came wrapped in a sock, by way of a man who works in the shop and a favour he will mention. It lives somewhere only you know, and you sleep with one hand near it.', fx: [{ k: 'cash', d: -cost(m, 10 * (m.ps.market?.blades ?? 1)) }, { k: 'do', run: (x) => { my(x).stash.blades = (my(x).stash.blades ?? 0) + 1; } }] }],
});

registerMove({
  key: 'shank', group: 'men', hours: 1, art: 'alley', where: ['showers', 'block', 'yard'],
  offers: (m) => {
    const armed = (my(m).stash.blades ?? 0) > 0;
    const grudges = hereIn(m.w, m.ps, m.sec).filter((x) => x.inside && x.id !== m.me.id && x.sex === 'm' && (m.me.outfitId === null || x.outfitId !== m.me.outfitId));
    return grudges.sort((a, b) => b.inside!.juice - a.inside!.juice).slice(0, 2).map((x) => ({
      target: x.id, label: `Use the blade on ${x.first} ${x.last}`, hard: true, hint: 'It is quick and it is not forgotten. The guards will look for the man who did it, and so will his friends.',
      enabled: armed, reason: 'You would need something to do it with.',
    }));
  },
  odds: (m, t) => clamp(0.6 + (skill(m.me, 'nerve') - skill(m.w.people[t!], 'nerve')) * 0.03 - hereIn(m.w, m.ps, m.sec).length * 0.005),
  win: (m, t) => [
    { w: 5, text: `You came up beside ${first(m.w.people[t!])} where the steam was thickest. It was done in the time it takes to say it. ${He(m.w.people[t!])} was found sitting against the wall, holding ${his(m.w.people[t!])} side, saying ${he(m.w.people[t!])} had slipped.`, fx: [{ k: 'juice', act: `shank:${t}`, base: 10 }, { k: 'fear', d: 12 }, { k: 'tension', d: 6 }, { k: 'scrutHere', d: 20 }, { k: 'do', run: (x) => { const e = x.w.people[t!]; if (e) { beating(x.c, x.me, e, `in ${secName(x)}`); e.health = Math.max(6, e.health - x.c.rng.int(12, 26)); my(x).stash.blades = Math.max(0, (my(x).stash.blades ?? 1) - 1); catchOut(x.c, x.ps, x.me, 0.5, 'Somebody talked.', true); } } }] },
    { w: 1, text: `It went in deeper than you meant. ${first(m.w.people[t!])} sat down very slowly and did not get up. By the time the whistle blew you were back at your table, and your hands were steady, which frightened you more than anything.`, fx: [{ k: 'juice', act: `shank:${t}`, base: 12 }, { k: 'fear', d: 18 }, { k: 'tension', d: 10 }, { k: 'scrutHere', d: 30 }, { k: 'do', run: (x) => { const e = x.w.people[t!]; if (e) { x.w.metrics.prisonKillings++; murder(x.c, x.me, e, { place: `in ${secName(x)}` }); my(x).stash.blades = Math.max(0, (my(x).stash.blades ?? 1) - 1); catchOut(x.c, x.ps, x.me, 0.7, 'There was only one man it could have been.', true); } } }] },
  ],
  lose: (m, t) => [{
    w: 1, text: `${first(m.w.people[t!])} saw it coming, turned, and put you against the tiles. You got out of the showers on your own two feet, and left the blade behind you on the floor.`,
    fx: [{ k: 'hurt', who: 'me', n: 18 }, { k: 'lose', juice: 8 }, { k: 'fear', d: -6 }, { k: 'tension', d: 3 }, { k: 'do', run: (x) => { my(x).stash.blades = Math.max(0, (my(x).stash.blades ?? 1) - 1); const e = x.w.people[t!]; if (e) promise(x.c, x.ps, e, x.me, 'shank', 'You tried him and he is still here.'); } }],
  }],
});

// ---------------------------------------------------------------- answering a threat

registerMove({
  key: 'warn_off', group: 'men', hours: 1, art: 'bars',
  offers: (m) => (my(m).threats ?? []).map((t) => {
    const x = m.w.people[t.by];
    return { target: t.by, label: `Send word back to ${x?.first ?? 'him'}`, hint: 'Put it about through a man who talks that you know, and who you have and who is with you. It is not a fight. It makes one harder.' };
  }),
  odds: (m) => clamp(0.5 + my(m).fear / 250 + m.me.inside!.juice / 300 + Math.min(0.15, ((carOf(m.cars, m.me)?.men.length ?? 1) - 1) * 0.04)),
  win: (m, t) => [{ w: 1, text: `The word reached ${first(m.w.people[t!])} before supper. ${He(m.w.people[t!])} asked who else had heard it. Nobody can say if ${he(m.w.people[t!])} means to go on.`, fx: [{ k: 'do', run: (x) => { my(x).warnedOff = true; const th = my(x).threats?.find((z) => z.by === t); if (th && x.c.rng.chance(0.4)) { my(x).threats = my(x).threats!.filter((z) => z !== th); tell(x.me, `${first(x.w.people[t!])} thought it over and changed ${his(x.w.people[t!])} mind. For now.`); } } }, { k: 'fear', d: 3 }] }],
  lose: () => [{ w: 1, text: 'The message went out and came back changed. They are saying you are afraid.', fx: [{ k: 'fear', d: -5 }, { k: 'lose', juice: 2 }] }],
});

registerMove({
  key: 'pay_off', group: 'men', hours: 1, art: 'telephone',
  offers: (m) => (my(m).threats ?? []).map((t) => {
    const x = m.w.people[t.by];
    const p = cost(m, 60);
    return { target: t.by, label: `Buy ${x?.first ?? 'him'} off`, hint: `$${p}, and everyone will know the price. It ends it this time. It does not end the man.`, enabled: m.me.wealth >= p, reason: `You do not have $${p}.` };
  }),
  win: (m, t) => [{ w: 1, text: `An envelope went down the tier from hand to hand and came back empty. ${first(m.w.people[t!])} has been very polite since.`, fx: [{ k: 'cash', d: -cost(m, 60) }, { k: 'lose', juice: 4 }, { k: 'fear', d: -3 }, { k: 'do', run: (x) => { my(x).threats = (my(x).threats ?? []).filter((z) => z.by !== t); } }] }],
});

void YEAR; void sectionName; void sectionDef; void earnJuice; void others;
