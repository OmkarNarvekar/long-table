// The ways into the life: the first letter that a new player reads, one for each way in.
import { NotePart } from '../../directors/parts';
import { assignCrews, enlist, makeMan } from '../../family';
import { members } from '../../outfits';
import { outfitFor } from '../../paths';
import { earnJuice } from '../../prison/juice';
import { claimVenue, venuesOf } from '../../street';
import type { Person } from '../../types';
import { ensureIndex, isAlive, nid, P, remember } from '../../world';
import { Order } from '../formula';
import { Bond, Esteem, Name, Owes, Slight, Standing, type Does } from '../results';
import type { Stage, When } from '../stage';
import { addressee, boss, capo, father, Known, FoundPlace, friend, friendsOf, mentor, myOutfit, path, spouse } from './kit';

const ledger = (line: string, amount: number) => (s: Stage) => { (s.w.ledger ??= []).push({ day: s.w.day, line, amount }); };
const nerve = (s: Stage) => { s.you.skills.nerve = Math.min(18, s.you.skills.nerve + 1); };
const honour = (n: number) => new Name('honour', n);
const inOutfit: When = (s) => s.you.outfitId !== null;
const noBoss = { when: '!boss', ends: '' };

// ---------------------------------------------------------------- the soldier's child

const soldier = path('pl_soldier', 'envelope', {
  cast: { father },
  title: `Count twice`,
  words: `[father? {father.full} put you to work on the numbers this spring. "Count twice," {father.he} told you. "Talk never." Then {father.he} smacked the back of your head so you would remember it.|You run the numbers on the corner.] Tonight the drop is heavy: a longshoreman hit for three hundred dollars, and the bank on Mulberry Wards will not pay out till somebody carries it the money first. [a father living? Your father is at the club, losing at cards. ]The money is in a cigar box under the counter, and every kid on the stoop knows it.`,
  answers: {
    carry: {
      say: `"Carry it yourself, tonight. Who robs a kid?"`, hint: `Nerve. The streets between here and the bank are dark, and everybody knows what is in the box.`,
      does: [nerve, new Standing(2), new Esteem('father', 'stood_up', 8)],
      ends: `Two boys followed you from Front Street to the river and lost their nerve at the corner. You could hear them arguing about it behind you. The bank paid out by midnight. Your father had heard before you were through the door. He looked you over like a used car and told your mother to feed you.`,
    },
    father: {
      say: `"Wait for your father."`, hint: `Safe. He will want to know why you needed him.`,
      does: [new Slight('father', 'waited', 4)],
      ends: `Your father came in at eleven, looked at the box, looked at you, and carried it himself. On the way out he shut the door very gently, which was worse than slamming it.`,
    },
    stoop: {
      say: `"Get the boys off the stoop to walk with you."`, hint: `Company, witnesses, and a favour you will owe.`,
      ends: `The three of you walked it over together, laughing too loud, each with a hand on the box like it was a baby. The boys will want something for this one day.`,
    },
  },
  auto: 'carry',
});

// ---------------------------------------------------------------- off the stoop

const ENVELOPE = `The man who runs the numbers bank hands you the day's take to carry: a hundred and forty dollars in a greasy envelope, more money than you have ever held. He doesn't count it in front of you. He doesn't tell you what happens if it comes up short. He just looks at you, chewing his cigar, and that is the whole speech.`;
/** Ten dollars goes missing. Three times in ten it is noticed. */
const skimmed = (does: readonly Does[], ends: string) => [
  {
    odds: 0.3,
    does: [(s: Stage) => { s.you.health = Math.max(20, s.you.health - 12); s.you.standing = Math.max(0, s.you.standing - 2); }],
    ends: `They counted it twice, and the second time the man behind the counter came out from behind it with the cigar still in his mouth. You walked home holding your ribs. Every window on the block had a face in it.`,
  },
  { does: [(s: Stage) => { s.you.wealth += 10; }, ledger('ten dollars from the envelope', 10), ...does], ends },
];
const COUNTED = `They counted it in front of you, slowly, with a wet thumb, and then counted it again. Then the man behind the counter slid you a dollar and said`;

