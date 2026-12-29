// A war on the player's desk: the war itself, a car that slows beside him, a man from the other side eating with his back to the door,
// one who wants to come over, a priest with a message, and the men on the mattresses.
import { failedHit, murder } from '../../acts';
import { enlist } from '../../family';
import { offerWarJob } from '../../jobs';
import { recordLoss, sitDown, startOp } from '../../ops';
import { members } from '../../outfits';
import { remember, has, isAlive, isInside, P, skill } from '../../world';
import { isHiding, POSTURE_HINT, POSTURE_LABEL, setPosture } from '../../war';
import type { WarPosture } from '../../types';
import { Later, NotePart, PersonPart, ReasonPart } from '../../directors/parts';
import { EVENT, Plea } from '../formula';
import { Office } from '../people';
import { Esteem, Name, Owes, Shame, Standing } from '../results';
import { trait } from '../street/kit';
import type { Outcome } from '../card';
import type { Stage } from '../stage';
import { enemy, Fixed, hurt, isBoss, letter, meOf, outfitOf, OurSoldier, post, streetOf, tell, warOf } from './kit';

const WAR = 'THE WAR';
const war = (s: Stage) => warOf(s.w, s.x);
const them = (s: Stage) => enemy(s.w, s.x);
/** There is no war left to fight, or nobody to fight it for. */
const over = (s: Stage) => { const q = war(s); return !q || !!q.ended || !outfitOf(s.w); };
const given = () => new NotePart(() => -1);
const lowly = (rank: string) => rank === 'soldier' || rank === 'associate';
const somebody = () => new PersonPart({ age: [0, 130], anywhere: true });

// ---------------------------------------------------------------- the war

const asBoss = (s: Stage) => isBoss(s.w);
const asMan = (s: Stage) => !isBoss(s.w);
const stand = (k: WarPosture) => ({ if: asBoss, say: `"${POSTURE_LABEL[k]}."`, hint: POSTURE_HINT[k], does: [tell((s) => setPosture(s.c, war(s)!, outfitOf(s.w)!, k))], ends: '{wrsaid}' });

const theWar = letter('war', {
  formula: EVENT, stamp: 'WAR', art: 'car', domain: 'war',
  cast: { war: given(), post: new NotePart(({ w }) => post(w)) },
  title: 'War with {wrthem}',
  words: `{wrmine} and {wrthem} are at war over {wrcause}. {wrfronts} [post:boss? It is your war. The men are waiting to hear how you mean to fight it.|][post:senior? The boss has told everyone to stop sitting with their backs to doors, and to stop going to the barber at the same hour, and to stop wearing the white hat.|][post:low? {wrover} has told everyone to stop sitting with their backs to doors, and to stop going to the barber at the same hour, and to stop wearing the white hat.|]`,
  answers: {
    hit: stand('hit'), streets: stand('streets'), head: stand('head'), mattresses: stand('mattresses'),
    talk: { if: asBoss, say: `"Send the consigliere to talk."`, hint: 'A sit-down, sooner.', does: [(s: Stage) => { sitDown(s.c, war(s)!); }], ends: 'They sat down sooner than anyone expected.' },
    ok: { if: asMan, say: `"Keep your head down."`, ends: '' },
    volunteer: {
      if: asMan, say: `"Tell [a capo over him? your capo|the boss] you want work."`, hint: 'Standing, and war work on your board.',
      does: [new Standing(4), (s: Stage) => { s.x.job = offerWarJob(s.c, 'war') ? 1 : 0; }],
      goes: [
        { when: (s) => s.n('job') === 1, ends: '[a capo over him? Your capo|The boss] grunted, and said he would remember it, and slapped your face lightly, twice. There is work on your board.' },
        { ends: '[a capo over him? Your capo|The boss] grunted, and said he would remember it, and slapped your face lightly, twice.' },
      ],
    },
    hide: { if: asMan, say: `"Sleep somewhere else for a while."`, hint: 'Safer. Harder to do anything.', does: [(s: Stage) => { s.you.hiding = s.w.day + 60; }], ends: 'You moved into a room over a bakery, with a cot, a hot plate, and a picture of the Pope. [a mother living? Your mother|The baker\'s wife] brings food on Sundays and tells you about [a mother living? your cousins|hers].' },
  },
  auto: 'hit',
  choice: (s) => (isBoss(s.w) ? 'hit' : 'ok'),
}, { moot: (s) => (over(s) ? '' : undefined) });

