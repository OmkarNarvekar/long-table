// What the other man puts to the player. A sit-down is not a machine that answers questions: he has his own list. He has a
// grudge and wants it heard, he is short and hates asking, he has heard a name and yours in the same sentence, his boy came
// down in a clean collar and wants in. Each of these is only raised when it is so, and what the player answers is kept.
import type { Person, Scheme, Talk, TalkMove, World } from '../types';
import { YEAR } from '../calendar';
import { age, closeKin, ctxOf, feel, getRel, has, hatred, isAlive, isInside, isLawman, kinLabel, loyalty, P, remember, skill } from '../world';
import { enlist } from '../family';
import { rankValue } from '../outfits';
import { isFriend } from '../ties';
import { infl } from '../kit';
import { hush, hushPrice, knowsView } from '../knows';
import { secretPhrase } from '../player';
import { Cap, first, He, he, him, his, memoryLine, nm, yearOfDay, theirs } from '../text';
import { about, line } from './voice';
import { fearOf, knowsOf, knowsPlot, learnPlot, schemeWords, toldOf, worstEnemy } from './tells';
import { square, squareSubs, sorest } from './topics';
import { giveWord, promiseWant, wordOn } from './word';
import { giversOf, helpWant, isMade, knowsWant, learnWant, outfitFor, tendWant, wantSays } from './wants';
import { nextStep, roadTo, span, wouldAsk } from './roads';
import { got, hear, luck, PLACES, registerMatters, room, shift, WANTS, type MatterDef } from './kit';

const mv = (key: string, label: string, hint?: string, req?: string): TalkMove => ({ key, label, hint, ...(req ? { req, off: true } : {}) });
const cash = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const inPrivate = (t: Talk) => !!PLACES[t.place]?.private;
const sameHouse = (a: Person, b: Person) => a.houseId === b.houseId;
const pay = (w: World, me: Person, n: number, what: string) => { me.wealth = Math.max(0, me.wealth - n); (w.ledger ??= []).push({ day: w.day, line: what, amount: -n }); };

// ---------------------------------------------------------------- what he wants

const want: MatterDef = {
  k: 'want', rest: 90,
  weight: (w, me, x, t) => {
    const q = x.want, d = q ? WANTS[q.kind] : undefined;
    if (!q || !d || knowsWant(w, x) || d.hidden?.(w, x, q, me) || t.guard > 58) return 0;
    // he asks somebody who could do something about it, and he has some idea of who that is
    return wouldAsk(w, me, x, q, !!t.came) * ((t.guard <= 40 ? 2 : 1) + q.bad * 0.6 + 1.8 + (t.came ? 1.5 : 0));
  },
  open: (c, _me, x, t) => {
    const { w } = c, q = x.want;
    if (!q) return;
    const s = wantSays(w, x, q);
    hear(t, `${line(c, x, 'm_want')} ${line(c, x, s.key, s.vars)}`);
    learnWant(w, x);
    got(t, `${first(x)} wants ${WANTS[q.kind].what(w, x, q)}.`);
    return { text: WANTS[q.kind].line(w, x, q) };
  },
  answers: (w, me, x) => {
    const q = x.want, d = q ? WANTS[q.kind] : undefined, out: TalkMove[] = [];
    if (!q || !d) return [mv('see', 'Say you will think about it')];
    const mine = d.give && giversOf(w, x, q).some((g) => g.id === me.id);
    if (mine) out.push(mv('grant', d.giveLabel?.(w, x, q) ?? 'Say yes', 'It is yours to give.', isInside(w, me) ? 'Not from in here.' : d.bar?.(w, me, x, q)));
    const r = roadTo(w, me, x);
    if (r?.days && !wordOn(w, me.id, 'want', { to: x.id })) out.push(mv('word', `Give ${him(x)} your word on it`, `${nextStep(w, me, x) ?? r.line} ${span(r.days)} to do it in, and ${he(x)} will be counting.`));
    if (r && r.n < 2) { out.push(mv('see', `Hear ${him(x)} out`, `${r.line} ${He(x)} knows that. ${He(x)} wanted to say it to somebody.`)); return out; }
    out.push(mv('see', 'Say you will see what can be done', 'It costs nothing. It is worth about that.'));
    out.push(mv('no', 'Say it is not going to happen', `${He(x)} will not like it. Some men like it better than waiting.`));
    return out;
  },
  run: (c, me, x, t, _m, key) => {
    const { w } = c, q = x.want, d = q ? WANTS[q.kind] : undefined;
    if (!q || !d) { hear(t, line(c, x, 'sour')); return; }
    if (key === 'grant' && d.give) { helpWant(w, x); hear(t, line(c, x, 'glad')); room(t, d.give(c, me, x, q)); got(t, `You gave ${first(x)} what ${he(x)} wanted.`); tendWant(c, x, me); shift(t, -30, -20, 32); return; }
    if (key === 'word') {
      promiseWant(c, me, x, roadTo(w, me, x)?.days || 360);
      const doubt = me.rep.honour < -6 || (w.words ?? []).some((y) => y.by === me.id && y.end === 'broken' && w.day - (y.done ?? 0) < 6 * YEAR);
      hear(t, line(c, x, doubt ? 'word_doubt' : 'word_good'));
      shift(t, doubt ? -6 : -16, -8, doubt ? 6 : 15);
      got(t, `You gave ${first(x)} your word that you would see to it: ${d.what(w, x, q).replace(/ out of you$/, '')}.`);
      return;
    }
    if (key === 'no') {
      const straight = has(x, 'oldschool') || has(x, 'humble') || has(x, 'patient') || t.guard < 26;
      hear(t, line(c, x, straight ? 'no_good' : 'no_bad'));
      remember(w, x.id, me.id, straight ? { kind: 'esteem', act: 'told_me_straight', w: 4 } : { kind: 'slight', act: 'told_no', w: 4 + q.bad });
      shift(t, straight ? 2 : 10, straight ? 4 : 14, straight ? 0 : -8);
      return;
    }
    hear(t, line(c, x, 'see_good'));
    shift(t, -3, -2, 3);
  },
};

