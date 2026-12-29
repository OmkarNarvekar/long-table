// The Morning Paper, down the right of the screen (sim/paper/). It must never tell the player what he has just been told, never let
// something that runs by itself crowd it, never let one part push another off the page, and never give away who did it.
// Part A tries each rule on a clean page. Part B is a year inside with the rounds on, which used to write 700 lines. Part C plays a
// soldier and a boss for two years and reads every page. Part D is a save from before there were any marks.
// Part E reads the source for a kind of news that nobody has named.
// Usage: npx tsx src/headless/paper.ts [seed=4242] [base|v2]
import { readdirSync, readFileSync } from 'node:fs';
import { SimHost } from '../sim/host';
import { opening, paper, paperMore, paperView, readAlready, tally } from '../sim/paper';
import { KINDS } from '../sim/paper/kinds';
import { jail } from '../sim/prison';
import { nm } from '../sim/text';
import type { ChronicleEntry, World } from '../sim/types';
import type { PaperItem, PaperMore, PaperView } from '../sim/viewtypes';
import { installV2 } from '../sim/v2';
import { chron, isAlive, remember, writing } from '../sim/world';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), edition = process.argv[3] ?? 'base';
if (edition === 'v2') installV2();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();

// ---------------------------------------------------------------- reading a page

const items = (p: PaperView): PaperItem[] => [...(p.lead ? [p.lead] : []), ...p.parts.flatMap((x) => x.items)];
const all = (p: PaperView): PaperItem[] => items(p).flatMap((x) => [x, ...(x.more ?? [])]);
/** Every word that is there before anything is unfolded. */
const words = (p: PaperView) => [p.stop?.text, p.lead?.line, p.lead?.text, ...p.parts.flatMap((x) => [x.title, ...x.items.map((i) => `${i.line} ${i.when} ${i.tag ?? ''}`), x.also, x.none]), ...p.runs.map((r) => `${r.label} ${r.line}`)].filter(Boolean).join(' ').split(/\s+/).length;
const page = (w: World) => paperView(w)!;

