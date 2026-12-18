# The Long Table: handoff

Written 16 December 2026, for Omi and for any new Claude thread that picks the project up.

Three files carry the project, so a new thread does not have to explore: `CLAUDE.md` (commands, test policy, architecture, writing rules; Claude Code loads it by itself), `docs/FILEMAP.md` (every file with a one-line purpose; grep it, do not read it) and this file (how to ask, recipes, state of play). Until PR #5 is merged the main branch has none of them, so copies sit in `/mnt/project-files/handoff/`. After the merge, trust the repo's copies.

## 1. Asking so that less is read (for Omi)

Every message makes Claude read the whole thread again from the top, mostly at a cheaper cached rate but still all of it, and everything Claude has read or run in that thread stays in it. So the same message costs far more in a long thread than in a new one. In this project the thread grew with whole-folder scans, long test runs and big files, which is why it got expensive. What helps most, in order:

1. **One thread per feature or fix.** When a pull request is merged or the topic changes, ask in the project chat for a new thread instead of carrying on. A fresh thread starts small and starts with the three files above.
2. **Send the whole brief in one message.** Six one-line messages read the thread six times; one eight-line message reads it once.
   - Goal: one sentence.
   - Where: the screen, file or system if you know it ("the Dossier screen", "jobs.ts").
   - Behaviour: what should happen, with one example.
   - Done when: what you would see, and on which screen.
   - Leave alone: anything not to touch.
