// The builder. There are six houses in a street, and somebody lives in each of them. He can't let it be known what he's doing, because then
// every one of them would want what the last one got, and he can't find out why they won't go without sitting in their kitchens. Then
// something goes up there, and it stands for a hundred years with whatever he left out of it.
import { nm } from '../../../text';
import { die } from '../../../life';
import { remember } from '../../../world';
import { somebody } from '../../../somebody';
import { acts, cap, era, free, isAlive, lim, me, offers, P, pay, raise, skill, yearOf, $, type Ctx, type Person, type World, type Z } from '../../kit';
import { director } from '../../../director';
import type { Offer } from '../../../directors/caller';
import { anyOf, Life, living, pickBy, say } from '../kit';
import { CORNERS, HOW, KINDS, RISK } from './data/kinds';
import { PROMISES, REASONS, STREETS } from './data/reasons';
import type { BuildV2, CornerV2, PlotV2, SiteV2, StandsV2 } from './types';

/** Good years and bad ones, for anybody with a roof to let. */
const times = (w: World) => { const y = yearOf(w.day); return y >= 1930 && y <= 1935 ? 0.6 : y >= 1946 && y <= 1964 ? 1.12 : y >= 1974 && y <= 1980 ? 0.82 : y >= 2008 && y <= 2011 ? 0.75 : 1; };
export const worthOf = (w: World, s: StandsV2) => era(w, KINDS[s.kind].cost) * (0.45 + s.state / 180) * times(w);
export const rentOf = (w: World, s: StandsV2) => (s.gone ? 0 : era(w, KINDS[s.kind].rent) * s.rent * (0.4 + s.state / 165) * times(w));
export const canOwe = (w: World, b: BuildV2) => Math.round((era(w, 1500) + b.stands.filter((s) => !s.gone).reduce((a, s) => a + worthOf(w, s) * 0.55, 0) + era(w, b.name * 16)) / 10) * 10;
export const left = (s: SiteV2) => s.plots.filter((p) => !p.sold);
export const cornersOf = Object.keys(CORNERS);
export const costOf = (w: World, s: SiteV2, kind = s.kind!) => era(w, KINDS[kind].cost) * (1 - left(s).length * 0.05);

class Firm extends Life<'build'> {
  readonly key = 'build'; readonly label = 'The Yard Office'; readonly path = 'build'; readonly role = 'builder';
  readonly day = 'You\'ve got a hut, a map and somebody else\'s street. It\'s all on the page called The Yard Office.';
  readonly rungs = [
    { at: 0, label: 'A hut and a map', line: 'It\'s a wooden hut, with a stove. You put it up yourself, and it leans.' }, { at: 22, label: 'A name on the hoarding', line: 'People stop and read it while they wait for the tram.' },
    { at: 46, label: 'The one who built that', line: 'People give directions by you. "Turn left at the tall one," they say.' }, { at: 70, label: 'Half the skyline', line: 'You can see something of yours from any roof in New Harrow, and you know what\'s in the walls of every one.' },
  ] as const;
  readonly starts = { age: 28, wealth: 620, skills: { acumen: 10, presence: 10, nerve: 9 } };
  fresh(w: World): BuildV2 { return { since: w.day, who: w.player.charId, name: 6, had: {}, log: [], firm: `${me(w).last} & Company`, n: 0, stands: [], owes: 0, came: {} }; }
  open(c: Ctx, b: BuildV2) { newSite(c, b, me(c.w).hood); }
  busy(_b: BuildV2) { return false; } press() { return undefined; } now() { return null; } alone() { /* nothing here waits */ }
  income(w: World, b: BuildV2) { return Math.max(era(w, 30), this.net(w, b)); }
  net(w: World, b: BuildV2) { return b.stands.reduce((a, s) => a + rentOf(w, s), 0) - b.owes * 0.0075 + (b.site?.stage === 'building' ? 0 : era(w, 26)); }
  people(b: BuildV2) { return [b.who, ...(b.site ? [b.site.foreman, ...b.site.plots.map((p) => p.id)] : []), ...b.stands.slice(-6).flatMap((s) => s.moved)]; }

