// Storylines inside: the new fish, the debt that goes bad, a guard with a grudge, the car war, a lifer's last favour,
// the rat. They live in the Yard tab only. Each stage asks something of the player and answers for him if he does not.
import { beating } from '../../acts';
import { enlist } from '../../family';
import { price } from '../../stories/kit';
import { first, nm, his, he, him, He } from '../../text';
import { remember, skill } from '../../world';
import { catchOut } from '../danger';
import { registerThread, type Mv } from '../kit';
import { earnJuice } from '../juice';
import { carOf, hereIn, meOf, staffAt } from '../state';
import { inmates } from '../../prison';
import { YEAR } from '../../calendar';

const clamp = (n: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, n));
const my = (m: Mv) => meOf(m.me.inside!);
const busy = (m: Mv, key: string) => (my(m).threads ?? []).some((t) => t.key === key);
const guy = (m: Mv, id?: number) => (id !== undefined ? m.w.people[id] : undefined);
const gone = (m: Mv, who?: { id: number }) => !who || !m.w.people[who.id]?.inside;

// ---------------------------------------------------------------- the new fish

registerThread({
  key: 'new_fish', name: 'The new fish', rate: 0.03,
  begin: (m) => {
    if (busy(m, 'new_fish')) return undefined;
    const fish = inmates(m.w, m.ps.key).filter((x) => x.id !== m.me.id && x.inside && !x.inside.pretrial && x.outfitId === null && x.inside.juice < 24 && x.sex === 'm');
    return fish.length ? { who: m.c.rng.pick(fish).id } : undefined;
  },
  stages: [
    {
      days: 4, auto: 'leave',
      text: (m, who) => `${first(who!)} came in on the morning bus, nineteen or twenty, with a bruise on ${his(who!)} jaw that ${he(who!)} got in the van. Two men from the biggest crew in the yard have been walking either side of ${him(who!)} since breakfast, being friendly.`,
      opts: [
        { key: 'wing', label: 'Put him under your wing', hint: 'Sit him at your table, say his name where it can be heard. It makes you a man with a kid, which has costs.', next: 1,
          odds: (m) => clamp(0.65 + m.me.inside!.juice / 300),
          win: (m, who) => [{ w: 1, text: `You pulled out the chair and said ${first(who!)}'s name to the table. The two friendly men remembered somewhere else to be.`, fx: [{ k: 'juice', act: 'fish', base: 6 }, { k: 'do', run: (x) => remember(x.w, who!.id, x.me.id, { kind: 'bond', act: 'was_there', w: 24 }) }] }],
          lose: () => [{ w: 1, text: 'You were not quite enough, and the yard saw you try.', fx: [{ k: 'lose', juice: 3 }] }] },
        { key: 'sell', label: 'Let them have him, for a price', hint: 'The big crew values a clean pair of hands. They will say thank you in cartons.', 
          win: (m) => [{ w: 1, text: 'You looked at your shoes while they walked him away. They paid on the Friday, and nobody has ever said what it was for.', fx: [{ k: 'cash', d: price(m.w, 40) }, { k: 'lose', juice: 1 }, { k: 'fear', d: -1 }] }] },
        { key: 'leave', label: 'Leave him to it', hint: 'Everybody was new once. Most of them were fine.',
          win: (m, who) => [{ w: 1, text: `${first(who!)} found ${his(who!)} own way, which in here is the hard way.`, fx: [] }] },
      ],
    },
    {
      days: 5, auto: 'hold',
      text: (m, who) => `${first(who!)} is still at your table, and ${he(who!)} wants to pay it back. ${He(who!)} has heard the big crew talk about your door. ${He(who!)} is not sure what ${he(who!)} heard, and ${he(who!)} is sure it is about you.`,
      opts: [
        { key: 'use', label: 'Use him to listen', hint: 'He is clean, nobody watches him, and he would do a great deal for you. That is what makes it dangerous for him.',
          odds: (m) => 0.7,
          win: (m, who) => [{ w: 1, text: `${first(who!)} sat with them three nights and told you every word. By Thursday you knew who was coming for what.`, fx: [{ k: 'juice', act: 'fish', base: 5 }, { k: 'inf', d: 8 }, { k: 'do', run: (x) => { if (who && x.me.outfitId !== null && who.outfitId === null) { enlist(x.c, x.w.outfits[x.me.outfitId], who, x.me); x.w.metrics.recruitedInside++; } } }] }],
          lose: (m, who) => [{ w: 1, text: `They saw ${first(who!)} listening. They did not say a word to ${him(who!)}. They sent ${him(who!)} back to your table with ${his(who!)} lip open and a message for you.`, fx: [{ k: 'tension', d: 3 }, { k: 'do', run: (x) => { if (who) { beating(x.c, x.cars[0]?.boss ?? x.me, who, 'in the yard'); } } }] }] },
        { key: 'hold', label: 'Tell him to keep out of it', hint: 'He is a boy. Let him stay one for a while.',
          win: (m, who) => [{ w: 1, text: `${first(who!)} nodded and said thank you three times. ${He(who!)} will remember that you did not ask for more.`, fx: [{ k: 'do', run: (x) => remember(x.w, who!.id, x.me.id, { kind: 'bond', act: 'did_time_together', w: 14 }) }] }] },
      ],
    },
  ],
});

