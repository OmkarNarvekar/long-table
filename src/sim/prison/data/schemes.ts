// Schemes: things a man cannot do in an afternoon. Each is a short chain of stages that ripen over days, can be burned
// halfway, and leave something behind. The two moves at the bottom are the whole interface; the plans are data.
import { beating, murder } from '../../acts';
import { enlist } from '../../family';
import { YEAR, yearOf } from '../../calendar';
import { remember, skill } from '../../world';
import { price } from '../../stories/kit';
import { first, nm, His, He, he, him, his } from '../../text';
import { catchOut, promise, tell } from '../danger';
import { registerMove, registerScheme, SCHEMES, schemeDef, type Branch, type Mv } from '../kit';
import { carOf, hereIn, meOf, staffAt } from '../state';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const my = (m: Mv) => meOf(m.me.inside!);
const heldRivals = (m: Mv) => m.cars.filter((c) => c !== carOf(m.cars, m.me));
const wl = (m: Mv, id?: number) => (id !== undefined ? m.w.people[id] : undefined);

// ---------------------------------------------------------------- a line in from outside

registerScheme({
  key: 'pipeline', name: 'A line in from outside', blurb: 'Dope, pills or a telephone, coming through the visiting room or a guard\'s pocket every month. It pays, and it is the first thing a warden looks for.',
  can: (m) => {
    if (m.me.outfitId === null) return 'You have nobody outside to send it.';
    if (my(m).pipe && my(m).pipe!.until > m.w.day) return 'You already have one running.';
    return undefined;
  },
  stages: [
    {
      label: 'Settle the route', hint: 'Through the visiting room, or through a guard who is yours. Without one of them there is nothing to settle.', days: 0, hours: 2,
      needs: (m) => (m.ps.sec!.visiting && m.mine && (m.ps.sec!.visiting.inf[m.mine.key] ?? 0) > 25) || (m.ps.staff ?? []).some((g) => g.owner && g.owner === m.mine?.key) ? undefined : 'You need either the visiting room or a guard who is yours.',
      odds: () => 0.85,
      win: () => [{ w: 1, text: 'You walked it through twice in your head, then once with a man who had done it before. Sunday visits, a wife with a child on her hip, a coat that has a lining.', fx: [{ k: 'scrut', d: 2 }] }],
      lose: () => [{ w: 1, text: 'The man who knew the way would not talk to you in the open, and would not talk to you at all after the guard on the stairs looked twice.', fx: [{ k: 'scrut', d: 8 }] }],
    },
    {
      label: 'Send word and money out', hint: 'Somebody on the outside has to buy it and carry it. That takes your people\'s money and your people\'s trust.', days: 2, hours: 1, burns: true,
      odds: (m) => clamp(0.8 - (m.ps.sec!.visiting?.scrut ?? 40) / 300),
      win: (m) => [{ w: 1, text: 'Your sister took the message home inside a recipe. Three days later a man you have never met had a parcel and your name.', fx: [{ k: 'cash', d: -price(m.w, 60) }, { k: 'scrutHere', d: 3 }] }],
      lose: () => [{ w: 1, text: 'The message was read before it was sent. Nobody has said anything. Everybody has been very polite.', fx: [{ k: 'scrut', d: 18 }, { k: 'lose', juice: 3 }] }],
    },
    {
      label: 'The first run', hint: 'It comes in on a Sunday. It goes out to the tier by Tuesday. Everything that can go wrong happens on the stairs between.', days: 2, hours: 2, hard: true, burns: true,
      odds: (m) => clamp(0.72 - m.ps.sec!.visiting.scrut / 250 + ((m.ps.staff ?? []).some((g) => g.owner && g.owner === m.mine?.key) ? 0.12 : 0)),
      win: () => [{ w: 1, text: 'It came in in the lining of a child\'s coat, and left the room in a laundry bag. By Tuesday a man in the yard said your name to another man. You knew then.', fx: [{ k: 'juice', act: 'pipeline', base: 12 }, { k: 'fear', d: 4 }, { k: 'tension', d: 2 }] }],
      lose: (m) => [{ w: 1, text: 'The bag was on the guard\'s table when you came to collect it. He was not looking at you. That was the worst of it.', fx: [{ k: 'do', run: (x) => { catchOut(x.c, x.ps, x.me, 0.85, 'They had the bag.', true); } }, { k: 'scrut', d: 20 }] }],
    },
  ],
  done: (m) => {
    const y = yearOf(m.w.day);
    const good = y >= 1992 && m.ps.key !== 'halloran' ? 'phones' : y >= 1955 ? 'dope' : y >= 1940 ? 'pills' : 'hooch';
    my(m).pipe = { good, until: m.w.day + 50, via: m.ps.sec!.visiting && (m.ps.sec!.visiting.inf[m.mine?.key ?? ''] ?? 0) > 25 ? 'the visiting room' : 'a guard' };
    return `The line is open. ${good === 'phones' ? 'Telephones' : good[0].toUpperCase() + good.slice(1)} come in through ${my(m).pipe!.via}, and for a month and a half, or until somebody talks they are yours to move.`;
  },
});

