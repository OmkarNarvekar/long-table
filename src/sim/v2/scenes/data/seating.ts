// The seating plan. He's giving the peace dinner. Every guest leaves a gun at the door, and there's one gun more than there are guests. If
// he counted them himself, he knows before the soup. If he didn't, he hears about it during the lamb, or he doesn't hear at all. The dinner
// itself is played at the table (`dinner/`): this story asks him to give it, and then looks at who's still on their feet.
import { Bond, Dread, Esteem, Learns, Name, Owes, Shame, Slight, Standing, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import { Later, NotePart } from '../../../directors/parts';
import { allOutfits } from '../../../family';
import { die } from '../../../life';
import { atWar, closeWar } from '../../../ops';
import { yearOf } from '../../../calendar';
import { age, hatred, isAlive, P, skill } from '../../../world';
import { free, me, members, mine, type Ctx } from '../../kit';
import { dinnerOf } from '../../dinner/kit';
import { grudge, openPeace } from '../../dinner/peace';
import { by, Only } from '../cast';
import { Marks, said, Story, Then } from '../kit';
import { Noise, Talk } from '../results';

/** Whoever has something to make up: the bosses who are about, the ones with the most against each other first, and never anybody of his own. */
export function invited({ w }: Ctx, n = 7): number[] {
  const all = allOutfits(w).filter((o) => o.id !== mine(w)?.id).flatMap((o) => { const b = P(w, o.boss); return b && free(w, b) && age(w, b) >= 18 && b.id !== me(w).id ? [{ id: b.id, big: members(w, o).length + (o.small ? 0 : 20) }] : []; }).sort((a, b) => b.big - a.big || a.id - b.id).slice(0, 14).map((x) => x.id);
  if (all.length < n) return [];
  const two = grudge(w, all), rest = all.filter((x) => !two.includes(x)); return [...two, ...rest.slice(0, n - 2)];
}
const has = (s: Stage) => String(s.x.guests ?? '').split(',').filter(Boolean).map(Number);
const counted = (s: Stage) => s.holds(said('ask:count')) || skill(s.you, 'discretion') >= 15;
/** What the one with the gun has against the other. It's what is really there, with its year, if there's anything there at all. */
function why({ w }: Ctx, a: number, b: number): string {
  const p = P(w, a), q = P(w, b); if (!p || !q) return 'It was an old thing.'; const m = [...(w.rels[`${a}>${b}`]?.mems ?? [])].filter((x) => ['wound', 'betrayal', 'humiliation', 'slight'].includes(x.kind)).sort((x, y) => y.w - x.w)[0], h = p.sex === 'm' ? 'He' : 'She';
  return p.outfitId !== null && q.outfitId !== null && atWar(w, p.outfitId, q.outfitId) ? `${h} says that a war's a war, and that it doesn't stop for lamb.` : m ? `It's about something that ${q.first} did in ${yearOf(m.day)}. ${h} has the date ready, and the weather.` : hatred(w, a, b) > 5 ? `${h} doesn't like the way that ${q.first} says ${p.sex === 'm' ? 'his' : 'her'} name. ${h} knows how that sounds.` : `${h} had been told that ${q.first} was going to do it first.`;
}
const peace = (s: Stage) => { const { w } = s, os = new Set(has(s).map((id) => P(w, id)?.outfitId).filter((o): o is number => o !== null && o !== undefined)); for (const x of w.wars) if (x.ended === undefined && os.has(x.a) && os.has(x.b)) closeWar(s.c, x, w.outfits[x.a], w.outfits[x.b], ['a dinner, and no more said about it']); };
const all = (kind: typeof Bond | typeof Esteem | typeof Slight, act: string, n: number) => new kind((s: Stage) => has(s).map((id) => P(s.w, id)), act, n);

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [said('ask:no'), 'Seven people who didn\'t speak to each other all said that they\'d come to dinner at {you}\'s, and {you.he} was having the floor done.'],
  [said('flour:home'), '{you} gave a dinner for seven people who didn\'t speak to each other, and by the cheese they were singing, and {gun.name} went home by the yard with some lamb in a dish.'],
  [[said('flour:shake'), 'spoke:yes'], '{you} gave a peace dinner, and sat {gun.name} down next to {target.name}, and by the cheese {gun.he} had told {target.him} what it was all about.'],
  [said('flour:shake'), '{you} gave a peace dinner, and sat {gun.name} down next to {target.name}, and {gun.he} shook everybody\'s hand but one.'],
  [said('flour:tell'), '{gun.name} brought a gun to {you}\'s peace dinner, and {target.name} was taken into the kitchen and shown it.'],
  [said('shelf:keep'), '{you} gave a dinner for seven people who didn\'t speak to each other, and they sang until two, and somebody left a gun behind.'],
  [said('shelf:ask'), '{you} gave a dinner for seven people who didn\'t speak to each other, and somebody left a gun behind, and {you.he} sent it round to {gun.name} with some of the cake.'],
  [said('floor:doctor'), '{you} knelt in the gravy for twenty minutes, at {you.his} own peace dinner, with a thumb in {target.name}, whom {gun.name} had shot over the coffee.'],
  [said('floor:gun'), '{gun.name} shot {target.name} over the coffee at {you}\'s peace dinner, and it was the host who shut the door, and picked up the gun.'],
  [said('floor:out'), 'There was a shot over the coffee at {you}\'s peace dinner, and {you.he} got the others out through the kitchen window, and the big one stuck.'],
  [said('street:sorry'), '{you} gave a peace dinner that ended on the pavement, and went round to each of them in the week with some of the lamb.'],
  [said('street:well'), '{you} gave a peace dinner that ended on the pavement, with everybody still in their napkins, and said that at least nobody had died.'],
];

