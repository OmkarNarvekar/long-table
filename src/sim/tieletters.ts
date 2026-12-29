// The letters of friends and rivals: a man offers his hand, and the news when a friendship ends, a rival is named, or a friend dies.
// Registered at startup (see wire.ts).
import { evMonth, evOpt as opt, registerSpecs, raise } from './events';
import { allowWait } from './directors/old';
import { isAlive, remember, type Ctx } from './world';
import { first, he, his, He, nm, theirs } from './text';
import { friendBar, makeFriends, tieHooks } from './ties';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, x: Record<string, number | string>) => c.w.people[Number(x.who)];

export function wireTies() {
  tieHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  registerSpecs({
    tie_offer: {
      title: (c, x) => `${first(who(c, x))} offers you ${his(who(c, x))} hand`,
      text: (c, x) => {
        const o = who(c, x);
        return `${evMonth(c)}. ${nm(o)} found you after the others had gone and said it plainly. Over the months you have been through enough together that ${he(o)} does not think of you as one of the crowd. ${He(o)} wants it understood, by the two of you and by anyone who asks, that ${he(o)} is your friend. A man can keep only a few. ${He(o)} is asking to be one of yours, and offering you a place among ${theirs(o)}.`;
      },
      options: (c, x) => {
        const o = who(c, x), p = me(c);
        const bar = o && p ? friendBar(c.w, p, o, true) : 'Not now.';
        return [
          { ...opt('yes', `Take ${his(o)} hand`, 'A friend will not plot against you, will tell you what he hears, and works better at your side. He will also be told, when you fall out.', bar), off: !!bar },
          ...(bar ? [opt('later', `Shake ${his(o)} hand, and say there is time`, 'Nothing is agreed, and nobody is offended.')] : []),
          opt('no', 'Thank him, and say you do not make friends in this business', 'He will understand. He will also remember that he asked.'),
        ];
      },
      auto: (c, x) => { const o = who(c, x); const p = me(c); return o && p && !friendBar(c.w, p, o, true) ? 'yes' : 'no'; },
      resolve: (c, x, k) => {
        const o = who(c, x), p = me(c);
        if (!o || !p || !isAlive(o)) return;
        if (k === 'yes') { if (friendBar(c.w, p, o, true)) return `It was not to be, after all.`; makeFriends(c, p, o); return `You shook ${first(o)}'s hand, and then you did not let go of it at once. That is how it was done.`; }
        if (k === 'later') { (c.w.player.cool ??= {})[`tie:${o.id}`] = c.w.day + 150; return `You shook it, and ${first(o)} said there was no hurry. Then nobody could think of anything to say, and ${he(o)} asked you who had won the fight.`; }
        remember(c.w, o.id, p.id, { kind: 'slight', act: 'turned_down', w: 3 });
        return `${first(o)} nodded, and finished ${his(o)} drink. It was not mentioned again.`;
      },
    },
    tie_news: {
      title: (c, x) => {
        const o = who(c, x);
        return x.what === 'broken' ? `${first(o)} is no friend of yours now` : x.what === 'died' ? `${first(o)} is dead` : `${first(o)} and you are rivals`;
      },
      text: (c, x) => {
        const o = who(c, x);
        if (x.what === 'broken') return `${evMonth(c)}. ${String(x.why)} ${nm(o)} used to be one of the three or four men you could say anything to. You will pass each other at the club, and it will be civil. It will be nothing else.`;
        if (x.what === 'died') return `${evMonth(c)}. ${nm(o)} is dead. ${He(o)} was a friend, which is a thing a man has few of in this business, and now you have one fewer.`;
        return `${evMonth(c)}. It has come to this: everybody who sits at the table knows that ${nm(o)} and you are rivals. Nobody says it. They look at the two of you, and at the door, and at the money. ${He(o)} will not work beside you, and ${he(o)} will watch what you do. You will do the same.`;
      },
      options: () => [opt('ok', 'Go on')],
      resolve: () => undefined,
    },
  });
  allowWait('tie_offer', 60);
  allowWait('tie_news', 30);
}
