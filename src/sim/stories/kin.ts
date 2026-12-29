// The wider house: the old people, the brothers, the cousins off the boat, the feast table and the photograph.
import { die } from '../life';
import { enlist } from '../family';
import { startAffair } from '../acts';
import { addHeat } from '../law';
import { He, he, him, His, his, nm, numberWord } from '../text';
import type { Person } from '../types';
import { feel, hatred, isJailed, P, remember, type Ctx } from '../world';
import { reconcile } from '../acts';
import {
  ageOf, alive, asked, askedOf, bond, bossOf, crew, esteem, has, health, inLife, isAlive, kids, mark, marked, me, money, newKin, note, off, opt, outfitOf, owes,
  parish, pay, per, pickFrom, price, rep, sib, short, slight, spouseOf, standing, stories, variant, vary, wound, year, yearsAgo, type Story,
} from './kit';
import { drink, feast, fromLine, game, gran, oldPlace, studio, sunday } from './flavor';

/** How somebody gets home from New Harrow: down the line if home is down the line, by boat in the old days, and by air since. */
const passage = (w: Ctx['w'], h: Person['heritage']) => (h === 'black' || h === 'anglo'
  ? { ask: 'been to the station and priced the ticket to the dollar', went: 'took the train down', back: 'a ham wrapped in a shirt' }
  : year(w) < 1958 ? { ask: 'been down to the shipping office and priced the passage to the dollar', went: 'sailed', back: 'a goat cheese nobody could get through customs' }
    : { ask: 'been to the travel agent on the avenue and priced the ticket to the dollar', went: 'flew out', back: 'a goat cheese nobody could get through customs' });
/** Has he a place of his own, or an outfit's, where a relative could be given a chair? */
const hasPlace = (w: Ctx['w'], p: Person) => (p.outfitId !== null && p.rank !== 'associate' && p.rank !== 'none') || w.venues.some((v) => v.manager === p.id || v.partner === p.id);

const living = (w: Ctx['w'], id: number | undefined) => { const q = P(w, id); return isAlive(q) ? q : undefined; };

