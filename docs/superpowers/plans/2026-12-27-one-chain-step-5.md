# One chain, step 5: the view from the chair

**Goal:** the bosses and captains reckon. Each has his own idea of the city, holds a line for years, makes understandings with others, some of them secret, and acts on it. The player can look at the city from any man's chair, as far as he has found out, and has a way in from the first month by carrying messages.

**Spec:** "Between the outfits" to "How it plays: a war nobody wanted" in the One chain pitch. Offices worth fighting over (sharing, denying) are begun here; blocks of votes and officers' own plans stay in step 6.

**Files** (v2): `chairs/kit.ts` (state, how strong a man thinks they are), `chairs/reckon.ts` (reckonings, the line, what is done about it), `chairs/pacts.ts` (understandings, third men in a war), `chairs/captains.ts` (their own policy, quiet deals, who drags his feet), `chairs/errand.ts` (messages), `chairs/page.ts` (what is known, what can be pressed, the page), `data/chairs.ts` (words), `src/ui/v2/Chairs.tsx`.
**Base, through `ext.ts` rules with neutral defaults:** `grudge` and `allies` (considerWar), `covets` (expansionTarget), `seatWorth` (seatsQuarterly), `sway` (Commission votes).

**Decisions**
1. *A reckoning is an opinion.* Strength is seen through his nature and through what he has been told, and can be fed. Rows: fears, rising, needs, calls, gains, you, next.
2. *A line* has a name in it and is held for years: hold back, court, bleed, swallow, deny, repay, quiet, grow.
3. *Understandings:* leave alone, share (a neighbourhood or an official), stand together against one name, lend. Each has a day it ends, somebody who vouched, and may be secret. They can be broken, and everybody hears.
4. *A war can have more than two sides.* A partner who comes declares his own war beside the first. Others sell to both, help themselves, or make the peace and are owed.
5. *Captains* want something of their own. Two on a border may have a quiet deal that neither boss knows about; those who lose by a war are slow in it.
6. *What the player knows* is what he found out, on the day he found it out. It can be out of date.
7. *Messages:* deliver, read, change, sell, be late, lose. What is in them is real, and so is what comes of it.
8. Speed: only bosses and captains of street outfits and up reckon, once a quarter.

**Checks** (`check:chairs`): cities left alone have wars with third men in them, understandings of every kind made, kept and broken, and lines of every kind; a man told a lie acts on it; every message can be dealt with in every way; nothing unknown is shown; the text is clean; a month is no more than a tenth slower.
