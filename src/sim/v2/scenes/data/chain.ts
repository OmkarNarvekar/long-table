// The daisy chain. Six companies made of paper pass a tanker of petrol along, and the tax disappears. The last company needs a name for the
// bank, and it's the name of the player's own daughter, or nephew, or sister: the honest one, the accountant. She hasn't come for help. She
// has come to ask whether it was him. Everything that says who it was is on the table at the first lunch: three pens, a parking ticket in a
// folder, somebody who thinks that she ought to have something put by, and a guest who asks everybody what their father was called.
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Shame, Slight, Works, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { atOdds, Close, outranks, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, ReasonPart, SumPart } from '../../../directors/parts';
import { die } from '../../../life';
import { rankValue } from '../../../outfits';
import { jail } from '../../../prison';
import { leaveLife } from '../../../scenekit';
import type { Person } from '../../../types';
import { isAlive, kinWord, P, skill, tieWord, type Ctx } from '../../../world';
import { era, me, members, mine, pay, tell, yearOf } from '../../kit';
import { arrival, by, DeadPart, notIn, stranger, sum } from '../cast';
import { Deed, Marks, said, Story, Then, type ChapterDef } from '../kit';
import { Earns, Forgotten, Joins, Noise, Talk } from '../results';

/** Whoever is doing one of these already doesn't leave it to do sums. */
const SETTLED = ['priest', 'bishop', 'judge', 'prosecutor', 'politician', 'patrolman', 'sergeant', 'detective', 'captain', 'agent', 'warden', 'guard', 'child', 'editor', 'official'];
const one = (c: Ctx, so: Cast, k: string): Person | undefined => P(c.w, Number(so[k] ?? -1));
const pa = (c: Ctx, so: Cast) => c.w.people[one(c, so, 'heir')?.father ?? -1];
/** They were there when she was given a name, so they know the one that she dropped. */
const blood = (c: Ctx, so: Cast) => { const h = one(c, so, 'heir'), k = one(c, so, 'kin'); return !!h && !!k && [RING.parents, RING.siblings, RING.grandparents, RING.uncles].some((ring) => ring(c.w, h).includes(k)); };

/** Nobody on the paper shares a name with the man in the cab, or it reads as a slip. */
const apart = (p: Person, c: Ctx, so: Cast) => p.last !== one(c, so, 'driver')?.last;

/** The letter in the middle of the name. The partner puts in whoever the father is, as he would at home. */
const initialOf = (c: Ctx, so: Cast) => { const f = pa(c, so)?.first[0], h = one(c, so, 'heir')?.first[0]; return so.who === 'partner' && f ? f : ['B', 'K', 'R', 'D'].find((l) => l !== f && l !== h)!; };

// ---------------------------------------------------------------- how it has gone between the two of them

const more = (k: 'trust' | 'taste', n: number): Marks => new Marks(k, (s) => s.n(k) + n);
/** She has a head for it, and she knows. */
const keen = (s: Stage) => { const h = s.p('heir'); return !!h && (skill(h, 'cunning') >= 11 || h.traits.some((t) => ['greedy', 'ambitious', 'gambler', 'modern'].includes(t))); };

/** Why his books are in order. The first that is so is what she says, or what the page does. */
const CAREFUL: readonly [When, string][] = [
  [said('offer:paper'), 'You\'d asked who was on the paper, so {partner} sent you all of it, tied up with ribbon, and you gave it to {heir} to look over. It\'s what you\'ve always done with paper.'],
  [said('offer:sleep'), 'There were two drivers, because of you, so there had to be two lots of wages. You gave them to {heir} to do. It was only wages.'],
  [(s) => !!wise(s) && !s.holds(said('offer:no')), 'Somebody with a pencil ought to go through the petrol, your consigliere said, and you know only one person who sharpens one. You gave it to {heir}.'],
  [(s) => skill(s.you, 'acumen') >= 13 && s.holds(said('offer:no')), 'You\'d said no to the petrol. You have your books done properly, once a year, by {heir}, and there was petrol in them all the same.'],
  [(s) => skill(s.you, 'acumen') >= 13, 'You have your books done properly, once a year, by {heir}. This year there was some petrol in them.'],
];
const ORDINARY: readonly [When, string] = [() => true, 'You gave {heir} a box of paper to put straight, the way that you do every year, and there was some petrol in it.'];
function wise(s: Stage): Person | undefined { const o = mine(s.w), p = o && members(s.w, o).find((q) => q.rank === 'consigliere'); return p && p.id !== s.you.id && isAlive(p) && skill(p, 'acumen') >= 12 ? p : undefined; }

// ---------------------------------------------------------------- what happens by itself

/** She keeps the figures for them from now on, whatever they'd have had her do. */
const post = (s: Stage) => { const h = s.p('heir'); if (h) h.role = 'fixer'; };
/** Eight months on, the state gets to whoever's name was on the last one. */
function state(s: Stage) {
  const on = String(s.x.stuck ?? ''), p = on === 'you' ? s.you : s.p(on); if (!isAlive(p)) return;
  if (on === 'you') { const n = Math.min(s.you.wealth * 0.3, era(s.w, 2500)); pay(s.w, -n, 'the state, for petrol'); new Heat(14).run(s); tell(s.c, 'Two very polite men', `They've come about a petrol company. Your name is on the last of the paper, where you put it. They asked if anybody else had known, and you said that nobody had. It has cost you $${Math.round(n).toLocaleString('en-US')}, and they've opened a drawer for you downtown.`); return; }
  if (p.inside) return; jail(s.c, p, 1, 'a false return');
  tell(s.c, 'They came for number six', `Two very polite men went to see ${p.first} ${p.last} this morning, about a petrol company. ${p.sex === 'm' ? 'He' : 'She'} is the director. It'll be a year, in Halloran. ${on === 'man' ? 'There was a folder ready for them, in order of date.' : `${p.sex === 'm' ? 'He' : 'She'} asked them what a director was.`}`);
}

// ---------------------------------------------------------------- what is on the paper

const INITIAL = `[who:partner? "And there's {letter} in the middle. I haven't got a middle name. {pa}"|][who:man? "And there's {letter} in the middle. I haven't got one. It's a mistake that's on my driving licence, and nowhere else. {kin} has had that licence, for the car, and so has whoever got rid of my parking ticket."|][who:kin? "And there's {letter} in the middle. I dropped that name when I was seven. It isn't on anything. It'd have to be somebody who's known me since then."|]`;

/** What he says to her, and how it goes. `ends` are the last lines, which depend on where they are. */
const asked = (e: { no: string; doubt: string; truth: string; leave: string; yes: string }): ChapterDef['answers'] => ({
  truth: { say: [['told:proud', `"No. But I told {partner.him} all about you. I was showing off."`], `"No. But {partner.he} met you at my table."`], hint: `It's true, and nobody's asked you for it. {heir.He}'d want to know what else you've told people.`, does: [more('trust', 2), new Marks('tog', 'yes'), new Name('honour', 2), new Then('up', [2, 5])], ends: e.truth },
  no: { say: `"No."`, hint: `It's true. {heir.He}'s heard you say it before, though, about other things.`, goes: [
    { odds: (s) => Math.max(0.15, Math.min(0.85, 0.35 + s.you.rep.honour * 0.008 + skill(s.you, 'presence') * 0.01)), does: [new Marks('tog', 'yes'), new Then('up', [2, 5])], ends: e.no },
    { does: [more('trust', -1), more('taste', 1), new Marks('tog', 'yes'), new Marks('solo', 'yes'), new Then('signed', [6, 11])], ends: e.doubt },
  ] },
  leave: { say: `"Leave it with me."`, hint: `{heir.He}'d be out of it. {heir.He}'d know as well that you hadn't answered.`, does: [more('trust', -1), new Marks('tog', 'no'), new Then('alone', [2, 5])], ends: e.leave },
  yes: { say: `"Yes. I signed it."`, hint: `It wasn't. But {heir.he}'d stop looking, and whoever it was would never have to be asked by {heir.him}.`, does: [more('trust', -3), new Marks('lie', 'yes'), new Marks('tog', 'no'), new Wound('heir', 'v2_chain_was_me', 12), new Then('alone', [2, 5])], ends: e.yes },
});

