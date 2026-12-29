// Understandings between families, and the third man in a war. An understanding has terms, a day it ends, and somebody who gave his word
// for both. A secret one is the best kind, until somebody's driver tells somebody's cook.
import { evOpt as opt, registerSpecs } from '../../events';
import { claimVenue } from '../../street';
import { atWar, declareWar, sitDown, warsOf } from '../../ops';
import { diary } from '../../war';
import { payFor, touchHolds } from '../../seats';
import { He, he, nm } from '../../text';
import { remember } from '../../world';
import type { War } from '../../types';
import { consOf } from '../office';
import { BROKE, CAME, DIDNT, HELPED_SELF, LEAKED, MADE_PEACE, PACTS, SOLD_BOTH } from '../data/chairs';
import type { Pact, PactKind } from '../types';
import { boss, cap, era, hands, has, isAlive, known, loyalty, me, members, mine, nid, note, orgOf, raise, skill, tell, $, type Ctx, type Outfit, type Person, type World } from '../kit';
import { atPeace, between, breaks, chance, city, grudge, headOf, hurt, isPower, jot, livePacts, mineIn, near, otherIn, pactsOf, powers, put, seems, standing, strength, what } from './kit';
import { courier } from './errand';

export type Terms = { k: PactKind; against?: number; hood?: number; seat?: number; sum?: number };
const X = (x: Record<string, unknown>, k: string) => Number(x[k]);
export const line = (w: World, p: Pact | (Terms & { a: number; b: number })) => put(w, PACTS[p.k].t, { a: w.outfits[p.a], b: w.outfits[p.b], x: p.against !== undefined ? w.outfits[p.against] : undefined, w: what(w, p), sum: p.sum });
export const askLine = (w: World, t: Terms) => put(w, PACTS[t.k].ask, { x: t.against !== undefined ? w.outfits[t.against] : undefined, w: what(w, t), sum: t.sum }).replace(/^T/, 't');
/** Somebody who is believed on both sides. */
function voucher(w: World, a: Outfit, b: Outfit): Person | undefined { return [consOf(w, a), consOf(w, b), ...members(w, a).filter((p) => p.rank === 'underboss'), ...members(w, b).filter((p) => p.rank === 'underboss')].find((p): p is Person => !!p && isAlive(p) && p.id !== w.player.charId); }

