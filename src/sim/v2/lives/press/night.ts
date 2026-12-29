// One night. Who he rings, what they say, how they know, and then what he puts on the front page and what he leaves on the floor.
import { addHeat } from '../../../law';
import { nm } from '../../../text';
import { remember } from '../../../world';
import { era, isAlive, lim, me, P, pay, skill, yearOf, type Ctx, type World } from '../../kit';
import { side } from '../../honest/state';
import { pickBy, say } from '../kit';
import { DONE, DRY, HEARD, SAW, STORIES, TOLD, type FactDef, type SaysDef } from './data/stories';
import { fill, front, PRESS } from './press';
import type { FrontV2, NightV2, PressV2, TipV2 } from './types';

const PRIZE = 'prize';
const factOf = (t: TipV2, f: string): FactDef => (f === PRIZE ? { ...STORIES[t.key].prize, ask: 'who told them', n: 3, hits: 'v' } : STORIES[t.key].facts[f]);
const saysOf = (t: TipV2, who: string): readonly SaysDef[] => STORIES[t.key].cast[who]?.says ?? [];
/** Whose eyes it comes from in the end, whoever said it. */
const mouthOf = (t: TipV2, who: string, f: string) => saysOf(t, who).find((x) => x.f === f)?.from ?? who;
const mouths = (n: NightV2, f: string) => new Set(n.said.filter((s) => s.f === f).map((s) => mouthOf(n.tip, s.who, f)).filter((m) => m !== 'mouth'));
/** Two people who didn't get it from each other. */
const solid = (n: NightV2, f: string) => f === PRIZE || mouths(n, f).size >= 2;
const false_ = (t: TipV2, f: string) => f !== PRIZE && !!factOf(t, f).frames || (t.key === 'killing' && f === 'rob');
const learn = (n: NightV2, f: string) => { if (!n.known.includes(f)) n.known.push(f); };