// ---------------------------------------------------------------- taking a racket

registerScheme({
  key: 'takeover', name: 'Take a racket', blurb: 'A section somebody else holds, and the man who runs it. It is done by starving him, then replacing him, then taking it in front of everybody.',
  who: (m) => (m.held && m.held !== carOf(m.cars, m.me) && m.held.boss ? [m.held.boss] : []),
  can: (m) => (m.held && m.held !== carOf(m.cars, m.me) ? undefined : 'Nobody here holds anything you could take.'),
  stages: [
    {
      label: 'Learn who he pays', hint: 'Every holder has a guard, a visitor, a cook. Find out which, and for how much.', days: 0, hours: 1,
      odds: (m) => clamp(0.55 + (skill(m.me, 'cunning') - 8) * 0.03),
      win: (m, who) => [{ w: 1, text: `It took four days of listening. ${first(who!)} pays a guard and a cook, and neither of them is happy about the price.`, fx: [{ k: 'scrut', d: 2 }] }],
      lose: () => [{ w: 1, text: 'Nobody would tell you anything, and by evening half the tier knew you had been asking.', fx: [{ k: 'lose', juice: 2 }] }],
    },
    {
      label: 'Squeeze his supply', hint: 'Make it cost more to be him. A parcel that does not arrive, a cook who gets a better offer.', days: 2, hours: 2,
      odds: (m) => clamp(0.6 + ((carOf(m.cars, m.me)?.men.length ?? 1) - 1) * 0.04),
      win: (m, who) => [{ w: 1, text: `${first(who!)}'s deliveries went wrong three weeks in a row. ${His(who!)} people noticed, and some of them started looking at yours.`, fx: [{ k: 'do', run: (x) => { const s = x.ps.sec![x.sec]; if (x.held) s.inf[x.held.key] = Math.max(0, (s.inf[x.held.key] ?? 0) - 12); } }, { k: 'tension', d: 3 }] }],
      lose: (m, who) => [{ w: 1, text: `${first(who!)} saw who was behind it. ${He(who!)} did not say anything. ${He(who!)} is a patient man.`, fx: [{ k: 'do', run: (x) => { if (who) promise(x.c, x.ps, who, x.me, 'beat', 'You went after his living.'); } }] }],
    },
    {
      label: 'Put your men in', hint: 'It takes bodies. You need people here besides yourself.', days: 2, hours: 2,
      needs: (m) => ((carOf(m.cars, m.me)?.men.length ?? 1) >= 2 ? undefined : 'You are alone in here. This takes men.'),
      odds: () => 0.8,
      win: () => [{ w: 1, text: 'Your men started taking the good shifts, the good tables, the quiet corners. Nobody has complained yet.', fx: [{ k: 'inf', d: 16 }, { k: 'scrutHere', d: 4 }] }],
      lose: () => [{ w: 1, text: 'Two of them were seen together twice in one day and were moved to different blocks.', fx: [{ k: 'scrutHere', d: 8 }] }],
    },
    {
      label: 'Take it', hint: 'In front of everybody, so that nobody can say later that it was not done.', days: 2, hours: 3, hard: true, burns: true,
      odds: (m) => clamp(0.5 + ((carOf(m.cars, m.me)?.power ?? 0) - (m.held?.power ?? 0)) / ((carOf(m.cars, m.me)?.power ?? 1) + (m.held?.power ?? 1)) * 0.4 + 0.1),
      win: (m, who) => [{ w: 1, text: `${first(who!)} came to the doorway and found your people there, not hiding. ${He(who!)} looked at them, and at you, and went back the way ${he(who!)} had come. By lock-up it was known.`, fx: [{ k: 'juice', act: 'takeover', base: 22 }, { k: 'fear', d: 10 }, { k: 'tension', d: 6 }, { k: 'do', run: (x) => {
        const s = x.ps.sec![x.sec]; const mine = carOf(x.cars, x.me)?.key ?? 'loners';
        for (const k of Object.keys(s.inf)) s.inf[k] = Math.min(s.inf[k], 12);
        s.inf[mine] = 72; s.held = mine; s.since = x.w.day;
      } }] }],
      lose: (m, who) => [{ w: 1, text: `It went wrong in the doorway. ${first(who!)}'s men had been told, and they were more than yours. You left with a split lip and a debt in everybody's mind.`, fx: [{ k: 'hurt', who: 'me', n: 20 }, { k: 'lose', juice: 10 }, { k: 'fear', d: -8 }, { k: 'tension', d: 5 }] }],
    },
  ],
  done: (m, who) => `${nm(who!)} no longer runs it. Whoever holds it now answers to you, or to the men who answer to you.`,
});

