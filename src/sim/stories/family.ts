// At home: the children, the marriage, the rites. Scenes from the kitchen table, where the business is not supposed to
// come, and always does.
import { die, wedding } from '../life';
import { enlist } from '../family';
import { addHeat } from '../law';
import { an, first, He, he, him, His, his, nm } from '../text';
import type { Person } from '../types';
import { isJailed, remember } from '../world';
import {
  ageOf, alive, askedOf, bond, bossOf, capoOf, civilians, dread, esteem, follow, has, health, inLife, isAlive, kids, leaveLife, made, mark, marked, me, money, note,
  ofSex, off, opt, outfitOf, parish, pay, per, pickFrom, price, rep, short, slight, spouseOf, standing, stories, variant, vary, wound, year, type Story, type X,
} from './kit';
import { catholic, drink, feastDay, gran, papa, rite } from './flavor';
import type { Ctx } from '../world';

const kidWord = (k: Person) => (k.sex === 'm' ? 'son' : 'daughter');
const partner = (p: Person) => (p.sex === 'm' ? 'wife' : 'husband');

const suitorAnswer: Story = {
  key: 'suitor_answer', where: 'family', stamp: 'A MATCH', art: 'door', weight: 0,
  cast: () => undefined,
  title: (c, x) => `${per(c, x.daughter)!.first} is waiting for an answer`,
  text: (c, x) => {
    const d = per(c, x.daughter)!, s = per(c, x.man)!;
    return `${String(x.found)} ${d.first} knows you have been asking about ${s.first}. She has not said a word. She has ironed the same blouse three times.`;
  },
  options: () => [opt('bless', '"Tell him to come to dinner on Sunday. Tell him to wear a tie."', 'Your blessing. A wedding by the spring.'), opt('forbid', '"No. Not him. I don\'t want to hear his name in this house."', 'She may obey. She may climb out a window.')],
  resolve: (c, x, k) => suitorResolve(c, x, k),
};

function suitorResolve(c: Ctx, x: X, k: string): string {
  const { w, rng } = c;
  const p = me(c), d = per(c, x.daughter), s = per(c, x.man);
  if (!d || !s || !isAlive(d) || !isAlive(s) || d.spouse !== undefined || s.spouse !== undefined) return 'While you were making up your mind, the two of them made it up for you.';
  if (k === 'bless') {
    wedding(c, s, d);
    bond(w, d, p, 'blessed', 16); bond(w, s, p, 'blessed', 10);
    if (x.kind === 'cop') { addHeat(p, -4); return `${s.first} came to Sunday dinner in his good suit and called you sir eleven times, and refused a second helping in case it counted as a bribe. They were married at ${parish(w, p)} in the spring. There is a cop in the family now. The uncles sat him at the table nearest the door, and nobody said it was on purpose.`; }
    if (x.kind === 'rival') { const o = outfitOf(w, s); return `They were married in the spring, and the two families sat on opposite sides of the aisle like armies waiting for the priest to leave. ${o ? `The men from ${o.name} kissed the bride and left envelopes like everybody else.` : ''} It is a lot harder to shoot a man at his own wife's christening party. Not impossible. Harder.`; }
    return `${s.first} came to dinner and ate everything that was put in front of him, twice, and asked for the recipe, which counted for more than anything he said. They were married in the spring. ${d.first} cried at the door of the church, and so did you, behind a pillar, where nobody could see. A cousin saw. A cousin always sees.`;
  }
  wound(w, d, p, 'forbade', has(d, 'proud') ? 22 : 14);
  if (rng.chance(has(d, 'proud') || has(d, 'modern') ? 0.45 : 0.25)) {
    wedding(c, s, d);
    wound(w, d, p, 'forbade', 10);
    note(c, p, `${nm(d)} married ${nm(s)} at City Hall without ${p.sex === 'm' ? 'her father' : 'her mother'}'s blessing.`, [d.id, s.id], 1, true);
    return `Three weeks later ${d.first} married ${s.first} at City Hall, with two of his friends for witnesses and nobody from her family. She sent a photograph, in a borrowed hat, grinning like she had robbed a bank. ${p.sex === 'm' && spouseOf(w, p) ? `${spouseOf(w, p)!.first} keeps it in her apron pocket.` : 'You keep it in a drawer.'}`;
  }
  return `${d.first} stopped seeing ${s.first}. She stopped a good many other things too. She stopped singing in the kitchen. She stopped coming to the table when she was called, and ate standing at the sink like a boarder. She'll get over it, everybody says. Everybody isn't her.`;
}

