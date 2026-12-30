// The people in office want things too. One is after a bigger chair, one can't pay for his boat, one has read a book about honesty and
// one is counting the days. What each wants decides whom he goes after and whose friend he is. When one of them falls, the men he
// put in go with him.
import { digInto, fillSeat, holderOf, seatOpen, vacate } from '../../seats';
import { He, he, him, nm } from '../../text';
import type { Seat, SeatKind } from '../../types';
import { age, remember } from '../../world';
import { grudge, hurt, powers } from '../chairs/kit';
import { HELPED, OFFICE_WANTS } from '../data/town';
import type { OfficeHead, OfficeWant } from '../types';
import { acts, boss, cap, era, has, isAlive, lim, loyalty, noise, note, offers, orgs, skill, venuesOf, type Ctx, type Person, type World, type Z } from '../kit';
import { near, officeIn, outfitAt, say, seatAt, town } from './kit';
import { open, push } from './questions';
import { owed } from './promises';

const KINDS = new Set<SeatKind>(['captain', 'commissioner', 'detectives', 'vice', 'da', 'judge', 'mayor', 'council', 'ward', 'editor', 'union']);
/** Who goes with him, and what he'd like instead. */
const UNDER: Partial<Record<SeatKind, SeatKind[]>> = { mayor: ['commissioner', 'council'], commissioner: ['captain', 'detectives', 'vice'], da: ['clerk'], governor: ['warden', 'parole'] };
const NEXT: Partial<Record<SeatKind, string>> = { captain: 'the commissioner\'s chair', detectives: 'the commissioner\'s chair', vice: 'a precinct of his own', commissioner: 'the mayor\'s ear, and then the mayor\'s chair', da: 'the governor\'s house', judge: 'a higher court', council: 'the mayor\'s chair', mayor: 'the governor\'s house', ward: 'a seat on the council', editor: 'a paper with his own name on it', union: 'the whole waterfront' };
export const offices = (w: World): Seat[] => (w.seats ?? []).filter((s) => KINDS.has(s.kind) && seatOpen(w, s) && isAlive(holderOf(w, s)));
export const under = (w: World, s: Seat): Seat[] => (UNDER[s.kind] ? (w.seats ?? []).filter((x) => UNDER[s.kind]!.includes(x.kind) && seatOpen(w, x) && isAlive(holderOf(w, x))) : []);
/** What the man in it is after. It's his, and goes with him. */
export function headAt(c: Ctx, s: Seat): OfficeHead | undefined {
  const { w, rng } = c, p = holderOf(w, s); if (!p) return undefined; const t = town(w), had = t.heads[s.id]; if (had?.of === p.id) return had;
  const n: Record<OfficeWant, number> = { up: 2 + skill(p, 'cunning') / 8 + (has(p, 'proud') ? 3 : 0), rich: 1.5 + (has(p, 'greedy') || has(p, 'gambler') || has(p, 'spendthrift') ? 5 : 0) + (has(p, 'crooked') ? 3 : 0), clean: has(p, 'honest') || has(p, 'just') ? 9 : 0.4, rest: Math.max(0, age(w, p) - 54) / 2.5 + (has(p, 'lazy') ? 4 : 0) };
  const want = rng.weighted(Object.keys(n) as OfficeWant[], (k) => n[k])!, ps = powers(w), paid = ps.find((o) => s.payroll[o.id] !== undefined), rest = ps.filter((o) => o !== paid), foe = rng.chance(want === 'clean' || want === 'up' ? 0.9 : 0.4) ? rng.weighted(rest, (o) => 1 + (o.heat ?? 0) / 20 + (paid ? grudge(paid, o) / 15 : 0)) : undefined;
  return (t.heads[s.id] = { of: p.id, want, friend: want === 'clean' ? undefined : paid?.id ?? (rng.chance(0.4) ? rng.pick(rest.filter((o) => o !== foe))?.id : undefined), foe: foe?.id });
}
/** Somebody else sits down. Whoever has just been put out of a chair isn't asked to sit in it again. */
export function nextIn(c: Ctx, s: Seat, was: Person | undefined, honest?: boolean): Person {
  const role = was?.role, career = was?.career; if (was) { was.role = 'retired'; was.career = undefined; }
  const p = fillSeat(c, s, 'appointed', true, undefined, honest); if (was) { was.role = role!; was.career = career; } return p;
}
/** He's out. Whoever he put in had better have somebody else. */
export function fallUnder(c: Ctx, s: Seat, was: Person): string[] {
  const { w, rng } = c, out: string[] = [];
  for (const x of rng.shuffle(under(w, s)).slice(0, 4)) { const h = holderOf(w, x)!; if (!rng.chance(0.4)) continue; vacate(c, x, 'removed'); const n = nextIn(c, x, h); out.push(`${nm(h)} went with ${nm(was)}, and ${nm(n)} has ${officeIn(x)}.`); }
  if (out.length) note(w, `${out.join(' ')} It was like pulling a tablecloth.`, [was], 3, true, `${nm(was)} goes, and takes ${out.length === 1 ? 'another one' : 'the rest'} with ${him(was)}`, 'politics'); return out;
}
/** A season in which each of them does something about it. */
export function quarter(c: Ctx) {
  const { w, rng } = c, t = town(w); for (const s of offices(w)) headAt(c, s); for (const k of Object.keys(t.heads)) if (seatAt(w, Number(k))?.holder !== t.heads[Number(k)].of) delete t.heads[Number(k)];
  for (const s of rng.shuffle(offices(w)).slice(0, 5)) {
    const h = t.heads[s.id], p = holderOf(w, s)!, foe = outfitAt(w, h.foe), friend = outfitAt(w, h.friend); if (!h) continue; const did = (x: string) => { h.did = { d: w.day, t: x }; };
    if (h.want === 'up' || h.want === 'clean') {
      if (s.kind === 'da') { const q = open(c, 'da', p.hood); if (q) { push(w, q, h.want === 'clean' ? 9 : 4, `${nm(p)} has had the file on ${his(p)} desk since Monday, with the name facing the door.`); did(`Has begun to ask questions about ${outfitAt(w, q.a)?.name ?? 'somebody'}`); continue; } }
      if (s.kind === 'captain' && s.hoods.length) { const q = open(c, 'bars', rng.pick(s.hoods)); if (q) { push(w, q, -7, `${nm(p)} would like to be seen doing something.`); did('Has been looking at back rooms'); continue; } }
      if (foe) { noise(w, foe, 'rackets', 5); did(`Made a speech with ${foe.name} in it, and everybody knew whom ${he(p)} meant`); }
    } else if (h.want === 'rich') { const q = ['judge', 'captain', 'commissioner', 'council', 'editor'].includes(s.kind) ? open(c, 'bid', s.hoods[0] ?? p.hood) : undefined; did(q ? 'Has let two people know that they could be the one' : `Has been seen ${friend ? `on a boat that belongs to somebody in ${friend.name}` : 'pricing a boat'}`); }
    else did('Went to lunch');
  }
}
const his = (p: Person) => (p.sex === 'f' ? 'her' : 'his');

