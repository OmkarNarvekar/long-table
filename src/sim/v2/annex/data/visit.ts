// The Annex's first visit: somebody is sitting in his kitchen. They've noticed him, because he was caught at something or because he wasn't.
// They never offer money. Each favour that they ask is small, and leaves a line in a drawer.
import { Dread, Esteem, Name, Slight } from '../../../cards/results';
import type { Answer } from '../../../cards/card';
import type { Stage } from '../../../cards/stage';
import { Later } from '../../../directors/parts';
import { thing } from '../../../things';
import { skill } from '../../../world';
import { addWords } from '../../../cards/say';
import { DOORS } from '../doors';
import { annexOf, onThem, written } from '../state';
import { Story, Then, type ChapterDef } from '../../scenes/kit';
import { Noise } from '../../scenes/results';

const by = (k: 'nerve' | 'presence' | 'cunning', base: number) => (s: Stage) => Math.max(0.1, Math.min(0.9, base + skill(s.you, k) * 0.035));
const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
const stands = (as: 'working' | 'even' | 'cool') => (s: Stage) => { annexOf(s.w)!.stands = as; };

/** One answer for each door, open when there's something behind it. The words for it come from the table (doors.ts). */
const eachDoor: Record<string, Answer> = Object.fromEntries(DOORS.map((d): [string, Answer] => [d.key, {
  say: `{door.${d.key}}`, if: (s) => d.open(s.w), hint: d.hint,
  does: [(s) => { const a = annexOf(s.w)!; a.owed = Math.max(0, a.owed - 1); s.x.came = d.run(s.c); written(s.w, 'Asked for a door, and got it.'); }], ends: `{came}`,
}]));
addWords({ door: (s, key) => DOORS.find((d) => d.key === key)!.label(s.c), came: (s) => `${s.x.came ?? 'It was done by the end of the week.'}` });

const door: ChapterDef = {
  stamp: 'BY THE FERRY', art: 'piers', with: ['contact'],
  title: 'What {contact} can open',
  words: `{contact} is on the bench by the ferry, with a paper bag, feeding the gulls. They don't seem grateful. "You'll have something that's stuck," {contact.he} says. "Everybody has. I know a few people who are good with doors."\n\n{contact.He} doesn't look at you while {contact.he} says it. {contact.He}'s watching a gull with one foot.`,
  answers: {
    ...eachDoor,
    later: { say: `"Nothing today. You can owe me one."`, hint: `It keeps. You can ask for it from the page about the law.`, does: [new Esteem('contact', 'v2_civil', 6), (s) => { const a = annexOf(s.w)!; a.owed = Math.max(1, a.owed); written(s.w, 'Wanted nothing today. Watch this one.'); }], ends: `"That's what the good ones say," {contact.he} said, and gave you the rest of the bag. You stood there with it. The gull with one foot came and looked at you as if you'd always been the one with the bread.` },
  },
};

