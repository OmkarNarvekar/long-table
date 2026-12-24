// The player's own evening, before the doors open: who is asked, who isn't, and which two sit next to him. There are never
// enough chairs. Everybody on the list has a line saying what it would mean to ask him, and the ones who are left off hear
// of it by the Monday.
import type { Person, World } from '../types';
import { age, closeKin, hatred, isAlive, isLawman, P, remember, type Ctx } from '../world';
import { rankValue } from '../outfits';
import { atWar } from '../ops';
import { isFriend } from '../ties';
import { isOwn } from '../crews';
import { mySide, theirHouse } from '../unions';
import { first, He, he, him, his, nm } from '../text';
import { WANTS } from '../talk/kit';
import { knowsWant, outfitFor } from '../talk/wants';
import { canCome, mightCome } from './guests';
import { ROOMS, take, tell, put } from './kit';
import { openRoom, whereIs, type OpenRoom } from './run';

const POOL = 26;
/** Would he mind if he heard about it from somebody else? 0 no, 1 yes, 2 he would be insulted. */
export function minds(w: World, me: Person, x: Person): number {
  if (x.houseId === me.houseId) return 0;
  const same = me.outfitId !== null && me.outfitId === x.outfitId;
  if ((same && (x.rank === 'boss' || x.id === me.capo)) || isFriend(w, me.id, x.id)) return 2;
  if ((same && (rankValue(x.rank) >= 3 || isOwn(w, x))) || closeKin(w, me).some((k) => k.id === x.id)) return 1;
  if (w.unions?.some((u) => mySide(w, u) && theirHouse(w, u) === x.houseId) && w.houses[x.houseId]?.head === x.id) return 2;
  return 0;
}

/** Everything the player ought to bear in mind about giving him a chair, the weightiest first. */
export function chairNotes(w: World, me: Person, asked: number[], x: Person): { text: string; tone: 'good' | 'bad' | 'plain' }[] {
  const out: { text: string; tone: 'good' | 'bad' | 'plain' }[] = [], n = minds(w, me, x), o = outfitFor(w, me), z = outfitFor(w, x);
  if (n === 2) out.push({ text: `${He(x)} expects to be asked.`, tone: 'plain' }); else if (n === 1) out.push({ text: `${He(x)}'d hear of it if ${he(x)} weren't.`, tone: 'plain' });
  if (z && z !== o) out.push({ text: `${x.rank === 'boss' ? `The head of ${z.name}.` : `With ${z.name}.`} People will notice.`, tone: x.rank === 'boss' ? 'good' : 'plain' });
  if (isLawman(w, x)) out.push({ text: 'A policeman. He\'d eat well.', tone: 'plain' });
  if (hatred(w, x.id, me.id) >= 20) out.push({ text: `${He(x)} has it in for you. An evening might help. It might not.`, tone: 'bad' });
  const sore = asked.map((id) => P(w, id)).find((y) => isAlive(y) && y.id !== x.id && y.houseId !== x.houseId && Math.max(hatred(w, x.id, y.id), hatred(w, y.id, x.id)) >= 22);
  if (sore) out.push({ text: `Isn't speaking to ${nm(sore)}, who is on the list.`, tone: 'bad' });
  if (x.want && knowsWant(w, x)) out.push({ text: `Wants ${WANTS[x.want.kind].what(w, x, x.want)}.`, tone: 'plain' });
  return out.slice(0, 3);
}

/** Sit down with the list. */
export function planRoom(c: Ctx, o: OpenRoom & { chairs: number }) {
  const { w } = c, me = P(w, w.player.charId);
  if (!isAlive(me)) return;
  const d = ROOMS[o.kind], pool = mightCome(w, me, { kind: o.kind, host: me.id, about: o.about }).filter((x) => x.id !== me.id && x.houseId !== me.houseId && !o.about.includes(x.id) && !(outfitFor(w, x) && outfitFor(w, me) && atWar(w, x.outfitId!, me.outfitId!))).slice(0, POOL);
  const asked = [...pool].sort((a, b) => minds(w, me, b) - minds(w, me, a)).slice(0, o.chairs).map((x) => x.id);
  w.player.room = {
    kind: o.kind, host: me.id, about: o.about, title: o.title, at: o.at ?? whereIs(w, o.kind, me, o.about[0] ?? me.id), day: w.day, spot: d.host, left: d.turns, turn: 0, mine: true,
    guests: [], lines: [], beats: [], used: [], got: [], time: {}, plan: { chairs: o.chairs, pool: pool.map((x) => x.id), asked, beside: [] },
  };
}

