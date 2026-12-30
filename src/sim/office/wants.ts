// What the men in the offices are after. Money is only part of it: the pastor has a roof, the union has a picket line, the ward
// boss has a brother-in-law. A want seen to is remembered longer than an envelope. A want left alone is remembered too.
import type { Outfit, Person, Seat, SeatKind, Venue } from '../types';
import { fmtMonth } from '../calendar';
import { has, remember, skill, type Ctx } from '../world';
import { nm } from '../text';
import { anew } from '../again';
import { venuesOf, moveSentiment } from '../street';
import { addOutfitHeat } from '../law';
import { touchHolds, payFor } from '../seats';
import { grantFavour, settleFavour } from '../favours';
import { answersFor, cost, lim, mine, oddsOf, short, spend, type Mine } from '../force/kit';
import { volunteers } from '../force/collar';
import { called, fill, holderOf, log, near, offices, offOf, pays, rivalOwner, rivals, seeOff, sour, stands, stateOf, warm, cool, coolOn, youOwe } from './kit';

type W = Ctx['w'];
type Kind = 'pay' | 'men' | 'quiet' | 'lean' | 'story';
interface Way { k: Kind; label: string; hint?: string; size?: number; n?: number; done: string }
interface WantDef { key: string; kinds: SeatKind[]; title: string; say: string; short: string; ways: Way[]; when?: (w: W, m: Mine, s: Seat, h: Person) => boolean; keys?: string[] }

const pay = (size: number, label: string, done: string): Way => ({ k: 'pay', label, size, done });
const men = (n: number, label: string, done: string): Way => ({ k: 'men', label, n, done });
const lean = (label: string, done: string): Way => ({ k: 'lean', label, done });

