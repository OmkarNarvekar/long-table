// Arrests and trials: the file, the indictment, the lawyer, the witness, the verdict, the men who are picked up, and the man who is.
import { murder } from '../../acts';
import { callCivicDebt, civicDebts } from '../../favours';
import { flip } from '../../informants';
import { noteKilling } from '../../knows';
import { addHeat, addOutfitHeat, caseStrength } from '../../law';
import { releaseFromPrison, jail } from '../../prison';
import { lawyerKept, lawyerPrice } from '../../precautions';
import { cover, seatsOf, startCrusade } from '../../seats';
import { members } from '../../outfits';
import { raise, addHeatTo, payFromPurse } from '../../events';
import { jobNoun } from '../../jobs';
import { JOB } from '../../data/jobs';
import { Later, PersonPart, NotePart } from '../../directors/parts';
import { has } from '../../scenekit';
import { isAlive, remember, skill } from '../../world';
import { yearOfDay } from '../../text';
import { mum } from '../street/kit';
import type { Outcome } from '../card';
import type { Stage } from '../stage';
import { best, came, dock, given, Matter, outfit, theCase } from './kit';

/** Anybody that whoever brings the letter names. */
const named = () => new PersonPart({ age: [0, 120], anywhere: true });

// ---------------------------------------------------------------- the file

const leadOf = (s: Stage) => { const i = theCase(s); return i ? s.w.people[i.lead] : undefined; };
const known = (s: Stage) => !!theCase(s) && !!outfit(s);
const leadAlive = (s: Stage) => known(s) && isAlive(leadOf(s));

const caseKnown = new Matter('case_known', {
  stamp: 'THE LAW', art: 'court', domain: 'law',
  choice: (s) => ((outfit(s)?.heat ?? 0) > 45 ? 'quiet' : 'ignore'),
  cast: {
    inv: given(),
    lead: new NotePart(({ w }, x) => (w.people[w.cases?.find((v) => v.id === Number(x.inv))?.lead ?? -1] ? 'yes' : 'no')),
    clean: new NotePart(({ w }, x) => { const q = w.people[w.cases?.find((v) => v.id === Number(x.inv))?.lead ?? -1]; return q && has(q, 'honest') ? 'yes' : 'no'; }),
  },
  title: `Word from downtown`,
  words: `A friend who should not be telling you this tells you anyway, over [a man? a shave|coffee]: {trialagency} has opened a file on {trialfamily}. [lead:yes? {trialleadfull} is running it][clean:yes? , and people say there is no envelope thick enough][lead:yes? .]`,
  answers: {
    quiet: {
      say: `"Everybody takes a vacation. Close the card games, close your mouths."`, hint: `Less money for a season. Less for them to watch.`,
      does: [(s) => {
        const o = outfit(s); if (!theCase(s) || !o) return;
        o.goal = { kind: 'quiet', since: s.w.day }; o.heat = Math.max(0, (o.heat ?? 0) - 12);
        for (const m of members(s.w, o)) if (m.heat) m.heat *= 0.7;
      }],
      ends: `The card games closed for a month. The men took their wives to the shore.`,
    },
    reach: {
      if: (s) => s.you.outfitId !== null, say: `"Find out what the man running it wants."`, hint: `Some men want money. Some want your head on their wall.`,
      goes: [
        { when: (s) => !leadAlive(s), ends: '' },
        {
          when: (s) => has(leadOf(s)!, 'crooked'), odds: 0.6,
          does: [(s) => { const inv = theCase(s)!; outfit(s)!.cash -= 2500; inv.phaseSince = s.w.day; inv.evidence = inv.evidence.slice(0, Math.floor(inv.evidence.length / 2)); }],
          ends: `{trialleadname} took $2,500 and a promise. Half of what they had went into the wrong file.`,
        },
        {
          when: (s) => has(leadOf(s)!, 'honest'),
          does: [(s) => {
            const q = leadOf(s)!, o = outfit(s)!, seat = seatsOf(s.w).find((y) => y.holder === q.id);
            if (seat) startCrusade(s.c, seat, o, 'an offer made through a friend');
            remember(s.w, q.id, s.you.id, { kind: 'wound', act: 'offered_bribe', w: 25 });
          }],
          ends: `{trialleadname} did not take the meeting. {trialleadhe} took notes on who asked for it.`,
        },
        { ends: `{trialleadname} listened, said nothing, and paid for {trialleadhis} own coffee.` },
      ],
    },
    ignore: { say: `"Let them dig."`, hint: `Nothing changes.`, ends: '' },
  },
  auto: 'ignore',
});

