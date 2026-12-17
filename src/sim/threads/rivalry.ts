// Rivalry: two men of the same outfit who cannot stand each other, or cannot stop competing. A thing is said, the crew
// divides, the capo steps in, and it ends in a handshake, a beating, a transfer or a long cold silence. Most of them are
// between other men and the player hears of them; the ones in his own crew ask him to take a side; the ones he is in are his.
import type { Outfit, Person, Thread, World } from '../types';
import { age, getRel, has, hatred, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { first, nm } from '../text';
import { beating, reconcile } from '../acts';
import { startScheme } from '../schemes';
import { members } from '../outfits';
import { esteem, slight, bond } from '../stories/kit';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, between, vary, type Arc, type Beat, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);

interface Spark { key: string; act: string; kind: 'slight' | 'humiliation' | 'wound'; w: number; third: (a: Person, b: Person) => string; second: (b: Person) => string }
const SPARKS: Spark[] = [
  { key: 'split', act: 'short_split', kind: 'slight', w: 9,
    third: (a, b) => `${nm(a)} says ${nm(b)} shorted him on the split after a job, by a hundred dollars or so. ${nm(b)} says the count was the count.`,
    second: (b) => `${nm(b)} shorted you on the split after the last job. A hundred dollars, or what he calls a count.` },
  { key: 'words', act: 'called_out', kind: 'humiliation', w: 7,
    third: (a, b) => `${nm(b)} called ${nm(a)} a name in front of the whole club, and ${nm(a)} did not answer. That is being talked about too.`,
    second: (b) => `${nm(b)} called you a name in front of the whole club, and you did not answer, because you had not yet decided what you would do.` },
  { key: 'job', act: 'took_his_job', kind: 'slight', w: 10,
    third: (a, b) => `The job that was meant for ${nm(a)} went to ${nm(b)}. Nobody says whose doing it was, which is how everyone knows.`,
    second: (b) => `The job that was meant for you went to ${nm(b)}. Nobody says whose doing it was, which is how you know.` },
  { key: 'girl', act: 'courted_his_girl', kind: 'slight', w: 12,
    third: (a, b) => `${nm(b)} danced twice with the girl ${nm(a)} has been walking out with, at the Elks hall, and she did not seem to mind.`,
    second: (b) => `${nm(b)} danced twice with the girl you have been walking out with, at the Elks hall, and she did not seem to mind.` },
  { key: 'loan', act: 'ducked_a_debt', kind: 'slight', w: 8,
    third: (a, b) => `${nm(b)} owes ${nm(a)} three hundred dollars and has taken to crossing the street.`,
    second: (b) => `${nm(b)} owes you three hundred dollars and has taken to crossing the street.` },
  { key: 'boss', act: 'went_over_head', kind: 'slight', w: 10,
    third: (a, b) => `${nm(b)} took something to the boss that should have gone through ${nm(a)} first. It was noticed that he did.`,
    second: (b) => `${nm(b)} took something to the boss that should have gone through you first. It was noticed that he did.` },
  { key: 'cards', act: 'dealt_from_the_bottom', kind: 'slight', w: 9,
    third: (a, b) => `${nm(a)} says ${nm(b)} deals from the bottom. He said so across the table, with the money still down.`,
    second: (b) => `You saw ${nm(b)} deal from the bottom, and you said so across the table, with the money still down. Nobody has forgotten that you said it.` },
  { key: 'mother', act: 'insulted', kind: 'humiliation', w: 7,
    third: (a, b) => `${nm(b)} made a remark about ${nm(a)}'s mother at a christening, and the priest was standing there.`,
    second: (b) => `${nm(b)} made a remark about your mother at a christening, and the priest was standing right there.` },
];
const FRIENDLY = [
  (a: Person, b: Person, you: boolean) => `${you ? 'You' : nm(a)} and ${nm(b)} came up together, and neither will let the other out-earn him. It started as a joke about who would be made first. It has stopped being one.`,
  (a: Person, b: Person, you: boolean) => `${you ? 'You' : nm(a)} and ${nm(b)} have a bet on everything: who has the better car, who the better tailor, who is asked to the old man's table first. Each says he is winning.`,
];

