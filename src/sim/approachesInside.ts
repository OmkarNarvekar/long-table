// Inside: what a man can do about the men he is locked up with, and how little he can do about anybody else. A cell has
// no pier to walk along and no table to book, so the dossier of a man on the outside offers a letter, a parcel and a
// debt called in by post. The men on the tier offer what a tier offers: a carton of cigarettes, a place at the table, a
// word in the yard, a fist. They show only while the player is inside, and only for the men inside with him.
//
// These extend the verbs in approaches.ts the way approaches2.ts and approaches3.ts do; nothing there imports this.
import { remember, skill } from './world';
import { dig } from './mind';
import { enlist } from './family';
import { first, he, He, his, him } from './text';
import { clamp, secretWords, VERBS, type AX } from './approaches';
import { seatsOf } from './seats';
import { earnJuice } from './prison/juice';

const SHORT: Record<string, string> = { halloran: 'Halloran', coldwater: 'Coldwater', federal: 'Marlow Creek' };
/** Where the player is locked up, for the line that says why most of the dossier is closed. */
export const insideName = (key: string | undefined) => SHORT[key ?? ''] ?? 'prison';

/** The price of a thing in the year it is bought. */
const price = (x: AX, n: number) => Math.max(5, Math.round((n * (1 + Math.max(0, x.yr - 1945) / 60)) / 5) * 5);
const juice = (p: AX['t']) => p.inside?.juice ?? 0;
/** Standing moves, but only what the act is worth: a kindness earns almost nothing, and the same kindness again earns less. */
const bump = (w: AX['w'], p: AX['t'], n: number) => {
  if (!p.inside) return;
  if (n > 0 && p.id === w.player.charId) earnJuice(w, p, 'tier', n * 0.8);
  else p.inside.juice = Math.max(0, Math.min(100, p.inside.juice + n));
};
/** What they think of you, from -1 to 1. */
const warm = (x: AX) => Math.max(-1, Math.min(1, (x.f.affection + x.f.trust) / 200));
/** How much more weight you carry in here than he does, from -1 to 1. */
const weight = (x: AX) => Math.max(-1, Math.min(1, (juice(x.pl) - juice(x.t)) / 60));

/** A man locked up in the same place as the player. */
export const onTheTier = (x: AX) => !!x.pl.inside && !!x.t.inside && x.t.inside.prison === x.pl.inside.prison && x.t.id !== x.pl.id;
/** The man who holds the guards' seat at the prison the player is in. */
export const withTheGuard = (x: AX) => !!x.pl.inside && x.t.id !== x.pl.id && seatsOf(x.w).some((s) => s.kind === 'guards' && s.key === x.pl.inside!.prison && s.holder === x.t.id);
const ours = (x: AX) => onTheTier(x) && x.pl.outfitId !== null && x.t.outfitId === x.pl.outfitId;
/** Somebody a man in a cell can still reach: by letter, by the visiting room, by his people. */
const reachable = (x: AX) => !!x.pl.inside && x.t.id !== x.pl.id && !onTheTier(x) && x.a >= 8;

// ---------------------------------------------------------------- kindness and debt