// ---------------------------------------------------------------- the indictment

const strength = (s: Stage) => { const i = theCase(s); return i ? caseStrength(s.w, i, s.you.id) : 0; };
const charged = (s: Stage) => !!dock(s);

const indicted = new Matter('indicted', {
  stamp: 'INDICTED', art: 'court',
  cast: {
    inv: given(),
    bail: new NotePart(({ w }, x) => (w.cases?.find((v) => v.id === Number(x.inv))?.defendants?.find((d) => d.id === w.player.charId)?.bail ? 'yes' : 'no')),
    file: new NotePart(({ w }, x) => { const i = w.cases?.find((v) => v.id === Number(x.inv)), n = i ? caseStrength(w, i, w.player.charId) : 0; return n >= 40 ? 'great' : n >= 25 ? 'enough' : 'thin'; }),
  },
  title: `Indicted`,
  words: `They came at six, before the coffee, with a photographer who asked you to turn your good side. The charge is {trialcharge}. [bail:yes? You made bail before lunch.|The judge denied bail. You are on Halloran Island until the trial.]

Your lawyer has seen the papers. [file:great? He says they have a great deal, and he says it twice.][file:enough? He says they have enough to be going on with.][file:thin? He says it is thinner than it looks, and he looks happy for the first time all week.] The prosecutor has let it be known that a plea would be welcome, and a conversation more welcome still.`,
  answers: {
    fight: {
      say: `"We fight it."`, hint: `A trial. Lawyers, witnesses, a jury of strangers.`,
      does: [(s) => raise(s.c, 'trial_lawyer', { inv: theCase(s)!.id })],
      ends: `Then it goes to a jury of twelve strangers, and one of them has a cold.`,
    },
    plea: {
      if: (s) => strength(s) >= 18, say: `"Take the plea."`, hint: `Less than half the time, for certain. The men will understand. Some of them.`,
      does: [(s) => { dock(s)!.plea = true; }],
      ends: `Your lawyer went downtown with a number. They took it.`,
    },
    talk: {
      say: `"Tell them I want to talk."`, hint: `The charges go away. You become something else.`,
      does: [(s) => {
        dock(s)!.cooperating = true;
        flip(s.c, s.you, theCase(s)!);
        if (s.you.inside?.pretrial) releaseFromPrison(s.c, s.you, 'bail');
      }],
      ends: `A room with no windows and a tape recorder. You talked for six hours. When you came out the charges were gone, and so was something else.`,
    },
  },
  auto: 'fight',
}, { open: charged });

// ---------------------------------------------------------------- the lawyer

/** What he can lay his hands on, with the family's if it is his to spend. */
const purse = (s: Stage) => { const o = outfit(s); return s.you.wealth + (o && (s.you.rank === 'boss' || s.you.rank === 'underboss') ? o.cash + o.clean : 0); };
const short = (s: Stage, n: number) => (purse(s) < n ? `$${n.toLocaleString('en-US')}` : undefined);
/** The case goes on to whoever is going to testify, if somebody is. */
const toWitness = (s: Stage) => {
  const inv = theCase(s)!;
  const rat = inv.sources.map((id) => s.w.people[id]).find((q) => isAlive(q) && (s.w.informants ?? []).some((i) => i.person === q.id && i.kind === 'flipped'));
  if (rat) raise(s.c, 'trial_witness', { inv: inv.id, rat: rat.id });
};
const hire = (cost: (s: Stage) => number, grade: number) => (s: Stage) => { payFromPurse(s.c, s.you, cost(s)); dock(s)!.lawyer = grade; };
const tooKept = (s: Stage) => lawyerKept(s.w);

