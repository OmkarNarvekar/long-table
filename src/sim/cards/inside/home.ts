// What comes in from outside: the letter, visiting day, the chaplain with news.
import { addFacts, Fact } from '../../director';
import { NotePart, PersonPart, ReasonPart, } from '../../directors/parts';
import type { Person } from '../../types';
import { age, isAlive, isJailed, P, type Ctx } from '../../world';
import { above, crew, inLife } from '../../scenekit';
import { EVENT } from '../formula';
import { Child, Sibling, Spouse } from '../family/kin';
import { Over } from '../people';
import { Bond, Esteem, Name, Owes, Slight, Standing, Wound, type Who } from '../results';
import { askedAt, scenes } from '../scene';
import { Boss } from './kit';

const scene = scenes({ stamp: 'INSIDE', art: 'bars' });
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const young = (under: number): Who => (s) => s.you.children.map((id) => s.w.people[id]).filter((q) => isAlive(q) && age(s.w, q) < under);

// ---------------------------------------------------------------- the letter from home
/** Whoever writes: his wife or her husband, and failing that his mother. */
class Writer extends PersonPart {
  protected pool(c: Ctx): Iterable<Person> {
    const p = me(c), sp = P(c.w, p.spouse), q = isAlive(sp) ? sp : P(c.w, p.mother);
    return q ? [q] : [];
  }
}

