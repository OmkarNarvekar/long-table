// Decisions put in front of the player. Two to four options; none obviously right; costs visible, outcomes not.
import { fmtMonth, YEAR } from './calendar';
import type { Decision, DecisionOption, Person, World } from './types';
import { age, chron, closeKin, getRel, has, houseMembers, isAlive, kinLabel, nid, P, recompute, rel, remember, skill, type Ctx } from './world';
import { nm, he, his, him, He, His, first, numberWord, yearOfDay, Cap, memoryLine } from './text';

type Ctxt = Record<string, number | string>;

interface Spec {
  title: (c: Ctx, x: Ctxt) => string;
  text: (c: Ctx, x: Ctxt) => string;
  options: (c: Ctx, x: Ctxt) => DecisionOption[];
  resolve: (c: Ctx, x: Ctxt, key: string) => string | void;
  auto?: (c: Ctx, x: Ctxt) => string;
}

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const per = (c: Ctx, id: number | string | undefined) => (id === undefined ? undefined : c.w.people[Number(id)]);

/** Raise a decision for the player. In automatic (headless) play it resolves at once. */
export function raise(c: Ctx, kind: string, ctx: Ctxt) {
  const { w } = c;
  const spec = SPECS[kind];
  if (!spec) return;
  const pl = me(c);
  if (!pl && kind !== 'house_ended') return;
  if (w.player.auto) {
    const opts = spec.options(c, ctx);
    const key = spec.auto ? spec.auto(c, ctx) : opts[0]?.key;
    if (key) spec.resolve(c, ctx, key);
    return;
  }
  // don't stack the same question twice
  if (w.pending.some((d) => d.kind === kind && JSON.stringify(d.ctx) === JSON.stringify(ctx))) return;
  const d: Decision = { id: nid(w), day: w.day, kind, title: spec.title(c, ctx), text: spec.text(c, ctx), options: spec.options(c, ctx), ctx };
  w.pending.push(d);
}

export function resolveDecision(c: Ctx, id: number, key: string): string | void {
  const { w } = c;
  const d = w.pending.find((x) => x.id === id);
  if (!d) return;
  w.pending = w.pending.filter((x) => x.id !== id);
  const spec = SPECS[d.kind];
  const out = spec?.resolve(c, d.ctx, key);
  const opt = d.options.find((o) => o.key === key);
  if (opt && d.kind !== 'succession') {
    const raw = opt.label.replace(/^"|"$/g, '');
    const tag = /^\(([^)]*)\)\s*/.exec(raw)?.[1];
    const inner = raw.replace(/^\([^)]*\)\s*/, '');
    const said = tag && !/^(Cunning|Nerve|Acumen|Presence|Discretion)/.test(tag)
      ? `You chose to ${inner.charAt(0).toLowerCase()}${inner.slice(1)}` : `You answered, “${inner}”`;
    chron(w, { kind: 'choice', text: `${d.title.replace(/[.!?]$/, '')}. ${said}${out ? ' ' + out : ''}`, people: [w.player.charId], houses: [w.player.houseId], weight: 1, public: false });
  }
  return out;
}

// lazy imports to avoid cycles at module-evaluation time
import * as acts from './acts';
import * as schemes from './schemes';
import * as hostility from './hostility';
import * as favours from './favours';
import { performTelling, letStoryRest } from './memory';

const months = (c: Ctx) => fmtMonth(c.w.day);
const opt = (key: string, label: string, hint?: string, req?: string): DecisionOption => ({ key, label, hint, req });