export const SEATING = new Story('v2_seating', {
  name: 'The seating plan', about: 'You\'re giving the peace dinner. There\'s one gun more than there are guests.',
  years: [1922, 2012], rests: 18, first: 'ask', needs: ['in the life', 'an outfit'], weight: 1.3,
  cast: { seven: new Only((c) => invited(c).length === 7) },
  later: {
    gun: new Later(), target: new Later(),
    why: new NotePart((c, so) => why(c, Number(so.gun), Number(so.target))),
  },
  doors: { after: (s) => { const e = dinnerOf(s.w)?.end; return !isAlive(s.p('gun')) || !isAlive(s.p('target')) ? 'street' : e === 'found' ? 'flour' : e === 'quiet' ? 'shelf' : e === 'shot' ? 'floor' : 'street'; } },
  chapters: {
    ask: {
      stamp: 'A DINNER', art: 'table', mood: 'plain', size: 0.5,
      opens: [(s: Stage) => { const ids = invited(s.c); const [g, t] = grudge(s.w, ids); s.x.guests = ids.join(','); s.x.gun = g; s.x.target = t; }, new Marks('guests', (s) => String(s.x.guests)), new Marks('gun', (s) => Number(s.x.gun)), new Marks('target', (s) => Number(s.x.target))],
      title: 'Everybody\'s tired',
      words: `There have been too many funerals, and the florist has bought a second van. Seven people who don't speak to each other have all said, to somebody else, that they'd come to a dinner, if there was one. {gun.name} said it. So did {target.name}, once {target.he}'d heard that {gun} had.\n\nIt can't be at any of their places. It'd have to be somewhere that nobody has been shot, and they've all thought of yours. There'd be a boy at the door with a shelf, and everybody would leave a gun with him, and get a ticket for it, like a coat.`,
      answers: {
        count: { say: `"All right. And I'll stand at the door and count them in myself."`, hint: `It isn't very gracious. You'd know what was on that shelf.`, does: [all(Slight, 'v2_seat_counted', 2), new Marks('knows', 'yes'), new Then('table', [6, 12])], ends: `They'll come on the Sunday. You've sent out for a lamb, and you've bought a notebook.` },
        yes: { say: `"Tell them eight o'clock."`, hint: `A good host doesn't count.`, does: [all(Esteem, 'v2_seat_asked', 4), new Then('table', [6, 12])], ends: `They'll come on the Sunday. The cook wants to know if anybody has anything that they can't eat. You said that you'd find out who they can't eat it with.` },
        no: { say: `"I'm having the floor done."`, hint: `Somebody else will do it, or nobody will.`, does: [new Standing(-1), new Noise('jobs', 2)], ends: `Nobody else would. The florist has taken on a boy.` },
      },
    },
    table: {
      stamp: 'SUNDAY, EIGHT O\'CLOCK', art: 'table', with: ['gun', 'target'], broken: 'street', mood: 'tense', size: 0.7,
      title: ['Seven chairs, and yours'],
      words: `[knows:yes? They've all come. You stood at the door, shook every hand, and counted. There are seven guests. There are eight clips' worth of trouble on that shelf, in seven guns, and the boy says that somebody's holster squeaked when they sat down, and it ought to have been empty.\n\nSo there's another one, and it's in the room.|They've all come. The boy has seven tickets out, and a shelf that he keeps looking at. Everybody has told you how well you look.]\n\nThere's a card for each chair, and you've got the cards in your hand. {gun} is over there with {gun.his} back to {target}. Nobody has sat down yet. They're waiting to see where you'll put them.`,
      answers: {
        sit: { say: `Put out the cards.`, hint: `You choose who sits by whom. Then there are six courses to get through.`, does: [(s) => { const g = has(s).filter((id) => { const p = P(s.w, id); return isAlive(p) && free(s.w, p); }); openPeace(s.c, g, s.n('gun'), s.n('target'), counted(s)); }, new Then('after', [1, 1])], ends: `"Please," you said, and everybody looked at the cards.` },
      },
    },

    // -------------------------------------------------------------- how it went
    flour: {
      stamp: 'IN THE KITCHEN', art: 'door', with: ['gun', 'target'], broken: 'street', mood: 'tense', size: 0.7,
      title: '{gun} is sitting on a sack of flour',
      words: `{gun.He} has no coat on, and there's soup in {gun.his} hair. The cook has gone out to look at the moon. In the other room they're singing, and you can hear {target} coming in late on every line.\n\nThe gun's on the draining board, beside the parsley. You asked {gun.him} why. {why} Nobody else knows. If you went back in with the cheese, nobody ever would.`,
      answers: {
        home: { say: `Send {gun.him} home by the yard, with some lamb in a dish.`, hint: `{gun.He}'d owe you for as long as {gun.he} lives, and {target} would never know why.`, does: [new Owes('gun', 'v2_seat_lamb', 36), new Dread('gun', 'v2_seat_lamb', 10), peace, new Talk(4, 8), new Name('cunning', 4)], ends: `You said that it was {gun.his} stomach. Everybody was sorry to hear it. The dish came back on Wednesday, washed, with nothing in it and no note. You've got the gun in the drawer with the good spoons.` },
        shake: { say: `Take {gun.him} back in, and sit {gun.him} next to {target}.`, hint: `With no coat, and no gun, and you in the chair on the other side. It goes by your presence.`, goes: [
          { odds: by('presence', 0.2), does: [new Marks('spoke', 'yes'), (s) => { for (const [a, b] of [['gun', 'target'], ['target', 'gun']]) for (const m of s.w.rels[`${s.n(a)}>${s.n(b)}`]?.mems ?? []) m.w *= 0.35; }, new Esteem('gun', 'v2_seat_chair', 18), new Esteem('target', 'v2_seat_chair', 14), peace, new Talk(6, 10), new Learns('you', 'presence', 1), new Written('{gun} and {target} sat side by side at your table, and got as far as the coffee.', 'gun')], ends: `It took them until the cheese. {target} passed {gun.him} the bread without being asked. {gun} looked at it for a while, and then {gun.he} said the thing, the actual thing, out loud. {target} said that {target.he}'d never known. You don't think that anybody breathed until one of them reached for the butter.` },
          { does: [new Slight('gun', 'v2_seat_chair', 10), peace, new Talk(2, 3)], ends: `They sat there like two people in a dentist's. {gun.He} left before the coffee, and shook everybody's hand but one.` },
        ] },
        tell: { say: `Fetch {target}, and show {target.him} the draining board.`, hint: `{target.He} ought to know. {target.He}'d want to do something about it.`, does: [new Owes('target', 'v2_seat_told', 34), new Shame('gun', 'v2_seat_told_on', 24), new Wound('target', 'v2_seat_meant', 26, 'gun'), new Talk(2, 4)], ends: `{target} looked at the gun, and at {gun}, and at the parsley. {target.He} said that it was a beautiful dinner. {target.He} kissed you on both cheeks and went to find {target.his} hat, and {gun} began to put {gun.his} wet coat on, very slowly, one arm at a time.` },
      },
    },
    shelf: {
      stamp: 'AFTER THEY\'D GONE', art: 'table', mood: 'warm', size: 0.4,
      title: 'There\'s one left on the shelf',
      words: `They sang until two. {gun} did {target}'s part when {target.he} lost {target.his} voice. You stood on the pavement in your shirtsleeves and waved to seven cars.\n\nThe boy had given back every gun, against a ticket. There was one more on the shelf, under a napkin, and nobody had come back for it. It's a neat little thing. It's been loaded with great care.`,
      answers: {
        keep: { say: `Put it away, and never mention it.`, does: [peace, all(Bond, 'v2_seat_dinner', 14), new Talk(6, 8), new Learns('you', 'presence', 1), new Written('Seven people who didn\'t speak to each other sang at {you}\'s table.')], ends: `It's in the drawer with the good spoons. Every so often one of them comes to dinner, and offers to help you lay the table, and looks in the drawer, and shuts it.` },
        ask: { say: `Send it round to {gun}, with some of the cake.`, hint: `You're nearly sure. It goes by your cunning.`, goes: [{ odds: by('cunning', 0.35), does: [peace, all(Bond, 'v2_seat_dinner', 12), new Owes('gun', 'v2_seat_lamb', 24), new Talk(6, 8)], ends: `{gun.He} sent back the plate. On it there was a card, and on the card it said, "It was the singing."` }, { does: [peace, all(Bond, 'v2_seat_dinner', 10), new Slight('gun', 'v2_seat_chair', 6), new Talk(3, 5)], ends: `{gun.He} sent it back, with the cake. {gun.He}'s never owned one like that in {gun.his} life, {gun.he} says, and who've you been talking to?` }] },
      },
    },
    floor: {
      stamp: 'YOUR FLOOR', art: 'table', with: ['gun', 'target'], broken: 'street', mood: 'dark', size: 0.9,
      title: 'It was during the coffee',
      words: `{gun} stood up as if {gun.he} was going to say something nice. Everybody had turned round to listen. It was a very small noise. {target} sat down again with a hand on {target.his} shirt, and looked at it, and said that it was a good shirt.\n\nThere are six people under your table, and one of them's praying. {gun} has put the thing down beside {gun.his} saucer and is just standing there. {target.He}'s still breathing. Seven people gave up their guns tonight because you'd asked them to.`,
      answers: {
        doctor: { say: `Get a doctor. Nothing else matters yet.`, hint: `{target.He} might live. {gun} would walk out of the front door.`, goes: [{ odds: 0.7, does: [(s) => { const t = s.p('target'); if (t) t.health = Math.max(15, t.health - 40); }, new Owes('target', 'v2_seat_doctor', 28), new Wound('target', 'v2_seat_meant', 40, 'gun'), new Talk(0, -10), new Standing(-4)], ends: `You had your thumb in it for twenty minutes, on your knees, in the gravy. {target.He} kept telling you about a horse. The doctor said that whoever it was had done it right. By the time that anybody looked round, there was an empty chair, and a very neat napkin.` }, { does: [(s) => { const t = s.p('target'); if (isAlive(t)) die(s.c, t, 'murder', s.n('gun')); }, new Talk(0, -14), new Standing(-6)], ends: `You had your thumb in it for twenty minutes. {target.He} was telling you about a horse, and then {target.he} wasn't.` }] },
        gun: { say: `Shut the door, and pick up the gun.`, hint: `It was your table. Everybody's watching you.`, does: [(s) => { const g = s.p('gun'), t = s.p('target'); if (isAlive(g)) die(s.c, g, 'murder', s.you.id); if (isAlive(t) && s.rng.chance(0.55)) die(s.c, t, 'murder', s.n('gun')); }, new Name('menace', 12), new Talk(6, 2), new Learns('you', 'nerve', 1), all(Slight, 'v2_seat_floor', 4)], ends: `{gun.He} nodded to you. {gun.He} even moved a cup out of the way. Afterwards the other six got up and brushed their knees, and nobody knew if they ought to finish the coffee.` },
        out: { say: `Get everybody else out by the kitchen.`, hint: `They'd remember who thought of them.`, does: [(s) => { const t = s.p('target'); if (isAlive(t) && s.rng.chance(0.65)) die(s.c, t, 'murder', s.n('gun')); }, all(Esteem, 'v2_seat_out', 6), new Talk(0, -8), new Learns('you', 'discretion', 1)], ends: `You passed them through a window, one at a time, like a removal. The big one got stuck. You could hear {gun} in the other room, talking quietly to {target}, and it sounded quite friendly.` },
      },
    },
    street: {
      stamp: 'ON THE PAVEMENT', art: 'street', mood: 'plain', size: 0.4,
      title: 'They want their guns back',
      words: `So that was the peace dinner. There are people on the pavement in their napkins, not looking at each other, and the boy can't find the tickets. One of them still has a fork. The lamb's hardly been touched.\n\nTomorrow there'll be seven different stories about whose fault it was. In five of them it's yours, for putting them there.`,
      answers: {
        sorry: { say: `Go round to each of them in the week, with some of the lamb.`, does: [new Talk(0, -4), new Name('generosity', 2), new Learns('you', 'presence', 1), all(Bond, 'v2_seat_dinner', 3)], ends: `Two of them let you in. One of them said that it was very good lamb.` },
        well: { say: `"Well. Nobody died."`, does: [new Talk(0, -6), all(Slight, 'v2_seat_floor', 3)], ends: `It was about four minutes before you were wrong about that. It was only the big one's heart, though, and he got over it.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