// ---------------------------------------------------------------- the car

const ambush = letter('war_ambush', {
  formula: EVENT, stamp: WAR, art: 'car',
  cast: { war: given(), car: new ReasonPart(['Buick', 'Packard', 'Hudson', 'black sedan']), man: new Later() },
  title: 'A car on {wrstreet}',
  words: `You are coming out of the barber's on {wrstreet} when a {car} with the back windows down slows beside you. You know the face in the back seat. It belongs to {wrthem}.`,
  answers: {
    dive: {
      say: `"Through the barber's window."`, hint: 'Glass, and a long way down to the floor.',
      goes: [
        { odds: 0.7, does: [hurt(3, 10)], ends: 'You went through the window as the first shots took the barber\'s pole. You came out of it with cuts on your hands and a customer\'s towel on your head, and the barber, God bless him, had not stopped shaving the man in the chair.' },
        { does: [hurt(20, 40)], ends: 'You went through the window, but not fast enough. The doctor took the bullet out on his kitchen table.' },
      ],
    },
    fire: {
      say: `"(Nerve) Draw and fire first."`, hint: 'If it works, the street will talk about it for a year.',
      // who is in the back seat, before the dice say whether the player hits him
      does: [(s: Stage) => { const e = them(s), shooters = e ? members(s.w, e).filter((m) => lowly(m.rank) && !isInside(s.w, m)) : []; if (shooters.length) s.x.man = s.rng.pick(shooters).id; }],
      goes: [
        {
          when: (s) => s.x.man !== undefined && s.rng.chance(0.3 + skill(s.you, 'nerve') / 50),
          does: [(s: Stage) => { const t = s.p('man')!, q = war(s); murder(s.c, s.you, t, { reason: 'the war', place: `on ${streetOf(s.w, s.you.hood)}` }); if (q) recordLoss(s.w, q.id, t); }, new Standing(8), new Name('menace', 5)],
          ends: 'You fired first, twice, through the open window. The car went up on the curb. {man.full} did not get out of it.',
        },
        { does: [hurt(25, 45)], ends: 'You both fired. The car drove away. You did not feel the bullet until you sat down on the curb.' },
      ],
    },
    run: {
      say: `"Run for the subway."`,
      goes: [
        { odds: 0.6, does: [new Standing(-2)], ends: 'You ran. They did not follow you down the stairs. Somebody on the street saw you run, and by supper it was a different street and a longer run.' },
        { does: [hurt(15, 35)], ends: 'You ran, and they shot at your back. You made it down the subway stairs, bleeding.' },
      ],
    },
  },
  auto: 'dive',
}, { shut: { fire: (s) => (skill(s.you, 'nerve') >= 9 ? undefined : 'Nerve 9') } });

// ---------------------------------------------------------------- the man alone

const made = (s: Stage) => { const t = s.p('target'); return !!t && has(t, 'made'); };