/** Would he say yes to it? From 0 to 1. */
export function willing(w: World, q: Outfit, o: Outfit, t: Terms, sweet = 0): number {
  const b = boss(w, q), a = boss(w, o); if (!b || !a || !atPeace(w, q, o)) return 0; const r = headOf(w, q), x = t.against !== undefined ? w.outfits[t.against] : undefined, l = r?.line;
  let n = 34 + loyalty(w, b.id, a.id) * 0.35 - grudge(q, o) * 0.6 - breaks(w, o) * 16 - (r?.sour[o.id] ?? 0) * 0.8 - pactsOf(w, q.id).length * 4 - (has(b, 'proud') ? 7 : 0) - (has(b, 'paranoid') ? 8 : 0) + sweet;
  if (x) n += (r?.rows.fears?.o === x.id ? 26 : 0) + (r?.rows.rising?.o === x.id ? 24 : 0) + grudge(q, x) * 0.4 - (seems(w, q, x) / strength(w, q)) * 7 - (between(w, q.id, x.id) ? 40 : 0) - (l?.k === 'court' && l.o === x.id ? 40 : 0);
  if (t.k === 'leave' || t.k === 'share') n += (r?.rows.fears?.o === o.id ? 22 : 0) + (near(w, q, o) ? 6 : -4) - (l?.o === o.id && ['hold', 'swallow', 'repay'].includes(l.k) ? 45 : 0) + (t.k === 'share' ? 6 : 0);
  if (t.k === 'lend') n += (has(b, 'greedy') ? 14 : 0) + (q.cash > (t.sum ?? 0) * 4 ? 12 : -30);
  return chance((n - 10) / 80);
}
/** Make one. */
export function agree(c: Ctx, a: Outfit, b: Outfit, t: Terms, why: string, o: { secret?: boolean; years?: number } = {}): Pact {
  const { w, rng } = c, ct = city(w), was = between(w, a.id, b.id, t.k); if (was && t.k !== 'stand') { was.until = Math.max(was.until, w.day + 700); return was; }
  const p: Pact = { id: nid(w), a: a.id, b: b.id, ...t, since: w.day, until: w.day + Math.round((o.years ?? (t.k === 'lend' ? 1.5 : t.k === 'stand' ? 3 : 4) + rng.next()) * 365), secret: o.secret ?? (t.k === 'stand' ? rng.chance(0.7) : t.k !== 'lend' && rng.chance(0.4)), voucher: voucher(w, a, b)?.id, out: [] };
  ct.pacts.push(p); if (ct.pacts.length > 90) ct.pacts.splice(0, ct.pacts.length - 90, ...ct.pacts.filter((x) => !x.over || w.day - x.over.d < 1500).slice(-80));
  hurt(a, b, -grudge(a, b) * 0.35); hurt(b, a, -grudge(b, a) * 0.35);
  if (t.k === 'lend' && t.sum) { a.cash -= t.sum; b.cash += t.sum; }
  if (t.seat !== undefined) { const s = w.seats?.find((x) => x.id === t.seat); if (s && s.payroll[a.id] !== undefined && s.payroll[b.id] === undefined) { s.payroll[b.id] = payFor(w, s); touchHolds(); } }
  jot(w, a, line(w, p), why, !p.secret); if (mineIn(w, p)) ct.seen.push(p.id);
  if (!p.secret && t.k !== 'lend') note(w, `${line(w, p)}. It was done over lunch, and ${a.name} paid.`, [boss(w, a), boss(w, b)], 2, true, `${cap(a.name)} and ${b.name} come to an understanding`);
  return p;
}
/** One outfit goes to another with something in mind. The player is asked in a letter, and may be the one who carries it. */
export function ask(c: Ctx, o: Outfit, q: Outfit, t: Terms, why: string): Pact | undefined {
  const { w, rng } = c; if (o === q || !isPower(w, o) || !isPower(w, q) || !atPeace(w, o, q) || (t.k !== 'stand' && between(w, o.id, q.id, t.k)) || (t.k === 'stand' && standing(w, o.id, t.against!).includes(q))) return undefined;
  const to = t.k === 'lend' ? o : q, by = t.k === 'lend' ? q : o;            // the lender is the one who has to be asked
  if (hands(w, to)) { if (!w.pending.some((l) => l.kind === 'v2_offer')) raise(c, 'v2_offer', { a: by.id, terms: JSON.stringify(t), why }); return undefined; }
  if (t.k !== 'lend' && courier(c, by, to, t)) return undefined;
  return rng.chance(willing(w, to, by, t)) ? agree(c, o, q, t, why) : undefined;
}
/** Before the day. Everybody hears about it, and the one who gave his word for it looks a fool. */
export function breakIt(c: Ctx, p: Pact, by: Outfit, why: string) {
  const { w, rng } = c, q = otherIn(w, p, by.id), v = p.voucher !== undefined ? w.people[p.voucher] : undefined, b = boss(w, by); if (p.over) return; p.over = { d: w.day, how: 'broken', by: by.id }; close(w, p);
  (city(w).broke[by.id] ??= []).push(w.day); known(w, by, 0, -10); hurt(q, by, 24); if (isAlive(v) && b) remember(w, v.id, b.id, { kind: 'humiliation', act: 'v2_vouched', w: 16 }); const qb = boss(w, q); if (qb && b) remember(w, qb.id, b.id, { kind: 'betrayal', act: 'v2_broke_word', w: 16 });
  jot(w, by, `${by.name} broke their understanding with ${q.name}`, why, true); note(w, isAlive(v) ? put(w, rng.pick(BROKE), { a: by, b: q, n: v }) : `${cap(by.name)} had an understanding with ${q.name}. They haven't now.`, [b, qb, v], 3, true, `${cap(by.name)} breaks with ${q.name}`);
}
function close(w: World, p: Pact) { if (p.seat !== undefined) { const s = w.seats?.find((x) => x.id === p.seat); if (s && s.payroll[p.a] !== undefined && s.payroll[p.b] !== undefined) { delete s.payroll[p.b]; touchHolds(); } } }
/** An outfit finds out about one that it wasn't told of. */
export function learns(c: Ctx, x: Outfit, p: Pact, how: string) {
  const { w } = c; if (p.over || p.out.includes(x.id) || p.a === x.id || p.b === x.id) return; p.out.push(x.id);
  const it = p.against === x.id; for (const id of [p.a, p.b]) { const q = w.outfits[id]; if (!q || q.dissolved) continue; hurt(x, q, it ? 18 : 5); const r = headOf(w, x); if (r) r.sour[id] = Math.min(40, (r.sour[id] ?? 0) + (it ? 22 : 8)); }
  if (it) jot(w, x, `${x.name} have found out who has been standing behind the door`, `${line(w, p)}, and it was meant to be a secret. ${how}`);
  if (mine(w) === x && !w.player.auto) { if (!city(w).seen.includes(p.id)) city(w).seen.push(p.id); tell(c, it ? 'They have been having lunch' : 'Something that you weren\'t meant to know', `${line(w, p)}. ${how}${it ? ' That\'s you. They\'ve been careful about it, and they were both very friendly at the last funeral.' : ''}`); }
}