3. **Batch playtest notes.** Keep a list while you play and send it once, each with a line on how to see it, rather than one message per bug.
4. **Say how big it is.** "Small edit" needs no exploring and little thinking (thinking is billed as output; Anthropic's cost guidance is to lower the effort or use a smaller model for simple work). "Plan first, no code yet" costs a fraction of a wrong build.
5. **Put whole-codebase questions in a fresh thread** ("how is it structured", counts, scans). They read the most. Add "answer from docs/ if you can".
6. **Keep the testing cap.** The standing rule (typecheck, the one area check, then five 100-year worlds once before a PR) is already the cheap path. Ask for more only when a release needs it.
7. **Stop early.** If it is heading the wrong way, say so at once. After two corrections that do not land, start a fresh thread with a better brief rather than a third try.

If you use Claude Code directly, the same advice appears as `/clear` between unrelated tasks, `/compact <what to keep>` sparingly (it is itself a large request), plan mode for big work, and `/rewind` to back out a wrong turn. Sources: [Manage costs](https://code.claude.com/docs/en/costs) and [Best practices](https://code.claude.com/docs/en/best-practices).

## 2. Recipes

Each is the shortest path to a change, checked against the code on 16 December 2026. Run the check named; the policy is in `CLAUDE.md`.

**A storylet (a one-off scene).** Add a `Story` object to the `stories([...])` list in the file that fits (`src/sim/stories/`: family, kin, street, table, law, inside, times; `orders.ts` for the orders lane). The shape is `Story` in `stories/kit.ts`: `cast` returns undefined when the scene cannot happen now, `auto` is what the autopilot picks, `resolve` returns the result line. The files are imported for their side effect in `stories/index.ts`, so nothing else needs wiring. Check: `npm run check:stories`.

**Job content.** The tables are in `src/sim/data/`: `jobs.ts` (`JOBS`, `JobDef`, mid-job `BEATS`), `jobsA.ts` and `jobsB.ts` (more kinds, joined in `jobs2.ts`), `twists*.ts` (premises), `tales*.ts` (endings), `beatsMore.ts`, `beattraits.ts`, `cautions.ts`. The code that picks, prices and plays jobs is `src/sim/jobs.ts`; touch it only to change how jobs work. Check: `npm run check:jobs`, and `check:economy` if pay moved. Pay was cut 50 to 90 percent at the owner's request, so do not loosen it unasked.

**A thread arc (a story over months).** Add the kind to `ThreadKind` in `types.ts`. Write `threads/<kind>.ts` exporting an `Arc` (`threads/kit.ts`: `kind`, `noun`, `name`, `line`, `beat`, and optional `over`, `acts`, `seed`, `mine`, `cap`) and call `registerArc` at the bottom, as `bond.ts` does. Import it in `threads/index.ts`. Give it a vignette in `ART` in `ui/screens/Threads.tsx` (without one it falls back to the table). Every stage that remembers an act needs a `memoryLine`. For the check, add the kind to `KINDS` and `FILES` in `src/headless/threads.ts` and a set-up case in its `begin`, so the check can start one. Checks: `npm run check:threads`, then a five-world century, because threads feed the violence numbers.

**A letter.** Add an `EventSpec` to `LETTERS` in `letters.ts` (era, war and entry-path letters are in `eraletters.ts`, `warletters.ts` and `paths.ts`; the core kinds are `SPECS` in `events.ts`) and open it with `raise(c, 'kind', ctx)` where it happens. `LETTER_DOMAINS` and `LETTER_CHOOSERS` in `letters.ts` say who answers it once the player has handed that part of the house to someone. Check: `npm run playtest` (a robot answers every letter).

**A dossier action.** Add a `Verb` to `VERBS` in `approaches.ts`, or a `VERBS.push({...})` block in `approaches3.ts` (`approaches2.ts` extends the favour verb). `Verb`, `Ap` and `AX` are at the top of `approaches.ts`; `approachActions` lists what the dossier shows and `runApproach` plays it. Family actions are separate (`familyActions`, `runFamily`). Checks: `npm run check:home`, `check:favours`.

**A screen.** Add the key to the `Screen` union in `ui/components.tsx`, a file in `ui/screens/`, a NAV entry and a `{screen === 'x' && <XScreen />}` line in `ui/App.tsx`. Its data is a `Query` in `sim/host.ts` answered by a function in `sim/view*.ts` with its shape in `viewtypes.ts`; the screen reads it with `useQuery({ q: '...' })`. Writes are `Command`s sent with `sim.command({ c: '...' })`. The UI has no automated test: build and look (Playwright and Chromium are preinstalled).

**A cheat.** Add a variant to `CheatCmd` and handle it in `runCheat` (`cheats.ts`). For the console add its verb in `parseConsole` and a line in `CONSOLE_HELP`; for a button, `ui/screens/BackRoom.tsx`. Check: `npm run check:backroom` pulls every lever.

**A remembered act.** Write it with `remember(...)` (`world.ts`) under a new `act` name, weighted like its neighbours in `acts.ts`. Add its line to `memoryLine` in `text.ts`. If NPCs can do it to each other, read the "Acts leave memories" paragraph in `CLAUDE.md` first. Checks: `npm run check:memories`, then a five-world century.

**How the dossier and relationships work.** `dossier(w, id)` in `sim/view.ts` builds the file; `host.ts` passes it through `withStories` (`threads/view.ts`), which adds the Threads stories, your own scheme and the quarrel tags. What is shown depends on intel level `L` (0 name only, 1 skills and what he is known for, 2 traits, grudges, bonds, 3 everything). Feelings live in `getRel(w, a, b)`: `f` is affection, respect, fear and trust, `mems` is the weighted memory list. `hatred()` reads the memories and `grudgeLevel()` turns it into grudge (22), rival (60) or nemesis (a vendetta). Associates are his capo, his outfit's boss and his crew (`crewOf`); on your own file, "runs with" is only the men with 2 or more jobs done together (`w.player.set`). Affection of 30 or more outside his house is only "warmly regarded" (`d.bonds`), not friendship. The screen is `ui/screens/Dossier.tsx`: the sections are `Fold`s, and each id must be in `DOSSIER_FOLDS` or the open-all button misses it. The FRIENDS (`d.friends`), RIVALS (`d.rivalry`), WARMLY REGARDED, KNOWN ASSOCIATES and KNOWN RIVALS AND ENEMIES folds are the police-file view of this. To add a section: a field on `Dossier` in `viewtypes.ts`, fill it in `view.ts` (or `withStories` if it needs Threads), a `Fold` in `Dossier.tsx`, and the id in `DOSSIER_FOLDS`.

**Friends and rivals (`sim/ties.ts`, letters in `tieletters.ts`).** These are explicit statuses, not feelings. They live on the man (`Person.friends`, `Person.rivals`), always both ways round, with a limit: 4 friends, 2 rivals. A friendship needs affection 35 and trust 15 on both sides, no grudge, no kinship (not the same house), a free place each, and a history of 4 (`history()`: jobs together for the player, warm bond or debt memories, same capo). It forms at an offer moment: for the player a `tie_offer` letter from the other man, or the "Friend or rival" verb on the dossier (`approaches3.ts`, ask / lapse / name rival / put aside); between other men it happens quietly (`tiesMonthly`, an eighth of the men each month). It breaks when affection or trust sinks, a grudge appears, or he dies (`breakFriends`, a `tie_news` letter if it is yours). Upkeep: friends in the same hood or outfit get a small stacked `stood_with` memory each month, so a friendship fades only when they drift apart. Rivals need hatred 45 (and 25 back), low affection and a contest (same outfit, or same hood and similar standing); naming a rival writes no memory, so it adds no violence. Effects: friends add 10 to `loyalty`, are never plotted against (`mind.ts`), open up on the dossier (intel 2, and they count as sources), add up to +0.06 to your job odds and 15 to their will to come; a rival is intel 2, will not crew with you, and is shown. The marks: `PersonRef.tie` is set in `view.ts` `ref()` and `PersonLink` draws a small FRIEND or RIVAL tag, so every screen that links a man shows it. Threads tie-in: in `threads/kit.ts`, a bitter rivalry thread reaching `break` calls `considerRivals`, and one that closes as won or settled calls `endRivals` and `considerFriends` (a letter for you, quiet for others). The "off the streets" start seeds the three stoop boys as real friends (`seedFriends` in `paths.ts`). Check: `npm run check:ties`. To add a tie effect, read `isFriend` / `isRival` where the rule lives, and keep it from writing wound or humiliation memories.

**The map, the watch and favours (`sim/watch.ts`, `sim/mapintel.ts`, `ui/citymap.tsx`, `ui/mapops.tsx`).** The City screen's map pans and zooms (wheel, drag, pinch, the buttons), has five modes (control, heat, money, activity, relations), markers for what is going on, and a ticker of the month. What the player may know follows how well his outfit holds the ground (`earsIn`): dominion hears of an operation while it is planned, control while it is under way (and can miss some), a foothold after the fact and sometimes as a rumour with the wrong outfit named, and nothing only the big things as news. Friends, his own men and a paid officer add to the score. `watchMonthly` (after `opsMonthly`) decides who hears of what and writes `w.watch` (`seen`, `feed`). At dominion or control, on an operation known as planned or under way and inside its window (`WINDOW`), `{ c: 'interfere', op, key }` runs one of four favours (`cmdInterfere`): break it up (a fight; a close one opens a `skirmish` thread with cause `job`), spoil it (`op.spoiled`: fails, or a hijack pays 35 percent), tip the police (heat, the leader may be lifted; a chance it is traced and you are a rat) and take a cut (a small envelope, the grudge cools). Two a month (`MONTHLY_LIMIT`), men tied up for a month (`Person.tiedUntil`, honoured by `crewCandidates`). A win may take a small place from the rival (`shift`), a loss may lose one; three favours against one outfit in a year may bring a takeover aimed at your places (`crossed`). Rivals spoil your own jobs on ground they hold (`rivalsGetAt`). The memories `broke_up_job`, `spoiled_job` and `tipped_police` are weighted small. Marks and the ticker come from `mapIntel` in the `map` query. Check: `npm run check:watch`. To add a map mode: a key in `MODES` and a shading in the `layer` memo in `citymap.tsx`, plus a field on `MapHood`. To add a marker: a kind in `MapMark`, a `Glyph` and its CSS.

**The prison (`sim/prison/`).** The prison is data run by one resolver. `kit.ts` holds the shapes and registries (`registerSection`, `registerGood`, `registerMove`); `data/sections.ts`, `data/goods.ts` and `data/moves.ts` are the content, imported once by `prison/index.ts`. `state.ts` derives the cars (an outfit with men inside, the boys from one neighbourhood, or the independents), the guards (`Screw`, small records on `PrisonState.staff`) and who is where. `pass.ts` is the monthly settlement of every prison (influence, rake, guard owners, juice fade) and the daily pass for the prison the player is in. `play.ts` is the only place a move is offered and played, `view.ts` is what the Yard tab shows, `juice.ts` is the rule for standing. To add a section: one `registerSection`. To add a move: one `registerMove` with `offers`, `odds`, `win`, `lose`; an `Effect` from the fixed list in `kit.ts` or `{ k: 'do', run }` for anything else. Juice must be earned through `earnJuice(w, p, act, base)` and never added directly: it pays less for the same act within a season and almost nothing at the top. Rounds sees every move as if the man had walked to its `home`. Check: `npm run check:prison`, then `check:rounds` and `check:chair`.

**A check.** Copy a small file in `src/headless/` (`favours.ts` is 94 lines), add `"check:<name>": "tsx src/headless/<name>.ts 4242"` to package.json, run `node scripts/filemap.mjs`. `slips.ts` exports `lint` and `report` for any text it produces.

**A wording change only.** Edit the string in place and keep every `${...}` fill-in and he/his/him helper exactly as it was. Run the check for that area; it lints the text.

## 3. Rules the owner has set

- `play.html` at the repo root is the committed single-file build, so the owner can download it and double-click it (index.html is the Vite source and fails from disk). It goes stale whenever game code changes: run `npm run build:play` and commit it with any PR that touches `src/` (not needed for docs-only or script-only PRs). It adds about 4.3 MB to the repo per refresh.

- Immersion and flavour come first. It must not read dry or sparse.
- Fun over realism, and growth should not be too realistic.
- Violence is restrained and literary, in the way Puzo writes it.
- Rank comes before standing. Nobody jumps to boss on standing alone, and each rank promotes its own replacement (the consigliere and underboss choose theirs; a new capo comes from the high-standing senior associates).
- A letter never goes away until an option is clicked.
- Stories must not make the city more violent. The 20-world baseline before the Threads layer was about 380 murders per century (range 270 to 520, bar 600) and about 39 wars.
- Names are final. Portraits wait until the owner says go.
- The owner does not use git. Do the git work, and explain approvals plainly: the green "Merge pull request" button, then "Confirm merge".

## 4. State of play, 16 December 2026

- Merged: PRs #1 to #4 (layers 1 to 4 and the immersion pass).
- Open: PR #5, "The economy, varied work, work across the city, and stories that run for months", on branch `claude/project-thread-ktwyyr`. It holds the economy pass, varied jobs, work from across the city (reach falls with distance; rival ground is a risk), the Threads layer and its page (key T), schemes made visible, the trims that stopped stories inflating violence, and these docs. Until it is merged, `main` has none of it.
- Preview: a private artifact, slug `73313bb4-7dd0-4fc0-a129-82375ca2951a` (https://claude.ai/artifact/FE21daZwQeRhm9aqpS86XK), built from the game code at `f0f25cc`. To republish: `npm run build`, copy `dist/index.html` under `/home/user/` (files under `/tmp` cannot be attached), read the live version with `get_artifact`, then `publish_files` with that slug, `base_version`, `mode: "patch"` and a label, and confirm the size with `list_files`.
- Last numbers (five worlds of 100 years, code at `f0f25cc`): all 42 criteria pass; murders 240 to 493 (mean 387); wars 18 to 57 (mean 38); a month's tick 44 to 63 ms against a bar of 65.
- Parked: portraits (work in progress at `/mnt/project-files/portraits-wip/` and in the git stash "portraits wip").
- Open items:
  - Richer weddings and births (its own PR when asked).
  - More civilian shops.
  - A "delegate to someone outside" box for prison.
  - The courting "break" stage is never reached in the play check.
  - The phone says "couldn't save the file" when downloading the preview. Size is the suspected cause (the page is 4.27 MB; a build without the worker fallback is 2.54 MB, at `/mnt/project-files/previews/`). Unconfirmed, waiting on the owner.
  - The single-file build carries the sim twice, about 1.7 MB, because of the worker fallback.
  - A writer's pack for handing the dialogue to a consultant (a full export of the text with where each line fires, a voice guide, and a script to put edits back). Offered, not started.

## 5. Environment notes

- The shell's working directory can reset between calls: use absolute paths.
- Files for Omi go in a subfolder of `/mnt/project-files/` and are attached to the reply. It is a network mount: use a trailing slash and wait about ten seconds before reading back a file just written.
- The artifact viewer refuses downloads that the page starts itself. The game's own "Export save" button therefore goes through the host download capability, with a clipboard fallback.
- Machine timing drifts about 15% between runs. A single tick miss is noise; compare inside one run.

**Rounds (auto mode for prison, `sim/rounds.ts`).** `w.player.rounds` holds the switch, the focus, a treatment and priority per man, the last day each was dealt with and the log. `doRounds` runs at the top of `advanceDay`, so it spends only the hours the player left. It does one overall action (`prisonActions`: hold court, work, send word, and the parole board only after the clock was stopped for it) and one thing with one man (`PLAN`: each treatment maps to existing `in_*` verbs, with minimum odds, a spending limit and no fights). Highest priority first, then the one dealt with longest ago. It sets `rounds.halt` for a hurt, a riot, the parole hearing or release; `SimHost.frame` and `step` pause on it and `speed` or `pause` clears it. Letters stop the clock as always. The panel is `Rounds` in `ui/screens/Yard.tsx` and the view is `roundsView` in `view3.ts`. To add a treatment: a key in `RoundsTreat`, `TREATS`, `PLAN`, and a verb if none fits. Check: `npm run check:rounds`.