const chance = letter('war_chance', {
  formula: EVENT, stamp: WAR, art: 'table',
  cast: { war: given(), target: somebody(), gun: new Later() },
  title: '{target.full}, alone',
  words: `{target.full} of {wrthem} is eating alone in a restaurant on {wrstreet.target}, with {target.his} back to the door. {target.His} driver went for cigarettes. There is a plate of linguine in front of {target.him}, and a napkin tucked in {target.his} collar. You have a pistol in your coat, and nobody has told you to use it.`,
  gone: 'The chance passed.',
  answers: {
    now: {
      say: `"(Nerve) Do it now, yourself."`,
      hint: [[made, '{target.He} is a made {target.man}. In a war, the table allows it.'], [(s) => !made(s), 'Now, before the driver comes back.']],
      goes: [
        {
          odds: (s) => 0.42 + skill(s.you, 'nerve') / 45 - skill(s.p('target')!, 'cunning') / 80,
          does: [
            (s: Stage) => { const t = s.p('target')!; murder(s.c, s.you, t, { reason: 'the war', place: `in a restaurant on ${streetOf(s.w, t.hood)}` }); recordLoss(s.w, war(s)!.id, t); },
            new Standing(10), new Esteem((s) => [P(s.w, outfitOf(s.w)!.boss)], 'stood_by_me', 16),
          ],
          ends: 'You walked in, walked up behind {target.him}, and walked out. The waiter dropped a tray and did not look up. Nobody in the restaurant could describe you afterwards, though two of them could describe your shoes. By morning the whole family knew who had done it.',
        },
        {
          does: [(s: Stage) => { failedHit(s.c, s.you, s.p('target')!); if (s.rng.chance(0.4)) hurt(15, 35)(s); }],
          ends: 'You missed, or {target.he} moved. {target.full} went out through the kitchen, and knows your face now.',
        },
      ],
    },
    call: {
      say: `"Call [a capo over him? your capo|the boss] from the pay phone."`, hint: '[a capo over him? Your capo|The boss] sends somebody. You get some of the credit.',
      does: [(s: Stage) => {
        const { w } = s, p = s.you, t = s.p('target')!, o = outfitOf(w)!, capo = P(w, p.capo);
        const shooter = members(w, o).filter((m) => lowly(m.rank) && !isInside(w, m) && m.id !== p.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
        if (shooter && !w.ops.some((op) => !op.done && op.target === t.id && op.outfit === o.id)) { const op = startOp(s.c, o, 'hit', shooter, { target: t.id, war: war(s)!.id }); if (op) op.progress = 70; }
        if (capo && isAlive(capo)) remember(w, capo.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 6 });
        if (shooter) s.x.gun = shooter.id;
      }],
      goes: [{ when: 'gun', ends: 'You made the call. {gun} was on the way before you hung up.' }, { ends: 'You made the call. Nobody was free.' }],
    },
    leave: { say: 'Finish your coffee and go home.', ends: 'You finished your coffee, and paid, and tipped too much. On the way out you passed close enough to touch the back of {target.his} chair, and {target.he} never looked up.' },
  },
  auto: 'call',
}, { moot: (s) => (over(s) ? 'The chance passed.' : undefined) });

// ---------------------------------------------------------------- the man at the back door

const NOBODY = 'There was nobody there by the time you came to the door.';
/** What he brought: how many of their addresses, and whether he had been talking both ways. */
const found = (s: Stage) => s.n('found');
const sold = [(s: Stage) => { const ours = members(s.w, outfitOf(s.w)!).filter((y) => isHiding(s.w, y)), q = war(s)!; for (const y of ours.slice(0, 2)) (q.found ??= []).push(y.id); }];
const BURNED = 'Three weeks later, two of your own safe houses were shot up. Somebody had been talking in both directions.';
const taken: Outcome[] = [
  { when: (s) => found(s) === 1, odds: 0.15, does: sold, ends: `{man} works for you now. {man.He} gave you one address. ${BURNED}` },
  { when: (s) => found(s) > 1, odds: 0.15, does: sold, ends: `{man} works for you now. {man.He} gave you two addresses. ${BURNED}` },
  { when: (s) => found(s) === 0, odds: 0.15, does: sold, ends: `{man} works for you now. {man.His} addresses were old. ${BURNED}` },
  { when: (s) => found(s) === 1, ends: '{man} works for you now. {man.He} gave you an address, and it was good.' },
  { when: (s) => found(s) > 1, ends: '{man} works for you now. {man.He} gave you two addresses, and they were good.' },
  { ends: '{man} works for you now. {man.His} addresses were old, but {man.he} is one more gun.' },
];

