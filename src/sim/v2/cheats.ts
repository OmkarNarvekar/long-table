// What v2 adds to the Back Room. One row in a table is one button: the page is built from the table, and the base game's own
// cheat command runs it, so undo, the record and the ironman lock come with it.
import { declareWar } from '../ops';
import { capos } from './chairs/captains';
import { atPeace, city, headOf, powers } from './chairs/kit';
import { findOut, hidden } from './chairs/page';
import { agree, line } from './chairs/pacts';
import { quarter as quarterOf, reckon } from './chairs/reckon';
import { courtLevers } from './court/levers';
import { sceneLevers } from './scenes/levers';
import { storyLevers } from './story/levers';
import { vigilLevers } from './vigils/levers';
import { honestLevers } from './honest/levers';
import { ownLevers } from './own/levers';
import { bookLevers } from './books/levers';
import { lawLevers } from './practice/levers';
import { firmLevers } from './firm/levers';
import { livesLevers } from './lives/levers';
import { tapeLevers } from './tape/levers';
import { owedLevers } from './owed/levers';
import { fiddleLevers } from './fiddle/levers';
import { dinnerLevers } from './dinner/levers';
import { coverLevers } from './cover/levers';
import { KINDS_OF_NIGHT } from './plays/kit';
import { LESSON, NIGHT, type LessonKey } from './data/craft';
import { GOING, GOINGS } from './data/block';
import { POST, POSTS, STAGES } from './data/posts';
import { step } from './day/aim';
import { begin, homes, mood } from './day/block';
import { dayOf, lead } from './day/kit';
import { start as hired } from './day/post';
import { present } from './craft';
import { addFind, work } from './heard';
import { rate } from './regard';
import { robbedBy } from './robbed';
import { claimVenue } from '../street';
import { nm, him } from '../text';
import { nextOf, placed, placedAs, rungOf } from '../placed/kit';
import { chairFor, rise } from '../placed/climb';
import { settle as settleList } from '../placed/month';
import { patronOf, strike, under } from './affiliates';
import { doors } from './joining/joining';
import { joiningOf, sitDown } from './joining/talk';
import { gameOf, addFriend, isSmall } from './small';
import { COMMUNITIES, communityOf, ISSUES, type IssueKey } from './data/tables';
import { CYCLE, TIER_LIST, TIERS } from './data/tiers';
import { DESK_KEYS, DESKS } from './data/desks';
import { KINDS } from './data/kinds';
import { TAG } from './data/friends';
import { holder } from './desks';
import { fold, foundGang, nameIdeas, recruit, setTier } from './gangs';
import { $, pay, yearOf, P, nid, era, cap, cred, free, isAlive, lim, members, officeOf, orgOf, orgs, venuesOf, zOf, type Ctx, type Outfit, type Part, type Person, type Sub, type Z, raise } from './kit';
import { open as shelter } from './law';
import { LESSONS } from './member';
import { feudsOf, startFeud } from './mywars';
import { company, openNight } from './night';
import { comeDown, consOf, goUp, isUp, pencilOf, seat, upstairs } from './office';
import { call } from './tables';
import type { Tier } from './types';
import { boardsOf } from './warboard';
import { QUESTIONS } from './data/town';
import { TALES } from './data/tales';
import { DOOR, TRADE } from './data/trades';
import type { QuestionKey, TaleKey, TradeKey } from './types';
import { labelOf } from '../jobs';
import { remember } from '../world';
import { ASKS as ORDERS } from './data/high';
import { asked, want } from './high/captain';
import { fallOf, walkOut } from './high/fall';
import { high, isCaptain } from './high/kit';
import { ladder } from './high/stand';
import { headAt, offices } from './town/offices';
import { owes, town, usId } from './town/kit';
import { owed } from './town/promises';
import { open as ask, questionAt, settle, titleOf } from './town/questions';
import { tell as tellTale, told } from './town/tales';
import { KEYS as TRADES, need, rank, take } from './town/trades';

const ASKS: Record<QuestionKey, string> = { street: 'Who collects on a street', ward: 'Does a ward boss go', captain: 'Is a captain moved', strike: 'Does a strike hold', parish: 'Is a card room shut', block: 'Do they knock down a row', election: 'An election', narcotics: 'Do the big families sell it', bid: 'Two outfits after one man in office', da: 'Whom the district attorney goes after', peace: 'Does a war stop', bars: 'Are the back rooms raided' };
const STORY: Record<TaleKey, string> = { took: 'A big job', own: 'You robbed your own street', coming: 'He had it coming', crooks: 'You robbed another crew', vanished: 'Nobody knows who did it', kept: 'You kept your word', broke: 'You broke your word', peace: 'You settled something', spoiled: 'Your room wasn\'t safe', mercy: 'You let a man go', leaned: 'You frightened somebody', lost: 'It went wrong', hired: 'You were sent for', back: 'You came back' };

export interface CheatDef {
  label: string; hint: string;
  /** Why not. An empty string leaves the button out altogether. */
  can?: (z: Z, t?: Person) => string | undefined;
  subs?: (z: Z, t?: Person) => Sub[];
  run: (z: Z, arg: string, t?: Person) => string;
}
interface Group { key: string; label: string; tip: string; cheats: Record<string, CheatDef> }
export interface CheatRow { key: string; label: string; hint: string; block?: string; subs?: Sub[] }
export interface CheatGroup { key: string; label: string; tip: string; cheats: CheatRow[] }