const trialLawyer = new Matter('trial_lawyer', {
  stamp: 'THE TRIAL', art: 'court',
  cast: { inv: given() },
  title: `Your lawyer`,
  words: `The trial is set for the first Monday. A good lawyer can make a jury hear a doubt where there was a story. {triallawyer} has not lost in years, and sends a bill to match.`,
  answers: {
    court: { say: `"The court can give me one."`, hint: `Free. The court's lawyer will have read the file in the hallway.`, does: [hire(() => 0, 0), toWitness], ends: `The lawyer was very young.` },
    local: {
      say: [[tooKept, `"Call my man."`], [(s: Stage) => !tooKept(s), `"Get the lawyer from the neighbourhood."`]],
      hint: [[tooKept, `Your lawyer, on retainer. Already paid for. He knows the judges by their first names.`], [(s: Stage) => !tooKept(s), `$800. He knows the judges by their first names.`]],
      does: [hire((s) => lawyerPrice(s.w, 800), 1), toWitness],
      ends: `The lawyer shook your hand and called the judge by his first name.`,
    },
    best: { say: `"Get {triallawyer}."`, hint: `$4,000. The best there is.`, does: [hire(() => 4000, 2), toWitness], ends: `Mr. {triallawyer} took your hand in both of his and said, "Now, from the beginning."` },
    juror: {
      if: (s) => skill(s.you, 'cunning') >= 11 || cover(s.w, s.you.outfitId, ['clerk']) > 0.4,
      say: `"The best lawyer, and somebody talks to a juror."`, hint: `$6,000. If it comes out, it is a second charge.`,
      does: [hire(() => 6000, 2)],
      goes: [
        { odds: 0.2, does: [(s) => { dock(s)!.tamper = -0.12; addHeatTo(s.you, 20); }], ends: `Somebody talked to the juror. The juror talked to the judge.` },
        { does: [(s) => { const d = dock(s)!; d.tamper = (d.tamper ?? 0) + 0.12; }, toWitness], ends: `Mr. {triallawyer} took your hand in both of his and said, "Now, from the beginning."` },
      ],
    },
  },
  auto: 'local',
}, {
  open: charged,
  noted: { local: (s) => (tooKept(s) ? undefined : short(s, 800)), best: (s) => short(s, 4000), juror: (s) => short(s, 6000) },
});

// ---------------------------------------------------------------- the witness at the trial

const rat = (s: Stage) => s.p('rat')!;
/** The witness is shot on the way, if anybody can get at him. `spotted`: what it costs to try and fail. */
const silence = (spotted: (s: Stage) => void) => (s: Stage) => {
  const inv = theCase(s)!, r = rat(s), shooter = best(s, r.id);
  if (!shooter) { s.x.out = 'nobody'; return; }
  if (r.inside || (inv.agency === 'federal' && yearOfDay(s.w.day) >= 1970 && s.rng.chance(0.6))) { spotted(s); s.x.out = 'guarded'; return; }
  murder(s.c, shooter, r, {}); noteKilling(s.w, s.you, shooter, r);
  s.x.out = 'done';
};
const tried = (guarded: string): Outcome[] => [
  { when: came('nobody'), ends: `There was nobody to send.` },
  { when: came('guarded'), ends: guarded },
  { ends: `{rat} did not make it to the courthouse.` },
];
const inCase = (s: Stage) => !!dock(s) && isAlive(s.p('rat'));
const unheard = (s: Stage) => { for (const e of theCase(s)!.evidence) if (e.source === rat(s).id) e.lost = true; };

