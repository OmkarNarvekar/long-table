// The letters the century puts on the player's desk: the Navy, the draft board, the island, a subpoena, a burned building.
import { dayOf, YEAR } from '../../calendar';
import { ISLAND, SUMMIT_TOWN, stanceOf } from '../../data/eras';
import { NotePart, ReasonPart, SumPart } from '../../directors/parts';
import { ensureEras, sellDeeds } from '../../eras';
import { addHeat } from '../../law';
import { members } from '../../outfits';
import { jail } from '../../prison';
import { seatsOf } from '../../seats';
import { capoOf, bossOf } from '../../stories/kit';
import type { Outfit } from '../../types';
import { chron, has, P, type Ctx } from '../../world';
import { he, his, him, He, nm } from '../../text';
import { EVENT, Offer } from '../formula';
import { Bond, Esteem, Owes } from '../results';
import type { Stage } from '../stage';
import { Found, Given, era } from './kit';

const outfitOf = (c: Ctx): Outfit | undefined => { const p = c.w.people[c.w.player.charId]; return p && p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const ledger = (c: Ctx, line: string, amount: number) => { (c.w.ledger ??= []).push({ day: c.w.day, line, amount }); };
const exempt = (c: Ctx) => { const o = outfitOf(c), st = ensureEras(c.w); return !!(o && stanceOf(st.key, st.stance[o.id])?.exempt); };
const mother = () => new Found(({ w }) => P(w, w.people[w.player.charId].mother));
const wife = () => new Found(({ w }) => P(w, w.people[w.player.charId].spouse));
const poor = (n: number) => (s: Stage) => (s.you.wealth >= n ? undefined : 'You do not have it');

// ---------------------------------------------------------------- the war

const navy = era('THE NAVY', 'piers')('navy_deal', {
  needs: ['people of his own'],
  formula: new Offer('who'),
  cast: { o: new NotePart(() => -1), who: new Given({ sex: 'm', optional: true }) },
  title: `A lieutenant commander`,
  words: `[who? {who.full}|A man] is in a naval officer's uniform, with a civilian overcoat over it so nobody will see the buttons. He is waiting in the back room of the club, drinking your coffee. He is from Naval Intelligence, and he is the politest man you have ever met. There have been fires on the piers, and a ship burned at its moorings in the harbour. The Navy would like the waterfront quiet for the duration: no sabotage, no strikes, longshoremen who keep their eyes open and tell the Navy what they see. He does not say what the government would give in return. He looks at your hat, and at the door, and at the ashtray.`,
  answers: {
    yes: {
      is: 'take', say: `"Tell the commander the waterfront is his."`, hint: `Nothing burns on your piers. The federal government looks the other way while the war lasts, the docks pay a little more, and the Navy may remember a man of yours who is inside.`,
      does: [new Owes('who', 'favour', 14), (s) => {
        const { w } = s, o = w.outfits[s.n('o')]; if (!o) return;
        const who = P(w, Number(s.x.who) || undefined), p = s.you;
        ensureEras(w).navy = o.id; p.rep.cunning = Math.min(100, p.rep.cunning + 4);
        chron(w, { kind: 'era', head: 'The Navy\'s waterfront', text: `${who ? `Lieutenant Commander ${nm(who)}` : 'A lieutenant commander'} from Naval Intelligence met ${nm(p)} in the back room of a club in Kingsferry. After that nothing burned on the piers of ${o.name}, and a great many longshoremen kept their eyes open for the Navy.`, people: [p.id], houses: [p.houseId], weight: 3, public: false });
      }],
      ends: `The commander shook your hand at the door and said his superiors would be grateful. His palm was dry as a biscuit. Nobody wrote anything down, and everybody remembered.`,
    },
    no: {
      is: 'refuse', say: `"We do not work for the government."`, hint: `Your pride intact, and the waterfront your own business.`,
      does: [(s) => { if (s.w.outfits[s.n('o')]) s.you.rep.honour = Math.min(100, s.you.rep.honour + 2); }],
      ends: `The commander put his hat on and went out the back way, past the kitchen, past a cook who pretended to be asleep. Somebody else will keep the waterfront quiet, and the Navy will owe them instead.`,
    },
  },
  auto: 'yes',
});

const draft = era('THE DRAFT BOARD', 'paper')('draft_notice', {
  formula: EVENT,
  cast: {
    ma: mother(),
    capo: new Found(({ w }) => capoOf(w, w.people[w.player.charId])),
    exempt: new ReasonPart({ yes: (c) => exempt(c) }, true),
  },
  title: `A letter from the draft board`,
  words: `The envelope is on the kitchen table when you come home, propped against the sugar bowl where [a mother living? your mother|somebody] put it, with a saint's card on top as if that would help. You are to report for a physical examination at the armory on Bedford Rise. Half the young men at the club got the same letter this week, and none of them can talk about anything else. [exempt? The family has let it be known it has a doctor for this kind of thing.|Some of them are already talking about which doctors can be talked to, and for how much, and whether the one on Mulberry Wards has a cousin.]`,
  answers: {
    serve: {
      say: `"Go. It is your country too."`, hint: `You are gone until the war ends[people of his own?, and your people mind your affairs as best they can|]. Not everybody comes back. The men who do are looked at differently.`,
      does: [(s) => {
        const { w, rng } = s, p = s.you, st = ensureEras(w);
        const until = dayOf(1945, 9) + rng.int(0, 120);
        p.away = { since: w.day, until, why: 'the war', where: rng.pick(['the Pacific', 'Italy', 'France', 'the Navy', 'the Eighth Air Force', 'North Africa']) };
        if (rng.chance(0.04)) p.away.dies = w.day + rng.int(200, until - w.day - 30);
        for (const v of w.venues) if (v.manager === p.id) v.manager = undefined;
        (st.away ??= []).push(p.id);
        w.metrics.drafted++;
        p.rep.honour = Math.min(100, p.rep.honour + 6);
      }],
      ends: `You went to the induction centre on a Monday with a paper bag of [a mother living? your mother's sandwiches|sandwiches], enough for a battalion. [a capo over him? {capo.name} said {capo.he} would keep your chair warm, and slipped you twenty dollars for the road, and told you not to be a hero.] The city will go on without you for a while, and you will hear about it in letters.`,
    },
    doctor: {
      say: [['!exempt', `"See the doctor on Mulberry Wards who owes the family." ($300)`], ['exempt', `"See the doctor on Mulberry Wards who owes the family."`]],
      hint: `A heart murmur nobody ever heard before. You stay. Some people will remember that you stayed.`,
      does: [(s) => { if (!exempt(s.c)) { s.you.wealth -= 300; ledger(s.c, 'a doctor on Mulberry Wards', -300); } s.you.rep.honour = Math.max(-100, s.you.rep.honour - 2); }],
      ends: `The doctor listened to your chest for a long time, wrote something on a form, and wished you luck with your heart, which you had never been told about. You are 4-F. [a mother living? Your mother lit a candle and did not meet your eye. Some of the mothers on the block will not look at her in church.|Some of the mothers on the block will not look at you in church.]`,
    },
    yard: {
      say: `"A union card, and a job at the Navy Yard."`, hint: `Essential war work. You stay, and you work for it.`,
      does: [(s) => { s.you.standing += 1; }],
      ends: `You have a union card and a job at the Navy Yard, loading things that explode, in a hat that does not fit. The foreman knows who sent you, and does not ask you to work very hard, and has asked about a favour for his brother-in-law.`,
    },
    run: {
      say: `"Disappear until it blows over."`, hint: `The Bureau hunts men who do not answer their draft letters. Heat, and a hard road if they find you.`,
      does: [(s) => { addHeat(s.you, 30); s.you.hiding = s.w.day + Math.round(2 * YEAR); }],
      ends: `You moved into a room over a garage in Ashgrove under your cousin's name. [a mother living? Twice a week a man from the Bureau knocks on your mother's door and asks where you are, and twice a week she gives him coffee and a long story about her feet.]`,
    },
  },
  auto: 'doctor',
}, {
  shut: {
    doctor: (s) => (s.you.wealth >= (exempt(s.c) ? 0 : 300) ? undefined : 'You do not have it'),
    yard: (s) => {
      const o = outfitOf(s.c), st = ensureEras(s.w);
      const union = !!o && (seatsOf(s.w).some((q) => q.kind === 'union' && q.payroll[o.id] !== undefined) || st.navy === o.id || exempt(s.c));
      return union ? undefined : 'The family has no friends in the union';
    },
  },
});

const home = era('HOME', 'piers')('home_from_war', {
  formula: EVENT, overseas: true,
  cast: {
    where: new NotePart(() => 'the war'),
    ma: mother(),
    boss: new Found(({ w }) => bossOf(w, w.people[w.player.charId])),
  },
  title: `Home`,
  words: `The troopship came into the harbour at dawn, past the piers you used to know by name. You have been away in {where}. The city looks smaller, and louder, and exactly the same, and the first thing you smell is frying onions. [in the life? Somebody from the club is waiting at the bottom of the gangway, with a car.|Nobody is waiting at the bottom of the gangway.]`,
  answers: {
    boss: {
      if: 'boss', say: `"Take me to see the boss."`, hint: `[a mother living? Before your mother, before anybody.|Before anybody.] The boss will remember it.`,
      does: [(s) => { s.you.rep.honour = Math.min(100, s.you.rep.honour + 4); }],
      goes: [
        {
          when: 'boss', does: [(s) => { s.you.standing += 6; }, new Esteem('boss', 'kicked_up', 10)],
          ends: `{boss} stood up when you came in, which {boss.he} does not do for many men, and held your face in both hands, and looked at it like a {boss.man} checking fruit. "Now," {boss.he} said, "we find you something to do. You are too skinny."`,
        },
        {
          does: [new Bond('ma', 'came_home', 15)],
          ends: `[ma? {ma} did not say anything at all for the first hour. {ma.He} just kept putting food in front of you, and a plate of cutlets, and another, and when you said you were full {ma.he} cried.|The apartment was very quiet. You sat in your father's chair until it got dark.]`,
        },
      ],
    },
    home: {
      say: `"Take me home."`, hint: `[a mother living? Your mother has been cooking for three days.|]`,
      does: [(s) => { s.you.rep.honour = Math.min(100, s.you.rep.honour + 4); }, new Bond('ma', 'came_home', 15)],
      ends: `[ma? {ma} did not say anything at all for the first hour. {ma.He} just kept putting food in front of you, and a plate of cutlets, and another, and when you said you were full {ma.he} cried.|The apartment was very quiet. You sat in your father's chair until it got dark.]`,
    },
    bar: {
      say: `"Take me to a bar, and leave me there."`, hint: `You have earned a drink. Some men never stop.`,
      does: [(s) => { s.you.rep.honour = Math.min(100, s.you.rep.honour + 4); if (!has(s.you, 'drinker') && s.rng.chance(0.4)) s.you.traits.push('drinker'); }],
      ends: `You drank until the bartender stopped charging you, and then until he stopped talking to you, and then until a man you did not know told you the war was over, and you said you knew. It was a long time before you went home.`,
    },
  },
  auto: 'home',
});

// ---------------------------------------------------------------- upstate, and in front of the committee

const summit = era('AN INVITATION', 'car')('summit_invite', {
  formula: EVENT,
  cast: { wife: wife(), ub: new Given({ optional: true }) },
  title: `An invitation to ${SUMMIT_TOWN}`,
  words: `A man drives down from upstate with a message for you and nobody else: there is to be a meeting next month at a country house in ${SUMMIT_TOWN}, two hours north, of the men who sit at the long tables in every city in the country. There will be a barbecue, with a band, and a man who does something with a pig. Every family that matters will be there, and every family that matters will notice who is not.`,
  answers: {
    go: {
      say: `"I will be there."`, hint: `Your seat at the table of the whole country. A great many cars, in one small place.`,
      does: [(s) => { (ensureEras(s.w).summit ??= []).push(s.you.id); }],
      ends: [
        [['wife', 'a man'], `You had your good suit pressed, and your good shoes, and your {wife.wife} took one look and made you change the tie.`],
        [['wife', '!a man'], `You had your good suit pressed, and your good shoes, and your {wife.wife} took one look and made you change the hat.`],
        ['!wife', `You had your good suit pressed, and your good shoes.`],
      ],
    },
    send: {
      say: `"Send the underboss. I am needed here."`, hint: `The family is represented, and you are not on any roads.`,
      does: [(s) => {
        const st = ensureEras(s.w), o = outfitOf(s.c); st.summit ??= [];
        const ub = o ? members(s.w, o).find((m) => m.rank === 'underboss') : undefined;
        if (ub) { st.summit.push(ub.id); s.x.ub = ub.id; }
      }],
      ends: `[ub? {ub} had {ub.his} good suit pressed.|There is nobody to send. The family will not be there.]`,
    },
    stay: {
      say: `"Not this year. Something about it smells."`, hint: `The others will notice. Perhaps you will be glad they did.`,
      does: [(s) => { ensureEras(s.w).summit ??= []; s.you.standing = Math.max(0, s.you.standing - 2); }],
      ends: `You sent your regrets, and a case of wine for the host, and a note that said your stomach was bad. Nobody believed the stomach.`,
    },
  },
  auto: 'go',
});

const subpoena = era('A SUBPOENA', 'court')('subpoena', {
  formula: EVENT,
  title: `A subpoena`,
  words: `A marshal stops you outside the barber's and hands you an envelope with the seal of the United States Senate on it. A committee would like you to appear in front of it next month and answer questions about the organisation it believes you belong to. There will be television cameras. Your lawyer has seen the list of questions, and has gone a colour, and wants a drink first, and would like you to read it sitting down.`,
  answers: {
    fifth: {
      say: `"I take the Fifth. Every question."`, hint: `The whole country watches you refuse to answer. Heat, and a name everybody knows.`,
      does: [(s) => {
        const { w, rng } = s, p = s.you;
        addHeat(p, 15); p.rep.menace = Math.min(100, p.rep.menace + 5); p.rep.honour = Math.min(100, p.rep.honour + 2);
        chron(w, { kind: 'hearings', text: `${nm(p)} sat in front of the committee for two days and refused to answer ${rng.int(30, 140)} questions. The cameras showed only ${his(p)} hands, folded, and the newspapers made a great deal of the hands.`, people: [p.id], houses: [p.houseId], weight: 3, public: true });
      }],
      ends: `Two days of the same sentence, into a microphone, under hot lights. By the second afternoon the senators had stopped looking at you. The country had not.`,
    },
    lie: {
      say: `"I answer. I never heard of any such thing."`, hint: `If you lie well, the senators look foolish. If not, perjury.`,
      goes: [
        {
          odds: (s) => 0.3 + (10 - Math.min(18, s.you.skills.cunning)) * 0.02,
          does: [(s) => { const p = s.you; jail(s.c, p, 2, 'perjury'); chron(s.w, { kind: 'hearings', text: `${nm(p)} told a Senate committee that ${he(p)} had never heard of any such organisation. Three of its members testified the following month that they had heard of ${him(p)}. ${He(p)} was charged with perjury.`, people: [p.id], houses: [p.houseId], weight: 3, public: true }); }],
          ends: `Three men you knew testified the following month. The perjury charge came by registered mail.`,
        },
        {
          does: [(s) => { s.you.rep.cunning = Math.min(100, s.you.rep.cunning + 6); addHeat(s.you, 8); }],
          ends: `You told them you were in the olive oil business, and talked about olive oil until the chairman ran out of time. The senators looked foolish on the evening news. So, said your mother's cousin, did you, in a bad [a man? tie|hat]. The chairman has not forgotten the olive oil.`,
        },
      ],
    },
    doctor: {
      say: `"My heart is not good. My doctor will write to them." ($1,000)`, hint: `A doctor on Fifth Parade can describe a condition nobody has ever noticed. Senators are not fools.`,
      does: [(s) => { s.you.wealth -= 1000; ledger(s.c, 'a doctor on Fifth Parade', -1000); }],
      goes: [
        { odds: 0.3, does: [(s) => addHeat(s.you, 18)], ends: `The committee sent a marshal to check on your heart. The marshal found you at the track, at the rail, shouting at horse six, with a hot dog.` },
        { ends: `The committee accepted the doctor's letter, and sent its best wishes for your recovery.` },
      ],
    },
  },
  auto: 'fifth',
}, { shut: { doctor: poor(1000) } });

// ---------------------------------------------------------------- the island

const stake = (amount: number) => (s: Stage) => {
  s.you.wealth -= amount; s.you.island = amount; ensureEras(s.w).islandMan = Number(s.x.who) || undefined;
  ledger(s.c, `a piece of a casino on ${ISLAND}`, -amount); s.w.metrics.islandStakes++;
};
const SHOOK = `You shook his hand. The first envelope came the next month. He brought it himself, off the morning flight.`;
const islandOffer = era('AN OFFER', 'cards')('island_offer', {
  formula: new Offer('who'), waits: 90,
  cast: { who: new Given({ sex: 'm', optional: true }) },
  title: `A piece of ${ISLAND}`,
  words: `[who? {who.full} has a tan and a very good watch. {who.He}|A man with a tan and a very good watch] buys you a drink at the club, and then a second one, and calls you by your first name though you never told it to him. He is selling pieces of a casino on ${ISLAND}: the government there is friendly, the tourists come in on the morning flights, and the counting room pays its partners every month, in cash, cleaner than anything in New Harrow.`,
  answers: {
    big: { is: 'take', say: `"I will take a real piece." ($5,000)`, hint: `It pays a little every month, for as long as the island stays friendly.`, does: [new Esteem('who', 'favour', 5), stake(5000)], ends: SHOOK },
    small: { is: 'take', say: `"A small piece." ($2,500)`, hint: `Half the money, half the return, half the risk.`, does: [new Esteem('who', 'favour', 5), stake(2500)], ends: SHOOK },
    no: { is: 'refuse', say: `"I keep my money where I can see it."`, ends: `The man with the tan finished his drink and went to talk to somebody else.` },
  },
  auto: 'no',
}, { shut: { big: poor(5000), small: poor(2500) } });

const islandRumours = era('THE ISLAND', 'cards')('island_rumours', {
  formula: EVENT, waits: 45,
  cast: {
    man: new (class extends Found { holds() { return true; } })(({ w }) => P(w, ensureEras(w).islandMan), { sex: 'm' }),
    back: new SumPart(({ w }) => Math.round((w.people[w.player.charId].island ?? 0) * 0.7)),
  },
  title: `Rumours from the mountains`,
  words: `The envelopes from ${ISLAND} are still coming, but [man? {man.full}, who brings them,|the man who brings them] has stopped smiling. There are rebels in the mountains, he says, and nobody in the capital takes them seriously, and the men who own the casinos are moving their families to Miami. He could find a buyer for your piece, at a discount. He would not wait long to decide.`,
  answers: {
    sell: {
      say: `"Sell it." ({back})`, hint: `Seventy cents on the dollar, now.`,
      goes: [
        {
          when: (s) => !!s.you.island,
          does: [(s) => { const p = s.you, back = Math.round(p.island! * 0.7); p.wealth += back; p.island = undefined; ledger(s.c, `sold your piece of a casino on ${ISLAND}`, back); }],
          ends: `He found a buyer in a week: a dentist from Ohio in a short-sleeved shirt who had never been further south than Atlantic City, and who asked what the odds were on the roulette, and wrote the answer down.`,
        },
        { ends: `You let it ride.` },
      ],
    },
    hold: { say: `"Rebels. There are always rebels."`, hint: `The envelopes keep coming, until they do not.`, ends: `You let it ride.` },
  },
  auto: 'hold',
});

// ---------------------------------------------------------------- Northmoor

const deeds = (n: number) => (s: Stage) => {
  const { w } = s, p = s.you, st = ensureEras(w);
  const hood = w.hoods.find((h) => h.name === 'Mott Haven')?.id ?? 0;
  for (let i = 0; i < n; i++) (st.deeds ??= []).push({ owner: p.id, day: w.day, price: 1200, hood });
  p.wealth -= 1200 * n; ledger(s.c, `${n === 2 ? 'two burned buildings' : 'a burned building'} in Northmoor`, -1200 * n);
  w.metrics.deeds += n;
};
const northmoorOffer = era('AN OFFER', 'fire')('northmoor_offer', {
  formula: new Offer('who'), waits: 90,
  cast: { who: new Given({ sex: 'm', optional: true }), wife: wife() },
  title: `A building in Northmoor`,
  words: `[who? {who.full}|A landlord] has a nervous tic, a briefcase full of deeds and one shoe untied, and he wants out. He has a building on Brook Avenue that burned last spring: four walls, no roof, and the boys from the block using it at night. He will sign it over for the price of a used car. Everybody you know says the borough is finished.`,
  answers: {
    two: {
      is: 'take', say: `"I will take that one, and the one next to it." ($2,400)`, hint: `Two burned buildings in a borough everybody says is finished.`, does: [new Esteem('who', 'favour', 6), deeds(2)],
      ends: `You own two burned buildings on Brook Avenue. [wife? Your {wife.wife} asked you what on earth for, and you said it was an investment, and {wife.he} said so was {wife.his} sister's husband.]`,
    },
    one: {
      is: 'take', say: `"I will take the one." ($1,200)`, hint: `One burned building, and a long wait.`, does: [new Esteem('who', 'favour', 6), deeds(1)],
      ends: `You own a burned building on Brook Avenue. [wife? Your {wife.wife} asked you what on earth for, and you said it was an investment, and {wife.he} said so was {wife.his} sister's husband.]`,
    },
    no: { is: 'refuse', say: `"Northmoor is finished."`, ends: `[who? {who.full}|The landlord] went to see somebody else. Somebody else bought it.` },
  },
  auto: 'no',
}, { shut: { two: poor(2400), one: poor(1200) } });

const unsold = ({ w }: Ctx) => (ensureEras(w).deeds ?? []).filter((d) => d.sold === undefined);
const northmoorSale = era('AN OFFER', 'paper')('northmoor_sale', {
  formula: new Offer('who'), waits: 60,
  cast: {
    who: new Given({ sex: 'm', optional: true }),
    n: new NotePart((c) => unsold(c).length),
    offer: new SumPart((c) => unsold(c).reduce((t, d) => t + d.price * 24, 0)),
    total: new SumPart(() => 0),
  },
  title: `A developer`,
  words: `[who? {who.full}|A young man], from a development company in Battery Isle, in a suit that cost more than your first car and a haircut that cost more than the suit, wants to buy the whole block on Brook Avenue, including the [n:1? building|{n} buildings] you bought for the price of a car when Northmoor was burning. He has a number in mind. It is a very good number. He says the number will not be there forever, and you suspect he is lying.`,
  answers: {
    sell: {
      is: 'take', say: `"Sell." ({offer})`, hint: `Twenty-four times what you paid.`,
      does: [new Esteem('who', 'favour', 6), (s) => { s.x.total = sellDeeds(s.c, s.you, 24); }],
      ends: `{total}, clean, through a title company. The men who laughed at you in the Bad Years have stopped laughing. One of them called to ask about your health.`,
    },
    hold: { is: 'refuse', say: `"Not yet."`, hint: `The young man in the suit will be back, with a bigger number, or not at all.`, ends: `[who? {who.full}|The young man] left his card. You put it in the drawer with the deeds.` },
  },
  auto: 'sell',
});

export const TIMES_OF_WAR = [navy, draft, home, summit, subpoena, islandOffer, islandRumours, northmoorOffer, northmoorSale];