// ---------------------------------------------------------------- what he has against you

const grudge: MatterDef = {
  k: 'grudge', rest: 300,
  weight: (w, me, x, t) => { const m = sorest(w, x, me); return !m || m.w < 8 || t.said.includes('square') ? 0 : 0.6 + m.w * 0.07 + (has(x, 'hotblooded') ? 1.4 : 0) + (has(x, 'proud') ? 0.3 : 0) - (has(x, 'sharp') || has(x, 'patient') ? 0.8 : 0) + (t.came ? 1 : 0); },
  open: (c, me, x, t) => {
    const m = sorest(c.w, x, me);
    if (!m) return;
    hear(t, line(c, x, 'm_grudge', { year: yearOfDay(m.day) }));
    t.said.push('square');
    shift(t, 0, 6);
    return { ref: m.id, text: memoryLine(c.w, x, m, false) };
  },
  answers: (w, me, x, t, q) => { const m = getRel(w, x.id, me.id)?.mems.find((y) => y.id === q.ref); return m ? squareSubs(w, me, x, t, m) : [mv('sorry', 'Say you are sorry')]; },
  run: (c, me, x, t, q, key) => { const m = getRel(c.w, x.id, me.id)?.mems.find((y) => y.id === q.ref); if (m) square(c, me, x, t, m, key); },
};

// ---------------------------------------------------------------- whose side

const side: MatterDef = {
  k: 'side', rest: 500,
  weight: (w, me, x) => { const f = worstEnemy(w, x, [me.id]); return f && f.h >= 32 && (getRel(w, me.id, f.who.id) || f.who.outfitId === me.outfitId) && !wordOn(w, me.id, 'join', { to: x.id }) ? 1.2 + f.h * 0.014 : 0; },
  open: (c, me, x, t) => {
    const f = worstEnemy(c.w, x, [me.id]);
    if (!f) return;
    hear(t, line(c, x, 'm_side', about(c.w, x, f.who)));
    const m = getRel(c.w, x.id, f.who.id)?.mems.filter((q) => q.kind !== 'bond' && q.kind !== 'debt').sort((a, b) => b.w - a.w)[0];
    return { who: f.who.id, text: m ? memoryLine(c.w, x, m, false) : undefined };
  },
  answers: (w, _me, x, _t, q) => {
    const y = P(w, q.who);
    return [
      mv('with', `Say you will be sitting with ${him(x)}`, `Your word, for a year and a half. If ${he(x)} moves against ${first(y)}, ${he(x)} will expect you.`),
      mv('out', 'Say you will be somewhere else that day', `${He(x)} may respect it.`),
      mv('peace', 'Say you would sooner see them shake hands', `You could sit the two of them down yourself.`),
      mv('against', `Say you have nothing against ${first(y)}`, 'It is honest.'),
    ];
  },
  run: (c, me, x, t, q, key) => {
    const { w, rng } = c, y = P(w, q.who);
    if (!isAlive(y)) return;
    if (key === 'with') {
      giveWord(c, { by: me.id, to: x.id, what: 'join', days: 540, who: y.id });
      hear(t, line(c, x, 'word_good')); shift(t, -18, -10, 18);
      remember(w, x.id, me.id, { kind: 'bond', act: 'took_my_side', w: 14, victim: y.id });
      got(t, `You gave ${first(x)} your word that you would be with ${him(x)} against ${nm(y)}.`);
      if (!inPrivate(t) && rng.chance(0.4)) { remember(w, y.id, me.id, { kind: 'slight', act: 'took_other_side', w: 11, victim: x.id }); got(t, `It was said in a room with other people in it. ${first(y)} will hear.`); }
    } else if (key === 'out') {
      const ok = has(x, 'oldschool') || has(x, 'patient') || x.traits.includes('humble') || me.rep.honour > 24;
      hear(t, line(c, x, ok ? 'stand_good' : 'hurt')); shift(t, ok ? -2 : 8, ok ? 0 : 8, ok ? 3 : -5);
    } else if (key === 'peace') {
      const deep = hatred(w, x.id, y.id);
      if (deep > 60 || has(x, 'vindictive')) { hear(t, line(c, x, 'explain_bad')); shift(t, 6, 14, -4); }
      else { hear(t, line(c, x, 'see_good')); shift(t, -4, -6, 5); if (x.want?.kind === 'rid' || (x.want = { kind: 'rid', since: w.day, bad: 2, who: y.id })) { learnWant(w, x); got(t, `${first(x)} would sit down with ${nm(y)}, if it was you who asked.`); } }
    } else { hear(t, line(c, x, 'hurt')); shift(t, 14, 14, -12); remember(w, x.id, me.id, { kind: 'slight', act: 'took_other_side', w: 8, victim: y.id }); }
  },
};
/** You have been seen with somebody he cannot stand. */
const seenWith = (w: World, me: Person, x: Person): Person | undefined => {
  for (const [id, day] of Object.entries(w.player.sat ?? {})) {
    if (w.day - day > 75 || Number(id) === x.id) continue;
    const y = P(w, Number(id));
    if (isAlive(y) && y.houseId !== me.houseId && hatred(w, x.id, y.id) >= 26) return y;
  }
  return undefined;
};
const seen: MatterDef = {
  k: 'seen',
  weight: (w, me, x) => (seenWith(w, me, x) ? 2.6 + (has(x, 'paranoid') ? 1.4 : 0) : 0),
  open: (c, me, x, t) => { const y = seenWith(c.w, me, x); if (!y) return; hear(t, line(c, x, 'm_seen', about(c.w, x, y))); shift(t, 6, 8); return { who: y.id }; },
  answers: (w, _me, x, _t, q) => { const y = P(w, q.who); return [
    mv('say', `Tell ${him(x)} what was said`, `${first(y)} would not like it.`),
    mv('mine', 'Say you eat with whom you like', undefined),
    mv('lie', 'Say it was about a debt, and nothing', `Your cunning against ${theirs(x)}.`),
  ]; },
  run: (c, me, x, t, q, key) => {
    const { w, rng } = c, y = P(w, q.who);
    if (key === 'say') { hear(t, line(c, x, 'sorry_good')); shift(t, -12, -10, 10); remember(w, x.id, me.id, { kind: 'bond', act: 'told_the_truth', w: 6 }); if (y && rng.chance(0.4)) { remember(w, y.id, me.id, { kind: 'slight', act: 'told_on_me', w: 9 }); got(t, `${nm(y)} will hear that you talked.`); } }
    else if (key === 'mine') { const ok = rng.chance(0.3 + me.standing * 0.006 + feel(w, x.id, me.id).fear * 0.004 - (has(x, 'proud') ? 0.1 : 0)); hear(t, line(c, x, ok ? 'stand_good' : 'stand_bad')); shift(t, ok ? 2 : 10, ok ? 2 : 20, ok ? 1 : -8); }
    else if (rng.chance(0.5 + (skill(me, 'cunning') - skill(x, 'cunning')) * 0.045)) { hear(t, line(c, x, 'explain_good')); shift(t, -6, -8, 3); }
    else { hear(t, line(c, x, 'explain_bad')); shift(t, 14, 16, -9); remember(w, x.id, me.id, { kind: 'slight', act: 'lied_to_me', w: 9 }); got(t, `${first(x)} knows you lied about ${nm(y)}.`); }
  },
};

