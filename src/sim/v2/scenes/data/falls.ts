// The house at Alder Falls. You knew: whom did you tell? Sixty people are asked to a house upstate to eat steak and to make somebody the first
// among them, and the police come. Nobody talked. The host had bought every steak in the village, the sergeant's wife went in for four chops and
// there weren't any, and he wondered who'd had them. It was even in the paper, the Alder Falls one, ten days before, between a cat and a parade.
// Sixty people would sooner kill somebody than believe that, and whom they kill is up to him.
//
// The base game has a summit at Alder Falls of its own (eras.ts): it runs on the first of November 1957 and prints the names. So the lunch is on
// the last day of October, and this story says who was there (`guests`): the base game's paper reports it the next morning.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Learns, Marker, Name, OutfitHeat, Owes, Pay, Result, Slight, Standing, Wound, Written } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { dayOf } from '../../../calendar';
import { atOdds, Close, outranks, RING } from '../../../directors/close';
import { Later, PersonPart, SumPart } from '../../../directors/parts';
import { ensureEras } from '../../../eras';
import { addHeat, addOutfitHeat, openCase } from '../../../law';
import { makeThing } from '../../../things';
import { feel, isAlive } from '../../../world';
import { era, me } from '../../kit';
import { couple, GUESTS, WOODS } from '../../vigils/data/woods';
import { Opens } from '../../vigils/kit';
import { by, Only, sum } from '../cast';
import { Deed, Marks, runOf, Says, Story, Then } from '../kit';
import { Dies } from '../results';

/** The next chapter on a day that's in the diary, or tomorrow if that has gone by. (`On` waits for twenty days at least, and the days here are close together.) */
class Diary extends Result {
  constructor(readonly chapter: string, readonly year: number, readonly month: number, readonly date: number) { super(); }
  run(s: Stage) { const r = runOf(s.w, s.x.run); if (r) { r.next = this.chapter; r.day = Math.max(s.w.day + 1, dayOf(this.year, this.month, this.date)); } }
}
const is = (key: string, ...as: string[]) => (s: Stage) => as.includes(String(s.x[key]));
/** Who the base game will say was there. The player is never on its list: he has this story to tell him so. */
const guests = (all: boolean) => (s: Stage) => {
  const { w, rng } = s, st = ensureEras(w), you = me(w), bosses = Object.values(w.outfits).filter((o) => o.dissolved === undefined && !o.small && o.id !== you.outfitId).map((o) => o.boss).filter((id): id is number => id !== undefined && isAlive(w.people[id]));
  st.summit = all ? [...new Set([s.n('host'), ...bosses.filter((id) => ![s.n('first'), s.n('old'), s.n('tree')].includes(id) && rng.chance(0.6))])].filter((id) => id !== you.id) : [];
};
/** What the ones who were caught there have to live with from then on. Once. */
const known = (s: Stage) => {
  if (s.x.booked === 'yes') return; s.x.booked = 'yes'; const r = runOf(s.w, s.x.run); if (r) r.cast.booked = 'yes';
  for (const k of ['old', 'first', 'tree']) if (s.x[`${k}At`] === 'caught') { const p = s.p(k); if (p && isAlive(p)) { addHeat(p, 26); const o = p.outfitId === null ? undefined : s.w.outfits[p.outfitId]; if (o) addOutfitHeat(o, 10); } }
  if (s.x.list === 'yes') { const o = s.you.outfitId === null ? undefined : s.w.outfits[s.you.outfitId]; if (o) { addOutfitHeat(o, 8); openCase(s.c, 'federal', o, 'the names from Alder Falls'); } }
};
/** How the others got on, when he stayed at home: whoever was told is at home as well. */
const without = (s: Stage) => {
  const r = runOf(s.w, s.x.run), put = (k: string, as: string) => { if (r) r.cast[k] = as; s.x[k] = as; };
  if (s.x.oldAt === undefined) put('oldAt', s.x.told === 'all' ? 'home' : s.x.to === 'old' ? 'caught' : s.rng.chance(0.4) ? 'dead' : 'caught');
  if (s.x.firstAt === undefined) put('firstAt', s.x.told === 'all' ? 'home' : 'caught');
  if (s.x.treeAt === undefined) put('treeAt', s.x.told === 'all' ? 'home' : 'up'); put('list', 'no');
  if (s.x.oldAt === 'dead') new Dies('old', 'a bad heart', undefined, { place: 'in the woods at Alder Falls' }).run(s);
};
const knew = is('ears', 'paper', 'cons', 'office', 'head', 'lunch'), cutting = is('paper', 'yes'), over = [new Then('chops', [60, 95])] as const;
/** From the telephone box: up there with boots on, or to bed. */
const next = (s: Stage) => { guests(true)(s); if (s.x.told === 'boots') new Diary('day', 1957, 9, 31).run(s); else new Diary('papers', 1957, 10, 2).run(s); };
const NOTES = `"LOCAL NOTES. {host.name}, of the stone house, is expecting company on Thursday the 31st, and has taken every steak that the butcher has, two hundred of them, and the chops. Regular customers are asked to be patient until the 4th. Mrs. {wife.last} has lost a grey cat. The children's parade forms up at the school at half past four, masks to be made at home."`;