const street = path('pl_street', 'street', {
  cast: { over: new Known(({ w }) => { const p = w.people[w.player.charId]; return P(w, p.capo) ?? P(w, myOutfit(w, p)?.boss); }), friend: friend(0), friend2: friend(1), friend3: friend(2) },
  title: `The first envelope`,
  words: [
    [['friend', 'friend2', 'friend3'], `${ENVELOPE} {friend}, {friend2} and {friend3} are waiting on the stoop, pretending not to watch the door.`],
    [['friend', 'friend2', '!friend3'], `${ENVELOPE} {friend} and {friend2} are waiting on the stoop, pretending not to watch the door.`],
    [['friend', '!friend2'], `${ENVELOPE} {friend} is waiting on the stoop, pretending not to watch the door.`],
    ['!friend', ENVELOPE],
  ],
  answers: {
    deliver: {
      say: `"Every cent. What am I, stupid?"`, hint: `They will count it. They always count it. Being trusted is all you have.`,
      does: [new Standing(3), honour(3), new Esteem('over', 'kicked_up', 8)],
      goes: [
        { when: inOutfit, ends: `${COUNTED} {outfit} would remember your face. It did not sound like a compliment.` },
        { ends: `${COUNTED} he would remember your face. It did not sound like a compliment.` },
      ],
    },
    skim: {
      say: `"Ten bucks. Who misses ten bucks?"`, hint: `Money of your own. If they count it, you get beaten in front of the whole block.`,
      goes: skimmed([], `Nobody counted. You kept the ten dollars in your shoe for a week, and every time the counter man looked at you your foot started to sweat.`),
    },
    share: {
      say: `"Ten bucks, and the boys get a cut."`, hint: `Your friends will remember. So will the bank, if it is missed.`,
      goes: skimmed([new Owes((s) => friendsOf(s.w, s.you), 'favour', 6)], `You bought sodas and cigarettes for everybody, and eggs all round at the Greek's. The boys ate like you had robbed a bank, which in a small way you had.`),
    },
  },
  auto: 'deliver',
});

// ---------------------------------------------------------------- the boss's own blood

const born = path('pl_born', 'table', {
  needs: ['capos in his outfit'],
  cast: {
    boss,
    // the best of the capos, who takes him on if he asks
    capo: new Known(({ w }) => { const o = myOutfit(w, w.people[w.player.charId]); return o ? members(w, o).filter((m) => m.rank === 'capo').sort((a, x) => x.standing - a.standing)[0] : undefined; }),
  },
  title: `Your {unc}'s table`,
  words: `[boss? {boss.full}, your mother's {boss.brother}, has asked you to {boss.his} house for Sunday dinner.|Your uncle has asked you to Sunday dinner.] The capos are there with their wives. Your cousins are there. After the plates are cleared your {unc} takes you out to the garden and asks what you want to do with yourself, now that you are a man.`,
  answers: {
    earn: {
      say: `"Put me with a capo. I will earn it."`, hint: `Respect, slowly. The capos expect you to fail; you can prove them wrong.`,
      goes: [
        noBoss,
        {
          when: 'capo',
          does: [(s) => { const k = s.p('capo')!; s.you.capo = k.id; s.you.mentor = k.id; }, new Esteem('capo', 'humble', 8)],
          ends: `You went to work for {capo.full}, who said {capo.he} would believe it when {capo.he} saw it. Your {unc} nodded as if you had passed something.`,
        },
        { ends: `You went to work. Your {unc} nodded as if you had passed something.` },
      ],
    },
    table: {
      say: `"Let me stand behind your chair."`, hint: `{Bosshis} ear, {bosshis} meetings, {bosshis} secrets. The capos will like you even less.`,
      goes: [
        noBoss,
        {
          does: [
            (s) => { s.you.skills.presence = Math.min(18, s.you.skills.presence + 1); s.you.standing += 4; },
            new Slight((s) => members(s.w, myOutfit(s.w, s.you)!).filter((m) => m.rank === 'capo'), 'never_earned_it', 6),
          ],
          ends: `You stand behind {bosshis} chair now, at the club and at the sit-downs. You hear everything. The capos have stopped talking when you come in.`,
        },
      ],
    },
    cousin: {
      say: `"I want to make peace with my cousins first."`, hint: `They want what you have. You could share it.`,
      goes: [
        noBoss,
        {
          does: [(s) => {
            const b = s.p('boss')!;
            for (const k of members(s.w, myOutfit(s.w, s.you)!).filter((m) => m.houseId === b.houseId && m.id !== b.id)) {
              const r = s.w.rels[`${k.id}>${s.you.id}`];
              if (r) for (const m of r.mems) if (m.act === 'never_earned_it') m.w *= 0.4;
              remember(s.w, k.id, s.you.id, { kind: 'esteem', act: 'humble', w: 8 });
            }
          }],
          ends: `You took your cousins to the fights and paid for everything. It is a start.`,
        },
      ],
    },
  },
  auto: 'earn',
});