// ---------------------------------------------------------------- he has heard something

const planAgainst = (w: World, me: Person, x: Person): Scheme | undefined => w.schemes.find((s) => !s.done && s.target === me.id && s.owner !== x.id && !knowsPlot(w, s) && knowsOf(w, x, s) && loyalty(w, x.id, me.id) > loyalty(w, x.id, s.owner) + (s.accomplices.includes(x.id) ? 14 : 2));
const warning: MatterDef = {
  k: 'warn',
  weight: (w, me, x) => (planAgainst(w, me, x) ? 9 : 0),
  open: (c, me, x, t) => {
    const { w } = c, s = planAgainst(w, me, x), y = P(w, s?.owner);
    if (!s || !isAlive(y)) return;
    hear(t, line(c, x, 'm_warn', about(w, x, y)));
    learnPlot(w, s); toldOf(w, y.id);
    remember(w, me.id, x.id, { kind: 'debt', act: 'warned', w: 26 });
    got(t, `${nm(y)} ${schemeWords(w, s, true)}. ${first(x)} told you.`);
    return { who: y.id, ref: s.id, text: `${nm(y)} ${schemeWords(w, s, true)}, and has been at it since ${yearOfDay(s.started)}.` };
  },
  answers: (w, _me, x, _t, q) => { const y = P(w, q.who); return [
    mv('thank', `Take ${his(x)} hand, and say you will not forget it`),
    mv('close', `Ask ${him(x)} to stay close to ${first(y)}, and keep listening`, `${He(x)} would be taking a risk for you.`),
    mv('how', `Ask how ${he(x)} comes to know`, `It is a fair question. ${He(x)} may not think so.`),
  ]; },
  run: (c, me, x, t, q, key) => {
    const { w, rng } = c, s = w.schemes.find((y) => y.id === q.ref), y = P(w, q.who);
    if (key === 'thank') { hear(t, line(c, x, 'glad')); shift(t, -16, -10, 18); remember(w, x.id, me.id, { kind: 'bond', act: 'took_my_warning', w: 10 }); return; }
    if (key === 'close') {
      const yes = loyalty(w, x.id, me.id) + skill(x, 'nerve') * 1.6 + (isFriend(w, x.id, me.id) ? 20 : 0) > 44;
      hear(t, line(c, x, yes ? 'ask_yes' : 'ask_no'));
      if (yes && s) { s.progress = Math.max(0, s.progress - 35); got(t, `${first(x)} will stay near ${nm(y)}, and see that things take longer than they should.`); shift(t, -6, 0, 6); remember(w, x.id, me.id, { kind: 'bond', act: 'trusted_with_it', w: 6 }); }
      else shift(t, 6, 6, -4);
      return;
    }
    const inIt = !!s?.accomplices.includes(x.id);
    if (inIt) { room(t, `${He(x)} took a while to say it. They had asked ${him(x)} to help, and ${he(x)} had said yes.`); got(t, `${first(x)} was in it, and came to you instead.`); if (s) s.accomplices = s.accomplices.filter((id) => id !== x.id); shift(t, -14, 4, 8); }
    else if (rng.chance(0.6)) { hear(t, line(c, x, 'tell_none')); shift(t, 2, 6, -3); } else { hear(t, line(c, x, 'hurt')); shift(t, 8, 12, -8); }
  },
};

