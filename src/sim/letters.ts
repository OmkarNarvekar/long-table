// Letters that open in the middle of the screen: complications in the middle of a job, word from a deniable, the
// moment an evening turns, a christening, a neighbour at the door, the priest. Registered with the event system at
// startup (see wire.ts).
import { YEAR, yearOf } from './calendar';
import * as precautions from './precautions';
import type { Delegation, Job, Person, World } from './types';
import { age, chron, closeKin, feel, has, hatred, houseMembers, isAlive, isInside, P, remember, siblings, skill, type Ctx } from './world';
import { evMonth, evOpt as opt, type EventCtx, type EventSpec } from './events';
import { beatText, finishJob, jobNoun, resolveBeat } from './jobs';
import { JOB } from './data/jobs';
import { bringIn, calm, cutLoose, sendAway, silence, standBehind } from './deniables';
import { first, he, him, his, He, His, nm } from './text';
import { callCivicDebt, civicDebts, grantFavour } from './favours';
import { reconcile, beating, addSecret } from './acts';
import { addHeat } from './law';
import { jail } from './prison';
import { cover, seatsOf } from './seats';
import { moveSentiment, addHeat as hoodHeat } from './street';
import { PARISHES } from './data/seats';
import { asked } from './stories/kit';
import { rankValue } from './outfits';

type X = EventCtx;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const per = (c: Ctx, id: number | string | undefined) => (id === undefined ? undefined : c.w.people[Number(id)]);
const jobOf = (c: Ctx, x: X): Job | undefined => (c.w.jobs ?? []).find((j) => j.id === Number(x.job));
const off = (key: string, label: string, hint: string | undefined, why: string | undefined) => ({ ...opt(key, label, hint, why), off: !!why });
const parish = (w: World, p: Person) => PARISHES[w.hoods[p.hood]?.borough ?? ''] ?? "St. Anthony's";
const cash = (n: number) => `$${n.toLocaleString('en-US')}`;
/** Can he be asked for the whole feast, or only for the bulbs over his own block? */
const big = (p: Person) => rankValue(p.rank) >= rankValue('capo');

// ---------------------------------------------------------------- the work

