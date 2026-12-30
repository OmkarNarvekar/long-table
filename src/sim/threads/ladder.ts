// The ladder. Two stories the player lives through on his way up, each told as a run of scenes rather than a number
// going over a line: the oath (associate to soldier) and the race for a capo's chair (soldier to capo). They sit on
// top of the real rules, the oath's five questions in oath.ts and the seat-filling in outfits.ts, and give the man
// something to do about each one. Above the capos the chair goes by rank and the boss's word (see outfits.ts).
import { wantsChair } from '../crews';
import { yearOf } from '../calendar';
import type { Outfit, Person, Thread, World } from '../types';
import { age, has, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { first, he, him, nm, rankWord, He, his, theirs } from '../text';
import { capoWant, fillSeat, members, scoreFor } from '../outfits';
import { booksShut, madeChecks, missing, OATH_AGE, proved, voucherFor } from '../oath';
import { booksOpen } from '../family';
import { startScheme } from '../schemes';
import { endWord, wordOn } from '../talk/word';
import { addHeat } from '../law';
import { bond, esteem, owes, price, slight } from '../scenekit';
import { bump, close, go, isMe, live, me, num, openThread, per, registerArc, say, vary, type Arc, type Beat, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const outfitOf = (w: World, t: Thread): Outfit | undefined => (t.outfit !== undefined ? w.outfits[t.outfit] : undefined);

// ---------------------------------------------------------------- the oath

/** The made man who has his eye on the player: the one he started with, else the man who would put his name up. */
function elder(c: Ctx, t: Thread, o: Outfit, p: Person): Person | undefined {
  const x = per(c.w, t.c);
  if (x && isAlive(x) && x.outfitId === o.id && x.rank !== 'associate' && x.rank !== 'none' && x.id !== p.id) return x;
  return voucherFor(c.w, o, p);
}
const afterDeed = (c: Ctx, t: Thread, p: Person) => go(c, t, proved(p) ? 'sponsor' : 'deed', [30, 70]);

/** The associates who are ahead of this one for the next night the books open, best first. */
function aheadOf(c: Ctx, o: Outfit, p: Person): Person[] {
  const { w } = c;
  const ready = (q: Person) => madeChecks(w, o, q).every((k) => k.ok || k.key === 'books');
  return members(w, o).filter((q) => q.rank === 'associate' && q.id !== p.id && age(w, q) >= OATH_AGE && q.sex === 'm' && ready(q) && scoreFor(w, o, q) > scoreFor(w, o, p)).sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
}

const oath: Arc = {
  kind: 'oath', noun: 'The oath', cap: 1,
  name: () => 'The oath',
  line: (c, t) => {
    const p = me(c), o = outfitOf(c.w, t);
    if (!p || !o) return 'You are an associate. A man is made when the table says so, and not a day before.';
    const lack = missing(madeChecks(c.w, o, p));
    if (!lack.length) return 'You have everything the oath asks. The rest is the old man and his calendar and his digestion.';
    return `Still wanted: ${lack.join(', ')}.`;
  },
  mine: () => true,
  over: (c, t) => {
    const p = me(c);
    if (!p || p.id !== t.a || !isAlive(p)) return 'passed';
    if (p.rank !== 'associate') return p.rank === 'none' ? 'left' : 'made';
    if (p.outfitId !== t.outfit) return 'left';
    return undefined;
  },
  seed: (c) => {
    const { w } = c;
    const p = me(c);
    if (!p || !isAlive(p) || p.rank !== 'associate' || p.outfitId === null || live(w, 'oath').length) return;
    if (age(w, p) < 17) return;
    const o = w.outfits[p.outfitId];
    if (!o || o.dissolved) return;
    const m = voucherFor(w, o, p);
    openThread(c, 'oath', { a: p.id, c: m?.id, outfit: o.id, stage: 'notice', wait: [25, 60] });
  },
  beat: (c, t) => {
    const { w } = c;
    const p = per(w, t.a), o = outfitOf(w, t);
    if (!p || !o) return undefined;
    const m = elder(c, t, o, p);
    const checks = madeChecks(w, o, p);
    const lack = checks.filter((k) => !k.ok);
    const who = m ? nm(m) : 'The old men';
    if (t.stage === 'notice') {
      const opts: TOpt[] = [
        { key: 'errands', label: 'Run his errands before he asks', hint: 'A man who carries things is seen carrying them. It costs you nothing but your pride, and pride is cheap.', w: 3,
          run: (c2) => {
            if (m) bond(c2.w, m, p, 'ran_errands', 8);
            p.standing += 1; afterDeed(c2, t, p);
            return `You carried the envelope, fetched the car, and stood outside a door in the rain for two hours with water running down your collar. Nobody thanked you. That was the thanks.`;
          } },
        { key: 'ask', label: 'Ask him straight what a man in your place has to do', hint: 'It shows nerve. Some old men like that. Some of them hit you for it.', w: 2,
          run: (c2) => {
            if (m) { if (has(m, 'proud') || has(m, 'oldschool')) slight(c2.w, m, p, 'asked_too_soon', 5); else esteem(c2.w, m, p, 'asked_straight', 8); }
            afterDeed(c2, t, p);
            const said = lack.length ? `${lack.map((k) => k.note).join(' ')}` : 'You have it all, he says. The rest is the calendar.';
            return `${m ? first(m) : 'The old man'} looked you over the way a man looks at a horse he hasn't decided to buy, and pulled a toothpick from his vest. "Five things," he said. "A name. A deed. A made man to say yours. Time served. And the books open, which isn't up to either one of us." ${said}`;
          } },
        { key: 'quiet', label: 'Say nothing and keep working', hint: 'Slow and safe. Nobody can say you pushed. Nobody can say you did anything.', w: 1,
          run: (c2) => { p.standing += 1; go(c2, t, proved(p) ? 'sponsor' : 'deed', [50, 90]); return 'You kept your head down, which is a skill. Some of the older men noticed, and one of them lifted his glass at you across the room, an inch.'; } },
      ];
      return {
        stamp: 'THE LADDER', art: 'table', me: true, title: `${m ? first(m) : 'A made man'} has said your name`,
        text: vary(t, 'n', [
          `${who} was heard saying your name on the club steps, between a cigar and a cough. Nobody who heard it will repeat it. Nobody ever does. That's how a name gets worth repeating. ${m ? `${first(m)} is made, and the men round ${him(m)} shut up when ${he(m)} talks.` : ''}`,
          `You weren't meant to hear it, so naturally it was meant. ${who} told a table of made men that you were "a kid who turns up." There's worse to be said about a fellow in your position, and not a lot better.`,
        ]),
        opts,
      };
    }
    if (t.stage === 'deed') {
      const pres = skill(p, 'presence'), nerve = skill(p, 'nerve'), cun = skill(p, 'cunning'), disc = skill(p, 'discretion');
      const tried = num(t, 'tries');
      const mk = (key: string, label: string, hint: string, odds: number, basis: string, win: string, lose: string, effect: (c2: Ctx) => void, heat = 0): TOpt => ({
        key, label, hint, w: key === 'collect' ? 3 : 1, facts: { odds, basis, good: 'a deed the street can point to', bad: 'nothing to point to, and a little less standing' },
        run: (c2) => {
          if (dice(c2, odds)) {
            p.proved = c2.w.day; p.standing += 4; effect(c2); if (heat) addHeat(p, heat);
            if (m) esteem(c2.w, m, p, 'did_the_job', 10);
            go(c2, t, 'sponsor', [20, 50]);
            return win;
          }
          bump(t, 'tries', 1); p.standing -= 1; if (heat) addHeat(p, heat / 2);
          go(c2, t, 'deed', [35, 70]);
          return lose;
        },
      });
      const opts: TOpt[] = [
        mk('collect', 'Collect from the men who have been dodging the envelope', 'Presence. Quiet, if it works.', pct(0.5 + (pres - 8) * 0.035 + (nerve - 8) * 0.015), `Presence ${pres}`,
          'Three men paid who had sworn they wouldn\'t. By Friday the others had heard, and paid too, and one of them tried to give you a ham. The envelope was fat. Somebody said your name at the table without being asked.',
          'You asked, and a man laughed in your face in his own shop, under a picture of the Pope. You left without the money. By evening it had gone round. Nobody laughed to your face after that, which was worse.', (c2) => { p.rep.menace = Math.min(100, p.rep.menace + 3); }),
        mk('message', 'Carry a message across the river and bring back an answer', 'Cunning and discretion. A message nobody may read.', pct(0.5 + (cun - 8) * 0.03 + (disc - 8) * 0.03), `Cunning ${cun}, discretion ${disc}`,
          'You said the words as you were given them and not one more, and carried the answer back in your head like a hot dish. It was the right answer. The man who sent you said only that he would remember, and he lit your cigarette.',
          'The man at the other end read you well, or the message badly. You came back with half an answer and a look. It will be said that you talk too much, or too little. Either way it will be said, over lunch.', (c2) => { p.rep.cunning = Math.min(100, p.rep.cunning + 3); }),
        mk('heavy', 'Be the one who goes in when it has to be loud', 'Nerve. It will be talked about, and the law may talk about it too, with a notebook.', pct(0.5 + (nerve - 8) * 0.045), `Nerve ${nerve}`,
          'It was loud, and then it was quiet. The man will walk with a stick and tell everybody he fell off a ladder. Nobody had to be told who was sent.',
          'It went badly. He was bigger than the file said, and there was a brother in the next room eating a sandwich. You got out. That is all that can be said for it.', (c2) => { p.rep.menace = Math.min(100, p.rep.menace + 8); }, 8),
      ];
      return {
        stamp: 'THE LADDER', art: 'alley', me: true, title: 'Something to point to',
        text: vary(t, 'd', [
          `${who} puts it plain. Nobody gets made for being liked. When your name comes up at the table, somebody has to say what you did, and it has to be a fact and not a story. "What you'd do is no good to me," he says. "What did you do?"${tried ? ` You've tried ${tried === 1 ? 'once' : `${tried} times`} already, and the table noticed.` : ''}`,
          `There's nothing wrong with you, ${who} says, except nobody can point to anything. You have to do a thing the men can put a name to. He won't say what. He says he'll hear of it either way, he always does.${tried ? ` You tried before. They remember that too.` : ''}`,
        ]),
        opts,
      };
    }
    if (t.stage === 'sponsor') {
      const cands = members(w, o).filter((q) => q.rank !== 'associate' && q.id !== p.id && q.sex === 'm' && !isJailed(w, q)).map((q) => ({ q, l: loyalty(w, q.id, p.id) }))
        .sort((a, b) => b.l - a.l).slice(0, 3);
      const opts: TOpt[] = cands.map(({ q, l }) => {
        const odds = pct(0.3 + l / 45 + (q.id === p.capo ? 0.12 : 0) + (q.id === m?.id ? 0.08 : 0));
        return {
          key: `ask_${q.id}`, label: `Ask ${nm(q)} to put your name up`, hint: `${rankWord(q).charAt(0).toUpperCase()}${rankWord(q).slice(1)}. He thinks ${l >= 12 ? 'well' : l >= 5 ? 'something' : 'little'} of you. He'll want his cut, and a sponsor takes it for years.`, w: q.id === m?.id ? 3 : 2,
          facts: { odds, basis: `${first(q)}'s regard for you is ${l}`, good: `${first(q)} puts your name up and you owe ${him(q)} for it`, bad: 'he says no, and the table hears that you asked' },
          run: (c2) => {
            if (dice(c2, odds)) {
              p.sponsor = q.id; t.c = q.id; bond(c2.w, p, q, 'vouched', 12); bond(c2.w, q, p, 'vouched', 8); owes(c2.w, p, q, 'put_name_up', 10);
              go(c2, t, 'wait', [60, 110]);
              return `${nm(q)} looked at you a long time and said ${he(q)}'d think about it. Three days later ${he(q)} said yes, over a plate of clams. You owe ${him(q)} now, and ${he(q)} knows to the dollar how much.`;
            }
            slight(c2.w, q, p, 'asked_too_soon', 6); p.standing -= 1; bump(t, 'tries', 1);
            go(c2, t, 'sponsor', [60, 100]);
            return `${nm(q)} said it wasn't the moment, in the voice a man uses when it is never going to be the moment. The table'll hear you asked. Wait a while, and ask ${him(q)} another way.`;
          },
        };
      });
      const target = cands[0]?.q;
      opts.push({ key: 'service', label: target ? `Do ${first(target)} a service first` : 'Do the old men a service', hint: 'A man who has been done a favour listens different. It costs some money and some hours.', w: 1,
        run: (c2) => {
          p.wealth = Math.max(0, p.wealth - price(c2.w, 250));
          if (target) { owes(c2.w, target, p, 'a_favour', 10); }
          go(c2, t, 'sponsor', [25, 45]);
          return `${target ? `You found out what ${first(target)} needed done and did it, and never mentioned it afterwards, not even to the cat.` : 'You found something that needed doing and did it.'} A man remembers that. He won't say so.`;
        } });
      opts.push({ key: 'wait', label: 'Let them come to you', hint: 'Patient. Maybe too patient.', w: 0.5, run: (c2) => { go(c2, t, 'sponsor', [80, 140]); return 'You did nothing. That was a decision, and some man at the table noticed it was one.'; } });
      return {
        stamp: 'THE LADDER', art: 'church', me: true, title: 'Whose name?',
        text: `Nobody makes himself. A made man has to stand up at the table and put his name next to yours, and if you turn out a fool, his name goes down with you. ${m ? `${nm(m)} knows you best.` : 'You know them all, and none of them well.'} Nobody has told you to ask. Nobody has told you not to. That's a sign, one way or the other.`,
        opts,
      };
    }
    // the wait: everything is in hand but the calendar and the old man's mood. It comes round every half year or so, and
    // each time it is a different half year
    const ahead = aheadOf(c, o, p);
    const shut = booksShut(w, o);
    const sp = per(w, p.sponsor);
    const n = num(t, 'waits');
    const pickN = <T,>(xs: T[]): T => xs[n % xs.length];
    const next = (c2: Ctx) => { bump(t, 'waits', 1); go(c2, t, 'wait', [150, 240]); };
    const opts: TOpt[] = [
      { key: 'useful', label: 'Make yourself useful to the boss', hint: 'He decides who stands beside him. A useful man gets noticed.', w: 3,
        run: (c2) => {
          const b = per(c2.w, o.boss); if (b) esteem(c2.w, b, p, 'useful', 8); p.standing += 1; next(c2);
          const hb = b ? first(b) : 'The old man';
          return pickN([
            `You took the long errand, the one nobody wanted, to a town with one road and a dog, and you did it well. ${hb} said nothing. He looked up from his coffee when you came in, which he doesn't do for everyone.`,
            `A funeral, a Tuesday, and a widow who needed a car and a man to stand near the door. You were the man. ${hb} didn't thank you. He asked after your mother, which is the same thing and costs more.`,
            `${hb}'s driver was sick for a week and you drove. You learned where the old man goes when he doesn't say, and the name of the woman, and you told nobody. He knows you didn't.`,
            `You stood at a christening that was none of your business and shook forty hands and ate a cannoli the size of a shoe. By the end of it ${hb} had your name right without being prompted.`,
          ]);
        } },
      { key: 'press', label: 'Press your sponsor to speak to the boss', hint: shut ? 'The books are shut. It won\'t help, and he\'ll know why you came.' : 'A sponsor who gets asked too often stops being a friend.', w: 1,
        run: (c2) => {
          if (sp) { if (shut) slight(c2.w, sp, p, 'pressed', 6); else esteem(c2.w, sp, p, 'pressed', 3); }
          next(c2);
          if (!sp) return 'There was nobody to press, and you stood in the street a while.';
          return shut
            ? pickN([
              `${first(sp)} heard you out. ${He(sp)} reminded you the books aren't ${theirs(sp)} to open, and that a man who counts other men's calendars isn't busy enough. ${He(sp)} suggested you find something to do with your hands.`,
              `${first(sp)} let you finish, and then asked if anybody had sent for you. Nobody had. ${He(sp)} said nothing else, and went on eating ${his(sp)} eggs.`,
            ])
            : pickN([
              `${first(sp)} heard you out. ${He(sp)} said ${he(sp)}'d find a moment. Men say that.`,
              `${first(sp)} looked at ${his(sp)} watch, which is ${his(sp)} way of saying a thing isn't nothing. ${He(sp)} said ${he(sp)}'d find the right morning.`,
            ]);
        } },
      { key: 'ride', label: 'Wait, and work', hint: 'Nothing changes but the calendar.', w: 2,
        run: (c2) => {
          next(c2);
          return pickN([
            'The months went. You worked. Your feet hurt.',
            'It rained for most of a month, and then it didn\'t. Somebody in another crew was made, and was sick from the joy of it in the gutter after. You went home.',
            'You kept the books of the corner, and the corner kept you. A man who watches the calendar never gets made, the old men say. You looked at it twice a day, three times on Sundays.',
          ]);
        } },
    ];
    return {
      stamp: 'THE LADDER', art: 'table', me: true,
      title: n === 0 ? (lack.length ? 'The time it takes' : 'Everything but the date') : pickN(['Still waiting', 'The books and the calendar', 'A long half year', 'The old men are in no hurry', 'Somebody else\'s suit', 'Another birthday', 'Nobody has said no', 'The same chair by the door', 'They had a dinner on Tuesday']),
      text: `${n === 0 ? '' : pickN([
        '', 'You carried in the coffee again, and nobody looked up. ', 'It has been half a year since anybody mentioned it, and you\'ve counted. ', 'Your mother has stopped asking. ', 'A man you came up with has bought a suit for it, and hasn\'t been asked either. ',
        'You had a birthday. Two of them remembered, and one of them owed you money. ', 'You drove past the restaurant where they do it. The lights were off. ', 'They sent you out for cigars in the middle of a sentence, and you walked slowly, and it was over when you got back. ',
        'There was a dinner on Tuesday, and you parked the cars. ', 'Somebody\'s nephew asked you what you were waiting for. You told him the tram. ',
      ])}${lack.length ? `What is still wanted: ${missing(checks).join(', ')}. ` : 'You have the name, the deed, the sponsor and the years. '}${booksShut(w, o) ? (!booksOpen(w, o) ? 'The Commission has the books shut, and everybody knows it, and everybody pretends not to.' : 'The books were opened not long ago and are shut again, like a mouth.') : 'The books are open.'} ${ahead.length ? `${ahead.slice(0, 2).map(nm).join(' and ')} ${ahead.length > 1 ? 'are' : 'is'} ready too, and stand${ahead.length > 1 ? '' : 's'} ahead of you in the old man's mind.` : 'Nobody who is ready stands ahead of you.'} A night is held when the old man says so, and not before. ${sp ? `${nm(sp)} has your name in ${his(sp)} pocket.` : ''}`,
      opts,
    };
  },
  acts: (c, t) => {
    const p = per(c.w, t.a), o = outfitOf(c.w, t);
    if (!p || !o) return [];
    const m = elder(c, t, o, p);
    return [{
      key: 'ask', label: m ? `Ask ${first(m)} where you stand` : 'Ask where you stand', hint: 'He tells you what is missing and what he thinks of your chances. 1h.', hours: 1,
      run: (c2) => {
        const checks = madeChecks(c2.w, o, p);
        const lack = checks.filter((k) => !k.ok);
        return `${m ? `${first(m)} counted it off on ${his(m)} fingers` : 'It was counted off for you'}. ${checks.map((k) => `${k.label}: ${k.ok ? 'yes' : 'no'}. ${k.note}`).join(' ')} ${lack.length ? '' : 'He said it was only a matter of the date, and winked, which he does not do.'}`;
      },
    }];
  },
};
registerArc(oath);

// ---------------------------------------------------------------- the race for a capo's chair

const fit = (o: Outfit, p: Person) => (o.kind === 'family' ? p.traits.includes('made') : p.heritage === o.heritage);
/** Made men who could have the chair, best first, the player left out. */
function rivalsFor(c: Ctx, o: Outfit, p: Person): Person[] {
  return members(c.w, o).filter((q) => q.rank === 'soldier' && q.id !== p.id && wantsChair(c.w, q) && q.sex === 'm' && age(c.w, q) >= 21 && fit(o, q) && !isJailed(c.w, q)).sort((a, b) => scoreFor(c.w, o, b) - scoreFor(c.w, o, a));
}
const eligible = (c: Ctx, o: Outfit, p: Person) => p.rank === 'soldier' && p.sex === 'm' && age(c.w, p) >= 23 && p.standing >= 20 && fit(o, p) && (p.joined === undefined || c.w.day - p.joined >= 3 * 365) && !isJailed(c.w, p);

/** Asked by the quarterly oath-and-seat round: is somebody's chair being fought for, so that the old man should not fill it yet? */
/** The old man stops guarding a chair for a race after this many days, and fills it himself. A race of five letters runs about 110 to 220 days, each rounded up to the monthly turn, so 4 to 8 months is normal. */
export const RACE_DAYS = 330;
/** The longest a race is let to run at all, for one that has stalled (the player in prison, say, or an old save). */
export const RACE_MAX = 365;
/** The most days a race may stand on one stage. A healthy stage takes about two months. */
export const RACE_STALL = 150;

export function holdsSeat(c: Ctx, o: Outfit, capos: number, want: number): boolean {
  const { w } = c;
  const p = me(c);
  if (capos >= want) return false;
  const t = live(w, 'race').find((x) => x.outfit === o.id);
  if (t) return w.day - t.since < RACE_DAYS;
  if (!p || !isAlive(p) || p.outfitId !== o.id || !eligible(c, o, p) || w.player.auto) return false;
  const last = w.player.marks?.['race:last'];
  if (last !== undefined && w.day - last < 540) return false;
  if ((w.player.cool?.['no:capo'] ?? 0) > w.day) return false;      // he has said he does not want one
  const field = rivalsFor(c, o, p);
  if (field.length < 1) return false;
  // a man who is not among the three the table is talking about does not get a race; the old man simply fills the chair
  if (field.filter((q) => scoreFor(w, o, q) > scoreFor(w, o, p)).length > 2) return false;
  const [r1, r2] = field;
  openThread(c, 'race', { a: p.id, b: r1.id, outfit: o.id, stage: 'whisper', wait: [20, 45], vars: { r2: r2?.id ?? -1, marks: 0, m1: 0, m2: 0 } });
  return true;
}

const rivalsOf = (c: Ctx, t: Thread): Person[] => [per(c.w, t.b), per(c.w, num(t, 'r2', -1))].filter((q): q is Person => !!q && isAlive(q) && q.rank === 'soldier' && q.outfitId === t.outfit);
const shove = (c: Ctx, t: Thread, lo: number, hi: number) => { const rs = rivalsOf(c, t); if (rs[0]) bump(t, 'm1', c.rng.int(lo, hi)); if (rs[1]) bump(t, 'm2', c.rng.int(lo, hi)); };
const toldTo = (t: Thread) => (t.c !== undefined ? t.c : undefined);

const STAGES = ['whisper', 'patron', 'move', 'test', 'choice'];
const NEXT: Record<string, string> = {
  whisper: 'Next you decide how to be heard.', patron: 'Next you choose who speaks for you.', move: 'Next a rival makes his move, and you answer it.',
  test: 'Next the old man sets you a task.', choice: 'Next the old man gives the chair.',
};
/** Where the race stands and what comes next, said plainly. */
function where(c: Ctx, t: Thread): string {
  const days = Math.max(0, t.next - c.w.day);
  const n = STAGES.indexOf(t.stage) + 1;
  const letter = c.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id);
  return `Step ${n} of 5. ${letter ? 'A letter is waiting on your desk.' : days <= 7 ? 'The next turn is within a week.' : `The next turn is in about ${days < 11 ? 'a week' : `${Math.round(days / 7)} weeks`}.`} ${NEXT[t.stage] ?? ''}`;
}

/** For the card on the Threads page: how far along the race is, in place of a heat word that would always read quiet. */
export function raceProgress(c: Ctx, t: Thread): { word: string; pct: number } {
  const n = Math.max(1, STAGES.indexOf(t.stage) + 1);
  const days = Math.max(0, t.next - c.w.day);
  const letter = c.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id);
  return { word: `step ${n} of 5${letter ? ', a letter is waiting' : days <= 7 ? ', next turn this week' : `, next turn in about ${days < 11 ? 'a week' : `${Math.round(days / 7)} weeks`}`}`, pct: n * 20 };
}

