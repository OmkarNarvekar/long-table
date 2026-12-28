# One chain, step 7: captains, bosses, and a fall worth playing

**Goal:** the chain (a person wants something, you learn, you do it, the city moves) holds at every size, and losing everything opens a new game.

**Where:** `src/sim/v2/high/`, words in `src/sim/v2/data/high.ts`. No new page: the ladder is on The Work, your own chair is at the top of The Chairs, and the fall is at the top of The Day.

**In the base game (nothing changes without v2):** `sendPlan` and `sendOn` take a chosen man, and `ext.sentOver` is asked first when a job that the player sent somebody on is over.

1. **Where you stand** (`stand.ts`): go yourself, give it to a man you choose, or only let it be known through a go-between. A sent job pushes questions, keeps promises and hurts whoever loses by it, as if he had gone. If the man is taken, a ladder starts: he can name whoever told him, who can name you. Each rung can be looked after, sent away, or silenced.
2. **A captain** (`captain.ts`): the man above has a line (step 5) and asks for something that serves it: a job, money, men, quiet, or something found out. Do it, say yes and do nothing, or say no. A quiet crew kept off the books: nothing goes up, and nothing is heard, until he finds out.
3. **A boss** (`line.ts`): choose a line, with a name in it. Each captain has his own view of it. The ones who like it bring work against that family. The ones who don't are slow, and slow in a war. Talk him round, buy him, promise him something, or make an example of him.
4. **A fall** (`fall.ts`): found by comparing who he was yesterday with who he is today (lost the outfit, broken in rank, walked out, came home from prison to nothing). Somebody hides you. Somebody looks for you. There's a box you can't go near. You can work for a man who used to work for you. You come back by a corner, by the chair, or not at all. Whoever helped is remembered. The same thing happens to other bosses, and one may come to your door.
5. Back Room group, hover helpers, `check:high`, `docs/V2.md`, screenshots.

No caps, cooldowns or quotas. Every odds figure is shown before it is pressed.
