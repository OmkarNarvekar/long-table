# Sound

Everything the game sounds like is in `src/ui/audio/`. None of it is in the sim, and the sim says nothing to it but the
summary every screen already gets. Read this before adding a noise, a tune or a place.

## What there is

| File | What it is |
| --- | --- |
| `engine.ts` | The desk. Three lines (music, the room, small noises), each with its own level, into one limiter. Two rooms to send things to (a back room, a church). The machine of the year that the music is heard on: a gramophone in 1920, a wireless in 1940, a record player in 1960, nothing at all by 1995. The settings (`lt-sound`, `lt-mix`). |
| `bank.gen.ts` | The recorded instruments, packed. Generated: never edit it. |
| `band.ts` | The players. `note(who, midi, when, howLong)` and `hit(name, when)` for the recorded ones, and the ones made of plain waves (electric piano, synthesiser, drum machine). |
| `score.ts` | The composer. Writes every tune as it is played. |
| `air.ts` | The room you are in: what goes on all the time, and what happens now and then. |
| `fx.ts` | Every noise that is not music, each a short recipe. |
| `index.ts` | What the screens call: `attend` (what is on the screen), `play` (a noise by name), `install` (every button gets a noise without asking). |

`src/ui/sound.ts` is the old way in, kept so that `play('letter')` still works everywhere. `src/ui/stage/room.ts` (the
played scenes' own noises and tunes) sits at the same desk, and the band waits while a scene has a tune on.

## The instruments

They are real ones: an upright piano, a plucked double bass, a trumpet with a harmon mute, a clarinet, a tuba, a violin,
cellos, violins, a church organ, a harp, a glockenspiel (which two octaves down is the vibraphone), drums, cymbals, a
gong, glass, a chain. They come from the Versilian Studios Chamber Orchestra 2, Community Edition
(github.com/sgossner/VSCO-2-CE), which is in the public domain (CC0 1.0): no credit is owed and none of it can be
taken back. `scripts/sound-bank.mjs` fetches only the notes it uses, finds the true pitch of each by listening, finds a
stretch of every held note that can go round without a seam, and writes `bank.gen.ts` (about 1.8 MB, in both pages).
To add an instrument or a thing to strike, add a row there, run it, and add a row to `PLAYERS` in `band.ts`.

## The music

- A house has a key and a **motif** of seven or eight notes, got from the world's seed (`houseOf`). Every tune begins by
  saying it, so the player hears his family's tune on a clarinet in 1925 and on a synthesiser in 1985.
- A **manner** (`MANNERS`) is a kind of tune: pace, chords, what the bass and the drums do, who plays the tune. There
  are fifteen for the years and four for the moods. `YEARS` says which belong to which years. To add one, add a row to
  each. Chords are written by their place in a minor key: `'i iv V7 i | VI ii0 V7 i'`.
- A tune is the motif, the motif again where the chords have gone, something made up, and the way home; then somebody
  else makes something up over the same chords; then the tune again. Long notes that fight the chord are moved
  (`settle`). Then the needle comes up and there is nothing for a quarter of a minute. Silence is part of it.
- **Moods** take the band's place. Dread (a low note, a drum, the first notes of the motif going nowhere) when there
  has been blood in the house or a big score is on. The organ and one violin, once, for a death. A waltz after a
  wedding. One clarinet in a cell. `index.ts` decides which, from the summary and from the noises in the news.
- All tunes are brought to the same loudness with `level` (dB) on the manner. Measure before changing it.

## The room

`PLACE` in `index.ts` says what kind of place each page is (home, study, street, bar, office, yard, war, gather). A
place (`PLACES` in `air.ts`) is beds, with a level each, and things that happen now and then, each with how often, in
which years, and how far off. The weather goes by the month and holds for nine days. The clock on the wall ticks only
while the game's clock is going.

## Noises

`CUES` in `fx.ts`. A recipe gets where to send it, when, the year and chance: use the year wherever the thing changed
(a telephone, a siren, a till, a typewriter). The screens make one with `play(name)`. The news makes one by itself:
a kind of news in `src/sim/paper/kinds.ts` with `sound: 'bells'` is heard when it happens in the player's own house,
and `NEWS` in `index.ts` says how far off it is and how much dread it leaves. Buttons, tabs, pages, sheets and typing
need nothing: `install` hears them all. A button whose action calls `play` makes that noise and not the ordinary one.

## Checking it

Nobody can listen in a terminal, so `npm run check:sound` (needs Playwright's Chromium; skips itself without) renders
every manner, mood, place and noise in a real browser without playing it, and fails on silence, clipping, a broken
number, or a hole in the middle of a tune. `--wav dir` writes what it rendered, to be listened to or measured
(`ffmpeg -i x.wav -af ebur128 -f null -` gives the loudness: the tunes are all near -20 LUFS). `--only music|air|fx`
and `--name word` run part of it. To read a tune as notes, call `written(manner, seed)` in `score.ts` from a tsx script.
