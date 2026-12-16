// Vendetta: a wrong that will not be let go, kept like a ledger. The player's own is told in the second person, a choice at
// a time: what he wants, what he learns about the man, who he asks, the day. When someone else has sworn one, the player
// hears how it goes, and if it is against him, or his, he is given the chance to see it coming.
import type { Person, Scheme, Thread, World } from '../types';
import { age, closeKin, has, hatred, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { first, he, him, his, nm } from '../text';
import { slap, reconcile } from '../acts';
import { activeScheme, schemesAgainst, startScheme } from '../schemes';
import { addHeat } from '../law';
import { esteem, owes, price, slight, wound } from '../stories/kit';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const ORIGIN: Record<string, string> = {
  killed_kin: 'a death in the family', slapped_public: 'a slap in front of the room', refused_favour: 'a debt of honour that was refused', passed_over: 'the chair that went to the wrong man',
  affair: 'what was done in a bed', affair_spouse: 'what was done in a bed', plotted_murder: 'a plot on his life', beat: 'a beating', beat_kin: 'a beating given to his own', old_blood: 'old blood',
};
const whyOf = (origin: string | undefined) => (origin && ORIGIN[origin]) || 'an old wrong';

const holder = (c: Ctx, t: Thread): Person | undefined => { const x = per(c.w, t.a); return x && isAlive(x) ? x : undefined; };
const target = (c: Ctx, t: Thread): Person | undefined => { const x = per(c.w, t.b); return x && isAlive(x) ? x : undefined; };
const schemeOf = (w: World, t: Thread): Scheme | undefined => { const id = num(t, 'scheme', -1); return id >= 0 ? w.schemes.find((s) => s.id === id) : undefined; };

/** The player has sworn it. Called from the dossier verb, after the oath is taken. */
export function openOwnVendetta(c: Ctx, p: Person, t: Person) {
  if (live(c.w, 'vendetta').some((x) => x.a === p.id && x.b === t.id)) return;
  const plan = p.vendetta?.plan ?? 'ruin';
  openThread(c, 'vendetta', { a: p.id, b: t.id, outfit: p.outfitId ?? undefined, stage: 'ledger', wait: [10, 25], heat: 20, vars: { origin: p.vendetta?.origin ?? 'old_blood', plan, leads: 0, allies: 0, loops: 0 } });
}

const vendetta: Arc = {
  kind: 'vendetta', noun: 'A vendetta', cap: 8,
  name: (c, t) => { const a = per(c.w, t.a), b = per(c.w, t.b); return a && b ? (isMe(c, a) ? `You and ${first(b)}` : isMe(c, b) ? `${first(a)} and you` : `${first(a)} and ${first(b)}`) : 'A vendetta'; },
  line: (c, t) => {
    const a = per(c.w, t.a), b = per(c.w, t.b);
    if (!a || !b) return 'It is over.';
    const who = isMe(c, a) ? 'You' : nm(a), whom = isMe(c, b) ? 'you' : nm(b);
    const s = schemeOf(c.w, t);
    const stage = t.stage === 'ledger' ? 'is keeping the ledger' : t.stage === 'patience' ? 'is waiting, and watching' : t.stage === 'allies' ? 'is looking for hands' : t.stage === 'day' ? 'has chosen a day' : s && !s.done ? 'is under way' : 'is being reckoned';
    return `${who} ${isMe(c, a) ? stage.replace('is ', 'are ').replace('has ', 'have ') : stage}, for ${whyOf(String(t.vars.origin))}, against ${whom}.`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)),
  over: (c, t) => {
    const a = per(c.w, t.a), b = per(c.w, t.b);
    if (!a || !isAlive(a)) return 'the holder died';
    if (!b || !isAlive(b)) return t.stage === 'reckoning' ? undefined : 'the man is dead';
    if (!a.vendetta && !isMe(c, a) && t.stage !== 'reckoning') return 'it was put down';
    return undefined;
  },
  seed: (c, circle) => {
    const { w, rng } = c;
    const n = live(w, 'vendetta').length;
    if (n >= 8 || !rng.chance(0.3)) return;   // the cheap question first: the search below walks everybody alive
    const have = new Set(live(w, 'vendetta').map((t) => `${t.a}>${t.b}`));
    const cands: Person[] = [];
    for (const id of circle) {
      const q = w.people[id];
      if (q && isAlive(q) && q.vendetta && q.vendetta.target !== undefined && isAlive(w.people[q.vendetta.target]) && !have.has(`${q.id}>${q.vendetta.target}`)) cands.push(q);
    }
    // somebody who has sworn it against a man in the player's circle, too
    for (const id of w.idx?.alive ?? []) {
      const q = w.people[id];
      if (!q.vendetta || q.tier !== 'full' || have.has(`${q.id}>${q.vendetta.target}`)) continue;
      if (circle.has(q.vendetta.target) && !cands.includes(q)) cands.push(q);
      if (cands.length > 24) break;
    }
    if (!cands.length) return;
    const q = rng.pick(cands), v = q.vendetta!;
    const t = openThread(c, 'vendetta', { a: q.id, b: v.target, outfit: q.outfitId ?? undefined, stage: 'ledger', wait: [25, 70], heat: 25, vars: { origin: v.origin, plan: v.plan, leads: 0, allies: 0, loops: 0 } });
    say(c, t, `${nm(q)} has sworn it against ${nm(w.people[v.target])}, for ${whyOf(v.origin)}. Those who know ${him(q)} say it will not be quick.`);
  },
  beat: (c, t) => {
    const { w } = c;
    const a = holder(c, t), b = target(c, t);
    if (!a) return undefined;
    const P = me(c);
    const plan = String(t.vars.plan ?? 'ruin');
    const why = whyOf(String(t.vars.origin));
    const s = schemeOf(w, t);

    // ------------------------------------------------ the player's own
    if (isMe(c, a)) {
      if (!b) {
        return { stamp: 'THE LEDGER', art: 'church', me: true, title: 'It is finished', text: `${t.stage === 'reckoning' ? 'It is done.' : 'The man you swore it against is dead, by someone else\'s hand or his own.'} The ledger is closed, and you did not close it. You expected to feel something. You are not sure what you feel.`, opts: [{ key: 'ok', label: 'Close the book', w: 1, run: (c2) => { a.vendetta = undefined; close(c2, t, 'closed', 'It was closed.'); return 'You put it away. It had been a long time since you thought of anything else.'; } }] };
      }
      const B = first(b);
      const leads = num(t, 'leads'), allies = num(t, 'allies');
      if (t.stage === 'ledger') {
        const mk = (key: string, aim: string, label: string, hint: string, wt: number, text: string): TOpt => ({ key, label, hint, w: wt, run: (c2) => { t.vars.aim = aim; go(c2, t, 'patience', [25, 55]); return text; } });
        return {
          stamp: 'THE LEDGER', art: 'church', me: true, title: `${B} will answer`,
          text: `You said it in front of the family, and a thing said in front of the family cannot be unsaid. ${nm(b)} owes you ${why}. What is it that you want? A man who does not know will do the wrong thing slowly. ${plan === 'kill' ? 'You have always been a man who thinks in one direction.' : plan === 'ruin' ? 'You have always been a man who thinks in ledgers.' : 'You have always been a man for whom the worst thing is to be laughed at.'}`,
          opts: [
            mk('blood', 'blood', 'Blood', 'Nothing else balances it. It is also the one that cannot be taken back.', plan === 'kill' ? 3 : 1, `You wrote it down in your head: ${B}, dead. It has the plainness of arithmetic.`),
            mk('ruin', 'ruin', 'Ruin', 'Take what he has, and let him live on what is left. Slower, and it leaves a man who is still looking at you.', plan === 'ruin' ? 3 : 1, `You wrote it down: everything ${B} has, and everything ${he(b)} is. A man can be ruined and go on breathing for years.`),
            mk('shame', 'shame', 'Shame', 'Make him small in front of the ones he cares about. Presence, and a good room.', plan === 'humiliate' ? 3 : 1, `You wrote it down: ${B}, in front of the people who matter to him, with nothing to say.`),
            mk('hold', 'hold', 'Hold it', 'Not yet, and perhaps not at all. A grudge kept ready is a kind of leverage.', 0.5, `You told yourself you would keep it, ready, like a gun in a drawer. Whether you will use it is a question you are not yet ready to answer.`),
          ],
        };
      }
      if (t.stage === 'patience') {
        const loops = num(t, 'loops');
        const next = (c2: Ctx, more: boolean) => { t.vars.loops = loops + 1; go(c2, t, more && loops < 2 ? 'patience' : 'allies', [30, 60]); };
        return {
          stamp: 'THE LEDGER', art: 'street', me: true, title: `What you know about ${B}`,
          text: `${leads === 0 ? `You know where ${B} lives and where ${he(b)} drinks, which is what everybody knows.` : `You have learned ${leads === 1 ? 'one thing' : `${leads} things`} about ${B}.`} Revenge is mostly this: months of knowing where a man will be. ${t.vars.wary ? `${B} has started to look over ${his(b)} shoulder, which makes it harder.` : ''} How do you spend the time?`,
          opts: [
            { key: 'waiter', label: `Pay the waiter where he eats (${money(price(w, 150))})`, hint: 'He will tell you when he comes, who with, and what he orders. Safe, as these things go.', w: 3, off: P ? P.wealth < price(w, 150) : true, req: P && P.wealth < price(w, 150) ? money(price(w, 150)) : undefined,
              run: (c2) => { P!.wealth -= price(c2.w, 150); bump(t, 'leads', 1); next(c2, true); if (dice(c2, 10)) { t.vars.wary = 1; return `The waiter told you what you asked, and a week later told ${B} that someone had asked. It was a small mistake and ${B} will not forget it.`; } return `The waiter told you what you wanted for the price of a coat. You know now when ${B} comes, who with, and which door he prefers.`; } },
            { key: 'ask', label: 'Ask around about him quietly', hint: `Cunning ${P ? skill(P, 'cunning') : 8}. Who he trusts, what he is afraid of.`, w: 2, facts: { odds: pct(0.5 + ((P ? skill(P, 'cunning') : 8) - 8) * 0.04), basis: `Cunning ${P ? skill(P, 'cunning') : 8}`, good: 'you learn something that can be used', bad: 'word gets back to him that you have been asking' },
              run: (c2) => { const ok = dice(c2, pct(0.5 + (skill(P!, 'cunning') - 8) * 0.04)); if (ok) { bump(t, 'leads', 1); next(c2, true); return `You learned that ${B} is afraid of something, and what it is. You did not write it down. You will not need to.`; } t.vars.wary = 1; next(c2, true); return `You asked too many people. By the end of the month ${B} knew somebody had been asking, and had started taking a different road home.`; } },
            { key: 'follow', label: `Have a boy follow him (${money(price(w, 60))})`, hint: 'Useful, and a boy will be seen. A boy who is seen is a boy who talks.', w: 1, off: P ? P.wealth < price(w, 60) : true,
              run: (c2) => { P!.wealth -= price(c2.w, 60); bump(t, 'leads', 1); next(c2, true); if (dice(c2, 25)) { t.vars.wary = 1; remember(c2.w, b.id, P!.id, { kind: 'dread', act: 'had_him_followed', w: 6 }); return `The boy was seen on the second day. ${B} did not say anything. He went on his way, and he has not walked the same road twice since.`; } return `The boy followed him for two weeks and came back with a list of places, hours and companions. It is a tidy list.`; } },
            { key: 'wait', label: 'Do nothing, and be patient', hint: 'It costs nothing. Some things get easier by themselves.', w: 1, run: (c2) => { P!.rep.cunning = Math.min(100, P!.rep.cunning + 1); heatBy(t, -6); next(c2, false); return 'You did nothing. It was harder than it sounds, and it was noticed by nobody, which was the point.'; } },
          ],
        };
      }
      if (t.stage === 'allies') {
        const kin = closeKin(w, P!).filter((q) => q.sex === 'm' && isAlive(q) && q.id !== b.id && age(w, q) >= 18 && !isJailed(w, q)).sort((x, y) => loyalty(w, y.id, P!.id) - loyalty(w, x.id, P!.id))[0];
        const hire = price(w, 800);
        return {
          stamp: 'THE LEDGER', art: 'car', me: true, title: 'You cannot do it alone', text: `${leads >= 2 ? 'You know enough now.' : 'You do not know enough, but you will not know more.'} What you want done needs hands, and every pair of hands is a mouth. ${t.vars.wary ? `${B} is watching, and will be harder to catch.` : ''}`,
          opts: [
            { key: 'kin', label: kin ? `Bring in ${first(kin)}` : 'Bring in a cousin you trust', hint: kin ? `${first(kin)} thinks ${loyalty(w, kin.id, P!.id) >= 15 ? 'well' : 'something'} of you. He will do what he is asked, and he will be a different man afterwards.` : 'You have nobody close enough.', w: 3, off: !kin || loyalty(w, kin.id, P!.id) < 8, req: !kin ? 'Nobody' : loyalty(w, kin.id, P!.id) < 8 ? 'He does not care enough' : undefined,
              run: (c2) => { t.c = kin!.id; bump(t, 'allies', 1); go(c2, t, 'day', [25, 55]); remember(c2.w, kin!.id, P!.id, { kind: 'bond', act: 'trusted_with_it', w: 12 }); return `You told ${first(kin!)} what you meant to do, and why, and he did not ask you to say it twice. He is yours in this, and for good.`; } },
            { key: 'hire', label: `Hire a stranger (${money(hire)})`, hint: 'Cleaner. A stranger leaks, and strangers are cheap to buy back.', w: 1, off: P!.wealth < hire, req: P!.wealth < hire ? money(hire) : undefined,
              run: (c2) => { P!.wealth -= hire; bump(t, 'allies', 1); t.vars.stranger = 1; go(c2, t, 'day', [25, 55]); return 'You found a man through a man through a man. He asked for half now. He did not ask why, which is what you paid for.'; } },
            { key: 'alone', label: 'Go alone', hint: 'Nobody else knows. Nobody else can talk.', w: 2, run: (c2) => { go(c2, t, 'day', [25, 55]); return 'You told nobody. It is a lonely way to do something, and the only truly safe one.'; } },
          ],
        };
      }
      if (t.stage === 'day') {
        const aim = String(t.vars.aim ?? 'ruin');
        const base = 25 + leads * 14 + allies * 6 - (t.vars.wary ? 12 : 0);
        const strike = (kind: 'murder' | 'ruin') => (c2: Ctx) => {
          const acc = [per(c2.w, t.c)].filter((q): q is Person => !!q && isAlive(q));
          const sc = startScheme(c2, kind, P!, b, 'the ledger', { accomplices: acc, noRecruit: true });
          sc.progress = Math.min(80, Math.max(10, base));
          t.vars.scheme = sc.id; go(c2, t, 'reckoning', [40, 80]);
          return kind === 'murder' ? `It is begun. It is on the Threads page with the other schemes, with its progress and who knows. ${leads ? 'What you learned has shortened it.' : ''}` : `You began, quietly, to take things from ${B}: first a debt, then a friend, then a name. It is on the Threads page. It will take time.`;
        };
        return {
          stamp: 'THE LEDGER', art: 'alley', me: true, title: 'The day', text: `You have what you are going to have. ${leads ? `You know ${leads === 1 ? 'a thing' : `${leads} things`} about ${B}. ` : ''}${allies ? `You have ${allies === 1 ? 'a man' : 'men'} who will do what you ask. ` : 'You have nobody. '}${t.vars.wary ? `${B} is wary. ` : ''}The man you were when you swore it is not the man who has to do it. You can still change your mind. That is what mercy is for.`,
          opts: [
            { key: 'blood', label: 'Have him killed', hint: `A murder scheme. About ${Math.min(90, Math.max(10, base))}% of the way there at the start. It takes weeks, and every man who knows is a leak.`, w: aim === 'blood' ? 3 : 0.4, run: strike('murder') },
            { key: 'ruin', label: 'Ruin him', hint: 'A scheme. Slow, and cunning, and a man who is ruined is a man with nothing to lose.', w: aim === 'ruin' ? 3 : 0.5, run: strike('ruin') },
            { key: 'shame', label: 'Shame him, here and now', hint: `Presence ${skill(P!, 'presence')}. In front of the people who matter to him. It is over in an evening, and he will come for you.`, w: aim === 'shame' ? 3 : 0.4,
              run: (c2) => { slap(c2, P!, b); close(c2, t, 'shamed', 'You shamed him.'); return `You said it in front of the room, and ${B} had nothing to say. It was a good evening, and it will cost you for years.`; } },
            { key: 'wait', label: 'Wait for a better day', hint: 'It will not get cheaper. It might get safer.', w: 1, run: (c2) => { t.vars.loops = 1; go(c2, t, 'patience', [40, 80]); return 'You told yourself it was not the day. There is always a reason it is not.'; } },
            { key: 'mercy', label: 'Let it go', hint: 'He will not know he has been spared. You will.', w: 0.3, run: (c2) => { P!.vendetta = undefined; P!.rep.honour = Math.min(100, P!.rep.honour + 4); close(c2, t, 'mercy', 'You let it go.'); return `You said it to nobody, and it was the hardest thing you have done. In a month you were surprised at how light you felt. ${B} will go on living in the city, and not know why.`; } },
          ],
        };
      }
      // reckoning
      if (s && !s.done) return undefined;
      const dead = !b || !isAlive(b);
      if (s?.exposed) return {
        stamp: 'THE LEDGER', art: 'paper', me: true, title: 'It came out', text: `Someone talked. The plan was not what it was meant to be by the time ${B} heard it, which is the only version that counts. ${B} knows, and so does anyone ${he(b)} told, and it is a short walk from there to the rest of the street.`,
        opts: [
          { key: 'own', label: 'Own it', hint: 'Say it was yours. It costs, and the family will remember you said it.', w: 1, run: (c2) => { P!.rep.menace = Math.min(100, P!.rep.menace + 4); P!.rep.honour = Math.max(-100, P!.rep.honour - 2); close(c2, t, 'exposed', 'It came out.'); return `You said it was yours, in front of whoever asked. It cost you some standing and bought you some respect, and the two are not the same currency. ${B} will not forget.`; } },
          { key: 'lie', label: 'Say nothing', hint: 'Let them wonder.', w: 2, run: (c2) => { addHeat(P!, 4); close(c2, t, 'exposed', 'It came out.'); return 'You said nothing. It is what a man does who cannot afford to say anything. It will hang over you, and over ' + B + ', and over whoever stands between.'; } },
        ],
      };
      if (dead) return {
        stamp: 'THE LEDGER', art: 'church', me: true, title: `${B} is dead`, text: `It is done, or it is thought to be. ${nm(b)}'s people are in black, and somebody will be asked who sent the flowers. What you do now will be remembered longer than what you did.`,
        opts: [
          { key: 'widow', label: 'Send money to his family, with no name on it', hint: `${money(price(w, 500))}. It will be known who sent it. It is also a kind of decency.`, w: 2, off: P!.wealth < price(w, 500), req: P!.wealth < price(w, 500) ? money(price(w, 500)) : undefined, run: (c2) => { P!.wealth -= price(c2.w, 500); P!.rep.honour = Math.min(100, P!.rep.honour + 3); P!.vendetta = undefined; w.metrics.vendettasFulfilled++; close(c2, t, 'avenged', 'It is done.'); return `You sent an envelope to ${B}'s widow, and a second to the priest. It was not forgiven, and it was not meant to be. It was noticed.`; } },
          { key: 'silence', label: 'Say nothing, and let it settle', hint: 'The simplest. The family will do what it does.', w: 3, run: (c2) => { P!.vendetta = undefined; w.metrics.vendettasFulfilled++; close(c2, t, 'avenged', 'It is done.'); return `You said nothing and let the months do their work. It is done. It will not feel the way you thought, and it will not stop being done.`; } },
        ],
      };
      return {
        stamp: 'THE LEDGER', art: 'telephone', me: true, title: `${B} is still there`, text: `It did not take. ${B} is alive, and knows or half-knows what was meant, and a man who has been almost killed is a man who thinks of nothing else. You can try again, or you can try to be a different man.`,
        opts: [
          { key: 'again', label: 'Begin again', hint: 'Slower, and he will be watching.', w: 1, run: (c2) => { t.vars.leads = 0; t.vars.loops = 0; t.vars.wary = 1; t.vars.scheme = -1; go(c2, t, 'patience', [60, 120]); return 'You began again, knowing more and with less time.'; } },
          { key: 'stop', label: 'Put it down', hint: 'He will not.', w: 1, run: (c2) => { P!.vendetta = undefined; close(c2, t, 'abandoned', 'You put it down.'); return `You put it down. ${B} will not.`; } },
        ],
      };
    }

    // ------------------------------------------------ somebody else's, against the player or his own
    if (b && isMe(c, b) && P) {
      const A = nm(a);
      if (t.stage === 'patience' || t.stage === 'ledger') {
        const guard = price(w, 600);
        return {
          stamp: 'A WARNING', art: 'street', me: true, title: 'Somebody has been asking', text: `You have noticed the same car twice, and the same man in a doorway, and a boy who does not belong on your street. ${A} has not said a word to you in months. That is the reason you are looking. Somebody has been asking about your habits, and it would be foolish to think it was a coincidence.`,
          opts: [
            { key: 'guard', label: `Pay for a man to be near you (${money(guard)})`, hint: 'It makes a plan harder. It does not stop one.', w: 2, off: P.wealth < guard, req: P.wealth < guard ? money(guard) : undefined, run: (c2) => { P.wealth -= guard; t.vars.guarded = 1; heatBy(t, -10); go(c2, t, 'day', [40, 90]); return 'A man in a good coat is near you now, and nearly always forgettable. A killer would remember him.'; } },
            { key: 'face', label: `Go and see ${first(a)}`, hint: `Presence ${skill(P, 'presence')}. It might end it. It tells him what you know.`, w: 1, facts: { odds: pct(0.35 + (skill(P, 'presence') - 8) * 0.04), basis: `Presence ${skill(P, 'presence')}`, good: 'he hears that you know, and thinks again', bad: 'he hears that you are afraid' },
              run: (c2) => { if (dice(c2, pct(0.35 + (skill(P, 'presence') - 8) * 0.04)) && !has(a, 'vindictive')) { reconcile(c2, P, a, 'in the open'); close(c2, t, 'settled', 'You went to him.'); return `You went to ${A}'s table and sat down uninvited and said what you knew. ${He(a)} said nothing for a long time. When ${he(a)} spoke it was about something else, which is how you knew it was over.`; } go(c2, t, 'day', [30, 70]); heatBy(t, 8); return `${A} listened, and said nothing was happening, and smiled. It is possible you made it worse.`; } },
            { key: 'first', label: `Get to ${first(a)} first`, hint: 'A scheme of your own. It is a short way to a longer war.', w: 0.5, run: (c2) => { startScheme(c2, 'murder', P, a, 'self-defence', { noRecruit: true }); go(c2, t, 'day', [30, 70]); return 'You put a man on it. It is on the Threads page.'; } },
            { key: 'ignore', label: 'Do nothing', hint: 'You may be wrong. You are not.', w: 1, run: (c2) => { go(c2, t, 'day', [30, 70]); return 'You did nothing, and watched the car in the mirror.'; } },
          ],
        };
      }
    }
    if (a.houseId === P?.houseId && !isMe(c, a) && t.stage === 'ledger' && b) {
      return {
        stamp: 'THE FAMILY', art: 'church', me: true, title: `${first(a)} has sworn it`, text: `${nm(a)}, your own, has sworn in front of the family that ${nm(b)} will answer for ${why}. You were there when ${he(a)} said it. A man who swears in front of the family has already said who he expects to stand behind him.`,
        opts: [
          { key: 'stand', label: `Tell ${first(a)} you will stand with him`, hint: 'He will remember. So will ' + first(b) + '.', w: 1, run: (c2) => { esteem(c2.w, a, P!, 'stood_with_him', 12); remember(c2.w, b.id, P!.id, { kind: 'slight', act: 'took_the_others_side', w: 6 }); t.vars.joined = 1; go(c2, t, 'patience', [50, 100]); return `You told ${first(a)} you would not leave him to it. He did not say thank you.`; } },
          { key: 'talk', label: 'Talk him out of it', hint: `Presence ${skill(P!, 'presence')}. Some men will not be talked out of anything.`, w: 2, facts: { odds: pct(0.35 + (skill(P!, 'presence') - 8) * 0.04), basis: `Presence ${skill(P!, 'presence')}`, good: 'he puts it down', bad: 'he takes it as being left alone' },
            run: (c2) => { if (dice(c2, pct(0.35 + (skill(P!, 'presence') - 8) * 0.04))) { a.vendetta = undefined; close(c2, t, 'talked down', 'You talked him out of it.'); return `You sat with ${first(a)} until it was light. By morning he said that perhaps it was not worth what it would cost, and you did not say that he was right.`; } slight(c2.w, a, P!, 'would_not_stand', 6); go(c2, t, 'patience', [50, 100]); return `${first(a)} heard you out and thanked you and did not change his mind.`; } },
          { key: 'stay', label: 'Say nothing', hint: 'It is his to carry.', w: 2, run: (c2) => { go(c2, t, 'patience', [50, 100]); return 'You said nothing. A man who keeps his counsel is a man who is trusted with other things.'; } },
        ],
      };
    }

    // ------------------------------------------------ the rest: the club hears how it goes
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (!t.done) go(c2, t, next, wait); return out; } });
    const A = nm(a), Bn = b ? nm(b) : 'him';
    if (t.stage === 'ledger') return { stamp: 'THE LEDGER', art: 'church', title: 'The ledger', text: '', opts: [mk('keep', 'He keeps the ledger', 1, () => `${A} says nothing about ${Bn} now, which is how the club knows. It is for ${why}.`, 'patience', [40, 90])] };
    if (t.stage === 'patience') return { stamp: 'THE LEDGER', art: 'street', title: 'Patience', text: '', opts: [
      mk('watch', 'He watches', 3, (c2) => { bump(t, 'leads', 1); return `${A} has taken to sitting across from ${Bn}'s club in the evenings, with a newspaper. He turns the pages. He does not read.`; }, 'patience', [40, 80]),
      mk('turn', 'He gets on with it', 2, () => `${A} has stopped waiting to be ready.`, 'allies', [30, 60]),
    ] };
    if (t.stage === 'allies') return { stamp: 'THE LEDGER', art: 'car', title: 'Hands', text: '', opts: [
      mk('men', 'He finds men', 2, () => { bump(t, 'allies', 1); return `${A} has been seen with two men nobody knows. They do not drink.`; }, 'day', [30, 60]),
      mk('alone', 'He goes alone', 1, () => `${A} told nobody. It is what a careful man does.`, 'day', [30, 60]),
    ] };
    if (t.stage === 'day') return { stamp: 'THE LEDGER', art: 'alley', title: 'The day', text: '', opts: [
      mk('strike', 'He moves', plan === 'kill' ? 1.2 : 0.5, (c2) => { if (!b || activeScheme(c2.w, a.id)) return `${A} waited, and it was not the day.`; const sc = startScheme(c2, plan === 'kill' ? 'murder' : 'ruin', a, b, 'the old wrong', { noRecruit: true }); sc.progress = Math.min(70, 20 + num(t, 'leads') * 12 + num(t, 'allies') * 6); t.vars.scheme = sc.id; return plan === 'kill' ? `${A} has stopped asking and started doing. Whatever it is, it has begun.` : `${A} has begun to take things away from ${Bn}, one at a time.`; }, 'reckoning', [40, 90]),
      mk('wait', 'He waits again', 2, () => `${A} looked at it, and put it back in the drawer.`, 'patience', [50, 100]),
      mk('mercy', 'He lets it go', has(a, 'merciful') || has(a, 'forgiving') ? 2 : 0.1, (c2) => { a.vendetta = undefined; close(c2, t, 'mercy'); return `${A} let it go. Nobody knows why, and nobody will ask.`; }, 'reckoning', [10, 20]),
    ] };
    // reckoning, narrated
    const sc = schemeOf(w, t);
    if (sc && !sc.done) return undefined;
    return { stamp: 'THE LEDGER', art: 'paper', title: 'Reckoned', text: '', opts: [mk('done', 'It is reckoned', 1, (c2) => {
      const dead = !b || !isAlive(b);
      close(c2, t, dead ? 'avenged' : sc?.exposed ? 'exposed' : 'unfinished');
      if (dead) { a.vendetta = undefined; c2.w.metrics.vendettasFulfilled++; news(c2, t, `${A} had waited a long time for ${Bn}, and now has no one to wait for.`, 2); return `It is over. ${Bn} is dead, and ${A} has nothing left to wait for.`; }
      return sc?.exposed ? `It came out, and not the way ${A} meant it to. ${Bn} knows.` : `It did not take. ${Bn} is alive, and ${A} is not a man who forgets.`;
    }, 'done', [1, 1])] };
  },
  acts: (c, t) => {
    const a = holder(c, t), b = target(c, t), P = me(c);
    if (!a || !P || isMe(c, a)) return [];
    if (b && isMe(c, b)) return [
      { key: 'meet', label: `Seek out ${first(a)} and settle it`, hint: `Presence ${skill(P, 'presence')}. If it works it ends. If not you have told him you are afraid. 2h.`, hours: 2, run: (c2) => { if (dice(c2, pct(0.3 + (skill(P, 'presence') - 8) * 0.04)) && !has(a, 'vindictive')) { reconcile(c2, P, a, 'in the open'); close(c2, t, 'settled', 'You went to him.'); return `You went to ${first(a)} and said it plain. He heard you out, and something went out of him.`; } heatBy(t, 8); return `You went to ${first(a)}. He listened and did not say what he meant to do. He smiled.`; } },
    ];
    return [];
  },
};
registerArc(vendetta);
const He = (p: Person) => (he(p) === 'he' ? 'He' : 'She');
void wound; void owes; void schemesAgainst; void hatred; void his;
