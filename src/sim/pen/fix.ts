// Getting something done. Five days to see people, one night when it goes through their hands, and one thing to say at the end of it.
import { anew } from '../again';
import { mannerOf } from '../manner';
import { meOf } from '../prison/state';
import { earnJuice } from '../prison/juice';
import type { World } from '../types';
import { chron, type Ctx } from '../world';
import { bossName, carKey, CHAIRS, fill, freshWant, grudge, mateOf, name, note, usedNames, PAY, penOf, prisonOf, topRival, WEEK, withYou, youIn } from './kit';
import { GOALS, GOAL_KEYS, PASS, ROLES, SNAGS, WANTS, type Goal, type Role } from './people';
import type { Fix, Keeper, Pen, Room } from './types';

export const wantOf = (k: Keeper) => WANTS.find((x) => x.k === k.want)!;
const keeper = (pen: Pen, r: Role) => pen.keepers.find((k) => k.role === r)!;
const words = (f: Fix, k?: Keeper) => ({ n: k?.n ?? '', it: GOALS[f.goal].it, b: f.b, x: f.x, g: f.g });
export const goalText = (pen: Pen, f: Pick<Fix, 'goal' | 'x' | 'b'>, t: string) => fill(t, { b: f.b, x: f.x, it: GOALS[f.goal].it });

/** Two or three things that he could do next. Not one he has just done, and not a room that is his. */
export function goalsNow(c: Ctx, pen: Pen): Goal[] {
  const own: Partial<Record<Goal, Room>> = { dinner: 'mess', sheets: 'laundry', books: 'commissary' }, { w } = c, ps = prisonOf(w), my = meOf(youIn(w)!.inside!);
  const l = GOAL_KEYS.filter((g) => !(own[g] && ((pen.rooms[own[g]!] ?? 0) >= 1 || !ps?.sec?.[own[g]!])) && w.day - (pen.did[g] ?? -9999) > 330 && !(g === 'line' && my.pipe) && !(g === 'page' && !my.record && my.scrut < 15 && w.day - pen.stint < 300) && !(g === 'hole' && pen.crews.me.men.length >= 7));
  const first = l.filter((g) => own[g]), rest = c.rng.shuffle(l.filter((g) => !own[g]));
  return [...(first.length ? [first[(pen.month + 1) % first.length]] : []), ...rest].slice(0, 3);
}
export function startFix(c: Ctx, goal: Goal): Fix | undefined {
  const { w, rng } = c, pen = penOf(w); if (!pen || (pen.fix && pen.fix.phase !== 'done') || !GOALS[goal]) return undefined;
  const near = new Set([...Object.values(pen.crews).flatMap((x) => x.men.map((m) => m.n)), ...pen.keepers.map((k) => k.n)]), some = ['Marsh', 'Tully', 'Corrigan', 'Pruitt', 'Weiss', 'Dunne', 'Hale', 'Orlov', 'Beck', 'Rooney', 'Sayer', 'Mott'].filter((n) => !near.has(n)), [x = name(c, usedNames(pen)), g = name(c, usedNames(pen))] = rng.shuffle(some);
  pen.did[goal] = w.day;
  const b = bossName(pen, topRival(pen));
  pen.fix = { goal, day: w.day, due: w.day + 45, left: WEEK, q: 3, step: 0, phase: 'week', used: [], news: '', snag: rng.pick(SNAGS).k, x, g, b, lines: [], out: [] };
  pen.fix.news = fill(anew(c, `pen:g:${goal}`, GOALS[goal].pitch), { b, x });
  return pen.fix;
}

// ---------------------------------------------------------------- seeing people