// ---------------------------------------------------------------- a hit arranged

registerScheme({
  key: 'hit', name: 'A hit arranged', blurb: 'A man somebody wants gone. In here it can be done in ways it cannot be done outside, and it is never forgotten.',
  who: (m) => (m.me.outfitId === null ? [] : hereIn(m.w, m.ps, m.sec).filter((x) => x.inside && x.id !== m.me.id && x.outfitId !== null && x.outfitId !== m.me.outfitId).slice(0, 2)),
  can: (m) => (m.me.outfitId === null ? 'It takes a crew to do this properly.' : undefined),
  stages: [
    {
      label: 'Learn his hours', hint: 'Where he goes, who he goes with, when the guard on his door is looking elsewhere.', days: 0, hours: 1,
      odds: (m) => clamp(0.6 + (skill(m.me, 'cunning') - 8) * 0.03),
      win: (m, who) => [{ w: 1, text: `${first(who!)} showers at the same hour every day, alone, because ${he(who!)} thinks that is a thing a man can do. The guard on the door eats at a quarter to.`, fx: [] }],
      lose: () => [{ w: 1, text: 'He changed his hours the day you started watching. It was either luck or somebody told him.', fx: [{ k: 'scrut', d: 4 }] }],
    },
    {
      label: 'Find a blade and a man', hint: 'A blade is easy. A man who will do it and keep quiet is not.', days: 2, hours: 2,
      needs: (m) => (my(m).stash.blades ? undefined : 'You need a blade first.'),
      odds: (m) => clamp(0.55 + ((carOf(m.cars, m.me)?.men.length ?? 1) - 1) * 0.06),
      win: () => [{ w: 1, text: 'A young man from your side of the block said he had no objections. He did not ask why. That is what they are for.', fx: [] }],
      lose: () => [{ w: 1, text: 'The man you asked said yes, then told his cell mate, who told a guard for a cigarette.', fx: [{ k: 'scrut', d: 10 }] }],
    },
    {
      label: 'Do it', hint: 'In the time it takes to say a prayer.', days: 2, hours: 1, hard: true, burns: true,
      odds: (m, who) => clamp(0.68 + (skill(m.me, 'nerve') - skill(who!, 'nerve')) * 0.02),
      win: (m, who) => [{ w: 1, text: `It happened in the showers, at the hour ${first(who!)} always showers. By the time the guard came back from his sandwich it was over.`, fx: [{ k: 'juice', act: 'hit', base: 14 }, { k: 'fear', d: 14 }, { k: 'tension', d: 8 }, { k: 'scrutHere', d: 25 }, { k: 'do', run: (x) => {
        const crew = (carOf(x.cars, x.me)?.men ?? []).find((y) => y.id !== x.me.id) ?? x.me;
        x.w.metrics.prisonKillings++; murder(x.c, crew, who!, { place: 'in the showers' });
        my(x).stash.blades = Math.max(0, (my(x).stash.blades ?? 1) - 1);
      } }] }],
      lose: (m, who) => [{ w: 1, text: `${first(who!)} had two friends with ${him(who!)} in the showers. It was nobody's idea of an accident.`, fx: [{ k: 'do', run: (x) => { catchOut(x.c, x.ps, x.me, 0.9, 'The man you used talked in a day.', true); if (who) promise(x.c, x.ps, who, x.me, 'shank', 'You came for him and missed.'); } }, { k: 'fear', d: -5 }] }],
    },
  ],
  done: (m, who) => `${nm(who!)} will not shower again. Nobody has been charged. Everybody knows who was asked, and who said yes.`,
});