// ------------------------------------------------------------------ the third man
export const mainOf = (w: World, war: War) => { const b = city(w).beside.find((x) => x.war === war.id); return b ? w.wars.find((x) => x.id === b.main) : undefined; };
/** Everybody who came in beside one side of it. */
export const besides = (w: World, war: War, side: number) => (w.v2?.city?.beside ?? []).filter((b) => b.main === war.id && b.with === side).map((b) => ({ o: w.outfits[b.o], war: w.wars.find((x) => x.id === b.war)! })).filter((x) => x.o && x.war);
export function comeIn(c: Ctx, q: Outfit, war: War, side: Outfit, why: string): boolean {
  const { w, rng } = c, e = w.outfits[war.a === side.id ? war.b : war.a], b = boss(w, side); if (!e || e.dissolved || !isPower(w, q) || atWar(w, q.id, e.id) || q === e) return false;
  const n = declareWar(c, q, e, `what they are doing to ${side.name}`); if (!n) return false; const ct = city(w); ct.beside.push({ war: n.id, main: war.id, o: q.id, with: side.id }); ct.wars.push(n.id);
  jot(w, q, `${q.name} came into the war beside ${side.name}`, why, true); note(w, put(w, rng.pick(CAME), { x: q, a: e, b: side }), [boss(w, q), b, boss(w, e)], 4, true, `${cap(q.name)} comes in beside ${side.name}`, 'war'); diary(war, w.day, `${cap(q.name)} came in beside ${side.name}.`);
  const qb = boss(w, q); if (b && qb) remember(w, b.id, qb.id, { kind: 'debt', act: 'v2_stood_by', w: 22 }); hurt(side, q, -30); return true;
}
/** Those who said that they would come are sent for, and some of them come. */
function called(c: Ctx, war: War) {
  const { w, rng } = c;
  for (const id of [war.a, war.b]) {
    const side = w.outfits[id], e = w.outfits[id === war.a ? war.b : war.a]; if (!isPower(w, side) || !isPower(w, e)) continue;
    for (const p of [...pactsOf(w, id)]) {
      const q = otherIn(w, p, id), b = boss(w, q); if (p.against === undefined && q === e) { p.over = { d: w.day, how: 'ended' }; close(w, p); continue; }
      if (p.k !== 'stand' || p.against !== e.id || !isPower(w, q) || atWar(w, q.id, e.id) || !b) continue;
      if (hands(w, q)) { raise(c, 'v2_stand', { pact: p.id, war: war.id, side: id }); continue; }
      const n = 0.5 + orgOf(w, q).word / 260 + (headOf(w, q)?.rows.fears?.o === e.id ? 0.12 : 0) + loyalty(w, b.id, side.boss!) / 250 - (has(b, 'coward') ? 0.28 : 0) - (seems(w, q, e) > strength(w, q) * 1.7 ? 0.18 : 0) - warsOf(w, q.id).length * 0.25 - (q.cash < 0 ? 0.2 : 0);
      if (rng.chance(chance(n)) && comeIn(c, q, war, side, `${line(w, p)}. That had been agreed, and he kept to it.`)) continue;
      note(w, put(w, rng.pick(DIDNT), { x: q, b: side }), [b, boss(w, side)], 3, true, `${cap(q.name)} doesn't come in beside ${side.name}`); breakIt(c, p, q, 'When it came to it, he counted the other side again, and stayed at home.');
    }
    // and one or two whom nobody sent for
    for (const q of powers(w)) { const l = headOf(w, q)?.line; if (q !== side && q !== e && !hands(w, q) && l?.o === e.id && (l.k === 'hold' || l.k === 'repay') && atPeace(w, q, e) && atPeace(w, q, side) && !between(w, q.id, e.id) && !warsOf(w, q.id).length && rng.chance(0.13)) { comeIn(c, q, war, side, `Nobody had asked. He'd been waiting for somebody else to start on ${e.name}.`); break; } }
  }
}
/** One who sells to both: money for him, and a war that goes on. */
export function sellsTo(c: Ctx, o: Outfit, war: War) {
  const { w } = c, a = w.outfits[war.a], b = w.outfits[war.b]; if (!a || !b) return; let n = 0; for (const x of [a, b]) { const k = Math.min(Math.max(0, x.cash) * 0.12, era(w, 1200)); x.cash -= k; n += k; } o.cash += n; if (n < 1) return;
  if (!city(w).log.some((l) => l.o === o.id && l.t.includes('selling to both') && w.day - l.d < 700)) jot(w, o, put(w, SOLD_BOTH, { x: o }), `While those two were at it, neither of them was looking at him. It has brought in ${$(n)} since the last quarter.`);
}
function thirds(c: Ctx, war: War) {
  const { w, rng } = c, a = w.outfits[war.a], b = w.outfits[war.b], months = (w.day - war.started) / 30; if (!isPower(w, a) || !isPower(w, b) || hands(w, a) || hands(w, b)) return;
  const main = mainOf(w, war); if (main?.ended && rng.chance(0.4)) { sitDown(c, war, 'The one that it had started with was over.'); return; }
  const idle = powers(w).filter((q) => q !== a && q !== b && !hands(w, q) && !warsOf(w, q.id).length);
  if (rng.chance(0.045)) { const weak = strength(w, a) < strength(w, b) ? a : b, q = rng.pick(idle.filter((x) => near(w, x, weak) && !between(w, x.id, weak.id) && !(headOf(w, x)?.line.k === 'court' && headOf(w, x)?.line.o === weak.id))), v = q && rng.pick(w.venues.filter((x) => x.owner === weak.id && x.tier <= 2 && x.id !== orgOf(w, weak).home)); if (q && v) { claimVenue(c, v, q, true); hurt(weak, q, 14); const t = put(w, HELPED_SELF, { a, b, x: q, v: v.name }); jot(w, q, t, 'It was there, and nobody was minding it.', true); diary(war, w.day, t); return; } }
  if (months > 4 && rng.chance(0.05)) { const q = idle.filter((x) => { const k = headOf(w, x)?.line.k; return k !== 'bleed' && orgOf(w, x).word > 40 && grudge(a, x) < 30 && grudge(b, x) < 30; }).sort((x, y) => orgOf(w, y).word - orgOf(w, x).word)[0]; if (q && sitDown(c, war, put(w, MADE_PEACE, { x: q }, boss(w, q)))) { for (const x of [a, b]) { hurt(x, q, -20); if (x.boss !== undefined && q.boss !== undefined) remember(w, x.boss, q.boss, { kind: 'debt', act: 'v2_peace', w: 14 }); } known(w, q, 3, 5); jot(w, q, `${q.name} made the peace between ${a.name} and ${b.name}`, 'Two men who owe you something are worth more than two men who are tired.', true); } }
}