// ---------------------------------------------------------------- married in

/** The bride's living brothers, two standing for any more. With no capo there is nobody to count, and they are only talked of. */
const brothers = new NotePart(({ w }) => {
  const p = w.people[w.player.charId], k = P(w, p.capo);
  return k ? Math.min(2, Object.values(w.people).filter((q) => q.father === k.id && q.sex === 'm' && isAlive(q) && q.id !== p.id).length) : 2;
});
/** Has the bride's other parent a place at the table? */
const mum = new NotePart(({ w }) => { const k = P(w, w.people[w.player.charId].capo); return k && !isAlive(P(w, k.spouse)) ? 0 : 1; });
const WEDDING = `At the wedding, between the dancing and the cake, [capo? {capo.full}|your father-in-law] pressed an envelope into your hand, fat as a sandwich: five hundred dollars, a wedding present, and a test. [wife? {wife} watched you take it.]`;
const BAR = `from the bar, with`;
const SOFA = `Five hundred dollars. You bought a sofa the colour of an orange, and a radio with a wooden face`;
const MASS = `The priest read her name out at Mass, twice, and spelled it wrong the second time.`;
const SENT = `and the next week sent you a man who owed him money.`;

const married = path('pl_married', 'church', {
  cast: { capo, wife: spouse, brothers, mum },
  title: `The envelope at the wedding`,
  words: [
    ['brothers:2', `${WEDDING} Her brothers watched too, ${BAR} their arms folded and their cheeks full of free ham.`],
    ['brothers:1', `${WEDDING} Her brother watched too, ${BAR} his arms folded and his cheeks full of free ham.`],
    ['brothers:0', WEDDING],
  ],
  answers: {
    back: {
      say: `"Give it back. Tell {capohim} I would rather earn it."`,
      hint: [
        ['brothers:2', `Pride and respect. Her brothers will not know what to make of you.`],
        ['brothers:1', `Pride and respect. Her brother will not know what to make of you.`],
        ['brothers:0', `Pride and respect.`],
      ],
      does: [new Esteem('capo', 'proud', 10), honour(4)],
      ends: `{Capohe} looked at you a long while and put it back in {capohis} jacket. Then {capohe} poured you a drink with {capohis} own hand, which in thirty years {capohe} has not done for {capohis} own brothers.`,
    },
    keep: {
      say: `"Thank {capohim}, and keep it."`, hint: `$500, and nothing proven either way.`,
      does: [(s) => { s.you.wealth += 500; }, ledger('a wedding envelope', 500)],
      goes: [
        { when: 'mum:1', ends: `${SOFA}, and her {bridema} said it was too much and sat on the sofa all night.` },
        { ends: `${SOFA}.` },
      ],
    },
    church: {
      say: `"Give it to the church, in her name."`, hint: [['mum:1', `Her {bridema} will love you. The capo will think about it.`], ['mum:0', `The capo will think about it.`]],
      does: [new Name('generosity', 4), new Esteem('wife', 'generous', 10)],
      goes: [
        { when: 'mum:1', ends: `${MASS} Her {bridema} cried into a handkerchief the size of a pillowcase. Her {bridepa} said nothing, ${SENT}` },
        { ends: `${MASS} Her {bridepa} said nothing, ${SENT}` },
      ],
    },
  },
  auto: 'keep',
});

