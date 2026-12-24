// The letters of a score: the word the men bring back, the night itself, and what comes of it in the weeks after: a capo who
// reads the paper, a watchman with an album of photographs in front of him, a man in the crew who has bought something yellow.
import { evOpt as opt, evMonth, registerSpecs } from '../events';
import { hooks as jobHooks, jobNoun, labelOf } from '../jobs';
import { infl } from '../kit';
import { Cap, first, He, he, him, His, his, nm } from '../text';
import type { DecisionOption, Job, Person, World } from '../types';
import { chron, has, isAlive, nid, P, remember, skill, type Ctx } from '../world';
import { hears } from './after';
import { approachOf, isScore } from './build';
import { touchHolds } from '../seats';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const jobOf = (c: Ctx, x: X): Job | undefined => { const j = (c.w.jobs ?? []).find((q) => q.id === Number(x.job)); return isScore(j) ? j : undefined; };
const who = (c: Ctx, x: X): Person | undefined => P(c.w, x.who === undefined ? undefined : Number(x.who));
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const round = (n: number) => (n < 200 ? Math.max(5, Math.round(n / 5) * 5) : Math.round(n / 50) * 50);
const era = (w: World, n: number) => round(n * infl(w));
const purse = (c: Ctx, n: number, line: string) => { me(c).wealth += n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: n }); };
const clampP = (p: number) => Math.max(0.06, Math.min(0.95, p));
const pct = (p: number) => Math.round(clampP(p) * 100);
const withOdds = (o: DecisionOption, p: number, basis: string, good: string, bad: string): DecisionOption => ({ ...o, facts: { odds: pct(p), basis, good, bad } });
const dear = (o: DecisionOption, c: Ctx, n: number): DecisionOption => (me(c).wealth < n ? { ...o, off: true, req: usd(n) } : o);
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** What a man says he will do when he has money for the first time, and what he does. */
const LOUD: ((x: Person) => { what: string; text: string })[] = [
  (x) => ({ what: 'a car', text: `It is yellow. ${He(x)} has driven it past the precinct twice with the top down, and the second time ${he(x)} waved.` }),
  (x) => ({ what: 'a fur for his mother', text: `${His(x)} mother wore it to the seven o'clock, in June. The priest asked her about it from the altar steps, and she told him.` }),
  (x) => ({ what: 'a ring', text: `It is on ${his(x)} little finger. ${He(x)} points at things with it. Yesterday it was a waiter, and the waiter told his brother-in-law, who is a sergeant.` }),
  (x) => ({ what: 'the bar a drink', text: `The whole bar, four nights running, off a roll with a rubber band round it. ${He(x)} has started telling them where ${he(x)} got it, and stopping just before the end.` }),
  (x) => ({ what: 'a horse', text: `Half of one. It ran on Saturday and came in after the ambulance. ${He(x)} was photographed with it, and the photograph is in the paper, with ${his(x)} name spelled right.` }),
];
const THING: Record<string, string> = { jeweller: 'one ring, with a family\'s initials in it', loft: 'a sable, with a name sewn in the lining', bonds: 'the ones with numbers they can read', gallery: 'the picture', gems: 'the largest of the stones' };