const RIGHT: Record<'partner' | 'man' | 'kin', string> = {
  partner: `{heir} had it underlined already. "Fathers," {heir.he} said. "All six of us." {heir.He} put the sheets back in order and did up {heir.his} coat. "I'd like to see how {partner.he} takes {partner.his} tea."`,
  man: `"Three clips," said {heir}. "Nobody else on earth would use three clips." {heir.He} gave you {heir.his} own copy to look at, on which {heir.he}'d written the name an hour ago, in pencil, very small.`,
  kin: `{heir} didn't write it down. {heir.He} got as far as the {initial}, and put the top back on {heir.his} pen. "{kin.He}'ll have thought that it was a present," {heir.he} said.`,
};
/** He has said a name. If it's the wrong one, somebody has been asked something that they'll remember. */
const names = (k: 'partner' | 'man' | 'kin', wrong: string): Pick<ChapterDef['answers'][string], 'goes'> => ({ goes: [
  { when: `who:${k}`, does: [more('trust', 1), new Learns('you', 'acumen', 0.6), new Then('signed', [2, 5])], ends: RIGHT[k] },
  { does: [new Slight(k, 'v2_chain_accused', 14), more('taste', 1), new Then('signed', [3, 6])], ends: wrong },
] });
const NAMES: ChapterDef['answers'] = {
  partner: { say: `"{partner}. {partner.He} did the lot."`, hint: `{partner.He}'d have filled in {heir.his} sheet the same way as the others.`, ...names('partner', `You telephoned Gull Strand from a box. {partner.He} was hurt, and then {partner.he} was polite, which was worse. When you got back to the car {heir} had the engine running. "It isn't my father's letter," {heir.he} said. "I'd have told you, if you'd waited."`) },
  man: { say: `"{man}. It'd have been tidier that way."`, hint: `{man.He}'s seen to {heir.his} papers before, and {man.he} can't leave a line blank.`, ...names('man', `You went and asked {man.him}. {man} showed you {man.his} own copy, in a folder, with a note on it to ask you whose the last name was. {man.He} was going to ask you on Friday. {heir} had said in the car that it wouldn't be {man.him}, and had shown you why, but you'd been driving.`) },
  kin: { say: `"{kin}. {kin.He} wants you to have something."`, hint: `{kin.He}'s got one of the pens. {kin.He}'d have thought that it was good for you.`, ...names('kin', `You asked {kin.him} at the door, and {kin.he} had to sit down on the stairs. It took {heir} an hour to put that right. "You didn't look at the letter," {heir.he} said to you afterwards. "I asked you to look at the letter."`) },
};

