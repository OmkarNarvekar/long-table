// The Back Room's levers for somebody who practises law.
import type { CheatDef } from '../cheats';
import { list as docket } from '../court/letters';
import { era, free, me, P, pay, raise, type Z } from '../kit';
import { DECK, wants } from './data/deck';
import { PAPERS, paperOf } from './data/papers';
import { caseCaller, made, paperCaller } from './callers';
import { hire, openDoor, take, visit } from './practice';
import { call } from './panel';
import { arrive } from './reading';
import { sit } from './table';
import { inForce, inPractice, practiceOf, practises } from './state';

const need = (z: Z) => (!practises(z.w) ? 'You aren\'t a lawyer.' : !free(z.w, me(z.w)) ? 'Not from where you are.' : inPractice(z.w) ? 'You\'re in the middle of something.' : undefined);
const nameOf = (t: unknown, k: string) => { const one = Array.isArray(t) ? t[0] : t; return typeof one === 'string' ? one.replace(/\{[a-z.]+\}/gi, 'somebody') : k; };
export const lawLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'practice', label: 'THE LAWYER', tip: 'For somebody who practises law. Start as "The lawyer", or press the first of these.', cheats: {
    door: { label: 'A room and two chairs', hint: 'You\'re a lawyer, from today.', can: (z) => (practises(z.w) ? 'You\'ve got one.' : undefined), run: (z) => { openDoor(z.c); return 'There\'s somebody on the stairs already.'; } },
    table: { label: 'Something to write', hint: 'Choose what. You\'ll sit down to it at once.', can: need, subs: (z) => PAPERS.filter((p) => p.open(1920 + Math.floor(z.w.day / 365.25)) && (!p.def.crooked || !!practiceOf(z.w)?.family)).map((p) => ({ key: p.key, label: p.def.label })), run: (z, a) => { const p = paperOf(a), f = practiceOf(z.w)!.family, one = Object.values(z.w.people).find((q) => q.died === undefined && q.outfitId === null && q.role === 'clerk' && free(z.w, q)), x = p.def.crooked ? f && one && made(z.c, p, P(z.w, f.boss)!, one) : paperCaller(z.c, a); if (!x) return 'The city hasn\'t got the people for it today.'; sit(z.c, x); return 'They\'re all sitting down.'; } },
    read: { label: 'Something happens to one of your papers', hint: 'Whatever was coming to it comes today.', can: (z) => need(z) ?? (inForce(z.w).some((d) => d.until >= 0 && d.coming.some((x) => !x.done)) ? undefined : 'There\'s nothing in the drawer that anything could happen to.'), run: (z) => { const d = inForce(z.w).filter((q) => q.until >= 0 && q.coming.some((x) => !x.done)).pop()!; const y = d.coming.find((x) => !x.done)!; y.at = z.w.day; delete y.never; for (const q of practiceOf(z.w)!.deals) if (q !== d) for (const x of q.coming) if (!x.done && x.at >= 0 && x.at <= z.w.day) x.at = z.w.day + 20; return arrive(z.c, true) ? 'They\'re on the stairs with it.' : 'Nobody came.'; } },
    jury: { label: 'Nine people and a clerk', hint: 'A case, and the choosing of the jury.', can: need, run: (z) => { const x = caseCaller(z.c); if (!x) return 'Nobody has been arrested for anything lately.'; const d = docket(z.c, { key: 'client', who: x.who, job: x.job, years: 2, crime: x.words.crime, hood: x.hood, fee: x.fee, did: x.did }, { grade: 0, self: true, scene: 'v2_trial' }); call(z.c, d.id); return 'They\'re filing in.'; } },
    truth: { label: 'Somebody who knows who did it', hint: 'A client tells you something, with the door shut.', can: need, run: (z) => { const x = caseCaller(z.c, true); if (!x) return 'Nobody has been arrested for anything lately.'; practiceOf(z.w)!.waiting.push(x); take(z.c, x.id, true); return 'They\'ve shut the door.'; } },
    family: { label: 'A car at the kerb', hint: 'Somebody big would like you to answer the telephone.', can: (z) => need(z) ?? (practiceOf(z.w)!.family ? 'You\'ve got one.' : undefined), run: (z) => { const b = P(z.w, wants(z.w)?.boss); if (!b) return 'There isn\'t anybody big enough.'; raise(z.c, 'v2_p_family', { who: b.id }, true); return 'It has its engine running.'; } },
    phone: { label: 'The telephone rings', hint: 'They want something with nobody\'s name on it.', can: (z) => need(z) ?? (practiceOf(z.w)!.family ? undefined : 'You aren\'t anybody\'s lawyer.'), run: (z) => { raise(z.c, 'v2_p_company', { who: practiceOf(z.w)!.family!.boss }, true); return 'It\'s ten to seven.'; } },
    bar: { label: 'The Bar has got a folder', hint: 'Three old men would like to see you.', can: need, run: (z) => { practiceOf(z.w)!.bar = 70; raise(z.c, 'v2_p_bar', { who: practiceOf(z.w)!.foes[0]?.id }, true); return 'They\'ve sent a letter with a crest on it.'; } },
    clerk: { label: 'A clerk', hint: 'And a good one.', can: need, run: (z) => { const p = hire(z.c); practiceOf(z.w)!.clerks.slice(-1)[0].craft = 60; return `${p.first} has brought a dictionary.`; } },
    name: { label: 'Everybody sends for you', hint: 'What people say about your work goes up.', can: need, run: (z) => { const b = practiceOf(z.w)!; b.name = Math.min(100, b.name + 40); return 'They\'re sitting on the stairs, all the way down.'; } },
    fees: { label: 'A good year', hint: 'Everybody has paid you at once.', can: need, run: (z) => { pay(z.w, era(z.w, 2000), 'a good year'); return 'Some of it was in eggs.'; } },
    ...Object.fromEntries(Object.entries(DECK).map(([k, d]): [string, CheatDef] => [`p_${k}`, { label: `Today: ${nameOf(d.title, k)}`, hint: 'It\'s on the stairs, if the city has the people for it.', can: need, run: (z) => (visit(z.c, k) ? 'They\'re on the stairs.' : 'The city hasn\'t got the people for it today.') }])),
  },
};