export function weekly(c: Ctx) { const { w } = c, ct = city(w); for (const war of [...w.wars]) if (!war.ended && !ct.wars.includes(war.id)) { ct.wars.push(war.id); called(c, war); } }
export function monthly(c: Ctx) {
  const { w, rng } = c, ct = city(w);
  for (const p of livePacts(w)) {
    const a = w.outfits[p.a], b = w.outfits[p.b], x = p.against !== undefined ? w.outfits[p.against] : undefined;
    if (!isPower(w, a) || !isPower(w, b) || (p.against !== undefined && (!x || x.dissolved))) { p.over = { d: w.day, how: 'ended' }; close(w, p); continue; }
    if (atWar(w, a.id, b.id)) { p.over = { d: w.day, how: 'broken' }; close(w, p); continue; }
    if (p.k === 'share') { const n = era(w, p.seat !== undefined ? 60 : 110); a.cash += n; b.cash += n; }
    if (p.until <= w.day) {
      if (p.k === 'lend') { const n = Math.round((p.sum ?? 0) * 1.25); if (b.cash >= n) { b.cash -= n; a.cash += n; hurt(a, b, -6); } else if (hands(w, b)) { breakIt(c, p, b, 'The money wasn\'t there.'); continue; } else { breakIt(c, p, b, 'He\'d spent it. He had meant not to.'); continue; } }
      p.over = { d: w.day, how: 'kept' }; close(w, p); for (const o of [a, b]) known(w, o, 0, 3); if (mineIn(w, p)) tell(c, 'It ran its time', `${line(w, p)}, and that\'s over now. Everybody kept to it. If you want it again, somebody will have to ask.`); continue;
    }
    // somebody thinks better of it
    for (const o of [a, b]) { const q = o === a ? b : a, r = headOf(w, o), d = boss(w, o); if (!r || !d || hands(w, o) || p.over || p.k === 'lend') continue; const l = r.line, cross = l.o === q.id && ['hold', 'swallow', 'repay'].includes(l.k); if (rng.chance((cross ? 0.05 : 0) + ((r.sour[q.id] ?? 0) > 18 ? 0.05 : 0) + (grudge(o, q) > 55 ? 0.04 : 0) + (has(d, 'twofaced') ? 0.008 : 0))) breakIt(c, p, o, cross ? `It had served its turn. He wanted what ${q.name} had.` : 'He had been told that the other one meant to do it first.'); }
    if (p.secret && !p.over && rng.chance(0.012)) { p.secret = false; const t = put(w, rng.pick(LEAKED), { a, b }); note(w, t, [boss(w, a), boss(w, b)], 3, true, `${cap(a.name)} and ${b.name} turn out to be friends`); if (!ct.seen.includes(p.id)) ct.seen.push(p.id); for (const q of powers(w)) if (q.id === p.against) learns(c, q, p, 'It was a driver who said it.'); }
  }
  ct.beside = ct.beside.filter((x) => w.wars.some((y) => y.id === x.war && !y.ended)); ct.wars = ct.wars.filter((id) => w.wars.some((y) => y.id === id && !y.ended));
  for (const war of w.wars) if (!war.ended) thirds(c, war);
}