const trialWitness = new Matter('trial_witness', {
  stamp: 'THE TRIAL', art: 'court',
  cast: { inv: given(), rat: named() },
  title: `{rat} is going to testify`,
  words: `The witness list came this morning. {rat.full} is on it. You have eaten at {rat.his} mother's table, twice, and she sent you home with the leftovers. {rat.He} has been talking for a long time, and {rat.he} is going to say it all again in a courtroom.`,
  answers: {
    let: { say: `"Let {rat.him} talk."`, hint: `The jury hears it.`, ends: `You let {rat.him} talk.` },
    discredit: {
      say: `"Tell the lawyer to take {rat.him} apart."`, hint: `Every lie {rat.he} ever told, read back to {rat.him}. Depends on the lawyer.`,
      does: [(s) => { const d = dock(s)!; d.tamper = (d.tamper ?? 0) + [0.02, 0.05, 0.1][d.lawyer ?? 0]; }],
      ends: `Your lawyer spent a week with a private detective and a stack of old arrest reports.`,
    },
    buy: {
      say: `"Make {rat.him} an offer."`, hint: `$3,000. A {rat.man} who talks once can stop talking.`,
      does: [(s) => payFromPurse(s.c, s.you, 3000)],
      goes: [
        { odds: 0.45, does: [unheard], ends: `{rat} took the money and remembered nothing on the stand. Asked {rat.his} own address, {rat.he} wanted to check.` },
        { does: [(s) => { const d = dock(s)!; d.tamper = (d.tamper ?? 0) - 0.05; addHeatTo(s.you, 10); }], ends: `{rat} took the money to the prosecutor. It is evidence now.` },
      ],
    },
    kill: {
      say: `"Make sure {rat.he} never gets there."`, hint: `Heat, and blood that will be remembered. If it works, the case loses its witness.`,
      does: [silence((s) => addHeatTo(s.you, 15))],
      goes: tried(`The marshals had {rat} in a hotel with no name. Your man came back without getting near {rat.him}.`),
    },
  },
  auto: 'discredit',
}, { open: inCase, noted: { buy: (s) => (s.you.wealth < 3000 && s.you.rank !== 'boss' ? '$3,000' : undefined) } });

// ---------------------------------------------------------------- the verdict

const verdict = new Matter('verdict', {
  stamp: 'THE VERDICT', art: 'court',
  cast: { inv: given(), verdict: given(), years: given(), charge: given(), long: new NotePart((_c, x) => (Number(x.years) >= 5 ? 'yes' : 'no')) },
  title: [['verdict:acquitted', `Not guilty`], ['verdict:dropped', `The charges are dropped`], [['!verdict:acquitted', '!verdict:dropped'], `Guilty`]],
  words: [
    ['verdict:acquitted', `The foreman stood up, unfolded a piece of paper, and said two words. [a mother living? Your|Somebody's] mother fainted into the arms of a very surprised bailiff. You walked out into a crowd of photographers and did not smile until you were in the car.`],
    ['verdict:dropped', `The charges went away quietly, the way they do for [a man? men|women] who have talked. Nobody at the table asks how. Some of them are wondering.`],
    [['!verdict:acquitted', '!verdict:dropped'], `[verdict:plea? You stood up and said the word your lawyer had told you to say.|The foreman did not look at you.] The judge gave you {trialyears}. [long:yes? Coldwater, or worse.|It could have been worse. Your lawyer says so, and he is still smiling.] [people of his own? Your people will have to look after things now. Some of them will look after them too well.|Nobody will be looking after things for you now.]`],
  ],
  answers: { ok: { say: `Continue` } },
});

// ---------------------------------------------------------------- one of yours is indicted

