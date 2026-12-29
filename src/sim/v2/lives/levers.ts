// The Back Room's levers for the honest trades: becoming one of them, and anything that would take years to see.
import type { CheatDef } from '../cheats';
import { era, free, me, pay, raise, type Z } from '../kit';
import { BANK, openMorning, owedTo } from './bank/bank';
import { HALL, soup, works } from './hall/hall';
import { openStrike } from './hall/strike';
import { PRESS, tip } from './press/press';
import { openNight } from './press/night';
import { FIRM, newSite, sold, startOn, left } from './build/build';
import { CAUSES } from './bank/data/window';
import { STORIES } from './press/data/stories';
import type { Life } from './kit';
import { LIVES, lifeOf } from './lives';

const need = (l: Life<never>) => (z: Z) => (!l.holds(z.w) ? `Press the first one of these, and choose "${l.label}".` : !free(z.w, me(z.w)) ? 'Not from where you are.' : lifeOf(z.w)?.on(z.w) ? 'You\'re in the middle of something.' : undefined);
const bank = need(BANK as unknown as Life<never>), firm = need(FIRM as unknown as Life<never>), hall = need(HALL as unknown as Life<never>), desk = need(PRESS as unknown as Life<never>);
export const livesLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'living', label: 'THE HONEST TRADES', tip: 'The banker, the builder, the organiser and the reporter. Start as one of them, or press the first of these.', cheats: {
    be: { label: 'Become one of them', hint: 'From today. Whatever you did before, you can go on doing.', subs: () => LIVES.map((l) => ({ key: l.key, label: l.label })), run: (z, a) => { const l = LIVES.find((x) => x.key === a)!; const was = lifeOf(z.w); if (was) was.of(z.w)!.who = -1; if (l.of(z.w)) { l.of(z.w)!.who = me(z.w).id; return 'It\'s all where you left it.'; } l.open(z.c, l.set(z.w) as never); return `It's on the page called ${l.label}.`; } },
    tuesday: { label: 'It\'s Tuesday', hint: 'Three people sit down in front of you.', can: bank, run: (z) => (openMorning(z.c, BANK.of(z.w)!) ? 'They\'ve sat down.' : 'Nobody came.') },
    run: { label: 'There\'s a line outside the bank', hint: 'Everybody wants it back.', can: bank, run: (z) => { raise(z.c, 'v2_l_run', { cause: CAUSES[0].key }, true); return 'It goes round the corner.'; } },
    safe: { label: 'Fill the safe', hint: 'And everybody who has borrowed is up to date.', can: bank, run: (z) => { const b = BANK.of(z.w)!; b.vault += owedTo(b) * 0.4; b.nerves = 0; for (const l of b.loans) l.late = 0; return 'You can\'t shut the door of it.'; } },
    street: { label: 'Everybody on the street has sold', hint: 'All but one of them.', can: firm, run: (z) => { const b = FIRM.of(z.w)!; if (!b.site) newSite(z.c, b, me(z.w).hood); if (!b.site || b.site.stage !== 'buying') return 'There\'s something going up there already.'; for (const p of left(b.site).slice(0, -1)) { pay(z.w, p.worth, 'found under a brick'); sold(z.c, b, p, p.worth, 'fair'); } return 'There\'s one light on.'; } },
    up: { label: 'It\'s nearly finished', hint: 'Whatever is going up has got one month left.', can: firm, run: (z) => { const b = FIRM.of(z.w)!, s = b.site; if (!s) return 'There isn\'t a map on the wall.'; if (s.stage === 'buying') startOn(z.c, b, 'flats'); s.months = s.need - 1; return 'He\'ll still want to ask you about the walls.'; } },
    crack: { label: 'Something in the wall', hint: 'Whatever you left out comes back this month.', can: firm, run: (z) => { const s = FIRM.of(z.w)!.stands.filter((x) => !x.gone).pop(); if (!s) return 'You haven\'t put anything up.'; const key = s.corners.find((x) => x.how !== 'proper' && x.key !== 'men')?.key ?? 'ground'; raise(z.c, 'v2_l_crack', { n: s.n, key }, true); return 'Somebody has put a pencil mark on it.'; } },
    out: { label: 'Bring them out', hint: 'They\'re outside the gate, and there\'s soup for five weeks.', can: hall, run: (z) => { const b = HALL.of(z.w)!, x = b.works.find((q) => !q.shut && q.signed === undefined) ?? works(z.c, b); if (!x) return 'There\'s nobody left to bring out.'; b.tin = Math.max(b.tin, soup(z.w, x) * 5); openStrike(z.c, b, x, 'pay'); return 'It\'s ten past six, and it\'s raining.'; } },
    owner: { label: 'He can\'t stand much more', hint: 'Whoever owns the place is one bad week from the end.', can: (z) => (HALL.of(z.w)?.now ? undefined : 'Nobody\'s out.'), run: (z) => { HALL.of(z.w)!.now!.last = 4; return 'Look at what he\'s doing.'; } },
    night: { label: 'It\'s nine o\'clock on the night desk', hint: 'You choose what has come in.', can: desk, subs: (z) => Object.entries(STORIES).filter(([k]) => k !== 'killing' || (z.w.killings ?? []).some((q) => z.w.day - q.day < 130)).map(([key, x]) => ({ key, label: x.label })), run: (z, a) => { const b = PRESS.of(z.w)!, t = b.tips.find((x) => x.key === a) ?? tip(z.c, b, a); if (!t) return 'Nobody rang.'; openNight(z.c, b, t); return 'The telephone\'s ringing.'; } },
    lawyer: { label: 'The judge would like a name', hint: 'Somebody told you something, and you put it on the front page.', can: (z) => desk(z) ?? (PRESS.of(z.w)!.pages.length && PRESS.of(z.w)!.friends.length ? undefined : 'You haven\'t printed anything, or nobody trusts you yet.'), run: (z) => { const b = PRESS.of(z.w)!; raise(z.c, 'v2_l_source', { who: b.friends.at(-1), page: b.pages.at(-1)!.n } as never, true); return 'It\'s Court Two.'; } },
    known: { label: 'Everybody has heard of you', hint: 'What people say about your work goes up.', can: (z) => (lifeOf(z.w) ? undefined : 'You aren\'t one of them.'), run: (z) => { const b = lifeOf(z.w)!.of(z.w)!; b.name = Math.min(100, b.name + 40); return 'They say good morning first.'; } },
    purse: { label: 'A good year', hint: 'Something in your own pocket.', run: (z) => { pay(z.w, era(z.w, 2000), 'a good year'); return 'You counted it twice.'; } },
  },
};