  month(c: Ctx, b: BuildV2) {
    const { w, rng } = c, p = me(w), n = this.net(w, b); pay(w, n, n < 0 ? 'the bank, for the yard' : 'rents'); if (p.wealth < 0) { b.owes += -p.wealth; p.wealth = 0; }
    if (b.owes > canOwe(w, b) * 1.25 && this.since(w, 'called') > 300) { this.mark(w, 'called'); raise(c, 'v2_l_called', {}); return; }
    for (const s of b.stands) if (!s.gone) s.state = lim(s.state - 0.1 - s.corners.filter((x) => x.how === 'cheap' && !s.mended.includes(x.key)).length * 0.05);
    const s = b.site; if (s) { const d = P(w, s.foreman); if (!free(w, d)) s.foreman = (somebody(c, { roles: ['laborer', 'dockworker', 'mechanic', 'carpenter', 'teamster'], age: [28, 62] }, { not: s.plots.map((x) => x.id) }) ?? somebody(c, { age: [28, 62] }))?.id ?? s.foreman; if (s.stage === 'buying') gossip(c, s); else if (building(c, b, s)) return; }
    if (w.player.auto) { if (!s && rng.chance(0.08) && b.owes < canOwe(w, b) * 0.4) { newSite(c, b, rng.int(0, w.hoods.length - 1)); } if (b.site?.stage === 'buying' && rng.chance(0.3)) { const q = left(b.site)[0]; if (q && left(b.site).length > 1) sold(c, b, q, q.worth * 1.2, 'fair'); else startOn(c, b, 'flats'); } return; }
    if (b.tip && !b.tip.told && b.tip.at < w.day) { b.tip.told = true; const h = w.hoods[b.tip.hood]; if (b.tip.up) h.wealth = Math.min(5, h.wealth + 1); this.jot(w, b.tip.up ? `The new line has opened in ${h.name}. There were flags.` : `They've put the new line somewhere else. ${h.name} has still got the old one.`); }
    const due = b.stands.flatMap((x) => (x.gone ? [] : x.coming.filter((q) => q.at <= w.day).map((q) => ({ x, q }))))[0]; if (due && !director.full(w)) { due.x.coming = due.x.coming.filter((q) => q !== due.q); raise(c, 'v2_l_crack', { n: due.x.n, key: due.q.key }); }
  }
  protected readonly gap = 100;
  protected calls(c: Ctx, b: BuildV2): Offer[] {
    const { w, rng } = c, out: Offer[] = [], up = b.stands.filter((x) => !x.gone);
    if ((!b.tip || b.tip.told) && this.since(w, 'tram') > 2600 && b.name > 12 && rng.chance(0.066)) { const who = somebody(c, { roles: ['clerk', 'official', 'politician'], age: [24, 70] }); if (who) out.push(...anyOf(w.hoods.filter((q) => q.wealth <= 3), (h) => ({ kind: 'v2_l_tram', with: { who: who.id, hood: h.id }, taken: () => this.mark(w, 'tram') }))); }
    if (rng.chance(0.11)) out.push(...anyOf(b.stands.slice(-5).flatMap((x) => x.moved.map((id) => ({ x, id }))).filter((q) => living(w, q.id) && !b.had[`moved:${q.id}`] && w.day - q.x.d > 500), ({ x, id }) => ({ kind: 'v2_l_moved', with: { who: id, n: x.n }, taken: () => { b.had[`moved:${id}`] = 1; } })));
    if (this.since(w, 'full') > 1500 && rng.chance(0.055)) out.push(...anyOf(up, (x) => ({ kind: 'v2_l_widow', with: { n: x.n }, taken: () => this.mark(w, 'full') })));
    return out;
  }