/** Text is about {he}, {his}, {him}, {last}; [rival] and [place] are filled from the want. */
export const WANTS: WantDef[] = [
  // the unions
  { key: 'picket', kinds: ['union'], title: 'A thin picket line', short: 'Backs for a picket line', say: 'The bosses have brought in two busloads of scabs from out of town, with a man in front who used to wrestle. {name} has forty pickets, and thirty of them are over fifty. {He} doesn\'t want speeches. {He} wants some backs.',
    ways: [men(2, 'Send two men to stand on it', 'Your two stood at the gate for three weeks with their collars up. The wrestler said good morning on the second day and called in sick on the third.'), pay(22, 'Pay the pickets\' groceries', 'Forty families had ham that week, and the line held. The strike was settled on the Friday for four cents an hour and a new stove.')] },
  { key: 'rebel', kinds: ['union'], title: 'A man with a leaflet', short: 'Rid of a man who hands out leaflets', say: 'There is a fellow at the hall with leaflets. They say where the dues go. {name} says it\'s a pack of lies, and {he} would like to know who told him. The vote is a year off. The leaflets are well written.',
    ways: [lean('Talk to him yourself', 'He gave you the leaflets, and the ink, and the name of the printer. He\'s thinking of the merchant navy.'), pay(26, 'Buy him a better job', 'He\'s a foreman in another town now, with a car. He has stopped writing.')] },
  { key: 'nephew', kinds: ['union', 'ward'], title: 'The nephew', short: 'A job for a nephew', say: '{name} has a nephew. Everybody who has met the nephew gives {him} the same look. The boy needs somewhere to go in the mornings, with a wage and no machinery.',
    ways: [pay(16, 'Take the nephew on', 'The nephew has a stool at one of your places and a pencil. On his first day he lost the pencil. His mother has sent a cake.')] },
  { key: 'leaned', kinds: ['union'], title: 'Somebody is at the delegates', short: 'Another family off his delegates', when: (w, m) => rivals(w, m).length > 0, say: '[rival] have been talking to {name}\'s delegates. Two of them have new hats. {He} doesn\'t want a war at the hall. {He} wants it stopped, by somebody who isn\'t {him}.',
    ways: [lean('Send word to [rival]', '[rival] got the word, and took their hats back. They know who sent it.'), pay(30, 'Buy the delegates back', 'The delegates have remembered who their friends are. It took them one lunch.')] },
  // the wards
  { key: 'turkeys', kinds: ['ward'], title: 'Four hundred turkeys', short: 'Turkeys for the ward', say: '{name} gives out four hundred turkeys every year, and every one of them is a vote. The man who sold them to {him} on credit has been to a lawyer.',
    ways: [pay(26, 'Buy the turkeys', 'Four hundred turkeys, and a card in each one with {his} name on it. A few of the cards had yours underneath, in smaller letters.')] },
  { key: 'turnout', kinds: ['ward'], title: 'The fourth floor walk-ups', short: 'Men to knock on doors', say: 'The people on the top floors have stopped coming down to vote. {name} says it is the stairs. {He} wants a few young fellows with good legs to go up and help them remember.',
    ways: [men(2, 'Lend him two pairs of legs', 'They carried one old lady down in her chair, and back up again after. She voted twice, from gratitude.'), pay(20, 'Hire cars', 'There were nine cars outside the polling place, and a man giving out sandwiches. Some people came back for a second sandwich and voted again so as not to look greedy.')] },
  { key: 'corner', kinds: ['ward', 'priest'], title: 'A complaint about a place of yours', short: 'Less noise from a place of yours', when: (w, m, s) => loud(w, m, s) !== undefined, say: 'It\'s about [place]. There are mothers. They come to {name} every morning in a body, and one of them has a hearing trumpet and still says it is too loud. {He} would take it kindly if the place went quiet for a season.',
    ways: [{ k: 'quiet', label: 'Turn it down at [place]', hint: 'It runs quiet: less money, and less heat.', done: 'There is a curtain on the door at [place] now, and the music stops at eleven. The mothers have found something else to come about.' }, pay(18, 'Send the mothers something', 'Every one of the mothers got a set of glasses. The one with the hearing trumpet says the noise was never so bad.')] },
  // the church
  { key: 'roof', kinds: ['priest'], title: 'The roof', short: 'A roof for the church', say: 'There were eleven buckets in the nave on Sunday, and {called} preached on the Flood. {He} didn\'t ask you for anything. {He} showed you the buckets.',
    ways: [pay(24, 'Pay for the roof', 'There are men up there with slates. There will be a brass plate with your mother\'s name on it, and she has already been to see where it will go.'), men(2, 'Send two men with hammers', 'Neither of them had ever been on a roof. It doesn\'t leak, but it hums when the wind is in the east.')] },
  { key: 'feast', kinds: ['priest'], title: 'The feast of the saint', short: 'Lights and a band for the feast', say: 'The saint goes round the streets in ten days. There are eight men to carry him and he needs twelve, and the band has asked for its money first. {called} is not worried, {he} says. {He} has said it four times.',
    ways: [men(2, 'Send men to carry the saint', 'They carried him six hours in the heat, and one of them cried, and has asked for it not to be mentioned.'), pay(15, 'Pay the band', 'The band played until two. The tuba went into the harbour, and has been found.')] },
  { key: 'boiler', kinds: ['priest', 'guards'], title: 'A cold winter', short: 'Money for a cold house', say: '{called} is wearing two coats indoors. The boiler went in the first week of the frost, and the man who came to look at it took off his hat.',
    ways: [pay(14, 'Buy a boiler', 'It is a big green one, from a ship. It can be heard in the next street, and nobody complains.')] },
  { key: 'seminary', kinds: ['bishop'], title: 'The new wing', short: 'A gift for the seminary', say: '{called} is building a wing for the seminary. The architect has shown {him} a drawing with trees on it. The trees are extra. {He} thought of you, {he} said, because of your mother.',
    ways: [pay(70, 'Pay for the wing', 'There is a wing, with trees. Your name isn\'t on it, because you were asked and you said no, and that was the right answer.')] },
  { key: 'curate', kinds: ['bishop'], title: 'A young curate', short: 'A young priest out of trouble', say: 'A young curate has lost the Christmas collection at a card table, to people who know people you know. {called} would like it found, and the curate put on a train to somewhere without cards.',
    ways: [pay(45, 'Put the money back', 'The collection was counted again and it was all there, and two dollars over. The curate is in a parish with eleven people and a lake.'), lean('Go and ask for it back', 'You asked for it back, by name, across the table. They had it ready in a bag. They hadn\'t known, they said, and looked at the ceiling.')] },
  // City Hall
  { key: 'fund', kinds: ['mayor', 'council', 'governor'], title: 'The campaign fund', short: 'Something for the campaign', say: 'It costs money to be popular. {called} has posters to print, and a brother who prints them, and the brother wants paying this time.',
    ways: [pay(60, 'Give to the campaign', 'The posters are up. It is a very old photograph. You had a letter of thanks that didn\'t say what for.')] },
  { key: 'niece', kinds: ['council', 'mayor', 'columnist'], title: 'A niece who sings', short: 'An engagement for a niece', say: '{called} has a niece who sings. She has had lessons. She wants a week in front of an audience, with her name outside. {He} would have to come and listen as well.',
    ways: [pay(22, 'Give her a week', 'She sang for a week and the band asked for danger money. {called} wept every night, in the front, for one reason or another.')] },
  { key: 'crowd', kinds: ['mayor', 'governor', 'council'], title: 'A crowd for Thursday', short: 'A crowd, by Thursday', say: '{called} is making a speech on Thursday from the steps, and the last time there were thirty people and a dog. The papers photographed the dog.',
    ways: [men(3, 'Fill the hall', 'There were two thousand of them, and they cheered at the wrong places, but loudly. The dog was seen to.'), pay(32, 'Hire one', 'A dollar a head and a hot lunch. One man cheered so hard that he was offered a job.')] },
  // the papers
  { key: 'trucks', kinds: ['editor'], title: 'Papers in the river', short: 'His delivery trucks left alone', say: 'Three mornings running, {name}\'s papers have gone into the river with the truck behind them. {He} thinks it\'s the other paper. The other paper says it is sorry to hear it.',
    ways: [men(2, 'Put men on the trucks', 'Two men rode in the back with the comics for three weeks. On the first night somebody stepped out into the road, and then stepped back.'), lean('See the other paper about it', 'You had a word with the other paper\'s man. He has moved his boys to another line of work, selling ties.')] },
  { key: 'marker', kinds: ['editor', 'judge', 'columnist', 'tax'], title: 'Eleven slow horses', short: 'Somebody to deal with a marker', say: '{called} has been following a system. It has cost {him} two paydays and {his} watch, and the man who holds the paper has started telephoning the house and asking for {him} by {his} first name.',
    ways: [pay(34, 'Buy the marker', 'You have the marker. You showed it to {him}, and put a match to it, and {he} watched it all the way down to your fingers.'), lean('Tell the bookmaker it\'s paid', 'The bookmaker agrees that it is paid. He asked you when it had been paid, and you told him just now.')] },
  { key: 'copy', kinds: ['editor', 'columnist'], title: 'A thin week', short: 'A story, about anybody', when: (w, m) => rivals(w, m).length > 0, say: 'Nothing has happened. {name} has run the giraffe twice. {He} needs something with a name in it by Friday, and {he} would rather not have to go looking for it on your street.',
    ways: [{ k: 'story', label: 'Give him [rival]', hint: 'Heat for them. They may find out who talked.', done: 'It ran on the front page with a drawing of a hand. [rival] have had to give up a very comfortable restaurant.' }, pay(20, 'Buy a page of advertising', 'There was a full page about a laundry. The laundry has had to open.')] },
  // the courts
  { key: 'son', kinds: ['judge', 'da', 'warden', 'usattorney'], title: 'The boy and the motor car', short: 'A son out of trouble', say: '{called} has a son, and the son had a car, and there was a shop window. The shopkeeper has a neck brace and a cousin who is a lawyer. {He} can\'t be seen to go near it.',
    ways: [pay(38, 'Buy the shopkeeper a window', 'The shopkeeper has a new window, with gold lettering. His neck got better the same afternoon.'), lean('Go and look at the neck', 'You looked at the neck. You both agreed that there was nothing the matter with it.')] },
  { key: 'convict', kinds: ['da'], title: 'Somebody to convict', short: 'A conviction, before the vote', when: (w, m) => rivals(w, m).length > 0, say: '{called} has lost four in a row. In the last one the jury laughed. {He} wants somebody {he} can win with, and {he} isn\'t particular who.',
    ways: [{ k: 'story', label: 'Tell him about [rival]', hint: 'Heat for them. They may find out who talked.', done: '{called} has a new map on the wall, with [rival] all over it, and has stopped looking at yours.' }, pay(48, 'Give to the campaign', 'If {he} can\'t win in court {he} can win in November. {He} says it comes to the same thing.')] },
  { key: 'wedding', kinds: ['clerk', 'guards', 'narcotics'], title: 'A daughter\'s wedding', short: 'Help with a wedding', say: '{name}\'s daughter is marrying a dentist. The dentist has a hundred and forty relations, and they all eat fish. {name} has been doing the sum on the back of an envelope, an empty one.',
    ways: [pay(18, 'Pay for the fish', 'You sent the fish, and a silver tray. You weren\'t asked to come. You were sent a slice of cake in a box, with a ribbon.')] },
  // the prisons
  { key: 'quietyard', kinds: ['warden', 'guards'], title: 'A bad feeling in the mess hall', short: 'A quiet month inside', say: 'They have been banging their cups. {called} has seen it before, and the last time it cost the state a roof. {He} thinks that a word from outside would do more than the hoses.',
    ways: [{ k: 'lean', label: 'Send word inside', done: 'Your word went in with the laundry. They are still banging the cups, but in time, and it is said to be quite good.' }, pay(24, 'Pay for better meat', 'There was beef on Sunday that everybody agreed was beef.')] },
  { key: 'hospital', kinds: ['parole', 'fbi', 'narcotics'], title: 'The hospital bill', short: 'A hospital bill paid', say: '{name}\'s wife has been in St. Clare\'s since the spring, in a room on her own, with a view. {He} goes every evening on the bus. The bus is because of the room.',
    ways: [pay(40, 'Pay the hospital', 'The hospital found that it had made a mistake in its sums. {He} came to see you, and couldn\'t say it, and shook your hand for too long.')] },
];
const DEF = Object.fromEntries(WANTS.map((x) => [x.key, x]));

