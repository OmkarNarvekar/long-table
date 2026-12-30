// The one resolver. Every move, whoever wrote it, is offered and played here: it spends the hours, rolls the odds,
// picks a branch by weight and applies its effects from a fixed vocabulary. Nothing here knows a section by name.
import { yearOf } from '../calendar';
import type { BizView } from '../viewtypes';
import type { Person, PrisonState, World } from '../types';
import { chron, isAlive, type Ctx } from '../world';
import { inmates } from '../prison';
import { earnJuice, loseJuice } from './juice';
import { MOVES, moveDef, sectionDef, sectionName, type Branch, type Effect, type Move, type Mv, type Offer } from './kit';
import { carOf, carsOf, ensureSections, holderOf, meOf } from './state';

/** The context of the player's own move: where he is, who holds it, who is with him. */
export function mvOf(c: Ctx, target?: number): Mv | undefined {
  const { w } = c;
  const me = w.people[w.player.charId];
  if (!me?.inside) return undefined;
  const ps = w.prisons?.find((p) => p.key === me.inside!.prison);
  if (!ps) return undefined;
  ensureSections(w, ps);
  const mine = meOf(me.inside);
  if (mine.hole && mine.hole > w.day) mine.at = 'hole';
  else if (!mine.at || !ps.sec![mine.at] || mine.at === 'hole') mine.at = 'yard';
  const cars = carsOf(w, ps);
  const held = holderOf(ps.sec![mine.at]);
  return { c, w, ps, me, sec: mine.at, mine: carOf(cars, me), held: cars.find((x) => x.key === held), cars, target: target ? w.people[target] : undefined };
}

/** Whether the lockdown has shut a section. */
export function shut(ps: PrisonState, sec: string): boolean {
  const d = sectionDef(sec);
  return !!d?.closes && (ps.lock ?? 0) >= d.closes;
}

export function offersOf(c: Ctx): { move: Move; offer: Offer }[] {
  const m = mvOf(c);
  if (!m) return [];
  const out: { move: Move; offer: Offer }[] = [];
  const hole = m.sec === 'hole';
  const hours = m.w.player.ap ?? 0;
  for (const mv of MOVES) {
    if (mv.where && !mv.where.includes(m.sec)) continue;
    for (const o of mv.offers(m)) {
      const no = hole && !mv.where ? 'You are in the hole.' : hours < mv.hours ? 'Not enough hours left today.' : '';
      out.push({ move: mv, offer: { ...o, enabled: !no && o.enabled !== false, reason: no || o.reason } });
    }
  }
  return out;
}

/** What Rounds can see: every move as it would stand once he had walked to where it lives. */
export function prisonActionsAuto(c: Ctx): BizView[] {
  const m0 = mvOf(c);
  if (!m0) return [];
  const my = meOf(m0.me.inside!);
  const at = my.at;
  const out: BizView[] = [];
  const hours = m0.w.player.ap ?? 0;
  for (const mv of MOVES) {
    let m = m0;
    if (mv.home) { const h = mv.home(m0); if (h && m0.ps.sec![h] && !shut(m0.ps, h)) { my.at = h; m = mvOf(c)!; } }
    if (mv.where && !mv.where.includes(m.sec)) { my.at = at; continue; }
    for (const o of mv.offers(m)) {
      const no = hours < mv.hours ? 'Not enough hours left today.' : '';
      out.push({ key: mv.key, target: o.target ?? 0, label: o.label, hint: o.hint, enabled: !no && o.enabled !== false, reason: no || o.reason, hard: o.hard, art: o.art ?? mv.art } as BizView);
    }
    my.at = at;
  }
  return out;
}

export function prisonActions(c: Ctx): BizView[] {
  return offersOf(c).map(({ move, offer }) => ({ group: move.group, hours: move.hours, key: move.key, target: offer.target ?? 0, label: offer.label, hint: offer.hint, enabled: offer.enabled !== false, reason: offer.reason ?? '', hard: offer.hard, art: offer.art ?? move.art } as BizView));
}

function pick(c: Ctx, bs: Branch[]): Branch | undefined {
  return c.rng.weighted(bs, (b) => b.w);
}

