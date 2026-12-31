// The captain as Santa. The children's party at the club is the player's to run, and the one who drew the short straw is the size of a
// wardrobe. What he's told to say to children who ask for things comes back in December: one of them asks for something that isn't a toy, and
// it's true of a real family. A father who is in prison. A father who drinks. A brother with the loan of a car. Or that Santa would stop
// coming to the house on Thursdays about the money, because she knew him by his ring. On Christmas Eve somebody from that family is at the door.
import { dateOf, dayOf } from '../../../../calendar';
import { Block, Bond, Dread, Esteem, Gain, Learns, Marker, Name, Owes, Pay, Shame, Slight, Standing, Works } from '../../../../cards/results';
import '../../../../cards/family/card';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { NotePart, PersonPart, ReasonPart, SumPart } from '../../../../directors/parts';
import { jail, prisonShort, releaseFromPrison } from '../../../../prison';
import { askedOf } from '../../../../scenekit';
import { numberWord } from '../../../../text';
import type { Person, World } from '../../../../types';
import { age, ensureIndex, has, loseTrait, P, siblings, skill } from '../../../../world';
import { era, free, isAlive, me, mine, yearOf, type Ctx } from '../../../kit';
import { by, notIn, stranger, sum } from '../../cast';
import { Marks, runOf, Story, Then } from '../../kit';
import { Jailed, Joins } from '../../results';

// ---------------------------------------------------------------- what a child could ask for, and whose child

const HONEST = ['laborer', 'factory', 'teamster', 'driver', 'mechanic', 'carpenter', 'bricklayer', 'grocer', 'butcher', 'barber', 'waiter', 'shopkeeper', 'baker', 'dockworker', 'patrolman', 'sergeant', 'detective', 'reporter', 'editor', 'lawyer', 'clerk', 'teacher', 'judge', 'prosecutor', 'politician', 'warden', 'guard', 'accountant'];
const kids = (w: World) => [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => age(w, p) >= 5 && age(w, p) < 11 && stranger(w, p));
const father = (w: World, k: Person) => { const p = P(w, k.father); return isAlive(p) ? p : undefined; };
/** The parent who keeps a shop, and has borrowed from the club. */
const keeps = (w: World, k: Person) => [k.father, k.mother].map((id) => P(w, id)).find((p): p is Person => free(w, p) && p.outfitId === null && ['shopkeeper', 'baker'].includes(p.role));
const wild = (w: World, k: Person) => siblings(w, k).find((b) => free(w, b) && b.sex === 'm' && b.outfitId === null && age(w, b) >= 18 && age(w, b) < 26);
const WISH: Record<string, (w: World, k: Person) => boolean> = {
  inside: (w, k) => { const p = father(w, k), m = P(w, k.mother); return !!p?.inside && !p.inside.pretrial && p.inside.until - w.day > 420 && w.day - p.inside.since > 80 && p.inside.crime !== 'murder' && free(w, m); },
  drinks: (w, k) => { const p = father(w, k); return !!p && free(w, p) && has(p, 'drinker') && p.outfitId === null && HONEST.includes(p.role); },
  friday: (w, k) => !!wild(w, k),
  ring: (w, k) => !!keeps(w, k),
};
const could = (wish: string) => ({ w }: Ctx) => kids(w).some((k) => WISH[wish](w, k));
const ofWish = ({ w }: Ctx, so: Cast): Person | undefined => { const k = P(w, Number(so.kid)); return !k ? undefined : so.wish === 'ring' ? keeps(w, k) : father(w, k); };

/** Two people with one name in one story is one too many. */
const apart = (w: World, p: Person, so: Cast, ...keys: string[]) => [me(w), ...keys.map((k) => P(w, Number(so[k] ?? -1)))].every((q) => q?.first !== p.first);
const inWords = (n: number) => (n <= 20 ? numberWord(n) : `twenty${n % 10 ? `-${numberWord(n % 10)}` : ''}`);
const days = (n: number) => (n > 700 ? `${numberWord(Math.round(n / 365))} years` : n > 45 ? `${numberWord(Math.round(n / 30))} months` : 'a few weeks');
const inside = (s: Stage) => s.p('dad')?.inside;
addWords({
  /** Where he is, how long he has left, how big the child was when he went, and how long ago that is. */
  sa_prison: (s) => { const x = inside(s); return x ? prisonShort(x.prison) : 'prison'; },
  sa_left: (s) => { const x = inside(s); return x ? days(x.until - s.w.day) : 'a long time'; },
  sa_was: (s) => { const k = s.p('kid'), n = k ? age(s.w, k) - Math.round(s.n('since') / 365) : 2; return n < 1 ? 'a baby' : numberWord(n); },
  sa_gone: (s) => days(s.n('since')), sa_age: (s, form) => { const p = s.p(form); return p ? inWords(age(s.w, p)) : 'young'; },
});

// ---------------------------------------------------------------- the days it happens on

/** The Sunday before the last Friday before Christmas, so that there's always a Friday in between. */
const partyOf = (y: number) => { let d = dayOf(y, 11, 23); while (dateOf(d).wd !== 5) d--; return d - 5; };
const ToTheParty = (s: Stage) => { const r = runOf(s.w, s.x.run), y = yearOf(s.w.day); if (r) { r.next = 'queue'; r.day = partyOf(y) > s.w.day + 2 ? partyOf(y) : partyOf(y + 1); } };
const eve = (w: World) => { const t = dateOf(w.day); return t.m === 11 && t.d < 24 ? dayOf(t.y, 11, 24) : w.day + 1; };
const Eve = (chapter: string) => (s: Stage) => { const r = runOf(s.w, s.x.run); if (r) { r.next = chapter; r.day = eve(s.w); } };
const due = (s: Stage, deed: string, day: number) => { runOf(s.w, s.x.run)?.due.push({ deed, day }); };
const friday = (w: World) => { let d = w.day + 1; while (dateOf(d).wd !== 5) d++; return d; };
/** What the street has called him since. */
const called = (s: Stage) => { const p = s.p('santa'); if (isAlive(p) && !p.nick) { p.nick = 'Santa'; p.nickWhy = `${yearOf(s.w.day)}: he drew the short straw`; } };
const dry = (s: Stage) => { const p = s.p('dad'); if (p) loseTrait(p, 'drinker'); };
const did = (as: string) => new Marks('did', as), ended = (as: string) => new Marks('ended', as);
/** How quiet somebody of his size can be, and how well he can explain himself. */
const his = (k: 'discretion' | 'presence', base: number) => (s: Stage) => Math.max(0.2, Math.min(0.85, base + skill(s.p('santa')!, k) * 0.035 + (k === 'discretion' && s.x.told === 'list' ? 0.15 : 0)));
/** He has said yes to a child, in front of all the others. It's worth more if it's kept, and it costs more if it isn't. */
const kept = (s: Stage) => { if (s.x.told === 'yes') new Block(4).run(s); }, broke = (s: Stage) => { if (s.x.told === 'yes') { new Block(-4).run(s); new Slight('santa', 'v2_santa_yes', 9).run(s); } };

