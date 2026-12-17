// More to do with people than the first set of verbs: favours with a reason behind them, and (further down) the slice of life
// at home, the crew, and the quiet dealings between families. These extend the verbs in approaches.ts; nothing there imports this.
import type { Person } from './types';
import { age, has, houseMembers, isAlive, P, remember, skill } from './world';
import { doFavour, reconcile } from './acts';
import { grantFavour } from './favours';
import { addHeat as hoodHeat, moveSentiment } from './street';
import { first, nm } from './text';
import { clamp, enemyOf, VERBS, type Ap, type AX } from './approaches';

// ---------------------------------------------------------------- who needs what

const TOP = new Set(['boss', 'underboss', 'consigliere', 'capo']);
const OFFICIAL = new Set(['patrolman', 'detective', 'captain', 'official', 'judge', 'prosecutor', 'politician', 'wardheeler', 'warden', 'guard', 'agent']);
const SHOP = new Set(['shopkeeper', 'baker']);
const RENTERS = new Set(['shopkeeper', 'baker', 'dockworker', 'clerk', 'seamstress', 'teacher', 'unionman', 'runner']);

const top = (x: AX) => TOP.has(x.t.rank);
/** The price of a thing in the year it is asked for. */
const infl = (x: AX) => 1 + Math.max(0, x.yr - 1945) / 60;
const price = (x: AX, n: number) => Math.round((n * infl(x)) / 10) * 10;
const house = (x: AX): Person[] => houseMembers(x.w, x.t.houseId);

