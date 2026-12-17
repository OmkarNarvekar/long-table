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
import { doFavour, reconcile, beating, addSecret, slap } from './acts';
import { addHeat } from './law';
import { jail } from './prison';
import { cover } from './seats';
import { moveSentiment, addHeat as hoodHeat } from './street';
import { PARISHES } from './data/seats';

type X = EventCtx;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const per = (c: Ctx, id: number | string | undefined) => (id === undefined ? undefined : c.w.people[Number(id)]);
const jobOf = (c: Ctx, x: X): Job | undefined => (c.w.jobs ?? []).find((j) => j.id === Number(x.job));
const off = (key: string, label: string, hint: string | undefined, why: string | undefined) => ({ ...opt(key, label, hint, why), off: !!why });
const parish = (w: World, p: Person) => PARISHES[w.hoods[p.hood]?.borough ?? ''] ?? "St. Anthony's";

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
    text: (c, x) => { const m = per(c, x.man)!; return `${evMonth(c)}. ${nm(m)} is not sleeping. ${He(m)} has been drinking in the wrong bars and saying things that are nearly sentences, and ${his(m)} mother has been to see the priest twice this month, and the priest has been to see nobody, which is the only good news. A man like that is one bad night from walking into a precinct with his hat in his hands.`; },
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
    title: (c, x) => ({ brawl: 'Somebody says something', dancer: 'Closing time at the club', dealer: 'The dealer\'s hands', cells: 'The patrol wagon' } as Record<string, string>)[String(x.kind)] ?? 'Later that night',
    text: (c, x) => {
      const t = per(c, x.t)!;
      switch (String(x.kind)) {
        case 'brawl': return `${evMonth(c)}. Past midnight, ${String(x.place)}. A longshoreman at the bar, with forearms like hams and half a bottle in him, has been looking at ${first(t)} all night, and now he says it out loud: something about ${his(t)} ${t.sex === 'm' ? 'mother' : 'husband'}, and something about a goat. The room goes quiet. The bartender picks up a bottle he does not need. ${first(t)} looks at you.`;
        case 'dancer': return `${evMonth(c)}. The last show is over. ${first(t)} has had a great deal of champagne, none of it paid for, and is putting on ${his(t)} coat with one arm in the wrong sleeve to leave with one of the dancers. ${His(t)} ${t.sex === 'm' ? 'wife' : 'husband'} is at home. You are the only one at the table who knows ${him(t)}.`;
        case 'dealer': return `${evMonth(c)}. Three in the morning, the room over the social club. You have been watching the dealer, and he is dealing ${first(t)} seconds: slowly, carefully, from the bottom, all night. ${first(t)} is down six hundred dollars and keeps saying it is not his night. The game belongs to ${String(x.house)}.`;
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
          if (k === 'cover') { grantFavour(c, p, t, 'small', 'covered for a night at the club'); return `${first(t)} left with the dancer. Two days later ${his(t)} ${t.sex === 'm' ? 'wife' : 'husband'} asked you where you had both been, and you told the story you had agreed. ${first(t)} owes you, and you know something.`; }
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
    title: (c, x) => `${per(c, x.kid)?.first ?? 'The baby'} is christened`,
    text: (c, x) => { const k = per(c, x.kid)!; return `${evMonth(c)}. The christening is on Sunday at ${parish(c.w, me(c))}, and the baby needs a godfather. Your mother has opinions. Your wife's mother has more. It is the oldest honour there is: the man you choose is family now, in the way that counts, and every guest at the party will do the arithmetic before the cake is cut.`; },
    options: (c, x) => godCands(c).map((g) => opt(`g${g.p.id}`, `"${nm(g.p)}."`, g.why)).concat([opt('none', '"My wife\'s brother. Keep it in the family."', 'Nobody outside is honoured, and nobody outside is owed.')]),
    auto: (c) => { const g = godCands(c)[0]; return g ? `g${g.p.id}` : 'none'; },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c); const kid = per(c, x.kid);
      if (!kid || k === 'none') return 'Your brother-in-law held the baby and cried like a pipe had burst, which nobody expected, and asked three times if he was holding her right.';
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
  neighbour: {
    title: (c, x) => `${per(c, x.who)?.first ?? 'A neighbour'} at the door`,
    text: (c, x) => {
      const n = per(c, x.who)!;
      const intro = `${evMonth(c)}. ${nm(n)} from ${c.w.hoods[n.hood]?.name ?? 'the block'} is at your door with ${his(n)} hat in ${his(n)} hands, turning it round and round by the brim. ${He(n)} has never asked you for anything before, and ${he(n)} has been practising this on the stairs.`;
      switch (String(x.kind)) {
        case 'landlord': return `${intro} The landlord, who has a new Buick, wants the family out by Friday. They are two months behind, because ${his(n)} husband${n.sex === 'm' ? '\'s' : ''} hours at the plant were cut.`.replace("his husband's", 'his');
        case 'son': return `${intro} ${His(n)} boy was picked up last night for taking a car for a joyride. He is seventeen. The detective says it will be Halloran.`;
        case 'shylock': return `${intro} ${He(n)} borrowed from a shylock to pay for ${his(n)} mother's operation, and now the shylock's men come every Friday. Last Friday they broke ${his(n)} front window, and then asked for the money again with glass in their hair.`;
        case 'daughter': return `${intro} ${His(n)} daughter is seeing a man who hits her. Everybody on the block knows it. Nobody does anything.`;
      }
      return intro;
    },
    options: (c, x) => {
      const p = me(c);
      const capt = p.outfitId !== null && cover(c.w, p.outfitId, ['captain'], per(c, x.who)?.hood) > 0;
      switch (String(x.kind)) {
        case 'landlord': return [off('pay', '"Here. Pay him, and tell him who it came from."', '$200. They owe your house.', p.wealth < 200 ? '$200' : undefined), opt('lean', '"I will talk to the landlord."', `Nerve ${skill(p, 'nerve')}. They will owe you a great deal; the landlord will remember you too.`), opt('no', '"I am sorry. I cannot."', 'They go home. The block hears you said no.')];
        case 'son': return [off('precinct', '"I will have a word at the precinct."', 'The captain owes you. The family will owe you more.', capt ? undefined : 'no captain of yours'), off('lawyer', '"Get him a lawyer. Here."', '$300. They owe your house.', p.wealth < 300 ? '$300' : undefined), opt('no', '"The boy has to learn."', 'They go home.')];
        case 'shylock': return [off('pay', '"I will pay it off. You owe me instead, and I am patient."', '$500. They owe your house a great deal.', p.wealth < 500 ? '$500' : undefined), opt('word', '"I will speak to the shylock."', `Nerve ${skill(p, 'nerve')}. If he is somebody else's, they will not like it.`), opt('no', '"I cannot get into that."', 'They go home.')];
        case 'daughter': return [opt('word', '"I will have a word with him."', 'He will listen. They will owe you a great deal.'), opt('beat', '"He will not do it again."', 'He will not. They will owe you everything. The police may take an interest.'), opt('no', '"It is not my business."', 'It is a family matter. Everybody will say so.')];
      }
      return [opt('no', 'Go on')];
    },
    auto: () => 'no',
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c); const n = per(c, x.who);
      if (!n || !isAlive(n)) return;
      const hood = n.hood;
      const kind = String(x.kind);
      if (k === 'no') { remember(w, n.id, p.id, { kind: 'slight', act: 'refused_favour', w: 8 }); if (p.outfitId !== null) moveSentiment(w, hood, p.outfitId, -1, 0); return `${first(n)} thanked you for your time and went home. By Sunday the whole block knew, and the butcher gave you very thin slices.`; }
      if (p.outfitId !== null) moveSentiment(w, hood, p.outfitId, 2, 0);
      if (kind === 'landlord') {
        if (k === 'pay') { p.wealth -= 200; doFavour(c, p, n, 'small', 'paid the rent when the plant cut hours'); return `${first(n)} paid the landlord with your money and told him whose it was. The landlord has been very polite to the family since. They owe your house.`; }
        if (rng.chance(0.55 + (skill(p, 'nerve') - 10) * 0.04)) { grantFavour(c, p, n, 'large', 'straightened out the landlord'); p.rep.menace = Math.min(100, p.rep.menace + 1); return `You visited the landlord at his office. He found that the family was not behind after all, and apologised for the confusion, and offered you a cigar, and a second cigar for the road. ${first(n)}'s family owes yours a great deal.`; }
        hoodHeat(w, hood, 4); doFavour(c, p, n, 'small', 'tried to straighten out the landlord'); return 'The landlord\'s brother-in-law is a desk sergeant. The family stayed, but the precinct knows your name now.';
      }
      if (kind === 'son') {
        if (k === 'precinct') { grantFavour(c, p, n, 'large', 'got the boy out of the precinct'); return `The boy walked out of the precinct at midnight with his shoelaces in his hand and no charge. ${first(n)} kissed your hand. ${His(n)} family owes yours a great deal.`; }
        p.wealth -= 300; doFavour(c, p, n, 'small', 'paid the boy\'s lawyer');
        return rng.chance(0.6) ? 'The lawyer got the charge reduced to a fine. The boy has started saying hello to you on the street, standing up very straight, in a particular way.' : 'The lawyer did what he could. The boy got six months at Halloran. The family thanks you anyway; they know you tried.';
      }
      if (kind === 'shylock') {
        if (k === 'pay') { p.wealth -= 500; grantFavour(c, p, n, 'large', 'paid off the shylock'); return `You paid the shylock in full and told him to forget the address. ${first(n)}'s family owes yours instead now, and you are a gentler creditor.`; }
        if (rng.chance(0.5 + (skill(p, 'nerve') - 10) * 0.04)) { grantFavour(c, p, n, 'large', 'called off the shylock'); p.rep.menace = Math.min(100, p.rep.menace + 1); return `You found the shylock in a diner and sat down across from him without being asked, and ordered the pie. You did not say much. After that, he stopped coming on Fridays. ${first(n)}'s family owes yours a great deal.`; }
        slap(c, p, p); return 'The shylock works for people who did not appreciate the conversation. Your boss has heard about it. The family still owes you, for trying.';
      }
      if (kind === 'daughter') {
        const brute = { first: 'the man' };
        void brute;
        if (k === 'beat') { hoodHeat(w, hood, 4); addHeat(p, 4); grantFavour(c, p, n, 'life', 'dealt with the man who hit the daughter'); p.rep.menace = Math.min(100, p.rep.menace + 2); return `The man was found at the bottom of his own stairs with both arms broken. He moved to another borough when they came off the plaster, and has been very quiet at his new job. ${first(n)}'s family will owe yours for as long as anybody remembers.`; }
        grantFavour(c, p, n, 'large', 'had a word with the man who hit the daughter'); return 'You had a word with him outside his work, with two of your friends standing behind you. He listened very carefully, with his mouth a little open. The girl has stopped wearing long sleeves in summer.';
      }
    },
  },
  priest_visit: {
    title: (c) => `The priest from ${parish(c.w, me(c))}`,
    text: (c, x) => {
      const intro = `${evMonth(c)}. ${String(x.father)} from ${parish(c.w, me(c))} came to the house after the eleven o'clock, took his coffee black with three sugars, and admired the children and then the furniture, in that order.`;
      switch (String(x.kind)) {
        case 'roof': return `${intro} Then he talked about the roof, for twenty minutes, with a bucket in his voice. The roof leaks over the altar of Our Lady, and last Sunday it dripped on the Monsignor, and the diocese says it has no money, and everybody in the parish knows the diocese has money.`;
        case 'feast': return `${intro} The feast is next month. The band, the lights over the street, the sausage stands, the statue carried through the neighbourhood with money pinned to her robes: somebody has to pay for it, and somebody has to be seen to, and there is a long list of men who would like to be the second one.`;
        case 'confession': return `${intro} Then he put down his cup and said that he hears things, in his work, and that lately he has heard a few of them about you, and he is not a man who is easily shocked. He asked you, as a friend of the family, to think about your soul while there is time. He asked it twice, and he looked at the ham while he did.`;
      }
      return intro;
    },
    options: (c, x) => {
      const p = me(c);
      switch (String(x.kind)) {
        case 'roof': return [off('big', '"Fix the roof. Send me the bill."', '$800. The parish will remember. So will the old women, who remember everything.', p.wealth < 800 ? '$800' : undefined), off('some', '"Here is something for the fund."', '$100. Polite.', p.wealth < 100 ? '$100' : undefined), opt('no', '"Times are hard, Father."', 'He understands. The devout in your house may not.')];
        case 'feast': return [off('pay', '"The band, the lights, all of it. And I carry the statue."', '$600. The whole neighbourhood will see you under the Madonna.', p.wealth < 600 ? '$600' : undefined), off('pin', '"I will pin something to her robe."', '$100.', p.wealth < 100 ? '$100' : undefined), opt('no', '"Let somebody else do it this year."', 'Somebody else will, and be seen to.')];
        case 'confession': return [opt('promise', '"I will think about it, Father."', 'Honour, and a priest who will speak well of you.'), off('envelope', '"For the poor box."', '$300. He will take it. He may not forget what he heard.', p.wealth < 300 ? '$300' : undefined), opt('warn', '"Be careful what you hear, Father."', 'A threat to a priest. Some men in your own house will never forgive it.')];
      }
      return [opt('ok', 'Go on')];
    },
    auto: () => 'no',
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c);
      const devout = houseMembers(w, p.houseId).filter((m) => has(m, 'devout') && m.id !== p.id);
      const kind = String(x.kind);
      if (kind === 'roof') {
        if (k === 'big') { p.wealth -= 800; p.rep.honour = Math.min(100, p.rep.honour + 4); p.rep.generosity = Math.min(100, p.rep.generosity + 4); if (p.outfitId !== null) moveSentiment(w, p.hood, p.outfitId, 5, 0); for (const m of devout) remember(w, m.id, p.id, { kind: 'esteem', act: 'at_mass', w: 8 }); return 'The roof was finished by Easter, and it hasn\'t leaked since, and the Monsignor says so every Sunday. There is a small brass plate by the door of the sacristy with your family\'s name on it. Your mother polishes it herself.'; }
        if (k === 'some') { p.wealth -= 100; return 'Father thanked you, and put it in his pocket without looking at it, which is what good priests do, and which they do very fast.'; }
        for (const m of devout) remember(w, m.id, p.id, { kind: 'slight', act: 'at_mass', w: 5 });
        return 'He finished his coffee and left. Your mother did not speak to you at dinner, and passed you the potatoes like a woman handing over a prisoner.';
      }
      if (kind === 'feast') {
        if (k === 'pay') { p.wealth -= 600; p.standing = Math.min(100, p.standing + 3); p.rep.generosity = Math.min(100, p.rep.generosity + 3); if (p.outfitId !== null) moveSentiment(w, p.hood, p.outfitId, 6, 1); chron(w, { kind: 'action', text: `${nm(p)} carried the Madonna through ${w.hoods[p.hood]?.name ?? 'the neighbourhood'} at the feast, under lights ${he(p)} had paid for.`, people: [p.id], houses: [p.houseId], weight: 1, public: true }); return 'You carried the front of the statue up the avenue with the band behind you and the whole neighbourhood on the fire escapes. Old women touched your sleeve as you passed.'; }
        if (k === 'pin') { p.wealth -= 100; return 'You pinned a hundred-dollar bill to her robe as she passed. People noticed the size of it. A man behind you said it was too much, and a man behind him said it was too little.'; }
        return 'The Morrone brothers paid for the band this year, and carried the statue, and were seen to, and they will not let anybody forget it. One of them wept in front of the cameras.';
      }
      if (k === 'promise') { p.rep.honour = Math.min(100, p.rep.honour + 2); return 'Father blessed you at the door, with two fingers, like a man testing a stove. You have thought about it since, now and then, late at night, and then you have turned the radio on.'; }
      if (k === 'envelope') { p.wealth -= 300; return 'He took the envelope for the poor box. He looked at you a good while before he put it away, then asked if you would stay for dinner. You did not.'; }
      p.rep.menace = Math.min(100, p.rep.menace + 2); p.rep.honour = Math.max(-100, p.rep.honour - 8);
      for (const m of devout) remember(w, m.id, p.id, { kind: 'wound', act: 'threatened', w: 14 });
      return 'Father put on his hat and left without finishing his coffee. By the evening Mass your mother knew, and the Altar Society knew, and a woman you had never met crossed the street to avoid you.';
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

