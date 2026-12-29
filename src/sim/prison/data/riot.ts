// The days a prison burns. For three days the sections are shut, the guards are outnumbered, and every man in the place
// is doing one of five things. What he did is answered for afterwards, by the men who came to count.
import { beating, murder } from '../../acts';
import { price } from '../../stories/kit';
import { first, he } from '../../text';
import { hatred, skill } from '../../world';
import { catchOut, tell } from '../danger';
import { registerMove, type Mv } from '../kit';
import { others } from '../play';
import { carOf, hereIn, meOf, staffAt } from '../state';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const on = (m: Mv) => (m.ps.riotUntil ?? 0) > m.w.day;
const act = (m: Mv, k: string) => { const my = meOf(m.me.inside!); (my.riotActs ??= []).push(k); };

registerMove({
  key: 'riot_incite', group: 'riot', hours: 2, art: 'alley',
  offers: (m) => (on(m) ? [{ label: 'Put a match to it', hard: true, hint: 'Walk to the middle of the yard and say the thing everyone has been waiting to hear said. Men follow whoever speaks first. The board remembers who did.' }] : []),
  odds: (m) => clamp(0.5 + (skill(m.me, 'presence') - 8) * 0.03 + meOf(m.me.inside!).fear / 300),
  win: () => [{ w: 1, text: 'You said it, and the yard went the way water goes. By dusk men you did not know were using your name as a password. Whatever happens next, they will say it started with you.', fx: [{ k: 'juice', act: 'incite', base: 16 }, { k: 'fear', d: 10 }, { k: 'tension', d: 4 }, { k: 'inf', d: 10 }, { k: 'do', run: (x) => { act(x, 'incite'); x.ps.riotUntil = (x.ps.riotUntil ?? 0) + 1; } }] }],
  lose: () => [{ w: 1, text: 'You opened your mouth and a man you had forgotten about hit you in it. The yard went on without you.', fx: [{ k: 'hurt', who: 'me', n: 12 }, { k: 'lose', juice: 4 }] }],
});

registerMove({
  key: 'riot_hide', group: 'riot', hours: 1, art: 'bars',
  offers: (m) => (on(m) ? [{ label: 'Ride it out', hint: 'A locked cell, a wet towel, a mattress against the door. Nothing you do will be asked about.' }] : []),
  win: () => [{ w: 1, text: 'You pushed the bunk against the door, sat on the floor with your back to it, and listened to the building. It went on for hours.', fx: [{ k: 'do', run: (x) => act(x, 'hide') }] }],
});

registerMove({
  key: 'riot_score', group: 'riot', hours: 1, art: 'alley',
  offers: (m) => (on(m) ? others(m.w, m.me).filter((x) => x.inside && hatred(m.w, m.me.id, x.id) >= 18 && x.sex === 'm').slice(0, 2).map((x) => ({ target: x.id, label: `Settle it with ${x.first} ${x.last}`, hard: true, hint: 'Nobody looks at one man in a riot. It is the only day of the year he can be reached.' })) : []),
  odds: (m, t) => clamp(0.6 + (skill(m.me, 'nerve') - skill(m.w.people[t!], 'nerve')) * 0.03),
  win: (m, t) => [{ w: 1, text: `You found ${first(m.w.people[t!])} where the smoke was thickest. It was finished before ${he(m.w.people[t!])} understood who it was, and the noise around you covered everything.`, fx: [{ k: 'juice', act: `score:${t}`, base: 10 }, { k: 'fear', d: 8 }, { k: 'do', run: (x) => {
    const e = x.w.people[t!]; if (!e) return; act(x, 'score');
    if (hatred(x.w, x.me.id, e.id) >= 45 && x.c.rng.chance(0.2)) { x.w.metrics.prisonKillings++; murder(x.c, x.me, e, { place: 'during the riot' }); } else beating(x.c, x.me, e, 'during the riot');
  } }] }],
  lose: () => [{ w: 1, text: 'He was ready, or lucky, or both. You got out of it with a split lip and your reasons.', fx: [{ k: 'hurt', who: 'me', n: 14 }, { k: 'lose', juice: 3 }] }],
});

registerMove({
  key: 'riot_guard', group: 'riot', hours: 2, art: 'bars',
  offers: (m) => (on(m) ? staffAt(m.ps, m.sec).slice(0, 1).map((g) => ({ target: g.id, label: `Get ${g.name} out of the crowd`, hard: true, hint: 'He is on the floor with three men standing over him. A guard who owes you his skin does not forget it, and the board may not either.' })) : []),
  odds: (m) => clamp(0.55 + (skill(m.me, 'nerve') - 8) * 0.02 + meOf(m.me.inside!).fear / 400),
  win: (m, t) => { const g = m.ps.staff!.find((x) => x.id === t)!; return [{ w: 1, text: `You got your shoulder under ${g.name}'s arm and walked him through men who let you pass because they could not work out what you were doing. He did not say thank you. He looked at you the whole way to the door.`, fx: [{ k: 'juice', act: 'guard', base: 8 }, { k: 'fear', d: 2 }, { k: 'do', run: (x) => { g.grudge = 0; act(x, 'guard'); } }] }]; },
  lose: () => [{ w: 1, text: 'They were not letting go. You did not have the stomach, or the numbers, and you watched from the stairs.', fx: [{ k: 'hurt', who: 'me', n: 15 }, { k: 'lose', juice: 2 }] }],
});

registerMove({
  key: 'riot_loot', group: 'riot', hours: 1, art: 'alley', where: ['commissary', 'mess'],
  offers: (m) => (on(m) ? [{ label: 'Empty the shelves', hint: 'Cartons, tinned fish, coffee, a ledger nobody will want to find. Every man in here will want to look in your cell afterwards.' }] : []),
  odds: () => 0.8,
  win: (m) => [{ w: 1, text: 'You took what you could carry in a pillowcase, and gave a third of it to men who stood at the door. The ledger went in the furnace.', fx: [{ k: 'cash', d: price(m.w, 60) }, { k: 'juice', act: 'loot', base: 4 }, { k: 'do', run: (x) => act(x, 'loot') }] }],
  lose: () => [{ w: 1, text: 'Three other men had the same idea, and they were bigger.', fx: [{ k: 'hurt', who: 'me', n: 10 }] }],
});

/** What the days that followed asked of him. */
export function aftermath(m: Mv) {
  const my = meOf(m.me.inside!);
  const acts = my.riotActs ?? [];
  my.riotActs = undefined;
  if (!acts.length) return;
  const p = acts.includes('incite') ? 0.8 : acts.includes('score') ? 0.35 : acts.includes('loot') ? 0.55 : 0;
  if (acts.includes('guard')) { my.scrut = Math.max(0, my.scrut - 25); my.record = Math.max(0, (my.record ?? 0) - 1); tell(m.me, 'The captain asked who got the sergeant out. Nobody told him. He found out anyway, and the board will hear it.'); }
  if (p > 0) catchOut(m.c, m.ps, m.me, p, `They counted heads for a week, and yours was on the list for the ${acts.includes('incite') ? 'speech' : acts.includes('loot') ? 'commissary' : 'killing'}.`, true);
  else if (!acts.includes('guard')) tell(m.me, 'When they counted afterwards, you were exactly where a man should have been. Nobody asked you anything.');
}
void carOf; void hereIn;