const NONE = 'You have no outfit.';
const outfit = (z: Z) => (z.o ? undefined : NONE);
const hasOffice = (z: Z) => (!z.o ? NONE : TIERS[orgOf(z.w, z.o).tier].up ? undefined : 'Your outfit is too small to have an Upstairs.');
const gangs = (z: Z) => orgs(z.w).filter((o) => o !== z.o && orgOf(z.w, o).tier > orgOf(z.w, z.o!).tier);
const pick = (z: Z, os: Outfit[]): Sub[] => os.slice().sort((a, b) => members(z.w, b).length - members(z.w, a).length).map((o) => ({ key: String(o.id), label: cap(o.name), hint: `${cap(TIERS[orgOf(z.w, o).tier].label)} in ${z.w.hoods[orgOf(z.w, o).hood].name}, ${members(z.w, o).length} strong.` }));
const at = (z: Z, arg: string) => z.w.outfits[Number(arg)];
const theirs = (z: Z) => under(z.w, z.o!).map((d) => z.w.outfits[d.gang]);
/** One of the player's own men, for the buttons that act on whoever is chosen further down the page. */
const own = (z: Z, t?: Person) => hasOffice(z) ?? (!t || t.outfitId !== z.o!.id || !isAlive(t) ? 'Choose one of your own men below, under Character.' : t.rank === 'boss' || t.rank === 'underboss' || t.rank === 'consigliere' ? `${nm(t)} has a chair already.` : undefined);

const anyPower = (z: Z) => (powers(z.w).length ? undefined : 'There isn\'t a boss worth the name.');
const life = (z: Z) => (free(z.w, z.me) ? undefined : 'Not from where you are.');
const LESSONS_OF = (k: string) => (Object.keys(LESSON) as LessonKey[]).filter((l) => LESSON[l].kind === k);
/** As many men, places and years of being heard of as an outfit of this size needs, so that it does not slip straight back. */
function grow(c: Ctx, o: Outfit, tier: Tier) {
  const { w } = c, T = TIERS[tier], org = orgOf(w, o), short = T.need.men + 2 - members(w, o).length;
  if (short > 0) recruit(c, o, short);
  const near = w.venues.filter((v) => v.owner === undefined && v.kind !== 'track').sort((a, b) => Number(b.hood === org.hood) - Number(a.hood === org.hood));
  for (const v of near.slice(0, Math.max(0, T.need.places + 1 - venuesOf(w, o).length))) claimVenue(c, v, o, true);
  org.word = Math.max(org.word, 60);
  while (cred(org) < T.need.cred + 6 && org.presence < 100) org.presence = lim(org.presence + 3);
  setTier(c, o, tier);
}

