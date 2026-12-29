// The sub-director of the long stories (threads/): quarrels, courtships, plans, the ones that run for months. They keep their own calendar and
// bring their own letters. What it does for the Director is say which of the player's are on their way, so that one can come to a head sooner
// when the years are flat, or wait while there has been too much. The oath and the race for a chair are never moved: he is counting the days.
import { SubDirector, type Brewing } from '../director';
import { heatBy, live, say } from '../threads/kit';
import { isInside, type Ctx } from '../world';

const HURRIED = 6;
class LongStories extends SubDirector {
  readonly name = 'the long stories';
  brewing({ w }: Ctx): Brewing[] {
    const me = w.people[w.player.charId]; if (!me || isInside(w, me)) return [];
    return live(w).filter((t) => (t.a === me.id || t.b === me.id) && t.kind !== 'oath' && t.kind !== 'race').map((t) => ({
      what: t.kind, day: t.next, size: Math.max(0.3, t.heat / 100),
      move: (c, day) => {
        const sooner = day < t.next; t.next = day;
        // the player can find out why on the story's own page
        if (sooner) { heatBy(t, HURRIED); say(c, t, 'It has come up again, sooner than anybody expected. Somebody has been talking.'); } else say(c, t, 'It has gone quiet for a while. Everybody has other things to see to, and it isn\'t over.');
      },
    }));
  }
}
export const LONG_STORIES = new LongStories();