const SPECS: Record<string, Spec> = {
  kin_killed: {
    title: (c, x) => `${per(c, x.victim)!.first} is dead`,
    text: (c, x) => {
      const v = per(c, x.victim)!, b = per(c, x.believed), p = me(c);
      const kin = kinLabel(c.w, p, v);
      return `${months(c)}. They brought ${nm(v)} home ${c.rng.pick(['under a sheet from the pier', 'in the back of a florist\'s van', 'from the morgue on First Avenue'])}. ${kin ? `${Cap(his(p))} ${kin}.` : ''} ${v.first} was ${age(c.w, v)}.\n\nAt the wake the women sit with the body and the men stand in the kitchen. ${b && b.id !== p.id ? `In the kitchen they are saying one name: ${nm(b)}.` : 'In the kitchen nobody is saying any name at all.'}`;
    },
    options: (c, x) => {
      const p = me(c), b = per(c, x.believed);
      const o = [] as DecisionOption[];
      if (b && b.id !== p.id && isAlive(b)) o.push(opt('swear', `"Swear it on ${his(per(c, x.victim)!)} coffin."`, `${nm(b)} becomes your nemesis. The family will remember you said it.`));
      if (skill(p, 'cunning') >= 8) o.push(opt('find', '"Find out who really did it."', 'Cunning. Takes weeks; the street is not always right.', 'Cunning 8'));
      if (b && isAlive(b)) o.push(opt('sitdown', `"Ask the elders for a sit-down with the ${c.w.houses[b.houseId].name}s."`, 'Blood money and a debt instead of more blood. Some will call it weakness.'));
      o.push(opt('bury', '"Bury him, and say nothing."', 'The family will notice what you did not say.'));
      return o;
    },
    auto: (c, x) => (per(c, x.believed) && has(me(c), 'forgiving') ? 'sitdown' : 'swear'),
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const b = per(c, x.believed); const v = per(c, x.victim)!;
      if (k === 'swear' && b && isAlive(b)) {
        hostility.swearVendetta(c, p, b, hostility.definingMemory(w, p.id, b.id));
        for (const m of houseMembers(w, p.houseId)) if (m.id !== p.id && age(w, m) >= 8) remember(w, m.id, b.id, { kind: 'wound', act: 'killed_kin', w: 20, victim: v.id });
        return `In front of the family, ${p.first} swore it.`;
      }
      if (k === 'find') {
        const d = w.deeds.find((dd) => dd.id === Number(x.deed));
        if (!d) return 'The trail went cold.';
        const ok = rng.chance(0.3 + skill(p, 'cunning') * 0.03);
        if (!ok) return 'Weeks of questions and nothing that would stand up. The street\'s version stands.';
        d.known[p.id] = d.actor;
        const truth = w.people[d.actor];
        if (b && truth.id !== b.id) {
          const r = getRel(w, p.id, b.id);
          if (r) { r.mems = r.mems.filter((m) => m.deed !== d.id); recompute(r); }
          remember(w, p.id, truth.id, { kind: 'wound', act: 'killed_kin', w: 80, victim: v.id, deed: d.id });
          w.metrics.wrongBeliefs = Math.max(0, w.metrics.wrongBeliefs);
          return `It was not ${nm(b)}. It was ${nm(truth)}. The street had it wrong, and so had you.`;
        }
        remember(w, p.id, truth.id, { kind: 'wound', act: 'killed_kin', w: 20, victim: v.id, deed: d.id });
        return `It was ${nm(truth)}. Now you are certain.`;
      }
      if (k === 'sitdown' && b && isAlive(b)) {
        const head = per(c, w.houses[b.houseId].head) ?? b;
        const accept = rng.chance(0.4 + (has(head, 'merciful') ? 0.2 : 0) + (has(head, 'proud') ? -0.2 : 0));
        if (!accept) { remember(w, p.id, head.id, { kind: 'humiliation', act: 'slapped_public', w: 20, witnesses: 4 }); return `${nm(head)} would not come to the table. The refusal was delivered by a boy.`; }
        favours.grantFavour(c, head, p, 'large', 'paid blood money for ' + v.first);
        const f = hostility.activeFeud(w, p.houseId, b.houseId);
        if (f) hostility.endFeud(c, f, 'sitdown', `${nm(p)} and ${nm(head)} sat down over ${nm(v)}'s death. Money changed hands, and something heavier than money.`);
        acts.reconcile(c, p, head, 'in a priest\'s study');
        return 'The debt is in the book now. Some of the family will not look you in the eye.';
      }
      for (const m of houseMembers(w, p.houseId)) if (m.id !== p.id && has(m, 'proud')) remember(w, m.id, p.id, { kind: 'slight', act: 'insulted', w: 6 });
      return 'The family buried him on a Thursday. You said the prayers and nothing else.';
    },
  },

  survived_attempt: {
    title: () => 'Someone tried',
    text: (c, x) => { const b = per(c, x.believed); return `${months(c)}. The glass of the car window is still in your collar. ${b && b.id !== me(c).id ? `Everyone you trust says the same name: ${nm(b)}.` : 'Nobody can tell you who sent them.'}`; },
    options: (c, x) => {
      const b = per(c, x.believed); const o: DecisionOption[] = [];
      if (b && isAlive(b) && b.id !== me(c).id) o.push(opt('hit', `"${b.first} ${b.last} goes in the ground."`, 'A murder plot, already half in motion. Your men are angry enough.'));
      o.push(opt('dig', '"Find out who paid for it."', 'Cunning. You may learn it was not who they say.'));
      o.push(opt('brave', '"Walk to Mass on Sunday like nothing happened."', 'Presence. The street respects a man who is not afraid. Or buries him.'));
      return o;
    },
    auto: (c, x) => (per(c, x.believed) ? 'hit' : 'brave'),
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const b = per(c, x.believed);
      if (k === 'hit' && b && isAlive(b)) { const s = schemes.startScheme(c, 'murder', p, b, 'answer'); s.progress = 45; return 'The men are already asking about his habits.'; }
      if (k === 'dig') {
        const d = w.deeds.find((dd) => dd.id === Number(x.deed));
        if (d && rng.chance(0.3 + skill(p, 'cunning') * 0.03)) { d.known[p.id] = d.actor; const t = w.people[d.actor]; remember(w, p.id, t.id, { kind: 'wound', act: 'tried_to_kill', w: 50 }); return `It was ${nm(t)}.`; }
        return 'The men who did it were from out of town, and they have gone back there.';
      }
      p.rep.menace += 4; p.standing = Math.min(100, p.standing + 4);
      return `${first(p)} walked to Mass. ${Cap(he(p))} sat in the third row.`;
    },
  },

  beaten: {
    title: (c, x) => `${per(c, x.by)!.first} ${per(c, x.by)!.last}'s men`,
    text: (c, x) => `${months(c)}. You can breathe through one side of your nose. The doctor says the ribs will knit by spring. ${nm(per(c, x.by))} did not even come himself.`,
    options: (c, x) => {
      const by = per(c, x.by)!; const p = me(c); const boss = p.outfitId !== null ? per(c, c.w.outfits[p.outfitId]?.boss) : undefined;
      const o = [opt('answer', '"Answer it. In kind."', `Your own men, ${by.first}'s ribs. It will not end there.`)];
      if (boss && boss.id !== by.id && isAlive(boss)) o.push(opt('boss', `"Take it to ${boss.first} ${boss.last}."`, 'The boss settles disputes. He also remembers who needed him to.'));
      o.push(opt('swallow', '"Swallow it."', 'Nothing happens. People see that nothing happens.'));
      return o;
    },
    auto: () => 'answer',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const by = per(c, x.by)!;
      if (k === 'answer' && isAlive(by)) { schemes.startScheme(c, 'beating', p, by, 'answer'); return 'Your men are looking for him.'; }
      if (k === 'boss') {
        const boss = per(c, w.outfits[p.outfitId!]?.boss)!;
        if (by.outfitId === p.outfitId) { remember(w, by.id, boss.id, { kind: 'humiliation', act: 'slapped_public', w: 15, witnesses: 5 }); favours.grantFavour(c, boss, p, 'small', 'settled a beating at the table'); return `${boss.first} made ${by.first} apologise at the table. ${by.first} will remember who made him.`; }
        favours.grantFavour(c, boss, p, 'small', 'spoke to another outfit on your behalf');
        return `${boss.first} made a call. You owe him now, too.`;
      }
      p.standing = Math.max(0, p.standing - 4);
      return 'You went back to work with the bruises still yellow.';
    },
  },

  insulted: {
    title: (c, x) => `${per(c, x.by)!.first} ${per(c, x.by)!.last}, in public`,
    text: (c, x) => { const by = per(c, x.by)!; return `${months(c)}. ${Cap(String(x.place))}. ${Cap(numberWord(Number(x.n)))} people watched ${nm(by)} put ${his(by)} hand on your face. The room has gone quiet and is waiting to see what you are.`; },
    options: (c) => {
      const p = me(c);
      const o = [
        opt('pass', '"Let it pass."', 'Nothing will happen tonight. Everyone in the room will remember that nothing happened.'),
        opt('answer', '"Answer him, there and then."', `Nerve ${skill(p, 'nerve')}. You may win the room, or end up on the floor.`),
        opt('remember', '"Smile. Remember."', 'Say nothing. Carry it. It will weigh more for being carried.'),
      ];
      if (skill(p, 'cunning') >= 10) o.push(opt('ruin', '"(Cunning) He has secrets. Everyone has."', 'Start digging. A slow answer, and a worse one.', 'Cunning 10'));
      return o;
    },
    auto: (c) => (has(me(c), 'hotblooded') ? 'answer' : 'remember'),
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const by = per(c, x.by)!;
      if (!isAlive(by)) return;
      if (k === 'answer') {
        if (rng.chance(0.35 + (skill(p, 'nerve') - skill(by, 'nerve')) * 0.04)) { acts.slap(c, p, by); p.standing += 3; return `${first(p)} hit him back, once, and he went down. The room started talking again.`; }
        acts.beating(c, by, p); return 'It went badly.';
      }
      if (k === 'remember') { const r = rel(w, p.id, by.id); for (const m of r.mems) if (m.act === 'slapped_public' && m.day === w.day) { m.w *= 1.6; m.w0 = m.w; } recompute(r); return 'You smiled. He did not understand the smile. He will.'; }
      if (k === 'ruin') { schemes.startScheme(c, 'ruin', p, by, 'the slap', { noRecruit: true }); return 'You have begun asking quiet questions.'; }
      p.standing = Math.max(0, p.standing - 3);
      for (const m of houseMembers(w, p.houseId)) if (m.id !== p.id && has(m, 'proud')) remember(w, m.id, p.id, { kind: 'slight', act: 'insulted', w: 5 });
      return 'You let it pass.';
    },
  },

  betrayed_spouse: {
    title: (c, x) => `${per(c, x.spouse)!.first} and ${per(c, x.lover)!.first}`,
    text: (c, x) => { const s = per(c, x.spouse)!, l = per(c, x.lover)!; return `${months(c)}. You know about ${nm(s)} and ${nm(l)}. You have known for a day and it feels like a year. ${s.first} does not yet know that you know.`; },
    options: (c, x) => { const l = per(c, x.lover)!; return [
      opt('kill', `"${l.first} ${l.last} doesn't see Easter."`, 'A murder plot. The neighbourhood will know why.'),
      opt('confront', '"Confront them both."', 'Ugly, loud, and then it is over. Maybe.'),
      opt('silent', '"Say nothing. For the children."', 'You will carry it. They will not know you carry it.'),
    ]; },
    auto: (c) => (has(me(c), 'hotblooded') || has(me(c), 'vindictive') ? 'kill' : 'silent'),
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const l = per(c, x.lover)!; const s = per(c, x.spouse)!;
      if (k === 'kill' && isAlive(l)) { schemes.startScheme(c, 'murder', p, l, 'the affair'); return 'You have asked a friend to find out where he drinks.'; }
      if (k === 'confront') { if (isAlive(l)) acts.slap(c, p, l); remember(w, s.id, p.id, { kind: 'slight', act: 'insulted', w: 10 }); return 'The windows were open. The whole street heard.'; }
      return 'Supper was on the table at six, as always.';
    },
  },

  affair_found: {
    title: () => 'Found out',
    text: (c, x) => `${months(c)}. ${nm(per(c, x.spouse))} knows. ${He(per(c, x.spouse)!)} has not said a word to you in four days.`,
    options: () => [opt('beg', '"Beg forgiveness."', 'Pride, for peace at home.'), opt('deny', '"Deny everything."', 'Cunning. If it works it works.'), opt('nothing', '"Wait for it to blow over."', '')],
    auto: () => 'beg',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const s = per(c, x.spouse)!;
      const r = rel(w, s.id, p.id);
      if (k === 'beg') { for (const m of r.mems) if (m.act === 'affair_spouse') m.w *= 0.6; recompute(r); return 'There were flowers, and then there was a long silence, and then there was supper.'; }
      if (k === 'deny' && rng.chance(0.2 + skill(p, 'cunning') * 0.03)) { for (const m of r.mems) if (m.act === 'affair_spouse') m.w *= 0.3; recompute(r); return 'She half believes you. Half is enough.'; }
      return 'It did not blow over. It went underground.';
    },
  },

  skim_found: {
    title: (c, x) => `${per(c, x.boss)!.first} ${per(c, x.boss)!.last} knows`,
    text: (c, x) => `${months(c)}. A man you know from the club says ${nm(per(c, x.boss))} has been counting your envelopes twice. ${He(per(c, x.boss)!)} has not said anything to you. That is the worst part.`,
    options: (c) => { const o = [opt('repay', '"Pay it back. Double."', 'Costs $1,500. Buys some of the trust back.'), opt('wait', '"Say nothing. Wait."', 'Maybe he will let it go. Maybe.')]; if (skill(me(c), 'cunning') >= 11) o.push(opt('blame', '"(Cunning) Put it on someone else."', 'Someone else will pay for it. You will know who.', 'Cunning 11')); return o; },
    auto: () => 'repay',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const boss = per(c, x.boss)!;
      const r = rel(w, boss.id, p.id);
      if (k === 'repay') { p.wealth -= 1500; for (const m of r.mems) if (m.act === 'skimmed') m.w *= 0.4; recompute(r); return `${boss.first} took the envelope without counting it. That was the message.`; }
      if (k === 'blame') {
        const cands = houseMembers(w, -1);
        void cands;
        const crew = Object.values(w.people).filter((q) => isAlive(q) && q.outfitId === p.outfitId && q.rank === 'soldier' && q.id !== p.id);
        const scape = crew.length ? rng.pick(crew) : undefined;
        if (scape && rng.chance(0.3 + skill(p, 'cunning') * 0.03)) { for (const m of r.mems) if (m.act === 'skimmed') { m.subject = scape.id; } r.mems = r.mems.filter((m) => m.act !== 'skimmed'); recompute(r); remember(w, boss.id, scape.id, { kind: 'betrayal', act: 'skimmed', w: 40 }); return `${nm(scape)} was blamed. ${He(scape)} swore on ${his(scape)} mother. Nobody listened.`; }
        remember(w, boss.id, p.id, { kind: 'betrayal', act: 'skimmed', w: 25 });
        return 'It did not work. It made it worse.';
      }
      return 'You waited.';
    },
  },

  plot_found: {
    title: (c, x) => `${per(c, x.plotter)!.first} ${per(c, x.plotter)!.last} is asking about you`,
    text: (c, x) => { const pl = per(c, x.plotter)!; return `${months(c)}. Which barber. Which church. What time you leave the house. ${nm(pl)} has been asking, and men who ask those questions are not planning a surprise party.`; },
    options: (c, x) => { const pl = per(c, x.plotter)!; const p = me(c); const boss = p.outfitId !== null ? per(c, c.w.outfits[p.outfitId]?.boss) : undefined;
      const o = [opt('first', `"Get to ${pl.first} first."`, 'A murder plot, already well along.'), opt('confront', '"Sit down with him. Look him in the eye."', 'Presence. It may end it. It may tell him to hurry.')];
      if (boss && isAlive(boss) && boss.id !== pl.id) o.push(opt('boss', `"Go to ${boss.first} ${boss.last}."`, 'Protection, and a debt.'));
      o.push(opt('leave', '"Leave the city for a season."', 'Out of reach. Out of sight. Out of mind, at the table.'));
      return o; },
    auto: (c) => (skill(me(c), 'nerve') >= 9 ? 'first' : 'leave'),
    resolve: (c, x, k) => resolvePlotAgainst(c, per(c, x.plotter)!, k),
  },

  warned_of_plot: {
    title: (c, x) => `${per(c, x.informer)!.first} came to you`,
    text: (c, x) => { const pl = per(c, x.plotter)!, inf = per(c, x.informer)!; return `${months(c)}. ${nm(inf)} came to your door after midnight with ${his(inf)} hat in ${his(inf)} hands. ${nm(pl)} means to kill you. ${inf.first} was asked to help. ${He(inf)} came to you instead.\n\nYou owe ${him(inf)} now. You will owe ${him(inf)} for the rest of your life.`; },
    options: (c, x) => SPECS.plot_found.options(c, x),
    auto: (c) => (skill(me(c), 'nerve') >= 9 ? 'first' : 'boss'),
    resolve: (c, x, k) => { favours.grantFavour(c, per(c, x.informer)!, me(c), 'life', 'warned you of a plot against your life'); return resolvePlotAgainst(c, per(c, x.plotter)!, k); },
  },

  plot_betrayed: {
    title: (c, x) => `${per(c, x.informer)!.first} talked`,
    text: (c, x) => { const inf = per(c, x.informer)!, t = per(c, x.target)!; return `${months(c)}. ${nm(t)} knows what you were planning. Only one man could have told ${him(t)}, and it was ${nm(inf)}.`; },
    options: (c, x) => { const inf = per(c, x.informer)!; return [opt('kill', `"${inf.first} first. Then the rest."`, 'A murder plot against the man who sold you.'), opt('peace', `"Make peace with ${per(c, x.target)!.first} before it's too late."`, 'Swallow the pride. Maybe live.'), opt('low', '"Lie low."', 'Go quiet and wait to see who comes.')]; },
    auto: () => 'kill',
    resolve: (c, x, k) => {
      const p = me(c); const inf = per(c, x.informer)!; const t = per(c, x.target)!;
      if (k === 'kill' && isAlive(inf)) { schemes.startScheme(c, 'murder', p, inf, 'he talked'); return 'You will be more careful about who you ask, next time.'; }
      if (k === 'peace' && isAlive(t)) { const back = c.rng.chance(0.4); if (back) { acts.reconcile(c, p, t, 'at a christening'); return 'It held. For now.'; } return `${t.first} would not see you.`; }
      return 'You lay low.';
    },
  },

  asked_to_join: {
    title: (c, x) => `${per(c, x.owner)!.first} ${per(c, x.owner)!.last} needs a man`,
    text: (c, x) => { const o = per(c, x.owner)!, t = per(c, x.target)!; const fav = Number(x.favour) >= 0; return `${months(c)}. ${nm(o)} walks you twice around the block before ${he(o)} says it. ${nm(t)}. ${He(o)} needs one more man ${c.rng.pick(['he can trust', 'who can drive', 'who knows the street'])}.${fav ? `\n\n${He(o)} reminds you, gently, of what your family owes ${his(o)}.` : ''}`; },
    options: (c, x) => { const t = per(c, x.target)!; return [opt('join', '"I\'m in."', 'You will be part of it, and of what follows.'), opt('refuse', '"Not this. Not me."', Number(x.favour) >= 0 ? 'Refusing a debt is a betrayal. It will be remembered.' : 'He will remember you said no.'), opt('warn', `"(Quietly) Warn ${t.first} ${t.last}."`, `${t.first} will owe you a life. ${per(c, x.owner)!.first} may find out.`)]; },
    auto: () => 'join',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const o = per(c, x.owner)!; const t = per(c, x.target)!;
      const s = w.schemes.find((ss) => ss.id === Number(x.scheme));
      const fav = w.favours.find((f) => f.id === Number(x.favour));
      if (k === 'join') { if (s && !s.done) s.accomplices.push(p.id); if (fav) favours.settleFavour(c, fav, true, p, o); remember(w, o.id, p.id, { kind: 'bond', act: 'friends', w: 12 }); return 'You are in it now.'; }
      if (k === 'refuse') { if (fav) favours.settleFavour(c, fav, false, p, o); else remember(w, o.id, p.id, { kind: 'slight', act: 'refused_favour', w: 8 }); return `${o.first} said he understood. He did not.`; }
      if (s && isAlive(t)) { s.done = true; s.exposed = true; acts.warn(c, p, t, o); favours.grantFavour(c, p, t, 'life', 'warned him of a plot against his life'); if (c.rng.chance(0.35)) { remember(w, o.id, p.id, { kind: 'betrayal', act: 'gave_up_plot', w: 55 }); return `${t.first} knows. And ${o.first} has worked out how.`; } }
      return `${t.first} knows. ${o.first} does not know how.`;
    },
  },

  scheme_ready: {
    title: (c, x) => { const s = c.w.schemes.find((ss) => ss.id === Number(x.scheme)); return s ? schemes.describeScheme(c.w, s) : 'A plan'; },
    text: (c, x) => { const s = c.w.schemes.find((ss) => ss.id === Number(x.scheme)); const t = s ? per(c, s.target) : undefined; return `${months(c)}. Everything is in place. ${t ? `You know where ${nm(t)} will be, and when.` : ''} ${s && s.accomplices.length ? `${s.accomplices.map((id) => c.w.people[id]?.first).filter(Boolean).join(' and ')} ${s.accomplices.length > 1 ? 'are' : 'is'} waiting for your word.` : 'Nobody else knows.'}`; },
    options: () => [opt('go', '"Do it."', 'It happens. What follows, follows.'), opt('wait', '"Not yet."', 'Every month you wait is a month it can leak.'), opt('cancel', '"Call it off."', 'Those who were ready will wonder why.')],
    auto: () => 'go',
    resolve: (c, x, k) => {
      const s = c.w.schemes.find((ss) => ss.id === Number(x.scheme));
      if (!s || s.done) return 'Too late.';
      if (k === 'go') { schemes.executeScheme(c, s); return; }
      if (k === 'cancel') { s.done = true; return 'It is off.'; }
      s.progress = 90; return 'Not yet.';
    },
  },

  favour_called: {
    title: (c, x) => `${per(c, x.creditor)!.first} ${per(c, x.creditor)!.last} calls in a debt`,
    text: (c, x) => { const f = c.w.favours.find((ff) => ff.id === Number(x.favour))!; const cr = per(c, x.creditor)!; const orig = per(c, f.creditor); return `${months(c)}. In ${yearOfDay(f.day)}, ${orig ? nm(orig) : 'his family'} ${f.what.replace(/\bhis\b/g, 'your family\'s')}. ${orig && orig.id !== cr.id ? `${nm(orig)} is dead. The debt is not.` : ''}\n\n${nm(cr)} is sitting in your kitchen. ${He(cr)} would like something in return.`; },
    options: (c, x) => { const f = c.w.favours.find((ff) => ff.id === Number(x.favour))!; const cost = f.size === 'small' ? 200 : f.size === 'large' ? 1200 : 3000; return [opt('honour', '"A debt is a debt."', `Costs about $${cost.toLocaleString()} in money or trouble.`), opt('refuse', '"Not this time."', 'A refused debt is a betrayal. It will be written down.'), opt('time', '"Ask for time."', 'He will give it to you. He will not like it.')]; },
    auto: () => 'honour',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const f = w.favours.find((ff) => ff.id === Number(x.favour)); const cr = per(c, x.creditor)!;
      if (!f || f.status !== 'open') return;
      if (k === 'honour') { p.wealth -= f.size === 'small' ? 200 : f.size === 'large' ? 1200 : 3000; cr.wealth += 100; favours.settleFavour(c, f, true, p, cr); return 'The book is square.'; }
      if (k === 'refuse') { favours.settleFavour(c, f, false, p, cr); return `${cr.first} put on ${his(cr)} hat and left without finishing the coffee.`; }
      remember(w, cr.id, p.id, { kind: 'slight', act: 'refused_favour', w: 6 }); return 'He gave you time.';
    },
  },

  favour_asked: {
    title: (c, x) => `${per(c, x.from)!.first} ${per(c, x.from)!.last} asks a favour`,
    text: (c, x) => { const f = per(c, x.from)!; return `${months(c)}. ${nm(f)} has come to you ${c.rng.pick(['about a nephew in trouble with a landlord', 'about a son who wants work on the piers', 'about a debt to the wrong bookmaker', 'about a summons from a magistrate', 'about a cousin just off the boat'])}. ${He(f)} does not ask easily. You can see what it cost ${him(f)} to come.`; },
    options: () => [opt('grant', '"Consider it done."', 'Costs a little. He will owe you.'), opt('price', '"Done. And one day I will ask something of you."', 'He will owe you, and know he owes you.'), opt('refuse', '"I can\'t help you."', 'He will remember who could have.')],
    auto: () => 'grant',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const f = per(c, x.from)!;
      if (!isAlive(f)) return;
      if (k === 'grant') { acts.doFavour(c, p, f, 'small'); return; }
      if (k === 'price') { acts.doFavour(c, p, f, 'small'); remember(w, f.id, p.id, { kind: 'dread', act: 'threatened', w: 6 }); return; }
      remember(w, f.id, p.id, { kind: 'slight', act: 'refused_favour', w: 12 }); return `${f.first} thanked you anyway. That was worse.`;
    },
  },

  peace_offered: {
    title: (c, x) => `${per(c, x.from)!.first} ${per(c, x.from)!.last} wants to talk`,
    text: (c, x) => { const f = per(c, x.from)!; const m = hostility.definingMemory(c.w, me(c).id, f.id); return `${months(c)}. A priest brings the message: ${nm(f)} would like to put things right between you.${m ? `\n\nYou have not forgotten. ${memoryLine(c.w, me(c), m, true)}` : ''}`; },
    options: () => [opt('accept', '"Tell him I\'ll come."', 'Grievances lighten. Not all of them.'), opt('refuse', '"Tell him I remember."', 'He will remember being refused.')],
    auto: () => 'accept',
    resolve: (c, x, k) => { const f = per(c, x.from)!; if (k === 'accept' && isAlive(f)) { acts.reconcile(c, me(c), f, 'in a priest\'s study'); return; } remember(c.w, f.id, me(c).id, { kind: 'slight', act: 'refused_favour', w: 10 }); return 'The priest took the message back.'; },
  },

  new_boss: {
    title: (c, x) => `${per(c, x.boss)!.first} ${per(c, x.boss)!.last} takes the chair`,
    text: (c, x) => { const b = per(c, x.boss)!, d = per(c, x.dead)!; return `${months(c)}. ${nm(d)} is in the ground and ${nm(b)} sits at the head of the table. Every man in the outfit is deciding, quietly, what that means for him. So are you.`; },
    options: (c, x) => [opt('kiss', '"Kiss his ring."', 'A bond with the new boss. Some will call it fast.'), opt('distance', '"Wait and see."', 'Nothing gained, nothing given.'), ...(c.rng.chance(1) && skill(me(c), 'presence') >= 12 ? [opt('speak', '"(Presence) Speak for him at the table."', 'He will remember who spoke first.', 'Presence 12')] : [])],
    auto: () => 'kiss',
    resolve: (c, x, k) => { const b = per(c, x.boss)!; const p = me(c); if (k === 'kiss') { remember(c.w, b.id, p.id, { kind: 'esteem', act: 'spoke_for', w: 8 }); remember(c.w, p.id, b.id, { kind: 'bond', act: 'friends', w: 6 }); } if (k === 'speak') { remember(c.w, b.id, p.id, { kind: 'debt', act: 'spoke_for', w: 18 }); p.standing += 5; } },
  },

  promoted: {
    title: (_c, x) => `Made ${x.seat}`,
    text: (c, x) => `${months(c)}. They told you at the table, in front of everyone. ${Cap(String(x.seat))}. Men who would not look at you last year are buying you coffee.`,
    options: () => [opt('ok', '"Thank him, and mean it."')],
    resolve: () => undefined,
  },
  made: {
    title: () => 'The oath',
    text: (c, x) => `${months(c)}. A back room, a card with a saint on it, a pin for your finger. ${nm(per(c, x.boss))} said the words and you said them back. You are a made man. Nobody can touch you now without asking first.`,
    options: () => [opt('ok', '"Burn the card in your palm and do not flinch."')],
    resolve: (c) => { const p = me(c); if (!p.traits.includes('made')) p.traits.push('made'); },
  },
  passed_over: {
    title: () => 'Passed over',
    text: (c, x) => `${months(c)}. ${nm(per(c, x.chosen))} got it. ${x.seat === 'made' ? 'The oath, the card, the pin.' : `The ${x.seat}'s seat.`} You waited longer. Everyone at the table knows you waited longer.`,
    options: (c, x) => [opt('congratulate', `"Congratulate ${per(c, x.chosen)!.first}."`, 'Grace. It costs nothing you can see.'), opt('nothing', '"Say nothing."', 'It goes into the book in your head.')],
    auto: () => 'nothing',
    resolve: (c, x, k) => { const ch = per(c, x.chosen)!; if (k === 'congratulate') { remember(c.w, ch.id, me(c).id, { kind: 'esteem', act: 'spoke_for', w: 8 }); const r = rel(c.w, me(c).id, ch.id); for (const m of r.mems) if (m.act === 'passed_over') m.w *= 0.6; recompute(r); } },
  },

  succession: {
    title: (c, x) => `${per(c, x.dead)!.first} ${per(c, x.dead)!.last} is gone`,
    text: (c, x) => { const d = per(c, x.dead)!, h = per(c, x.heir)!; const kin = kinLabel(c.w, h, d); return `${fmtMonth(d.died ?? c.w.day)}. ${nm(d)} is dead${d.cause === 'murder' ? ', killed' : ''} at ${age(c.w, d)}. The house goes on.\n\nYou are ${nm(h)}${kin ? `, ${his(d)} ${kinLabel(c.w, d, h) ?? 'heir'}` : ''}. You are ${age(c.w, h)}. Everything ${d.first} owed, everything ${he(d)} was owed, every grudge ${he(d)} carried, is yours now.`; },
    options: (c, x) => [opt('ok', `"Go on as ${per(c, x.heir)!.first}."`)],
    resolve: () => undefined,
  },

  house_ended: {
    title: () => 'The end of the house',
    text: (c, x) => `${months(c)}. ${nm(per(c, x.dead))} is dead, and there is no one left of the house to carry its name. The book is closed.`,
    options: () => [opt('ok', '"Close the book."')],
    resolve: () => undefined,
  },

  telling: {
    title: (_c, x) => `${x.occasion}`,
    text: (c, x) => String(x.text),
    options: () => [opt('tell', '"Tell it again. They must never forget."', 'The young will carry the grievance further.'), opt('rest', '"Let the old story rest this year."', 'The young will forget a little. Some of the old ones will not forgive you for it.')],
    auto: () => 'tell',
    resolve: (c, _x, k) => {
      const { w } = c;
      if (k === 'tell') { const t = performTelling(c, w.player.houseId, 'holiday'); return t ? `${t.elder.first} told it. The children listened.` : 'There was nobody old enough to tell it.'; }
      letStoryRest(w, w.player.houseId);
      for (const m of houseMembers(w, w.player.houseId)) if (age(w, m) >= 55 && has(m, 'vindictive')) remember(w, m.id, w.player.charId, { kind: 'slight', act: 'insulted', w: 8 });
      return 'The children talked about baseball. The old ones said nothing.';
    },
  },

  upbringing: {
    title: (c, x) => `${per(c, x.child)!.first}'s schooling`,
    text: (c, x) => { const k = per(c, x.child)!; return `${months(c)}. ${k.first} is ${age(c.w, k)}. ${He(k)} ${c.rng.pick(['asks questions about where the money comes from', 'has started running errands for men on the corner', 'reads everything in the house twice', 'fights in the schoolyard and wins'])}. Where ${he(k)} grows up will decide what ${he(k)} becomes.`; },
    options: (c) => { const p = me(c); return [opt('home', '"Keep him close, at home."', 'Family first. A balanced child.'), opt('street', '"Let the street teach him."', 'Nerve and presence. And the life.'), opt('seminary', '"The seminary."', 'Discretion, faith. Out of the life, maybe.'), opt('college', `"College. Whatever it costs."`, `$2,000. Acumen, law, the legitimate branch.${p.wealth < 2000 ? ' You cannot afford it yet.' : ''}`)]; },
    auto: (c) => (c.rng.chance(0.2) ? 'college' : 'street'),
    resolve: (c, x, k) => { const kid = per(c, x.child)!; if (k === 'college') { if (me(c).wealth < 2000 && !c.w.player.auto) return 'There is not the money. He stays home.'; me(c).wealth -= 2000; } kid.upbringing = k; },
  },

  marriage_offer: {
    title: (c, x) => `A match for ${per(c, x.groom)!.first}`,
    text: (c, x) => { const g = per(c, x.groom)!, b = per(c, x.bride)!; const bf = per(c, b.father); const h = c.w.houses[b.houseId]; return `${months(c)}. ${bf ? nm(bf) : 'The ' + h.name + ' family'} has let it be known that ${his(bf ?? b)} daughter ${b.first} is ${age(c.w, b)} and not yet promised. ${g.id === me(c).id ? 'You are' : `${g.first} is`} ${age(c.w, g)}.${hostility.activeFeud(c.w, g.houseId, b.houseId) ? `\n\nThere is blood between your families. A wedding could end it.` : ''}`; },
    options: () => [opt('accept', '"Set the date."', 'Two families become one, with everything each of them owes.'), opt('decline', '"Not this one."', 'Her father will take it as it is meant.')],
    auto: () => 'accept',
    resolve: (c, x, k) => {
      const { w } = c; const g = per(c, x.groom)!, b = per(c, x.bride)!;
      if (k === 'accept' && isAlive(g) && isAlive(b) && !isAlive(P(w, b.spouse)) && !isAlive(P(w, g.spouse))) { lifeWedding(c, g, b); return; }
      const bf = per(c, b.father); if (bf && isAlive(bf)) remember(w, bf.id, me(c).id, { kind: 'slight', act: 'insulted', w: 10 });
      return 'The answer went back with the priest.';
    },
  },

  notice: {
    title: (_c, x) => String(x.title),
    text: (_c, x) => String(x.text),
    options: () => [opt('ok', 'Continue')],
    resolve: () => undefined,
  },
};

