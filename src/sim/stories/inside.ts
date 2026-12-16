// Inside: the cell, the yard, the letters, visiting day, the parole board. The days are long and the years are short.
import { addHeat } from '../law';
import { He, he, him, his, nm } from '../text';
import type { Person } from '../types';
import { isJailed, P, remember, type Ctx } from '../world';
import { yearOf } from '../calendar';
import {
  above, ageOf, alive, bond, bossOf, crew, esteem, inLife, isAlive, kids, me, money, note, off, opt, owes, pay, per, pickFrom, price, rep, short, slight, spouseOf,
  standing, stories, variant, vary, wound, type Story,
} from './kit';
import { gran } from './flavor';
import { PRISONS } from '../data/seats';

const prisonName = (c: Ctx) => { const k = me(c).inside?.prison; return PRISONS.find((q) => q.key === k)?.name ?? 'the prison'; };
const releaseYear = (c: Ctx) => { const p = me(c); const until = p.inside?.until ?? p.prisonUntil; return until ? yearOf(until) : undefined; };
const inmatesNear = (c: Ctx, p: Person, test: (q: Person) => boolean) => {
  const out: Person[] = [];
  for (const id of c.w.idx?.alive ?? []) { const q = c.w.people[id]; if (q.id !== p.id && isJailed(c.w, q) && test(q)) out.push(q); if (out.length > 20) break; }
  return out;
};