  page(z: Z, b: BuildV2) {
    const { w } = z, s = b.site, y = yearOf(w.day);
    return {
      inRoom: s ? [s.foreman, ...s.plots.map((p) => p.id)] : [], firm: b.firm, owes: Math.round(b.owes), can: canOwe(w, b), net: Math.round(this.net(w, b)), rents: Math.round(b.stands.reduce((a, x) => a + rentOf(w, x), 0)), interest: Math.round(b.owes * 0.0075), purse: Math.round(me(w).wealth), tip: b.tip && !b.tip.told ? { hood: w.hoods[b.tip.hood].name, y: yearOf(b.tip.at) } : undefined,
      site: s && { street: s.street, hood: w.hoods[s.hood].name, stage: s.stage, kind: s.kind && KINDS[s.kind].label, storeys: s.kind ? KINDS[s.kind].storeys : 0, months: s.months, need: s.need, spent: Math.round(s.spent), foreman: { id: s.foreman }, stopped: !!s.stopped && s.stopped > w.day, corners: s.corners.map((x) => ({ label: CORNERS[x.key].label, how: x.how, t: CORNERS[x.key][x.how].replace('{foreman}', P(w, s.foreman)?.first ?? 'the foreman') })),
        ask: s.ask ? { key: s.ask, label: CORNERS[s.ask].label, says: say(P(w, s.foreman)!, CORNERS[s.ask].says, { foreman: nm(P(w, s.foreman)!) }), acts: offersOf(z, ['bd.corner']) } : undefined,
        plots: s.plots.map((p, i) => { const q = P(w, p.id)!; return { i, id: p.id, no: p.no, sold: p.sold && { price: Math.round(p.sold.price), how: p.sold.how }, worth: p.worth, heard: p.heard < 18 ? 0 : p.heard < 45 ? 1 : p.heard < 75 ? 2 : 3, knows: p.knows, why: p.knows >= 2 ? say(q, REASONS[p.reason].told) : p.knows === 1 ? say(q, p.said ?? '') : undefined, talks: p.talks.map((t) => s.plots[t].no), sore: p.sore > 1, round: s.round?.includes(i), acts: p.sold || s.stage !== 'buying' ? [] : offersOf(z, ['bd.sit', 'bd.offer', 'bd.promise', 'bd.send'], i) }; }) },
      siteActs: offersOf(z, ['bd.build', 'bd.away', 'bd.look']), stands: [...b.stands].reverse().map((x) => ({ k: x.n, name: x.name, street: x.street, hood: w.hoods[x.hood].name, year: x.year, kind: KINDS[x.kind].label, storeys: KINDS[x.kind].storeys, rent: Math.round(rentOf(w, x)), state: Math.round(x.state), round: x.round, gone: x.gone, saved: x.corners.filter((q) => q.how === 'cheap' && !x.mended.includes(q.key)).map((q) => CORNERS[q.key].label), proper: x.proper, acts: x.gone ? [] : offersOf(z, ['bd.mend', 'bd.sell'], x.n) })),
      bankActs: offersOf(z, ['bd.borrow', 'bd.repay']), y,
    };
  }
}
export const FIRM = new Firm();
const offersOf = (z: Z, k: string[], t = 0) => offers(z, t, ...k);

// ---------------------------------------------------------------- the street