const man = (s: Stage) => s.p('man')!;
const his = (s: Stage) => { const i = theCase(s); return i && s.p('man') ? i.defendants?.find((d) => d.id === man(s).id) : undefined; };
const lookedAfter = (s: Stage, kind: 'debt' | 'bond', n: number) => remember(s.w, man(s).id, s.you.id, { kind, act: 'looked_after_me', w: n });
const money = (s: Stage) => { const o = outfit(s); return o ? o.cash + o.clean : 0; };

const lawTrouble = new Matter('law_trouble', {
  stamp: 'THE LAW', art: 'court', domain: 'law',
  choice: (s) => (money(s) > 12000 ? 'best' : money(s) > 3000 ? 'local' : 'alone'),
  cast: {
    inv: given(), man: named(),
    bail: new NotePart(({ w }, x) => (w.cases?.find((v) => v.id === Number(x.inv))?.defendants?.find((d) => d.id === Number(x.man))?.bail === false ? 'no' : 'yes')),
  },
  title: [`{man} is indicted`, `They've charged {man}`, `{man} needs a lawyer`],
  words: [`{man.full} was picked up this morning, charged with {trialmancharge}. [bail:no? {man.He} is on Halloran Island until the trial.|{man.He} made bail.] A {man.man} who is looked after keeps {man.his} mouth shut. A {man.man} who is not starts doing arithmetic.`, `{man.full} missed an appointment this morning. {man.He} had another one, downtown, with a photographer and an ink pad. They've charged {man.him} with {trialmancharge}, and [bail:no? {man.he}'ll be on Halloran Island until the trial|{man.he} was out on bail by the afternoon]. {man.He} hasn't said anything to anybody yet. {man.He} has asked who's paying for the lawyer.`, `They came for {man.full} with four cars, and three of them turned out to be for show. It's {trialmancharge}. [bail:no? No bail. {man.He} went over to Halloran Island in the last boat, holding {man.his} belt in {man.his} hand.|{man.He} made bail, and walked home, because nobody had thought to send a car.] What {man.he} does next depends a good deal on what you do.`, `They read it out to {man.full} downtown this morning: {trialmancharge}. “Is that all?” {man.he} said. [bail:no? {man.He} was very cheerful until the judge said that there wouldn't be any bail.|{man.He} was very cheerful about it, and {man.he} made bail, and {man.he} has been less cheerful since.] There'll be a trial. {man.He}'d like to hear from you before there's a lawyer.`],
  answers: {
    best: {
      say: `"Get {man.him} {triallawyer}."`, hint: `$2,500 from the family.`,
      does: [(s) => { const o = outfit(s); if (o) o.cash -= 2500; his(s)!.lawyer = 2; lookedAfter(s, 'debt', 18); }],
      ends: [`{triallawyer} took the case.`, `{triallawyer} took the case, and took {man} to lunch.`, `{triallawyer} has it now, and has read the charge twice and sent out for a sandwich. That's supposed to be a good sign.`],
    },
    local: {
      say: `"Get {man.him} the lawyer from the neighbourhood."`, hint: `$600.`,
      does: [(s) => { const o = outfit(s); if (o) o.cash -= 600; his(s)!.lawyer = 1; lookedAfter(s, 'bond', 6); }],
      ends: `It is something. The lawyer has a gravy stain on his tie and a very warm handshake.`,
    },
    lean: {
      say: `"Lean on the witnesses."`, hint: `Heat. Witnesses who are leaned on sometimes forget, and sometimes go to the newspapers.`,
      does: [(s) => { const d = his(s)!; d.tamper = (d.tamper ?? 0) + 0.08; addHeatTo(s.you, 12); const o = outfit(s); if (o) addOutfitHeat(o, 6); }],
      ends: [`Two men stood outside a witness's building for a week. Nobody said anything to anybody.`, `There's a witness who has gone to stay with a sister. Two men carried the cases down to the car. Nobody had asked them to.`],
    },
    alone: {
      say: `"{man.He} is on {man.his} own."`, hint: `Nothing spent. {man.He} will remember it.`,
      does: [(s) => remember(s.w, man(s).id, s.you.id, { kind: 'betrayal', act: 'left_me_inside', w: 20 })],
      ends: [`{man} got the lawyer the court gave {man.him}.`, `{man} has a lawyer from the court, who has called {man.him} by three different names so far.`, `The court found somebody for {man}. {man.He} asked if there'd been any word from you, and was told that there hadn't.`],
    },
  },
  auto: 'local',
}, { open: (s) => !!his(s) });