// ---------------------------------------------------------------- small stones

const needle: MatterDef = {
  k: 'needle',
  weight: (w, me, x, t) => { const h = hatred(w, x.id, me.id), f = feel(w, x.id, me.id); return (h >= 7 && h < 34) || (f.affection < 0 && f.affection > -26) || (has(x, 'proud') && me.standing > x.standing + 6 && f.affection < 14) ? (rankValue(me.rank) - rankValue(x.rank) >= 3 && me.outfitId === x.outfitId ? 0 : 1.1 + (has(x, 'proud') ? 0.5 : 0) + (has(x, 'cruel') ? 0.4 : 0)) + (t.warm < 0 ? 0.4 : 0) : 0; },
  open: (c, _me, x, t) => { hear(t, line(c, x, 'm_needle')); return {}; },
  answers: (_w, _me, x) => [
    mv('laugh', 'Laugh, as if it was meant well', undefined), mv('back', `Give ${him(x)} one back`, 'Whoever is quicker.'),
    mv('ask', `Ask ${him(x)} what that was about`, undefined), mv('let', 'Let it go by', undefined),
  ],
  run: (c, me, x, t, _q, key) => {
    const { w, rng } = c;
    if (key === 'laugh') { const ok = rng.chance(0.5 + (skill(me, 'presence') - 9) * 0.04); hear(t, line(c, x, ok ? 'joke_good' : 'sour')); shift(t, ok ? -8 : 2, ok ? -12 : 0, ok ? 9 : -2); }
    else if (key === 'back') {
      const ok = rng.chance(0.45 + (skill(me, 'cunning') + skill(me, 'presence') - skill(x, 'cunning') - skill(x, 'presence')) * 0.025);
      hear(t, line(c, x, ok ? 'stand_good' : 'press_bad'));
      if (ok) { remember(w, x.id, me.id, { kind: 'esteem', act: 'quick_tongue', w: 5, stack: 300 }); shift(t, -5, has(x, 'proud') ? 10 : 2, 5); } else shift(t, 8, 22, -7);
    } else if (key === 'ask') {
      const m = sorest(w, x, me);
      if (m) { hear(t, line(c, x, 'm_grudge', { year: yearOfDay(m.day) })); t.raised.push('grudge'); t.said.push('square'); t.matter = { k: 'grudge', ref: m.id, text: memoryLine(w, x, m, false) }; shift(t, -6, 4, 2); }
      else { hear(t, line(c, x, 'quiet_bad')); shift(t, 3, 4, -1); }
    } else { hear(t, line(c, x, 'sour')); if (has(x, 'proud') || has(x, 'cruel')) remember(w, x.id, me.id, { kind: 'slight', act: 'took_it_quietly', w: 2 }); shift(t, -2, -4, 0); }
  },
};

/** He is short. What he needs, in this year's money. */
const need = (w: World, x: Person) => Math.max(20, Math.round((30 + luck(w, x, 'need', 60) * 90) * infl(w) * (isMade(x) ? 1.8 : 1) / 10) * 10);
const loan: MatterDef = {
  k: 'loan',
  weight: (w, me, x, t) => (x.wealth < need(w, x) * 1.4 && x.rank !== 'boss' && !isLawman(w, x) && me.wealth > need(w, x) && !wordOn(w, x.id, 'money', { to: me.id }) && t.guard < 72 && !sameHouse(me, x) ? 1.5 + (has(x, 'gambler') ? 0.9 : 0) + (has(x, 'spendthrift') ? 0.6 : 0) - (has(x, 'proud') ? 0.5 : 0) : 0),
  open: (c, _me, x, t) => { const n = need(c.w, x); hear(t, line(c, x, 'm_loan', { sum: cash(n) })); return { n }; },
  answers: (_w, me, x, _t, q) => { const n = q.n ?? 0; return [
    mv('lend', `Lend ${him(x)} the ${cash(n)}`, `${Cap(his(x))} word that you will have it back in ten months. Some of them pay.`, me.wealth < n ? `You do not have ${cash(n)}.` : undefined),
    mv('give', `Give it to ${him(x)}, and say to forget it`, has(x, 'proud') ? `${He(x)} is proud.` : undefined, me.wealth < n ? `You do not have ${cash(n)}.` : undefined),
    mv('ask', 'Ask what it is for', undefined), mv('no', 'Say you are short yourself', undefined),
  ]; },
  run: (c, me, x, t, q, key) => {
    const { w, rng } = c, n = q.n ?? 0;
    if (key === 'lend') {
      pay(w, me, n, `lent to ${nm(x)}`); x.wealth += n;
      giveWord(c, { by: x.id, to: me.id, what: 'money', days: 300, amount: n });
      hear(t, line(c, x, 'glad')); remember(w, x.id, me.id, { kind: 'debt', act: 'lent_me', w: 9 });
      shift(t, -14, -8, 14); got(t, `${first(x)} owes you ${cash(n)}, and gave you ${his(x)} word on it.`);
    } else if (key === 'give') {
      pay(w, me, n, `given to ${nm(x)}`); x.wealth += n;
      const stung = has(x, 'proud') && !has(x, 'greedy');
      hear(t, line(c, x, stung ? 'praise_bad' : 'glad'));
      remember(w, x.id, me.id, { kind: 'debt', act: 'gift', w: stung ? 6 : 15 }); if (stung) remember(w, x.id, me.id, { kind: 'slight', act: 'made_me_small', w: 5 });
      me.rep.generosity = Math.min(100, me.rep.generosity + 1); shift(t, stung ? 2 : -18, stung ? 8 : -10, stung ? 2 : 20);
    } else if (key === 'ask') {
      const d = has(x, 'gambler') ? `It is the horses. ${He(x)} did not say so. ${He(x)} said a number, and then a race.` : has(x, 'drinker') ? `It has been going over a bar, and ${he(x)} says so.` : x.want ? `It is not for ${x.sex === 'm' ? 'himself' : 'herself'}. ${He(x)} wants ${WANTS[x.want.kind]?.what(w, x, x.want) ?? 'something'}, and ${he(x)} has been laying money out.` : rng.pick(['The rent, a doctor, and a cousin, in that order.', 'A roof. It is always a roof.']);
      room(t, d); if (x.want && !has(x, 'gambler') && !has(x, 'drinker')) learnWant(w, x);
      shift(t, -4, has(x, 'proud') ? 8 : 0, 0);
      t.matter = { ...q }; // he is still waiting
    } else { hear(t, line(c, x, 'no_bad')); remember(w, x.id, me.id, { kind: 'slight', act: 'told_no', w: 5 }); shift(t, 10, 8, -8); }
  },
};