const PAID = ['{n} counts them twice. “What are we talking about?” he says, and winks. It\'s a terrible wink.', '{n} puts them down his trousers, two each side, and walks off like a man who has been on a horse.', '“That\'s for the once,” says {n}, and he shuts the drawer on them.', '{n} says that he doesn\'t smoke. He takes them, and says it again.', '{n} smells one, to see if it\'s real, and then he can\'t do enough for you, up to a point. He tells you where the point is.', '“Leave it on the chair,” says {n}. There are other men\'s on the chair.'];
const SCARED = ['{m} explained it with the door. It was only the two fingers, he says, and only for a second.', '{m} went down and stood very close to {n} for about a quarter of an hour. He didn\'t say what about.', '{m} came back with {n}\'s spectacles, and put them on your bunk. {n} will do it.', '{m} asked {n} to look after his soap for him, and showed him what was in the sock with it. {n} will do it.', '{m} followed {n} about for a day, and carried things for him. {n} has asked for it to stop.'];
const MATE = ['{m} sighs, and pushes a guard twice his size down half a flight of stairs. He\'s shouting your name all the way to the hole. He\'s shouting that you had nothing to do with it.', '{m} walks up to a guard and tells him about his sister. You\'ve got ninety seconds, and you use them.', '{m} takes his shirt off and starts to sing. It takes four of them to get him downstairs.', '{m} faints. He does it very badly, twice, and the second time he takes a table with him.', '{m} asks a guard to hold his spectacles. He doesn\'t wear them, and the guard\'s still thinking about that when he\'s hit.'];

export interface Deal { key: string; label: string; hint: string; block?: string }
const SCARE: Partial<Record<Role, [string, string]>> = {
  guard: ['“I know what you sell off the back of the dock.”', '{n} goes the colour of the stew. “After this you never talk to me again,” he says.'],
  priest: ['“I know where the altar wine goes.”', '{n} sits down. He says that he\'ll pray for you. It doesn\'t sound like a kindness.'],
};
export function deals(w: World, pen: Pen, k: Keeper): Deal[] {
  if (k.st || !pen.fix || pen.fix.phase !== 'week') return [];
  const v = wantOf(k), m = mateOf(pen, w.day), helper = v.by === 'out' || v.by === 'chair' ? undefined : withYou(pen, v.by, k.role), price = k.sore ? PAY + 2 : PAY;
  const block = v.by === 'out' ? (pen.favour ? undefined : 'Your people outside have done their one favour this month.') : v.by === 'chair' ? (pen.keepers.filter((x) => x.chair).length < CHAIRS ? undefined : 'All three chairs at your table are promised.') : helper ? undefined : `${v.how}. Nobody who is with you can.`;
  const tired = pen.fix.left < 1 ? 'You\'ve run out of days.' : undefined, sc = SCARE[k.role];
  return [
    { key: 'help', label: v.do, hint: helper ? `${helper.n} would do it for you. {n} will remember it.` : `${v.how}. {n} will remember it.`, block: tired ?? block },
    { key: 'pay', label: `Give him ${price === PAY ? 'four' : 'six'} cartons`, hint: 'He\'ll be paid, and that\'s all that he\'ll be.', block: tired ?? (pen.smokes < price ? `You've got ${pen.smokes}.` : undefined) },
    { key: 'scare', label: sc ? sc[0] : m ? `Have ${m.n} explain it to him` : 'Have it explained to him', hint: 'He\'ll do it, and he\'ll hate you for it.', block: tired ?? (!sc && !m ? 'You\'ve nobody on his feet to send.' : undefined) },
  ].map((d) => ({ ...d, hint: d.hint.replaceAll('{n}', k.n) }));
}
export function deal(c: Ctx, role: Role, key: string): string {
  const { w } = c, pen = penOf(w), f = pen?.fix, k = pen?.keepers.find((x) => x.role === role); if (!pen || !f || !k) return 'The moment for that has gone.';
  const d = deals(w, pen, k).find((x) => x.key === key); if (!d) return 'The moment for that has gone.';
  if (d.block) return d.block;
  const v = wantOf(k); let out = ''; f.left--;
  if (key === 'help') { k.st = 'owes'; k.warm++; k.sore = undefined; if (v.by === 'out') pen.favour = false; if (v.by === 'chair') k.chair = true; out = v.out; }
  if (key === 'pay') { pen.smokes -= k.sore ? PAY + 2 : PAY; k.st = 'paid'; out = anew(c, 'pen:paid', PAID); }
  if (key === 'scare') { const m = mateOf(pen, w.day)?.n ?? 'He'; k.st = 'scared'; k.warm = 0; k.sore = 3; out = SCARE[role]?.[1] ?? anew(c, 'pen:scared', SCARED).replace('{m}', m); }
  return fill(out, { n: k.n });
}

