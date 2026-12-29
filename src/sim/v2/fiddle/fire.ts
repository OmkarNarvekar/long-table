// A fire that he set himself, for the insurance. Before it he can carry something out. He'll want to: it's his whole life in there. And
// whatever he carries out leaves a gap on the wall, and somebody from the insurance comes three times and looks at the gaps. Nobody ever
// tells him to see who's upstairs.
import { evOpt as opt } from '../../events';
import { die } from '../../life';
import { jail } from '../../prison';
import { He, he, him, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, cap, era, isAlive, lim, me, P, pay, raise, skill, $, type Ctx, type Person, type World, type Z } from '../kit';
import { close, tradeOf, worth } from '../honest/shop';
import { allGlad, did, honestOf, jotShop, shopAt, side } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { SAVE, SAVED } from './data/saved';
import { cheated, fiddleNow, fiddleOf, kinOfHis, neighbour, OfAFiddle, type Fiddle } from './kit';
import { hurt, targets } from './strike';
import type { FireV2 } from './types';

const fireOf = (w: World): FireV2 | undefined => fiddleOf(w)?.fire;
const CARRY = 3;

// ---------------------------------------------------------------- the night

interface N { f: FireV2; s: ShopV2 }
export const NIGHT = new OfAFiddle<N>('v2_f_tonight', {
  stamp: 'HALF PAST ONE', art: 'fire', size: 0.8, mood: 'dark', title: (_s, { f }) => (f.took.length ? 'You\'re still in the shop' : 'You\'ve let yourself in, and you haven\'t put the light on'),
  words: ({ w }, { f, s }) => `${f.said.at(-1) ?? `There's paraffin in the can by the back door, and nobody on the street. You know where everything is in ${s.name}. You could walk round it with your eyes shut, and you more or less are.`}\n\n${f.took.length ? `You're carrying ${f.took.length === 1 ? 'one thing' : f.took.length === 2 ? 'two things' : 'as much as you can'}. ` : ''}Somebody from the insurance will come and look at what's left. It would come to about ${$(f.pays)}.${f.warned === undefined ? '\n\nThere\'s a stair at the back that goes up to the room over the shop. You let it, sometimes, by the week.' : ''}${w.day % 2 ? ' A tram goes by, empty, with all its lights on.' : ''}`,
  choices: ({ w }, { f, s }) => [
    ...(f.took.length < CARRY ? SAVED.filter((x) => !f.took.includes(x.key) && (!x.is || x.is(w, s))).map((x) => opt(x.key, x.label(w, s), x.hint)) : []),
    ...(f.warned === undefined ? [opt('up', 'Go up the stair and look', 'It\'s let by the week. You can\'t remember which week it is.')] : []),
    opt('light', 'Light it', f.took.length ? 'Then lock the door behind you, the way you always do.' : 'With everything in it.'), opt('home', 'Put the can back, and go home', 'Nobody would ever know.'),
  ],
  auto: 'home',
  chosen: (st, { f, s }, k) => {
    const { w, rng, c } = st;
    if (k === 'home') { fiddleNow(w).fire = undefined; return 'You washed your hands twice. In the morning you opened at the usual time. The first one in said that it smelled of paraffin, and you said that you\'d been doing the floor.'; }
    if (k === 'up') {
      f.warned = true; const p = P(w, f.upstairs);
      f.said.push(p ? `There's somebody asleep up there, with a coat over the blanket. It's ${nm(p)}. ${He(p)} woke up, and looked at you, and at the can. You'd forgotten that you were holding it. You told ${him(p)} to get dressed, and gave ${him(p)} what was in your pocket, and heard ${him(p)} go down the street without running.` : 'There\'s a bed with no sheets on it, and a newspaper from last month. You looked under the bed as well.');
      if (p) f.witness = p.id; f.upstairs = undefined; raise(c, 'v2_f_tonight', { shop: s.id }, true); return f.said.at(-1);
    }
    if (k !== 'light') { f.took.push(k); f.said.push(SAVE[k].took); raise(c, 'v2_f_tonight', { shop: s.id }, true); return SAVE[k].took; }
    // it goes up
    const known = !!s.known && !f.took.includes('mark'), p = P(w, f.upstairs); let end = `It took nineteen minutes. You were home in bed when they came to tell you, and you ran all the way there in your nightshirt, and you didn't have to pretend. ${known ? 'The recipes were in the tin.' : 'The sign came down last.'}`;
    if (!f.took.includes('cat')) end += ' Nobody has seen the cat.';
    if (isAlive(p)) {
      if (rng.chance(0.34)) { remember(w, me(w).id, p.id, { kind: 'wound', act: 'v2_f_upstairs', w: 40 }); die(c, p, 'a fire over a shop'); side(w, 'street', -22); did(w, `Set fire to ${s.name}. ${nm(p)} was asleep upstairs.`, { crossed: true, knows: undefined }); f.doubt += 24; end += `\n\nThere was somebody asleep upstairs. ${nm(p)} had paid until the Friday.`; }
      else { p.health = Math.max(12, p.health - 35); remember(w, p.id, me(w).id, { kind: 'wound', act: 'v2_f_burned', w: 30 }); f.witness = p.id; f.doubt += 12; end += `\n\nThere was somebody asleep upstairs. ${nm(p)} came down the drainpipe, and landed on ${his(p)} feet, and one of them won't be the same. ${He(p)} says that ${he(p)} heard a key in the lock.`; }
    }
    for (const h of s.hands) { const q = P(w, h.id); if (q) q.wealth = Math.max(0, q.wealth - era(w, 10)); }
    allGlad(w, -10); close(w, s); cheated(w, 'fire'); fiddleNow(w).dear = w.day + 1100; f.visit = 0; f.next = w.day + 9; f.said = []; did(w, `${cap(s.name)} burned down.`); return end;
  },
}, (st) => { const f = fireOf(st.w), s = shopAt(st.w, Number(st.x.shop)); return f && s && !f.visit && !f.next ? { f, s } : undefined; });