export interface Doors {
  goIn: (c: Ctx, job: Job) => string; putOff: (c: Ctx, job: Job) => string; callOff: (c: Ctx, job: Job) => void;
  letItRun: (c: Ctx, job: Job) => string; whyNot: (w: World, job: Job) => string | undefined;
}
export function wireAfterLetters(d: Doors) {
  registerSpecs({
    // ------------------------------------------------------------ before
    score_word: {
      title: (c, x) => { const j = jobOf(c, x); return j ? `They are back: ${jobNoun(j.def)}` : 'They are back'; },
      text: (c, x) => { const s = jobOf(c, x)?.score; return `${evMonth(c)}. ${(s?.fresh ?? s?.notes.slice(-3).map((n) => n.s) ?? []).join('\n\n')}`; },
      options: () => [opt('open', 'Get the file out', 'Look at the plan with what you know now.'), opt('ok', 'Put it with the rest')],
      auto: () => 'ok',
      resolve: () => undefined,
    },
    score_tonight: {
      title: (c, x) => { const j = jobOf(c, x); return j ? `Tonight: ${jobNoun(j.def)}` : 'Tonight'; },
      text: (c, x) => {
        const j = jobOf(c, x), p = j?.score?.plan;
        if (!j || !p) return `${evMonth(c)}. It is the night.`;
        const men = p.crew.map((id) => P(c.w, id)).filter((q): q is Person => !!q).map((q) => first(q));
        const a = approachOf(j, p.approach);
        return `${evMonth(c)}. The money is there tonight. ${a.label}. ${men.length ? `${Cap(listOf(men))} ${men.length > 1 ? 'are' : 'is'} downstairs in the car with the engine off.` : 'There is nobody downstairs. You are doing it alone.'}`;
      },
      options: (c, x) => { const j = jobOf(c, x); const why = j?.score?.plan && d.whyNot(c.w, j); return [why ? { ...opt('go', '"All right. Let us go and get it."', why, why), off: true } : opt('go', '"All right. Let us go and get it."'), opt('later', '"Not tonight."', 'It comes round again in about a week. The place has that week to notice things.'), opt('off', '"It smells wrong. Burn it."', 'The file goes in the stove.')]; },
      auto: () => 'go',
      resolve: (c, x, k) => { const j = jobOf(c, x); if (!j || j.done) return; if (k === 'go') return d.goIn(c, j) || undefined; if (k === 'later') return d.putOff(c, j); d.callOff(c, j); return j.text; },
    },
    score_night: {
      title: (c, x) => { const j = jobOf(c, x); return j ? labelOf(j) : 'The night'; },
      text: (c, x) => { const j = jobOf(c, x); return `${evMonth(c)}. ${j ? `You are there. ${approachOf(j, j.approach).label}.` : 'You are there.'}`; },
      options: () => [opt('run', 'Let them get on with it', 'The men do what they were posted to do, and you hear about it afterwards.')],
      auto: () => 'run',
      resolve: (c, x) => { const j = jobOf(c, x); return j ? d.letItRun(c, j) : undefined; },
    },
    // ------------------------------------------------------------ after
    score_short: {
      title: (c, x) => { const j = jobOf(c, x), q = j && hears(c.w, j); return `${q ? first(q) : 'Somebody'} has read the paper`; },
      text: (c, x) => {
        const j = jobOf(c, x)!, q = hears(c.w, j), t = who(c, x), n = Number(x.n);
        const q1 = q ?? me(c);
        return `${evMonth(c)}. ${nm(q1)} has the paper folded to page three. "${usd(n)}," ${he(q1)} reads, and puts it down between the coffee cups. "You told me ${usd(n * 0.6)}." ${He(q1)} is not shouting. ${t && isAlive(t) ? `${He(q1)} does not say who has been to see ${him(q1)}, but ${first(t)} crossed the street on Tuesday so as not to say good morning.` : `${He(q1)} would like it explained, that is all, by somebody who is good at sums.`}`;
      },
      options: (c, x) => {
        const j = jobOf(c, x)!, n = Number(x.n), o = j.outfit !== null ? c.w.outfits[j.outfit] : undefined, pay = round(n * 0.4 * (o?.kickup ?? 0.2) * 1.3), p = me(c);
        return [
          withOdds(opt('paper', '"They count the insurance twice. They always do."'), 0.42 + (skill(p, 'cunning') - 6) * 0.035, `leans on cunning, yours is ${skill(p, 'cunning')}`, 'he lets it lie', 'he knows you have lied to him twice'),
          dear(opt('pay', '"I was bringing you the rest today."', `${usd(pay)}: what was missing, and something for his feelings.`), c, pay),
          withOdds(opt('neck', '"It was my neck in there. I took what it was worth."'), 0.36 + (skill(p, 'nerve') - 6) * 0.035 + (p.rep.menace > 40 ? 0.06 : 0), `leans on nerve, yours is ${skill(p, 'nerve')}`, 'he thinks more of you', 'he will not forget it'),
          ...(who(c, x) && isAlive(who(c, x)) ? [dear(opt('name', '"Who told you that?"', `He may say. It will still cost you ${usd(pay)}.`), c, pay)] : []),
        ];
      },
      auto: (c) => (me(c).wealth > 600 ? 'pay' : 'paper'),
      resolve: (c, x, k) => {
        const { w, rng } = c, j = jobOf(c, x)!, p = me(c), q = hears(w, j), t = who(c, x), n = Number(x.n);
        if (!q) return;
        const o = j.outfit !== null ? w.outfits[j.outfit] : undefined, pay = round(n * 0.4 * (o?.kickup ?? 0.2) * 1.3);
        const lose = (kg: number) => { remember(w, q.id, p.id, { kind: 'betrayal', act: 'skimmed', w: kg }); p.standing = Math.max(0, p.standing - 3); };
        if (k === 'paper') { if (rng.chance(clampP(0.42 + (skill(p, 'cunning') - 6) * 0.035))) return `${He(q)} thinks about it. "They do, you know," ${he(q)} says. ${He(q)} turns to the racing.`; lose(16); return `"I telephoned the paper," says ${first(q)}. ${He(q)} folds it up small. "You could have said you forgot."`; }
        if (k === 'neck') { if (rng.chance(clampP(0.36 + (skill(p, 'nerve') - 6) * 0.035 + (p.rep.menace > 40 ? 0.06 : 0)))) { remember(w, q.id, p.id, { kind: 'esteem', act: 'noticed_nerve', w: 8 }); return `Nobody says anything for a time. Then ${first(q)} laughs, once, and pushes the sugar across. "Next time, say so first."`; } lose(22); return `"Is that what it was worth?" says ${first(q)}. ${He(q)} looks at your neck for some time.`; }
        purse(c, -pay, 'what was missing from the envelope'); if (o) o.cash += pay;
        if (k === 'name' && t) { remember(w, q.id, p.id, { kind: 'slight', act: 'skimmed', w: 6 }); if (rng.chance(0.6)) { remember(w, p.id, t.id, { kind: 'betrayal', act: 'talked', w: 14 }); return `${He(q)} counts it first. "${first(t)}," ${he(q)} says, when ${he(q)} has finished. "${He(t)} had a thin envelope. You want to be careful who you give those to."`; } return `${He(q)} counts it. "I have a cousin in the garage," ${he(q)} says, and does not say which garage.`; }
        remember(w, q.id, p.id, { kind: 'slight', act: 'skimmed', w: 4 });
        return `${He(q)} counts it, squares the edges, and puts it away. "There," ${he(q)} says. "Now I can enjoy my coffee."`;
      },
    },
    score_face: {
      title: (c, x) => { const p = who(c, x); return p ? `${first(p)} has been shown some photographs` : 'Photographs'; },
      text: (c, x) => {
        const p = who(c, x)!, j = jobOf(c, x)!;
        return `${evMonth(c)}. A detective sat in ${nm(p)}'s kitchen on Thursday with an album on his knees and turned the pages for an hour. ${nm(p)} was there, ${his(p)} own two feet in the building, the night of ${jobNoun(j.def)}. ${He(p)} stopped at your picture, went on, and came back to it. ${He(p)} has told them ${he(p)} would like to sleep on it.`.replace(/, (his|her) own two feet in the building, the night of/, ' in the building, the night of');
      },
      options: (c, x) => {
        const p = who(c, x)!, y = me(c), n = era(c.w, 250);
        return [
          dear(withOdds(opt('pay', 'Send something round, for his trouble.'.replace('his', his(p))), has(p, 'honest') ? 0.55 : 0.9, has(p, 'honest') ? 'they say nobody has ever given him change he did not count back'.replace('him', him(p)).replace(' he ', ` ${he(p)} `) : 'most people have a price, and this is above it', `${he(p)} never saw anybody. ${usd(n)}`, `${he(p)} sends it back`), c, n),
          withOdds(opt('see', `Go and see ${him(p)} yourself.`), 0.55 + (skill(y, 'presence') - 6) * 0.03 + (y.rep.menace > 30 ? 0.08 : 0), `leans on presence, yours is ${skill(y, 'presence')}`, `${he(p)} remembers how dark it was`, `${he(p)} rings the detective before you are down the stairs`),
          opt('leave', `Leave ${him(p)} alone. ${He(p)} has had enough of you for one year.`, 'He may say nothing. He may not.'.replace(/He/g, He(p))),
        ];
      },
      auto: (c) => (me(c).wealth > 400 ? 'pay' : 'leave'),
      resolve: (c, x, k) => {
        const { w, rng } = c, p = who(c, x), y = me(c), j = jobOf(c, x);
        if (!p || !isAlive(p) || !j) return;
        const known = () => { jobHooks.addHeat?.(y, 24); jobHooks.outfitHeat?.(w.outfits[j.outfit ?? -1], 3); };
        if (k === 'pay') { const n = era(w, 250); purse(c, -n, `for ${nm(p)}'s trouble`); p.wealth += n; if (rng.chance(has(p, 'honest') ? 0.55 : 0.9)) { remember(w, p.id, y.id, { kind: 'debt', act: 'paid_off', w: 10 }); return `${nm(p)} told the detective it was a very dark night and that ${he(p)} has never been good with faces. ${He(p)} has had the front steps painted.`; } p.wealth -= n; purse(c, n, 'sent back'); known(); return `It came back, in the same envelope, with the flap still wet. The detective has a name to go with the picture now.`; }
        if (k === 'see') { if (rng.chance(clampP(0.55 + (skill(y, 'presence') - 6) * 0.03 + (y.rep.menace > 30 ? 0.08 : 0)))) { remember(w, p.id, y.id, { kind: 'dread', act: 'threatened', w: 16 }); return `You had coffee, and you admired the photographs on the piano, and asked their ages. ${nm(p)} has told the detective it could have been anybody.`; } known(); return `${He(p)} gave you coffee, and ${his(p)} hands were steady. Then ${he(p)} rang the detective, while you were still on the stairs.`; }
        if (rng.chance(0.42)) { known(); return `${He(p)} slept on it. In the morning ${he(p)} put a finger on your picture and left it there.`; }
        remember(w, p.id, y.id, { kind: 'esteem', act: 'decent_on_a_job', w: 5 });
        return `${He(p)} slept on it, and closed the album. "It was dark," ${he(p)} said. "I had my own troubles."`;
      },
    },
    score_letters: {
      title: () => 'The judge\'s letters',
      text: (c) => `${evMonth(c)}. They are in a cigar box on top of your wardrobe: forty-one of them, tied with a ribbon, that came out of the vault with the rest. A judge wrote them to a lady across the river, while his wife was at the sea. He was a long-winded man, on and off the bench, and in every one of them he says to burn it.`,
      options: (c) => { const n = era(c.w, 900); return [opt('sell', `"Tell him they have been found. Tell him what the reward is."`, `${usd(n)}. He will pay it, and he will know who asked.`), opt('keep', 'Leave them on the wardrobe.', judge(c.w) ? 'A judge is worth more than money, and he keeps.' : 'They may come in.'), opt('burn', 'Do what he asked, forty-one times. Burn them.', 'It costs you nothing but the money.')]; },
      auto: () => 'keep',
      resolve: (c, _x, k) => {
        const { w } = c, p = me(c), h = judge(w);
        if (k === 'sell') { const n = era(w, 900); purse(c, n, 'a reward, for some letters'); if (h) remember(w, h.id, p.id, { kind: 'humiliation', act: 'squeezed', w: 10, witnesses: 0 }); return `He sent his clerk with it, in small notes. The clerk had been told to count them, and counted them twice: the letters, not the money.`; }
        if (k === 'burn') { p.rep.honour = Math.min(100, p.rep.honour + 4); if (h) remember(w, h.id, p.id, { kind: 'debt', act: 'showed_mercy', w: 16 }); return `It takes longer than you would think. You read one, about a boating lake, and then you did not read any more. Somebody told the judge. He has not said who.`; }
        if (h) { h.secrets.push({ id: nid(w), kind: 'affair', day: w.day, severity: 3, knownBy: [p.id] }); touchHolds(); return `They stay on the wardrobe. ${nm(h)} has started taking off ${his(h)} hat to you, and nobody else can think why.`; }
        return 'They stay on the wardrobe. The ribbon has started to fade on the side by the window.';
      },
    },
    score_loud: {
      title: (c, x) => { const p = who(c, x)!; return `${first(p)} has bought ${LOUD[p.id % LOUD.length](p).what.replace('his mother', `${his(p)} mother`)}`; },
      text: (c, x) => { const p = who(c, x)!, j = jobOf(c, x)!; return `${evMonth(c)}. ${LOUD[p.id % LOUD.length](p).text} It is ${Math.max(1, Math.round((c.w.day - (j.score?.end?.day ?? c.w.day)) / 7))} ${Math.round((c.w.day - (j.score?.end?.day ?? c.w.day)) / 7) > 1 ? 'weeks' : 'week'} since ${jobNoun(j.def)}.`; },
      options: (c, x) => { const p = who(c, x)!, y = me(c); return [
        withOdds(opt('stop', '"It goes back tomorrow. Say it was your uncle\'s."'), 0.6 + (skill(y, 'presence') - 6) * 0.03, `leans on presence, yours is ${skill(y, 'presence')}`, `${he(p)} does it, and sulks`, `${he(p)} says yes, and does not do it`),
        opt('hold', '"Give me what is left. You can have it back by the month."', 'It stops. He will feel like a boy with a savings book.'.replace('He', He(p)).replace('a boy', p.sex === 'f' ? 'a girl' : 'a boy')),
        opt('let', '"Let the man enjoy himself."'.replace('the man', p.sex === 'f' ? 'her' : 'the man').replace('himself', p.sex === 'f' ? 'herself' : 'himself'), 'He will love you for it. So will the detective bureau.'.replace('He', He(p))),
      ]; },
      auto: () => 'stop',
      resolve: (c, x, k) => {
        const { w, rng } = c, p = who(c, x), y = me(c), j = jobOf(c, x);
        if (!p || !isAlive(p) || !j) return;
        const talk = () => { jobHooks.addHeat?.(p, 16); jobHooks.addHeat?.(y, 9); jobHooks.hoodHeat?.(w, j.hood, 6); };
        if (k === 'stop') { if (rng.chance(clampP(0.6 + (skill(y, 'presence') - 6) * 0.03))) { remember(w, p.id, y.id, { kind: 'slight', act: 'shouted_at_on_job', w: 3 }); return `It went back. ${first(p)} walked home in the rain, on purpose, past your window.`; } talk(); return `${He(p)} said yes three times. On Sunday it was outside the church again. A man in a brown suit was writing something down.`; }
        if (k === 'hold') { remember(w, p.id, y.id, { kind: 'slight', act: 'kept_down', w: 7 }); return `${He(p)} put it on the table a roll at a time, watching each one go. You gave ${him(p)} a receipt. ${He(p)} did not think it was funny.`; }
        remember(w, p.id, y.id, { kind: 'bond', act: 'fat_envelope', w: 7 }); talk();
        return `${first(p)} has had the week of ${his(p)} life. A detective from the bureau has had it with ${him(p)}, two tables away.`;
      },
    },
    score_back: {
      title: () => 'A man from the insurance',
      text: (c, x) => { const j = jobOf(c, x)!; return `${evMonth(c)}. He has a brown case and a clean handkerchief, and before he sits down he wants it understood that he is not a policeman. His company would give ${usd(Number(x.n))} to have ${THING[j.def] ?? 'some of it'} back, and would not ask where it had been. "We find it is cheaper," he says. He says it without shame, like a man giving you the price of coal.`; },
      options: (c, x) => { const j = jobOf(c, x)!, b = P(c.w, j.score?.real.boss); return [
        opt('sell', '"A friend of mine might have seen it somewhere."', `${usd(Number(x.n))}. One in eight of these men is a policeman after all.`),
        ...(b && isAlive(b) && j.def !== 'bonds' ? [opt('give', `Send it back to ${nm(b)}, with no note.`, 'No money. But people hear about a thing like that.')] : []),
        opt('no', '"You have the wrong address."', 'He puts his card on the table and goes.'),
      ]; },
      auto: () => 'sell',
      resolve: (c, x, k) => {
        const { w, rng } = c, y = me(c), j = jobOf(c, x), n = Number(x.n), b = P(w, j?.score?.real.boss);
        if (!j) return;
        if (k === 'sell') { if (rng.chance(1 / 8)) { jobHooks.addHeat?.(y, 26); return 'You met him on a bench by the reservoir. He opened the brown case, and there was a badge in it. He let you walk away. He wanted you to know that he could.'; } purse(c, n, 'from the insurance company'); return 'You met him on a bench by the reservoir. He looked at it through a glass, wrapped it in the clean handkerchief, and gave you a receipt made out to nobody.'; }
        if (k === 'give' && b) { y.rep.honour = Math.min(100, y.rep.honour + 5); y.rep.generosity = Math.min(100, y.rep.generosity + 3); remember(w, b.id, y.id, { kind: 'debt', act: 'showed_mercy', w: 14 }); chron(w, { kind: 'action', text: `Something stolen from ${nm(b)} came back in the post, in brown paper. The police have asked the postman, who has asked to be left alone.`, people: [b.id], houses: [b.houseId], weight: 1, public: true }); return `It went in the post, in brown paper, with too many stamps. ${nm(b)} has put a candle in the window, and nobody will say for whom.`; }
        return 'He put on his hat. The card had a telephone number on it, and nothing else.';
      },
    },
  });
}
/** A judge with something to lose, if there is one sitting. */
function judge(w: World): Person | undefined { for (const s of w.seats ?? []) if (s.kind === 'judge') { const h = P(w, s.holder); if (h && isAlive(h)) return h; } return undefined; }