// ---------------------------------------------------------------- the night

const opt = (key: string, label: string, hint: string, block?: string) => ({ key, label, hint, block });
export function night(c: Ctx) { const f = penOf(c.w)?.fix; if (f?.phase === 'week') { f.phase = 'night'; f.step = 0; stage(c); } }
/** Set out what is in front of him: the next man it goes through, then what goes wrong, then the end of it. */
function stage(c: Ctx) {
  const { w } = c, pen = penOf(w)!, f = pen.fix!, G = GOALS[f.goal], m = mateOf(pen, w.day);
  if (f.q <= 0) { f.phase = 'end'; f.at = undefined; f.lines = [fill(G.bad, words(f))]; f.opts = [opt('bad', 'Go to bed', 'Try something else next month.')]; return; }
  if (f.step < G.need.length) {
    const k = keeper(pen, G.need[f.step]), t = PASS[k.role], say = (x: string) => [fill(x, words(f, k))]; f.at = k.role;
    if (k.st === 'owes' || (!k.st && k.warm >= 2)) { f.lines = say(t.owes[(f.day + f.step) % 2]); f.opts = [opt('on', 'Keep it moving', '')]; }
    else if (k.st === 'paid') { f.lines = say(t.paid); f.opts = [opt('two', 'Give him two more cartons', `You've got ${pen.smokes}.`, pen.smokes < 2 ? `You've got ${pen.smokes}.` : undefined), opt('worse', 'He\'s had his. Tell him to get on with it.', 'It would go through, but not well.')]; }
    else if (k.st === 'scared') { f.lines = say(t.scared); f.q--; f.opts = [opt('on', 'Keep it moving', 'It has been spoilt a bit.')]; }
    else { f.lines = say(t.none); f.opts = [opt('four', 'Four cartons, now', `You've got ${pen.smokes}.`, pen.smokes < 4 ? `You've got ${pen.smokes}.` : undefined), opt('mate', m ? `Look at ${m.n}` : 'Look round for somebody', 'He\'d start something, and go to the hole for it. You\'d be a man short.', m ? undefined : 'There\'s nobody left to look at.'), opt('worse', 'Do it without him', 'It would go badly.')]; }
    return;
  }
  if (f.step === G.need.length) {
    const s = SNAGS.find((x) => x.k === f.snag)!; f.at = 'stairs'; f.lines = [fill(s.text, words(f))];
    f.opts = [...(Object.keys(s.by) as Role[]).map((r) => ({ r, k: keeper(pen, r) })).filter(({ k }) => k.st === 'owes' || k.warm >= 2).map(({ r, k }) => opt(`by:${r}`, fill(s.by[r]![0], words(f, k)), 'He\'d do that for you.')),
      opt('three', 'Three cartons, and a smile', `You've got ${pen.smokes}.`, pen.smokes < 3 ? `You've got ${pen.smokes}.` : undefined), opt('mate', m ? `Look at ${m.n}` : 'Look round for somebody', 'He\'d start something, and go to the hole for it. You\'d be a man short.', m ? undefined : 'There\'s nobody left to look at.'), opt('worse', 'Trust to luck', 'Some of it would get through.')];
    return;
  }
  f.phase = 'end'; f.at = undefined; f.lines = [anew(c, `pen:q${Math.min(3, f.q)}`, f.q >= 3 ? ['It all came through. Nobody dropped anything, and nobody will ever believe you.', 'It went like a clock. You were nearly bored.', 'It came through as you\'d drawn it, and nobody sneezed.'] : f.q === 2 ? ['It came through, near enough.', 'It\'s here, and most of it\'s the right way up.', 'It came through with a dent in it.'] : ['Something came through. You\'ve seen better, and so has everybody.', 'What\'s left of it is here. You\'ll have to make the best of that.', 'It got here. You wouldn\'t have known it.'])];
  f.opts = G.ends.map((e) => opt(e.k, fill(e.label, words(f)), fill(e.hint, words(f))));
}
export function nightAct(c: Ctx, key: string): string {
  const { w } = c, pen = penOf(w), f = pen?.fix; if (!pen || !f || (f.phase !== 'night' && f.phase !== 'end')) return 'The moment for that has gone.';
  const o = f.opts?.find((x) => x.key === key); if (!o || o.block) return o?.block ?? 'The moment for that has gone.';
  if (f.phase === 'end') return finish(c, key);
  const s = SNAGS.find((x) => x.k === f.snag)!, m = mateOf(pen, w.day); let t = '';
  if (key === 'two') { pen.smokes -= 2; t = 'It gets easier straight away.'; }
  if (key === 'four') { pen.smokes -= 4; t = 'He thinks about it for as long as it takes to count to four.'; }
  if (key === 'three') { pen.smokes -= 3; t = anew(c, 'pen:three', ['He says that he couldn\'t possibly. He says it with his hand out.', 'He looks at the three cartons, and he looks at the wall. He likes the wall better all the time.', 'He asks if you think that he can be bought. You say no. He asks what else you\'ve got.', '“For my wife,” he says. He isn\'t married. He told everybody so at Christmas.']); }
  if (key === 'worse') { f.q--; t = anew(c, 'pen:worse', ['It goes through. You lose some of it on the way.', 'You get by. It takes twice as long, and somebody has seen you.', 'You do it yourself, with your heart going like a drum. It isn\'t pretty.', 'It gets as far as it has to. Something fell off it, two landings down, and it went on falling.', 'You\'re through, and you\'ve torn your sleeve on the only nail in the building.']); }
  if (key === 'mate' && m) { m.back = w.day + 40; t = anew(c, 'pen:mate', MATE).replaceAll('{m}', m.n); }
  if (key.startsWith('by:')) { const r = key.slice(3) as Role; t = fill(s.by[r]![1], words(f, keeper(pen, r))); f.used.push(r); }
  f.out = t ? [t] : []; f.step++; stage(c);
  return t;
}
function finish(c: Ctx, key: string): string {
  const { w } = c, pen = penOf(w)!, f = pen.fix!, me = youIn(w)!, my = meOf(me.inside!), ps = prisonOf(w)!, G = GOALS[f.goal], top = topRival(pen), loud = key === 'loud', q = Math.max(1, f.q) / 3;
  f.phase = 'done'; f.opts = undefined;
  if (key === 'bad') { f.won = false; earn(w, 'botched', 1); f.lines = [fill(G.bad, words(f))]; note(w, `${G.title}. It came to nothing.`); print(w, `${G.title}: it came to nothing`, f.lines[0]); after(c, pen); return f.lines[0]; }
  const room = (r: Room, share: number) => { if (share > 0) { pen.rooms[r] = share; ps.sec![r].inf[carKey(w)] = 80 * share; } };
  f.won = true; earn(w, `fix_${f.goal}`, 6 + 10 * q + (loud ? 3 : 0));
  if (loud) { grudge(pen, top, 3); my.fear = Math.min(100, my.fear + 5); }
  switch (f.goal) {
    case 'dinner': room('mess', loud ? 1 : key === 'share' ? 0.5 : 0); break;
    case 'sheets': if (key === 'still') pen.smokes += 5; else room('laundry', loud ? 1 : 0.7); break;
    case 'books': if (key === 'still') { for (const r of ['a', 'b', 'c'] as const) if (r !== top) grudge(pen, r, -2); earn(w, 'books_burnt', 8); } else room('commissary', loud ? 1 : 0.5); break;
    case 'hole': pen.crews.me.men.push({ id: ++pen.nid, n: f.x }); break;
    case 'line': my.pipe = { good: 'smokes', via: 'the laundry baskets', until: w.day + Math.round((loud ? 260 : 330) * (0.6 + 0.4 * q)) }; pen.smokes += loud ? 6 : 4; break;
    case 'page': my.scrut = Math.max(0, my.scrut - 30); if (my.record) my.record--; if (key === 'still' && me.inside!.parole !== undefined && me.inside!.parole > w.day) me.inside!.parole = Math.max(w.day + 30, me.inside!.parole - Math.round(90 * q)); if (loud) { const g = ps.staff?.find((x) => !x.owner); if (g) g.owner = carKey(w); } break;
    case 'moved': { const cr = pen.crews[top]; for (let i = 0; i < 2 && cr.men.length > 2; i++) { const j = cr.men.findIndex((m) => !m.boss && m.pid === undefined); if (j < 0) break; cr.men.splice(j, 1); } if (loud) my.fear = Math.min(100, my.fear + 6); break; }
    case 'fight': { const n = Math.round((loud ? 11 : 7) * q) + 1; pen.smokes += n; me.wealth += n * 6; break; }
    case 'bed': { me.wealth += Math.round((loud ? 250 : 600) * q); if (loud) earn(w, 'bed_shared', 8); break; }
  }
  f.lines = [fill(G.ends.find((e) => e.k === key)?.out ?? '', words(f))];
  note(w, `${G.title}. ${f.lines[0]}`); print(w, `${G.title}: it came through`, f.lines[0]); after(c, pen);
  return f.lines[0];
}
const earn = (w: World, act: string, n: number) => earnJuice(w, youIn(w)!, act, n);
const print = (w: World, head: string, text: string) => { const me = youIn(w)!; chron(w, { kind: 'prison', head, text, people: [me.id], houses: [me.houseId], weight: 1, public: false }); };
/** The favour has been called in. The ones who were helped think well of him, and have something new on their minds. */
function after(c: Ctx, pen: Pen) { for (const k of pen.keepers) if (k.st) { k.told = k.want; k.want = freshWant(c, pen, k); k.st = undefined; k.chair = k.warm >= 2 ? k.chair : undefined; } }