const work: Record<string, EventSpec> = {
  job_beat: {
    title: (c, x) => { const j = jobOf(c, x); return j && j.beat ? beatText(c.w, j).title : 'The work'; },
    text: (c, x) => { const j = jobOf(c, x); return j && j.beat ? `${evMonth(c)}. ${beatText(c.w, j).text}` : `${evMonth(c)}.`; },
    options: (c, x) => {
      const j = jobOf(c, x);
      if (!j || !j.beat || j.done) return [opt('ok', 'Go on')];
      return beatText(c.w, j).opts.map((o) => ({ ...off(o.key, o.label, o.hint, o.why), facts: o.facts }));
    },
    auto: (c, x) => { const j = jobOf(c, x); const os = j && j.beat ? beatText(c.w, j).opts.filter((o) => !o.why) : []; return os[0]?.key ?? 'ok'; },
    resolve: (c, x, k) => {
      const j = jobOf(c, x);
      if (!j || j.done) return;
      if (!j.beat || k === 'ok') { j.beatOpen = undefined; return finishJob(c, j, true); }
      return resolveBeat(c, j.id, k);
    },
  },
  job_done: {
    title: (c, x) => { const j = jobOf(c, x); if (!j) return 'The work'; const n = jobNoun(j.def); return j.result === 'clean' ? `${cap(n)}: clean` : j.result === 'messy' ? `${cap(n)}: done, and loud` : j.result === 'busted' ? `${cap(n)}: the police were waiting` : `${cap(n)}: nothing`; },
    text: (c, x) => { const j = jobOf(c, x); return j ? `${evMonth(c)}. ${j.text ?? ''}` : ''; },
    options: () => [opt('ok', 'Go on')],
    resolve: () => undefined,
  },
  pinched: {
    title: () => 'Picked up',
    text: (c, x) => {
      const j = jobOf(c, x);
      const def = j ? JOB[j.def] : undefined;
      const years = Number(x.years);
      return `${evMonth(c)}. They pulled you out of ${def ? 'a car on ' + (c.w.hoods[j!.hood]?.name ?? 'the avenue') : 'your own kitchen, in your undershirt'} and put the bracelets on, for ${def ? jobNoun(def.key) : 'the job'}. The detective, who has a toothpick and a lot of opinions, says the district attorney is talking about ${years} ${years === 1 ? 'year' : 'years'}. Your lawyer says the district attorney talks about a lot of things, and so does the detective.`;
    },
    options: (c, x) => {
      const p = me(c);
      const j = jobOf(c, x);
      const owed = p.outfitId !== null && j ? civicDebts(c.w, p.outfitId, j.hood).length : 0;
      return [
        precautions.lawyerKept(c.w) ? off('local', '"Call my man."', 'Your lawyer, on retainer. Already paid for. He knows the judges by their first names.', undefined) : off('local', '"Get me the lawyer from the neighbourhood."', '$600. He knows the judges by their first names.', p.wealth < 600 ? '$600' : undefined),
        off('best', '"Get me the best there is."', '$2,500. Juries listen to him.', p.wealth < 2500 ? '$2,500' : undefined),
        off('alibi', '"Somebody on the block saw me somewhere else."', 'A family that owes yours swears to it. If the jury believes them, you walk.', owed ? undefined : 'nobody owes you there'),
        opt('plea', '"Take whatever they offer."', 'Half the time, for certain. The men will understand.'),
      ];
    },
    auto: (c) => (me(c).wealth >= 2500 ? 'best' : me(c).wealth >= 600 ? 'local' : 'plea'),
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c);
      const j = jobOf(c, x);
      const years = Math.max(1, Number(x.years) || 1);
      let odds = 0.62 + (p.heat ?? 0) / 300 - (has(p, 'didtime') ? 0 : 0.04) - cover(w, p.outfitId, ['judge', 'da'], j?.hood) * 0.3;
      if (k === 'plea') { const y = Math.max(1, Math.round(years / 2)); jail(c, p, y, j ? jobNoun(j.def).replace(/^the /, '') : 'a job'); return `You stood up in front of the judge, who was eating a sandwich, and said the word. ${y} ${y === 1 ? 'year' : 'years'}.`; }
      if (k === 'local') { p.wealth -= precautions.lawyerPrice(w, 600); odds -= 0.15; }
      if (k === 'best') { p.wealth -= 2500; odds -= 0.3; }
      let alibi: Person | undefined;
      if (k === 'alibi' && p.outfitId !== null) { alibi = callCivicDebt(c, p.outfitId, j?.hood, 'gave_alibi'); odds -= alibi ? 0.4 : 0; }
      if (rng.chance(Math.max(0.08, Math.min(0.9, odds)))) { jail(c, p, years, j ? jobNoun(j.def).replace(/^the /, '') : 'a job'); return `The jury was out one afternoon, long enough to get a free lunch. ${years} ${years === 1 ? 'year' : 'years'}.${k === 'alibi' && !alibi ? ' The family that owed you did not come to court.' : ''}`; }
      addHeat(p, 15);
      if (alibi) { remember(w, p.id, alibi.id, { kind: 'debt', act: 'gave_alibi', w: 14 }); return `${nm(alibi)} took the stand and swore you were at ${his(alibi)} kitchen table all night, eating ${his(alibi)} wife's cooking. ${He(alibi)} knew the menu, the brand of the wine and the colour of the tablecloth. The jury believed every word, and two of them asked for the recipe. You walked out into the sunshine.`; }
      return 'Not guilty. You walked out into the sunshine with your coat over your arm. The detective watched you go, working the toothpick from one side of his mouth to the other.';
    },
  },
};

// ---------------------------------------------------------------- the deniables

