// Letters the century puts on the player's desk: the new times and how to meet them, the draft board, the Navy's
// lieutenant commander, an invitation upstate, a subpoena, a piece of a casino, a burned building for the price of a
// car. Registered with the event system at startup (see wire.ts).
import { dayOf, YEAR } from './calendar';
import { ERA, ISLAND, SUMMIT_TOWN, stanceOf } from './data/eras';
import type { Delegation, EraKey, Outfit } from './types';
import { chron, has, isAlive, loyalty, P, remember, type Ctx } from './world';
import { evMonth, evOpt as opt, type EventCtx, type EventSpec } from './events';
import { first, He, him, his, nm } from './text';
import { members } from './outfits';
import { addHeat } from './law';
import { jail } from './prison';
import { ensureEras, sellDeeds, setStance, stanceScores } from './eras';
import { seatsOf } from './seats';

type X = EventCtx;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const outfitOf = (c: Ctx): Outfit | undefined => { const p = me(c); return p && p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const off = (key: string, label: string, hint: string | undefined, why: string | undefined) => ({ ...opt(key, label, hint, why), off: !!why });
const senior = (c: Ctx) => ['underboss', 'consigliere', 'capo'].includes(me(c)?.rank ?? '');
const isBoss = (c: Ctx) => { const p = me(c); const o = outfitOf(c); return !!p && !!o && o.boss === p.id; };
/** The person the letter is about, by name; or the words for him, if there was nobody to be had. */
const whoOr = (c: Ctx, x: X, plain: string) => { const p = P(c.w, x.who === '' ? undefined : Number(x.who)); return p ? nm(p) : plain; };
/** And he remembers it. */
const owe = (c: Ctx, x: X, kind: 'debt' | 'esteem', act: string, n: number) => { const p = P(c.w, x.who === '' ? undefined : Number(x.who)); if (p && isAlive(p)) remember(c.w, p.id, me(c).id, { kind, act, w: n }); };
/** The man who sold him a piece of the island, and brings the envelopes. */
const islandMan = (c: Ctx) => { const p = P(c.w, ensureEras(c.w).islandMan); return p && isAlive(p) ? `${nm(p)}, who brings them,` : 'the man who brings them'; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ledger = (c: Ctx, line: string, amount: number) => { (c.w.ledger ??= []).push({ day: c.w.day, line, amount }); };

export const ERA_LETTERS: Record<string, EventSpec> = {
  era_turn: {
    title: (_c, x) => ERA[x.era as EraKey].name,
    text: (c, x) => {
      const e = ERA[x.era as EraKey];
      const p = me(c); const o = outfitOf(c); const boss = o ? P(c.w, o.boss) : undefined;
      const now = o ? stanceOf(e.key, ensureEras(c.w).stance[o.id]) : undefined;
      const close = !o ? 'You have nobody to ask what it means, and nobody to answer to. That is its own kind of freedom.'
        : isBoss(c) ? `${e.ask} They are waiting for you.`
          : senior(c) && boss ? `${nm(boss)} has asked the men at the table what they think. ${He(boss)} will decide, but ${he(boss)} is asking.`
            : boss && now ? `At the club they say ${nm(boss)} has already decided: ${now.short}. Nobody asked you. Nobody asks associates.` : e.ask;
      void p;
      return `${evMonth(c)}. ${e.chapter}\n\n${e.changes.join(' ')}\n\n${close}`;
    },
    options: (c, x) => {
      const e = ERA[x.era as EraKey]; const o = outfitOf(c);
      if (o && isBoss(c)) return e.stances.map((s) => opt(s.key, s.label, s.hint));
      if (o && senior(c)) return [...e.stances.map((s) => opt(`advise_${s.key}`, s.label, s.hint)), opt('silent', 'Say nothing. It is his decision.')];
      return [opt('ok', 'Go on')];
    },
    auto: (c, x) => { const o = outfitOf(c); const st = ensureEras(c.w); return o && isBoss(c) ? (st.stance[o.id] ?? ERA[x.era as EraKey].stances[0].key) : senior(c) ? 'silent' : 'ok'; },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const e = ERA[x.era as EraKey]; const o = outfitOf(c); const p = me(c);
      if (!o || ensureEras(w).key !== e.key) return;
      const st = ensureEras(w);
      if (isBoss(c)) {
        const s = e.stances.find((y) => y.key === k);
        if (!s) return;
        setStance(c, o, s, 'player');
        // the men who would have chosen otherwise
        const top = stanceScores(w, o)[0]?.s;
        if (top && top.key !== s.key) for (const m of members(w, o)) if ((m.rank === 'capo' || m.rank === 'underboss') && m.id !== p.id && rng.chance(0.25)) remember(w, m.id, p.id, { kind: 'slight', act: 'overruled', w: 4 });
        return `${s.news.replace('{o}', cap(o.name))}${s.misread ? ' Some of the younger men did not look up from their plates.' : ''}`;
      }
      if (k.startsWith('advise_')) {
        const s = e.stances.find((y) => y.key === k.slice(7));
        const boss = P(w, o.boss);
        if (!s || !boss) return;
        const current = st.stance[o.id];
        if (current === s.key) { p.standing += 2; remember(w, boss.id, p.id, { kind: 'esteem', act: 'listened', w: 6 }); return `${first(boss)} had already decided the same thing, and said so, and told the whole table you had a head on your shoulders. ${He(boss)} will remember that you saw it too.`; }
        const listens = 0.25 + Math.max(0, loyalty(w, boss.id, p.id)) / 150 + p.standing / 300 + (has(boss, 'proud') ? -0.15 : 0) + (has(boss, 'oldschool') && s.misread ? 0.1 : 0);
        if (rng.chance(listens)) {
          setStance(c, o, s, 'advice');
          p.standing += 4;
          remember(w, boss.id, p.id, { kind: 'esteem', act: 'listened', w: 8 });
          return `${first(boss)} listened. The next week the whole family knew: ${s.short}. ${s.news.replace('{o}', cap(o.name))}`;
        }
        const now = stanceOf(e.key, current);
        return `${first(boss)} heard you out, thanked you, and did what ${he(boss)} had already decided${now ? `: ${now.short}` : ''}. ${He(boss)} patted your arm on the way out, the way you pat a dog who has brought you the wrong stick. Nobody at the table mentioned it again.`;
      }
      return '';
    },
  },

  navy_deal: {
    title: () => 'A lieutenant commander',
    text: (c, x) => `${evMonth(c)}. ${whoOr(c, x, 'A man')} is in a naval officer's uniform, with a civilian overcoat over it so nobody will see the buttons. He is waiting in the back room of the club, drinking your coffee. He is from Naval Intelligence, and he is the politest man you have ever met. There have been fires on the piers, and a ship burned at its moorings in the harbour. The Navy would like the waterfront quiet for the duration: no sabotage, no strikes, longshoremen who keep their eyes open and tell the Navy what they see. He does not say what the government would give in return. He looks at your hat, and at the door, and at the ashtray.`,
    options: () => [
      opt('yes', '"Tell the commander the waterfront is his."', 'Nothing burns on your piers. The federal government looks the other way while the war lasts, the docks pay a little more, and the Navy may remember a man of yours who is inside.'),
      opt('no', '"We do not work for the government."', 'Your pride intact, and the waterfront your own business.'),
    ],
    auto: () => 'yes',
    resolve: (c, x, k) => {
      const st = ensureEras(c.w); const o = c.w.outfits[Number(x.o)];
      if (!o) return;
      if (k === 'yes') { st.navy = o.id; owe(c, x, 'debt', 'favour', 14); me(c).rep.cunning = Math.min(100, me(c).rep.cunning + 4); chron(c.w, { kind: 'era', head: 'The Navy\'s waterfront', text: `${P(c.w, x.who === '' ? undefined : Number(x.who)) ? `Lieutenant Commander ${nm(P(c.w, x.who === '' ? undefined : Number(x.who))!)}` : 'A lieutenant commander'} from Naval Intelligence met ${nm(me(c))} in the back room of a club in Kingsferry. After that nothing burned on the piers of ${o.name}, and a great many longshoremen kept their eyes open for the Navy.`, people: [me(c).id], houses: [me(c).houseId], weight: 3, public: false }); return 'The commander shook your hand at the door and said his superiors would be grateful. His palm was dry as a biscuit. Nobody wrote anything down, and everybody remembered.'; }
      me(c).rep.honour = Math.min(100, me(c).rep.honour + 2);
      return 'The commander put his hat on and went out the back way, past the kitchen, past a cook who pretended to be asleep. Somebody else will keep the waterfront quiet, and the Navy will owe them instead.';
    },
  },

  draft_notice: {
    title: () => 'A letter from the draft board',
    text: (c) => {
      const o = outfitOf(c); const st = ensureEras(c.w);
      const exempt = o && stanceOf(st.key, st.stance[o.id])?.exempt;
      return `${evMonth(c)}. The envelope is on the kitchen table when you come home, propped against the sugar bowl where your mother put it, with a saint's card on top as if that would help. You are to report for a physical examination at the armory on Bedford Rise. Half the young men at the club got the same letter this week, and none of them can talk about anything else. ${exempt ? 'The family has let it be known it has a doctor for this kind of thing.' : 'Some of them are already talking about which doctors can be talked to, and for how much, and whether the one on Mulberry Wards has a cousin.'}`;
    },
    options: (c) => {
      const o = outfitOf(c); const p = me(c); const st = ensureEras(c.w);
      const exempt = !!(o && stanceOf(st.key, st.stance[o.id])?.exempt);
      const union = !!o && (seatsOf(c.w).some((s) => s.kind === 'union' && s.payroll[o.id] !== undefined) || st.navy === o.id || exempt);
      const cost = exempt ? 0 : 300;
      return [
        opt('serve', '"Go. It is your country too."', 'You are gone until the war ends, and your people mind your affairs as best they can. Not everybody comes back. The men who do are looked at differently.'),
        off('doctor', `"See the doctor on Mulberry Wards who owes the family."${cost ? ` ($${cost})` : ''}`, 'A heart murmur nobody ever heard before. You stay. Some people will remember that you stayed.', p.wealth >= cost ? undefined : 'You do not have it'),
        off('yard', '"A union card, and a job at the Navy Yard."', 'Essential war work. You stay, and you work for it.', union ? undefined : 'The family has no friends in the union'),
        opt('run', '"Disappear until it blows over."', 'The Bureau hunts men who do not answer their draft letters. Heat, and a hard road if they find you.'),
      ];
    },
    auto: () => 'doctor',
    resolve: (c, _x, k) => {
      const { w, rng } = c; const p = me(c); const o = outfitOf(c); const st = ensureEras(w);
      if (k === 'serve') {
        const until = dayOf(1945, 9) + rng.int(0, 120);
        p.away = { since: w.day, until, why: 'the war', where: rng.pick(['the Pacific', 'Italy', 'France', 'the Navy', 'the Eighth Air Force', 'North Africa']) };
        if (rng.chance(0.04)) p.away.dies = w.day + rng.int(200, until - w.day - 30);
        for (const v of w.venues) if (v.manager === p.id) v.manager = undefined;
        (st.away ??= []).push(p.id);
        w.metrics.drafted++;
        p.rep.honour = Math.min(100, p.rep.honour + 6);
        return `You went to the induction centre on a Monday with a paper bag of your mother's sandwiches, enough for a battalion. ${o ? 'Your capo said he would keep your chair warm, and slipped you twenty dollars for the road, and told you not to be a hero.' : ''} The city will go on without you for a while, and you will hear about it in letters.`;
      }
      if (k === 'doctor') {
        const exempt = !!(o && stanceOf(st.key, st.stance[o.id])?.exempt);
        if (!exempt) { p.wealth -= 300; ledger(c, 'a doctor on Mulberry Wards', -300); }
        p.rep.honour = Math.max(-100, p.rep.honour - 2);
        return 'The doctor listened to your chest for a long time, wrote something on a form, and wished you luck with your heart, which you had never been told about. You are 4-F. Your mother lit a candle and did not meet your eye. Some of the mothers on the block will not look at her in church.';
      }
      if (k === 'yard') { p.standing += 1; return 'You have a union card and a job at the Navy Yard, loading things that explode, in a hat that does not fit. The foreman knows who sent you, and does not ask you to work very hard, and has asked about a favour for his brother-in-law.'; }
      addHeat(p, 30);
      p.hiding = w.day + Math.round(2 * YEAR);
      return 'You moved into a room over a garage in Ashgrove under your cousin\'s name. Twice a week a man from the Bureau knocks on your mother\'s door and asks where you are, and twice a week she gives him coffee and a long story about her feet.';
    },
  },

  home_from_war: {
    overseas: true,
    title: () => 'Home',
    text: (c, x) => `${evMonth(c)}. The troopship came into the harbour at dawn, past the piers you used to know by name. You have been away in ${x.where}. The city looks smaller, and louder, and exactly the same, and the first thing you smell is frying onions. ${outfitOf(c) ? 'Somebody from the club is waiting at the bottom of the gangway, with a car.' : 'Nobody is waiting at the bottom of the gangway.'}`,
    options: (c) => [
      ...(outfitOf(c) ? [opt('boss', '"Take me to see the boss."', 'Before your mother, before anybody. The boss will remember it.')] : []),
      opt('home', '"Take me home."', 'Your mother has been cooking for three days.'),
      opt('bar', '"Take me to a bar, and leave me there."', 'You have earned a drink. Some men never stop.'),
    ],
    auto: () => 'home',
    resolve: (c, _x, k) => {
      const { w } = c; const p = me(c); const o = outfitOf(c); const boss = o ? P(w, o.boss) : undefined;
      p.rep.honour = Math.min(100, p.rep.honour + 4);
      if (k === 'boss' && boss && isAlive(boss)) { p.standing += 6; remember(w, boss.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 10 }); return `${first(boss)} stood up when you came in, which ${he(boss)} does not do for many men, and held your face in both hands, and looked at it like a man checking fruit. "Now," ${he(boss)} said, "we find you something to do. You are too skinny."`; }
      if (k === 'bar') { if (!has(p, 'drinker') && c.rng.chance(0.4)) p.traits.push('drinker'); return 'You drank until the bartender stopped charging you, and then until he stopped talking to you, and then until a man you did not know told you the war was over, and you said you knew. It was a long time before you went home.'; }
      const mother = P(w, p.mother);
      if (mother && isAlive(mother)) remember(w, mother.id, p.id, { kind: 'bond', act: 'came_home', w: 15 });
      return `${mother && isAlive(mother) ? `${first(mother)} did not say anything at all for the first hour. She just kept putting food in front of you, and a plate of cutlets, and another, and when you said you were full she cried.` : 'The apartment was very quiet. You sat in your father\'s chair until it got dark.'}`;
    },
  },

  summit_invite: {
    title: () => `An invitation to ${SUMMIT_TOWN}`,
    text: (c) => `${evMonth(c)}. A man drives down from upstate with a message for you and nobody else: there is to be a meeting next month at a country house in ${SUMMIT_TOWN}, two hours north, of the men who sit at the long tables in every city in the country. There will be a barbecue, with a band, and a man who does something with a pig. Every family that matters will be there, and every family that matters will notice who is not.`,
    options: () => [
      opt('go', '"I will be there."', 'Your seat at the table of the whole country. A great many cars, in one small place.'),
      opt('send', '"Send the underboss. I am needed here."', 'The family is represented, and you are not on any roads.'),
      opt('stay', '"Not this year. Something about it smells."', 'The others will notice. Perhaps you will be glad they did.'),
    ],
    auto: () => 'go',
    resolve: (c, _x, k) => {
      const { w } = c; const st = ensureEras(w); const p = me(c); const o = outfitOf(c);
      st.summit ??= [];
      if (k === 'go') { st.summit.push(p.id); return 'You had your good suit pressed, and your good shoes, and your wife took one look and made you change the tie.'; }
      if (k === 'send') { const ub = o ? members(w, o).find((m) => m.rank === 'underboss') : undefined; if (ub) st.summit.push(ub.id); return ub ? `${first(ub)} had ${his(ub)} good suit pressed.` : 'There is nobody to send. The family will not be there.'; }
      p.standing = Math.max(0, p.standing - 2);
      return 'You sent your regrets, and a case of wine for the host, and a note that said your stomach was bad. Nobody believed the stomach.';
    },
  },

  subpoena: {
    title: () => 'A subpoena',
    text: (c) => `${evMonth(c)}. A marshal stops you outside the barber's and hands you an envelope with the seal of the United States Senate on it. A committee would like you to appear in front of it next month and answer questions about the organisation it believes you belong to. There will be television cameras. Your lawyer has seen the list of questions, and has gone a colour, and wants a drink first. He would like you to read it sitting down.`,
    options: (c) => [
      opt('fifth', '"I take the Fifth. Every question."', 'The whole country watches you refuse to answer. Heat, and a name everybody knows.'),
      opt('lie', '"I answer. I never heard of any such thing."', 'If you lie well, the senators look foolish. If not, perjury.'),
      off('doctor', '"My heart is not good. My doctor will write to them." ($1,000)', 'A doctor on Fifth Parade can describe a condition nobody has ever noticed. Senators are not fools.', me(c).wealth >= 1000 ? undefined : 'You do not have it'),
    ],
    auto: () => 'fifth',
    resolve: (c, _x, k) => {
      const { w, rng } = c; const p = me(c);
      if (k === 'fifth') { addHeat(p, 15); p.rep.menace = Math.min(100, p.rep.menace + 5); p.rep.honour = Math.min(100, p.rep.honour + 2); chron(w, { kind: 'hearings', text: `${nm(p)} sat in front of the committee for two days and refused to answer ${rng.int(30, 140)} questions. The cameras showed only ${his(p)} hands, folded, and the newspapers made a great deal of the hands.`, people: [p.id], houses: [p.houseId], weight: 3, public: true }); return 'Two days of the same sentence, into a microphone, under hot lights. By the second afternoon the senators had stopped looking at you. The country had not.'; }
      if (k === 'lie') {
        if (rng.chance(0.3 + (10 - Math.min(18, p.skills.cunning)) * 0.02)) { jail(c, p, 2, 'perjury'); chron(w, { kind: 'hearings', text: `${nm(p)} told a Senate committee that ${he(p)} had never heard of any such organisation. Three of its members testified the following month that they had heard of ${him(p)}. ${He(p)} was charged with perjury.`, people: [p.id], houses: [p.houseId], weight: 3, public: true }); return 'Three men you knew testified the following month. The perjury charge came by registered mail.'; }
        p.rep.cunning = Math.min(100, p.rep.cunning + 6); addHeat(p, 8);
        return 'You told them you were in the olive oil business, and talked about olive oil until the chairman ran out of time. The senators looked foolish on the evening news. So, said your mother\'s cousin, did you, in a bad tie. The chairman has not forgotten the olive oil.';
      }
      p.wealth -= 1000; ledger(c, 'a doctor on Fifth Parade', -1000);
      if (rng.chance(0.3)) { addHeat(p, 18); return 'The committee sent a marshal to check on your heart. He found you at the track, at the rail, shouting at horse six, with a hot dog.'; }
      return 'The committee accepted the doctor\'s letter, and sent its best wishes for your recovery.';
    },
  },

  island_offer: {
    wait: 90,
    title: () => `A piece of ${ISLAND}`,
    text: (c, x) => `${evMonth(c)}. ${whoOr(c, x, 'A man')}${P(c.w, x.who === '' ? undefined : Number(x.who)) ? ' has' : ' with'} a tan and a very good watch${P(c.w, x.who === '' ? undefined : Number(x.who)) ? '. He' : ''} buys you a drink at the club, and then a second one, and calls you by your first name though you never told it to him. He is selling pieces of a casino on ${ISLAND}: the government there is friendly, the tourists come in on the morning flights, and the counting room pays its partners every month, in cash, cleaner than anything in New Harrow.`,
    options: (c) => { const p = me(c); return [
      off('big', '"I will take a real piece." ($5,000)', 'It pays a little every month, for as long as the island stays friendly.', p.wealth >= 5000 ? undefined : 'You do not have it'),
      off('small', '"A small piece." ($2,500)', 'Half the money, half the return, half the risk.', p.wealth >= 2500 ? undefined : 'You do not have it'),
      opt('no', '"I keep my money where I can see it."'),
    ]; },
    auto: () => 'no',
    resolve: (c, x, k) => {
      const p = me(c);
      const amt = k === 'big' ? 5000 : k === 'small' ? 2500 : 0;
      if (!amt) return 'The man with the tan finished his drink and went to talk to somebody else.';
      p.wealth -= amt; p.island = amt; ensureEras(c.w).islandMan = Number(x.who) || undefined; owe(c, x, 'esteem', 'favour', 5); ledger(c, `a piece of a casino on ${ISLAND}`, -amt);
      c.w.metrics.islandStakes++;
      return 'You shook his hand. The first envelope came the next month. He brought it himself, off the morning flight.';
    },
  },

  island_rumours: {
    wait: 45,
    title: () => 'Rumours from the mountains',
    text: (c) => `${evMonth(c)}. The envelopes from ${ISLAND} are still coming, but ${islandMan(c)} has stopped smiling. There are rebels in the mountains, he says, and nobody in the capital takes them seriously, and the men who own the casinos are moving their families to Miami. He could find a buyer for your piece, at a discount. He would not wait long to decide.`,
    options: (c) => [
      opt('sell', `"Sell it." ($${Math.round((me(c).island ?? 0) * 0.7).toLocaleString()})`, 'Seventy cents on the dollar, now.'),
      opt('hold', '"Rebels. There are always rebels."', 'The envelopes keep coming, until they do not.'),
    ],
    auto: () => 'hold',
    resolve: (c, _x, k) => {
      const p = me(c);
      if (k !== 'sell' || !p.island) return 'You let it ride.';
      const back = Math.round(p.island * 0.7);
      p.wealth += back; p.island = undefined; ledger(c, `sold your piece of a casino on ${ISLAND}`, back);
      return 'He found a buyer in a week: a dentist from Ohio in a short-sleeved shirt who had never been further south than Atlantic City, and who asked what the odds were on the roulette, and wrote the answer down.';
    },
  },

  northmoor_offer: {
    wait: 90,
    title: () => 'A building in Northmoor',
    text: (c, x) => `${evMonth(c)}. ${whoOr(c, x, 'A landlord')} has a nervous tic, a briefcase full of deeds and one shoe untied, and he wants out. He has a building on Brook Avenue that burned last spring: four walls, no roof, and the boys from the block using it at night. He will sign it over for the price of a used car. Everybody you know says the borough is finished.`,
    options: (c) => { const p = me(c); return [
      off('two', '"I will take that one, and the one next to it." ($2,400)', 'Two burned buildings in a borough everybody says is finished.', p.wealth >= 2400 ? undefined : 'You do not have it'),
      off('one', '"I will take the one." ($1,200)', 'One burned building, and a long wait.', p.wealth >= 1200 ? undefined : 'You do not have it'),
      opt('no', '"Northmoor is finished."'),
    ]; },
    auto: () => 'no',
    resolve: (c, x, k) => {
      const { w } = c; const p = me(c); const st = ensureEras(w);
      const n = k === 'two' ? 2 : k === 'one' ? 1 : 0;
      if (!n) return `${whoOr(c, x, 'The landlord')} went to see somebody else. Somebody else bought it.`;
      owe(c, x, 'esteem', 'favour', 6);
      const hood = w.hoods.find((h) => h.name === 'Mott Haven')?.id ?? 0;
      for (let i = 0; i < n; i++) (st.deeds ??= []).push({ owner: p.id, day: w.day, price: 1200, hood });
      p.wealth -= 1200 * n; ledger(c, `${n === 2 ? 'two burned buildings' : 'a burned building'} in Northmoor`, -1200 * n);
      w.metrics.deeds += n;
      return `You own ${n === 2 ? 'two burned buildings' : 'a burned building'} on Brook Avenue. Your wife asked you what on earth for, and you said it was an investment, and she said so was her sister's husband.`;
    },
  },

  northmoor_sale: {
    wait: 60,
    title: () => 'A developer',
    text: (c, x) => { const st = ensureEras(c.w); const n = (st.deeds ?? []).filter((d) => d.sold === undefined).length; return `${evMonth(c)}. ${whoOr(c, x, 'A young man')}, from a development company in Battery Isle, in a suit that cost more than your first car and a haircut that cost more than the suit, wants to buy the whole block on Brook Avenue, including the ${n === 1 ? 'building' : `${n} buildings`} you bought for the price of a car when Northmoor was burning. He has a number in mind. It is a very good number. He says the number will not be there forever, and you suspect he is lying.`; },
    options: (c) => { const st = ensureEras(c.w); const n = (st.deeds ?? []).filter((d) => d.sold === undefined).reduce((s, d) => s + d.price * 24, 0); return [
      opt('sell', `"Sell." ($${n.toLocaleString()})`, 'Twenty-four times what you paid.'),
      opt('hold', '"Not yet."', 'The young man in the suit will be back, with a bigger number, or not at all.'),
    ]; },
    auto: () => 'sell',
    resolve: (c, x, k) => {
      if (k !== 'sell') return `${whoOr(c, x, 'The young man')} left his card. You put it in the drawer with the deeds.`;
      owe(c, x, 'esteem', 'favour', 6);
      const total = sellDeeds(c, me(c), 24);
      return `$${total.toLocaleString()}, clean, through a title company. The men who laughed at you in the Bad Years have stopped laughing. One of them called to ask about your health.`;
    },
  },
};

export const ERA_DOMAINS: Record<string, keyof Delegation> = {};
export const ERA_CHOOSERS: Record<string, (c: Ctx, x: X) => string | undefined> = {};
const he = (p: { sex: string }) => (p.sex === 'm' ? 'he' : 'she');
void him;