function hashOf(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Whether this man has this trouble just now. Troubles come and go with the season, not with the player's visits: the same
 *  man has the same trouble for six weeks, and then it is somebody else's turn. */
function stir(x: AX, key: string, pct: number): boolean {
  const n = Math.imul(x.t.id + 1, 2654435761) ^ hashOf(key) ^ Math.imul(Math.floor(x.w.day / 45) + 7, 40503);
  return (n >>> 0) % 100 < pct;
}

const inTrouble = (x: AX) => house(x).find((m) => m.id !== x.pl.id && !!m.inside);
const sickMember = (x: AX) => house(x).find((m) => m.health < 40);
const schoolChild = (x: AX) => house(x).find((m) => age(x.w, m) >= 8 && age(x.w, m) <= 17 && (m.role === 'child' || m.role === 'student'));
const bride = (x: AX) => house(x).find((m) => m.sex === 'f' && age(x.w, m) >= 18 && age(x.w, m) <= 27 && !isAlive(P(x.w, m.spouse)));
const lately = (x: AX) => [x.t.father, x.t.mother, x.t.spouse, ...x.t.children].map((id) => P(x.w, id)).find((m): m is Person => !!m && m.died !== undefined && x.w.day - m.died < 45);
const capHolds = (x: AX) => x.w.seats?.some((s) => s.kind === 'captain' && s.hoods.includes(x.t.hood) && x.o && s.payroll?.[x.o.id]) ?? false;

// ---------------------------------------------------------------- do them a favour

const favour = VERBS.find((v) => v.key === 'favour')!;
const old = new Map(favour.opts.map((o) => [o.key, o]));
const gate = (key: string, more: (x: AX) => boolean) => {
  const o = old.get(key);
  if (!o) return;
  const prev = o.show;
  o.show = (x) => (!prev || prev(x)) && more(x);
};

// the old ways, now for the people who could really use them
gate('loan', (x) => !top(x) && !OFFICIAL.has(x.t.role) && x.t.wealth < price(x, 300) && stir(x, 'loan', x.t.wealth < 60 ? 28 : 10));
gate('work', (x) => !top(x) && x.a <= 60 && stir(x, 'work', 14));
gate('landlord', (x) => !top(x) && x.t.rank !== 'soldier' && RENTERS.has(x.t.role) && x.t.wealth < price(x, 400) && stir(x, 'landlord', 12));
gate('precinct', (x) => !!inTrouble(x) || (x.t.heat ?? 0) >= 25);
gate('papers', (x) => !top(x) && (has(x.t, 'offtheboat') || stir(x, 'papers', 8)));
gate('hospital', (x) => { const m = P(x.w, x.t.mother); return !!m && m.health < 55; });

const mk = (o: Ap & { need: (x: AX) => boolean }): Ap => { const { need, ...ap } = o; const prev = ap.show; ap.show = (x) => need(x) && (!prev || prev(x)); return ap; };

const fresh: Ap[] = [
  mk({
    key: 'inspector', label: (x) => `Square the inspector ($${price(x, 120)})`, hint: 'The health man, the fire marshal, the building inspector: whoever has been writing them up. A word and an envelope.',
    cost: (x) => price(x, 120), stat: 'presence', odds: (x) => clamp(0.62 + (skill(x.pl, 'presence') - 8) * 0.03),
    need: (x) => SHOP.has(x.t.role) && !top(x) && stir(x, 'inspector', 14),
    run: (c, x, good) => {
      if (!good) { hoodHeat(c.w, x.t.hood, 3); return `The inspector wrote down the envelope, and your name, and what you said. ${first(x.t)}'s fine is double now.`; }
      doFavour(c, x.pl, x.t, 'small', 'squared an inspector');
      return `The inspector found nothing wrong with ${first(x.t)}'s ${x.t.role === 'baker' ? 'ovens' : 'shop'}, said so on paper, and asked for a loaf to take home. ${first(x.t)} is not a man who forgets a thing like that.`;
    },
  }),
  mk({
    key: 'supplier', label: 'Lean on the man who supplies them', hint: 'The flour man, the wholesaler, the one who raises the price every time the weather turns. Nerve.',
    stat: 'nerve', odds: (x) => clamp(0.55 + (skill(x.pl, 'nerve') - 8) * 0.04),
    need: (x) => SHOP.has(x.t.role) && !top(x) && stir(x, 'supplier', 12),
    run: (c, x, good) => {
      if (!good) { hoodHeat(c.w, x.t.hood, 4); x.pl.rep.menace = Math.max(0, x.pl.rep.menace - 1); return `The supplier has a cousin on the force and a brother-in-law at the Brewers. You were politely shown out, with a bag of pretzels for the road, and everyone on the avenue saw it.`; }
      doFavour(c, x.pl, x.t, 'small', 'leaned on a supplier');
      x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 1);
      return `The price went back to what it was before the war. ${first(x.t)} did not ask how. ${first(x.t)} sent over a box of ${x.t.role === 'baker' ? 'pastry' : 'cigars'} on Sunday, tied with string, enough for a wedding.`;
    },
  }),
  mk({
    key: 'protect', label: 'Have a man stand in their doorway for a week', hint: 'Kids from another street have been breaking things. Your people can be seen.', hours: 1,
    need: (x) => (SHOP.has(x.t.role) || x.t.role === 'seamstress') && !top(x) && !!x.o && stir(x, 'protect', 10),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'put a man in the doorway'); if (x.o) moveSentiment(c.w, x.t.hood, x.o.id, 2, 1); return `One of yours leaned on ${first(x.t)}'s doorframe for a week and ate an apple every morning, slowly, with a knife. The kids found somewhere else to be.`; },
  }),
  mk({
    key: 'lawyer', label: (x) => `A proper lawyer for ${first(inTrouble(x) ?? x.t)} ($${price(x, 500)})`, hint: 'Not the one the court gives you. A man who knows which judge, which week.',
    cost: (x) => price(x, 500),
    need: (x) => !!inTrouble(x),
    run: (c, x) => {
      const m = inTrouble(x)!;
      let more = '';
      if (m.inside && !m.inside.pretrial && m.inside.until - c.w.day > 90) { m.inside.until -= Math.min(m.inside.until - c.w.day - 60, c.rng.int(60, 200)); more = ` The appeal took months off the sentence.`; }
      grantFavour(c, x.pl, x.t, 'large', `got ${m.first} a proper lawyer`);
      x.pl.wealth += 150;
      return `${nm(m)} has a lawyer who wears a better suit than the judge, and knows it, and lets the judge know.${more} ${first(x.t)}'s house owes yours a great deal.`;
    },
  }),
  mk({
    key: 'school', label: (x) => `Pay for ${first(schoolChild(x) ?? x.t)}'s schooling ($${price(x, 150)})`, hint: 'The Brothers, or the good school across the river. A child who might do better than the street.',
    cost: (x) => price(x, 150),
    need: (x) => !!schoolChild(x) && x.t.wealth < price(x, 400) && stir(x, 'school', 18),
    run: (c, x) => {
      const m = schoolChild(x)!;
      doFavour(c, x.pl, x.t, 'small', 'paid for a child\'s schooling');
      if (c.rng.chance(0.5)) m.skills.acumen = Math.min(20, m.skills.acumen + 1);
      remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'paid_for_school', w: 12 * x.dim });
      return `${m.first} starts at the Brothers' school in September, in a jacket that was somebody else's and two sizes big. ${first(x.t)} did not say thank you. ${first(x.t)} looked at you for a long time, and went to find a dishcloth.`;
    },
  }),
  mk({
    key: 'dowry', label: (x) => `Help with ${first(bride(x) ?? x.t)}'s wedding ($${price(x, 350)})`, hint: 'The hall, the band, the dress. A family does not forget who paid for the cake.',
    cost: (x) => price(x, 350),
    need: (x) => !!bride(x) && x.t.wealth < price(x, 500) && stir(x, 'dowry', 14),
    run: (c, x) => { const b = bride(x)!; doFavour(c, x.pl, x.t, 'small', 'paid for a wedding'); return `The band was good, loud and a little flat. ${b.first}'s mother cried twice and then asked you to dance. Somebody will remember for years that your name was not on the invitation and your envelope was.`; },
  }),
  mk({
    key: 'funeral', label: (x) => `Pay for ${first(lately(x) ?? x.t)}'s funeral ($${price(x, 250)})`, hint: 'They are burying someone and cannot afford it. A man who does this is not forgotten.',
    cost: (x) => price(x, 250),
    need: (x) => !!lately(x) && x.t.wealth < price(x, 600),
    run: (c, x) => {
      const d = lately(x)!;
      doFavour(c, x.pl, x.t, 'small', `paid for ${d.first}'s funeral`);
      remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'paid_for_funeral', w: 22 * x.dim });
      return `The horses, the Mass, the flowers on the casket and the lunch afterward: all paid before ${first(x.t)} could ask the price. ${first(x.t)} took your hand in both of his and held it too long, and then kissed it, which was more than you wanted.`;
    },
  }),
  mk({
    key: 'specialist', label: (x) => `A specialist for ${first(sickMember(x) ?? x.t)} ($${price(x, 300)})`, hint: 'The good hospital, the doctor on the park side. Somebody in their house is not getting better.',
    cost: (x) => price(x, 300),
    need: (x) => !!sickMember(x),
    run: (c, x) => {
      const m = sickMember(x)!;
      m.health = Math.min(100, m.health + 15);
      doFavour(c, x.pl, x.t, 'small', `paid for a specialist for ${m.first}`);
      remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'paid_the_doctor', w: 16 * x.dim });
      return `The doctor on the park side came on a Tuesday and stayed two hours. ${m.first} is not cured. ${m.first} is better. ${first(x.t)} will say a rosary for you, and mean it.`;
    },
  }),
  mk({
    key: 'peace', label: (x) => `Broker a peace with ${first(enemyOf(x) ?? x.t)}`, hint: 'Sit the two of them down at your table. You will be owed by both if it holds, and blamed by both if it does not.',
    stat: 'presence', odds: (x) => clamp(0.4 + (skill(x.pl, 'presence') - 8) * 0.03 + (x.pl.standing - x.t.standing) / 150 + (has(x.t, 'forgiving') ? 0.1 : 0) - (has(x.t, 'vindictive') ? 0.15 : 0)),
    need: (x) => !!enemyOf(x) && !has(x.t, 'cruel'),
    run: (c, x, good) => {
      const e = enemyOf(x)!;
      if (!good) { remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'meddled', w: 6 }); remember(c.w, e.id, x.pl.id, { kind: 'slight', act: 'meddled', w: 6 }); return `You put ${first(x.t)} and ${first(e)} at the same table. It lasted until the coffee. Neither will thank you for trying.`; }
      reconcile(c, x.t, e, 'brokered');
      grantFavour(c, x.pl, x.t, 'large', `brokered a peace with ${nm(e)}`);
      remember(c.w, e.id, x.pl.id, { kind: 'debt', act: 'brokered_peace', w: 12 * x.dim });
      return `${first(x.t)} and ${first(e)} shook hands in front of you, which is more than either has done in years. It will hold as long as you are alive to remind them.`;
    },
  }),
  mk({
    key: 'ward', label: (x) => `Deliver your streets for ${first(x.t)} ($${price(x, 300)})`, hint: 'The ward, the block captains, a few envelopes and a lot of knocking on doors.',
    cost: (x) => price(x, 300), need: (x) => (x.t.role === 'politician' || x.t.role === 'wardheeler') && !!x.o && stir(x, 'ward', 25),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'large', 'delivered the ward'); if (x.o) moveSentiment(c.w, x.t.hood, x.o.id, 1, 0); return `On the night the ward came in for ${first(x.t)} by four hundred. Nobody asked where the extra four hundred had come from. ${first(x.t)} knows exactly.`; },
  }),
  mk({
    key: 'story', label: 'Hand them a story', hint: 'A quiet, true thing about somebody else, with nothing that points back to you.',
    need: (x) => (x.t.role === 'reporter' || x.t.role === 'editor') && stir(x, 'story', 22),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'gave a reporter a story'); return `It ran on page one under ${first(x.t)}'s name. ${first(x.t)} knows better than to ask where it came from, and will want to be asked again.`; },
  }),
  mk({
    key: 'transfer', label: 'A word for a transfer', hint: 'He is walking a beat he hates. Someone at the precinct could put him somewhere better.',
    need: (x) => (x.t.role === 'patrolman' || x.t.role === 'detective') && capHolds(x) && stir(x, 'transfer', 15),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'got a policeman a better post'); return `${first(x.t)} starts Monday somewhere with a desk and a window. ${first(x.t)} will take your call from now on, and only yours.`; },
  }),
  mk({
    key: 'roof', label: (x) => `Pay for the parish roof ($${price(x, 400)})`, hint: 'The church leaks onto the altar every time it rains. A priest remembers who fixed it.',
    cost: (x) => price(x, 400), need: (x) => (x.t.role === 'priest' || x.t.role === 'bishop') && stir(x, 'roof', 25),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'paid for the church roof'); if (x.o) moveSentiment(c.w, x.t.hood, x.o.id, 3, 0); return `The roof was done by the feast. Father ${x.t.last} mentioned you from the pulpit, without a name, and the whole parish turned to look.`; },
  }),
  mk({
    key: 'retainer', label: 'Send them a client', hint: 'A man in trouble who needs a lawyer who can be trusted. A lawyer eats on clients.',
    need: (x) => x.t.role === 'lawyer' && stir(x, 'retainer', 15),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'sent a lawyer a client'); return `${first(x.t)} took the case and billed it twice. ${first(x.t)} is aware of what ${first(x.t)} owes you, and also of what you know.`; },
  }),
  mk({
    key: 'hiring', label: 'A word with the hiring boss', hint: 'The piers hire at six in the morning and not everyone is picked. A word and a name on the list.',
    need: (x) => (x.t.role === 'dockworker' || x.t.role === 'unionman') && !top(x) && stir(x, 'hiring', 14),
    run: (c, x) => { doFavour(c, x.pl, x.t, 'small', 'got a man on the hiring list'); return `${first(x.t)} was called out at six on Monday and every Monday after. ${first(x.t)}'s wife sent a cake to your mother.`; },
  }),
];
favour.opts = [...favour.opts, ...fresh];

// a good turn is not done twice in a row, and a house that already owes you three times is owed, not added to
const coolKey = (x: AX) => `fav:${x.t.id}`;
favour.block = (x) => {
  if ((x.w.player.cool?.[coolKey(x)] ?? 0) > x.w.day) return 'You did them a good turn not long ago. Do it again so soon and it looks like charity, or a hook.';
  if (x.owed.filter((f) => f.status === 'open').length >= 3) return 'Their house already owes yours three times over. Time to collect, not to add.';
  return undefined;
};
for (const ap of favour.opts) {
  const run = ap.run;
  ap.run = (c, x, good) => {
    const out = run(c, x, good);
    const cool = (c.w.player.cool ??= {});
    cool[coolKey(x)] = c.w.day + (good ? 100 : 30);
    if (Object.keys(cool).length > 250) for (const [k, d] of Object.entries(cool)) if (d <= c.w.day) delete cool[k];
    return out;
  };
}
favour.hint = 'Somebody with a real trouble, and you in a position to fix it. Their family will owe yours; debts outlive people.';