export function newSite(c: Ctx, b: BuildV2, hood: number, street?: string): SiteV2 | undefined {
  const { w, rng } = c, taken = new Set([b.who]), plots: PlotV2[] = [], name = street ?? rng.pick(STREETS.filter((s) => !b.stands.some((x) => x.street === s))), first = rng.int(1, 6) * 2 + 1;
  const reasons = rng.shuffle(Object.keys(REASONS).filter((k) => k !== 'price' && k !== 'spite')).slice(0, 3), all = rng.shuffle(['price', 'price', ...reasons, rng.chance(0.6) ? 'spite' : 'price']);
  for (let i = 0; i < 6; i++) { const p = somebody(c, { age: [30, 88], roles: undefined, also: (q) => q.hood === hood }, { not: taken, hood }) ?? somebody(c, { age: [30, 88] }, { not: taken }); if (!p) return; taken.add(p.id); p.hood = hood; plots.push({ id: p.id, no: first + i * 2, worth: Math.round((era(w, 52 + rng.int(0, 34)) * (0.7 + w.hoods[hood].wealth * 0.14)) / 5) * 5, reason: all[i], knows: 0, heard: 0, talks: [], sore: 0, tried: [] }); }
  // everybody talks to next door, except for the ones who don't, and somebody always knows somebody at the other end
  for (let i = 0; i < 6; i++) { if (i < 5 && plots[i].reason !== 'spite' && plots[i + 1].reason !== 'spite') { plots[i].talks.push(i + 1); plots[i + 1].talks.push(i); } } for (let k = 0; k < 2; k++) { const a = rng.int(0, 5), q = rng.int(0, 5); if (Math.abs(a - q) > 1 && !plots[a].talks.includes(q)) { plots[a].talks.push(q); plots[q].talks.push(a); } }
  const foreman = somebody(c, { roles: ['laborer', 'dockworker', 'mechanic', 'carpenter', 'teamster', 'bricklayer'], age: [28, 60] }, { not: taken }) ?? somebody(c, { age: [28, 60] }, { not: taken }); if (!foreman) return;
  b.site = { n: ++b.n, hood, street: name, since: w.day, plots, stage: 'buying', months: 0, need: 0, corners: [], spent: 0, foreman: foreman.id }; b.look = undefined; return b.site;
}
export const priceOf = (p: PlotV2) => Math.round((p.worth * (1 + (p.heard / 100) * 0.9 + p.sore * 0.12)) / 5) * 5;
/** The least that'd do it, if it were only a matter of money. */
export const hardPrice = (p: PlotV2) => priceOf(p) * REASONS[p.reason].dear;
export function hears(s: SiteV2, i: number, n: number) { const p = s.plots[i]; if (p && !p.sold) p.heard = lim(p.heard + n); }
function gossip(c: Ctx, s: SiteV2) { const was = s.plots.map((p) => (p.sold ? 60 : p.heard)); s.plots.forEach((p, i) => { if (!p.sold) p.heard = lim(p.heard + p.talks.reduce((a, t) => a + Math.max(0, was[t] - was[i]) * 0.13, 0) + (c.rng.chance(0.15) ? 3 : 0)); }); }
/** Out of his own pocket first, and then out of the bank's. */
export function spend(w: World, b: BuildV2, n: number, t: string) { const p = me(w), own = Math.min(p.wealth, n); if (own > 0) pay(w, -own, t); b.owes += n - own; if (b.site) b.site.spent += n; }
export const canSpend = (w: World, b: BuildV2, n: number) => me(w).wealth + Math.max(0, canOwe(w, b) - b.owes) >= n;
export function sold(c: Ctx, b: BuildV2, p: PlotV2, price: number, how: string) {
  const { w } = c, s = b.site!, q = P(w, p.id); spend(w, b, price, `number ${p.no}, ${s.street}`); p.sold = { d: w.day, price, how }; if (q) q.wealth += price;
  for (const t of p.talks) hears(s, t, how === 'quiet' ? 12 : 24); if (q) FIRM.jot(w, `${nm(q)} has sold you number ${p.no}, for ${$(price)}.`); FIRM.talk(w, how === 'kept' ? 3 : 0.8);
}
/** Why he says no, by what they've got against it. */
const NO = ['{He} thanked you for coming, and stood up, so that you had to.', '"It isn\'t for sale," {he} said. {He} looked round the room, as if it might have heard.', '{He} laughed. It wasn\'t unkind. "No," {he} said, and went on stirring.'];
export function offerFor(c: Ctx, b: BuildV2, i: number, mult: number, by?: Person): string {
  const { w, rng } = c, s = b.site!, p = s.plots[i], q = P(w, p.id)!, n = Math.round((p.worth * mult) / 5) * 5, need = by ? hardPrice(p) * 0.94 : hardPrice(p); if (!canSpend(w, b, n)) return `You haven't got ${$(n)}, and nor has the bank.`;
  if (!by) { p.last = w.day; for (const t of [i - 1, i + 1]) hears(s, t, 10); } hears(s, i, by ? 6 : 14);
  if (n >= need - 1) { sold(c, b, p, n, by ? 'quiet' : 'fair'); return by ? `${nm(by)} bought it, in ${say(by, '{his}')} own name, for a sister who doesn't exist. ${nm(q)} asked what the sister was like, and ${say(by, '{he}')} had to make up quite a lot of her.` : say(q, pickBy(['{He} signed it on the kitchen table, and then {he} washed the cup that you\'d had.', '"Well," {he} said. "That\'s that, then." {He} looked at the ceiling for a while, as if it was somebody else\'s.', '{He} wanted it in cash, and {he} wanted you to count it, and {he} wanted next door not to know.'], p.id)); }
  if (mult < 0.95) p.sore++; const near = n / need; return `${say(q, pickBy(NO, p.id + rng.int(0, 2)))} ${near > 0.85 ? 'But there was a moment, before that, when you saw the answer go the other way.' : near > 0.6 ? 'You\'d get there with money, in the end. It would be a lot of money.' : 'You don\'t think that it\'s about the money.'}`;
}
export function promise(c: Ctx, b: BuildV2, i: number, k: string): string {
  const { w } = c, s = b.site!, p = s.plots[i], q = P(w, p.id)!, r = REASONS[p.reason], cost = priceOf(p) * (1 + PROMISES[k].cost); if (!canSpend(w, b, cost)) return `It'd come to ${$(cost)}. You haven't got it, and nor has the bank.`; p.tried.push(k); hears(s, i, 10); for (const t of [i - 1, i + 1]) hears(s, t, 8); p.last = w.day;
  const near = [s.plots[i - 1], s.plots[i + 1]].filter(Boolean); if (k === 'last' && !near.some((x) => x.sold)) { p.sore += 2; return say(q, '{He} went to the window and looked. There was washing out, next door. "Get out of my house," {he} said.'); }
  if (r.needs === k) { sold(c, b, p, cost, 'kept'); remember(w, q.id, b.who, { kind: 'debt', act: 'v2_l_kept_word', w: 16 }); return say(q, r.yes); }
  p.sore++; return say(q, pickBy(['{He} looked at you as if you\'d come to the wrong house.', '"What would I want with that?" {he} said. {He} wasn\'t offended. You\'d only shown {him} that you hadn\'t been listening.', '"That\'s kind," {he} said, "but it isn\'t that." {He} nearly told you what it was.'], p.id + p.tried.length));
}
export function kitchen(c: Ctx, b: BuildV2, i: number): string {
  const { w } = c, s = b.site!, p = s.plots[i], q = P(w, p.id)!, r = REASONS[p.reason]; p.knows = Math.min(2, p.knows + (skill(me(w), 'presence') >= 15 ? 2 : 1)); p.last = w.day; hears(s, i, 8); for (const t of [i - 1, i + 1]) hears(s, t, 6); if (p.sore > 0) p.sore--; b.came[p.id] = (b.came[p.id] ?? 0) + 1;
  p.said = pickBy(r.hint, p.id); return p.knows >= 2 ? `You had to eat something first. ${say(q, r.told)}` : `${say(q, pickBy(['{He} gave you coffee in the good cup.', '{He} wiped a chair for you that didn\'t need it.', 'It was very warm in there, and there was something in the oven.'], p.id))} You talked about nothing. ${say(q, p.said)}`;
}
export function startOn(c: Ctx, b: BuildV2, kind: string) { const s = b.site!, k = KINDS[kind], missing = s.plots.map((p, i) => (p.sold ? -1 : i)).filter((i) => i >= 0); s.stage = 'building'; s.kind = kind; s.months = 0; s.need = k.months; if (missing.length) s.round = missing; s.ask = cornersOf[0]; }

