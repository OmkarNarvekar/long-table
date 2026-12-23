// What the player does about the police from the Department page. A key is the group and the thing ("give:own", "ask:812:ring",
// "race:44:back"). It is looked up in the same list the page was drawn from, so that whatever was closed there is closed here.
import { hoursLeft, noHours, P, remember, spendHours, chron, type Ctx } from '../world';
import { he, him, his, nm } from '../text';
import { raise } from '../events';
import { approachSeat, touchHolds } from '../seats';
import { cap, deskById, holderOf, house9, mine, note } from './kit';
import { endTerms, known } from './precinct';
import { give } from './collar';
import { ask, type PayKey } from './services';
import { moveOn } from './moves';
import { answerHunt } from './hunt';
import { raceAct } from './chair';
import { askChoices, giveChoices, huntChoices, moveChoices, raceChoices, termsChoices, type Choice } from './view';

export interface ForceCmd { key: string; seat?: number; arg?: string; pay?: string }

export function forceAct(c: Ctx, x: ForceCmd): string {
  const { w } = c, m = mine(w), [group, a, b] = x.key.split(':');
  if (!m) return 'Not now.';
  const s = deskById(w, x.seat), h = s && holderOf(w, s), cop = group === 'ask' ? P(w, Number(a)) : undefined;
  const list: Choice[] = group === 'hunt' ? huntChoices(w) : group === 'race' ? raceChoices(w, Number(a)) : group === 'ask' ? (cop ? askChoices(w, cop) : []) : !s || !h ? [] : group === 'terms' ? termsChoices(w, m, s, h) : group === 'give' ? giveChoices(w, s) : group === 'move' ? moveChoices(w, s) : [];
  const pick = list.find((y) => y.key === x.key);
  if (!pick) return 'The moment for that has gone.';
  if (pick.block) return pick.block;
  if (pick.subs?.length && !pick.subs.some((y) => y.key === x.arg)) return 'You didn\'t say which.';
  if (pick.pays?.length && !pick.pays.some((y) => y.key === x.pay && !y.block)) return pick.pays.find((y) => y.key === x.pay)?.block ?? 'You didn\'t say how it would be paid.';
  if (hoursLeft(w) < pick.hours) return noHours(pick.hours);
  spendHours(w, pick.hours);
  const text = group === 'hunt' ? answerHunt(c, a, x.arg) : group === 'race' ? raceAct(c, Number(a), b) : group === 'ask' ? ask(c, cop!, b, x.pay as PayKey, x.arg) : group === 'give' ? give(c, s!, a, x.arg) : group === 'move' ? moveOn(c, s!, a, x.arg) : terms(c, a, s!.id);
  if (text) chron(w, { kind: 'action', text, people: [m.p.id, ...(cop ? [cop.id] : h ? [h.id] : [])], houses: [m.p.houseId], weight: 1, public: false });
  return text;
}

function terms(c: Ctx, key: string, seat: number): string {
  const { w } = c, m = mine(w)!, s = deskById(w, seat)!, h = holderOf(w, s)!;
  if (key === 'sit') { (w.player.cool ??= {})[`fsit:${s.id}`] = w.day + 45; raise(c, 'fp_terms', { seat: s.id }, true); return ''; }
  if (key === 'envelope') return approachSeat(c, m.o, m.p, s, 'envelope').text;
  if (key === 'beat') {
    const { beat, sarge } = known(c, s);
    note(w, `You know two men at ${house9(s)} now: Sergeant ${sarge.last}, who writes the list, and Patrolman ${beat.last}, who walks the street.`, s.id);
    return `You bought two drinks in the place across from ${house9(s)}. ${nm(sarge)} has the desk. ${cap(he(sarge))} writes the list of doors every Thursday, with ${his(sarge)} tongue between ${his(sarge)} teeth. ${nm(beat)} walks the street, ${beat.traits.includes('honest') ? `and paid for ${his(beat)} own drink` : `and told you what ${his(beat)} shoes cost`}. Either of them would know you again. You can ask them for small things.`;
  }
  // stopping it
  if (key === 'stop') { delete s.payroll[m.o.id]; touchHolds(); } else endTerms(c, s, 'dropped');
  remember(w, h.id, m.p.id, { kind: 'slight', act: 'stopped_paying', w: 10 });
  note(w, `You stopped the envelope to ${nm(h)}.`, s.id);
  return `Friday came and nobody went up the stairs. ${nm(h)} waited until six with ${his(h)} coat on. ${cap(he(h))}'s asked the sergeant if you're ill. If you aren't, ${he(h)} says, somebody ought to tell ${him(h)}.`;
}