const someInside = (z: Z) => (placed(z.w).length ? undefined : 'You have nobody inside.');
const GROUPS: Group[] = [
  { key: 'yours', label: 'YOUR OUTFIT', tip: 'Its size, its people and its name. What it becomes still has to be held: the city treats it as it would any other outfit of that size.', cheats: {
    start: { label: 'Start an outfit of your own', hint: 'You and a few boys from your street, with a name you can change.', can: (z) => (z.o ? '' : !free(z.w, z.me) ? 'Not from where you are.' : undefined), run: (z) => { const o = foundGang(z.c, { hood: z.me.hood, tier: 4, boss: z.me, name: nameIdeas(z.w, z.me.hood, z.me)[0] }); orgOf(z.w, o).named = true; for (const p of members(z.w, o)) if (p.id !== z.me.id && !gameOf(z.w).friends.some((f) => f.id === p.id)) addFriend(z.c, p); return `You have ${o.name}: ${members(z.w, o).length} of you, and a step to sit on.`; } },
    size: { label: 'Make it bigger', hint: 'With the men, the places and the name that go with the size.', can: (z) => outfit(z) ?? (orgOf(z.w, z.o!).tier === 1 ? 'It is as big as they come.' : undefined), subs: (z) => TIER_LIST.filter((t) => t < orgOf(z.w, z.o!).tier).reverse().map((t) => ({ key: String(t), label: cap(TIERS[t].label), hint: TIERS[t].line })), run: (z, a) => { grow(z.c, z.o!, Number(a) as Tier); return `The city takes ${z.o!.name} for ${TIERS[Number(a) as Tier].label} now, with ${members(z.w, z.o!).length} people and ${venuesOf(z.w, z.o!).length} places.`; } },
    men: { label: 'Ten more men', hint: 'Off the street you stand on. They are real people, with mothers.', can: outfit, run: (z) => { recruit(z.c, z.o!, 10); return `Ten more joined ${z.o!.name}.`; } },
    kind: { label: 'Change what kind of outfit it is', hint: 'Who gets listened to, what it forbids, and how the Office and the Street divide it.', can: outfit, subs: (z) => Object.values(KINDS).filter((k) => k.key !== 'young' && k.key !== orgOf(z.w, z.o!).kind).map((k) => ({ key: k.key, label: k.label, hint: k.line })), run: (z, a) => { const g = orgOf(z.w, z.o!), k = Object.values(KINDS).find((x) => x.key === a)!; g.kind = k.key; g.lean = k.lean; g.policy = k.policy; g.code = k.code; return `You run ${z.o!.name} differently from today. ${k.line}`; } },
    lean: { label: 'Tip the balance', hint: 'Between the Office and the Street.', can: outfit, subs: () => [{ key: '85', label: 'To the Office' }, { key: '50', label: 'Even' }, { key: '15', label: 'To the Street' }], run: (z, a) => { orgOf(z.w, z.o!).lean = Number(a); return a === '50' ? 'The Office and the Street are level.' : `The ${a === '85' ? 'Office' : 'Street'} has the upper hand.`; } },
    name: { label: 'Make the name known', hint: 'Everybody has heard of you, and believes what you say.', can: outfit, run: (z) => { const g = orgOf(z.w, z.o!); g.presence = Math.max(g.presence, TIERS[g.tier].fame > 100 ? 100 : TIERS[g.tier].fame); g.word = 95; return `Everybody has heard of ${z.o!.name}, and knows that the money is always there.`; } },
  } },
  { key: 'small', label: 'THE STEP AND THE STREET', tip: 'For the years when you are corner boys or a street gang.', cheats: {
    night: { label: 'Make it a night', hint: 'Something worth going out for, now.', can: (z) => (!isSmall(z.w) ? '' : gameOf(z.w).night ? 'You are already out.' : !free(z.w, z.me) ? 'Not from where you are.' : !company(z.w).length ? 'You have nobody to go with.' : undefined), run: (z) => { openNight(z.c); return 'It is getting dark, and somebody has heard about something.'; } },
    friends: { label: 'Know your friends', hint: 'What each of them wants, what he fears, and what he has not told you.', can: (z) => (isSmall(z.w) ? (gameOf(z.w).friends.length ? undefined : 'You have no close friends yet.') : ''), run: (z) => { const fs = gameOf(z.w).friends; for (const f of fs) { f.known = ['want', 'fear', 'secret']; f.slip = undefined; } return `You know them now. ${fs.map((f) => `${z.w.people[f.id].first} wants ${TAG[f.want].line}`).join('; ')}.`; } },
    debts: { label: 'Settle everything', hint: 'The rent, the collector, the crate, and anybody who is looking for you.', can: (z) => (isSmall(z.w) ? undefined : ''), run: (z) => { const g = gameOf(z.w); if (g.rent) g.rent.owed = 0; if (g.parole) g.parole.missed = 0; g.collector = undefined; g.crate = undefined; g.hunted = undefined; g.nerve = 90; return 'Nobody is waiting for you at the bottom of the stairs.'; } },
    words: { label: 'Speak the language', hint: 'Every word, at once. No more blanks.', can: (z) => (z.v.small?.words && z.v.small.words.length < LESSONS ? undefined : ''), run: (z) => { gameOf(z.w).words = Array.from({ length: LESSONS }, (_, i) => String(i)); return 'You woke up, and the whole street was speaking to you.'; } },
  } },
  { key: 'day', label: 'THE DAY', tip: 'Your job, your street and what you want. All of it is on The Day page.', cheats: {
    job: { label: 'Give me a job', hint: 'Any of them that these years have. You start as a hand.', can: life, subs: (z) => POSTS.filter((p) => (p.from ?? 0) <= yearOf(z.w.day) && (p.to ?? 9999) >= yearOf(z.w.day)).map((p) => ({ key: p.key, label: p.label, hint: p.names[0] })), run: (z, a) => { const x = hired(z.c, { key: a, name: z.rng.pick(POST[a].names), hood: z.me.hood }); return `You start on Monday at ${x.name}.`; } },
    up: { label: 'Go up at work', hint: 'The next step, whatever they think of you.', can: (z) => (!z.v.day?.post ? 'You have no job.' : z.v.day.post.stage >= STAGES.length - 1 ? 'There is nothing above you.' : undefined), run: (z) => { const x = z.v.day!.post!; x.stage++; x.up = z.w.day; x.trust = Math.max(x.trust, 70); return `${STAGES[x.stage].label}. ${STAGES[x.stage].line}`; } },
    trusted: { label: 'Be trusted, and know the place', hint: 'Both, all the way. You could rob it by Friday.', can: (z) => (z.v.day?.post ? undefined : 'You have no job.'), run: (z) => { const x = z.v.day!.post!; x.trust = 100; x.inside = 100; return `They'd leave you the keys to ${x.name}, and you've already got a copy.`; } },
    going: { label: 'Have something happen', hint: 'Any of the things that go on, at work or on your street.', can: life, subs: (z) => GOINGS.filter((g) => g.at === 'street' || z.v.day?.post).map((g) => ({ key: g.key, label: g.title.replace(/\{n\}/g, 'Somebody').replace(/\{b\}/g, 'The boss') })), run: (z, a) => { for (let i = 0; i < 5; i++) { const x = GOING[a] && begin(z.c, GOING[a]); if (x) return 'It is on The Day page.'; } return 'There was nobody for it to happen to.'; } },
    love: { label: 'What the street thinks of you', hint: 'Every neighbourhood that you call home.', can: life, subs: () => [{ key: '90', label: 'They love you' }, { key: '0', label: 'They know you, and that is all' }, { key: '-90', label: 'They hate you' }], run: (z, a) => { const d = dayOf(z.w); for (const h of homes(z.w)) d.good[h] = Number(a); return `${mood(Number(a))}.`; } },
    aim: { label: 'Take a step towards what you want', hint: 'The step you are on is done. After the third, you have it.', can: (z) => (z.v.day?.aim ? undefined : 'You haven\'t decided what you want.'), run: (z) => { step(z.c); return z.v.day?.aim ? 'That is one step nearer.' : 'You have it.'; } },
  } },
  { key: 'work', label: 'THE WORK', tip: 'Jobs, what they leave behind, and what you are good at. All of it is on The Work page.', cheats: {
    lead: { label: 'Hear of something', hint: 'A job and something small, in any neighbourhood.', can: life, subs: (z) => z.w.hoods.map((h) => ({ key: String(h.id), label: h.name })), run: (z, a) => { const l = lead(z.c, Number(a)); addFind(z.c, Number(a)); return l ? `“${l}” is on The Work page, with something small beside it.` : 'There was only something small.'; } },
    know: { label: 'Know the whole city', hint: 'Every neighbourhood, like the back of your hand.', run: (z) => { for (const h of z.w.hoods) work(z.w).know[h.id] = 100; return 'You could find your way home from anywhere, in the dark.'; } },
    seen: { label: 'No more surprises', hint: 'Every job on the board, scouted to the end.', can: (z) => (Object.keys(z.v.work?.faces ?? {}).length ? undefined : 'There is nothing on the board.'), run: (z) => { for (const f of Object.values(work(z.w).faces)) { f.seen = f.scenes.length; f.known = true; } return 'You have been to look at all of them.'; } },
    cold: { label: 'Make every case go cold', hint: 'The trails, the detective, and anybody who is hunting for you.', can: (z) => (z.v.work?.cases?.length || z.v.work?.loose.length ? undefined : 'Nobody is looking for you.'), run: (z) => { const x = work(z.w); x.cases = []; x.loose = []; return 'Everybody has gone to lunch.'; } },
    sell: { label: 'Sell what is in the cellar', hint: 'For all that it is worth, and no questions.', can: (z) => (z.v.work?.hauls.length ? undefined : 'There is nothing in the cellar.'), run: (z) => { const x = work(z.w), n = x.hauls.reduce((s, h) => s + h.worth, 0); pay(z.w, n, 'everything in the cellar'); x.hauls = []; return `The cellar is empty, and you have ${$(n)}.`; } },
    terms: { label: 'Talk terms with a bigger outfit', hint: 'You sit down to talk about going in with them. No hours, and no waiting.', can: (z) => (joiningOf(z.w) ? 'You\'re at the table already.' : doors(z).length ? undefined : 'You need a gang of your own, and somebody bigger than it.'), subs: (z) => pick(z, doors(z)), run: (z, a) => { delete z.v.tried?.[Number(a)]; sitDown(z.c, at(z, a), 'asked'); return 'They\'ve pulled out a chair for you.'; } },
    rob: { label: 'Have your street robbed', hint: 'You will be the one with the list.', can: (z) => (!z.o?.turf.length ? 'You need an outfit that holds a street.' : z.v.work?.robbed ? 'It has been already.' : undefined), run: (z) => { robbedBy(z.c); return z.v.work?.robbed ? 'It was done while you had your dinner.' : 'Nobody dared.'; } },
    craft: { label: 'Be good at the work', hint: 'You and everybody you can call on, at one kind of night.', can: life, subs: () => KINDS_OF_NIGHT.map((k) => ({ key: k, label: NIGHT[k].label, hint: NIGHT[k].line })), run: (z, a) => { const x = work(z.w), k = a as (typeof KINDS_OF_NIGHT)[number]; for (const p of present(z.w)) { ((x.craft ??= {})[p.id] ??= {})[k] = 90; const l = ((x.lore ??= {})[p.id] ??= []); for (const q of LESSONS_OF(k)) if (!l.includes(q)) l.push(q); } return `There is nobody better in the city at ${NIGHT[k].at}.`; } },
    rated: { label: 'Be rated by the few who matter', hint: 'Six of them. The street will not hear about it.', can: life, run: (z) => { const ps = orgs(z.w, 1, 2).filter((o) => o !== z.o).map((o) => z.w.people[o.boss!]).filter((p) => isAlive(p)).slice(0, 6); for (const p of ps) rate(z.w, p, 80, 'in', 'has heard about you from somebody who never says anything.'); return `${ps.length} men think very highly of you, and none of them has told anybody.`; } },
  } },
  { key: 'chairs', label: 'THE CHAIRS', tip: 'What the bosses and captains make of each other. It is on Who\'s Who, under The chairs.', cheats: {
    all: { label: 'Know what everybody thinks', hint: 'Every boss and every captain, as of today.', can: anyPower, run: (z) => { let n = 0; for (const o of powers(z.w)) for (const x of [{ p: P(z.w, o.boss)!, o, boss: true }, ...capos(z.w, o).map((p) => ({ p, o, boss: false }))]) { if (x.p.id === z.me.id) continue; if (x.boss && !headOf(z.w, o)) reckon(z.c, o); for (const k of hidden(z.w, x)) if (findOut(z.c, x, k, 'from the Back Room')) n++; } return n ? `You found out ${n} things, and none of them know.` : 'You knew all of it.'; } },
    letter: { label: 'Be given a letter', hint: 'From one boss to another, with an offer in it.', can: (z) => (powers(z.w).filter((o) => o !== z.o).length < 3 ? 'There aren\'t enough bosses in the city.' : undefined), run: (z) => { const [a, b, x] = z.rng.shuffle(powers(z.w).filter((o) => o !== z.o)); city(z.w).errands.push({ id: nid(z.w), k: 'offer', from: a.boss!, to: b.boss!, fo: a.id, ao: b.id, day: z.w.day, due: z.w.day + 8, pay: era(z.w, 60), pact: { k: 'stand', against: x.id }, sold: [] }); return 'It\'s in your coat. See Who\'s Who, under The chairs.'; } },
    pact: { label: 'Have two of them agree', hint: 'In secret, against a third. You will know about it.', can: (z) => (powers(z.w).filter((o) => o !== z.o).length < 3 ? 'There aren\'t enough bosses in the city.' : undefined), run: (z) => { const [a, b, x] = z.rng.shuffle(powers(z.w).filter((o) => o !== z.o)); const p = agree(z.c, a, b, { k: 'stand', against: x.id }, 'It was put into both their heads, by somebody in a back room.', { secret: true }); city(z.w).seen.push(p.id); return `${line(z.w, p)}.`; } },
    war: { label: 'Start a war between two of them', hint: 'Whoever said that they would come is sent for within the week.', can: (z) => (powers(z.w).filter((o) => o !== z.o).length < 2 ? 'There aren\'t enough bosses in the city.' : undefined), subs: (z) => powers(z.w).filter((o) => o !== z.o).slice(0, 8).map((o) => ({ key: String(o.id), label: cap(o.name) })), run: (z, a) => { const o = z.w.outfits[Number(a)], l = headOf(z.w, o)?.line.o, e = powers(z.w).find((q) => q.id === l && q !== z.o && atPeace(z.w, o, q)) ?? z.rng.pick(powers(z.w).filter((q) => q !== o && q !== z.o && atPeace(z.w, o, q))); return e && declareWar(z.c, o, e, 'something that was said in a back room') ? `${cap(o.name)} have gone to war with ${e.name}.` : 'They couldn\'t find anybody to fight.'; } },
    think: { label: 'Make them all think again', hint: 'A season\'s worth of it, now.', can: anyPower, run: (z) => { quarterOf(z.c); return 'Every light in the city was on until four.'; } },
  } },
  { key: 'town', label: 'THE TALK', tip: 'Questions, promises, people in office, trades, tables and stories. Trades and stories are on The Work page, and the rest of it is on The Talk page.', cheats: {
    open: { label: 'Start an argument', hint: 'Open a question in your neighbourhood, or in the whole city.', subs: () => (Object.keys(QUESTIONS) as QuestionKey[]).map((k) => ({ key: k, label: ASKS[k] })), run: (z, a) => { const q = [z.me.hood, ...z.w.hoods.map((h) => h.id)].reduce<ReturnType<typeof ask>>((x, h) => x ?? ask(z.c, a as QuestionKey, h), undefined); if (!q) return 'There\'s nothing in the city for them to argue about there. Some of these need a war, an election or two crews on one street.'; q.hand = 4; return `They've started: “${titleOf(z.w, q)}”.`; } },
    settle: { label: 'Settle one your way', hint: 'Whichever side you\'ve said. If you haven\'t said, it\'s a yes.', subs: (z) => town(z.w).questions.map((q) => ({ key: String(q.id), label: titleOf(z.w, q), hint: q.hood === undefined ? 'The whole city' : z.w.hoods[q.hood].name })), can: (z) => (town(z.w).questions.length ? undefined : 'Nobody is arguing about anything.'), run: (z, a) => { const q = questionAt(z.w, Number(a)); if (!q) return 'It was settled already.'; if (q.ev !== undefined) { q.pull = 90 * (q.said ?? 1); return 'That one is an election. Everybody has been told how to vote, and it\'ll be counted on the day.'; } settle(z.c, q, (q.said ?? 1) > 0); return town(z.w).done.slice(-1)[0].t; } },
    see: { label: 'Know who has promised what', hint: 'Everybody with a say, everybody who has said it twice, and what every man in office wants.', run: (z) => { const t = town(z.w); let n = 0; for (const q of t.questions) for (const s of q.ps) { if (s.hidden) n++; s.hidden = undefined; if (s.two) { s.caught = true; n++; } } for (const s of offices(z.w)) { const h = headAt(z.c, s); if (h && !h.known) { h.known = true; n++; } } return n ? `You know ${n} things that you didn't.` : 'You knew all of it.'; } },
    owed: { label: 'Have him owe you one', hint: 'Whoever is chosen below. You can ask for it on The Talk page.', can: (z, t) => (!t || t.id === z.me.id || !isAlive(t) ? 'Choose somebody below, who isn\'t you.' : owes(z.w, t.id, false) ? 'He does already.' : undefined), run: (z, _a, t) => { owed(z.c, t!, 'for something in a back room'); return `${nm(t!)} owes you one, and can't think what for.`; } },
    trade: { label: 'Be known for a trade', hint: 'As if you\'d been doing it for ten years.', subs: () => TRADES.map((k) => ({ key: k, label: TRADE[k].label, hint: TRADE[k].line })), run: (z, a) => { const t = town(z.w); (t.trades[usId(z.w)] ??= {})[a as TradeKey] = 80; return `${TRADE[a as TradeKey].label}: ${rank(80).toLowerCase()}.`; } },
    need: { label: 'Have somebody need you', hint: 'Work for hire, on your list now.', subs: () => TRADES.filter((k) => k !== 'word').map((k) => ({ key: k, label: TRADE[k].label })), run: (z, a) => { const n = need(z.c, a as TradeKey), j = n && take(z.c, n); return j ? `“${labelOf(j)}” is on The Work page. ${nm(P(z.w, n!.who)!)} is waiting to hear.` : 'Nobody in the city needs that now. Some of it takes a war.'; } },
    door: { label: 'Get as far as you like', hint: 'How far in the door you are, with your own people\'s table.', can: outfit, subs: (z) => DOOR.map((d, i) => ({ key: String(i), label: d.label })).filter((_d, i) => i !== town(z.w).door), run: (z, a) => { town(z.w).door = Number(a); return DOOR[Number(a)].line; } },
    story: { label: 'Have them tell a story about you', hint: 'It starts on your street, and goes from there.', subs: () => (Object.keys(TALES) as TaleKey[]).filter((k) => k !== 'vanished').map((k) => ({ key: k, label: STORY[k] })), run: (z, a) => { const x = tellTale(z.c, { k: a as TaleKey, what: 'the business with the piano', hood: z.me.hood }); x.at = z.w.hoods.slice(0, 5).map((h) => h.id); return `${told(z.w, x)}.`; } },
    hush: { label: 'Have them forget all of it', hint: 'Every story about you, good and bad.', run: (z) => { const t = town(z.w), n = t.tales.length; t.tales = t.tales.filter((x) => x.of !== usId(z.w) && x.of !== -1 && x.of !== -3); return n > t.tales.length ? 'Nobody can remember a thing. One of them thinks that you might be a dentist.' : 'There was nothing to forget.'; } },
  } },
  { key: 'gangs', label: 'GANGS BEHIND YOU', tip: 'Smaller outfits that answer to yours, or could.', cheats: {
    take: { label: 'Put a gang behind you', hint: 'They pay you a share, and you answer for them.', can: outfit, subs: (z) => pick(z, gangs(z).filter((o) => patronOf(z.w, o) !== z.o)), run: (z, a) => { const g = at(z, a); z.v.deals = z.v.deals.filter((d) => d.gang !== g.id); strike(z.c, g, z.o!, { depth: 'record', leash: 70 }); return `You answer for ${g.name} now, and people know it.`; } },
    devoted: { label: 'Make them devoted', hint: 'Every gang behind you would walk into the river for you.', can: (z) => outfit(z) ?? (theirs(z).length ? undefined : 'Nobody answers to you.'), run: (z) => { for (const d of under(z.w, z.o!)) d.leash = 100; return 'They mention you in their prayers.'; } },
    loose: { label: 'Set one loose', hint: 'It answers to nobody.', can: outfit, subs: (z) => pick(z, theirs(z)), run: (z, a) => { z.v.deals = z.v.deals.filter((d) => d.gang !== Number(a)); return `You have let go of ${at(z, a).name}.`; } },
    fold: { label: 'Bring one inside', hint: 'Its men and its places become yours.', can: outfit, subs: (z) => pick(z, theirs(z)), run: (z, a) => { const g = at(z, a), n = members(z.w, g).length, name = g.name; fold(z.c, g, 'It was taken in, whole.', z.o!); return `There was one last dinner for ${name}. ${n} of them are yours.`; } },
  } },
  { key: 'office', label: 'THE OFFICE', tip: 'The consigliere\'s side of the house: his book of favours, the desks, and the Pencil who runs them. The last three act on whoever is chosen under Character.', cheats: {
    book: { label: 'Fill the book', hint: 'Ten more favours for the consigliere to spend.', can: (z) => hasOffice(z) ?? (consOf(z.w, z.o!) ? undefined : 'You have no consigliere to keep it.'), run: (z) => { officeOf(z.w, z.o!).book += 10; return 'Ten more people owe you something.'; } },
    desks: { label: 'Fill the desks', hint: 'The best man you have for each, as many as there is room for.', can: hasOffice, run: (z) => { const { w } = z, o = z.o!, f = officeOf(w, o), T = TIERS[orgOf(w, o).tier]; let n = DESK_KEYS.filter((k) => holder(w, o, k)).length; const was = n;
      for (const k of DESK_KEYS) { if (n >= T.desks || holder(w, o, k)) continue; const s = DESKS[k].skill, p = members(w, o).filter((x) => (x.rank === 'soldier' || x.rank === 'associate') && x.id !== z.me.id && free(w, x) && x.id !== f.pencil && !f.up[x.id]?.desk).sort((a, b) => b.skills[s] - a.skills[s])[0]; if (!p) break; if (!f.up[p.id]) goUp(w, o, p); f.up[p.id].desk = k; n++; }
      return n > was ? `${n - was} more ${n - was === 1 ? 'desk has' : 'desks have'} somebody at ${n - was === 1 ? 'it' : 'them'}.` : 'There was no desk to fill, or nobody to fill it.'; } },
    pencil: { label: 'Make him the Pencil', hint: 'Whoever is chosen below. No vote, and no hard feelings.', can: (z, t) => own(z, t) ?? (pencilOf(z.w, z.o!) === t ? 'He is the Pencil.' : undefined), run: (z, _a, t) => { seat(z.w, z.o!, t!, 'vote'); officeOf(z.w, z.o!).vote = undefined; return `${nm(t!)} is the Pencil.`; } },
    up: { label: 'Send him Upstairs', hint: 'Whoever is chosen below comes off the street.', can: (z, t) => own(z, t) ?? (t!.rank === 'capo' ? 'He has a crew to run.' : isUp(z.w, t!) ? 'He is up there already.' : upstairs(z.w, z.o!).length >= TIERS[orgOf(z.w, z.o!).tier].up ? 'There is no chair left up there.' : undefined), run: (z, _a, t) => { goUp(z.w, z.o!, t!); return `${nm(t!)} has a coat hook Upstairs.`; } },
    down: { label: 'Bring him back down', hint: 'Whoever is chosen below, and as a stand-up guy.', can: (z, t) => own(z, t) ?? (isUp(z.w, t!) ? undefined : 'He is not Upstairs.'), run: (z, _a, t) => { comeDown(z.w, z.o!, t!, true); return `${nm(t!)} is back on the street, and they were glad to see ${him(t!)}.`; } },
  } },
  { key: 'inside', label: 'YOUR PEOPLE INSIDE', tip: 'Whoever you have put in the police, the courts, City Hall, the unions, the papers and the prisons. They are on Seats of Power.', cheats: {
    up: { label: 'Send one of them up', hint: 'A rung, today, and no list.', can: someInside, subs: (z) => placed(z.w).filter((m) => nextOf(m) && (!nextOf(m)!.seat || chairFor(z.w, m))).map((m) => ({ key: String(m.who), label: nm(z.w.people[m.who]), hint: `To be ${nextOf(m)!.is}` })), run: (z, a) => { const m = placedAs(z.w, a)!; rise(z.c, m); return `${nm(z.w.people[m.who])} is ${rungOf(m).is}.`; } },
    lists: { label: 'Have the lists read today', hint: 'For everybody whose name is on one.', can: (z) => someInside(z) ?? (placed(z.w).some((m) => m.list !== undefined) ? undefined : 'Nobody is on a list.'), run: (z) => { for (const m of placed(z.w)) if (m.list !== undefined) settleList(z.c, m); return 'They have read them out.'; } },
    hush: { label: 'Nobody has noticed', hint: 'No talk about any of them, and nothing to be found.', can: someInside, run: (z) => { for (const m of placed(z.w)) { m.talk = 0; m.bent = 0; } return 'You would think that they had never met you.'; } },
    owe: { label: 'They remember who did it', hint: 'Every one of them is yours, and good at the work.', can: someInside, run: (z) => { for (const m of placed(z.w)) { m.tie = 95; m.record = 90; m.cool = undefined; } return 'They would all do most things for you.'; } },
    seen: { label: 'Send round the two men with the ledger', hint: 'For whoever is talked about the most.', can: someInside, run: (z) => { const m = placed(z.w).sort((a, b) => b.talk - a.talk)[0]; raise(z.c, 'placed_seen', { who: m.who }); return `They have asked ${nm(z.w.people[m.who])} for a room with a door.`; } },
  } },
  { key: 'law', label: 'THE LAW', tip: 'What the police have heard of your outfit. Jobs and rackets are two different files.', cheats: {
    quiet: { label: 'Empty both files', hint: 'Nobody has heard of any jobs, or of any rackets.', can: outfit, run: (z) => { orgOf(z.w, z.o!).noise = { jobs: 0, rackets: 0 }; return 'Two drawers at the precinct are empty.'; } },
    loud: { label: 'Fill both files', hint: 'To see what it is like.', can: outfit, run: (z) => { orgOf(z.w, z.o!).noise = { jobs: 85, rackets: 85 }; return 'Somebody at the precinct has asked for a second drawer.'; } },
    umbrella: { label: 'Stand under an umbrella', hint: 'A bigger outfit\'s lawyers and captains look after yours, for nothing.', can: (z) => outfit(z) ?? (orgOf(z.w, z.o!).tier === 1 ? '' : undefined), subs: (z) => pick(z, orgs(z.w, 1).filter((o) => o !== z.o)), run: (z, a) => { shelter(z.w, z.o!, at(z, a), 0); return `If the police come, somebody from ${at(z, a).name} will see to it.`; } },
    trust: { label: 'Clean up after the informant', hint: 'Your policeman trusts you, and nobody has noticed a thing.', can: (z) => (z.v.law.informant ? undefined : ''), run: (z) => { const i = z.v.law.informant!; i.trust = 95; i.signs = 0; i.lies = 0; return 'He believes every word, and so does everybody else.'; } },
  } },
  courtLevers,
  storyLevers, ...sceneLevers, vigilLevers(),
  ownLevers,
  honestLevers, fiddleLevers, owedLevers,
  bookLevers,
  lawLevers,
  livesLevers,
  firmLevers,
  tapeLevers, dinnerLevers,
  coverLevers,
  { key: 'wars', label: 'YOUR OWN WARS', tip: 'A war between two men and their crews, short of a war between outfits. The full kind is under War and the state.', cheats: {
    feud: { label: 'Start one with him', hint: 'Whoever is chosen below, if he is in the life.', can: (z, t) => outfit(z) ?? (!t || t.id === z.me.id || !isAlive(t) || t.outfitId === null ? 'Choose somebody below, in any outfit but no friend of yours.' : feudsOf(z.w, z.me.id).some((f) => f.a === t.id || f.b === t.id) ? 'You are at it already.' : undefined), run: (z, _a, t) => { startFeud(z.c, z.me, t!); return `It is you and ${nm(t!)} now.`; } },
    end: { label: 'End them all', hint: 'Every war of your own, called off.', can: (z) => (feudsOf(z.w, z.me.id).length ? undefined : 'You have none.'), run: (z) => { for (const f of feudsOf(z.w, z.me.id)) f.done = { d: z.w.day, how: 'It was dropped. Neither of them could say why.' }; return 'You are nobody\'s enemy, for a week or so.'; } },
    board: { label: 'Turn over the war board', hint: 'Every face on their side, his habits, and where he will be.', can: (z) => (boardsOf(z.w).length ? undefined : 'There is no war on the board.'), run: (z) => { for (const b of boardsOf(z.w)) { const x = z.w.wars.find((y) => y.id === b.war)!, e = z.w.outfits[x.a === z.o?.id ? x.b : x.a]; for (const p of members(z.w, e)) b.seen[p.id] = 3; } return 'You know where all of them have breakfast.'; } },
  } },
  { key: 'high', label: 'THE TOP, AND THE BOTTOM', tip: 'What the man above wants, what your captains think of your line, who can name you, and what is left when you\'ve lost it.', cheats: {
    ask: { label: 'Be asked for something', hint: 'By the man above you, today.', can: (z) => (!isCaptain(z.w) ? '' : high(z.w).ask ? 'He\'s waiting for something already.' : undefined), subs: () => (Object.keys(ORDERS) as (keyof typeof ORDERS)[]).map((k) => ({ key: k, label: ORDERS[k].label })), run: (z, a) => { const b = z.w.people[z.o!.boss!], x = want(z.c, b, z.o!, a as keyof typeof ORDERS); if (!x) return 'He couldn\'t think of anybody to do it to.'; asked(z.c, x); raise(z.c, 'v2_order', {}); return 'He has sent for you.'; } },
    done: { label: 'Do whatever he asked for', hint: 'And let him find out that you did.', can: (z) => (high(z.w).ask ? undefined : ''), run: (z) => { const h = high(z.w), b = z.w.people[h.ask!.by]; h.ask = undefined; h.kept++; remember(z.w, b.id, z.me.id, { kind: 'esteem', act: 'v2_did_as_asked', w: 20 }); return 'He is delighted, and can\'t say with what.'; } },
    round: { label: 'Bring them all round', hint: 'Every captain is for your line, for a year.', can: (z) => (high(z.w).line ? undefined : ''), run: (z) => { for (const p of members(z.w, z.o!)) if (p.rank === 'capo') high(z.w).said[p.id] = { n: 50, until: z.w.day + 365 }; return 'They\'ve never agreed with anything so much.'; } },
    taken: { label: 'Have one of your men taken', hint: 'He knows who sent him, and they\'re asking.', can: (z) => (z.o && members(z.w, z.o).filter((p) => p.id !== z.me.id && free(z.w, p)).length > 1 ? undefined : ''), run: (z) => { const [a, b] = members(z.w, z.o!).filter((p) => p.id !== z.me.id && free(z.w, p)); ladder(z.c, a, b, 'something at the docks', a.hood); return 'It\'s on The Work page.'; } },
    silent: { label: 'Everybody keeps quiet', hint: 'Nobody who has been taken says your name.', can: (z) => (high(z.w).ladders.length ? undefined : ''), run: (z) => { high(z.w).ladders = []; return 'They\'ve all asked for a priest.'; } },
    fall: { label: 'Lose all of it', hint: 'Tonight, by the kitchen door.', can: (z) => (z.o && !fallOf(z.w) && ['boss', 'underboss', 'capo', 'consigliere'].includes(z.me.rank) && orgOf(z.w, z.o).tier <= 3 ? undefined : ''), run: (z) => walkOut(z.c, 'walked') },
    forget: { label: 'Nobody is looking for you', hint: 'They\'ve been told that you\'re dead.', can: (z) => (fallOf(z.w) ? undefined : ''), run: (z) => { fallOf(z.w)!.hot = 0; return 'There was a small service. It rained.'; } },
    talk: { label: 'Everybody wants you back', hint: 'They\'ve all begun to say how it was.', can: (z) => (fallOf(z.w) ? undefined : ''), run: (z) => { const f = fallOf(z.w)!; f.back = 40; f.helped = [...new Set([...f.helped, ...f.men.slice(0, 8)])]; return 'It wasn\'t like that, but nobody corrects them.'; } },
  } },
  { key: 'city', label: 'THE CITY', tip: 'The tide that every outfit lives in. It fills up with new crews, something sparks, there is a bloodletting, and then a quiet.', cheats: {
    tide: { label: 'Turn the tide', hint: 'Go straight to another part of the cycle.', subs: (z) => (Object.keys(CYCLE) as (keyof typeof CYCLE)[]).filter((k) => k !== z.v.cycle.phase).map((k) => ({ key: k, label: CYCLE[k].label, hint: CYCLE[k].line })), run: (z, a) => { const cy = z.v.cycle; cy.phase = a as typeof cy.phase; cy.since = z.w.day; if (a === 'blood') cy.peak = 0; return `${CYCLE[cy.phase].label}. ${CYCLE[cy.phase].line}`; } },
    table: { label: 'Call a table', hint: 'Your people\'s outfits sit down in a week.', can: (z) => outfit(z) ?? (z.v.calls.some((x) => x.who === communityOf(z.o!.heritage)) ? 'One is called already.' : undefined), subs: (z) => Object.values(ISSUES).filter((i) => !i.against && (!i.who || i.who.includes(communityOf(z.o!.heritage)))).map((i) => ({ key: i.key, label: i.label, hint: i.ask[0].includes('{') ? undefined : i.ask[0] })), run: (z, a) => { const k = communityOf(z.o!.heritage); return call(z.c, k, a as IssueKey, z.o!, undefined, 7) ? `${cap(COMMUNITIES[k].label)} meets in a week.` : 'Nobody came.'; } },
    lessons: { label: 'Stop the explanations', hint: 'No more letters about how things work.', can: (z) => (z.v.taught.all === undefined ? undefined : ''), run: (z) => { z.v.taught.all = z.w.day; return 'You will work it out.'; } },
    relearn: { label: 'Explain it all again', hint: 'Each thing, the next time you meet it.', can: (z) => (z.v.taught.all !== undefined || Object.keys(z.v.taught).length ? undefined : ''), run: (z) => { z.v.taught = {}; return 'Somebody will take you through it, as it comes up.'; } },
  } },
];