// ---------------------------------------------------------------- the building

export function choose(c: Ctx, b: BuildV2, how: CornerV2['how']): string {
  const { w } = c, s = b.site!, key = s.ask!, x = CORNERS[key], n = costOf(w, s) * (0.16 + x.part * HOW[how]); s.corners.push({ key, how }); s.ask = undefined; spend(w, b, n, `${s.street}: ${x.label.toLowerCase()}`); const f = P(w, s.foreman)!;
  return how === 'proper' ? `${nm(f)} looked at you to see if you meant it. "Right," ${say(f, '{he}')} said, and took ${say(f, '{his}')} pencil from behind ${say(f, '{his}')} ear, and crossed something out. It was ${$(n)}.` : how === 'usual' ? `"That's what everybody does," ${say(f, '{he}')} said. It was ${$(n)}.` : `"You're the one who signs it," ${say(f, '{he}')} said. It was only ${$(n)}, and by the evening it was covered over, and nobody could have told.`;
}
function building(c: Ctx, b: BuildV2, s: SiteV2): boolean {
  const { w, rng } = c; if (s.stopped && s.stopped > w.day) return false; if (s.ask) { if (w.player.auto) choose(c, b, rng.chance(0.7) ? 'usual' : 'proper'); else return false; } s.months++;
  const risk = { cheap: 0.13, usual: 0.022, proper: 0.002 }[s.corners.find((x) => x.key === 'men')?.how ?? 'usual'] * (s.fell === undefined ? 1 : 0.1);
  if (rng.chance(risk)) { const p = somebody(c, { sex: 'm', age: [18, 58], roles: ['laborer', 'dockworker', 'carpenter', 'mechanic', 'teamster', 'student'] }, { not: [...s.plots.map((q) => q.id), s.foreman] }); if (p) { s.fell = p.id; die(c, p, 'accident'); FIRM.talk(w, -8); if (!w.player.auto) { raise(c, 'v2_l_fell', { dead: p.id }); return true; } } }
  const nextAt = Math.floor((s.need * s.corners.length) / cornersOf.length); if (s.corners.length < cornersOf.length && s.months >= nextAt) { s.ask = cornersOf[s.corners.length]; return false; }
  if (s.months >= s.need && s.corners.length >= cornersOf.length) { if (w.player.auto) ribbon(c, b, KINDS[s.kind!].names[0]); else raise(c, 'v2_l_ribbon', {}); return true; } return false;
}
export function ribbon(c: Ctx, b: BuildV2, name: string): StandsV2 {
  const { w, rng } = c, s = b.site!, bad = s.corners.filter((x) => CORNERS[x.key].coming && rng.chance(RISK[x.how])), proper = s.corners.every((x) => x.how === 'proper'), hood = w.hoods[s.hood];
  const t: StandsV2 = { n: s.n, name: fillName(w, s, name), hood: s.hood, street: s.street, kind: s.kind!, year: yearOf(w.day), d: w.day, rent: (0.8 + hood.wealth * 0.07) * (1 - (s.round?.length ?? 0) * 0.08) * (proper ? 1.12 : 1), corners: s.corners, round: s.round?.length ?? 0, state: 100, coming: bad.map((x) => ({ key: x.key, at: w.day + Math.round(365 * (1.5 + rng.next() * (x.how === 'cheap' ? 8 : 18))) })), mended: [], moved: s.plots.filter((p) => p.sold && p.sold.how !== 'kept').map((p) => p.id), proper };
  b.stands.push(t); b.site = undefined; FIRM.talk(w, 9 + KINDS[t.kind].storeys * 0.5 + (proper ? 5 : 0)); FIRM.mark(w, 'ribbon'); FIRM.jot(w, `${cap(t.name)} opened.`); if (b.stands.filter((x) => x.hood === s.hood && !x.gone).length % 2 === 0) hood.wealth = Math.min(5, hood.wealth + 1); return t;
}
export const fillName = (w: World, s: SiteV2, n: string) => n.replace('{last}', me(w).last).replace('{street}', s.street);