/** A son of his, old enough to have ideas. */
const boyOf = (w: World, x: Person): Person | undefined => x.children.map((id) => P(w, id)).find((q): q is Person => isAlive(q) && q.sex === 'm' && age(w, q) >= 16 && age(w, q) <= 22 && q.outfitId === null && !q.legit && !isInside(w, q) && q.id !== w.player.charId);
const boy: MatterDef = {
  k: 'boy', rest: 700,
  weight: (w, me, x, t) => (boyOf(w, x) && isMade(x) && outfitFor(w, me)?.id === x.outfitId && t.guard < 60 && x.want?.kind !== 'boy_in' ? 1.7 : 0),
  open: (c, me, x, t) => { const s = boyOf(c.w, x); if (!s) return; hear(t, line(c, x, 'm_boy', { kid: `${x.children.includes(me.id) ? 'Your brother' : 'My'} ${first(s)}` })); return { who: s.id }; },
  answers: (w, me, x, _t, q) => { const s = P(w, q.who); return [
    isMade(me) ? mv('in', `Say you would take ${first(s)} on`, 'He starts at the bottom, and he starts with you.') : mv('carry', `Say let ${first(s)} run errands for a year first, the way you did`, 'It is not for you to bring anybody in. You can say what it is like.'),
    mv('school', `Say keep ${first(s)} out of it, whatever it costs`, undefined),
    mv('him', x.children.includes(me.id) ? `Say that is between him and ${first(s)}` : 'Say it is his boy and his business', undefined),
  ]; },
  run: (c, me, x, t, q, key) => {
    const { w } = c, s = P(w, q.who), o = outfitFor(w, me);
    const hard = has(x, 'oldschool') || has(x, 'proud'), softy = has(x, 'familyman') || has(x, 'merciful') || has(x, 'devout') || x.ambition.kind === 'children' || x.ambition.kind === 'legit';
    if (!isAlive(s)) return;
    if (key === 'in' && o) {
      enlist(c, o, s, me);
      remember(w, s.id, me.id, { kind: 'bond', act: 'brought_in', w: 14 });
      hear(t, line(c, x, softy && !hard ? 'hurt' : 'glad'));
      remember(w, x.id, me.id, softy && !hard ? { kind: 'slight', act: 'took_my_boy', w: 12, victim: s.id } : { kind: 'debt', act: 'took_my_boy_on', w: 12, victim: s.id });
      shift(t, softy && !hard ? 6 : -14, 0, softy && !hard ? -6 : 14); got(t, `${nm(s)} starts on Monday.`);
    } else if (key === 'carry') {
      hear(t, line(c, x, 'glad')); remember(w, x.id, me.id, { kind: 'bond', act: 'good_counsel', w: softy && !hard ? 6 : 9 });
      shift(t, -6, 0, 7); got(t, `${nm(s)} will be fetching coffee for a year. ${first(x)} thinks that will settle it, one way or the other.`);
    } else if (key === 'school') {
      s.legit = true; hear(t, line(c, x, hard && !softy ? 'sour' : 'glad'));
      remember(w, x.id, me.id, { kind: 'bond', act: 'good_counsel', w: hard && !softy ? 4 : 13 });
      shift(t, -8, 0, hard && !softy ? 0 : 12); got(t, `${nm(s)} will be kept out of it.`);
    } else { hear(t, line(c, x, 'sour')); shift(t, 1, 0, -2); }
  },
};

