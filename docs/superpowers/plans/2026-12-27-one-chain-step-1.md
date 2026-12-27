# One chain, step 1: Implementation Plan

> Built natively in the project thread, task by task. Steps are ticked as they land.

**Goal:** One kind of job in v2, anywhere in the city, that comes from a real person, says whose money it is, is played as a night, and leaves something behind.

**Architecture:** The base jobs engine stays the one engine. v2 hangs three small parts on it through `ext.ts`: `heard.ts` (where a lead comes from and whose money it is), `outing.ts` (the night, for any job) and `after.ts` (goods, buyers, loose ends). The old small nights become "finds" on the same list, and the eighteen quiet jobs become ordinary big jobs.

**Tech stack:** TypeScript sim, React UI, headless checks run with `tsx`.

**Spec:** "One chain: jobs, nights, days and politics", https://claude.ai/artifact/Jb2T5GDwozvuVpXhQxddWb (step 1 of 7).

## Global constraints

- The base game (`/`) plays exactly as before: every new rule in `ext.ts` defaults to today's behaviour, and base files never import v2.
- No artificial limits in v2: no board size, no carrying limit, no nights on a timer. Only hours, hurt men, heat and people stop you.
- New state is optional, so an older v2 save opens. A quiet job or a night already under way in a save can be finished.
- Text follows `docs/VOICE.md`. Every new label, stat and rank gets a hover helper.
- Whose money, the four answers: your own people's; nobody you know; other crooks'; a man who has it coming. Plus "a stranger's" for a small man elsewhere, and "nobody's" for work that robs no one.

## Review focus

- A save from before this step, with a night open or a quiet job at the sale: both finish.
- The player dies, is arrested or loses a man in the middle of a night: the night closes and nothing is left holding the clock.
- A tipster, buyer or witness dies: his row disappears, and no page shows "undefined".
- A job with no money, no target and no place (a favour): it still opens, plays and settles.
- A player with nobody to bring: he can go alone, with worse odds.

## Tasks

### 1. Seams in the base game
**Files:** `src/sim/ext.ts`, `src/sim/jobs.ts`, `src/sim/types.ts`
- [x] `Extension.jobMade(c, job)`, `jobOver(c, job)`, `jobLapsed(c, job)`.
- [x] `Rules.boardMost` (5), `carry(w, p)` (undefined), `reach(w, p, hood, r)` (r).
- [x] `Job.fate` (a result already decided), `Job.held` (goods, so nothing is shared yet), `Job.told` (the part the house hears of).
- [x] `answerBeat(c, job, key, plus)` split out of `resolveBeat`; `setOut(c, job, approach, crew)`; `findWork(c, hood)`; `shareOut(c, job, take)`.
- Proves it: `check:jobs` prints the same as before the change.

### 2. Who, and whose money
**Files:** `src/sim/v2/heard.ts`, `src/sim/v2/data/whose.ts`, `src/sim/v2/types.ts`
- [x] `faceOf(c, job): Face { by, want, whose, loser?, firm?, scenes, seen, know }` for every job on the board, made once.
- [x] Knowledge of each neighbourhood, 0 to 100, home at 60. `wk.look` (choose a neighbourhood, 3 hours, leads some days later) and `wk.scout` (go and see: turns over one thing that will happen on the night).
- [x] Finds: the small leads, any neighbourhood, three times the old money.
- [x] A lead that goes cold is done by somebody else, and you hear who.
- Proves it: every offered job has a named person and an answer to whose; at least half are away from home.

### 3. The night
**Files:** `src/sim/v2/outing.ts`, `src/sim/v2/data/outing.ts`
- [x] Stages: who, scene, thing, turn, man, more, goods, split, morning. Scenes are the job's own complications, prepared for if you scouted them.
- [x] Hours and noise are on show. Noise decides clean or messy. After midnight everything is harder.
- [x] Push on, run, or hold the door yourself. A man's nature can make trouble or money.
- [x] Settled through `finishJob`, so the street, the family, trades, memories and the paper all hear of it.
- [x] `out.auto` lets the night play itself.

### 4. What is left behind
**Files:** `src/sim/v2/after.ts`, `src/sim/v2/data/after.ts`, `src/sim/v2/data/work/quiet.ts`
- [x] Buyers are people: a rate, a mouth, and patience. Goods can be sat on while they cool.
- [x] Loose ends: a face, a friend who is spending, an unpaid tipster, an insurance man (who will buy it back).
- [x] What each answer to "whose money" does afterwards.
- [x] The eighteen quiet jobs are jobs. Eighteen months without a word and nobody ever knew.

### 5. Tables
**Files:** `src/sim/v2/tables.ts`, its text and words
- [x] A voice: the two big sizes, or a street gang with street cred of 45. Corner boys: none. Calling one also needs somebody with a chair who will speak for you.

### 6. The page
**Files:** `src/ui/v2/Work.tsx`, `src/ui/v2/Outing.tsx`, `words.ts`, `Street.tsx`, `Law.tsx`, `v2.css`
- [x] The Work: Heard, In hand, Not over yet, and what became of the rest.
- [x] The night on screen, on a phone and on a desktop.

### 7. Checks and release
- [x] `src/headless/v2nights.ts` (`check:nights`): faces, every kind of job played, money per night against the old $90, the five review lines.
- [x] `tsc`, `check:v2`, `check:v2jobs`, `check:jobs`, voice lint, centuries once, `build:play`, `filemap`, docs.
