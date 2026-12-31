// The house of the player's outfit, floor by floor, with everybody in it: who has which seat, how he is about it, who wants a word, and what
// can be done about any one of them. The lamps go by what the player could know: what he has been told, and what anybody at the club can see.
import { canHold, crewMen, MAX_OWN } from '../crews';
import { factionViews } from '../factionview';
import { gripesView } from '../gripeletters';
import { lineOfCommand } from '../org';
import { chartOf } from '../orgview';
import { brewing, restlessOf } from '../schism';
import { standLine, toSee } from '../talk/view';
import { He, him, his, nm, rankPhrase } from '../text';
import { sources } from '../view';
import { patternOf } from '../view2';
import { gangsOf, gangsView, under, contact } from './affiliates';
import { joinView } from './joining/joining';
import { DESKS } from './data/desks';
import { ASKS } from './data/high';
import { KINDS } from './data/kinds';
import { TIERS } from './data/tiers';
import { deskOf, deskView } from './desks';
import { askOf } from './high/captain';
import { lineView } from './high/line';
import { ownChair } from './high/page';
import { deskRoom, officeView, upstairs } from './office';
import { streetView } from './small';
import { cap, free, isAlive, isInside, leads, lim, loyalty, members, officeOf, orgOf, P, venuesOf, type Outfit, type Person, type World, type Z } from './kit';

export type Lamp = 'full' | 'half' | 'out';
/** One man's lamp. `turned`: he has his back to the table. `why` is said when somebody points at it, and nowhere else. */
export interface Mood { lamp: Lamp; turned?: boolean; why: string }
/** Somebody in a seat, or the seat. `hat`: he isn't here, and his hat is. `line`: he is on the way from the player up to the boss. */
export interface Sitting extends Mood { id?: number; what: string; hat?: boolean; line?: boolean; me?: boolean; wants?: string; soon?: boolean }
export interface CrewAt extends Sitting { men: { n: number; sore: number; gone: number }; me2?: boolean }

const GONE = (w: World, p: Person) => (isInside(w, p) ? `${He(p)} is locked up, and has left ${his(p)} hat.` : `${He(p)} is away, and has left ${his(p)} hat.`);
/** What there is to see about everybody, looked up once. */
function reader(z: Z, o: Outfit) {
  const { w, me } = z, s = brewing(w, o), facs = factionViews(w, o, me, sources(w)), g = gripesView(w), boss = o.boss === me.id;
  const gripes = new Map<number, string[]>(); for (const r of g?.rows ?? []) gripes.set(r.who.id, [...(gripes.get(r.who.id) ?? []), `${r.title}: ${r.word}`]);
  const mood = (p: Person): Mood => {
    if (p.id === me.id) return { lamp: 'full', why: 'This one is yours.' };
    if (!free(w, p)) return { lamp: 'out', why: GONE(w, p) };
    if (s?.leader === p.id) return { lamp: 'half', turned: true, why: `${He(p)} is counting men. The capos are being bid for, by ${him(p)} and by the boss.` };
    const led = facs.find((f) => f.leader?.id === p.id); if (led) return { lamp: 'half', turned: !!led.demand, why: led.demand ? `${He(p)} asked the boss to ${led.demand}.` : `${He(p)} speaks for ${led.label}. ${led.stage}` };
    const strain = restlessOf(w, o, p); if (strain) return { lamp: 'half', why: `${He(p)} is restless: ${strain}.` };
    const sore = gripes.get(p.id); if (sore) return { lamp: 'half', why: `${sore.join('. ')}.` };
    const inIt = facs.find((f) => f.known.some((x) => x.id === p.id)); if (inIt) return { lamp: 'half', why: `${He(p)} is with ${inIt.label}.` };
    if (boss && loyalty(w, p.id, me.id) < -4) return { lamp: 'half', why: standLine(w, me, p) };
    return { lamp: 'full', why: `${He(p)} is content, or good at it.` };
  };
  return { mood, facs, gripes };
}
/** Who in the house wants something of the player, and what. The most pressing thing first: a man has one note on his door. */
function callers(z: Z, o: Outfit): Map<number, { text: string; soon: boolean }> {
  const { w, me } = z, out = new Map<number, { text: string; soon: boolean }>(), add = (id: number | undefined, text: string, soon = false) => { if (id !== undefined && id !== me.id && !out.has(id) && P(w, id)?.outfitId === o.id) out.set(id, { text, soon }); };
  const a = askOf(w); if (a) add(a.by, `Is waiting for something: ${ASKS[a.k].label.toLowerCase()}.`, a.due - w.day < 10);
  if (orgOf(w, o).tier <= 3) { const d = deskView(z); if (d.idea) add(d.idea.who, 'Has an idea, and wants a yes or a no.'); }
  if (o.boss === me.id) for (const r of gripesView(w)?.rows ?? []) add(r.who.id, r.line, r.word === 'bitter');
  for (const r of toSee(w, 24)) if (r.tone !== 'long' && r.tone !== 'plot') add(r.who.id, r.why, r.soon);
  return out;
}
const POST: Record<string, string> = { boss: 'The boss', underboss: 'Underboss', consigliere: 'Consigliere' };