// ---------------------------------------------------------------- a witness, for the boss

const onList = (s: Stage) => isAlive(s.p('rat')) && !!theCase(s) && !!outfit(s);

const witness = new Matter('witness', {
  stamp: 'A WITNESS', art: 'court', domain: 'law',
  choice: (s) => (has(s.you, 'cruel') || has(s.you, 'vindictive') || has(s.you, 'hotblooded') ? 'kill' : 'family'),
  cast: { inv: given(), rat: named(), mum: mum('rat') },
  title: `{rat.last} on the witness list`,
  words: [`The prosecution's witness list has a name on it that nobody at your table expected: {rat.full}. {rat.He} sat at your table. {rat.He} has been talking since {trialsince}.`, `Your lawyer read you the witness list over the telephone, and stopped at the seventh name, and asked if you were sitting down. It's {rat.full}. {rat.He} has been to your table more often than the lawyer has. They've had {rat.him} talking since {trialsince}.`, `There are eleven names on the prosecution's list. Ten of them are policemen. The other one is {rat.full}, who has sat at your table and passed you the bread, and who's been telling them about it since {trialsince}.`],
  answers: {
    kill: {
      say: `"{rat} does not get to the courthouse."`, hint: `Blood and heat. If it works, the case loses its witness.`,
      does: [silence(() => undefined)],
      goes: tried(`The marshals had {rat} somewhere nobody could find.`),
    },
    family: {
      say: `"Talk to {rat.his} family."`, hint: `Sometimes a {rat.man} recants for {rat.his} mother.`,
      goes: [
        { odds: 0.35, does: [unheard], ends: `{rat}'s [mum? mother|family] went to see the prosecutor. {rat} recanted on the stand.` },
        { ends: [`{rat}'s family closed the door.`, `{rat}'s family didn't answer the bell. The curtain moved, upstairs, and then a light went off.`] },
      ],
    },
    let: { say: `"Let it be."`, hint: `The jury hears it.`, ends: '' },
  },
  auto: 'family',
}, { open: onList });

// ---------------------------------------------------------------- picked up

const years = (s: Stage) => Math.max(1, s.n('years') || 1);
const theJob = (s: Stage) => (s.w.jobs ?? []).find((j) => j.id === s.n('job'));
const crime = (s: Stage) => { const j = theJob(s); return j ? jobNoun(j.def).replace(/^the /, '') : 'a job'; };
const owedThere = (s: Stage) => { const j = theJob(s); return s.you.outfitId !== null && j ? civicDebts(s.w, s.you.outfitId, j.hood).length : 0; };
/** The trial is over in an afternoon. `better` is what the answer took off the odds of a conviction. */
const tryHim = (s: Stage, better: number) => {
  const { w, rng } = s, p = s.you, j = theJob(s), alibi = s.p('alibi');
  const odds = 0.62 + (p.heat ?? 0) / 300 - (has(p, 'didtime') ? 0 : 0.04) - cover(w, p.outfitId, ['judge', 'da'], j?.hood) * 0.3 - better;
  if (rng.chance(Math.max(0.08, Math.min(0.9, odds)))) { jail(s.c, p, years(s), crime(s)); s.x.out = 'jail'; return; }
  addHeat(p, 15);
  if (alibi) remember(w, p.id, alibi.id, { kind: 'debt', act: 'gave_alibi', w: 14 });
};
const jury: Outcome[] = [
  { when: [came('jail'), (s) => s.x.asked === 'alibi' && !s.p('alibi')], ends: `The jury was out one afternoon, long enough to get a free lunch. {trialterm}. The family that owed you did not come to court.` },
  { when: came('jail'), ends: `The jury was out one afternoon, long enough to get a free lunch. {trialterm}.` },
  { when: 'alibi', ends: `{alibi.full} took the stand and swore you were at {alibi.his} kitchen table all night, eating {trialcook} cooking. {alibi.He} knew the menu, the brand of the wine and the colour of the tablecloth. The jury believed every word, and two of them asked for the recipe. You walked out into the sunshine.` },
  { ends: `Not guilty. You walked out into the sunshine with your coat over your arm. The detective watched you go, working the toothpick from one side of his mouth to the other.` },
];
/** The plea: half the time, for certain. */
const pleaded = (s: Stage) => { const y = Math.max(1, Math.round(years(s) / 2)); jail(s.c, s.you, y, crime(s)); s.x.plea = y; };

