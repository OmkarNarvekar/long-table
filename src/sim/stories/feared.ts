// Being near one of the men people are afraid of, on a day when you have done nothing at all. What happens when you have
// crossed one is in feared.ts; these are the scenes that tell you which kind he is.
import { believed, holdsPlace } from '../feared';
import { denHooks } from '../approaches';
import type { Person } from '../types';
import { skill, type Ctx } from '../world';
import { He, he, him, his, theirs } from '../text';
import { crew, dread, esteem, inLife, me, money, off, opt, pay, per, pickFrom, price, short, slight, standing, stories, variant, vary } from './kit';

const holder = (c: Ctx, p: Person, rank: string, feared = true) => (inLife(p) && p.rank !== 'boss' ? pickFrom(c, crew(c.w, p, (q) => q.rank === rank && holdsPlace(q) && q.houseId !== p.houseId && !!q.seat && (!feared || believed(q.seat.word) !== 'easy'))) : undefined);

stories([
  {
    key: 'sent_for', where: 'table', stamp: 'SENT FOR', art: 'car', every: 30, weight: 2.2,
    cast: (c, p) => { const u = holder(c, p, 'underboss'); return u && p.rank !== 'consigliere' ? { by: u.id, v: variant(c, 2) } : undefined; },
    title: (c, x) => `${per(c, x.by)?.first} wants to see you`,
    text: (c, x) => {
      const u = per(c, x.by)!;
      return vary(x, [
        `"${u.first} ${u.last} wants to see you." The kid says it from the doorway and won't come in. He doesn't know what about. You go back over the month, then over the year. You kissed everybody at home twice. The car takes the long way, or it feels like it. In the kitchen they give you a chair facing the wall clock. At ten to eleven ${u.first} comes in with ${his(u)} sleeves rolled and asks if you know anything about boilers.`,
        `They sent for you at dinner, and your wine is still on the table at home with a saucer over it. Nobody on the stairs would say what it was. ${u.first} ${u.last} is behind a desk with one lamp on, and there's a sheet of oilcloth on the floor that you try hard not to look at. "They're painting," ${he(u)} says, after a while. ${He(u)} lets you have a while before ${he(u)} says it.`,
      ]);
    },
    options: (c, x) => { const u = per(c, x.by)!; return [
      opt('steady', '"Whatever you need. What is it?"', `Nerve ${skill(me(c), 'nerve')}. Don't let ${him(u)} see your hands.`),
      opt('tell', '"Before you say anything, there\'s something you should know."', `Give ${him(u)} something you had no need to. ${He(u)} likes that in a man, and ${he(u)} will use it.`),
    ]; },
    auto: () => 'steady',
    resolve: (c, x, k) => {
      const p = me(c), u = per(c, x.by);
      if (!u) return;
      dread(c.w, p, u, 'summoned', 8);
      if (k === 'tell') { esteem(c.w, u, p, 'spoke_for', 6); standing(p, -2); return `You told ${him(u)} about the forty dollars in April. ${u.first} hadn't known about the forty dollars in April. ${He(u)} thanked you, and wrote it on the blotter, and then ${he(u)} told you it was about a wedding present.`; }
      if (c.rng.chance(0.4 + skill(p, 'nerve') * 0.035)) { esteem(c.w, u, p, 'spoke_for', 8); standing(p, 2); return `It was about ${his(u)} nephew's car. It took five minutes. "Most of them sweat," ${u.first} said at the door, and looked at your forehead with real interest.`; }
      return `It was nothing. It was a question about a cousin's licence. You answered it in a voice you hadn't heard since you were twelve. All the way home you told yourself what you should have said.`;
    },
  },
  {
    key: 'counsel_knows', where: 'table', stamp: 'A QUIET WORD', art: 'table', every: 36, weight: 2,
    cast: (c, p) => { const k = holder(c, p, 'consigliere'); return k ? { by: k.id, v: variant(c, 2), amount: price(c.w, 60 + p.standing * 3) } : undefined; },
    title: (c, x) => `${per(c, x.by)?.first} knows something`,
    text: (c, x) => {
      const k = per(c, x.by)!, s = me(c).secrets.find((q) => q.kind !== 'informant');
      const what = s ? denHooks.secret?.(c.w, me(c), s.kind, s.about) : undefined;
      return what
        ? `${k.first} ${k.last} moves over on the bench to make room for you. ${He(k)} feeds a pigeon. "It's a hard thing to keep to yourself," ${he(k)} says, and then ${he(k)} says it, all of it, in one plain sentence: ${what}. The pigeon gets another crumb. "I'm only sorry you have to carry it alone."`
        : `${k.first} ${k.last} moves over on the bench to make room for you. "I looked into you," ${he(k)} says, feeding a pigeon. "Don't be offended. I look into everybody." ${He(k)} tells you your rent, what you tip, and the name of a girl you took to a dance when you were fifteen. ${He(k)} asks how she is. You realise ${he(k)} isn't asking.`;
    },
    options: (c, x) => { const n = Number(x.amount), k = per(c, x.by)!; return [
      off('gift', `"Let me do something for your church."`, `${money(n)}. ${He(k)} won't mention it again for a long time.`, short(me(c), n)),
      opt('listen', '"What would you like me to do?"', `You're ${theirs(k)} now, a little. ${He(k)} will remember you were easy.`),
      opt('cold', '"Look all you want."', `${He(k)} will. You'll have kept your back straight.`),
    ]; },
    auto: () => 'listen',
    resolve: (c, x, a) => {
      const p = me(c), k = per(c, x.by), n = Number(x.amount);
      if (!k) return;
      for (const s of p.secrets) if (s.kind !== 'informant' && !s.knownBy.includes(k.id)) { s.knownBy.push(k.id); break; }
      dread(c.w, p, k, 'summoned', a === 'cold' ? 5 : 10);
      if (a === 'gift') { pay(p, n); esteem(c.w, k, p, 'spoke_for', 9); return `There's a new window in the side chapel. St Anthony, with a very small plaque. ${k.first} showed you where to stand to read it.`; }
      if (a === 'listen') { esteem(c.w, k, p, 'spoke_for', 6); standing(p, -1); return `"Nothing," ${k.first} said. "What would I want?" ${He(k)} folded the empty bag into four and put it in ${his(k)} pocket. You've been waiting for the telephone since.`; }
      slight(c.w, k, p, 'refused_favour', 4); standing(p, 2);
      return `${k.first} smiled like you'd given ${him(k)} a present. The pigeon followed you to the gate.`;
    },
  },
  {
    key: 'hold_the_door', where: 'street', stamp: 'FROM ABOVE', art: 'alley', every: 30, weight: 2.2,
    cast: (c, p) => { if (p.rank !== 'associate' && p.rank !== 'soldier') return; const k = per(c, p.capo); return k && k.id !== p.id && k.houseId !== p.houseId && holdsPlace(k) && k.seat && believed(k.seat.word) === 'terror' ? { by: k.id, v: variant(c, 2) } : undefined; },
    title: () => 'Hold the door',
    text: (c, x) => {
      const k = per(c, x.by)!;
      return vary(x, [
        `${k.first} ${k.last} asks you to come along and hold a door. It's a tailor's. The tailor has a tape measure round his neck and he starts apologising while the bell's still ringing. ${k.first} takes off ${his(k)} watch and gives it to you to mind. "He's eleven days late," ${he(k)} says to you, over ${his(k)} shoulder, the way you'd explain a thing to a child. The tailor looks at you. You're the one by the door.`,
        `You hold the door of the poolroom and ${k.first} ${k.last} goes in ahead of you, and nine men put their cues down. ${He(k)} only wants one. It's a kid of twenty in a yellow shirt who said something funny about ${k.first} on Saturday. "Tell it again," ${he(k)} says. "I like a joke. Tell it again, and he'll hold the door." The kid's mouth is open and nothing's coming out of it.`,
      ]);
    },
    options: (c, x) => { const k = per(c, x.by)!; return [
      opt('hold', 'Hold the door', `You do as you're told. ${k.first} notices who looks away.`),
      opt('word', `"${k.first}. He gets it. Look at him, he gets it."`, `Presence ${skill(me(c), 'presence')}. It might save the man something. ${k.first} may not like being helped.`),
    ]; },
    auto: () => 'hold',
    resolve: (c, x, a) => {
      const p = me(c), k = per(c, x.by);
      if (!k) return;
      dread(c.w, p, k, 'saw_example', 9);
      if (a === 'hold') { esteem(c.w, k, p, 'spoke_for', 5); return `It took about as long as a song. ${k.first} asked for the watch back and held it to ${his(k)} ear to see if it was still going. ${He(k)} bought you a lemon ice on the way home. You ate it.`; }
      if (c.rng.chance(0.25 + skill(p, 'presence') * 0.035)) { standing(p, 3); return `${k.first} looked at you for a while. Then ${he(k)} laughed, and nobody else did until ${he(k)} looked round. "He gets it," ${he(k)} said. The man will be telling people your name for years.`; }
      slight(c.w, k, p, 'refused_favour', 8);
      return `${k.first} did it anyway and made you hold the watch closer, so you could see the hand go round. In the car ${he(k)} asked if you had any other advice.`;
    },
  },
]);