// ---------------------------------------------------------------- the debt that goes bad

registerThread({
  key: 'debt_bad', name: 'A debt gone bad', rate: 0.1,
  begin: (m) => {
    if (busy(m, 'debt_bad')) return undefined;
    const o = my(m).owed.find((z) => m.w.day - z.day > 18 && m.w.people[z.from]?.inside);
    return o ? { who: o.from } : undefined;
  },
  stages: [{
    days: 3, auto: 'wait',
    text: (m, who) => `${first(who!)} has not paid. ${He(who!)} has stopped meeting your eye, and has started eating at the other table, where a man you do not like keeps passing ${him(who!)} bread.`,
    opts: [
      { key: 'squeeze', label: 'Squeeze him', hard: true, hint: 'Where the tier can see. It is a small sum, and a very large principle.',
        odds: (m, who) => clamp(0.5 + my(m).fear / 200 + (skill(m.me, 'nerve') - 8) * 0.02),
        win: (m, who) => { const o = my(m).owed.find((z) => z.from === who!.id); return [{ w: 1, text: `${first(who!)} found it in two days, in cigarettes and a watch. ${He(who!)} did not look at you when ${he(who!)} handed them over, and the other table did not look at ${him(who!)}.`, fx: [{ k: 'cash', d: Math.round((o?.amt ?? 25) * 1.3) }, { k: 'fear', d: 5 }, { k: 'juice', act: 'squeeze', base: 4 }, { k: 'do', run: (x) => { my(x).owed = my(x).owed.filter((z) => z.from !== who!.id); } }] }]; },
        lose: (m, who) => [{ w: 1, text: `${first(who!)} brought friends to the conversation. You came out of it with your pride and not much else.`, fx: [{ k: 'lose', juice: 4 }, { k: 'fear', d: -4 }, { k: 'do', run: (x) => { my(x).owed = my(x).owed.filter((z) => z.from !== who!.id); } }] }] },
      { key: 'forgive', label: 'Forgive it, in public', hint: 'A man who forgives a debt in front of the tier is somebody the tier does not forget.',
        win: (m, who) => [{ w: 1, text: `You said it across the whole mess hall: forget it, you are even. ${first(who!)} went the colour of putty. ${He(who!)} will not stop being grateful for a year.`, fx: [{ k: 'juice', act: 'forgive', base: 3 }, { k: 'fear', d: -2 }, { k: 'do', run: (x) => { my(x).owed = my(x).owed.filter((z) => z.from !== who!.id); remember(x.w, who!.id, x.me.id, { kind: 'bond', act: 'shared_commissary', w: 14 }); } }] }] },
      { key: 'wait', label: 'Wait', hint: 'Debts do not spoil. People do.',
        win: (m, who) => [{ w: 1, text: `You let it sit. ${first(who!)} is still at the other table.`, fx: [{ k: 'fear', d: -1 }] }] },
    ],
  }],
});