function loud(w: W, m: Mine, s: Seat): Venue | undefined {
  return venuesOf(w, m.o).filter((v) => v.racket && s.hoods.includes(v.hood) && answersFor(w, m, v) && v.pace !== 'quiet').sort((a, b) => b.heat - a.heat || a.id - b.id)[0];
}

/** The words of a want, with its names in. */
function told(w: W, m: Mine, s: Seat, h: Person, d: WantDef, arg: number | undefined, text: string): string {
  const v = d.key === 'corner' ? w.venues.find((x) => x.id === arg) : undefined, r = d.key === 'corner' ? undefined : w.outfits[arg ?? -1];
  const x = fill(h, text.replace(/\{called\}/g, called(s, h)).replace(/\[place\]/g, v?.name ?? 'the place').replace(/\[rival\]/g, r?.name ?? 'the others'));
  void m;
  return x.replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}
export interface WantView { key: string; title: string; text: string; short: string; due: string; days: number }
export function wantOf(w: W, m: Mine, s: Seat, h: Person): WantView | undefined {
  const x = seeOff(w, s).want, d = x && DEF[x.k];
  return x && d ? { key: x.k, title: d.title, text: told(w, m, s, h, d, x.arg, d.say), short: fill(h, d.short.replace(/\bhis\b/g, '{his}')), due: fmtMonth(x.due), days: x.due - w.day } : undefined;
}