// ---------------------------------------------------------------- the three visits

interface V { f: FireV2; p: Person; it: string }
/** What there is to say about a gap on a wall. Each works once, for a reason. */
interface Say { key: string; /** Only for this question. Without it, for anything that isn't there. */ to?: string; label: string; hint: string; is?: (w: World, f: FireV2, it: string) => boolean; odds: (w: World, f: FireV2, it: string) => number; good: string; bad: string; cost?: number }
const tells = (it: string) => SAVE[it]?.tells ?? 14;
const SAYS: Say[] = [
  { key: 'home', label: '"I took it home weeks ago."', hint: 'It\'s good, if nobody has seen it in the shop since.', odds: (w, f, it) => 0.72 - f.asked.length * 0.05 - tells(it) / 220 + skill(me(w), 'cunning') * 0.012, good: '{He} wrote it down. "When was that?" {he} said. You told {him}, and {he} looked at a calendar from a coal merchant and was happy with it.', bad: '"Weeks ago," {he} said. {He} had a photograph of the shop, from the Clarion, from the day before. {He} put {his} finger on it, and didn\'t say anything.', },
  { key: 'back', label: '"I went back in for it."', hint: 'People do. They have the hair burned off their arms.', odds: (w) => 0.3 + skill(me(w), 'nerve') * 0.035, good: '"You\'re a fool," {he} said, quite kindly. {He} didn\'t ask to see your arms. {He} told you about a man who went back for a hat.', bad: '{He} asked you to roll up your sleeves. It was a perfectly ordinary thing to ask. They were very clean.' },
  { key: 'ask', label: 'Have one of yours say that they had it', hint: 'They\'d do it for you. They\'d always know that they had.', is: (w) => kinOfHis(w).length > 0, odds: () => 0.93, good: '{kin} said that {khe} had taken it, to clean it, on the Sunday. {khe2} looked {him} in the eye. You\'ve never seen {khim} do that before.', bad: '{kin} said that {khe} had taken it on the Sunday, and that it was a Tuesday.' },
  { key: 'what', label: '"I don\'t know what you mean."', hint: 'It\'s never quite wrong, and it\'s never quite right.', odds: (_w, _f, it) => 0.8 - tells(it) / 50, good: '"No," {he} said. "I don\'t suppose that you would."', bad: '{He} nodded, and shut the notebook with the pencil still in it, and went on looking at you.' },
  { key: 'name', to: 'none', label: 'Tell the truth about one thing that you left in there', hint: 'You did leave it. You think about it every night.', odds: () => 0.9, good: 'You told {him} about the photograph, and the nail, and who took it and when. You had to stop. {He} didn\'t write any of it down.', bad: 'You told {him} about the photograph. "You didn\'t put that on the list," {he} said.' },
  { key: 'list', to: 'none', label: '"It\'s all on the list."', hint: 'It is. In order, with prices.', odds: () => 0.35, good: '"So it is," {he} said. {He} turned the page over, to see if there was anything on the back.', bad: '"Yes," {he} said. "It\'s a very good list. When did you make it?"' },
  { key: 'mine', to: 'key', label: '"One. It\'s in my pocket."', hint: 'It\'s true, and it\'s what somebody would say who hadn\'t thought about it.', odds: (w) => 0.4 + skill(me(w), 'presence') * 0.03, good: '{He} asked to see it, and weighed it in {his} hand, and gave it back to you. "I\'d have said three," {he} said. "They always say three."', bad: '{He} wrote down a one, and looked at it, and drew a circle round it.' },
  { key: 'three', to: 'key', label: '"Three or four. I\'d have to think."', hint: '{He} would go and ask whoever you named.', odds: (_w, f) => 0.66 - f.doubt / 120, good: '{He} went to see all of them. It took {him} a week, and they were all in bed, and by then {he} was tired of keys.', bad: '{He} had already asked. It\'s one.' },
  { key: 'owe', to: 'debt', label: '"Everybody owes the bank."', hint: 'So they do.', odds: () => 0.7, good: '"I owe them for a boat," {he} said. "I don\'t know what I was thinking of."', bad: '"Everybody does," {he} said. "They haven\'t all had a fire."' },
  { key: 'sad', to: 'debt', label: '"Then I\'ll never pay it now."', hint: 'It goes by your cunning.', odds: (w) => 0.35 + skill(me(w), 'cunning') * 0.035, good: '{He} hadn\'t thought of it like that. {He} went away and thought of it like that.', bad: '"You will if we pay you," {he} said, and waited to see your face.' },
  { key: 'kind', to: 'up', label: '"I told them to get out. I\'d smelled something."', hint: 'It\'s nearly true. It puts you there, at half past one.', odds: (w) => 0.3 + skill(me(w), 'nerve') * 0.03, good: '"You didn\'t say that before," {he} said. You said that nobody had asked. "No," {he} said, and looked annoyed with {self}.', bad: '"So you were there," {he} said. {He} said it quite gently, and wrote it down, with the time.' },
  { key: 'week', to: 'up', label: '"It was let by the week. They come and go."', hint: 'It leaves whoever it was to say the rest, if anybody finds them.', odds: (w, f) => (isAlive(P(w, f.witness)) ? 0.62 : 0.9), good: '{He} has been looking for whoever it was. There\'s a sister in Baltimore, and she says that she hasn\'t got a brother.', bad: '"I found them," {he} said. "They like you. They wouldn\'t tell me anything at all. That took me a long time to think about."' },
  { key: 'cry', label: 'Say nothing, and look at what\'s left of it', hint: 'You\'ve lost everything. It happens to be true.', odds: (_w, f) => (f.took.length < 2 ? 0.7 : 0.3), good: '{He} stood next to you for a while with {his} hat off. "I\'ll come back," {he} said.', bad: '{He} gave you {his} handkerchief. {He} watched you use it.' },
];
const EMPTY = ['none', 'key', 'debt'] as const;
const PLAIN: Record<string, string> = { none: 'I\'ve been doing this for twenty-two years. When people lose everything, they tell me about one thing. It\'s never the till. You haven\'t told me about yours.', key: 'The door was locked, and it wasn\'t broken. I tried it. How many people have a key?', debt: 'I had a word with the bank. They think the world of you. They told me what you owe them.', up: 'Somebody was seen going down the street at half past one, with their shoes in their hand. They\'d had a room over the shop.' };
const put = (t: string, p: Person, k?: Person) => { const m: Record<string, string> = { self: he(p) === 'he' ? 'himself' : 'herself', He: He(p), he: he(p), him: him(p), his: his(p), kin: k ? k.first : 'Somebody', khe: k ? he(k) : 'they', khe2: k ? He(k) : 'They', khim: k ? him(k) : 'them' }; return t.replace(/\{(\w+)\}/g, (_a, x: string) => m[x] ?? ''); };
export const VISIT = new OfAFiddle<V>('v2_f_visit', {
  cast: {}, stamp: 'THE INSURANCE', art: 'fire', size: 0.6, mood: 'tense',
  title: (_s, { f, p }) => [`${p.first} ${p.last}, from the insurance`, `${p.first} ${p.last} was passing`, 'There\'s just one other thing'][f.visit - 1] ?? 'The insurance',
  words: (_s, { f, p, it }) => `${[`${He(p)} walked round what's left of it with ${his(p)} trousers tucked into ${his(p)} socks. It took an hour. ${He(p)} was very sorry about it all.`, `${He(p)} didn't need anything, really. ${He(p)} accepted a cup of coffee, and admired the cup.`, `${He(p)} had got as far as the gate. ${He(p)} had ${his(p)} hat on. Then ${he(p)} came back up the path.`][f.visit - 1]}\n\n"${SAVE[it]?.gap ?? PLAIN[it] ?? PLAIN.key}"`,
  choices: ({ w }, { f, it, p }) => SAYS.filter((x) => !f.said.includes(x.key) && (!x.is || x.is(w, f, it)) && (x.key === 'cry' || (SAVE[it] ? !x.to : x.to === it))).map((x) => opt(x.key, x.label, x.hint.replace('{He}', He(p)))),
  auto: (_s, { f, it }) => (SAVE[it] ? (f.said.includes('what') ? 'home' : 'what') : { none: 'list', key: 'mine', debt: 'owe', up: 'week' }[it] ?? 'mine'),
  chosen: (st, { f, p, it }, k) => {
    const { w, rng, c } = st, x = SAYS.find((q) => q.key === k) ?? SAYS[3], kin = kinOfHis(w).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0], ok = rng.chance(lim(x.odds(w, f, it), 0.05, 0.96)); f.said.push(x.key); f.asked.push(it);
    f.doubt += ok ? 5 : 12 + tells(it); if (x.key === 'ask' && kin) did(w, `Had ${kin.first} lie to somebody from the insurance.`, { crossed: true, knows: kin.id });
    const out = put(ok ? x.good : x.bad, p, kin);
    if (f.visit < 3) { f.next = w.day + rng.int(8, 16); return out; }
    return `${out}\n\n${settle(c, f, p)}`;
  },
}, (st) => { const f = fireOf(st.w), p = f && P(st.w, f.man); return f && f.visit && !f.end && isAlive(p) ? { f, p, it: about(st.w, f) } : undefined; });
/** Whatever there is left to ask about, the plainest first. */
const about = (w: World, f: FireV2): string => { const gaps = f.took.filter((k) => !f.asked.includes(k)).sort((a, b) => tells(b) - tells(a)); if (gaps.length) return gaps[0]; const plain = [...(f.witness !== undefined && isAlive(P(w, f.witness)) ? ['up'] : []), ...(f.took.length ? EMPTY.slice(1) : EMPTY)]; return plain.find((k) => !f.asked.includes(k)) ?? 'key'; };
function settle(c: Ctx, f: FireV2, p: Person): string {
  const { w } = c, h = honestOf(w); f.end = f.doubt >= 78 ? 'charged' : f.doubt >= 40 ? 'refused' : 'paid';
  if (f.end === 'paid') { pay(w, f.pays, 'the insurance'); const line = did(w, `Was paid by the insurance for ${f.shop}.`, { crossed: true, knows: f.witness ?? p.id }); void line; return `The cheque came on a Friday, for ${$(f.pays)}. There was a card with it, in the same handwriting as the notebook. It said that ${he(p)} was glad about ${f.took.length ? SAVE[f.took[0]].lost : 'you'}.`; }
  if (h) h.credit = lim(h.credit - 20); side(w, 'city', -14);
  if (f.end === 'refused') { did(w, `The insurance wouldn't pay for ${f.shop}.`); return `They won't pay. It's a polite letter, and it doesn't say why. ${nm(p)} has kept the notebook. ${He(p)} says that ${he(p)} still takes it out sometimes, on trains.`; }
  if (h) h.over ??= undefined; did(w, `Went to prison for burning ${f.shop}.`); jail(c, me(w), 2, 'a fire, and something that wasn\'t in it'); return `${He(p)} came back a fourth time, with two policemen. ${He(p)} had ${f.took.length ? SAVE[f.took[0]].lost : 'the can'} written at the top of a page, with a line under it. It's two years.`;
}