const deniable: Record<string, EventSpec> = {
  deniable_report: {
    title: (c, x) => `Word from ${per(c, x.man)?.first ?? 'your man'}`,
    text: (c, x) => `${evMonth(c)}. ${String(x.text)}`,
    options: () => [opt('ok', 'Go on')],
    resolve: () => undefined,
  },
  deniable_caught: {
    title: (c, x) => `${per(c, x.man)?.first ?? 'Your man'} is held at Halloran`,
    text: (c, x) => { const m = per(c, x.man)!; return `${evMonth(c)}. ${nm(m)} is on Halloran Island, held for trial. Nobody knows ${he(m)} works for you. ${He(m)} knows. A frightened man in a cell does arithmetic all night, and the district attorney has a sharp pencil and all the time in the world.`; },
    options: (c) => {
      const p = me(c);
      return [
        off('best', '"Get him a real lawyer, and look after his mother."', '$2,700. The best insurance there is.', p.wealth < 2700 ? '$2,700' : undefined),
        off('local', '"The lawyer from the neighbourhood, and an envelope for the family."', '$800.', p.wealth < 800 ? '$800' : undefined),
        opt('silence', '"Make sure he never testifies."', 'Inside is harder than outside. If it fails, he talks for certain.'),
        opt('nothing', '"He knew what he was doing."', 'Nothing spent. He will remember who did nothing.'),
      ];
    },
    auto: (c) => (me(c).wealth >= 2700 ? 'best' : me(c).wealth >= 800 ? 'local' : 'nothing'),
    resolve: (c, x, k) => {
      const m = per(c, x.man); const p = me(c);
      if (!m || !m.cutout || m.cutout.done) return;
      if (k === 'best') return standBehind(c, p, m, 2);
      if (k === 'local') return standBehind(c, p, m, 1);
      if (k === 'silence') return silence(c, p, m);
      m.cutout.nerves = Math.min(100, m.cutout.nerves + 15);
      remember(c.w, m.id, p.id, { kind: 'slight', act: 'hung_out', w: 10 });
      return `${first(m)} got the lawyer the court gave ${him(m)}, a kid with a briefcase and a cold. ${He(m)} has a lot of time to think, and nobody to think it to.`;
    },
  },
  deniable_cracking: {
    title: (c, x) => `${per(c, x.man)?.first ?? 'Your man'} is coming apart`,
    text: (c, x) => { const m = per(c, x.man)!; return `${evMonth(c)}. ${nm(m)} is not sleeping. ${He(m)} has been drinking in the wrong bars and saying things that are nearly sentences, and ${his(m)} mother has been to see the priest twice this month, and the priest has been to see nobody, which is the only good news. A man like that is one bad night from walking into a precinct with ${his(m)} hat in ${his(m)} hands.`; },
    options: (c) => {
      const p = me(c);
      const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
      const canBring = !!o && (p.rank !== 'associate' || o.kind !== 'family');
      return [
        off('calm', '"Take him out. Talk to him."', '$300 and a long night. It buys time.', p.wealth < 300 ? '$300' : undefined),
        off('away', '"Put him on a bus."', '$800. Out of the city, out of reach. He is no more use to you.', p.wealth < 800 ? '$800' : undefined),
        off('bring', '"Bring him in properly."', 'He works for the outfit, with your name behind him. Men inside the life have reasons to keep quiet.', canBring ? undefined : 'not in your gift'),
        opt('loose', '"Tell him it is over."', 'He goes home. What he does with what he knows is up to him.'),
        opt('silence', '"Make sure he never talks."', 'Certain, and never quite forgotten.'),
      ];
    },
    auto: (c) => (me(c).wealth >= 800 ? 'away' : 'calm'),
    resolve: (c, x, k) => {
      const m = per(c, x.man); const p = me(c);
      if (!m || !m.cutout || m.cutout.done) return;
      if (k === 'calm') return calm(c, p, m);
      if (k === 'away') return sendAway(c, p, m);
      if (k === 'bring') return bringIn(c, p, m);
      if (k === 'loose') return cutLoose(c, p, m);
      return silence(c, p, m);
    },
  },
  deniable_flipped: {
    title: (c, x) => `${per(c, x.man)?.first ?? 'Your man'} is talking`,
    text: (c, x) => { const m = per(c, x.man)!; return `${evMonth(c)}. Word from the courthouse: ${nm(m)} asked to see the district attorney, and was with him six hours, and came out with a sandwich. Your name will be in the transcript. Whatever was deniable is not deniable any more.`; },
    options: () => [
      opt('silence', '"He does not get to the courthouse."', 'He is in protective custody. It can be done. It is very hard, and if it fails it is a second case.'),
      opt('ride', '"Let him talk. Get the lawyers ready."', 'A jury may not believe a frightened man. Then again, it may.'),
    ],
    auto: () => 'ride',
    resolve: (c, x, k) => {
      const m = per(c, x.man); const p = me(c);
      if (!m) return;
      if (k === 'silence') {
        if (m.cutout) m.cutout.done = undefined;
        if (c.rng.chance(0.4)) { m.cutout && (m.cutout.done = undefined); return silence(c, p, m); }
        addHeat(p, 25);
        return 'The marshals moved him the night before, at three in the morning, in a laundry truck. Somebody told them to.';
      }
      return 'Your lawyer has started reading everything ever written about frightened witnesses, and has asked you, twice, for the rest of his fee.';
    },
  },
};

// ---------------------------------------------------------------- the evening turns