const fear: MatterDef = {
  k: 'fear', rest: 4000,
  weight: (_w, _me, _x, t) => (t.guard <= 24 && t.warm >= 16 && t.turn >= 2 ? 1.9 : 0),
  open: (c, _me, x, t) => { hear(t, line(c, x, 'm_fear')); toldOf(c.w, x.id); (c.w.player.marks ??= {})[`fear${x.id}`] = c.w.day; got(t, `What ${first(x)} is afraid of is ${fearOf(x)}.`); return { text: `It is ${fearOf(x)}. ${He(x)} said it to the tablecloth.` }; },
  answers: (_w, _me, x) => [mv('yours', `Tell ${him(x)} yours`, `Then each of you would have one of the other's.`), mv('keep', 'Say it will go no further', undefined), mv('quiet', 'Say nothing, and fill the cups', undefined)],
  run: (c, me, x, t, _q, key) => {
    const { w } = c;
    if (key === 'yours') { spokeFear(t, me, x); hear(t, line(c, x, 'yours_good')); remember(w, x.id, me.id, { kind: 'bond', act: 'confided_in', w: 14 }); remember(w, me.id, x.id, { kind: 'bond', act: 'confided_in', w: 8 }); shift(t, -14, -10, 16); }
    else if (key === 'keep') { hear(t, line(c, x, 'glad')); remember(w, x.id, me.id, { kind: 'bond', act: 'heard_me_out', w: 9 }); shift(t, -8, -6, 9); }
    else { room(t, `${He(x)} drank it. After a while ${he(x)} said something about the weather, and it was over.`); remember(w, x.id, me.id, { kind: 'bond', act: 'heard_me_out', w: 6 }); shift(t, -4, -8, 6); }
  },
};
const spokeFear = (t: Talk, me: Person, x: Person) => room(t, `You told ${him(x)} it was ${fearOf(me)}. You had not said that to anybody.`);

const kindness = (w: World, me: Person, x: Person) => getRel(w, x.id, me.id)?.mems.filter((m) => (m.kind === 'debt' || m.kind === 'bond') && m.w >= 12 && w.day - m.day > 40 && w.day - m.day < 3 * YEAR && !['sat_with', 'friends', 'confided_in', 'mentored', 'took_a_pupil'].includes(m.act)).sort((a, b) => b.w - a.w)[0];
const thanks: MatterDef = {
  k: 'thanks',
  weight: (w, me, x, t) => { const m = kindness(w, me, x); return m && !(t.tried?.[`thanked${m.id}`]) && w.player.marks?.[`thx${m.id}`] === undefined ? 1.6 : 0; },
  open: (c, me, x, t) => { const m = kindness(c.w, me, x); if (!m) return; (c.w.player.marks ??= {})[`thx${m.id}`] = c.w.day; hear(t, line(c, x, 'm_thanks')); shift(t, -8, -6, 6); return { ref: m.id, text: memoryLine(c.w, x, m, false) }; },
  answers: (_w, _me, x) => [mv('nothing', 'Say it was nothing', undefined), mv('drink', `Say ${he(x)} would have done the same`, undefined), mv('count', `Say you will let ${him(x)} know when it comes due`, 'It puts a price on it. Some men find that easier to carry.')],
  run: (c, me, x, t, _q, key) => {
    const { w } = c;
    if (key === 'count') { const ok = has(x, 'oldschool') || has(x, 'proud') || has(x, 'greedy') || has(x, 'lonewolf'); hear(t, line(c, x, ok ? 'stand_good' : 'hurt')); remember(w, x.id, me.id, ok ? { kind: 'esteem', act: 'keeps_accounts', w: 6 } : { kind: 'slight', act: 'put_a_price_on_it', w: 6 }); shift(t, ok ? -4 : 6, 0, ok ? 4 : -7); }
    else { hear(t, line(c, x, 'glad')); shift(t, -7, -5, key === 'nothing' ? 7 : 9); }
  },
};

const mourned = (w: World, me: Person, x: Person) => closeKin(w, x).find((q) => q.died !== undefined && w.day - q.died < 420 && q.killer !== me.id && q.id !== me.id);
const dead: MatterDef = {
  k: 'dead', rest: 420,
  weight: (w, me, x, t) => (mourned(w, me, x) && t.guard < 64 ? 2.1 : 0),
  open: (c, me, x, t) => { const d = mourned(c.w, me, x); if (!d) return; hear(t, line(c, x, 'm_dead', { dead: first(d) })); return { who: d.id }; },
  answers: (w, me, x, _t, q) => { const d = P(w, q.who); const knew = getRel(w, me.id, d?.id ?? -1) || d?.houseId === me.houseId; return [
    mv('listen', `Let ${him(x)} talk`, 'It will take most of the hour.'),
    mv('story', knew ? `Tell ${him(x)} something you remember about ${first(d)}` : `Say you wish you had known ${first(d)}`, undefined),
    mv('on', 'Say you are sorry, and get on with it', undefined),
  ]; },
  run: (c, me, x, t, q, key) => {
    const { w } = c, d = P(w, q.who), k = d ? kinLabel(w, x, d) : undefined;
    if (key === 'listen') { room(t, `${He(x)} talked about ${his(x)} ${k ?? 'own'} for the best part of an hour. You heard about a bicycle, a hospital and a hat. You did not say anything, and it was right.`); t.left = Math.max(1, t.left - 1); remember(w, x.id, me.id, { kind: 'bond', act: 'heard_me_out', w: 13 }); shift(t, -20, -16, 16); }
    else if (key === 'story') { hear(t, line(c, x, 'yours_good')); remember(w, x.id, me.id, { kind: 'bond', act: 'remembered_mine', w: 9, victim: d?.id }); shift(t, -13, -8, 12); }
    else { hear(t, line(c, x, 'hurt')); shift(t, 6, 2, -7); }
  },
};