// ---------------------------------------------------------------- what can be pressed, and the months after

acts('ff', {
  own: { label: 'Burn it down, for the insurance', hint: 'One night, and three visits from somebody with a notebook.', hours: 4, hard: true, tip: 'You\'d be paid what it\'s worth, if they believe you. Your people would have no work in the morning, and everybody on the street would pay more for their own insurance for years.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s ? '' : fireOf(z.w) && !fireOf(z.w)!.end ? '' : !s.ups.includes('cover') ? 'It isn\'t insured. You\'d only have a hole.' : z.w.day - (fiddleOf(z.w)?.past.fire ?? -99999) < 3650 ? 'You\'ve had one. Nobody has two.' : undefined; },
    run: (z, t) => { const { w, c, rng } = z, s = shopAt(w, t)!, man = neighbour(c, (s.hood + 3) % w.hoods.length, [me(w).id]); man.role = 'clerk'; const up = rng.chance(0.5) ? neighbour(c, s.hood, [me(w).id, man.id, ...s.regulars.map((r) => r.id)]) : undefined;
      fiddleNow(w).fire = { shop: s.name, trade: tradeOf(s).label, pays: Math.round(era(w, worth(w, s)) * 1.25 + era(w, 250)), took: [], man: man.id, visit: 0, next: 0, doubt: 0, said: [], asked: [], upstairs: up?.id }; raise(c, 'v2_f_tonight', { shop: s.id }, true); return ''; } },
  theirs: { label: 'Burn somebody else\'s', hint: 'You\'d be the only one open. For a while.', hours: 5, hard: true, tip: 'It\'s final, and it\'s what everybody will think of first. Insurance goes up for the whole street, yours as well. And there\'ll be a new shop on that corner before long, with new paint, and somebody in it who has heard about you.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s ? '' : z.w.day - (fiddleOf(z.w)?.past.burn ?? -9999) < 900 ? 'There\'s still a policeman asking about the last one.' : undefined; }, subs: (z, t) => targets(z.w, shopAt(z.w, t)!).map((x) => ({ key: x.key, label: x.name, hint: x.owner !== undefined ? `It's all that ${nm(P(z.w, x.owner)!)} has.` : 'You\'ve never seen anybody go upstairs there. You haven\'t looked very hard.' })),
    run: (z, t, a) => {
      const { w, c, rng } = z, s = shopAt(w, t)!, x = targets(w, s).find((q) => q.key === a); if (!x) return ''; const saw = neighbour(c, s.hood, [me(w).id, x.owner ?? -1]), own = P(w, x.owner); cheated(w, 'burn'); fiddleNow(w).dear = w.day + 1100; hurt(w, s, x, true); s.custom *= 1.14; side(w, 'trade', -10);
      did(w, `Burned down ${x.name.replace(/^The /, 'the ')}.`, { crossed: true, knows: saw.id }); if (own && rng.chance(0.5)) remember(w, own.id, me(w).id, { kind: 'wound', act: 'v2_f_burned_out', w: 34 });
      return `You could see it from your own window, and you stood there with everybody else, and somebody passed you a bucket. You passed it on. ${nm(saw)} was standing very near to you. "You were quick," ${he(saw)} said. "You've even got your boots on."`;
    } },
});
export const FIRE: Fiddle = {
  key: 'fire', label: 'A fire', gets: 'The insurance, or a street to yourself', pays: 'Your own people, whoever sleeps over the shop, and everybody who has to insure a wooden counter after that.', acts: ['ff.own', 'ff.theirs'],
  lift: (w) => { const d = fiddleOf(w)?.dear; return d && d > w.day ? { t: 'Insurance has gone up on the street', l: { cost: 6 } } : undefined; },
  now: (z) => { const f = fireOf(z.w); return f && !f.end && f.next ? 'Somebody from the insurance hasn\'t finished with you' : undefined; },
  month: (c) => { const { w, rng } = c, f = fiddleOf(w); if (!f) return; const b = f.past.burn; if (b !== undefined && w.day - b > 400 && w.day - b < 431) { const s = honestOf(w)?.shops[0]; if (s && !s.rival && rng.chance(0.8)) { s.rival = { name: rng.pick(['the Phoenix', 'the New Corner', 'the Palace']), hard: 30 }; jotShop(w, `There's a new one where the other one was. It has a fire door.`); } } },
  keep: (w) => { const f = fireOf(w); return f ? [f.man, ...(f.upstairs !== undefined ? [f.upstairs] : []), ...(f.witness !== undefined ? [f.witness] : [])] : []; },
};
/** The days between one visit and the next. */
export function visits(c: Ctx) { const { w } = c, f = fireOf(w); if (!f || f.end || !f.next || w.day < f.next) return; if (!isAlive(P(w, f.man))) { f.end = 'refused'; return; } if (w.player.auto) { f.end = 'refused'; return; } if (w.pending.some((e) => e.kind === 'v2_f_visit')) return; f.visit++; f.next = w.day + 9999; raise(c, 'v2_f_visit', { who: f.man }); }
void ((_z: Z) => 0);