VERBS.push({
  key: 'in_share', group: 'kind', hours: 1, label: 'Share what you have',
  hint: 'Cigarettes, a candy bar, a newspaper two days old. Inside, a small kindness is a large debt.',
  show: (x) => onTheTier(x) || withTheGuard(x),
  opts: [
    {
      key: 'smokes', label: 'A carton of cigarettes', cost: (x) => price(x, 30),
      hint: 'Cigarettes are money in here. A man who is handed a carton remembers who handed it.',
      run: (c, x) => {
        remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'shared_commissary', w: Math.max(2, 8 * x.dim) });
        bump(x.w, x.pl, 1);
        x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 1);
        return `${first(x.t)} took the carton the way men take things in here, without a word and without looking at you. Cigarettes are money inside, and a carton is a fortune. By supper half the tier knew where it had come from.`;
      },
    },
    {
      key: 'table', label: 'A place at your table in the mess hall', stat: 'presence', show: onTheTier,
      hint: 'Where a man sits at meals says whose he is. Give him a seat and the tier will say he is yours.',
      odds: (x) => clamp(0.55 + weight(x) * 0.15 + warm(x) * 0.2 + (skill(x.pl, 'presence') - 8) * 0.02),
      run: (c, x, good) => {
        if (!good) return `${first(x.t)} thanked you and said ${he(x.t)} was fine where ${he(x.t)} was. ${He(x.t)} ate with ${his(x.t)} own people. It was polite. The whole room saw it, and a man at the end of the table laughed into ${his(x.t)} beans.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'did_time_together', w: Math.max(2, 8 * x.dim) });
        remember(c.w, x.pl.id, x.t.id, { kind: 'bond', act: 'did_time_together', w: Math.max(1, 4 * x.dim) });
        bump(x.w, x.t, 2); bump(x.w, x.pl, 1);
        return `${first(x.t)} sat down at your table at supper with ${his(x.t)} tray held in both hands, like a man carrying something that might spill. Nobody has bothered ${him(x.t)} since. The men at the next table noticed who ${he(x.t)} sits with now.`;
      },
    },
    {
      key: 'papers', label: 'Read his legal papers', stat: 'acumen', show: onTheTier,
      hint: 'Half the men in here are doing time on a sentence nobody explained to them. A man who can read the small print is worth a great deal.',
      odds: (x) => clamp(0.5 + (skill(x.pl, 'acumen') - 8) * 0.04),
      run: (c, x, good) => {
        if (!good) return `You read it twice and it said the same thing both times. ${first(x.t)} nodded as if ${he(x.t)} had expected as much, and thanked you for trying.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'esteem', act: 'taught_me', w: Math.max(2, 8 * x.dim) });
        remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'shared_commissary', w: Math.max(1, 4 * x.dim) });
        return `You read it twice by the light from the corridor. There was a mistake in the dates, and a second in the sentence, and a third that was only a typist's. ${first(x.t)} sent it out to ${his(x.t)} lawyer that week with your pencil marks on it, and ${he(x.t)} has not forgotten who made them.`;
      },
    },
  ],
});

VERBS.push({
  key: 'in_back', group: 'kind', hours: 1, label: (x) => `Stand with ${first(x.t)}`,
  hint: 'A man on his own in here gets leaned on. Stand where the yard can see you stand, and he is somebody\'s man.',
  show: (x) => onTheTier(x) && juice(x.t) < juice(x.pl) + 10,
  opts: [
    {
      key: 'stand', label: 'Stand beside him in the yard', stat: 'nerve',
      hint: 'You say nothing. You only let it be seen.',
      odds: (x) => clamp(0.62 + (skill(x.pl, 'nerve') - 8) * 0.03 + weight(x) * 0.1),
      run: (c, x, good) => {
        if (!good) { bump(x.w, x.pl, -3); return `You stood where the yard could see you, and the yard saw that you were not as big as you looked. ${first(x.t)} studied ${his(x.t)} shoes, and a man on the bench laughed into his hand.`; }
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'was_there', w: Math.max(2, 10 * x.dim) });
        bump(x.w, x.t, 3); bump(x.w, x.pl, 1);
        x.pl.rep.honour = Math.min(100, x.pl.rep.honour + 1);
        return `You walked out into the yard and stood next to ${first(x.t)}, close enough to touch, and said nothing. Two men who had been watching ${him(x.t)} found something else to look at, very fast. ${He(x.t)} has not stopped thanking you with ${his(x.t)} eyes since, like a dog.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- the quiet ways

VERBS.push({
  key: 'in_pass', group: 'kind', hours: 1, label: (x) => `Pass the time with ${first(x.t)}`,
  hint: 'No favour asked and none given. A word on the stairs, a cup of tea, the weather. Most of what keeps a man alive in here is this.',
  show: (x) => onTheTier(x) || withTheGuard(x),
  opts: [
    {
      key: 'word', label: 'A word on the tier',
      hint: 'It costs an hour, and it is remembered longer than it was worth.',
      run: (c, x) => {
        if (withTheGuard(x)) return `You said good morning to ${first(x.t)} and ${he(x.t)} said it back. In a place like this, that is a conversation.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'did_time_together', w: Math.max(1, 3 * x.dim) });
        return `You and ${first(x.t)} stood at the rail for an hour and talked about the food, the weather and a man you both used to know. Neither of you asked for anything. It was the best hour of the week.`;
      },
    },
  ],
});

