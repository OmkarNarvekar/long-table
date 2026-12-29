// Plan: a campaign against another outfit, told as the months before the blow rather than the blow. A boss who wants a
// rival's ground scouts it, finds a man inside, sees who will stand aside, waits for a reason or makes one, and then
// moves. The player can run one (from the table), be sent to do a part of one, or be on the receiving end and hear it
// coming. Other bosses run them too, and the player hears how they go.
import type { Outfit, Person, Thread, World } from '../types';
import { age, has, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { first, nm, his, him, he, He } from '../text';
import { declareWar, atWar, inTruce, startOp } from '../ops';
import { startScheme } from '../schemes';
import { outfitStrength } from '../family';
import { members } from '../outfits';
import { venuesOf } from '../street';
import { addHeat } from '../law';
import { esteem, price, slight } from '../stories/kit';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** Kept small on purpose: a plan is the story of how a war comes about, and must not push the city towards one on its own. */
const grudge = (from: Outfit | undefined, to: Outfit | undefined, n: number) => { if (from && to) (from.grudges ??= {})[to.id] = Math.max(0, (from.grudges[to.id] ?? 0) + (n > 0 ? Math.ceil(n * 0.4) : Math.floor(n * 0.8))); };

const sides = (c: Ctx, t: Thread): { o: Outfit; x: Outfit; a?: Person; b?: Person } | undefined => {
  const o = t.outfit !== undefined ? c.w.outfits[t.outfit] : undefined, x = t.other !== undefined ? c.w.outfits[t.other] : undefined;
  if (!o || !x || o.dissolved || x.dissolved) return undefined;
  const a = per(c.w, t.a), b = per(c.w, t.b);
  return { o, x, a: a && isAlive(a) ? a : undefined, b: b && isAlive(b) ? b : undefined };
};
/** The man who would lead a thing against them: the best capo or soldier, not a man at the top. */
function leaderFor(c: Ctx, o: Outfit): Person | undefined {
  const m = members(c.w, o).filter((p) => (p.rank === 'capo' || p.rank === 'soldier') && !isJailed(c.w, p) && p.id !== c.w.player.charId);
  return m.sort((p, q) => (skill(q, 'nerve') + q.standing / 10 + (q.rank === 'capo' ? 3 : 0)) - (skill(p, 'nerve') + p.standing / 10 + (p.rank === 'capo' ? 3 : 0)))[0];
}
const ratioOf = (w: World, o: Outfit, x: Outfit) => outfitStrength(w, o) / Math.max(1, outfitStrength(w, x));
/** How ready the plan is, 0 to 100: what is known, who is inside, who will stand aside, against how the two outfits stack up. */
const readiness = (w: World, t: Thread, o: Outfit, x: Outfit) => Math.max(0, Math.min(100, Math.round(num(t, 'intel') * 9 + num(t, 'inside') * 14 + num(t, 'cover') * 10 + (num(t, 'reason') ? 14 : 0) + (ratioOf(w, o, x) - 1) * 25)));
const wordOf = (r: number) => (r >= 75 ? 'ready' : r >= 50 ? 'almost ready' : r >= 25 ? 'taking shape' : 'hardly begun');

/** The player starts one from the table. */
export function startPlan(c: Ctx, x: Outfit): string {
  const { w } = c;
  const p = me(c);
  if (!p || p.outfitId === null) return 'You have no outfit to plan with.';
  const o = w.outfits[p.outfitId];
  if (!o || x.id === o.id || x.dissolved) return 'There is nobody to plan against.';
  if (!['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank)) return 'A plan against another family is not a soldier\'s to make.';
  if (atWar(w, o.id, x.id)) return 'You are already at war with them.';
  if (live(w, 'plan').some((t) => t.a === p.id || (t.outfit === o.id && t.other === x.id))) return 'There is already a plan on the table against them, or one of yours is running.';
  const approved = p.rank !== 'capo';
  openThread(c, 'plan', { a: p.id, b: x.boss, outfit: o.id, other: x.id, stage: approved ? 'scout' : 'approval', wait: [8, 20], heat: 10, vars: { intel: 0, inside: 0, cover: 0, reason: 0, player: 1 } });
  return approved ? `You told the table you wanted to know everything about ${x.name}, down to who sweeps up. It is on the Threads page.` : `You will have to take it to the old man before you take it anywhere else. It is on the Threads page.`;
}

const plan: Arc = {
  kind: 'plan', noun: 'A plan', cap: 5,
  name: (c, t) => { const s = sides(c, t); return s ? `${s.o.name} against ${s.x.name}` : 'A plan'; },
  line: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'It is over.';
    const r = readiness(c.w, t, s.o, s.x);
    const owner = t.vars.player ? 'Yours' : '';
    return `${owner ? `${owner}: ` : ''}${s.o.name} against ${s.x.name}, ${wordOf(r)}. ${t.stage === 'approval' ? 'The old man hasn\'t heard of it yet.' : t.stage === 'scout' ? 'They are counting what the other side has.' : t.stage === 'inside' ? 'They want a man on the inside.' : t.stage === 'allies' ? 'They are seeing who\'ll look the other way.' : t.stage === 'pretext' ? 'They are waiting for a reason, or making one up.' : 'It is close.'}`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)) && !!t.vars.player,
  over: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'one of them is gone';
    if (atWar(c.w, s.o.id, s.x.id)) return 'war';
    if (t.vars.player && !isMe(c, per(c.w, t.a))) return 'passed';
    if (!t.vars.player && !s.a) return 'the man behind it is gone';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const os = Object.values(w.outfits).filter((o) => !o.dissolved);
    const pairs: { o: Outfit; x: Outfit; s: number }[] = [];
    for (const o of os) {
      const boss = per(w, o.boss);
      if (!boss || !isAlive(boss) || boss.id === w.player.charId) continue;
      for (const k in o.grudges ?? {}) {
        const x = w.outfits[Number(k)];
        const g = o.grudges![Number(k)];
        if (!x || x.dissolved || g < 45 || atWar(w, o.id, x.id) || inTruce(w, o.id, x.id)) continue;
        if (live(w, 'plan').some((t) => (t.outfit === o.id && t.other === x.id) || (t.outfit === x.id && t.other === o.id))) continue;
        pairs.push({ o, x, s: g / 20 + (has(boss, 'ruthless') || has(boss, 'hotblooded') ? 2 : 0) });
      }
    }
    const pick = rng.weighted(pairs, (q) => q.s);
    if (!pick || !rng.chance(0.1)) return;
    const { o, x } = pick;
    const t = openThread(c, 'plan', { a: o.boss!, b: x.boss, outfit: o.id, other: x.id, stage: 'scout', wait: [30, 70], heat: 20, vars: { intel: 0, inside: 0, cover: 0, reason: 0 } });
    say(c, t, `${nm(per(w, o.boss)!)} has begun, quietly, to ask what ${x.name} has and where it keeps it, and who has the key, and whether he sleeps.`);
  },
  beat: (c, t) => {
    const { w } = c;
    const s = sides(c, t);
    if (!s) return undefined;
    const { o, x } = s;
    const P = me(c);
    const boss = per(w, o.boss), foe = per(w, x.boss);
    const r = readiness(w, t, o, x);
    const known = `${x.name}: ${members(w, x).length === 1 ? 'one man' : `${members(w, x).length} men`}, ${venuesOf(w, x).length === 1 ? 'one place' : `${venuesOf(w, x).length} places`}, ${foe ? `led by ${nm(foe)}` : 'with nobody at the head'}. By the old men's reckoning ${ratioOf(w, o, x) >= 1.15 ? 'you are stronger' : ratioOf(w, o, x) >= 0.85 ? 'you are about even, which is the worst kind of odds' : 'they are stronger, and they know it'}.`;

    // ------------------------------------------------ the player's own plan
    if (t.vars.player && P && isMe(c, per(w, t.a))) {
      const mk = (key: string, label: string, hint: string, wt: number, f: (c2: Ctx) => string, extra: Partial<TOpt> = {}): TOpt => ({ key, label, hint, w: wt, ...extra, run: (c2) => f(c2) });
      if (t.stage === 'approval') return {
        stamp: 'THE PLAN', art: 'table', me: true, title: 'The old man has to know', text: `A capo doesn't move against another outfit on his own say-so. A capo who does has started something bigger than himself, and usually the last thing he starts. ${boss ? nm(boss) : 'The old man'} will want to hear it from you, and he'll want to hear why, over a plate of something, with his napkin tucked in. ${known}`,
        opts: [
          mk('ask', 'Put it to him straight', `Presence ${skill(P, 'presence')}, and what he thinks of you.`, 2, (c2) => { const ok = boss && dice(c2, pct(0.4 + (skill(P, 'presence') - 8) * 0.03 + loyalty(c2.w, boss.id, P.id) / 80)); if (ok) { go(c2, t, 'scout', [10, 25]); return `${nm(boss!)} heard you out, asked two questions, wiped ${his(boss)} mouth, and said to go on, and to tell ${him(boss)} nothing until you had something to tell. From ${him(boss)} that's a blessing. From anybody else it's a shrug.`; } if (boss) slight(c2.w, boss, P, 'overreached', 5); close(c2, t, 'refused', 'The old man would not have it.'); return `${boss ? nm(boss) : 'He'} said the time wasn't right, in the voice that means it isn't your place. You won't be asked to dinner for a while.`; }, { facts: { odds: boss ? pct(0.4 + (skill(P, 'presence') - 8) * 0.03 + loyalty(w, boss.id, P.id) / 80) : 40, basis: `Presence ${skill(P, 'presence')}, and the old man's regard for you`, good: 'you have his leave', bad: 'you were told your place' } }),
          mk('drop', 'Say you were only thinking aloud', 'It is safe, and it is dull.', 1, (c2) => { close(c2, t, 'dropped', 'You let it drop.'); return 'You said you had only been thinking aloud. Nobody believed it. They did believe you had the sense to stop, which counted for something.'; }),
        ],
      };
      if (t.stage === 'scout') return {
        stamp: 'THE PLAN', art: 'street', me: true, title: `What ${x.name} has`, text: `${known} You know a little. A plan is made of things you know, and you don't know where they keep the money, or who carries it, or what time the bar shuts. ${num(t, 'intel') ? `You've learned ${num(t, 'intel') === 1 ? 'one thing' : `${num(t, 'intel')} things`} so far.` : ''}`,
        opts: [
          mk('eyes', `Put eyes on their places (${money(price(w, 300))})`, 'Boys on corners, a man at a window. Somebody notices.', 2, (c2) => { P.wealth -= price(c2.w, 300); bump(t, 'intel', 2); go(c2, t, num(t, 'intel') >= 4 ? 'inside' : 'scout', [30, 60]); if (dice(c2, 20)) { grudge(x, o, 5); return `Your boys came back with a phone book's worth of places and hours. One of them was seen, buying a paper he didn't read, and ${x.name} now knows somebody is counting.`; } return `Your boys came back with a phone book's worth: where they keep it, who carries it, and when the bar closes, and what the bartender's wife is called.`; }, { off: P.wealth < price(w, 300), req: P.wealth < price(w, 300) ? money(price(w, 300)) : undefined }),
          mk('buy', `Buy a bartender and a bookmaker (${money(price(w, 600))})`, 'They hear everything. They also talk, and they are not choosy about to whom.', 2, (c2) => { P.wealth -= price(c2.w, 600); bump(t, 'intel', 3); go(c2, t, num(t, 'intel') >= 4 ? 'inside' : 'scout', [30, 60]); return `Two men who hear everything were glad to tell you some of it, and gladder to take the money. You know now who owes ${x.name}, and who is afraid of them, and who owes money to both.`; }, { off: P.wealth < price(w, 600), req: P.wealth < price(w, 600) ? money(price(w, 600)) : undefined }),
          mk('listen', 'Listen, and say nothing', 'Free. Slow.', 3, (c2) => { bump(t, 'intel', 1); go(c2, t, num(t, 'intel') >= 4 ? 'inside' : 'scout', [30, 60]); return 'You listened at three tables and a christening. You learned something. It is amazing what men say in front of a fellow they think is eating.'; }),
        ],
      };
      if (t.stage === 'inside') {
        const mark = members(w, x).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && q.rank !== 'underboss' && !isJailed(w, q)).sort((a, b) => (has(b, 'greedy') ? 6 : 0) - (has(a, 'greedy') ? 6 : 0) + loyalty(w, a.id, x.boss ?? -1) - loyalty(w, b.id, x.boss ?? -1))[0];
        return {
          stamp: 'THE PLAN', art: 'envelope', me: true, title: 'A man on the inside', text: `Plans fail because somebody on the other side knew, and work because somebody didn't. ${mark ? `${nm(mark)} of ${x.name} is a ${has(mark, 'greedy') ? 'greedy' : 'tired'} ${mark.rank}, and ${he(mark)}'s stopped believing in the man ${he(mark)} works for. ${He(mark)} talks about ${his(mark)} pension.` : 'There is nobody obvious.'} ${known}`,
          opts: [
            mk('turn', mark ? `Turn ${first(mark)} (${money(price(w, 1500))})` : 'Turn a man', 'A scheme. It takes weeks, and he may talk. If it works, you have a man in their house.', 2, (c2) => { P.wealth -= price(c2.w, 1500); const sc = startScheme(c2, 'turn', P, mark!, 'the plan', { noRecruit: true }); sc.how = 'money'; t.vars.turnId = sc.id; bump(t, 'inside', 1); go(c2, t, 'allies', [30, 60]); return `You sent word to ${first(mark!)} through a man who knows a man who owes a man. It is on the Threads page, with the other schemes.`; }, { off: !mark || P.wealth < price(w, 1500), req: !mark ? 'Nobody' : P.wealth < price(w, 1500) ? money(price(w, 1500)) : undefined }),
            mk('cop', `Pay a policeman to look the other way (${money(price(w, 700))})`, 'Not a man inside. A man who will not see anything.', 1, (c2) => { P.wealth -= price(c2.w, 700); bump(t, 'cover', 1); go(c2, t, 'allies', [30, 60]); return 'A sergeant who used to be careful about your rivals has gone careless. He didn\'t say why. He took the envelope like it was the rent.'; }, { off: P.wealth < price(w, 700), req: P.wealth < price(w, 700) ? money(price(w, 700)) : undefined }),
            mk('none', 'Go without', 'It is cheaper. It is also blind.', 1, (c2) => { go(c2, t, 'allies', [30, 60]); return 'You decided you would rather have nobody to be afraid of, inside or out. This is a way to sleep, and a worse way to wake up.'; }),
          ],
        };
      }
      if (t.stage === 'allies') {
        const y = Object.values(w.outfits).filter((q) => !q.dissolved && q.id !== o.id && q.id !== x.id).sort((a, b) => (b.grudges?.[x.id] ?? 0) - (a.grudges?.[x.id] ?? 0))[0];
        const yb = y ? per(w, y.boss) : undefined;
        const ok = (pr: number) => dice(c, pr);
        void ok;
        return {
          stamp: 'THE PLAN', art: 'table', me: true, title: 'Who will stand aside', text: `Everybody has an opinion about a plan, and most of them have lunch with the man you're planning on. ${y && yb ? `${nm(yb)} of ${y.name} has no love for ${x.name}, and every reason to see it made smaller. ` : ''}The Commission, if there is one, will want to be told, or will want to say afterward that it had been.`,
          opts: [
            mk('ask', y ? `Ask ${yb ? first(yb) : y.name} to keep out of it (${money(price(w, 800))})` : 'Ask another outfit to keep out of it', `Presence ${skill(P, 'presence')}. An envelope, and a favour owed.`, 2, (c2) => { P.wealth -= price(c2.w, 800); if (dice(c2, pct(0.5 + (skill(P, 'presence') - 8) * 0.035 + ((y?.grudges?.[x.id] ?? 0) / 100)))) { bump(t, 'cover', 2); go(c2, t, 'pretext', [30, 60]); return `${yb ? nm(yb) : 'Their old man'} said he would see nothing, hear nothing, and be in Florida for the month with his wife's sister. He took the envelope as a courtesy and not a payment, and counted it twice.`; } grudge(x, o, 8); go(c2, t, 'pretext', [30, 60]); return `${yb ? nm(yb) : 'Their old man'} said he would think about it. What he thought about it, it turns out, he told ${x.name}. They have heard you have been asking.`; }, { off: !y || P.wealth < price(w, 800), req: !y ? 'Nobody' : P.wealth < price(w, 800) ? money(price(w, 800)) : undefined }),
            mk('alone', 'Go without anyone\'s leave', 'Nobody to ask, nobody to tell.', 2, (c2) => { go(c2, t, 'pretext', [30, 60]); return 'You asked nobody. It will be said afterwards that you should have, by the same men who would have said no.'; }),
          ],
        };
      }
      if (t.stage === 'pretext') return {
        stamp: 'THE PLAN', art: 'alley', me: true, title: 'A reason', text: `A war needs a reason, or at least something you can say at the funeral. ${r >= 50 ? 'You have most of what you need.' : 'You don\'t have all you need.'} ${foe ? `${nm(foe)} will not hand you one for free.` : ''}`,
        opts: [
          mk('wait', 'Wait for them to give you one', 'They will. Men do, if you wait.', 3, (c2) => { if (dice(c2, 40)) { t.vars.reason = 1; go(c2, t, 'blow', [20, 50]); return `A man of ${x.name}'s was caught where he had no business, and said something about you to the wrong person, in the wrong accent. It isn't much. It'll do.`; } go(c2, t, 'pretext', [40, 80]); return 'Nothing came. They are being careful. It is nearly a shame.'; }),
          mk('incident', 'Arrange an incident', `Cunning ${skill(P, 'cunning')}. A fire, a truck, a man's hat. If you're caught, you handed them the reason.`, 1, (c2) => { if (dice(c2, pct(0.5 + (skill(P, 'cunning') - 8) * 0.04))) { t.vars.reason = 1; grudge(o, x, 15); go(c2, t, 'blow', [20, 50]); return `A truck of ${x.name}'s burned on the pier. The fire department said a wiring fault, and said it looking at their boots. The street has decided whose fault it is.`; } grudge(x, o, 14); t.vars.reason = 0; go(c2, t, 'blow', [20, 50]); return `It was traced. ${x.name} has a name, and it is yours, and they have written it on the wall in the club. They have a reason now. So do you, but yours is a worse one.`; }),
          mk('offer', 'Offer a sit-down, and break it', `Presence ${skill(P, 'presence')}. It makes them look scared, or you look crooked.`, 1, (c2) => { if (dice(c2, pct(0.45 + (skill(P, 'presence') - 8) * 0.04))) { t.vars.reason = 1; grudge(o, x, 12); go(c2, t, 'blow', [20, 50]); return `You offered, and they refused, and you let it be known who'd refused. It isn't much of a reason. It's enough of one.`; } slight(c2.w, foe!, P, 'broke_the_table', 6); go(c2, t, 'blow', [20, 50]); return 'It was seen for what it was. Some of your own men were embarrassed, and looked at their shoes at the next table.'; }),
        ],
      };
      // the blow
      const leader = leaderFor(c, o);
      const targets = members(w, x).filter((q) => q.rank === 'underboss' || q.rank === 'consigliere' || q.rank === 'capo');
      const place = venuesOf(w, x).sort((a, b) => b.tier - a.tier)[0];
      return {
        stamp: 'THE PLAN', art: 'car', me: true, title: 'The blow', text: `You have done what can be done. By the old men's reckoning it is ${wordOf(r)} (${r} out of 100). ${known} What's left is the part nobody can plan, and it's yours.`,
        opts: [
          mk('war', `Declare it, and take the war to ${x.name}`, `${r >= 50 ? 'You are as ready as you will ever be.' : 'You are not as ready as you would like.'} It is the whole thing.`, r >= 55 ? 3 : 1, (c2) => { const wr = declareWar(c2, o, x, `what ${x.name} has, and what was said`); close(c2, t, wr ? 'war' : 'blocked', wr ? 'It is war.' : 'It could not be made.'); return wr ? `It is war. ${r >= 50 ? 'You prepared well.' : 'You prepared as well as you could, which will have to do.'} The War Room has the rest.` : 'It could not be made. There is a truce, or an understanding, or somebody\'s cousin. You will have to wait.'; }, { off: inTruce(w, o.id, x.id), req: inTruce(w, o.id, x.id) ? 'There is a truce' : undefined }),
          mk('hit', 'Take one of their men first', 'A killing, quietly, to see how they take it. The old men will know whose it was.', 1, (c2) => { const tg = targets[0]; if (leader && tg) { startOp(c2, o, 'hit', leader, { target: tg.id, player: true }); grudge(x, o, 20); close(c2, t, 'hit', 'A hit was sent.'); return `${nm(leader)} has been given a name: ${nm(tg)}. It is an operation now, and it will run its course.`; } return 'You had nobody to send, or nobody worth sending at.'; }, { off: !leader || !targets.length, req: !leader ? 'Nobody to send' : !targets.length ? 'Nobody worth it' : undefined }),
          mk('take', 'Take one of their places', 'A takeover of a venue. Not war, officially. It nearly always turns into it.', 2, (c2) => { if (leader && place) { startOp(c2, o, 'takeover', leader, { venue: place.id, player: true }); grudge(x, o, 12); close(c2, t, 'takeover', 'A takeover was begun.'); return `${nm(leader)} has been given ${place.name}. It is an operation.`; } return 'There was nothing worth taking, or nobody to take it.'; }, { off: !leader || !place, req: !leader ? 'Nobody to send' : !place ? 'Nothing worth taking' : undefined }),
          mk('stop', 'Call it off', 'It has cost you something, and not everything.', 1, (c2) => { close(c2, t, 'called off', 'You called it off.'); return 'You called it off. Nobody outside the room will ever know it was begun, which is the best kind of success: the kind you can\'t brag about.'; }),
        ],
      };
    }

    // ------------------------------------------------ the player is sent to do a part of somebody's plan, or hears of one against him
    const inO = P && P.outfitId === o.id && !isMe(c, per(w, t.a)) && !isJailed(w, P);
    const inX = P && P.outfitId === x.id && !isJailed(w, P);
    if (inO && t.stage === 'scout' && P!.rank !== 'boss' && P!.rank !== 'underboss') {
      const disc = skill(P!, 'discretion'), cun = skill(P!, 'cunning');
      return {
        stamp: 'THE PLAN', art: 'street', me: true, title: `${boss ? first(boss) : 'The old man'} wants to know about ${x.name}`, text: `${P!.capo !== undefined && per(w, P!.capo) ? nm(per(w, P!.capo)!) : (boss ? nm(boss) : 'Your capo')} wants somebody to sit outside ${x.name}'s warehouse for three nights and write down who goes in, who comes out, and who carries what. He didn't say why. He didn't need to. Somebody gets asked, and it may as well be the man who wants to be noticed. It will be cold. Bring a thermos.`,
        opts: [
          { key: 'care', label: 'Do it carefully, in shifts', hint: `Discretion ${disc}. Slow, and cold.`, w: 3, facts: { odds: pct(0.55 + (disc - 8) * 0.04), basis: `Discretion ${disc}`, good: 'a list the old men will read, and your name on it', bad: 'you were seen, and ' + x.name + ' knows someone is counting' }, run: (c2) => { if (dice(c2, pct(0.55 + (disc - 8) * 0.04))) { bump(t, 'intel', 3); P!.standing += 2; if (boss) esteem(c2.w, boss, P!, 'did_the_watching', 8); go(c2, t, 'inside', [30, 60]); return `You sat in a borrowed Ford, then a bakery window, then a bar that served coffee like warm tar. You wrote down fifty names and two numbers that mattered. It went upstairs with your name on top.`; } grudge(x, o, 6); addHeat(P!, 6); bump(t, 'intel', 1); go(c2, t, 'inside', [30, 60]); return `A man in a doorway looked at you too long. You went home and wrote down what you could. It wasn't enough, and ${x.name} has a new reason to lock the doors and buy a dog.`; } },
          { key: 'fast', label: 'Do it fast, and loud', hint: `Cunning ${cun}. You get it done, and they notice you doing it.`, w: 1, run: (c2) => { bump(t, 'intel', 2); grudge(x, o, 8); P!.standing += 1; go(c2, t, 'inside', [30, 60]); return 'You were done in a night and a half, and sloppy. There is a list. There is also an angry man at the warehouse with a flashlight.'; } },
          { key: 'pass', label: 'Give it to a boy', hint: 'Not your hands. Not your name. Not your fault.', w: 1, run: (c2) => { bump(t, 'intel', 1); go(c2, t, 'inside', [30, 60]); return 'You gave it to a boy, and the boy did what boys do: ate a sandwich and fell asleep. It is a poor list. Nobody will remember who gave it to him, which was the idea.'; } },
        ],
      };
    }
    if (inX && (t.stage === 'pretext' || t.stage === 'blow')) {
      return {
        stamp: 'A WARNING', art: 'telephone', me: true, title: `Word about ${o.name}`, text: `A fellow who owes you ten dollars and has a cousin on the other side tells you ${o.name} has been counting your trucks. He said it fast, in a doorway, with his collar up, and didn't wait to be thanked. ${boss ? `${nm(boss)} would want to hear it, if you tell ${him(boss)}.` : ''}`,
        opts: [
          { key: 'tell', label: 'Take it to the old man', hint: 'He might not take it seriously. He might remember who told him.', w: 3, run: (c2) => { t.vars.warned = 1; const b2 = per(c2.w, x.boss); if (b2) esteem(c2.w, b2, P!, 'brought_him_word', 8); P!.standing += 1; go(c2, t, t.stage, [20, 40]); return `${b2 ? nm(b2) : 'The old man'} listened and said nothing, and by Friday there were two more men on the door, both large, one of them eating an orange. That was your word.`; } },
          { key: 'meet', label: `Go and see their capo`, hint: `Presence ${skill(P!, 'presence')}. It might defuse it. It also tells them you know.`, w: 1, run: (c2) => { if (dice(c2, pct(0.35 + (skill(P!, 'presence') - 8) * 0.04))) { grudge(o, x, -12); close(c2, t, 'defused', 'It was defused.'); return 'You went to see them, and said you had heard, and what you would do about it, and what you would not. It was a long half hour, with coffee nobody drank. It may have been enough.'; } grudge(o, x, 6); return 'You went, and said it, and they smiled and offered you a pastry. It is not clear that you helped.'; } },
          { key: 'ignore', label: 'Tell nobody', hint: 'It might be nothing. It is not nothing.', w: 1, run: (c2) => { go(c2, t, t.stage, [20, 40]); return 'You told nobody. It was the kind of thing a man hopes is nothing, and he hopes it every night at three in the morning.'; } },
        ],
      };
    }

    // ------------------------------------------------ their plan, narrated
    const A = boss ? nm(boss) : o.name, Xn = x.name;
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (!t.done) go(c2, t, next, wait); return out; } });
    if (t.stage === 'scout') return { stamp: 'THE PLAN', art: 'street', title: 'Looking', text: '', opts: [mk('look', 'They look', 1, () => { bump(t, 'intel', 2); return `${o.name} has had men watching ${Xn}'s places, in the same two cars, in the same hats. It is not subtle. It isn't meant to be.`; }, 'inside', [40, 90])] };
    if (t.stage === 'inside') return { stamp: 'THE PLAN', art: 'envelope', title: 'A man inside', text: '', opts: [
      mk('buy', 'They find a man', 2, () => { bump(t, 'inside', 1); return `It is said that ${A} has a man inside ${Xn}. Nobody can say who. That is the point of a man inside.`; }, 'pretext', [40, 90]),
      mk('none', 'They do without', 1, () => `${A} didn't find a man, or didn't look, or looked and found a priest.`, 'pretext', [40, 90]),
    ] };
    if (t.stage === 'pretext') return { stamp: 'THE PLAN', art: 'alley', title: 'A reason', text: '', opts: [
      mk('wait', 'They wait for a reason', 2, (c2) => { if (dice(c2, 40)) t.vars.reason = 1; return `${A} is a patient man, or is pretending to be one. ${num(t, 'reason') ? 'A reason has turned up, as they do.' : 'No reason has turned up yet.'}`; }, 'blow', [30, 70]),
      mk('make', 'They make one', 1, (c2) => { grudge(o, x, 12); t.vars.reason = 1; return `Something happened to a truck of ${Xn}'s, and everyone knows whose fault it's supposed to be, and nobody will say it to a cop.`; }, 'blow', [30, 70]),
    ] };
    const warned = num(t, 'warned') === 1;
    return { stamp: 'THE PLAN', art: 'car', title: 'The blow', text: '', opts: [
      mk('war', `${A} declares war`, (readiness(w, t, o, x) >= 45 ? 0.7 : 0.2) * (warned ? 0.4 : 1), (c2) => { const wr = declareWar(c2, o, x, 'what was said, and what has been seen'); close(c2, t, wr ? 'war' : 'blocked'); return wr ? `${A} has gone to war with ${Xn}.` : `${A} wanted war and could not have it.`; }, 'done', [1, 1]),
      mk('hit', `${A} takes a man first`, 0.25, (c2) => { const ld = leaderFor(c2, o), tg = members(c2.w, x).filter((q) => q.rank === 'capo' || q.rank === 'underboss')[0]; if (ld && tg) startOp(c2, o, 'hit', ld, { target: tg.id }); close(c2, t, 'hit'); return ld && tg ? `${nm(tg)} of ${Xn} has been marked.` : `${A} found nobody to send.`; }, 'done', [1, 1]),
      mk('stop', `${A} thinks better of it`, warned ? 4 : 2, (c2) => { grudge(o, x, -10); close(c2, t, 'called off'); return `${A} thought better of it. Nobody knows why, and ${Xn} isn't about to ask.`; }, 'done', [1, 1]),
    ] };
  },
  acts: (c, t) => {
    const s = sides(c, t), P = me(c);
    if (!s || !P || !t.vars.player || !isMe(c, per(c.w, t.a))) return [];
    return [{ key: 'drop', label: 'Call the plan off', hint: 'Whatever is under way stays under way. 0h.', hours: 0, run: (c2) => { close(c2, t, 'called off', 'You called it off.'); return 'You called it off. It was a long way from started, and the men who knew will have forgotten it by Christmas, and will pretend to.'; } }] satisfies TAct[];
  },
};
registerArc(plan);
void age; void remember; void news; void heatBy;