export function clubView(z: Z) {
  const { w, o, me } = z; if (!o) return null;
  const g = orgOf(w, o), all = members(w, o), f = officeOf(w, o), at = (r: string) => all.find((p) => p.rank === r), R = reader(z, o), notes = callers(z, o);
  const line = new Set([me.id, ...lineOfCommand(w, me).map((p) => p.id)]), top = [at('underboss'), at('boss'), at('consigliere')], pencil = all.find((p) => p.id === f.pencil), up = upstairs(w, o).filter((p) => p !== pencil && !top.includes(p));
  const seat = (p: Person | undefined, what: string): Sitting => { if (!p) return { lamp: 'out', why: 'Nobody has it.', what }; const n = notes.get(p.id); return { id: p.id, what, ...R.mood(p), hat: !free(w, p) || undefined, line: line.has(p.id) || undefined, me: p.id === me.id || undefined, wants: n?.text, soon: n?.soon }; };
  const men = (list: Person[]) => { const m = list.map((p) => ({ p, l: R.mood(p).lamp })); return { n: m.length, sore: m.filter((x) => x.l === 'half').length, gone: m.filter((x) => x.l === 'out').length }; };
  const capos = all.filter((p) => p.rank === 'capo'), placed = new Set([...top, pencil, ...up, ...capos].filter((p): p is Person => !!p).map((p) => p.id)), rest = all.filter((p) => !placed.has(p.id)), small = g.tier === 4;
  const led = (p: Person) => capos.some((k) => k.id === p.capo), few = (r: string) => rest.filter((p) => p.capo !== undefined && p.capo === at(r)?.id), picked = [...few('underboss'), ...few('consigliere')];
  // the men of a capo who is dead or gone still sit where they sat
  const lost = new Map<number, Person[]>(); for (const p of rest) if (!led(p) && !picked.includes(p) && p.capo !== undefined && w.people[p.capo]?.rank === 'capo') lost.set(p.capo, [...(lost.get(p.capo) ?? []), p]);
  const loose = rest.filter((p) => !led(p) && !picked.includes(p) && !(p.capo !== undefined && lost.has(p.capo))).sort((a, b) => Number(b.id === me.id) - Number(a.id === me.id) || b.standing - a.standing), room = small ? 14 : 7;
  return {
    name: o.name, tier: g.tier, size: TIERS[g.tier].label, kind: KINDS[g.kind].label, line: KINDS[g.kind].line, lean: Math.round(g.lean), leads: leads(w, o), alias: g.alias?.name, place: venuesOf(w, o)[0]?.name, hood: w.hoods[g.hood].name, men: all.length, me: me.id,
    top: small ? [] : [...(g.tier <= 2 || top[0] ? [seat(top[0], POST.underboss)] : []), seat(top[1], POST.boss), ...(g.tier <= 2 || top[2] ? [seat(top[2], POST.consigliere)] : [])],
    up: small ? [] : [...(g.tier <= 2 || pencil ? [seat(pencil, 'The Pencil')] : []), ...up.map((p) => seat(p, f.up[p.id]?.desk ? DESKS[f.up[p.id].desk!].label : 'No desk')), ...Array.from({ length: g.tier <= 2 ? lim(deskRoom(w, o) - upstairs(w, o).filter((p) => f.up[p.id]?.desk).length, 0, 3) : 0 }, () => seat(undefined, 'A desk'))],
    hall: small ? [] : [...picked.map((p) => seat(p, p.capo === at('underboss')?.id ? 'Button Man' : 'Bag Man')), ...loose.slice(0, room).map((p) => seat(p, ''))],
    step: small ? [seat(at('boss'), 'Runs it'), ...loose.slice(0, room).map((p) => seat(p, ''))] : [],
    more: loose.length > room ? men(loose.slice(room)) : undefined,
    lost: [...lost].map(([id, list]) => ({ who: id, name: w.people[id].last, men: men(list), me2: list.some((p) => p.id === me.id) || undefined })),
    capos: small ? [] : capos.sort((a, b) => Number(b.id === me.id || b.id === me.capo) - Number(a.id === me.id || a.id === me.capo) || crewMen(w, b.id).length - crewMen(w, a.id).length).map((p): CrewAt => ({ ...seat(p, w.hoods[p.hood].name), men: men(crewMen(w, p.id).filter((x) => x.id !== me.id)), me2: me.capo === p.id || undefined })),
    you: all.includes(me) && !placed.has(me.id) && (led(me) || lost.has(me.capo ?? -1)) ? seat(me, '') : undefined,
    gangs: under(w, o).map((d) => ({ gang: d.gang, name: w.outfits[d.gang].name, who: contact(w, d)?.id, men: members(w, w.outfits[d.gang]).length })),
    callers: [...notes].map(([id, n]) => ({ id, text: n.text, soon: n.soon })).sort((a, b) => Number(b.soon) - Number(a.soon)).slice(0, 6),
  };
}

