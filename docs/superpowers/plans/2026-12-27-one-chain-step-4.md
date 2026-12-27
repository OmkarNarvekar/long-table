# One chain, step 4: the day

**Goal:** the day stops being a list of buttons. You hold a post among real people, your street has something going on in it, the corner treats you as you treat it, and you want something of your own.

**Spec:** "Days worth having", "So the corner becomes a home" and "Something of your own to want" in the One chain pitch. Owner's rule: no artificial limits; only things in the world stop you.

**Files** (all v2 unless said):
- `src/sim/v2/day/post.ts`, `data/posts.ts`: the post. `day/block.ts`, `data/block.ts`: what is going on, at work and on the street, and how the corner is run. `day/aim.ts`, `data/aims.ts`: the ambition. `day/kit.ts`: state (`v2(w).day`), filling in names, and what an answer does.
- `src/ui/v2/Day.tsx`: the page, its own entry in the menu (key I).
- Hooks: `after.ts` (`loose`, `jobOver`), `trail.ts` (swearing you were at work, a street that hides a man), `craft.ts` (what was borrowed), `robbed.ts` (a street that tells you), `small.ts` (standing orders replace rent, parole and envelope buttons).
- `src/sim/data/realnames.ts` and `makePerson` (base game): a real gangster's full name is never dealt.
- `src/sim/v2/cheats.ts`: Back Room levers for steps 1 to 4.
- `src/headless/v2day.ts`, `npm run check:day`.

**Decisions**
1. *Post.* Pays monthly with nothing to press. `trust` (the foreman) and `inside` (what you have seen) grow by themselves and by what you do. Hand, charge hand, partner, owner, chair of the trade. Each post lends one thing for a night, knows certain jobs, and has a man who can swear where you were.
2. *The temptation.* Past half of `inside`, you can rob the place. Everything is known and it pays half as much again. Loud: the trade never hires you again. Quiet: somebody you work with is blamed, and you decide.
3. *Goings-on.* A person, a trouble, two or three answers, a day by which it settles itself. Answers move goodwill, trust, money, memories and leads, and some come back later.
4. *Goodwill*, -100 to 100 for each home neighbourhood. Above: faces are not seen, cases cool, men are hidden. Below: neighbours talk. Standing choice: look after it, leave it, bleed it.
5. *Ambition.* One of ten, three steps each. It is found out in time, and somebody offers to help with it or gets in its way.

**Checks that must hold** (`check:day`): every post in every era has a foreman, a mate and a job that exists; every going-on can be answered every way with clean text; robbing the place loud loses the post and quiet raises the letter; good and bad streets differ in trails left; every ambition can be finished; an older save and a man with no outfit, in prison, or dead do not break; 20,000 people have no real gangster's name.