const moment: Record<string, EventSpec> = {
  moment: {
    wait: 6,
    title: (c, x) => ({ brawl: 'Somebody says something', dancer: 'Closing time at the club', dealer: 'The dealer\'s hands', cells: 'The patrol wagon' } as Record<string, string>)[String(x.kind)] ?? 'Later that night',
    text: (c, x) => {
      const t = per(c, x.t)!;
      switch (String(x.kind)) {
        case 'brawl': return `${evMonth(c)}. Past midnight, ${String(x.place)}. A longshoreman at the bar, with forearms like hams and half a bottle in him, has been looking at ${first(t)} all night, and now he says it out loud: something about ${his(t)} ${t.sex === 'm' ? 'mother' : 'husband'}, and something about a goat. The room goes quiet. The bartender picks up a bottle he does not need. ${first(t)} looks at you.`;
        case 'dancer': return `${evMonth(c)}. The last show is over. ${first(t)} has had a great deal of champagne, none of it paid for, and is putting on ${his(t)} coat with one arm in the wrong sleeve to leave with one of the dancers. ${His(t)} ${t.sex === 'm' ? 'wife' : 'husband'} is at home. You are the only one at the table who knows ${him(t)}.`;
        case 'dealer': return `${evMonth(c)}. Three in the morning, the room over the social club. You have been watching the dealer, and he is dealing ${first(t)} seconds: slowly, carefully, from the bottom, all night. ${first(t)} is down six hundred dollars and keeps saying it is not ${his(t)} night. The game belongs to ${String(x.house)}.`;
        case 'cells': return `${evMonth(c)}. The patrol wagon is outside, and two patrolmen are coming in with their sticks out, a big one and a bigger one. You and ${first(t)} are standing in the middle of what used to be a bar. Somebody's bridgework is on the floor.`;
      }
      return `${evMonth(c)}.`;
    },
    options: (c, x) => {
      const p = me(c); const t = per(c, x.t)!;
      switch (String(x.kind)) {
        case 'brawl': return [opt('fight', '"Put him through the window."', `Nerve ${skill(p, 'nerve')}. ${first(t)} will tell this story for years, one way or the other.`), opt('laugh', '"Buy the man a drink and laugh it off."', `Presence ${skill(p, 'presence')}. Some men respect that more.`), opt('leave', `"Come on, ${first(t)}. Not here."`, 'Nobody gets hurt. Nobody tells the story.')];
        case 'dancer': return [opt('cover', '"Go on. I was with you all night."', 'You will cover for him. He owes you, and you know something.'), opt('home', `"I'm taking you home, ${first(t)}."`, `${His(t)} family will be grateful. ${He(t)} may not be.`), opt('watch', '"Say nothing."', 'You saw it. That is worth something, later.')];
        case 'dealer': return [opt('call', '"Call it out in front of the room."', `${first(t)} owes you. The house will not thank you.`), opt('quiet', '"Pull him out, and tell him on the stairs."', 'He owes you, quietly.'), opt('cut', '"Have a word with the dealer afterwards about your share."', 'Money for you. If he ever finds out, he will never forgive it.')];
        case 'cells': return [opt('run', '"The back door!"', 'Fast feet and luck.'), opt('talk', '"Let me talk to the sergeant."', `Presence ${skill(p, 'presence')}. Sergeants have been reasonable before.`), opt('blame', `"It was me. ${first(t)} had nothing to do with it."`, `A night in the cells for you, and ${first(t)} will not forget it.`)];
      }
      return [opt('ok', 'Go on')];
    },
    auto: (c, x) => ({ brawl: 'leave', dancer: 'watch', dealer: 'quiet', cells: 'talk' } as Record<string, string>)[String(x.kind)] ?? 'ok',
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c); const t = per(c, x.t);
      if (!t || !isAlive(t)) return;
      switch (String(x.kind)) {
        case 'brawl': {
          if (k === 'fight') {
            hoodHeat(w, p.hood, 3);
            if (rng.chance(0.4 + (skill(p, 'nerve') - 10) * 0.04 + (has(p, 'robust') ? 0.1 : 0))) { remember(w, t.id, p.id, { kind: 'esteem', act: 'stood_up_for', w: 14 }); remember(w, t.id, p.id, { kind: 'bond', act: 'raised_hell', w: 8 }); p.rep.menace = Math.min(100, p.rep.menace + 2); return `The longshoreman went through the front window and lay on the sidewalk in the glass, thinking it over. The owner wanted to know who was paying for the window. ${first(t)} has told the story at every table since, and the longshoreman gets bigger every time.`; }
            p.health = Math.max(5, p.health - rng.int(5, 15)); remember(w, t.id, p.id, { kind: 'bond', act: 'stood_up_for', w: 6 });
            return `The longshoreman was bigger up close than he was across the room, and he had a friend. You woke up on the sidewalk with ${first(t)} holding a handkerchief to your face. ${He(t)} said you hit the friend, at least. ${He(t)} may be lying.`;
          }
          if (k === 'laugh') {
            if (rng.chance(0.45 + (skill(p, 'presence') - 10) * 0.04)) { remember(w, t.id, p.id, { kind: 'esteem', act: 'night_out', w: 6 }); return 'You bought the longshoreman a whiskey and told him the one about the priest and the mule, which you did not remember well and ruined. He laughed anyway. By closing time he had his arm round your neck and was crying about his mother.'; }
            remember(w, t.id, p.id, { kind: 'slight', act: 'night_out', w: 6 }); return `The longshoreman laughed at you, and so did half the bar, and somebody at the back did the voice. ${first(t)} walked home ahead of you, fast, so nobody would think you were together.`;
          }
          return `You took ${first(t)} out by the elbow. On the street ${he(t)} said nothing for a whole block. Then ${he(t)} said you had a lot of nerve, and that ${he(t)} would remember it.`;
        }
        case 'dancer': {
          const sec = t.secrets.find((s) => s.kind === 'vice') ?? addSecret(w, t, { kind: 'vice', severity: 2 });
          if (!sec.knownBy.includes(p.id)) sec.knownBy.push(p.id);
          if (k === 'cover') { const sp = P(w, t.spouse); grantFavour(c, p, t, 'small', sp ? `covered for him with ${nm(sp)}` : 'said nothing about him and the dancer'); return `${first(t)} left with the dancer. Two days later ${his(t)} ${t.sex === 'm' ? 'wife' : 'husband'} asked you where you had both been, and you told the story you had agreed. ${first(t)} owes you, and you know something.`; }
          if (k === 'home') { const sp = P(w, t.spouse); if (sp && isAlive(sp)) remember(w, sp.id, p.id, { kind: 'debt', act: 'night_out', w: 10 }); remember(w, t.id, p.id, { kind: 'slight', act: 'night_out', w: 5 }); sec.knownBy = sec.knownBy.filter((id) => id === p.id); return `You put ${first(t)} in a taxi and rode home with ${him(t)}. ${He(t)} did not speak to you for a week. ${His(t)} ${t.sex === 'm' ? 'wife' : 'husband'} sent you a cake with a note, and the note said thank you, and the cake was too good to be a coincidence.`; }
          return `${first(t)} left with the dancer, and you finished your drink. You saw it, and the dancer saw you see it. That is worth something, some day. Possibly a lot.`;
        }
        case 'dealer': {
          const houseOutfit = Number(x.oid);
          if (k === 'call') { remember(w, t.id, p.id, { kind: 'debt', act: 'stood_up_for', w: 16 }); t.wealth += 600; if (houseOutfit >= 0 && w.outfits[houseOutfit] && p.outfitId !== houseOutfit && p.outfitId !== null) (w.outfits[houseOutfit].grudges ??= {})[p.outfitId] = (w.outfits[houseOutfit].grudges?.[p.outfitId] ?? 0) + 6; return `You put your hand flat on the dealer's and turned it over, and there was the ace in his palm like a pimple. The room went very still. ${first(t)} got ${his(t)} money back, and the house got a very bad night, and the dealer got a ride in a car.`; }
          if (k === 'quiet') { remember(w, t.id, p.id, { kind: 'debt', act: 'stood_up_for', w: 10 }); return `You told ${first(t)} on the stairs. ${He(t)} went white, then red, then a colour you did not know a man could go, and then shook your hand for a long time, like a man trying to get water out of a pump.`; }
          p.wealth += 300;
          if (rng.chance(0.25)) { remember(w, t.id, p.id, { kind: 'betrayal', act: 'rigged', w: 30 }); return `The dealer gave you three hundred. A month later ${first(t)} heard the whole story from a waiter, and has not spoken to you since.`; }
          return 'The dealer gave you three hundred dollars in the alley, folded small, and his word that he had never seen you, which he repeated three times. You counted it under a lamp.';
        }
        case 'cells': {
          if (k === 'run') { if (rng.chance(0.55)) { remember(w, t.id, p.id, { kind: 'bond', act: 'raised_hell', w: 6 }); return `You went out through the kitchen and over two fences, and ended up laughing in a doorway on Mulberry Bend with ${first(t)}, both of you out of breath.`; } w.metrics.arrests++; addHeat(p, 6); return 'The back door opened onto a patrolman eating an apple. You spent the night in the cells, on a bench with a man who sang.'; }
          if (k === 'talk') { if (rng.chance(0.4 + (skill(p, 'presence') - 10) * 0.04 + cover(w, p.outfitId, ['captain'], p.hood) * 0.3)) return 'The sergeant knew your name, or knew someone who did. You paid for the window, and a fine that was not written down, and walked home.'; w.metrics.arrests++; addHeat(p, 6); return 'The sergeant was not interested in talking. A night in the cells, and your name in the blotter.'; }
          w.metrics.arrests++; addHeat(p, 8); remember(w, t.id, p.id, { kind: 'debt', act: 'stood_up_for', w: 16 }); return `You held out your wrists. ${first(t)} walked home. ${He(t)} was waiting outside the precinct in the morning with coffee and a roll, and a face like a man whose bill has been paid.`;
        }
      }
    },
  },
};