/** One of them, with what can be done about him from here. A capo who is dead can be asked about too: it is his men who are there. */
export function manView(z: Z, arg?: unknown) {
  const { w, o, me } = z, p = P(w, Number((arg as { who?: number } | undefined)?.who)); if (!o || !p) return null;
  const chart = chartOf(w, o, sources(w), patternOf(w)), here = isAlive(p) && p.outfitId === o.id, you = p.id === me.id;
  if (!here) return { who: p.id, role: `${cap(his(p))} chair is empty`, left: members(w, o).filter((x) => x.capo === p.id && x.rank !== 'capo').map((x) => ({ id: x.id, line: rankPhrase(undefined, x) })), crew: undefined, mood: undefined, you: false, gripes: [], acts: [] as never[], gangs: [], rows: [] as { k: string; v: string }[] };
  const R = reader(z, o), n = callers(z, o).get(p.id), tier = orgOf(w, o).tier, office = tier <= 3 ? officeView(z) : null, up = office?.up.find((x) => x.id === p.id), dk = deskOf(w, o, p), desk = dk ? office?.desks.list.find((x) => x.key === dk) : undefined, capo = lineView(z)?.caps.find((x) => x.id === p.id), pal = tier === 4 ? streetView(z)?.friends.find((x) => x.id === p.id) : undefined;
  const crew = chart.crews.find((k) => k.capo.id === p.id), mate = chart.crews.flatMap((k) => k.soldiers).find((s) => s.ref.id === p.id), g = gripesView(w), under_ = P(w, p.capo);
  return {
    who: p.id, you, role: tier === 4 ? (p.rank === 'boss' ? (you ? 'You run it' : 'Runs it') : 'On the step') : cap(rankPhrase(w, p)), mood: R.mood(p), wants: n?.text, soon: n?.soon,
    rows: [...(desk ? [{ k: desk.label, v: desk.line }] : up ? [{ k: 'Upstairs', v: 'No desk yet' }] : []), ...(isAlive(under_) && under_.id !== me.id ? [{ k: 'Goes to', v: nm(under_) }] : [])],
    gripes: (g?.rows ?? []).filter((r) => r.who.id === p.id).map((r) => ({ key: r.key, title: r.title, word: r.word, n: r.n, line: r.line, fixes: r.fixes })), house: !!g && !g.boss,
    acts: [...(desk?.acts ?? []), ...(up?.acts ?? []), ...(office && office.pencil?.id === p.id ? office.acts : []), ...(capo?.acts ?? []), ...(pal?.acts ?? [])], behind: capo ? { n: capo.n, word: capo.word, wants: capo.wants } : undefined,
    pal: pal ? { heeds: pal.heeds, want: pal.want, eased: pal.eased, fear: pal.fear, secret: pal.secret, slip: pal.slip, second: pal.second, good: pal.good } : undefined,
    crew: crew ? { men: crew.men, venues: crew.venues, name: crew.name, rename: crew.rename, tight: crew.tight, known: crew.known, aim: crew.aim, open: crew.open, list: [...crew.soldiers.flatMap((s) => [{ id: s.ref.id, note: 'soldier', called: s.name, deep: 0 }, ...s.guys.map((x) => ({ id: x.ref.id, note: x.senior ? 'the likeliest to be made' : '', called: undefined, deep: 1 }))]), ...crew.loose.map((x) => ({ id: x.ref.id, note: x.senior ? 'the likeliest to be made' : '', called: undefined, deep: 0 }))] } : undefined,
    withHim: mate?.guys.map((x) => x.ref.id), few: mate ? { name: mate.name, rename: mate.rename } : undefined, left: [],
    gangs: gangsOf(w, p).map((d) => ({ gang: d.gang, name: w.outfits[d.gang].name })),
    // his own page of the book: who is his before anybody's, and who would be
    own: you && canHold(me) ? { men: chart.own?.men.map((x) => x.id) ?? [], max: MAX_OWN } : undefined, guys: you ? chart.guys.map((x) => x.id) : undefined, hire: you ? chart.hire?.map((x) => ({ id: x.ref.id, from: x.from, yes: x.yes })) : undefined,
  };
}

/** The way up: who is over the player, what they want, and what they think of him. */
export function aboveView(z: Z) {
  const { w, o, me } = z; if (!o) return null;
  const chart = chartOf(w, o, sources(w), patternOf(w)), crew = chart.crews.find((k) => k.yours && k.capo.id !== me.id);
  return {
    steps: chart.line.map((l) => { const p = w.people[l.ref.id]; return { id: p.id, as: l.as, note: l.note, stand: standLine(w, me, p), n: Math.round(lim(50 + loyalty(w, p.id, me.id) / 2)) }; }),
    aim: crew?.aim, own: ownChair(z), patron: gangsView(z).patron, doors: joinView(z), asked: !!askOf(w), rank: me.rank,
  };
}