// ---------------------------------------------------------------- when it is left to play itself

/** The way that he usually is, given five days and a night. */
const ROOMS_WON: Goal[] = ['dinner', 'sheets', 'books'];
export function playFix(c: Ctx): string {
  const { w } = c, pen = penOf(w)!, f = pen.fix!, m = mannerOf(w), G = GOALS[f.goal];
  if (f.phase === 'week') {
    const see = (k: Keeper, depth = 0): void => {
      if (k.st || k.warm >= 2 || f.left < 1) return;
      let l = deals(w, pen, k), help = l.find((d) => d.key === 'help')!; const v = wantOf(k);
      if (help.block && depth < 1 && f.left > G.need.length - depth && m !== 'hard' && v.by !== 'out' && v.by !== 'chair') { const h = pen.keepers.find((x) => ROLES[x.role].can === v.by && x !== k); if (h) see(h, depth + 1); l = deals(w, pen, k); help = l.find((d) => d.key === 'help')!; }
      const order = m === 'hard' ? ['scare', 'help', 'pay'] : m === 'business' ? ['pay', 'help', 'scare'] : ['help', 'pay'];
      const d = order.map((x) => l.find((y) => y.key === x)!).find((x) => !x.block); if (d) deal(c, k.role, d.key);
    };
    for (const r of G.need) see(keeper(pen, r));
    night(c);
  }
  let last = '';
  for (let i = 0; i < 12 && pen.fix && pen.fix.phase !== 'done'; i++) {
    const o = (f.opts ?? []).filter((x) => !x.block), by = o.find((x) => x.key.startsWith('by:')), end = f.phase === 'end' ? o.find((x) => x.key === (m === 'hard' ? 'loud' : m === 'business' || m === 'careful' || ROOMS_WON.includes(f.goal) ? 'share' : 'still')) : undefined;
    last = nightAct(c, (end ?? by ?? o.find((x) => ['on', 'two', 'four', 'three'].includes(x.key)) ?? o.find((x) => x.key === 'still') ?? o[o.length - 1]).key);
  }
  return last;
}