function start(path = 'soldier') {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path, heritage: 'italian' } as never });
  return { host, w: host.w!, c: host.c! };
}
/** Every run of ten words in what the letters have said, and in the reply to each, with the letter: enough to know the same telling by. */
const read = new Map<string, { said: string; day: number }>();
const tens = (s: string) => { const l = s.toLowerCase().match(/[\p{L}\p{N}’']+/gu) ?? []; return l.slice(9).map((_, i) => l.slice(i, i + 10).join(' ')); };
/** The letter that has lately said what a clipping opens with: the same words, about the same people and places. */
const saidBy = (text: string, now: number) => { const s = opening(text, 400), names = s.match(/\p{Lu}[\p{L}’']+/gu) ?? []; return tens(s).map((t) => read.get(t)).find((l) => l && now - l.day <= 45 && names.every((n) => l.said.includes(n))); };
/** Answers whatever is waiting the way somebody would who only wants to get on. */
function clear(host: SimHost) {
  const w = host.w!;
  for (let g = 0; w.pending.length && g < 60; g++) {
    const d = w.pending[0], o = d.options.find((x) => !x.off) ?? d.options[0], text = d.text;
    if (!o) { w.pending.shift(); continue; }
    const said = `${text} ${host.command({ c: 'decide', id: d.id, key: o.key }) || ''}`;
    for (const t of tens(said)) read.set(t, { said, day: w.day });
  }
  if (w.player.talk) host.command({ c: 'talk_close' });
  if (w.player.room) host.command({ c: 'room', op: 'close' });
  if (w.player.pen?.hour) { host.command({ c: 'pen', key: 'leaveit' } as never); host.command({ c: 'pen', key: 'in' } as never); }
  for (let i = 0; edition === 'v2' && i < 30 && host.query({ q: 'ext', page: 'outing' } as never); i++) host.command({ c: 'ext', act: 'outing', arg: 'back' } as never);
}
const live = (host: SimHost, days: number, each: () => void = () => {}) => {
  const w = host.w!;
  for (let i = 0; i < days && isAlive(w.people[w.player.charId]); i++) { if (w.player.rounds?.halt) host.command({ c: 'pause', paused: false }); host.step(1); clear(host); each(); }
};

// ---------------------------------------------------------------- A. the rules, one at a time

console.log(`A. the rules, one at a time (${edition})`);
{
  const { host, w } = start();
  live(host, 40);
  const me = w.people[w.player.charId], strangers = Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && p.houseId !== me.houseId && p.outfitId !== me.outfitId);
  const brother = Object.values(w.people).find((p) => isAlive(p) && p.houseId === me.houseId && p.id !== me.id)!;
  const clean = () => { w.chronicle.length = 0; };
  const put = (text: string, more: Partial<ChronicleEntry> = {}) => chron(w, { kind: 'action', text, people: [me.id], houses: [me.houseId], weight: 1, public: false, ...more });
  const has = (s: string) => all(page(w)).some((x) => x.text.includes(s)), below = (s: string) => (paperMore(w, 'did').items ?? []).some((x) => x.text.includes(s));

  clean();
  writing('told', () => put('You bought a hat for the bishop.'));
  say(!has('hat for the bishop') && below('hat for the bishop') && page(w).did === 1, 'what a button told him is under "What you did", and is not news');
  writing('told', () => put('A great man was shot at your table.', { weight: 4, public: true }));
  say(has('A great man was shot'), 'something big makes the paper, whoever told him first');
  writing('told', () => put('You told the table that it was your decision, and it was.', { weight: 3 }));
  writing('told', () => put(`${nm(strangers[5])} has lost his ward.`, { people: [strangers[5].id], houses: [], weight: 2, public: true }));
  say(!has('it was your decision') && below('it was your decision'), 'a private matter does not, whatever its weight');
  say(!has('lost his ward') && !below('lost his ward'), 'and what a letter said about the city is neither news nor his doing');

  clean();
  for (const n of ['Rossi', 'Bianchi', 'Verdi', 'Neri']) writing('told', () => put(`You sat down with ${n} at the wedding.`));
  writing('told', () => put('You bought a round.')); w.day += 3; writing('told', () => put('You bought a round.')); w.day -= 3;
  const mine = paperMore(w, 'did').items ?? [];
  say(mine.length === 2 && page(w).did === 2 && mine.some((x) => x.more?.length === 3), 'four people at one wedding are one line under "What you did", and so is the same thing twice', mine.map((x) => `${x.line} +${x.more?.length ?? 0}`).join(' | '));

  clean();
  const day = w.day;
  put(`${nm(brother)} asked you for the keys to the store.`, { people: [brother.id, me.id], weight: 3 });
  put('Your aunt has a new hat.', { people: [me.id], weight: 1 });
  readAlready(w, { day, text: `There was a knock. ${nm(brother)} wanted the keys, and he had his hat in his hand.` });
  say(!has('keys to the store') && has('a new hat'), 'once he has answered the letter, what was written of it the same day is old news');
  put('The Dock Street men and the Tallow Street men are at war over what somebody\'s brother did, and what somebody\'s father will not forget.', { kind: 'war', people: [], houses: [], weight: 4, public: true });
  put('The Tallow Street men have taken a lease on a bakery, and nobody knows what they want with the ovens.', { kind: 'outfit', people: [], houses: [], weight: 4, public: true });
  put(`${nm(strangers[2])} took ${nm(me)} by the collar in front of four people.`, { kind: 'slap', people: [strangers[2].id, me.id], weight: 2, public: true });
  readAlready(w, { day, text: `${nm(strangers[2])} looks at your hand as if there was something on it.` });
  say(!has('by the collar'), 'and so is what was done to him in front of people, when the letter was about that');
  readAlready(w, { day, text: 'January 1921. The Tallow Street men and the Dock Street men are at war over what somebody\'s brother did, and what somebody\'s father will not forget. You will want to move your mother.' });
  say(!has('will not forget') && has('a lease on a bakery'), 'and so is what the whole city was told in the same words, whichever name came first');
  const [groom, bride, other] = strangers.slice(20, 23), public2 = { houses: [], weight: 2, public: true };
  put(`${nm(groom)} married ${nm(bride)} at St. Lucy's, and nobody fell in the fountain.`, { kind: 'wedding', people: [groom.id, bride.id], ...public2 });
  put(`${nm(groom)} and ${nm(other)} have bought a boat between them.`, { kind: 'outfit', people: [groom.id, other.id], ...public2 });
  readAlready(w, { day, text: `There was a card with a bell on it. ${bride.first} is marrying ${nm(groom)} on Sunday.`, ctx: { host: other.id + 1, groom: groom.id, bride: bride.id } });
  say(!has('in the fountain') && has('bought a boat'), 'and so is the wedding that the letter asked him to, but not what else the groom has been doing');

  clean();
  const axes = 'The axes are still in their brown paper.';
  put(`That's settled. ${axes} You were on the right side of it.`, { kind: 'notice' });
  put(`${axes} The back rooms are as they were.`, { kind: 'raid', people: [], ...public2 });
  const once = items(page(w));
  for (const s of ['A dentist was robbed on the stairs of his own house.', 'A bakery was robbed on the avenue in the rain.']) put(`${s} Nobody on the street had seen anything at all.`, { kind: 'score', people: [], ...public2 });
  say(once.length === 1 && once[0].more?.length === 1, 'the same news as a letter that was handed over and as a clipping is one story', once.map((x) => `${x.line} +${x.more?.length ?? 0}`).join(' | '));
  say(items(page(w)).length === 3, 'and two robberies that nobody saw are two');

  clean();
  const poor = strangers.filter((p) => p.houseId !== me.houseId).slice(23, 27), was = w.troubles, word = () => page(w).runs.find((r) => r.key === 'word')?.line;
  // (nobody has told him about the first of them)
  w.troubles = poor.map((p, i) => ({ id: 900000 + i, kind: 'rent', who: p.id, cost: 10, v: 0, since: w.day - i, due: w.day + 20, heard: i !== 0 }));
  put(`Word about ${nm(poor[1])} got as far as your kitchen. He is two months behind.`, { kind: 'trouble', head: `${poor[1].first} ${poor[1].last}: two months behind on the rent`, people: [poor[1].id], houses: [poor[1].houseId, me.houseId] });
  say(word() === poor.slice(1, 3).map((p) => `${p.first} ${p.last}: two months behind on the rent.`).join(' ') && !has('as far as your kitchen') && paperMore(w, 'run:word').rows?.length === 1, 'whoever he has heard is in trouble is on one line, the newest two by name, with what he heard in its log', word());
  w.troubles = []; w.day += 3; put(`${nm(poor[1])} has been put out on the sidewalk, with the beds.`, { kind: 'trouble', people: [poor[1].id], houses: [poor[1].houseId, me.houseId] });
  const lost = word(); w.day += 20;
  say(!!lost?.includes('on the sidewalk') && !word() && !has('on the sidewalk'), 'it says what became of him, for a while, and then it is gone', lost);
  w.day -= 23; w.troubles = was;

  clean();
  const n = w.chronicle.length;
  writing('quiet', () => { for (let i = 0; i < 40; i++) put(`You walked the yard, lap ${i}.`); });
  say(w.chronicle.length === n, 'what goes on by itself keeps its own log and writes nothing here');
  writing('quiet', () => put('He was found behind the laundry.', { weight: 3, public: true }));
  say(has('behind the laundry'), 'unless it is something that the street would hear of');
  let thrown = false; try { writing('quiet', () => { throw new Error('x'); }); } catch { thrown = true; }
  put('Your mother sent a cake.');
  say(thrown && has('sent a cake'), 'and it is news again as soon as that is over, even when it breaks');

  clean();
  put(`${nm(strangers[0])} was shot at the opera.`, { kind: 'murder', people: [strangers[0].id], houses: [], weight: 4, public: true });
  for (let i = 0; i < 30; i++) put(`Cousin number ${i} came to dinner and stayed.`);
  for (let i = 0; i < 30; i++) put(`Pushcart ${i} was sold.`, { people: [strangers[1 + (i % 20)].id], houses: [], weight: 2, public: true });
  const p = page(w), home = p.parts.find((x) => x.key === 'home')!, town = p.parts.find((x) => x.key === 'town')!;
  say(home.items.length <= 4 && town.items.length <= 3, 'sixty things in a day still fit the page', `${home.items.length} close to home, ${town.items.length} about town`);
  say(!!p.lead?.line.includes('killed') && p.lead.text.includes('at the opera'), 'the killing is still at the head of it', p.lead?.line);
  say(!!home.also && !!town.also, 'and what there was no room for is counted', `${home.also} | ${town.also}`);
  say(paperMore(w, 'home').items!.length > 5, 'and can be unfolded');
  w.day += 40;
  say(!!page(w).lead || items(page(w)).some((x) => x.text.includes('at the opera')), 'forty days later the killing is there and the dinners are gone', `${items(page(w)).length} on the page`);
  say(!has('came to dinner'), 'no dinners');
  w.day -= 40;

  clean();
  put(`${nm(strangers[3])} was found in the river.`, { kind: 'murder', people: [strangers[3].id, brother.id], houses: [], weight: 3, public: true });
  const x = all(page(w)).find((y) => y.text.includes('in the river')), where = (s: string) => page(w).parts.find((p) => p.items.some((i) => i.text.includes(s)))?.key ?? (page(w).lead?.text.includes(s) ? 'lead' : 'nowhere');
  say(!!x && !x.tag && !x.who!.some((r) => r.id === brother.id), 'it never lets on that his own brother did it', x ? `tag ${x.tag ?? 'none'}` : 'missing');

  clean();
  for (const [k, t] of [['murder', 'was killed on the steps.'], ['funeral', 'was buried on a Tuesday.'], ['notice', 'left a widow and a truck.']]) put(`${nm(strangers[4])} ${t}`, { kind: k, people: [strangers[4].id], houses: [], weight: k === 'murder' ? 3 : 2, public: true });
  const one = items(page(w)).filter((y) => y.text.includes(nm(strangers[4])));
  say(one.length === 1 && one[0].more?.length === 2, 'a killing, the funeral and the notice are one line with the rest under it', `${one.length} line, ${one[0]?.more?.length ?? 0} under it`);

  clean();
  const o = me.outfitId !== null ? w.outfits[me.outfitId] : undefined, man = Object.values(w.people).find((p) => isAlive(p) && o && p.outfitId === o.id && p.id !== me.id && p.houseId !== me.houseId && p.id !== o.boss);
  if (o && man) {
    put(`${o.name[0].toUpperCase()}${o.name.slice(1)} has nothing left on the pier.`, { kind: 'war', people: [], houses: [], weight: 2, public: true });
    man.died = w.day; put(`${nm(man)} was found in a trunk.`, { kind: 'murder', people: [man.id], houses: [], weight: 2, public: true });
    const dead = page(w).parts.flatMap((p) => p.items).find((i) => i.text.includes('in a trunk'));
    say(where('nothing left on the pier') === 'home' && where('in a trunk') === 'home' && !!dead?.tag, 'ground his own outfit has lost, and a man of his who is dead, are close to home, and it says who he was', `${where('nothing left on the pier')}, ${where('in a trunk')}, ${dead?.tag ?? 'no tag'}`);
    man.died = undefined;

    clean();
    put(`Two outfits that he has nothing to do with have made peace at a hotel. ${nm(strangers[10])} paid for the rooms.`, { kind: 'sitdown', people: [strangers[10].id], houses: [], weight: 4, public: true });
    put(`${o.name[0].toUpperCase()}${o.name.slice(1)} has nothing left in the Flats.`, { kind: 'war', people: [], houses: [], weight: 3, public: true });
    for (let i = 0; i < 6; i++) put(`Cousin number ${i} came to dinner and stayed.`);
    const own = page(w), rows = own.parts.find((x) => x.key === 'home')!.items.length;
    say(!!own.lead?.text.includes('nothing left in the Flats') && rows === 3, 'what he has lost comes before the peace of strangers, and takes one of the four lines of its part', `${own.lead?.line}, and ${rows} under it`);
  }

  clean();
  put(`Somebody emptied a loft on the avenue, and ${nm(brother)} was seen that night with a new coat.`, { kind: 'score', head: 'Fur loft emptied', people: [brother.id], houses: [], weight: 2, public: true });
  put(`There was a peace dinner. ${nm(strangers[16])} and ${nm(me)} embraced at the door.`, { kind: 'sitdown', head: 'Peace at last', people: [strangers[16].id, me.id], houses: [me.houseId], weight: 2, public: true });
  const rival = Object.values(w.outfits).find((x) => !x.dissolved && x.id !== me.outfitId && isAlive(w.people[x.boss!]) && x.name.includes(w.people[x.boss!].last)), chief = rival && w.people[rival.boss!];
  if (rival && chief) {
    remember(w, me.id, chief.id, { kind: 'wound', act: 'beat_me', w: 90 });
    put(`${nm(chief)} was sent a cake by the harbour police.`, { kind: 'sitdown', head: `Trouble at the pier for ${rival.name}`, people: [chief.id], houses: [], weight: 2, public: true });
  }
  const tags = page(w).parts.find((x) => x.key === 'home')!.items.map((i) => `${i.line}: ${i.tag ?? 'no tag'}`).sort().join(' | ');
  say(/Fur loft emptied: (your \w+|[^|]*, your \w+,) is in the story/.test(tags) && tags.includes('Peace at last: no tag'), 'when a line doesn\'t name whoever brings it close to home, it says that he is in the story', tags);
  if (rival && chief) say(tags.includes(`for ${rival.name}: ${nm(chief)}, `), 'and an outfit that is called after somebody is not him', chief.last);
  clean();
  put(`${nm(brother)} was married at St. Lucy's, and the band played until the police asked them politely to stop.`, { kind: 'wedding', head: `The ${brother.last}s and the Whitlocks are family now`, people: [brother.id], houses: [], weight: 2, public: true });
  const wed = page(w).parts.find((x) => x.key === 'home')!.items[0];
  say(!!wed?.tag?.endsWith(' is in the story'), 'and neither is a whole family', wed ? `${wed.line}: ${wed.tag}` : 'missing');

  clean();
  const dead = strangers[17], far = 'The bells rang for early Mass, and the baker had his shutters half up. '.repeat(4);
  put(`${far}The man in the doorway was ${nm(dead)}. ${'Nobody on the street had heard a thing. '.repeat(6)}`, { kind: 'murder', head: `${dead.first} ${dead.last} killed`, people: [dead.id], houses: [], weight: 5, public: true });
  const lead = page(w).lead;
  say(!!lead?.brief?.includes(nm(dead)) && !!lead.cut && lead.brief.length < lead.text.length, 'as much of the lead story is shown as it takes to come to whoever is in the headline', lead ? `${lead.brief?.length} of ${lead.text.length}` : 'no lead');
  clean();
  put(`${nm(dead)} was shot at the opera, in a box he had not paid for. The tenor went on to the end of the act.`, { kind: 'outfit', people: [dead.id], houses: [], weight: 5, public: true });
  const plain = page(w).lead;
  say(!!plain && !plain.headed && plain.brief === 'The tenor went on to the end of the act.' && !plain.cut, 'and what the headline has said is not said again under it', plain ? `${plain.line} | ${plain.brief}` : 'no lead');

  clean();
  const boss = strangers[14], heir = strangers[15];
  put(`${nm(boss)} was shot in a barber's chair.`, { kind: 'murder', people: [boss.id], houses: [], weight: 5, public: true, day: w.day - 5 });
  put('There is blood now between the two families. The old people have stopped going to the same church.', { kind: 'feud', about: boss.id, head: 'Blood between them', people: [], houses: [], weight: 4, public: true, day: w.day - 5 });
  put(`${nm(heir)} sits in ${nm(boss)}'s chair now.`, { kind: 'succession', outfit: 99998, about: boss.id, head: `${nm(heir)} takes ${nm(boss)}'s chair`, people: [heir.id, boss.id], houses: [], weight: 5, public: true });
  const chair = items(page(w));
  say(chair.length === 1 && chair[0].more?.length === 2, 'a boss killed, the blood over him and whoever has his chair are one story', chair.map((x) => `${x.line} +${x.more?.length ?? 0}`).join(' | '));

  clean();
  const foe = strangers.find((p) => p.outfitId !== null && (p.rank === 'soldier' || p.rank === 'associate'));
  if (foe) {
    remember(w, me.id, foe.id, { kind: 'wound', act: 'beat_me', w: 90 });
    put(`${nm(foe)} was pulled off a ferry.`, { kind: 'murder', people: [foe.id], houses: [], weight: 2, public: true });
    const tag = all(page(w)).find((x) => x.text.includes('off a ferry'))?.tag ?? 'no tag';
    say(/no friend of yours/.test(tag) && tag.includes(w.outfits[foe.outfitId!].name), 'somebody he can\'t stand is close to home, and it says so, and whose man he is', tag);
  }

  clean();
  for (let i = 0; i < 3; i++) put('The bakery on the corner is on fire.', { kind: 'fire', people: [], houses: [], weight: 2, public: true, day: w.day - i * 5 });
  for (const s of strangers.slice(6, 8)) put(`${nm(s)} sits in the chair now.`, { kind: 'succession', head: `${nm(s)} takes the chair`, people: [s.id], houses: [], outfit: 99999, weight: 2, public: true });
  for (const s of strangers.slice(8, 13)) put(`${nm(s)} was beaten behind the market.`, { kind: 'beating', people: [s.id], houses: [], weight: 2, public: true });
  const lines = page(w).parts.find((x) => x.key === 'town')!.items.map((i) => i.line);
  say(lines.filter((l) => l.includes('on fire')).length <= 1 && lines.filter((l) => l.includes('takes the chair')).length === 1 && lines.filter((l) => l.includes('beaten')).length <= 2, 'the same words again, and one boss after another in one chair, are one line, and no more than two of a kind', lines.join(' | '));
  clean();
  put(`${nm(strangers[9])} is said to be looking for a house.`, { kind: 'outfit', people: [strangers[9].id], houses: [], weight: 1, public: true });
  say(!page(w).parts.some((p) => p.also), 'small talk with nothing over it is not even counted');

  clean();
  let on = true;
  paper.hire({ key: 'check', label: 'The check', tip: 'Only here for the check.', owns: ['check_kind'], line: () => (on ? 'It is running.' : undefined), stop: () => (on ? 'It has stopped.' : undefined), log: () => [{ head: 'Jan 1', text: 'It ran.' }], page: { key: 'house', label: 'The House' } });
  put('The check did something again.', { kind: 'check_kind', weight: 2 });
  const q = page(w);
  say(!has('did something again') && q.runs.some((r) => r.key === 'check' && r.line === 'It is running.'), 'a new mechanic hires itself a line from outside, and its clippings stay off the page');
  say(q.stop?.text === 'It has stopped.' && paperMore(w, 'run:check').rows?.length === 1, 'and can stop the clock, say why, and show its log');
  on = false;
  say(!page(w).runs.some((r) => r.key === 'check') && !page(w).stop, 'and is gone from the page when it is over');
  let halt = false;
  paper.hire({ key: 'check2', label: 'The other check', tip: 'Only here for the check.', line: () => undefined, stop: () => (halt ? 'Look at this.' : undefined), goOn: () => { halt = false; } });
  clear(host); host.command({ c: 'speed', speed: 5 }); halt = true; host.frame(400);
  const at = w.day; clear(host); for (let i = 0; i < 5; i++) host.frame(400);
  say(host.summary()!.paused && w.day === at && !!page(w).stop, 'when it stops the clock, the clock stays stopped');
  host.command({ c: 'pause', paused: false });
  say(!page(w).stop && !host.summary()!.paused, 'and starting the clock again is all it takes to put it away');
  const mr = opening('Mr. Rossi took his whole family to St. Agatha’s. They stayed.');
  say(mr === 'Mr. Rossi took his whole family to St. Agatha’s', 'a line stops at the end of a sentence and not at "Mr."', mr);
  const cry = opening('You answered, “Tell it to me again from the beginning. I liked the part with the goat.” He did.');
  say(cry === 'You answered, “Tell it to me again from the beginning”', 'and what somebody says is in quotation marks at both ends, wherever it stops', cry);
  const left = [tally(['raid', 'raid', 'wedding', 'nobody_knows']), tally(['raid', 'wedding', 'birth']), tally(['raid', 'raid', 'wedding', 'birth', 'fire', 'fire'])];
  say(left.join(' | ') === 'two raids, a wedding and one other | a raid, a wedding and a birth | two raids, two fires and two others', 'what is left over is counted in words, two kinds at the most and the rest together', left.join(' | '));
}

// ---------------------------------------------------------------- B. a year inside

console.log(`B. a year inside, with the rounds on (${edition})`);
{
  const { host, w, c } = start();
  live(host, 40);
  jail(c, w.people[w.player.charId], 4, 'a payroll robbery');
  host.command({ c: 'rounds', on: true } as never);
  const seen = new Map<number, ChronicleEntry>(), from = w.nextId;
  let most = 0, longest = 0, days = 0, ran = 0, troubled = 0; const shown = new Set<string>(), lines = new Set<string>();
  live(host, 365, () => {
    for (let i = w.chronicle.length - 1; i >= 0 && w.chronicle[i].id >= from; i--) seen.set(w.chronicle[i].id, w.chronicle[i]);
    if (!w.people[w.player.charId].inside || w.day % 5) return;
    const p = page(w); days++; most = Math.max(most, items(p).length); longest = Math.max(longest, words(p));
    if (p.runs.some((y) => y.key === 'word')) troubled++;
    const r = p.runs.find((y) => y.key === 'rounds'); if (r) { ran++; lines.add(r.line); lint(slips, 'rounds', r.line); }
    for (const y of all(p)) shown.add(y.text);
  });
  const did = w.player.rounds?.log.filter((e) => e.a || e.p).length ?? 0, small = [...seen.values()].filter((e) => e.kind === 'action' && !e.told).length;
  say(did > 50, 'the rounds did a year\'s work', `${did} days in the log`);
  say(small <= 40, 'and wrote next to nothing in the city\'s record', `${small} small lines, where there used to be seven hundred`);
  say(ran >= days * 0.8, 'they have one line on the page all the while', `${ran} of ${days} pages, ${lines.size} wordings`);
  say(most <= 7, 'the page never has more than seven stories on it', `${most} at the most`);
  say(longest <= 260, 'and never more than 260 words before anything is unfolded', `${longest} at the most`);
  say(!troubled, 'and he isn\'t asked to think about anybody\'s rent, when he can do nothing for them in there');
  const log = (paperMore(w, 'run:rounds').rows ?? []).map((r) => r.text);
  say(![...shown].some((t) => log.some((l) => l.length > 20 && t.includes(l))), 'nothing out of their log is on it');
}

// ---------------------------------------------------------------- C. two years outside, as a soldier and as a boss

const unknown = new Map<string, number>();
for (const as of ['soldier', 'boss', 'handed over'] as const) {
  console.log(`C. two years as ${as === 'handed over' ? 'a boss with everything handed over' : `a ${as}`} (${edition})`);
  read.clear();
  const { host, w } = start();
  live(host, 20);
  if (as !== 'soldier') host.command({ c: 'cheat', cmd: { op: 'rank', rank: 'boss' } } as never);
  if (as === 'boss') { clear(host); host.command({ c: 'cheat', cmd: { op: 'war' } } as never); }
  if (as === 'handed over') host.command({ c: 'delegate', set: { table: true, street: true, war: true, commission: true, factions: true, notices: true, seats: true, law: true } } as never);
  const bad: string[] = [], pages = { n: 0, words: 0, most: 0, blank: 0, ms: 0, cut: 0, lines: 0 };
  const known = new Set<string>(), cuts: string[] = [];
  live(host, 730, () => {
    if (w.day % 6) return;
    const t = performance.now(), p = page(w); pages.ms += performance.now() - t;
    const n = words(p), list = all(p), by = new Map(w.chronicle.slice(-600).map((e) => [e.id, e]));
    pages.n++; pages.words += n; pages.most = Math.max(pages.most, n); if (!items(p).length) pages.blank++;
    const ids = list.map((x) => x.id);
    if (new Set(ids).size !== ids.length) bad.push(`the same clipping twice on ${host.summary()!.dateLong}`);
    for (const x of list) {
      const e = by.get(x.id);
      if (e?.told) bad.push(`told already: ${x.text.slice(0, 70)}`);
      if (e && !KINDS[e.kind]) unknown.set(e.kind, (unknown.get(e.kind) ?? 0) + 1);
      if (!x.line.trim() || x.line.length > 110) bad.push(`a line of ${x.line.length} letters: ${x.line.slice(0, 80)}`);
      if (known.has(`${x.id}`)) continue;
      if (saidBy(x.text, w.day)) bad.push(`a letter had said it already: ${x.line}`);
      known.add(`${x.id}`); pages.lines++; if (x.line.endsWith('…')) { pages.cut++; cuts.push(x.line); }
      lint(slips, 'line', x.line); if (/[—–]/.test(x.line)) bad.push(`a dash: ${x.line}`);
    }
    for (const s of [...p.parts.flatMap((y) => [y.also, y.none]), ...p.runs.map((r) => r.line), p.stop?.text]) if (s) lint(slips, 'page', s);
    for (const y of p.parts) for (const z of (paperMore(w, y.key) as PaperMore).items ?? []) if (ids.includes(z.id)) bad.push(`in the news and in what there was no room for: ${z.line}`);
  });
  say(!bad.length, `${pages.n} pages read`, bad.length ? `${bad.length} wrong` : `${Math.round(pages.words / pages.n)} words on average, ${pages.most} at the most, ${(pages.ms / pages.n).toFixed(1)} ms each`);
  for (const b of [...new Set(bad)].slice(0, 6)) console.log('    e.g.', b);
  say(pages.words / pages.n <= 170, 'a page can be taken in at a glance', `${Math.round(pages.words / pages.n)} words`);
  say(pages.cut <= pages.lines * 0.08, 'nearly every line is whole', `${pages.cut} of ${pages.lines} cut short`);
  if (process.env.CUTS || pages.cut > pages.lines * 0.08) for (const t of cuts) console.log('    cut:', t);
}
say(!unknown.size, 'every kind of news has a name in paper/kinds.ts', [...unknown].map(([k, n]) => `${k} ${n}`).join(', '));

// ---------------------------------------------------------------- D. a save from before

console.log(`D. a save from before the marks (${edition})`);
{
  const { host, w } = start();
  live(host, 30);
  const me = w.people[w.player.charId];
  for (let i = 0; i < 60; i++) chron(w, { kind: 'action', text: `You made your rounds of the yard, time ${i}.`, people: [me.id], houses: [me.houseId], weight: 1, public: false });
  const old = JSON.parse(JSON.stringify(host.query({ q: 'save' }))) as World;
  for (const e of old.chronicle) delete e.told;
  const next = new SimHost(); next.load(old);
  say(!all(page(next.w!)).some((x) => x.text.includes('rounds of the yard')), 'an old save opens on a clean page', `${items(page(next.w!)).length} stories`);
}

// ---------------------------------------------------------------- E. every kind has a name

console.log(`E. the names of things (${edition})`);
{
  /** What the player did himself, and what was done in his name, is never counted among the news. */
  const his = new Set(['cheat', 'choice', 'delegated']), nameless = new Map<string, string>();
  for (const f of readdirSync('src/sim', { recursive: true }) as string[]) {
    if (!f.endsWith('.ts') || (edition === 'base' && f.startsWith('v2'))) continue;
    const s = readFileSync(`src/sim/${f}`, 'utf8');
    for (const m of s.matchAll(/\bchron\(/g)) {
      const from = m.index! + m[0].length;
      let at = from, deep = 1;
      while (deep && at < s.length) { deep += s[at] === '(' ? 1 : s[at] === ')' ? -1 : 0; at++; }
      for (const [, k] of (/\bkind: ([^,]+)/.exec(s.slice(from, at))?.[1] ?? '').replace(/[!=]== '\w+'/g, '').matchAll(/'([a-z_]+)'/g)) if (!KINDS[k] && !his.has(k)) nameless.set(k, f);
    }
  }
  say(!nameless.size, 'every kind of news that is written anywhere has a name in paper/kinds.ts, or from paper.knows', [...nameless].map(([k, f]) => `${k} in ${f}`).join(', '));
}

if (report(slips)) failures++;
if (failures) { console.log(`\npaper: ${failures} FAILED`); process.exit(1); }
console.log('\npaper: all well');