VERBS.push({
  key: 'in_aloof', group: 'kind', hours: 1, label: (x) => `Keep clear of ${first(x.t)}`,
  hint: 'A man who wants nothing from anybody is hard to hurt. Be seen to keep your distance, and be polite about it.',
  show: onTheTier,
  opts: [
    {
      key: 'distance', label: 'Keep your distance',
      hint: 'You eat at the other end of the room and say nothing. Nobody can say you gave offence.',
      run: (_c, x) => {
        bump(x.w, x.pl, 0.5);
        return `You ate at the far end of the hall and let ${first(x.t)} have the near one. Nothing was said. A man who wants nothing is a man nobody has to deal with.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- pressure

VERBS.push({
  key: 'in_lean', group: 'hard', hours: 1, label: (x) => `Lean on ${first(x.t)}`,
  hint: 'The yard has its own law, and it is a short one: whoever can take, takes, and the rest pay.',
  show: (x) => onTheTier(x) && !ours(x),
  opts: [
    {
      key: 'cut', label: 'Take a cut of his commissary', stat: 'nerve',
      hint: 'A man with a standing order from his people has something to take. The tier calls it protection.',
      odds: (x) => clamp(0.5 + weight(x) * 0.3 + (skill(x.pl, 'nerve') - 8) * 0.02),
      run: (c, x, good) => {
        if (!good) { bump(x.w, x.pl, -3); return `${first(x.t)} looked at you for a long time and said you could have what was in ${his(x.t)} pocket and no more. Two friends of ${his(x.t)} were leaning on the wall behind ${him(x.t)}. You walked back to your own tier slowly, with your hands out of your pockets, which was noticed.`; }
        const take = Math.max(5, Math.round(price(x, 20) * x.dim));
        x.pl.wealth += take;
        remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'threatened', w: Math.max(2, 8 * x.dim) });
        remember(c.w, x.t.id, x.pl.id, { kind: 'wound', act: 'took_his_cut', w: Math.max(2, 6 * x.dim) });
        bump(x.w, x.pl, 2); bump(x.w, x.t, -3);
        x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 1);
        return `${first(x.t)} slid the cigarettes across without being asked twice, and did not look at you while ${he(x.t)} did it. It came to about $${take}, which is not much, and was never the point. The tier watched it done, and somebody started a rumour about your mother.`;
      },
    },
    {
      key: 'stare', label: 'Let him see you looking', stat: 'nerve',
      hint: 'A man who knows he is being watched keeps his head down. It costs an hour of standing still.',
      odds: (x) => clamp(0.6 + weight(x) * 0.2 + (skill(x.pl, 'nerve') - 8) * 0.02),
      run: (c, x, good) => {
        if (!good) return `You stood at the end of ${his(x.t)} tier for an hour. ${first(x.t)} read a magazine and did not look up once. It was worse than being laughed at, because nobody had the decency to laugh.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act: 'threatened', w: Math.max(2, 5 * x.dim) });
        bump(x.w, x.pl, 1);
        return `You stood at the end of ${his(x.t)} tier for the better part of an hour and did nothing at all, which in this building counts as a long conversation. ${first(x.t)} kept ${his(x.t)} eyes on the floor, and went round you the next morning the wide way.`;
      },
    },
    {
      key: 'fists', label: 'Settle it with your hands', stat: 'nerve',
      hint: 'In front of the whole tier, with the guards looking at the sky. Win, and the yard moves over for you. Lose, and it learns something about you.',
      odds: (x) => clamp(0.45 + (skill(x.pl, 'nerve') - skill(x.t, 'nerve')) * 0.04 + (x.pl.health - x.t.health) / 250 + weight(x) * 0.1),
      run: (c, x, good) => {
        const { w, rng } = c;
        if (!good) {
          x.pl.health = Math.max(5, x.pl.health - rng.int(8, 22));
          bump(x.w, x.pl, -8);
          remember(w, x.t.id, x.pl.id, { kind: 'esteem', act: 'fought_in_the_yard', w: 5 });
          return `${first(x.t)} was bigger than ${he(x.t)} looked, or you were smaller. You went down in the second minute and stayed down until the guards came. The yard watched all of it, and a man on the wall was taking bets before you hit the ground.`;
        }
        x.t.health = Math.max(5, x.t.health - rng.int(8, 25));
        remember(w, x.t.id, x.pl.id, { kind: 'humiliation', act: 'fought_in_the_yard', w: 14, witnesses: 20 });
        remember(w, x.t.id, x.pl.id, { kind: 'dread', act: 'fought_in_the_yard', w: 10 });
        bump(x.w, x.pl, 5); bump(x.w, x.t, -8);
        x.pl.rep.menace = Math.min(100, x.pl.rep.menace + 2);
        const caught = rng.chance(0.3) && !!x.pl.inside && !x.pl.inside.pretrial;
        if (caught && x.pl.inside) { x.pl.inside.until += 30; x.pl.prisonUntil = x.pl.inside.until; }
        return `It was over quickly. You hit ${first(x.t)} twice and ${he(x.t)} went down against the wall, and the tier made a ring round the two of you and unmade it when the guards came. ${He(x.t)} is in the infirmary. ${caught ? 'A guard saw the end of it, and thirty days were added to your time.' : 'Nobody on the staff saw a thing.'} Nobody has looked at you sideways since.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- schemes

VERBS.push({
  key: 'in_ask', group: 'scheme', hours: 2, label: (x) => `Ask about ${first(x.t)}`,
  hint: 'Every man in here has a cellmate, and every cellmate talks. What a man is in for, and who he used to run with, is known by somebody.',
  show: onTheTier,
  opts: [
    {
      key: 'yard', label: 'Ask around the yard', stat: 'cunning',
      hint: 'Barbers, cooks and the old men on the benches.',
      odds: (x) => clamp(0.5 + (skill(x.pl, 'cunning') - 8) * 0.03),
      run: (c, x, good) => {
        if (!good) return `Nobody would say a word. The one man who might have is in the hole this month, and the rest of them looked at the sky.`;
        const found = dig(c, x.pl, x.t);
        const s = x.t.secrets.find((q) => q.knownBy.includes(x.pl.id));
        if (found && s) return `You learned something: ${secretWords(c.w, x.t, s.kind, s.about)}.`;
        return x.t.secrets.length ? 'Nothing yet. There is something; you can feel it.' : 'Nothing. Either there is nothing, or he has buried it deep.';
      },
    },
  ],
});

VERBS.push({
  key: 'in_bring', group: 'scheme', hours: 2, label: (x) => `Bring ${first(x.t)} in`,
  hint: 'A man with no outfit is doing his time alone, and somebody will sign him before he is out. Make sure it is you.',
  show: (x) => onTheTier(x) && x.t.outfitId === null && x.pl.outfitId !== null && juice(x.pl) >= 20,
  opts: [
    {
      key: 'word', label: 'Give him your word in front of the tier', stat: 'presence',
      hint: 'He works for your outfit when he is out. He remembers who asked him first.',
      odds: (x) => clamp(0.45 + juice(x.pl) / 200 + skill(x.pl, 'presence') / 60),
      run: (c, x, good) => {
        const o = x.pl.outfitId !== null ? c.w.outfits[x.pl.outfitId] : undefined;
        if (!o || !good) return `${first(x.t)} said ${he(x.t)} would think about it. ${He(x.t)} is talking to other people too, and one of them owns a laundry.`;
        enlist(c, o, x.t, x.pl);
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'did_time_together', w: 25 });
        c.w.metrics.recruitedInside++;
        return `${first(x.t)} shook your hand in the yard where everyone could see. When ${he(x.t)} gets out, ${he(x.t)} works for ${o.name}.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- the crew, inside

VERBS.push({
  key: 'in_tier', group: 'crew', hours: 1, label: 'Run the tier together',
  hint: 'Men who do time together keep the same hours and the same secrets. A crew that holds a tier is a crew nobody touches.',
  show: ours,
  opts: [
    {
      key: 'cards', label: 'A hand of cards after lock-up',
      hint: 'For matches, by the light from the corridor.',
      run: (c, x) => {
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'did_time_together', w: Math.max(1, 6 * x.dim) });
        remember(c.w, x.pl.id, x.t.id, { kind: 'bond', act: 'did_time_together', w: Math.max(1, 4 * x.dim) });
        bump(x.w, x.pl, 1); bump(x.w, x.t, 1);
        return `Cards after lock-up, by the light from the corridor, for matches. ${first(x.t)} lost four hands on purpose and you both pretended not to notice. The tier has noticed who sits with whom.`;
      },
    },
    {
      key: 'cover', label: 'Watch his back in the showers', stat: 'nerve',
      hint: 'The showers are where it happens. Two men are harder to catch alone than one.',
      odds: (x) => clamp(0.65 + (skill(x.pl, 'nerve') - 8) * 0.03),
      run: (c, x, good) => {
        if (!good) return `You were late. Nothing came of it, this time. ${first(x.t)} did not say a word, and the not-saying was loud enough to hear down the tier.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'covered_for', w: Math.max(2, 10 * x.dim) });
        bump(x.w, x.t, 2);
        return `You stood at the end of the shower block with a towel over your shoulder and watched the door. Nobody came in who should not have. ${first(x.t)} knew exactly what you had done, and will not say it out loud.`;
      },
    },
  ],
});

// ---------------------------------------------------------------- the world outside

VERBS.push({
  key: 'in_letter', group: 'kind', hours: 1, label: (x) => `Write to ${first(x.t)}`,
  hint: 'Paper, a stub of pencil, and a guard who may or may not read it. A letter is most of what a man in here has to give.',
  show: reachable,
  opts: [
    {
      key: 'note', label: 'A short note',
      hint: 'Four lines. It says you are alive and have not forgotten.',
      run: (c, x) => {
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'wrote_from_inside', w: Math.max(1, 3 * x.dim) });
        return `Four lines, folded small, and handed to the guard on the late shift. ${first(x.t)} will have it by the end of the week. It will not say much. It does not have to.`;
      },
    },
    {
      key: 'long', label: 'A long letter, with the truth in it', hours: 2, stat: 'presence',
      hint: 'Ten pages, most of them crossed out. What is left is kept.',
      odds: (x) => clamp(0.6 + warm(x) * 0.2 + (skill(x.pl, 'presence') - 8) * 0.015),
      run: (c, x, good) => {
        if (!good) return `You wrote ten pages and tore up nine, and ate the last of the pencil. The one you sent was polite. If ${first(x.t)} answers, it will be with the same.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'told_truth', w: Math.max(2, 8 * x.dim) });
        remember(c.w, x.pl.id, x.t.id, { kind: 'bond', act: 'told_truth', w: Math.max(1, 4 * x.dim) });
        return `You wrote ten pages and tore up six, and sent what was left. ${first(x.t)} will read it more than once. People keep a letter from a man in prison in a place they do not show anybody.`;
      },
    },
    {
      key: 'visit', label: 'Ask {him} to come on visiting day',
      hint: 'A bus ride, a sheet of glass and twenty minutes. Not everybody will make the trip.',
      odds: (x) => clamp(0.35 + warm(x) * 0.35 + (x.f.respect + x.f.fear) / 500),
      run: (c, x, good) => {
        if (!good) return `The answer was a polite letter wishing you well, and a promise to come soon. You know what that means. You have written that letter yourself, to a better man, with a better pen.`;
        remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'was_there', w: Math.max(2, 8 * x.dim) });
        remember(c.w, x.pl.id, x.t.id, { kind: 'bond', act: 'was_there', w: Math.max(1, 5 * x.dim) });
        return `${first(x.t)} took the bus, two hours each way, and sat on the other side of the glass for the twenty minutes, and talked about nothing. You will remember every word of it, and will not repeat any.`;
      },
    },
  ],
});

/** Every verb a man in a cell has of his own. */
export const INSIDE_VERBS = new Set(['in_pass', 'in_aloof', 'in_share', 'in_back', 'in_lean', 'in_ask', 'in_bring', 'in_tier', 'in_letter']);
/** The old verbs that still reach through a wall: a parcel through the visiting room, a debt called in by post. */
export const REACHES_OUT = new Set(['gift', 'callin']);