const S = (z: Z, t: number) => { const s = seatAt(z.w, t); return s && holderOf(z.w, s) ? s : undefined; };
const H = (z: Z, t: number) => { const s = S(z, t); return s && headAt(z.c, s); };
const rivals = (z: Z) => orgs(z.w).filter((o) => o !== z.o && isAlive(boss(z.w, o)) && venuesOf(z.w, o).length > 0).sort((a, b) => (z.o?.grudges?.[b.id] ?? 0) - (z.o?.grudges?.[a.id] ?? 0)).slice(0, 8);
const wants = (z: Z, t: number, k: OfficeWant[]) => { const h = H(z, t); return !h ? '' : !h.known ? '' : k.includes(h.want) ? undefined : ''; };
const did = (z: Z, t: number, by: number): string => {
  const { w, c } = z, s = S(z, t)!, h = H(z, t)!, p = holderOf(w, s)!; h.help = (h.help ?? 0) + by; remember(w, p.id, z.me.id, { kind: 'debt', act: 'v2_helped', w: 12 }); let more = '';
  if (h.help >= 2) { h.help = 0; if (owed(c, p, `for what you've done for ${p.sex === 'f' ? 'her' : 'him'} at ${officeIn(s)}`)) more = ` ${He(p)} says that ${he(p)} owes you one.`; } return `${say(HELPED[h.want], w, { n: p })}${more}`;
};
const hurtOdds = (z: Z, t: number) => { const s = S(z, t), p = s && holderOf(z.w, s); return p ? lim(0.35 + (skill(z.me, 'cunning') - 8) * 0.03 + (p.secrets.some((x) => x.knownBy.includes(z.me.id)) ? 0.4 : 0) - (has(p, 'honest') ? 0.1 : 0), 0.1, 0.95) : 0; };
acts('of', {
  ask: { label: 'Find out what he\'s after', hint: 'His driver knows. So does his barber.', hours: 1, tip: 'What a man in office wants decides whom he helps, whom he goes after, and what you could do for him.', can: (z, t) => { const h = H(z, t); return h && !h.known ? undefined : ''; }, odds: (z) => lim(0.5 + (skill(z.me, 'cunning') - 8) * 0.03, 0.2, 0.95), run: (z, t) => { const s = S(z, t)!, h = H(z, t)!, p = holderOf(z.w, s)!; if (!z.rng.chance(lim(0.5 + (skill(z.me, 'cunning') - 8) * 0.03, 0.2, 0.95))) return `The barber said that ${nm(p)} has very thick hair, and left it at that.`; h.known = true; return wantLine(z.w, s, h, p); } },
  name: { label: OFFICE_WANTS.up.help, hint: OFFICE_WANTS.up.hint, hours: 3, price: (z) => era(z.w, 45), can: (z, t) => wants(z, t, ['up']), run: (z, t) => did(z, t, 1) },
  boat: { label: OFFICE_WANTS.rich.help, hint: OFFICE_WANTS.rich.hint, hours: 1, price: (z) => era(z.w, 220), can: (z, t) => wants(z, t, ['rich']), run: (z, t) => { const p = holderOf(z.w, S(z, t)!)!; p.wealth += era(z.w, 220); return did(z, t, 1); } },
  give: { label: OFFICE_WANTS.clean.help, hint: OFFICE_WANTS.clean.hint, hours: 2, hard: true, tip: 'Whoever you name will have the police at the door. If they find out who wrote it, they\'ll be at yours.', can: (z, t) => wants(z, t, ['clean']), subs: (z) => rivals(z).map((o) => ({ key: String(o.id), label: cap(o.name) })), run: (z, t, a) => { const o = z.w.outfits[Number(a)], h = H(z, t)!; noise(z.w, o, 'jobs', 14); noise(z.w, o, 'rackets', 10); h.foe = o.id; const seen = z.rng.chance(0.18); if (seen && z.o) hurt(o, z.o, 24); return `${did(z, t, 1)}${seen ? ` ${cap(o.name)} have seen the envelope, and somebody knew your writing.` : ''}`; } },
  hush: { label: OFFICE_WANTS.rest.help, hint: OFFICE_WANTS.rest.hint, hours: 3, can: (z, t) => wants(z, t, ['rest']), run: (z, t) => did(z, t, 1) },
  dig: { label: 'Find something out about him', hint: 'There\'s usually a drawer.', hours: 2, tip: 'If you know something about a man in office, it\'s easier to have him put out, and easier to have him in your pocket.', price: (z) => era(z.w, 35), can: (z, t) => { const s = S(z, t), p = s && holderOf(z.w, s); return !p ? '' : p.secrets.some((x) => x.kind !== 'informant' && !x.knownBy.includes(z.me.id)) || !p.secrets.some((x) => x.knownBy.includes(z.me.id)) ? undefined : 'You know what there is to know.'; }, run: (z, t) => digInto(z.c, z.me, S(z, t)!) },
  ruin: { label: 'Start people asking if he should go', hint: 'A question at the right dinner. Then it\'s everybody\'s question.', hours: 2, hard: true, tip: 'It opens a question about him, with a day on it. If it goes against him he\'s out, and so may be the people under him. Knowing something about him helps a great deal.', odds: hurtOdds,
    can: (z, t) => { const s = S(z, t); return !s || !['ward', 'captain'].includes(s.kind) ? '' : town(z.w).questions.some((q) => q.seat === t) ? 'They\'re asking something about him already.' : undefined; }, run: (z, t) => {
      const { w, c } = z, s = S(z, t)!, p = holderOf(w, s)!, dirt = p.secrets.some((x) => x.knownBy.includes(z.me.id)); if (!z.rng.chance(hurtOdds(z, t))) { remember(w, p.id, z.me.id, { kind: 'slight', act: 'v2_other_side', w: 9 }); return `You asked it at the wrong dinner. ${nm(p)} was behind the fern.`; }
      const k = s.kind as 'ward' | 'captain', q = open(c, k, s.hoods[0] ?? p.hood, {}); if (!q || q.seat !== s.id) return 'Everybody agreed that it was a good question, and went back to the fish.'; const side = k === 'captain' ? 1 : -1; push(w, q, side * (dirt ? 24 : 7), dirt ? `Somebody has been showing people something about ${nm(p)}. It has a date on it.` : `Somebody asked at a dinner if ${nm(p)} wasn't getting tired.`); q.hand = side * 9; return dirt ? 'You showed it to one person, who has six sisters. It\'s on The Talk page.' : 'You asked it, and looked at your plate. By the coffee everybody was asking it. It\'s on The Talk page.';
    } },
});
export const wantLine = (w: World, s: Seat, h: OfficeHead, p: Person) => say(OFFICE_WANTS[h.want].line, w, { n: p }).replace(/\{x\}/g, NEXT[s.kind] ?? 'something bigger').replace(/(^|[.!?] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
export function officesView(z: Z) {
  const { w } = z; const homes = (s: Seat) => s.hoods.some((h) => near(w, h));
  return offices(w).filter((s) => (s.hoods.length ? homes(s) : ['mayor', 'commissioner', 'da', 'council', 'editor'].includes(s.kind)) || town(w).heads[s.id]?.known).sort((a, b) => Number(homes(b)) - Number(homes(a)) || b.weight - a.weight).slice(0, 14).map((s) => {
    const p = holderOf(w, s)!, h = headAt(z.c, s)!, u = under(w, s), paid = Object.keys(s.payroll).map((k) => outfitAt(w, Number(k))).filter((o) => o && (o === z.o || h.known));
    return { id: s.id, who: p.id, title: s.title, local: homes(s), want: h.known ? { label: OFFICE_WANTS[h.want].label, line: wantLine(w, s, h, p) } : undefined, friend: h.known ? outfitAt(w, h.friend)?.name : undefined, foe: h.known ? outfitAt(w, h.foe)?.name : undefined, paid: paid.map((o) => o!.name), did: h.did && w.day - h.did.d < 200 ? h.did.t : undefined, falls: u.map((x) => ({ who: holderOf(w, x)!.id, title: x.title })).slice(0, 5), dirt: p.secrets.some((x) => x.knownBy.includes(z.me.id)), like: loyalty(w, p.id, z.me.id), acts: offers(z, s.id, 'of.ask', 'of.name', 'of.boat', 'of.give', 'of.hush', 'of.dig', 'of.ruin') };
  });
}