function resolvePlotAgainst(c: Ctx, plotter: Person, k: string): string | void {
  const { w, rng } = c; const p = me(c);
  for (const s of w.schemes) if (!s.done && s.owner === plotter.id && s.target === p.id) { s.done = true; s.exposed = true; }
  if (!isAlive(plotter)) return;
  if (k === 'first') { const s = schemes.startScheme(c, 'murder', p, plotter, 'self-defence'); s.progress = 55; return 'Your men are already moving.'; }
  if (k === 'confront') {
    if (rng.chance(0.3 + skill(p, 'presence') * 0.025)) { acts.reconcile(c, p, plotter, 'in the back of a restaurant'); return `${plotter.first} looked at the table for a long time, and then put out his hand.`; }
    return `${plotter.first} denied everything, politely. He will hurry now.`;
  }
  if (k === 'boss') {
    const boss = per(c, w.outfits[p.outfitId ?? -1]?.boss);
    if (boss && isAlive(boss)) {
      favours.grantFavour(c, boss, p, 'large', 'put you under his protection');
      remember(w, plotter.id, boss.id, { kind: 'dread', act: 'threatened', w: 25 });
      return `${boss.first} sent for ${plotter.first}. Nobody knows what was said. ${plotter.first} has stopped asking about your barber.`;
    }
  }
  p.standing = Math.max(0, p.standing - 6);
  p.prisonUntil = undefined;
  return 'You took the train upstate to a cousin\'s farm and stayed until the leaves turned.';
}