const defector = letter('war_defector', {
  formula: new Plea('man'), stamp: WAR, art: 'alley', domain: 'war',
  cast: { war: given(), man: somebody() },
  title: 'A {man.man} from the other side',
  words: `{man.full} of {wrthem} came to the back door at the kitchen end, by the garbage, with {man.his} hat in {man.his} hands and a bruise going yellow under one eye. {man.He} wants to come over. {man.He} says {man.he} knows where their capos are sleeping.`,
  gone: NOBODY,
  answers: {
    take: {
      is: 'help', say: `"Take {man.him}, and {man.his} addresses."`, hint: 'You learn where their leaders hide. A man who sells once can sell twice.',
      does: [(s: Stage) => {
        const { w } = s, q = war(s)!, m = s.p('man')!;
        const hidden = members(w, them(s)!).filter((y) => isHiding(w, y) && !(q.found ?? []).includes(y.id));
        for (const y of hidden.slice(0, 2)) (q.found ??= []).push(y.id);
        w.metrics.found += Math.min(2, hidden.length);
        enlist(s.c, outfitOf(w)!, m, s.you);
        s.x.found = hidden.length;
      }, new Owes('man', 'came_over', 20)],
      goes: taken,
    },
    kill: {
      is: 'refuse', say: `"A man who sells once sells twice."`, hint: '{man.He} does not leave the alley. The street will know what you do to turncoats.',
      does: [(s: Stage) => {
        const { w } = s, p = s.you, m = s.p('man')!;
        const shooter = members(w, outfitOf(w)!).filter((y) => lowly(y.rank) && !isInside(w, y) && y.id !== p.id)[0] ?? p;
        murder(s.c, shooter, m, { reason: 'a turncoat', place: 'in an alley' }); recordLoss(w, war(s)!.id, m);
      }, new Name('menace', 4)],
      // (one way, so that what it does is done before anybody is asked what he remembers: the dead remember nothing)
      goes: [{ ends: '{man} did not leave the alley. Somebody put a newspaper over {man.his} face, out of politeness. On both sides of the war, men who had been thinking about it stopped thinking about it.' }],
    },
    back: {
      is: 'refuse', say: `"Send {man.him} back with a message."`, hint: '{man.His} own people will deal with {man.him}. They will know you sent {man.him} back.',
      does: [(s: Stage) => { const e = them(s)!, o = outfitOf(s.w)!; (e.grudges ??= {})[o.id] = Math.max(0, (e.grudges[o.id] ?? 0) - 8); }, new Name('honour', 3), new Shame('man', 'sent_back', 16)],
      ends: 'You sent {man.him} back. {wrthem} will know you could have kept {man.him}, and did not.',
    },
  },
  auto: 'take',
  choice: () => 'take',
}, { moot: (s) => (over(s) || !them(s) ? NOBODY : undefined) });

// ---------------------------------------------------------------- the priest

const feeler = letter('war_feeler', {
  formula: EVENT, stamp: WAR, art: 'church', domain: 'war',
  cast: { war: given(), priest: new Office(['priest'], { sex: 'm', optional: true }), eb: new Fixed((w, x) => { const e = enemy(w, x); return e && P(w, e.boss) ? e.boss : undefined; }, true) },
  title: 'A message through a priest',
  words: `[priest? Father {priest.last}|A priest] of {wrparish} came to your house with his hat in his hands, and took off his overcoat, and was very hard to throw out. [eb? {eb.full}|The other side] would sit down, at a neutral table, if you would. {wrtoll} The priest says he will pray for both of you either way, and that it will be a long prayer, and that he is not paid by the hour.`,
  answers: {
    hear: { say: `"Tell him we will hear them."`, hint: 'A sit-down now. Terms depend on who is winning.', does: [tell((s) => sitDown(s.c, war(s)!))], ends: 'They sat down. The terms: {wrsaid}.' },
    wait: { say: `"Tell him we are not finished."`, hint: 'The war goes on.', ends: 'You told the priest to pray harder, and gave him a cigar for the walk.' },
    insult: {
      say: `"Send the priest home with nothing."`, hint: 'They will take it as the answer it is.',
      goes: [
        { when: (s) => !!them(s), does: [(s: Stage) => { const e = them(s)!, o = outfitOf(s.w)!; (e.grudges ??= {})[o.id] = (e.grudges[o.id] ?? 0) + 20; }], ends: 'The priest went home with nothing, and a headache. On the other side they understood it perfectly, and ordered more flowers.' },
        { ends: 'You told the priest to pray harder, and gave him a cigar for the walk.' },
      ],
    },
  },
  auto: 'hear',
  choice: (s) => { const q = war(s), o = outfitOf(s.w); if (!q || !o) return 'hear'; const mine = q.a === o.id ? q.losses.a : q.losses.b, theirs = q.a === o.id ? q.losses.b : q.losses.a; return mine >= theirs ? 'hear' : 'wait'; },
}, { moot: (s) => (over(s) ? '' : undefined) });