// ---------------------------------------------------------------- a guard turned

registerScheme({
  key: 'flip', name: 'Turn a guard', blurb: 'An honest one, or a cruel one. Find what he cannot afford to have known, and he becomes yours.',
  can: (m) => (staffAt(m.ps, m.sec).some((g) => !g.owner && (g.trait === 'straight' || g.trait === 'oldhand' || g.trait === 'sadistic')) ? undefined : 'There is nobody to turn on this door.'),
  stages: [
    {
      label: 'Find his weakness', hint: 'A gambling debt, a sister, a name that is not on his papers.', days: 0, hours: 1,
      odds: (m) => clamp(0.5 + (skill(m.me, 'cunning') - 8) * 0.03),
      win: () => [{ w: 1, text: 'It took a month of small talk and one letter your people sent outside. There is something. Everybody has a something.', fx: [] }],
      lose: () => [{ w: 1, text: 'He did not warm to you. He did not warm to anyone. You learned a good deal about his dog.', fx: [] }],
    },
    {
      label: 'Show him what you know', hint: 'Not a threat. A kindness, with the other thing sitting behind it.', days: 2, hours: 2, hard: true, burns: true,
      odds: (m) => clamp(0.5 + my(m).fear / 300 + (skill(m.me, 'presence') - 8) * 0.02),
      win: () => [{ w: 1, text: 'He listened to all of it with his hands on his belt. When you finished he said, quietly, what time his shift ended on Thursday.', fx: [{ k: 'fear', d: 4 }] }],
      lose: () => [{ w: 1, text: 'He reached for his radio. He kept it on his belt. He had made his point, and you had made yours, and only one of them was written down.', fx: [{ k: 'do', run: (x) => { catchOut(x.c, x.ps, x.me, 0.7, 'He reported it.'); } }, { k: 'scrut', d: 15 }] }],
    },
    {
      label: 'Let him earn it', hint: 'The first favour is small. The second is the one that matters.', days: 2, hours: 1,
      odds: () => 0.8,
      win: () => [{ w: 1, text: 'A door was open that should not have been. A cell was not searched. He did not look at you the whole week, and that is what you wanted.', fx: [{ k: 'juice', act: 'flip', base: 10 }] }],
      lose: () => [{ w: 1, text: 'He did it badly and was seen. He is very afraid now, which is not the same as being yours.', fx: [{ k: 'scrut', d: 8 }] }],
    },
  ],
  done: (m) => {
    const g = staffAt(m.ps, m.sec).find((x) => !x.owner && (x.trait === 'straight' || x.trait === 'oldhand' || x.trait === 'sadistic'));
    if (!g) return 'It came to nothing.';
    g.owner = carOf(m.cars, m.me)?.key ?? 'loners'; g.trait = 'bent'; g.turned = true; g.grudge = 0;
    return `${g.name} is yours now. He will not take an envelope, because that would be a choice. He will simply be where he is told to be.`;
  },
});

// ---------------------------------------------------------------- a frame