export const INSIDE: Story[] = stories([
  // ------------------------------------------------------------- the cellmate
  {
    key: 'cellmate', where: 'inside', stamp: 'INSIDE', art: 'bars', every: 12, weight: 2,
    cast: (c, p) => {
      const q = pickFrom(c, inmatesNear(c, p, (z) => z.outfitId !== p.outfitId || p.outfitId === null));
      return { mate: q?.id ?? '', kind: c.rng.pick(['kid', 'talker', 'old']), v: variant(c, 2) };
    },
    title: () => 'A new man in the cell',
    text: (c, x) => {
      const q = per(c, x.mate), name = q ? `${q.first} ${q.last}` : 'a man nobody knows';
      switch (String(x.kind)) {
        case 'kid': return `They put a boy in with you: ${name}, nineteen or so, in for a car, shaking so hard on the first night that the bunk rattled. Men in the yard have been looking at him the way they look at new ones. He has no people inside. He has worked out who you are, and has started sitting near you at meals, not too near.`;
        case 'talker': return `Your new cellmate, ${name}, talks: about his case, his lawyer, his wife, the men he knows outside, and then, on the third night, in the dark, about your case and the men you know outside. He asks very good questions for a man who says he is in for forgery.`;
        default: return `Your new cellmate is ${name}, who is past sixty and has done time in four prisons in three states and has the calm of a man who has stopped counting. He reads. He watches. On the second day he told you, without being asked, which guards can be talked to and which ones only pretend.`;
      }
    },
    options: (c, x) => {
      switch (String(x.kind)) {
        case 'kid': return [opt('protect', '"He is with me. Tell the yard."', 'The boy is safe. You have a debtor, and a responsibility.'), opt('no', '(Let him find his own way.)', 'This is how everybody learns.')];
        case 'talker': return [opt('feed', '(Tell him a story. A good one, with names, all of them wrong.)', 'If he is what you think he is, somebody downtown will waste a month.'), opt('quiet', '(Say nothing, to him, ever.)', 'Safe. Long nights.'), opt('yard', '(Let the yard know what he is.)', 'The yard has its own law. It is quick.')];
        default: return [opt('learn', '"Teach me."', 'Long evenings with a man who knows every trick in the place. Time served well.'), opt('cards', '(Play cards with him. Say nothing that matters.)', 'Company. Nothing more.')];
      }
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.mate);
      const kind = String(x.kind);
      if (kind === 'kid') {
        if (k === 'protect') { if (q && isAlive(q)) { owes(w, q, p, 'saved_life', 20); if (q.tier !== 'full') { q.tier = 'full'; w.idx?.full.add(q.id); } } rep(p, 'honour', 2); return `You said it once in the yard, to the right man, loudly enough. Nobody has touched the boy since. He does your laundry without being asked and calls you "sir" until you tell him to stop, and then he calls you by a name from your neighbourhood that he must have heard somebody use. When he gets out, he will come and find you.`; }
        return `The boy found his own way, which in that yard was the hard way. You heard it happen from the next tier. He does not sit near you at meals any more.`;
      }
      if (kind === 'talker') {
        if (k === 'feed') { if (rng.chance(0.6)) { addHeat(p, -6); return 'You told him about a warehouse, a payroll, a man in Ashgrove with a scar. All of it invented. Three weeks later he was moved to another block, and a month after that, according to the newspapers your sister sends, forty detectives raided an empty warehouse in Ashgrove.'; } addHeat(p, 4); return 'You told him an invented story about a warehouse, and he listened, and then asked a question about the one detail you had not invented. You stopped talking. He did not.'; }
        if (k === 'yard') { addHeat(p, 3); rep(p, 'menace', 2); return 'You mentioned it to one man, at the weights. Two days later the talker was taken to the infirmary, and then to another prison, and the guards have been looking at you for a week. Nobody has asked you anything since.'; }
        return 'You said nothing. You said nothing for four months, at night, in the dark, while he asked questions. Then he was moved, and the new man snores, and you have never been so glad to hear a man snore.';
      }
      if (k === 'learn') { p.skills.cunning = Math.min(20, p.skills.cunning + 2); p.skills.discretion = Math.min(20, p.skills.discretion + 1); if (q && isAlive(q)) bond(w, p, q, 'mentored', 10); return 'He taught you: how to wait, how to read a guard, how to read a lawyer, how to read a contract, and, once, how to read Latin, for no reason except that it passed a winter. You will be a different man when you get out. Possibly a more dangerous one.'; }
      return 'You played cards with him every night for months and learned almost nothing, except that he cheats at cards with a grace that is close to beautiful.';
    },
  },

  // ------------------------------------------------------------- the letter from home
  {
    key: 'letter_home', where: 'inside', stamp: 'A LETTER', art: 'envelope', every: 10, weight: 2.5,
    cast: (c, p) => {
      const { w } = c;
      const sp = spouseOf(w, p);
      const kid = pickFrom(c, kids(w, p).filter((k) => ageOf(w, k) >= 8 && ageOf(w, k) <= 18));
      const from = sp ?? P(w, p.mother);
      if (!from || !isAlive(from)) return;
      const kinds = [...(inLife(p) ? ['money'] : []), ...(kid ? ['kid'] : []), 'love'];
      return { from: from.id, kid: kid?.id ?? '', kind: c.rng.pick(kinds), cost: price(w, 400) };
    },
    title: (c, x) => `A letter from ${per(c, x.from)!.first}`,
    text: (c, x) => {
      const f = per(c, x.from)!, k = per(c, x.kid);
      switch (String(x.kind)) {
        case 'money': return `${f.first}'s letter is four pages long and cheerful for three of them. On the fourth: the envelope from your people has not come for two months. ${He(f)} did not want to ask. ${He(f)} has taken in sewing. ${He(f)} is fine, ${he(f)} writes, twice.`;
        case 'kid': return `${f.first} writes that ${k!.first} has been in trouble: fighting, and staying out, and once the police brought ${him(k!)} home. ${k!.first} says that ${his(k!)} ${me(c).sex === 'm' ? 'father' : 'mother'} is in prison, so what does it matter. ${f.first} does not know what to say to that. ${He(f)} wants you to write to ${k!.first} yourself.`;
        default: return `${f.first} writes about nothing: the weather, the price of meat, who married whom, the new priest, the dog. At the end, in smaller letters, as if ${he(f)} had to write it fast before ${he(f)} could stop ${him(f)}self: ${he(f)} counts the days on a calendar in the kitchen. There are ${Math.max(30, ((me(c).inside?.until ?? me(c).prisonUntil ?? c.w.day + 400) - c.w.day))} left.`;
      }
    },
    options: (c, x) => {
      switch (String(x.kind)) {
        case 'money': return [opt('word', '"Get word to the capo. Tonight."', 'A message through a guard who carries such things. Your people will be reminded what they promised.'), off('own', '"Tell her where the coffee can is."', `${money(Number(x.cost))} from your own savings. Quietly.`, short(me(c), Number(x.cost)))];
        case 'kid': return [opt('write', `"I will write to ${per(c, x.kid)!.first} myself. Tonight."`, 'A letter from prison. Children keep those.'), opt('uncle', '"Tell my brother to take the kid in hand."', 'Somebody outside does what you cannot.')];
        default: return [opt('write', '(Write back. Everything you cannot say on visiting day.)', 'Ten pages, mostly crossed out, the rest true.'), opt('short', '(Write back: "Soon.")', 'One word. It is what you have.')];
      }
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), f = per(c, x.from), kid = per(c, x.kid);
      if (!f || !isAlive(f)) return;
      const kind = String(x.kind);
      if (kind === 'money') {
        if (k === 'own') { pay(p, Number(x.cost)); bond(w, f, p, 'was_there', 8); return `You wrote it in the code you agreed on the night before the trial: the coffee can, behind the boiler. ${f.first}'s next letter was five pages, cheerful all the way through, and the envelopes from your people started again the next month, for reasons nobody explained.`; }
        const b = bossOf(w, p);
        if (rng.chance(0.7)) { if (b) owes(w, p, b, 'looked_after_family', 10); return `The guard who carries such things carried it. Within the week a man in a good coat came to ${f.first}'s door with three months' envelopes at once and an apology from somebody important. ${f.first} wrote that he had very nice manners.`; }
        if (b) wound(w, p, b, 'family_not_looked_after', 14);
        standing(p, -2);
        return `The guard carried it. Nothing came back. Two more months passed before an envelope arrived at ${f.first}'s door, short, with no apology. You are writing down, in your head, the name of every man who forgot.`;
      }
      if (kind === 'kid' && kid && isAlive(kid)) {
        if (k === 'write') { bond(w, kid, p, 'told_truth', 14); return `You wrote six pages to ${kid.first}, the longest letter of your life. You told ${him(kid)} the truth about why you are where you are, some of it, and what you want for ${him(kid)}, all of it. ${f.first} writes that ${kid.first} keeps it under ${his(kid)} mattress and has not been in trouble since. Not much.`; }
        const brother = alive(w, [...(P(w, p.father)?.children ?? [])]).find((s) => s.id !== p.id && s.sex === 'm' && !isJailed(w, s));
        if (brother) { bond(w, kid, brother, 'raised_me', 10); owes(w, p, brother, 'looked_after_family', 10); return `Your brother ${brother.first} took ${kid.first} to the fights, and to work with him on Saturdays, and once, when it was needed, behind the garage for a conversation. ${f.first} writes that the boy has started calling ${brother.first} by your old nickname.`; }
        return `There is no brother to send. ${f.first} writes that ${kid.first} has been staying out later. You read the letter four times and lie on the bunk looking at the ceiling, which is all you can do, which is the whole point of the place.`;
      }
      if (k === 'write') { bond(w, f, p, 'was_there', 10); return `You wrote ten pages and tore up eight. The two you sent, ${f.first} wrote back, ${he(f)} keeps in ${his(f)} prayer book. ${He(f)} did not say which two.`; }
      return `"Soon," you wrote, and nothing else, and sent it. ${f.first} wrote back the same word, in ${his(f)} best handwriting, underlined.`;
    },
  },

  // ------------------------------------------------------------- visiting day
  {
    key: 'visiting_day', where: 'inside', stamp: 'VISITING DAY', art: 'bars', every: 12, weight: 2,
    cast: (c, p) => {
      const sp = spouseOf(c.w, p);
      // a man from the outfit comes for a man who has one, and for nobody else
      const up = above(c.w, p);
      const man = inLife(p) ? (up && !isJailed(c.w, up) ? up : crew(c.w, p, (q) => q.rank === 'underboss' || q.rank === 'consigliere')[0] ?? crew(c.w, p)[0]) : undefined;
      return { wife: sp?.id ?? '', man: man?.id ?? '', kids: kids(c.w, p).filter((k) => ageOf(c.w, k) < 14).length, v: variant(c, 2) };
    },
    title: () => 'Visiting day',
    text: (c, x) => {
      const sp = per(c, x.wife), n = Number(x.kids), man = per(c, x.man);
      if (!sp) return man
        ? `Visiting day. Every other man on the tier has somebody coming: a mother, a girl, a lawyer at least. ${gran(me(c).heritage)} used to come, before. Today a man from your outfit has put his name on the list, somebody you hardly know, with a message he will not trust to a letter.`
        : `Visiting day. Every other man on the tier has somebody coming: a mother, a girl, a lawyer at least. ${gran(me(c).heritage)} used to come, before. Nobody has put your name on the list this month, and nobody will. The chaplain, who sees the men that nobody sees, sits down across the glass anyway and asks whether you need anything.`;
      return vary(x, [
        `Visiting day. ${sp.first} is coming on the bus, two hours each way, ${n ? `with the ${n === 1 ? 'child' : 'children'}, who have been told you are working on a big job upstate` : 'alone, in the good coat'}. There is a sheet of glass and a telephone and twenty minutes.${man ? ' A man from your outfit has also asked to come, the same day, with a message.' : ''}`,
        `Visiting day. ${sp.first} wrote that ${he(sp)} is coming, and that ${he(sp)} has something to tell you, and that it is not bad, and that you are not to worry. You have been worrying for a week.${man ? ' A man from your outfit has also asked to come, the same day.' : ''}`,
      ]);
    },
    options: (c, x) => {
      const sp = per(c, x.wife), man = per(c, x.man);
      if (!man) {
        return [
          ...(sp ? [opt('family', `"The twenty minutes are all ${sp.first}'s."`, 'The family gets all of you.')] : [opt('chaplain', '"Sit down. Talk to the chaplain."', 'Nobody else is coming. A man can say a good deal to a priest.')]),
          ...(sp && Number(x.kids) ? [opt('nokids', `"Tell ${sp.first} not to bring the children here. Ever."`, 'They will not see you behind glass. They will not see you at all.')] : []),
          ...(sp ? [opt('skip', `"Tell ${sp.first} to save the bus fare this month."`, `It costs ${sp.first} two days and the good coat. It costs you the twenty minutes.`)] : [opt('cell', '(Stay on the tier and let the day go by.)', 'Visiting day is for the men who have somebody.')]),
        ];
      }
      return [
        ...(sp ? [opt('family', `"The twenty minutes are ${sp.first}'s. Tell the other man to come next month."`, 'The family gets all of you. The message waits.')] : []),
        opt('business', '"The business first. It cannot wait."', 'You hear the message. Your family gets what is left of the twenty minutes.'),
        ...(sp && Number(x.kids) ? [opt('nokids', `"Tell ${sp.first} not to bring the children here. Ever."`, 'They will not see you behind glass. They will not see you at all.')] : []),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), sp = per(c, x.wife);
      if (k === 'family' && sp && isAlive(sp)) { bond(w, sp, p, 'was_there', 10); for (const kd of kids(w, p).filter((q) => ageOf(w, q) < 14)) bond(w, kd, p, 'was_there', 6); return `For twenty minutes there was nothing in the world but the glass and the telephone and ${sp.first}'s face. ${Number(x.kids) ? 'The youngest pressed a drawing against the glass: the house, with you in the window. ' : ''}When the guard called time ${sp.first} put ${his(sp)} hand flat on the glass, and you put yours on the other side, the way everybody does, the way you swore you never would.`; }
      if (k === 'nokids' && sp) { slight(w, sp, p, 'not_there', 6); for (const kd of kids(w, p).filter((q) => ageOf(w, q) < 14)) slight(w, kd, p, 'not_there', 8); return `${sp.first} came alone after that, every month, and did not argue, and brought photographs. The children are getting taller in the photographs. They have stopped asking when you are coming home, ${sp.first} says. You are not sure that is better.`; }
      if (k === 'skip' && sp) { slight(w, sp, p, 'not_there', 4); return `${sp.first} wrote back that ${he(sp)} understood. ${He(sp)} did not say anything else, and the letter was short.`; }
      if (k === 'chaplain') { rep(p, 'honour', 1); return 'The chaplain brought nothing and asked for nothing, which in that building is a kind of luxury. He listened for the whole twenty minutes, and said he would be back next month, and was. Some of the men on the tier think less of you for it. Most of them think more.'; }
      if (k === 'cell') return 'You stayed on the tier. Down the corridor the other men came back from the visiting room one at a time, quiet, and ate their dinners without talking. You were not the only one who had stayed behind.';
      standing(p, 2);
      const b = bossOf(w, p);
      if (sp && isAlive(sp)) slight(w, sp, p, 'put_family_first', 2);
      if (rng.chance(0.5) && b) { esteem(w, b, p, 'stood_up', 6); return `The man from the outfit had four minutes and used three of them: there will be a seat for you when you come out, he says, if you go on as you are going. You understood all of it. ${sp ? `${sp.first} got the last sixteen minutes, and talked about the weather, and you both pretended that was what you wanted to talk about.` : ''}`; }
      return `The man from the outfit had a question, not a message: who, outside, knows about the thing in the spring. You gave him a name. ${sp ? `${sp.first} got what was left of the twenty minutes, and you could see ${him(sp)} doing arithmetic about it.` : ''}`;
    },
  },

  // ------------------------------------------------------------- the work assignment
  {
    key: 'prison_job', where: 'inside', stamp: 'INSIDE', art: 'bars', every: 36, weight: 1.5,
    cast: () => ({}),
    title: () => 'A job in the place',
    text: (c) => `Every man in ${prisonName(c)} works. The deputy warden's clerk, who can be talked to, says there are three places open: the laundry, where you hear everything; the library, where nobody goes; and the kitchen, where the sugar and the yeast and the cigarettes are, and where a man with friends can run a small business of his own.`,
    options: () => [
      opt('library', '"The library."', 'Books, quiet, and time to think. Acumen, cunning, maybe a little discretion.'),
      opt('kitchen', '"The kitchen."', 'Money, made inside. Risk, made inside.'),
      opt('laundry', '"The laundry."', 'Every secret in the place goes through the laundry, sooner or later.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c);
      if (p.inside) p.inside.job = k;
      if (k === 'library') { p.skills.acumen = Math.min(20, p.skills.acumen + 2); p.skills.cunning = Math.min(20, p.skills.cunning + 1); return `You read everything in the library in eighteen months: the history, the law, the poetry, a book about the Roman emperors that you read three times. Men inside started bringing you their legal papers. You will come out talking differently. People will notice.`; }
      if (k === 'kitchen') { if (rng.chance(0.75)) { p.wealth += price(w, 200); standing(p, 2); return 'Within three months you ran the cigarettes on two tiers and the raisin wine on one, through a guard whose wife likes good shoes. It is not much money, by outside standards. Inside, it makes you a king of a very small, very loyal country.'; } addHeat(p, 6); if (p.inside) p.inside.until = (p.inside.until ?? w.day) + 180; return 'The guard whose wife likes good shoes turned out to like a promotion more. Six months were added for the raisin wine. The men on the tier say it was the best raisin wine anybody ever made in that place.'; }
      const q = pickFrom(c, inmatesNear(c, p, (z) => z.outfitId !== null && z.outfitId !== p.outfitId));
      if (q) { remember(w, p.id, q.id, { kind: 'dread', act: 'his_past', w: 6 }); return `You folded sheets and listened. In a month you knew which guards were sleeping with whose wives, who was getting out early and why, and that ${nm(q)} of another outfit has been telling people things about his own people that they would very much like to know he has been telling.`; }
      return 'You folded sheets and listened. You know which guards are honest, which are for sale, and the exact price of every one of them, which is worth more than money in a place like this.';
    },
  },

  // ------------------------------------------------------------- the parole board
  {
    key: 'parole', where: 'inside', stamp: 'THE BOARD', art: 'court', every: 24, weight: (c, p) => { const until = p.inside?.until ?? p.prisonUntil; return until && until - c.w.day > 300 ? 1.8 : 0; },
    cast: (c) => ({ cost: price(c.w, 2500) }),
    title: () => 'The parole board',
    text: (c) => `You go before the parole board on Thursday: three men at a table, a stenographer, a file with your name on it. They want to hear that you are sorry, and changed, and that you have a job waiting with an honest employer. A lawyer who knows them says one of the three has a son at a college he cannot afford. Your release date as things stand is ${releaseYear(c) ?? 'a long way off'}.`,
    options: (c, x) => [
      opt('sorry', '"I am sorry. I have had time to think. I am a changed man."', `Presence ${me(c).skills.presence}. They have heard it before. Sometimes they believe it.`),
      off('college', '"Tell the lawyer to look into the college fees."', `${money(Number(x.cost))}. One vote, bought. Two are needed.`, short(me(c), Number(x.cost))),
      opt('proud', '"I have nothing to say to this board."', 'The men inside will hear about it with respect. The board will not.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c);
      const cut = (days: number) => { if (p.inside?.until) p.inside.until = Math.max(w.day + 14, p.inside.until - days); if (p.prisonUntil) p.prisonUntil = Math.max(w.day + 14, p.prisonUntil - days); };
      if (k === 'sorry') { if (rng.chance(0.3 + p.skills.presence / 50)) { cut(365); rep(p, 'honour', -1); return 'You said it well, with your hands still and your voice low. One of them asked about your mother, and you told him the truth, and that did more than the rest of it. Parole granted, a year early. Some of the men on your tier think you said too much.'; } return 'You said it, and they wrote it down, and the man in the middle looked at the clock. Denied. Next hearing in a year. You were not sorry until afterwards.'; }
      if (k === 'college') { pay(p, Number(x.cost)); if (rng.chance(0.6)) { cut(540); return 'The vote you bought voted for you, and the man beside him, who had been undecided, voted with him, as undecided men do. Parole, eighteen months early. The son is studying engineering, you hear.'; } addHeat(p, 6); return 'The vote you bought voted for you. The other two did not. One of them had heard something about the college fees, and wrote something in your file in red ink.'; }
      rep(p, 'menace', 2); standing(p, 3);
      return `You said nothing, for eleven minutes, while they asked their questions. The stenographer wrote down eleven minutes of nothing. Denied, of course. The tier gave you a cake that night, made of things that are not supposed to be in a cake.`;
    },
  },

  // ------------------------------------------------------------- a death outside
  {
    key: 'death_outside', where: 'inside', stamp: 'A DEATH', art: 'church', every: 6, weight: 3,
    cast: (c, p) => {
      const { w } = c;
      for (const id of [p.father, p.mother, p.spouse, ...p.children, ...(P(w, p.father)?.children ?? [])]) {
        const q = P(w, id);
        if (q && q.id !== p.id && q.died !== undefined && w.day - q.died < 40 && q.cause !== 'witsec' && !(w.player.marks ?? {})[`dout:${q.id}`]) { (w.player.marks ??= {})[`dout:${q.id}`] = w.day; return { dead: q.id, cost: price(w, 1500) }; }
      }
      return undefined;
    },
    title: (c, x) => `${c.w.people[Number(x.dead)].first} is dead`,
    text: (c, x) => {
      const d = c.w.people[Number(x.dead)];
      return `The chaplain came to the cell himself, which is how you knew before he said it. ${d.first} died on ${['Tuesday', 'Wednesday', 'Sunday'][d.id % 3]}${d.killer !== undefined ? ', and not peacefully' : ''}. The funeral is on Saturday at the church you were baptised in. Men inside sometimes get to go to funerals, in chains, with two guards, for an hour. Sometimes they do not.`;
    },
    options: (c, x) => [
      off('furlough', '"Ask the deputy warden. Tell him I will make it worth his while."', `${money(Number(x.cost))}. An hour at the graveside, in chains, in front of everyone.`, short(me(c), Number(x.cost))),
      opt('flowers', '"Send flowers. The biggest in the church."', 'The family will see your name on the card. That is all they will see.'),
      opt('alone', '(Ask the chaplain to stay a while.)', 'Nothing anyone outside will see.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), d = w.people[Number(x.dead)];
      const fam = alive(w, [p.spouse ?? -1, ...p.children, ...(P(w, p.father)?.children ?? [])]).filter((q) => q.id !== p.id);
      if (k === 'furlough') { pay(p, Number(x.cost)); if (rng.chance(0.75)) { for (const m of fam) bond(w, m, p, 'attended_funeral', 8); note(c, p, `${nm(p)} stood at ${d.first}'s grave in chains between two guards.`, [d.id], 1, true); return `They drove you to the cemetery in a grey car with the windows painted over. You stood at the grave in a borrowed coat with your wrists chained in front of you, and the family, one by one, came and kissed you, and the guards looked at the sky. The whole neighbourhood saw. Nobody will ever forget it, least of all you.`; } return `The deputy warden took the money and the request went up the line and came back down it, denied, on Saturday afternoon, after the funeral. The money did not come back down the line.`; }
      if (k === 'flowers') { pay(p, price(w, 100)); for (const m of fam) bond(w, m, p, 'remembered', 3); return `The flowers stood at the front of the church, the biggest there, with a card in your handwriting that the florist copied out. Everybody read it. Your ${p.sex === 'm' ? 'wife' : 'husband'} kept the card.`; }
      return `The chaplain stayed until lights out and did not try to say anything. At the end he said a prayer in Latin, quietly, and you said it with him, and you had not known you remembered it.`;
    },
  },

  // ------------------------------------------------------------- a guard who can be talked to
  {
    key: 'guard_deal', where: 'inside', stamp: 'THE YARD', art: 'bars', every: 24, weight: 1.6,
    cast: (c) => ({ cost: price(c.w, 300), name: c.rng.pick(['Pruitt', 'Haskell', 'Dombrowski', 'Leary', 'Vance']) }),
    title: (c, x) => `Officer ${String(x.name)}`,
    text: (c, x) => `Officer ${String(x.name)} has three children, a mortgage, and a wife who wants a car. He has let it be known, the way they do, by standing near you in the yard and talking to nobody about his mortgage, that a man with friends outside could have things: letters that are not read, a radio, steaks, the newspaper on the day it comes out. For ${money(Number(x.cost))} a month.`,
    options: (c, x) => [
      off('yes', inLife(me(c)) ? '"Have my people take care of the officer\'s mortgage."' : '"Have my family take care of the officer\'s mortgage."', `${money(Number(x.cost))}. A guard of your own. Letters out that nobody reads.`, short(me(c), Number(x.cost))),
      opt('no', '(Look at the sky until he goes away.)', 'You do your time the way it comes.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c);
      if (k === 'no') return `Officer ${String(x.name)} found somebody else with friends outside. That man has a radio now, and steaks on Sundays, and is fatter than you, and has twice the trouble.`;
      pay(p, Number(x.cost));
      if (rng.chance(0.8)) { standing(p, 2); addHeat(p, -2); return `Things began to arrive: a radio, a carton of good cigarettes, the racing pages on the day. Better than all of it, letters going out that nobody reads. You run more of your business from the cell now than some men run from an office.`; }
      addHeat(p, 6);
      return `Officer ${String(x.name)} took the first payment and was transferred the next week to another prison, for something else. Your name was in the file he left behind.`;
    },
  },

  // ------------------------------------------------------------- the riot
  {
    key: 'riot', where: 'inside', stamp: 'THE YARD', art: 'fire', every: 120, weight: (c) => (yearOf(c.w.day) >= 1968 && yearOf(c.w.day) < 1985 ? 2 : 0.3),
    cast: () => ({}),
    title: () => 'The yard is burning',
    text: () => 'It started in the mess hall over the food, the way it always does, and then it was about everything. By noon the inmates had D block and eleven guards, and the state troopers were on the walls with rifles, and there were mattresses burning in the yard. The leaders of the uprising want the men with names to stand with them. The warden wants the same men to keep the old cons out of it.',
    options: () => [
      opt('stand', '(Stand with the men in the yard.)', 'The young ones will remember who stood with them. So will the state.'),
      opt('guards', '(Get the guards you know out of D block, quietly.)', 'Lives saved, and favours owed by the state, and a name with the inmates you may not want.'),
      opt('cell', '(Stay in your cell with the door closed.)', 'It will end. It always ends. The question is how.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c);
      if (k === 'stand') { standing(p, 3); rep(p, 'honour', 3); addHeat(p, 6); if (rng.chance(0.3)) { p.health = Math.max(5, p.health - 25); return 'On the fourth morning the troopers came over the walls with the gas. You were in the yard. You took a club across the back and a rifle butt across the face, and spent a month in the infirmary, and a hundred men in that prison will speak your name with respect for the rest of their lives.'; } return 'On the fourth morning the troopers came over the walls with the gas. You were in the yard, on your knees with your hands on your head when they reached you, and they passed by. A hundred men saw you stand. They will tell it outside.'; }
      if (k === 'guards') { if (p.inside?.until) p.inside.until = Math.max(c.w.day + 14, p.inside.until - 365); rep(p, 'honour', -2); return 'You walked three guards out through the kitchen in inmates\' shirts on the second night. The warden thanked you personally and your release date moved a year. Some of the men in the yard know who walked the guards out. In a place like this, that is a debt of a different kind.'; }
      return 'You stayed in your cell. On the fourth morning the gas came, and the shooting, and then the quiet, and then the counting. You were counted. A great many men were not.';
    },
  },
]);

void esteem; void wound; void he;