const letterHome = scene('letter_home', {
  mood: 'dark', size: 0.5,
  needs: ['people of his own'],
  formula: EVENT,
  stamp: 'A LETTER', art: 'envelope', every: 10, weight: 2.5,
  cast: {
    from: new Writer({ age: [0, 120] }),
    kid: new Child({ optional: true, age: [8, 18] }),
    kind: new ReasonPart({ money: (c) => (inLife(me(c)) ? 1 : 0), kid: (_c, x) => (x.kid !== undefined && x.kid !== '' ? 1 : 0), love: () => 1 }),
    cost: askedAt(400),
    up: new Over('above', { optional: true }),
    boss: new Boss(),
    bro: new Sibling({ optional: true, sex: 'm' }),
  },
  title: [`A letter from {from}`, `{from} has written`, `Post from outside`],
  words: [
    ['kind:money', `{from}'s letter is four pages long and cheerful for three of them. The weather, the saints, the neighbour's ugly dog. On the fourth: the envelope from your people has not come in two months. {from.He} did not want to ask. {from.He} has taken in sewing. {from.He} is fine, {from.he} writes. {from.He} is fine. {from.He} wrote it twice, and the second time the pen went through the paper.`],
    ['kind:money', `There's no stamp money in {from}'s letter this time, and {from.he} says sorry for that first. Then it's the roof, and a cousin's wedding that {from.he} didn't go to, because of the shoes. On the back, small: “Your friends used to come by on the first. They're very busy, I expect.” {from.He} has sold the good clock. {from.He} says that it was always slow.`],
    ['kind:money', `{from} has sent you a list. It's everything that {from.he} has bought since the first of the month, with what it cost, and it stops on the nineteenth. Nobody has brought the envelope. {from.He} hasn't complained. {from.He} only thought, {from.he} writes, that you'd like to see how well {from.he} was managing.`],
    [['kind:kid', 'kid'], `{from} writes that {kid} has been in trouble. Fighting, and staying out, and once a policeman brought {kid.him} home by the ear. {kid} says {kid.his} {you.father} is in prison, so who cares what {kid.he} does. {from} didn't know what to say to that, and says so. {from.He} wants you to write to {kid} yourself.`],
    [['kind:kid', 'kid'], `The school has written to {from}, and {from} has put the school's letter in with {from.his} own. {kid} hit a {kid.boy} in the yard. The {kid.boy} had said something about where you are. It was a true thing, {from} writes, and that seems to be what made it worse. {kid} has asked twice when you're writing. {from.He} said that you were busy.`],
    [['kind:kid', 'kid'], `A button fell out of {from}'s letter. It's off {kid}'s coat, and {from} found it in somebody else's yard, under somebody else's window. {kid} won't say what {kid.he} was doing there. {kid.He} won't say much at all these days, and {kid.he} has started coming in by the fire escape. {from} thinks that {kid.he} might listen to you.`],
    ['kind:love', `{from} writes about nothing. The weather, the price of meat, who married whom, the new [catholic?priest|neighbour] who talks too long, the dog. At the end, in smaller letters, fast, like {from.he} had to get it down before {from.he} could stop {from.self}: {from.he} counts the days on the kitchen calendar. There are {pendays} left.`],
    ['kind:love', `{from} has written you the whole of last Sunday, from getting up to going to bed. What was on the stove. Who came, and where they sat. {from.He} has put you in it. You had the chair by the window, and you said that there was too much salt. There are {pendays} days left, and {from.he} has got as far as Monday.`],
    ['kind:love', `It's a short one from {from}, and there's a hair in the envelope that nobody put there. {from.He} has been sleeping on your side of the bed. It's warmer in winter, {from.he} says, and that's the only reason. {from.He} doesn't say how many days there are left. It's {pendays}, and {from.he} knows it as well as you do.`],
  ],
  answers: {
    word: {
      if: 'kind:money',
      say: [['up', `"Get word to {up}. Tonight. Tell {up.him} I said it politely."`], ['!up', `"Get word to the outfit. Tonight. Tell them I said it politely."`]],
      hint: `A message through a guard who carries such things. Your people will be reminded what they promised.`,
      goes: [
        { odds: 0.7, does: [new Owes('you', 'looked_after_family', 10, 'boss')], ends: [`The guard who carries such things carried it. Inside the week a man in a good camel coat came to {from}'s door with three months of envelopes at once, and an apology from somebody important, and a ham. {from} wrote that he had very nice manners. {from.He} did not mention the ham. You knew about the ham anyway.`, `It took nine days. {from} writes that two men came, with all of it, and that one of them mended the back step while the other one counted it out. {from.He} gave them soup. They've asked if they can come on Thursdays.`, `Somebody had been keeping your envelopes in a drawer, and somebody else has explained to him what they were for. {from} has had the lot. {from.He} wants to know why a man {from.he}'d never met should stand in the hall and cry.`] },
        { does: [new Wound('you', 'family_not_looked_after', 14, 'boss'), new Standing(-2)], ends: [`The guard carried it. Nothing came back. Two more months went by before an envelope turned up at {from}'s door, thin, with no apology and no ham. You are writing down, in your head, the name of every man who forgot. It is a long evening, and you have a lot of paper.`, `The message went out, and the guard who took it says that somebody read it, and folded it, and asked him how you were eating. That was all. {from} has found some more sewing. An envelope came in the end, and half of it was in ones.`] },
      ],
    },
    own: {
      if: 'kind:money', cost: 'cost', say: `"Tell {from.him} where the coffee can is. {from.He} knows the one."`, hint: `{cost} from your own savings. Quietly.`,
      does: [new Bond('from', 'was_there', 8)],
      ends: `You wrote it in the code you agreed on {pennight}: the coffee can, behind the boiler, the one with the Chock full o' Nuts label. {from}'s next letter was five pages, cheerful all the way through, and the envelopes from your people started again the next month, for reasons nobody explained and everybody understood.`,
    },
    write: {
      if: ['kind:kid', 'kid'], say: `"I'll write to {kid} myself. Tonight."`, hint: `A letter from prison. Children keep those.`,
      does: [new Bond('kid', 'told_truth', 14)],
      ends: [`You wrote six pages to {kid}, the longest letter of your life, and you spelled two words wrong and let them stand. You told {kid.him} the truth about why you are where you are, some of it, and what you want for {kid.him}, all of it. {from} writes that {kid} keeps it under {kid.his} mattress and has been out of trouble since. Mostly. There was a window, but it was a small window.`, `You didn't know how to start, so you started with what you'd had for dinner. By the third page you'd got to it. {kid} has written back. It's four lines, and one of them is about a dog, and {kid.he} has signed it with {kid.his} whole name.`, `You told {kid} about the first thing that you ever stole, and what it had cost you, and it came to five pages. {from} says that {kid.he} read it standing up in the hall with {kid.his} coat on. {kid.He} has been in by nine since then.`],
    },
    uncle: {
      if: ['kind:kid', 'kid'], hint: `Somebody outside does what you cannot.`,
      say: [['bro', `"Tell my brother to take the kid in hand. Not too hard."`], ['!bro', `"Tell somebody to take the kid in hand. Not too hard."`]],
      goes: [
        { when: 'bro', does: [new Bond('kid', 'raised_me', 10, 'bro'), new Owes('you', 'looked_after_family', 10, 'bro')], ends: `Your brother {bro} took {kid} to the fights, and to work with him on Saturdays, and once, when it was needed, behind the garage for a conversation with one ear involved. {from} writes that the {kid.boy} has started calling {bro} by your old nickname, the one you hated.` },
        { ends: `There is no brother to send. {from} writes that {kid} is staying out later. You read the letter four times and lie on the bunk looking at the ceiling, which is all a [a man?man|woman] can do in here. It is the entire point of the place.` },
      ],
    },
    pages: {
      if: 'kind:love', say: `(Write back. Everything you cannot say on visiting day.)`, hint: `Ten pages, mostly crossed out, the rest true.`,
      does: [new Bond('from', 'was_there', 10)],
      ends: [
        ['catholic', `You wrote ten pages and tore up eight. The two you sent, {from} wrote back, {from.he} keeps in {from.his} prayer book, between the Saint Anthony card and [a father buried?the one from your father's funeral|a receipt for candles]. {from.He} did not say which two. You can guess.`],
        `Four pages, both sides, and the last one round the edges. {from} wrote back that {from.he} had read it on the stairs, and then on the bus, and had gone three stops too far.`,
        `You put down all of it, and it looked foolish, and you sent it. {from}'s answer came inside the week. {from.He} has asked for another one, and could you write a bit bigger.`,
        ['!catholic', `You wrote ten pages and tore up eight. The two you sent, {from} wrote back, {from.he} keeps in {from.his} best drawer, on top of [a father buried?the notice of your father's funeral|a receipt for candles]. {from.He} did not say which two. You can guess.`],
      ],
    },
    short: {
      if: 'kind:love', say: `(Write back one word: "Soon.")`, hint: `One word. It is what you have.`,
      ends: [`"Soon," you wrote, and nothing else, and sent it. {from} wrote back the same word, in {from.his} best handwriting, underlined with a ruler.`, `It took you two evenings to get it down to the one word. {from} keeps it on the shelf over the sink. {from.He} has told people that you've never been much of a writer.`, `“Soon,” you wrote. {from} wrote back to ask if that was a promise or the weather.`],
    },
  },
});

