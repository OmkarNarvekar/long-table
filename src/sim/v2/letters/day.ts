// His job in the daytime and the thing that he wants (day/): the man who has heard about it, and who they say robbed the place.
import { addWords } from '../../cards/say';
import { jail } from '../../prison';
import { he } from '../../text';
import { remember } from '../../world';
import { AIMS, type AimKey } from '../data/aims';
import { about } from '../heard';
import { aimOf, check, RULES } from '../day/aim';
import { bossOf, lead, moveGood } from '../day/kit';
import { leave, post } from '../day/post';
import { cap, isAlive, lim, me, pay, skill, v2 } from '../kit';
import { Bond, Esteem, him, Kindness, NotePart, Offer, Owes, Slight, sum, Talk, type Stage } from './kit';
import { Booked, guarded, named } from './own';

const offer = guarded({ stamp: 'THE DAY', art: 'table' });
const kindness = guarded({ stamp: 'THE DAY', art: 'paper' });

// ---- he knows what you want
const moot = (s: Stage) => { const a = aimOf(s.w); return isAlive(s.p('who')) && a && a.key === s.x.key ? undefined : { said: 'It had stopped mattering by the time that you answered.' }; };
const rule = (s: Stage) => RULES[aimOf(s.w)!.key];
/** He is as good as his word. If the work is being heard about, he may have some to mention as well. */
const helps = (mention: boolean) => (s: Stage) => {
  const { c, w } = s, p = s.p('who')!, a = aimOf(w)!, said = about(p, rule(s).help(c, a));
  s.x.told = cap(said);
  if (mention && isAlive(p)) { const h = p.hood, l = lead(c, h, p); s.x.more = l ? ` Then ${he(p)} mentioned “${l}”, in ${w.hoods[h].name}, and how glad ${he(p)}'d be if somebody were to see to it.` : ''; }
  check(c);
};
const worked = (s: Stage) => !!v2(s.w).work && isAlive(s.p('who'));
/** He is in the way. */
const harms = (s: Stage) => { s.x.told = cap(about(s.p('who')!, rule(s).harm(s.c, aimOf(s.w)!))); };
const inTheWay = [new Slight('you', 'v2_in_my_way', 9, 'who'), harms];
const NOTHING = `{who.full} looked at you for some time, and put the sugar back where it had been. "Good," {who.he} said. "I'd have thought less of you." It isn't clear what that means. Nothing has happened yet.`;

// ---- they say that it was him
const itsBoss = (s: Stage) => [bossOf(s.w)];
const boss = (s: Stage) => { const b = bossOf(s.w); if (b) s.x.boss = b.id; };

addWords({
  v2aim: (s) => AIMS[s.x.key as AimKey].said,
  v2told: (s) => String(s.x.told ?? ''),
  v2tolead: (s) => String(s.x.more ?? ''),
  /** Where he works, or worked. */
  v2place: (s) => { const d = post(s.w); return d ? cap(d.name) : 'The place'; },
});