// ---------------------------------------------------------------- life

const life: Record<string, EventSpec> = {
  christening: {
    wait: 30,
    title: (c, x) => `${per(c, x.kid)?.first ?? 'The baby'} is christened`,
    text: (c, x) => { const k = per(c, x.kid)!; return `${evMonth(c)}. The christening is on Sunday at ${parish(c.w, me(c))}, and the baby needs a godfather. ${opinions(c.w, me(c))} It is the oldest honour there is: the man you choose is family now, in the way that counts, and every guest at the party will do the arithmetic before the cake is cut.`; },
    options: (c, x) => godCands(c).map((g) => opt(`g${g.p.id}`, `"${nm(g.p)}."`, g.why)).concat([opt('none', (() => { const u = uncleOf(c.w, me(c)); return u ? `"${u.first}. Keep it in the family."` : '"Somebody of ours. Keep it in the family."'; })(), 'Nobody outside is honoured, and nobody outside is owed.')]),
    auto: (c) => { const g = godCands(c)[0]; return g ? `g${g.p.id}` : 'none'; },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c); const kid = per(c, x.kid);
      if (!kid) return;
      if (k === 'none') { const u = uncleOf(w, p); return `${u ? u.first : 'An old man from the parish'} held the baby and cried like a pipe had burst, which nobody expected, and asked three times if he was holding ${him(kid)} right.`; }
      const god = w.people[Number(k.slice(1))];
      if (!god || !isAlive(god)) return;
      const cand = godCands(c).find((g) => g.p.id === god.id);
      if (cand?.kind === 'great' && feel(w, god.id, p.id).respect + feel(w, god.id, p.id).affection < 10 && rng.chance(0.5)) { remember(w, p.id, god.id, { kind: 'slight', act: 'refused_favour', w: 12 }); return `${nm(god)} sent a silver cup and a note regretting that ${he(god)} would be out of the city that Sunday. Everybody at the party knew what it meant.`; }
      remember(w, p.id, god.id, { kind: 'bond', act: 'godfather', w: 20 });
      remember(w, god.id, p.id, { kind: 'bond', act: 'godfather', w: 16 });
      remember(w, kid.id, god.id, { kind: 'bond', act: 'godfather', w: 12 });
      if (cand?.kind === 'great') { remember(w, god.id, p.id, { kind: 'esteem', act: 'godfather', w: 10 }); p.standing = Math.min(100, p.standing + 3); }
      if (cand?.kind === 'enemy') reconcile(c, p, god, 'at the font');
      chron(w, { kind: 'birth', text: `${nm(god)} stood godfather to ${nm(kid)} at ${parish(w, p)}.`, people: [god.id, p.id, kid.id], houses: [p.houseId], weight: 1, public: true });
      return cand?.kind === 'enemy' ? `${nm(god)} held the baby at the font while the priest poured the water, and afterwards ${he(god)} shook your hand in front of everyone. Whatever was between you is over.` : `${nm(god)} held the baby at the font and promised before God to look after ${him(kid)}. ${cand?.kind === 'great' ? 'Half the room watched you while he did it.' : 'He meant it.'}`;
    },
  },
  priest_visit: {
    wait: 60,
    title: (c, x) => { const f = per(c, x.who); return f ? `${titled({ p: f })} comes to the house` : `The priest from ${parish(c.w, me(c))}`; },
    text: (c, x) => {
      const f = per(c, x.who), young = me(c).children.some((id) => { const q = c.w.people[id]; return isAlive(q) && age(c.w, q) < 14; });
      const intro = `${evMonth(c)}. ${f ? titled({ p: f }) : 'The priest'} from ${parish(c.w, me(c))} came to the house after the eleven o'clock, took his coffee black with three sugars, and admired the ${young ? 'children and then the furniture, in that order' : 'furniture, a chair at a time'}.`;
      switch (String(x.kind)) {
        case 'feast': return `${intro} The feast is next month. The band, the lights over the street, the sausage stands, the statue carried through the neighbourhood with money pinned to her robes: somebody has to pay for it, and somebody has to be seen to, and there is a long list of men who would like to be the second one.`;
        case 'confession': return `${intro} Then he put down his cup and said that he hears things, in his work, and that lately he has heard a few of them about you, and he is not a man who is easily shocked. He asked you, as a friend of the family, to think about your soul while there is time. He asked it twice, and he looked at the ham while he did.`;
      }
      return intro;
    },
    options: (c, x) => {
      const p = me(c);
      switch (String(x.kind)) {
        case 'feast': {
          const all = asked(c.w, p, 600), pin = asked(c.w, p, 100);
          return [
            big(p) ? off('pay', '"The band, the lights, all of it. And I carry the statue."', `${cash(all)}. The whole neighbourhood will see you under the Madonna.`, p.wealth < all ? cash(all) : undefined)
              : off('pay', '"The lights over our block. I will see to those."', `${cash(all)}. Forty bulbs to a string, and a card on the pole with your name on it.`, p.wealth < all ? cash(all) : undefined),
            off('pin', '"I will pin something to her robe."', `${cash(pin)}.`, p.wealth < pin ? cash(pin) : undefined),
            ...(big(p) ? [] : [p.sex === 'm' ? opt('carry', '"I have no money, Father. I have a back."', 'It costs nothing. She weighs half a ton, and they carry her nine blocks.') : opt('carry', '"I have no money, Father. I have two hands."', 'It costs nothing. There are four hundred peppers to be fried.')]),
            opt('no', '"Let somebody else do it this year."', 'Somebody else will, and be seen to.'),
          ];
        }
        case 'confession': { const n = asked(c.w, p, 300); return [opt('promise', '"I will think about it, Father."', 'Honour, and a priest who will speak well of you.'), off('envelope', '"For the poor box."', `${cash(n)}. He will take it. He may not forget what he heard.`, p.wealth < n ? cash(n) : undefined), opt('warn', '"Be careful what you hear, Father."', 'A threat to a priest. Some men in your own house will never forgive it.')]; }
      }
      return [opt('ok', 'Go on')];
    },
    auto: () => 'no',
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c);
      const devout = houseMembers(w, p.houseId).filter((m) => has(m, 'devout') && m.id !== p.id), fr = per(c, x.who), him1 = fr ? titled({ p: fr }) : 'Father';
      const kind = String(x.kind);
      if (kind === 'feast') {
        if (k === 'pay' && !big(p)) {
          p.wealth -= asked(w, p, 600); p.standing = Math.min(100, p.standing + 1.5); p.rep.generosity = Math.min(100, p.rep.generosity + 2); if (p.outfitId !== null) moveSentiment(w, p.hood, p.outfitId, 3, 1);
          return 'The lights went up on the Tuesday, forty bulbs to a string, from the fire escape over the bakery to the one across the road, with a card on the pole at the corner. The rain got at the card. Everybody on the block had read it by then, and two of them had asked how you came to have the money.';
        }
        if (k === 'carry') {
          const ma = w.people[p.mother ?? -1];
          p.rep.honour = Math.min(100, p.rep.honour + 2); if (p.outfitId !== null) moveSentiment(w, p.hood, p.outfitId, 3, 1);
          return p.sex === 'm' ? `You went under the front pole on the left, between a plumber and a boy of sixteen. She came up off the trestles and leaned, and everybody on the pavement breathed in. Nine blocks. ${isAlive(ma) ? 'Your mother' : 'An old woman you did not know'} kissed her own fingers and put them to the robe as it went by, and then to your face. You could not lift your arm until the Thursday.`
            : 'You fried peppers and sausage on the pavement outside the church from four in the afternoon until the last of the band had gone home. You smelt of it until the Wednesday. All that week people you had never met said good morning to you by name.';
        }
        if (k === 'pay') { p.wealth -= asked(w, p, 600); p.standing = Math.min(100, p.standing + 3); p.rep.generosity = Math.min(100, p.rep.generosity + 3); if (p.outfitId !== null) moveSentiment(w, p.hood, p.outfitId, 6, 1); chron(w, { kind: 'action', text: `${nm(p)} carried the Madonna through ${w.hoods[p.hood]?.name ?? 'the neighbourhood'} at the feast, under lights ${he(p)} had paid for.`, people: [p.id], houses: [p.houseId], weight: 1, public: true }); return 'You carried the front of the statue up the avenue with the band behind you and the whole neighbourhood on the fire escapes. Old women touched your sleeve as you passed.'; }
        if (k === 'pin') { const n = asked(w, p, 100); p.wealth -= n; return `You pinned ${cash(n)} to her robe as she passed. People noticed the size of it. A man behind you said it was too much, and a man behind him said it was too little.`; }
        return 'The Morrone brothers paid for the band this year, and carried the statue, and were seen to, and they will not let anybody forget it. One of them wept in front of the cameras.';
      }
      if (k === 'promise') { p.rep.honour = Math.min(100, p.rep.honour + 2); return `${him1} blessed you at the door, with two fingers, like a man testing a stove. You have thought about it since, now and then, late at night, and then you have turned the light on.`; }
      if (k === 'envelope') { p.wealth -= asked(w, p, 300); return 'He took the envelope for the poor box. He looked at you a good while before he put it away, then asked if you would stay for dinner. You did not.'; }
      p.rep.menace = Math.min(100, p.rep.menace + 2); p.rep.honour = Math.max(-100, p.rep.honour - 8);
      for (const m of devout) remember(w, m.id, p.id, { kind: 'wound', act: 'threatened', w: 14 });
      if (fr) remember(w, fr.id, p.id, { kind: 'dread', act: 'threatened', w: 12 });
      return `${him1} put on his hat and left without finishing his coffee. By the evening Mass your mother knew, and the Altar Society knew, and a woman you had never met crossed the street to avoid you.`;
    },
  },
};

