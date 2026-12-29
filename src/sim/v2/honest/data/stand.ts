// The witness chair. He saw a face, and he's going to say so. He's telling the truth, and somebody clever is paid to make it look as if he
// isn't. There are three questions. A small lie makes each of them easier, and the next question is about the lie.
import { Bond, Dread, Name } from '../../../cards/results';
import { Later } from '../../../directors/parts';
import { jail } from '../../../prison';
import { newcomer } from '../../../somebody';
import type { Stage } from '../../../cards/stage';
import { Deed, Marks, Story, Then } from '../../scenes/kit';
import { isAlive, me } from '../../kit';
import { by, Crosses, Did, Leans, Press, Shop, Stands } from '../results';
import { honestOf } from '../state';

const lied = (s: Stage) => s.n('lies'), adds = new Marks('lies', (s) => s.n('lies') + 1), plus = new Marks('held', (s) => s.n('held') + 1);
export const STAND = new Story('v2_h_stand', {
  rests: 0, first: 'visit', cast: {}, later: { who: new Later(), brief: new Later(), friend: new Later() },
  deeds: { sent: (s) => { const p = s.p('who'); if (isAlive(p)) jail(s.c, p, 4, 'a fire that somebody saw'); } },
  fades: 'There won\'t be a trial. There\'s nobody left to put in the dock.',
  doors: { verdict: (s) => (s.n('held') >= 3 || (s.n('held') === 2 && s.rng.chance(0.6)) || (s.n('held') === 1 && s.rng.chance(0.2)) ? 'guilty' : 'walks') },
  chapters: {
    visit: {
      stamp: 'THE NIGHT BEFORE', art: 'door', with: ['who'], title: 'Somebody has left you a chicken',
      words: `It was on the step, plucked, in a clean cloth. There's no note with it. It might be from a neighbour.\n\nTomorrow you're going to stand up in a room and say that you saw {who.name} under the lamp. Your mouth has been dry since Tuesday. Nobody would blame you if you'd been mistaken, and three people have told you so today, and all of them were fond of you.`,
      answers: {
        go: { say: `Cook the chicken.`, hint: `You'll go. It's a good chicken.`, does: [new Marks('held', () => 0), new Marks('lies', () => 0), new Name('honour', 4), new Then('lamp', [1, 1])], ends: `It was very good. You had the bones on the windowsill for the cat, and you slept from two until four.` },
        out: { say: `Send word that you were mistaken.`, hint: `It would all stop. You'd know, and so would the street.`, does: [Crosses('Told the police that it had been too dark to see. It hadn\'t.', 'who'), new Stands('agreed', 'silence'), new Leans('city', -14), new Leans('street', 12), new Shop(-9), new Name('honour', -10)], ends: `The policeman didn't write anything. He put the top back on his pen. {who.name} came in on Friday, bought a loaf, and told you to keep the change.` },
      },
    },
    lamp: {
      stamp: 'THE WITNESS', art: 'court', with: ['who'], broken: 'none', brings: (c, x) => (x.brief !== undefined ? {} as Record<string, number> : { brief: newcomer(c, { role: 'lawyer', heritage: 'anglo', years: c.rng.int(38, 62), hood: me(c.w).hood }).id } as Record<string, number>),
      title: 'How far away was the lamp?', words: `{brief.name} has a soft voice and a gold pencil. He thanks you for coming. He's sure that you mean well.\n\n"How far is it," he says, "from your back door to that lamp?"\n\nIt's about sixty yards. You know that it sounds like a long way. {who} is looking at you with {who.his} head on one side, quite friendly.`,
      answers: {
        true_: { say: `"Sixty yards. It's a good lamp."`, hint: `It sounds bad, and it's true.`, does: [plus, new Then('glasses', [0, 0])], ends: `"Sixty," he said, and let everybody look at it. A man in the jury shut one eye, and measured the room.` },
        less: { say: `"Twenty yards. About that."`, hint: `Nobody could argue with twenty yards.`, does: [adds, new Marks('yards', () => 20), new Then('glasses', [0, 0])], ends: `He smiled, and wrote it down. Then he asked a boy to unroll a map.` },
        unsure: { say: `"I couldn't say, in yards."`, hint: `It's safe. It isn't much.`, does: [new Then('glasses', [0, 0])], ends: `"You couldn't say," he said, to the jury, kindly.` },
      },
    },
    glasses: {
      stamp: 'THE WITNESS', art: 'court', with: ['who'], broken: 'none', title: '"Do you wear glasses?"',
      words: `[yards:20? He has the map in his hand. It's got a scale on it. "Sixty yards," he says. "You said twenty. I'm sure that it felt like twenty."]\n\nYou wear them for reading. You weren't wearing them. It was two in the morning, and your shop was on fire.\n\n"Do you wear glasses?" he says.`,
      answers: {
        true_: { say: `"To read. I wasn't reading."`, hint: `They might laugh. You can't tell which way.`, goes: [{ odds: (s) => by('presence', 0.35)(s) - lied(s) * 0.2, does: [plus, new Then('owe', [0, 0])], ends: `Somebody laughed, and then the whole of the back row did, and the judge looked at his hands. {brief.name} waited for it to stop. He'd stopped smiling a little before it did.` }, { does: [new Then('owe', [0, 0])], ends: `"So you do wear glasses," he said. He turned to a new page to write it, and took his time.` }] },
        no: { say: `"No."`, hint: `It'd be over, and he'd go on to something else.`, does: [adds, new Then('owe', [0, 0])], ends: `He asked if you'd mind reading something out for him. It was very small print. You could hear the clock.` },
      },
    },
    owe: {
      stamp: 'THE WITNESS', art: 'court', with: ['who'], broken: 'none', title: 'The last question', words: `He's nearly finished. He looks sorry about it.\n\n"You'd refused to pay {who.him} something, I think. You were angry with {who.him}. You'd be glad to see {who.him} go to prison."\n\nYou would. You've thought about it every night for a month.`,
      answers: {
        true_: { say: `"Yes. And {who.he} was under the lamp."`, hint: `It's what he wants you to say, and it's true.`, goes: [{ odds: (s) => by('nerve', 0.42)(s) - lied(s) * 0.22, does: [plus, new Then('verdict', [2, 4])], ends: `It was quiet for long enough to hear somebody put a pencil down. An old woman in the jury nodded. She didn't seem to know that she'd done it.` }, { does: [new Then('verdict', [2, 4])], ends: `"Yes," he said. "Thank you." He sat down, and he didn't ask you about the lamp.` }] },
        no: { say: `"I've got nothing against {who.him}."`, hint: `It sounds better. Nobody will believe it.`, does: [adds, new Then('verdict', [2, 4])], ends: `Even the judge looked up.` },
      },
    },
    guilty: {
      stamp: 'THE VERDICT', art: 'court', with: ['who'], broken: 'none', opens: [new Deed('sent', 1), new Stands('free', 'the witness chair'), new Press(-40), new Leans('city', 22), new Leans('street', -20), new Shop(16), new Name('honour', 12), Did('Stood up in court and said what happened.')],
      title: 'Four years', words: `They were out for an hour. {who.name} got four years, and nodded, as if somebody had told {who.him} the time.\n\nOn the steps a woman that you'd never met took hold of your sleeve. Her brother had a shop, she said. She didn't say anything else about him.[lies:1,2,3? You told them the truth about the face, and not about the yards. Nobody noticed but the man with the gold pencil.]`,
      answers: { ok: { say: `Go and open the shop.`, does: [(s) => { const h = honestOf(s.w); if (h && lied(s) > 0) Crosses('Told a small lie under oath, about something that was true.', 'brief').run(s); }], ends: `There was a queue. Nobody in it said anything, and they'd all got the right money.` } },
    },
    walks: {
      stamp: 'THE VERDICT', art: 'court', with: ['who'], broken: 'none', opens: [new Press(24), new Leans('street', -8), new Leans('city', 6), new Shop(5), new Name('honour', 6)],
      title: 'They didn\'t believe you', words: `They were out for twenty minutes. {who.name} shook hands with {brief.name}, and then with the man who'd brought the water. On the way past {who.he} stopped.\n\n"No hard feelings," {who.he} said. {who.He} meant it, and it was the worst thing that {who.he} could have said.`,
      answers: { ok: { say: `Go and open the shop.`, does: [Did('Stood up in court and said what happened.'), new Dread('who', 'v2_took_the_stand', 4), (s) => { if (lied(s) > 0) Crosses('Told a small lie under oath, about something that was true.', 'brief').run(s); }], ends: `Two people came in before eleven. One of them only wanted to look at you.` } },
    },
    none: { stamp: 'THE COURT', art: 'court', title: 'There won\'t be a trial', words: `There's nobody to put in the dock. A clerk came out into the corridor and told you, and gave you back your letter.`, answers: { ok: { say: `Go home.`, does: [new Press(-15), new Bond('you', 'trusted_me', 0)], ends: `You'd bought a collar for it.` } } },
  },
});