export function wire() {
  registerSpecs({
    v2_offer: {
      title: (c, x) => `${cap(c.w.outfits[X(x, 'a')]?.name ?? 'Somebody')} would like a word`,
      text: (c, x) => { const { w } = c, a = w.outfits[X(x, 'a')], b = boss(w, a), t = JSON.parse(String(x.terms)) as Terms; if (!b) return 'The man who wrote it is dead.'; return `${nm(b)} has sent somebody with a cake. Under the cake there's a card. ${He(b)} would like ${askLine(w, t)}. ${t.k === 'stand' ? 'If either of you ends up at war with them, the other one comes. That\'s all it says, and it\'s quite a lot.' : t.k === 'lend' ? `You\'d get it back in a year and a half, with a quarter on top.` : 'It would be for four years, or thereabouts.'}\n\nYour own people think that ${he(b)} means it. They thought that about the last one.`; },
      options: (c, x) => { const t = JSON.parse(String(x.terms)) as Terms, o = mine(c.w); return [opt('yes', 'Agree to it', 'Everybody will know. That\'s part of what it\'s worth.', t.k === 'lend' && (!o || o.cash < (t.sum ?? 0)) ? 'The box hasn\'t got that much in it.' : undefined), ...(t.k === 'stand' || t.k === 'leave' ? [opt('quiet', 'Agree, and tell nobody', 'It\'s worth more while nobody knows, and a good deal less on the day that they do.')] : []), opt('no', 'Send back the plate', 'With thanks. He\'ll remember that there was no note.')]; },
      resolve: (c, x, k) => { const { w } = c, a = w.outfits[X(x, 'a')], o = mine(w), t = JSON.parse(String(x.terms)) as Terms; if (!isPower(w, a) || !o) return 'By the time that you had an answer, there was nobody to give it to.'; if (k === 'no') { hurt(a, o, 5); return 'It went back washed. That was noticed, too.'; } const [l, r] = t.k === 'lend' ? [o, a] : [a, o]; agree(c, l, r, t, String(x.why), { secret: k === 'quiet' }); return k === 'quiet' ? 'You shook hands in a car. You got out first, and walked the wrong way for two streets.' : 'You had lunch, in a window, where people could see it.'; },
    },
    v2_stand: {
      title: (c, x) => `${cap(c.w.outfits[X(x, 'side')]?.name ?? 'They')} have sent for you`,
      text: (c, x) => { const { w } = c, war = w.wars.find((q) => q.id === X(x, 'war')), s = w.outfits[X(x, 'side')], e = war && w.outfits[war.a === s?.id ? war.b : war.a]; return `It has started, between ${s?.name} and ${e?.name}. You said that you'd stand with them. A boy has come to remind you, very politely, and he's still in the hall. He's got his cap in his hands.\n\nIf you go, it's your war as well. If you don't, everybody will know what your word weighs.`; },
      options: () => [opt('go', 'Go in with them', 'It\'s what you said.'), opt('money', 'Send money', 'It isn\'t what you said. It\'s something.'), opt('no', 'Send a ham', 'And break your word.')],
      resolve: (c, x, k) => {
        const { w } = c, p = city(w).pacts.find((q) => q.id === X(x, 'pact')), war = w.wars.find((q) => q.id === X(x, 'war')), s = w.outfits[X(x, 'side')], o = mine(w); if (!p || !war || war.ended || !isPower(w, s) || !o) return 'It was over before you\'d found your hat.';
        if (k === 'go') return comeIn(c, o, war, s, 'You\'d said that you would.') ? 'The boy ran. You could hear him telling people all the way down the street.' : 'You were in it already.';
        if (k === 'money') { const n = Math.min(Math.max(0, o.cash) * 0.3, era(w, 3000)); o.cash -= n; s.cash += n; hurt(s, o, 10); known(w, o, 0, -4); p.over = { d: w.day, how: 'ended' }; return `${$(n)}, in a shoebox. They sent back the box, with a note in it that said thank you, and nothing else.`; }
        breakIt(c, p, o, 'You stayed at home.'); return 'It was a good ham. They sent it back.';
      },
    },
  });
}
export const pactPart = { monthly, weekly };
export { me };