registerScheme({
  key: 'frame', name: 'Frame a rival', blurb: 'A blade in his bunk, a word to the right guard. It takes a man out of the yard for months, and nobody has to touch him.',
  who: (m) => hereIn(m.w, m.ps, m.sec).filter((x) => x.inside && x.id !== m.me.id && carOf(m.cars, x) !== carOf(m.cars, m.me)).slice(0, 2),
  can: (m) => (staffAt(m.ps, m.sec).length ? undefined : 'There is no guard on this door to tell.'),
  stages: [
    {
      label: 'Get something to leave', hint: 'It has to be the real thing, or the dog will not care.', days: 0, hours: 1,
      needs: (m) => (my(m).stash.blades ? undefined : 'You need a blade to leave.'),
      odds: () => 0.9,
      win: () => [{ w: 1, text: 'You wrapped it in a sock, and the sock in a page of the Sunday paper, and you did not think about it more than you had to.', fx: [] }],
    },
    {
      label: 'Plant it', hint: 'In his bunk, his laundry, his Bible. Somewhere he will not look and the dog will.', days: 2, hours: 2, hard: true, burns: true,
      odds: (m) => clamp(0.6 + (skill(m.me, 'cunning') - 8) * 0.03 - (m.ps.sec!.block?.scrut ?? 25) / 400),
      win: () => [{ w: 1, text: 'It took ninety seconds, in a block full of men who were all looking at something else. It will be there when they come for it.', fx: [{ k: 'do', run: (x) => { my(x).stash.blades = Math.max(0, (my(x).stash.blades ?? 1) - 1); } }] }],
      lose: (m, who) => [{ w: 1, text: `${first(who!)}'s cell mate came back early. He did not say anything. He did not need to.`, fx: [{ k: 'do', run: (x) => { if (who) promise(x.c, x.ps, who, x.me, 'beat', 'He knows you were in his cell.'); } }, { k: 'lose', juice: 4 }] }],
    },
    {
      label: 'Tell the right guard', hint: 'Not the one who will believe it. The one who needs to.', days: 1, hours: 1,
      odds: (m) => (staffAt(m.ps, m.sec).some((g) => g.owner === carOf(m.cars, m.me)?.key) ? 0.92 : 0.7),
      win: () => [{ w: 1, text: 'The block was searched at dawn. It was found in the second cell they tried, and he was still saying he had never seen it as they put him in the van.', fx: [{ k: 'juice', act: 'frame', base: 9 }, { k: 'fear', d: 6 }] }],
      lose: () => [{ w: 1, text: 'The guard listened, thanked you, and did nothing. He may be on the other side. He may only be tired.', fx: [{ k: 'scrut', d: 6 }] }],
    },
  ],
  done: (m, who) => {
    if (who?.inside) { meOf(who.inside).hole = m.w.day + 50; who.inside.until += Math.round(0.5 * YEAR); who.prisonUntil = who.inside.until; who.inside.juice = Math.max(0, who.inside.juice - 12); }
    if (who) remember(m.w, who.id, m.me.id, { kind: 'wound', act: 'beat', w: 2 });
    return `${who ? nm(who) : 'He'} will not see the yard for fifty days, and the board has added six months. Nobody ever put a hand on him.`;
  },
});

// ---------------------------------------------------------------- a fall guy