export interface WayView { key: string; label: string; hint: string; price?: number; odds?: string; block?: string }
const leanP = (w: W, m: Mine) => lim(0.4 + skill(m.p, 'nerve') * 0.025 + (m.p.seat ? (m.p.seat.word - 40) / 300 : 0), 0.3, 0.92) as number;
const priceOf = (w: W, s: Seat, x: Way): number => Math.max(cost(w, x.size! * 4), Math.round(payFor(w, s) * x.size! / 40 / 10) * 10);
export function waysFor(w: W, s: Seat): WayView[] {
  const m = mine(w), h = holderOf(w, s), x = h && seeOff(w, s).want, d = x && DEF[x.k];
  if (!m || !h || !x || !d) return [];
  return d.ways.map((y, i) => {
    const label = told(w, m, s, h, d, x.arg, y.label), key = `${y.k}${i}`;
    if (y.k === 'pay') { const n = priceOf(w, s, y); return { key, label, hint: 'Once, and it is remembered longer than an envelope.', price: n, block: short(w, n) }; }
    if (y.k === 'men') { const got = volunteers(w, m, y.n).length; return { key, label, hint: `${y.n === 2 ? 'Two' : 'Three'} of your men are busy with it for three weeks.`, block: got < y.n! ? 'You haven\'t the men to send.' : undefined }; }
    if (y.k === 'lean') return { key, label, hint: 'Nerve. If it goes badly somebody is offended, and he is no better off.'.replace('he is', h.sex === 'f' ? 'she is' : 'he is'), odds: oddsOf(leanP(w, m)) };
    return { key, label, hint: y.hint ?? '' };
  });
}