// ---------------------------------------------------------------- the godson

/** The first grudge that he was raised on, and that goes deepest. */
const enemy = new Known(({ w }) => {
  const p = w.people[w.player.charId];
  let worst: { id: number; w: number } | undefined;
  for (const b of ensureIndex(w).relsBy.get(p.id) ?? []) {
    const x = w.rels[`${p.id}>${b}`]?.mems.find((m) => m.inherited && (m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'betrayal'));
    if (x && isAlive(w.people[b]) && (!worst || x.w > worst.w)) worst = { id: b, w: x.w };
  }
  return worst ? w.people[worst.id] : undefined;
});
const daughter = new Known(({ w }) => { const m = P(w, w.people[w.player.charId].mentor); return m ? Object.values(w.people).find((q) => q.father === m.id && q.sex === 'f' && isAlive(q)) : undefined; }, 'f');
const PIER = `[mentor? {mentor.full}|Your godfather] walked you out to the end of the pier where the gulls are the only ones listening, the way {gfhe} did when you were a boy and you'd broken something. {Gfhe} is not young, and {gfhe} coughs more than {gfhe} used to.`;
const noMentor = { when: '!mentor', ends: '' };
const promised = new Bond('mentor', 'promised', 12);

const godson = path('pl_godson', 'piers', {
  cast: { mentor, daughter, enemy },
  title: `A promise`,
  words: [
    [(s) => !s.p('mentor') || !!s.p('daughter'), `${PIER} {Gfhe} has a daughter, and a man who did {gfhim} a wrong that was never paid for, and {gfhe} wants a promise about one or the other.`],
    [['mentor', '!daughter'], `${PIER} There is a man who did {gfhim} a wrong that was never paid for, and {gfhe} wants a promise.`],
  ],
  answers: {
    daughter: {
      say: `"I will look after your daughter, whatever happens."`, hint: `A family of your own, of a kind. A promise is a debt.`,
      if: (s) => !s.p('mentor') || !!s.p('daughter'),
      goes: [
        noMentor,
        {
          when: 'daughter', does: [promised, new Bond('daughter', 'promised', 15), new Bond('you', 'promised_to', 15, 'daughter')],
          ends: `You promised. {daughter} was told that night. She said nothing. The next Sunday she ironed your collar without being asked, and your cousin had a lot of jokes about it.`,
        },
        { does: [promised], ends: `You promised. {Gfhe} did not say anything else. {Gfhe} did not need to.` },
      ],
    },
    account: {
      say: `"I will settle your account, when the time comes."`, hint: `{Gfhis} enemy becomes your purpose.`,
      goes: [
        noMentor,
        {
          when: 'enemy', does: [promised, (s) => { s.you.ambition = { kind: 'avenge', since: s.w.day, target: s.p('enemy')!.id }; }],
          ends: `You promised. {enemy.full} does not know your face yet.`,
        },
        { does: [promised], ends: `You promised. {Gfhe} did not say the name. {Gfhe} said you would know it when the time came.` },
      ],
    },
    none: {
      say: `"I promise to be the man you raised."`, hint: `Nothing in particular, and everything.`,
      goes: [
        noMentor,
        { does: [promised], ends: `{Gfhe} laughed until {gfhe} coughed, and then {gfhe} put {gfhis} hand on the back of your neck, hard, the way {gfhe} did when you were small, and said you were a sentimental fool. {Gfhe} kept {gfhis} hand there a good while.` },
      ],
    },
  },
  auto: 'none',
});