export const FAMILY: Story[] = stories([
  // ------------------------------------------------------------- a child's first rite
  {
    key: 'rite', where: 'family', stamp: 'THE CHILDREN', art: 'church', every: 6, weight: 4,
    cast: (c, p) => {
      const { w } = c;
      const r = rite(p.heritage);
      if (!r) return;
      const kid = kids(w, p).find((k) => { const a = ageOf(w, k); return a >= r.ages[0] && a <= r.ages[1] && (!r.sons || k.sex === 'm') && !marked(w, `rite:${k.id}`); });
      if (!kid) return;
      mark(w, `rite:${kid.id}`);
      return { kid: kid.id, cost: price(w, 700), v: variant(c, 3) };
    },
    title: (c, x) => `${per(c, x.kid)!.first}'s ${rite(me(c).heritage)?.name ?? 'day'}`,
    text: (c, x) => {
      const { w } = c;
      const p = me(c), k = per(c, x.kid)!, r = rite(p.heritage)!;
      const sp = spouseOf(w, p);
      return vary(x, [
        `${k.first} has been practising for a month: the walk, the words, where to put ${his(k)} hands. ${sp ? `${sp.first} has` : 'You have'} bought ${r.dress}. The question at the kitchen table is the party. In this neighbourhood a ${r.name} is also an audit. Everybody counts the envelopes, and everybody remembers who sent a card with nothing in it.`,
        `The ${r.name} is on Sunday at the ${r.place}. ${k.first} is terrified of getting the words wrong and walks round the apartment whispering them like a bookie reciting the card at Belmont. ${gran(p.heritage)} has asked twice where the party will be, in the voice that means she has already picked the hall and is waiting to see if you are smart enough to agree.`,
        `${k.first} came home from the last lesson with ${r.place === 'synagogue' ? 'a new prayer book' : 'a holy card'}, a stomach ache, and the names of every child whose father has rented a hall. ${He(k)} didn't ask for anything. ${He(k)} just read the names out at dinner, slowly.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), r = rite(p.heritage)!, cost = Number(x.cost), b = bossOf(c.w, p);
      const os = [
        off('hall', `"${r.party.charAt(0).toUpperCase() + r.party.slice(1)}. Everybody comes."`, `${money(cost)}. The men will come with envelopes, and the neighbourhood will see who sits where.`, short(p, cost)),
        off('home', '"Family, at the house. We don\'t need a band."', `${money(cost / 7)}. Small and warm. Some uncle will say it was cheap, but only to his wife.`, short(p, cost / 7)),
      ];
      if (p.wealth < cost / 7) os.push(opt('mass', '"The Mass, and cake at home after."', 'Free. The neighbours will bring a dish each, the way they do.'));
      if (b && inLife(p)) os.push(off('boss', `"Ask ${b.first} ${b.last} to come."`, 'An honour if he comes. A message if he does not.', short(p, cost)));
      return os;
    },
    auto: (c, x) => (me(c).wealth >= Number(x.cost) * 3 ? 'hall' : 'home'),
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      const r = rite(p.heritage)!, cost = Number(x.cost);
      if (k === 'mass') { bond(w, kid, p, 'was_there', 6); return `There was no hall and no band. The neighbours came up the stairs one after another with a covered dish each, and ${kid.first} sat on the fire escape in ${r.dress} eating cake off a saucer and receiving visitors like a bishop.`; }
      if (k === 'home') {
        pay(p, cost / 7); bond(w, kid, p, 'was_there', 8);
        return `${gran(p.heritage)} cooked for three days. ${kid.first} sat at the head of the table for the first time in ${his(kid)} life and was allowed a thimble of ${drink(p.heritage)}, and made a face, and asked for another.`;
      }
      pay(p, cost); bond(w, kid, p, 'was_there', 12); rep(p, 'generosity', 2);
      const envelopes = inLife(p) ? Math.round(cost * (0.5 + p.standing / 80) * rng.int(80, 120) / 100) : Math.round(cost * 0.3);
      p.wealth += envelopes;
      const n = Math.max(6, Math.round(envelopes / Math.max(10, price(w, 25))));
      if (k === 'boss') {
        const b = bossOf(w, p);
        if (b && rng.chance(0.35 + p.standing / 150)) {
          standing(p, 4); esteem(w, kid, b, 'honoured_me', 8); bond(w, b, p, 'at_mass', 6);
          note(c, p, `${nm(b)} came to the ${r.name} of ${nm(kid)}, and sat at the family table.`, [b.id, kid.id], 1, true);
          return `${b.first} ${b.last} came, late, with two men who waited by the door. He kissed ${kid.first} on both cheeks and put an envelope in ${his(kid)} hand that ${he(kid)} was not allowed to open until he had gone. Everybody in the hall saw where he sat. There were ${n} envelopes on the tray before the night was out.`;
        }
        if (b) slight(w, p, b, 'sent_regrets', 6);
        return `${b ? `${b.first} ${b.last} sent ${his(b)} regrets and ${r.place === 'synagogue' ? 'a silver cup' : 'a silver rosary'} in a box from the good jeweller's.` : 'The boss sent his regrets.'} Everybody in the hall read the card over your shoulder. There were ${n} envelopes on the tray all the same, and the band played until the manager flicked the lights.`;
      }
      if (inLife(p)) standing(p, 2);
      note(c, p, `${nm(kid)} made ${his(kid)} ${r.name}. There were ${n} envelopes on the tray.`, [kid.id], 1, true);
      return `The band played until the manager flicked the lights off and on. There were ${n} envelopes on the silver tray, and ${spouseOf(w, p)?.first ?? 'your sister'} counted them twice. ${kid.first} danced with every uncle in the family and fell asleep in the car with ${his(kid)} shoes in ${his(kid)} lap.`;
    },
  },

  // ------------------------------------------------------------- the fever
  {
    key: 'fever', where: 'family', stamp: 'THE CHILDREN', art: 'door', every: 30, weight: (c, p) => (kids(c.w, p).some((k) => ageOf(c.w, k) < 13) ? (year(c.w) < 1950 ? 2 : 0.8) : 0),
    cast: (c, p) => {
      const { w } = c;
      const kid = pickFrom(c, kids(w, p).filter((k) => ageOf(w, k) < 13 && !marked(w, `fever:${k.id}`, 3 * 365)));
      if (!kid) return;
      mark(w, `fever:${kid.id}`);
      const y = year(w);
      const ill = y < 1945 ? c.rng.pick(['scarlet fever', 'diphtheria', 'pneumonia']) : y < 1958 ? c.rng.pick(['polio', 'rheumatic fever', 'pneumonia']) : c.rng.pick(['meningitis', 'pneumonia', 'a fever nobody can name']);
      return { kid: kid.id, ill, cost: price(w, 400) };
    },
    title: (c, x) => `${per(c, x.kid)!.first} is sick`,
    text: (c, x) => {
      const { w } = c;
      const p = me(c), k = per(c, x.kid)!, sp = spouseOf(w, p);
      const ill = String(x.ill);
      const lead = ill === 'polio'
        ? `It is the summer of the polio. The pools are closed and the mothers keep the children off the stoops. On Thursday ${k.first} said ${his(k)} neck was stiff, and on Friday ${he(k)} could not lift ${his(k)} leg out of bed.`
        : `${k.first} has had a fever since Thursday. Tonight it went up again, and ${he(k)} does not know where ${he(k)} is.`;
      return `${lead} ${sp ? `${sp.first} has been` : 'You have been'} sitting on the edge of the bed with a basin and a cloth since dinner. The doctor from the corner came with his bag and his cold hands, listened to the chest, kept his coat on, and said the words ${ill === 'a fever nobody can name' ? '"we will have to see"' : `"${ill}"`} low, out in the hall, so the child would not hear.`;
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        off('best', '"Get me the best man in the city. Tonight. I don\'t care what he costs."', `${money(cost)}. The professor from the hospital on Fifth Parade, who does not make house calls and will make this one.`, short(p, cost)),
        opt('sit', '"Cancel everything. Tell them I\'m sitting with my kid."', 'The corner doctor, and you, all night, every night. The men will have to wait for you. Some of them will not like it.'),
        off('doctor', '"Pay the corner doctor to stay."', `${money(cost / 5)}. He is a good doctor. He is a tired one.`, short(p, cost / 5)),
        opt('pray', '"Light the candles. It is in God\'s hands."', 'Free. The women of the house will pray with you, and the neighbours will bring food.'),
      ];
    },
    auto: (c, x) => (me(c).wealth >= Number(x.cost) * 2 ? 'best' : 'doctor'),
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      const y = year(w), cost = Number(x.cost);
      let risk = y < 1945 ? 0.09 : y < 1965 ? 0.04 : 0.012;
      risk *= k === 'best' ? 0.3 : k === 'sit' ? 0.75 : k === 'doctor' ? 0.85 : 1.4;
      if (k === 'best') pay(p, cost);
      if (k === 'doctor') pay(p, cost / 5);
      if (k === 'sit') { bond(w, kid, p, 'was_there', 18); if (inLife(p)) { standing(p, -2); const cp = capoOf(w, p); if (cp) slight(w, cp, p, 'put_family_first', 4); } }
      if (k === 'pray') for (const m of alive(w, [p.spouse ?? -1, p.mother ?? -1])) if (has(m, 'devout')) esteem(w, m, p, 'at_mass', 5);
      if (rng.chance(risk)) {
        die(c, kid, String(x.ill) === 'a fever nobody can name' ? 'a fever' : String(x.ill));
        return `${kid.first} died on the fourth night, a little before the milk wagons, with ${his(kid)} hand in ${k === 'sit' ? 'yours' : 'somebody\'s'}. The whole street came to the house. Men you have threatened came, and took off their hats, and did not know what to say, and said it anyway.`;
      }
      if (String(x.ill) === 'polio' || rng.chance(k === 'best' ? 0.1 : 0.25)) {
        health(kid, -18);
        if (String(x.ill) === 'polio') return `${kid.first} lived. ${He(kid)} came home from the hospital in the autumn with a brace on ${his(kid)} left leg and a way of looking at the other children on the stoop that ${he(kid)} did not have before.`;
        return `The fever broke on the fifth day. ${kid.first} was thin and white for the rest of the winter, and the doctor says ${his(kid)} heart will not be as strong as it should have been. ${He(kid)} is alive. ${spouseOf(w, p)?.first ?? 'The family'} went to church every morning for a month.`;
      }
      if (k === 'best') return `The professor came at midnight in a fur collar, looked at ${kid.first} for two minutes, wrote out something in Latin and asked for his fee in cash. By the morning the fever had broken. You will never know whether it was him.`;
      if (k === 'sit') return `You sat by the bed for four nights. On the fifth morning ${kid.first} woke up hungry and asked why you were there. You said you had nothing better to do. ${He(kid)} will remember that, all ${his(kid)} life, and not the fever.`;
      if (k === 'pray') return `The women of the house said the rosary in shifts. On the fifth day the fever broke, the way fevers sometimes do. The old women on the stoop say it was the candles. The doctor does not say anything.`;
      return `The corner doctor slept in a chair in the kitchen for three nights and on the fourth the fever broke. He would not take more than you had agreed. ${kid.first} was back on the stoop in a week.`;
    },
  },

  // ------------------------------------------------------------- the hours
  {
    key: 'hours', where: 'family', stamp: 'AT HOME', art: 'door', every: 30, weight: (c, p) => (spouseOf(c.w, p) && inLife(p) ? 2 : 0),
    cast: (c, p) => { const sp = spouseOf(c.w, p); if (!sp || !free(c, p)) return; return { wife: sp.id, v: variant(c, 3), cost: price(c.w, 150) }; },
    title: (c, x) => `${per(c, x.wife)!.first} waited up`,
    text: (c, x) => {
      const p = me(c), sp = per(c, x.wife)!;
      const kid = kids(c.w, p).find((k) => ageOf(c.w, k) >= 5 && ageOf(c.w, k) <= 14);
      return vary(x, [
        `It was four in the morning when you came in, and the kitchen light was on. ${sp.first} was at the table in ${his(sp)} coat, with ${his(sp)} handbag in ${his(sp)} lap, like somebody waiting for a bus that stopped running years ago. ${He(sp)} did not ask where you had been. ${He(sp)} asked, very evenly, whether you planned to keep this up until the night you didn't come in at all.`,
        `The roast went cold again on Sunday. ${sp.first} put it back in the oven, and then put it on the table, and then sat and watched it, and then put it in the icebox. When you came in at nine ${he(sp)} said only that the children had waited.${kid ? ` ${kid.first} had asked whether you still lived there.` : ''}`,
        `${sp.first} found a matchbook from a club on Gaslight Row in your jacket. It was nothing. It was business. It also had a girl in a feathered hat on the cover, which did not help. ${He(sp)} set it on the kitchen table without a word and went to bed. In the morning it was still there, square in the middle, next to the sugar bowl.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        off('night', '"Saturday, just the two of us. A real dinner, downtown."', `${money(cost)}, and a Saturday the men will have to do without you.`, short(p, cost)),
        off('gift', '"Bring home something from the good jeweller\'s."', `${money(cost * 2)}. It will be worn. It will not be mistaken for an answer.`, short(p, cost * 2)),
        opt('truth', '"Sit down. I\'ll tell you some of it."', 'Closer. Also one more person who knows a little of what you do.'),
        opt('business', '"This is the business. You knew who you married."', 'True. It will be remembered that you said it.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), sp = per(c, x.wife);
      if (!sp || !isAlive(sp)) return;
      const cost = Number(x.cost);
      if (k === 'night') { pay(p, cost); bond(w, sp, p, 'was_there', 14); standing(p, -1); return `You took ${him(sp)} to the place with the tablecloths on ${['the Rialto', 'Fifth Parade', 'Exchange Hill'][p.hood % 3]} and the waiter remembered your name. ${sp.first} laughed at something you said, the old laugh, and for an evening you were two people who had met at a dance.`; }
      if (k === 'gift') { pay(p, cost * 2); bond(w, sp, p, 'gift', 6); return `${sp.first} wore the bracelet to Mass on Sunday and the other wives noticed it. ${He(sp)} said thank you very nicely. ${He(sp)} also said thank you very nicely to the butcher.`; }
      if (k === 'truth') {
        bond(w, sp, p, 'told_truth', 12);
        if (rng.chance(0.15) && !has(sp, 'honest')) { addHeat(p, 2); return `You told ${him(sp)} more than you meant to, at the kitchen table, at five in the morning. ${He(sp)} held your hand. A week later ${he(sp)} said something to ${his(sp)} sister on the telephone that ${he(sp)} should not have, and you heard about it from your capo. Nothing came of it. This time.`; }
        return `You told ${him(sp)} some of it: not names, not places. ${He(sp)} listened without interrupting, and at the end ${he(sp)} said, "All right," and put on the coffee. You have not been that close in years.`;
      }
      slight(w, sp, p, 'not_there', 12);
      return `${sp.first} nodded, the way you nod at a butcher who has told you the price of veal. ${He(sp)} has not waited up since. The kitchen light is off when you come in. You tell yourself that's what you wanted.`;
    },
  },

  // ------------------------------------------------------------- the young man at the door
  {
    key: 'suitor', where: 'family', stamp: 'A MATCH', art: 'door', every: 18, weight: 3,
    cast: (c, p) => {
      const { w, rng } = c;
      const d = pickFrom(c, kids(w, p).filter((k) => k.sex === 'f' && k.spouse === undefined && ageOf(w, k) >= 17 && ageOf(w, k) <= 26 && !isJailed(w, k) && !marked(w, `suitor:${k.id}`, 3 * 365)));
      if (!d) return;
      const kinds = ['cop', 'rival', 'outsider', 'poor'];
      const tries = rng.shuffle([...kinds]);
      for (const kind of tries) {
        const pool: Person[] = [];
        for (const id of w.idx?.alive ?? []) {
          const q = w.people[id];
          if (q.sex !== 'm' || q.spouse !== undefined || q.houseId === p.houseId || isJailed(w, q)) continue;
          const a = ageOf(w, q);
          if (a < 19 || a > 32) continue;
          if (kind === 'cop' && (q.role === 'patrolman' || q.role === 'detective')) pool.push(q);
          else if (kind === 'rival' && q.outfitId !== null && q.outfitId !== p.outfitId && q.rank !== 'none' && q.heritage === p.heritage) pool.push(q);
          else if (kind === 'outsider' && q.outfitId === null && q.heritage !== p.heritage && w.houses[q.houseId]?.civilian && !['patrolman', 'detective'].includes(q.role)) pool.push(q);
          else if (kind === 'poor' && q.outfitId === null && q.heritage === p.heritage && q.hood === p.hood && w.houses[q.houseId]?.civilian && q.wealth < 400) pool.push(q);
          if (pool.length >= 20) break;
        }
        if (!pool.length) continue;
        const s = rng.pick(pool);
        mark(w, `suitor:${d.id}`);
        return { daughter: d.id, man: s.id, kind };
      }
      return undefined;
    },
    title: (c, x) => `${per(c, x.daughter)!.first} has a young man`,
    text: (c, x) => {
      const { w } = c;
      const p = me(c), d = per(c, x.daughter)!, s = per(c, x.man)!;
      const o = outfitOf(w, s);
      const intro = `${d.first} brought a young man to the stoop on Sunday and introduced him in the offhand voice of a girl who has rehearsed it in the mirror all week. His name is ${s.first} ${s.last}.`;
      switch (String(x.kind)) {
        case 'cop': return `${intro} He has good manners and a firm handshake, and he is a ${s.role === 'detective' ? 'detective' : 'patrolman'} out of the ${(w.hoods[s.hood]?.name ?? 'local').replace(/^The /, '')} precinct. He looked at your hands when he shook one of them. By Tuesday the butcher had it that he was a federal man in disguise, and the barber was sure he was Vice.`;
        case 'rival': return `${intro} He is ${o ? `with ${o.name}` : 'in the life'}, which ${d.first} knows, because everybody knows. His people and yours have done business, and the other thing, for years.`;
        case 'outsider': return `${intro} He is not one of us. He works ${s.role === 'clerk' ? 'in an office' : `as ${an(s.role)} ${s.role}`}, speaks well, and called ${p.sex === 'm' && spouseOf(w, p) ? spouseOf(w, p)!.first : 'the old women'} "ma'am", which nobody here has ever done. By Tuesday the butcher had decided his people were Lutherans and the barber had decided they were Communists.`;
        default: return `${intro} He is from the block. He works ${s.role === 'dockworker' ? 'on the piers' : `as ${an(s.role)} ${s.role}`}, he has nothing, and he does not pretend otherwise. He brought flowers he could not afford.`;
      }
    },
    options: () => [
      opt('bless', '"Tell him to come to dinner on Sunday. Tell him to wear a tie."', 'Your blessing. A wedding by the spring.'),
      opt('look', '"Somebody find out who his people are. Then we\'ll see."', 'A week of asking. Then you decide.'),
      opt('forbid', '"No. Not him. I don\'t want to hear his name in this house."', 'She may obey. She may climb out a window.'),
    ],
    auto: () => 'look',
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const s = per(c, x.man), d = per(c, x.daughter);
      if (!s || !d || !isAlive(s) || !isAlive(d)) return;
      if (k !== 'look') return suitorResolve(c, x, k);
      const kind = String(x.kind);
      const good = rng.chance(0.65);
      const found = kind === 'cop'
        ? (good ? `The word on ${s.first} is that he is straight, and stubborn about it, and that he does not take envelopes. His captain thinks he will make sergeant.` : `The word on ${s.first} is that he takes envelopes like everybody else, and that he has asked around about your family, and not only about your daughter.`)
        : kind === 'rival'
          ? (good ? `${s.first} is well liked in his own outfit and nobody has a bad word to say about him, which in his line of work is close to a miracle.` : `${s.first} owes money to three different people and has a temper when he drinks. His own capo is said to be tired of him.`)
          : kind === 'outsider'
            ? (good ? `${s.first}'s people are respectable and a little frightened of yours. He has a job with a future and a mother who goes to Mass every day.` : `${s.first}'s people have been asking about your family too, and do not like what they have heard. ${His(s)} mother has already told ${him(s)} to stop.`)
            : (good ? `${s.first} works hard and gives half his wages to his mother. The foreman says he is the best man on the shift. The priest says the same, which is rarer.` : `${s.first} plays cards for money he does not have, and has done since he was fifteen. He owes somebody on the avenue.`);
      if (s.tier !== 'full') { s.tier = 'full'; w.idx?.full.add(s.id); }
      follow(c, suitorAnswer, { daughter: d.id, man: s.id, kind, found });
      return found;
    },
  },
  suitorAnswer,

  // ------------------------------------------------------------- a son who wants in
  {
    key: 'son_in', where: 'family', stamp: 'THE CHILDREN', art: 'table', every: 24, weight: 2.5,
    cast: (c, p) => {
      const { w, rng } = c;
      if (!inLife(p) || !outfitOf(w, p)) return;
      const son = pickFrom(c, kids(w, p).filter((k) => k.sex === 'm' && k.outfitId === null && ageOf(w, k) >= 16 && ageOf(w, k) <= 22 && !isJailed(w, k) && !marked(w, `son_in:${k.id}`)));
      if (!son) return;
      mark(w, `son_in:${son.id}`);
      return { son: son.id, v: variant(c, 2), cost: price(w, 900) };
    },
    title: (c, x) => `${per(c, x.son)!.first} wants in`,
    text: (c, x) => {
      const { w } = c;
      const p = me(c), s = per(c, x.son)!;
      const sp = spouseOf(w, p);
      return vary(x, [
        `${s.first} waited until the house was asleep, then came and stood in the kitchen doorway in his undershirt. He has been running numbers for a boy on the avenue for six months, he says; he did not ask, because he knew what you would say. Now he is asking. He wants to work for you, or for your people, properly. He is ${Math.floor(ageOf(w, s))}. You were younger.${sp ? ` ${sp.first} has made you promise, more than once, that this would never happen.` : ''}`,
        `You heard it first from your own capo: your boy ${s.first} has been seen around the club, being useful, carrying things nobody asked him to carry. Tonight he came to you himself. He does not want to be a clerk or a lawyer or whatever it is ${sp ? sp.first : 'his mother'} has in mind. He wants what you have.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        opt('in', '"All right. But you do what you\'re told, and you don\'t breathe a word to your mother."', 'He becomes an associate of your outfit. He will be proud. He will be in it.'),
        opt('test', '"Do one thing for me first. Then we\'ll see what you\'re made of."', 'A small errand with real risk. If he does well, he is in, and the men will have seen it.'),
        off('school', '"You\'re going to college. I\'m paying, and you\'re going, and you can hate me from a dormitory."', `${money(cost)}. He is kept out of the life for good. He may thank you, in twenty years.`, short(p, cost)),
        opt('no', '"Over my dead body. And in this business that is closer than you think."', 'He stays out, for now. Boys who are told no do not always stay told.'),
      ];
    },
    auto: () => 'no',
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), s = per(c, x.son), o = outfitOf(w, p);
      if (!s || !isAlive(s) || !o) return;
      const sp = spouseOf(w, p);
      if (k === 'in' || (k === 'test' && rng.chance(0.55 + (s.skills.nerve + s.skills.cunning - 20) * 0.025))) {
        enlist(c, o, s, p);
        if (k === 'test') { s.standing = Math.max(s.standing, 8); esteem(w, p, s, 'stood_up', 8); }
        bond(w, s, p, 'brought_in', 14);
        if (sp) wound(w, sp, p, 'brought_in', 16);
        note(c, p, `${nm(s)} came into the life under ${his(p)} father.`, [s.id], 1, false);
        return k === 'test'
          ? `You sent ${s.first} to collect from a man who does not like to pay. He came back with all of it and a cut on his knuckle he would not explain. The men at the club had already heard. He is in.${sp ? ` ${sp.first} did not speak to you for a week.` : ''}`
          : `${s.first} kissed your hand, which ${he(s)} has never done, and went out to tell ${his(s)} friends. ${sp ? `${sp.first} heard it from the kitchen. ${He(sp)} put down the pot and did not pick it up again for an hour.` : ''}`;
      }
      if (k === 'test') { addHeat(s, 6); bond(w, s, p, 'was_there', 4); return `You sent ${s.first} to collect from a man who does not like to pay. The man did not pay, and ${s.first} came home with a black eye and nothing else, and could not look at you. "Next year," you said. He heard what you meant.`; }
      if (k === 'school') { pay(p, Number(x.cost)); s.legit = true; s.role = 'student'; s.skills.acumen = Math.min(20, s.skills.acumen + 2); if (sp) bond(w, sp, p, 'kept_out', 18); slight(w, s, p, 'kept_out', 10); return `${s.first} went upstate to the college in September, angry, in the suit you bought ${him(s)}. ${sp ? `${sp.first} cried on the platform, and then laughed.` : ''} ${He(s)} writes every second week. The letters are getting longer.`; }
      slight(w, s, p, 'kept_out', 12); if (sp) bond(w, sp, p, 'kept_out', 10);
      return rng.chance(0.3) ? `${s.first} said "Yes, ${papa(p)}," and was running numbers for somebody else's people by the end of the month. You found out from a capo in another family, who thought you knew.` : `${s.first} said "Yes, ${papa(p)}," in a voice you remember using yourself. He has stopped coming to the club. He has not stopped thinking about it.`;
    },
  },

  // ------------------------------------------------------------- a son who wants out
  {
    key: 'son_out', men: ['son'], where: 'family', stamp: 'THE CHILDREN', art: 'table', every: 36, weight: 1.5,
    cast: (c, p) => {
      const { w, rng } = c;
      const son = pickFrom(c, kids(w, p).filter((k) => k.rank === 'associate' && k.outfitId === p.outfitId && ageOf(w, k) <= 30 && !isJailed(w, k) && !marked(w, `son_out:${k.id}`)));
      if (!son) return;
      mark(w, `son_out:${son.id}`);
      return { son: son.id, v: variant(c, 3) };
    },
    title: (c, x) => `${per(c, x.son)!.first} wants out`,
    text: (c, x) => {
      const s = per(c, x.son)!;
      return vary(x, [
        `${s.first} asked to see you somewhere that was not the club, so you walked by the river. He has met a girl from another borough whose father owns a lumber yard. The father has offered him a job, a real one, with his name on a door. He wants to take it. He wants your blessing to stop being what he is.`,
        `${s.first} has been sick to his stomach every morning since the thing on ${['the docks', 'the avenue', 'the freight road'][s.id % 3]}. He told you in the car, looking straight ahead. He is not built for it, he says. He would rather be ashamed of that than of the other thing.`,
        `${s.first} has been taking classes at night, it turns out: accounting, at the college downtown. He passed the examination. He did not tell anybody because he did not think anybody would care. Now there is a firm that wants him, and he is asking you.`,
      ]);
    },
    options: () => [
      opt('go', '"Go. And do not come back to the club, not even to visit."', 'He leaves the life with your blessing. He was only an associate; it can still be done.'),
      opt('half', '"Take the job. Keep your ears open for us."', 'He leaves, and he stays useful. Nobody is ever all the way out.'),
      opt('stay', '"Nobody leaves because his stomach hurts. You stay."', 'He stays. He will do what he is told. He will remember being told.'),
    ],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), s = per(c, x.son);
      if (!s || !isAlive(s)) return;
      if (k === 'stay') { wound(w, s, p, 'forbade', 14); standing(p, 1); return `${s.first} nodded and went back to work. ${He(s)} does it well enough. ${He(s)} no longer looks at you when you come into a room, the way ${he(s)} used to, to see if you are watching.`; }
      leaveLife(c, s, k === 'go');
      bond(w, s, p, 'kept_out', 16);
      const sp = spouseOf(w, p);
      if (sp) bond(w, sp, p, 'kept_out', 10);
      note(c, p, `${nm(s)} left the life, with ${his(p)} father's blessing.`, [s.id]);
      if (k === 'half') { s.legit = false; return `${s.first} took the job. Once a month ${he(s)} has dinner at the house, and after dinner the two of you take a walk, and ${he(s)} tells you what ${he(s)} has heard. ${He(s)} is good at it. ${He(s)} hates that ${he(s)} is good at it.`; }
      return `${s.first} left on a Saturday. He shook hands with the men at the club like a man shipping out. Some of them said he was lucky. Others said it the way you say it to a man going into the hospital. He sends a card at ${feastDay(p.heritage)}.`;
    },
  },

  // ------------------------------------------------------------- a daughter who wants a life
  {
    key: 'daughter_wants', where: 'family', stamp: 'THE CHILDREN', art: 'door', every: 24, weight: 2,
    cast: (c, p) => {
      const { w, rng } = c;
      const d = pickFrom(c, kids(w, p).filter((k) => k.sex === 'f' && k.spouse === undefined && ageOf(w, k) >= 16 && ageOf(w, k) <= 22 && !marked(w, `dwants:${k.id}`)));
      if (!d) return;
      mark(w, `dwants:${d.id}`);
      const y = year(w);
      const what = y < 1945 ? rng.pick(['nurse', 'singer', 'teacher']) : y < 1970 ? rng.pick(['nurse', 'college', 'singer', 'stewardess']) : rng.pick(['college', 'law', 'singer', 'business']);
      const cost = price(w, what === 'law' || what === 'college' ? 1200 : 400);
      return { daughter: d.id, what, cost, part: Math.min(cost / 2, askedOf(w, p, what === 'law' || what === 'college' ? 600 : 200)) };
    },
    title: (c, x) => `What ${per(c, x.daughter)!.first} wants`,
    text: (c, x) => {
      const d = per(c, x.daughter)!;
      switch (String(x.what)) {
        case 'nurse': return `${d.first} wants to train as a nurse at the hospital across the river. She would live in the nurses' residence for three years, which means not living at home, which means not living where you can see her. She has already filled out the form. She needs your signature and the fee.`;
        case 'singer': return `${d.first} has been singing at a club on Gaslight Row on Thursday nights under another name. You found out because the man who owns the club is afraid of you and came to tell you himself, hat in hand. She is good, he says. She is very good. A man from a record company has been in twice.`;
        case 'teacher': return `${d.first} wants to go to the normal school and be a teacher. The sisters at the parish school say she is the cleverest girl they have had in twenty years, and they have written you a letter saying so, in the most beautiful handwriting you have ever seen.`;
        case 'stewardess': return `${d.first} wants to fly. The airline is hiring girls with good teeth and good posture, and she has both, and a letter saying she can start in Chicago in the spring. Chicago.`;
        case 'law': return `${d.first} has been accepted to the law school. She did not tell you she had applied. She says she wants to be a lawyer, and when you asked her what kind, she looked at you for a long time and said: the kind that knows how it all works.`;
        case 'business': return `${d.first} wants to go to the business school downtown, the one with the glass doors. She has been reading the financial pages at the breakfast table for a year. She thinks the family's money is in the wrong places, and she has a list.`;
        default: return `${d.first} has been accepted to the college. The tuition is more than some men on the avenue earn in a year. She wants to go more than she has ever wanted anything, and she is trying very hard not to let you see it.`;
      }
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        off('yes', '"Go. I\'ll pay for it. Don\'t tell your brothers what it costs."', `${money(cost)}. She goes with your blessing.`, short(p, cost)),
        opt('some', '"I can find some of it. You find the rest, on Saturdays."', `${money(Number(x.part ?? cost / 2))}, and a job for her at the weekend. It takes longer that way.`),
        opt('wait', '"After you\'re married. Then we\'ll see."', 'The answer every father in the neighbourhood gives. She knows what it means.'),
        opt('no', '"No daughter of mine is doing that. End of discussion."', 'She stays home. She will not forget.'),
      ];
    },
    auto: () => 'wait',
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), d = per(c, x.daughter);
      if (!d || !isAlive(d)) return;
      if (k === 'yes') {
        pay(p, Number(x.cost)); bond(w, d, p, 'paid_my_way', 20); d.legit = true;
        if (String(x.what) === 'law' || String(x.what) === 'business' || String(x.what) === 'college') d.skills.acumen = Math.min(20, d.skills.acumen + 2);
        return String(x.what) === 'law' ? `${d.first} graduated third in her class. At the party she said, in front of everybody, that she owed it all to you. Two men from the club looked at each other.` : String(x.what) === 'singer' ? `You went to hear her on a Thursday and sat at the back. She saw you halfway through the second song and did not miss a note. Afterwards the owner would not let you pay for anything, which for once you did not take as respect.` : `${d.first} went. On her first visit home she was a little bit someone else, the way they always are, and she argued with you about the newspapers at dinner, and you let her win twice.`;
      }
      if (k === 'some') {
        const what = String(x.what);
        pay(p, Number(x.part ?? Number(x.cost) / 2)); bond(w, d, p, 'paid_my_way', 13); d.legit = true;
        if (what === 'law' || what === 'business' || what === 'college') d.skills.acumen = Math.min(20, d.skills.acumen + 2);
        return what === 'singer' ? `You paid for Tuesdays with an old baritone who keeps a cat, and ${d.first} paid for the dress out of what the club gave her. You have heard the scales through the wall so often that you caught yourself doing them in the car.`
          : what === 'stewardess' ? `You paid the fare to Chicago and ${d.first} bought the shoes herself, so much a week. There is a postcard on the icebox from every city with an airfield. The further off she gets, the worse the handwriting is.`
          : `${d.first} went. She worked Saturdays ${year(w) < 1970 ? 'behind the glove counter at the department store' : 'on the register at the drugstore'} for the rest of it, and finished a year behind the others, and has mentioned the year. She still has the envelope you gave her the money in.`;
      }
      if (k === 'wait') { slight(w, d, p, 'forbade', 8); return `${d.first} said, "Yes, ${papa(p)}," and folded the letter very small and put it in her pocket. She still has it. She will show it to her own daughter one day.`; }
      wound(w, d, p, 'forbade', 16);
      return `${d.first} stopped arguing. That was the worst of it: she stopped arguing. She married at twenty a boy from the block, and she is a good wife, and when she visits she does not stay long.`;
    },
  },

  // ------------------------------------------------------------- a split lip
  {
    key: 'split_lip', where: 'family', stamp: 'THE CHILDREN', art: 'street', every: 24, weight: 2,
    cast: (c, p) => {
      const { w, rng } = c;
      const s = pickFrom(c, kids(w, p).filter((k) => k.sex === 'm' && ageOf(w, k) >= 11 && ageOf(w, k) <= 17 && !marked(w, `lip:${k.id}`, 4 * 365)));
      if (!s) return;
      mark(w, `lip:${s.id}`);
      const other = pickFrom(c, civilians(w, p, (q) => q.sex === 'm' && ageOf(w, q) >= 32 && ageOf(w, q) <= 55 && q.children.length > 0, 30));
      return { son: s.id, man: other?.id ?? '', v: variant(c, 2) };
    },
    title: (c, x) => `${per(c, x.son)!.first} came home bloody`,
    text: (c, x) => {
      const s = per(c, x.son)!, m = per(c, x.man);
      return vary(x, [
        `${s.first} came home with a split lip and his shirt torn at the collar, and went straight to the bathroom, and would not say who. You got it out of his little friend on the stoop for a nickel: ${m ? `the ${m.last} boy, whose father ${m.role === 'dockworker' ? 'works the piers' : `is ${an(m.role)} ${m.role}`},` : 'a bigger boy from the next block'} said something about you. ${s.first} hit him first. The other boy hit him last.`,
        `The school sent a note home. ${s.first} fought a boy in the yard ${m ? `(the ${m.last} boy)` : ''} and lost, and then fought him again at three o'clock and lost again, and is going to fight him tomorrow. When you asked him why, he said: because of what he said about you. When you asked what he said, he would not tell you.`,
      ]);
    },
    options: (c, x) => {
      const m = per(c, x.man);
      const os = [
        opt('teach', '"Come down to the cellar. I will show you how."', 'He learns to fight. He learns who taught him.'),
        opt('walk', '"Next time, walk away. Words are only words. Let him talk."', 'A lesson the street will not teach him.'),
      ];
      if (m && isAlive(m)) os.splice(1, 0, opt('father', `"I will have a word with ${m.first} ${m.last}."`, 'The boy will apologise. The whole block will know why.'));
      return os;
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), s = per(c, x.son), m = per(c, x.man);
      if (!s || !isAlive(s)) return;
      if (k === 'teach') { s.skills.nerve = Math.min(20, s.skills.nerve + 2); bond(w, s, p, 'was_there', 12); if (has(s, 'merciful') && !has(s, 'hotblooded')) s.traits.push('hotblooded'); return `Every night for a month you took him down to the cellar and showed him: the feet, the shoulder, how to keep the chin down. You did not tell him where you learned it. The third time he fought the other boy, the other boy stopped coming to school.`; }
      if (k === 'father' && m && isAlive(m)) { rep(p, 'menace', 2); remember(w, m.id, p.id, { kind: 'humiliation', act: 'threatened', w: 10 }); bond(w, s, p, 'stood_up', 6); return `You stopped ${m.first} ${m.last} on his way home from work and asked about his family, very politely, for a long time. The next morning his boy apologised to ${s.first} in front of the whole schoolyard. ${s.first} was not as pleased as you expected. He wanted to win it himself.`; }
      esteem(w, s, p, 'told_truth', 4);
      return `${s.first} listened with his swollen face and said "Yes, ${papa(p)}." He did walk away, the next time. The other boy called him a coward all the way to the corner, and he kept walking, and it was the bravest thing you have ever seen him do. He does not think so.`;
    },
  },

  // ------------------------------------------------------------- what do you do
  {
    key: 'what_you_do', where: 'family', stamp: 'THE CHILDREN', art: 'door', every: 60, weight: 1.5,
    cast: (c, p) => {
      const { w, rng } = c;
      if (!inLife(p)) return;
      const kid = pickFrom(c, kids(w, p).filter((k) => ageOf(w, k) >= 8 && ageOf(w, k) <= 13 && !marked(w, `whatdo:${k.id}`)));
      if (!kid) return;
      mark(w, `whatdo:${kid.id}`);
      return { kid: kid.id };
    },
    title: (c, x) => `${per(c, x.kid)!.first} asks a question`,
    text: (c, x) => {
      const k = per(c, x.kid)!;
      return `${catholic(me(c).heritage) ? 'The nuns' : 'The teacher'} had the children write about their ${me(c).sex === 'm' ? 'fathers\'' : 'mothers\''} work. ${k.first} sat at the kitchen table with ${his(k)} pencil for an hour and then came to find you. The other children's fathers are motormen and bakers and policemen. ${He(k)} wants to know what to write. ${He(k)} wants to know, really, and ${he(k)} is looking at you in a way you have not been looked at before.`;
    },
    options: () => [
      opt('lie', '"Write that I am in the restaurant supply business."', 'What every father on the avenue says. One day it will stop working.'),
      opt('half', '"Write that I help people who have nowhere else to go."', 'Half true. The nuns will raise an eyebrow.'),
      opt('truth', '"Close the door. I will tell you some of it."', 'Too young, the old women would say. But the child will hear it from somebody.'),
    ],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      if (k === 'lie') return `${kid.first} wrote two pages about restaurant supplies and got a gold star. Years later ${he(kid)} will find the composition in a box and laugh until ${he(kid)} has to sit down, and then stop laughing.`;
      if (k === 'half') { esteem(w, kid, p, 'stood_up', 6); return `${kid.first} wrote that ${his(kid)} father helps people who have nowhere else to go. ${catholic(p.heritage) ? 'Sister Agnes' : 'Miss Agnew'} read it aloud to the class, and then sat for a while at her desk with the paper in her hand, looking out of the window.`; }
      bond(w, kid, p, 'told_truth', 14);
      if (kid.sex === 'm' && kid.skills.nerve < 18) kid.skills.nerve += 1;
      return `You told ${him(kid)} the truth, the parts a child can carry: that there are laws, and there are other laws, and that the family lives by the second kind. ${He(kid)} listened very carefully and asked one question, which was whether you had ever been afraid. You said yes. ${He(kid)} wrote about the restaurant supply business.`;
    },
  },

  // ------------------------------------------------------------- the box in the closet
  {
    key: 'gun_found', where: 'family', stamp: 'AT HOME', art: 'door', every: 60, weight: (c, p) => (spouseOf(c.w, p) && inLife(p) ? 1.2 : 0),
    cast: (c, p) => { const sp = spouseOf(c.w, p); if (!sp || !inLife(p)) return; return { wife: sp.id, v: variant(c, 2), cost: price(c.w, 500) }; },
    title: (c, x) => `${per(c, x.wife)!.first} found something`,
    text: (c, x) => {
      const sp = per(c, x.wife)!, cost = Number(x.cost);
      return vary(x, [
        `${sp.first} was getting down the Christmas ornaments and found the pistol in the box with the angel for the top of the tree. ${He(sp)} put it on the kitchen table, on a dish towel, the way you would put down something dead. The children are at school. ${He(sp)} wants it out of the house, and ${he(sp)} wants to know why it was in the box with the angel.`,
        `${sp.first} found the money: ${money(cost * 8)} in a coffee can behind the boiler, in bills that smell of somebody else's cellar. ${He(sp)} has not counted it. ${He(sp)} would like to know whose it is, and whether the men who own it know where the boiler is.`,
      ]);
    },
    options: () => [
      opt('move', '"You are right. It goes to the club tonight."', 'The house stays clean. You keep less near you.'),
      opt('keep', '"It stays. It\'s there to protect you and the kids."', 'You keep it close, and the house gets quieter.'),
      opt('show', '"Then you had better learn how to use it."', 'An unusual answer. Some wives in this life have been very glad of it.'),
    ],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), sp = per(c, x.wife);
      if (!sp || !isAlive(sp)) return;
      if (k === 'move') { bond(w, sp, p, 'listened', 10); return `It went to the club that night, in a paper bag. ${sp.first} washed the dish towel twice. The angel went on top of the tree as usual, and nobody else in the family ever knew.`; }
      if (k === 'keep') { dread(w, sp, p, 'frightened_me', 8); return `${sp.first} looked at you the way you look at a bill you cannot pay, and then put it back in the box, under the angel, ${him(sp)}self. Every Christmas since, ${he(sp)} has been the one to get the ornaments down. ${He(sp)} does not let the children help.`; }
      sp.skills.nerve = Math.min(20, sp.skills.nerve + 3); bond(w, sp, p, 'trusted_me', 12);
      return `You took ${him(sp)} out to the marshes past the airfield on a Sunday and set up bottles on a fence. ${sp.first} hit four out of six, and then put the gun down and laughed, and then cried, and then hit six out of six. You are afraid of ${him(sp)} now, and you like it.`;
    },
  },

  // ------------------------------------------------------------- the runaway
  {
    key: 'runaway', where: 'family', stamp: 'THE CHILDREN', art: 'car', every: 36, weight: 1,
    cast: (c, p) => {
      const { w, rng } = c;
      const kid = pickFrom(c, kids(w, p).filter((k) => ageOf(w, k) >= 14 && ageOf(w, k) <= 17 && !isJailed(w, k) && !marked(w, `ran:${k.id}`)));
      if (!kid) return;
      mark(w, `ran:${kid.id}`);
      return { kid: kid.id, city: rng.pick(['Chicago', 'Philadelphia', 'Miami', 'Boston', 'New Orleans', 'California']) };
    },
    title: (c, x) => `${per(c, x.kid)!.first} is gone`,
    text: (c, x) => {
      const k = per(c, x.kid)!;
      return `${k.first}'s bed was not slept in. ${His(k)} savings tin is empty and ${his(k)} good shoes are gone. A boy on the stoop says ${he(k)} was talking about ${String(x.city)}. The bus left at six this morning. You have friends in ${String(x.city)}; friends of friends, anyway. They would find ${him(k)} by tonight.`;
    },
    options: () => [
      opt('find', '"Call our friends there. Bring the child home."', 'Fast and sure. The child will know who found them, and how.'),
      opt('self', '"I will go myself."', 'You get on the next bus. The business waits for you.'),
      opt('let', '"Let them go. They will come back when they are hungry."', 'Maybe. Maybe not.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), kid = per(c, x.kid);
      if (!kid || !isAlive(kid)) return;
      const city = String(x.city);
      if (k === 'find') { slight(w, kid, p, 'forbade', 10); return `By nine that night two men in good coats were sitting on either side of ${kid.first} in a bus station in ${city}, very politely. ${He(kid)} was home by morning. ${He(kid)} has not run again. ${He(kid)} has not forgiven the two men in good coats, either, or the man who sent them.`; }
      if (k === 'self') { bond(w, kid, p, 'was_there', 18); standing(p, -2); return `You found ${him(kid)} in ${city} on the second day, in a diner, counting ${his(kid)} money. You did not shout. You sat down and ordered two pieces of pie and asked what ${he(kid)} was running from. ${He(kid)} told you. You came home together on the train, and talked the whole way.`; }
      if (rng.chance(0.6)) return `${kid.first} came home eleven days later, thinner, and strolled in during dinner and sat down at ${his(kid)} place like ${he(kid)} had been to the store. Nobody said anything. ${gran(p.heritage)} put a plate in front of ${him(kid)}.`;
      wound(w, kid, p, 'not_there', 12);
      return `${kid.first} did not come back for a year. A postcard came at ${feastDay(p.heritage)}, from ${city}, with no return address: ${he(kid)} is working, ${he(kid)} is fine, ${he(kid)} is sorry. When ${he(kid)} did come home, ${he(kid)} was taller and polite, the way a guest is polite. ${spouseOf(w, p)?.first ?? 'Somebody'} still keeps the postcard on the icebox under a magnet.`;
    },
  },
]);

function free(c: Ctx, p: Person) { return !isJailed(c.w, p); }
void made; void bossOf; void first;