// ---------------------------------------------------------------- a guard with a grudge

registerThread({
  key: 'co_grudge', name: 'A guard with a grudge', rate: 0.08,
  begin: (m) => {
    if (busy(m, 'co_grudge')) return undefined;
    const g = (m.ps.staff ?? []).filter((x) => x.grudge >= 18 && !x.owner).sort((a, b) => b.grudge - a.grudge)[0];
    return g ? { note: String(g.id) } : undefined;
  },
  stages: [{
    days: 3, auto: 'bear',
    text: (m) => { const g = m.ps.staff![Number((my(m).threads ?? []).find((t) => t.key === 'co_grudge')?.note ?? 0)]; return `${g?.name ?? 'A guard'} has taken against you. Your cell has been turned over twice in a week, your mail comes to you already opened, and he stands at the end of the tier at lock-up with his stick against his leg, looking at nobody else.`; },
    opts: [
      { key: 'grease', label: 'Put something in his hand', hint: 'A guard with a grudge is a guard who has not been paid enough. Most of them.',
        needs: (m) => (m.me.wealth >= price(m.w, 50) ? undefined : `You do not have $${price(m.w, 50)}.`),
        odds: (m) => 0.7,
        win: (m) => [{ w: 1, text: 'It was done at the end of the tier without a word. His face did not change. His stick did.', fx: [{ k: 'cash', d: -price(m.w, 50) }, { k: 'scrut', d: -10 }, { k: 'do', run: (x) => { const g = x.ps.staff![Number(my(x).threads!.find((t) => t.key === 'co_grudge')?.note ?? 0)]; if (g) g.grudge = 0; } }] }],
        lose: () => [{ w: 1, text: 'He took it, and he kept it, and the search the next morning was more thorough than the last.', fx: [{ k: 'scrut', d: 12 }] }] },
      { key: 'civil', label: 'Be civil, every day', hint: 'Slowly. It costs nothing, and that is the hard part.',
        odds: () => 0.55,
        win: () => [{ w: 1, text: 'Four mornings of good morning, sergeant. On the fifth, he said it back before you did.', fx: [{ k: 'scrut', d: -4 }, { k: 'do', run: (x) => { const g = x.ps.staff![Number(my(x).threads!.find((t) => t.key === 'co_grudge')?.note ?? 0)]; if (g) g.grudge = Math.max(0, g.grudge - 20); } }] }],
        lose: () => [{ w: 1, text: 'He heard every polite word as an insult, and you learned there are men you cannot be civil to.', fx: [{ k: 'scrut', d: 5 }] }] },
      { key: 'report', label: 'Go over his head', hint: 'A written complaint, a sympathetic captain. If it works he is moved. If it does not, he knows who wrote it.', hard: true,
        odds: (m) => clamp(0.4 + m.me.inside!.juice / 250),
        win: () => [{ w: 1, text: 'The captain read it, did not look up, and by the following week the man was walking another block.', fx: [{ k: 'do', run: (x) => { const g = x.ps.staff![Number(my(x).threads!.find((t) => t.key === 'co_grudge')?.note ?? 0)]; if (g) { g.grudge = 0; g.post = Object.keys(x.ps.sec!).filter((k) => k !== 'hole')[x.c.rng.int(0, Object.keys(x.ps.sec!).length - 2)]; } } }, { k: 'scrut', d: -6 }] }],
        lose: (m) => [{ w: 1, text: 'The complaint went into a drawer, and a copy went to the man it was about.', fx: [{ k: 'do', run: (x) => { const g = x.ps.staff![Number(my(x).threads!.find((t) => t.key === 'co_grudge')?.note ?? 0)]; if (g) g.grudge = Math.min(100, g.grudge + 20); catchOut(x.c, x.ps, x.me, 0.35, 'He wrote it up.'); } }] }] },
      { key: 'bear', label: 'Take it', hint: 'Keep your head down and let him get tired.',
        win: () => [{ w: 1, text: 'You took it, and the week was long.', fx: [{ k: 'scrut', d: 6 }, { k: 'do', run: (x) => { const g = x.ps.staff![Number(my(x).threads!.find((t) => t.key === 'co_grudge')?.note ?? 0)]; if (g) g.grudge += 4; } }] }] },
    ],
  }],
});