export function openNight(c: Ctx, b: PressV2, t: TipV2) {
  const { w } = c, all = 9 + (PRESS.rung(w) >= 2 ? 1 : 0) + (skill(me(w), 'cunning') >= 14 ? 1 : 0); b.tips = b.tips.filter((x) => x !== t); b.used.push(t.key); if (b.used.length > 12) b.used.shift(); PRESS.mark(w, 'night');
  b.now = { tip: t, left: all, all, said: [], dry: [], known: [], mouth: false };
}
export function press(c: Ctx, b: PressV2, arg: unknown): unknown {
  const { w, rng } = c, n = b.now, x = arg as { do: string; who?: string; f?: string; lead?: string; rest?: string[]; hide?: string[] }; if (!n) return; const t = n.tip, s = STORIES[t.key], tell = (who: string, line: string) => { n.last = { who, t: line }; return { t: line }; };
  if (n.end) { if (x.do === 'home') b.now = undefined; return; } if (x.do === 'home') return;
  const p = x.who ? P(w, t.cast[x.who]) : undefined;
  if (x.do === 'ring' && x.who && p && n.left > 0) {
    const heard = (f: string) => n.said.some((q) => q.who === x.who && q.f === f), all = saysOf(t, x.who), one = x.f ? all.find((q) => q.f === x.f && !heard(q.f)) : all.find((q) => !heard(q.f)); if (!x.f && !one) return; if (x.f && (heard(x.f) || n.dry.includes(`${x.who}:${x.f}`))) return; n.left--;
    if (!one) { n.dry.push(`${x.who}:${x.f}`); return tell(x.who, `"${all.every((q) => heard(q.f)) ? pickBy(DONE, p.id) : pickBy(DRY, p.id + x.f!.length)}"`); }
    const line = `"${fill(w, t, one.t)}"`; n.said.push({ who: x.who, f: one.f, t: line }); learn(n, one.f); return { ...tell(x.who, line), f: one.f, fresh: n.said.filter((q) => q.f === one.f).length === 1 };
  }
  if (x.do === 'how' && x.who && p && x.f && n.left > 0) {
    const q = n.said.find((r) => r.who === x.who && r.f === x.f), d = saysOf(t, x.who).find((r) => r.f === x.f); if (!q || !d || q.how) return; n.left--; const from = d.from === 'mouth' ? s.mouth : d.from ? nm(P(w, t.cast[d.from])!) : undefined;
    const line = d.how ? `"${fill(w, t, d.how)}"` : say(p, pickBy(!from ? SAW : d.from === 'mouth' ? TOLD : HEARD, p.id + x.f.length), { from: from ?? '', From: from ? from.charAt(0).toUpperCase() + from.slice(1) : '' }); q.how = line;
    const two = d.from === 'mouth' && !n.mouth && n.said.filter((r) => r.how && mouthOf(t, r.who, r.f) === 'mouth').length >= 2; if (two) { n.mouth = true; learn(n, PRIZE); } return { ...tell(x.who, line), caught: two || undefined };
  }
  if (x.do === 'friend' && x.f && n.known.includes(x.f) && !n.friend) {
    const f = b.friends.map((id) => P(w, id)).find(isAlive); if (!f) return; n.friend = true; const lie = false_(t, x.f), line = say(f, lie ? `"I've heard that one too," said {name}. "I've heard it from three people, and they all said it the same way. I'd want to know who's been round."` : pickBy(['"Yes," said {name}. "That\'s right. I wish that it wasn\'t."', '{name} thought about it. "That\'s true," {he} said. "I couldn\'t tell you how I know."'], f.id)); return tell('friend', line);
  }
  if (x.do === 'side' && !n.side && s.side && n.left > 0) {
    n.left--; const v = P(w, t.cast.v)!; n.side = 'asked'; if (n.known.some((f) => factOf(t, f).hits === 'v') && rng.chance(0.55)) { n.side = 'offered'; n.money = era(w, 150 + rng.int(0, 12) * 20); }
    return tell('v', `"${s.side}"${n.side === 'offered' ? say(v, ` {He} didn't put the telephone down. "What do they pay you there?" {he} said.`) : ''}`);
  }
  if (x.do === 'sell' && n.side === 'offered') {
    const v = P(w, t.cast.v)!; pay(w, n.money!, 'for not being at your desk'); PRESS.talk(w, -9); remember(w, v.id, b.who, { kind: 'esteem', act: 'v2_l_bought', w: 14 }); b.had.bought = (b.had.bought ?? 0) + 1; PRESS.jot(w, `${s.label}. It didn't go in.`);
    b.now = undefined; return { t: '' , sold: true };
  }
  if (x.do === 'hold' && !n.held) { n.held = true; n.left += 5; const gone = rng.chance(lim(0.46 - skill(me(w), 'cunning') * 0.012, 0.18, 0.5)); if (gone) b.had.scooped = t.n; return tell('desk', `They ran something about a dog show. You\'ve got until one o\'clock tomorrow, and so has ${b.rival}.`); }
  if (x.do === 'print' && x.lead && n.known.includes(x.lead)) return print(c, b, n, [x.lead, ...(x.rest ?? []).filter((f) => f !== x.lead && n.known.includes(f))].slice(0, 6), x.hide ?? []);
}
function print(c: Ctx, b: PressV2, n: NightV2, fs: string[], hide: string[]) {
  const { w, rng } = c, t = n.tip, s = STORIES[t.key], marks: { good: boolean; t: string }[] = [], v = P(w, t.cast.v)!, scooped = n.held && b.had.scooped === t.n; let score = 0, lies = 0, wrong: string | undefined; const lead = factOf(t, fs[0]); let hit = 0, thin = false;
  for (const [i, f] of fs.entries()) {
    const d = factOf(t, f), weight = i ? 1 : 2, ok = solid(n, f);
    if (false_(t, f)) { lies++; score -= 1; const q = d.frames ? P(w, t.cast[d.frames]) : undefined; if (q && isAlive(q)) { remember(w, q.id, b.who, { kind: 'humiliation', act: 'v2_l_framed', w: i ? 16 : 26 }); b.had.framed = q.id; } wrong = d.head; PRESS.talk(w, -(4 + d.n * weight)); marks.push({ good: false, t: `"${fill(w, t, d.head)}" wasn't true. It had come from ${s.mouth}` }); continue; }
    const cover = !!d.hurts && hide.includes(f); score += d.n * weight * (ok ? 1 : 0.62) * (cover ? 0.6 : 1); if (d.hits) { hit += d.n * weight; if (!ok) thin = true; }
    if (d.hurts) { const q = P(w, t.cast[d.hurts])!, near = [q.spouse, ...q.children].map((id) => P(w, id)).find(isAlive), kin = isAlive(q) ? q : near; const found = !cover || rng.chance(0.35); if (kin && found) { remember(w, kin.id, b.who, { kind: 'humiliation', act: 'v2_l_printed', w: cover ? 12 : 22 }); side(w, 'street', -5); marks.push({ good: false, t: cover ? `You left out the name. They worked out that it was ${nm(q)} by lunch` : `It was true about ${nm(q)}, and now everybody knows it` }); } else if (cover) marks.push({ good: true, t: 'You left out the name, and nobody has guessed' }); }
  }
  const good = fs.filter((f) => !false_(t, f)), firm = good.filter((f) => solid(n, f)).length; if (firm) marks.unshift({ good: true, t: firm === 1 ? 'One thing in it had two people behind it who\'d never met' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][firm]} things in it had two people behind them who'd never met` }); if (fs.includes(PRIZE)) marks.push({ good: true, t: 'You found out who\'d been going round, and you printed that as well' });
  // whoever he was kind to
  for (const [f, d] of Object.entries(s.facts)) if (d.hurts && n.known.includes(f) && !fs.includes(f)) { const q = P(w, t.cast[d.hurts]); if (isAlive(q)) { remember(w, q.id, b.who, { kind: 'debt', act: 'v2_l_left_out', w: 16 }); if (!b.friends.includes(q.id)) b.friends.push(q.id); if (b.friends.length > 8) b.friends.shift(); marks.push({ good: true, t: `You didn't put in what you knew about ${nm(q)}. ${say(q, '{He}')} knows that you knew` }); } }
  if (scooped) { score *= 0.42; marks.push({ good: false, t: `${b.rival} had it this morning, under a bigger picture` }); }
  if (thin && isAlive(v) && rng.chance(n.side ? 0.07 : 0.34)) { const cost = era(w, 45); pay(w, -Math.min(me(w).wealth * 0.4, cost), 'a lawyer\'s letter'); score *= 0.8; marks.push({ good: false, t: n.side ? 'There was only one person behind some of it, and a lawyer has noticed' : `There was only one person behind some of it, and you never rang ${v.last} to ask. There's been a letter from a lawyer` }); }
  score = Math.max(0, score); if (hit && isAlive(v)) { addHeat(v, Math.min(30, hit * 2.1 * (lies ? 0.4 : 1))); remember(w, v.id, b.who, { kind: 'humiliation', act: 'v2_l_named', w: Math.min(20, 5 + hit) }); b.foes = b.foes.filter((f) => f.id !== v.id); b.foes.push({ id: v.id, d: w.day, head: fill(w, t, lead.head) }); if (b.foes.length > 12) b.foes.shift(); }
  if (!lies) { PRESS.talk(w, score * 1.15); b.right++; side(w, 'street', Math.min(5, score * 0.3)); } else b.wrong++; const sold = Math.round((b.sold * (1 + Math.max(0, score) / 55)) / 100) * 100; b.sold += Math.round(score * 45 - lies * 300); pay(w, era(w, 6) + era(w, score * 1.4), `${b.paper}, the front page`);
  const page: FrontV2 = { n: t.n, d: w.day, head: fill(w, t, lead.head), under: fs.slice(1, 4).map((f) => fill(w, t, factOf(t, f).head)), lines: fs.map((f) => { const d = factOf(t, f); return hide.includes(f) && d.hurts ? fill(w, t, d.line, { [d.hurts]: 'somebody who didn\'t want to be named' }) : fill(w, t, d.line); }).map((l) => l.charAt(0).toUpperCase() + l.slice(1)), hood: t.hood, good: !lies && score >= 10, sold, ...(wrong ? { wrong: fill(w, t, wrong) } : {}) };
  b.pages.push(page); if (b.pages.length > 24) b.pages.shift(); PRESS.jot(w, `"${page.head}."${lies ? ' Part of it wasn\'t true.' : ''}`); const ed = P(w, b.editor);
  n.end = { page, marks, t: lies ? `${ed ? nm(ed) : 'The editor'} had it folded on the desk with the wrong part on top. "Who told you?" ${ed?.sex === 'f' ? 'she' : 'he'} said. You said who. "And who told them?"` : score >= 14 ? `They ran out by nine, and printed it again. You heard somebody read it out loud on the tram, all of it, to a stranger.\n\n${fill(w, t, s.after)}` : score >= 8 ? `People read it. You saw a man read it twice, and then fold it up and put it inside his coat, when he could have left it on the seat.${page.good ? `\n\n${fill(w, t, s.after)}` : ''}` : 'It went in. It was all true, and there wasn\'t much of it. By ten there were chips in it.' }; n.end.t += `\n\n${b.paper} sold ${sold.toLocaleString('en-US')}.`;
  return { ok: !lies };
}
/** Somebody else finished it for him. */
export function alone(c: Ctx, b: PressV2) {
  const n = b.now; if (!n) return; if (!n.end) { for (const who of Object.keys(STORIES[n.tip.key].cast)) for (let i = 0; i < 2 && n.left > 0; i++) press(c, b, { do: 'ring', who }); const wise = c.rng.chance(0.8), two = n.known.filter((f) => !(wise && false_(n.tip, f)) && new Set(n.said.filter((s) => s.f === f).map((s) => s.who)).size >= 2 && !factOf(n.tip, f).hurts).sort((a, z) => factOf(n.tip, z).n - factOf(n.tip, a).n); const lead = two[0] ?? n.known.find((f) => !false_(n.tip, f)) ?? n.known[0]; if (lead) press(c, b, { do: 'print', lead, rest: two.slice(1) }); } b.now = undefined;
}
export function nightView(w: World, b: PressV2) {
  const n = b.now!, t = n.tip, s = STORIES[t.key], v = P(w, t.cast.v), clock = 21 * 60 + ((n.all + (n.held ? 5 : 0) - n.left) / (n.all + (n.held ? 5 : 0))) * 235, h = Math.floor(clock / 60) % 24, friend = b.friends.map((id) => P(w, id)).find(isAlive);
  return {
    kind: 'night' as const, paper: b.paper, rival: b.rival, year: yearOf(w.day), day: w.day, label: s.label, wire: fill(w, t, s.wire), left: n.left, all: n.all, clock: `${h % 12 || 12}.${String(Math.floor((clock % 60) / 5) * 5).padStart(2, '0')}`, last: n.last, held: !!n.held, caught: n.mouth, inRoom: [...Object.entries(t.cast).filter(([k]) => s.cast[k].says).map(([, id]) => id), b.editor, ...(friend ? [friend.id] : [])],
    cast: Object.entries(s.cast).filter(([, r]) => r.says).map(([k, r]) => ({ k, id: t.cast[k], label: r.label, heard: n.said.filter((q) => q.who === k).map((q) => ({ f: q.f, t: q.t, how: q.how })), done: saysOf(t, k).length === n.said.filter((q) => q.who === k).length, dry: n.dry.filter((d) => d.startsWith(`${k}:`)).map((d) => d.split(':')[1]) })),
    facts: n.known.map((f) => { const d = factOf(t, f); return { f, head: fill(w, t, d.head), ask: d.ask, line: fill(w, t, d.line), by: n.said.filter((q) => q.f === f).map((q) => q.who), names: !!d.hurts && d.line.includes('{'), private: !!d.hurts }; }),
    friend: friend && !n.friend ? { id: friend.id } : undefined, side: !s.side || !v ? undefined : { id: v.id, label: s.cast.v.label, state: n.side, money: n.money }, end: n.end && { ...n.end, page: front(n.end.page) },
  };
}