/** See to it. */
export function seeTo(c: Ctx, s: Seat, key: string): string {
  const { w, rng } = c, m = mine(w), h = holderOf(w, s), o = h && offOf(w, s), x = o?.want, d = x && DEF[x.k];
  if (!m || !h || !o || !x || !d) return 'That has been seen to already.';
  const i = Number(key.slice(-1)), y = d.ways[i], v = waysFor(w, s)[i];
  if (!y || !v) return 'Not that way.';
  if (v.block) return v.block;
  const out = told(w, m, s, h, d, x.arg, y.done), r = d.key === 'corner' ? undefined : w.outfits[x.arg ?? -1];
  if (y.k === 'pay') spend(w, v.price!, `${d.short.replace(/\bhis\b/, 'the')}, for ${nm(h)}`);
  else if (y.k === 'men') for (const q of volunteers(w, m, y.n)) { q.away = { since: w.day, until: w.day + 21, why: 'a job for you', where: 'a job across town' }; (w.upstate ??= []).push(q.id); }
  else if (y.k === 'quiet') { const p = w.venues.find((q) => q.id === x.arg); if (p) { p.pace = 'quiet'; moveSentiment(w, p.hood, m.o.id, 4, 0); } }
  else if (y.k === 'story' && r) { addOutfitHeat(r, 9); if (rng.chance(0.3)) { (r.grudges ??= {})[m.o.id] = (r.grudges[m.o.id] ?? 0) + 14; log(w, `${r.name} have worked out who gave ${called(s, h)} their name.`, s.id); } }
  else if (y.k === 'lean') {
    if (d.key === 'leaned' && r) (r.grudges ??= {})[m.o.id] = (r.grudges[m.o.id] ?? 0) + 8;
    if (!rng.chance(leanP(w, m))) { x.due = Math.min(x.due, w.day + 45); m.p.heat = Math.min(100, (m.p.heat ?? 0) + 4); return anew(c, 'of:badly', ['You went to see to it, and it went badly. There was shouting, and a neighbour with a telephone. It still wants doing.', 'He laughed at you, in front of his wife. It isn\'t done, and now it is harder.', 'You were shown out, and given your hat, and the hat had been sat on. It still wants doing.', 'It might have gone well if his brothers hadn\'t come in. There are five of them. It isn\'t done, and they know your name.']); }
  }
  o.want = undefined;
  o.need = 0;
  warm(w, s, y.k === 'pay' ? 13 : 18);
  remember(w, h.id, m.p.id, { kind: 'esteem', act: 'did_business', w: 8 });
  // the player owed him one, and this was it
  const debt = youOwe(w, h);
  if (debt) settleFavour(c, debt, true, m.p, h, 'saw to something nobody else would');
  else if (!pays(w, m, s)) grantFavour(c, m.p, h, 'small', 'saw to something nobody else would');
  touchHolds();
  log(w, `You saw to it for ${called(s, h)}: ${d.short.replace(/\bhis\b/, 'the').toLowerCase()}.`, s.id);
  return debt ? `${out} ${fill(h, 'That squares what you owed {him}.')}` : out;
}