/** Something the player knows about him that he would rather he did not. */
const held = (w: World, me: Person, x: Person) => x.secrets.find((s) => s.knownBy.includes(me.id) && s.about !== me.id && s.severity >= 1);
const quiet: MatterDef = {
  k: 'quiet',
  weight: (w, me, x, t) => (held(w, me, x) && !sameHouse(me, x) && !wordOn(w, me.id, 'quiet', { to: x.id }) && w.player.marks?.[`hold${x.id}`] === undefined && inPrivate(t) ? 2.2 : 0),
  open: (c, me, x, t) => { const s = held(c.w, me, x); if (!s) return; (c.w.player.marks ??= {})[`hold${x.id}`] = c.w.day; hear(t, line(c, x, 'm_quiet')); return { ref: s.id, text: `${Cap(secretPhrase(c.w, x, s.kind, s.about))}. ${He(x)} knows that you know.` }; },
  answers: (w, me, x) => { const n = Math.max(20, Math.round(Math.min(x.wealth * 0.3, 260 * infl(w)) / 10) * 10); return [
    mv('word', `Give ${him(x)} your word that it stops with you`, 'Break it and everybody will hear that you did.'),
    mv('price', `Say it stops with you for ${cash(n)}`, `${He(x)} will pay, and ${he(x)} will not forget paying.`, x.wealth < 40 ? `${He(x)} has not got it.` : undefined),
    mv('wonder', `Let ${him(x)} wonder`, 'A frightened man is careful around you. Not for ever.'),
  ]; void me; },
  run: (c, me, x, t, q, key) => {
    const { w } = c;
    if (key === 'word') { giveWord(c, { by: me.id, to: x.id, what: 'quiet', days: 5 * 365, ref: q.ref }); hear(t, line(c, x, 'word_good')); remember(w, x.id, me.id, { kind: 'bond', act: 'kept_my_secret', w: 14 }); shift(t, -22, -10, 18); got(t, `You gave ${first(x)} your word that it stops with you.`); }
    else if (key === 'price') { const n = Math.max(20, Math.round(Math.min(x.wealth * 0.3, 260 * infl(w)) / 10) * 10); x.wealth -= n; me.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `${nm(x)}, for keeping quiet`, amount: n }); hear(t, line(c, x, 'hurt')); remember(w, x.id, me.id, { kind: 'dread', act: 'squeezed_me', w: 14 }); remember(w, x.id, me.id, { kind: 'wound', act: 'squeezed_me', w: 10 }); shift(t, 24, 20, -18); got(t, `${first(x)} paid you ${cash(n)} to keep quiet.`); }
    else { hear(t, line(c, x, 'press_bad')); remember(w, x.id, me.id, { kind: 'dread', act: 'left_me_wondering', w: 9 }); remember(w, x.id, me.id, { kind: 'slight', act: 'left_me_wondering', w: 5 }); shift(t, 16, 10, -9); }
  },
};
/** He has worked beside you, he knows something, and he brings up what it would cost to forget it. */
const knows: MatterDef = {
  k: 'knows',
  weight: (w, me, x) => { if (me.outfitId === null || x.outfitId !== me.outfitId || (x.hush?.until ?? 0) > w.day || !(has(x, 'greedy') || has(x, 'crooked') || feel(w, x.id, me.id).affection < -4) || w.player.marks?.[`price${x.id}`] !== undefined) return 0; const k = knowsView(ctxOf(w), x); return k && k.n > 0 && k.tongue !== 'holds' ? 1.8 : 0; },
  open: (c, _me, x, t) => { const k = knowsView(c, x); if (!k) return; (c.w.player.marks ??= {})[`price${x.id}`] = c.w.day; hear(t, line(c, x, 'm_knows') || line(c, x, 'ask_price')); return { n: hushPrice(c.w, x), text: `What ${he(x)} knows: ${k.list}.` }; },
  answers: (_w, me, x, _t, q) => [
    mv('pay', `Give ${him(x)} ${cash(q.n ?? 0)}, and call it a present`, `${He(x)} will keep it to ${x.sex === 'm' ? 'himself' : 'herself'} for a good while.`, me.wealth < (q.n ?? 0) ? `You do not have ${cash(q.n ?? 0)}.` : undefined),
    mv('talk', `Say you had never thought of ${him(x)} as a ${x.sex === 'm' ? 'man' : 'woman'} who talks`, 'It works on a man with some pride left.'), mv('hard', `Ask ${him(x)} to say that again`, undefined),
  ],
  run: (c, me, x, t, q, key) => {
    const { w, rng } = c;
    if (key === 'pay') { pay(w, me, q.n ?? 0, `a present for ${nm(x)}`); x.wealth += q.n ?? 0; hush(w, x, 18, 420); hear(t, line(c, x, 'glad')); shift(t, -6, -8, 6); got(t, `${first(x)} will keep quiet for a year or so.`); }
    else if (key === 'talk') { const ok = rng.chance(0.4 + (has(x, 'proud') ? 0.2 : 0) + (has(x, 'oldschool') ? 0.3 : 0) + (skill(me, 'presence') - 9) * 0.03); hear(t, line(c, x, ok ? 'sorry_good' : 'explain_bad')); if (ok) { hush(w, x, 12, 300); got(t, `${first(x)} was ashamed of having asked.`); } shift(t, ok ? -6 : 6, ok ? -4 : 8, ok ? 4 : -4); }
    else { const ok = rng.chance(0.4 + feel(w, x.id, me.id).fear * 0.007 + me.rep.menace * 0.004 + (skill(me, 'nerve') - skill(x, 'nerve')) * 0.025); hear(t, line(c, x, ok ? 'press_good' : 'press_bad')); if (ok) { hush(w, x, 14, 360); remember(w, x.id, me.id, { kind: 'dread', act: 'leant_on_me', w: 11 }); got(t, `${first(x)} will not bring it up again.`); } else { remember(w, x.id, me.id, { kind: 'slight', act: 'leant_on_me', w: 8 }); } shift(t, 10, ok ? 6 : 30, -9); }
  },
};