const race: Arc = {
  kind: 'race', noun: 'The race for a chair', cap: 1,
  name: (c, t) => { const rs = rivalsOf(c, t); return rs.length ? `A capo's chair: you, ${rs.map((r) => first(r)).join(' and ')}` : "A capo's chair"; },
  line: (c, t) => {
    const p = per(c.w, t.a), o = outfitOf(c.w, t);
    if (!p || !o) return '';
    const rs = rivalsOf(c, t);
    const marks = num(t, 'marks');
    return `${rs.length ? `Against ${rs.map(nm).join(' and ')}. ` : ''}You stand ${marks >= 8 ? 'well' : marks >= 2 ? 'fairly' : marks >= -2 ? 'where you stood' : 'worse'} in the old man's mind${t.c !== undefined && per(c.w, t.c) ? `, with ${first(per(c.w, t.c)!)} speaking for you` : ''}. ${where(c, t)}`;
  },
  mine: () => true,
  over: (c, t) => {
    const p = me(c), o = outfitOf(c.w, t);
    if (!p || p.id !== t.a || !isAlive(p)) return 'passed';
    if (!o || o.dissolved) return 'gone';
    if (p.rank !== 'soldier') return p.rank === 'capo' ? 'won' : 'gone';
    // a race that has stood on one stage for five months is going nowhere, whatever the old state says
    if (t.vars.at === undefined) t.vars.at = c.w.day;
    if (c.w.day - num(t, 'at') >= RACE_STALL) return 'stalled';
    // a race that has run past any honest length is let go, whatever stage it is stuck at (an old save can still hold one)
    if (c.w.day - t.since >= RACE_MAX) return 'lapsed';
    if (members(c.w, o).filter((q) => q.rank === 'capo').length >= capoWant(members(c.w, o)) && (t.stage !== 'choice' || c.w.day - t.since >= RACE_DAYS)) return 'filled';
    return undefined;
  },
  beat: (c, t) => {
    const { w } = c;
    const p = per(w, t.a), o = outfitOf(w, t);
    if (!p || !o) return undefined;
    const rs = rivalsOf(c, t);
    const r1 = rs[0], r2 = rs[1];
    if (!r1) return { stamp: 'THE LADDER', art: 'table', me: true, title: 'Nobody to run against', text: 'The men who might have stood for the chair have gone, or been put away, or fallen out of favour. The old man looks across the table at you now, chewing.', opts: [{ key: 'go', label: 'Go to the table', w: 1, run: (c2) => decide(c2, t, 'bow') }] };
    const patron = per(w, toldTo(t));
    const names = rs.map((r) => nm(r)).join(' and ');
    if (t.stage === 'whisper') {
      const capo = per(w, p.capo);
      const field = [p, ...rs].sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
      const place = field.indexOf(p) + 1;
      const opts: TOpt[] = [
        { key: 'quiet', label: 'Keep working and say nothing', hint: 'The old man notices a man who doesn\'t beg. It is slow.', w: 3,
          run: (c2) => { bump(t, 'marks', 2); shove(c2, t, 0, 3); go(c2, t, 'patron', [25, 50]); return 'You said nothing and did what you do. A man who doesn\'t ask might be given something. Might.'; } },
        { key: 'loud', label: 'Put your name about', hint: 'Presence. A man who wants it and says so is either brave or a fool, and the club has a bet running on which.', w: 1,
          facts: { odds: pct(0.5 + (skill(p, 'presence') - 8) * 0.04), basis: `Presence ${skill(p, 'presence')}`, good: 'the table starts to say your name with the others', bad: 'you look like a man who is grasping' },
          run: (c2) => {
            const ok = dice(c2, pct(0.5 + (skill(p, 'presence') - 8) * 0.04));
            for (const r of rs) slight(c2.w, r, p, 'angled_for_chair', 5);
            shove(c2, t, 0, 3);
            if (ok) { bump(t, 'marks', 5); go(c2, t, 'patron', [20, 40]); return 'You put it about, lightly, at three tables, and by Sunday your name was on the list the way a name gets on any list: somebody said it first. The others noticed who.'; }
            bump(t, 'marks', -2); go(c2, t, 'patron', [20, 40]);
            return 'You put it about and it came back to you as a joke. A man who wants a chair that bad, they said, ought to have been given a stool. The old man heard the joke too, and laughed at the right place.';
          } },
        { key: 'capo', label: capo ? `Ask ${first(capo)} to speak for you` : 'Ask your capo to speak for you', hint: capo ? `Your capo. He thinks ${loyalty(w, capo.id, p.id) >= 12 ? 'well' : 'something'} of you, and when he talks the table listens.` : 'You have no capo to ask.', w: 2,
          off: !capo || loyalty(w, capo.id, p.id) < 5, req: !capo ? 'No capo' : loyalty(w, capo.id, p.id) < 5 ? `${first(capo)} does not know you well enough` : undefined,
          run: (c2) => {
            if (!capo) return undefined;
            t.c = capo.id; bump(t, 'marks', 3 + Math.round(loyalty(c2.w, capo.id, p.id) / 12)); owes(c2.w, p, capo, 'spoke_for', 10); shove(c2, t, 0, 3); go(c2, t, 'move', [25, 50]);
            return `${nm(capo)} said ${he(capo)}'d mention it, and ${he(capo)} did, at a dinner you weren't at. You owe ${him(capo)} now. ${He(capo)} didn't say so. ${He(capo)} doesn't need to.`;
          } },
      ];
      return {
        stamp: 'THE LADDER', art: 'table', me: true, title: 'A chair at the table',
        text: vary(t, 'w', [
          `The old man has a capo's chair to give, and he hasn't said who gets it, and he's enjoying himself. A capo is a crew, a piece of the street and a place at the Sunday table, and every soldier who can count has been counting. Three names go round the club: yours, and ${names}. The men who count such things put you ${['first', 'second', 'third'][place - 1] ?? 'last'}.`,
          `A chair is open, and for a week nobody has talked about anything else, not the ball game, not the weather, not the dead. ${names} ${rs.length > 1 ? 'are' : 'is'} said to want it. So, by now, do you. By the old man's likely reckoning you stand ${['first', 'second', 'third'][place - 1] ?? 'last'} of those who might get it.`,
        ]),
        opts,
      };
    }
    if (t.stage === 'patron') {
      const high = members(w, o).filter((q) => (q.rank === 'underboss' || q.rank === 'consigliere' || q.rank === 'capo') && q.id !== p.id && q.id !== t.c && !isJailed(w, q))
        .map((q) => ({ q, l: loyalty(w, q.id, p.id) })).sort((a, b) => b.l - a.l).slice(0, 2);
      const gift = price(w, 900);
      const opts: TOpt[] = high.map(({ q, l }) => {
        const odds = pct(0.32 + l / 50 + (q.rank === 'underboss' ? 0.1 : 0));
        return {
          key: `patron_${q.id}`, label: `Ask ${nm(q)} to put your name in front of the old man`, hint: `${rankWord(q).charAt(0).toUpperCase()}${rankWord(q).slice(1)}. ${l >= 10 ? 'He likes you.' : 'He hasn\'t made up his mind about you.'} A good gift goes with the asking (${money(gift)}).`, w: 2,
          facts: { odds, basis: `${first(q)}'s regard is ${l}`, good: 'his word counts for you, and you will owe him for it', bad: 'he declines, and a man who declines remembers being asked' },
          off: p.wealth < gift, req: p.wealth < gift ? money(gift) : undefined,
          run: (c2) => {
            p.wealth -= gift;
            if (dice(c2, odds)) { t.c = q.id; bump(t, 'marks', 4 + Math.round(l / 10)); owes(c2.w, p, q, 'put_name_forward', 10); shove(c2, t, 0, 3); go(c2, t, 'move', [25, 50]); return `${nm(q)} took the envelope like it was a cigar, and put your name in front of the old man the same week. You don't know what ${he(q)} said. You'll learn it by the way things come back.`; }
            bump(t, 'marks', -1); slight(c2.w, q, p, 'asked_too_soon', 5); shove(c2, t, 0, 3); go(c2, t, 'move', [25, 50]);
            return `${nm(q)} kept the envelope and kept ${his(q)} counsel. ${He(q)} said ${he(q)}'d think about it. A man who says that is working out how to forget.`;
          },
        };
      });
      opts.push({ key: 'alone', label: 'Ask nobody', hint: 'Your own name. No debts, no favours, no friends to thank.', w: 3, run: (c2) => { shove(c2, t, 1, 4); go(c2, t, 'move', [25, 50]); return 'You asked nobody. If you get it, you owe nobody. If you don\'t, nobody\'s sorry for you either, and you eat alone.'; } });
      return {
        stamp: 'THE LADDER', art: 'envelope', me: true, title: 'Who will speak?',
        text: `The old man decides, but he listens, mostly to whoever sits nearest the gravy. ${patron ? `${nm(patron)} speaks for you already.` : 'Nobody speaks for you yet.'} What the men beside him say about a soldier the week before a chair goes counts for more than anything the soldier ever did. ${high[0] ? `${nm(high[0].q)} is the one he listens to.` : ''}`,
        opts,
      };
    }
    if (t.stage === 'move') {
      const sp = skill(p, 'presence');
      const opts: TOpt[] = [
        { key: 'boss', label: 'Go to the old man yourself and say it plain', hint: 'Presence. A man who comes to the front door with it is hard to turn away.', w: 2,
          facts: { odds: pct(0.5 + (sp - 8) * 0.04), basis: `Presence ${sp}`, good: 'the old man sees who is straight with him', bad: 'you are the one who ran to him' },
          run: (c2) => { if (dice(c2, pct(0.5 + (sp - 8) * 0.04))) { bump(t, 'marks', 4); { const bs = per(c2.w, o.boss); if (bs) esteem(c2.w, bs, p, 'came_to_him', 8); } go(c2, t, 'test', [20, 40]); return `You said it to his face, and he heard you out without moving, with a napkin tucked in his collar. When you finished he asked after your mother. It was the right question.`; } bump(t, 'marks', -3); go(c2, t, 'test', [20, 40]); return 'You said it plain, and he listened, and he said nothing. In the street afterward you couldn\'t tell if it helped. By Friday you could. It hadn\'t.'; } },
        { key: 'answer', label: `Start a quiet plot against ${first(r1)}`, hint: 'A scheme. It takes weeks, and it leaks. It is a long walk from a chair to a grave, but this is where the road starts.', w: 1,
          run: (c2) => { startScheme(c2, 'ruin', p, r1, 'the chair', { noRecruit: true }); bump(t, 'marks', 2); go(c2, t, 'test', [20, 40]); return `You began asking, quietly, where ${first(r1)} is weak: ${his(r1)} debts, ${his(r1)} wife's brother, ${his(r1)} mother's address. It is on the Threads page, with the others, until it is done or it is found out.`; } },
        { key: 'earn', label: 'Put it where it counts: bring in more than he does this month', hint: `It costs ${money(price(w, 400))} to look generous.`, w: 1,
          off: p.wealth < price(w, 400), req: p.wealth < price(w, 400) ? money(price(w, 400)) : undefined,
          run: (c2) => { p.wealth -= price(c2.w, 400); bump(t, 'marks', 3); bump(t, 'm1', -2); go(c2, t, 'test', [20, 40]); return `You put a good envelope on the table on the first of the month and a second one in the church box on the second. The old man likes a man who gives. He likes it better when somebody sees.`; } },
        { key: 'ride', label: 'Let it ride', hint: 'A man shouldn\'t answer every whisper. A man who answers none is said to deserve them.', w: 1,
          run: (c2) => { bump(t, 'marks', -1); bump(t, 'm1', 2); go(c2, t, 'test', [20, 40]); return 'You let it ride. By the end of the month you couldn\'t say if that was dignity or the other thing, and neither could anybody else.'; } },
      ];
      return {
        stamp: 'THE LADDER', art: 'telephone', me: true, title: `${first(r1)} makes ${his(r1)} move`,
        text: vary(t, 'm', [
          `${nm(r1)} has been seen with the old man's driver two evenings running, buying him spaghetti, and a story has gone round the club that you took a short count at the track and kept quiet about it. It's a lie, or half of one. Nobody will say who told it. Everybody knows whose spaghetti it was.`,
          `${nm(r1)} gave a dinner for twelve at the Alhambra on Saturday, with a trio and a cake, and every man at it is a man the old man listens to. You weren't asked. It wouldn't matter if the chair weren't open. It's open.`,
          `Somebody told the table that ${first(r1)} would make a better capo, because ${he(r1)} has a wife and a house and you have neither, or both, depending who's talking. The men who say these things never get named. ${r2 ? `${first(r2)}, meanwhile, says nothing whatever, and that's a move too, and a smart one.` : ''}`,
        ]),
        opts,
      };
    }
    if (t.stage === 'test') {
      const cun = skill(p, 'cunning'), nerve = skill(p, 'nerve');
      const sum = price(w, 3000);
      const mk = (key: string, label: string, hint: string, odds: number, basis: string, win: string, lose: string, heat: number, mark: number, wt: number): TOpt => ({
        key, label, hint, w: wt, facts: { odds, basis, good: 'the old man hears you did it well', bad: 'he hears you did it badly, or loudly' },
        run: (c2) => { if (dice(c2, odds)) { bump(t, 'marks', mark); shove(c2, t, 0, 4); go(c2, t, 'choice', [10, 22]); return win; } bump(t, 'marks', -3); addHeat(p, heat); shove(c2, t, 0, 4); go(c2, t, 'choice', [10, 22]); return lose; },
      });
      return {
        stamp: 'THE LADDER', art: 'car', me: true, title: 'The old man sends for you',
        text: `The old man doesn't call it a test. He says a local on the east side is ${money(sum)} short on what it owes, the man who runs it is some cousin of somebody's wife, and he wants it settled by the first of the month with no names in the newspapers. He tells you. He tells ${names}, in a different room each, with a different glass of wine. Whoever brings it back with the least noise has something to say at the table.`,
        opts: [
          mk('guile', 'Settle it with a word and a favour', 'Cunning. Nobody hurt and nobody the wiser.', pct(0.5 + (cun - 8) * 0.04), `Cunning ${cun}`,
            `You found the cousin's wife's brother, who owed a favour, and the cousin found the money by the end of the week, with apologies. The old man got his envelope and nobody said how.`, `You talked and they talked back, louder. The money didn't come, and the cousin's wife told her sister, who told the butcher. The old man'll have heard how it went before you did.`, 6, 6, 3),
          mk('weight', 'Send a message that does not need words', 'Nerve. It works, and people talk about it.', pct(0.5 + (nerve - 8) * 0.045), `Nerve ${nerve}`,
            `The man understood before you finished the sentence. The envelope was whole by Friday, with a little extra, for your trouble. There's no talk. The old man likes that kind of no talk best.`, 'It went louder than it should. A window got broken that nobody meant to break, and the cousin went to a priest and a lawyer on the same day, which is a bad sign for everybody.', 10, 6, 1),
          { key: 'pay', label: 'Pay the shortfall yourself and call it a gift', hint: `${money(sum)}. It is safe, and a man is remembered for a thing like that, once.`, w: 1, off: p.wealth < sum, req: p.wealth < sum ? money(sum) : undefined,
            run: (c2) => { p.wealth -= sum; bump(t, 'marks', 4); const b = per(c2.w, o.boss); if (b) owes(c2.w, b, p, 'covered_the_count', 12); shove(c2, t, 0, 4); go(c2, t, 'choice', [10, 22]); return 'You put the money in an envelope and said it had turned up. The old man looked at the envelope, then at you, and said nothing, and nothing was the right answer.'; } },
        ],
      };
    }
    // the choice
    const opts: TOpt[] = [
      { key: 'bow', label: 'Go to the table, and say nothing', hint: 'It is his to give, and he knows it.', w: 3, run: (c2) => decide(c2, t, 'bow') },
      { key: 'claim', label: 'Tell the old man plainly that you want it', hint: 'It helps only if you are already close. Otherwise you look like a man who can\'t wait for his own birthday.', w: 1, run: (c2) => decide(c2, t, 'claim') },
      { key: 'step', label: `Tell him you will stand behind ${first(r1)}`, hint: 'You will not have it. You will have a friend at the table, and one enemy fewer.', w: 0.2, run: (c2) => decide(c2, t, 'step') },
    ];
    return {
      stamp: 'THE LADDER', art: 'table', me: true, title: 'The old man gives the chair',
      text: `He's made up his mind, or somebody has shown him what he wants to see. The Sunday table is laid for ${members(w, o).filter((q) => q.rank === 'capo' || q.rank === 'underboss' || q.rank === 'consigliere').length + 1}, with an empty place at the end under the good lamp. ${names} will be there. ${patron ? `${nm(patron)} will be there, and says ${he(patron)}'s said ${his(patron)} piece.` : ''} What you do now is small, and everybody will watch you do it.`,
      opts,
    };
  },
  acts: (c, t) => {
    const p = per(c.w, t.a), o = outfitOf(c.w, t);
    if (!p || !o) return [];
    const rs = rivalsOf(c, t);
    const heard = t.vars.heard === t.stage;
    return [{
      key: 'up', label: 'Make sure the old man has heard your name', hint: heard ? 'Done for this step: your name is already up, and saying it again does nothing.' : 'Once a step. Brings the next turn forward to within a week. 1h.', hours: 1,
      run: (c2) => {
        if (c2.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id)) return 'There is a letter on your desk about it. Answer that first.';
        if (t.vars.heard === t.stage) return `Your name is already up. Nothing more to say until the old man moves. ${where(c2, t)}`;
        t.vars.heard = t.stage;
        if (t.next > c2.w.day + 7) t.next = c2.w.day + 7;
        return `You made sure the right man had heard it, over a coffee, as if by chance. The old man will turn to it within the week. ${where(c2, t)}`;
      },
    }, {
      key: 'count', label: 'Ask a friend where you stand', hint: 'A man at the table tells you who is ahead, and why. 1h.', hours: 1,
      run: (c2) => {
        const field = [p, ...rs].sort((a, b) => scoreFor(c2.w, o, b) - scoreFor(c2.w, o, a));
        const parts = field.map((q, i) => `${i + 1}. ${isMe(c2, q) ? 'You' : nm(q)}: standing ${Math.round(q.standing)}${q.id === p.id ? `, and ${num(t, 'marks') >= 0 ? '' : 'minus '}${Math.abs(num(t, 'marks'))} for how the last months have gone` : ''}.`);
        return `He counted it off for you the way a bookmaker would, licking his thumb. ${parts.join(' ')} The old man's regard counts for ${Math.round((per(c2.w, o.boss) ? loyalty(c2.w, o.boss!, p.id) : 0) * 0.4)} of yours, and the years you've served count for a little more.`;
      },
    }];
  },
};
registerArc(race);

