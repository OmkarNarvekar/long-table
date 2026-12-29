// The letters about whose work it was (see poach.ts): another crew has done a job that was on the player's table, a capo has come
// about the work the player keeps doing for him, and, when the player is the boss, two capos who want a ruling.
import { anew } from './again';
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { bump, leadOf } from './crews';
import { infl } from './kit';
import { jobNoun, meantJob } from './jobs';
import { pairOf, poachHooks, rulingOdds, settle, takenLately } from './poach';
import { first, He, he, him, his, nm, numberWord, theirs } from './text';
import type { Person, Poaching } from './types';
import { has, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pct = (n: number) => `${Math.round(n * 100)}%`;
const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const gone = 'It had settled itself before the letter was opened.';
const times = (n: number) => (n === 1 ? 'one job' : `${numberWord(n)} jobs`);

/** The two of them, if they are both still there to argue. */
export function sides(c: Ctx, x: X): { x: Poaching; taker: Person; from: Person } | undefined {
  const p = me(c), taker = P(c.w, Number(x.taker)), from = P(c.w, x.from === undefined ? leadOf(p) : Number(x.from));
  if (!isAlive(taker) || !isAlive(from) || taker.outfitId !== p.outfitId || from.outfitId !== p.outfitId) return undefined;
  const pair = pairOf(c.w, taker.id, from.id);
  return pair && { x: pair, taker, from };
}
const bossOf = (c: Ctx): Person | undefined => { const p = me(c); return p.outfitId !== null ? P(c.w, c.w.outfits[p.outfitId]?.boss) : undefined; };
/** The boss, if there is one to take it to and he is neither of the two. */
export function judge(c: Ctx, s: { taker: Person; from: Person }): Person | undefined {
  const b = bossOf(c);
  return isAlive(b) && !isInside(c.w, b) && b.id !== me(c).id && b.id !== s.taker.id && b.id !== s.from.id ? b : undefined;
}
/** The one who does the talking is the capo whose crew it is. */
export const wordOdds = (c: Ctx, from: Person, taker: Person) => clamp(0.3 + skill(from, 'presence') * 0.025 + (from.standing - taker.standing) / 200 + loyalty(c.w, taker.id, from.id) / 300 - (has(taker, 'greedy') || has(taker, 'climber') ? 0.1 : 0), 0.1, 0.85);
/** Which way a boss leans: what he thinks of the two of them, and how often it has happened. */
export const bossOdds = (c: Ctx, b: Person, s: { x: Poaching; taker: Person; from: Person }) => clamp(0.35 + (loyalty(c.w, b.id, s.from.id) - loyalty(c.w, b.id, s.taker.id)) / 120 + takenLately(c.w, s.x) * 0.07, 0.1, 0.9);
/** What a man owes for the work he had: about what a week of it would fetch. */
export const owed = (c: Ctx, n: number) => Math.round((infl(c.w) * 70 * clamp(n, 1, 5)) / 5) * 5;
const ledger = (c: Ctx, line: string, amount: number) => { me(c).wealth += amount; (c.w.ledger ??= []).push({ day: c.w.day, line, amount }); };

export function wirePoach() {
  poachHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  registerSpecs({
    work_taken: {
      title: (c, x) => { const t = first(c.w.people[Number(x.taker)]); return anew(c, 't:taken', [`${t} did your job`, `${t} got there first`, 'It had been done', 'Somebody else\'s Tuesday', `A drink on ${t}`, 'You\'d bought the van']); },
      text: (c, x) => {
        const s = sides(c, x), p = me(c);
        if (!s) return gone;
        const n = takenLately(c.w, s.x), hood = c.w.hoods[Number(x.hood)]?.name ?? 'the neighbourhood';
        const many = n > 1 ? `That makes ${times(n)} in two years, and the bartender keeps a better count than you do.` : `It's the first time. ${He(s.taker)} sent over a tray of cannoli, so it wasn't a mistake.`;
        const J = jobNoun(String(x.job)), T = nm(s.taker), t = first(s.taker), said = anew(c, 'taken', [
          `You went to see about ${J} in ${hood}, and it was done. It was ${T} who had it done, on Tuesday, and one of ${his(s.taker)} men was in the club by ten buying drinks.`,
          `You'd had a man looking at ${J} in ${hood} for three weeks. He came in this morning and said that he'd been watching an empty room since Friday. ${T} had been and gone.`,
          `${T}'s men were in ${hood} on Sunday night, and there's nothing left there to do. You'd bought the van.`,
          `Somebody congratulated you on ${J} in ${hood}. You said thank you. Then you found out who had done it. It was ${T}.`,
          `There was a note where ${J} in ${hood} should have been. It said that they were sorry to have missed you. It's ${T}'s idea of a joke, and people have been laughing.`,
          `${T} asked after you in ${hood} on Thursday, very politely, on ${his(s.taker)} way out of what was going to be your job.`,
          `You read about ${J} in ${hood} in the newspaper, on the tram. You'd been going to do it on Saturday. Everybody says ${t}, and ${t} isn't saying anything, and has a new coat.`,
        ]);
        return `${said} ${many} ${s.from.id === p.id ? 'Your men are waiting to see what you do.' : `${nm(s.from)} has heard, and wants to know what you were waiting for.`}`;
      },
      options: (c, x) => {
        const s = sides(c, x), p = me(c);
        if (!s) return [opt('let', 'Leave it')];
        const b = judge(c, s), lead = s.from.id === p.id;
        return [
          opt('word', lead ? `Go and see ${first(s.taker)}` : `Ask ${first(s.from)} to have a word`, `${pct(wordOdds(c, s.from, s.taker))} that ${he(s.taker)} keeps off your work for a year. If it fails, everybody knows you asked.`),
          opt('back', `Take one of ${his(s.taker)}`, `One of ${first(s.taker)}'s jobs goes on your table. Do it, and ${he(s.taker)} will be the one who is sore.`),
          ...(b ? [opt('up', `Take it to ${nm(b)}`, `${pct(bossOdds(c, b, s))} that ${he(b)} rules for you and makes ${first(s.taker)} pay. ${first(s.taker)} will hold it against you either way.`)] : []),
          opt('let', 'Let it go', lead ? 'It costs nothing today. Your crew thinks less of you for it.' : 'It costs nothing today.'),
        ];
      },
      auto: () => 'word',
      resolve: (c, x, k) => {
        const s = sides(c, x), p = me(c);
        if (!s) return gone;
        const lead = s.from.id === p.id, T = first(s.taker);
        if (k === 'word') {
          const who = lead ? 'You' : first(s.from);
          if (c.rng.chance(wordOdds(c, s.from, s.taker))) {
            settle(c.w, s.x, 0.4, 365); bump(c.w, s.from.id, 2);
            return `${who} found ${T} at the barber's with a hot towel on ${his(s.taker)} face, and sat down in the next chair. ${T} said it was a misunderstanding. ${He(s.taker)} paid for both shaves, and ${his(s.taker)} crew will stay off your work for a year.`;
          }
          s.x.sore = Math.min(100, s.x.sore + 8);
          return `${who} went to see ${T}, who listened to all of it and then asked whose name was on the job. Nobody's name was on the job. ${T}'s crew had the story by supper.`;
        }
        if (k === 'back') {
          const j = meantJob(c, s.taker);
          return j ? `You asked around about what ${T} had coming up, and somebody who doesn't like ${him(s.taker)} told you. It's on your table: ${jobNoun(j.def)}. ${T} thinks ${he(s.taker)} is doing it next week.` : `You asked around about what ${T} had coming up. Nothing worth stealing, this month.`;
        }
        if (k === 'up') {
          const b = judge(c, s);
          if (!b) return gone;
          remember(c.w, s.taker.id, p.id, { kind: 'slight', act: 'went_over_head', w: 8 });
          if (c.rng.chance(bossOdds(c, b, s))) {
            const n = Math.min(owed(c, takenLately(c.w, s.x)), Math.max(0, Math.round(s.taker.wealth)));
            s.taker.wealth -= n; if (n) ledger(c, `what ${nm(s.taker)} paid for your work`, n);
            settle(c.w, s.x, 0.15, 540); bump(c.w, s.from.id, 4);
            return `${nm(b)} had the two of you in and let ${T} talk first, and go on talking. Then ${he(b)} said the work was yours. ${n ? `${T} counted out ${cash$(n)} on the tablecloth, in small bills, slowly.` : `${T} had no money on ${him(s.taker)}, and turned out ${his(s.taker)} pockets to show it.`} ${He(s.taker)} didn't stay for coffee.`;
          }
          s.x.sore = Math.min(100, s.x.sore + 10);
          remember(c.w, s.from.id, b.id, { kind: 'slight', act: 'let_it_ride', w: 7 });
          return `${nm(b)} heard you out with ${his(b)} eyes on the ball game. A job belongs to the man who does it, ${he(b)} said. ${T} laughed at that, and went on laughing after everybody had stopped.`;
        }
        bump(c.w, s.from.id, -3);
        return `You let it go. ${T} nodded to you at the club on Friday, very friendly, and the whole room saw ${him(s.taker)} do it.`;
      },
    },
    work_mine: {
      title: (c, x) => `${first(c.w.people[Number(x.from)])} wants to talk about ${his(c.w.people[Number(x.from)])} work`,
      text: (c, x) => {
        const s = sides(c, x);
        if (!s) return gone;
        return `“I had a man sitting in a car for three nights,” ${nm(s.from)} says. “Three nights. He goes in, and there's nothing there, because you were there Monday.” ${He(s.from)} has a list, on the back of a menu: ${times(takenLately(c.w, s.x))} in two years that were ${theirs(s.from)} and went to your crew. ${He(s.from)} hasn't taken ${his(s.from)} coat off.`;
      },
      options: (c, x) => {
        const s = sides(c, x), n = s ? owed(c, takenLately(c.w, s.x)) : 0, short = me(c).wealth < n;
        return [
          { ...opt('pay', `Give ${s ? him(s.from) : 'him'} an end of it (${cash$(n)})`, 'It closes the matter.', short ? 'You do not have it.' : undefined), off: short },
          opt('sorry', '“It won\'t happen again”', 'Most of it blows over. If it does happen again, he will remember you said that.'.replace('he will', `${s ? he(s.from) : 'he'} will`)),
          opt('brush', '“Then be quicker”', `Your crew will love it. ${s ? first(s.from) : 'He'} won't, and ${s ? he(s.from) : 'he'} may start on yours.`),
        ];
      },
      auto: () => 'sorry',
      resolve: (c, x, k) => {
        const s = sides(c, x), p = me(c);
        if (!s) return gone;
        const F = first(s.from);
        if (k === 'pay') {
          const n = owed(c, takenLately(c.w, s.x));
          if (p.wealth < n) return 'You went through your pockets, and it was not there.';
          ledger(c, `an end for ${nm(s.from)}, for ${his(s.from)} work`, -n); s.from.wealth += n;
          settle(c.w, s.x, 0.1, 180);
          remember(c.w, s.from.id, p.id, { kind: 'esteem', act: 'fair_end', w: 8 });
          return `You counted out ${cash$(n)}. ${F} counted it again, folded the menu, and took ${his(s.from)} coat off after all. ${He(s.from)} had the veal.`;
        }
        if (k === 'sorry') {
          s.x.sore *= 0.6; s.x.mine = undefined;
          return `${F} looked at you for a while and then shook your hand. ${He(s.from)} left the menu on the table, with the list facing up.`;
        }
        s.x.sore = Math.min(100, s.x.sore + 15);
        remember(c.w, s.from.id, p.id, { kind: 'slight', act: 'took_our_work', w: 9 });
        bump(c.w, s.taker.id, 3);
        return `Somebody at the bar laughed. ${F} buttoned ${his(s.from)} coat, all the way up, and asked the bartender what your crew was drinking. Then ${he(s.from)} walked out without paying for it.`;
      },
    },
    work_rule: {
      title: (c, x) => `${first(c.w.people[Number(x.from)])} and ${first(c.w.people[Number(x.taker)])} want a ruling`,
      text: (c, x) => {
        const s = sides(c, x);
        if (!s) return gone;
        return `${evMonth(c)}. ${nm(s.from)} is at your table, and ${nm(s.taker)} is at the other end of it with ${his(s.taker)} hat on. ${times(takenLately(c.w, s.x)).replace(/^./, (m) => m.toUpperCase())} in two years, ${first(s.from)} says, that ${his(s.from)} crew had put aside and ${first(s.taker)}'s crew did. ${first(s.taker)} says a job isn't a parking space. They both look at you. Whatever you say, the other capos will know it by tonight.`;
      },
      options: (c, x) => {
        const s = sides(c, x);
        if (!s) return [opt('leave', 'Leave it')];
        const F = first(s.from), T = first(s.taker);
        return [
          opt('line', 'Draw a line between them', `${pct(rulingOdds(c.w, me(c), s.x))} that they both keep to it. Nobody is offended.`),
          opt('from', `Rule for ${F}`, `It stops. ${T} will hold it against you.`),
          opt('taker', `Rule for ${T}`, `${T} is pleased. ${F} loses the work and the argument, and may start thinking about a house of ${his(s.from)} own.`),
          opt('leave', 'Tell them to sort it out', 'They won\'t.'),
        ];
      },
      auto: () => 'line',
      resolve: (c, x, k) => {
        const s = sides(c, x), p = me(c);
        if (!s) return gone;
        const F = first(s.from), T = first(s.taker);
        if (k === 'line') {
          if (c.rng.chance(rulingOdds(c.w, p, s.x))) {
            settle(c.w, s.x, 0.25, 540);
            const back = pairOf(c.w, s.from.id, s.taker.id); if (back) settle(c.w, back, 0.25, 540);
            c.w.metrics.workRuled = (c.w.metrics.workRuled ?? 0) + 1;
            return `You had a street map brought from the car and drew on it with ${F}'s pencil. This side, that side. They argued about one laundromat for forty minutes, and then they shook hands on it.`;
          }
          s.x.sore = Math.min(100, s.x.sore + 5);
          return `You drew them a line down the middle of a street map. By the end of the month ${T}'s crew had been seen on the wrong side of it twice, and the map was under a leg of the pool table.`;
        }
        if (k === 'from') {
          settle(c.w, s.x, 0.1, 730);
          remember(c.w, s.from.id, p.id, { kind: 'esteem', act: 'listened', w: 8 });
          remember(c.w, s.taker.id, p.id, { kind: 'slight', act: 'ruled_against', w: 14 });
          return `You said the work was ${F}'s. ${T} put ${his(s.taker)} hands up, very reasonable, and then sat there for an hour peeling the label off a bottle.`;
        }
        if (k === 'taker') {
          s.x.sore = Math.min(100, s.x.sore + 12);
          remember(c.w, s.taker.id, p.id, { kind: 'esteem', act: 'listened', w: 8 });
          remember(c.w, s.from.id, p.id, { kind: 'slight', act: 'ruled_against', w: 18 });
          return `You said a job belongs to whoever gets there. ${T} had the decency not to smile until ${he(s.taker)} was outside. ${F} thanked you for your time.`;
        }
        s.x.sore = Math.min(100, s.x.sore + 8);
        remember(c.w, s.from.id, p.id, { kind: 'slight', act: 'let_it_ride', w: 9 });
        return `You told them they were grown men. ${F} looked at the tablecloth. They went out by different doors, and there is only one door, so ${T} waited in the kitchen.`;
      },
    },
  });
}