const find = (key: string) => { const [g, k] = key.split('.'); return GROUPS.find((x) => x.key === g)?.cheats[k]; };
const row = (z: Z, key: string, d: CheatDef, t?: Person): CheatRow => { const no = d.can?.(z, t), subs = no === undefined ? d.subs?.(z, t) : undefined; return { key, label: d.label, hint: d.hint, block: no ?? (subs && !subs.length ? 'There is nobody and nothing for it now.' : undefined), subs }; };

function backroomView(z: Z, arg: unknown): { groups: CheatGroup[] } {
  const t = z.w.people[(arg as { target?: number } | undefined)?.target ?? z.me.id];
  return { groups: GROUPS.map((g) => ({ key: g.key, label: g.label, tip: g.tip, cheats: Object.entries(g.cheats).map(([k, d]) => row(z, `${g.key}.${k}`, d, t)).filter((r) => r.block !== '') })).filter((g) => g.cheats.length) };
}

export const cheats: Part = {
  key: 'cheats', pages: { backroom: backroomView },
  commands: {
    cheat: (c, arg) => {
      const { key, arg: a = '', target } = arg as { key: string; arg?: string; target?: number }, z = zOf(c), d = find(key), t = target === undefined ? undefined : z.w.people[target];
      if (!d) return undefined;
      const r = row(z, key, d, t);
      return r.block !== undefined || (r.subs && !r.subs.some((s) => s.key === a)) ? undefined : d.run(z, a, t);
    },
  },
};