registerScheme({
  key: 'patsy', name: 'Use a fall guy', blurb: 'A man with no crew and a long sentence, who wants a name to stand behind. Vouch for him, hand him a blade, and let it be his hand it was done with.',
  who: (m) => hereIn(m.w, m.ps, m.sec).filter((x) => x.inside && x.id !== m.me.id && x.outfitId === null && x.sex === 'm' && x.inside.juice < 40).slice(0, 2),
  can: (m) => (m.me.outfitId === null ? 'You have nobody to vouch him to.' : undefined),
  stages: [
    {
      label: 'Sound him out', hint: 'Buy him a coffee. Learn what he is afraid of, what he wants, and who he hates already.', days: 0, hours: 1,
      odds: (m) => clamp(0.65 + (skill(m.me, 'presence') - 8) * 0.025),
      win: (m, who) => [{ w: 1, text: `${first(who!)} has eleven years left and no friends, and ${he(who!)} said so as if it were somebody else's. ${He(who!)} did not once ask what you wanted.`, fx: [{ k: 'do', run: (x) => {
        const mine = carOf(x.cars, x.me);
        const rivals = hereIn(x.w, x.ps, x.sec).concat(hereIn(x.w, x.ps, 'yard')).filter((y) => y.inside && carOf(x.cars, y) !== mine && y.id !== who!.id && y.outfitId !== null);
        const run = my(x).schemes?.find((z) => z.key === 'patsy' && z.who === who!.id);
        if (run) run.note = String((rivals.sort((a, b) => b.inside!.juice - a.inside!.juice)[0] ?? { id: 0 }).id);
      } }] }],
      lose: (m, who) => [{ w: 1, text: `${first(who!)} listened, nodded, and told the next man ${he(who!)} talked to what you had said. You were not wrong about ${him(who!)}. You were wrong about when.`, fx: [{ k: 'lose', juice: 2 }, { k: 'scrut', d: 4 }] }],
    },
    {
      label: 'Make him the offer', hint: 'Your name behind his, a place when he gets out. One thing in return, and a blade to do it with.', days: 2, hours: 1, burns: true,
      needs: (m) => (my(m).stash.blades ? undefined : 'You need a blade to hand him.'),
      odds: (m, who) => clamp(0.55 + (m.me.inside!.juice - (who?.inside?.juice ?? 0)) / 150 + (skill(who!, 'nerve') - 8) * 0.02),
      win: (m, who) => [{ w: 1, text: `You said it plainly, in the yard, with your back to the wall. ${first(who!)} took the sock without looking inside it. "Who," ${he(who!)} said. It was the only question ${he(who!)} had.`, fx: [{ k: 'do', run: (x) => { my(x).stash.blades = Math.max(0, (my(x).stash.blades ?? 1) - 1); remember(x.w, who!.id, x.me.id, { kind: 'bond', act: 'did_time_together', w: 12 }); } }] }],
      lose: (m, who) => [{ w: 1, text: `${first(who!)} gave the sock back, very carefully, and said ${he(who!)} was not that kind of man. By tomorrow ${he(who!)} will have told somebody what kind of man you are.`, fx: [{ k: 'do', run: (x) => { catchOut(x.c, x.ps, x.me, 0.35, 'He said what you had asked.'); } }, { k: 'lose', juice: 3 }] }],
    },
    {
      label: 'Let him do it', hint: 'Not your hand, not your cell, not your block. You will be somewhere with a dozen witnesses.', days: 2, hours: 1, hard: true, burns: true,
      needs: (m) => (m.w.day >= 0 ? undefined : undefined),
      odds: (m, who) => clamp(0.66 + (skill(who!, 'nerve') - 8) * 0.025),
      win: (m, who) => [{ w: 1, text: `It was in the yard, at the weights, in front of everyone. ${first(who!)} did it the way you would have wanted it done, and sat down on the bench afterwards, waiting for the guards, as if ${he(who!)} had been told that was what happens next. You were at the other end of the yard, doing curls.`, fx: [{ k: 'fear', d: 6 }, { k: 'tension', d: 5 }, { k: 'juice', act: 'patsy', base: 6 }, { k: 'do', run: (x) => {
        const run = my(x).schemes?.find((z) => z.key === 'patsy' && z.who === who!.id);
        const v = run?.note ? x.w.people[Number(run.note)] : undefined;
        if (v?.inside && who?.inside) {
          beating(x.c, who, v, 'at the weights');
          meOf(who.inside).hole = x.w.day + x.c.rng.int(30, 60);
          who.inside.until += Math.round(x.c.rng.int(6, 18) * YEAR / 12); who.prisonUntil = who.inside.until;
        }
      } }] }],
      lose: (m, who) => [{ w: 1, text: `${first(who!)} froze at the weights, with it in ${his(who!)} hand, and the other man saw it. ${He(who!)} was in the hole by dinner. By supper ${he(who!)} was telling a captain who had put it there.`, fx: [{ k: 'do', run: (x) => { catchOut(x.c, x.ps, x.me, 0.75, `${nm(who!)} named you.`, true); if (who?.inside) meOf(who.inside).hole = x.w.day + 30; } }, { k: 'fear', d: -6 }, { k: 'scrut', d: 18 }] }],
    },
    {
      label: 'Keep your word', hint: 'Vouch for him to your people. If you do not, he knows what you did, and he has all the time in the world.', days: 2, hours: 1,
      needs: (m) => (m.me.outfitId === null ? 'You have nobody to vouch him to.' : undefined),
      odds: (m) => clamp(0.7 + m.me.inside!.juice / 300),
      win: (m, who) => [{ w: 1, text: `You put ${first(who!)}'s name in front of the right man on the outside, and said you would answer for ${him(who!)}. When ${he(who!)} gets out ${he(who!)} will have a place, and a very long memory.`, fx: [{ k: 'do', run: (x) => { if (who && x.me.outfitId !== null) { enlist(x.c, x.w.outfits[x.me.outfitId], who, x.me); remember(x.w, who.id, x.me.id, { kind: 'bond', act: 'did_time_together', w: 30 }); x.w.metrics.recruitedInside++; } } }] }],
      lose: (m, who) => [{ w: 1, text: `Your people said they would think about ${first(who!)}. ${He(who!)} has been told. ${He(who!)} has nothing but time to think about it too.`, fx: [{ k: 'do', run: (x) => { if (who) promise(x.c, x.ps, who, x.me, 'shank', 'You promised him a place and did not keep it.'); } }] }],
    },
  ],
  done: (m, who) => `${nm(who!)} did the thing, and your name was nowhere near it. ${He(who!)} will keep your confidence as long as the promise holds.`,
});