const pinched = new Matter('pinched', {
  stamp: 'PICKED UP', art: 'bars',
  cast: {
    job: given(), years: given(),
    from: new NotePart(({ w }, x) => (w.jobs?.some((j) => j.id === Number(x.job) && JOB[j.def]) ? 'car' : w.people[w.player.charId].sex === 'm' ? 'kitchen' : 'slippers')),
    alibi: new Later(),
  },
  title: `Picked up`,
  words: `They pulled you out of [from:car? a car on {trialjobhood}][from:kitchen? your own kitchen, in your undershirt][from:slippers? your own kitchen, in your slippers] and put the bracelets on, for {trialjob}. The detective, who has a toothpick and a lot of opinions, says the district attorney is talking about {trialterm}. Your lawyer says the district attorney talks about a lot of things, and so does the detective.`,
  answers: {
    local: {
      say: [[tooKept, `"Call my man."`], [(s: Stage) => !tooKept(s), `"Get me the lawyer from the neighbourhood."`]],
      hint: [[tooKept, `Your lawyer, on retainer. Already paid for. He knows the judges by their first names.`], [(s: Stage) => !tooKept(s), `$600. He knows the judges by their first names.`]],
      does: [(s) => { s.you.wealth -= lawyerPrice(s.w, 600); tryHim(s, 0.15); }],
      goes: jury,
    },
    best: { say: `"Get me the best there is."`, hint: `$2,500. Juries listen to a man like that.`, does: [(s) => { s.you.wealth -= 2500; tryHim(s, 0.3); }], goes: jury },
    alibi: {
      say: `"Somebody on the block saw me somewhere else."`, hint: `A family that owes yours swears to it. If the jury believes them, you walk.`,
      does: [(s) => {
        s.x.asked = 'alibi';
        const q = s.you.outfitId !== null ? callCivicDebt(s.c, s.you.outfitId, theJob(s)?.hood, 'gave_alibi') : undefined;
        if (q) s.x.alibi = q.id;
        tryHim(s, q ? 0.4 : 0);
      }],
      goes: jury,
    },
    plea: { say: `"Take whatever they offer."`, hint: `Half the time, for certain. The men will understand.`, does: [pleaded], ends: `You stood up in front of the judge, who was eating a sandwich, and said the word. {trialpleaded}.` },
  },
  auto: (s) => (s.you.wealth >= 2500 ? 'best' : s.you.wealth >= 600 ? 'local' : 'plea'),
}, {
  shut: {
    local: (s) => (!tooKept(s) && s.you.wealth < 600 ? '$600' : undefined),
    best: (s) => (s.you.wealth < 2500 ? '$2,500' : undefined),
    alibi: (s) => (owedThere(s) ? undefined : 'nobody owes you there'),
  },
});

export const COURT_CARDS = [caseKnown, indicted, trialLawyer, trialWitness, verdict, lawTrouble, witness, pinched];