// ---------------------------------------------------------------- the car war

registerThread({
  key: 'car_war', name: 'The car war', rate: 0.05,
  begin: (m) => {
    if (busy(m, 'car_war') || m.ps.tension < 38) return undefined;
    const mine = carOf(m.cars, m.me);
    if (!mine || mine.men.length < 2) return undefined;
    const rival = m.cars.find((c) => c !== mine && c.kind !== 'loners' && c.boss && c.power > mine.power * 0.5);
    return rival?.boss ? { who: rival.boss.id } : undefined;
  },
  stages: [
    {
      days: 3, auto: 'back',
      text: (m, who) => `${first(who!)}, who runs ${carOf(m.cars, who!)?.name ?? 'the other crew'}, said at the mess hall in front of three tables that your people eat like dogs. Then ${he(who!)} laughed, and three tables laughed with ${him(who!)}.`,
      opts: [
        { key: 'answer', label: 'Answer it', hard: true, hint: 'In the yard, in public, where the answer cannot be denied. It is the beginning of something.', next: 1,
          win: (m) => [{ w: 1, text: 'You said it back to his face on the weights bench, at the volume of a man saying good morning. Everybody within forty feet stopped lifting.', fx: [{ k: 'juice', act: 'answer', base: 6 }, { k: 'tension', d: 4 }, { k: 'fear', d: 3 }] }] },
        { key: 'sitdown', label: 'Ask for a sit-down', hint: 'It is how things were done before they were done like this. It costs you something to ask.',
          odds: (m, who) => clamp(0.5 + m.me.inside!.juice / 250 - (who?.inside?.juice ?? 0) / 400),
          win: (m, who) => [{ w: 1, text: `You met in the chapel, with a priest at the back pretending to read. When it was over ${first(who!)} shook your hand and said the dogs remark was a joke. Both of you knew what that cost ${him(who!)}.`, fx: [{ k: 'tension', d: -8 }, { k: 'juice', act: 'sitdown', base: 5 }, { k: 'do', run: (x) => remember(x.w, who!.id, x.me.id, { kind: 'esteem', act: 'kept_in_touch', w: 8 }) }] }],
          lose: (m, who) => [{ w: 1, text: `${first(who!)} did not come. ${He(who!)} sent a boy to say ${he(who!)} was busy. It was an answer.`, fx: [{ k: 'lose', juice: 3 }, { k: 'tension', d: 2 }] }] },
        { key: 'back', label: 'Let it go', hint: 'Men laugh at a dog that does not bark. Then they forget.',
          win: () => [{ w: 1, text: 'You did nothing. By supper the story had moved on to somebody else.', fx: [{ k: 'lose', juice: 4 }, { k: 'fear', d: -3 }] }] },
      ],
    },
    {
      days: 2, auto: 'stand',
      text: (m, who) => `It came to the yard on Friday: forty men standing in two lines with their hands in their pockets, and ${first(who!)} at the other end of it. Nobody has moved. A guard in the tower has started reaching for something.`,
      opts: [
        { key: 'wade', label: 'Walk out into the middle', hard: true, hint: 'It is not a fight, if it is done right. Whoever stands in the middle and is not touched has won.',
          odds: (m, who) => clamp(0.5 + ((carOf(m.cars, m.me)?.power ?? 0) - (carOf(m.cars, who!)?.power ?? 0)) / 400 + my(m).fear / 400),
          win: (m, who) => [{ w: 1, text: `You walked out alone. ${first(who!)} did not move, and neither did anybody else. After a minute ${he(who!)} spat to one side and went in. The yard let its breath out.`, fx: [{ k: 'juice', act: 'rumble', base: 14 }, { k: 'inf', d: 16 }, { k: 'tension', d: -3 }, { k: 'fear', d: 6 }, { k: 'scrutHere', d: 10 }] }],
          lose: (m) => [{ w: 1, text: 'It went the other way. Somebody hit you from the side, and then it was the whole yard, and then the whistles.', fx: [{ k: 'hurt', who: 'me', n: 22 }, { k: 'lose', juice: 8 }, { k: 'tension', d: 6 }, { k: 'do', run: (x) => { catchOut(x.c, x.ps, x.me, 0.5, 'The tower saw who started it.', true); } }] }] },
        { key: 'stand', label: 'Stay where you are', hint: 'Be one of the forty. It is not heroic, and nobody has ever died of it.',
          win: () => [{ w: 1, text: 'You stood with your hands in your pockets for nine minutes until the whistle went. Nothing happened, and everyone agreed that it was a lot.', fx: [{ k: 'tension', d: 2 }] }] },
      ],
    },
  ],
});

