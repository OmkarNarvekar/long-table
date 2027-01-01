// How far will he go? Somebody near the player is good at it, and has begun to notice.
import { Bond, Dread, Esteem, Heat, Learns, Name, Rises, Slight, Standing, Wound } from '../../../cards/results';
import { leaveLife } from '../../../scenekit';
import { age } from '../../../world';
import { foundGang } from '../../gangs';
import { leads, me, members, mine, type World } from '../../kit';
import { by, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Dies, Talk } from '../../scenes/results';
import type { Stage } from '../../../cards/stage';
import { about, from, question, somebody, stands } from '../kit';

/** He has gone out on his own, with whoever would go with him. */
function ownCrew(s: Stage) { const p = s.p('who'), o = mine(s.w); if (!p || !o || p.outfitId !== o.id || o.boss === p.id || members(s.w, o).length < 4) return; leaveLife(s.c, p, false); foundGang(s.c, { boss: p, tier: 4, hood: p.hood, n: 4 }); }
/** He has people under him: his own outfit, or a crew in somebody's. */
const over = (w: World) => leads(w, mine(w)) || ['capo', 'underboss', 'consigliere', 'boss'].includes(me(w).rank ?? '');
const under = (s: Stage) => leads(s.w, mine(s.w));
export const RISE = question('rise', {
  name: 'How far will they go?', about: 'Somebody in your outfit is good at it, and has noticed.',
  ask: 'How far will {who} go?', tip: 'Somebody young in your outfit is getting good, and everybody can see it. What you teach them, and how you treat them in any other letter, decides whether they end up at your side, out on their own, or in your chair.',
  rests: 7, first: 'early', near: { early: 1, hat: 2, share: 3, side: 4, chair: 4, gone: 4 },
  suits: (c, x) => (over(c.w) && x.who.outfitId !== null && x.who.outfitId === mine(c.w)?.id && mine(c.w)?.boss !== x.who.id && age(c.w, x.who) < 42 ? 1 + about(x, 'work', 'outfit') * 2 + (['rise', 'chair'].includes(x.who.ambition.kind) ? 2 : 0) : 0),
  needs: ['an outfit'], cast: { who: somebody({ age: [17, 44], life: true, also: (p, { w }) => over(w) && p.outfitId === mine(w)?.id && mine(w)?.boss !== p.id }), from: from() }, later: { purse: sum(120) },
  doors: { turn: (s) => (stands(s) >= 9 ? 'side' : 'chair') },
  chapters: {
    early: {
      stamp: 'DONE ALREADY', art: 'street', mood: 'light', size: 0.35, title: ['It had been seen to', 'Somebody got there first'], with: ['who'],
      words: [
        `[from:work? After that last piece of work you went to see about the loose ends.|There was a man on the next street who was going to be a nuisance, and you went to see him about it.] It had been seen to. {who.name} had been there at nine, had a cup of coffee, and left him a cigar. Nobody had asked {who.him}.\n\nIt was just what you'd have done. {who.He} did it faster.`,
        `There was a mistake in the count, and you were the only one who'd seen it. Then you found a slip of paper in the box, in {who.name}'s writing. It said where the mistake was, and who'd made it, and that there wasn't any need to shout.`,
      ],
      answers: {
        teach: { say: `Take {who.him} along next time. Let {who.him} watch you.`, hint: `{who.He}'d learn everything, including how you do it.`, does: [new Learns('who', 'cunning', 1), new Bond('who', 'v2_q_taught', 13), new Then('hat', [50, 100])], ends: `{who} doesn't say anything all evening. In the car {who.he} asks you one question, and it's the one that you'd hoped nobody would ask.` },
        praise: { say: `Tell everybody whose idea it was.`, hint: `They'd look at {who.him} differently. So would {who.he}.`, does: [new Rises('who', 10), new Esteem('who', 'v2_q_praised', 10), new Then('hat', [40, 90])], ends: `Somebody buys {who.him} a drink, and somebody else moves up. By eleven {who.he} has told it twice, and in the second one it was raining.` },
        ask: { say: `"Who told you to do that?"`, hint: `{who.He}'d ask next time. Or {who.he}'d make sure that you didn't hear of it.`, does: [new Slight('who', 'v2_q_who_told', 9), new Then('hat', [50, 100])], ends: `"Nobody," says {who}. {who.He} waits to be told that it was well done. You both wait. Then {who.he} goes and puts the chairs up.` },
      },
    },
    hat: {
      stamp: 'THE HAT', art: 'bar', mood: 'light', size: 0.3, title: 'The same hat', with: ['who'],
      words: `{who.name} has bought a hat. It's your hat. It's the same one, from the same shop, and {who.he} has even got the dent right. Two people have said good evening to {who.him} this week and called {who.him} by your name.\n\n{who.He} didn't put them right.`,
      answers: {
        laugh: { say: `Tell {who.him} that it suits {who.him}.`, hint: `{who.He}'d be happy for a month.`, does: [new Esteem('who', 'v2_q_hat', 9), new Then('share', [60, 120])], ends: `It does, too. You go home, and look at yours.` },
        give: { say: `Give {who.him} yours, and buy another.`, hint: `People would understand it in more than one way.`, does: [new Bond('who', 'v2_q_hat_given', 14), new Standing(-1), new Then('share', [60, 120])], ends: `It's a size too large. {who.He} has put newspaper in it by the evening. It's a page with you on it.` },
        take: { say: `Take it off {who.his} head, in front of everybody.`, hint: `There'd be one hat again. {who.He}'d remember who was in the room.`, does: [new Wound('who', 'v2_q_hat_off', 11), new Dread('who', 'v2_q_hat_off', 10), new Then('share', [40, 90])], ends: `You put it on the bar, upside down, and somebody drops a nickel in. Everybody laughs. {who} laughs too, a half second after everybody else.` },
      },
    },
    share: {
      stamp: 'AN ENVELOPE', art: 'envelope', mood: 'tense', size: 0.5, title: 'You didn\'t know there was a job', with: ['who'],
      words: `{who.name} has brought you an envelope, and it's a fat one. It's your share, {who.he} says. It's your share of a job that you'd never heard of. There were four of them on it, and two of the four are yours.\n\nIt went very well. {who.He} keeps saying so.`,
      answers: {
        count: { say: `Take it, and ask who else {who.he} would have picked.`, hint: `You'd be telling {who.him} that {who.he} can. {who.He} knows that already.`, does: [new Esteem('who', 'v2_q_his_own', 13), new Rises('who', 8), new Learns('who', 'presence', 1), new Then('turn', [90, 160])], ends: `{who.He} has a list. It's a good list. You're on it, about half way down, with a question mark.` },
        rule: { say: `Push it back. "Next time I hear first."`, hint: `It'd cost you {purse}, and make the rule plain. It goes by your presence.`, goes: [
          { odds: by('presence', 0.4), does: [new Esteem('who', 'v2_q_pushed_back', 10), new Then('turn', [90, 160])], ends: `{who} looks at the envelope, and at you, and puts it down between the two of you. It stays there for the whole of dinner. In the end {who.he} gives it to the cook.` },
          { does: [new Slight('who', 'v2_q_pushed_back', 12), new Then('turn', [60, 120])], ends: `"All right," says {who}, and puts it away. {who.He} hadn't expected to go home with it. You can see {who.him} working out what it comes to, without you in it.` },
        ] },
        fine: { say: `Take the envelope, and then take {who.his} share as well.`, hint: `You'd be right, by the book. They'd all see what being good at it gets you.`, does: [new Wound('who', 'v2_q_fined', 20), new Standing(3), new Name('menace', 3), new Then('turn', [60, 120])], ends: `{who} turns out {who.his} pockets, down to the tram fare. Then {who.he} asks if you'd like the hat.` },
      },
    },
    side: {
      stamp: 'AFTER CLOSING', art: 'table', mood: 'warm', size: 0.65, title: ['Somebody made an offer', 'It was a good offer'], with: ['who'],
      words: `{who.name} has had an offer from across the river: a place of {who.his} own, and ten people to put in it. It's a better offer than any that you ever had. {who.He} has come to tell you that {who.he}'s turned it down, and then {who.he} doesn't go home.\n\n"I want to ask you for something, though," says {who}.`,
      answers: {
        right: { say: `Put {who.him} at your right hand before {who.he} can ask.`, hint: `{who.He}'d be next to you, and next after you. Everybody older would have something to say.`, does: [new Bond('who', 'v2_q_right_hand', 38), new Rises('who', 35), new Learns('who', 'presence', 1), new Talk(4, 4)], ends: `"I was going to ask for a Sunday off," says {who}. You both look at it, the thing that you've said. It's too late to have said anything else, and it's the best mistake that you've made in years.` },
        own: { say: `"Take it. Take it with my blessing."`, hint: `You'd lose the best one you have. You'd have a friend with ten people of {who.his} own.`, if: under, does: [new Bond('who', 'v2_q_blessing', 42), new Name('generosity', 8), ownCrew], ends: `{who.He} comes back for {who.his} things on the Monday, and there's only the hat. {who.He} leaves it on your hook. "In case you need somebody to be you," {who.he} says.` },
        wait: { say: `"Ask me in a year."`, hint: `{who.He} would. {who.He}'d be a year better at it, and a year more tired of you.`, does: [new Slight('who', 'v2_q_in_a_year', 10), new Learns('who', 'cunning', 1)], ends: `{who} takes out a diary, and turns to a page, and writes your name on it. It's a very small diary. You hadn't known that {who.he} kept one.` },
      },
    },
    chair: {
      stamp: 'YOUR CHAIR', art: 'table', mood: 'dark', size: 0.85, title: ['It was warm', 'Somebody has been sitting here'], with: ['who'], meets: ['purse'],
      words: `You came in an hour early, and {who.name} was in your chair. There were six of them round the table, and all six stopped talking. {who.He} got up. {who.He} wasn't in any hurry. {who.He} even pulled the chair out for you.\n\nIt was warm. Nobody has told you what the meeting was about.`,
      answers: {
        sit: { say: `Sit down, and ask {who.him} to carry on.`, hint: `You'd find out how many of them are yours. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3), does: [new Dread('who', 'v2_q_carry_on', 18), new Esteem('who', 'v2_q_carry_on', 12), new Standing(6), new Name('cunning', 4)], ends: `{who.He} tries. {who.He} gets as far as the second sentence, and by then five of them are looking at you to see if it's any good. You say that it is, and that you'd do the last part first. {who.He} writes it down.` },
          { does: [new Standing(-8), new Wound('who', 'v2_q_carry_on', 10), ownCrew], ends: `{who.He} carries on. It's a good plan, and it hasn't got you in it, and nobody at the table says so. By the end of the week there's another table, on another street, and it has your hat at it.` },
        ] },
        out: { say: `Let {who.him} go, tonight, with {purse}.`, cost: 'purse', booked: 'goodbye to somebody', hint: `There'd be another outfit in the city by the summer, and it'd know everything about you.`, does: [new Slight('who', 'v2_q_let_go', 12), new Esteem('who', 'v2_q_let_go', 10), ownCrew], ends: `You count it out yourself. {who} shakes hands with all of them, and then with you, and for a second {who.he}'s the one who left you a slip of paper in a box. "You taught me that," {who.he} says. You aren't sure which part.` },
        end: { say: `See {who.him} home yourself.`, hint: `Nobody would sit in it again. Nobody would leave you a slip of paper, either.`, does: [new Dies('who', 'shot', 'you', { place: 'by the river', reason: 'a chair' }), new Name('menace', 16), new Heat(14), new Standing(8)], ends: `{who.He} knows before you get to the river, and talks the whole way, about the count, and a cigar, and a question that {who.he} once asked you in a car. {who.He} had it nearly right. You have the hat burnt. Yours, too.` },
        leave: { say: `Say nothing, and have a better chair made. {purse}.`, cost: 'purse', booked: 'a chair', hint: `Everybody would laugh, and know why. {who.He} might.`, does: [new Esteem('who', 'v2_q_second_chair', 18), new Standing(-2), new Name('cunning', 5)], ends: `It comes on the Thursday, and it has arms. You put {who.him} in the old one, next to it. {who} sits very still, all evening, with a hand on each side of the seat, as if it might be taken away again.` },
      },
    },
    gone: { stamp: 'AN EMPTY HOOK', art: 'bar', mood: 'plain', size: 0.35, title: 'The hat is still there', words: `[who? {who.name} has gone where you can't send for {who.him}, and it may be years.|{who.name} is dead, and was going to be better at it than you.] The hat's still on the hook by the door. Nobody has liked to move it.`, answers: { leave: { say: `Leave it there.`, hint: `People would ask whose it was.`, does: [new Name('honour', 2)], ends: `They do ask. You say that it's yours.` }, move: { say: `Take it down.`, hint: `Somebody will need the hook.`, ends: `There's a slip of paper inside the band, in {who}'s writing. It's only the size.` } } },
  },
  memories: {
    v2_q_taught: '{who} took {you} along in {yr} to watch.', v2_q_praised: '{who} told everybody in {yr} whose idea it had been.', v2_q_who_told: '{you} did a thing well in {yr}, and {who} asked who had told {you} to.', v2_q_hat: '{who} said in {yr} that the hat suited {you}.', v2_q_hat_given: '{who} gave {you} a hat in {yr}, a size too large.',
    v2_q_hat_off: '{who} took a hat off {your} head in {yr}, and somebody dropped a nickel in it.', v2_q_his_own: '{you} did a job without asking in {yr}, and {who} asked to see the list.', v2_q_pushed_back: '{who} wouldn\'t take {your} envelope in {yr}.', v2_q_fined: '{who} took {your} share in {yr}, down to the tram fare.',
    v2_q_right_hand: '{you} went to ask {who} for a Sunday off in {yr}, and came out with half of everything.', v2_q_blessing: '{who} let {you} go in {yr}, with a blessing.', v2_q_in_a_year: '{who} told {you} in {yr} to ask again in a year. It\'s in the diary.',
    v2_q_carry_on: '{who} came in early in {yr}, sat down, and asked {you} to carry on.', v2_q_let_go: '{who} counted money out to {you} in {yr}, and shook hands.', v2_q_second_chair: '{who} had a second chair made in {yr}, and put {you} in the first.',
  },
  after: (_s, e) => ({ right: '{who.name} went to ask {you} for a Sunday off, and was given half of everything.', own: '{you} had the best of them, and let {who.him} go with a blessing.', wait: '{who.name} was told to ask again in a year, and wrote it down.', sit: '{you} found {who.name} in the chair, and asked {who.him} to carry on.', out: '{you} counted money out to {who.name}, who had been sitting in the chair.', end: '{you} saw {who.name} home, by the river.', leave: '{you} had a second chair made, so that {who.name} could have the first.' } as Record<string, string>)[e],
});