// ---------------------------------------------------------------- what can be pressed

const it = (z: Z) => FIRM.of(z.w)!, plot = (z: Z, i: number) => { const s = FIRM.holds(z.w) ? it(z).site : undefined, p = s?.stage === 'buying' ? s.plots[i] : undefined; return p && !p.sold ? p : undefined; };
const can = (z: Z) => (!FIRM.holds(z.w) ? '' : undefined), atHome = (z: Z, i: number) => { const p = plot(z, i); return !p ? '' : !isAlive(P(z.w, p.id)) ? undefined : p.last !== undefined && z.w.day - p.last < 5 ? 'You were there this week. Give them a few days.' : undefined; };
const MULT = { low: 0.85, fair: 1, more: 1.25, half: 1.5, twice: 2, mad: 3 } as const, MULT_LABEL: Record<keyof typeof MULT, string> = { low: 'Less than it\'s worth', fair: 'What it\'s worth', more: 'A quarter more', half: 'Half as much again', twice: 'Twice what it\'s worth', mad: 'Three times what it\'s worth' };
const names = (z: Z, i: number) => { const p = plot(z, i)!; return (Object.keys(MULT) as (keyof typeof MULT)[]).map((k) => ({ key: k, label: `${MULT_LABEL[k]}: ${$(Math.round((p.worth * MULT[k]) / 5) * 5)}`, hint: canSpend(z.w, it(z), p.worth * MULT[k]) ? undefined : 'You haven\'t got it, and nor has the bank.' })); };
acts('bd', {
  sit: { label: 'Sit in their kitchen', hint: 'You don\'t say what you\'ve come for. They\'ll tell you something.', hours: 2, tip: 'The first time, you\'ll see something. The second time, they\'ll tell you why they stay. The houses on either side will see you going in.', can: (z, i) => atHome(z, i) ?? (plot(z, i)!.knows >= 2 ? 'You know why.' : undefined), run: (z, i) => kitchen(z.c, it(z), i) },
  offer: { label: 'Make them an offer', hint: 'In money, to their face.', hours: 1, tip: 'Next door will know by the evening. The more somebody has heard about what you\'re doing, the more they\'ll want.', can: (z, i) => atHome(z, i), subs: names, run: (z, i, a) => offerFor(z.c, it(z), i, MULT[a as keyof typeof MULT]) },
  promise: { label: 'Promise them something', hint: 'If you know what it is that keeps them there.', hours: 1, tip: 'The right promise gets you the house for about what it\'s worth, and they\'ll speak well of you. The wrong one tells them that you weren\'t listening.', can: (z, i) => atHome(z, i), subs: (z, i) => Object.entries(PROMISES).filter(([k]) => !plot(z, i)!.tried.includes(k)).map(([key, p]) => ({ key, label: p.label, hint: p.hint })), run: (z, i, a) => promise(z.c, it(z), i, a) },
  send: { label: 'Send somebody else to buy it', hint: 'In their own name, for a sister.', price: (z) => era(z.w, 9), hours: 1, tip: 'Nobody next door sees you, and the street hears less. Whoever you send can only offer money. They can\'t find anything out.', can: (z, i) => atHome(z, i), subs: names, run: (z, i, a) => { const by = somebody(z.c, { age: [24, 66] }, { not: it(z).site!.plots.map((p) => p.id) }); return by ? offerFor(z.c, it(z), i, MULT[a as keyof typeof MULT], by) : 'There wasn\'t anybody that you could ask.'; } },
  build: { label: 'Begin building', hint: (z) => { const n = left(it(z).site!).length; return n ? `There ${n === 1 ? 'is one house' : `are ${n} houses`} that you haven't got. You'd have to build round ${n === 1 ? 'it' : 'them'}.` : 'The whole street is yours.'; }, hours: 2, tip: 'You need at least four of the six. Every one that you leave standing in the middle takes something off the rent, for as long as it stands, and people will come to look at it.', can: (z) => { const s = can(z) ?? it(z).site; return typeof s === 'string' ? s : !s || s.stage !== 'buying' ? '' : left(s).length > 2 ? `You've got ${6 - left(s).length} of the six. You'd need four.` : undefined; }, subs: (z) => { const y = yearOf(z.w.day), s = it(z).site!; return Object.entries(KINDS).filter(([, k]) => k.years[0] <= y && k.years[1] >= y).map(([key, k]) => ({ key, label: `${k.label}: about ${$(costOf(z.w, s, key) * 1.1)}`, hint: `${k.line} It would bring in about ${$(era(z.w, k.rent))} a month.` })); }, run: (z, _t, a) => { startOn(z.c, it(z), a); return 'They pulled down the first one on the Monday. You could see all the wallpapers at once, one on top of the other, and somebody\'s pencil marks, going up a door, with dates.'; } },
  corner: { label: 'Tell the foreman', hint: 'He\'s waiting, with his hat on the back of his head.', tip: 'What you save goes in your pocket. It also stays in the wall. Nothing may ever come of it. Something usually does.', can: (z) => can(z) ?? (it(z).site?.ask ? undefined : ''), subs: (z) => { const b = it(z), s = b.site!, x = CORNERS[s.ask!]; return (['proper', 'usual', 'cheap'] as const).map((h) => ({ key: h, label: `${x[h].replace('{foreman}', P(z.w, s.foreman)!.first)}: ${$(costOf(z.w, s) * (0.16 + x.part * HOW[h]))}` })); }, run: (z, _t, a) => choose(z.c, it(z), a as CornerV2['how']) },
  away: { label: 'Give up on this street', hint: 'You\'d sell what you\'ve bought, for less than you paid.', hard: true, can: (z) => can(z) ?? (it(z).site?.stage === 'buying' ? undefined : ''), run: (z) => { const b = it(z), s = b.site!, n = s.plots.reduce((a, p) => a + (p.sold ? p.worth * 0.8 : 0), 0); b.site = undefined; b.look = undefined; settle(z.w, b, n); return n ? `You got ${$(n)} for them. Somebody else bought all of them on the same day. You'd told yourself that there was nobody else.` : 'You took down the map. There was a clean place behind it.'; } },
  look: { label: 'Look for another street', hint: 'Walk about with your hands in your pockets.', hours: 3, tip: 'Houses cost less where people are poor, and a poor street pays less when it\'s built on. Unless something is about to happen to it.', can: (z) => can(z) ?? (it(z).site ? '' : undefined), subs: (z) => looked(z.c, it(z)).map((x, i) => ({ key: String(i), label: `${x.street}, ${z.w.hoods[x.hood].name}`, hint: `${['', 'The poorest that there is.', 'Poor, and tidy.', 'Neither one thing nor the other.', 'It\'s getting to be nice.', 'People there have hats for different days.'][Math.round(z.w.hoods[x.hood].wealth)] ?? ''}${it(z).tip && !it(z).tip!.told && it(z).tip!.hood === x.hood ? ' It\'s where the line is meant to be going.' : ''}` })), run: (z, _t, a) => { const x = looked(z.c, it(z))[Number(a)]; return x && newSite(z.c, it(z), x.hood, x.street) ? 'There are six houses in it, and somebody lives in each of them. A curtain moved.' : 'It wasn\'t as good as you\'d remembered.'; } },
  borrow: { label: 'Borrow from the bank', hint: (z) => `You owe ${$(it(z).owes)}. They'd go up to ${$(canOwe(z.w, it(z)))}.`, tip: 'What you\'ve built is what they\'d take. They charge about nine in the hundred for a year, and they want it every month.', can: (z) => can(z) ?? (canOwe(z.w, it(z)) - it(z).owes < era(z.w, 60) ? 'They\'ve lent you all that they\'re going to.' : undefined), subs: (z) => [0.25, 0.5, 1].map((k) => ({ key: String(k), label: $((canOwe(z.w, it(z)) - it(z).owes) * k) })), run: (z, _t, a) => { const b = it(z), n = (canOwe(z.w, b) - b.owes) * Number(a); b.owes += n; pay(z.w, n, 'borrowed for the yard'); return 'He asked what you were going to build, and you told him, and he looked out of the window at where it would be.'; } },
  repay: { label: 'Pay some of it back', hint: 'It stops costing you anything.', can: (z) => can(z) ?? (it(z).owes < 1 || z.me.wealth < era(z.w, 20) ? '' : undefined), subs: (z) => [0.5, 1].map((k) => ({ key: String(k), label: $(Math.min(it(z).owes, z.me.wealth) * k) })), run: (z, _t, a) => { const b = it(z), n = Math.min(b.owes, z.me.wealth) * Number(a); b.owes -= n; pay(z.w, -n, 'paid back to the bank'); return 'They gave you a receipt, and you read it on the steps.'; } },
  mend: { label: 'Put right what was left out', hint: (z, n) => `Take it apart, and do it properly this time: ${$(mendCost(z.w, st(z, n)!))}.`, price: (z, n) => mendCost(z.w, st(z, n)!), hours: 2, tip: 'Nothing that you left out can come back at you after this. It costs more than it would have cost to do it at the time. It always does.', can: (z, n) => { const s = st(z, n); return !s ? '' : saved(s).length || s.state < 70 ? undefined : ''; }, run: (z, n) => { const s = st(z, n)!; for (const x of saved(s)) s.mended.push(x.key); s.coming = []; s.state = 96; FIRM.talk(z.w, 3); return `They had the walls open for a month. You stood there and looked at it. You hadn't remembered that there was quite so little in there.`; } },
  sell: { label: 'Sell it', hint: (z, n) => `Somebody would give you ${$(worthOf(z.w, st(z, n)!))}.`, hard: true, tip: 'It would keep its name for a while. Whatever is in the walls would be somebody else\'s to find.', can: (z, n) => (st(z, n) ? undefined : ''), run: (z, n) => { const b = it(z), s = st(z, n)!, v = worthOf(z.w, s), bad = saved(s).length; settle(z.w, b, v); s.gone = { y: yearOf(z.w.day), t: 'Sold' }; if (bad && z.rng.chance(0.4)) FIRM.talk(z.w, -4); return bad ? 'He asked you if there was anything that he ought to know. You said that it was a good building. He wrote that down.' : 'You gave him the keys. You\'d told yourself that you wouldn\'t look back at it, and it\'s eleven storeys high, or it feels like it.'; } },
});
const st = (z: Z, n: number) => (FIRM.holds(z.w) ? it(z).stands.find((s) => s.n === n && !s.gone) : undefined);
export const saved = (s: StandsV2) => s.corners.filter((x) => x.how !== 'proper' && !s.mended.includes(x.key) && (x.how === 'cheap' || s.coming.some((q) => q.key === x.key)));
export const mendCost = (w: World, s: StandsV2) => Math.round((era(w, KINDS[s.kind].cost) * (0.05 + saved(s).reduce((a, x) => a + CORNERS[x.key].part * 1.5, 0))) / 10) * 10;
/** The bank first, and then his pocket. */
export function settle(w: World, b: BuildV2, n: number) { const back = Math.min(b.owes, n); b.owes -= back; if (n - back > 0) pay(w, n - back, 'sold'); }
export function looked(c: Ctx, b: BuildV2) { if (!b.look) { const { w, rng } = c, hs = rng.shuffle(w.hoods.map((h) => h.id)), t = b.tip && !b.tip.told ? [b.tip.hood] : []; const ss = rng.shuffle(STREETS.filter((s) => !b.stands.some((x) => x.street === s))); b.look = [...t, ...hs.filter((h) => !t.includes(h))].slice(0, 4).map((hood, i) => ({ hood, street: ss[i] })); } return b.look; }
