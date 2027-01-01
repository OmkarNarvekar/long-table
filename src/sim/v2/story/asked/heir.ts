// What did he leave you? Somebody who had the house before him never settled something, and whoever it was with has waited.
import { Bond, Esteem, Name, Owes, Slight, Standing, Wound } from '../../../cards/results';
import { NotePart } from '../../../directors/parts';
import type { Stage } from '../../../cards/stage';
import { me } from '../../kit';
import { by, DeadPart, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Talk } from '../../scenes/results';
import { did, from, question, somebody, stands } from '../kit';
import { leftTo } from '../left';

/** What they held against the one before, and have been holding against the house. */
const lets = (s: Stage) => { for (const m of s.w.rels[`${s.n('who')}>${s.you.id}`]?.mems ?? []) if (m.inherited && m.kind !== 'bond' && m.kind !== 'debt') m.w *= 0.25; };
export const HEIR = question('heir', {
  name: 'What did they leave you?', about: 'Something that was never settled, by whoever had the house before you.',
  ask: 'What did {before} leave you to settle with {who}?', tip: 'The one who had the house before you left something open with {who}, and it has come to you with the furniture. You can settle it, or find out how it would have gone.',
  rests: 5, first: 'comes', near: { comes: 1, desk: 2, asks: 3, square: 4, sour: 4, gone: 4 },
  suits: (c, x) => (leftTo(c.w).some((d) => d.who === x.who.id) ? 9 : 0),
  given: (c, x) => { const d = leftTo(c.w).find((q) => q.who === x.who.id); return d && { before: d.you, what: d.ask }; },
  cast: { who: somebody(), before: new DeadPart((p, { w }) => p.id !== me(w).id), what: new NotePart(() => 'Will it ever be settled?'), from: from() },
  later: { fee: sum(180) },
  doors: { end: (s) => (did(s, 'desk:burn') && stands(s) < 10 ? 'sour' : stands(s) <= -8 ? 'sour' : 'square') },
  chapters: {
    comes: {
      stamp: 'WITH THE FURNITURE', art: 'door', mood: 'plain', size: 0.5, title: ['{who} has waited a decent time', 'It\'s about {before}'], with: ['who'],
      words: [
        `{who.name} has waited a decent time, and now {who.he}'s on your step. It's about {before.name}. There was something between the two of them that was never finished. People used to ask about it. "{what}" they'd say, and then somebody would look at the clock.\n\n"I suppose that it's you now," says {who}.`,
        `You've got {before.first}'s chair, and the clock, and a coat that nearly fits. This morning you've got {who.name} as well. {who.He} looks at the coat for a moment.\n\n"{before} and I had something to settle," {who.he} says. "I thought that one of us would do it. I'd never thought it would be this one."`,
      ],
      answers: {
        ask: { say: `Ask {who.him} in, and ask {who.him} to tell it.`, hint: `You'd hear one side of it. There isn't anybody to give you the other.`, does: [new Esteem('who', 'v2_q_asked_in', 10), new Then('desk', [20, 50])], ends: `It takes the evening. {before} isn't in it much like anybody that you knew. In {who}'s story {before.he}'s quick, and funny, and late. You'd like to have met {before.him}.` },
        mine: { say: `"It's mine now. What do you want?"`, hint: `It'd be quick. It hasn't been quick so far.`, does: [new Then('desk', [20, 50])], ends: `"I don't know," says {who}. It seems to come as news to {who.him}. "I've only ever thought about the first part, where I come to the door."` },
        not: { say: `"That died with {before}."`, hint: `It didn't.`, does: [new Slight('who', 'v2_q_died_with', 12), new Then('desk', [30, 60])], ends: `{who} nods, and puts {who.his} hat on. "You've got the same way of standing there," {who.he} says.` },
      },
    },
    desk: {
      stamp: 'THE BOTTOM DRAWER', art: 'envelope', mood: 'tense', size: 0.55, title: 'It was never posted', with: ['who'],
      words: `There's a letter in the bottom drawer, under the cheque stubs. It's in {before.name}'s hand, and it's to {who.name}. It was never posted. It's been started four times.\n\nYou've read it. {before.He} says sorry, more or less, in the third one. In the fourth {before.he} has taken it out again.`,
      answers: {
        give: { say: `Give {who} all four.`, hint: `{who.He}'d have the sorry. {who.He}'d have the fourth one, too.`, does: [new Bond('who', 'v2_q_all_four', 16), new Name('honour', 5), new Then('end', [40, 80])], ends: `{who} reads them in order, standing up. At the third one {who.he} sits down. {who.He} doesn't finish the fourth. {who.He} asks if {who.he} could keep that one, out of all of them.` },
        third: { say: `Give {who.him} the third one.`, hint: `It's true. It's only not the last thing that was true.`, goes: [{ odds: by('cunning', 0.5), does: [new Bond('who', 'v2_q_third_letter', 20), new Name('cunning', 3), new Then('end', [50, 90])], ends: `{who} reads it, and folds it, and puts it inside {who.his} coat. "I always said that {before.he} was sorry," {who.he} says. {who.He} never said so to anybody.` }, { does: [new Slight('who', 'v2_q_third_letter', 10), new Then('end', [30, 60])], ends: `{who} looks at the back, where the fourth one has come through the paper. {who.He} can read that as well, if {who.he} holds it up. {who.He} holds it up.` }] },
        burn: { say: `Burn them, and say nothing.`, hint: `Nobody would know what {before} had wanted. You would.`, does: [new Name('honour', -4), new Then('end', [40, 80])], ends: `They don't want to burn. It's good paper. You stand there with the poker for a quarter of an hour, and every time that you think it's gone there's another word.` },
      },
    },
    square: {
      stamp: 'SETTLED', art: 'table', mood: 'warm', size: 0.75, title: ['What was owed', '{who} has decided'], with: ['who'], meets: ['fee'],
      words: `{who.name} has thought about what {who.he} wants. It took {who.him} some time, {who.he} says, because {who.he} kept wanting it from {before}. {who.He} would like {fee}, for the years. Or {who.he}'d like the chair.\n\nIt isn't worth anything, the chair. It's only that {before} was sitting in it at the time.`,
      answers: {
        chair: { say: `Carry the chair down to the street for {who.him}.`, hint: `You'd have nowhere to sit. That'd be the end of it.`, does: [lets, new Bond('who', 'v2_q_the_chair', 34), new Name('honour', 8), new Talk(2, 3)], ends: `{who} walks home with it on {who.his} back. Half way up the hill you see {who.him} put it down in the road, and sit in it, for a minute or two, with the carts going round. Then {who.he} gets up, and goes on.` },
        money: { say: `Pay the {fee}.`, cost: 'fee', booked: 'something from before', hint: `It would be settled on paper. {who.He} asked for it that way.`, does: [lets, new Esteem('who', 'v2_q_paid_years', 18), new Name('honour', 5)], ends: `{who} writes you a receipt, and makes it out to {before}. You put it in the bottom drawer, where the letters were. It looks right there.` },
        both: { say: `"Come and sit in it whenever you like."`, hint: `You'd have {who.him} on Sundays. You'd have somebody who knew {before.him}.`, does: [lets, new Bond('who', 'v2_q_sundays', 38), new Owes('who', 'v2_q_sundays', 8), new Name('generosity', 5)], ends: `{who.He} comes that Sunday, and the next. {who.He} tells you what {before} was like at your age. {before.He} was hopeless, apparently. It's the best news that you've had since you got the house.` },
      },
    },
    sour: {
      stamp: 'NOT SETTLED', art: 'street', mood: 'dark', size: 0.8, title: ['{who} isn\'t waiting any more', 'You\'ll do'], with: ['who'], meets: ['fee'],
      words: `{who.name} has stopped waiting. {who.He} has told the whole story, at last, to everybody, and it's a good one. It has {before.name} in it, and you, and you come out of it as the same person in the same coat. Two people have already moved their money.\n\n{who.He}'s across the road now. {who.He} wants you to come down.`,
      answers: {
        down: { say: `Go down, and say what's true of it in front of them.`, hint: `It goes by your presence. Some of it's true.`, goes: [{ odds: by('presence', 0.4), does: [lets, new Esteem('who', 'v2_q_in_the_road', 18), new Name('honour', 12), new Talk(3, 5)], ends: `You say it, in the road. {before} did that, and {before.he} was wrong, and {before.he} knew it. A window goes up. {who} had another hour of it ready. {who.He} stands there with {who.his} mouth open, and then {who.he} shuts it, and somebody starts to clap, and is told to stop.` }, { does: [new Wound('who', 'v2_q_in_the_road', 14), new Standing(-6)], ends: `You say it, in the road, and nobody can hear you for a cart. {who} puts a hand to {who.his} ear. They laugh. You've got the coat on. You hadn't noticed.` }] },
        fight: { say: `Send somebody to move {who.him} along.`, hint: `It's what {before} would have done.`, does: [new Wound('who', 'v2_q_moved_along', 30), new Name('menace', 8), new Standing(3)], ends: `{who} doesn't put up a fight. "There," {who.he} says, to the whole street, with {who.his} arms held out. "There. What did I tell you?" {who.He} looks almost happy. {who.His} children are watching, or somebody's are. One of them has started to count your windows.` },
        pay: { say: `Send down {fee}, and the coat.`, cost: 'fee', booked: 'something from before', hint: `It'd cost you. You'd be cold.`, does: [lets, new Slight('who', 'v2_q_and_the_coat', 6), new Name('generosity', 5), new Standing(-2)], ends: `{who} puts on the coat, across the road, and turns round in it, so that you can see. It fits {who.him} much better than it did you. {who.He} walks off in it, and for a second it's {before}, going to the corner for cigars.` },
      },
    },
    gone: { stamp: 'BOTH OF THEM', art: 'church', mood: 'plain', size: 0.35, title: 'They can settle it themselves', words: `[who? {who.name} has gone away, and it may be years. {who.He} sent word that it would keep. It's kept this long.|{who.name} is dead, and so is {before.name}. They've put them in the same row. There's one place between them.]`, answers: { leave: { say: `Leave it.`, hint: `It isn't yours any more. It never was, really.`, does: [new Name('honour', 2)], ends: `You keep the coat. You've had the sleeves let down.` } } },
  },
  memories: {
    v2_q_asked_in: '{who} asked {you} in, in {yr}, and wanted to hear it.', v2_q_died_with: '{who} told {you} in {yr} that it had died with the last one.', v2_q_all_four: '{who} gave {you} four letters in {yr} that had never been posted.', v2_q_third_letter: '{who} gave {you} a letter in {yr}, out of a drawer. There had been others.', v2_q_the_chair: '{who} carried a chair down to the street for {you} in {yr}.',
    v2_q_paid_years: '{who} paid {you} for some years that had been somebody else\'s, in {yr}.', v2_q_sundays: '{who} gave {you} a chair for Sundays, in {yr}.', v2_q_in_the_road: '{who} came down into the road in {yr}, and said what was true.', v2_q_moved_along: '{who} had {you} moved along in {yr}, in front of everybody.', v2_q_and_the_coat: '{who} sent {you} a coat in {yr}.',
  },
  after: (_s, e) => ({ chair: '{who.name} walked up the hill with {before.name}\'s chair, and it was settled.', money: '{you} paid {who.name} for what {before.name} had left undone.', both: '{who.name} came every Sunday, and sat in {before.name}\'s chair.', down: '{you} stood in the road and answered to {who.name} for {before.name}.', fight: '{you} did to {who.name} what {before.name} would have done.', pay: '{you} sent {who.name} a coat that had been {before.name}\'s.' } as Record<string, string>)[e],
});