/** Put a name on the list or take it off, seat somebody next to you, or open the doors. */
export function planAct(c: Ctx, op: string, who?: number): { ok: boolean; text: string } {
  const { w } = c, r = w.player.room, p = r?.plan, me = P(w, w.player.charId), x = P(w, who);
  if (!r || !p || !isAlive(me)) return { ok: false, text: 'Not now.' };
  if (op === 'doors') { openDoors(c, me); return { ok: true, text: '' }; }
  if (!isAlive(x) || !p.pool.includes(x.id)) return { ok: false, text: 'He isn\'t on the list.' };
  const on = p.asked.includes(x.id);
  if (op === 'ask') {
    if (on) { p.asked = p.asked.filter((id) => id !== x.id); p.beside = p.beside.filter((id) => id !== x.id); }
    else if (p.asked.length >= p.chairs) return { ok: false, text: 'There isn\'t another chair. Somebody has to come off first.' };
    else p.asked.push(x.id);
    return { ok: true, text: '' };
  }
  if (op === 'beside') {
    if (p.beside.includes(x.id)) p.beside = p.beside.filter((id) => id !== x.id);
    else if (!on) return { ok: false, text: `${He(x)} isn't asked yet.` };
    else if (p.beside.length >= 2) return { ok: false, text: 'You have a left and a right, and they\'re both taken.' };
    else p.beside.push(x.id);
    return { ok: true, text: '' };
  }
  return { ok: false, text: 'Not now.' };
}

function openDoors(c: Ctx, me: Person) {
  const { w } = c, r0 = w.player.room!, p = r0.plan!;
  const asked = p.asked.map((id) => P(w, id)).filter((x): x is Person => canCome(w, x));
  const refuse = asked.filter((x) => hatred(w, x.id, me.id) >= 44), come = asked.filter((x) => !refuse.includes(x));
  const kin = Object.values(w.people).filter((x) => x.houseId === me.houseId && x.id !== me.id && canCome(w, x) && age(w, x) >= 16).slice(0, 3);
  const left = p.pool.filter((id) => !p.asked.includes(id)).map((id) => P(w, id)).filter((x): x is Person => isAlive(x) && minds(w, me, x) > 0).sort((a, b) => minds(w, me, b) - minds(w, me, a) || rankValue(b.rank) - rankValue(a.rank) || a.id - b.id).slice(0, 4);
  w.player.room = undefined;
  const r = openRoom(c, { kind: r0.kind, host: me.id, about: r0.about, title: r0.title, at: r0.at, mine: true, asked: [...come.map((x) => x.id), ...kin.map((x) => x.id)] });
  if (!r) return;
  for (const x of p.beside.map((id) => P(w, id))) if (isAlive(x) && come.includes(x)) {
    remember(w, x.id, me.id, { kind: 'bond', act: 'sat_beside', w: 10 }); put(r, x.id, ROOMS[r.kind].host);
    const jealous = come.find((y) => y.id !== x.id && !p.beside.includes(y.id) && y.outfitId === x.outfitId && x.outfitId !== null && rankValue(y.rank) > rankValue(x.rank) && rankValue(y.rank) >= 3);
    if (jealous) { remember(w, jealous.id, me.id, { kind: 'slight', act: 'sat_lower_down', w: 5, victim: x.id }); tell(r, `${first(jealous)} looked at where ${first(x)} was sitting, and then at ${his(jealous)} own chair, and sat down in it slowly.`); }
  }
  for (const x of refuse.slice(0, 1)) tell(r, `${nm(x)} had sent round to say that ${he(x)} wasn't well. ${He(x)} was seen at the fights.`);
  for (const x of left) { remember(w, x.id, me.id, { kind: 'slight', act: 'not_asked', w: minds(w, me, x) === 2 ? 9 : 5 }); }
  if (left.length) take(r, `${left.slice(0, 2).map(nm).join(' and ')} heard that there'd been a list, and that ${left.length > 1 ? 'they weren\'t' : `${he(left[0])} wasn't`} on it.`);
  if (p.beside.length) { const xs = p.beside.map((id) => P(w, id)!).filter((x) => isAlive(x)); if (xs.length) tell(r, `You had ${xs.map(nm).join(' on one side of you and ')}${xs.length > 1 ? ' on the other' : ' next to you'}, and people read it like a notice.`); }
  void him;
}