// ---------------------------------------------------------------- visiting day
/** The man who comes from the outfit: whoever is over him, if he is at large, and failing that one of the chairs, or anybody. */
class Caller extends PersonPart {
  constructor() { super({ optional: true, sex: 'm', age: [16, 120] }); }
  protected pool(c: Ctx): Iterable<Person> {
    const p = me(c); if (!inLife(p)) return [];
    const up = above(c.w, p), q = up && !isJailed(c.w, up) ? up : crew(c.w, p, (z) => z.rank === 'underboss' || z.rank === 'consigliere')[0] ?? crew(c.w, p)[0];
    return q ? [q] : [];
  }
}
// On the Yard page there is one chair, and he chooses who has it (pen/home.ts), so there is no letter.
addFacts(new Fact('visitors not of his choosing', ({ w }) => !w.player.pen?.visits));

const under14 = (c: Ctx) => me(c).children.filter((id) => isAlive(c.w.people[id]) && age(c.w, c.w.people[id]) < 14).length;

const visitingDay = scene('visiting_day', {
  mood: 'warm', size: 0.35,
  formula: EVENT,
  stamp: 'VISITING DAY', every: 12, weight: 2, needs: ['visitors not of his choosing'],
  cast: {
    wife: new Spouse({ optional: true }),
    man: new Caller(),
    boss: new Boss(),
    kids: new NotePart((c) => { const n = under14(c); return n === 0 ? 'none' : n === 1 ? 'one' : 'more'; }),
    v: new NotePart(({ rng }) => rng.int(0, 1)),
  },
  title: `Visiting day`,
  words: [
    [['!wife', 'man'], `Visiting day. Every [a man?man|woman] on the tier has somebody coming. A mother, a [a man?girl|fellow], a brother-in-law who brings a sermon, a lawyer at least. {gran} used to come, before. Today {man.name} from the outfit has put {man.his} name on the list, with a message {man.he} will not trust to a letter and a hat {man.he} will not take off.`],
    [['!wife', '!man'], `Visiting day. Every [a man?man|woman] on the tier has somebody coming. A mother, a [a man?girl|fellow], a brother-in-law who brings a sermon, a lawyer at least. {gran} used to come, before. Nobody put your name on the list this month, and nobody will. The chaplain, who sees the [a man?men|women] nobody sees, sits down across the glass anyway and asks if you need anything. He has a peppermint. He gives you the peppermint.`],
    [['wife', 'kids:none'], `Visiting day. {wife} is coming on the bus, two hours each way, alone, in the good coat, the one for funerals and the bank. There is a sheet of glass and a telephone and twenty minutes.[man? {man.name} from the outfit has also asked to come, the same day, with a message.|]`],
    [['wife', 'kids:one'], `Visiting day. {wife} is coming on the bus, two hours each way, with the child, who has been told you are working on a big job upstate. There is a sheet of glass and a telephone and twenty minutes.[man? {man.name} from the outfit has also asked to come, the same day, with a message.|]`],
    [['wife', 'kids:more'], `Visiting day. {wife} is coming on the bus, two hours each way, with the children, who have been told you are working on a big job upstate. There is a sheet of glass and a telephone and twenty minutes.[man? {man.name} from the outfit has also asked to come, the same day, with a message.|]`],
    ['wife', `Visiting day. {wife} wrote that {wife.he} is coming, that {wife.he} has something to tell you, that it isn't bad, and that you are not to worry. You have been worrying for a week. You have worn a groove in the floor. Your cellmate has asked you to worry somewhere else.[man? {man.name} from the outfit has also asked to come, the same day.|]`],
  ],
  answers: {
    family: {
      if: 'wife',
      say: [['man', `"The twenty minutes are {wife}'s. The other man can come next month."`], ['!man', `"The twenty minutes are {wife}'s. All twenty."`]],
      hint: [['man', `The family gets all of you. The message waits.`], ['!man', `The family gets all of you.`]],
      does: [new Bond('wife', 'was_there', 10), new Bond(young(14), 'was_there', 6)],
      ends: [
        ['kids:none', `For twenty minutes there was nothing in the world but the glass and the greasy telephone and {wife}'s face. When the guard called time {wife} put {wife.his} hand flat on the glass, and you put yours on the other side, the way everybody does, the way you swore you never would. The guard looked at the ceiling. Even he has a mother.`],
        ['!kids:none', `For twenty minutes there was nothing in the world but the glass and the greasy telephone and {wife}'s face. [kids:one?The child|The youngest] pressed a drawing to the glass: the house, with you in the window, and a dog you do not own. When the guard called time {wife} put {wife.his} hand flat on the glass, and you put yours on the other side, the way everybody does, the way you swore you never would. The guard looked at the ceiling. Even he has a mother.`],
      ],
    },
    chaplain: {
      if: ['!wife', '!man'], say: `"Sit down, [catholic?Father|Chaplain]. Talk to me."`, hint: `Nobody else is coming. A [a man?man|woman] can say a good deal to a [catholic?priest|chaplain].`,
      does: [new Name('honour', 1)],
      ends: `The chaplain brought nothing and asked for nothing, which in that building is a luxury. He listened the whole twenty minutes, and said he would be back next month, and was. Some of the [a man?men|women] on the tier think less of you for it. Most think more. One of them asked the chaplain to put in a word for [a man?him|her] with the Lord, and the chaplain said he would put in several.`,
    },
    business: {
      if: 'man', say: `"Business first. It can't wait."`, hint: `You hear the message. Your family gets what is left of the twenty minutes.`,
      does: [new Standing(2), new Slight('wife', 'put_family_first', 2)],
      goes: [
        { when: 'boss', odds: 0.5, does: [new Esteem('boss', 'stood_up', 6)], ends: `{man} had four minutes and used three of them. There will be a seat for you when you come out, {man.he} says, if you go on as you are going. You understood all of it. {man.He} did not touch the telephone with {man.his} bare hand.[wife? {wife} got the last sixteen minutes, and talked about the weather, and you both pretended that was what you wanted to talk about.|]` },
        { ends: `{man} had a question, not a message. Who, outside, knows about the thing in the spring. You gave {man.him} a name, and {man.he} wrote it on {man.his} cuff, and you realised you had never once seen {man.him} write on paper.[wife? {wife} got what was left of the twenty minutes, and you could watch {wife.him} doing the arithmetic.|]` },
      ],
    },
    nokids: {
      if: ['wife', '!kids:none'],
      say: [['kids:one', `"Tell {wife} not to bring the child here. Ever."`], ['kids:more', `"Tell {wife} not to bring the children here. Ever."`]],
      hint: `They will not see you behind glass. They will not see you at all.`,
      does: [new Slight('wife', 'not_there', 6), new Slight(young(14), 'not_there', 8)],
      ends: [
        ['kids:one', `{wife} came alone after that, every month, and did not argue, and brought photographs. The child is getting taller in the photographs. The child has stopped asking when you are coming home, {wife} says. You can't tell if that is better. You look at the pictures till the corners curl.`],
        ['kids:more', `{wife} came alone after that, every month, and did not argue, and brought photographs. The children are getting taller in the photographs. They have stopped asking when you are coming home, {wife} says. You can't tell if that is better. You look at the pictures till the corners curl.`],
      ],
    },
    skip: {
      if: ['wife', '!man'], say: `"Tell {wife} to save the bus fare this month."`, hint: `It costs {wife} two days and the good coat. It costs you the twenty minutes.`,
      does: [new Slight('wife', 'not_there', 4)],
      ends: `{wife} wrote back that {wife.he} understood. {wife.He} said nothing else, and the letter was one page, and the one page was mostly margin.`,
    },
    cell: {
      if: ['!wife', '!man'], say: `(Stay on the tier. Let the day go by without you.)`, hint: `Visiting day is for the [a man?men|women] who have somebody.`,
      ends: `You stayed on the tier. Down the corridor the other [a man?men|women] came back from the visiting room one at a time, quiet, and ate their dinners without a word. A [a man?man|woman] two cells down was playing solitaire with the same four cards. You were not the only one who stayed behind.`,
    },
  },
});

export const HOME_CARDS = [letterHome, visitingDay];