export const CHAIN = new Story('v2_chain', {
  name: 'The daisy chain', about: 'Six companies made of paper, one tanker of petrol, and a name that you know on the last of them.',
  years: [1982, 1992], rests: 80, first: 'lunch', needs: ['in the life'],
  cast: {
    heir: new Close([RING.children, RING.nephews, RING.siblings, RING.grandchildren, RING.matesSiblings, RING.matesNephews, RING.cousins, RING.childrensMates, RING.friends], { life: false, age: [21, 46], also: (p) => !SETTLED.includes(p.role) && !p.traits.includes('slow'), better: (p) => (p.role === 'clerk' || p.role === 'accountant' ? 6 : 1) + skill(p, 'acumen') / 6 }),
    man: new Close([RING.men, RING.mates], { life: true, age: [20, 72], never: [outranks, atOdds], also: (p, c, so) => notIn('heir')(p, c, so) }),
    kin: new Close([RING.parents, RING.siblings, RING.uncles, RING.grandparents, RING.cousins, RING.mate, RING.siblingsMates], { to: 'heir', age: [19, 88], never: [], also: (p, c, so) => notIn('heir', 'man')(p, c, so) }),
    driver: new PersonPart({ life: false, age: [22, 60], roles: ['dockworker', 'idle', 'baker', 'clerk', 'shopkeeper'], also: (p, c, so) => stranger(c.w, p) && notIn('heir', 'man', 'kin')(p, c, so), better: (p, { w }) => (isAlive(P(w, p.spouse)) ? 8 : 1) }),
    who: new ReasonPart({ man: () => 1, partner: (c, so) => (pa(c, so) ? 1 : 0), kin: (c, so) => (blood(c, so) ? 1 : 0) }),
    cut: sum(1200),
  },
  later: {
    partner: new Later(), signer: new Later(),
    widow: new Close([RING.mate, RING.parents, RING.children, RING.siblings], { to: 'driver', age: [18, 90], never: [], optional: true }),
    aunt: new PersonPart({ life: false, sex: 'f', age: [58, 92], roles: ['homemaker', 'retired', 'seamstress', 'shopkeeper', 'idle'], also: (p, c, so) => stranger(c.w, p) && notIn('heir', 'kin', 'driver', 'widow')(p, c, so) && apart(p, c, so) }),
    clerk: new PersonPart({ life: false, age: [18, 44], roles: ['clerk', 'idle', 'student', 'homemaker', 'seamstress', 'shopkeeper'], also: (p, c, so) => stranger(c.w, p) && notIn('heir', 'kin', 'driver', 'widow', 'aunt')(p, c, so) && apart(p, c, so) }),
    owner: new PersonPart({ life: false, age: [28, 80], roles: ['shopkeeper', 'baker', 'landlord'], also: (p, c, so) => stranger(c.w, p) && notIn('heir', 'kin', 'driver', 'widow', 'aunt', 'clerk')(p, c, so) && apart(p, c, so) }),
    lost: new DeadPart((p, { w }) => p.died !== undefined && yearOf(p.died) >= 1941 && yearOf(p.died) <= 1945 && p.died - p.born > 20 * 365 && stranger(w, p), { optional: true }),
    other: new PersonPart({ optional: true, life: false, age: [30, 80], roles: ['idle', 'retired', 'dockworker'], also: (p, c, so) => stranger(c.w, p) && notIn('heir', 'kin', 'driver', 'widow', 'aunt', 'clerk', 'owner')(p, c, so) && apart(p, c, so) }),
    initial: new NotePart(initialOf), letter: new NotePart((c, so) => { const l = initialOf(c, so); return `${'AEFHILMNORSX'.includes(l) ? 'an' : 'a'} ${l}`; }),
    notpa: new NotePart((c, so) => { const p = pa(c, so); return !p ? 'nobody in my family is' : p.id === me(c.w).id ? 'you aren\'t' : `${p.id === me(c.w).father ? 'Dad' : 'my father'} ${isAlive(p) ? 'isn\'t' : 'wasn\'t'}`; }),
    pas: new NotePart((c, so) => (pa(c, so)?.id === me(c.w).id ? 'It\'s yours.' : pa(c, so) && pa(c, so)?.id === me(c.w).father ? 'It\'s your father\'s.' : `It's ${one(c, so, 'heir')?.first}'s father's.`)),
    pa: new NotePart((c, so) => {
      const p = pa(c, so), y = me(c.w); if (!p) return 'I don\'t know who has.'; if (p.id === y.id) return 'The only one of those that I know is you.';
      return `It's ${p.id === y.father ? 'our' : 'my'} father's letter. ${isAlive(p) ? 'He\'s' : 'He was'} ${p.first}.`;
    }),
    whose: new NotePart((c, so) => { const h = one(c, so, 'heir'), k = one(c, so, 'kin'); if (!h || !k) return 'a friend'; const mine_ = kinWord(c.w, me(c.w), k); return mine_ ? `your ${mine_}` : `${h.first}'s ${tieWord(c.w, h, k)}`; }),
    small: sum(110), price: sum(900), bill: new SumPart(({ w }) => era(w, 110000)),
  },
  doors: {
    found: (s) => (CAREFUL.some(([is]) => s.holds(is)) ? 'weekend' : 'polite'),
    signed: (s) => (s.x.who === 'man' ? 'tidy' : s.x.who === 'kin' ? 'nestegg' : s.x.tog === 'yes' ? 'sheet' : 'hat'),
    strand: (s) => (s.x.tog === 'yes' ? 'sheet' : 'hat'),
    decides: (s) => (s.n('trust') < 0 ? 'gone' : s.x.tog === 'yes' && (s.x.share === 'yes' || s.x.proper === 'yes') && s.n('taste') + (keen(s) ? 1 : 0) >= 3 ? 'runs' : 'firm'),
  },
  deeds: { state },
  fades: 'The petrol station has changed its name, and there\'s a different plant in the window. Nobody mentions the paper.',
  chapters: {
    lunch: {
      stamp: 'SUNDAY LUNCH', art: 'table', mood: 'warm', size: 0.4, with: ['heir', 'man', 'kin'],
      brings: (c, x): Cast => (x.partner !== undefined ? {} : { partner: arrival(c, { role: 'shopkeeper', heritage: 'russian', ages: [41, 58], hood: Math.max(0, c.w.hoods.findIndex((h) => h.name === 'Gull Strand')) }) }),
      opens: [new Works('heir', 'accountant'), (s) => { const h = s.p('heir'); if (h) h.skills.acumen = Math.max(h.skills.acumen, 14); }],
      title: 'Three pens in a box',
      words: `{partner.name} came to lunch, all the way from Gull Strand, with flowers for the table and three fountain pens in a box, to match the one in {partner.his} own pocket. One was for you. One was for {man.name}, one of your own, who'd only looked in about {heir}'s parking ticket, with everything to do with it in a folder. The last was for {kin.name}, {whose}, who'd been saying that {heir} ought to have something put by.\n\n{partner.He}'s in petrol. {partner.He} asked everybody at the table what their father was called. Where {partner.he} comes from, your father's initial goes in the middle of your name, and you can't say good morning to somebody until you know it. {heir.name} is your {heir.kin}, and an accountant, and was telling {kin} about a conference in Lisbon.\n\n"And who does the arithmetic," said {partner}, "in this family?"`,
      answers: {
        proud: { say: `"{heir} does. Ask anybody."`, hint: `You've told the postman. You may as well tell somebody who's in business.`, does: [new Marks('told', 'proud'), new Bond('heir', 'v2_chain_proud', 5), new Then('offer', [5, 12])], ends: `You told {partner.him} about the medal, and about the other medal. {heir} looked at {heir.his} plate. "A good head and a clean name," said {partner}. "You're a rich {you.man}." {partner.He} took out {partner.his} own pen and wrote something on the inside of a matchbook with it.` },
        shy: { say: `"We all use our fingers."`, hint: `{partner.He}'d understand that {partner.he}'d been told something.`, does: [new Marks('told', 'shy'), new Learns('you', 'discretion', 0.5), new Then('offer', [5, 12])], ends: `{partner} laughed very politely, and passed {heir} the salt. "I too," {partner.he} said. "But I'm looking at everybody's fingers, and there's one of you who has washed them." ` },
        her: { say: `"Try {heir.him}."`, hint: `{heir.He}'d enjoy it more than Lisbon.`, does: [new Marks('told', 'her'), more('taste', 1), new Then('offer', [5, 12])], ends: `{partner} gave {heir.him} a sum with six companies in it, and {heir.he} did it on the tablecloth. "That isn't a business," {heir.he} said. "That's a way of losing something." {partner} offered to buy the tablecloth.` },
      },
    },
    offer: {
      stamp: 'A PETROL STATION', art: 'car', mood: 'dark', size: 0.5, with: ['partner', 'driver'], broken: 'folded',
      title: 'Six companies and one tanker',
      words: `It's one in the morning, and {partner} is drawing it for you on the back of a road map. There's one tanker. It goes from the harbour to this pump, and that's all that it does. But on paper it's sold six times on the way, by six companies, and it's the last one that has to send the state its tax. That's a quarter on every gallon.\n\n"So the state writes to number six," {partner.he} says. "It waits. It writes again. At last it goes there, and there's a door, and a plant. By then we have a new number six." It needs very little, a number six. It needs a name, for the bank. {partner} would be glad if you had a share, and if nobody stopped a tanker in your streets. There'd be {cut} in it for you, to start with.\n\nThe tanker's {driver.name}'s. {driver.He}'s asleep at the wheel, with the engine running.`,
      answers: {
        take: { say: `"I'll have a share."`, hint: `It's a lovely machine. A child could do it.`, does: [new Earns('cut', 1, 'petrol'), new Marks('share', 'yes'), new Then('found', [70, 110])], ends: `You shook hands on it. {driver} woke up, and said that {driver.he} hadn't been asleep, and backed the tanker into the ice machine.` },
        paper: { say: `"Who's on the paper?"`, hint: `{partner.He} wouldn't mind telling you. Then you'd have been told.`, does: [new Earns('cut', 1, 'petrol'), new Marks('share', 'yes'), new Learns('you', 'acumen', 0.5), new Then('found', [70, 110])], ends: `"Nobody has ever asked me that," said {partner}, delighted. There's somebody's aunt. There's a very reliable party called Duke. Number six {partner.he} was still seeing to. You could have a share, {partner.he} said, and put the first of it in your top pocket, and you didn't take it out. {partner.He}'d send you copies of everything.` },
        sleep: { say: `"I'm in, if {driver} goes home. Get another driver."`, hint: `Two lots of wages come out of your share before you see it.`, does: [new Earns('cut', 0.6, 'petrol'), new Marks('share', 'yes'), new Bond('driver', 'v2_chain_slept', 14), new Name('honour', 2), new Then('found', [70, 110])], ends: `{partner} looked into the cab. "I'd thought that {driver.he} was thinking," {partner.he} said. {driver.He} had thirteen nights owing. You drove {driver.him} home yourself, and {driver.he} gave you directions with {driver.his} eyes shut.` },
        no: { say: `"It's not for me."`, hint: `{partner.He}'d do it without you. {partner.He}'s had your soup, all the same.`, does: [new Learns('you', 'discretion', 0.5), new Then('found', [70, 110])], ends: `"Of course," said {partner}, and folded up the map. {partner.He} wasn't offended. {partner.He} thanked you for lunch again, and asked to be remembered to {heir}.` },
      },
    },

    // -------------------------------------------------------------- how it's found
    polite: {
      stamp: 'EXCHANGE HILL', art: 'paper', mood: 'tense', size: 0.6, with: ['heir', 'partner'], broken: 'folded', meets: ['widow'],
      opens: [new Marks('signer', (s) => Number(s.x[String(s.x.who)] ?? 0)), new Marks('dead', 'yes'), (s) => { const d = s.p('driver'); if (isAlive(d)) die(s.c, d, 'an accident on the parkway'); }],
      title: '{heir} has shut the glass door',
      words: `{driver.name} went to sleep on the parkway at four in the morning, with a full tanker behind {driver.him}. They could see it from the bridge. It had been thirteen nights in a row.\n\nThe state looked up who {driver.he}'d been working for. So there are two very polite men in the hall at {heir}'s office, with coffee, and {heir} has telephoned you, and shut the glass door behind you. {heir.He}'s holding a photocopy. It's number six, and it's in {heir.his} name.\n\n"I was in Lisbon on that date," {heir.he} says, and puts a finger on the name. ${INITIAL}\n\nIt's been signed with a fountain pen, in a blue that's nearly green. There's some of it on your thumb, because yours leaks. That's where {heir.he}'s looking.\n\n"Was it you?"`,
      answers: asked({
        truth: `"What did you tell {partner.him}?" said {heir}. You told {heir.him} what you'd told {partner.him}. {heir.He} went pink. Then {heir.he} opened the glass door, and asked the two gentlemen if they'd come back in a fortnight, when {heir.he}'d know rather more about petrol than they did.`,
        no: `{heir} kept on looking at your thumb. "All right," {heir.he} said in the end. "Then it's one of the other two pens, or {partner.his}. Go out by the back. They think that you're a client."`,
        doubt: `"No," said {heir}. "All right." {heir.He} held the door for you. The two gentlemen stood up when you went past, both of them, and one of them said your name.`,
        leave: `"I telephoned to ask you something," said {heir}, "and that wasn't it." But {heir.he} let go of the photocopy. {heir.He} told the two gentlemen that {heir.he}'d never heard of any of it, which was the truth, and you saw them write it down like that, with a line under it.`,
        yes: `{heir.He} believed it at once. You hadn't expected it to be so quick. {heir.He} gave you the photocopy as if it were hot, and went out to the two gentlemen, and asked if they'd like some more coffee.`,
      }),
    },
    weekend: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'tense', size: 0.7, with: ['heir', 'partner'], broken: 'folded',
      opens: [new Marks('signer', (s) => Number(s.x[String(s.x.who)] ?? 0)), new Marks('dead', 'no')],
      title: 'It took a weekend',
      words: [...CAREFUL, ORDINARY].map(([is, why]): [When, string] => [is, `${why} It took {heir.him} a weekend.\n\nNumber six is in {heir.his} own name. {heir.He}'s come straight to your kitchen, and it isn't for help. {heir.He} hasn't taken {heir.his} coat off. There's one sheet of paper on the table, on {heir.his} side of it, with {heir.his} hand on top.\n\n"I was in Lisbon on that date," {heir.he} says, and puts a finger on the name. ${INITIAL}\n\nAnd it's been signed with a fountain pen, in a blue that's nearly green. {heir.He} isn't looking at your face. {heir.He}'s looking at your hands. There's some of it on your thumb, because yours leaks.\n\n"Was it you?"`]),
      answers: asked({
        truth: `"What did you tell {partner.him}?" So you went through it all again, the whole lunch. {heir.He} went pink. Then {heir.he} took {heir.his} coat off, and hung it on the back of the chair, and asked if there was any coffee.`,
        no: `{heir} kept on looking at your thumb. "I've got to believe somebody," {heir.he} said. "I'd like it to be you." {heir.He} left {heir.his} coat on, but {heir.he} turned the paper round so that you could read it.`,
        doubt: `"No," said {heir}. "All right." {heir.He} folded the paper in four and put it in {heir.his} coat. "I'll go and find out, then," {heir.he} said. "I only wanted to ask you first."`,
        leave: `"I asked you something," said {heir}. You said it again. {heir.He} took {heir.his} hand off the paper, one finger at a time, and went home. {heir.He} washed up {heir.his} cup first.`,
        yes: `{heir.He} believed it at once. You hadn't expected it to be so quick. "Thank you for telling me," {heir.he} said, and pushed the paper across, and wiped {heir.his} fingers. The blue comes off on everything.`,
      }),
    },

    // -------------------------------------------------------------- up the chain, together
    up: {
      stamp: 'A KITCHEN FLOOR', art: 'paper', mood: 'light', size: 0.4, with: ['heir', 'partner'], broken: 'folded', meets: ['aunt', 'clerk', 'owner', 'lost'],
      title: 'A tin of tomatoes on each',
      words: `{heir} has laid the six of them out on the kitchen floor, in order, with a tin of tomatoes on each to keep it flat. "It's good," {heir.he} says. "I keep looking for the bit that's stupid."\n\nNumber one is a mailbox. Number two is {aunt.name}, who's {aunt.age}. Number three has an office, with a telephone, and {clerk.name} to answer it. [lost? The director of number four is {lost.name}, who's been dead since the war, and has renewed {lost.his} licence twice.|The director of number four has been to prison, and gave that as the address.] Number five is a Mr Duke {owner.last}, with a very good credit rating. Number six is on {heir.his} knees with a tin in {heir.his} hand.\n\n"Somebody's stood over these people while they signed," {heir.he} says. [dead:yes? "The two gentlemen are coming back on Friday, and I've got Thursday off."|"I've got Thursday off."]`,
      answers: {
        aunt: { say: `"Start with {aunt}."`, hint: `People who don't get visitors remember them.`, does: [new Then('aunt', [2, 5])], ends: `{heir} has made a list of questions, with a space after each. You said that you usually just asked people. "I know," {heir.he} said. "I've met some of them afterwards."` },
        office: { say: `"Start with the telephone."`, hint: `Paper comes in envelopes, and somebody has to open them.`, does: [new Then('plant', [2, 5])], ends: `{heir} rang it up to see. It was answered on the first ring, by somebody who sounded so pleased that {heir.he} didn't like to hang up. They talked about the weather for a bit.` },
        how: { say: `"How would you have done it?"`, hint: `{heir.He}'s been waiting for somebody to ask.`, does: [more('taste', 2), new Marks('asked', 'yes'), new Then('aunt', [2, 5])], ends: `It took {heir.him} two hours and the rest of the tomatoes. {heir.He}'d have had five companies, and paid a bit of the tax, now and then, so that nobody ever got lonely. {heir.He} stopped when {heir.he} saw your face. "I'm only saying," {heir.he} said, and began putting the tins back in the cupboard.` },
      },
    },
    aunt: {
      stamp: 'THE THIRD FLOOR', art: 'door', mood: 'light', size: 0.4, with: ['heir', 'aunt', 'partner'], broken: 'dog',
      title: 'When\'s the draw?',
      words: `{aunt.name} had the kettle on before you'd said who you were. She's had nine tickets now, she says, and signed for every one of them, and hasn't won. It's a hamper, or it's a car. She's got her halves in a biscuit tin. They're the annual accounts of number two.\n\nThe one who brings them is charming, she says, and asked after her father. [who:partner? The last time, there were six tickets, all in a row on this table, and {partner.he} did every one of them with the same pen, and blew on them.|][who:man? The last time there were only five tickets. They'd waited for the other one, and it was brought up by somebody who wiped their feet twice. It was in a folder.|][who:kin? The last time there were only five tickets. The other one was late, {partner.he} told her, because whoever had it kept ringing up to ask what it'd be worth in twenty years.|]\n\nShe'd like to know when the draw is.`,
      answers: {
        win: { say: `"It was this morning. You've won."`, cost: 'small', booked: 'a hamper', hint: `You'd have to go and find a hamper.`, does: [more('trust', 1), new Bond('aunt', 'v2_chain_won', 14), new Then('dog', [1, 3])], ends: `"The car?" said {aunt}. You said that it was the hamper. "Oh, well," she said. It had a ham in it, and four kinds of mustard. {heir} has put it down as a distribution to the shareholders, and says that it's the only legal thing that number two has ever done.` },
        truth: { say: `"You're the president of an oil company."`, hint: `She's a right to know. She may want to know what it pays.`, does: [new Esteem('aunt', 'v2_chain_president', 10), new Slight('partner', 'v2_chain_told_aunt', 6), new Then('dog', [1, 3])], ends: `She put her cup down. She asked how long for, and whether her sister knew. {heir} helped her to write a letter, resigning. {aunt} wanted it to say that she'd enjoyed the raffle, and signed it "President", with a flourish, and then wouldn't let go of it.` },
        her: { say: `Let {heir} explain it.`, hint: `You've never seen {heir.him} at work.`, does: [more('taste', 1), more('trust', 1), new Learns('you', 'acumen', 0.4), new Then('dog', [1, 3])], ends: `{heir.He} did it with six biscuits and a saucer. It took four minutes, and you understood it for the first time yourself. "But where's the saucer gone?" said {aunt}. {heir} said that the whole of the state tax office hadn't thought to ask that, and gave her a biscuit.` },
      },
    },
    plant: {
      stamp: 'NUMBER THREE', art: 'telephone', mood: 'light', size: 0.4, with: ['heir', 'clerk', 'partner'], broken: 'dog',
      title: 'Mondays and Thursdays',
      words: `There's a brass plate, a desk, a telephone and a plant. {clerk.name} got the job off a card in a window. It has rung four times since {clerk.he} started, and three of them wanted a taxi. {clerk.He}'s on lesson fourteen of a course in bookkeeping, by post. {clerk.He} doesn't know what the company's for. It's been five months, and {clerk.he} doesn't like to ask now.\n\nBut {clerk.he} opens the envelopes. [who:partner? The six sheets came together, from Gull Strand, in a box that had had chocolates in it.|][who:man? Five of the sheets came together. {heir}'s came by itself, in a folder, with three clips on it and a note asking for a receipt.|][who:kin? Five of the sheets came together. {heir}'s came by itself, in an envelope that somebody had meant for a birthday card.|]\n\n{clerk.He} waters the plant on Mondays and Thursdays. {heir} has been feeling one of the leaves. It's plastic.`,
      answers: {
        warn: { say: `"Don't come in on Monday."`, hint: `One day the state will open that door, and there'd be somebody sitting there.`, does: [more('trust', 1), new Bond('clerk', 'v2_chain_warned', 12), new Slight('partner', 'v2_chain_told_aunt', 6), new Then('dog', [1, 3])], ends: `{clerk} went white, and put {clerk.his} coat on, and came back for the plant. Neither of you said anything. You saw {clerk.him} from the car, waiting for the bus with it, turned towards the sun.` },
        mark: { say: `"Show {heir} lesson fourteen."`, hint: `It's what {heir.he}'s been looking at all this time.`, does: [more('trust', 1), new Marks('hired', 'yes'), new Bond('clerk', 'v2_chain_lesson', 12), new Then('dog', [1, 3])], ends: `{heir} read it standing up, and then sat down with a pencil. They did depreciation. The telephone rang, and neither of them heard it, so you answered it. It was somebody who wanted to go to the airport.` },
        stay: { say: `"Stay where you are, and ring me if anybody comes."`, hint: `You'd have an ear in the place. {clerk.He}'d be the one who was sitting there.`, does: [more('taste', 1), new Learns('you', 'cunning', 0.6), new Slight('clerk', 'v2_chain_stayed', 5), new Noise('rackets', -3), new Then('dog', [1, 3])], ends: `{clerk} rang you that same evening, whispering. Somebody had come. They'd wanted to know if there was a lavatory. {heir} asked you, on the way home, whether you'd have left {heir.him} sitting there.` },
      },
    },
    dog: {
      stamp: 'THE CAR', art: 'car', mood: 'tense', size: 0.6, with: ['heir', 'man', 'kin', 'partner'], broken: 'folded', meets: ['owner'],
      title: 'Mr Duke {owner.last}',
      words: `{owner.name} heard you both out, and whistled, and the director of number five came in from the yard and lay down on {heir}'s foot. He's nearly a greyhound. He's been offered two loans this week.\n\n"{partner.He} only wanted a name," {owner} said. "I wasn't going to give {partner.him} a person." {owner.He} looked at {heir}, and then at the dog. "{partner.He} asked me what his father was called. I said that I never met him, but he was a greyhound. So {partner.he} wrote that in."\n\nIt's on the form. Duke G. {owner.last}.\n\n{heir} hasn't started the car. {heir.He} has all six sheets on {heir.his} lap. There's a letter in the middle of every name. "Mine's {letter}," {heir.he} says[who:partner? . "|, "and {notpa}. ]Four people have got a pen like that, and one of them's you. Well?"`,
      answers: {
        ...NAMES,
        her: { say: `"You know. Go on."`, hint: `{heir.He}'d be right. After that it's {heir.theirs} to settle, and you'd be the one who drives.`, does: [more('trust', 1), more('taste', 1), new Learns('heir', 'presence', 1), new Then('signed', [2, 5])], ends: [
          ['who:partner', `"{partner.He} thinks that everybody has their father in the middle," said {heir}. "It's rather nice. I'm going to be extremely rude to {partner.him} about it." {heir.He} started the car. Mr Duke {owner.last} saw you off the premises.`],
          ['who:man', `"It's {man}," said {heir}. "{man.He} had my licence, for the ticket. {man.He}'d have copied out the mistake, because {man.he} copies everything." {heir.He} started the car. {heir.He} was driving faster than you'd have liked.`],
          `"It's {kin}," said {heir}. {heir.He} looked for somewhere to put the sheets, and then gave them to you. "{kin.He} always said that it was a perfectly good name." {heir.He} drove home very carefully, and missed the turning.`,
        ] },
      },
    },
    alone: {
      stamp: 'YOUR OWN TABLE', art: 'table', mood: 'dark', size: 0.5, with: ['man', 'kin', 'partner'], broken: 'folded',
      title: 'Four pens',
      words: `[lie:yes? {heir} hasn't rung. You've told {heir.him} that it was you, so there's no reason why {heir.he} should.|{heir} rang to ask if you'd found out, and you said that you were seeing to it, and {heir.he} said "Fine", and nothing else.] You've got the photocopy, and a drink.\n\nThere were four of those pens, and one's yours. {man} has one, and {kin}, and {partner} has the one out of {partner.his} own pocket. [who:partner? The letter in the middle of the name is {letter}. {pas} You've thought about who'd ever have asked.|][who:man? The letter in the middle of the name is {letter}, and it's only on {heir.his} driving licence. You've thought about who's ever had that in a drawer.|][who:kin? The letter in the middle of the name is {letter}. It's the name that {heir.he} wouldn't have when {heir.he} was seven.|]`,
      answers: {
        partner: { say: `Go and see {partner}.`, hint: `{partner.He} asks everybody the same question.`, goes: [
          { when: 'who:partner', does: [new Learns('you', 'acumen', 0.6), new Then('signed', [3, 7])], ends: `{partner} didn't deny it. {partner.He} was only sorry that you'd come on the bus side of the street, where there was no awning. {partner.He} asked you to tea, for a proper talk, and named a day.` },
          { does: [new Slight('partner', 'v2_chain_accused', 12), new Then('signed', [3, 7])], ends: `{partner} was hurt. {partner.He} fetched a matchbook and showed you the only thing that {partner.he}'d written since lunch. It was the name of your wine. Then {partner.he} told you, to be helpful, who'd brought the sixth sheet round.` } ] },
        man: { say: `Go and see {man}.`, hint: `{man.He}'s never lost a piece of paper in {man.his} life.`, goes: [
          { when: 'who:man', does: [new Learns('you', 'acumen', 0.6), new Then('signed', [3, 7])], ends: `{man} said that of course it was. {man.He} had been wondering when you'd want the file. {man.He}'d bring it round.` },
          { does: [new Slight('man', 'v2_chain_accused', 14), new Then('signed', [3, 7])], ends: `{man} turned out every drawer that {man.he} had, and there wasn't a thing. {man.He} asked you to sign something that said so. By the time that you'd done that you'd thought of who it was.` } ] },
        kin: { say: `Go and see {kin}.`, hint: `{kin.He}'s never thought that {heir} was properly looked after.`, goes: [
          { when: 'who:kin', does: [new Learns('you', 'acumen', 0.6), new Then('signed', [3, 7])], ends: `{kin} put a finger to {kin.his} lips, though there was nobody else in. It was meant to be a surprise, {kin.he} said. {kin.He}'d show you, if you came on Sunday and didn't tell {heir}.` },
          { does: [new Slight('kin', 'v2_chain_accused', 12), new Then('signed', [3, 7])], ends: `{kin} hadn't even taken the pen out of its box. {kin.He} was saving it. {kin.He} cried a bit, and gave you some cake to take home, and you'd worked out who it was before you'd got to the corner.` } ] },
        card: { say: `Have all three of them sign a birthday card.`, hint: `It's for {heir}, you'd say. {heir.He}'s so hard to buy for.`, does: [new Name('cunning', 3), new Learns('you', 'cunning', 0.6), new Then('signed', [6, 10])], ends: [
          ['who:partner', `{man} put the date. {kin} put four kisses. {partner} wrote {heir}'s name out in full, with the {initial} in the middle of it, and three lines of verse. You've still got to buy a present.`],
          ['who:man', `{partner} wrote three lines of verse. {kin} put four kisses. {man} asked how you wanted it filled in, and wrote {heir}'s name on the envelope, in full, with the {initial}. You've still got to buy a present.`],
          `{partner} wrote three lines of verse. {man} put the date. {kin} wrote {heir}'s name, all of it, with the one that {heir.he} dropped, and looked at it, and said that it was such a pity. You've still got to buy a present.`,
        ] },
      },
    },

    // -------------------------------------------------------------- whoever it was
    tidy: {
      stamp: 'THE BACK ROOM', art: 'bar', mood: 'tense', size: 0.6, with: ['man', 'partner'], broken: 'folded',
      title: 'Three clips',
      words: [
        ['tog:yes', `[solo:yes? {heir} went up the chain by {heir.self}, and it ended here.|You've come with {heir}.] {man.name} has got the file out. {man.He} isn't hiding anything. {man.He}'s rather proud of it. Number six had to have a name by the Friday, and {heir} was in Lisbon, or {man.he}'d have asked. "It was the cleanest one we had," {man.he} says. "All the others have been arrested."\n\n{man.He} got it off the driving licence. {man.He}'d put the licence back in exactly the same place, and {man.he}'d thought that {heir} would be pleased, if it ever came up.\n\n{heir} has read the whole file, standing. "I don't want {man.him} hurt," {heir.he} says to you. "I want {man.him} to fill in the form." It's nine pages. It takes {heir.his} name off, and it wants somebody else's.`],
        `{man.name} has brought the file round. {man.He} isn't hiding anything. {man.He}'s rather proud of it. Number six had to have a name by the Friday, and {heir} was in Lisbon, or {man.he}'d have asked. "It was the cleanest one we had," {man.he} says. "All the others have been arrested."\n\n{man.He} got it off the driving licence, when {man.he} was seeing to the parking ticket. {man.He}'d put it back in exactly the same place. There's a form in the file already for taking {heir}'s name off again. It's nine pages, and it wants somebody else's.`,
      ],
      answers: {
        form: { say: `Give {man.him} the form, and {man.his} own pen.`, hint: `When the state comes, it'd be {man.his} door that they came to.`, does: [more('trust', 1), new Marks('stuck', 'man'), new Dread('man', 'v2_chain_form', 8), new Slight('man', 'v2_chain_form', 8), new Deed('state', 240), new Then('strand', [6, 12])], ends: `It took {man.him} until six o'clock. {man.He} wrote {man.his} own name nine times, in capitals, inside the boxes, and only stopped once, to ask what {man.he} should put for "occupation". [tog:yes? {heir} checked it, and gave {man.him} back page four.|You checked it, and it was perfect.]` },
        side: { say: `"It was tidy. But you ask me first."`, hint: `{man.He}'d walk into the river for you. [tog:yes? {heir} would've heard you say it.|{heir} would hear about it from somebody.]`, does: [more('trust', -2), new Bond('man', 'v2_chain_side', 16), new Then('strand', [6, 12])], ends: `{man} said that {man.he} would, and wrote it down. [tog:yes? {heir} looked at you, and then took the form off the table, and filled in the first page {heir.self}. {heir.He} left a space.|{man.He}'s made a new heading for it: "Ask first."]` },
        hit: { say: `Shut the drawer on {man.his} hand.`, hint: `Everybody would hear what comes of it. [tog:yes? {heir} would be standing next to you.|{heir} would hear, too.]`, does: [more('trust', -2), new Wound('man', 'v2_chain_drawer', 20), new Dread('man', 'v2_chain_drawer', 18), new Name('menace', 4), (s) => { const p = s.p('man'); if (isAlive(p)) p.health = Math.max(20, p.health - 12); }, new Then('strand', [6, 12])], ends: `It's a steel cabinet. Two of the fingers went. [tog:yes? {heir} got {heir.his} scarf round it, and rang for a taxi, and gave the address of the hospital twice, because {heir.his} voice had gone. {heir.He} went with {man.him}. {heir.He} hadn't said a word to you.|{man} apologised. {man.He} asked if you could pass {man.him} the file, because it was getting on the paper.]` },
        out: { say: `"Give me your keys. You're finished here."`, if: (s) => { const p = s.p('man'); return !!p && rankValue(s.you.rank) > rankValue(p.rank); }, hint: `{man.He} knows where everything is, because it was {man.he} who put it there.`, does: [new Wound('man', 'v2_chain_out', 12), new Noise('rackets', 5), (s) => { const p = s.p('man'); if (isAlive(p)) leaveLife(s.c, p); }, new Then('strand', [6, 12])], ends: `There were thirty-one keys, and every one had a label. {man.He} shook hands with everybody. Next day somebody wanted to know where the fuse box was, and there was nobody in the building who could say.` },
      },
    },
    nestegg: {
      stamp: 'THE FRONT ROOM', art: 'door', mood: 'warm', size: 0.6, with: ['kin', 'partner', 'heir'], broken: 'folded',
      title: 'There\'s an eagle on it',
      words: [
        ['tog:yes', `{kin.name}, {whose}, has had it framed. It was going to be a surprise. On the stairs after lunch {partner} had told {kin.him} that a company was better than a savings bond, because nobody ever has to know when to stop. There's an eagle at the top.\n\n"You had to sign, but you were in Lisbon," {kin.he} says to {heir}, "so I did it for you. I put your whole name. You dropped it. I didn't." {kin.He}'d like to know if it has gone up.\n\n{heir} is holding the frame. {heir.He}'d had a good deal to say in the car. "{kin.He} thinks that it's real," {heir.he} says, very low, to you. "Don't."`],
        `{kin.name}, {whose}, has had it framed. It's behind the wardrobe, for {heir}'s birthday. On the stairs after lunch {partner} had told {kin.him} that a company was better than a savings bond, because nobody ever has to know when to stop. There's an eagle at the top.\n\n"It wanted signing, but there was the Lisbon thing," {kin.he} says, "so I did it. I put the whole name. {heir.He} dropped it. I didn't." {kin.He}'d like to know if it has gone up. {kin.He} asks you to hold it for a minute, so that {kin.he} can see how it'd look.`,
      ],
      answers: {
        hang: { say: `Ask where it's going to hang.`, hint: `{heir}'s name would have to be got off it without anybody telling {kin.him}, and {kin.he}'d go on asking.`, does: [more('trust', 2), new Bond('kin', 'v2_chain_hung', 12), new Then('strand', [6, 12])], ends: `Over the sideboard. You held it, and [tog:yes? {heir} knocked the nail in|{kin} knocked the nail in], and there's a little brass lamp that goes with it. {kin} says that anybody who comes in will ask, and {kin.he} hopes that they do.` },
        tell: { say: `Tell {kin.him} what it is.`, hint: `{kin.He}'d never do it again. {kin.He}'d never give anybody anything again, either.`, does: [new Shame('kin', 'v2_chain_told_kin', 9), new Learns('kin', 'discretion', 2), new Name('honour', 3), new Then('strand', [6, 12])], ends: `{kin.He} didn't say anything. {kin.He} got a knife and took the eagle out from the back, very neatly, and gave it to you, and hung the frame up without it. It's still there. It's got the wallpaper in it.` },
        buy: { say: `"I'll buy it off {heir.him}. What's it worth?"`, cost: 'price', booked: 'a certificate with an eagle on it', hint: `{kin.He}'d never have to know. You'd have to pay what {kin.he} thinks it's worth.`, does: [more('taste', 1), more('trust', 1), new Bond('kin', 'v2_chain_bought', 10), new Bond('heir', 'v2_chain_bought_heir', 5), new Then('strand', [6, 12])], ends: `"{price}," said {kin}, and had to sit down. It was double what {kin.he}'d thought on the day that {kin.he} signed it. The money went to {heir}, in an envelope, and [tog:yes? {heir.he} laughed all the way to the corner, and had to hold on to a railing.|{heir.he} rang to ask what it was for, and you said it was for {heir.his} birthday.] {kin} has asked {partner} if there are any more.` },
      },
    },

    // -------------------------------------------------------------- Gull Strand
    sheet: {
      stamp: 'THE BOARDWALK', art: 'table', mood: 'tense', size: 0.8, with: ['heir', 'partner'], broken: 'folded',
      title: 'Four kinds of jam',
      words: `In Gull Strand nobody says anything until there's been tea, and four kinds of jam. Then {partner} says how sorry {partner.he} is. [who:partner? It was {partner.he} who signed. It was meant as respect. If {heir} was on the paper, {partner.he}'d thought, then you and {partner.he} would always be careful of each other.|{partner.He}'d taken {heir}'s name for a present from your side.] But {partner.he}'d like it to stay where it is. A name's like a coat, {partner.he} says. People don't take one off in the street. Somebody on the boardwalk is photographing your car. When he's done he walks along and starts on the one that {heir} came in.\n\n{heir} moves the jam, and puts down a sheet of paper. It's a receipt. "You needed a name for the bank," {heir.he} says. "So I went to the bank. I'm the director. I can sign." All the tax was in there, waiting to be lost. {heir.He}'s sent it to the state. It came to {bill}.[dead:yes? The two very polite men called for the figures on Friday, and went away pleased with {heir.him}.|]`,
      answers: {
        jam: { say: `Have some more jam.`, hint: `{heir.He} hasn't finished. [share:yes? Your share's in that receipt, along with everybody else's.|{heir.He} isn't looking at you, either.]`, does: [(s) => { if (s.x.share === 'yes') pay(s.w, -Math.min(s.you.wealth * 0.2, s.n('cut') * 2), 'your share of the petrol, sent to the state'); }, more('trust', 1), more('taste', 1), new Esteem('partner', 'v2_chain_receipt', 16, 'heir'), new Learns('heir', 'presence', 1), new Then('decides', [24, 45])], ends: `{heir} said that {heir.he}'d do it every quarter for as long as {heir.he} was number six. {partner} read it three times. {partner.He} took {partner.his} glasses off, and wiped them, and asked what {heir}'s present employers were paying {heir.him}. By Tuesday there was a new number six. On the way home {heir} was sick out of the window, and then wanted chips.` },
        proper: { say: `"And what would it cost to do it properly?"`, hint: `{heir.He}'s worked it out. You can tell, because {heir.he}'s gone pink.`, does: [more('taste', 3), new Marks('proper', 'yes'), new Earns('cut', 3, 'petrol'), new Esteem('partner', 'v2_chain_receipt', 12, 'heir'), new Talk(1, 2), new Then('decides', [24, 45])], ends: `There was another sheet. {heir.He} hadn't been going to show it to anybody. Pay the tax on one load in three, it said, and always on time, and nobody ever comes to look. {partner} pulled {partner.his} chair round to that side of the table. They were still at it when the lights came on along the front, and you'd eaten all the jam.` },
        pension: { say: `"There's something to add at the bottom."`, if: ['dead:yes', 'widow'], hint: `{driver} left {widow.name}. It'd come out of {partner.his} pocket, and out of yours.`, cost: 'price', booked: 'a driver\'s family', does: [more('trust', 2), new Owes('widow', 'v2_chain_pension', 22), new Name('honour', 6), new Slight('partner', 'v2_chain_told_aunt', 4), new Then('decides', [24, 45])], ends: `You said the name. {partner} had to ask you who it was. {heir} wrote it in, with a sum, and the word "monthly", and turned the page round, and held out {heir.his} pen, an ordinary one. {partner.He} signed it. {partner.He} put {partner.his} own father in the middle.` },
        over: { say: `"{heir.He}'s with me. That's all that you need to know."`, hint: `It goes by your presence. {heir.He} was doing very well without it.`, does: [more('trust', -2)], goes: [
          { odds: by('presence', 0.2), does: [new Dread('partner', 'v2_chain_with_me', 16), new Talk(3, 0), new Then('decides', [24, 45])], ends: `{partner} put {partner.his} spoon down, and looked at you, and didn't look at {heir} again. There'd be a new number six by the morning. "Nobody asked {partner.him} to be frightened," {heir} said in the car. "I'd asked {partner.him} to read it."` },
          { does: [new Slight('partner', 'v2_chain_with_me', 10), new Heat(6), new Then('decides', [24, 45])], ends: `"I was talking to {heir}," said {partner}. It was the first rude thing that you'd heard {partner.him} say. {heir} finished it by {heir.self}, and very well, and there was a new number six by the morning. The photographs came on Friday: your car, your door, and you, with jam on your chin.` } ] },
      },
    },
    hat: {
      stamp: 'THE BOARDWALK', art: 'table', mood: 'dark', size: 0.7, with: ['partner', 'heir'], broken: 'folded', meets: ['other'],
      title: 'The last company has to have a name',
      words: `In Gull Strand nobody says anything until there's been tea, and four kinds of jam. You've come by yourself. {partner} says how sorry {partner.he} is. [who:partner? It was {partner.he} who signed. It was meant as respect. If {heir} was on the paper, {partner.he}'d thought, then you and {partner.he} would always be careful of each other.|{partner.He}'d taken {heir}'s name for a present from your side.] Of course {heir} can come off it.[dead:yes? {partner.He}'ll send the two polite gentlemen a paper to say that {heir.he} was never on it.|]\n\nBut number six has to have a name. {partner} explains it as if you were a child, with a spoon for each company. A name's like a coat, {partner.he} says. People don't take one off in the street without having another to put on. Somebody on the boardwalk is photographing your car. {partner.He} pours you some more, and waits to hear whose.`,
      answers: {
        mine: { say: `"Mine, then."`, hint: `One day the state would come to your door, and it'd be the right one.`, does: [more('trust', 4), new Marks('stuck', 'you'), new Esteem('partner', 'v2_chain_own_name', 16), new Name('honour', 5), new Deed('state', 240), new Then('decides', [24, 45])], ends: `{partner} wrote it for you, and asked what your father was called, and wrote that too. {partner.He} blew on it. It's a very good signature, and the first thing in the whole six that's true. It'll be in the register, for anybody who looks. {heir} looks at registers all day.` },
        other: { say: `"{other.name}. {other.He} never opens letters."`, if: 'other', hint: `You've seen {other.him} about. {other.He}'s done nothing to you.`, does: [new Marks('stuck', 'other'), more('trust', -1), new Name('honour', -8), new Name('cunning', 2), new Wound('other', 'v2_chain_put_on', 16), new Deed('state', 240), new Then('decides', [24, 45])], ends: `{partner} asked what {other.first}'s father was called. You didn't know. {partner.He} thought about it, and put yours.` },
        pay: { say: `"What does a name cost?"`, cost: 'price', booked: 'a name, off a piece of paper', hint: `{partner.He}'d find somebody, and you'd never hear who.`, does: [new Then('decides', [24, 45])], ends: `{partner} moved the sugar over, and you put it under that. There'd be a new number six by the morning. You asked who. "Do you want to know?" said {partner}, and {partner.he} really would have told you.` },
        press: { say: `Eat the jam, and take {partner.his} spoons away one by one.`, hint: `They don't shout there, and they don't forget. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.15), does: [new Dread('partner', 'v2_chain_spoons', 18), new Talk(3, 1), new Then('decides', [24, 45])], ends: `You were at the fourth spoon before {partner} understood that it was {partner.his} harbour, and {partner.his} pumps, and {partner.his} brother's trucks. {partner.He} asked you to leave {partner.him} one, to stir with. {heir}'s name was off by the evening.` },
          { does: [new Slight('partner', 'v2_chain_spoons', 14), new Dread('you', 'v2_chain_photo', 8, 'partner'), more('trust', -1), new Then('decides', [24, 45])], ends: `{partner} let you take all six. Then {partner.he} rang a bell, and somebody brought six more. {heir}'s name came off, in {partner.his} own time. The same day an envelope came, with a photograph in it of {heir}'s front door, very well lit.` } ] },
      },
    },

    // -------------------------------------------------------------- what she has decided
    runs: {
      stamp: 'THE PETROL STATION', art: 'car', mood: 'dark', size: 0.8, with: ['heir', 'partner'], broken: 'folded',
      title: 'The back of a road map',
      words: `It's one in the morning, and {heir} is drawing it for you on the back of a road map. There are five companies now. There are people on the paper who know that they're on it, and get paid on the first of the month. The tax is paid on one load in three. There are three drivers, and [dead:yes? there's a line about sleep, with a box round it.|{driver} is one of them, and is wide awake, and eating a sandwich.]\n\n"I paid it because it had my name on it," {heir.he} says. "I had to add it all up first. It took me a week of evenings, and I haven't enjoyed anything so much since school."\n\n[share:yes?"You've had a share, so somebody's going to run it."|"You told {partner.him} no. Then you asked what it'd cost to do it properly, and I'd only been waiting to be asked."][dead:yes? "The last one who ran it let a driver go thirteen nights without sleep."|]\n\n"I could take it apart in a month," {heir.he} says. "I've written down how. Or it'd run for ten years like this, and nobody would ever have to be frightened of anybody." {heir.He} puts the cap back on the pen. It's {partner.his}, the fourth one. {partner.He} gave it to {heir.him}.\n\n{heir.He} gave in {heir.his} notice at work a week ago. {heir.He} isn't asking you. {heir.He} thought that you'd like to hear it from {heir.him}.`,
      answers: {
        yours: { say: `"Where do I sign?"`, hint: `{heir.He}'d be better at it than anybody that you've ever had. It'd be you who told people so.`, does: [new Marks('went', 'in'), new Joins('heir'), post, new Earns('cut', 6, 'petrol, done properly'), new Bond('heir', 'v2_chain_yours', 18), new Written('{heir.name} gave up a good job on Exchange Hill.', 'heir')], ends: `"Nowhere," said {heir}. "That's the point of it." {heir.He} folded the map the right way, which nobody else has ever managed. Your share is less than it was before. It's very fair, and it's typed.` },
        what: { say: `"What have you put down for what it does to you?"`, hint: `{heir.He}'s thought of everything else.`, goes: [
          { when: (s) => s.n('taste') >= 5, does: [new Marks('went', 'in'), new Joins('heir'), post, new Learns('heir', 'discretion', 2), new Earns('cut', 4, 'petrol, done properly'), new Bond('heir', 'v2_chain_other_side', 14)], ends: `{heir} turned the map over. On the back there was one line, very small, in pencil: a date ten years off, and the word "Stop". "I've allowed for it," {heir.he} said.` },
          { does: [new Marks('went', 'own'), new Learns('heir', 'discretion', 2), new Bond('heir', 'v2_chain_other_side', 16), new Name('honour', 3)], ends: `{heir} turned the map over. There was nothing on that side. {heir.He} sat with it until they put out the lights over the pumps. It took {heir.him} a month to take the whole thing apart, and {heir.he}'s had a brass plate of {heir.his} own since, over a dentist's.` },
        ] },
        no: { say: `"No. Not you."`, hint: `{heir.He}'d do what you asked, or {partner} would send a car for {heir.him}. It goes by what {heir.he} thinks of you by now.`, goes: [
          { odds: (s) => Math.min(0.8, 0.25 + s.n('trust') * 0.1), does: [new Marks('went', 'own'), new Slight('heir', 'v2_chain_not_you', 8), new Esteem('heir', 'v2_chain_not_you', 8), new Name('honour', 4)], ends: `"You'd have said yes to a stranger," said {heir}. You said that you would. {heir.He} sat there. Then {heir.he} tore the map down the fold, and gave you the half with the harbour on it. {heir.He} has {heir.his} own firm now, over a dentist's. It took eleven days to take the whole thing apart, and {heir.he} billed you for ten.` },
          { does: [new Marks('went', 'out'), new Slight('heir', 'v2_chain_not_you', 14), new Bond('heir', 'v2_chain_gull', 14, 'partner'), new Bond('partner', 'v2_chain_gull', 14, 'heir'), (s) => { const h = s.p('heir'); if (h) h.role = 'fixer'; }], ends: `"I thought that you might," said {heir}, and shook hands with you. {heir.He}'d never done that before. There was a car by the air hose with its lights off, and {partner} got out to hold the door. {heir.He} runs it from Gull Strand. You get your petrol two cents cheaper than anybody.` } ] },
      },
    },
    firm: {
      stamp: 'OVER A DENTIST\'S', art: 'door', mood: 'warm', size: 0.7, with: ['heir'], broken: 'folded',
      title: 'There\'s nothing in the middle of it',
      words: `It's a real brass plate. It has {heir.name} on it, and "Accountant", and there's nothing in the middle of the name. [hired:yes? {clerk} is at the front desk, on lesson twenty, and the plant's a real one. It isn't doing very well.|There's a front desk with nobody at it yet, and a plant. It's a real one, and it isn't doing very well.]\n\n"I took it apart," {heir} says. "All six. It took me eleven days." {heir.He} moves a box off the other chair for you. [share:yes? "There won't be any more of your share," {heir.he} says.|"You told {partner.him} that it wasn't for you," {heir.he} says. "I thought that was a good answer."] {heir.He}'d worked out how to run it, too. {heir.He}'d have done it better than {partner} does. [stuck:you? {heir.He} found your name in the register, on the last sheet, and hasn't said anything about it. It's on the desk.|{heir.He} thinks that you ought to know that.] {heir.He}'s known what {heir.he} was going to do for a week.\n\nThen there's a pause, because you're the first one who's been up the stairs.`,
      answers: {
        books: { say: `"What would you charge to do mine?"`, cost: 'price', booked: 'the tax, all of it', hint: `{heir.He}'d do them properly. You'd have to pay what they came to.`, does: [new Marks('went', 'own'), new Forgotten(0.6), new Heat(-8), new Esteem('heir', 'v2_chain_paid_tax', 16), new Name('honour', 3)], ends: `{heir} made you turn out your pockets first. It came to more than you'd have believed. You've kept the receipt. Two detectives have been to look at it since, and one of them called the other one over.` },
        duke: { say: `Send {heir.him} a client.`, if: 'owner', hint: `Nobody who'd be any trouble. You know one who's never said a word to anybody.`, does: [new Marks('went', 'own'), new Bond('heir', 'v2_chain_client', 12), new Bond('owner', 'v2_chain_client_owner', 8)], ends: `Mr Duke {owner.last} came on the Monday, with {owner}. He'd had an income for five months, and never declared it. {heir} opened a file. He got eleven dollars back, and he comes every April, and lies on {heir.his} foot.` },
        water: { say: `Water the plant, and don't stay long.`, hint: `People will notice who goes up those stairs.`, does: [new Marks('went', 'own'), new Esteem('heir', 'v2_chain_stairs', 14), new Learns('you', 'discretion', 1)], ends: `{heir} came down with you as far as the street door, and looked both ways, and kissed you. {heir.He} comes on Sundays. You've never been back up, and you've had to tell the dentist that you're thinking about it.` },
      },
    },
    gone: {
      stamp: 'THE MORNING POST', art: 'envelope', mood: 'plain', size: 0.7, with: ['heir', 'kin'], broken: 'folded',
      title: 'It says "Final"',
      words: `{heir} hasn't been on a Sunday for a month. [lie:yes? You said that it was you, and {heir.he} believed it, and you've been finding out since then what it's like to be believed.|{kin} says that {heir.he}'s very busy. {kin} says it to the potatoes.] This morning there's an envelope with {heir.his} writing on it.\n\nIt's an invoice. It's for one weekend and four days, at {heir.his} usual rate, and a pair of shoes. It has a number at the top, so there'd be a copy in a file. It's {small}. At the bottom, where it might have said something else, it says "Final".`,
      answers: {
        pay: { say: `Pay it.`, cost: 'small', booked: 'an accountant, final', hint: `You'd be square. {heir.He}'d send you a receipt.`, does: [new Marks('went', 'out'), new Esteem('heir', 'v2_chain_final', 6)], ends: `The receipt came by return. {heir.He} has a firm of {heir.his} own now, and does the books for a hospital. If anybody mentions you, {heir.he} says that {heir.he} thinks {heir.he} did a small job for you once.` },
        query: { say: `Query one of the items.`, hint: `{heir.He} can't leave a thing like that alone. {heir.He} never could.`, does: [new Marks('went', 'out'), new Learns('you', 'cunning', 0.6), new Bond('heir', 'v2_chain_shoes', 10)], ends: `{heir.He} rang up within the hour, furious, about the shoes. {heir.He} had the receipt in front of {heir.him}. You kept {heir.him} talking for forty minutes. {heir.He} won't come on Sundays. But there's a revised invoice every month, and you always find something wrong with it.` },
        tell: { say: `Write and tell {heir.him} who it really was.`, if: 'lie:yes', hint: `{heir.He}'d know, then, that you'd lied about the only thing that you've ever owned up to.`, does: [new Marks('went', 'own'), new Slight('signer', 'v2_chain_told_on', 8), new Bond('heir', 'v2_chain_letter', 16)], ends: `It took you four goes, and none of them said it any better. {heir.He} came round in the evening and stood on the step. "You let me think it for a whole month," {heir.he} said. [who:kin? "For {kin}." You said yes. {heir.He} came in, and hung up {heir.his} coat.|You said yes. "You're an idiot," said {heir}, and came in, and hung up {heir.his} coat.] The envelope had a stamp on it, so {heir.he} gave you that back.` },
        chair: { say: `Lay a place, all the same.`, hint: `Somebody would have to eat it.`, does: [new Marks('went', 'out'), new Name('honour', 2)], ends: `{kin} says that it's morbid. You've put {heir.his} old cushion on it. In the spring you came in and there was somebody sitting there, and it was only {kin}, seeing what it was like.` },
      },
    },
    folded: {
      stamp: 'THE CORNER', art: 'street', mood: 'plain', size: 0.2, title: 'Under new management',
      words: `The petrol station has a new sign, and somebody's painting out the old one. The six companies have closed. There's a plant on the pavement next to the bins, still in its pot, and it looks as fresh as the day that it was made.`,
      answers: { ok: { say: `Take the plant home.`, ends: `It's done very well. Nobody has had the heart to stop watering it.` } },
    },
  },
  memories: {
    v2_chain_proud: '{who} told a guest about {you} at lunch in {yr}, and about both of the medals.',
    v2_chain_slept: '{who} drove {you} home from a petrol station in {yr}, after thirteen nights.',
    v2_chain_was_me: '{you} asked {who} a question in {yr}, and {who} said yes.',
    v2_chain_accused: '{who} asked {you} in {yr} whether {you} had signed somebody else\'s name. It was somebody else who had.',
    v2_chain_won: '{who} brought {you} a hamper in {yr}. It wasn\'t the car.',
    v2_chain_president: '{who} told {you} in {yr} that {you} had been running an oil company.',
    v2_chain_told_aunt: '{who} went up {your} stairs in {yr}, and told people things about {your} business.',
    v2_chain_warned: '{who} told {you} in {yr} not to come in on the Monday.',
    v2_chain_lesson: '{who} answered the telephone for {you} in {yr}, during lesson fourteen.',
    v2_chain_stayed: '{who} found {you} in an office with nothing in it, in {yr}, and left {you} there.',
    v2_chain_form: '{who} had {you} write {your} own name nine times in {yr}.',
    v2_chain_side: '{who} said in {yr} that what {you} had done was tidy.',
    v2_chain_drawer: '{who} shut a drawer in {yr}, and {your} hand was in it.',
    v2_chain_out: '{who} took thirty-one keys off {you} in {yr}, all labelled.',
    v2_chain_hung: '{who} held a picture straight for {you} in {yr}. It has an eagle on it.',
    v2_chain_told_kin: '{who} told {you} in {yr} what it was that {you} had had framed.',
    v2_chain_bought: '{who} bought a certificate in {yr}, and paid twice what {you} had thought it was worth.',
    v2_chain_bought_heir: '{who} paid {you} in {yr} for a company that never existed.',
    v2_chain_receipt: '{who} moved the jam in {yr}, and showed {you} a receipt.',
    v2_chain_pension: '{who} had {your} name written at the bottom of a sheet of paper in {yr}, with "monthly" after it.',
    v2_chain_with_me: '{who} interrupted somebody at {your} table in {yr}.',
    v2_chain_own_name: '{who} was asked for a name in {yr}, and gave {you} {your} first true one.',
    v2_chain_put_on: '{you} never opened letters. {who} knew that in {yr}, when a name was wanted.',
    v2_chain_spoons: '{who} took {your} spoons away in {yr}, one at a time.',
    v2_chain_photo: '{who} sent {you} a photograph of a front door in {yr}. It was very well lit.',
    v2_chain_yours: '{you} drew {who} a map in {yr}, and {who} asked where to sign.',
    v2_chain_other_side: '{who} asked {you} at a petrol station in {yr} what it would do to {you}.',
    v2_chain_not_you: '{who} told {you} in {yr} that anybody else could have done it.',
    v2_chain_gull: '{who} held a car door for {you} at a petrol station in {yr}.',
    v2_chain_paid_tax: '{who} paid it all in {yr}. {you} had done the sum.',
    v2_chain_client: '{who} sent {you} {your} first client in {yr}. He had a very good credit rating.',
    v2_chain_client_owner: '{who} found an accountant in {yr} for somebody in {your} family.',
    v2_chain_stairs: '{who} came up {your} stairs once, in {yr}, and watered the plant.',
    v2_chain_final: '{who} paid {your} invoice in {yr}, the same day.',
    v2_chain_shoes: '{who} has been querying a pair of shoes with {you} since {yr}.',
    v2_chain_told_on: '{who} wrote a letter in {yr} that had {your} name in it.',
    v2_chain_letter: '{who} wrote {you} a letter in {yr}, to say that it had never been {who} at all.',
  },
  after: (s, ending) => (s.x.went === 'in' ? 'In the petrol years somebody drew {you} a better way of doing it on the back of a road map, and it was {heir}, who\'d had a good job.'
    : ending === 'duke' ? 'In the petrol years {you} sent {heir} a first client, and it was a dog.'
      : s.x.went === 'own' ? 'In the petrol years {heir} took six companies apart, and put up a brass plate.'
        : ending === 'query' ? 'For years afterwards {you} went on querying a bill from {heir} for a pair of shoes.'
          : s.x.went === 'out' ? 'There was some petrol, and some paper, and after it {heir} stopped coming on Sundays.' : undefined),
});