// ---------------------------------------------------------------- the mattresses

const restless = letter('war_restless', {
  formula: EVENT, stamp: 'THE MATTRESSES', art: 'door', domain: 'war',
  cast: { war: given(), mate: new OurSoldier(), shot: new Later() },
  title: 'The mattresses',
  words: `Nine weeks over the laundry. The place smells of soap and old socks. The men play cards for matchsticks, fight over the radio, eat out of cans, and talk about their wives, whom they have never loved so much. [mate? {mate.full} put {mate.his} fist through a wall last night.|Somebody put his fist through a wall last night.] They want to go home, or they want to go out and shoot somebody, and they do not much care which.`,
  answers: {
    home: {
      say: `"Let them go home for Sunday dinner."`, hint: 'They will love you for it. Somebody may be waiting outside one of those houses.',
      does: [(s: Stage) => {
        const { w, rng } = s, o = outfitOf(w)!, p = meOf(w), q = war(s)!;
        o.mattresses = undefined;
        for (const m of members(w, o)) if (m.rank === 'soldier' && m.id !== p.id && rng.chance(0.3)) remember(w, m.id, p.id, { kind: 'esteem', act: 'listened', w: 6 });
        const e = them(s);
        if (!e || !rng.chance(0.25)) return;
        const ours = members(w, o).filter((m) => m.rank === 'soldier' && !isInside(w, m) && m.id !== p.id), theirs = members(w, e).filter((m) => m.rank === 'soldier' && !isInside(w, m));
        if (!ours.length || !theirs.length) return;
        const v = rng.pick(ours); murder(s.c, rng.pick(theirs), v, { reason: 'the war', place: `outside ${v.sex === 'm' ? 'his' : 'her'} mother's house` }); recordLoss(w, q.id, v); s.x.shot = v.id;
      }],
      goes: [
        { when: (s) => s.x.shot !== undefined, ends: `They went home. {shot.full} was shot on {shot.his} mother's front steps with a plate of food in {shot.his} hands.` },
        { ends: 'They went home, and came back on Monday fat, rested, and ready, and one of the men had a new tie from his sister.' },
      ],
    },
    keep: {
      say: `"Nobody leaves."`, hint: 'Safe, expensive, and the men will remember who kept them there.',
      does: [(s: Stage) => { const o = outfitOf(s.w)!; for (const m of members(s.w, o)) if (m.rank === 'soldier' && m.id !== s.you.id && s.rng.chance(0.2)) remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'kept_waiting', w: 5 }); o.cash -= 500; }],
      ends: 'Nobody left. The radio went out the window on Thursday, followed by a chair, and by Friday somebody was frying eggs on the iron.',
    },
    work: { say: `"Give them work. Tonight."`, hint: 'Go after their men. The mattresses end.', does: [tell((s) => setPosture(s.c, war(s)!, outfitOf(s.w)!, 'hit'))], ends: '{wrsaid}' },
  },
  auto: 'keep',
  choice: () => 'keep',
}, { moot: (s) => (over(s) ? '' : undefined) });

export const FIGHTING_CARDS = [theWar, ambush, chance, defector, feeler, restless];