// ---------------------------------------------------------------- the service done

/** The favour that the boss owes him is settled. */
const paid = (s: Stage) => { const f = s.w.favours.find((x) => x.creditor === s.you.id && x.debtor === s.p('boss')!.id && x.status === 'open'); if (f) { f.status = 'paid'; f.closed = s.w.day; } };

const recognised = path('pl_recognised', 'bar', {
  cast: { boss, place: new FoundPlace() },
  title: `What the boss owes`,
  words: `[boss? {boss.full}|The boss] has not forgotten what you did. {Bosshe} has asked you to the club on a Tuesday, when it is empty and the floor smells of ammonia, to ask what you would like for it. The men at the bar are pretending to read the racing results. Some of them have waited ten years for a Tuesday like this, and one of them is holding his paper upside down.`,
  answers: {
    made: {
      say: `"A seat at the table, when the books open."`, hint: `A soldier's chair, sooner than anybody your age. The men who waited will hate you for it.`,
      goes: [
        noBoss,
        {
          does: [(s) => {
            const o = myOutfit(s.w, s.you)!;
            makeMan(s.c, o, s.you, s.p('boss')!);
            for (const m of members(s.w, o)) if ((m.rank === 'soldier' || m.rank === 'associate') && m.id !== s.you.id && s.rng.chance(0.3)) remember(s.w, m.id, s.you.id, { kind: 'humiliation', act: 'jumped_the_line', w: 14 });
          }, paid],
          ends: `You were made that Thursday, in a back room that smelled of cigars and fried onions, with men who had waited longer than you watching you burn the card. One of them held his smile like a man holding a hot plate.`,
        },
      ],
    },
    racket: {
      say: `"A racket of my own."`, hint: `Money, and something to run.`,
      // one that nobody runs, or that the boss has been running himself
      does: [(s) => { const o = myOutfit(s.w, s.you), b = s.p('boss'); if (!o || !b) return; const v = s.rng.pick(venuesOf(s.w, o).filter((x) => !x.manager || x.manager === b.id)); if (v) s.x.place = v.id; }],
      goes: [
        noBoss,
        { when: 'place', does: [(s) => { s.w.venues.find((v) => v.id === s.n('place'))!.manager = s.you.id; }, paid], ends: `{place} is yours to run. The man who ran it before you is not happy.` },
        { does: [paid], ends: `There was nothing free. {Bosshe} said {bosshe} would remember.` },
      ],
    },
    owe: {
      say: `"Nothing yet. Owe me."`, hint: `A boss's debt is worth more than anything {bosshe} can give you today.`,
      goes: [
        noBoss,
        { does: [new Esteem('boss', 'patient', 8)], ends: `{Bosshe} smiled, which {bosshe} does not often do, and said you had more sense than half the men at the bar put together. Half the men at the bar heard {bosshim} say it.` },
      ],
    },
  },
  auto: 'owe',
});

// ---------------------------------------------------------------- the professional

const SENDS = `[boss? {boss.full}|A man from the club] has sent for you.`;
const SMALL = `It is a small thing. It is the first thing, and the first thing is the cheapest, like the first drink at a bar that is going to own you.`;
const NEITHER: When = ['!trade:detective', '!trade:lawyer'];