// ---------------------------------------------------------------- a lifer's last favour

registerThread({
  key: 'lifer', name: "A lifer's last favour", rate: 0.025,
  begin: (m) => {
    if (busy(m, 'lifer') || m.me.inside!.juice < 25) return undefined;
    const old = inmates(m.w, m.ps.key).filter((x) => x.id !== m.me.id && x.inside && x.inside.until - m.w.day > 8 * YEAR && x.sex === 'm').sort((a, b) => b.inside!.since - a.inside!.since)[0];
    return old ? { who: old.id } : undefined;
  },
  stages: [
    {
      days: 5, auto: 'ignore',
      text: (m, who) => `${first(who!)} has been inside since before you could shave. ${He(who!)} sent a boy to say ${he(who!)} wants a word. A word from a man like that is not nothing, and not free.`,
      opts: [
        { key: 'listen', label: 'Go and listen', hint: 'He will ask for something. Everybody does. He may have something to give.', next: 1,
          win: (m, who) => [{ w: 1, text: `${first(who!)}'s cell is the cleanest on the tier. ${He(who!)} gave you tea in a real cup and did not ask for anything for twenty minutes. That was the first thing ${he(who!)} taught you.`, fx: [{ k: 'do', run: (x) => remember(x.w, who!.id, x.me.id, { kind: 'bond', act: 'did_time_together', w: 10 }) }] }] },
        { key: 'ignore', label: 'Send word you are busy', hint: 'You are. It will be remembered.',
          win: () => [{ w: 1, text: 'You were busy. The boy went back with the message. Nobody sent another.', fx: [] }] },
      ],
    },
    {
      days: 5, auto: 'decline',
      text: (m, who) => `${first(who!)} is dying and says so as if it were a train time. ${He(who!)} has a name ${he(who!)} wants carried out, and nobody else ${he(who!)} trusts to do it. In return, ${he(who!)} says, ${he(who!)} will tell you how this place actually works, and ${he(who!)} has had forty years to learn it.`,
      opts: [
        { key: 'carry', label: 'Say yes', hint: 'A promise to a dying man is the only kind that cannot be renegotiated.',
          win: (m, who) => [{ w: 1, text: `You wrote the name down on the inside of a matchbook. ${first(who!)} talked until the lights went out, and you learned more in that night than in the year before.`, fx: [{ k: 'juice', act: 'lifer', base: 9 }, { k: 'fear', d: 4 }, { k: 'do', run: (x) => { x.me.skills.cunning = Math.min(20, x.me.skills.cunning + 1); x.me.skills.discretion = Math.min(20, x.me.skills.discretion + 1); if (my(x).record) my(x).record = Math.max(0, (my(x).record ?? 1) - 1); } }] }] },
        { key: 'decline', label: 'Say you cannot', hint: 'He will understand. That is worse.',
          win: (m, who) => [{ w: 1, text: `${first(who!)} nodded as if ${he(who!)} had expected nothing else. ${He(who!)} died in the infirmary three weeks later, and the name went with ${him(who!)}.`, fx: [{ k: 'lose', juice: 2 }] }] },
      ],
    },
  ],
});

// ---------------------------------------------------------------- the rat