const COMES = 'The last of the children has gone home with an orange. {santa.name} comes into the back room, shuts the door, and sits down with the beard still on.';
const FINDS = 'The children have all gone home. {santa.name} comes and finds you in the back room. He\'s still in the beard, and he has the red hat in both hands.';

export const SANTA = new Story('v2_s_santa', {
  name: 'The captain as Santa', about: 'The children queue up at the club, and one of them asks for something that isn\'t a toy.', small: true,
  years: [1920, 2019], rests: 50, first: 'straw', needs: ['an outfit'],
  cast: {
    santa: new PersonPart({ sex: 'm', life: true, age: [25, 74], also: (p, { w }) => p.outfitId === mine(w)?.id && p.rank !== 'boss' && p.id !== me(w).id && stranger(w, p) && p.first !== me(w).first, better: (p) => (p.rank === 'capo' ? 6 : p.rank === 'soldier' ? 3 : 1) * (1 + p.rep.menace / 25) }),
    wish: new ReasonPart({ inside: (c) => (could('inside')(c) ? 3 : 0), drinks: (c) => (could('drinks')(c) ? 2 : 0), friday: (c) => (could('friday')(c) ? 2 : 0), ring: (c) => (could('ring')(c) ? 2.5 : 0) }),
    kid: new PersonPart({ age: [5, 10], also: (p, { w }, so) => stranger(w, p) && !!WISH[String(so.wish)]?.(w, p) && apart(w, p, so, 'santa') && [ofWish({ w } as Ctx, { ...so, kid: p.id }), so.wish === 'friday' ? wild(w, p) : undefined].every((q) => !q || (q.first !== p.first && apart(w, q, so, 'santa'))), better: (p, { w }, so) => (so.wish === 'inside' && father(w, p)?.outfitId === mine(w)?.id ? 20 : 1) }),
    dad: new PersonPart({ age: [18, 90], optional: true, anywhere: true, also: (p, c, so) => ofWish(c, so)?.id === p.id }),
    mum: new PersonPart({ sex: 'f', age: [18, 90], optional: true, also: (p, { w }, so) => so.wish === 'inside' && P(w, Number(so.kid))?.mother === p.id }),
    bro: new PersonPart({ sex: 'm', age: [18, 25], life: false, optional: true, also: (p, { w }, so) => { const k = P(w, Number(so.kid)); return so.wish === 'friday' && !!k && wild(w, k)?.id === p.id; } }),
    pal: new PersonPart({ sex: 'm', age: [18, 27], life: false, optional: true, roles: ['dockworker', 'clerk', 'shopkeeper', 'idle', 'student', 'unionman'], also: (p, { w }, so) => so.wish === 'friday' && stranger(w, p) && P(w, Number(so.bro))?.houseId !== p.houseId && !p.spouse && notIn('bro')(p, { w } as Ctx, so) && apart(w, p, so, 'bro', 'kid', 'santa') }),
    // nobody is told half of it: without the family there's nothing to wish for
    whole: new ReasonPart({ yes: (_c: Ctx, so: Cast) => ({ inside: ['dad', 'mum'], drinks: ['dad'], ring: ['dad'], friday: ['bro', 'pal'] } as Record<string, string[]>)[String(so.wish)].every((k) => so[k] !== undefined) }),
  },
  later: {
    whose: new NotePart(({ w }, so) => (P(w, Number(so.dad))?.outfitId === mine(w)?.id ? 'ours' : 'theirs')),
    long: new NotePart(({ w }, so) => ((P(w, Number(so.dad))?.inside?.since ?? w.day) < w.day - 640 ? 'yes' : 'no')), since: new NotePart(({ w }, so) => w.day - (P(w, Number(so.dad))?.inside?.since ?? w.day)),
    near: new NotePart(({ w }) => (dateOf(w.day).m >= 10 ? 'yes' : 'no')), been: new NotePart(({ w }, so) => (has(w.people[Number(so.santa)], 'didtime') ? 'yes' : 'no')), ride: new NotePart(({ w }) => (yearOf(w.day) < 1948 ? 'streetcar' : 'bus')),
    debt: new SumPart(({ w }) => Math.max(askedOf(w, me(w), 130), era(w, 60 + 6 * Math.max(0, yearOf(w.day) - 1945)))), big: new SumPart(({ w }) => Math.max(askedOf(w, me(w), 260), era(w, 110))), small: sum(35),
  },
  doors: {
    queue: (s) => {
      const k = s.p('kid'), d = s.p('dad'), { w } = s; if (!free(w, s.p('santa')) || !isAlive(k)) return 'quiet';
      const so = { inside: isAlive(d) && !!d.inside && free(w, s.p('mum')), drinks: free(w, d) && has(d, 'drinker'), friday: free(w, s.p('bro')) && free(w, s.p('pal')) && s.p('bro')!.outfitId === null, ring: free(w, d) } as Record<string, boolean>;
      return so[String(s.x.wish)] ? `asks_${String(s.x.wish)}` : 'quiet';
    },
    board: (s) => (s.x.home === 'yes' ? 'home' : 'stairs'),
  },
  deeds: {
    out: (s) => { const p = s.p('dad'); if (isAlive(p) && p.inside) releaseFromPrison(s.c, p, 'parole'); },
    friday: (s) => { const p = s.p('pal'); if (free(s.w, p)) jail(s.c, p, 3, 'robbing a jeweller\'s'); },
  },
  chapters: {
    straw: {
      stamp: 'THE CLUB', art: 'table', mood: 'light', size: 0.3, with: ['santa'], title: ['The short straw', 'Somebody has to wear the beard'],
      words: [
        ['near:yes', `The children's party at the club is nearly on top of you, and this year it's yours to run. They come from all the streets round about. They each get an orange, and a toy, and a minute with Santa. Nobody has ever offered to be Santa, so you've had everybody draw a straw.\n\n{santa.name} has the short one. He's the size of a wardrobe, with a ring on him like a door knocker. He goes round for the club's money on Thursdays, and people cross the street when he's only going out for bread. He holds the straw up against all the others, in case there has been a mistake.\n\n"They ask for things," he says. "What do I tell them?"`],
        `There's a party at the club every December for the children from the streets round about. They each get an orange, and a toy, and a minute with Santa. This year it's yours to run. Nobody has ever offered to be Santa, so you do it early, while they're all in a good temper, and have everybody draw a straw.\n\n{santa.name} has the short one. He's the size of a wardrobe, with a ring on him like a door knocker. He goes round for the club's money on Thursdays, and people cross the street when he's only going out for bread. He holds the straw up against all the others, in case there has been a mistake.\n\n"They ask for things," he says. "What do I tell them?"`,
        `The red suit has been in the roof since last Christmas, and something has been living in the beard. The children's party at the club is yours to run this year: an orange each, a toy each, and a minute each with Santa. You've asked who'd like to be Santa, and then you've cut the straws.\n\n{santa.name} has the short one. He's the size of a wardrobe, with a ring on him like a door knocker. He goes round for the club's money on Thursdays, and he has never had to ask for it twice. He looks the suit up and down, and then he wants to know what he's supposed to say.\n\n"They ask for things," he says. "What do I tell them?"`,
      ],
      answers: {
        yes: { say: `"Say yes. Whatever it is."`, hint: `They'd love him. You'd be the one who had to find it.`, does: [new Marks('told', 'yes'), ToTheParty], ends: `He practises in the mirror behind the bar. "Yes," he says. "Yes. Yes, you can." It takes him three evenings.` },
        look: { say: `"Say that you'll look into it."`, hint: `It's what he says to everybody. It doesn't promise anything.`, does: [new Marks('told', 'look'), ToTheParty], ends: `"I'll look into it," says {santa}, to see how it sounds, and somebody at the next table puts his money down and leaves.` },
        list: { say: `"Write it all down, with the address."`, hint: `You'd learn a good deal about the neighbourhood that way. Some of the mothers might wonder why you wanted to.`, does: [new Marks('told', 'list'), new Learns('you', 'cunning', 0.3), ToTheParty], ends: `He buys himself a notebook. He wants to know if you'd like their full names, or only what they go by.` },
      },
    },

    // -------------------------------------------------------------- what the child asked for
    asks_ring: {
      stamp: 'AFTER THE PARTY', art: 'door', mood: 'warm', size: 0.5, dated: false, with: ['santa', 'kid', 'dad'], broken: 'quiet', title: 'The ring',
      words: `${COMES}\n\n"There was a {kid.boy}," he says. "{kid.name}. {kid.He}'s {sa_age.kid}. {kid.He} didn't want a toy. {kid.He} asked if Santa would stop coming to the house on Thursdays, to see {kid.his} {dad.father} about the money." He's turning the ring round on his finger. "It was the ring. {kid.He} knew the ring."\n\n{dad.name} borrowed from the club to keep the shop open, and there's {debt} still to pay. {santa} goes there for it every week. [told:yes? "You said to say yes to everything," he says. "So I said yes."|][told:look? "I said that I'd look into it," he says. "{kid.He} told me that that's what I always say."|][told:list? He's got it written down in his notebook, with the address. He didn't have to ask for the address.|]`,
      answers: {
        tear: { say: `Let {dad} off the rest of it.`, cost: 'debt', booked: 'what somebody still owed the club', hint: `The club's books have to balance, so it would come out of your own pocket.`, does: [called, did('tear'), Eve('misread')], ends: `{santa} goes round with {dad}'s paper torn in four, in an envelope, and pushes it under the door, so that nobody has to see him.` },
        other: { say: `Send somebody else on Thursdays.`, hint: `{kid} would get what {kid.he} asked for, word for word. {dad} would still owe it, to somebody who had never met {kid}.`, does: [called, did('other'), new Dread('dad', 'v2_santa_other', 10), Eve('misread')], ends: `The new one is quicker than {santa}. He doesn't sit down, and he doesn't ask how anybody is. There's a chair in his way, and when he's moved it, it's in two pieces.` },
        shop: { say: `Have {dad} bring it here instead.`, hint: `Nobody would go near the house. But everybody would see {dad.him} walk in here every week, and they'd know what for.`, does: [called, did('shop'), new Slight('dad', 'v2_santa_shop', 7), Eve('misread')], ends: `{dad.He} comes on the Thursday at half past two, when {dad.he} thinks that the place will be empty. There are fourteen people in it. {dad.He} buys a drink that {dad.he} doesn't want, to have something to pay for.` },
        same: { say: `"It's business. You'll go on Thursday, the same as always."`, hint: `It's {debt}. {santa} would have to look {kid} in the face, with the beard off.`, does: [called, broke, did('same'), new Slight('santa', 'v2_santa_same', 9), Eve('misread')], ends: `He goes, with his hands in his pockets. {kid} opens the door to him. {kid.He} doesn't say anything about the party. {kid.He} goes and gets {kid.his} {dad.father}.` },
      },
    },
    asks_inside: {
      stamp: 'AFTER THE PARTY', art: 'door', mood: 'warm', size: 0.5, dated: false, with: ['santa', 'kid', 'mum'], broken: 'quiet', title: 'Not a toy',
      words: `${COMES}\n\n"There was a {kid.boy}," he says. "{kid.name}. {kid.He}'s {sa_age.kid}. {kid.He} didn't want a toy. {kid.He} wants {kid.his} father home for Christmas."\n\nThe father is {dad.name}. He's in {sa_prison}, with {sa_left} still to do. [whose:ours? He's one of ours. They asked him who else had been there, and he told them that he couldn't remember, and he got longer for it.|He isn't one of ours, and nobody here has ever done business with him.] [told:yes? "You said to say yes to everything," says {santa}. "So I said yes."|][told:look? "I said that I'd look into it," says {santa}. "And {kid.he} shook my hand."|][told:list? {santa} has got it in his notebook. Beside "Toy" he has written "Father".|]`,
      answers: {
        board: { say: `Get {dad} home by Christmas Eve.`, cost: 'big', booked: 'the parole board', hint: `A parole board can be talked to, by somebody who knows how. It goes by your acumen, and there's no money back.`, does: [called, did('board')], goes: [
          { odds: (s) => by('acumen', 0.38)(s) + (s.x.told === 'list' ? 0.1 : 0), does: [kept, new Marks('home', 'yes'), (s) => due(s, 'out', eve(s.w)), Eve('board')], ends: `It's arranged at lunch, between the soup and the fish. He's to be let out at noon on Christmas Eve, for good conduct. {santa} wants to go and tell {kid}, and you tell him to wait until there's somebody to show {kid.him}.` },
          { does: [broke, new Marks('home', 'no'), Eve('board')], ends: `The parole board takes the money, and then it takes a vote, and it's two to one against. It'll be glad to look at the case again next year. {santa} hadn't waited to hear. He'd been so sure of you that he'd already gone round and told {kid}.` },
        ] },
        visit: { say: `Have {santa} take {kid} to see him.`, cost: 'small', booked: 'two tickets to the prison, and an orange', hint: `[been:yes? There's a visiting day before Christmas. {santa} walked out of a place like that once, and swore that he'd never go near another.|There's a visiting day before Christmas. {santa} would have to go in there, past all those guards, in the beard.]`, does: [called, kept, new Bond('dad', 'v2_santa_visit', 24), new Bond('mum', 'v2_santa_visit', 14), new Esteem('kid', 'v2_santa_visit', 12), new Name('honour', 4), ended('visit')], ends: `The guard at the gate wants to see what's inside the beard, and has a look. Then they go in. {dad} sees them from the far end of the room, the big one and the small one, hand in hand, and has to bend down and do something to his shoe. They get forty minutes. {santa} spends them facing the wall.` },
        keep: { say: `See to the rent until he's out.`, cost: ['big', 3], booked: 'rent, for somebody\'s wife', hint: `Rent, shoes, and a doctor if they need one. It isn't what {kid} asked for.`, does: [called, new Owes('dad', 'v2_santa_rent', 16), new Bond('mum', 'v2_santa_rent', 14), new Name('generosity', 5), ended('rent')], ends: `{mum.name} counts it at the door, in front of {santa}, and thanks him. "And what do I say to {kid}?" she asks. {santa} has been wondering about that himself.` },
        no: { say: `"You'll have to tell {kid.him} that Santa can't open doors."`, hint: `It's true. {santa} would have to be the one to say it, because he's the one that {kid.he} asked.`, does: [called, broke, new Slight('santa', 'v2_santa_doors', 7), new Learns('you', 'discretion', 0.4), ended('doors')], ends: `He goes after {kid.him}, down the street, in the boots, and gets down on one knee on the pavement to say it. {kid} thinks it over. "My mother said that you'd say that," {kid.he} tells him.` },
      },
    },
    asks_drinks: {
      stamp: 'AFTER THE PARTY', art: 'door', mood: 'warm', size: 0.4, dated: false, with: ['santa', 'kid', 'dad'], broken: 'quiet', title: 'Behind the flour',
      words: `${FINDS}\n\n"There was a {kid.boy}," he says. "{kid.name}. {kid.He}'s {sa_age.kid}. {kid.He} didn't want anything. {kid.He} asked me if I ever take things away."\n\nThere's a bottle behind the flour in {kid.his} kitchen, and another one in the cistern, over the lavatory. {kid} thought that as Santa was coming on Christmas Eve anyhow, he could take them with him when he went. They're {kid.his} father's. {dad.name} is {dad.role}, and a very nice man until about six in the evening. [told:yes? "I said yes," says {santa}. "It was the only one all day that I knew how to do."|][told:look? "I said that I'd look into it," says {santa}.|][told:list? {santa} has got it in his notebook, with a plan of the kitchen.|]`,
      answers: {
        take: { say: `Let him go down there on Christmas Eve, and get them.`, hint: `In the suit, at three in the morning. He used to be good at kitchens, but that was some time ago. {dad} would work out in the end that somebody had told.`, does: [called, kept, did('take')], goes: [
          { odds: his('discretion', 0.2), does: [new Marks('seen', 'no'), new Then('cistern', [8, 11])], ends: `He's in and out in six minutes, and leaves two oranges where the bottles were. On Christmas morning {dad} goes to the flour four times. He can't very well ask anybody.` },
          { does: [new Marks('seen', 'yes'), new Then('cistern', [8, 11])], ends: `{dad} is sitting there in the dark, in his socks. The first thing that he sees is a boot. {santa} puts a finger to where his mouth would be, takes the bottle off the table, goes and gets the other one out of the cistern, and leaves by the door. Neither of them says a word.` },
        ] },
        bars: { say: `Have a word with every bar between here and the river.`, hint: `Nobody would pour him so much as a beer. Everybody would know why, and so would he.`, does: [called, did('bars'), new Shame('dad', 'v2_santa_bars', 9), new Then('cistern', [4, 7])], ends: `By Thursday nine barmen have told him that they've just run out. The ninth says that he's sorry, and that he has children himself.` },
        talk: { say: `Go and talk to {dad} yourself.`, hint: `He'd want to know who had told you, and you'd have to say something.`, does: [called, did('talk'), new Then('cistern', [1, 2])], ends: `You'll have to do it before six o'clock. {santa} tells you which way he walks home.` },
        no: { say: `"Santa brings things. He doesn't take them away."`, hint: `What a man keeps in his own cistern is his own business. {santa} wouldn't like it.`, does: [called, broke, new Slight('santa', 'v2_santa_brings', 8), ended('brings')], ends: `"No," says {santa}. "That's right." He takes the beard off, and folds it. He asks if there's anything to drink, and then he says that it doesn't matter.` },
      },
    },
    asks_friday: {
      stamp: 'AFTER THE PARTY', art: 'door', mood: 'warm', size: 0.5, dated: false, with: ['santa', 'kid', 'bro', 'pal'], broken: 'quiet', title: 'Snow, on Friday',
      words: `${FINDS}\n\n"There was a {kid.boy}," he says. "{kid.name}. {kid.He}'s {sa_age.kid}. {kid.He} didn't want a toy. {kid.He} wants snow on Friday. As much snow as I've got, {kid.he} said, so that a car can't go."\n\nIt's {kid.his} brother. {bro.name} is {sa_age.bro}, and he has somebody's car for Friday, and a friend called {pal.name}, and something in his sock drawer that {kid} isn't to touch. After Friday, he has told {kid.him}, {kid.he} can have anything that {kid.he} likes in the shop window.\n\n[told:yes? "I said yes," says {santa}. "What can we do about snow?"|][told:look? "I said that I'd look into it," says {santa}. "What can we do about snow?"|][told:list? {santa} has written it all down, with the number of the car. "What can we do about snow?" he says.|]`,
      answers: {
        elf: { say: `Have {bro} here all Friday, helping Santa.`, hint: `Nobody would ask him if he wanted to. {pal} might go without him.`, does: [called, kept, did('elf'), (s) => due(s, 'friday', friday(s.w)), Eve('meant')], ends: `They bring him in at noon, by the elbows. There are two hundred stockings to fill for the children's hospital, and a hat with a bell on it. At a quarter past four he looks at the clock. He doesn't look at it again.` },
        car: { say: `See that the car won't start.`, hint: `It'd stop them on Friday. There's a Friday every week. It goes by how quiet {santa} can be.`, does: [called, did('car')], goes: [
          { odds: his('discretion', 0.3), does: [Eve('meant')], ends: `There's a pound of sugar in the tank. {bro} and {pal} push it as far as the corner. Then they push it back.` },
          { does: [new Jailed('pal', 2, 'robbing a jeweller\'s'), new Jailed('bro', 2, 'robbing a jeweller\'s'), new Slight('santa', 'v2_santa_snow', 6), ended('ride')], ends: `{santa} doesn't get long with it, and they start it on the third try. It takes them there. It won't start again outside the jeweller's, and they come home by {ride}, with a policeman on each side. {santa} asks you what he's supposed to tell {kid}.` },
        ] },
        help: { say: `Send somebody with them who knows what he's doing.`, hint: `It'd go right, there'd be something in it for you, and you'd have found a new hand. It isn't what {kid} asked for.`, if: 'an outfit', does: [called, new Gain('big', 2), new Joins('bro'), new Bond('bro', 'v2_santa_taken', 14), new Slight('santa', 'v2_santa_snow', 9), new Name('honour', -4), ended('help')], ends: `It takes four minutes, and nobody's hurt. {bro} has got a new hat, and he's working for you. {kid} gets everything that was in the shop window. {santa} asks you not to put him down for next year.` },
        no: { say: `"It isn't going to snow."`, hint: `They're not your family. With two boys and a borrowed car it goes wrong about half the time.`, does: [called, broke], goes: [
          { odds: 0.5, does: [new Jailed('pal', 3, 'robbing a jeweller\'s'), new Jailed('bro', 3, 'robbing a jeweller\'s'), new Slight('santa', 'v2_santa_snow', 9), ended('nosnow')], ends: `They're in the Saturday paper, both of them, {bro} on the left. {pal} is looking at the camera. {santa} cuts it out, and then he doesn't know what to do with it.` },
          { does: [new Slight('santa', 'v2_santa_snow', 6), ended('nosnow')], ends: `It doesn't. They get away with it, and {kid} has a toy off every shelf. Before the new year {bro} has borrowed another car.` },
        ] },
      },
    },

    // -------------------------------------------------------------- somebody from that family is at the door
    misread: {
      stamp: 'CHRISTMAS EVE', art: 'door', mood: 'tense', size: 0.6, dated: false, with: ['dad'], broken: 'quiet', title: ['{dad} has understood', 'On his knee'],
      words: [
        ['did:tear', `{dad.name} is at your back door, and {dad.he} has brought back the four pieces of paper. {dad.He} hasn't slept since they came.\n\n"Nobody gives you this back," {dad.he} says. "I've been borrowing all my life. So what is it that you want?" {dad.He} looks past you, to see if {santa} is there. "You had my {kid.son} up on that man's knee, in front of everybody[told:list? , and he wrote it all down|]. I know what that meant. Just tell me what I have to do."\n\nAll that anybody had meant by it was oranges.`],
        ['did:other', `{dad.name} is at your back door, with {debt} in a paper bag. That's all of it. {dad.He} has sold the scales out of the shop, and the till, and something of {dad.his} mother's.\n\n"First it's my {kid.son} up on that man's knee," {dad.he} says, "in front of everybody[told:list? , and he wrote it all down|]. Then it's somebody new on Thursday, who breaks a chair. I'm not stupid. I understood it." {dad.He} holds out the bag. "So that's what I owe you. Now nobody has to come to us, and nobody has to go anywhere near {kid}."\n\nThe knee was only the party. The chair is harder to explain.`],
        `{dad.name} is at your back door, with {debt} in a paper bag. That's all of it. {dad.He} has sold the scales out of the shop, and the till, and something of {dad.his} mother's.\n\n"You had my {kid.son} up on that man's knee," {dad.he} says, "in front of everybody[told:list? , and he wrote it all down|]. I'm not stupid. I understood it." {dad.He} holds out the bag. "So that's what I owe you. Now nobody has to come to us, and nobody has to go anywhere near {kid}."\n\nIt was only a party. It hadn't crossed anybody's mind.`,
      ],
      answers: {
        gift: { say: `"You don't have to do anything. {kid} asked for it, for Christmas."`, if: 'did:tear', hint: `{dad.He}'d have to believe it. It goes by your presence[told:list? , and the notebook won't help|].`, goes: [
          { odds: (s) => by('presence', s.x.told === 'list' ? 0.28 : 0.42)(s), does: [kept, new Bond('dad', 'v2_santa_gift', 26), new Block(4), new Name('generosity', 5), ended('gift')], ends: `You tell {dad.him} what {kid} said, all of it, down to the ring. {dad.He} sits down on the step. "{kid.He} always goes to bed early on Thursdays," {dad.he} says. "I thought that {kid.he} was tired."` },
          { does: [new Dread('dad', 'v2_santa_gift', 14), ended('waits')], ends: `"All right," says {dad}. "You'll let me know, then." {dad.He} says it whenever you meet, after that. {dad.He}'s still waiting for you to tell {dad.him} what it is.` },
        ] },
        room: { say: `"There's a room over your shop that I could use."`, if: 'did:tear', hint: `{dad.He}'d say yes to anything tonight. {kid} had asked for nobody to come to the house.`, does: [new Marker('dad', 'large', 'tore up a paper'), new Dread('dad', 'v2_santa_room', 10), new Name('honour', -6), new Slight('santa', 'v2_santa_snow', 6), ended('room')], ends: `{dad.He} has the key with {dad.him}. {dad.He}'d thought that it might be that.` },
        take: { say: `Take it, and shake hands.`, if: '!did:tear', hint: `It's owed. {dad.He}'d be clear of you, and {dad.he}'d always think that you'd used a child to ask for it.`, does: [new Gain('debt'), new Slight('dad', 'v2_santa_knee', 14), new Dread('dad', 'v2_santa_knee', 8), ended('took')], ends: `{dad.He} counts it out {dad.self}, twice, and won't have a drink. {kid} isn't at the party the next year.` },
        back: { say: `Give it back, and {dad.his} paper with it.`, if: '!did:tear', cost: 'debt', booked: 'what somebody still owed the club', hint: `You'd have to make it up to the club out of your own pocket. {dad.He} could buy back the scales.`, does: [new Bond('dad', 'v2_santa_gift', 26), new Block(4), new Name('generosity', 5), ended('gift')], ends: `{dad.He} stands there with the bag in one hand and the paper in the other. You tell {dad.him} what {kid} had asked for, and that it was {santa} who brought it to you. [did:other? "And the one with the chair?" says {dad}. You say that there won't be any more of him. |]Then {dad} would like a word with {santa}, if he's about. {santa}, who's in the kitchen, says to say that he's out.` },
        santa: { say: `Call {santa} in, and let him explain.`, hint: `He isn't used to explaining, and there's no knowing what he'd promise with your money. It goes by his presence, and not by yours.`, if: (s) => free(s.w, s.p('santa')), goes: [
          { odds: his('presence', 0.25), does: [new Bond('dad', 'v2_santa_sorry', 16, 'santa'), new Bond('dad', 'v2_santa_gift', 12), new Bond('santa', 'v2_santa_let', 10), (s) => { if (s.x.did === 'tear') new Pay('small').run(s); else new Gain('debt', 2).run(s); }, ended('sorry')], ends: `{santa} comes in with some of the beard still stuck to his chin, and says that he's sorry about Thursdays. [did:other? He says that he's sorry about the chair as well, though it wasn't him. |]It takes him a good while. He says that he'd thought {kid.he} liked him. "{kid.He} does like you," says {dad}. "That's what {kid.he} told me. {kid.He} said, he's nice, only could he not come." [did:tear? Then the two of them sit down at the kitchen table, and {santa} says that if the shop's ever short, you'll see to it. In January it's short.|Then the two of them sit down at the kitchen table, and {santa} takes half of what's in the bag, and says that the other half is from you, for Christmas. He hadn't asked you.]` },
          { does: [new Dread('dad', 'v2_santa_knee', 14), (s) => { if (s.x.did !== 'tear') new Gain('debt').run(s); }, ended('ran')], ends: `{santa} fills the doorway. "It's about {kid}," he says, and that's as far as he gets. By the time that he's thought of the next word {dad} is at the corner, running. [did:tear? The four pieces are all over the step.|The bag's on the step.]` },
        ] },
      },
    },
    home: {
      stamp: 'CHRISTMAS EVE', art: 'door', mood: 'warm', size: 0.6, dated: false, with: ['dad', 'kid'], broken: 'quiet', title: 'Out at noon',
      words: [
        ['long:yes', `They let {dad.name} out at noon. He's at your door with everything that he owns in a paper parcel, and he hasn't been home yet. His suit was cut for him before he went in, and there's a good deal of room in it now.\n\nHe has two things to ask you. The first is, "What do I owe you?" He's had two hours on a train to think about what you might say.\n\nThe second takes him longer. {kid} was {sa_was} when he went away. "What do I say to {kid.him}?" he asks. "{kid.He} won't know who I am."`],
        `They let {dad.name} out at noon. He's at your door with everything that he owns in a paper parcel, and he hasn't been home yet.\n\nHe has two things to ask you. The first is, "What do I owe you?" He's had two hours on a train to think about what you might say.\n\nThe second takes him longer. He's been gone for {sa_gone}, and {kid} has told everybody at school that he's away at sea. "What do I say to {kid.him}?" he asks. "I can't even swim."`,
      ],
      answers: {
        nothing: { say: `"You don't owe me anything. Go home."`, hint: `He has been ready for anything except that. He'd never forget it, and that's all that you'd have to show for it.`, does: [new Bond('dad', 'v2_santa_nothing', 30), new Name('honour', 7), new Name('generosity', 4), ended('nothing')], ends: `He goes on standing there. He says it over to himself. Then he picks up the parcel and goes down the steps, and he's walking, and then by the corner he's running.` },
        january: { say: `"Come and see me in January."`, hint: `There's always work for somebody who can keep his mouth shut. He'd do it, parole or no parole.`, does: [new Marker('dad', 'large', 'had him home for Christmas'), new Bond('dad', 'v2_santa_january', 8), new Name('honour', -4), ended('january')], ends: `"January," he says. He's relieved. He'd been afraid that it was going to be tonight. He asks if his wife has to know.` },
        suit: { say: `Lend him the red suit.`, hint: `{kid} asked Santa for this. {kid.He}'ll be sitting up, listening for him.`, does: [new Bond('dad', 'v2_santa_suit', 26), new Esteem('kid', 'v2_santa_pulled', 14), new Name('generosity', 3), ended('suit')], ends: `It was let out for {santa}, and it goes round him twice. {kid} opens the door, and looks at the beard, and then at the shoes. "You're not the same one," {kid.he} says. Then {kid.he} puts a hand up, and pulls it down.` },
      },
    },
    stairs: {
      stamp: 'CHRISTMAS EVE', art: 'door', mood: 'dark', size: 0.6, dated: false, with: ['mum', 'kid'], broken: 'quiet', title: 'With {kid.his} shoes on',
      words: `{mum.name} is at your door with her coat done up wrong. "You had a man in a beard tell my {kid.son} that {kid.his} father was coming home," she says.\n\nThe parole board had said no by then. {santa} hadn't waited to find out.\n\n"{kid.He}'s been sitting on the stairs since four o'clock, with {kid.his} shoes on," says {mum}. "I've told {kid.him} that the trains are late. What do I tell {kid.him} when they've stopped?"`,
      answers: {
        wall: { say: `Drive them up to the prison, tonight.`, hint: `They wouldn't be let in. But you can see the windows from the railway side, and a guard could be paid to tell {dad} to look out.`, cost: 'small', booked: 'a guard, on Christmas Eve', does: [new Bond('mum', 'v2_santa_wall', 22), new Bond('dad', 'v2_santa_wall', 24), new Esteem('kid', 'v2_santa_wall', 14), ended('wall')], ends: `There are three hundred windows, and all of them are dark. At nine o'clock somebody strikes a match in one of them, on the third floor, and holds it up until it's burned down. {kid} waves. Then there's one in the next window, and the one after that.` },
        tell: { say: `Go and sit on the stairs, and tell {kid.him} yourself.`, hint: `It's you that it ought to come from. {kid.He}'d ask you how long, and you'd have to say.`, does: [new Esteem('mum', 'v2_santa_stairs', 16), new Learns('you', 'presence', 0.8), new Name('honour', 5), ended('stairs')], ends: `You tell {kid.him} that there's nothing wrong with the trains. You say that it was you who got it wrong, and that it'll be {sa_left}. {kid.He} works that out on {kid.his} fingers, in Christmases. After a time {kid.he} takes one of the shoes off.` },
        blame: { say: `"You should talk to the parole board."`, hint: `It's true that it was their doing. It wasn't the parole board that sent somebody round in a beard.`, does: [new Slight('mum', 'v2_santa_blame', 12), new Slight('santa', 'v2_santa_snow', 8), ended('blame')], ends: `"I'm not talking to the parole board," says {mum}. "I'm talking to you." You haven't got anything else to say. She does her coat up again, the right way, and goes home to the stairs.` },
      },
    },
    cistern: {
      stamp: 'HE\'S SOBER', art: 'door', mood: 'tense', size: 0.5, dated: false, with: ['dad', 'kid'], broken: 'quiet', title: 'Who told you?',
      words: [
        [['did:take', 'seen:yes'], `{dad.name} asks for you at the club, because it was your party. He's in a clean collar, and he hasn't had a drink since the night that it happened. You can tell by his hands.\n\n"There was somebody in my kitchen," he says. "I'm not saying that I was sober. He was about that size." {santa} is at the back of the room in his shirt, reading the racing page. {dad} looks at him, and then at his boots, and then away.\n\n"I don't want to know who it was," he says. "But he went straight to the cistern. There isn't a soul alive who knows about the cistern. So who told you?"`],
        ['did:take', `{dad.name} asks for you at the club, because it was your party. He puts two oranges down on the table. He found them at home, one behind the flour and one in the cistern, and he knows where they came from: every child in the neighbourhood had one.\n\nHe's in a clean collar, and he hasn't had a drink since Christmas Eve. You can tell by his hands. "I don't want to know who it was," he says. "But there isn't a soul alive who knows about the cistern. So who told you?"`],
        ['did:bars', `{dad.name} has walked to nine bars and back again. He's as sober as you are, and he can't keep his hands still.\n\n"I've never been drunk in the street in my life," he says. "I do it at home. I do it in my own kitchen, when they've gone to bed, and I put the bottle in the cistern, and nobody has ever seen me. Now there's a barman by the bridge who's sorry for me." He leans over the table, so that nobody else can hear. "There isn't a soul alive who knows. So who told you?"`],
        `You've walked round the block with {dad.name} twice, before six o'clock, and you've said what you came to say. He hasn't denied it. He has gone a bad colour, and he can't keep his hands still.\n\n"I do it at home," he says. "When they've gone to bed. I put the bottle in the cistern, and nobody has ever seen me do it. There isn't a soul alive who knows about the cistern." He stops, in the middle of the pavement. "So who told you?"`,
      ],
      answers: {
        kid: { say: `"{kid} did. {kid.He} asked Santa to take them away."`, hint: `It's the truth. It might do what nothing else has, or he might not be able to look at {kid.him}. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35, 0.8), does: [dry, new Bond('dad', 'v2_santa_truth', 22), new Name('honour', 4), ended('dry')], ends: `He finds something to sit on. "{kid.He} drew me a picture of it," he says. "The cistern. I said that it was very good." That was the last of it. He pours the lemonade now, every year, at the party.` },
          { does: [new Slight('dad', 'v2_santa_truth', 6), ended('fortnight')], ends: `He goes straight home, and gets down on the kitchen floor, and asks {kid}'s pardon, and means it. It lasts for a fortnight.` },
        ] },
        all: { say: `"Everybody knows. They've been too polite to say."`, hint: `It'd keep {kid} out of it. It isn't true, and it would hurt him more than anything else that you could say.`, does: [new Shame('dad', 'v2_santa_everybody', 9)], goes: [
          { odds: 0.35, does: [dry, ended('dry')], ends: `"Everybody," he says. He says it again in the street. He hasn't touched it since, and he hasn't spoken to you either.` },
          { does: [ended('bridge')], ends: `He thanks you for telling him. He does his drinking on the other side of the bridge now, where nobody knows him. It takes him longer to get home.` },
        ] },
        me: { say: `"Nobody did. It's where I used to keep mine."`, hint: `He might listen to somebody who'd been there. It isn't true, and it'd be all over the neighbourhood. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.35, 0.85), does: [dry, new Bond('dad', 'v2_santa_mine', 28), new Standing(-2), new Name('cunning', 3), ended('fridays')], ends: `He looks at you again. "How long?" he says, and you have to think of a number. He comes to see you every Friday, on his way home, and sits with his hat on his knees and tells you that it's been another week. You've had to stop having a drink on Fridays.` },
          { does: [new Slight('dad', 'v2_santa_mine', 5), ended('knew')], ends: `"You?" he says. "I've seen you leave half a glass." Then he works it out. There's only one person in that house whom anybody would bother to lie for. He sits down where he is, and he doesn't say anything else.` },
        ] },
      },
    },
    meant: {
      stamp: 'CHRISTMAS EVE', art: 'door', mood: 'tense', size: 0.5, dated: false, with: ['bro', 'kid'], broken: 'quiet', title: 'The other seat',
      words: [
        ['did:car', `{bro.name} is at your door with wet sugar all over his fingers. He's had the petrol tank off that car to find it. He can't think who'd do a thing like that, he says, except that {santa} was seen on that street on Thursday night, and you can't mistake him for anybody else.\n\n"{pal} can get another car for the New Year," says {bro}. "I've told him that I'm in. I don't see why you'd care." He's {sa_age.bro}. He owes money for the car, and he owes money for the thing in the sock drawer. He hasn't gone away, though. He's waiting to hear why you'd care.`],
        `{bro.name} has been standing across the street since it got dark, and now he's at the door. The hat with the bell on it is still in his pocket. It rings when he moves.\n\n{pal.name} went without him, on Friday. It was a jeweller's, and there was a policeman in it, buying a watch. {pal} has got three years to come. The paper said that he'd sat outside in the car for nine minutes first, and nobody knew why.\n\n"He was waiting for me," says {bro}. He's {sa_age.bro}. He doesn't ask how you knew. He asks what he's supposed to do now.`,
      ],
      answers: {
        work: { say: `Find him a job with regular hours.`, cost: 'small', booked: 'a job, for somebody\'s brother', hint: `He'd have to be up at five, and he'd hate it. It's as near to snow as you could get.`, does: [new Works('bro', 'dockworker'), new Bond('bro', 'v2_santa_work', 18), new Name('honour', 4), ended('work')], ends: `It's on the piers. He hates it, and he's there every morning. In February he buys {kid} something out of that shop window. It's a small thing, from the corner of the window, and it's paid for.` },
        ours: { say: `Take him on yourself.`, if: 'an outfit', hint: `He'd be grateful, and he'd be good at it. {kid} only asked for one Friday, and you'd have him for all the others.`, does: [new Joins('bro'), new Bond('bro', 'v2_santa_taken', 16), new Name('honour', -3), new Slight('santa', 'v2_santa_snow', 5), ended('ours')], ends: `He says yes before you've finished. {kid} is at the party the next year, and gets as far as the front of the queue. {santa} asks what {kid.he} would like, and {kid.he} says that it doesn't matter.` },
        pal: { say: `"Go and see {pal}. Every month, until he's out."`, if: 'did:elf', hint: `Somebody ought to tell {pal} why he waited nine minutes. {bro} would have to look at where he'd have been sitting.`, does: [new Bond('pal', 'v2_santa_month', 20, 'bro'), new Learns('bro', 'discretion', 2), new Esteem('bro', 'v2_santa_sent', 12), ended('month')], ends: `The first time, they sit there for the whole hour and neither of them says anything. He goes back in January. In March {pal} asks him if he really did have to wear the hat.` },
        snow: { say: `Tell him who asked for it, and what {kid.he} asked for.`, if: 'did:car', hint: `He'd know then that {kid} had told. He'd also know why.`, does: [new Bond('bro', 'v2_santa_told', 16), new Name('honour', 3), ended('snow')], ends: `"Snow," says {bro}. He sits down on the step. "{kid.He} asked me on Wednesday if I thought that it might." In the New Year {pal} drives round for him, and sounds the horn, and sounds it again. After a time he goes away.` },
      },
    },
    quiet: {
      stamp: 'AFTER THE PARTY', art: 'table', mood: 'light', size: 0.2, dated: false, title: 'Nobody was sick',
      words: `The children's party is over for another year. There's orange peel in the piano, and somebody has gone home in one shoe. Nobody asked for anything that you couldn't buy in a shop. [santa? {santa.name} did it very well. He was so careful with them that the small ones went to sleep on him, and he had to be helped up.|]`,
      answers: {
        life: { say: `[santa? Tell him that it's his for life.|Put the suit away for next year.]`, hint: `[santa? He'd say no. He'd be hurt if you believed him.|Something will be living in it by then.]`, does: [called, new Block(2), ended('life')], ends: `[santa? "Never again," says {santa}. He's taken the beard home with him, to look after it.|You find the other shoe in the pocket.]` },
        straws: { say: `Draw straws again next year.`, hint: `It'd be fair.`, does: [new Block(2), ended('straws')], ends: `Everybody agrees that it's the fairest way to do it. They'll be busy that day, most of them.` },
      },
    },
  },
  memories: {
    v2_santa_other: '{who} sent somebody new to {your} house in {yr}, who didn\'t sit down.',
    v2_santa_shop: '{who} had {you} walk in with the money in {yr}, in front of fourteen people.',
    v2_santa_same: '{who} sent {you} back in {yr} to a house where a child had asked Santa not to come.',
    v2_santa_visit: '{who} sent Santa up to the prison in {yr}, with a child by the hand.',
    v2_santa_rent: '{who} saw to {your} rent in {yr}, and to the shoes.',
    v2_santa_doors: '{who} had {you} go down on one knee in the street in {yr}, and tell a child that Santa can\'t open doors.',
    v2_santa_yes: '{who} said to say yes to everything in {yr}, and a child was told yes, and it wasn\'t so.',
    v2_santa_brings: '{who} told {you} in {yr} that Santa doesn\'t take things away.',
    v2_santa_bars: '{who} had a word with nine bars about {you} in {yr}.',
    v2_santa_snow: '{who} was told in {yr} what a child had asked Santa for, and that wasn\'t what the child got.',
    v2_santa_taken: '{who} took {you} on in {yr}, a week before it would have been prison.',
    v2_santa_gift: '{who} tore up what was owed in {yr}, because a child had asked Santa for it.',
    v2_santa_room: '{who} tore up {your} paper in {yr}, and asked for a key.',
    v2_santa_knee: '{who} had {your} child up on somebody\'s knee in {yr}. {You} understood what that meant.',
    v2_santa_sorry: '{who} said sorry to {you} for all those Thursdays, in {yr}, with bits of beard on.',
    v2_santa_let: '{who} let {you} do the explaining, once, in {yr}. Nobody had ever asked before.',
    v2_santa_nothing: '{who} had {you} home for Christmas in {yr}, and said that it was nothing.',
    v2_santa_january: '{who} had {you} home for Christmas in {yr}, and said to come by in January.',
    v2_santa_suit: '{who} lent {you} a red suit to go home in, one Christmas Eve, in {yr}.',
    v2_santa_pulled: '{who} sent {you} home a father in a red suit, in {yr}.',
    v2_santa_wall: '{who} drove out to the prison wall one Christmas Eve, in {yr}, to look at a window.',
    v2_santa_stairs: '{who} sat on {your} stairs one Christmas Eve, in {yr}, and told a child the truth.',
    v2_santa_blame: '{who} sent {you} to talk to the parole board on Christmas Eve, in {yr}.',
    v2_santa_truth: '{who} told {you} in {yr} who had asked Santa to take the bottles away.',
    v2_santa_everybody: '{who} told {you} in {yr} that everybody knew.',
    v2_santa_mine: '{who} told {you} about a cistern in {yr}, and claimed to have kept a bottle there.',
    v2_santa_work: '{who} found {you} a job in {yr} that began at five in the morning.',
    v2_santa_month: '{who} went to see {you} in prison every month from {yr}, and explained about the hat.',
    v2_santa_sent: '{who} sent {you} to visit a friend in {yr}, and to go on doing it.',
    v2_santa_told: '{who} told {you} in {yr} who it was that had wanted snow.',
  },
  after: (s) => ({
    gift: 'At a children\'s party somebody asked Santa to stop coming about the money, and {you} saw to it that he did.', sorry: 'At a children\'s party somebody asked Santa to stop coming about the money, and {you} had Santa go and say that he was sorry.', took: 'At a children\'s party somebody asked Santa to stop coming about the money.',
    nothing: 'A child asked Santa for a father, one Christmas, and {you} had him home by the Eve, and wouldn\'t take anything for it.', suit: 'A child asked Santa for a father, one Christmas, and {you} sent him home in the red suit.', january: 'A child asked Santa for a father, one Christmas, and {you} had him home by the Eve.',
    visit: '{you} once sent Santa to prison, with a child by the hand, for forty minutes.', wall: 'One Christmas Eve {you} drove a mother and a child out to look at a prison wall, and somebody lit a match.', stairs: 'One Christmas Eve {you} sat on somebody\'s stairs, and told a child that there was nothing wrong with the trains.',
    dry: 'A child once asked Santa to take something away, and {you} saw to it.', work: 'A child once asked Santa for snow on a Friday, so that a car couldn\'t go. {you} did what could be done about it.', month: 'A child once asked Santa for snow on a Friday, so that a car couldn\'t go. {you} did what could be done about it.', snow: 'A child once asked Santa for snow on a Friday, so that a car couldn\'t go. {you} did what could be done about it.',
  } as Record<string, string>)[String(s.x.ended)],
});
