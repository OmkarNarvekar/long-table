// A child is christened, and somebody has to be asked to stand up for it. There is one answer for each man who might do, so this card
// makes its answers from whoever there is.
import { Close, RING } from '../../directors/close';
import { reconcile } from '../../acts';
import { nm } from '../../text';
import type { Person } from '../../types';
import { age, feel, hatred, isAlive, isInside, siblings } from '../../world';
import { Later } from '../../directors/parts';
import type { Answer } from '../card';
import { Bond, Esteem, Slight, Standing, Written } from '../results';
import type { Stage } from '../stage';
import { FamilyCard } from './card';
import { Child, InLaw, Parent, Spouse } from './kin';

type Kind = 'friend' | 'great' | 'brother' | 'enemy';
const HINT: Record<Kind, (p: Person) => string> = {
  friend: () => `Your closest friend. A bond for life, on both sides.`,
  great: (p) => `${p.first} stands far above you. A great honour to be asked, and to ask. He may find a reason to be away.`,
  brother: () => `Keep it in the blood. Your brother will remember it.`,
  enemy: () => `You have quarrelled. Asking him ends it, in front of everyone, if he says yes.`,
};
/** The closest friend, the greatest man who doesn't dislike the player, a brother, and somebody it would be as well to make peace with. */
function candidates({ w, you }: Stage): { p: Person; kind: Kind }[] {
  const out: { p: Person; kind: Kind }[] = [];
  const push = (p: Person | undefined, kind: Kind) => { if (p && isAlive(p) && p.sex === 'm' && age(w, p) >= 21 && !isInside(w, p) && !out.some((x) => x.p === p)) out.push({ p, kind }); };
  let friend: Person | undefined, fa = 10, great: Person | undefined, gs = you.standing + 10, enemy: Person | undefined, eh = 10;
  for (const id of w.idx?.relsBy.get(you.id) ?? []) {
    const q = w.people[id];
    if (!isAlive(q) || q.houseId === you.houseId || q.sex !== 'm') continue;
    const f = feel(w, you.id, id), h = hatred(w, you.id, id);
    if (f.affection > fa) { fa = f.affection; friend = q; }
    if (q.standing > gs && feel(w, id, you.id).affection > -10) { gs = q.standing; great = q; }
    if (h > eh && h < 45) { eh = h; enemy = q; }
  }
  push(friend, 'friend'); push(great, 'great'); push(siblings(w, you).find((s) => s.sex === 'm' && isAlive(s)), 'brother'); push(enemy, 'enemy');
  return out;
}

class Christening extends FamilyCard {
  answers(s: Stage): Record<string, Answer> {
    const all = candidates(s).map(({ p, kind }): [string, Answer] => [`g${p.id}`, this.asking(p, kind)]);
    return { ...Object.fromEntries(all), ...this.def.answers };
  }
  private asking(p: Person, kind: Kind): Answer {
    return {
      say: `"${nm(p)}."`, hint: HINT[kind](p), does: [(s) => { s.x.god = p.id; }],
      goes: [
        { when: (s) => kind === 'great' && feel(s.w, p.id, s.you.id).respect + feel(s.w, p.id, s.you.id).affection < 10, odds: 0.5, does: [new Slight('you', 'refused_favour', 12, 'god')], ends: `{god.full} sent a silver cup and a note regretting that he would be out of the city that Sunday. Everybody at the party knew what it meant.` },
        {
          does: [
            new Bond('you', 'godfather', 20, 'god'), new Bond('god', 'godfather', 16), new Bond('kid', 'godfather', 12, 'god'),
            ...(kind === 'great' ? [new Esteem('god', 'godfather', 10), new Standing(3)] : []), ...(kind === 'enemy' ? [(s: Stage) => reconcile(s.c, s.you, p, 'at the font')] : []),
            new Written(`{god.full} stood godfather to {kid.full} at {parish}.`, (s) => [p, s.p('kid')], { public: true, kind: 'birth' }),
          ],
          ends: kind === 'enemy' ? `{god.full} held the baby at the font while the priest poured the water, and afterwards he shook your hand in front of everyone. Whatever was between you is over.`
            : `{god.full} held the baby at the font and promised before God to look after {kid.him}. ${kind === 'great' ? 'Half the room watched you while he did it.' : 'He meant it.'}`,
        },
      ],
    };
  }
}
const hersToo = (s: Stage) => s.there('hers') && s.there('wife');
const HEAD = `The christening is on Sunday at {parish}, and the baby needs a godfather.`;
const TAIL = `It is the oldest honour there is: the man you choose is family now, in the way that counts, and every guest at the party will do the arithmetic before the cake is cut.`;
export const CHRISTENING_CARDS: FamilyCard[] = [new Christening('christening', {
  mood: 'plain', size: 0.3,
  stamp: 'THE FONT', art: 'font', waits: 30,
  cast: { kid: new Child({ anywhere: true, age: [0, 17] }), wife: new Spouse({ optional: true }), ma: new Parent({ sex: 'f', optional: true }), hers: new InLaw('mother', { optional: true }), uncle: new Close([RING.matesSiblings, RING.siblings, RING.siblingsMates, RING.uncles, RING.parents, RING.cousins, RING.nephews], { optional: true, sex: 'm' }), god: new Later({ sex: 'm' }) },
  title: `{kid} is christened`,
  words: [
    [['ma', 'hers', 'wife'], `${HEAD} Your mother has opinions. {wife}'s mother has more. ${TAIL}`],
    [['ma', (s) => !hersToo(s)], `${HEAD} Your mother has opinions, and has been round twice with them. ${TAIL}`],
    [['!ma', 'hers', 'wife'], `${HEAD} {wife}'s mother has opinions, and has been round twice with them. ${TAIL}`],
    [['!ma', (s) => !hersToo(s)], `${HEAD} Everybody has an opinion, the butcher included. ${TAIL}`],
  ],
  answers: {
    none: { say: `"[uncle? My {uncle.kin} {uncle}|Somebody of ours]. Keep it in the family."`, hint: `Nobody outside is honoured, and nobody outside is owed.`, ends: `[uncle? {uncle}|An old man from the parish] held the baby and cried like a pipe had burst, which nobody expected, and asked three times if he was holding {kid.him} right.` },
  },
  auto: (s) => { const [first] = candidates(s); return first ? `g${first.p.id}` : 'none'; },
})];