/** A month goes by for everybody with an office near the player. One of them at most comes to him. */
export function wantsMonthly(c: Ctx, tell: (s: Seat) => void, lost: (s: Seat, h: Person, to?: Outfit) => void) {
  const { w, rng } = c, m = mine(w);
  if (!m) return;
  const st = stateOf(w);
  for (const s of offices(w)) {
    const h = holderOf(w, s);
    if (!h || h.houseId === w.player.houseId) continue;
    const close = near(w, m, s), x = offOf(w, s), on = pays(w, m, s), owing = !!youOwe(w, h);
    if (x.trust > 0 && !on) x.trust = Math.max(0, x.trust - 0.4);
    else if (on && x.trust >= 0 && x.trust < 20) x.trust += 0.5;   // an envelope that always comes is worth something by itself
    else if (x.trust < 0) x.trust = Math.min(0, x.trust + 0.8);
    if (x.loan) repay(c, m, s, h);
    if (x.want && w.day >= x.want.due) {
      const d = DEF[x.want.k], told = x.want.told;
      x.want = undefined; x.need = 45;
      if (on || owing) { warm(w, s, told ? -18 : -7); log(w, `${called(s, h)} asked you for something and you let it go by: ${(d?.short ?? 'a favour').replace(/\bhis\b/, 'the').toLowerCase()}.`, s.id); }
      else warm(w, s, -4);
    }
    // a man who is paid and never listened to finds somebody who listens
    if (s.payroll[m.o.id] !== undefined && s.kin !== m.o.id && stands(w, m, s, h) < 12 && rng.chance(0.4)) {
      const r = rivals(w, m).find((q) => (sour(w, m, q) >= 15 || q.turf.some((k) => s.hoods.includes(k)) || q.cash > 15000) && q.cash > payFor(w, s) * 4);
      delete s.payroll[m.o.id];
      if (r && !has(h, 'honest')) s.payroll[r.id] = payFor(w, s);
      touchHolds();
      log(w, r && !has(h, 'honest') ? `${called(s, h)} has stopped taking your envelope, and started taking one from ${r.name}.` : `${called(s, h)} sent your envelope back.`, s.id);
      lost(s, h, r && !has(h, 'honest') ? r : undefined);
      continue;
    }
    if (!close || x.want) continue;
    if (rivalOwner(w, m, s) && !on && !owing) continue;
    x.need = lim(x.need + rng.int(5, 13) * (on || owing ? 1 : 0.7));
    if (x.need < 62) continue;
    const pool = WANTS.filter((d) => d.kinds.includes(s.kind) && (!d.when || d.when(w, m, s, h)) && coolOn(w, `ow:${s.id}:${d.key}`) <= w.day);
    if (!pool.length) continue;
    if (Object.values(st.d).filter((q) => q.want).length >= 6) continue;
    // something that nobody else has asked him for lately, if there is anything
    const other = pool.filter((d) => coolOn(w, `ow:${d.key}`) <= w.day), d = rng.pick(other.length ? other : pool);
    const arg = d.key === 'corner' ? loud(w, m, s)?.id : ['leaned', 'copy', 'convict'].includes(d.key) ? rivals(w, m)[0]?.id : undefined;
    x.want = { k: d.key, since: w.day, due: w.day + rng.int(75, 110), arg };
    cool(w, `ow:${s.id}:${d.key}`, 900); cool(w, `ow:${d.key}`, 730);
    if ((on || owing) && w.day - (st.asked ?? -999) >= 50) { st.asked = w.day; x.want.told = true; tell(s); }
  }
}

function repay(c: Ctx, m: Mine, s: Seat, h: Person) {
  const { w } = c, x = offOf(w, s), l = x.loan!;
  const purse = m.o.cash + Math.max(0, m.o.clean);
  if (purse >= l.per) { const d = Math.min(l.per, Math.max(0, m.o.cash)); m.o.cash -= d; m.o.clean -= l.per - d; (w.ledger ??= []).push({ day: w.day, line: 'the pension fund, a payment', amount: -l.per }); if (--l.left <= 0) { x.loan = undefined; warm(w, s, 8); log(w, `The pension fund has been paid back. ${called(s, h)} shook your hand and counted ${h.sex === 'f' ? 'her' : 'his'} fingers.`, s.id); } }
  else { warm(w, s, -9); log(w, `A payment to the pension fund was missed. ${called(s, h)} says there are widows in it.`, s.id); }
}