// ---------------------------------------------------------------- the two moves

const ENC = 1_000_000;
const MAX = 2;

registerMove({
  key: 'scheme_start', group: 'self', hours: 1, art: 'bars',
  offers: (m) => {
    const runs = my(m).schemes ?? [];
    if (runs.length >= MAX) return [];
    const out: { target: number; label: string; hint: string; enabled: boolean; reason: string; hard?: boolean }[] = [];
    SCHEMES.forEach((d, i) => {
      const why = d.can?.(m);
      const whos = d.who ? d.who(m) : [undefined];
      for (const who of whos.length ? whos : []) {
        if (runs.some((r) => r.key === d.key && r.who === who?.id)) continue;
        out.push({ target: i * ENC + (who?.id ?? 0), label: `Begin: ${d.name}${who ? `, against ${who.first} ${who.last}` : ''}`, hint: d.blurb, enabled: !why, reason: why ?? '' });
      }
    });
    return out;
  },
  win: (m, t) => {
    const d = SCHEMES[Math.floor(t! / ENC)]; const who = t! % ENC || undefined;
    return [{ w: 1, text: `You started it. ${d.stages.length} steps, none of them to be rushed, and each one a chance to be seen. It begins with: ${d.stages[0].label.toLowerCase()}.`, fx: [{ k: 'do', run: (x) => { (my(x).schemes ??= []).push({ key: d.key, who, stage: 0, ready: x.w.day, since: x.w.day }); } }] }];
  },
});

registerMove({
  key: 'scheme_step', group: 'self', hours: 1, art: 'bars',
  offers: (m) => (my(m).schemes ?? []).map((r, i) => {
    const d = schemeDef(r.key)!; const st = d.stages[r.stage]; const who = wl(m, r.who);
    const no = m.w.day < r.ready ? `Not for ${Math.ceil(r.ready - m.w.day)} days.` : st.needs?.(m, who);
    return { target: i + 1, label: `${d.name}${who ? `, ${who.first} ${who.last}` : ''}: ${st.label}`, hint: st.hint, hard: st.hard, enabled: !no, reason: no ?? '' };
  }),
  odds: (m, t) => { const r = my(m).schemes![t! - 1]; return schemeDef(r.key)!.stages[r.stage].odds?.(m, wl(m, r.who)) ?? 1; },
  win: (m, t) => {
    const r = my(m).schemes![t! - 1]; const d = schemeDef(r.key)!; const st = d.stages[r.stage]; const who = wl(m, r.who);
    const adv = { k: 'do', run: (x: Mv) => {
      const run = my(x).schemes!.find((z) => z === r); if (!run) return;
      x.w.player.ap = Math.max(0, (x.w.player.ap ?? 0) - Math.max(0, st.hours - 1));
      run.stage++;
      if (run.stage >= d.stages.length) { my(x).schemes = my(x).schemes!.filter((z) => z !== run); const line = d.done?.(x, who); if (line) tell(x.me, line); }
      else run.ready = x.w.day + d.stages[run.stage].days;
    } } as const;
    return st.win(m, who).map((b): Branch => ({ ...b, fx: [...b.fx, adv] }));
  },
  lose: (m, t) => {
    const r = my(m).schemes![t! - 1]; const d = schemeDef(r.key)!; const st = d.stages[r.stage]; const who = wl(m, r.who);
    const base = st.lose?.(m, who) ?? [{ w: 1, text: 'It did not work, and it will cost you a few days to try again.', fx: [] }];
    const drop = { k: 'do', run: (x: Mv) => {
      x.w.player.ap = Math.max(0, (x.w.player.ap ?? 0) - Math.max(0, st.hours - 1));
      const run = my(x).schemes!.find((z) => z === r); if (!run) return;
      if (st.burns) { my(x).schemes = my(x).schemes!.filter((z) => z !== run); tell(x.me, `${d.name} is blown. Whatever you had built is gone, and everyone who mattered knows you tried.`); }
      else run.ready = x.w.day + 1;
    } } as const;
    return base.map((b): Branch => ({ ...b, fx: [...b.fx, drop] }));
  },
});

void heldRivals; void catchOut; void YEAR;