export const VISIT = new Story('v2_annex', {
  rests: 200, first: 'kitchen', cast: {}, later: { contact: new Later() },
  chapters: {
    kitchen: {
      stamp: 'YOUR KITCHEN', art: 'door', with: ['contact'],
      title: 'Somebody has washed up a cup',
      words: `The lamp is on and the door is locked, the way you left it. {contact.name} is at your kitchen table with a grey hat beside {contact.him}, and has washed up the cup that {contact.he} used. {contact.He} says {contact.his} name as if you might like to write it down. There's an office over a shop that sells umbrellas. It isn't called anything. They say the Annex, because they had to put something on the form for the coal.\n\n[how:caught? "Eleven people handled those barrels, and I've had a talk with all of them. Yours is the name that they've got in common. It's in a drawer. I'm the one with the drawer."][how:asked? "Forty thousand barrels of that went out last year, and one truck turned round. I'd like to know people like that."][how:knew? "One truck turned round, on a Tuesday, and nobody picked up a telephone until the Sunday. I'm not here about that. I'm only mentioning that it's written down."] [printed:yes? {contact.He} has the Clarion folded in {contact.his} pocket, with your chemist on the front, and hasn't said anything about it.]\n\n{contact.He} doesn't want money, and hasn't offered any. Now and then something comes up, and {contact.he}'d like to know who to ask.`,
      answers: {
        yes: { say: `"What sort of something?"`, hint: `Small things, to begin with. They pay in doors.`, does: [writes('Said yes in {his} own kitchen, and asked nothing.'), stands('working'), new Then('trunk', [18, 40])], ends: `"A small sort," {contact.he} said, and put {contact.his} hat on, and dried the cup. {contact.He} went out by the front door and locked it after {contact.him}. You looked, and you still have both the keys.` },
        deal: {
          say: `"And when something comes up for me?"`, hint: `[warned:yes? He told you, over the soup, that they respect a person who asks.|You'd want to be paid first. It goes by your presence.]`,
          goes: [
            { when: 'warned:yes', does: [new Esteem('contact', 'v2_civil', 8), stands('working'), new Then('door', [4, 9])], ends: `{contact.He} looked at you, and then at the soup bowl on the rack. "He talked to you," {contact.he} said. "Good. That saves us an hour." Yours comes first. There's a bench by the ferry.` },
            { odds: by('presence', 0.2), does: [new Esteem('contact', 'v2_civil', 8), stands('working'), new Then('door', [4, 9])], ends: `{contact.He} thought about it for as long as it takes to turn a hat round by the brim. "Then we'll start with yours," {contact.he} said. There's a bench by the ferry.` },
            { does: [writes('Asked what was in it, and took no for an answer.'), stands('working'), new Then('trunk', [18, 40])], ends: `"Then you'll have somebody to ask," {contact.he} said. "Afterwards." {contact.He} put the cup back on the wrong hook, and you think that it was on purpose.` },
          ],
        },
        memo: {
          if: (s) => !!thing(s.w, s.x.memo as number | undefined) && thing(s.w, s.x.memo as number)!.gone === undefined,
          say: `Put the page from the laboratory on the table.`, hint: `The number's on it, and nine names.`,
          does: [new Dread('contact', 'v2_annex_even', 14), new Esteem('contact', 'v2_annex_even', 10), stands('even'), has('A page from a laboratory, with a number on it and nine names.'), (s) => { annexOf(s.w)!.file = []; }, new Name('cunning', 6), new Then('door', [4, 9])],
          ends: `{contact.He} read it, and turned it over, and there was nothing on the back. "How many of these are there?" You asked if {contact.he} took sugar. {contact.He} got a card out of {contact.his} coat, with your name typed at the top, and tore it up over the sink. Then {contact.he} turned on the tap. There's a bench by the ferry, and {contact.he}'d be glad if you'd come.`,
        },
        no: { say: `"You let yourself in. You can let yourself out."`, hint: `They don't shout about it. They leave the drawer where it is.`, does: [new Slight('contact', 'v2_annex_no', 5), writes('Showed me the door. I had already seen it.'), stands('cool'), new Name('honour', 2), (s) => { if (s.x.how === 'caught') new Noise('rackets', 6).run(s); }], ends: `{contact.He} dried the cup, hung it up, and wished you a good night. "It'll keep," {contact.he} said. On the table there was a card with a telephone number on it and no name.` },
      },
    },
    trunk: {
      stamp: 'A LAUNDRY VAN', art: 'car', with: ['contact'],
      title: 'A trunk, until Thursday',
      words: `It came in a laundry van. It's brown, with two locks and a label from a hotel in Lisbon, and {contact} would be obliged if it could sit in your cellar until Thursday. {contact.He}'d be more obliged if nobody opened it.\n\nIt weighs about as much as a tall child. When you tip it, something inside slides from one end to the other, and takes its time.`,
      answers: {
        keep: { say: `Put a blanket over it, and wait for Thursday.`, hint: `It's what they asked for. They'll write that down as well.`, does: [new Esteem('contact', 'v2_kept_trunk', 12), (s) => { annexOf(s.w)!.did++; annexOf(s.w)!.owed++; }, writes('Kept a trunk until Thursday, and put a blanket over it.'), new Then('door', [5, 12])], ends: `On Thursday two men came with the same van. One of them took the blanket off, folded it into four, and handed it back to you. "People don't usually," he said.` },
        open: {
          say: `Open it.`, hint: `You'd know something about them. It goes by your cunning, and how you put it back.`,
          goes: [
            { odds: by('cunning', 0.2), does: [(s) => { annexOf(s.w)!.did++; annexOf(s.w)!.owed++; }, has('Eleven passports in a trunk. Eleven names, and four faces.'), new Name('cunning', 3), new Then('door', [5, 12])], ends: `There was a hair across the left-hand lock, so you kept the hair. Inside were a wet overcoat, a brick, and eleven passports with eleven names and four faces. You wrote it all down, and put it back in the order that it came. The hair took you forty minutes.` },
            { does: [new Slight('contact', 'v2_opened_trunk', 10), writes('Opened the trunk. Said that {he} hadn\'t.'), stands('cool')], ends: `There were a wet overcoat, a brick, and some passports. On Thursday the driver looked at the left-hand lock, and then he looked at you, and he picked something very small off the floor and put it in an envelope. Nobody has telephoned.` },
          ],
        },
        no: { say: `"Not in my house."`, hint: `They'll find another cellar. They won't ask twice about this one.`, does: [new Slight('contact', 'v2_annex_no', 6), writes('Wouldn\'t take a trunk.'), stands('cool')], ends: `The men carried it back up the steps. It went on sliding, from one end to the other, all the way to the van.` },
      },
    },
    door,
  },
});
