# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A browser crime-dynasty game (Crusader Kings style, Puzo in tone), 1920 to 2019, in the made-up city of New Harrow. No server. README.md covers the game, the screens and the keys. The owner does not use git: do the git work and explain any approval step plainly.

## Finding things without reading the repo

- `docs/FILEMAP.md` lists every file with its size and a one-line purpose. Use `grep -n -i <word> docs/FILEMAP.md`, then read only the range you need. After adding or moving files, run `node scripts/filemap.mjs`.
- `docs/HANDOFF.md` has step-by-step recipes for the usual additions (job, letter, thread arc, dossier action, screen, cheat, remembered act, check) and the state of play. Read only the recipe you need.
- Do not open `src/sim/data/` (about 51k words of content tables), `dist/`, `package-lock.json` or `src/headless/` unless the task is about them.

## Commands

- **Before every PR that touches `src/`: `npm run build:play`, and commit `play.html`, `docs/index.html` and `docs/v2/index.html`.** The live page (GitHub Pages, from `docs/`) and the owner's download are those committed builds, not `dist/`, so a merge without them leaves the game the owner plays unchanged. `npm run check:built` fails when they are stale, and a workflow runs it on pull requests.
- `npm run dev` starts Vite. `npm run build` writes the single-file `dist/index.html` (about 4.3 MB, under a second).
- `npx tsc -p .` (also `npm run typecheck`) takes about 3 s. The repo's `typescript` is v7 (native) and has no JS compiler API; a script that needs an AST must use the global TypeScript (`$(npm root -g)/typescript`).
- There are no unit tests (`npm test` is vitest with no test files). The tests are the headless scripts in `src/headless/`: each builds worlds, plays them and lints the text. `npm run check:<name>` runs one (list and arguments: docs/FILEMAP.md "Checks" and package.json).
- `./scripts/check-centuries.sh N YEARS` plays N seeded worlds in parallel and checks 42 balance and health criteria (for example murders per century under 600, a month's tick under 65 ms). `npm run check:centuries` is 20 worlds of 100 years.
- Timing on this machine drifts about 15% between runs. Compare tick times inside one run.

## Test policy (the owner's standing rule)

Do not run the whole battery or repeat runs. After a change: `npx tsc -p .` and the one `check:<area>` for what you touched. Once, at the very end before a PR: `./scripts/check-centuries.sh 5 100`. Re-run only what failed, and nothing that passed with no code change since.

## Architecture

**Sim and UI are separate.** `src/sim` is pure, deterministic TypeScript: all randomness goes through the seeded `Rng`, and there is no DOM. `src/ui` is React. The sim runs in a Web Worker: `SimHost` (`sim/host.ts`) owns the World and the clock. The UI reaches it through `ui/client.ts`, which falls back to running the host on the main thread when the browser refuses workers, so the single-file build contains the sim twice (about 1.7 MB). Reads are `{ q: ... }` queries answered by `sim/view*.ts`, which show only what the player's character could know (shapes in `viewtypes.ts`). Writes are `{ c: ... }` commands.

**The World is plain JSON** (`sim/types.ts`). New fields are optional, and there is no save migration. `w.idx` holds Maps and must be detached before `structuredClone` or saving. `ctxOf(w)` returns the `{ w, rng }` that nearly every sim function takes.

**Time** is `sim/tick.ts`. Most decisions land monthly: life and marriage, then every person `think`s (`mind.ts`) in a shuffled order, then schemes, secrets, rumours, memory fading, hostility and feuds, then `layerTwoMonthly` and `layerThreeMonthly` (`layers.ts` holds the hooks for the systems built on the people engine: the street, outfits and wars, then the law, jobs and letters), with quarterly and yearly passes. The Director (`sim/director/`) chooses and paces the letters.

**Letters are how a decision reaches the player.** `raise(c, kind, ctx)` (`events.ts`) brings one by name, and the Director delivers it. Every one, in both editions, is a card (`sim/cards/`, a folder for each subject; the second edition's are in `sim/v2/letters/`): one object with the cast, words, answers, results and endings, built on a formula (`cards/formula.ts`: a plea, a quarrel, an order) that its kind of story shares. Where a mechanic can only work out the words or the answers as they are read, the card is a `Told` or a `Live` one (`cards/told.ts`, `cards/live.ts`), in a class that the mechanic's letters share. The check refuses a letter that is none of these. Write new ones as cards: "A letter as a card" in docs/HANDOFF.md, and `docs/CARDS.md`. Checks: `npm run check:cards`, `npm run check:letters`.

**The Director's core stays lean.** `src/sim/director/` asks its sub-directors what they have, takes what suits the story best (`chooser.ts`, `arc.ts`), picks the day and hands over. It names no letter, rank or mechanic and imports nothing that does (`npm run check:letters` fails otherwise). Each mechanic is a sub-director, a set of scenes, parts or facts that plugs in from outside: read "The Director, and who works for it" in docs/HANDOFF.md. A mechanic with something optional to say offers it as a `Caller` (`directors/caller.ts`), and what has just happened is brought with `raise`. It asks `director.clear`, `full` or `room` about the desk, never `w.pending.length`.

**Two kinds of story content.** Small scenes are cards with `every` and `weight`, and get a chance each month (`directors/subjects.ts`). Threads (`sim/threads/`, shape `Arc` in `threads/kit.ts`, state in `w.threads`) run for months through stages, and each turn raises a `thread_beat` letter. `ladder.ts` holds the oath and the race; the others are rivalry, skirmish, bond, vendetta, plan and courting.

**Acts leave memories, and memories drive the AI.** `acts.ts` (`slap`, `beating`, `murder`, `doFavour`) writes weighted memories (`remember` in `world.ts`). `hatredOf` reads them and `mind.ts` turns hatred into plots (a beating above 25, a murder above 45), feuds and wars. So anything that writes a wound or humiliation memory moves violence across the whole city. Story AI quarrels must use `scuffle` (`threads/rivalry.ts`), never `slap` or `beating`. Every remembered `act` needs a line in `memoryLine` (`text.ts`); `npm run check:memories` fails without it.

**The Morning Paper** (`sim/paper/`, `ui/Paper.tsx`) is the column down the right of the screen. It carries only what has happened that the player hasn't been told, as headlines. Every clipping written with `chron` can reach it, so a mechanic that runs by itself must not write one a day: it hires a `Routine` and gets one line with its own log. Read "The Morning Paper" in docs/HANDOFF.md before adding a `chron` or a new kind of news. Check: `npm run check:paper`.

**Rackets** are objects, one sheet each, in `src/sim/data/rackets/`. Rules ask the racket what it is like and never go by its name (recipe "A racket" in docs/HANDOFF.md). Check: `npm run check:rackets`. A real shop in front of a racket, and a racket behind an honest shop, are one set of rules in `src/sim/places/` (recipe "A place with a front and a back"; check `npm run check:fronts`). Places joined in a row, so that each feeds the next, are supply lines, in `src/sim/supply/` (recipe "A supply line"; check `npm run check:supply`). The shopkeepers who pay and the people who owe, by name, are in `src/sim/lists/` (recipe "People who pay, by name"; check `npm run check:lists`).

**Jobs** are logic in `jobs.ts` (reach by distance, crew roles, odds, mid-job beats) over content in `sim/data/crimes/`: one object and one file for each crime, in the folder of its formula. Rules ask the crime what it is like and never go by its name (recipe "A crime" in docs/HANDOFF.md; check `npm run check:crimes`). The crew roles are trades a man earns (`trades.ts`), and his nature changes at turnings (`turnings.ts`): see "Traits and trades" in docs/HANDOFF.md. The eleven big scores are played out by the player on a plan of the place, in `src/sim/heist/` (read `docs/HEISTS.md` before touching it); everybody else's are still rolled in `jobs.ts`. The Corner page and everything on it (the table, raids on the player's places, the envelope, his name) is `src/sim/corner/` (read `docs/CORNER.md`). The player's own time inside (the hour in the yard, getting things done through the men who run the rooms, autoplay) is `src/sim/pen/` (read `docs/YARD.md`). What a choice in the middle of a job does is an object in `jobresults.ts`, and the letters about the work are in `src/sim/cards/work/` (recipe "A letter about the work"; check `npm run check:work`). Dossier actions are `Verb`s in `approaches.ts`; `approaches3.ts` adds more with `VERBS.push`.

**People the player has put inside the system** (the police, the courts, City Hall, a union, a paper, the prisons) climb ladders in `src/sim/placed/` (recipe "Somebody inside the system" in docs/HANDOFF.md; check `npm run check:placed`).

**The second edition (v2)** is a separate page (`docs/v2/`, `npm run dev:v2`) on the same code: `src/sim/v2/` and `src/ui/v2/`, joined to the base game only through `src/sim/ext.ts`. Read `docs/V2.md` before touching it. Its storylines (open questions, the leading cast, scenes worked together) are in `src/sim/v2/story/` (check `npm run check:story`). Base files never import it, and `npm run build:play` builds both pages.

## Writing and look

- Every new feature or mechanic gets hover helpers on its labels, stats and ranks (`Hover` and `T`, recipe "A hover helper" in docs/HANDOFF.md). A tap opens them on a phone.

- Read `docs/VOICE.md` before writing or rewriting any game text; `node scripts/voice-lint.mjs --files <files>` is its blacklist.
- Every letter, scene and Corner story has to be true of the player who reads it: his rank, his men, his family, and he or she for everybody in it. Read "The Director's rule" in docs/HANDOFF.md, and run `npm run check:letters` after adding or changing any.
- A letter that a player will see more than twice needs several tellings and endings, and picks what the card doesn't with `anew` (`src/sim/again.ts`): read "Not saying it twice" in `docs/CARDS.md`. Check: `npm run check:repeats` (20 s).
- Game text uses British spelling, no em or en dashes, and short concrete declaratives in a quiet Puzo-like voice. The city and its names are final and original: no real mob, Godfather or triad names.
- `src/headless/slips.ts` lints generated text for slips such as "1 things", doubled words, a/an, and leftover `undefined` or `{x}`. The headless checks run it, so new text is covered by the check for its area.
- Read `docs/UI.md` before adding or changing a page, a sheet or a played scene, and build it from the shared parts (`src/ui/kit.tsx`, `people.tsx`, `sheet.tsx`, `stage/`, `tokens.css`). `npm run check:css` checks the stylesheets.
- The look is a restrained period ledger: no gradients, neon, gloss or cartoon styling, and no stock mafia fonts.
- Portraits: read "A portrait" in docs/HANDOFF.md before changing how faces are drawn.
- Sound: read `docs/SOUND.md` before adding a noise, a tune or a place. All of it is in `src/ui/audio/`; the music is composed as it is played, on recorded instruments in the public domain (`bank.gen.ts` is generated by `scripts/sound-bank.mjs`: never open or edit it). Check: `npm run check:sound` (about 15 minutes for all of it; use `--only` or `--name`).
