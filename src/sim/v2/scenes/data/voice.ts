// The voice. A suit for somebody who sings for soup, and what's owned of a person years later. Four people have each been sold half of that
// voice, and the player may have a piece of it too. Everything that comes back was in the first chapter: what the second pair of trousers is
// for, whose name is in the lining, soup. What happens to the story goes by one thing, which is whether he can have no part of it.
import { closeCase, casesAgainst } from '../../../law';
import { Block, Bond, Dread, Esteem, Heat, Learns, Marker, Name, Owes, Slight, Works, Wound, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { atOdds, Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, SumPart, Later } from '../../../directors/parts';
import { wedding } from '../../../life';
import { releaseFromPrison } from '../../../prison';
import { asked, price } from '../../../scenekit';
import { makeThing } from '../../../things';
import { scuffle } from '../../../threads/rivalry';
import type { Person, World } from '../../../types';
import { age, closeKin, isAlive, isInside, kinWord, P, skill, type Ctx } from '../../../world';
import { arrival, by, kinFeel, notIn, single, stranger, sum } from '../cast';
import { era, free, me, mine, pay } from '../../kit';
import { Deed, Marks, runOf, said, Story, Then } from '../kit';
import { Earns, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who's in it

const FATHERS = ['don', 'teeth', 'cards', 'lender'] as const;
const FOLK = ['me', 'singer', 'tailor', 'bro', ...FATHERS, 'bride'];
/** There are a good many people in this, and no two of them have the same name. */
const fresh = (p: Person, { w }: Ctx, so: Cast) => p.first !== me(w).first && !FOLK.some((k) => w.people[Number(so[k] ?? -1)]?.first === p.first);
/** Nobody who has bought half of a person is a relation of the person, or of the player, or works for him. */
const buyer = (not: readonly string[]) => (p: Person, c: Ctx, so: Cast) => { const o = me(c.w).outfitId, s = P(c.w, Number(so.singer ?? -1)); return stranger(c.w, p) && (p.outfitId === null || p.outfitId !== o) && notIn('singer', 'tailor', 'bro', ...not)(p, c, so) && fresh(p, c, so) && !(s && closeKin(c.w, s).includes(p)); };
/** Somebody from an outfit that the others don't come from, if there is one. */
const apart = (...keys: string[]) => (p: Person, c: Ctx, so: Cast) => (keys.some((k) => c.w.people[Number(so[k] ?? -1)]?.outfitId === p.outfitId) ? 1 : 6);
/** What there are two of goes by who wears it. */
const pairs = (key: string, two: string, skirts: string) => new NotePart((c, so) => ((key === 'you' ? me(c.w) : c.w.people[Number(so[key] ?? -1)])?.sex === 'f' ? skirts : two));
/** What a piece of it brings in every three months. It's the voice that earns it, so it's worth having whoever he is. */
const quarterly = (w: World, n: number) => Math.max(price(w, n), asked(w, me(w), n));
const caseOf = (s: Stage) => { const o = mine(s.w); return o ? casesAgainst(s.w, o.id)[0] : undefined; };
const paper = 'gave:paper';
/** Whoever was asked for has come home. */
const home = (s: Stage) => { const p = s.p('inside'); return s.x.wish === 'man' && isAlive(p) && !p.inside; };
/** The suit stays with whoever it was cut for. */
const keeps = (s: Stage) => { const to = home(s) ? s.p('inside')! : s.you, p = s.p('singer'); if (p) makeThing(s.w, 'suit', 'A blue suit, with two of everything below the waist', { owner: to, text: `It came in a flat box. The name in the lining is ${p.first} ${p.last}'s.` }); };

// ---------------------------------------------------------------- what comes of it

const richer = (n: number) => (s: Stage) => { const p = s.p('singer'); if (isAlive(p)) p.wealth += era(s.w, n); };
const famous: Does[] = [new Works('singer', 'singer'), richer(9000), (s) => { const p = s.p('singer'); if (isAlive(p) && !p.nick) { p.nick = 'Soup'; p.nickWhy = 'used to sing for it, at the back of a bar'; } }];
/** Everybody lets go. The voice belongs to whoever it's in, and so do his evenings. */
const burnt: Does[] = [new Marks('voice', 'free'), new Bond('singer', 'v2_voice_free', 8), new Esteem('singer', 'v2_voice_free', 30), new Name('honour', 6), (s) => kinFeel(s.w, s.p('singer'), s.you, 'esteem', 'v2_voice_kin', 12), new Then('back', [16, 30])];
const kept: Does[] = [new Marks('voice', 'mine'), new Deed('quarter', 60), new Slight('singer', 'v2_voice_kept', 14), new Name('honour', -5), new Then('birthday', [3000, 3700])];
const quarrel = (a: string, b: string) => (s: Stage) => { const x = s.p(a), y = s.p(b); if (isAlive(x) && isAlive(y)) scuffle(s.c, x, y, false); };
const doctorNext = new Then('doctor', [5, 11]);

export const VOICE = new Story('v2_voice', {
  name: 'The voice', about: 'You could have paid for a singer\'s first suit. Four people have each been sold half of that voice, and you may have a piece of it.',
  years: [1946, 1965], rests: 80, first: 'suit',
  cast: {
    singer: new PersonPart({ life: false, age: [17, 23], roles: ['student', 'clerk', 'dockworker', 'seamstress', 'shopkeeper', 'baker', 'idle', 'homemaker', 'teacher'], also: (p, { w }) => stranger(w, p) && single(w, p) && !kinWord(w, me(w), p) }),
    tailor: new PersonPart({ life: false, age: [30, 66], roles: ['shopkeeper', 'seamstress'], also: (p, c, so) => stranger(c.w, p) && notIn('singer')(p, c, so) && fresh(p, c, so) }),
    bro: new Close([RING.siblings, RING.parents, RING.cousins], { to: 'singer', optional: true, age: [16, 70], never: [], also: (p, c, so) => p.sex === c.w.people[Number(so.singer)]?.sex && p.id !== me(c.w).id && notIn('tailor')(p, c, so) && fresh(p, c, so) }),
    bar: new NotePart(({ w }) => { const all = w.venues.filter((v) => v.kind === 'bar'), near = all.filter((v) => v.hood === me(w).hood); return (near[0] ?? all[0])?.name ?? 'the bar on the corner'; }),
    two: pairs('singer', 'two pairs of trousers', 'two skirts'), other: pairs('singer', 'the other pair', 'the other skirt'),
    cloth: sum(24),
  },
  later: {
    don: new PersonPart({ life: true, age: [38, 80], also: buyer([]), better: (p) => (p.rank === 'boss' ? 30 : p.rank === 'underboss' || p.rank === 'capo' ? 12 : 1) }),
    teeth: new PersonPart({ life: true, age: [26, 72], also: buyer(['don']), better: apart('don') }),
    cards: new PersonPart({ life: true, age: [26, 72], also: buyer(['don', 'teeth']), better: apart('don', 'teeth') }),
    lender: new PersonPart({ life: false, age: [32, 74], roles: ['landlord', 'shopkeeper', 'baker', 'bondsman', 'clerk'], also: buyer(['don', 'teeth', 'cards']), better: (p) => (p.role === 'landlord' ? 8 : 1) }),
    mum: new Close([RING.parents], { to: 'singer', sex: 'f', optional: true, never: [], also: (p, c, so) => p.id !== me(c.w).id && notIn('tailor', ...FATHERS)(p, c, so) }),
    doc: new Later(),
    bride: new PersonPart({ sex: 'f', age: [18, 36], also: (p, c, so) => single(c.w, p) && p.houseId !== me(c.w).houseId && notIn('singer', 'tailor', ...FATHERS)(p, c, so) && fresh(p, c, so), better: (p, { w }, so) => { const s = w.people[Number(so.singer ?? -1)]; return s && closeKin(w, s).includes(p) ? 4000 : 1; } }),
    groom: new PersonPart({ sex: 'm', age: [19, 44], also: (p, c, so) => { const b = c.w.people[Number(so.bride ?? -1)]; return single(c.w, p) && p.houseId !== me(c.w).houseId && !!b && b.houseId !== p.houseId && b.last !== p.last && fresh(p, c, so) && !kinWord(c.w, b, p) && Math.abs(age(c.w, p) - age(c.w, b)) < 12 && notIn('singer', 'tailor', ...FATHERS)(p, c, so); }, better: (p, { w }, so) => (p.heritage === w.people[Number(so.bride)]?.heritage ? 12 : 1) }),
    tie: new NotePart(({ w }, so) => { const s = w.people[Number(so.singer ?? -1)], b = w.people[Number(so.bride ?? -1)]; return (s && b && kinWord(w, s, b)) || 'no'; }),
    /** What the player was told that the second pair was for. */
    wears: new NotePart((c, so) => (so.one === 'yes' ? 'the old blue suit on, the one that there was only enough cloth for' : `the blue suit on, with the ${c.w.people[Number(so.singer ?? -1)]?.sex === 'f' ? 'skirt that was' : 'trousers that were'} for going home in`)),
    piece: new NotePart(() => 'fifth'),
    knew: new NotePart((_c, so) => (so.have === 'all' ? 'all' : so.how ? 'yes' : 'no')),
    inside: new Close([RING.children, RING.mate, RING.siblings, RING.parents, RING.nephews, RING.childrensMates, RING.siblingsMates, RING.cousins, RING.men, RING.mates], { optional: true, anywhere: true, age: [18, 95], never: [atOdds], also: (p, { w }) => isInside(w, p) && !p.inside?.pretrial }),
    price: new SumPart(({ w }) => Math.max(price(w, 3400), asked(w, me(w), 3400))), half: sum(1100), small: sum(220),
    fee: new SumPart(({ w }) => quarterly(w, 320)),
    cut: new SumPart(({ w }, so) => quarterly(w, so.have === 'all' ? 900 : so.piece === 'half' ? 640 : 420)),
    twoI: pairs('inside', 'two pairs of trousers', 'two skirts'), otherI: pairs('inside', 'the other pair', 'the other skirt'),
    twoY: pairs('you', 'two pairs of trousers', 'two skirts'),
  },
  doors: {
    years: (s) => (s.x.gave === 'paper' ? 'supper' : 'kitchen'),
    /** An honest certificate is believed. Any other kind brings somebody who'd like to hear for himself. */
    weeks: (s) => (s.x.paper === 'honest' ? 'wedding' : 'visit'),
    // only the one who saw somebody else paid is ever rung up
    call: (s) => (s.x.owed === 'yes' ? 'call' : ''),
  },
  deeds: {
    quarter: (s) => {
      const r = runOf(s.w, s.x.run), p = s.p('singer'); if (!r || r.over !== undefined || !free(s.w, p) || !['mine', 'shared'].includes(String(r.cast.voice))) return;
      pay(s.w, s.n('cut'), `Your share of ${p.first} ${p.last}`); r.due.push({ deed: 'quarter', day: s.w.day + 91 });
    },
    open: (s) => { const p = s.p('inside'); if (isAlive(p) && p.inside) releaseFromPrison(s.c, p, 'pardon'); },
    file: (s) => { const inv = caseOf(s); if (inv) closeCase(s.c, inv, 'Somebody upstate had asked to see the file, and nobody has seen it since.', false); },
  },
  chapters: {
    suit: {
      stamp: 'THE BACK OF THE BAR', art: 'bar', with: ['singer', 'tailor'], mood: 'warm', size: 0.4,
      title: 'Two of everything',
      words: `There's somebody singing at the back of {bar}, between the telephone and the crates. It's {singer.name}, who's {singer.age}, and does it for a bowl of soup. [bro? The jacket belongs to {bro.first}, {singer.his} {bro.kin}, and has to be back by ten.|The jacket was made for somebody with longer arms.] People have stopped chewing. A man at the bar lit a match in the second verse, and it has just got to his fingers.\n\n{tailor.name} has the stool next to yours, and measures everybody by eye. "I could do {singer.him} a suit for {cloth}," {tailor.he} says. "It's what the cloth costs me." {singer} has heard that from across the room, and comes over with the spoon still in {singer.his} hand. Could it have {two}? "One to sing in," {singer.he} says, "and one to go home in."\n\nNobody has ever heard {singer.him} ask for anything else.`,
      answers: {
        buy: {
          say: `Pay for it, with {two}.`, hint: `It's what you'd lose at cards. You'd get nothing for it.`, cost: 'cloth',
          does: [new Marks('gave', 'plain'), new Bond('singer', 'v2_voice_suit', 20), new Name('generosity', 3), new Then('years', [1850, 2500])],
          ends: `It's blue. {singer} wore it out of the shop with {other} over one arm, and went home the long way, past everybody. {tailor} had sewn a name into the lining, as {tailor.he} always does. It was yours. "That's who paid," {tailor.he} said.`,
        },
        paper: {
          say: `Pay for it, and have a paper made. A fifth.`, hint: `A fifth of whatever that voice earns, for life. At the moment it earns soup.`, cost: 'cloth',
          does: [new Marks('gave', 'paper'), new Marks('piece', 'fifth'), new Bond('singer', 'v2_voice_suit', 8), new Learns('you', 'acumen', 0.4), new Then('years', [1850, 2500])],
          ends: `{tailor} wrote it out on the back of a bill for buttons. {singer} read it twice and asked what a fifth of a bowl of soup was, and all three of you laughed. Then {singer} signed it, and you put it in the drawer with the mousetraps. {tailor} had sewn a name into the lining of the jacket. It was yours. "That's who paid," {tailor.he} said.`,
        },
        no: {
          say: `"Get a job. Then get a suit."`, hint: `It's good advice. {singer.He}'d remember who gave it.`,
          does: [new Marks('gave', 'no'), new Marks('one', 'yes'), new Slight('singer', 'v2_voice_no', 5), new Then('years', [1850, 2500])],
          ends: `{singer} thanked you for it, and went back and sang the next one to the crates. {tailor} made the suit anyway and was ten months being paid. There was only cloth enough for the one to sing in. {tailor.He} always sews a name into the lining, and it's the name of whoever paid. In that one there was just the tape.`,
        },
      },
    },

    // -------------------------------------------------------------- years later: he hasn't asked for any of it
    kitchen: {
      stamp: 'TWO IN THE MORNING', art: 'door', with: ['singer'], broken: 'gone', meets: [...FATHERS, 'mum'], mood: 'warm', size: 0.6, opens: famous,
      title: 'Half a cold chicken',
      words: [
        ['gave:no', `It's years since the soup. The whole country has had that voice on its radio for two of them. Tonight it's at your back door, in a very good coat. {singer.name} would like to know if there's anything to eat. There's half a cold chicken.\n\n"Thirteen people have told me that they bought my first suit," {singer.he} says. "I know who didn't. You told me to get a job. That's why I've come here." What {singer.he} has come to say takes the whole of the chicken. "[mum? My mother was in the hospital, so I sold {don.name} half of me.|I was in the hospital, so I sold {don.name} half of me.] Then I owed at cards, and {cards.name} had half. {teeth.name} paid for the teeth. {lender.name} only lent me the rent, but there was a typewriter." Four bones have been put in a row on the oilcloth. "Half each. That's two whole singers, and I'm not either of them."\n\nThey're all coming on Thursday, to sign something. Each of them thinks that there's nobody else.`],
        `It's years since the soup. The whole country has had that voice on its radio for two of them. Tonight it's at your back door, in a very good coat. {singer.name} would like to know if there's anything to eat. There's half a cold chicken.\n\n"You bought me a suit," {singer.he} says, "and you never came round about it." What {singer.he} has come to say takes the whole of the chicken. "[mum? My mother was in the hospital, so I sold {don.name} half of me.|I was in the hospital, so I sold {don.name} half of me.] Then I owed at cards, and {cards.name} had half. {teeth.name} paid for the teeth. {lender.name} only lent me the rent, but there was a typewriter." Four bones have been put in a row on the oilcloth. "Half each. That's two whole singers, and I'm not either of them."\n\nThey're all coming on Thursday, to sign something. Each of them thinks that there's nobody else.`,
      ],
      answers: {
        help: { say: `"Thursday. What time?"`, hint: `Nobody else in that room would have done the sum. They might not like whoever had.`, does: [new Bond('singer', 'v2_voice_came', 12), new Then('room', [2, 5])], ends: `"Three o'clock," said {singer}. "I told them there'd be biscuits." {singer.He} washed up {singer.his} own plate, and yours, and one that had been there since Sunday.` },
        half: { say: `"I could help you. I'd want half."`, hint: `Everybody else did. {singer.He}'d give it to you.`, does: [new Marks('gave', 'paper'), new Marks('piece', 'half'), new Slight('singer', 'v2_voice_half', 12), new Name('cunning', 3), new Then('room', [2, 5])], ends: `{singer} laughed, and then saw that you hadn't. {singer.He} found the pen {singer.self}, and put down another bone. "Two and a half," {singer.he} said. The paper went in the drawer, with the mousetraps.` },
        no: { say: `"Eat up. I'd sooner not know."`, hint: `They'd work it out between them on Thursday, without you.`, does: [new Slight('singer', 'v2_voice_know', 6), new Then('year', [200, 330])], ends: `{singer} ate up. {singer.He} asked after everybody in the street by name, and got them all right, and shut the door behind {singer.him} so that it wouldn't bang.` },
      },
    },

    // -------------------------------------------------------------- years later: he has a paper
    supper: {
      stamp: 'A SUPPER FOR TWO HUNDRED', art: 'stage', with: ['singer', ...FATHERS], broken: 'coats', meets: [...FATHERS], mood: 'light', size: 0.6, opens: [...famous, new Earns('cut', 2, 'A fifth of a voice')],
      title: 'The one who made it possible',
      words: `It's years since the soup. The whole country has had that voice on its radio for two of them, and a fifth of it has been coming to you in an envelope. Tonight there's a supper for {singer.name}. Over the coffee somebody taps a glass, and asks the room to drink to the one person who made it all possible.\n\nWell, you know who paid for that suit. You do up your jacket, and stand.\n\nAt the next table {don.name} is standing too, and hasn't hurried. {teeth.name} is up, and is crying already. Over by the pillar {lender.name}, who has never been to anything like this before, has gone red and got to {lender.his} feet. {cards.name} gets up last, sees the four of you, and looks round to find out who it's for.\n\nThat's five. The band has stopped. {singer} is looking very hard into the coffee.`,
      answers: {
        toast: { say: `Lift your glass. "To the tailor!"`, hint: `It'd give all five of you a reason to be standing. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [new Talk(3, 3), new Name('cunning', 3), new Esteem('tailor', 'v2_voice_toast', 10), new Then('coats', [0, 0])], ends: `"The tailor!" said two hundred people, and drank to {tailor.name}, who was at home in bed. Five of you sat down again. Four of them looked at you with real gratitude.` },
          { does: [new Then('coats', [0, 0])], ends: `"The what?" said {don}. In the end the band played, because somebody had to do something, and the five of you danced with whoever was nearest.` } ] },
        down: { say: `Drop your napkin, and go down after it.`, hint: `Nobody would have counted you. You could see who counted whom.`, does: [new Learns('you', 'cunning', 0.5), new Then('coats', [0, 0])], ends: `From under the cloth you could see four pairs of shoes, and all of them were new. When you came up they were still standing there, being polite to one another. Nobody had counted you except {singer}.` },
        ask: { say: `Ask {cards}, quietly, how much {cards.he}'s got.`, hint: `{cards.He} has never done anything quietly.`, does: [new Marks('lip', 'yes'), quarrel('cards', 'teeth'), new Learns('you', 'acumen', 0.5), new Then('coats', [0, 0])], ends: `"Half," said {cards}. "Half of what?" said {teeth}. The band came in very loudly there. Someone found {teeth} a piece of ice, and {cards} told everybody that {cards.he}'d thought it was a joke.` },
      },
    },
    coats: {
      stamp: 'THE CLOAKROOM', art: 'door', with: ['singer'], broken: 'gone', meets: [...FATHERS, 'mum'], mood: 'warm', size: 0.5,
      title: 'You\'re the smallest',
      words: `{singer} is on the floor of the cloakroom, underneath the furs, with a plate of cake. "Sit down," {singer.he} says. "I can tell you. You're the smallest. You've only got a fifth."\n\n"[mum? My mother was in the hospital, so I sold {don.name} half of me.|I was in the hospital, so I sold {don.name} half of me.] Then I owed at cards, and {cards.name} had half. {teeth.name} paid for the teeth. {lender.name} only lent me the rent, but there was a typewriter." {singer.He} has cut the cake to show you. "Four halves. That's two of me, and a fifth of somebody else, and that's yours."\n\nThey've all gone home thinking that the others were showing off. On Thursday they're coming to sign something, and each of them has been told that there'll be nobody else there. {singer} doesn't know why {singer.he} said that. {singer.He} never knows, until afterwards.`,
      answers: {
        help: { say: `"Thursday. What time?"`, hint: `Nobody else in that room would have done the sum. You'd be going with a fifth in your pocket.`, does: [new Bond('singer', 'v2_voice_came', 8), new Then('room', [2, 5])], ends: `"Three o'clock. There'll be biscuits." {singer.He} gave you the fifth of the cake. It wasn't a very big piece, and it had the cherry on it.` },
        tear: { say: `Take out your fifth, and tear it up.`, hint: `There'd still be the four of them, and you'd walk in there on Thursday with nothing in your hand.`, does: [new Marks('gave', 'plain'), new Marks('tore', 'yes'), new Bond('singer', 'v2_voice_tore', 26), new Name('honour', 5), new Then('room', [2, 5])], ends: `You'd had it on you, in case anybody asked. {singer} picked the pieces up off the floor and tried to find where {singer.he}'d signed. "That's nine tenths of the trouble left," {singer.he} said, and then counted on {singer.his} fingers, and said that it was more.` },
        more: { say: `"Then I'd like to be paid before they are."`, hint: `They'd each have a half on Thursday, and somebody's would be short.`, does: [new Earns('cut', 3, 'A fifth of a voice, early'), new Slight('singer', 'v2_voice_first', 12), new Name('cunning', 2), new Then('year', [200, 330])], ends: `{singer} had it on {singer.him}, and counted it out onto the cake plate, and there was icing on some of it. {singer.He} didn't mention Thursday again, and you weren't there.` },
      },
    },

    // -------------------------------------------------------------- everybody in one room
    room: {
      stamp: 'THURSDAY, THREE O\'CLOCK', art: 'paper', with: ['singer', ...FATHERS], broken: 'doctor', meets: [...FATHERS], mood: 'light', size: 0.7,
      title: 'Everybody brought a pen',
      words: `Four people have come to sign, and have brought their own pens. Each of them stopped in the door. {singer} has introduced everybody to everybody else as an old friend. [lip:yes? {cards} and {teeth} have met.|]\n\n{lender}'s paper is typed, with a copy. {cards}'s is on the back of a menu, and a waiter has witnessed it. {teeth}'s has a clause about the teeth, which are to be looked at every April. {don} hasn't brought one. {don.He} shook hands on it, {don.he} says, and has never needed more than that. "Half the voice. I don't own {singer.him}, God forbid. If it went tomorrow, I'd wish {singer.him} luck and go home."\n\nYou've read them all, and they're genuine. Every one of them says half of the voice. There isn't one that mentions the rest of {singer}. Nobody has added it up yet, but {lender} has started moving {lender.his} lips. [gave:paper? Nobody has asked if you've got one too.|]`,
      answers: {
        weeks: { say: `"There are fifty-two weeks. Who'd like Christmas?"`, hint: `They'd all get what they'd paid for, and so might you. {singer.He}'d be the one who had to turn up.`, does: [new Marks('mine_was', 'yes'), new Esteem('don', 'v2_voice_weeks', 14), new Esteem('lender', 'v2_voice_weeks', 8), new Talk(5, 5), new Learns('you', 'acumen', 0.6), new Then('year', [200, 330])], ends: `{teeth} wanted Christmas. {lender} had a calendar on {lender.him}, from a coal merchant. By five o'clock you'd given away the whole year, and {don} shook your hand and said that people like you ought to be in the government. {singer} had eaten all the biscuits. "When do I go home?" {singer.he} asked, and everybody looked at the calendar.` },
        buy: { say: `Take them out to the passage, one by one, and buy them out.`, cost: 'price', hint: `Each of them would have to believe that nobody else had been asked. It isn't a long passage. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.12, 0.75), does: [new Marks('have', 'all'), new Name('cunning', 6), new Learns('you', 'cunning', 0.6), new Talk(3, -2), new Then('fifth', [4, 9])], ends: `"You're the first I've asked," you told {lender}, who cried. You were the first with {cards} too, and with {teeth}, who wanted it in writing that somebody would go on looking at them in April. {don} took longest. "And the others?" said {don}. "Who'd want half," you said, "without yours?" All four of them went down in the same lift, being kind to one another.` },
          { does: [new Slight('don', 'v2_voice_first', 10), new Slight('cards', 'v2_voice_first', 10), new Name('honour', -3), doctorNext], ends: `You'd bought {lender} and {teeth}, and you were telling {cards} that {cards.he} was the first, when {lender} came back for {lender.his} umbrella and thanked you again. They've kept the money. {don} calls it a deposit, and they've all still got half.` } ] },
        out: { say: `Let them add it up. Stand near the door.`, hint: `It'd come out sooner or later. You'd want to be behind something. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.35), does: [quarrel('cards', 'teeth'), new Slight('lender', 'v2_voice_add', 6), new Learns('you', 'nerve', 0.5), doctorNext], ends: `"Two," said {lender}, out loud, and then the room had to have it explained. {cards} hit {teeth} in the mouth. There wasn't a clause about those. You'd already moved the good lamp. When it was over they'd agreed on one thing, which was that {singer} wasn't to sing a note for any of the others.` },
          { does: [quarrel('cards', 'teeth'), (s) => { s.you.health = Math.max(20, s.you.health - 12); }, doctorNext], ends: `"Two," said {lender}, out loud. The first chair went for {teeth}, and the second was for {lender}, who ducked. You'd been standing near the door. When you could see out of that eye again they'd agreed on one thing, which was that {singer} wasn't to sing a note for any of the others.` } ] },
        go: { say: [[paper, `Put yours on the table. "Suppose we all let go of it."`], `"Suppose that you all let go of it."`], hint: [[paper, `You'd have to mean it. Nobody has ever said it in a room like this one.`], `Nobody has ever said that in a room like this one. It goes by your presence.`], goes: [
          { odds: (s) => by('presence', s.x.gave === 'paper' ? 0.3 : 0.12)(s), does: [new Marks('gave', 'plain'), new Marks('left', 'three'), new Esteem('lender', 'v2_voice_go', 14), new Esteem('don', 'v2_voice_go', 8), new Name('honour', 5), new Bond('singer', 'v2_voice_go', 14), new Learns('you', 'presence', 0.6), doctorNext], ends: `You could hear the clock in the next flat. Then {lender} tore up {lender.his} paper, and the copy, and said that {lender.he}'d had the rent back twice and hadn't slept. The other three looked at {lender.him} as you'd look at somebody undressing in the street. "I'd let go of it," said {don}, quite kindly, "if there were nothing there to hold." {singer} stopped chewing.` },
          { does: [new Marks('gave', 'plain'), new Bond('singer', 'v2_voice_go', 12), new Slight('cards', 'v2_voice_fool', 5), new Name('honour', 4), doctorNext], ends: `{cards} laughed until somebody had to hit {cards.him} on the back. {teeth} asked if you were ill. "I'd let go of it," said {don}, quite kindly, "if there were nothing there to hold." {singer} stopped chewing.` } ] },
      },
    },
    year: {
      stamp: 'THE STAGE DOOR', art: 'stage', with: ['singer'], broken: 'gone', meets: [...FATHERS], mood: 'dark', size: 0.5,
      title: 'Fifty-two weeks and a day',
      words: `[mine_was:yes? It works. You divided up the year, and they've all kept to it.|They worked it out without you. They've divided up the year.] {don} has {singer} until Easter, and then it's {cards}, and {lender} has the seaside, in the rain. {teeth} has Christmas. It's two shows a night, and three when it's {cards}. [gave:paper? You've had your envelope, every quarter.|]\n\nYou find {singer.him} outside the stage door, asleep standing up. The suit has gone at the knees. "I've got a day," {singer.he} says, when {singer.he} sees who it is. "Fifty-two weeks is three hundred and sixty-four. There's one over, and nobody's noticed. I go home, and I don't say a word to anybody. I don't even hum."`,
      answers: {
        lose: { say: `"What if there were more days like that?"`, hint: `All that they own is a voice. {singer.He}'d have to stop having one, and you'd have to be there.`, does: [new Bond('singer', 'v2_voice_came', 12), new Then('doctor', [4, 9])], ends: `{singer} looked at you, and then up and down the alley. {singer.He} opened {singer.his} mouth, and shut it again. It was the first time that {singer.he}'d tried it, and {singer.he} was quite good.` },
        fee: { say: `"Somebody ought to be paid for keeping that calendar."`, hint: `It'd be {fee}, four times a year, and all four of them would call it fair.`, does: [new Marks('voice', 'shared'), new Marks('cut', (s) => s.n('fee')), new Marks('piece', 'share'), new Slight('singer', 'v2_voice_kept', 14), new Esteem('don', 'v2_voice_weeks', 6), new Deed('quarter', 60), new Name('cunning', 3), new Then('birthday', [2600, 3300])], ends: `They did call it fair. You've got the calendar on the back of the kitchen door, in four colours. You found the day that was over, and you haven't mentioned it. It's in pencil.` },
        lift: { say: `Drive {singer.him} home.`, hint: `It's a lift home. {singer.He}'d be back here at six.`, does: [new Marks('voice', 'sold'), new Bond('singer', 'v2_voice_lift', 8)], ends: `{singer} was asleep before the bridge. You went round the park twice, so as not to have to stop. In the summer you heard the voice in a barber's, and the barber turned it up. "Hear that?" he said. "Not a care in the world."` },
      },
    },

    // -------------------------------------------------------------- three months without a sound
    doctor: {
      stamp: 'THE THROAT DOCTOR', art: 'door', with: ['singer'], broken: 'gone', brings: (c, x): Cast => (x.doc !== undefined ? {} : { doc: arrival(c, { role: 'clerk', ages: [44, 60] }) }), mood: 'plain', size: 0.5,
      title: 'Nothing whatever the matter',
      words: `"It's only the voice that they've got," {singer} says. "What if there wasn't one?" Three months, {singer.he} thinks. Not a song or a word, and nothing in the bath. After that they'd all own half of nothing, and people let go of that.\n\nIt wants a certificate, and it has to be from {doc.name}, who does throats, and has never been known to tell a lie. {doc.He}'s been looking down this one for some time, with a lamp on {doc.his} forehead. "It's the best that I've seen," {doc.he} says. "There's nothing whatever the matter with it. What did you want me to write down?"`,
      answers: {
        truth: { say: `Tell {doc} what it's for.`, hint: `{doc.He}'s honest. It could go either way with honest people. It goes by your presence.`, goes: [
          { odds: by('presence', 0.2, 0.8), does: [new Marks('paper', 'honest'), new Esteem('doc', 'v2_voice_truth', 12), new Then('weeks', [62, 74])], ends: `{doc} heard all of it, and asked to see the menu. Then {doc.he} wrote for some time. "This patient must on no account be asked to sing." {doc.He} blotted it. "That's the truth," {doc.he} said. "It's my opinion. I'd say it in court."` },
          { does: [new Marks('paper', 'rough'), new Marks('low', 'yes'), new Then('weeks', [30, 42])], ends: `{doc} wouldn't write what wasn't so. But if somebody were to stand in the rain for two days and shout, {doc.he} said, putting {doc.his} coat on, then {doc.he}'d have to write down whatever {doc.he} saw. You took {singer} to the trotting track, and backed the last horse in every race. {doc} saw {singer.him} on the Monday, and was appalled.` } ] },
        track: { say: `Take {singer} to the trotting track, until it's true.`, hint: `Two days on the rail, in the wet, backing whatever's last. It'd be a real certificate. You can't know what would come back.`, does: [new Marks('paper', 'rough'), new Marks('low', 'yes'), new Learns('singer', 'nerve', 1), new Then('weeks', [30, 42])], ends: `You backed the last horse in every race, and {singer} shouted at all of them by name. By the Sunday evening there was only a noise like a gate. {doc} looked down it on Monday and was appalled, and wrote four pages. One of the horses had won.` },
        pay: { say: `Ask {doc} what a new lamp would cost.`, cost: 'small', hint: `Today, and no questions. There'd be one thing in {doc.his} life that {doc.he} didn't like to think about, and other people can smell that.`, does: [new Marks('paper', 'bought'), new Slight('doc', 'v2_voice_lamp', 10), new Then('weeks', [30, 42])], ends: `{doc} wrote it very fast, and it had three words in it that you couldn't read and one that was spelt wrong. {doc.He} has bought the lamp. {doc.He} hasn't put it up.` },
      },
    },
    visit: {
      stamp: 'THE SIXTH WEEK', art: 'bar', with: ['singer', 'cards'], broken: 'wedding', meets: ['cards'], mood: 'tense', size: 0.6,
      title: 'One note short',
      words: `{singer} has a scarf, a slate, and a piece of chalk on a string. {singer.He} has been to a birthday, and two funerals, and has lain in the bath like a stone. You've got {singer.him} a table at the back of {bar}, and you're both having soup.\n\n[paper:bought? {cards.name}, who has the menu, has seen the certificate, and wonders how a doctor comes to spell it like that.|{cards.name}, who has the menu, has read all four pages of the certificate, and can't get over how good it is.] {cards.He}'s here with a bunch of flowers. Then {cards.he} sits down at the piano, and starts to play the one that everybody knows, with two fingers, and most of it wrong. The whole room has gone rigid.\n\n{cards.He} gets as far as the last line. {cards.He} plays all of it except the very last note, takes {cards.his} hands off, and turns round to look at {singer}. {singer}'s chalk has broken.`,
      answers: {
        note: { say: `Lean across, and play it yourself.`, hint: `The whole room would breathe out. {cards} would be looking at you instead.`, goes: [
          { odds: by('cunning', 0.35), does: [new Marks('doubt', 'no'), new Name('cunning', 2), new Then('wedding', [26, 38])], ends: `You leaned across with your spoon in your hand and hit it. It was the wrong one. The groan went right round the room, and {singer} groaned too, and there was no sound in it at all. {cards} saw that. {cards.He} gave {singer.him} the flowers.` },
          { does: [new Marks('doubt', 'yes'), new Then('wedding', [26, 38])], ends: `You got the right note, first time. {cards} looked at your finger. "You've been hearing a lot of singing," {cards.he} said, "for somebody who lives with a scarf." {cards.He} took the flowers home again.` } ] },
        chalk: { say: `Leave it to {singer}.`, hint: `{singer.He}'s got half a piece of chalk, and it's been six weeks. It goes by {singer.his} nerve.`, goes: [
          { odds: (s) => Math.min(0.85, 0.3 + skill(s.p('singer')!, 'nerve') * 0.04), does: [new Marks('doubt', 'no'), new Marks('flat', 'yes'), new Learns('singer', 'nerve', 1), new Then('wedding', [26, 38])], ends: `{singer} picked up the longer half, and wrote for a while, and held the slate up so that everybody at the bar could see it. It said YOU'RE FLAT. They bought {cards} a drink, out of pity, and {cards.he} had to stay and drink it.` },
          { does: [new Marks('doubt', 'yes'), new Then('wedding', [26, 38])], ends: `It wasn't a note. It was only a breath with a corner on it, and you coughed over the top of it as quickly as you could. {cards} shut the lid of the piano very gently, and wished everybody a good evening.` } ] },
        again: { say: `"That's lovely. Play it again."`, hint: `Somebody in the room would crack. It might not be {singer}. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.3), does: [new Marks('doubt', 'no'), new Block(3), new Learns('you', 'nerve', 0.5), new Then('wedding', [26, 38])], ends: `{cards.He} played it four times, and stopped at the same place. The fourth time, nineteen people at the bar sang the last note for {cards.him}, all of them different ones, and one had taken his hat off to do it. You looked at {singer}. {singer.He} was blowing on {singer.his} soup.` },
          { does: [new Marks('doubt', 'yes'), new Then('wedding', [26, 38])], ends: `By the third time {singer} had gone white and started tearing up bread. {cards} noticed the bread. "It must be terrible," {cards.he} said to {singer.him}, "to have it all in there, and not be able to get it out."` } ] },
      },
    },
    wedding: {
      stamp: 'A WEDDING', art: 'table', with: ['singer', 'don', 'bride', 'groom'], broken: 'fifth', meets: ['don', 'cards', 'bride', 'groom', 'tie'], mood: 'warm', size: 0.7,
      opens: [(s) => { const g = s.p('groom'), b = s.p('bride'); if (single(s.w, g) && single(s.w, b)) wedding(s.c, g, b); }],
      title: 'The bride asks',
      words: [
        [(s) => s.x.tie !== 'no', `Twelve weeks tomorrow. {bride.name} has married {groom.name}, and she's {singer}'s {tie}. {singer} is next to you with the scarf and the slate. {don.name}, who shook hands on it, is at the next table, eating sugared almonds.[doubt:yes? {cards} has been to tell {don.him} about the piano.|]\n\nThe bride comes across the floor with her shoes in her hand. She knows about the throat. Everybody's been so sorry. "But you promised me," she says to {singer}. "On the stairs. You said that you'd sing at it, whoever it was." She isn't asking for a whole one. She only wants {singer.him} to try.\n\nThe band has stopped to hear. So have the almonds.`],
        `Twelve weeks tomorrow. {bride.name} has married {groom.name}, and they've asked everybody in the street. {singer} is next to you with the scarf and the slate. {don.name}, who shook hands on it, is at the next table, eating sugared almonds.[doubt:yes? {cards} has been to tell {don.him} about the piano.|]\n\nThe bride comes across the floor with her shoes in her hand. She knows about the throat. Everybody's been so sorry. "But it was you on the radio," she says to {singer}, "when he asked me. He'd got it all ready to say, and we had to wait until you'd finished." She isn't asking for a whole one. She only wants {singer.him} to try.\n\nThe band has stopped to hear. So have the almonds.`,
      ],
      answers: {
        me: { say: `Get up, and sing it to her yourself.`, hint: `You can't sing. {don} would be watching {singer}'s face, and nobody who's ever had a voice could sit through it. It goes by {singer.his} nerve.`, goes: [
          { odds: (s) => Math.min(0.9, (s.x.doubt === 'yes' ? 0.3 : 0.42) + skill(s.p('singer')!, 'nerve') * 0.04), does: [new Esteem('bride', 'v2_voice_sang', 14), new Esteem('don', 'v2_voice_sang', 8), new Bond('singer', 'v2_voice_sang', 16), new Talk(4, 2), new Learns('you', 'nerve', 0.5), new Then('fifth', [18, 28])], ends: `You sang all of it. You sang the high part twice, because you'd missed it. A waiter put down his tray and crossed himself. {singer} sat through the whole thing with a pleasant face, and beat time in the wrong place. {don} watched that face to the end, and then had to wipe {don.his} eyes. "Poor {singer.boy}," {don.he} said. "It's really gone."` },
          { does: [new Esteem('bride', 'v2_voice_sang', 14), new Marks('how', 'winced'), new Then('knows', [0, 1])], ends: `You sang all of it. You sang the high part twice, because you'd missed it, and the second time {singer} shut {singer.his} eyes. It was very quick. The bride kissed you. {don} hadn't been watching you at all. {don.He} put an almond back in the dish.` } ] },
        slate: { say: `Leave it to {singer} and the chalk.`, hint: `It's what the three months were for. The bride would be standing there with her shoes in her hand.`, does: [new Slight('bride', 'v2_voice_slate', 6), new Learns('singer', 'nerve', 1), new Then('fifth', [18, 28])], ends: `NEXT TIME, {singer} wrote. "I'm not having a next time," said {bride}. Everybody laughed, and she laughed too, and went back to {groom} with her shoes in her hand. {don} sent the rest of the almonds over. {singer} wrote THANK YOU, and ate them all, one after another, looking at the wall.` },
        taps: { say: `Take them both into the kitchen, and turn on the taps.`, hint: `One verse, into one ear, with the water running. It goes by your discretion, and by who wants the washroom.`, goes: [
          { odds: (s) => by('discretion', s.x.doubt === 'yes' ? 0.1 : 0.25, 0.85)(s), does: [new Bond('bride', 'v2_voice_taps', 22), new Bond('singer', 'v2_voice_taps', 20), new Learns('you', 'discretion', 0.5), new Then('fifth', [18, 28])], ends: `You stood with your back against the door. You couldn't hear it. You could see {bride}'s face, and past her there was a boy washing glasses, who'd stopped. When they came out she told everyone that {singer} had squeezed her hand. The boy has never told anybody anything. He kept dropping glasses all the way through, and he charged you for nine.` },
          { does: [new Bond('bride', 'v2_voice_taps', 22), new Marks('how', 'heard'), new Then('knows', [0, 1])], ends: `You stood with your back against the door. You couldn't hear it, and you could see {bride}'s face. Then you noticed that there was another door. {don} was in it. {don.He}'d been looking for the washroom, and {don.he} had forgotten about it.` } ] },
      },
    },
    knows: {
      stamp: 'THE PASSAGE', art: 'door', with: ['singer', 'don'], broken: 'fifth', meets: ['don'], mood: 'tense', size: 0.7,
      title: '{don} was looking for the washroom',
      words: [
        ['how:heard', `{don.name}, who shook hands on half of {singer}, is waiting for you by the coats. {don.He} doesn't sound angry. "I've had half of that for years," {don.he} says. "They sit me in the front. There's a table, and a lamp, and a girl with cigars. Nobody ever told me that it sounded like that."\n\n{don.He} does up {don.his} gloves. [left:three? Two other people|Three other people] own a piece of {singer}, and they'd like to know what {don.he} knows. If {don.he} tells them that there's still a voice, they'll divide up {singer}'s year between them, week by week. If {don.he} doesn't, {don.he}'s been robbed, and by somebody with chalk on {singer.his} sleeve. {don.He} would like to hear what you think.`],
        `{don.name}, who shook hands on half of {singer}, is waiting for you by the coats. {don.He} doesn't sound angry. "Somebody who can't sing doesn't mind how it goes," {don.he} says. "I looked round that room, and there was only one person in it who was in pain."\n\n{don.He} does up {don.his} gloves. [left:three? Two other people|Three other people] own a piece of {singer}, and they'd like to know what {don.he} knows. If {don.he} tells them that there's still a voice, they'll divide up {singer}'s year between them, week by week. If {don.he} doesn't, {don.he}'s been robbed, and by somebody with chalk on {singer.his} sleeve. {don.He} would like to hear what you think.`,
      ],
      answers: {
        owe: { say: `"I'd owe you one. Me, and not {singer.him}."`, hint: `{don.He}'d hold you to it, one day, and it wouldn't be about music.`, does: [new Marks('owing', 'yes'), new Owes('you', 'v2_voice_silent', 26, 'don'), new Esteem('don', 'v2_voice_owes', 14), new Bond('singer', 'v2_voice_owes', 16), new Then('fifth', [16, 26])], ends: `{don} thought it over while {don.he} put a glove on. "That's worth more than half," {don.he} said. {don.He} went back in and told the table, with real tears, that {don.he}'d never seen anything so sad.` },
        price: { say: `"What was half worth to you?"`, cost: 'half', hint: `Then you're square, and {don.he} has heard nothing.`, does: [new Slight('don', 'v2_voice_price', 5), new Then('fifth', [16, 26])], ends: `{don} named it at once, so {don.he}'d been thinking about it through the cake. {don.He} counted it by the coats. "I'm getting deaf," {don.he} told you. "Ask my family."` },
        come: { say: `"Come and hear the rest of it."`, hint: `No table and no lamp. {don.He}'d be hearing what {don.he} was giving up. It goes by your presence.`, goes: [
          { odds: by('presence', 0.25), does: [new Bond('don', 'v2_voice_rest', 18), new Bond('singer', 'v2_voice_rest', 12), new Marks('friend', 'yes'), new Then('fifth', [16, 26])], ends: `You took {don.him} to a room over a laundry, with one chair in it. {singer} sang for an hour and ten minutes, all of it for {don.him}, in {singer.his} socks. {don} sat with {don.his} coat on. At the end {don.he} shook {singer}'s hand, with the left one, to undo the other. "That's my half," {don.he} said. "I've had it."` },
          { does: [new Marks('voice', 'sold'), new Slight('singer', 'v2_voice_caught', 14), new Slight('don', 'v2_voice_robbed', 12), new Talk(1, -4)], ends: `{don} came, and sat through all of it, and couldn't do it. "It's too good to give away," {don.he} said. {don.He} was very sorry. By the Monday there were four calendars. They've put in a new clause, about chalk.` } ] },
        deaf: { say: `"You heard a tap running."`, hint: `You'd be telling {don.him} what {don.he}'d heard. People have been buried for less. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.05, 0.75), does: [new Dread('don', 'v2_voice_deaf', 18), new Name('menace', 5), new Then('fifth', [16, 26])], ends: `{don} looked at you, and at the coats, and at how far it was to the ballroom. "I believe I did," {don.he} said. {don.He} hasn't sat with {don.his} back to you since.` },
          { does: [new Wound('don', 'v2_voice_deaf', 16), new Marks('voice', 'sold'), new Slight('singer', 'v2_voice_caught', 14)], ends: `{don} let you finish. Then {don.he} walked back into the ballroom, tapped a glass, and told everybody that there'd been a miracle. They cheered. {singer} had to stand up and bow. Three people had their calendars out before {singer.he}'d sat down.` } ] },
      },
    },

    // -------------------------------------------------------------- the only question
    fifth: {
      stamp: 'YOUR KITCHEN TABLE', art: 'paper', with: ['singer'], broken: 'gone', meets: [...FATHERS], mood: 'warm', size: 0.7,
      title: [['have:all', 'Two whole singers'], [paper, 'There\'s one left'], 'Somebody ought to have it'],
      words: [
        ['have:all', `They're all on your kitchen table: {lender}'s with its copy, {cards}'s menu, and the one about the teeth. {don} gave you {don.his} hand. [gave:paper? You've put your own with them.|] You're the only person who's ever owned the whole of a singer twice.\n\n{singer} has come to see them. {singer.He} has the scarf on, because it's cold. {singer.He} asks if this is the lot, and then says that it's going to rain. If you kept them it'd be {cut}, four times a year, for as long as there's breath in it, and nobody to share it with. {singer} hasn't asked you what you're going to do. {singer.He} says again that it's going to rain.`],
        [paper, `They've let go. [left:three? {lender} did it on the Thursday.|{lender}'s has come by post, typed, with the copy, and a bill for the stamp.] {cards}'s menu came with a drawing on it. {teeth} would like it understood that the teeth are a loan. {don} [friend:yes? has shaken hands with the left.|came to shake hands on it, with the left hand, to undo the other one.]\n\nThat leaves the one in the drawer with your mousetraps. {singer} has come to say thank you, in a whisper, and has said twice that it's going to rain. {singer.He} hasn't mentioned any drawer. From the first night back, a {piece} of that voice would be {cut} four times a year, for as long as there's breath in it.`],
        `They've let go. [left:three? {lender} did it on the Thursday.|{lender}'s has come by post, typed, with the copy, and a bill for the stamp.] {cards}'s menu came with a drawing on it. {teeth} would like it understood that the teeth are a loan. {don} [friend:yes? has shaken hands with the left.|came to shake hands on it, with the left hand, to undo the other one.]\n\n{singer} has come to say thank you, in a whisper, and has put a paper on your table. {singer.He} has written it {singer.self}. It's a fifth. "It feels funny, having all of it," {singer.he} says. "I'd like somebody else to have a bit." It would be {cut} four times a year, for as long as there's breath in it. {singer.He}'s holding out the pen.`,
      ],
      answers: {
        burn: { say: `Light the stove with it.`, hint: `You'd never see a penny, and {singer.he}'d owe nobody, you included. [have:all? You'd be out what you paid, as well.|]`, does: [...burnt], ends: `{singer} watched it go all the way down. "What do I owe you?" {singer.he} asked, out loud, and it was the first thing that {singer.he}'d said in that voice for a long time. It made the cups ring. "Nothing," you said. {singer.He} thought about that, and did up {singer.his} coat. {singer.He} has a lot of places to be, now that they're all {singer.his} own. Your kitchen wasn't on the list.` },
        tailor: { say: `Put it in the name of {tailor}, the tailor.`, if: 'tailor', hint: `{tailor.He} never could get people to pay. {singer} would still belong to somebody, and you'd have had no part of it.`, does: [new Marks('voice', 'shared'), new Marks('owed', 'yes'), new Bond('tailor', 'v2_voice_tailor', 26), new Bond('singer', 'v2_voice_tailor', 18), new Esteem('singer', 'v2_voice_tailor', 14), new Name('generosity', 8), (s) => { const p = s.p('tailor'); if (isAlive(p)) p.wealth += era(s.w, 6000); }, new Then('back', [16, 30])], ends: `{tailor} thought that it was a bill, and wouldn't open it. Then {tailor.he} had to be given a chair. {tailor.He} goes to every first night now, sits at the end, and looks at nothing but the shoulders. {tailor.He} still says that the cloth cost {cloth}.` },
        keep: { say: [['have:all', `Put them all back in the drawer.`], [paper, `Say that you think so too, about the rain.`], `Take the pen.`], hint: `It's {cut}, four times a year, and it's all quite legal. {singer.He}'d never say a word about it.`, does: [...kept], ends: `{singer} nodded for a while. {singer.He} did up the scarf. {singer.He} washed {singer.his} cup, and dried it, and didn't seem to know where it went. {singer.He} stood holding it until you took it from {singer.him}.` },
        sell: { say: [['have:all', `"Buy it back from me. Then we're square."`], [paper, `"Buy it back from me. Then we're square."`], `"I'll take it. Now buy it back. Then we're square."`], hint: `One sum, today. [have:all? It'd be a good deal more than you paid.|It's a fair price, and you'd have named it.]`, does: [new Marks('voice', 'sold_back'), (s) => { const p = s.p('singer'), n = s.n('cut') * 7; pay(s.w, n, 'A voice, sold back to it'); if (isAlive(p)) p.wealth = Math.max(0, p.wealth - n); }, new Esteem('singer', 'v2_voice_square', 6), new Name('cunning', 2)], ends: `{singer} paid it that same week, in one cheque, and got a receipt. {singer.He} says good morning to you in the street, very nicely, and so do {singer.his} musicians. You've got nothing against each other at all.` },
      },
    },
    back: {
      stamp: 'THE FIRST NIGHT', art: 'stage', with: ['singer', 'don'], broken: 'empty', meets: ['don'], mood: 'warm', size: 0.7, opens: [richer(20000)],
      title: 'The third row',
      words: `It isn't in the papers. It's a Tuesday, at the back of {bar}, between the telephone and the crates, and there are three rows of chairs from an undertaker's. {singer.name} has {wears}.\n\n[low:yes? It has come back lower than it went. There's a crack across it now, like the one in a good cup, and nobody can look at anybody else.|It has come back exactly as it was.] It's the one from the first night, that {singer.he} sang for soup.\n\nIn the middle of the third row there's {don.name}, who once shook hands on half of it, with {don.his} hat on {don.his} knee. [knew:all? {don.He} has been talking to {lender}. It turns out that they were both the first.|][knew:yes? {don.He} let go of half of that, and has come to see how it's getting on without {don.him}.|][knew:no? {don.He} gave back half of a voice that was gone. {don.He} has been working it out.|] Now {don.he} has seen you, and has moved {don.his} hat off the next chair.`,
      answers: {
        sit: { say: `Sit down there. "It was my idea."`, hint: `{don.He}'d have it against you, then, and not against {singer}.`, does: [new Slight('don', 'v2_voice_robbed', 9), new Esteem('don', 'v2_voice_owned', 16), new Bond('singer', 'v2_voice_owned', 12), new Name('honour', 5), new Then('call', [3650, 4500])], ends: `{don} went on listening until the end. "Half of that was mine," {don.he} said. You asked {don.him} which half. {don.He} thought about it, with {don.his} head on one side, all the way through the next one. When you left, {don.he} was still trying to decide.` },
        soup: { say: `Have a bowl of soup sent over to {don.him}.`, hint: `It's what it cost, the first time. It goes by how {don.he}'d take it, and by your presence.`, goes: [
          { odds: (s) => by('presence', s.x.friend === 'yes' ? 0.6 : 0.3)(s), does: [new Bond('don', 'v2_voice_soup', 14), new Name('cunning', 3), new Talk(3, 2), new Then('call', [3650, 4500])], ends: `{don} looked into it, and looked at the stage, and laughed until the undertaker's chair gave way. {don.He} ate it standing up. {don.He} comes on Tuesdays now, and won't take any money off the bill, and tells people that {don.he} once had half of the soup.` },
          { does: [new Slight('don', 'v2_voice_robbed', 14), new Then('call', [3650, 4500])], ends: `{don} let it go cold on {don.his} knee. When it was over {don.he} put a coin under the bowl, for the waiter, and went out past you. "I'm not hungry," {don.he} said. "I'm only counting."` } ] },
        listen: { say: `Stay by the crates, and listen.`, hint: `It's a short song. Whatever {don.he}'s going to do, {don.he}'ll do it afterwards.`, does: [new Esteem('singer', 'v2_voice_free', 6), new Slight('don', 'v2_voice_robbed', 6), new Then('call', [3650, 4500])], ends: `At the end nobody clapped, for about as long as it takes to put down a spoon. {don} put on {don.his} hat and went up to {singer}, and said something in {singer.his} ear, and {singer} laughed out loud. Nobody had ever known {don} to do that to anybody. Neither of them has told you what it was.` },
      },
    },
    empty: {
      stamp: 'THE FIRST NIGHT', art: 'stage', with: ['singer'], broken: 'gone', mood: 'warm', size: 0.5, opens: [richer(20000)],
      title: 'Three rows of chairs',
      words: `It isn't in the papers. It's a Tuesday, at the back of {bar}, between the telephone and the crates, and there are three rows of chairs from an undertaker's. {singer.name}, who used to sing for soup here, sings the one from the first night, that {singer.he} used to sing for soup. [low:yes? It has come back lower than it went, with a crack across it like the one in a good cup.|It has come back exactly as it was.]`,
      answers: { ok: { say: `Have some soup sent up.`, does: [new Then('call', [3650, 4500])], ends: `{singer} ate it between the second one and the third, sitting on a crate. "It used to be better," {singer.he} told everybody. "I used to be hungry."` } },
    },

    // -------------------------------------------------------------- many years later
    call: {
      stamp: 'TWO IN THE MORNING', art: 'telephone', with: ['singer'], broken: 'gone', meets: ['inside'], mood: 'warm', size: 0.8, opens: [richer(60000)],
      title: 'Did I wake you?',
      words: [
        [said('kitchen'), `It's {singer.name}, and you can hear a dance band, and somebody chewing. {singer.He}'s in the pantry of a very large house upstate. It's the governor's. His daughter has been married, and {singer} has sung at it, and the governor has cried all down {singer.his} sleeve.\n\n"He's had four brandies, and he says that I'm to ask him for something," {singer.he} says. "Anything. He's standing there with the pen out. I've been through it all, and I've got one of everything. So I thought, who do I know that never asked me?"\n\nIt's cold chicken, {singer.he} says. It isn't as good as yours.`],
        `It's {singer.name}, and you can hear a dance band, and somebody chewing. {singer.He}'s in the pantry of a very large house upstate. It's the governor's. His daughter has been married, and {singer} has sung at it, and the governor has cried all down {singer.his} sleeve.\n\n"He's had four brandies, and he says that I'm to ask him for something," {singer.he} says. "Anything. He's standing there with the pen out. I've been through it all, and I've got one of everything. So I thought, who do I know that never asked me?"\n\nIt's cold chicken, {singer.he} says. It's the governor's, and {singer.he} doesn't think much of it.`,
      ],
      answers: {
        man: { say: `"{inside.name}'s in prison. Have you got something to write on?"`, if: 'inside', hint: `{inside.He}'s got years still to do. It'd take one line.`, does: [new Marks('wish', 'man'), new Deed('open', 6), new Owes('inside', 'v2_voice_door', 34), new Bond('inside', 'v2_voice_door', 16), new Then('parcel', [8, 13])], ends: `"I'll put it on my cuff," said {singer}. You spelt it out, twice. There was some talking a long way off, and then a man's voice, very close, asked you how you spelt it.` },
        file: { say: `"There's a file downtown, and we're in it."`, if: (s) => !!caseOf(s), hint: `Files get lost. Whoever had been keeping it would wonder who asked.`, does: [new Marks('wish', 'file'), new Deed('file', 6), new Heat(-20), new Noise('jobs', -10), new Then('parcel', [14, 26])], ends: `"Is it a big one?" said {singer}. You could hear it being passed on. "He says, has it got a number?" It had, and you'd known it by heart for months.` },
        roof: { say: `"The school in {you.hood} has got a bucket in every room."`, hint: `You'd be giving it away. Four hundred children would be dry, and they wouldn't know why.`, does: [new Marks('wish', 'roof'), new Block(14), new Name('generosity', 8), new Written('The state has paid for a new roof on the school in {you.hood}. Nobody there had asked it to.', () => [], { weight: 2, public: true }), new Then('parcel', [14, 26])], ends: `"A roof," said {singer}, to somebody. "No. A roof." The lorries came inside a month. The school wrote to thank whoever it was, and the letter went round seven offices, and came back.` },
        none: { say: `"Nothing. Go back in, you'll miss the cake."`, hint: `It's the best offer that you'll ever have at two in the morning.`, does: [new Marks('wish', 'none'), new Bond('singer', 'v2_voice_nothing', 16), new Marker('singer', 'life', 'a call at two in the morning, and an offer that wasn\'t used'), new Name('honour', 6), new Then('parcel', [14, 26])], ends: `"That's what I said you'd say," said {singer}. "I'll tell him that I'm keeping it for you." You stayed on the line for a while, the two of you, listening to somebody else's band. Then the money ran out.` },
      },
    },
    parcel: {
      stamp: 'BY HAND', art: 'door', meets: ['inside'], mood: 'warm', size: 0.7,
      title: [[(s) => home(s), '{inside} has never sung in {inside.his} life'], 'A flat box, with string'],
      words: [
        [(s) => home(s), `It's seven in the morning, and {inside.name} is on your step, years early. They woke {inside.him} up, and gave {inside.him} back {inside.his} watch. A governor had signed something. Nobody could say what he'd been thinking of.\n\nThere was a boy at the gate from a tailor's, with a flat box. It's a blue suit, and it fits. It's got {twoI}, and {inside} has {otherI} over one arm, and a card in {inside.his} hand, and is rather hurt about the card. "One to sing in," {inside.he} reads out, "and one to go home in." {inside.He} looks at you. "I never sang," {inside.he} says. "Ask anybody. Nine times they asked me, and I never sang a note."`],
        `It's a flat box, with string round it, and a boy has walked across the city with it, because he'd been told not to let it bend. There's a blue suit inside. Nobody has measured you for years, and it fits. [tailor? {tailor.name}, who cut the first one, will have done this one by eye.|] It's got {twoY}. [wish:file? (The file has been lost. They've had the floor up.)|]\n\nYou look in the lining, because there's always a name there, and it's whoever paid. It says {singer.name}.\n\nThere's a card in the pocket. "One to go home in," it says. It doesn't say anything about the other.`,
      ],
      answers: {
        sing: { say: `Ring {singer} up, and sing.`, if: 'singer', hint: `You still can't. It's long distance.`, does: [new Bond('singer', 'v2_voice_rang', 14), (s) => keeps(s)], ends: `You did the one from the back of {bar}, all of it, and the high part twice. There was only the wire humming for a while. "You're flat," said {singer}.` },
        eggs: { say: `"Come in. Have you had breakfast?"`, if: (s) => home(s), hint: `{inside.He} hasn't sat at a table with a cloth on it for a long time.`, does: [new Bond('inside', 'v2_voice_eggs', 14), (s) => keeps(s)], ends: `{inside} had six eggs. {inside.He} hung {otherI} on the back of the kitchen door, where {inside.he} could see it, and halfway through the fourth egg {inside.he} started humming. "What's that?" you said. "It's what they had on the radio in there," said {inside}. "Every night. It's some {singer.boy} who used to sing for soup, they say."` },
        walk: { say: `Put it on, and go the long way round.`, if: (s) => !home(s), hint: `Past everybody.`, does: [new Talk(2, 1), new Name('generosity', 1), (s) => keeps(s)], ends: `You went by the church, and the bridge, and {bar}. Eight people asked you who'd died. You told them that nobody had, and turned back the jacket and let them read the lining.` },
        hang: { say: `Give {inside.him} somewhere to hang it up.`, if: (s) => home(s), hint: `There are people who'd like to know who {inside.he} thanked for this.`, does: [new Learns('inside', 'discretion', 1), new Noise('jobs', -4), (s) => keeps(s)], ends: `{inside} asked if there was anybody that {inside.he} ought to be thanking. "You're wearing it," you said. {inside.He} looked inside the jacket. {inside.He} read the name in the lining, and then did up all three of the buttons, and hasn't told anybody yet.` },
      },
    },
    birthday: {
      stamp: 'YOUR BIRTHDAY', art: 'stage', with: ['singer'], broken: 'gone', mood: 'dark', size: 0.7, opens: [richer(30000)],
      title: 'It\'s in the agreement',
      words: `They've taken a room for your birthday, and the voice has come. It couldn't say no. You've had {cut} from it four times a year, all this time, and never had to ask.\n\n{singer.name} sings for forty minutes, and every note is where it ought to be. {singer.He} looks at the clock, and at the band, and at the door to the kitchen. You're in the middle of the first row. When it's over {singer.he} comes down to your table with {singer.his} coat on.\n\n"Was there anything else?" {singer.he} asks. {singer.He} has got it written down that there might be.`,
      answers: {
        back: { say: `Take out the paper, and give it to {singer.him}.`, hint: `You've had years of it. It'd be a strange sort of present, and it's late.`, does: [new Marks('voice', 'free'), new Bond('singer', 'v2_voice_late', 14), new Name('honour', 6), new Esteem('singer', 'v2_voice_late', 8)], ends: `{singer} read it through, both sides, and folded it up small. "Thank you," {singer.he} said, very civilly, and shook your hand, and went to find a taxi. You could hear {singer.him} all the way down the stairs. {singer.He} was humming. You'd forgotten that {singer.he} did that.` },
        soup: { say: `Ask for the one that {singer.he} used to sing for soup.`, hint: `It's your birthday, and {singer.he}'d have to.`, does: [new Slight('singer', 'v2_voice_soup_again', 12), new Earns('cut', 2, 'A voice, for your birthday')], ends: `{singer} took {singer.his} coat off again, and sang it. It was perfect. {singer.He} was gone by the time that the lights came up. Then a waiter came and put a bowl of soup down in front of you. You hadn't ordered it.` },
        no: { say: `"No. Thank you for coming."`, hint: `You'd both go home, and there'd be an envelope at the end of the month.`, does: [new Earns('cut', 8, 'Two years of a voice, in advance')], ends: `"Then I've done it," said {singer}, and crossed something off. The next envelope was a fat one. It was two years of it, all at once. {singer.He}'d asked at the bank, and they'd told {singer.him} that it would save having to see you.` },
      },
    },
    gone: {
      stamp: 'THE VOICE', art: 'church', mood: 'dark', size: 0.5,
      title: [[(s) => !isAlive(s.p('singer')), 'Whose stone it is'], 'An empty stool'],
      words: [
        [(s) => !isAlive(s.p('singer')), `{singer.name} is dead, and it's been on the radio between the songs. There's to be a stone. The mason has rung you, because he's in difficulties. Four people have been in, and each of them has paid for half of it.`],
        `Nobody has seen {singer.name}, who used to sing for soup, for weeks. There's been a telegram from somewhere, and a policeman, and three different stories in the Clarion. At the back of {bar} they've put a stool between the telephone and the crates, and nobody will sit on it.`,
      ],
      answers: { ok: { say: `Go to {bar}, and order the soup.`, does: [new Name('honour', 2)], ends: `It was very bad soup. You'd never had it before. You finished it, and so did everybody else who'd come in for the same thing.` } },
    },
  },
  memories: {
    v2_voice_suit: '{who} paid for a suit for {you} in {yr}, with two of everything below the waist.',
    v2_voice_no: '{you} sang for {your} soup in {yr}, and {who} told {you} to get a job.',
    v2_voice_came: 'In {yr} {you} had been sold four times over, and {who} asked what time to come.',
    v2_voice_half: '{you} went to {who} for help in {yr}, and {who} wanted half.',
    v2_voice_know: '{you} told {who} the truth over a cold chicken in {yr}, and {who} would sooner not have known.',
    v2_voice_toast: 'Two hundred people drank to {you} in {yr}, because {who} had told them to.',
    v2_voice_tore: '{who} owned a fifth of {you}, and tore it up in a cloakroom in {yr}.',
    v2_voice_first: 'In {yr} {who} wanted to be the first, and {you} hadn\'t forgotten it.',
    v2_voice_weeks: '{who} divided up a whole year in an afternoon in {yr}, and everybody shook hands.',
    v2_voice_add: '{you} added something up in {yr}, out loud, and {who} was already standing by the door.',
    v2_voice_go: '{who} stood up in a room with four pens in it in {yr}, and said that they might all let go.',
    v2_voice_fool: '{who} said something in {yr} that made {you} laugh until it hurt, and it hadn\'t been a joke.',
    v2_voice_lift: '{who} drove {you} home in {yr}, and went round the park twice.',
    v2_voice_truth: '{who} told {you} the truth in {yr}, and got a certificate for it.',
    v2_voice_lamp: '{who} bought {you} a lamp in {yr}. {you} never put it up.',
    v2_voice_sang: '{who} got up at a wedding in {yr} and sang, and {you} heard all of it.',
    v2_voice_slate: '{you} asked for a song at {your} wedding in {yr}, and got a slate.',
    v2_voice_taps: '{who} stood against a kitchen door at a wedding in {yr}, with all the taps on.',
    v2_voice_silent: '{who} heard somebody singing in {yr}, and for {you} it was only a tap.',
    v2_voice_owes: '{who} took on a debt for the sake of a voice in {yr}.',
    v2_voice_price: '{who} paid {you} in {yr} to be hard of hearing.',
    v2_voice_rest: '{who} brought {you} and one chair and a voice together in {yr}, over a laundry.',
    v2_voice_caught: 'There were three months in {yr} when {you} didn\'t make a sound, and then {who} let it be heard.',
    v2_voice_robbed: '{who} had half of a voice off {you} in {yr}, and it hadn\'t been lost at all.',
    v2_voice_deaf: '{who} told {you} in {yr} what {you} had heard.',
    v2_voice_free: 'In {yr} {who} could have had a piece of {you} for life, and lit the stove with it.',
    v2_voice_kin: '{who} let somebody of {yours} go in {yr}, and never saw a penny of it.',
    v2_voice_kept: '{who} kept a piece of {you} from {yr} on, and it was all quite legal.',
    v2_voice_tailor: 'In {yr} {who} was offered a piece of a voice, and had it put in a tailor\'s name.',
    v2_voice_square: '{who} sold {you} back to {you} in {yr}, and gave {you} a receipt.',
    v2_voice_owned: '{who} sat down in the third row in {yr}, and said whose idea it had been.',
    v2_voice_soup: '{who} sent {you} a bowl of soup in {yr}, for half of a voice, and {you} thought it was fair.',
    v2_voice_door: '{who} told somebody how to spell {your} name in {yr}, and a door opened.',
    v2_voice_nothing: '{you} rang {who} at two in the morning in {yr} to ask what {who} wanted, and it was nothing.',
    v2_voice_rang: '{who} sang to {you} down the telephone in {yr}, long distance, and flat.',
    v2_voice_eggs: '{who} gave {you} six eggs in {yr}, on the morning that {you} came home.',
    v2_voice_late: '{who} gave {you} something back on a birthday in {yr}. It was late, and {you} hummed all the way home.',
    v2_voice_soup_again: '{who} had {you} sing for {your} soup again in {yr}, and {you} sent the soup.',
  },
  after: (s) => {
    if (s.x.wish === 'man' && s.holds(said('parcel'))) return 'Somebody rang {you} at two in the morning once and asked what {you} wanted, and a man came home from prison in a new suit.';
    if (s.x.voice === 'free') return s.holds(said('birthday')) ? '{you} owned a piece of the best voice in the country for ten years, and gave it back on a birthday.' : 'For three months the best voice in the country didn\'t make a sound, and {you} knew why, and never had a penny from it.';
    if (s.x.owed === 'yes') return '{you} once had a piece of the best voice in the country put in the name of a tailor.';
    if (s.x.voice === 'mine') return '{you} owned a piece of the best voice in the country. It sang at the birthday, and it was perfect.';
    if (s.holds(said('year:lift'))) return '{you} drove the best voice in the country twice round the park once, so that it could sleep.';
    return s.holds(said('supper')) ? 'Five people stood up at a supper once to be thanked for the same singer, and {you} was one of them.' : undefined;
  },
});