const professional = path('pl_professional', 'court', {
  formula: new Order('boss'),
  cast: { boss, trade: new NotePart(({ w }) => w.people[w.player.charId].role) },
  title: `The first errand`,
  words: [
    ['trade:detective', `${SENDS} A man of theirs is being held at the precinct on a gun charge, and the gun is in the property room, where you have a key. ${SMALL}`],
    ['trade:lawyer', `${SENDS} A man of theirs needs an alibi, and a witness who will swear to it in front of a judge you play handball with. ${SMALL}`],
    [NEITHER, `${SENDS} Their books need a second set, the kind a tax examiner will believe. ${SMALL}`],
  ],
  answers: {
    do: {
      is: 'do',
      say: [['trade:detective', `"The gun goes missing."`], ['trade:lawyer', `"I will find him a witness."`], [NEITHER, `"I will write the books."`]],
      hint: `You are in. There is no paper that says so, and no way out that does not go through them.`,
      does: [new Standing(3), new Esteem('boss', 'kicked_up', 8), (s) => { const b = s.p('boss'); s.you.secrets.push({ id: nid(s.w), kind: 'record', day: s.w.day, severity: 2, knownBy: b ? [b.id] : [] }); }],
      ends: `It was done by Friday. Nobody thanked you. An envelope arrived at your office, with no name on it and a smell of cigars, and that was the thanks.`,
    },
    price: {
      is: 'more',
      say: `"It will cost more than they think."`, hint: `Money now. They will remember the price.`,
      does: [(s) => { s.you.wealth += 800; }, ledger('your fee for the first errand', 800), new Slight('boss', 'greedy', 5)],
      ends: `They paid. The man who brought the money counted it out on your desk in singles, slowly, licking his thumb, so you would know what a man like you costs in the currency of the neighbourhood.`,
    },
    refuse: {
      is: 'refuse',
      say: `"Not this. Ask me something else."`, hint: `Your hands stay cleaner, for now. Their trust stays smaller.`,
      does: [new Slight('boss', 'refused_favour', 6)],
      ends: `They said they understood. They were very nice about it. They will ask again, and next time they will bring a friend.`,
    },
  },
  auto: 'do',
});

// ---------------------------------------------------------------- off the boat

const boat = path('pl_boat', 'crane', {
  cast: { boss: addressee },
  title: `A letter of introduction`,
  words: `You {boatcame} a month ago, and you have been sleeping on your cousin's floor, between his boots and his baby, and unloading bananas on the piers for less than the men beside you, who say you eat too much. In your coat you have a letter from {boatpriest}, addressed to [boss? {boss.full}|a man in the city], who grew up three streets from your father. [boss? Everybody on the piers knows who {boss.full} is.]`,
  answers: {
    deliver: {
      say: `"Take the letter to {bosshim}."`, hint: `Work, and a name to stand behind. You will owe {bosshim}, and {bosshe} will know it.`,
      goes: [
        {
          when: 'boss',
          does: [
            (s) => { const o = outfitFor(s.w, s.you.heritage); if (!o) return; enlist(s.c, o, s.you); s.you.role = 'runner'; },
            new Bond('boss', 'brought_a_letter', 12), new Owes('you', 'took_me_in', 18, 'boss'),
            (s) => { const o = outfitFor(s.w, s.you.heritage); if (o) assignCrews(s.c, o); },
          ],
          ends: `{boss.full} read the letter twice, asked after your father, asked after your father's goat, and gave you to one of {bosshis} capos. "He looks hungry," {bosshe} said. "Good. We will see."`,
        },
        { ends: `The man the letter was for is dead. You keep it anyway.` },
      ],
    },
    keep: {
      say: `"Keep it. Make your own way first."`, hint: `Nobody owns you. Nobody protects you, either.`,
      does: [nerve],
      ends: `You put the letter at the bottom of your suitcase, under the socks your mother knitted. The piers will do for now. The bananas, you are beginning to think, are the least of it.`,
    },
    sell: {
      say: `"There is a man on the piers who would pay for that letter."`, hint: `$200, and a stranger walks in your place.`,
      does: [(s) => { s.you.wealth += 200; }, ledger('sold a letter of introduction', 200)],
      ends: `Two hundred dollars. By the end of the week the man who bought it had your name, your cousin's address and a job you will never have, and you had a new coat that did not fit.`,
    },
  },
  auto: 'deliver',
});