function godCands(c: Ctx): { p: Person; kind: 'friend' | 'great' | 'brother' | 'enemy'; why: string }[] {
  const { w } = c;
  const pl = me(c);
  const idx = w.idx;
  const out: { p: Person; kind: 'friend' | 'great' | 'brother' | 'enemy'; why: string }[] = [];
  const seen = new Set<number>();
  const push = (p: Person | undefined, kind: 'friend' | 'great' | 'brother' | 'enemy', why: string) => { if (p && isAlive(p) && !seen.has(p.id) && p.sex === 'm' && age(w, p) >= 21 && !isInside(w, p)) { seen.add(p.id); out.push({ p, kind, why }); } };
  const rels = idx?.relsBy.get(pl.id);
  let friend: Person | undefined, fa = 10, great: Person | undefined, gs = pl.standing + 10, enemy: Person | undefined, eh = 10;
  for (const id of rels ?? []) {
    const q = w.people[id];
    if (!isAlive(q) || q.houseId === pl.houseId || q.sex !== 'm') continue;
    const f = feel(w, pl.id, id);
    if (f.affection > fa) { fa = f.affection; friend = q; }
    if (q.standing > gs && feel(w, id, pl.id).affection > -10) { gs = q.standing; great = q; }
    const h = hatred(w, pl.id, id);
    if (h > eh && h < 45) { eh = h; enemy = q; }
  }
  const bro = siblings(w, pl).find((s) => s.sex === 'm' && isAlive(s));
  push(friend, 'friend', 'Your closest friend. A bond for life, on both sides.');
  push(great, 'great', `${great ? first(great) : 'He'} stands far above you. A great honour to be asked, and to ask. He may find a reason to be away.`);
  push(bro, 'brother', 'Keep it in the blood. Your brother will remember it.');
  push(enemy, 'enemy', 'You have quarrelled. Asking him ends it, in front of everyone, if he says yes.');
  return out.slice(0, 4);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Whoever is in the family's own pew when a baby is baptised and nobody outside it is asked: an uncle of the child, if there is one. */
function uncleOf(w: World, p: Person): Person | undefined {
  const mate = P(w, p.spouse);
  return [...(mate ? siblings(w, mate) : []), ...siblings(w, p)].find((q) => isAlive(q) && q.sex === 'm' && age(w, q) >= 16 && !isInside(w, q));
}
/** What the grandmothers think. Only the ones who are there to think it. */
function opinions(w: World, p: Person): string {
  const mate = P(w, p.spouse), ma = isAlive(P(w, p.mother)), hers = isAlive(mate) && isAlive(P(w, mate.mother));
  if (ma && hers) return `Your mother has opinions. ${mate!.first}'s mother has more.`;
  if (ma || hers) return `${ma ? 'Your' : `${mate!.first}'s`} mother has opinions, and has been round twice with them.`;
  return 'Everybody has an opinion, the butcher included.';
}
const CATHOLIC = new Set(['italian', 'irish', 'puertorican', 'colombian', 'dominican']);
/** The pastor of the player's own parish: a real man, with a church that really leaks. Undefined when the parish has nobody. */
function pastorOf(w: World, p: Person): Person | undefined {
  const s = seatsOf(w).find((q) => q.kind === 'priest' && q.hoods.includes(p.hood)), f = s && P(w, s.holder);
  return isAlive(f) && !isInside(w, f) ? f : undefined;
}

/** Monthly: a neighbour at the door, the priest after Mass. Only for a player at home. */
export function lifeLettersMonthly(c: Ctx, month: number) {
  const { w, rng } = c;
  if (w.player.auto) return;
  const p = me(c);
  if (!p || !isAlive(p) || isInside(w, p) || age(w, p) < 18) return;
  // a long quiet: the small letters of a life come through, and after a season of nothing, one of them surely does
  const lull = lullOf(w);
  if (rng.chance((0.08 + Math.min(0.08, p.standing / 600)) * lull)) { const t = knock(c); if (t) askPlayer(c, t); }
  const holy = month === 2 || month === 3 || month === 7 || month === 11;
  if (rng.chance((holy ? 0.09 : 0.03) * lull) && p.wealth >= 50) {
    const fr = pastorOf(w, p), flock = CATHOLIC.has(p.heritage), crimes = p.kills > 0 || p.rep.menace > 30;
    if (!fr || (!flock && p.standing < 20)) return;   // he calls on his own people, and on anybody the whole street has heard of
    const kind = flock && crimes && rng.chance(0.3) ? 'confession' : month === 7 || month === 8 || rng.chance(0.5) ? 'feast' : 'church';
    if (kind !== 'church' || !churchAsks(c, fr)) raise(c, 'priest_visit', { kind: kind === 'church' ? 'feast' : kind, who: fr.id });
  }
}
import { raise } from './events';
import { askPlayer, churchAsks, knock, lullOf } from './troubles';
import { titled } from './troubles/kit';

export const LETTERS: Record<string, EventSpec> = { ...work, ...deniable, ...moment, ...life };
export const LETTER_DOMAINS: Record<string, keyof Delegation> = { job_done: 'notices', deniable_report: 'notices' };
export const LETTER_CHOOSERS: Record<string, (c: Ctx, x: X) => string | undefined> = {};
void YEAR; void closeKin; void beating;