// ---------------------------------------------------------------- the chair, and the house

const chair: MatterDef = {
  k: 'chair',
  weight: (w, me, x, t) => {
    const o = outfitFor(w, x), b = P(w, o?.boss);
    if (!o || o.id !== me.outfitId || !isAlive(b) || b.id === me.id || b.id === x.id || !['capo', 'consigliere', 'underboss'].includes(x.rank) || !isMade(me) || !inPrivate(t) || t.guard > 52) return 0;
    if (!(x.ambition.kind === 'chair' || x.faction !== undefined || loyalty(w, x.id, b.id) < 8) || wordOn(w, me.id, 'back', { to: x.id })) return 0;
    return 2.1 - (loyalty(w, me.id, b.id) > 50 ? 0.8 : 0);
  },
  open: (c, _me, x, t) => { const b = P(c.w, outfitFor(c.w, x)?.boss); if (!b) return; hear(t, line(c, x, 'm_chair', { boss: first(b) })); return { who: b.id }; },
  answers: (w, _me, x, _t, q) => { const b = P(w, q.who); return [
    mv('back', `Say that when the day comes you will be standing next to ${him(x)}`, `Your word, for two years. ${first(b)} would call it something else.`),
    mv('deaf', 'Say you did not hear that', undefined),
    mv('worth', `Ask what standing next to ${him(x)} is worth`, undefined),
    mv('tell', `Say ${first(b)} would be interested in that`, `${He(x)} will be frightened of you. ${He(x)} will not be the only one who is frightened.`),
  ]; },
  run: (c, me, x, t, q, key) => {
    const { w, rng } = c, b = P(w, q.who);
    if (!isAlive(b)) return;
    if (key === 'back' || key === 'worth') {
      const n = Math.max(40, Math.round(Math.min(x.wealth * 0.2, 400 * infl(w)) / 10) * 10);
      if (key === 'worth' && x.wealth < 80) { hear(t, line(c, x, 'explain_bad')); shift(t, 6, 8, -5); return; }
      if (key === 'worth') { x.wealth -= n; me.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `${nm(x)}, for good will`, amount: n }); room(t, `${He(x)} thought about it, and put ${cash(n)} under your saucer. It was understood what it was for.`); }
      giveWord(c, { by: me.id, to: x.id, what: 'back', days: 730 });
      hear(t, line(c, x, 'word_good'));
      remember(w, x.id, me.id, { kind: 'bond', act: 'took_my_side', w: key === 'back' ? 16 : 8 });
      shift(t, -18, -6, key === 'back' ? 18 : 8);
      got(t, `You gave ${first(x)} your word that you would stand behind ${him(x)} when a chair comes empty.`);
      if (rng.chance(0.1 + (10 - skill(x, 'discretion')) * 0.02)) { remember(w, b.id, me.id, { kind: 'betrayal', act: 'stood_with_another', w: 14, victim: x.id }); got(t, `${first(x)} is not as careful as ${he(x)} thinks. ${nm(b)} may hear of it.`); }
    } else if (key === 'deaf') { hear(t, line(c, x, 'glad')); shift(t, 4, 0, -2); remember(w, x.id, me.id, { kind: 'esteem', act: 'kept_quiet_about_it', w: 4 }); }
    else {
      hear(t, line(c, x, 'press_bad')); remember(w, x.id, me.id, { kind: 'dread', act: 'left_me_wondering', w: 16 }); remember(w, x.id, me.id, { kind: 'wound', act: 'threatened', w: 9 });
      shift(t, 30, 24, -20);
      remember(w, b.id, me.id, { kind: 'debt', act: 'warned_boss', w: 14 }); remember(w, b.id, x.id, { kind: 'slight', act: 'wants_my_chair', w: 16 });
      got(t, `You told ${nm(b)}, the same night. ${first(x)} will work out who.`);
    }
  },
};

const family: MatterDef = {
  k: 'family',
  weight: (w, me, x, t) => ((x.heat ?? 0) >= 38 && x.outfitId === me.outfitId && !sameHouse(me, x) && (isAlive(P(w, x.spouse)) || x.children.some((id) => isAlive(P(w, id)))) && t.guard < 52 && !wordOn(w, me.id, 'house', { to: x.id }) ? 2 : 0),
  open: (c, _me, x, t) => { hear(t, line(c, x, 'm_family')); return {}; },
  answers: (_w, _me, x) => [mv('me', 'Say you do', `Your word. If ${he(x)} goes away, ${his(x)} rent is your rent.`), mv('outfit', `Say the outfit looks after its own`, undefined), mv('wont', `Say nobody is picking ${him(x)} up`, undefined)],
  run: (c, me, x, t, _q, key) => {
    const { w } = c;
    if (key === 'me') { giveWord(c, { by: me.id, to: x.id, what: 'house', days: 3 * 365 }); hear(t, line(c, x, 'word_good')); remember(w, x.id, me.id, { kind: 'bond', act: 'took_my_side', w: 12 }); shift(t, -20, -10, 18); got(t, `You gave ${first(x)} your word that you would look after ${his(x)} house.`); }
    else if (key === 'outfit') { hear(t, line(c, x, 'sour')); shift(t, 2, 0, -1); } else { hear(t, line(c, x, 'see_good')); shift(t, -2, -4, 2); }
  },
};

registerMatters([want, grudge, side, seen, warning, needle, loan, boy, fear, thanks, dead, quiet, knows, chair, family]);