// ---------------------------------------------------------------- inside

/** The men of an outfit who are in the same prison. */
const yardman = (n: number) => new Known(({ w }) => {
  const p = w.people[w.player.charId];
  return p.inside ? Object.values(w.people).filter((q) => q.inside?.prison === p.inside!.prison && isAlive(q) && q.id !== p.id && q.outfitId !== null)[n] : undefined;
});
const inside: When = (s) => !!s.you.inside;
const outside: When = (s) => !s.you.inside;
const befriend = (s: Stage) => {
  for (const q of ['man', 'man2', 'man3'].map((k) => s.p(k)).filter((q): q is Person => !!q)) {
    remember(s.w, q.id, s.you.id, { kind: 'bond', act: 'did_time_together', w: 18 });
    remember(s.w, s.you.id, q.id, { kind: 'bond', act: 'did_time_together', w: 14 });
  }
  s.you.inside!.until += 60; s.you.prisonUntil = s.you.inside!.until;
};
const spent = (who: string) => `You spent the months with ${who}. When you get out, you will have somewhere to go.`;
const BOARD = `The parole board sits next month: three old men at a long table, with one pen between them, who will ask you whether you are sorry. The men in the yard have their own ideas about what you should do with your last months, and they have been giving you those ideas for free.`;

const parole = path('pl_inside', 'bars', {
  cast: {
    months: new NotePart(({ w }) => { const p = w.people[w.player.charId]; return p.inside ? Math.max(1, Math.round((p.inside.until - w.day) / 30)) : 6; }),
    man: yardman(0), man2: yardman(1), man3: yardman(2),
  },
  title: `The parole board`,
  words: [
    ['months:1', `You have one month left at Coldwater. ${BOARD}`],
    ['!months:1', `You have {months} months left at Coldwater. ${BOARD}`],
  ],
  answers: {
    humble: {
      say: `"Tell the board you are sorry. Mean it, or look like you do."`, hint: `Out early, if they believe you. The yard will hear what you said.`,
      goes: [
        { when: outside, ends: '' },
        {
          odds: 0.6,
          does: [(s) => { s.you.inside!.until = Math.min(s.you.inside!.until, s.w.day + 60); s.you.prisonUntil = s.you.inside!.until; }],
          ends: `One of the old men nodded, and another coughed, and the third looked at his watch. Two months, and you are out.`,
        },
        { ends: `The old man in the middle did not believe a word of it, and neither did the yard, which had a bet going on how long you would last.` },
      ],
    },
    serve: {
      say: `"Serve every day, and owe nobody."`, hint: `Out when you are out. Respect in the yard.`,
      goes: [
        { when: outside, ends: '' },
        { does: [(s) => earnJuice(s.w, s.you, 'kept_quiet', 10), honour(3)], ends: `You told the board you had nothing to say. The yard had it by supper, and a man you never spoke to gave you his dessert.` },
      ],
    },
    recruit: {
      say: `"Use the months. Find the men worth knowing."`, hint: `Friends for when you are out, and longer to wait for it.`,
      goes: [
        { when: outside, ends: '' },
        { when: [inside, 'man', 'man2', 'man3'], does: [befriend], ends: spent('{man.full}, {man2.full} and {man3.full}') },
        { when: [inside, 'man', 'man2'], does: [befriend], ends: spent('{man.full} and {man2.full}') },
        { when: 'man', does: [befriend], ends: spent('{man.full}') },
        { does: [befriend], ends: `There was nobody worth knowing. You read a great deal, and learned to play cards badly against yourself.` },
      ],
    },
  },
  auto: 'serve',
});

// ---------------------------------------------------------------- the defector

const oldOf = (s: Stage) => s.w.outfits[Number(s.x.old)];

