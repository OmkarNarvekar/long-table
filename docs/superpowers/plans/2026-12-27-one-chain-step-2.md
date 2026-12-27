# One chain, step 2: Implementation Plan

> Built natively in the project thread, task by task. Steps are ticked as they land.

**Goal:** What a job leaves behind is a set of trails that a small, skilled crew can cut, and a bigger crew that was robbed puts a man on finding out who did it, who can be fooled.

**Architecture:** `after.ts` already leaves loose ends. Each one now belongs to a `Case` (`trail.ts`): who is looking, how warm it is, what they have. `hunt.ts` is the same case seen from the robbed crew's side: a man, a list of names, a day on which he makes up his mind. `robbed.ts` turns it round, so that somebody hits the player's street and he has the list.

**Tech stack:** TypeScript sim, React UI, headless checks run with `tsx`.

**Spec:** "One chain: jobs, nights, days and politics", https://claude.ai/artifact/Jb2T5GDwozvuVpXhQxddWb, sections "Fooling a bigger crew" and "Small and hard to catch". The hunt was in step 6 and is brought forward, because fooling them needs it.

## Global constraints

- The base game plays exactly as before. The one new rule (`trespass`) defaults to today's behaviour.
- No hidden bonus for being small, no cooldowns and no caps. A forty-man family can't do what five men can (move the room, stop work for a month), and the page says why.
- New state is optional, so an older v2 save opens. Loose ends from before belong to no case and end as they did.
- Text follows `docs/VOICE.md`. Every new label and gauge has a hover helper.

## Review focus

- The robbed crew is dissolved, or its man dies, in the middle of a hunt: the hunt closes and nothing names a ghost.
- The one who was blamed is dissolved before the truth comes out.
- The man you sent away dies or is in a cell when his trail is looked at.
- A player with no outfit: police trails work, and nobody hunts.
- An older save with loose ends that have no case.

## Tasks

### 1. Cases and trails (`v2/trail.ts`, `v2/data/trail.ts`, `v2/after.ts`, `v2/types.ts`)
- [x] `openCase(c, job, f, loud, came)`: a detective with a name (the same one, while he lives), warmth 0 to 100, the noise it put on the crew.
- [x] New loose ends: `car`, `known` (one of ours picked out), `room`, `style`. Drivers, discretion, being careful and the number of men decide which are left.
- [x] Acts: sink the car, send him to a cousin, move the room (12 men or fewer), give them another one to look at, a lawyer (the two big sizes), shut the door for a month (12 or fewer).
- [x] No live trail: it cools in weeks, and takes its noise with it. A trail that comes to something is one more thing they have; two and a proper case is opened.
- [x] Rival crews: small ones with a careful leader are forgotten faster.

### 2. What you tell them, and the hunt (`v2/hunt.ts`, `v2/data/hunt.ts`, `v2/outing.ts`, `ext.ts`, `jobs.ts`)
- [x] On somebody's ground, before you go: say nothing, ask and pay a fifth, ask and lie, or ask for something small.
- [x] A hunt: their man, a list, a day. Trails feed your place on it, old grudges feed everybody else's.
- [x] Acts: be seen elsewhere, the usual envelope, leave something of somebody else's, help them look, find out who is on the list, own up.
- [x] The end: they come to you (a letter), they blame somebody else (a man is hurt and a grudge is born), or nobody ever knows.
- [x] The truth stays with whoever was there, and can come out years later (a letter).

### 3. The same against you (`v2/robbed.ts`)
- [x] Somebody hits your street. You ask, you hear things (some of them planted), and you name somebody.

### 4. The page, the words, the checks
- [x] `ui/v2/Trail.tsx` on The Work; the choice on the night; helpers; the count in the menu.
- [x] `src/headless/v2trail.ts` (`check:trail`), including the review lines above.
- [x] `tsc`, `check:nights`, `check:v2`, `check:memories`, voice lint, centuries once, `build:play`, `filemap`, docs.
