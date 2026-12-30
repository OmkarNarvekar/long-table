// The Back Room's levers for the long run.
import type { CheatDef } from '../cheats';
import { era, leads, me, mine, pay, raise, type Z } from '../kit';
import { LAWS } from './data/laws';
import { JOBS } from './data/jobs';
import { firm } from './state';
import { chiefs, dirty, fit, folk, going, place } from './straight';
import { releaseVenue } from '../../street';
import { openVote, sponsor } from './vote';
import { boss } from '../kit';

const busy = (z: Z) => (firm(z.w).vote ? 'They\'re voting.' : undefined), trying = (z: Z) => (going(z.w) ? undefined : leads(z.w, mine(z.w)) ? 'Tell them that you\'re going to stop first. It\'s in The Ledger, under Going straight.' : 'You\'d have to be in charge of something first.');
export const firmLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'firm', label: 'WHAT IT CAME TO', tip: 'Changing the law, going straight, and what it all came to.', cheats: {
    vote: { label: 'It\'s the night before a vote', hint: 'You choose what it\'s about.', can: busy, subs: () => Object.entries(LAWS).map(([key, l]) => ({ key, label: l.label })), run: (z, a) => { firm(z.w).laws = firm(z.w).laws.filter((l) => l.key !== a); openVote(z.c, a); return 'You\'ve got eight hours.'; } },
    rival: { label: 'Somebody else wants a law', hint: 'It\'s on Thursday.', can: busy, run: (z) => { const o = sponsor(z.c), key = ['night', 'machines', 'carts', 'late', 'interest'].find((k) => !firm(z.w).laws.some((l) => l.key === k)); if (!o || !key) return 'Nobody wants anything.'; raise(z.c, 'v2_v_rival', { who: boss(z.w, o)!.id, key } as never, true); return 'He\'s been buying lunches.'; } },
    law: { label: 'It passed', hint: 'Any law you like, without the hats and the coats.', can: busy, subs: () => Object.entries(LAWS).map(([key, l]) => ({ key, label: l.label, hint: l.does })), run: (z, a) => { const f = firm(z.w); if (!f.laws.some((l) => l.key === a)) f.laws.push({ key: a, since: z.w.day, by: me(z.w).id }); return 'It\'s the law.'; } },
    placed: { label: 'Everybody has found something', hint: 'Whatever suits each of them best.', can: trying, run: (z) => { for (const p of chiefs(z.w)) { const k = Object.keys(JOBS).filter((j) => j !== 'chair').sort((a, b) => fit(p, JOBS[b]) - fit(p, JOBS[a]))[0]; place(z.c, going(z.w)!, p, k); } return 'They\'ve all bought alarm clocks.'; } },
    shut: { label: 'There\'s nothing in the drawer', hint: 'Every place has gone, and everybody has got something to do.', can: trying, run: (z) => { for (const v of dirty(z.w)) releaseVenue(z.w, v); for (const p of chiefs(z.w)) if (!going(z.w)!.placed.some((x) => x.id === p.id)) place(z.c, going(z.w)!, p, 'gate'); raise(z.c, 'v2_s_done', {}, true); return 'He\'s up the ladder.'; } },
    last: { label: 'It\'s only one more', hint: 'An old friend, in an old coat.', can: trying, run: (z) => { const p = folk(z.w)[0]; if (!p) return 'There\'s nobody left to ask you.'; raise(z.c, 'v2_s_last', { who: p.id, n: z.rng.int(0, 3) } as never, true); return 'He waited until they\'d gone.'; } },
    money: { label: 'Something for the envelopes', hint: 'In your own pocket.', run: (z) => { pay(z.w, era(z.w, 1500), 'for the envelopes'); return 'They\'re the long kind.'; } },
  },
};