/** The old man decides. Standing and regard first (the same sum as any seat), then what was done in the last weeks. */
function decide(c: Ctx, t: Thread, how: 'bow' | 'claim' | 'step'): string {
  const { w, rng } = c;
  const p = per(w, t.a)!, o = outfitOf(w, t)!;
  const rs = rivalsOf(c, t);
  const marks = num(t, 'marks') + (how === 'claim' ? (loyalty(w, o.boss ?? -1, p.id) >= 10 ? 2 : -2) : 0);
  const field = [{ q: p, s: scoreFor(w, o, p) + marks + rng.gauss() * 3 }, ...rs.map((r, i) => ({ q: r, s: scoreFor(w, o, r) + num(t, i === 0 ? 'm1' : 'm2') + rng.gauss() * 3 }))].sort((a, b) => b.s - a.s);
  let win = field[0].q;
  if (how === 'step') win = rs[0] ?? win;
  // he had promised one of them that he would stand behind him, and then he stood for it himself
  for (const q of rs) { const x = wordOn(w, p.id, 'back', { to: q.id }); if (x && !(how === 'step' && q.id === win.id)) endWord(c, x, 'broken'); }
  const lost = field.map((f) => f.q).filter((q) => q.id !== win.id);
  const last = (w.player.marks ??= {});
  last['race:last'] = w.day;
  fillSeat(c, o, 'capo', win, true);
  if (win.id === p.id) {
    for (const r of rs) remember(w, r.id, p.id, { kind: 'humiliation', act: 'passed_over', w: 12, witnesses: 6 });
    { const bs = per(w, o.boss); if (bs) bond(w, p, bs, 'given_the_chair', 10); }
    close(c, t, 'won', 'The old man gave you the chair.');
    return `The old man named you at the Sunday table, in four words, and went back to his veal. ${lost.map((r) => `${nm(r)} congratulated you with ${his(r)} mouth and nothing else`).join('; ')}. You have a crew now, a street to answer for, and a seat nearer the head of the table than you've ever had. ${t.c !== undefined && per(w, t.c) ? `${nm(per(w, t.c)!)} will want it remembered who spoke for you. ` : ''}It will cost you. It should.`;
  }
  remember(w, p.id, win.id, { kind: 'humiliation', act: 'passed_over', w: how === 'step' ? 4 : 14, witnesses: 6 });
  if (how === 'step') { esteem(w, win, p, 'stood_aside', 12); bond(w, win, p, 'stood_aside', 8); }
  p.standing = Math.max(0, p.standing - (how === 'step' ? 0 : 2));
  close(c, t, how === 'step' ? 'stood aside' : 'lost', `The chair went to ${nm(win)}.`);
  const why = field.length > 1 ? `${nm(win)} had the better of it ${win.standing > p.standing ? 'on standing' : (loyalty(w, o.boss ?? -1, win.id) > loyalty(w, o.boss ?? -1, p.id) ? 'in the old man\'s regard' : 'in the weeks just gone')}.` : '';
  return how === 'step'
    ? `You said you'd stand behind ${first(win)}, and the old man looked at you like a man who has set down something heavy. ${nm(win)} got the chair. ${He(win)}'ll remember who didn't stand in ${his(win)} way. So will the table.`
    : `The old man named ${nm(win)}. ${why} You kissed his cheek, or he kissed yours, you aren't sure which, and you went out and stood on the sidewalk a while. The chair will come round again. A man who loses a chair and doesn't sulk gets the next one.`;
}