export const FALLS = new Story('v2_falls', {
  name: 'The house at Alder Falls', about: 'Sixty people in good shoes, a house in the country, and a butcher who can count steaks.',
  years: [1956, 1957], rests: 60, weight: 4, first: 'photos', needs: ['in the life', 'an outfit'],
  cast: {
    ...GUESTS,
    dry: new Close([RING.men, RING.friends, RING.siblings, RING.cousins, RING.mates], { life: true, age: [18, 80], never: [outranks, atOdds, (p, _c, so) => ['first', 'host', 'old', 'tree'].some((k) => Number(so[k]) === p.id)] }),
    // there has to be time for him to have seen the photographs
    soon: new Only(({ w }) => w.day <= dayOf(1957, 8, 8)),
  },
  later: {
    heir: new Close([RING.children, RING.siblings, RING.nephews, RING.men, RING.mates], { to: 'host', optional: true, life: true, age: [18, 85], never: [(p, _c, so) => ['first', 'old', 'dry'].some((k) => Number(so[k]) === p.id)] }),
    paint: sum(90),
    cons: new PersonPart({ optional: true, life: true, age: [25, 90], also: (p, { w }, so) => p.outfitId === me(w).outfitId && p.rank === 'consigliere' && p.skills.acumen >= 13 && p.id !== Number(so.old) && p.id !== Number(so.dry) }),
    office: new PersonPart({ optional: true, life: false, age: [22, 72], roles: ['clerk', 'official', 'patrolman', 'sergeant', 'detective'], also: (p, { w }) => feel(w, p.id, me(w).id).affection > 10 }),
    sergeant: new Later(), wife: new Later(), other: new Later(), shoes: new SumPart(({ w }) => era(w, 700)),
  },
  doors: {
    // whether he has heard is settled when he's asked: who told him, or what he said, or his own head
    ears: (s) => (knew(s) ? 'steaks' : 'plate'),
    // the base game has raided it already, if he was away for the day itself
    day: (s) => (s.w.eras?.key === 'exposure' ? 'papers' : 'plate'),
    after: (s) => (s.x.list === 'yes' ? 'jury' : 'shoes'),
    sit: (s) => (isAlive(s.p('dry')) ? 'table' : 'chair'),
  },
  deeds: { noticed: (s) => new Says('noticed', () => ({ how: 'knew' })).run(s) },
  chapters: {
    photos: {
      stamp: 'IN THE BACK', art: 'table', mood: 'light', with: ['host'], brings: (c, x) => couple(c, x),
      title: `Eleven photographs`,
      words: `You've come to see {host.name} about something else, and it'll have to wait. {host.He} has had some photographs taken.\n\nIt's a stone house on a hill, at a place called Alder Falls, two hours upstate. There are eleven of them, and four are of the porch. That's the barn. That's the brook. That's the cow, which comes with it.\n\n"And that's the next house," says {host.first}. "He's a sergeant in the state police. You couldn't be safer."`,
      answers: {
        up: { say: `"I'd like to see it for myself."`, hint: `It'd cost you a Sunday. You'd know where the back door was.`, does: [new Marks('walked', 'yes'), new Esteem('host', 'v2_falls_sunday', 8), new Diary('asked', 1957, 8, 26)], ends: `You go up on the Sunday, and walk it in the wrong shoes: the barn, the wood, a back lane with a milk truck in it. Next door a woman's sitting on her step with a shotgun, watching some crows. "{wife.name}," she says. "Is there always going to be this much company?"` },
        who: { say: `"What are the neighbours like?"`, hint: `{host.He} has only got the one lot. {host.He}'d have looked into it.`, does: [new Marks('asked', 'yes'), new Learns('you', 'cunning', 1), new Diary('asked', 1957, 8, 26)], ends: `"Four thousand people and one butcher," says {host.first}. "If anybody gets a new hat it's in the paper. The sergeant's wife told me that my beef was overdone before I'd told anybody that I'd had any."` },
        porch: { say: `"That's a beautiful porch."`, hint: `It's what the photographs are for.`, does: [new Marks('porch', 'yes'), new Esteem('host', 'v2_falls_porch', 12), new Diary('asked', 1957, 8, 26)], ends: `You're shown all four of them again. After that the Alder Falls paper comes to your door every Monday, with {host.first}'s compliments. {host.He} has taken out a year of it for everybody who liked the porch.` },
      },
    },
    asked: {
      stamp: 'BY HAND', art: 'door', mood: 'plain', with: ['host', 'first', 'old'], meets: ['cons', 'office'], opens: [(s) => { const st = ensureEras(s.w); if (!st.done.includes('summit_invite')) st.done.push('summit_invite'); st.summit = []; }],
      title: `A Thursday in October`,
      words: `Somebody has walked it round to you, so as not to use the post. It's {host.name} again, and the stone house with the porch.\n\nThere's to be a lunch, on Thursday the 31st. There'll be sixty people, from as far off as the other coast. After the coffee somebody's going to be made the first of all of them, and it's going to be {first.name}, who's never had a good word for you or yours.\n\n{old.name} won't be driven by anybody but you.[dry? {dry.name} is to see to the cars.|]`,
      answers: {
        lunch: { say: `"What's for lunch?"`, hint: `It's a silly question. People answer those.`, does: [new Marks('ears', 'lunch'), new Marks('paper', 'yes'), new Diary('ears', 1957, 9, 21)], ends: `"Steak," he says. He's proud of it. "Two hundred of them. The butcher's got nothing left. The whole town's on fish until November." He goes off whistling. It's a week before you find that you're still thinking about it.` },
        yes: { say: `"Say that we'll be there."`, hint: `You'd be bringing {old.first}, and {old.his} hat.`, does: [new Marks('ears', (s) => (s.x.porch === 'yes' ? 'paper' : s.there('cons') ? 'cons' : s.there('office') ? 'office' : s.you.skills.acumen + s.you.skills.cunning >= 24 ? 'head' : 'no')), new Marks('paper', (s) => (knew(s) ? 'yes' : 'no')), (s) => { if (knew(s)) new Diary('ears', 1957, 9, 21).run(s); else { guests(true)(s); new Diary('day', 1957, 9, 31).run(s); } }], ends: `You look up trains, for something to do. {old.first} doesn't care for them. He's asked if there'll be somewhere to put his hat.` },
        no: { say: `"I've got a christening that day."`, hint: `You haven't. {host.first} might find that out, and so might {first.first}.`, does: [new Marks('ears', 'luck'), new Marks('told', 'luck'), new Slight('host', 'v2_falls_refused', 12), guests(true), new Diary('papers', 1957, 10, 2)], ends: `He says that it's a pity, and who's it for? You say the first name that comes to you. He writes it down. They'd like to send something.` },
      },
    },
    steaks: {
      stamp: 'LOCAL NOTES', art: 'paper', mood: 'tense', with: ['host', 'old'], opens: [(s) => { if (s.x.wife === undefined) Object.assign(s.x, couple(s.c, s.x)); }],
      title: [[is('ears', 'cons'), `Somebody who can count`], `Two hundred steaks`],
      words: [
        [(s) => s.x.ears === 'cons' && s.there('cons'), `${NOTES}\n\n{cons.name} has cut it out and put it on your table. {cons.He} reads everything, in case. "He's the only policeman for ten miles," {cons.he} says, "and he's next door, and he's been eating fish for a week. I'd want to know who had my chops."`],
        [(s) => s.x.ears === 'office' && s.there('office'), `${NOTES}\n\nIt has come from {office.name}, who works for the city and likes you, pinned to a letter that's been round four desks. A sergeant upstate would like to know who {host.name} is. "Nobody here wanted to be the one to tell him," {office.first} has written. "It isn't about you, is it?"`],
        [(s) => !(s.x.ears === 'cons' && s.there('cons')) && !(s.x.ears === 'office' && s.there('office')), `${NOTES}\n\nThat's the Alder Falls paper, and most people would use it to light the stove. You read it again. There's one policeman in that town. He's next door, and he's married, and she shops there.`],
      ],
      answers: {
        cold: { say: `Have a cold on the 31st, and say nothing.`, hint: `You'd be in bed. {old.first} would be up there, with somebody else driving.`, does: [new Marks('told', 'none'), guests(true), new Diary('papers', 1957, 10, 2)], ends: `You practise it on the telephone. It's a good cold. By the Wednesday you've got a handkerchief in every room, and people are being kind to you.` },
        host: { say: `Tell {host.first}.`, hint: `It's {host.his} house. {host.He}'d have to be told that {host.he}'d invited the police.`, does: [new Marks('told', 'host'), new Slight('host', 'v2_falls_told', 16), guests(true), new Diary('papers', 1957, 10, 2)], ends: `"He gets a ham from me at Christmas," says {host.first}. {host.He} has gone very quiet. "In my house," {host.he} says. "You think that people aren't safe in my house." {host.He} doesn't ask you again if you're coming. You've got a cold, as it happens.` },
        all: { say: `Tell everybody that you can reach.`, hint: `There'd be no king made. {first.first} would want to know how you knew.`, does: [new Marks('told', 'all'), guests(false), new Deed('noticed', 30), new Slight('first', 'v2_falls_spoiled', 20), new Name('honour', 6), new Diary('papers', 1957, 10, 2)], ends: `It takes you two nights and a great many nickels. You don't say why. Some of them thank you, and all of them ask. By Sunday there isn't a car in New Harrow that's going north.` },
        one: { say: `Sit on it, and tell one person.`, hint: `You'd have to choose, and then it'd be theirs to tell.`, does: [new Marks('told', 'one'), guests(true), new Diary('whom', 1957, 9, 30)], ends: `You put it in your inside pocket. It's half a column, and it weighs about as much as a stamp. You keep finding your hand in there. Who gets it can wait until the night before.` },
        boots: { say: `Say nothing, and buy a pair of boots.`, hint: `You'd go. You'd know where the back door was, and there'd be a car in the lane.`, does: [new Marks('told', 'boots'), new Marks('boots', 'yes'), new Marks('car', 'yes'), new Diary('whom', 1957, 9, 30)], ends: `They're good boots, with nails in. You walk up and down in them at home with the curtains drawn. On the Sunday you take a car up, and leave it in a back lane under a hawthorn, and come home by train.` },
      },
    },
    whom: {
      stamp: 'ONE NICKEL', art: 'telephone', mood: 'tense', with: ['old', 'first', 'dry'], broken: 'plate',
      title: `The night before`,
      words: [[is('told', 'boots'), `It's raining, and you're in a telephone box with one nickel. Your boots are by the door at home. Tomorrow at one there'll be sixty people round that table who don't know, and you'll be passing them the salt.\n\nYou could tell one of them. There's nobody waiting for the box.`], [(s) => s.x.told !== 'boots', `It's raining, and you're in a telephone box with one nickel. The lunch is tomorrow. You're not going. You've already started to cough.\n\nYou could tell one of them. There's nobody waiting for the box.`]],
      answers: {
        old: { say: `Ring {old.first}.`, hint: `He'd go anyway, he's said that he would. He might tell somebody not to.`, does: [new Marks('to', 'old'), new Bond('old', 'v2_falls_nickel', 14), next], ends: `He's quiet for so long that you look at the receiver. "I've been asked," he says, "and I've said yes." Then he says, "I'll keep {dry.name} at home. {dry.He}'s got years to go." He thanks you for ringing. He always does.` },
        dry: { say: `Ring {dry.first}.`, hint: `{dry.He}'d been going to see to the cars. {dry.He}'d do what you said, and not ask.`, does: [new Marks('to', 'dry'), new Bond('dry', 'v2_falls_nickel', 18), next], ends: `"Stay at home tomorrow," you say. "Have a cold." There's the noise of a match. "I can feel one coming," says {dry.first}. {dry.He} doesn't ask you anything else, then or afterwards.` },
        first: { say: `Ring {first.first}.`, hint: `{first.He}'d owe you. {first.He}'d also be the one person who knew that you knew.`, does: [new Marks('to', 'first'), new Owes('first', 'v2_falls_nickel', 22), next], ends: `"Why are you telling me?" says {first.first}. It's a fair question. You can hear {first.him} thinking of four answers, and not liking any. "I'll still have to go," {first.he} says. "It's my lunch."` },
        none: { say: `Put the nickel back in your pocket.`, hint: `Then it's only you that knew.`, does: [new Marks('to', 'none'), next], ends: `You stand in there until it stops raining. The nickel's still warm when you get home. You buy a paper with it in the morning.` },
      },
    },
    plate: {
      stamp: 'THURSDAY THE 31ST', art: 'table', mood: 'plain', with: ['host', 'first', 'old'], broken: 'papers', opens: [(s) => { if (!s.w.eras?.summit?.length) guests(true)(s); if (s.x.wife === undefined) Object.assign(s.x, couple(s.c, s.x)); }],
      title: `Lunch`,
      words: [
        [(s) => is('boots', 'yes')(s) && is('to', 'first')(s), `The drive's full of black cars, and there's the porch, all of it. Somebody takes your coat upstairs. {first.name} is at the top of the table. You look at {first.his} feet, under the cloth, and {first.he} looks at yours. {first.He}'s wearing boots as well.\n\nNeither of you says anything. {host.first} is asking everybody how they like it done.`],
        [(s) => is('boots', 'yes')(s) && !is('to', 'first')(s), `The drive's full of black cars, and there's the porch, all of it. Somebody takes your coat upstairs. {old.first} hasn't been hurried once in two hours, and he won't let them have his hat, and then he does.\n\nYou're wearing your boots. It's twenty past twelve, and it's very quiet outside, for the country. {host.first} is asking everybody how they like it done.`],
        [(s) => !is('boots', 'yes')(s), `The drive's full of black cars, and there's the porch, all of it. Somebody takes your coat upstairs. {old.first} hasn't been hurried once in two hours, and he won't let them have his hat, and then he does.\n\nThere's a printed menu. It says STEAK. {host.first} is going round the table asking everybody how they like it done, and writing it on {host.his} cuff.`],
      ],
      answers: { sit: { say: `Sit down.`, hint: `It smells very good.`, does: [new Then('after', [70, 90]), new Opens(WOODS)] } },
    },
    papers: {
      stamp: 'SATURDAY', art: 'paper', mood: 'dark', opens: [without, known], with: ['dry'], broken: 'chair',
      title: `Two columns`,
      words: [
        [is('told', 'all'), `Sixty names, in two columns, from every city that you've heard of. You go down it twice with your finger. There isn't one from New Harrow.\n\nIt's the only blank on the map. {dry.name} has seen it too. "It looks like we knew," {dry.first} says.`],
        [(s) => is('oldAt', 'dead')(s) && !is('told', 'all')(s), `Sixty names, in two columns. They'd all been visiting a sick friend, and they'd all got mud to the knee. The steaks had only just gone on. Nobody got one.\n\n{old.name} isn't in the columns. He's underneath, by himself, in a smaller type. They'd found him by the brook, sitting up, with his hat on. You were to have driven him. Somebody else did.[told:luck?\n\nYou had a christening. You'd made it up. {dry.name} is looking at you over the top of the page. "Whose christening?" {dry.first} says.|]`],
        [(s) => is('told', 'luck')(s) && !is('oldAt', 'dead')(s), `Sixty names, in two columns. They'd all been visiting a sick friend, and they'd all got mud to the knee. The steaks had only just gone on. Nobody got one.\n\nYou had a christening. You'd made it up, and it's the only thing that anybody's going to talk about: who stayed at home, and what did they know? {dry.name} is looking at you over the top of the page. "Whose christening?" {dry.first} says.`],
        [(s) => !is('told', 'all', 'luck')(s) && !is('oldAt', 'dead')(s), `Sixty names, in two columns. They'd all been visiting a sick friend, and they'd all got mud to the knee. The steaks had only just gone on. Nobody got one.\n\n{host.name} is at the top.[told:host? You did tell {host.him}.|] You had a cold. {dry.name} has brought you some soup for it, and is standing there watching you not sneeze.`],
      ],
      answers: {
        burn: { say: `Put the Alder Falls paper in the stove.`, if: cutting, hint: `Nobody could ever show that you'd read it. Neither could you.`, does: [new Marks('paper', 'burnt'), new Then('shoes', [70, 90])], ends: `It burns green, because of the ink. {dry.first} watches it go. {dry.He} has seen the date at the top of it.` },
        keep: { say: `Keep the cutting, somewhere flat.`, if: cutting, hint: `It has a date on it. That could hang you, or somebody could be very glad of it.`, does: [(s) => { makeThing(s.w, 'paper', 'Half a column of Local Notes', { owner: s.you, text: 'cut out of the Alder Falls paper, ten days before the lunch' }); }, new Then('shoes', [70, 90])], ends: `It goes inside a prayer book, between two pages that nobody has ever turned to.` },
        soup: { say: `Have the soup.`, hint: `{dry.first} isn't going to ask. {dry.He} might like to be told.`, if: (s) => !is('told', 'luck')(s), does: [new Bond('dry', 'v2_falls_soup', 10), new Then('shoes', [70, 90])], ends: `{dry.He} sits with you until it's finished. "It's gone to your eyes," {dry.first} says. "That's a real one."` },
        find: { say: `Find somebody a christening, quickly.`, if: is('told', 'luck'), hint: `There must be a baby somewhere. It'd want a date on it.`, does: [new Marks('font', 'yes'), new Learns('you', 'cunning', 1), new Then('shoes', [70, 90])], ends: `There's one on the next street, and nobody had done anything about it. You're down as its godparent now, as of last Thursday. It has a very loud voice.` },
        shrug: { say: `"I had a feeling."`, if: is('told', 'luck'), hint: `People like a feeling. Some of them would like to know where you got it.`, does: [new Name('cunning', 4), new Then('shoes', [70, 90])], ends: `{dry.first} nods, and tells two people, and they tell the rest. By the Monday you're somebody who has feelings. A man you hardly know asks you about a horse.` },
      },
    },
    shoes: {
      stamp: 'A CALL', art: 'door', mood: 'tense', with: ['first', 'dry'], broken: 'chair', opens: [known],
      title: `New shoes`,
      words: [
        [(s) => s.x.woods !== undefined && is('boots', 'yes')(s), `{first.name} comes alone, after dark, and has a look at who's in the street before {first.he} rings. {first.He} has new shoes on. {first.He} puts them side by side on your mat, and looks at them.\n\n[to:first? "You rang me," {first.he} says. "I've told nobody. I'd look a fool." |][oldAt:dead? "I was sorry about {old.first}. You were his driver." |]"You had boots on," {first.he} says. "I've been thinking about it all winter. Sixty people come to lunch, and one of them's got nails in."`],
        [(s) => s.x.woods !== undefined && !is('boots', 'yes')(s), `{first.name} comes alone, after dark, and has a look at who's in the street before {first.he} rings. {first.He} has new shoes on.\n\n[to:first? "You rang me," {first.he} says, on the mat. "I've told nobody. I'd look a fool." |][oldAt:dead? "I was sorry about {old.first}," {first.he} says. |]"They haven't got your name," {first.he} says. "I looked. They've got sixty, and they haven't got yours." {first.He} doesn't sit down. "I'm not saying anything. Only somebody talked, and they've started asking who went home dry."`],
        [(s) => s.x.woods === undefined && is('told', 'all')(s), `{first.name} has come to see you in new shoes, and puts them where you can look at them. They were bought for the lunch, and {first.he} never wore them to it.\n\n"Everybody from everywhere else has been in a barracks," {first.he} says, "and nobody from here. They want to know why, and they're asking me." {first.He} takes some of your coffee. "What did you think of the steak?"`],
        [(s) => s.x.woods === undefined && is('to', 'first')(s), `{first.name} has come to see you in new shoes, and puts them where you can look at them. The last pair's in a bag in some barracks, with a number on it.\n\n"You rang me," {first.he} says, "and I went. I've told nobody. I'd look a fool." {first.He} takes some of your coffee. "You and {dry.first} had a very good day.[oldAt:dead? {old.first} didn't.|] What did you think of the steak?"`],
        [(s) => s.x.woods === undefined, `{first.name} has come to see you in new shoes, and puts them where you can look at them. The last pair's in a bag in some barracks, with a number on it.\n\n"Sixty people," {first.he} says, "and I've been to see most of them. You weren't there, and {dry.first} wasn't there. It must be a bad time of year.[oldAt:dead? And {old.first} with no driver.|]" {first.He} takes some of your coffee. "What did you think of the steak?"`],
      ],
      answers: {
        what: { say: `"What steak? Nobody got one."`, if: (s) => s.x.woods === undefined, hint: `It was in all the papers, if you read as far as the end.`, does: [new Marks('quick', 'yes'), new Dread('first', 'v2_falls_quick', 8), new Then('sit', [120, 170])], ends: `{first.He} puts the cup down. "No," {first.he} says. "Nobody did." You can see that {first.he} has asked everybody that, and that some of them said it was very good.` },
        fine: { say: `"I heard that it was very good."`, if: (s) => s.x.woods === undefined, hint: `It's only manners.`, does: [new Marks('slip', 'yes'), new Then('chair', [120, 170])], ends: `"Did you?" says {first.first}. "Who from?" The steaks had only just gone on. Nobody ever ate one. {first.He} thanks you for the coffee, and gets all the way to the door before {first.he} smiles.` },
        paper: { say: `Show {first.him} the Local Notes.`, if: cutting, hint: `It'd clear everybody. Then {first.he}'d look at the date.`, does: [new Marks('shown', 'yes'), new Esteem('first', 'v2_falls_true', 14), new Then('chair', [90, 130])], ends: `{first.He} reads it twice. {first.He} gets as far as the cat. "Ten days," {first.he} says. "You had this for ten days." {first.He} folds it up along your folds, and gives it back, and says that you'll be wanting it.` },
        feet: { say: `"There's nothing to say. I never saw your feet."`, if: (s) => s.x.woods !== undefined, hint: `{first.He}'d want to believe it. It'd be the two of you, then.`, does: [new Bond('first', 'v2_falls_feet', 14), new Then('sit', [120, 170])], ends: `{first.He} laughs. It's the first time that you've ever heard it, and it's quite high. "It was a good speech," {first.he} says, at the door. "I'd got you down for something, on page two."` },
        cold: { say: `"Ask {dry.first}. I hear {dry.he} had a cold."`, hint: `{first.He}'d go away happy. {first.He}'d go straight round there.`, does: [new Marks('pointed', 'yes'), new Name('honour', -6), new Then('sit', [90, 130])], ends: `{first.He} hadn't thought of {dry.first}. You see it go in. "A cold," {first.he} says, and does {first.his} coat up. It's a small thing to have said, and it can't be got back out of {first.him} with a spoon.` },
      },
    },
    jury: {
      stamp: 'UNDER OATH', art: 'court', mood: 'tense', opens: [known], with: ['host'], broken: 'chair',
      title: `Sixty sick friends`,
      words: [
        [is('ill', 'heart'), `They've had fifty people up before you. {host.name} was ill, they've all said, and it was {host.his} heart, and they'd come to see how {host.he} was. It went very well until today. Today they've got a doctor.\n\nThere are twenty-three people on two benches, and most of them have started to enjoy it. "And you?" says the man with the papers.`],
        [is('ill', 'chill'), `They've had fifty people up before you. {host.name} had a chill, they've all said, and it had turned, and they'd come to see how {host.he} was. One came from the other coast to see about a chill.\n\nThere are twenty-three people on two benches, and most of them have started to enjoy it. "And you?" says the man with the papers.`],
        [(s) => !is('ill', 'heart', 'chill')(s), `They've had fifty people up before you. {host.name} was ill, they've all said, and they'd come to see how {host.he} was. So far {host.he} has had a bad back, a chill, two hearts and a tooth.\n\nThere are twenty-three people on two benches, and they've stopped trying not to laugh. "And you?" says the man with the papers. "What did {host.he} have when you were there?"`],
      ],
      answers: {
        lunch: { say: `"I came for lunch."`, hint: `It's true, and nobody has tried it. {host.first} and the rest would read it tomorrow.`, does: [new Marks('oath', 'lunch'), new Heat(-12), new Name('honour', 5), new Slight('host', 'v2_falls_oath', 14), new Then('sit', [60, 90])], ends: `It goes so quiet that you can hear the clock. "Lunch," he says. He looks at his papers, and there isn't a question on them for that. "What was it?" says one of the jurors, a woman in a blue hat. You tell her. You never got it, you say.` },
        ill: { say: `"We'd come to see how {host.he} was."`, hint: `Fifty people have said so. It's only a lie if somebody can count.`, goes: [
          { when: 'ill:chill', does: [new Marks('oath', 'ill'), new Bond('host', 'v2_falls_chill', 14), new Then('sit', [60, 90])], ends: `He asks you what colour {host.he} was. "Pale," you say. He asks sixty people in the end, and it's the same chill every time, and there's nothing in the law about visiting one.` },
          { odds: 0.45, does: [new Marks('oath', 'ill'), new Then('sit', [60, 90])], ends: `He writes it under the others. He looks tired. You get down, and nobody has laughed, and that's about as well as it's gone for anybody.` },
          { does: [new Marks('oath', 'ill'), new Heat(16), new OutfitHeat(6), new Standing(-3), new Then('sit', [60, 90])], ends: `"Ill with what?" he says. You say the first thing that comes, and it's one that nobody else has had. The woman in the blue hat has to put her glove in her mouth, and the judge says that if anybody else has caught anything he'd like it in writing.` },
        ] },
        fifth: { say: `"I'd sooner not say, on advice."`, hint: `It's safe. It's what they'd expect of somebody who had something to hide.`, does: [new Marks('oath', 'fifth'), new Heat(6), new Then('sit', [60, 90])], ends: `You say it nineteen times. You say it when he asks what day it was. Outside, there's a photographer, and he asks you to say it again.` },
      },
    },
    table: {
      stamp: 'A BACK ROOM', art: 'table', mood: 'dark', with: ['dry', 'first', 'host'], broken: 'chair', size: 0.9, opens: [known],
      title: `The chair in the middle`,
      words: [
        [is('rang', 'yes'), `Sixty people had to have somebody, and it's taken them until now. There's a chair in the middle of the room, and {dry.name} is on it.\n\n{first.name} has a slip from the telephone company. On the day, somebody rang {dry.first}'s number from the house of {sergeant.name} of the state police. {dry.He} was seen on the road north an hour later. {first.first} asks {dry.him} where {dry.he} was going.\n\n{dry.first} doesn't say. {dry.He} hasn't looked at you once.`],
        [(s) => !is('rang', 'yes')(s) && is('to', 'old', 'dry')(s), `Sixty people had to have somebody, and it's taken them until now. There's a chair in the middle of the room, and {dry.name} is on it.\n\n{dry.He} was to have seen to the cars, and {dry.he} stayed at home. {first.name} asks who told {dry.him} to. {dry.first} says that {dry.he} had a cold. {first.first} asks again, and it's very hot in there.\n\n{dry.He} hasn't looked at you once.`],
        [(s) => !is('rang', 'yes')(s) && !is('to', 'old', 'dry')(s), `Sixty people had to have somebody, and it's taken them until now. There's a chair in the middle of the room, and {dry.name} is on it.\n\n{dry.He} was to have seen to the cars, and {dry.he} stayed at home with a cold. That's all that they've got. {first.name} says it over again, slowly, to the whole room, and each time it sounds worse. "I did have a cold," says {dry.first}. {dry.He} did have one. Nobody in the room wants to hear about it.`],
      ],
      answers: {
        me: { say: [['rang:yes', `"{dry.He} was coming to fetch me. It was me who rang."`], [(s) => !is('rang', 'yes')(s) && is('to', 'old', 'dry')(s), `"{dry.He} stayed at home because of me."`], [(s) => !is('rang', 'yes')(s) && !is('to', 'old', 'dry')(s), `"Get up, {dry.first}. I'll sit there."`]], hint: `{dry.He}'d get up out of it. Somebody has to sit in it.`, does: [new Owes('dry', 'v2_falls_chair', 50), new Marker('dry', 'life', 'for getting up when they had him in the chair'), new Marks('stood', 'yes'), new Then('chair', [0, 1])], ends: `You're on your feet before you've thought about it. {dry.first} shuts {dry.his} eyes. "Sit down, {you.first}," {dry.he} says, "for God's sake." It's the only thing that {dry.he} has said all afternoon that wasn't about a cold.` },
        chops: { say: `Tell them about the four chops.`, if: is('chops', 'yes'), hint: `It's the truth, and you had it from his wife. Without a paper to show them it's a story about a butcher.`, goes: [
          { when: 'paper:yes', does: [new Marks('blamed', 'nobody'), new Owes('dry', 'v2_falls_chair', 50), new Name('honour', 12), new Standing(8), ...over], ends: `You read them the Local Notes, with the date. Nobody moves. You can see them all looking for the one who talked, and there's a butcher, and a woman with a basket. "Chops," says {first.first}. Somebody at the back has begun to laugh, and can't stop. {dry.first} gets up out of the chair, and nobody tells {dry.him} not to.` },
          { does: [new Marks('told', 'chops'), new Then('chair', [0, 1])], ends: `"Chops," says {first.first}. {first.He} looks round the room. "And who told you that?" You had it from the wife of a policeman, in her kitchen. You hear how it sounds as you're saying it.` },
        ] },
        host: { say: `"Who bought two hundred steaks?"`, hint: `They'd stop looking at {dry.first}. {host.name} is by the window, and hasn't thought of it yet.`, does: [new Marks('blamed', 'host'), new Dies('host', 'murder', 'first', { place: 'on the porch' }), new Bond('dry', 'v2_falls_chair', 24), new Name('honour', -4), new Then('back', [40, 70])], ends: `Nobody has asked it. You can see it going round the room. It gets to {host.name}, who has opened {host.his} mouth to say how proud {host.he} was to have had them. They let {dry.first} up. {host.first} is found within the week, on the porch. It's as good as it looked in the photographs.` },
        wire: { say: `"There was a wire on the house. I know somebody who's seen it."`, hint: `You don't. They might ask to meet him.`, goes: [
          { odds: by('cunning', 0.3), does: [new Marks('blamed', 'wire'), new Deed('noticed', 20), new Owes('dry', 'v2_falls_chair', 40), new Name('cunning', 8), new Then('back', [30, 60])], ends: `It's what they'd all been hoping for. It wasn't anybody. It was a machine. They let {dry.first} up, and before the month's out thirteen people have told you, in confidence, that they'd heard it clicking.` },
          { does: [new Marks('told', 'wire'), new Then('chair', [0, 1])], ends: `"What's he called?" says {first.first}. You say a name. "And where did he see it?" You say that too. {first.He} waits, and you can hear that there ought to be some more of it.` },
        ] },
        quiet: { say: `Say nothing.`, hint: `{dry.He} won't tell them. {dry.He}'d sooner that it was {dry.him}.`, does: [new Marks('blamed', 'dry'), new Dies('dry', 'murder', 'first', { place: 'in a car by the river' }), new Name('honour', -18), new Written('{dry.name} was blamed for the police at Alder Falls. It was the wrong {dry.man}.', 'dry', { weight: 3 }), ...over], ends: `They ask if anybody has got something to say. There's a fly in there, going round the lamp. {dry.first} gets up when they tell {dry.him} to, and does {dry.his} jacket up, and on the way past you {dry.he} stops to put your chair straight.` },
      },
    },
    chair: {
      stamp: 'ONE CHAIR', art: 'table', mood: 'dark', with: ['first'], broken: 'chops', size: 0.9, opens: [known], meets: ['shoes'],
      title: `Whom did you tell?`,
      words: [
        [is('told', 'all'), `It's you on the chair. {first.name} has walked round it once already.\n\n"Sixty names from all over the country," {first.he} says, "and not one from New Harrow. I'd a speech written. I'd bought the shirt." {first.He} stops where you can't see {first.him}. "You knew ten days before, and you told everybody here.[oldAt:dead? Not {old.first}, or not loud enough.|] So whom didn't you tell?" There's a man from Cleveland by the door, and one from Kansas City, and they'd both like to hear.`],
        [(s) => is('stayed', 'yes')(s) && !is('told', 'all')(s), `It's you on the chair. {first.name} has walked round it once already.\n\n"Sixty of us went out of the back door," {first.he} says, "and you sat down. You had two steaks. He stood on the porch and talked to you." {first.He} stops where you can't see {first.him}. "You weren't worried at all.[oldAt:dead? {old.first} died in the wood, and you had mustard.|] So you knew something. Whom did you tell?"`],
        [(s) => !is('stayed', 'yes')(s) && !is('told', 'all')(s), `It's you on the chair. {first.name} has walked round it once already.\n\n"I keep coming back to shoes," {first.he} says. "Sixty pairs in a bag, with numbers on. And yours." {first.He} stops where you can't see {first.him}. "You knew. All right. I don't blame anybody for knowing.[to:first? You rang me. We needn't go into that.|][told:host? {host.first} says you told {host.him} about next door.|][oldAt:dead? {old.first} isn't here to be asked.|] Whom did you tell?"`],
      ],
      answers: {
        paper: { say: `"It was in the paper." Put it on the table.`, if: cutting, hint: `Anybody could have read it. You'd be asked why nobody else had been told.`, goes: [
          { when: (s) => is('chops', 'yes')(s) || is('told', 'all', 'host')(s), does: [new Marks('blamed', 'nobody'), new Name('honour', 10), new Standing(8), new Esteem('first', 'v2_falls_true', 12), ...over], ends: `It goes round the room from hand to hand. Two hundred steaks, and the chops, and the date. It takes them a long time to see that nobody talked. You told them, or you tried to, and it was all in print, between a cat and a parade. "Chops," somebody says. They have to open a window.` },
          { does: [new Marks('blamed', 'you'), new Pay('shoes'), new Slight('first', 'v2_falls_spoiled', 14), ...over], ends: `They pass it round. Nobody talked, they can all see that. [to:old,dry,first? You read it, and you rang one person, and there were sixty.|You only read it, and kept it to yourself.] There isn't a rule about that, and they spend an hour looking for one. In the end somebody says that you can buy the shoes. Sixty pairs. They've brought their sizes.` },
        ] },
        rang: { say: `"You. I rang you, and you went."`, if: is('to', 'first'), hint: `It's true, and it's the one thing that {first.he} can't have said in this room.`, does: [new Marks('blamed', 'nobody'), new Standing(6), new Wound('first', 'v2_falls_rang', 26), ...over], ends: `Every head turns. {first.first} has a long look at the floor. It's {first.his} own meeting, and it takes {first.him} some time to find the end of it. You walk out past {first.him}. {first.He} doesn't see you to the door.` },
        coats: { say: `Tell them what you did with the coats.`, if: (s) => s.x.woods === 'lunch' && s.x.cut !== 'yes', hint: `You had a whole afternoon in that house, with sixty of them on one bed. They ought to know who'd have come up the stairs.`, does: [new Marks('blamed', 'nobody'), new Name('honour', 10), new Standing(8), ...over], ends: `Every one of them had a name in it. You tell them who was sitting at the bottom of the stairs, all afternoon, so that nobody went up to look. {first.first} stops walking. One after another they put a hand inside their jackets, and feel for the place.` },
        old: { say: `Look at {old.first}, and wait.`, if: (s) => isAlive(s.p('old')) && is('oldAt', 'home', 'saved', 'caught')(s) && !is('told', 'all')(s), hint: `He was there. He's never been hurried into anything, and he won't be into this.`, does: [new Marks('blamed', 'nobody'), new Bond('old', 'v2_falls_word', 12), new Standing(5), ...over], ends: `He takes his hat off his knees, and puts it on the table, and that's a thing that nobody has seen him do. "[to:old?{you.first} rang me the night before, and I didn't listen. |]I'd get in any car that {you.first} was driving," he says, "and I wouldn't cross the road with you. If there's a fool in here it was sixty of us, and I was one." It's a while before anybody finds something else to look at.` },
        nobody: { say: `"Nobody. I wanted to see who else would work it out."`, hint: `It's a terrible thing to say, and they'd all have done it.`, goes: [
          { odds: by('nerve', 0.34), does: [new Marks('blamed', 'you'), new Dread('first', 'v2_falls_nobody', 26), new Name('menace', 10), new Name('honour', -6), new Pay('shoes'), ...over], ends: `Nobody breathes. Then the man from Kansas City starts to laugh, down his nose. You can stay alive, it turns out, and you can buy the shoes. Sixty pairs. {first.first} takes an eight and a half, and {first.he}'d like brown.` },
          { does: [new Marks('blamed', 'you'), new Pay('shoes'), new Standing(-14), new Wound('first', 'v2_falls_nobody', 20), new Name('honour', -10), ...over], ends: `Nobody breathes, and nobody laughs. They have you wait in the passage for two hours. You're to pay for sixty pairs of shoes, and you're not to be asked to lunch again, by anybody. {first.first} holds the door for you. {first.He}'s looking at your feet.` },
        ] },
        dry: { say: `Give them {dry.first}.`, if: (s) => isAlive(s.p('dry')) && s.x.stood !== 'yes', hint: `{dry.He} stayed at home that day. {dry.He} wouldn't deny it, if it came from you.`, does: [new Marks('blamed', 'dry'), new Dies('dry', 'murder', 'first', { place: 'in a car by the river' }), new Name('honour', -24), ...over], ends: `You say it to the wall. It takes four words. They thank you for it, and somebody fetches your coat. You hear afterwards that {dry.first} had asked who it was that said so, and that they'd told {dry.him}, and that after that {dry.he} hadn't asked them anything.` },
      },
    },
    back: {
      stamp: 'AFTER SUPPER', art: 'door', mood: 'tense', with: ['first'], meets: ['heir'], broken: 'chops',
      title: [[is('blamed', 'host'), `The house is for sale`], `A cushion on the telephone`],
      words: [
        [(s) => is('blamed', 'host')(s) && isAlive(s.p('heir')), `There's a ring at the door. It's {heir.name}, {host.first}'s {heir.kin}, in a black tie, with the photographs under one arm. All eleven.\n\n"I've got the house to sell," {heir.he} says. "Nobody wants it. The porch wants painting, where it happened." {heir.He} doesn't come in. "I'm told that you asked a question."`],
        [is('blamed', 'host'), `A parcel comes from a lawyer upstate. It's the photographs of the stone house, all eleven, and a bill for painting a porch.\n\nUnder that there's a card with no name on it. "We're told that you asked a question," it says.`],
        `{first.name} calls after dark, takes your telephone off its hook, and puts a cushion on it.\n\n"Nobody I know has said a word into one of these since you told us about that wire," {first.he} says. "I can't run anything. This man of yours that saw it. I want him to come and look at my house."`,
      ],
      answers: {
        pay: { say: `Pay for the porch.`, if: is('blamed', 'host'), cost: 'paint', hint: `It's {paint}. It'd look like manners, or like something owing.`, does: [new Pay('paint'), (s) => { if (isAlive(s.p('heir'))) new Bond('heir', 'v2_falls_paint', 14).run(s); }, new Then('chops', [30, 60])], ends: [[(s) => isAlive(s.p('heir')), `{heir.He} counts it on the step. "It was a good question," {heir.he} says. "I've thought of one or two since." {heir.He} leaves you the photographs.`], `The receipt comes by return, with "paid" on it, and nothing else. You've got the photographs now. You can't find anywhere to put them.`] },
        first: { say: `"It was {first.first} who asked it."`, if: (s) => is('blamed', 'host')(s) && isAlive(s.p('heir')), hint: `Sixty people heard who asked. {heir.He} wasn't one. It'd get back.`, does: [new Slight('first', 'v2_falls_passed', 18), new Name('honour', -5), new Then('chops', [30, 60])], ends: `{heir.He} looks at you, and then up the street, the way that {first.first} lives. "All right," {heir.he} says. By the end of the week {first.first} has heard what you said, and has had a new lock put on.` },
        own: { say: `"I asked it. I'd ask it again."`, if: (s) => is('blamed', 'host')(s) && isAlive(s.p('heir')), hint: `{heir.He}'d know where {heir.he} stood. So would you, from then on.`, does: [new Wound('heir', 'v2_falls_asked', 28), new Name('menace', 6), new Then('chops', [30, 60])], ends: `{heir.He} nods for a long time. {heir.He} puts the photographs down on your step, the porch on top, and says that {heir.he}'s in no hurry.` },
        send: { say: `Send the pictures back.`, if: (s) => is('blamed', 'host')(s) && !isAlive(s.p('heir')), hint: `It's nothing to do with you. A lawyer might know somebody who'd like to hear you say so.`, does: [new Heat(8), new Then('chops', [30, 60])], ends: `The lawyer passes your note to a man that he knows in the state police, who has had very little to do since Alder Falls, and likes a question.` },
        dry: { say: `Send {dry.first} round in overalls.`, if: (s) => !is('blamed', 'host')(s) && isAlive(s.p('dry')), hint: `{dry.He} can't tell a wire from a bootlace. {first.first} might not either.`, goes: [
          { odds: by('cunning', 0.35), does: [new Owes('first', 'v2_falls_wireman', 22), new Then('chops', [30, 60])], ends: `{dry.first} is there all afternoon, and comes out with a yard of wire that {dry.he} took in under {dry.his} shirt. {first.first} holds it for a long time. "In my own house," {first.he} says, and asks what {first.he} owes you.` },
          { does: [new Slight('first', 'v2_falls_doorbell', 20), new Name('cunning', -4), new Then('chops', [30, 60])], ends: `{dry.first} takes the doorbell to pieces, and can't get it back. "Your man," says {first.first}, on the Sunday, "thinks that my doorbell is the government." {first.He} says it in front of people.` },
        ] },
        real: { say: `Pay a man from the telephone company to look.`, if: (s) => !is('blamed', 'host')(s), cost: 'paint', hint: `It's {paint}. A real one might find something real, and somebody put it there.`, does: [new Pay('paint'), new Owes('first', 'v2_falls_wireman', 16), new Heat(7), new Then('chops', [30, 60])], ends: `He finds one, screwed up under the stairs, and it's been there a year. "So you were right," says {first.first}. You'd made it up. There's a car outside your own door that evening, listening to nothing.` },
        made: { say: `"There's no man. I made him up."`, if: (s) => !is('blamed', 'host')(s), hint: `{first.He} could stop whispering. {first.He}'d start thinking again about who talked.`, does: [new Slight('first', 'v2_falls_made', 22), new Name('honour', 4), new Then('chops', [30, 60])], ends: `{first.He} takes the cushion off the telephone, and holds it in {first.his} lap. "Then who was it?" {first.he} says. You've got nothing for {first.him}. {first.He} goes home without putting the receiver back.` },
      },
    },
    chops: {
      stamp: 'THE BUTCHER\'S', art: 'street', mood: 'plain', title: `Four chops`,
      opens: [(s) => { if (s.x.wife === undefined) Object.assign(s.x, couple(s.c, s.x)); for (const k of ['sergeant', 'wife']) { const p = s.p(k); if (p && isAlive(p)) { p.away = undefined; p.hood = me(s.w).hood; if (k === 'sergeant') p.role = 'agent'; } } }],
      words: [
        [is('knows', 'yes'), `It's a Saturday, and you're in the queue at the butcher's on your own street. The woman in front has a basket, and a man's boots on. You know the boots.\n\nThey made much of her husband, after Alder Falls. He's a federal man now, and they've given him an office here, and a list. "Four chops," {wife.name} says, and there are four, in the window, on a plate. She turns round and sees you.`],
        [(s) => !is('knows', 'yes')(s), `It's a Saturday, and you're in the queue at the butcher's on your own street. [walked:yes? You've seen the woman in front of you once, on her own step, with a shotgun.|The woman in front of you is new.] She has a basket, and a man's boots on, and the butcher asks her how she's liking the city.\n\nThey'd made much of her husband, she says, over something at a place called Alder Falls. He's a federal man now. They've given him an office, and a list. "Four chops," says {wife.name}. There are four left, on a plate.`],
      ],
      answers: {
        after: { say: `Let her have them.`, hint: `They're her chops. They always were.`, does: [new Esteem('wife', 'v2_falls_chops', 10), new Marks('chopped', 'hers')], ends: [[is('knows', 'yes'), `"Thank you," says {wife.first}. She counts out the money. "He's never found out, you know," she says, to the butcher, or to the scales. "About who was in my kitchen." She nods to you at the door. You buy some liver.`], [(s) => !is('knows', 'yes')(s), `She thanks you, and counts out the money. "You wouldn't believe the trouble there was," she says, "the last time that I couldn't get any." You hold the door for her. You'd believe it.`]] },
        take: { say: `"All four," you say, over her head.`, hint: `You'd find out what he's like when he hasn't had his supper.`, does: [new Marks('chopped', 'yours'), new Heat(10), new Slight('wife', 'v2_falls_took', 8)], ends: `You've got them under your arm before you've thought. {wife.name} looks at the empty plate, and then at you, until she has your face by heart. On the Monday there's a car across the road from your door, with a man in it, eating fish.` },
        send: { say: `Buy them, and have them sent round to her.`, hint: `There'd be no name on it. He's good at working out who's had whose chops.`, does: [new Marks('chopped', 'sent'), new Esteem('sergeant', 'v2_falls_sent', 6), new Heat(3)], ends: `They go round in brown paper. On the Monday the paper comes back, folded, with {sergeant.name}'s card in it, and the right money, to the penny, and nothing written on it at all.` },
      },
    },
  },
  memories: {
    v2_falls_sunday: '{who} gave up a Sunday in {yr} to come and look at {your} house, and walked all of it.',
    v2_falls_porch: '{who} said the right thing about {your} porch, in {yr}.',
    v2_falls_refused: '{who} told {you} in {yr} that there was a christening. There wasn\'t.',
    v2_falls_told: '{who} told {you} in {yr} that people weren\'t safe in {your} own house.',
    v2_falls_spoiled: '{you} was going to be the first of all of them, in {yr}, and {who} had read the paper.',
    v2_falls_nickel: '{who} spent a nickel on {you}, the night before Alder Falls, in {yr}.',
    v2_falls_soup: '{who} had a cold in {yr}, and ate all of {your} soup, and it was a good cold.',
    v2_falls_quick: '{you} asked {who} about the steak in {yr}, and {who} knew that nobody had got one.',
    v2_falls_feet: '{who} said to {you} in {yr} that there had been no feet to see.',
    v2_falls_true: '{who} told {you} the truth about Alder Falls, in {yr}. It was in the paper.',
    v2_falls_oath: '{who} said under oath in {yr} that it was lunch.',
    v2_falls_chill: '{who} swore in {yr} that {you} had been pale.',
    v2_falls_chair: '{you} was in the chair in {yr}, and {who} got up.',
    v2_falls_word: '{you} put {your} hat on the table for {who}, in {yr}.',
    v2_falls_nobody: '{who} knew for ten days in {yr}, and told nobody, and said so to {you}.',
    v2_falls_rang: '{who} said in front of everybody, in {yr}, that {you} had been warned, and went all the same.',
    v2_falls_paint: '{who} paid to have a porch painted, for {you}, in {yr}.',
    v2_falls_passed: '{who} said in {yr} that it was {you} who asked about the steaks.',
    v2_falls_asked: '{who} told {you} in {yr} that {who} asked about the steaks, and would again.',
    v2_falls_wireman: '{who} had {your} house looked over for wires, in {yr}.',
    v2_falls_doorbell: '{who} sent {you} a man in {yr}, who took the doorbell to pieces.',
    v2_falls_made: '{who} told {you} in {yr} that there had never been any man who saw a wire.',
    v2_falls_chops: '{who} let {you} go first at the butcher\'s in {yr}. There were four.',
    v2_falls_took: '{who} had the last four chops in {yr}, and {you} was in front.',
    v2_falls_sent: '{you} was sent four chops in {yr}, and sent back the right money.',
  },
  after: (s) => {
    const how: Record<string, string> = {
      masks: '{you} walked through a state police road block at Alder Falls in a paper mask, and was given an apple.', away: '{you} drove out of Alder Falls over the top of the hill with the lamps off, and has never said who was on the floor.', train: '{you} came home from Alder Falls with the milk, and was never there.',
      eggs: '{you} spent the worst afternoon that the families ever had in a policeman\'s kitchen, and passed him the salt.', lunch: 'Sixty people ran from the house at Alder Falls, and {you} sat down and had lunch.', name: '{you} walked down to the road at Alder Falls and gave the right name, because there\'s no law against lunch.',
      wrong: '{you} gave the troopers at Alder Falls somebody else\'s name, and somebody else was standing there.', carried: '{you} carried {old.name} out of the woods at Alder Falls, to the only doctor there was, who was with the police.', brook: '{you} sat with {old.name} in the woods at Alder Falls until he was dead, while sixty people ran past.', torches: '{you} was the last of the sixty-one that they found in the woods at Alder Falls.',
    };
    return how[String(s.x.woods)] ?? (s.x.told === 'all' ? '{you} kept a whole city at home on the day of Alder Falls, and was never asked to lunch again.' : '{you} had a cold on the day of Alder Falls, and it was the best cold that anybody ever had.');
  },
});
