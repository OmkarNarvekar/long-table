// Inside: the cell, the yard, the letters, visiting day, the parole board. The days are long and the years are short.
import { addHeat } from '../law';
import { He, he, him, his, nm } from '../text';
import type { Person } from '../types';
import { isJailed, P, remember, type Ctx } from '../world';
import { yearOf } from '../calendar';
import {
  above, ageOf, alive, asked, bond, bossOf, crew, esteem, inLife, isAlive, kids, me, money, note, off, opt, owes, pay, per, pickFrom, price, rep, short, slight, spouseOf,
  standing, stories, variant, vary, wound, type Story,
} from './kit';
import { gran } from './flavor';
import { somebody } from '../somebody';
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
    key: 'cellmate', men: ['mate'], where: 'inside', stamp: 'INSIDE', art: 'bars', every: 12, weight: 2,
    cast: (c, p) => {
      const q = pickFrom(c, inmatesNear(c, p, (z) => z.outfitId !== p.outfitId || p.outfitId === null));
      return { mate: q?.id ?? '', kind: c.rng.pick(['kid', 'talker', 'old']), v: variant(c, 2) };
    },
    title: () => 'A new man in the cell',
    text: (c, x) => {
      const q = per(c, x.mate), name = q ? `${q.first} ${q.last}` : 'a man nobody knows';
      switch (String(x.kind)) {
        case 'kid': return `They put a boy in with you. ${name}, nineteen, maybe, in for a car that was not his and a cousin who was not talking, and he shook so hard the first night that the bunk rattled like a streetcar. The men in the yard look at him the way they look at a new pair of shoes. He has no people inside. He has worked out who you are, and sits near you at meals. Not too near. He has manners, the poor kid.`;
        case 'talker': return `Your new cellmate, ${name}, talks. About his case, his lawyer, his wife's cooking, his wife's sister, the men he knows outside. Then, on the third night, in the dark, about your case and the men you know outside. He asks very good questions for a man who says he is in for forgery. He asks them kind of sleepy, too, like a man who got paid by the question.`;
        default: return `Your new cellmate is ${name}, past sixty, four prisons in three states, and calm as a stone in a river. He stopped counting years around the Depression. He reads the Bible and the racing form, in that order, and he watches the door. On the second day he told you, without being asked, which guards can be talked to and which ones only say they can. "The ones who say it," he told you, "are lying."`;
      }
    },
    options: (c, x) => {
      switch (String(x.kind)) {
        case 'kid': return [opt('protect', '"He\'s with me. Tell the yard. Tell it loud."', 'The boy is safe. You have a debtor, and a responsibility.'), opt('no', '(Let him find his own way.)', 'This is how everybody learns. Some learn it worse.')];
        case 'talker': return [opt('feed', '(Tell him a story. A beauty, with names, every one of them wrong.)', 'If he is what you think he is, somebody downtown will waste a month.'), opt('quiet', '(Say nothing to him. Not one word, not even good morning.)', 'Safe. Long nights.'), opt('yard', '(Let the yard know what he is.)', 'The yard has its own law. It is quick, and it does not take statements.')];
        default: return [opt('learn', '"Teach me everything. I got the time."', 'Long evenings with a man who knows every trick in the place. Time served well.'), opt('cards', '(Play cards with him. Say nothing that matters.)', 'Company. Nothing more, and he cheats.')];
      }
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.mate);
      const kind = String(x.kind);
      if (kind === 'kid') {
        if (k === 'protect') { if (q && isAlive(q)) { owes(w, q, p, 'saved_life', 20); if (q.tier !== 'full') { q.tier = 'full'; w.idx?.full.add(q.id); } } rep(p, 'honour', 2); return `You said it once in the yard, to the right man, loud enough for the whole wall to hear. Nobody has touched the boy since. He does your laundry without being asked and calls you "sir" until you tell him to quit, and then he calls you by a name from your own neighbourhood that he must have heard somebody use. He irons your collars, for God's sake. When he gets out, he will come and find you, and he will be wearing his one good tie.`; }
        return `The boy found his own way, which in that yard was the hard way. You heard it from the next tier, a sound like a sack of flour. He doesn't sit near you at meals anymore. He doesn't look up at all.`;
      }
      if (kind === 'talker') {
        if (k === 'feed') { if (rng.chance(0.6)) { addHeat(p, -6); return 'You told him about a warehouse, a payroll, a man in Ashgrove with a scar and a limp. All of it invented, down to the limp. Three weeks later he was moved to another block, and a month after that, according to the newspapers your sister sends, forty detectives kicked in the door of an empty warehouse in Ashgrove and found a lot of pigeons.'; } addHeat(p, 4); return 'You told him a beautiful invented story about a warehouse, and he listened with his mouth a little open, and then he asked one question about the one detail you hadn\'t invented. You stopped talking. He didn\'t. He sat there in the dark, waiting, like a man at a bus stop.'; }
        if (k === 'yard') { addHeat(p, 3); rep(p, 'menace', 2); return 'You mentioned it to one man, at the weights. Two days later the talker went to the infirmary, and from the infirmary to another prison, and the guards have been looking at you for a week with their hands on their belts. Nobody has asked you a question since. Nobody has said good morning, either.'; }
        return 'You said nothing. You said nothing for four months, at night, in the dark, while he asked about your mother, your racetrack, your brother-in-law. Then he was moved, and the new man snores like a sawmill, and you have never loved a sound so much.';
      }
      if (k === 'learn') { p.skills.cunning = Math.min(20, p.skills.cunning + 2); p.skills.discretion = Math.min(20, p.skills.discretion + 1); if (q && isAlive(q)) bond(w, p, q, 'mentored', 10); return 'He taught you how to wait, how to read a guard, how to read a lawyer, how to read a contract, and once, for no reason except that it passed a winter, how to read Latin. He also taught you to make coffee on a lightbulb. You will be a different man when you get out. A more dangerous one, maybe. A better dresser, certainly, he gave you tips.'; }
      return 'You played cards with him every night for months and learned nothing at all, except that he cheats the way other men sing. You never caught him. You lost four hundred cigarettes and half a pair of socks.';
    },
  },

  // ------------------------------------------------------------- the letter from home
  {
    key: 'letter_home', men: ['kid'], where: 'inside', stamp: 'A LETTER', art: 'envelope', every: 10, weight: 2.5,
    cast: (c, p) => {
      const { w } = c;
      const sp = spouseOf(w, p);
      const kid = pickFrom(c, kids(w, p).filter((k) => ageOf(w, k) >= 8 && ageOf(w, k) <= 18));
      const from = sp ?? P(w, p.mother);
      if (!from || !isAlive(from)) return;
      const kinds = [...(inLife(p) ? ['money'] : []), ...(kid ? ['kid'] : []), 'love'];
      return { from: from.id, kid: kid?.id ?? '', kind: c.rng.pick(kinds), cost: asked(w, p, 400) };
    },
    title: (c, x) => `A letter from ${per(c, x.from)!.first}`,
    text: (c, x) => {
      const f = per(c, x.from)!, k = per(c, x.kid);
      switch (String(x.kind)) {
        case 'money': return `${f.first}'s letter is four pages long and cheerful for three of them. The weather, the saints, the neighbour's ugly dog. On the fourth: the envelope from your people has not come in two months. ${He(f)} did not want to ask. ${He(f)} has taken in sewing. ${He(f)} is fine, ${he(f)} writes. ${He(f)} is fine. ${He(f)} wrote it twice, and the second time the pen went through the paper.`;
        case 'kid': return `${f.first} writes that ${k!.first} has been in trouble. Fighting, and staying out, and once a policeman brought ${him(k!)} home by the ear. ${k!.first} says ${his(k!)} ${me(c).sex === 'm' ? 'father' : 'mother'} is in prison, so who cares what ${he(k!)} does. ${f.first} didn't know what to say to that, and says so. ${He(f)} wants you to write to ${k!.first} yourself.`;
        default: return `${f.first} writes about nothing. The weather, the price of meat, who married whom, the new priest who talks too long, the dog. At the end, in smaller letters, fast, like ${he(f)} had to get it down before ${he(f)} could stop ${him(f)}self: ${he(f)} counts the days on the kitchen calendar. There are ${Math.max(30, ((me(c).inside?.until ?? me(c).prisonUntil ?? c.w.day + 400) - c.w.day))} left.`;
      }
    },
    options: (c, x) => {
      switch (String(x.kind)) {
        case 'money': return [opt('word', '"Get word to the capo. Tonight. Tell him I said it politely."', 'A message through a guard who carries such things. Your people will be reminded what they promised.'), off('own', '"Tell her where the coffee can is. She knows the one."', `${money(Number(x.cost))} from your own savings. Quietly.`, short(me(c), Number(x.cost)))];
        case 'kid': return [opt('write', `"I'll write to ${per(c, x.kid)!.first} myself. Tonight."`, 'A letter from prison. Children keep those.'), opt('uncle', '"Tell my brother to take the kid in hand. Not too hard."', 'Somebody outside does what you cannot.')];
        default: return [opt('write', '(Write back. Everything you cannot say on visiting day.)', 'Ten pages, mostly crossed out, the rest true.'), opt('short', '(Write back one word: "Soon.")', 'One word. It is what you have.')];
      }
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), f = per(c, x.from), kid = per(c, x.kid);
      if (!f || !isAlive(f)) return;
      const kind = String(x.kind);
      if (kind === 'money') {
        if (k === 'own') { pay(p, Number(x.cost)); bond(w, f, p, 'was_there', 8); return `You wrote it in the code you agreed on the night before the trial: the coffee can, behind the boiler, the one with the Chock full o' Nuts label. ${f.first}'s next letter was five pages, cheerful all the way through, and the envelopes from your people started again the next month, for reasons nobody explained and everybody understood.`; }
        const b = bossOf(w, p);
        if (rng.chance(0.7)) { if (b) owes(w, p, b, 'looked_after_family', 10); return `The guard who carries such things carried it. Inside the week a man in a good camel coat came to ${f.first}'s door with three months of envelopes at once, and an apology from somebody important, and a ham. ${f.first} wrote that he had very nice manners. ${He(f)} did not mention the ham. You knew about the ham anyway.`; }
        if (b) wound(w, p, b, 'family_not_looked_after', 14);
        standing(p, -2);
        return `The guard carried it. Nothing came back. Two more months went by before an envelope turned up at ${f.first}'s door, thin, with no apology and no ham. You are writing down, in your head, the name of every man who forgot. It is a long evening, and you have a lot of paper.`;
      }
      if (kind === 'kid' && kid && isAlive(kid)) {
        if (k === 'write') { bond(w, kid, p, 'told_truth', 14); return `You wrote six pages to ${kid.first}, the longest letter of your life, and you spelled two words wrong and let them stand. You told ${him(kid)} the truth about why you are where you are, some of it, and what you want for ${him(kid)}, all of it. ${f.first} writes that ${kid.first} keeps it under ${his(kid)} mattress and has been out of trouble since. Mostly. There was a window, but it was a small window.`; }
        const brother = alive(w, [...(P(w, p.father)?.children ?? [])]).find((s) => s.id !== p.id && s.sex === 'm' && !isJailed(w, s));
        if (brother) { bond(w, kid, brother, 'raised_me', 10); owes(w, p, brother, 'looked_after_family', 10); return `Your brother ${brother.first} took ${kid.first} to the fights, and to work with him on Saturdays, and once, when it was needed, behind the garage for a conversation with one ear involved. ${f.first} writes that the boy has started calling ${brother.first} by your old nickname, the one you hated.`; }
        return `There is no brother to send. ${f.first} writes that ${kid.first} is staying out later. You read the letter four times and lie on the bunk looking at the ceiling, which is all a man can do in here. It is the entire point of the place.`;
      }
      if (k === 'write') { bond(w, f, p, 'was_there', 10); return `You wrote ten pages and tore up eight. The two you sent, ${f.first} wrote back, ${he(f)} keeps in ${his(f)} prayer book, between the Saint Anthony card and ${isAlive(P(w, p.father)) ? 'a receipt for candles' : 'the one from your father\'s funeral'}. ${He(f)} did not say which two. You can guess.`; }
      return `"Soon," you wrote, and nothing else, and sent it. ${f.first} wrote back the same word, in ${his(f)} best handwriting, underlined with a ruler.`;
    },
  },

  // ------------------------------------------------------------- visiting day
  {
    key: 'visiting_day', men: ['man'], where: 'inside', stamp: 'VISITING DAY', art: 'bars', every: 12, weight: 2,
    cast: (c, p) => {
      // on the Yard page there is one chair, and he chooses who has it (pen/home.ts)
      if (c.w.player.pen?.visits) return undefined;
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
        ? `Visiting day. Every man on the tier has somebody coming. A mother, a girl, a brother-in-law who brings a sermon, a lawyer at least. ${gran(me(c).heritage)} used to come, before. Today a man from your outfit has put his name on the list, somebody you hardly know, with a message he will not trust to a letter and a hat he will not take off.`
        : `Visiting day. Every man on the tier has somebody coming. A mother, a girl, a brother-in-law who brings a sermon, a lawyer at least. ${gran(me(c).heritage)} used to come, before. Nobody put your name on the list this month, and nobody will. The chaplain, who sees the men nobody sees, sits down across the glass anyway and asks if you need anything. He has a peppermint. He gives you the peppermint.`;
      return vary(x, [
        `Visiting day. ${sp.first} is coming on the bus, two hours each way, ${n ? `with the ${n === 1 ? 'child' : 'children'}, who have been told you are working on a big job upstate` : 'alone, in the good coat, the one for funerals and the bank'}. There is a sheet of glass and a telephone and twenty minutes.${man ? ' A man from your outfit has also asked to come, the same day, with a message.' : ''}`,
        `Visiting day. ${sp.first} wrote that ${he(sp)} is coming, that ${he(sp)} has something to tell you, that it isn't bad, and that you are not to worry. You have been worrying for a week. You have worn a groove in the floor. Your cellmate has asked you to worry somewhere else.${man ? ' A man from your outfit has also asked to come, the same day.' : ''}`,
      ]);
    },
    options: (c, x) => {
      const sp = per(c, x.wife), man = per(c, x.man);
      if (!man) {
        return [
          ...(sp ? [opt('family', `"The twenty minutes are ${sp.first}'s. All twenty."`, 'The family gets all of you.')] : [opt('chaplain', '"Sit down, Father. Talk to me."', 'Nobody else is coming. A man can say a good deal to a priest.')]),
          ...(sp && Number(x.kids) ? [opt('nokids', `"Tell ${sp.first} not to bring the children here. Ever."`, 'They will not see you behind glass. They will not see you at all.')] : []),
          ...(sp ? [opt('skip', `"Tell ${sp.first} to save the bus fare this month."`, `It costs ${sp.first} two days and the good coat. It costs you the twenty minutes.`)] : [opt('cell', '(Stay on the tier. Let the day go by without you.)', 'Visiting day is for the men who have somebody.')]),
        ];
      }
      return [
        ...(sp ? [opt('family', `"The twenty minutes are ${sp.first}'s. The other man can come next month."`, 'The family gets all of you. The message waits.')] : []),
        opt('business', '"Business first. It can\'t wait."', 'You hear the message. Your family gets what is left of the twenty minutes.'),
        ...(sp && Number(x.kids) ? [opt('nokids', `"Tell ${sp.first} not to bring the children here. Ever."`, 'They will not see you behind glass. They will not see you at all.')] : []),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), sp = per(c, x.wife);
      if (k === 'family' && sp && isAlive(sp)) { bond(w, sp, p, 'was_there', 10); for (const kd of kids(w, p).filter((q) => ageOf(w, q) < 14)) bond(w, kd, p, 'was_there', 6); return `For twenty minutes there was nothing in the world but the glass and the greasy telephone and ${sp.first}'s face. ${Number(x.kids) ? 'The youngest pressed a drawing to the glass: the house, with you in the window, and a dog you do not own. ' : ''}When the guard called time ${sp.first} put ${his(sp)} hand flat on the glass, and you put yours on the other side, the way everybody does, the way you swore you never would. The guard looked at the ceiling. Even he has a mother.`; }
      if (k === 'nokids' && sp) { slight(w, sp, p, 'not_there', 6); for (const kd of kids(w, p).filter((q) => ageOf(w, q) < 14)) slight(w, kd, p, 'not_there', 8); return `${sp.first} came alone after that, every month, and did not argue, and brought photographs. The children are getting taller in the photographs. They have stopped asking when you are coming home, ${sp.first} says. You can't tell if that is better. You look at the pictures till the corners curl.`; }
      if (k === 'skip' && sp) { slight(w, sp, p, 'not_there', 4); return `${sp.first} wrote back that ${he(sp)} understood. ${He(sp)} said nothing else, and the letter was one page, and the one page was mostly margin.`; }
      if (k === 'chaplain') { rep(p, 'honour', 1); return 'The chaplain brought nothing and asked for nothing, which in that building is a luxury. He listened the whole twenty minutes, and said he would be back next month, and was. Some of the men on the tier think less of you for it. Most think more. One of them asked the chaplain to put in a word for him with the Lord, and the chaplain said he would put in several.'; }
      if (k === 'cell') return 'You stayed on the tier. Down the corridor the other men came back from the visiting room one at a time, quiet, and ate their dinners without a word. A man two cells down was playing solitaire with the same four cards. You were not the only one who stayed behind.';
      standing(p, 2);
      const b = bossOf(w, p);
      if (sp && isAlive(sp)) slight(w, sp, p, 'put_family_first', 2);
      if (rng.chance(0.5) && b) { esteem(w, b, p, 'stood_up', 6); return `The man from the outfit had four minutes and used three of them. There will be a seat for you when you come out, he says, if you go on as you are going. You understood all of it. He did not touch the telephone with his bare hand. ${sp ? `${sp.first} got the last sixteen minutes, and talked about the weather, and you both pretended that was what you wanted to talk about.` : ''}`; }
      return `The man from the outfit had a question, not a message. Who, outside, knows about the thing in the spring. You gave him a name, and he wrote it on his cuff, and you realised you had never once seen him write on paper. ${sp ? `${sp.first} got what was left of the twenty minutes, and you could watch ${him(sp)} doing the arithmetic.` : ''}`;
    },
  },

  // ------------------------------------------------------------- the work assignment
  {
    key: 'prison_job', where: 'inside', stamp: 'INSIDE', art: 'bars', every: 36, weight: 1.5,
    cast: () => ({}),
    title: () => 'A job in the place',
    text: (c) => `Every man in ${prisonName(c)} works. The deputy warden's clerk, who can be talked to, says there are three places open. The laundry, where you hear everything. The library, where nobody goes. And the kitchen, where the sugar and the yeast and the cigarettes are, and where a man with friends can run a small business of his own. The clerk wants a cigarette for the information. He wants it now.`,
    options: () => [
      opt('library', '"The library. I like a quiet room."', 'Books, quiet, and time to think. Acumen, cunning, some discretion.'),
      opt('kitchen', '"The kitchen. I know a man with yeast."', 'Money, made inside. Risk, made inside.'),
      opt('laundry', '"The laundry. Put me where the talking is."', 'Every secret in the place goes through the laundry, sooner or later.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c);
      if (p.inside) p.inside.job = k;
      if (k === 'library') { p.skills.acumen = Math.min(20, p.skills.acumen + 2); p.skills.cunning = Math.min(20, p.skills.cunning + 1); return `You read everything in the library in eighteen months. The history, the law, the poetry, a book about the Roman emperors that you read three times and took personally. Men inside began bringing you their legal papers, and you began to bill them in cigarettes. You will come out talking different. People are going to notice.`; }
      if (k === 'kitchen') { if (rng.chance(0.75)) { p.wealth += price(w, 200); standing(p, 2); return 'Inside three months you ran the cigarettes on two tiers and the raisin wine on one, through a guard whose wife likes good shoes. By outside standards it isn\'t much money. Inside, it makes you king of a small, ugly, very loyal country that smells of yeast.'; } addHeat(p, 6); if (p.inside) p.inside.until = (p.inside.until ?? w.day) + 180; return 'The guard whose wife likes good shoes turned out to like a promotion more. Six months were added for the raisin wine. The men on the tier say it was the best raisin wine anybody ever made in that place, and they say it at your door, like a eulogy.'; }
      const q = pickFrom(c, inmatesNear(c, p, (z) => z.outfitId !== null && z.outfitId !== p.outfitId));
      if (q) { remember(w, p.id, q.id, { kind: 'dread', act: 'his_past', w: 6 }); return `You folded sheets and listened. In a month you knew which guards were sleeping with whose wives, who was getting out early and why, and that ${nm(q)} of another outfit has been telling people things about his own people. Things they would give a great deal to hear he has been telling. You folded that one very carefully, and put it away on a high shelf.`; }
      return 'You folded sheets and listened. You know which guards are honest, which are for sale, and the exact price of every one of them, down to the nickel. In a place like this that is worth more than money. You also know how to fold a fitted sheet, which nobody should have to know.';
    },
  },

  // ------------------------------------------------------------- the parole board
  {
    key: 'parole', where: 'inside', stamp: 'THE BOARD', art: 'court', every: 24, weight: (c, p) => { const until = p.inside?.until ?? p.prisonUntil; return until && until - c.w.day > 300 ? 1.8 : 0; },
    cast: (c) => ({ cost: price(c.w, 2500) }),
    title: () => 'The parole board',
    text: (c) => `You go before the parole board on Thursday. Three men at a table, a stenographer chewing a pencil, a file with your name on it as thick as a phone book. They want to hear that you are sorry, and changed, and that an honest employer is holding a job for you. A lawyer who knows them says one of the three has a son in a college he can't afford. He says it twice, so you will hear it. Your release date as things stand is ${releaseYear(c) ?? 'a long way off'}.`,
    options: (c, x) => [
      opt('sorry', '"I\'m sorry. I\'ve had time to think. I\'m a changed man."', `Presence ${me(c).skills.presence}. They have heard it before. Sometimes they believe it.`),
      off('college', '"Tell the lawyer to take an interest in the college fees."', `${money(Number(x.cost))}. One vote, bought. Two are needed.`, short(me(c), Number(x.cost))),
      opt('proud', '"I got nothing to say to this board. Not a word."', 'The men inside will hear about it with respect. The board will not.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c);
      const cut = (days: number) => { if (p.inside?.until) p.inside.until = Math.max(w.day + 14, p.inside.until - days); if (p.prisonUntil) p.prisonUntil = Math.max(w.day + 14, p.prisonUntil - days); };
      if (k === 'sorry') { if (rng.chance(0.3 + p.skills.presence / 50)) { cut(365); rep(p, 'honour', -1); return 'You said it well, hands flat on the table, voice low, tie knotted tight. One of them asked about your mother, and you told him the truth, and that did more than all the rest. Parole granted, a year early. Some of the men on your tier think you said too much. Most of them are jealous, and they are right to be.'; } return 'You said it, and they wrote it down, and the man in the middle looked at the clock, and then at the clock again. Denied. Next hearing in a year. You were not sorry in there. You are sorry now.'; }
      if (k === 'college') { pay(p, Number(x.cost)); if (rng.chance(0.6)) { cut(540); return 'The vote you bought voted for you, and the man beside him, who had been undecided, voted with him, the way undecided men do. Parole, eighteen months early. The son is studying engineering, you hear. He will build a bridge someday, and some poor sap will drive over it, not knowing.'; } addHeat(p, 6); return 'The vote you bought voted for you. The other two did not. One of them had heard something about the college fees, and he wrote something in your file in red ink and underlined it, hard, so it came through the back.'; }
      rep(p, 'menace', 2); standing(p, 3);
      return `You said nothing for eleven minutes while they asked their questions. The stenographer wrote down eleven minutes of nothing. Denied, naturally. That night the tier gave you a cake, made from things that are not supposed to go in a cake, with a candle made from a pencil and a match.`;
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
      return `The chaplain came to the cell himself, and he never comes to the cell. You knew before he sat down. ${d.first} died on ${['Tuesday', 'Wednesday', 'Sunday'][d.id % 3]}${d.killer !== undefined ? ', and not peacefully' : ''}. The funeral is on Saturday at the church you were baptised in. A man inside can sometimes go to a funeral, in chains, with two guards, for one hour. Sometimes he can't, and nobody tells him why.`;
    },
    options: (c, x) => [
      off('furlough', '"Ask the deputy warden. Tell him I\'ll make it worth his while."', `${money(Number(x.cost))}. An hour at the graveside, in chains, in front of everyone.`, short(me(c), Number(x.cost))),
      opt('flowers', '"Send flowers. The biggest in the church. Make the florist cry."', 'The family will see your name on the card. That is all they will see.'),
      opt('alone', '(Ask the chaplain to stay a while.)', 'Nothing anyone outside will ever see.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), d = w.people[Number(x.dead)];
      const fam = alive(w, [p.spouse ?? -1, ...p.children, ...(P(w, p.father)?.children ?? [])]).filter((q) => q.id !== p.id);
      if (k === 'furlough') { pay(p, Number(x.cost)); if (rng.chance(0.75)) { for (const m of fam) bond(w, m, p, 'attended_funeral', 8); note(c, p, `${nm(p)} stood at ${d.first}'s grave in chains between two guards.`, [d.id], 1, true); return `They drove you to the cemetery in a grey car with the windows painted over. You stood at the grave in a borrowed coat that did not fit, wrists chained in front of you, and the family came one by one and kissed you, and the guards studied the sky. The whole neighbourhood saw. An old woman threw a rosary at your feet. Nobody will ever forget it, least of all you.`; } return `The deputy warden took the money, and the request went up the line and came back down it, denied, Saturday afternoon, after the funeral. The money never came back down the line. Money doesn't. It goes where the view is better.`; }
      if (k === 'flowers') { pay(p, price(w, 100)); for (const m of fam) bond(w, m, p, 'remembered', 3); return `The flowers stood at the front of the church, the biggest wreath in the place, with a card the florist copied out in his best hand. Everybody read it. People counted the lilies. Your ${p.sex === 'm' ? 'wife' : 'husband'} kept the card.`; }
      return `The chaplain stayed until lights out and did not try to say anything. At the end he said a prayer in Latin, low, and you said it with him, every word, and you had not known you remembered it. Your mother taught you that, on a kitchen floor, with a wooden spoon in her hand.`;
    },
  },

  // ------------------------------------------------------------- a guard who can be talked to
  {
    key: 'guard_deal', men: ['who'], where: 'inside', stamp: 'THE YARD', art: 'bars', every: 24, weight: 1.6,
    cast: (c, p) => { const q = somebody(c, { sex: 'm', roles: ['guard'], age: [21, 68] }) ?? somebody(c, { sex: 'm', roles: ['patrolman'], age: [24, 60] }); if (!q) return undefined; if (q.role !== 'guard') q.role = 'guard'; return { cost: asked(c.w, p, 300), who: q.id, name: q.last }; },
    title: (c, x) => `Officer ${String(x.name)}`,
    text: (c, x) => `Officer ${String(x.name)} has three children, a mortgage, and a wife who wants a car. He has let it be known, the way they do, by standing next to you in the yard and talking to nobody about his mortgage, that a man with friends outside could have things. Letters nobody reads. A radio. Steaks. The newspaper the day it comes out, not the week after. For ${money(Number(x.cost))} a month. He picks lint off his sleeve while he says it, so it is not really a conversation.`,
    options: (c, x) => [
      off('yes', inLife(me(c)) ? '"Have my people take care of the officer\'s mortgage. Tell him it\'s a gift."' : '"Have my family take care of the officer\'s mortgage. Tell him it\'s a gift."', `${money(Number(x.cost))}. A guard of your own. Letters out that nobody reads.`, short(me(c), Number(x.cost))),
      opt('no', '(Look at the sky until he goes away.)', 'You do your time the way it comes, with no steaks.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c);
      if (k === 'no') return `Officer ${String(x.name)} found somebody else with friends outside. That man has a radio now, and steaks on Sundays, and a belly like a drum. He also has twice the trouble. He sings in the shower. They can hear it on three tiers.`;
      pay(p, Number(x.cost)); const g = per(c, x.who); if (g && isAlive(g)) owes(c.w, g, p, 'offered_bribe', 8);
      if (rng.chance(0.8)) { standing(p, 2); addHeat(p, -2); return `Things began to arrive. A radio. A carton of good cigarettes. The racing pages the same day, so you can lose the same day. Better than all of it, letters going out that nobody reads. You run more of your business from that cell than some men run from an office, and the cell has a better view of the wall.`; }
      addHeat(p, 6);
      return `Officer ${String(x.name)} took the first payment and was moved the next week to the front gate, for something else entirely. Your name was in the file that they kept on him. In the margin, somebody drew a little pig.`;
    },
  },

  // ------------------------------------------------------------- the riot
  {
    key: 'riot', where: 'inside', stamp: 'THE YARD', art: 'fire', every: 120, weight: (c) => (yearOf(c.w.day) >= 1968 && yearOf(c.w.day) < 1985 ? 2 : 0.3),
    cast: () => ({}),
    title: () => 'The yard is burning',
    text: () => 'It started in the mess hall over the food, the way it always does. Somebody lifted a lid and looked at the stew, and then it was about everything. By noon the inmates had D block and eleven guards, the state troopers were on the walls with rifles, and mattresses were burning in the yard. The leaders of the uprising want the men with names to stand with them. The warden wants the same men to keep the old cons out of it. Both of them have asked very nicely. Both of them are sweating.',
    options: () => [
      opt('stand', '(Stand with the men in the yard.)', 'The young ones will remember who stood with them. So will the state.'),
      opt('guards', '(Get the guards you know out of D block. Quietly.)', 'Lives saved, and favours owed by the state, and a name with the inmates you may not want.'),
      opt('cell', '(Stay in your cell. Door shut. Pillow over your head.)', 'It will end. It always ends. The question is how.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c);
      if (k === 'stand') { standing(p, 3); rep(p, 'honour', 3); addHeat(p, 6); if (rng.chance(0.3)) { p.health = Math.max(5, p.health - 25); return 'On the fourth morning the troopers came over the walls with the gas. You were in the yard. You took a club across the back and a rifle butt across the face, and spent a month in the infirmary with a nurse who hummed hymns. A hundred men in that prison will say your name with respect for the rest of their lives.'; } return 'On the fourth morning the troopers came over the walls with the gas. You were in the yard, on your knees, hands on your head, when they got to you, and they stepped around you like a puddle. A hundred men saw you stand. They will tell it outside, and by the time it gets outside you will have stood on a table.'; }
      if (k === 'guards') { if (p.inside?.until) p.inside.until = Math.max(c.w.day + 14, p.inside.until - 365); rep(p, 'honour', -2); return 'You walked three guards out through the kitchen on the second night, in inmates\' shirts, with flour on their faces. The warden thanked you personally and your release date moved up a year. Some of the men in the yard know who walked the guards out. In a place like this, they will remember it, and not kindly.'; }
      return 'You stayed in your cell. On the fourth morning came the gas, and the shooting, and the quiet, and then the counting. You were counted. A good many men were not, and you will not ask which.';
    },
  },
]);

void esteem; void wound; void he;