const defector = path('pl_defector', 'table', {
  cast: { boss, old: new NotePart(({ w }) => w.player.fromOutfit ?? '', true), place: new FoundPlace() },
  title: `The price of a new family`,
  words: `[boss? {boss.full}|Your new boss] took you in when {oldfamily} wanted you dead, and has not yet said why. Tonight, at a table in the back of a restaurant with the chairs up on every other table, {bosshe} tells you. Everybody who crosses over pays something, {bosshe} says, and cuts {bosshis} veal very small. {Bosshe} wants to know what you will pay.`,
  answers: {
    talk: {
      say: `"Everything I know about them. Names, places, money."`, hint: `Your new family gets their secrets. Your old one will find out how.`,
      goes: [
        noBoss,
        {
          does: [new Standing(4), new Esteem('boss', 'kicked_up', 12), (s) => {
            const old = oldOf(s), o = myOutfit(s.w, s.you)!, b = s.p('boss')!;
            if (!old) return;
            o.grudges ??= {};
            for (const m of members(s.w, old)) for (const sec of m.secrets) if (!sec.knownBy.includes(b.id) && s.rng.chance(0.5)) sec.knownBy.push(b.id);
            const ob = P(s.w, old.boss);
            if (ob && isAlive(ob)) remember(s.w, ob.id, s.you.id, { kind: 'betrayal', act: 'turncoat', w: 25 });
          }],
          ends: `You talked for three hours, through two pots of coffee. {Bosshe} did not write anything down. At the end {bosshe} wiped {bosshis} mouth and said that you had paid enough, and that you should never say that name in {bosshis} house again.`,
        },
      ],
    },
    racket: {
      say: `"I will bring you one of their rackets."`, hint: `A venue changes hands, and the war you walked out of comes looking for you.`,
      does: [(s) => { const old = oldOf(s); if (!s.p('boss') || !old) return; const v = s.rng.pick(venuesOf(s.w, old).filter((x) => x.manager === undefined || x.manager !== old.boss)); if (v) s.x.place = v.id; }],
      goes: [
        noBoss,
        {
          when: 'place',
          does: [(s) => {
            const old = oldOf(s)!, o = myOutfit(s.w, s.you)!, v = s.w.venues.find((q) => q.id === s.n('place'))!;
            claimVenue(s.c, v, o); v.manager = s.you.id; (old.grudges ??= {})[o.id] = (old.grudges[o.id] ?? 0) + 30;
          }],
          ends: `{place} is your new family's now, and yours to run. Your old family found out on Monday.`,
        },
        { when: (s) => !!oldOf(s), ends: `There was nothing you could take. {Bosshe} said {bosshe} would remember the offer.` },
        // with no old family there is no racket of theirs, and it goes as if he had offered nothing
        { does: [new Slight('boss', 'refused_favour', 6)], ends: `{Bosshe} looked at you over {bosshis} glasses, and then said that a man who would not sell his old family might not sell his new one either. {Bosshe} said it like a man doing a sum. {Bosshe} did not sound sure of the answer.` },
      ],
    },
    nothing: {
      say: `"I am a soldier. I came to work."`, hint: `{Bosshe} will trust you less. Your old family may hate you a little less.`,
      goes: [
        noBoss,
        {
          does: [
            (s) => { const old = oldOf(s); if (!old) return; const ob = P(s.w, old.boss); if (ob?.vendetta?.target === s.you.id && s.rng.chance(0.4)) ob.vendetta = undefined; },
            new Slight('boss', 'refused_favour', 6),
          ],
          ends: `{Bosshe} looked at you over {bosshis} glasses, and then said that a man who would not sell his old family might not sell his new one either. {Bosshe} said it like a man doing a sum. {Bosshe} did not sound sure of the answer.`,
        },
      ],
    },
  },
  auto: 'talk',
});

export const PATH_CARDS = [soldier, street, born, married, godson, recognised, professional, boat, parole, defector];