// ---------------------------------------------------------------- the road, as the page shows it

export interface RoadLine { label: string; ok: boolean; note: string }
export interface RoadView { rank: string; headline: string; lines: RoadLine[]; notes: string[]; thread?: number }

/** What stands between the player and the next rung, said as plainly as the game knows it. */
export function roadFor(c: Ctx): RoadView | undefined {
  const { w } = c;
  const p = me(c);
  if (!p || !isAlive(p)) return undefined;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const lines: RoadLine[] = [];
  const notes: string[] = [];
  if (!o || p.rank === 'none') return { rank: 'Outside the life', headline: 'You are not in the life. A man gets in through somebody who vouches for him, and you have not got that man yet.', lines, notes };
  const mine = live(w, p.rank === 'associate' ? 'oath' : 'race')[0];
  if (p.rank === 'associate') {
    for (const k of madeChecks(w, o, p)) lines.push({ label: k.label, ok: k.ok, note: k.note });
    const ahead = aheadOf(c, o, p);
    notes.push(ahead.length ? `${ahead.slice(0, 3).map(nm).join(', ')} ${ahead.length > 1 ? 'are' : 'is'} ready as well, and rate${ahead.length > 1 ? '' : 's'} above you. Men are made a few at a time, best first, and the books shut for most of a year after a night.` : 'Nobody who is ready rates above you. The old man holds a night when it suits him.');
    notes.push('After the oath the next rung is a capo\'s chair: a soldier who is made, well thought of, and not too young is looked at when a chair is open.');
    return { rank: rankWord(p), headline: 'Associate to soldier is the oath. There are five things to it, and one of them isn\'t yours to give.', lines, notes, thread: mine?.id };
  }
  if (p.rank === 'soldier') {
    const field = rivalsFor(c, o, p);
    const all = [p, ...field].sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
    const capos = members(w, o).filter((q) => q.rank === 'capo').length, want = capoWant(members(w, o));
    lines.push({ label: 'A chair open', ok: capos < want, note: capos < want ? `The outfit has ${capos} capos and wants ${want}. A chair is being thought about.` : `The outfit has ${capos} capos and wants ${want}. There is no chair until a capo dies, retires or is put away, or the outfit grows.` });
    lines.push({ label: 'Standing', ok: p.standing >= 20, note: `Yours is ${Math.round(p.standing)}. A man below 20 is not looked at.` });
    const b = per(w, o.boss);
    lines.push({ label: "The old man's regard", ok: !!b && loyalty(w, b.id, p.id) >= 8, note: b ? `${nm(b)} thinks ${loyalty(w, b.id, p.id) >= 15 ? 'well' : loyalty(w, b.id, p.id) >= 5 ? 'something' : 'little'} of you (${loyalty(w, b.id, p.id)}). It counts for a lot.` : 'There is no boss to ask.' });
    lines.push({ label: 'Where you rate', ok: all[0]?.id === p.id, note: `${all.indexOf(p) + 1} of ${all.length} made men who could have it. ${all.slice(0, 3).map((q) => `${isMe(c, q) ? 'You' : first(q)} ${Math.round(scoreFor(w, o, q))}`).join(', ')}.` });
    notes.push('A chair goes by standing, the old man\'s regard, your own house if the old man is of it, your wits, your presence and the years served. When a chair is open, you can put your name about, win a patron, answer a rival and take the old man\'s test.');
    notes.push('A soldier does not jump the capos to the top. When a chair above falls empty the capos stand for it first, and standing only decides among men of the same rank.');
    return { rank: 'Soldier', headline: 'Soldier to capo is a chair, and somebody has to leave it empty.', lines, notes, thread: mine?.id };
  }
  const b = per(w, o.boss);
  if (p.rank === 'capo') {
    lines.push({ label: 'Your crew', ok: true, note: `${members(w, o).filter((q) => q.capo === p.id).length} men run with you, and what they earn goes up through you.` });
    lines.push({ label: "The old man's regard", ok: !!b && loyalty(w, b.id, p.id) >= 8, note: b ? `${nm(b)}: ${loyalty(w, b.id, p.id)}.` : 'No boss.' });
    notes.push('The underboss and the consigliere are the old man\'s to name, from the capos. When a boss dies the table stands for the chair: underboss first, then consigliere, then the capos, and standing decides among men of the same rank.');
    return { rank: 'Capo', headline: 'A capo waits for the table to open above him, and makes very sure he is the man everybody looks at.', lines, notes };
  }
  if (p.rank === 'underboss' || p.rank === 'consigliere') {
    notes.push('When the chair falls empty, the table stands for it. The underboss is heir by custom, the consigliere next, then the capos. Standing, backing and blood decide among them. The ones who lose remember.');
    return { rank: rankWord(p), headline: 'The chair is one funeral away, and everybody at the table knows it.', lines, notes };
  }
  return { rank: 'Boss', headline: 'There is nobody above you. There are only the men below, counting your years.', lines, notes };
}

export { he, him, yearOf };