import { wedding as lifeWedding } from './life';

/** Seasonal player events: the Telling at Easter and Christmas, schooling, matches. */
export function seasonalPlayerEvents(c: Ctx) {
  const { w, rng } = c;
  const p = me(c);
  if (!isAlive(p)) return;
  const m = new Date(Date.UTC(1920, 0, 1) + w.day * 86400000).getUTCMonth();
  const house = w.houses[w.player.houseId];
  if ((m === 3 || m === 11) && house) {
    const elders = houseMembers(w, house.id).filter((x) => age(w, x) >= 45);
    const elder = elders.sort((a, b) => a.born - b.born)[0];
    if (elder) {
      const g = elderGrievance(c, elder);
      if (g) {
        const occasion = m === 3 ? `Easter, ${yearOfDay(w.day)}` : `Christmas, ${yearOfDay(w.day)}`;
        const text = `${occasion}. The table is cleared and the children are told to sit still. ${nm(elder)} pours the last of the wine and starts, as ${he(elder)} always starts, with the year: ${yearOfDay(g.day)}.\n\n${memoryLine(w, elder, g, false)}\n\nThe youngest ones have heard it before. They listen anyway.`;
        raise(c, 'telling', { occasion, text, elder: elder.id });
      }
    }
  }
  // schooling: each child at eight
  for (const k of p.children.map((id) => w.people[id])) {
    if (!isAlive(k)) continue;
    if (age(w, k) === 8 && !k.upbringing && rng.chance(0.25)) raise(c, 'upbringing', { child: k.id });
  }
  // a match, now and then, for the player or the player's sons
  if (rng.chance(0.05)) {
    const grooms = [p, ...p.children.map((id) => w.people[id])].filter((g) => isAlive(g) && g.sex === 'm' && age(w, g) >= 19 && age(w, g) <= 40 && !isAlive(P(w, g.spouse)));
    const groom = grooms[0];
    if (groom) {
      const brides = Object.values(w.houses).filter((h) => !h.civilian && h.id !== house.id).flatMap((h) => houseMembers(w, h.id))
        .filter((b) => b.sex === 'f' && b.birthHouse === b.houseId && age(w, b) >= 17 && age(w, b) <= 30 && !isAlive(P(w, b.spouse)) && b.tier === 'full');
      if (brides.length) raise(c, 'marriage_offer', { groom: groom.id, bride: rng.pick(brides).id });
      else {
        const any = Object.values(w.people).filter((b) => isAlive(b) && b.sex === 'f' && b.heritage === groom.heritage && age(w, b) >= 17 && age(w, b) <= 30 && !isAlive(P(w, b.spouse)) && b.houseId !== house.id);
        if (any.length) raise(c, 'marriage_offer', { groom: groom.id, bride: rng.pick(any).id });
      }
    }
  }
}

function elderGrievance(c: Ctx, elder: Person) {
  const { w } = c;
  const list = [] as ReturnType<typeof getRel>[];
  void list;
  let best: import('./types').Memory | undefined;
  for (const k in w.rels) {
    const r = w.rels[k];
    if (r.a !== elder.id) continue;
    for (const m of r.mems) if ((m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'betrayal') && m.w0 >= 25 && (!best || m.w > best.w)) best = m;
  }
  return best;
}

export function pendingFor(w: World): Decision[] { return w.pending; }
export { closeKin, His, YEAR };
