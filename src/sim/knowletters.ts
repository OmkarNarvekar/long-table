// Letters about what men know and who is talking: a man in a cell who was on your jobs, one who feels cheated and has worked out what
// it is worth, a detective who knows too much about one night; the squad being got together downtown; and the boy from a street
// that thinks well of you. Registered at startup (see wire.ts).
import { counsel } from './somebody';
import { evOpt as opt, raise, registerSpecs } from './events';
import { allowWait } from './directors/old';
import type { Person } from './types';
import { isAlive, isInside, P, remember, skill, type Ctx } from './world';
import { first, He, he, him, his, nm } from './text';
import { infl } from './kit';
import { bump, isOwn, leadOf, sawHim } from './crews';
import { goesToThem, hush, hushPrice, knowHooks, pathOf, tongueOf, whatHeKnows, workList } from './knows';
import { answerBrew, brewHooks, hottest, stringsPrice, type BrewAnswer } from './brew';
import { politicalHold } from './crackdown';
import { moodHooks } from './mood';
import { enlist } from './family';
import { moveSentiment } from './street';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, x: X) => c.w.people[Number(x.who)];
/** All he has on the player is that the player told him to. */
export const sentOnly = (c: Ctx, m: Person): boolean => { const xs = whatHeKnows(c.w, m, me(c).id); return xs.length > 0 && xs.every((x) => !x.men.includes(me(c).id)); };
const era = (c: Ctx, n: number) => Math.round((n * infl(c.w)) / 5) * 5;
const pay = (c: Ctx, n: number, line: string) => { me(c).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); };
const cost = (c: Ctx, n: number) => (me(c).wealth < n ? 'You do not have it.' : undefined);
const listed = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function wireKnows() {
  knowHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  brewHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  moodHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  allowWait('corner_kid', 40);
  registerSpecs({
    held_knows: {
      title: (c, x) => `They've got ${first(who(c, x))}, and ${he(who(c, x))} ${sentOnly(c, who(c, x)) ? 'did it on your word' : 'was there'}`,
      text: (c, x) => {
        const m = who(c, x), xs = whatHeKnows(c.w, m, me(c).id), t = tongueOf(c, m);
        return `${nm(m)} is in a cell with a detective who has brought ${him(m)} a sandwich. ${sentOnly(c, m) ? `You gave ${him(m)} the word for ${workList(xs, 3)}, and ${he(m)} is the one who can say so` : `${first(m)} was with you on ${workList(xs, 3) || 'one thing and another'}`}. ${t === 'holds' ? `${He(m)} ate the sandwich and asked if there was another one. That's all they've had out of ${him(m)}, and people who know ${him(m)} say that's all they'll get.` : t === 'might' ? `So far ${he(m)}'s talked about the ball scores. ${He(m)} keeps asking what day it is, though.` : `${He(m)} hasn't said anything yet. ${He(m)}'s been crying, the turnkey says, and asking what other men got.`}`;
      },
      options: (c, x) => {
        const m = who(c, x), n = era(c, 250), h = era(c, 40);
        return [
          { ...opt('lawyer', `Send ${counsel(c.w)}, tonight ($${n})`, `A lawyer in the room, and ${he(m)} is out sooner. The surest way to keep ${him(m)} quiet.`, cost(c, n)), off: !!cost(c, n) },
          { ...opt('home', `Look after ${his(m)} people ($${h})`, 'It helps, some. A ham is not a lawyer.', cost(c, h)), off: !!cost(c, h) },
          opt('word', 'Have somebody say hello to him in there'.replace('him', him(m)), `${He(m)} will be frightened of you, and will keep quiet while ${he(m)} is. ${He(m)} will not forget it.`),
          opt('leave', `“${first(m)} knows what to do”`, 'Costs nothing. You find out what kind of man he is.'.replace('man he', m.sex === 'm' ? 'man he' : 'woman she')),
        ];
      },
      auto: (c) => (me(c).wealth > era(c, 700) ? 'lawyer' : 'home'),
      resolve: (c, x, k) => {
        const m = who(c, x), p = me(c), w = c.w;
        if (!m || !isAlive(m)) return;
        if (isOwn(w, m)) sawHim(w, m);
        if (k === 'lawyer' && !cost(c, era(c, 250))) {
          pay(c, era(c, 250), `a lawyer for ${nm(m)}`);
          if (!m.inside && m.prisonUntil && m.prisonUntil > w.day) m.prisonUntil = w.day + Math.ceil((m.prisonUntil - w.day) * 0.5);
          remember(w, m.id, p.id, { kind: 'debt', act: 'looked_after_inside', w: 14 }); bump(w, leadOf(m), 2); hush(w, m, 14);
          return `${counsel(c.w)} told the detective to finish his own sandwich. ${first(m)} has said nothing since but ${his(m)} name, and ${he(m)} spelled it for them.`;
        }
        if (k === 'home' && !cost(c, era(c, 40))) { pay(c, era(c, 40), `something for ${nm(m)}'s people`); remember(w, m.id, p.id, { kind: 'debt', act: 'looked_after_inside', w: 5 }); hush(w, m, 6); return `A boy went up four flights with a ham and an envelope. By visiting day ${first(m)} had heard about the ham from three people.`; }
        if (k === 'word') {
          remember(w, m.id, p.id, { kind: 'dread', act: 'told_to_keep_quiet', w: 14 }); remember(w, m.id, p.id, { kind: 'slight', act: 'told_to_keep_quiet', w: 7 });
          bump(w, leadOf(m), -2); hush(w, m, 12, 240);
          return `A man with no neck sat down across from ${first(m)} at breakfast and gave ${him(m)} your regards. Then he ate ${first(m)}'s eggs.`;
        }
        remember(w, m.id, p.id, { kind: 'slight', act: 'left_holding', w: 10 }); bump(w, leadOf(m), -3);
        return `Nobody went. The detective came back at six with another sandwich.`;
      },
    },
    wants_paying: {
      title: (c, x) => `${first(who(c, x))} has a good memory`,
      text: (c, x) => {
        const m = who(c, x), xs = whatHeKnows(c.w, m, me(c).id);
        return `${nm(m)} caught you outside the barber's. ${He(m)} wanted to talk about old times, ${workList(xs, 2)} mostly, who stood where and what they had on. ${He(m)} doesn't feel ${he(m)} did well out of it. “I got a memory like a priest,” ${he(m)} said. “I'd love to lose it. I figure $${hushPrice(c.w, m).toLocaleString()}.”`;
      },
      options: (c, x) => {
        const m = who(c, x), n = hushPrice(c.w, m);
        return [
          { ...opt('pay', `“Here. Buy yourself a hat” ($${n.toLocaleString()})`, `It squares ${him(m)} for a year or so. A greedy man may come back.`, cost(c, n)), off: !!cost(c, n) },
          opt('scare', '(Presence) “Say that again, slower”', `If ${he(m)} believes you, ${he(m)} forgets for nothing. If not, ${he(m)} goes straight to the precinct.`),
          opt('no', '“You were paid”', `${He(m)} may be all talk. ${He(m)} may not.`),
        ];
      },
      auto: () => 'no',
      resolve: (c, x, k) => {
        const m = who(c, x), p = me(c), w = c.w, rng = c.rng;
        if (!m || !isAlive(m)) return;
        const n = hushPrice(w, m);
        if (k === 'pay' && !cost(c, n)) {
          pay(c, n, `a bad memory for ${nm(m)}`); m.wealth += n;
          remember(w, m.id, p.id, { kind: 'debt', act: 'made_it_right', w: 14 });
          hush(w, m, 18, m.traits.includes('greedy') ? 240 : 540);
          return `${He(m)} counted it, and by the time ${he(m)} got to the end ${he(m)} couldn't have told you what year it was.`;
        }
        if (k === 'scare' && rng.chance(Math.max(0.15, Math.min(0.9, 0.35 + (skill(p, 'presence') - 9) * 0.04 + p.rep.menace / 200 - (skill(m, 'nerve') - 9) * 0.03)))) {
          remember(w, m.id, p.id, { kind: 'dread', act: 'told_to_keep_quiet', w: 16 }); hush(w, m, 14, 300);
          return `${He(m)} didn't say it again, at any speed. ${He(m)} said ${he(m)}'d been kidding, and that you looked well, and ${he(m)} walked off in the wrong direction for ${his(m)} house.`;
        }
        remember(w, m.id, p.id, { kind: 'slight', act: 'told_to_keep_quiet', w: 6 });
        if (k === 'scare' || rng.chance(0.45)) { const t = goesToThem(c, m); if (t) return t; }
        return `${He(m)} said fine, fine, forget ${he(m)} mentioned it. ${He(m)}'s mentioned it to two other people since.`;
      },
    },
    job_known: {
      title: () => 'They know about it',
      text: (c, x) => {
        const w = c.w, it = (w.work ?? []).find((y) => y.id === Number(x.work)), p = me(c);
        if (!it) return 'A detective asked about something he had no business knowing.';
        const there = it.men.filter((id) => id !== p.id && isAlive(P(w, id))).map((id) => w.people[id]);
        const rat = P(w, x.rat === undefined ? undefined : Number(x.rat));
        return `A detective named Corrigan has been asking about ${it.what} in ${w.hoods[it.hood]?.name ?? 'the city'}. Good questions, too. He knows which door, and he knows who was cold. ${!it.men.includes(p.id) && !rat ? `He also knows you weren't there, and wants to hear why you sent somebody. ${nm(P(w, pathOf(it)[pathOf(it).indexOf(p.id) - 1]))} is the one you told.` : rat ? `A friend at the precinct let you read a page of it upside down on his desk, and it's ${nm(rat)} talking.` : there.length === 1 ? `Two people were there. You're one of them, and the other is ${nm(there[0])}.` : `He could only have got that from somebody who was there. That's you, ${listed(there.map(nm))}.`}`;
      },
      options: () => [opt('ok', 'Think about who')],
      auto: () => 'ok',
      resolve: () => undefined,
    },
    brewing: {
      title: () => 'Somebody is ordering telephones',
      text: (c) => {
        const w = c.w, b = w.brew, o = b ? w.outfits[b.outfit] : undefined;
        if (!b || !o) return 'There was talk of a squad, and then there was no more talk.';
        return `A typist ${b.level === 'federal' ? 'at the federal building' : 'at City Hall'} has a brother who owes money to a man you eat lunch with. She's typed a letter asking for ${b.level === 'federal' ? 'eleven desks and a wire room' : 'nine desks and two cars'}, and the name on it is ${o.name}. The reason they give is ${b.why}. Nobody's signed it yet. They'll look at it again in a couple of months, and if ${o.name} ${/s$/.test(o.name) ? 'are' : 'is'} still in the papers, they'll sign.`;
      },
      options: (c) => {
        const w = c.w, p = me(c), b = w.brew, o = b ? w.outfits[b.outfit] : undefined;
        const top = p.rank === 'boss' || p.rank === 'underboss';
        const hot = hottest(w), n = stringsPrice(w), hold = b ? politicalHold(w, b.outfit, b.level) : 0;
        return [
          opt('quiet', top ? '“Everybody goes quiet”' : 'Go quiet yourself', top ? 'Every place runs quiet: a quarter less money, much less heat. The best chance of it passing.' : 'Your own places run quiet, and you stay home nights. It helps, as much as one man can.'),
          ...(hot ? [opt('away', `Get ${nm(hot)} out of town`, `${He(hot)} is the one whose picture they have. You do without ${him(hot)} for three months or so.`)] : []),
          ...(top ? [{ ...opt('strings', `Spend a favour downtown ($${n.toLocaleString()})`, hold > 0.3 ? 'You have friends there. It counts for something.' : 'You have few friends there. It may count for nothing.', cost(c, n)), off: !!cost(c, n) }] : o && o.boss !== p.id ? [opt('tell', 'Take it to the boss', 'He may close the whole outfit down for a season, or he may offer you lunch.'.replace('He may', P(w, o.boss)?.sex === 'f' ? 'She may' : 'He may').replace('or he', P(w, o.boss)?.sex === 'f' ? 'or she' : 'or he'))] : []),
          opt('ride', '“There\'s always a squad”', 'Nobody loses a night\'s money. If they sign it, they sign it.'),
        ];
      },
      auto: () => 'quiet',
      resolve: (c, _x, k) => answerBrew(c, k as BrewAnswer),
    },
    corner_kid: {
      title: () => 'A boy on the corner',
      text: (c, x) => { const m = who(c, x), h = c.w.hoods[m.hood]?.name ?? 'the neighbourhood'; return `${nm(m)} has been standing outside your door since seven with ${his(m)} hair wet down. ${He(m)}'s from ${h}, where your name is good, and ${his(m)} grandmother told ${him(m)} if ${he(m)} was going to ruin ${his(m)} life ${he(m)} should do it with decent people. ${He(m)} can carry things, ${he(m)} says. ${He(m)} showed you ${his(m)} arms.`; },
      options: (c, x) => { const m = who(c, x); return [opt('yes', '“Come in. Wipe your feet”', `${He(m)} joins the outfit with your name behind ${him(m)}.`), opt('no', '“Go back to school”', `${h1(c, m)} will hear that you sent ${him(m)} home, and like you for it.`)]; },
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const m = who(c, x), p = me(c), o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
        if (!m || !isAlive(m) || m.outfitId !== null || !o || isInside(c.w, p)) return;
        if (k === 'yes') { enlist(c, o, m, p); return `${first(m)} wiped ${his(m)} feet for about a minute. ${He(m)}'s with ${o.name} now, and ${he(m)} tells people it was you.`; }
        moveSentiment(c.w, m.hood, o.id, 3, 0);
        return `You gave ${him(m)} a dollar and pointed. ${He(m)} went the way you pointed. The grandmother sent a jar of peppers.`;
      },
    },
  });
}
const h1 = (c: Ctx, m: { hood: number }) => c.w.hoods[m.hood]?.name ?? 'The street';
