// Skirmish: two crews from different outfits who keep running into each other. A truck is taken, a bar pays two masters,
// a man is beaten leaving a club. Each side answers, the old men try to talk, and either it is put away or somebody dies
// and the grudge between the outfits, which every other part of the game reads, goes up another notch. Left alone, this is
// how most wars begin.
import { rules } from '../ext';
import type { Outfit, Person, Thread, World } from '../types';
import { age, has, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { first, nm, his, he, him } from '../text';
import { beating } from '../acts';
import { startScheme } from '../schemes';
import { atWar } from '../ops';
import { members } from '../outfits';
import { esteem, slight } from '../stories/kit';
import { close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
/** What the street's quarrels do to the old accounts between outfits. Kept small on purpose: these are the stories of what is already
 *  happening, and must not push the city towards war on their own. Blows add a little, sit-downs take away. */
const grudge = (from: Outfit | undefined, to: Outfit | undefined, n: number) => { if (from && to) { (from.grudges ??= {})[to.id] = Math.max(0, (from.grudges[to.id] ?? 0) + (n > 0 ? Math.ceil(n * 0.4) : Math.floor(n * 0.8))); } };

interface Cause { key: string; third: (a: Person, b: Person, oa: Outfit, ob: Outfit) => string; hurt: number }
const CAUSES: Cause[] = [
  { key: 'truck', hurt: 10, third: (a, b, oa, ob) => `A truck of ${oa.name}'s went missing between the pier and the warehouse, forty crates of Canadian whiskey and a driver who now says he was asleep. ${nm(a)} says it was ${nm(b)}'s men. ${ob.name} says it was the pier, and the pier says it was the driver.` },
  { key: 'bar', hurt: 8, third: (a, b, oa, ob) => `A bar owner on Cutler Street has been paying both ${oa.name} and ${ob.name}, and each is sure he's the only one. ${nm(a)} and ${nm(b)} turned up in his back room on the same Thursday, and the owner spent an hour hiding in the cellar with the pickles.` },
  { key: 'beaten', hurt: 12, third: (a, b) => `One of ${nm(a)}'s boys was beaten leaving a club in ${nm(b)}'s part of town. He says he didn't start it. He says he was only dancing. He's seventeen stone, with a broken nose, and nobody wants to be the one to say it to his face.` },
  { key: 'runner', hurt: 8, third: (a, b) => `${nm(b)}'s men have been taking bets on ${nm(a)}'s corner, under ${his(a)} own awning. A runner was told to move along. He moved along to the nearest phone and made a call.` },
  { key: 'funeral', hurt: 6, third: (a, b, oa, ob) => `At a funeral on the south side the cars of ${oa.name} and ${ob.name} blocked each other in for twenty minutes, and neither driver would back up. The widow walked to the cemetery. ${nm(a)} and ${nm(b)} stood at the church door pretending not to see it.` },
  { key: 'cop', hurt: 10, third: (a, b) => `The sergeant who used to look away for ${nm(a)} has started looking at ${nm(a)}'s corners instead, and eating at a better restaurant. Somebody is paying him more. ${nm(a)} thinks it's ${nm(b)}, and has said so to the sergeant's wife.` },
  { key: 'job', hurt: 8, third: (a, b, oa, ob) => `${nm(b)} of ${ob.name} had a job planned, and ${nm(a)} of ${oa.name} would not let it stand. The street has heard both versions, and each is kinder to its teller.` },
];

const sides = (c: Ctx, t: Thread): { a: Person; b: Person; oa: Outfit; ob: Outfit } | undefined => {
  const a = per(c.w, t.a), b = per(c.w, t.b), oa = t.outfit !== undefined ? c.w.outfits[t.outfit] : undefined, ob = t.other !== undefined ? c.w.outfits[t.other] : undefined;
  return a && b && oa && ob && isAlive(a) && isAlive(b) && !oa.dissolved && !ob.dissolved ? { a, b, oa, ob } : undefined;
};
const causeOf = (t: Thread) => CAUSES.find((x) => x.key === t.vars.cause) ?? CAUSES[0];

/** Is the player close enough to be asked: in a's outfit, and either above him or in his crew? */
function invited(c: Ctx, t: Thread, a: Person): boolean {
  const p = me(c);
  if (!p || isMe(c, a) || p.outfitId !== t.outfit || isJailed(c.w, p)) return false;
  return p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || p.id === a.capo || (p.capo !== undefined && p.capo === a.capo) || (p.rank === 'capo');
}

const skirmish: Arc = {
  kind: 'skirmish', noun: 'A skirmish', cap: 3,
  name: (c, t) => { const s = sides(c, t); return s ? `${s.oa.name} and ${s.ob.name}` : 'A skirmish'; },
  line: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'It has run its course.';
    const w = t.stage === 'incident' ? 'something happened and neither side will let it lie' : t.stage === 'answer' ? 'each side has had its answer, and each says the other started it' : t.stage === 'parley' ? 'the old men are trying to talk it down' : 'somebody has been hurt';
    return `${nm(s.a)} of ${s.oa.name} and ${nm(s.b)} of ${s.ob.name}: ${w}.`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)),
  over: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'one of them is gone';
    if (atWar(c.w, s.oa.id, s.ob.id)) return 'war';
    if (s.a.outfitId !== s.oa.id || s.b.outfitId !== s.ob.id) return 'one of them left';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c);
    if (!p || !isAlive(p)) return;
    const o1 = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    const outfits = Object.values(w.outfits).filter((o) => !o.dissolved);
    // the player's own outfit most often, then a pair elsewhere for the street to talk about
    const pairs: { oa: Outfit; ob: Outfit; s: number }[] = [];
    for (const oa of outfits) {
      if (oa.id !== o1?.id && !rng.chance(0.25)) continue;
      for (const ob of outfits) {
        if (ob.id === oa.id) continue;
        const g = (oa.grudges?.[ob.id] ?? 0) + (ob.grudges?.[oa.id] ?? 0);
        const share = oa.turf.some((h) => ob.turf.includes(h)) ? 12 : 0;
        if (g + share < 12 || atWar(w, oa.id, ob.id) || live(w, 'skirmish').some((t) => (t.outfit === oa.id && t.other === ob.id) || (t.outfit === ob.id && t.other === oa.id))) continue;
        pairs.push({ oa, ob, s: 1 + g * 0.1 + share * 0.2 + (oa.id === o1?.id ? 3 : 0) });
      }
    }
    const pick = rng.weighted(pairs, (x) => x.s);
    if (!pick || !rng.chance(0.15)) return;
    const { oa, ob } = pick;
    const pa = members(w, oa).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && !isJailed(w, q) && age(w, q) >= 18);
    const pb = members(w, ob).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && !isJailed(w, q) && age(w, q) >= 18);
    if (!pa.length || !pb.length) return;
    const a = oa.id === o1?.id && isAlive(p) && p.rank !== 'boss' && rules.ownQuarrels(w) && rng.chance(0.5) ? p : rng.pick(pa);
    const b = rng.pick(pb);
    const cause = rng.pick(CAUSES.filter((x) => x.key !== 'job'));
    const t = openThread(c, 'skirmish', { a: a.id, b: b.id, c: a.capo ?? oa.boss, outfit: oa.id, other: ob.id, stage: 'incident', wait: [20, 55], heat: 18, vars: { cause: cause.key } });
    grudge(oa, ob, cause.hurt);
    remember(w, a.id, b.id, { kind: 'slight', act: 'crossed_his_crew', w: cause.hurt });
    say(c, t, cause.third(a, b, oa, ob));
  },
  beat: (c, t) => {
    const { w } = c;
    const s = sides(c, t);
    if (!s) return undefined;
    const { a, b, oa, ob } = s;
    const cause = causeOf(t);
    const you = isMe(c, a);
    const ask = you || invited(c, t, a);
    const p = me(c);
    const subject = you ? 'you' : first(a);
    const nerve = p ? skill(p, 'nerve') : 8, cun = p ? skill(p, 'cunning') : 8, pres = p ? skill(p, 'presence') : 8;
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string | undefined, wait: [number, number] = [25, 55]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (next && !t.done) go(c2, t, next, wait); return out; } });

    if (t.stage === 'incident') {
      if (ask) return {
        stamp: 'THE STREET', art: 'alley', me: true, title: `${oa.name} and ${ob.name}`,
        text: `${cause.third(a, b, oa, ob)} ${you ? 'It is your corner, and your name is being said in rooms you are not in.' : `${first(a)} is one of yours, and ${he(a)}'s come to you with ${his(a)} hat in ${his(a)} hands.`} The old men will want to know what you did about it. The other side will want to know what you didn't.`,
        opts: [
          { key: 'message', label: 'Send a message they will understand', hint: `Nerve ${nerve}. Somebody gets hurt, and they answer.`, w: 1, facts: { odds: pct(0.5 + (nerve - 8) * 0.04), basis: `Nerve ${nerve}`, good: 'they know you answered, and your crew sees it', bad: 'you were seen, and it is yours to answer for' },
            run: (c2) => { const ok = dice(c2, pct(0.5 + (nerve - 8) * 0.04)); grudge(ob, oa, ok ? 8 : 14); heatBy(t, ok ? 14 : 22); if (p && ok) p.standing += 1; go(c2, t, 'answer', [20, 45]); return ok ? `One of ${first(b)}'s boys went home with a split lip and a message, and walked into his mother's kitchen to explain it. Nobody saw who sent him, and everybody knew.` : `It went wrong. A man was seen, a car was remembered, and a little old lady on the second floor had the licence plate. ${first(b)} has the name now. It will be answered.`; } },
          { key: 'talk', label: `Send a man to talk to ${first(b)}`, hint: `Cunning ${cun}, or presence ${pres}. Quiet. It might work.`, w: 2, facts: { odds: pct(0.45 + (Math.max(cun, pres) - 8) * 0.035), basis: `${cun >= pres ? 'Cunning' : 'Presence'} ${Math.max(cun, pres)}`, good: 'the old men on both sides hear that you are reasonable', bad: 'they take it for fear' },
            run: (c2) => { if (dice(c2, pct(0.45 + (Math.max(cun, pres) - 8) * 0.035))) { heatBy(t, -14); grudge(oa, ob, -4); go(c2, t, 'parley', [25, 50]); return `It went quietly, over espresso. ${first(b)} said it was ${his(b)} men and not ${his(b)} word, and that ${he(b)} would speak to them, and that ${he(b)} had a nephew who would be speaking to them hardest. No apology. None was needed.`; } heatBy(t, 8); go(c2, t, 'answer', [20, 45]); return `${first(b)} listened, nodded, stirred ${his(b)} coffee, and smiled. It was the smile of a man who has agreed to nothing and wants you to see ${him(b)} not agreeing.`; } },
          { key: 'ignore', label: 'Let it lie, for now', hint: 'Nobody can say you started it. Some will say you let it start.', w: 2, run: (c2) => { heatBy(t, 6); if (p && !you) slight(c2.w, a, p, 'did_nothing', 5); go(c2, t, 'answer', [30, 60]); return 'You said it was not worth the trouble. The boys who work the street heard you say it, and you can count on them to remember it at the worst time.'; } },
        ],
      };
      return { stamp: 'THE STREET', art: 'alley', title: 'It will be answered', text: '', opts: [
        mk('answer', `${nm(a)} answers it`, 1 + (has(a, 'hotblooded') || has(a, 'proud') ? 2 : 0), (c2) => { grudge(ob, oa, 8); heatBy(t, 14); return `${nm(a)}'s men called on one of ${nm(b)}'s places on Saturday night and drank a lot, and left without breaking anything, and the cash register was lighter. Nobody can name the damage. Everybody understood.`; }, 'answer', [20, 45]),
        mk('talk', `${nm(a)} sends word to ${nm(b)}`, 1 + (has(a, 'cautious') ? 2 : 0), (c2) => { heatBy(t, -12); grudge(oa, ob, -3); return `${nm(a)} sent word to ${nm(b)}, by an old fellow who is liked on both sides and sells them both cigars. Something was said about misunderstandings. Somebody mentioned a wedding.`; }, 'parley', [25, 50]),
        mk('ignore', 'Nothing is done', 1, () => { heatBy(t, 6); return 'Nothing was done, and both crews noticed. A crew notices nothing more keenly than nothing.'; }, 'answer', [30, 60]),
      ] };
    }
    if (t.stage === 'answer') {
      if (ask && t.heat >= 25) return {
        stamp: 'THE STREET', art: 'car', me: true, title: `${first(b)} answers`,
        text: `${ob.name} has answered. ${subject === 'you' ? 'It landed at your door, so to speak' : `It landed at ${first(a)}'s door, so to speak`}: a window, a tire, a man pushed up against a wall and told what his mother's name was. Nobody was killed. ${t.heat >= 50 ? 'It is not the kind of thing that goes away now.' : 'It could still go away, if everybody is very polite.'}`,
        opts: [
          { key: 'hit', label: 'Hit back, properly', hint: 'Somebody goes to hospital. The old men on both sides hear about it.', w: 1, run: (c2) => { grudge(ob, oa, 12); heatBy(t, 20); if (p) p.standing += 1; if (!t.done) go(c2, t, 'blood', [10, 30]); return `You sent men. A man was taken out of his car, spoken to at length, and put back in it a good deal worse. By morning everyone will know whose crew did it, because you wanted them to.`; } },
          { key: 'sitdown', label: 'Ask the old men for a sit-down', hint: 'It says you are reasonable. It might also say you are scared.', w: 2, run: (c2) => { heatBy(t, -8); go(c2, t, 'parley', [15, 35]); return 'You sent word upstairs that the two sides should meet. It will take a week, and a great many telephone calls, and somebody will want a favour.'; } },
          { key: 'wait', label: 'Take it and wait', hint: 'It costs you standing with the boys who want a fight.', w: 1, run: (c2) => { heatBy(t, 4); if (p && !you) slight(c2.w, a, p, 'did_nothing', 4); go(c2, t, 'parley', [25, 50]); return 'You took it, and waited. Some of the men will not forgive it, and they will tell you in the club. Some will thank you in a year, if they are alive.'; } },
        ],
      };
      return { stamp: 'THE STREET', art: 'car', title: 'The answer', text: '', opts: [
        mk('hit', 'They hit back', 1 + Math.round(t.heat / 25), (c2) => { grudge(ob, oa, 10); heatBy(t, 16); return `${nm(b)}'s men answered on Tuesday. A man from ${oa.name} is in the hospital with a story about falling down a flight of stairs, a flight of stairs that, funnily, nobody can find.`; }, 'blood', [15, 40]),
        mk('sitdown', 'The old men ask for a sit-down', 1 + Math.round((100 - t.heat) / 30), () => { heatBy(t, -8); return `Word went up on both sides that this had gone far enough. A sit-down was asked for. The old men said they would see, which means they are checking who owes who.`; }, 'parley', [15, 35]),
        mk('lie', 'It dies down', 1, () => { heatBy(t, -10); return 'It went quiet. Nobody said why. Somebody\'s wife got a new fur.'; }, 'parley', [30, 60]),
      ] };
    }
    if (t.stage === 'parley') {
      const od = [oa, ob].map((o) => members(w, o).find((x) => x.rank === 'boss'));
      if (ask && p && (p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'boss')) return {
        stamp: 'THE SIT-DOWN', art: 'table', me: true, title: `The old men of ${ob.name}`, text: `A table has been taken at the back of a restaurant, neutral ground, with the owner's cousin guarding the kitchen door. ${od[1] ? nm(od[1]) : 'Their man'} will be there, and you will sit for ${oa.name}. Somebody will give something up. The only question is who gets seen giving it.`,
        opts: [
          { key: 'give', label: 'Give them something small', hint: 'A corner, a promise. It ends it.', w: 3, run: (c2) => { grudge(oa, ob, -10); grudge(ob, oa, -14); close(c2, t, 'truce', 'A sit-down ended it.'); news(c2, t, `${oa.name} and ${ob.name} sat down in the back of a restaurant on the south side and walked out of it friends, or at least not enemies.`, 2, true); return 'You gave them the corner and the apology, and took the quiet. It cost you something small and bought you something large. The boys who wanted a fight will say you went soft. Let them. Soft is alive.'; } },
          { key: 'hold', label: 'Hold your ground', hint: 'It makes you look strong. It might not end it.', w: 1, run: (c2) => { heatBy(t, 8); if (dice(c2, 50)) { grudge(oa, ob, -5); close(c2, t, 'truce', 'They backed down.'); return 'You gave nothing, and they could not make you. The table broke up with a handshake and a long look, and a waiter dropped a tray.'; } go(c2, t, 'blood', [10, 30]); return 'You gave nothing, and neither did they. The table broke up without a handshake, and the antipasto went back to the kitchen untouched. It is not over.'; } },
        ],
      };
      return { stamp: 'THE SIT-DOWN', art: 'table', title: 'A sit-down', text: '', opts: [
        mk('peace', 'It is settled', 1 + Math.round((100 - t.heat) / 20), (c2) => { grudge(oa, ob, -10); grudge(ob, oa, -10); close(c2, t, 'truce', 'The old men settled it.'); news(c2, t, `${oa.name} and ${ob.name} sat down over a late dinner and settled whatever it was. Nobody says what it was. Everybody says the veal was good.`, 1); return `The old men of ${oa.name} and ${ob.name} sat down over a late dinner and put it away, between the veal and the cheese. Whatever each gave, neither is saying.`; }, undefined),
        mk('fail', 'It breaks up badly', 1 + Math.round(t.heat / 25), (c2) => { heatBy(t, 12); grudge(oa, ob, 6); grudge(ob, oa, 6); return 'The sit-down broke up before the coffee. Nobody shook hands. It is worse than before, because now everybody has said what they think, and some of them thought it loudly.'; }, 'blood', [10, 30]),
      ] };
    }
    // blood
    return { stamp: 'THE STREET', art: 'alley', title: 'Blood', text: '', opts: [
      mk('beating', 'A man is badly hurt', 1, (c2) => { beating(c2, has(a, 'hotblooded') || t.heat > 60 ? a : b, has(a, 'hotblooded') || t.heat > 60 ? b : a); grudge(oa, ob, 14); grudge(ob, oa, 14); close(c2, t, 'blood', 'Blood was drawn.'); news(c2, t, `A man of ${ob.name} was beaten almost to death behind a club on the south side. The street says it was ${oa.name}'s doing. The street is rarely wrong about this kind of thing, and never in a hurry to say so to a cop.`, 2, true); return `A man was beaten half to death on a Sunday night, after Mass, in his good coat. Everyone understands that the matter between ${oa.name} and ${ob.name} is no longer a matter between two crews.`; }, undefined),
      mk('kill', 'A man is killed', t.heat >= 75 && (has(a, 'ruthless') || has(b, 'ruthless')) ? 1 : 0, (c2) => { startScheme(c2, 'murder', a, b, 'the skirmish', { noRecruit: true }); grudge(oa, ob, 20); grudge(ob, oa, 20); close(c2, t, 'killing', 'It ended in a killing.'); return `${nm(a)} has made up ${his(a)} mind about ${nm(b)}. The men who know ${him(a)} have stopped asking what ${he(a)}'s doing Thursday.`; }, undefined),
      mk('stand', 'Both sides stand down', 1.5, (c2) => { heatBy(t, -25); grudge(oa, ob, -6); close(c2, t, 'put away', 'They stood down.'); return 'Both sides stood down in the same week. Each claims the other blinked first. Each of them is lying, and each of them knows it.'; }, undefined),
    ] };
  },
  acts: (c, t) => {
    const s = sides(c, t), p = me(c);
    if (!s || !p || isMe(c, s.a)) return [];
    const mine = p.outfitId === t.outfit || p.outfitId === t.other;
    const pres = skill(p, 'presence'), nerve = skill(p, 'nerve');
    return [
      { key: 'talk', label: 'Go between them', hint: `Presence ${pres}. A quiet word with both sides. 2h.`, hours: 2, off: !mine, req: !mine ? 'Not your quarrel' : undefined,
        run: (c2) => { if (dice(c2, pct(0.4 + (pres - 8) * 0.04))) { heatBy(t, -18); esteem(c2.w, s.a, p, 'went_between', 6); esteem(c2.w, s.b, p, 'went_between', 6); return 'You carried a word each way, and neither was what it had been when it left. You sanded a little off each one. By Friday the two of them were talking about the weather.'; } heatBy(t, 5); return 'You tried, and both sides decided you were the other side\'s man. You spent the evening eating alone.'; } },
      { key: 'press', label: 'Push it along', hint: `Nerve ${nerve}. A word in the wrong ear. If you are seen, both sides know it was you. 1h.`, hours: 1, off: !mine, req: !mine ? 'Not your quarrel' : undefined,
        run: (c2) => { heatBy(t, 14); if (dice(c2, 25)) { slight(c2.w, s.a, p, 'stirred_it', 6); slight(c2.w, s.b, p, 'stirred_it', 6); return 'It was traced to you. Both crews know who has been talking, and neither is talking to you.'; } return 'A word here and a word there, and the temperature went up a notch. Nobody knows who turned the dial.'; } },
    ] satisfies TAct[];
  },
};
registerArc(skirmish);
void loyalty;