export const DAY_LETTERS = [
  offer('v2_aim', moot, {
    formula: new Offer('who'),
    cast: { who: him(), key: new NotePart(() => 'house'), mark: him(true), club: named() },
    title: '{who.He} knows what you want[key:ruin?, and who|]',
    words: `{who.full}[club?, who's with {club},|] was sitting in the café when you came in, at the table that you like. {who.He} had ordered for you, and it was the right thing.\n\n"I hear that you want {v2aim}[mark?, and that {mark.he}'s called {mark.last}|]," {who.he} said. "It's a fine thing to want. I might be able to do something about it. One way," {who.he} said, and moved the sugar, "or the other."`,
    gone: 'It had stopped mattering by the time that you answered.',
    auto: 'no',
    answers: {
      yes: {
        is: 'take', say: '"What would it cost me?"', hint: `{who.He}'ll help, and you'll owe {who.him}.`, does: [new Owes('you', 'v2_helped', 14, 'who'), new Bond('who', 'v2_owes_me', 10)],
        goes: [
          { when: worked, does: [helps(true)], ends: `"Nothing," said {who.full}. "What are friends for?" {v2told}{v2tolead}` },
          { does: [helps(false)], ends: `"Nothing," said {who.full}. {v2told}` },
        ],
      },
      lie: {
        is: 'refuse', say: '"Me? I want a dog."', hint: [[(s) => skill(s.you, 'cunning') >= 11, 'You can say it with a straight face.'], [(s) => skill(s.you, 'cunning') < 11, `{who.He}'ll be watching your face.`]],
        goes: [
          { odds: (s) => lim(0.45 + (skill(s.you, 'cunning') - 9) * 0.045, 0.1, 0.93), does: [(s) => { const a = aimOf(s.w)!; a.known = undefined; a.since = s.w.day; }], ends: `You talked about dogs for twenty minutes. {who.full} went away certain that {who.he} had been told something stupid by somebody stupid. You'll have to get a dog.` },
          { odds: 0.7, does: inTheWay, ends: `"What kind of dog?" said {who.full}, and you couldn't think of one.\n\n{v2told}` },
          { ends: NOTHING },
        ],
      },
      no: {
        is: 'refuse', say: `"It's nobody's business."`, hint: `It isn't. That has never stopped anybody.`,
        goes: [{ odds: 0.55, does: inTheWay, ends: `"As you like," said {who.full}. {who.He} paid for your coffee.\n\n{v2told}` }, { ends: NOTHING }],
      },
    },
  }),
  kindness('v2_blamed', () => undefined, {
    formula: new Kindness('who'),
    cast: { who: him(), boss: him(true), take: new NotePart(() => 0), cost: sum(110) },
    title: 'They say that it was {who}',
    words: `{v2place} was robbed by somebody who knew it. Everybody can see that. [boss? {boss.full}|The boss] has thought about it for a week, and has settled on {who.full}, who was late on the Tuesday and has a brother in prison. They came for {who.him} at dinner time. {who.He} still had {who.his} sandwich.\n\n{who.He} looked round at all of you as {who.he} went. {who.He} wasn't looking for anybody in particular.`,
    gone: 'It was over before you had made up your mind.',
    auto: 'let',
    answers: {
      let: {
        is: 'pass', say: 'Go on with your work', hint: 'It was a good job, and nobody is looking at you.',
        does: [(s) => { const { w, rng } = s, p = s.p('who')!, g = v2(w).small; jail(s.c, p, rng.int(8, 20) / 12, 'a robbery that he had nothing to do with'); if (g) g.nerve = lim(g.nerve - 12); if (rng.chance(0.4)) remember(w, p.id, s.you.id, { kind: 'betrayal', act: 'v2_let_me', w: 24 }); }],
        ends: `You went on with your work. {who.full} got over a year. There's a new face at the next bench who whistles. The job's a good one, and nobody has asked you anything. You've stopped bringing sandwiches.`,
      },
      lawyer: {
        is: 'give', say: 'Send a lawyer, from nobody: {cost}', hint: `They haven't got much. A good one would have it thrown out.`, cost: 'cost',
        does: [new Booked('cost', 'a lawyer, for somebody'), new Owes('who', 'v2_lawyer', 18), (s) => { const d = post(s.w); if (d) d.trust = lim(d.trust - 4); }],
        ends: `{who.He} was out in nine days. The lawyer had a stammer, and he used it. {who.full} has been asking everybody who paid, and has begun to look at you when {who.he} asks.`,
      },
      own: {
        is: 'give', say: 'Go into the office, and put the money on the desk', hint: `You'd lose the job, and the money. You'd be able to look at people.`,
        does: [boss, new Esteem(itsBoss, 'v2_owned_up', 12), new Owes('who', 'v2_owned_up', 24), (s) => { const { w } = s, d = post(w); pay(w, -Math.min(me(w).wealth, s.n('take') || 0), `given back to ${d?.name ?? 'them'}`); moveGood(w, me(w).hood, 16); }, new Talk(0, 9), (s) => { leave(s.w, 'You told them that it was you.'); }],
        ends: `[boss? {boss.full}|The boss] counted it, and didn't say anything until the end. "Get out," [boss? {boss.he}|he] said, "before I shake your hand." {who.full} was home for supper. By the morning the whole street had a version of it, and in all of them you come out rather well.`,
      },
    },
  }),
];