const outfitOf = (w: World, t: Thread): Outfit | undefined => (t.outfit !== undefined ? w.outfits[t.outfit] : undefined);
const sparkOf = (t: Thread): Spark => SPARKS.find((s) => s.key === t.vars.cause) ?? SPARKS[0];
const principals = (c: Ctx, t: Thread): [Person, Person] | undefined => { const a = per(c.w, t.a), b = per(c.w, t.b); return a && b && isAlive(a) && isAlive(b) ? [a, b] : undefined; };
/** The man who has to settle it: the capo over them, else the boss. */
const settler = (c: Ctx, t: Thread): Person | undefined => { const x = per(c.w, t.c); return x && isAlive(x) && !isJailed(c.w, x) ? x : undefined; };
/** Is the player close enough to be asked to take a side: in the crew of one of them, or the man over them? */
function asked(c: Ctx, t: Thread): boolean {
  const p = me(c), pr = principals(c, t);
  if (!p || !pr || isMe(c, pr[0]) || isMe(c, pr[1]) || p.outfitId !== t.outfit || isJailed(c.w, p)) return false;
  const [a, b] = pr;
  if (p.id === t.c || p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere') return true;
  return (p.capo !== undefined && (p.capo === a.capo || p.capo === b.capo)) || a.capo === p.id || b.capo === p.id || loyalty(c.w, p.id, a.id) >= 20 || loyalty(c.w, p.id, b.id) >= 20;
}
const toneOf = (t: Thread) => String(t.vars.tone ?? 'bitter');
const traitPush = (p: Person, ...ts: string[]) => ts.some((x) => has(p, x)) ? 2 : 0;
/** Blows between two men of one outfit, out the back: a week in bed and a long memory. It is not a deed the whole street answers for,
 *  because the street's own rules for a slap or a beating make a murderous grudge of it, and a quarrel in a crew is not that. */
export function scuffle(c: Ctx, x: Person, y: Person, hard: boolean) {
  y.health = Math.max(5, y.health - c.rng.int(hard ? 8 : 2, hard ? 20 : 6));
  remember(c.w, y.id, x.id, { kind: 'wound', act: 'scuffled', w: hard ? 14 : 8 });
  remember(c.w, x.id, y.id, { kind: 'wound', act: 'scuffled', w: hard ? 6 : 4 });
}

const rivalry: Arc = {
  kind: 'rivalry', noun: 'A rivalry', cap: 7,
  name: (c, t) => { const pr = principals(c, t); return pr ? (isMe(c, pr[0]) ? `You and ${first(pr[1])}` : isMe(c, pr[1]) ? `You and ${first(pr[0])}` : `${first(pr[0])} and ${first(pr[1])}`) : 'A rivalry'; },
  line: (c, t) => {
    const pr = principals(c, t);
    if (!pr) return 'It has run its course.';
    const [a, b] = pr;
    const who = isMe(c, a) ? `You and ${first(b)}` : `${first(a)} and ${first(b)}`;
    if (toneOf(t) === 'friendly') return `${who} are at it again, and the crew enjoys it. ${t.stage === 'prize' ? 'The old man will have to choose.' : 'Neither will give an inch.'}`;
    const sides = num(t, 'sa') + num(t, 'sb');
    return `${who}: ${t.stage === 'spark' ? 'a thing was said, and has not been forgotten' : t.stage === 'sides' ? `the crew has begun to take sides${sides ? `, ${num(t, 'sa')} and ${num(t, 'sb')} of them` : ''}` : t.stage === 'test' ? 'the capo has had enough, and will say so' : 'it is coming to a head'}.`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)) || isMe(c, per(c.w, t.b)),
  over: (c, t) => {
    const pr = principals(c, t);
    if (!pr) return 'one of them is gone';
    if (pr.some((x) => x.outfitId !== t.outfit || x.rank === 'none')) return 'one of them left';
    if (t.stage !== 'prize' && pr.some((x) => isJailed(c.w, x))) return undefined;
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c);
    if (!p || !isAlive(p)) return;
    const live1 = Object.values(w.outfits).filter((o) => !o.dissolved);
    const mine = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    const picks: Outfit[] = [];
    if (mine && rng.chance(0.4)) picks.push(mine);
    const other = live1.filter((o) => o.id !== mine?.id);
    if (other.length && rng.chance(0.12)) picks.push(rng.pick(other));
    for (const o of picks) {
      const here = live(w, 'rivalry').filter((t) => t.outfit === o.id).length;
      if (here >= (o.id === mine?.id ? 3 : 1)) continue;
      const busy = new Set<number>(); for (const t of live(w, 'rivalry')) { busy.add(t.a); if (t.b !== undefined) busy.add(t.b); }
      const m = members(w, o).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && !isJailed(w, q) && age(w, q) >= 18 && !busy.has(q.id));
      if (m.length < 4) continue;
      const pairs: { a: Person; b: Person; h: number; s: number; fr: number }[] = [];
      for (let i = 0; i < 26; i++) {
        const a = rng.pick(m), b = rng.pick(m);
        if (a.id === b.id || (a.rank !== b.rank && !(a.rank === 'associate' && b.rank === 'soldier') && !(a.rank === 'soldier' && b.rank === 'associate'))) continue;
        const h = Math.max(hatred(w, a.id, b.id), hatred(w, b.id, a.id));
        const fr = traitPush(a, 'proud', 'ambitious', 'hotblooded') + traitPush(b, 'proud', 'ambitious', 'hotblooded') + (a.capo === b.capo ? 2 : 0) + (Math.abs(a.standing - b.standing) <= 8 ? 2 : 0) + (a.ambition.kind === 'rise' && b.ambition.kind === 'rise' ? 2 : 0);
        pairs.push({ a, b, h, fr, s: 1 + h * 0.8 + fr });
      }
      const pick = rng.weighted(pairs, (x) => x.s);
      if (!pick || between(w, 'rivalry', pick.a.id, pick.b.id)) continue;
      let { a, b } = pick;
      const mutual = (getRel(w, a.id, b.id)?.f.affection ?? 0) >= 12 && (getRel(w, b.id, a.id)?.f.affection ?? 0) >= 12;
      const friendly = pick.h < 8 && rng.chance(mutual ? 0.7 : 0.22);
      // the one who was wronged is a; if the player is one of them, he is a
      if (isMe(c, b) || (!isMe(c, a) && hatred(w, b.id, a.id) > hatred(w, a.id, b.id))) [a, b] = [b, a];
      const sp = friendly ? undefined : rng.weighted(SPARKS, (s) => s.w);
      const over = (a.capo !== undefined && w.people[a.capo] && isAlive(w.people[a.capo]) ? a.capo : o.boss);
      const t = openThread(c, 'rivalry', { a: a.id, b: b.id, c: over, outfit: o.id, stage: friendly ? 'contest' : 'spark', wait: [25, 70], heat: friendly ? 6 : 14, vars: { tone: friendly ? 'friendly' : 'bitter', cause: sp?.key ?? 'contest', sa: 0, sb: 0 } });
      if (sp) { remember(w, a.id, b.id, { kind: sp.kind, act: sp.act, w: sp.w, witnesses: sp.kind === 'humiliation' ? 3 : 0 }); say(c, t, isMe(c, a) ? sp.second(b) : sp.third(a, b)); }
      else { remember(w, a.id, b.id, { kind: 'esteem', act: 'rivalled', w: 6 }); remember(w, b.id, a.id, { kind: 'esteem', act: 'rivalled', w: 6 }); say(c, t, rng.pick(FRIENDLY)(a, b, isMe(c, a))); }
    }
  },
  beat: (c, t) => {
    const { w } = c;
    const pr = principals(c, t), o = outfitOf(w, t);
    if (!pr || !o) return undefined;
    const [a, b] = pr;
    const boss = settler(c, t);
    const sp = sparkOf(t);
    const you = isMe(c, a);

    // ------------------------------------------------ friendly: a contest the whole crew enjoys
    if (toneOf(t) === 'friendly') {
      const mk = (key: string, label: string, wt: number, text: string, f: (c2: Ctx) => void, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { f(c2); go(c2, t, next, wait); return text; } });
      if (t.stage === 'contest') return { stamp: 'THE CLUB', art: 'cards', title: 'Who is ahead', text: '', opts: [
        mk('a', `${first(a)} had the better month`, 1, `${nm(a)} had the better month, and let it be known. ${nm(b)} paid for the drinks, which was the bet.`, () => { esteem(w, b, a, 'out_earned_him', 4); a.standing += 1; }, 'wager', [30, 60]),
        mk('b', `${first(b)} had the better month`, 1, `${nm(b)} had the better month, and let it be known. ${nm(a)} paid for the drinks, which was the bet.`, () => { esteem(w, a, b, 'out_earned_him', 4); b.standing += 1; }, 'wager', [30, 60]),
        mk('even', 'Neither will say who was ahead', 1, `${nm(a)} and ${nm(b)} each say they were ahead. The crew is making book on it.`, () => heatBy(t, 4), 'wager', [30, 60]),
      ] };
      if (t.stage === 'wager') return { stamp: 'THE CLUB', art: 'cards', title: 'The bet', text: '', opts: [
        mk('good', 'It stays a game', 3, `${nm(a)} and ${nm(b)} settled up on Saturday, in front of everyone, and bought the room a round each. It is the kind of thing that makes a crew a crew.`, () => { bond(w, a, b, 'ran_each_other_hard', 6); bond(w, b, a, 'ran_each_other_hard', 6); }, 'prize', [40, 90]),
        mk('sour', 'Somebody cheats', 1, `${nm(a)} says ${nm(b)} fudged the count. ${nm(b)} says that is what a loser says. The crew is no longer laughing.`, () => { slight(w, a, b, 'fudged_the_count', 8); heatBy(t, 20); t.vars.tone = 'bitter'; t.vars.cause = 'cards'; }, 'sides', [20, 40]),
      ] };
      return { stamp: 'THE CLUB', art: 'table', title: 'The prize', text: '', opts: [
        mk('a', `The old man notices ${first(a)}`, 1, `${boss ? nm(boss) : 'The old man'} gave ${nm(a)} the better piece and said why. ${nm(b)} clapped. He meant it, mostly.`, () => { a.standing += 2; esteem(w, b, a, 'earned_it', 6); close(c, t, 'a won', 'It ended well. They are still friends.'); }, 'done', [1, 1]),
        mk('b', `The old man notices ${first(b)}`, 1, `${boss ? nm(boss) : 'The old man'} gave ${nm(b)} the better piece and said why. ${nm(a)} clapped. He meant it, mostly.`, () => { b.standing += 2; esteem(w, a, b, 'earned_it', 6); close(c, t, 'b won', 'It ended well. They are still friends.'); }, 'done', [1, 1]),
        mk('sour', 'The prize goes to someone else, and they both mind', 1, `The prize went to a third man. ${nm(a)} and ${nm(b)} are no longer sure who they were competing against.`, () => { close(c, t, 'moved on'); }, 'done', [1, 1]),
      ] };
    }

    // ------------------------------------------------ bitter, and the player is in it
    if (you) {
      const nerve = skill(a, 'nerve'), pres = skill(a, 'presence'), cun = skill(a, 'cunning');
      if (t.stage === 'spark') return {
        stamp: 'THE CREW', art: 'bar', me: true, title: `${first(b)}`, text: `${sp.second(b)} It is a small thing, and small things are what crews are made of.`,
        opts: [
          { key: 'swallow', label: 'Swallow it, for now', hint: 'Nobody can say you started it. A man who swallows is either wise or weak, and it depends on how long he swallows.', w: 3,
            run: (c2) => { heatBy(t, 4); go(c2, t, 'sides', [30, 60]); return `You said nothing. ${first(b)} took it for what it was, which was not forgiveness.`; } },
          { key: 'answer', label: 'Answer him then and there', hint: `Nerve ${nerve}. The crew will see what you do, and so will he.`, w: 1, facts: { odds: pct(0.5 + (nerve - 8) * 0.04), basis: `Nerve ${nerve}`, good: 'the crew sees a man who answers', bad: 'you look like a man who has lost his temper' },
            run: (c2) => { const ok = dice(c2, pct(0.5 + (nerve - 8) * 0.04)); slight(c2.w, b, a, 'answered_back', 5); heatBy(t, 16); go(c2, t, 'sides', [20, 45]); if (ok) { a.standing += 1; return `You answered in front of the room, without raising your voice. ${first(b)} had nothing to say to that, and the room saw he had nothing.`; } a.standing -= 1; return `You answered, and it came out louder than you meant. ${first(b)} smiled, which was the worst part.`; } },
          { key: 'capo', label: 'Take it to your capo', hint: 'A man who goes to his capo is a man who does not need to go to the street. It can look like running.', w: 1,
            run: (c2) => { const s = settler(c2, t); if (s) { if (loyalty(c2.w, s.id, a.id) >= loyalty(c2.w, s.id, b.id)) { esteem(c2.w, s, a, 'came_to_him', 6); heatBy(t, -8); } else { slight(c2.w, s, a, 'complained', 5); heatBy(t, 4); } } go(c2, t, 'sides', [30, 60]); return s ? `${nm(s)} heard you out and said he would see to it. ${loyalty(c2.w, s.id, a.id) >= loyalty(c2.w, s.id, b.id) ? 'He did not say how, but he looked at you the way a man looks who has made up his mind who is right.' : 'You could tell he was weighing what you were worth against what the other man was.'}` : 'There was nobody to go to.'; } },
          { key: 'remember', label: 'Say nothing and remember it', hint: 'It goes in a ledger nobody can see. It will come out when it comes out.', w: 1,
            run: (c2) => { remember(c2.w, a.id, b.id, { kind: 'wound', act: sp.act, w: 10 }); heatBy(t, 6); go(c2, t, 'sides', [30, 60]); return `You said nothing. You will remember who did it, and when, and in front of whom.`; } },
        ],
      };
      if (t.stage === 'sides') return {
        stamp: 'THE CREW', art: 'table', me: true, title: 'The crew divides', text: `Within a month the crew has divided, the way crews do, without anyone saying so. ${num(t, 'sa') + num(t, 'sb') ? `Four men who used to eat with both now eat with one.` : 'Men who used to sit anywhere have started to choose their seats.'} ${first(b)} has been seen buying rounds. A man has to decide what he is going to do about that.`,
        opts: [
          { key: 'court', label: 'Buy the quiet ones a round', hint: 'It costs a little. The quiet ones are the ones who count.', w: 2, run: (c2) => { a.wealth = Math.max(0, a.wealth - 120); bump(t, 'sa', 2); heatBy(t, 4); go(c2, t, 'test', [30, 60]); return 'You bought the room a round and said nothing about anyone. By the end of the week two men who had been undecided had decided.'; } },
          { key: 'loud', label: 'Make them say whose side they are on', hint: 'It will tell you who your friends are. It will also make some of them.', w: 1, run: (c2) => { bump(t, 'sa', 1); bump(t, 'sb', 1); heatBy(t, 14); go(c2, t, 'test', [20, 45]); return 'You asked, and you got answers, and not all of them were the ones you wanted. The crew is clearer now. It is also smaller.'; } },
          { key: 'work', label: 'Ignore it and out-work him', hint: 'The oldest answer. It is slow.', w: 2, run: (c2) => { a.standing += 1; heatBy(t, -4); go(c2, t, 'test', [40, 80]); return 'You worked, and let the crew make what it wanted of that. Nobody can fault the work.'; } },
        ],
      };
      if (t.stage === 'test') return {
        stamp: 'THE CREW', art: 'car', me: true, title: 'The capo has had enough', text: `${boss ? nm(boss) : 'The old man'} has put you and ${first(b)} in the same car for the same job, on purpose. He says nothing about why. A man who is a fool about the reason is no use to him, and he would sooner find out now.`,
        opts: [
          { key: 'coop', label: 'Do the job as if nothing were wrong', hint: 'It costs you nothing but the taste in your mouth.', w: 3, run: (c2) => { if (boss) esteem(c2.w, boss, a, 'kept_his_head', 6); bond(c2.w, a, b, 'worked_the_job', 4); heatBy(t, -20); go(c2, t, 'break', [20, 40]); return `You did the job, and so did he, and nobody spoke about anything but the job. In the car on the way back he said "good work," and meant it a little.`; } },
          { key: 'sabotage', label: 'Make him look bad', hint: `Cunning ${cun}. He will know, if you are caught.`, w: 1, facts: { odds: pct(0.5 + (cun - 8) * 0.04), basis: `Cunning ${cun}`, good: 'he looks careless and you look steady', bad: 'you are found out, and the capo sees what you are' },
            run: (c2) => { if (dice(c2, pct(0.5 + (cun - 8) * 0.04))) { b.standing -= 2; heatBy(t, 10); go(c2, t, 'break', [20, 40]); return `A thing went wrong that was not your doing, on the face of it. ${first(b)} took the blame and did not forget who stood nearest.`; } if (boss) slight(c2.w, boss, a, 'caught_out', 8); a.standing -= 2; heatBy(t, 14); go(c2, t, 'break', [20, 40]); return `It was seen. ${boss ? first(boss) : 'The old man'} said nothing in the car, and a great deal at the next table.`; } },
          { key: 'refuse', label: 'Tell the capo you will not ride with him', hint: 'It says what it says. It will not be forgotten.', w: 0.5, run: (c2) => { if (boss) slight(c2.w, boss, a, 'refused_orders', 7); heatBy(t, 12); go(c2, t, 'break', [20, 40]); return `${boss ? first(boss) : 'He'} heard you, nodded, and put someone else in the car. You have said what you have said.`; } },
        ],
      };
      return {
        stamp: 'THE CREW', art: 'alley', me: true, title: `${first(b)} and you`, text: t.heat >= 55
          ? `It comes out on a Saturday night in the back of the club, as it was always going to. Somebody says the wrong word, or the right one. ${first(b)} is standing a yard away, and the room has gone quiet in the way that rooms do.`
          : `It has not come to blows. It will not now, perhaps. But there is a place in the club where the two of you do not sit, and everyone knows which. A man can live a long time with that.`,
        opts: t.heat >= 55 ? [
          { key: 'fight', label: 'Have it out', hint: `Nerve ${nerve}. Somebody will be hurt, and the capo will hear before morning.`, w: 1, facts: { odds: pct(0.5 + (nerve - skill(b, 'nerve')) * 0.04), basis: `Nerve ${nerve} against his ${skill(b, 'nerve')}`, good: 'he is the one who goes home with it, and the room remembers who was left standing', bad: 'you are' },
            run: (c2) => { const win = dice(c2, pct(0.5 + (nerve - skill(b, 'nerve')) * 0.04)); if (win) beating(c2, a, b); else beating(c2, b, a); bump(t, 'blows', 1); if (win) a.standing += 2; close(c2, t, win ? 'won' : 'lost', win ? 'You won it.' : 'He won it.'); return win ? `It did not take long. When it was over ${first(b)} was on the floor and you were standing, and the room had a new opinion of both of you. The capo will say something about it.` : `He was bigger, or angrier, or luckier. You will carry the memory of it longer than the mark.`; } },
          { key: 'sitdown', label: 'Ask the capo to sit the two of you down', hint: 'Presence, and the capo\'s regard for you. It is not weakness if it is done well.', w: 2, facts: { odds: pct(0.5 + (pres - 8) * 0.03 + (boss ? loyalty(c.w, boss.id, a.id) / 80 : 0)), basis: `Presence ${pres}, and what ${boss ? first(boss) : 'he'} thinks of you`, good: 'it ends with a handshake, and a bad taste', bad: 'he takes his side and it is not yours' },
            run: (c2) => { const ok = dice(c2, pct(0.5 + (pres - 8) * 0.03 + (boss ? loyalty(c2.w, boss.id, a.id) / 80 : 0))); if (ok) { reconcile(c2, a, b, 'at the capo\'s table'); close(c2, t, 'settled', 'You sat down and shook hands.'); return `${boss ? nm(boss) : 'The old man'} put you at one table and the other man at the other end of it, and told you both what he thought, and then let you speak. It took an hour. You shook hands. It is not over, but it is quiet.`; } heatBy(t, 10); if (boss) slight(c2.w, boss, a, 'could_not_settle', 5); close(c2, t, 'cold'); return `The capo heard you both and chose to hear ${first(b)} a little longer. You left with a ruling and a long silence. It will be a long time before either of you is easy in a room.`; } },
          { key: 'walk', label: 'Walk away', hint: 'It ends the night. It does not end it.', w: 1, run: (c2) => { remember(c2.w, a.id, b.id, { kind: 'humiliation', act: 'walked_away', w: has(a, 'proud') ? 12 : 6, witnesses: 8 }); a.standing -= 1; close(c2, t, 'walked'); return 'You put your hat on and walked out. Somebody laughed, and was stopped. It was said afterwards that you were wise, by the men who liked you.'; } },
        ] : [
          { key: 'quiet', label: 'Let it lie', hint: 'The quarrel stays between you, cold.', w: 2, run: (c2) => { close(c2, t, 'cold', 'It went quiet. It did not go away.'); return 'It went quiet, the way water does when it is deep. The two of you nod across rooms. Nobody is asked to choose any more.'; } },
          { key: 'sitdown', label: 'Make the first move and offer your hand', hint: 'Presence. A man who offers his hand first is stronger or weaker, and it depends on the hand.', w: 1, facts: { odds: pct(0.5 + (pres - 8) * 0.04), basis: `Presence ${pres}`, good: 'it ends, and you are the one who ended it', bad: 'he takes it as weakness' },
            run: (c2) => { if (dice(c2, pct(0.5 + (pres - 8) * 0.04))) { reconcile(c2, a, b, 'over a drink'); esteem(c2.w, b, a, 'offered_his_hand', 8); close(c2, t, 'settled', 'You made the first move.'); return `You bought him a drink. He looked at it for a long time, and then at you, and drank it. By the end of the night you were telling the same story.`; } slight(c2.w, b, a, 'took_it_for_weakness', 6); close(c2, t, 'cold'); return `You held out your hand and he looked at it as though it were a fish. You put it away. It will be a good while before you hold it out again.`; } },
        ],
      };
    }

    // ------------------------------------------------ bitter, among other men (the player may be asked to take a side)
    const hot = (x: Person) => traitPush(x, 'hotblooded', 'proud', 'vindictive');
    const cool = (x: Person) => traitPush(x, 'cautious', 'forgiving', 'humble', 'merciful');
    const invite = asked(c, t) && (t.stage === 'spark' || t.stage === 'test');
    const your = (txt: string) => txt;
    void your;
    if (invite) {
      const loyA = loyalty(w, me(c)!.id, a.id), loyB = loyalty(w, me(c)!.id, b.id);
      const pres = skill(me(c)!, 'presence');
      return {
        stamp: 'THE CREW', art: 'bar', me: true, title: `${first(a)} and ${first(b)}`,
        text: `${sparkOf(t).third(a, b)} It has gone past the two of them. The room divides itself into who sits where, and sooner or later a man has to say which side of it he is on. ${first(a)} and ${first(b)} are both looking at you now. You are ${t.stage === 'test' ? 'the one who can put it right, or make it worse' : 'a man whose opinion matters, which is the problem'}.`,
        opts: [
          { key: 'a', label: `Stand with ${first(a)}`, hint: `${first(a)} will not forget it. Nor will ${first(b)}.`, w: loyA >= loyB ? 2 : 1, run: (c2) => { const p = me(c2)!; esteem(c2.w, a, p, 'took_his_side', 8); slight(c2.w, b, p, 'took_the_others_side', 6); bump(t, 'sa', 2); heatBy(t, 8); go(c2, t, t.stage === 'spark' ? 'sides' : 'break', [25, 50]); return `You said you saw it the way ${first(a)} saw it. ${first(b)} looked at you for a long moment and went back to his drink.`; } },
          { key: 'b', label: `Stand with ${first(b)}`, hint: `${first(b)} will not forget it. Nor will ${first(a)}.`, w: loyB > loyA ? 2 : 1, run: (c2) => { const p = me(c2)!; esteem(c2.w, b, p, 'took_his_side', 8); slight(c2.w, a, p, 'took_the_others_side', 6); bump(t, 'sb', 2); heatBy(t, 8); go(c2, t, t.stage === 'spark' ? 'sides' : 'break', [25, 50]); return `You said you saw it the way ${first(b)} saw it. ${first(a)} nodded slowly, and moved his chair.`; } },
          { key: 'heads', label: 'Knock their heads together', hint: `Presence ${pres}. It works if they respect you, and fails if they do not.`, w: 1, facts: { odds: pct(0.45 + (pres - 8) * 0.035 + (me(c)!.standing - Math.max(a.standing, b.standing)) / 100), basis: `Presence ${pres}, and where you stand with them`, good: 'they shake hands and owe you for it', bad: 'both of them think less of you for trying' },
            run: (c2) => { const p = me(c2)!; if (dice(c2, pct(0.45 + (pres - 8) * 0.035 + (p.standing - Math.max(a.standing, b.standing)) / 100))) { reconcile(c2, a, b, 'at your insistence'); esteem(c2.w, a, p, 'settled_it', 8); esteem(c2.w, b, p, 'settled_it', 8); close(c2, t, 'settled', 'You settled it.'); return `You put them in a back room with a bottle and told them what you thought of the pair of them. By the time you came back they were arguing about the horses. They will not say you did it. They will remember.`; } slight(c2.w, a, p, 'meddled', 4); slight(c2.w, b, p, 'meddled', 4); heatBy(t, 8); go(c2, t, t.stage === 'spark' ? 'sides' : 'break', [25, 50]); return 'You tried, and they looked at you the way men look at a priest at a card game. It did not help.'; } },
          { key: 'stay', label: 'Stay out of it', hint: 'Nobody can say you took a side. Nobody will say you did not.', w: 2, run: (c2) => { heatBy(t, 5); go(c2, t, t.stage === 'spark' ? 'sides' : 'break', [25, 50]); return 'You drank your drink and talked about the weather. A man who stays out of it is a man everyone is a little less sure of.'; } },
        ],
      };
    }
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (!t.done) go(c2, t, next, wait); return out; } });
    if (t.stage === 'spark') return { stamp: 'THE CREW', art: 'bar', title: 'A thing was said', text: '', opts: [
      mk('swallow', 'He swallows it', 1 + cool(a), () => { heatBy(t, 4); return `${nm(a)} swallowed it, for now. The crew noted that he did.`; }, 'sides', [30, 60]),
      mk('answer', 'He answers it in the street', 1 + hot(a), (c2) => { heatBy(t, 18); remember(c2.w, b.id, a.id, { kind: 'slight', act: 'answered_back', w: 5 }); return `${nm(a)} answered it in the street, in front of the club, and ${nm(b)} did not take it well. The crew has begun to pick seats.`; }, 'sides', [20, 40]),
      mk('capo', 'He goes to the capo', 1 + traitPush(a, 'cautious'), (c2) => { const s = settler(c2, t); heatBy(t, -4); if (s) esteem(c2.w, s, a, 'came_to_him', 4); return `${nm(a)} took it to ${s ? nm(s) : 'the capo'}, which some thought sensible and some thought soft.`; }, 'sides', [30, 55]),
    ] };
    if (t.stage === 'sides') return { stamp: 'THE CREW', art: 'table', title: 'Sides', text: '', opts: [
      mk('divide', 'The crew divides', 3, (c2) => { bump(t, 'sa', c2.rng.int(1, 3)); bump(t, 'sb', c2.rng.int(1, 3)); heatBy(t, 12); return `The crew has divided. ${num(t, 'sa')} eat at ${first(a)}'s table now, and ${num(t, 'sb')} at ${first(b)}'s, and the rest eat quickly.`; }, 'test', [25, 55]),
      mk('hush', 'The capo shuts it down, for now', 1 + cool(b), () => { heatBy(t, -10); return `${settler(c, t) ? nm(settler(c, t)!) : 'The capo'} had a word with both of them separately. The crew went quiet. It is the sort of quiet that comes before something else.`; }, 'test', [40, 90]),
    ] };
    if (t.stage === 'test') return { stamp: 'THE CREW', art: 'car', title: 'The capo steps in', text: '', opts: [
      mk('sitdown', 'He sits them down', 1 + (boss && loyalty(w, a.id, boss.id) > 10 ? 2 : 0) + (t.heat < 50 ? 2 : 0), (c2) => { reconcile(c2, a, b, 'at the capo\'s table'); close(c2, t, 'settled', 'They shook hands.'); news(c2, t, `${nm(boss ?? a)} sat ${nm(a)} and ${nm(b)} down at the same table, and they left it with a handshake and a list of grievances put away for later.`, 1); return `${boss ? nm(boss) : 'The capo'} put ${nm(a)} and ${nm(b)} at the same table until they said what they had to say. They shook hands. It is not over, but it is put away.`; }, 'break', [10, 20]),
      mk('split', 'He sends one of them to another crew', 1, (c2) => { const other = members(c2.w, o).filter((x) => x.rank === 'capo' && x.id !== boss?.id)[0]; if (other) b.capo = other.id; close(c2, t, 'parted', 'One of them was moved.'); return `${nm(b)} was moved to ${other ? nm(other) + "'s crew" : 'another crew'}. The two of them will see each other at the table, and not much else.`; }, 'break', [10, 20]),
      mk('fester', 'Nothing is done, and it festers', 2 + Math.round(t.heat / 25), () => { heatBy(t, 14); return 'Nothing was done, and everyone saw that nothing was done. It will come out in its own time.'; }, 'break', [25, 50]),
    ] };
    return { stamp: 'THE CREW', art: 'alley', title: 'It comes to a head', text: '', opts: [
      mk('fight', 'They have it out', 1 + Math.round(t.heat / 20) + hot(a) + hot(b), (c2) => { const x = hot(a) >= hot(b) ? a : b, y = x === a ? b : a; const hard = skill(x, 'nerve') + skill(y, 'nerve') >= 26; scuffle(c2, x, y, hard); close(c2, t, 'blows', 'They came to blows.'); news(c2, t, `${nm(x)} and ${nm(y)} settled it behind the club the old way, and the capo had to hear of it from someone else.`, 2); return `${nm(x)} and ${nm(y)} had it out behind the club on a Saturday. ${hard ? `${nm(y)} was a week in bed.` : `Nobody was much hurt, but a good deal was said.`}`; }, 'done', [1, 1]),
      mk('cold', 'It goes cold', 2 + cool(a) + cool(b), (c2) => { remember(c2.w, a.id, b.id, { kind: 'slight', act: 'cold_shoulder', w: 4 }); close(c2, t, 'cold', 'It went cold.'); return `${nm(a)} and ${nm(b)} stopped speaking. They are polite at the table and do not sit together.`; }, 'done', [1, 1]),
      mk('plot', 'One of them decides to settle it for good', t.heat >= 70 && (has(a, 'ruthless') || has(a, 'vindictive')) && hatred(w, a.id, b.id) >= 40 ? 2 : 0, (c2) => { startScheme(c2, 'beating', a, b, 'the quarrel', { noRecruit: true }); close(c2, t, 'plot', 'One of them decided.'); return `${nm(a)} has been asking where ${nm(b)} drinks. It will not be a handshake.`; }, 'done', [1, 1]),
    ] };
  },
  acts: (c, t) => {
    const pr = principals(c, t), p = me(c);
    if (!pr || !p || toneOf(t) === 'friendly' || isMe(c, pr[0]) || isMe(c, pr[1])) return [];
    const [a, b] = pr;
    const near = p.outfitId === t.outfit;
    const pres = skill(p, 'presence'), cun = skill(p, 'cunning');
    return [
      { key: 'sa', label: `Stand with ${first(a)}`, hint: `${first(a)} will remember. ${first(b)} will, too. 1h.`, hours: 1, off: !near, req: !near ? 'Not your outfit' : undefined, run: (c2) => { esteem(c2.w, a, p, 'took_his_side', 8); slight(c2.w, b, p, 'took_the_others_side', 5); bump(t, 'sa', 1); heatBy(t, 5); return `You let it be known you saw it ${first(a)}'s way.`; } },
      { key: 'sb', label: `Stand with ${first(b)}`, hint: `${first(b)} will remember. ${first(a)} will, too. 1h.`, hours: 1, off: !near, req: !near ? 'Not your outfit' : undefined, run: (c2) => { esteem(c2.w, b, p, 'took_his_side', 8); slight(c2.w, a, p, 'took_the_others_side', 5); bump(t, 'sb', 1); heatBy(t, 5); return `You let it be known you saw it ${first(b)}'s way.`; } },
      { key: 'heads', label: 'Sit them down', hint: `Presence ${pres}. It works if they respect you. 2h.`, hours: 2, off: !near, req: !near ? 'Not your outfit' : undefined,
        run: (c2) => { if (dice(c2, pct(0.4 + (pres - 8) * 0.035 + (p.standing - Math.max(a.standing, b.standing)) / 100))) { reconcile(c2, a, b, 'at your insistence'); esteem(c2.w, a, p, 'settled_it', 8); esteem(c2.w, b, p, 'settled_it', 8); close(c2, t, 'settled', 'You settled it.'); return 'You put them in a back room with a bottle. When you came back they were arguing about horses.'; } heatBy(t, 8); return 'You tried. They looked at you as if you were a priest at a card game.'; } },
      { key: 'stir', label: 'Feed it', hint: `Cunning ${cun}. A word in the right ear makes a quarrel bigger. If you are found out, both of them will know. 1h.`, hours: 1,
        run: (c2) => { heatBy(t, 12); if (!dice(c2, pct(0.6 + (cun - 8) * 0.03))) { slight(c2.w, a, p, 'stirred_it', 8); slight(c2.w, b, p, 'stirred_it', 8); return 'Somebody traced it back to you. Both men now know who has been talking.'; } return `A word to ${first(a)} about what ${first(b)} said, and a word to ${first(b)} about what ${first(a)} said. Neither will know where it came from.`; } },
    ] satisfies TAct[];
  },
};
registerArc(rivalry);