export const KIN: Story[] = stories([
  // ------------------------------------------------------------- the old man, the old woman
  {
    key: 'old_parent', men: ['brother'], where: 'family', stamp: 'THE OLD PEOPLE', art: 'door', every: 30, weight: 2,
    cast: (c, p) => {
      const { w, rng } = c;
      const olds = [living(w, p.father), living(w, p.mother)].filter((q): q is Person => !!q && ageOf(w, q) >= 70 && !isJailed(w, q));
      const o = pickFrom(c, olds);
      if (!o) return;
      const feud = sib(w, p).find((s) => hatred(w, p.id, s.id) > 20 || hatred(w, s.id, p.id) > 20);
      const kinds = ['home', 'live', 'money'].concat(feud ? ['peace', 'peace'] : []);
      return { old: o.id, kind: rng.pick(kinds), brother: feud?.id ?? '', n: rng.int(0, 3), cost: price(w, 600), part: askedOf(w, p, 300) };
    },
    title: (c, x) => `${per(c, x.old)!.first} has something to ask`,
    text: (c, x) => {
      const { w } = c;
      const p = me(c), o = per(c, x.old)!, b = per(c, x.brother);
      const lead = `${o.first} is ${Math.floor(ageOf(w, o))} now, and has started announcing things at dinner like a judge reading a sentence.`;
      switch (String(x.kind)) {
        case 'home': return `${lead} ${He(o)} wants to go home: ${fromLine(o.heritage, Number(x.n))}, to the place ${he(o)} left at nineteen, to see it once more and to be buried there when the time comes. ${He(o)} has ${passage(w, o.heritage).ask}. ${He(o)} cannot pay it.`;
        case 'live': return `${lead} The stairs at the old apartment are too much now. ${He(o)} fell on the landing in March and lay there an hour before the neighbour found ${him(o)}. ${He(o)} would never ask to come and live with you. ${He(o)} has asked everybody else to ask you.`;
        case 'money': return `${lead} ${He(o)} has found out, from a cousin with a big mouth, what you do, or enough of it to lose ${his(o)} appetite. ${He(o)} put an envelope of your money back on the table, the money you send every month, and said ${he(o)} will not eat bread that was bought that way.`;
        default: return `${lead} ${He(o)} wants one thing before ${he(o)} dies. ${He(o)} wants you and ${b ? b.first : 'your brother'} at the same table, at ${feast(p.heritage)}, speaking to each other like brothers. ${He(o)} said it in front of the whole family, so that you cannot pretend not to have heard.`;
      }
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost), o = per(c, x.old)!;
      switch (String(x.kind)) {
        case 'home': return [off('send', '"Go. First class, and a little for the village."', `${money(cost)}. ${He(o)} may not come back. That may be the point.`, short(p, cost)), opt('share', '"Everybody puts in. We start a jar."', `About ${money(Number(x.part ?? cost / 2))} from you by the time it is full. It will take until spring, and ${he(o)} will count it.`), opt('stay', '"Your grandchildren are here. Your place is here."', `${He(o)} will stay. ${He(o)} will look at the harbour a lot.`)];
        case 'live': return [opt('take', '"The back bedroom is yours."', 'A house with three generations in it. Your spouse may have views.'), off('nurse', '"We will pay a woman to come in every day."', `${money(cost / 2)} a year, roughly. Kind, and at a distance.`, short(p, cost / 2)), opt('no', '"Your daughter has more room than we do."', 'Sensible. Not forgotten.')];
        case 'money': return [opt('respect', '"Then I won\'t send money. I\'ll send groceries. Nobody argues with a ham."', 'Pride for pride. Respect, both ways.'), opt('insist', '"Take it. It\'s what pays for the roof over your head."', 'True. Unkind.'), opt('confess', '"Sit down. Let me tell you why."', 'The old people have seen worse in the old country. Some of them.')];
        default: return [opt('peace', `"For you, I\'ll sit down with him. Not for him. For you."`, 'A reconciliation, at the old one\'s table. It may hold.'), opt('pretend', '"I\'ll be polite. Don\'t ask me to pass him the salt."', 'One evening of manners. Nothing changes.'), opt('refuse', '"Not even for you."', 'The old one will not ask again.')];
      }
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), o = per(c, x.old);
      if (!o || !isAlive(o)) return;
      const cost = Number(x.cost), kind = String(x.kind);
      if (kind === 'home') {
        if (k === 'send' || k === 'share') {
          const way = passage(w, o.heritage), jar = k === 'share' ? `The jar sat on the dresser all winter, with a list beside it in ${his(o)} own hand of who had put in and who had only said they would. ` : '';
          if (k === 'send') { pay(p, cost); bond(w, o, p, 'paid_my_way', 20); rep(p, 'generosity', 2); } else { pay(p, Number(x.part ?? cost / 2)); bond(w, o, p, 'paid_my_way', 13); }
          if (rng.chance(0.5)) { die(c, o, 'old age, in the old country'); return `${jar}${o.first} ${way.went} in April with a trunk of presents for people who were mostly dead. A letter came in the autumn, in a cousin's handwriting: ${he(o)} had died in ${his(o)} own bed in ${oldPlace(o.heritage, Number(x.n))}, with the window open, and the whole village had walked behind the coffin.`; }
          return `${jar}${o.first} ${way.went} in April and came back in October, thinner and quieter, with ${way.back}. The village was smaller than ${he(o)} remembered, ${he(o)} said, and nobody knew ${him(o)}. ${He(o)} has stopped talking about going home. ${He(o)} talks about you, instead, to anybody on the stoop who will listen.`;
        }
        slight(w, o, p, 'forbade', 8);
        return `${o.first} stayed. On fine evenings ${he(o)} walks down to the water and looks out past the island, at nothing you can see.`;
      }
      if (kind === 'live') {
        if (k === 'take') { bond(w, o, p, 'took_me_in', 18); const sp = spouseOf(w, p); if (sp && sp.id !== o.id && !has(sp, 'patient')) slight(w, sp, p, 'not_there', 6); for (const kd of kids(w, p).filter((q) => ageOf(w, q) < 16)) bond(w, kd, o, 'grew_up_with_me', 8); return `${o.first} came with two suitcases and a sewing machine and a picture of a saint. Within a month the children were speaking the old language at the table, the kitchen was run on different lines, and nobody was allowed to touch the thermostat. ${spouseOf(w, p) ? `${spouseOf(w, p)!.first} has opinions about this ${he(spouseOf(w, p)!)} keeps to the bedroom.` : ''}`; }
        if (k === 'nurse') { pay(p, cost / 2); bond(w, o, p, 'generous', 8); return `A widow from the parish comes every morning now and stays until the supper dishes are done. ${o.first} complains about her cooking to everybody and cleans every plate.`; }
        wound(w, o, p, 'turned_away', 14);
        return `${o.first} went to ${sib(w, p).some((s) => s.sex === 'f') ? 'your sister\'s' : 'the Little Sisters by the river, who take in old people and ask no questions'}. ${He(o)} tells the story of the landing, and the hour, and whose house ${he(o)} could not come to, at every family occasion. ${He(o)} tells it well.`;
      }
      if (kind === 'money') {
        if (k === 'respect') { esteem(w, o, p, 'humble', 10); return `Every Friday a boy from the grocery delivers a box to ${o.first}'s door, paid for in advance, by whom nobody says. ${He(o)} sends the boy back with a tip and a message for you that is always the same: ${he(o)} is praying for you.`; }
        if (k === 'insist') { wound(w, o, p, 'shamed', 10); return `${o.first} took the envelope, because ${he(o)} had to. ${He(o)} has not looked you in the eye since. At Mass ${he(o)} sits at the other end of the pew.`; }
        if (rng.chance(0.6)) { bond(w, o, p, 'told_truth', 14); return `You told ${him(o)} the shape of it and none of the names. ${o.first} listened, and at the end ${he(o)} said that in the old country there were men like you too, and that ${his(o)} own father had gone to one of them once, when there was nothing else to be done. ${He(o)} took the envelope.`; }
        addHeat(p, 2); wound(w, o, p, 'shamed', 6);
        return `You told ${him(o)}, and ${he(o)} told the priest, in confession, which should have been the end of it. ${o.first} is very old. ${He(o)} also told ${his(o)} sister, who is not.`;
      }
      const b = per(c, x.brother);
      if (k === 'peace' && b && isAlive(b)) { reconcile(c, p, b, `at ${o.first}'s table`); bond(w, o, p, 'kept_word', 16); note(c, p, `${nm(p)} and ${nm(b)} made peace at ${o.first}'s table.`, [b.id, o.id], 1, true); return `You sat across from ${b.first} at ${feast(p.heritage)}. Neither of you said anything worth repeating. Then ${o.first} made you shake hands over the ${drink(p.heritage)}, hard, with both of ${his(o)} own hands on top, and ${b.first} held on a moment longer than he had to, and it was done.`; }
      if (k === 'pretend') { bond(w, o, p, 'kept_word', 4); return `You were polite. So was ${b?.first ?? 'he'}. You passed each other the bread like two men defusing it. ${o.first} watched the two of you all evening and said nothing, and when you left ${he(o)} kissed you and said, "That is not what I asked for."`; }
      wound(w, o, p, 'broke_word', 12);
      return `${o.first} did not ask again. ${He(o)} sat at the head of the table at ${feast(p.heritage)} with one of ${his(o)} sons on each side of the room, and ate very little.`;
    },
  },

  // ------------------------------------------------------------- the day of the dead
  {
    key: 'anniversary', where: 'family', stamp: 'THE DEAD', art: 'church', every: 48, weight: 1.5,
    cast: (c, p) => {
      const { w, rng } = c;
      const dead: Person[] = [];
      for (const id of [p.father, p.mother, ...p.children, ...(sib(w, p).map((s) => s.id)), p.spouse]) {
        const q = P(w, id);
        if (q && q.died !== undefined && w.day - q.died > 365 && w.day - q.died < 30 * 365 && q.cause !== 'witsec') dead.push(q);
      }
      const d = pickFrom(c, dead.filter((q) => !marked(w, `anniv:${q.id}`, 8 * 365)));
      if (!d) return;
      mark(w, `anniv:${d.id}`);
      const killer = living(w, d.killer);
      return { dead: d.id, killer: killer?.id ?? '', v: rng.int(0, 1) };
    },
    title: (c, x) => { const n = yearsAgo(c.w, c.w.people[Number(x.dead)].died!); return `${c.w.people[Number(x.dead)].first}, ${n === 1 ? 'a year' : `${numberWord(n)} years`} on`; },
    text: (c, x) => {
      const { w } = c;
      const p = me(c), d = w.people[Number(x.dead)], k = per(c, x.killer);
      const yrs = yearsAgo(w, d.died!);
      const lead = `It is ${yrs} ${yrs === 1 ? 'year' : 'years'} since ${d.first} died. The family went up to the cemetery on Sunday with flowers and a folding chair for ${gran(p.heritage)}, and stood around the stone in their good coats.`;
      if (k) return `${lead} On the way back to the car, ${spouseOf(w, p)?.first ?? 'your sister'} asked, in a quiet voice so the children would not hear, whether ${k.first} ${k.last} still walks around ${w.hoods[k.hood]?.name ?? 'the city'} in the daylight. Everyone in the car heard.`;
      return `${lead} Somebody had already been there. There were fresh flowers on the stone, expensive ones, with no card. Nobody in the family will say who.`;
    },
    options: (c, x) => {
      const k = per(c, x.killer);
      if (k && isAlive(k)) return [opt('vow', `"${k.first} ${k.last} will not see the next one."`, 'Said over a grave, in front of the whole family. You can\'t take it back.'), opt('rest', '"It\'s finished. Let the dead rest."', 'The family may let it rest. The family may not.'), opt('quiet', '(Say nothing. Light a candle.)', 'Nothing changes.')];
      return [opt('find', '"Find out who left the flowers."', 'A small mystery. Maybe not small.'), opt('quiet', '(Say nothing. Light a candle.)', 'Some things are better not known.')];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), d = w.people[Number(x.dead)], kl = per(c, x.killer);
      if (k === 'vow' && kl && isAlive(kl)) {
        p.ambition = { kind: 'avenge', target: kl.id, since: w.day };
        for (const m of alive(w, [p.spouse ?? -1, ...p.children, ...sib(w, p).map((s) => s.id)])) remember(w, m.id, kl.id, { kind: 'wound', act: 'killed_kin', victim: d.id, w: 10 });
        rep(p, 'menace', 2);
        note(c, p, `At ${d.first}'s grave, ${nm(p)} swore that ${nm(kl)} would not live another year.`, [kl.id], 2, false);
        return `You said it over the stone, flat, with your hat in your hand. Nobody said anything after. ${gran(p.heritage)} crossed herself. Your eldest looked at you the whole way home like you had grown six inches.`;
      }
      if (k === 'rest' && kl) { rep(p, 'honour', 2); return `You said it at the car, and then again at dinner, so that it would be heard. The younger ones looked relieved. ${gran(p.heritage)} said nothing and lit another candle.`; }
      if (k === 'find') {
        const cands = crew(w, p, (q) => feel(w, q.id, p.id).affection > 10).concat(sib(w, p));
        const who = pickFrom(c, cands);
        if (who && rng.chance(0.7)) { esteem(w, p, who, 'remembered', 10); return `It took a week. The florist on ${['the avenue', 'Mulberry', 'the Concourse'][p.hood % 3]} described a man in a grey hat who came every year on the same day and paid cash: ${nm(who)}. ${He(who)} has never once mentioned ${d.first} to you. You have not mentioned the flowers to ${him(who)}.`; }
        return `The florist remembered a woman in a veil who paid cash and did not leave a name. Nobody in the family knows any woman in a veil. ${d.first} took more with ${him(d)} than any of you knew.`;
      }
      return `You lit a candle at ${parish(w, p)} on the way home, and put two quarters in the box, and then a third for luck. Nobody knows if it counts.`;
    },
  },

  // ------------------------------------------------------------- the brother in debt
  {
    key: 'brother_debt', men: ['rival'], where: 'family', stamp: 'A DEBT', art: 'cards', every: 36, weight: 2,
    cast: (c, p) => {
      const { w, rng } = c;
      const b = pickFrom(c, sib(w, p).filter((s) => s.sex === 'm' && !isJailed(w, s) && ageOf(w, s) >= 18 && ageOf(w, s) <= 65));
      if (!b) return;
      const lenders: Person[] = [];
      for (const id of w.idx?.alive ?? []) { const q = w.people[id]; if (q.outfitId !== null && q.outfitId !== p.outfitId && ['soldier', 'capo'].includes(q.rank) && q.hood === b.hood && !isJailed(w, q)) lenders.push(q); if (lenders.length > 12) break; }
      const l = pickFrom(c, lenders);
      return { brother: b.id, rival: l?.id ?? '', cost: asked(w, p, rng.int(8, 20) * 100), v: variant(c, 2) };
    },
    title: (c, x) => `${per(c, x.brother)!.first} owes money`,
    text: (c, x) => {
      const { w } = c;
      const b = per(c, x.brother)!, l = per(c, x.rival), o = l ? outfitOf(w, l) : undefined;
      const lender = l ? `${l.first} ${l.last}${o ? `, who is with ${o.name}` : ''}` : 'a shylock on the avenue';
      return vary(x, [
        `${b.first} came by the house on a weeknight, which ${he(b)} never does, and sat in the kitchen turning ${his(b)} hat round and round. ${He(b)} owes ${money(Number(x.cost))} to ${lender}. It was cards, and then it was the vig on the cards, and then it was the vig on the vig. They came to ${his(b)} work on Friday. ${He(b)} did not come to ask you for anything, ${he(b)} says. ${He(b)} came to tell you, in case.`,
        `${b.first}'s wife telephoned you at the club, which nobody does, and said "Christ, finally" when you picked up. ${He(b)} has not been home for two nights. ${He(b)} owes ${money(Number(x.cost))} to ${lender}, and ${his(b)} wife found the marker in ${his(b)} good jacket, and now ${he(b)} is hiding somewhere, and she would like you to find ${him(b)} before they do.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost), l = per(c, x.rival);
      const b = per(c, x.brother)!, half = Math.round(cost / 20) * 10;
      const os = [p.wealth >= cost ? off('pay', '"I\'ll pay it. Tonight. And then you and me are going to have a talk about cards."', `${money(cost)}. ${b.first} will owe you instead.`, undefined)
        : off('half', '"I have half. They will take half, and they will wait for the rest."', `${money(half)}. Shylocks do wait. They charge for it.`, short(p, half))];
      if (l && isAlive(l) && inLife(p)) os.push(opt('lean', `"I will talk to ${l.first} ${l.last}."`, `A visit from you to a man from another outfit, about family. He may see it as a courtesy, or as an insult.`));
      os.push(opt('walk', '"I will walk you to work until it is settled."', 'It costs a month of early mornings. They do not like doing it in front of family.'));
      os.push(opt('learn', '"Let him sweat. He\'s a grown man."', 'Hard. Possibly right. Shylocks are not known for patience.'));
      return os;
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), b = per(c, x.brother), l = per(c, x.rival);
      if (!b || !isAlive(b)) return;
      const cost = Number(x.cost);
      if (k === 'pay') { pay(p, cost); owes(w, b, p, 'paid_debts', 18); return `You paid it in cash, in a diner, to a man who counted it twice and then shook your hand like you had done something admirable. ${b.first} cried, which ${he(b)} has not done since your father's funeral, and swore off cards. ${His(b)} wife sent a cake.`; }
      if (k === 'half') {
        pay(p, Math.round(cost / 20) * 10); owes(w, b, p, 'paid_debts', 13);
        return `They took the half, on a Friday, in a diner, and gave you a receipt, which you had not known they did. ${b.first} found the rest a little at a time, and the vig on it, and by the winter it was finished. ${He(b)} has not held a card since. ${He(b)} watches other people's hands at weddings.`;
      }
      if (k === 'walk') {
        if (rng.chance(0.68 + (p.skills.nerve - 8) * 0.02)) { owes(w, b, p, 'stood_up', 14); bond(w, b, p, 'was_there', 8); return `You walked ${him(b)} to the gate every morning for five weeks. For the first three there was a man in a parked car across from it with a newspaper, and by the end he was nodding to you. ${b.first} found the money a bit at a time. ${He(b)} tells people that ${he(b)} misses the walk.`; }
        health(b, -10); health(p, -10); owes(w, b, p, 'stood_up', 18);
        return `They came on the second Tuesday, three of them, before it was light. You got one of them down, and then you were down. ${b.first} was sick in the gutter, and then ${he(b)} got you up. They said afterwards that it was square, because of the trouble. You had a tooth out. ${He(b)} paid for the dentist.`;
      }
      if (k === 'lean' && l && isAlive(l)) {
        if (rng.chance(0.5 + (p.standing - l.standing) / 100)) { owes(w, b, p, 'stood_up', 14); rep(p, 'menace', 1); remember(w, l.id, p.id, { kind: 'esteem', act: 'did_business', w: 4 }); return `You met ${l.first} at a social club in neutral territory and talked about everything except money for an hour. At the end of the hour he tore up the marker in front of you and said he hadn't known whose brother it was. He knew. It's what men say.`; }
        remember(w, l.id, p.id, { kind: 'humiliation', act: 'went_over_head', w: 10 }); pay(p, cost / 2);
        return `${l.first} heard you out and then said that a debt is a debt, and that he would take half now as a courtesy, from you, and that in future your brother should be more careful where he sits down. You paid it. He will tell people you came to him.`;
      }
      if (rng.chance(0.45)) { health(b, -25); wound(w, b, p, 'not_there', 18); return `They found ${b.first} on a Friday, outside ${his(b)} work. ${He(b)} will walk again, the doctor says, with a cane. ${He(b)} hasn't said a word to you about it. ${He(b)} keeps the cane by the front door, where you can see it.`; }
      slight(w, b, p, 'turned_away', 10);
      return `${b.first} found the money somewhere: ${his(b)} wife's mother, a second job, a cousin in Jersey who sells ice and talks about opera. It took a year. ${He(b)} paid it off. ${He(b)} has not been to the house since.`;
    },
  },

  // ------------------------------------------------------------- the cousin off the boat
  {
    key: 'cousin', where: 'family', stamp: 'OFF THE BOAT', art: 'piers', every: 72, weight: (c) => (year(c.w) < 1965 ? 1.6 : 0.7),
    cast: (c, p) => {
      const { w, rng } = c;
      if (ageOf(w, p) < 25) return;
      return { n: rng.int(0, 3), sex: rng.chance(0.75) ? 'm' : 'f', age: rng.int(17, 24), v: variant(c, 2) };
    },
    title: () => 'A cousin from the old country',
    text: (c, x) => {
      const p = me(c);
      const from = p.heritage === 'black' ? `${String(x.sex) === 'm' ? 'A boy' : 'A girl'} from ${oldPlace(p.heritage, Number(x.n))}, a cousin's child, got off the train at the terminal yesterday with a cardboard suitcase and your address on a piece of paper.` : `${String(x.sex) === 'm' ? 'A boy' : 'A girl'} from ${oldPlace(p.heritage, Number(x.n))}, your mother's cousin's grandchild, came through the immigration hall yesterday with a cardboard suitcase and your address on a piece of paper.`;
      return vary(x, [
        `${from} ${String(x.sex) === 'm' ? 'He' : 'She'} is ${x.age}, speaks a little English, and has a letter from ${gran(p.heritage) === 'Grandmother' ? 'an old aunt' : 'the family'} that says, in so many words: this one is yours now.`,
        `${from} The letter that came with ${String(x.sex) === 'm' ? 'him' : 'her'} is three pages long and mostly blessings. The last line says ${String(x.sex) === 'm' ? 'he' : 'she'} is a hard worker and has nowhere else to go.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), m = String(x.sex) === 'm';
      const os = [opt('honest', `"I will find ${m ? 'him' : 'her'} honest work, and a room."`, 'A job in a shop or a factory. A good start.')];
      if (inLife(p) && m) os.unshift(opt('life', '"He can work for us."', 'Into the life, as an associate. Blood is the best vouching there is.'));
      os.push(opt('house', `"${m ? 'He' : 'She'} lives with us until ${m ? 'he' : 'she'} is on ${m ? 'his' : 'her'} feet."`, 'Another plate at the table. Family is family.'));
      os.push(opt('send', '"There are cousins in Chicago with more room."', 'A ticket west. The letter will be talked about.'));
      return os;
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), m = String(x.sex) === 'm';
      if (k === 'send') { rep(p, 'generosity', -1); return `You bought the ticket and put twenty dollars in ${m ? 'his' : 'her'} hand at the station. The letter you wrote back to the old country was very short. The one that came back, months later, was shorter.`; }
      const q = newKin(c, p, m ? 'm' : 'f', Number(x.age), k === 'honest' ? (m ? 'dockworker' : 'seamstress') : 'clerk');
      q.traits = q.traits.filter((t) => t !== 'collegeman'); if (!q.traits.includes('offtheboat')) q.traits.push('offtheboat');
      owes(w, q, p, 'sent_for', 18); bond(w, q, p, 'took_me_in', 12);
      note(c, p, `${nm(q)} came over from ${oldPlace(p.heritage, Number(x.n))} and went to ${nm(p)}'s house.`, [q.id], 1, false);
      if (k === 'life') { const o = outfitOf(w, p); if (o) enlist(c, o, q, p); return `${q.first} started at the club the next week, sweeping up and running errands and watching everything. He learns fast. He calls you by a word from the old village that means something between uncle and lord, and he means it.`; }
      if (k === 'house') { bond(w, q, p, 'took_me_in', 10); return `${q.first} sleeps on the folding bed in the front room and is up before anybody to light the stove. The children adore ${m ? 'him' : 'her'}. ${spouseOf(w, p)?.first ?? 'Everybody'} says it is like having another child, and does not say it as a complaint.`; }
      return `You found ${q.first} a place ${m ? 'on the piers, with a foreman who owes you' : 'at a dress factory on the Flats, with a forelady who owes you'}, and a room with a widow two streets over. ${m ? 'He' : 'She'} comes to Sunday dinner and eats ${sunday(p.heritage)} as if ${m ? 'he' : 'she'} had been starving for a year, which ${m ? 'he' : 'she'} had.`;
    },
  },

  // ------------------------------------------------------------- the photograph
  {
    key: 'photograph', where: 'family', stamp: 'THE HOUSE', art: 'door', every: 120, weight: 0.8,
    cast: (c, p) => { const n = alive(c.w, [p.spouse ?? -1, ...p.children]).length; if (n < 3) return; return { cost: price(c.w, 120) }; },
    title: () => 'The family photograph',
    text: (c) => {
      const { w } = c;
      const p = me(c);
      return `${gran(p.heritage)} wants a photograph of the whole family at ${studio(w, p)}, before anybody else dies or gets married or goes to prison. The photographer has a painted background of a garden that does not exist anywhere in ${w.hoods[p.hood]?.borough ?? 'the city'}. The question is who stands in it.`;
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      const s = sib(c.w, p).find((b) => hatred(c.w, p.id, b.id) > 15);
      const os = [off('all', '"Everybody. Brothers, sisters, cousins. All of us."', `${money(cost)}. Forty people on four rows of benches.`, short(p, cost))];
      if (s) os.push(off('not', `"Everybody except ${s.first}."`, `${money(cost)}. The picture will last longer than the quarrel. So will the gap in it.`, short(p, cost)));
      os.push(off('house', '"Just this house."', `${money(cost / 3)}. A small picture for the mantel.`, short(p, cost / 3)));
      os.push(opt('box', '"Borrow a box camera and take it on the roof."', 'Free. Everybody squinting into the sun.'));
      return os;
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), cost = Number(x.cost);
      const fam = alive(w, [p.spouse ?? -1, ...p.children, ...(k !== 'house' ? sib(w, p).map((s) => s.id) : [])]);
      const s = sib(w, p).find((b) => hatred(w, p.id, b.id) > 15);
      pay(p, k === 'house' ? cost / 3 : k === 'box' ? 0 : cost);
      for (const m of fam) if (!(k === 'not' && s && m.id === s.id)) bond(w, m, p, 'was_there', 3);
      const yr = year(w);
      if (k === 'box') { note(c, p, `A photograph of the ${w.houses[p.houseId]?.name ?? p.last}s on the roof, ${yr}, everybody squinting.`, fam.map((m) => m.id), 1, false); return `The picture came out crooked, with the water tank in one corner and half of somebody's thumb in the other, and everybody squinting into the sun. It is the one people take down from the wall to show visitors.`; }
      if (k === 'not' && s) { wound(w, s, p, 'shamed', 14); note(c, p, `The ${w.houses[p.houseId]?.name ?? p.last} family photograph of ${yr}. ${s.first} is not in it.`, [s.id], 1, true); return `In the photograph everybody is looking at the camera except your mother, who is looking at the place on the end of the second row where ${s.first} should be. Copies went to every branch of the family. ${s.first} did not get one.`; }
      note(c, p, `The ${w.houses[p.houseId]?.name ?? p.last} family photograph of ${yr}: ${fam.length + 1} of them, in front of a painted garden.`, fam.map((m) => m.id), 1, true);
      return k === 'house' ? `The picture is on the mantel now: you, ${spouseOf(w, p)?.first ?? 'the children'}, everybody in their best, nobody smiling, because nobody told them they could. In thirty years it will be the only picture anyone has of some of you.` : `It took the photographer an hour to arrange you all, and the baby cried in every plate but one. That is the one on every mantel in the family now: four rows of people in their best clothes, in front of a garden that does not exist, looking like they will all live forever.`;
    },
  },

  // ------------------------------------------------------------- the feast table
  {
    key: 'feast_table', men: ['a'], where: 'family', stamp: 'THE TABLE AT HOME', art: 'table', every: 24, weight: 2,
    cast: (c, p) => {
      const { w, rng } = c;
      const lonely = pickFrom(c, crew(w, p, (q) => q.spouse === undefined && ageOf(w, q) < 30 && !q.children.length));
      const enemy = pickFrom(c, sib(w, p).filter((s) => hatred(w, p.id, s.id) > 10));
      const kinds = [lonely ? 'lonely' : '', enemy ? 'enemy' : '', 'boss'].filter(Boolean);
      if (!inLife(p)) return { kind: enemy ? 'enemy' : 'plain', a: enemy?.id ?? '' };
      const kind = rng.pick(kinds);
      return { kind, a: kind === 'lonely' ? lonely!.id : kind === 'enemy' ? enemy!.id : '' };
    },
    title: (c) => `${feast(me(c).heritage).charAt(0).toUpperCase()}${feast(me(c).heritage).slice(1)}`,
    text: (c, x) => {
      const { w } = c;
      const p = me(c), a = per(c, x.a), b = bossOf(w, p);
      const lead = `${feast(p.heritage).charAt(0).toUpperCase()}${feast(p.heritage).slice(1)} is at your house this year, and ${spouseOf(w, p)?.first ?? 'your sister'} has been cooking since Tuesday. There is room for two more at the table, if the children sit on the piano bench.`;
      switch (String(x.kind)) {
        case 'lonely': return `${lead} ${a!.first} ${a!.last} from the crew has nobody: his people are all in the old country or in the ground. He will spend the night at the club with the radio, unless somebody asks him.`;
        case 'enemy': return `${lead} ${a!.first} has not been asked in ${Math.max(2, Math.floor(hatred(w, p.id, a!.id) / 8))} years, since the thing nobody talks about. ${gran(p.heritage)} has asked, very casually, whether ${he(a!)} will be coming.`;
        case 'boss': return `${lead} ${b ? `${b.first} ${b.last}'s wife has let it be known, through the wives, that they have no plans this year.` : 'The men at the club have been asking where they are invited.'}`;
        default: return `${lead} It is the one night of the year when the whole family is in one room, and everybody is on their best behaviour, which in your family is not saying much.`;
      }
    },
    options: (c, x) => {
      const { w } = c;
      const p = me(c), a = per(c, x.a), b = bossOf(w, p);
      switch (String(x.kind)) {
        case 'lonely': return [opt('ask', `"Tell ${a!.first} to come. ${He(a!)} is family tonight."`, 'A small thing. Men remember small things.'), opt('no', '"Family only."', 'The way it has always been.')];
        case 'enemy': return [opt('ask', `"Ask ${a!.first}. It's ${feastDay(p.heritage)}. Even we can stand each other for one night."`, 'Maybe the beginning of the end of it. Maybe a scene at the table.'), opt('no', '"Not in my house."', 'The quarrel goes on another year.')];
        case 'boss': return b ? [opt('ask', `"Invite ${b.first} and his wife."`, 'An honour to have him. A risk, if it goes wrong at the table.'), opt('no', '"The boss has his own family."', 'Safer. Smaller.')] : [opt('no', 'Go on')];
        default: return [opt('no', 'Go on')];
      }
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), a = per(c, x.a), b = bossOf(w, p);
      const kind = String(x.kind);
      if (k === 'no') return kind === 'plain' ? `The ${game(p.heritage)} went on until two in the morning. Nobody was killed. By the standards of the family, a great success.` : `It was a good night, the way they are: too much ${drink(p.heritage)}, ${game(p.heritage)} until two, an uncle asleep in the armchair. Nobody mentioned the empty chairs.`;
      if (kind === 'lonely' && a && isAlive(a)) { owes(w, a, p, 'took_me_in', 14); esteem(w, a, p, 'generous', 6); return `${a.first} came with a cake from the good bakery and his shoes shined like a boy at his First Communion. He did not say much. He helped with the dishes without being asked. At the door he shook your hand and could not get the words out, so he did not try.`; }
      if (kind === 'enemy' && a && isAlive(a)) {
        if (rng.chance(0.55 + feel(w, a.id, p.id).affection / 200)) { reconcile(c, p, a, `at ${feastDay(p.heritage)} dinner`); return `${a.first} came late and stood in the doorway with ${his(a)} hat on until ${gran(p.heritage)} got up and took it off ${his(a)} head. Nobody said anything about the thing. You poured ${him(a)} a ${drink(p.heritage)} and ${he(a)} drank it, and that was that.`; }
        wound(w, a, p, 'shamed', 8);
        return `${a.first} came, and drank too much, and said the thing nobody says, at the table, in front of the children. ${gran(p.heritage)} left the room. ${He(a)} left the house. Next year, nobody will suggest it.`;
      }
      if (kind === 'boss' && b && isAlive(b)) {
        if (rng.chance(0.65)) { standing(p, 3); bond(w, b, p, 'took_me_in', 8); return `${b.first} came with his wife and two bottles of wine older than your children. He held the baby, praised ${sunday(p.heritage)}, and told a story about his own father that made ${gran(p.heritage)} laugh until she cried. Every man at the club knew about it by Monday.`; }
        slight(w, b, p, 'shamed', 6);
        return `${b.first} came. Your brother-in-law, who had been drinking since noon, asked him at the table whether it was true what they said about the ${['docks', 'union', 'election'][p.id % 3]}. Nobody breathed. ${b.first} smiled and said he did not read the newspapers. He left early.`;
      }
      return undefined;
    },
  },

  // ------------------------------------------------------------- the grandchild
  {
    key: 'grandchild', where: 'family', stamp: 'THE FONT', art: 'font', every: 24, weight: 2,
    cast: (c, p) => {
      const { w } = c;
      if (ageOf(w, p) < 40) return;
      for (const k of kids(w, p)) for (const g of alive(w, k.children)) if (w.day - g.born < 120 && !marked(w, `gk:${g.id}`)) { mark(w, `gk:${g.id}`); return { kid: g.id, son: k.id, named: g.first === p.first ? 1 : 0, cost: price(w, 300) }; }
      return undefined;
    },
    title: (c, x) => `A grandchild: ${per(c, x.kid)!.first}`,
    text: (c, x) => {
      const p = me(c), g = per(c, x.kid)!, k = per(c, x.son)!;
      return Number(x.named) ? `${k.first}'s baby came at four in the morning, ${g.sex === 'm' ? 'a boy' : 'a girl'}, eight pounds. They have named ${g.sex === 'm' ? 'him' : 'her'} ${g.first}, after you. ${k.first} telephoned the club to tell you, and then could not think of anything else to say, and stayed on the line anyway.` : `${k.first}'s baby came at four in the morning, ${g.sex === 'm' ? 'a boy' : 'a girl'}, eight pounds. They have named ${g.sex === 'm' ? 'him' : 'her'} ${g.first}, which is not a name anyone in your family has ever had. ${gran(p.heritage) === 'Grandmother' ? 'Your mother' : gran(p.heritage)} has views about this.`;
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [off('gold', '"A gold chain for the baby, and an envelope for the parents."', `${money(cost)}. The old way.`, short(p, cost)), opt('hold', '"Give me the baby."', 'You hold your grandchild. That is all.'), ...(Number(x.named) ? [] : [opt('name', '"A fine name. And the second name?"', 'A family name in the middle. A small negotiation.')])];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), g = per(c, x.kid), son = per(c, x.son);
      if (!g || !son || !isAlive(g)) return;
      if (k === 'gold') { pay(p, Number(x.cost)); bond(w, son, p, 'gift', 8); return `The chain was too big for the baby's neck, the way gold for babies is supposed to be. ${son.first}'s wife put it in a box for later. The envelope was the right size.`; }
      if (k === 'name') { bond(w, son, p, 'blessed', 4); return `The baby's second name is yours now, written in the parish book in the priest's careful hand. Nobody will ever use it. It is there.`; }
      bond(w, son, p, 'was_there', 8);
      return `You held ${g.first} at the window of the hospital for twenty minutes and did not say anything to anybody. ${son.first} says you were humming. You deny it.`;
    },
  },

  // ------------------------------------------------------------- temptation
  {
    key: 'temptation', where: 'family', stamp: 'AT NIGHT', art: 'stage', every: 48, weight: (c, p) => (spouseOf(c.w, p) && !has(p, 'familyman') ? (has(p, 'philanderer') ? 3 : 1) : 0),
    cast: (c, p) => {
      const { w } = c;
      const q = pickFrom(c, (() => { const out: Person[] = []; for (const id of w.idx?.alive ?? []) { const z = w.people[id]; if (z.sex !== p.sex && z.spouse === undefined && z.hood === p.hood && ageOf(w, z) >= 22 && ageOf(w, z) <= 38 && !isJailed(w, z) && z.houseId !== p.houseId) out.push(z); if (out.length > 25) break; } return out; })());
      if (!q) return;
      return { woman: q.id, v: variant(c, 3) };
    },
    title: (c, x) => `${per(c, x.woman)!.first}`,
    text: (c, x) => {
      const p = me(c), q = per(c, x.woman)!;
      const they = p.sex === 'm' ? 'she' : 'he';
      return vary(x, [
        `${q.first} ${q.last} sings at a club on Gaslight Row on Fridays, and for three Fridays now ${they} has sung the last song of the night looking at your table. Tonight a waiter brought a note with an address on it, and the word "late".`,
        `${q.first} ${q.last} keeps the books at one of the places you collect from. ${p.sex === 'm' ? 'She' : 'He'} is quick and funny and laughs at the right things, and tonight, when the others had gone, ${they} put a hand on your sleeve and left it there.`,
        `${q.first} ${q.last} moved into the building across the street in the spring. You say good morning on the stoop. Last night ${p.sex === 'm' ? 'she' : 'he'} said good night instead, in a way that was not the same thing at all.`,
      ]);
    },
    options: () => [opt('go', '(Go.)', 'An affair is a secret. Secrets in this life are currency, and not only yours to spend.'), opt('no', '(Go home.)', 'Nothing happens. You will think about it.')],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), q = per(c, x.woman);
      if (!q || !isAlive(q)) return;
      if (k === 'no') { const sp = spouseOf(w, p); return `You went home. ${sp ? `${sp.first} was asleep, and you stood in the bedroom door for a while looking at ${him(sp)}, the way you have not in years.` : ''} You think about it. Less, every month.`; }
      startAffair(c, p, q);
      return `It was late. It was later still when you went home, by the back stairs, past the sleeping super. Now there is a second key on your ring and a story about the club that you will have to keep telling, consistently, for as long as this lasts.`;
    },
  },

  // ------------------------------------------------------------- the brother who talks
  {
    key: 'brother_talks', men: ['brother'], where: 'family', stamp: 'A WORRY', art: 'bar', every: 48, weight: 1.6,
    cast: (c, p) => {
      const { w } = c;
      if (!inLife(p)) return;
      const b = pickFrom(c, sib(w, p).filter((s) => s.outfitId === p.outfitId && s.rank !== 'none' && !isJailed(w, s) && (has(s, 'drinker') || has(s, 'gambler') || s.skills.discretion < 9)));
      if (!b) return;
      return { brother: b.id };
    },
    title: (c, x) => `${per(c, x.brother)!.first} talks when ${he(per(c, x.brother)!)} drinks`,
    text: (c, x) => {
      const b = per(c, x.brother)!;
      return `A bartender who owes you came round the back of the club to say it once and never again: ${b.first} has been drinking at his place on weeknights and talking. Nothing specific, yet. Names, places, who is angry at whom. There was a man at the end of the bar two nights running who was not drinking at all.`;
    },
    options: () => [
      opt('talk', '"I\'ll talk to him. Brother to brother."', 'He may listen. He may be insulted.'),
      opt('dry', '"Send him to the country to dry out. The farm upstate."', 'Two months away. He will know why, and so will everyone else.'),
      opt('cover', '"Say nothing. Keep him away from anything that matters."', 'Quiet. Every week he does not know something is a week the man at the bar does not learn it.'),
      opt('report', '"Tell the capo. It is not mine to hide."', 'The right thing, by the rules. Your brother will find out who told.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), b = per(c, x.brother);
      if (!b || !isAlive(b)) return;
      if (k === 'talk') { if (rng.chance(0.55 + feel(w, b.id, p.id).respect / 150)) { b.skills.discretion = Math.min(20, b.skills.discretion + 3); esteem(w, b, p, 'told_truth', 8); return `You took ${b.first} for a walk along the river and told him what the bartender said. He was angry, and then he was quiet, and then he said he had not known about the man at the end of the bar. He drinks at home now.`; } wound(w, b, p, 'shamed', 10); addHeat(b, 4); return `${b.first} told you to mind your own business, loudly, on the sidewalk, and went back to the bar that same night to prove he could. The man at the end of the bar was there.`; }
      if (k === 'dry') { b.prisonUntil = undefined; health(b, 6); b.skills.discretion = Math.min(20, b.skills.discretion + 2); slight(w, b, p, 'shamed', 8); standing(p, 1); return `${b.first} spent two months on a chicken farm upstate owned by a man who owes the family, milking goats and being furious. He came back ten pounds heavier and does not drink on weeknights. He has not forgiven you. He has not got into trouble, either.`; }
      if (k === 'cover') { bond(w, b, p, 'covered_for', 6); addHeat(b, 3); return `You made sure ${b.first} was not in the room for anything that mattered. He noticed, eventually, and thought it was because you did not respect him, and drank more. The man at the end of the bar stopped coming after a while. You do not know why. That is what worries you.`; }
      wound(w, b, p, 'sold_out', 22); standing(p, 2);
      const cap = P(w, b.capo);
      if (cap && isAlive(cap)) esteem(w, cap, p, 'warned_boss', 8);
      return `You told the capo, because it was the rule. ${b.first} was taken off everything and told why, and by whom. He came to your house afterwards and stood on the stoop and did not ring the bell, and then went away again.`;
    },
  },

  // ------------------------------------------------------------- the spouse's illness
  {
    key: 'spouse_ill', where: 'family', stamp: 'AT HOME', art: 'door', every: 120, weight: (c, p) => { const s = spouseOf(c.w, p); return s && ageOf(c.w, s) >= 38 ? 0.7 : 0; },
    cast: (c, p) => {
      const { w, rng } = c;
      const sp = spouseOf(w, p);
      if (!sp || marked(w, `sick:${sp.id}`, 15 * 365)) return;
      mark(w, `sick:${sp.id}`);
      const y = year(w);
      const ill = y < 1950 ? rng.pick(['consumption', 'a growth', 'the heart']) : rng.pick(['a growth', 'the heart', 'the lungs']);
      return { wife: sp.id, ill, cost: price(w, 2000) };
    },
    title: (c, x) => `${per(c, x.wife)!.first} is ill`,
    text: (c, x) => {
      const sp = per(c, x.wife)!, ill = String(x.ill);
      const what = ill === 'consumption' ? 'consumption, the word nobody in the neighbourhood says out loud' : ill === 'a growth' ? 'a growth. The doctor drew it for you on the back of a prescription pad, a circle, and then sat looking at the circle' : ill === 'the heart' ? 'the heart. Too much salt, too many stairs, too many nights waiting up' : 'the lungs';
      return `${sp.first} has been tired since the summer, and thin, and has been hiding both. On Monday ${he(sp)} fainted at the butcher's. The doctor says it is ${what}. There is a place in the mountains, a clinic with a famous man, where they have had results. There is also home.`;
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        off('clinic', '"The mountains. The famous man. Whatever it costs."', `${money(cost)}. Months away from home. The best chance there is.`, short(p, cost)),
        off('home', '"Home, with a nurse, and me."', `${money(cost / 5)}, and your time: you will not be much at the club.`, short(p, cost / 5)),
        opt('self', '"Home. I\'ll do it. Show me how the medicine goes."', 'It costs nothing but you. Do not expect to be at the club before the summer.'),
        opt('pray', `"${String(x.ill) === 'consumption' ? 'Fresh air, rest, and God.' : 'The doctor here, and God.'}"`, 'Free. Many people do it this way. Some of them recover.'),
      ];
    },
    auto: (c, x) => (me(c).wealth > Number(x.cost) * 2 ? 'clinic' : 'home'),
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), sp = per(c, x.wife);
      if (!sp || !isAlive(sp)) return;
      const cost = Number(x.cost);
      let risk = (year(w) < 1950 ? 0.35 : 0.22) * (k === 'clinic' ? 0.45 : k === 'home' ? 0.8 : k === 'self' ? 0.95 : 1.3);
      if (k === 'clinic') pay(p, cost);
      if (k === 'home') { pay(p, cost / 5); standing(p, -2); bond(w, sp, p, 'nursed', 20); risk *= 0.9; }
      if (k === 'self') { standing(p, -4); bond(w, sp, p, 'nursed', 22); }
      if (rng.chance(risk)) {
        die(c, sp, String(x.ill) === 'a growth' ? 'cancer' : String(x.ill) === 'the heart' ? 'heart failure' : String(x.ill));
        return k === 'clinic' ? `${sp.first} died in the mountains in February, in a white room with a view of the snow, with you on the train somewhere between. The famous man wrote you a very kind letter. You burned it.` : `${sp.first} died at home in the spring, in your bed, with the window open and the sounds of the street coming in, the way ${he(sp)} wanted. You were there. You held ${his(sp)} hand. ${He(sp)} said something at the end that you will not tell anybody.`;
      }
      health(sp, 30);
      if (!has(p, 'widower') && (k === 'home' || k === 'self')) esteem(w, sp, p, 'was_there', 10);
      if (k === 'self') return `You learned the spoons, and the hours, and how to change a sheet with somebody in it. Anybody who wanted you had to come up the stairs and want you quietly. ${sp.first} got up in June and put everything in the kitchen back where it had been.`;
      return k === 'clinic' ? `${sp.first} came home from the mountains in the summer, brown and strong and bossy, and complained about the soot for a week. The famous man sends a card every Christmas. You send him a case of ${drink(p.heritage)}.` : k === 'home' ? `You read to ${him(sp)} in the evenings, the newspaper, the racing pages, anything. ${He(sp)} got better slowly and then all at once, the way the doctor said ${he(sp)} would not. Now ${he(sp)} says you were a terrible nurse, and smiles when ${he(sp)} says it.` : `${sp.first} got better. The doctor says he does not understand it. ${gran(p.heritage)} understands it perfectly, and has said so to the whole parish.`;
    },
  },

  // ------------------------------------------------------------- the house at the shore
  {
    key: 'shore_house', where: 'family', stamp: 'THE HOUSE', art: 'piers', every: 240, weight: (c, p) => (p.wealth > price(c.w, 6000) && year(c.w) >= 1922 && kids(c.w, p).some((q) => ageOf(c.w, q) < 16) ? 1 : 0),
    cast: (c, p) => (marked(c.w, `shore:${p.houseId}`) ? undefined : { cost: price(c.w, 5000), place: year(c.w) < 1950 ? 'a bungalow on the beach at Sorrel Island, with a porch and an outdoor shower' : 'a house on the water out past the airfield, with a dock and a lawn going down to it' }),
    title: () => 'A house by the sea',
    text: (c, x) => `${spouseOf(c.w, me(c))?.first ?? 'Your sister'} has been looking at ${String(x.place)}. It is for sale by a family that has had a bad year, which in this city means somebody lost at the track or at the table. Every summer the men from the club send their families out to the shore for August, and every summer your children come back browner and happier and ask why they cannot go too.`,
    options: (c, x) => [off('buy', '"Buy it. Cash."', `${money(Number(x.cost))}. A place for the summers, and for the family to gather. Also a place the police do not know.`, short(me(c), Number(x.cost))), off('rent', '"We will rent something for August."', `${money(Number(x.cost) / 25)}. A week at a time.`, short(me(c), Number(x.cost) / 25)), opt('no', '"The city is good enough for us."', 'The children will go on asking.')],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c);
      if (k === 'buy') {
        pay(p, Number(x.cost)); mark(w, `shore:${p.houseId}`);
        for (const m of alive(w, [p.spouse ?? -1, ...p.children])) bond(w, m, p, 'generous', 6);
        note(c, p, `The ${w.houses[p.houseId]?.name ?? p.last}s bought a house by the sea.`, [], 1, true);
        return `The house smells of salt and old wood and somebody else's summers. The children ran straight down to the water in their clothes. That night you sat on the porch with a ${drink(p.heritage)} and listened to the sea and did not think about the city at all, for the best part of an hour.`;
      }
      if (k === 'rent') { pay(p, Number(x.cost) / 25); return `You rented a cottage for August with a leaking roof, a view of the parking lot and a landlady who counted the towels. The children thought it was the best place in the world.`; }
      for (const m of alive(w, [p.spouse ?? -1, ...p.children])) slight(w, m, p, 'forbade', 2);
      return `The children spent August on the roof of the building with a hose and a tin bath. It was fine. They will not remember it as fine.`;
    },
  },

  // ------------------------------------------------------------- the in-laws
  {
    key: 'in_laws', where: 'family', stamp: 'THE IN-LAWS', art: 'table', every: 60, weight: (c, p) => (spouseOf(c.w, p) ? 1.3 : 0),
    cast: (c, p) => {
      const { w, rng } = c;
      const sp = spouseOf(w, p);
      if (!sp) return;
      const bro = pickFrom(c, alive(w, [...(sp.father !== undefined ? w.people[sp.father]?.children ?? [] : [])]).filter((q) => q.id !== sp.id && q.sex === 'm' && ageOf(w, q) >= 18 && q.outfitId === null && !isJailed(w, q)));
      return { wife: sp.id, brother: bro?.id ?? '', kind: bro && rng.chance(0.6) ? 'job' : 'snub', cost: price(w, 300) };
    },
    title: (c, x) => (String(x.kind) === 'job' ? `${per(c, x.brother)?.first ?? 'Your brother-in-law'} needs a job` : 'The in-laws'),
    text: (c, x) => {
      const p = me(c), sp = per(c, x.wife)!, b = per(c, x.brother);
      if (String(x.kind) === 'job' && b) return `${sp.first}'s brother ${b.first} has lost another job, ${his(b)} third this year. ${sp.first} has not asked you for anything. ${He(sp)} has mentioned it four times. ${b.first} is not a bad man, exactly. ${He(b)} is not a good worker, exactly, either. ${hasPlace(c.w, p) ? 'You have places where a man can be given a job and a chair.' : 'You have no place of your own to put him in, but you know people who do.'}`;
      return `${sp.first}'s family are having a christening, and the invitation came addressed only to ${sp.first} and the children. ${sp.first}'s mother has never thought much of what you do, but she has always been polite about it, in the way of people who know where their rent comes from in a hard year. ${p.sex === 'm' ? 'This' : 'This'} is not polite.`;
    },
    options: (c, x) => {
      if (String(x.kind) === 'job') return [hasPlace(c.w, me(c)) ? opt('front', '"Give him something at one of our places. A desk, a title."', 'Family on the payroll of a front. He will owe you, and he will be underfoot.') : opt('broom', '"I\'ll speak to somebody. There\'s always a broom."', 'It is a broom. He will owe you for it all the same.'), off('money', '"Here. Tell him it is a loan."', `${money(Number(x.cost))}. Nobody will ever mention it again.`, short(me(c), Number(x.cost))), opt('no', '"He can find his own job."', 'Your spouse will hear about it from ' + 'the whole family.')];
      return [opt('go', '"We go together, or nobody goes."', 'A scene at a christening. You will be right.'), opt('let', '"Go. Take the children. Give them my best."', 'Gracious. Noticed.'), opt('word', '"I will have a word with your father."', 'You are a frightening person to have a word with.')];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), sp = per(c, x.wife), b = per(c, x.brother);
      if (!sp || !isAlive(sp)) return;
      if (String(x.kind) === 'job') {
        if (k === 'front' && b && isAlive(b)) { b.role = 'clerk'; owes(w, b, p, 'gave_work', 12); bond(w, sp, p, 'generous', 10); return `${b.first} has a desk at the vending company now, and a title on the door that nobody can explain. He comes in at ten and leaves at four and is extremely loyal to you, in the way of a man who knows exactly how unemployable he is.`; }
        if (k === 'broom' && b && isAlive(b)) { owes(w, b, p, 'gave_work', 8); bond(w, sp, p, 'generous', 7); return `${b.first} sweeps up at the pool hall now, five nights a week, for a man who was glad to be asked. ${He(b)} has opinions about the way the chalk is stored. ${sp.first} told ${his(sp)} mother it was a position in entertainment.`; }
        if (k === 'money' && b) { pay(p, Number(x.cost)); owes(w, b, p, 'gift', 6); bond(w, sp, p, 'generous', 6); return `It was a loan, everybody agreed. Nobody has ever mentioned it again, including ${b.first}, who borrowed again in the spring.`; }
        slight(w, sp, p, 'turned_away', 8);
        return `${b?.first ?? 'He'} found work at a laundry, eventually. ${sp.first}'s mother tells the story of how you would not help as if it were a parable, with a moral. You are the moral.`;
      }
      if (k === 'go') { bond(w, sp, p, 'stood_up', 4); rep(p, 'menace', 1); return `You all went. You stood at the back of the church in your best suit with your hands folded and your face perfectly pleasant, and nobody from ${sp.first}'s side came within ten feet of you, and afterwards ${sp.first}'s mother sent a note apologising for the mix-up with the envelope.`; }
      if (k === 'let') { esteem(w, sp, p, 'humble', 8); rep(p, 'honour', 1); return `${sp.first} went with the children and came home late and kissed you on the forehead, which ${he(sp)} does not usually do, and said ${his(sp)} mother had asked after you. ${He(sp)} was lying. You both knew it. It was kind.`; }
      remember(w, sp.id, p.id, { kind: 'humiliation', act: 'threatened', victim: sp.id, w: 8 });
      return `You had a word with ${sp.first}'s father. It was very short. The next invitation that came was addressed to the whole family, in a careful hand. ${sp.first} found out, of course. ${He(sp)} did not say thank you.`;
    },
  },
]);

import { feastDay } from './flavor';
void His; void standing; void year; void money;
