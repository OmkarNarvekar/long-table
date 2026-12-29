// What it is like to be on the wrong end of a schemer (see schemers.ts): somebody has put a story about the player in the boss's
// ear, somebody has told the player's work as his own, or a friend has come with something that another man is supposed to have
// said. In the first the name is not given, and in the last it may not be true. Finding out is what brings a schemer into the open.
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { allowWait } from './directors/old';
import { caught, did, slyHooks } from './schemers';
import { Cap, first, He, he, him, his, nm } from './text';
import type { Outfit, Person } from './types';
import { isAlive, P, remember, skill, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pct = (n: number) => `${Math.round(n * 100)}%`;
const gone = 'It had blown over before the letter was opened.';
const up = (p: Person, n: number) => { p.standing = clamp(p.standing + n, 0, 100); };

function scene(c: Ctx, x: X): { by: Person; o: Outfit; boss?: Person; about?: Person } | undefined {
  const p = me(c), by = P(c.w, Number(x.by)), o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
  if (!o || !isAlive(by) || by.outfitId !== o.id) return undefined;
  const b = P(c.w, o.boss), a = x.about === undefined ? undefined : P(c.w, Number(x.about));
  if (x.about !== undefined && (!isAlive(a) || a.outfitId !== o.id)) return undefined;
  return { by, o, boss: isAlive(b) && b.id !== p.id ? b : undefined, about: a };
}
export const findOdds = (c: Ctx, by: Person) => clamp(0.42 + (skill(me(c), 'cunning') - skill(by, 'cunning')) * 0.035, 0.12, 0.85);
export const denyOdds = (c: Ctx) => clamp(0.4 + (skill(me(c), 'presence') - 7) * 0.035 + (me(c).standing - 30) / 250, 0.15, 0.85);
export const roomOdds = (c: Ctx, by: Person) => clamp(0.5 + (skill(me(c), 'presence') - skill(by, 'presence')) * 0.035, 0.15, 0.85);
/** The story sticks: less of a name, and a boss who looks at him differently. */
export const sticks = (c: Ctx, boss: Person | undefined, n = 1) => { up(me(c), -3 * n); if (boss) remember(c.w, boss.id, me(c).id, { kind: 'slight', act: 'heard_worse', w: 8 * n }); };

export function wireSchemers() {
  slyHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  registerSpecs({
    // the name is not in the letter: finding it is one of the answers
    sly_word: {
      title: () => 'Somebody has been talking',
      text: (c, x) => {
        const s = scene(c, x);
        if (!s || !s.boss) return gone;
        const B = nm(s.boss);
        return Number(x.blame)
          ? `${evMonth(c)}. A crate went missing off a truck in the spring, and ${B} has heard that it was your fault. You never saw the truck. You were at a christening, with forty people and a cake. But ${he(s.boss)} says it to you across the table with ${his(s.boss)} fork in the air, and ${he(s.boss)} knows the colour of the crate.`
          : `${evMonth(c)}. ${B} used to shove a chair out for you with ${his(s.boss)} foot. On Friday ${he(s.boss)} let you stand. ${Cap(his(s.boss))} driver tells you why, for a cigar: somebody has said that you count the envelope in the car, and that you do ${his(s.boss)} voice at parties. You have never done the voice at a party.`;
      },
      options: (c, x) => {
        const s = scene(c, x);
        if (!s || !s.boss) return [opt('let', 'Leave it')];
        return [
          opt('find', 'Find out who said it', `Cunning. ${pct(findOdds(c, s.by))} that you get the name, and everybody else gets it too. If not, the story stands.`),
          opt('deny', `Go to ${first(s.boss)} and say it isn't so`, `Presence. ${pct(denyOdds(c))} that ${he(s.boss)} believes you. You still won't know who it was.`),
          opt('let', 'Say nothing', 'You lose a little of your name. Whoever it was will think it worked.'),
        ];
      },
      auto: () => 'deny',
      resolve: (c, x, k) => {
        const s = scene(c, x);
        if (!s || !s.boss) return gone;
        const { by, o, boss } = s, p = me(c);
        if (k === 'find') {
          if (c.rng.chance(findOdds(c, by))) {
            caught(c, o, by, p, false); up(p, 2);
            remember(c.w, p.id, by.id, { kind: 'slight', act: 'whispered', w: 16 });
            return `You told four men four different things about yourself, and waited to see which one came back. It came back in nine days, and it was the one you told ${nm(by)}. You mentioned it at dinner, with ${first(boss)} there. ${first(by)} laughed, and then looked round to see who else was laughing.`;
          }
          sticks(c, boss);
          return 'You asked everybody. They were all very shocked, and one of them was lying. You bought eleven coffees and learned that the barber is getting a divorce.';
        }
        if (k === 'deny') {
          if (c.rng.chance(denyOdds(c))) return `You said it standing up, with your hat in your hand, and you didn't say it twice. ${first(boss)} pushed the chair out with ${his(boss)} foot. "Somebody doesn't like you," ${he(boss)} said, and asked for the salt.`;
          sticks(c, boss, 1.4);
          return `You said it wasn't so. ${first(boss)} asked how you knew what "it" was. You left by way of the kitchen, and the cook gave you a look.`;
        }
        sticks(c, boss);
        return 'You said nothing. Two men at the bar stopped talking when you came in, and one of them started again too quickly.';
      },
    },
    sly_credit: {
      title: (c, x) => `${first(c.w.people[Number(x.by)])} tells it better`,
      text: (c, x) => {
        const s = scene(c, x);
        if (!s) return gone;
        return `You come in late, and ${nm(s.by)} is telling them about a job. The dog, the wrong door, the watchman asleep with a sandwich on his chest. It's a good story. It's your story. You were there with the dog. ${He(s.by)} was in bed with a cold. ${He(s.by)} sees you, waves you over and shifts along. "Sit, sit," ${he(s.by)} says. "I'm just coming to the good part."`;
      },
      options: (c, x) => {
        const s = scene(c, x);
        if (!s) return [opt('let', 'Leave it')];
        return [
          opt('room', '"What was the dog called?"', `Presence. ${pct(roomOdds(c, s.by))} that the room turns on ${him(s.by)}. If it doesn't, you look small.`),
          opt('price', 'Let him finish, then follow him out'.replace('him finish', `${him(s.by)} finish`).replace('follow him', `follow ${him(s.by)}`), `${He(s.by)} pays you to forget it. Nobody else hears, and ${he(s.by)} keeps the credit.`),
          opt('let', 'Sit down and laugh', `${He(s.by)} goes up a little and you go down a little.`),
        ];
      },
      auto: () => 'let',
      resolve: (c, x, k) => {
        const s = scene(c, x);
        if (!s) return gone;
        const { by, o } = s, p = me(c), F = first(by);
        if (k === 'room') {
          if (c.rng.chance(roomOdds(c, by))) { caught(c, o, by, p, false); up(p, 4); return `${F} said the dog didn't have a name. You said it was Duchess, it was on the collar, and it bit you, and you put your foot on the table and showed them where. They made you tell it again from the start.`; }
          up(by, 3); up(p, -4);
          return `"Rex," said ${F}, straight away. Everybody laughed. You said it was Duchess, and somebody told you to relax, it was only a story.`;
        }
        if (k === 'price') {
          const n = Math.max(0, Math.min(Math.round(by.wealth), 150));
          up(by, 2); by.wealth -= n; p.wealth += n;
          if (n) (c.w.ledger ??= []).push({ day: c.w.day, line: `${nm(by)}, for a story`, amount: n });
          return n ? `You caught up with ${him(by)} by the coats. ${F} was very decent about it and had $${n} out before you'd finished the sentence, in an envelope. ${He(by)} already had an envelope.` : `You caught up with ${him(by)} by the coats. ${F} turned out ${his(by)} pockets for you. There was a bus ticket, and a button.`;
        }
        up(by, 3); up(p, -2);
        return `You laughed in the right places. ${F} did the watchman's voice. It was better than the real watchman's.`;
      },
    },
    // it may be true. `so` says whether it is
    sly_friend: {
      title: (c, x) => `${first(c.w.people[Number(x.by)])} hates to bring it up`,
      text: (c, x) => {
        const s = scene(c, x);
        if (!s || !s.about) return gone;
        const { by, about } = s, A = nm(about);
        return me(c).rank === 'boss'
          ? `${nm(by)} stays behind after the others have gone, stacking plates, which nobody has ever seen ${him(by)} do. It's about ${A}. ${He(by)} hates to bring it up. ${He(by)} loves ${first(about)} like family. But ${first(about)} has been saying the chair has got too big for you, and saying it to people who write things down.`
          : `${nm(by)} takes your arm outside the club and walks you as far as the hydrant. It's about ${A}. ${He(by)} hates to bring it up. ${He(by)} told ${his(by)} wife ${he(by)} wouldn't. But ${first(about)} has been saying you'd sell your own mother and take a cheque for it, and ${he(by)} thought you should hear it from a friend.`;
      },
      options: (c, x) => {
        const s = scene(c, x);
        if (!s || !s.about) return [opt('let', 'Leave it')];
        const A = first(s.about), F = first(s.by);
        return [
          opt('believe', `Thank ${him(s.by)}, and cut ${A} dead`, `${F} will be glad you listened. ${A} loses some of ${his(s.about)} name, and will wonder what ${he(s.about)} did.`),
          opt('ask', 'Ask around before you do anything', `Cunning. ${pct(findOdds(c, s.by))} that you find out whether ${A} ever said it.`),
          opt('face', `Walk ${F} straight over to ${A}`, `If it's a lie, everybody will know by supper. If it's true, you will have it out with ${A} on the pavement, and ${F} won't tell you anything again.`),
          opt('let', '"People say things"', 'Nothing comes of it.'),
        ];
      },
      auto: () => 'let',
      resolve: (c, x, k) => {
        const s = scene(c, x);
        if (!s || !s.about) return gone;
        const { w } = c, { by, o, about } = s, p = me(c), so = Number(x.so) === 1, F = first(by), A = first(about);
        const lie = () => { did(w, by, 'setup', about.id); };
        if (k === 'believe') {
          if (!so) lie();
          up(about, -5); up(by, 2);
          remember(w, about.id, p.id, { kind: 'slight', act: 'set_at_odds', w: 12 });
          remember(w, by.id, p.id, { kind: 'esteem', act: 'listened', w: 8 });
          return `On Sunday you walked past ${A} with ${his(about)} hand out. ${He(about)} stood there and looked at the hand. By Monday nobody was sitting with ${him(about)} either, and ${F} had moved up a chair.`;
        }
        if (k === 'ask') {
          if (!c.rng.chance(findOdds(c, by))) return `You asked a waiter, a cousin and a man who parks cars. One said yes, one said no, and one said it was about somebody else with your hat.`;
          if (so) { remember(w, p.id, about.id, { kind: 'slight', act: 'set_at_odds', w: 10 }); remember(w, p.id, by.id, { kind: 'esteem', act: 'warned_boss', w: 6 }); return `It was true. ${A} had said it, on a Wednesday, to a full table, and done the hand movements. ${F} had even been kind about it. ${He(by)} left out the part about your car.`; }
          lie(); caught(c, o, by, about, false);
          return `${A} never said it. On the night in question ${A} was in hospital having a toe looked at. The only man who had ever heard the remark was ${F}, and ${F} had made it to two other people, about them.`;
        }
        if (k === 'face') {
          if (so) { remember(w, about.id, p.id, { kind: 'esteem', act: 'came_to_him', w: 6 }); remember(w, about.id, by.id, { kind: 'slight', act: 'whispered', w: 14 }); remember(w, by.id, p.id, { kind: 'slight', act: 'set_at_odds', w: 10 }); return `${A} went red, and then said yes, ${he(about)} had said it, and ${he(about)} had been drunk, and what about it. You shouted at each other in front of a fruit stand until it was over. ${F} had gone. ${He(by)} had left ${his(by)} hat.`; }
          lie(); caught(c, o, by, about, false); up(p, 2);
          remember(w, about.id, by.id, { kind: 'slight', act: 'whispered', w: 18 });
          remember(w, about.id, p.id, { kind: 'esteem', act: 'came_to_him', w: 12 });
          return `You had ${F} by the elbow the whole way. "Say it again," you told ${him(by)}, "the way you said it to me." ${A} waited. ${F} said it must have been some other ${A}. They heard ${A} laughing in the bakery across the street.`;
        }
        return `"People say things," you told ${him(by)}. ${F} said that was very big of you. ${He(by)} looked put out.`;
      },
    },
  });
  allowWait('sly_credit', 20); allowWait('sly_friend', 30); allowWait('sly_word', 20);
}
