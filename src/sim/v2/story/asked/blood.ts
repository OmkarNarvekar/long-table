// Will he find out? Somebody near the player has buried one of their own, and whoever did it is near him too. Or it was him.
import { Bond, Dread, Esteem, Heat, Name, Slight, Wound } from '../../../cards/results';
import { PersonPart } from '../../../directors/parts';
import { closeKin, isAlive } from '../../../world';
import type { Stage } from '../../../cards/stage';
import { me, P } from '../../kit';
import { by, DeadPart, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Dies, Talk } from '../../scenes/results';
import { did, from, question, ready, somebody, stands } from '../kit';

const at = (so: Record<string, unknown>, k: string) => Number(so[k] ?? -1);
const turn = new Then('near', [50, 100]);
/** Peace of a kind: what was between them counts for less. */
const eases = (s: Stage) => { const r = s.w.rels[`${s.n('who')}>${s.there('hand') ? s.n('hand') : s.you.id}`]; for (const m of r?.mems ?? []) if (m.kind === 'wound' || m.kind === 'betrayal') m.w *= 0.3; };
export const BLOOD = question('blood', {
  name: 'Will they find out?', about: 'Somebody you know wants to know who killed one of their own. You know who did.',
  ask: 'Will {who} find out who killed {dead}?', tip: 'Somebody near you has lost one of their own, and whoever did it is near you too, or is you. You can tell them, lie, or keep them looking the wrong way. It ends with somebody knowing.',
  rests: 6, first: 'asks', near: { asks: 1, wrong: 2, photo: 3, knows: 4, sits: 4, gone: 4 },
  suits: (c, x) => (x.knot?.k === 'blood' && x.knot.who === x.who.id && ready(c, x.who) ? 7 : 0),
  given: (_c, x) => ({ dead: x.knot!.dead!, ...(x.knot!.other !== undefined ? { hand: x.knot!.other } : {}) }),
  cast: {
    dead: new DeadPart((p, { w }) => p.killer !== undefined && p.killer >= 0 && isAlive(P(w, p.killer)) && closeKin(w, p).some((q) => isAlive(q) && q.id !== p.killer && q.id !== me(w).id)),
    who: somebody({ also: (p, { w }, so) => { const d = w.people[at(so, 'dead')]; return !!d && p.id !== d.killer && closeKin(w, d).includes(p); } }),
    hand: new PersonPart({ optional: true, anywhere: true, age: [0, 120], also: (p, { w }, so) => w.people[at(so, 'dead')]?.killer === p.id }), from: from(),
  },
  later: { fee: sum(110) },
  doors: { near: (s) => (did(s, 'asks:tell') ? 'knows' : did(s, 'photo') ? (stands(s) >= 14 ? 'sits' : 'knows') : did(s, 'wrong') ? 'photo' : 'wrong') },
  chapters: {
    asks: {
      stamp: 'A QUESTION', art: 'table', mood: 'tense', size: 0.55, title: ['You knew everybody', 'It\'s about {dead}'], with: ['who'],
      words: [
        `{who.name} has asked if you've got a minute. It's about {dead.name}. People have been kind, {who.he} says, and there's been a lot of soup, and nobody will look at {who.him}. Somebody knows who did it. You always knew everybody.\n\n[hand? It was {hand.name}. You had it from somebody who was there.|It was you.]`,
        `It would have been {dead.name}'s birthday. {who.name} has come to ask you to light a candle, and while it's catching {who.he} asks if you ever heard who did it.\n\n[hand? You did hear. It was {hand.name}, who held the door for both of you on the way in.|You've got the match in your hand. It was you.]`,
      ],
      answers: {
        tell: { say: [['hand', `"It was {hand.name}."`], `"It was me."`], hint: [['hand', `{who.He}'d know what to do with it. You wouldn't be able to take it back.`], `{who.He} might thank you for it, in a year. {who.He} might not need a year.`], does: [new Bond('who', 'v2_q_told_me', 16), new Name('honour', 6), new Then('near', [8, 20])], ends: `{who.He} asks you to say it again, and you do. "Thank you," says {who}, and goes to find {who.his} coat. {who.He} has got it on.` },
        lie: { say: `"Nobody ever heard. I asked."`, hint: `{who.He}'d believe you for now. It'd be worse later.`, does: [new Esteem('who', 'v2_q_i_asked', 6), turn], ends: `{who} nods for some time. "If you don't know," {who.he} says, "then I suppose that nobody does." {who.He} squeezes your arm. That's the part that you'll remember.` },
        wrong: { say: `Say that you heard it was somebody from out of town.`, hint: `It goes by your cunning. Somebody who's looking in the wrong place doesn't stop looking.`, goes: [{ odds: by('cunning', 0.45), does: [new Esteem('who', 'v2_q_i_asked', 9), new Then('near', [90, 150])], ends: `{who.He} wants to know which town. You say one. {who.He} writes it on the back of {who.his} hand, and looks up the trains.` }, { does: [new Slight('who', 'v2_q_out_of_town', 9), new Then('near', [30, 60])], ends: `{who.He} wants to know which town. You say one, a second too late. {who} looks at you, and then at the candle, and says that {who.he} has an aunt there.` }] },
      },
    },
    wrong: {
      stamp: 'THE WRONG MAN', art: 'street', mood: 'dark', size: 0.5, title: 'Somebody has to have done it', with: ['who'], meets: ['fee'],
      words: `{who.name} has decided that it was a man called the Dutchman, who sells ladders. He had words with {dead} once, about a ladder. He has never hurt anybody. He's been followed home three times this week, and he has asked the priest what he's done.\n\n{who} has bought a pistol. {who.He} showed it to you, to ask if it was a good one.`,
      answers: {
        stop: { say: `"It wasn't him. I'd swear to it."`, hint: `{who.He}'d ask you how you know.`, does: [new Slight('who', 'v2_q_how_know', 7), new Then('near', [30, 70])], ends: `"How do you know?" says {who}. You say that you can tell. {who.He} puts the pistol back in the bag with the onions. {who.He} looks at you the whole time that {who.he}'s doing it.` },
        ladder: { say: `Send the Dutchman to the seaside. {fee}.`, cost: 'fee', booked: 'a holiday for a man with ladders', hint: `He'd live. {who} would take it for proof.`, does: [new Then('near', [60, 110])], ends: `He's never seen the sea. He sends you a picture of it, and has written underneath how high he thinks it is. "You see?" {who} says. "He ran."` },
        gun: { say: `Tell {who.him} that it's a bad one, and keep it.`, hint: `{who.He}'d be grateful, and would get another.`, does: [new Bond('who', 'v2_q_kept_gun', 9), new Then('near', [50, 90])], ends: `You say that it would take {who.his} hand off. {who.He} thanks you for telling {who.him}. Since you know about such things, {who.he} says, which would you have used?` },
      },
    },
    photo: {
      stamp: 'WHAT SOMEBODY KEPT', art: 'envelope', mood: 'tense', size: 0.6, title: 'Somebody kept the coat', with: ['who'], meets: ['fee'],
      words: `There's a tailor who did {dead}'s mending, and never knew what to do with the coat. He has given it to {who.name}. There's something in the lining: a matchbook, with a time on it, in handwriting.\n\n{who} has brought it to you, because you're good at hands. [hand? You know whose it is. You've had Christmas cards from {hand.name} for years.|It's yours. You were always going to be at that corner at ten.]`,
      answers: {
        burn: { say: `Strike one of the matches, and let the whole book go.`, hint: `It'd be an accident. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.35), does: [new Slight('who', 'v2_q_matchbook', 6), turn], ends: `It goes up in one go, and you drop it in the sink, and swear. {who} puts your fingers under the tap. {who.He} holds them there for longer than {who.he} needs to.` }, { does: [new Wound('who', 'v2_q_matchbook', 20), new Then('knows', [10, 25])], ends: `They're damp. You strike three. {who} holds out a hand for the matchbook, and you give it back, and {who.he} looks at the time, and the handwriting, and your thumb.` }] },
        help: { say: `"Let me keep it. I'll ask."`, hint: `{who.He}'d trust you with it. You'd have to come back with something.`, does: [new Bond('who', 'v2_q_trusts_coat', 10), turn], ends: `{who} gives you the coat as well. It's still got a good smell of cigars. It hangs in your hall, and you start using the back door.` },
        say: { say: [['hand', `"That's {hand.name}'s hand."`], `"That's my hand."`], hint: `There isn't a good time. There are worse ones.`, does: [new Bond('who', 'v2_q_told_me', 10), new Name('honour', 5), new Then('knows', [5, 15])], ends: `{who} turns the matchbook over, and reads the name of the restaurant. "The soup was good there," {who.he} says. {who.He} puts it in {who.his} glove, and does up the button, and it takes {who.him} three goes.` },
      },
    },
    knows: {
      stamp: 'TEN O\'CLOCK', art: 'door', mood: 'dark', size: 0.9, title: ['{who} knows', 'The same corner, at ten'], with: ['who'], meets: ['fee'],
      words: [['hand', `{who.name} knows. {who.He} has had {who.his} hair cut, and paid what {who.he} owed at the grocer's. {hand.name} is at supper, two streets from here, with {hand.his} back to the window. {who} is on your step with a bag of onions.\n\n"You could have said," says {who}. "I only came so that you'd know it's tonight."`], `{who.name} knows. {who.He} is in your kitchen, at ten o'clock, with a bag of onions on {who.his} knee and one hand in it. {who.He} let {who.self} in. You gave {who.him} a key, the winter that {dead} died.\n\n"You lit the candle," says {who}.`],
      answers: {
        let: { say: [['hand', `Stand aside.`], `Sit down, and put both hands on the table.`], hint: [['hand', `{hand.name} would be dead by eleven. {who} would be yours, or nobody's.`], `{who.He}'d have to decide. You'd see what you've been worth.`], goes: [
          { when: 'hand', does: [new Dies('hand', 'shot', 'who', { place: 'at supper', reason: 'somebody who was never forgotten' }), new Bond('who', 'v2_q_stood_aside', 24), new Heat(5)], ends: `{who.He} comes back at twenty past ten, and the onions have gone. {who.He} asks if {who.he} could wash {who.his} hands. Then {who.he} sits down where {who.he} sat when {who.he} first asked you, and has the soup.` },
          { when: (s) => stands(s) >= 4, does: [eases, new Esteem('who', 'v2_q_both_hands', 20), new Name('honour', 10)], ends: `It's a very old pistol, and it shakes, and then it's on the table, between the salt and the bread. "I was so fond of you," says {who}. {who.He} leaves you the key. {who.He} leaves the onions, too, and you can't throw them away, and in the end they grow.` },
          { does: [new Wound('who', 'v2_q_the_candle', 40), (s) => { s.you.health = Math.max(6, s.you.health - 45); }, new Heat(6)], ends: `It's very loud, in a kitchen. {who} seems as surprised as you are. {who.He} fetches a towel. It's {who.he} who sends for the doctor, and {who.he}'s gone by the time he comes.` },
        ] },
        pay: { say: [['hand', `Keep {who.him} talking, and send word to {hand.name}.`], `"It was one of us or the other. I'd do it again, and I'd be sorry again."`], hint: [['hand', `You'd have to choose one of them some time. {who} would know by morning which.`], `It goes by your presence. Some people only want to hear it.`], goes: [
          { when: 'hand', does: [new Wound('who', 'v2_q_sent_word', 38), new Bond('hand', 'v2_q_word_at_supper', 30)], ends: `{hand} leaves by the kitchen, with {hand.his} napkin still on. {who} stands in the street and looks through the window at a plate of veal with the steam coming off it. Then {who.he} looks up the road, at your house.` },
          { odds: by('presence', 0.3), does: [eases, new Dread('who', 'v2_q_both_hands', 8), new Name('honour', 6)], ends: `"There was always the temper," says {who}, after a time. "I was the one who mended the doors." {who.He} gets up, and takes {dead}'s photograph down from your shelf, and puts it in with the onions.` },
          { does: [new Wound('who', 'v2_q_do_it_again', 44), new Talk(0, -4)], ends: `"Again," says {who}. {who.He} gets up, and {who.he} says it once more in the doorway. By the end of the week there's nobody in that family, down to the smallest, who'd sell you a loaf.` },
        ] },
        money: { say: `Offer what there is. {fee}, every year, for the family.`, cost: 'fee', booked: 'the first year', hint: `It's been done before. It's never been done without somebody hating it.`, does: [eases, new Slight('who', 'v2_q_every_year', 14), new Esteem('who', 'v2_q_every_year', 8)], ends: `{who} counts it, which you hadn't expected. "{dead} would have asked for more," {who.he} says. {who.He} nearly smiles. {who.He} takes it every year, on the day, and never once sits down.` },
      },
    },
    sits: {
      stamp: 'SUNDAY', art: 'table', mood: 'warm', size: 0.7, title: 'I know, you know', with: ['who'],
      words: `{who.name} has come to dinner, as {who.he} does. {who.He} waits until the plates have gone. "I know who it was," {who.he} says. "I've known for months. I kept waiting for you to tell me."\n\n{who.He} has brought {dead}'s coat. "You've been good to me," says {who}. "I've been trying to work out if that's why."`,
      answers: {
        yes: { say: `"At first it was."`, hint: `It's the truth, and it's all that you've got.`, does: [new Bond('who', 'v2_q_at_first', 40), eases, new Name('honour', 8)], ends: `{who} nods. {who.He} asks you to try the coat on. It's short in the arms. {who.He} gets the pins out of {who.his} bag, and kneels down, and starts on the sleeves with {who.his} mouth full, so that neither of you has to talk.` },
        no: { say: `"No. Never."`, hint: `{who.He}'d like to believe it.`, does: [new Slight('who', 'v2_q_never_why', 12), new Esteem('who', 'v2_q_never_why', 9)], ends: `{who} thinks about it. "That's a pity," says {who}. "I'd have understood it, the other way." {who.He} comes again next Sunday, and sits one chair further down.` },
        open: { say: `Ask {who.him} what {who.he} wants done.`, hint: `You'd have to do it.`, goes: [{ when: 'hand', does: [new Bond('who', 'v2_q_what_you_want', 26), new Wound('hand', 'v2_q_sent_to_grave', 10), new Name('honour', 4)], ends: `{who} wants {hand.name} to go to the grave once a year and stand there. That's all. You see to it. The first year {hand.he} stands there for a minute, in the rain. By the third year {hand.he} has started to bring a chair.` }, { does: [new Bond('who', 'v2_q_what_you_want', 26), new Name('honour', 6)], ends: `{who} wants you to go to the grave once a year and stand there. That's all. The first time you stay for a minute. By the third year you've started to bring a chair.` }] },
      },
    },
    gone: { stamp: 'A CANDLE', art: 'church', mood: 'plain', size: 0.35, title: 'Nobody is asking now', words: `[who? {who.name} is somewhere that {who.he} can't ask anybody anything, and it may be years.|{who.name} is dead, and never found out about {dead}.] [hand? {hand.name} sent a wreath. It was a very large one.|You're the only one left who knows.]`, answers: { light: { say: `Light a candle for the two of them.`, hint: `It's what was asked for.`, does: [new Name('honour', 3)], ends: `You've got a matchbook on you. You look at it for a minute, and borrow somebody else's.` }, go: { say: `Go home.`, hint: `There isn't a question any more.`, ends: `You sleep quite well. You'd thought that you wouldn't.` } } },
  },
  memories: {
    v2_q_told_me: '{you} asked {who} a question in {yr} that nobody else would answer.', v2_q_i_asked: '{who} told {you} in {yr} that nobody had ever heard who did it.', v2_q_out_of_town: '{who} named a town in {yr}, a second too late.', v2_q_how_know: '{who} swore to {you} in {yr} that it wasn\'t the man with the ladders, and couldn\'t say why.',
    v2_q_kept_gun: '{who} took a pistol away from {you} in {yr}, and said that it was a bad one.', v2_q_matchbook: '{who} struck a match in {yr} from a book that {you} had asked about.', v2_q_trusts_coat: '{you} left a dead relative\'s coat with {who} in {yr}.', v2_q_stood_aside: '{who} stood aside on a doorstep in {yr}, and had the soup on when {you} came back.',
    v2_q_both_hands: '{who} put both hands on a kitchen table in {yr}, and {you} put a pistol there.', v2_q_the_candle: '{who} lit a candle with {you} for somebody that {who} had killed. {you} found out in {yr}.', v2_q_sent_word: '{who} sent word in {yr} to the one that {you} had waited years for.', v2_q_word_at_supper: '{who} sent {you} word in {yr}, in the middle of supper.',
    v2_q_do_it_again: '{who} told {you} in {yr} that it would be done again.', v2_q_every_year: '{who} has paid {you} every year since {yr}, for somebody who was dead.', v2_q_at_first: '{you} asked {who} a question over dinner in {yr}, and {who} said "At first it was."', v2_q_never_why: '{you} asked {who} a question over dinner in {yr}, and didn\'t believe the answer.',
    v2_q_what_you_want: '{who} asked {you} in {yr} what {you} wanted done, and did it.', v2_q_sent_to_grave: '{who} has made {you} stand at a grave every year since {yr}.',
  },
  after: (_s, e) => ({ let: '{who.name} found out who killed {dead.name}, and it was finished at ten o\'clock.', pay: '{who.name} found out who killed {dead.name}, and {you} had known.', money: '{you} paid {who.name}\'s family every year, for {dead.name}.', yes: '{who.name} had known for months who killed {dead.name}, and came to dinner all the same.', no: '{who.name} asked {you} one question about {dead.name}, and moved down a chair.', open: 'Every year somebody stood at {dead.name}\'s grave, because {who.name} had asked for it.' } as Record<string, string>)[e],
});