registerThread({
  key: 'rat', name: 'The informant hunt', rate: 0.035,
  begin: (m) => {
    if (busy(m, 'rat') || m.ps.tension < 30 || my(m).scrut < 20) return undefined;
    const mine = carOf(m.cars, m.me);
    const crew = (mine?.men ?? []).filter((x) => x.id !== m.me.id && x.inside);
    if (crew.length < 2) return undefined;
    const pick = m.c.rng.pick(crew);
    return { who: pick.id, note: m.c.rng.chance(0.5) ? 'rat' : 'clean' };
  },
  stages: [{
    days: 4, auto: 'lie',
    text: (m, who) => `Two cells of yours were turned over on the same morning and both searches knew exactly where to look. Somebody on your side is talking. By supper every man at your table was looking at ${first(who!)}, and ${first(who!)} was looking at ${his(who!)} plate.`,
    opts: [
      { key: 'hunt', label: 'Run it down', hard: true, hint: 'Ask quietly, count the hours, check who was where. Whoever you name, you will have to be right about.',
        odds: (m) => clamp(0.45 + (skill(m.me, 'cunning') - 8) * 0.04),
        win: (m, who) => {
          const rat = (my(m).threads ?? []).find((t) => t.key === 'rat')?.note === 'rat';
          return rat
            ? [{ w: 1, text: `It was ${first(who!)}. You had the hours, and the hours were not kind to ${him(who!)}. ${He(who!)} did not deny it. The tier took ${him(who!)} apart by Thursday, and what was left asked for a transfer.`, fx: [{ k: 'juice', act: 'ratfound', base: 12 }, { k: 'fear', d: 8 }, { k: 'tension', d: 4 }, { k: 'do', run: (x) => { if (who?.inside) beating(x.c, x.me, who, 'on the tier'); } }] }]
            : [{ w: 1, text: `It was not ${first(who!)}. You laid out the hours at the table, and every one of them put ${him(who!)} somewhere else. ${He(who!)} will not forget that you checked, and ${he(who!)} will not forget that you cleared ${him(who!)}.`, fx: [{ k: 'juice', act: 'ratfound', base: 6 }, { k: 'do', run: (x) => { if (who) remember(x.w, who.id, x.me.id, { kind: 'bond', act: 'was_there', w: 18 }); } }] }];
        },
        lose: (m, who) => {
          const rat = (my(m).threads ?? []).find((t) => t.key === 'rat')?.note === 'rat';
          return [{ w: 1, text: rat ? `You named another man, and had it wrong. The real one has sat through the whole business with his hands folded, and is writing it all down.` : `You were sure it was ${first(who!)}. You were sure in front of everyone. ${He(who!)} is not the one, and now ${he(who!)} is nobody's friend.`, fx: [{ k: 'lose', juice: 6 }, { k: 'scrut', d: 12 }, { k: 'do', run: (x) => { if (!rat && who) remember(x.w, who.id, x.me.id, { kind: 'slight', act: 'leaned_on', w: 8 }); } }] }];
        } },
      { key: 'trust', label: 'Back him in front of them', hint: 'Whatever the truth, a man who stands behind his own is the one the others follow. If you are wrong, you are wrong at the table.',
        win: (m, who) => { const rat = (my(m).threads ?? []).find((t) => t.key === 'rat')?.note === 'rat'; return [{ w: 1, text: `You said it plainly: ${first(who!)} is one of ours, and whoever says otherwise can say it to you. The table went quiet.${rat ? ' It may have been a mistake.' : ''}`, fx: [{ k: 'juice', act: 'backed', base: 4 }, { k: 'scrut', d: rat ? 14 : -2 }, { k: 'do', run: (x) => { if (who) remember(x.w, who.id, x.me.id, { kind: 'bond', act: 'was_there', w: 20 }); } }] }]; } },
      { key: 'lie', label: 'Say nothing', hint: 'And watch.',
        win: (m) => { const rat = (my(m).threads ?? []).find((t) => t.key === 'rat')?.note === 'rat'; return [{ w: 1, text: 'You let it hang. The table ate in silence for a week.', fx: [{ k: 'scrut', d: rat ? 10 : 2 }, { k: 'tension', d: 1 }] }]; } },
    ],
  }],
});

void hereIn; void staffAt; void earnJuice; void nm; void gone; void guy;