export function apply(m: Mv, fx: Effect[]) {
  const { w, me, ps } = m;
  const ins = me.inside!;
  const my = meOf(ins);
  const s = ps.sec![m.sec];
  for (const e of fx) {
    switch (e.k) {
      case 'juice': earnJuice(w, me, e.act, e.base); break;
      case 'lose': loseJuice(me, e.juice); break;
      case 'fear': my.fear = Math.max(0, Math.min(100, my.fear + e.d)); break;
      case 'scrut': my.scrut = Math.max(0, Math.min(100, my.scrut + e.d)); break;
      case 'scrutHere': s.scrut = Math.max(0, Math.min(100, s.scrut + e.d)); break;
      case 'inf': { const key = m.mine?.key ?? 'loners'; s.inf[key] = Math.max(0, Math.min(100, (s.inf[key] ?? 0) + e.d)); if (e.d > 0) for (const k of Object.keys(s.inf)) if (k !== key) s.inf[k] = Math.max(0, s.inf[k] - e.d * 0.5); break; }
      case 'cash': me.wealth += e.d; break;
      case 'tension': ps.tension = Math.max(0, Math.min(100, ps.tension + e.d)); break;
      case 'hurt': { const p = e.who === 'me' ? me : m.target; if (p) p.health = Math.max(5, p.health - e.n); break; }
      case 'time': ins.until += e.days * 1; me.prisonUntil = ins.until; break;
      case 'hole': my.hole = w.day + e.days; my.at = 'hole'; break;
      case 'do': e.run(m); break;
    }
  }
}

/** Play one of the player's moves. `auto` is Rounds: it walks to where the move lives first. */
export function play(c: Ctx, key: string, target: number, auto = false): string {
  const { w, rng } = c;
  const mv = moveDef(key);
  let m = mvOf(c, target);
  if (!mv || !m) return 'You are not inside.';
  const my = meOf(m.me.inside!);
  if (auto && mv.home) { const h = mv.home(m); if (h && m.ps.sec![h] && !shut(m.ps, h)) { my.at = h; m = mvOf(c, target)!; } }
  if (mv.group === 'guards') m.guard = m.ps.staff?.find((g) => g.id === target);
  if (mv.where && !mv.where.includes(m.sec)) return 'Not here.';
  if (mv.group !== 'riot' && shut(m.ps, m.sec)) return 'It is shut. The lockdown has it.';
  const o = mv.offers(m).find((x) => (x.target ?? 0) === target);
  if (!o || o.enabled === false) return o?.reason ?? 'Not possible.';
  if ((w.player.ap ?? 0) < mv.hours) return 'Not enough hours left today.';
  w.player.ap = (w.player.ap ?? 0) - mv.hours;
  const p = mv.odds ? mv.odds(m, target) : 1;
  const won = rng.chance(p);
  const b = pick(c, won ? mv.win(m, target) : mv.lose?.(m, target) ?? []);
  if (!b) return 'Nothing came of it.';
  const seen = my.news?.length ?? 0;
  apply(m, b.fx);
  const extra = (my.news ?? []).slice(seen).join(' ');
  chron(w, { kind: 'action', text: b.text, people: [m.me.id], houses: [m.me.houseId], weight: 1, public: false });
  return extra ? `${b.text} ${extra}` : b.text;
}

/** Everyone in the same prison, alive and free to be dealt with. */
export function others(w: World, me: Person): Person[] {
  return inmates(w, me.inside?.prison).filter((x) => x.id !== me.id && isAlive(x));
}

export const secName = (m: Mv, key = m.sec) => { const d = sectionDef(key); return d ? sectionName(d, m.ps.key).toLowerCase().replace(/^the /, 'the ') : key; };
export const year = (w: World) => yearOf(w.day);

/** Walk to another section. Free, but not into a shut one, and not out of the hole. */
export function goTo(c: Ctx, sec: string): string {
  const m = mvOf(c);
  if (!m) return 'You are not inside.';
  const my = meOf(m.me.inside!);
  if (my.hole && my.hole > c.w.day) return 'You are in the hole.';
  if (!m.ps.sec![sec] || sec === 'hole') return 'There is no such place.';
  if (shut(m.ps, sec)) return 'The lockdown has it shut.';
  my.at = sec;
  return '';
}