const FATHERS = ['Father Carmody', 'Father Lisi', 'Father Brennan', 'Monsignor Abate', 'Father Kowal', 'Father Doherty'];

/** Monthly: a neighbour at the door, the priest after Mass. Only for a player at home. */
export function lifeLettersMonthly(c: Ctx, month: number) {
  const { w, rng } = c;
  if (w.player.auto) return;
  const p = me(c);
  if (!p || !isAlive(p) || isInside(w, p) || age(w, p) < 18) return;
  // a long quiet: the small letters of a life come through, and after a season of nothing, one of them surely does
  const q = quietFor(w);
  const lull = q >= 90 ? 12 : q >= 60 ? 3 : 1;
  if (rng.chance((0.08 + Math.min(0.08, p.standing / 600)) * lull)) {
    const idx = w.idx;
    const pool: Person[] = [];
    for (const id of idx?.alive ?? []) {
      const q = w.people[id];
      if (q.hood !== p.hood || q.outfitId !== null || q.rank !== 'none' || q.houseId === p.houseId || w.houses[q.houseId]?.civilian !== true) continue;
      const a = age(w, q);
      if (a < 32 || a > 70) continue;
      pool.push(q);
      if (pool.length > 40) break;
    }
    if (pool.length) {
      const n = rng.pick(pool);
      if (n.tier !== 'full') { n.tier = 'full'; idx?.full.add(n.id); }
      const kinds = ['landlord', 'son', 'shylock', 'daughter'].filter((k) => k !== 'son' || n.children.some((id) => isAlive(w.people[id]) && w.people[id].sex === 'm' && age(w, w.people[id]) >= 14 && age(w, w.people[id]) <= 22) || rng.chance(0.3));
      raise(c, 'neighbour', { who: n.id, kind: rng.pick(kinds) });
    }
  }
  const holy = month === 2 || month === 3 || month === 7 || month === 11;
  if (rng.chance((holy ? 0.09 : 0.03) * lull) && p.wealth >= 50) {
    const crimes = p.kills > 0 || p.rep.menace > 30;
    raise(c, 'priest_visit', { kind: crimes && rng.chance(0.3) ? 'confession' : month === 7 || month === 8 ? 'feast' : rng.pick(['roof', 'feast']), father: FATHERS[(p.hood + yearOf(w.day)) % FATHERS.length] });
  }
}
import { raise } from './events';
import { quietFor } from './director';

export const LETTERS: Record<string, EventSpec> = { ...work, ...deniable, ...moment, ...life };
export const LETTER_DOMAINS: Record<string, keyof Delegation> = { job_done: 'notices', deniable_report: 'notices' };
export const LETTER_CHOOSERS: Record<string, (c: Ctx, x: X) => string | undefined> = {};
void YEAR; void closeKin; void beating;
