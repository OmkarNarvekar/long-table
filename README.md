# The Long Table

A crime-dynasty game set in New Harrow, a city of five boroughs, from 1920 to 2019. One house, one century: the people
in it remember what was done to them, tell it to their children, and act on it.

It runs entirely in the browser. There is no server.

## Playing it

The build is a single file: `dist/index.html`. Open it in any modern browser.

To build it yourself:

```
npm install
npm run build      # writes dist/index.html
npm run dev        # a live development server
```

Keys: `space` pauses, `1` to `5` set the speed, `H` `D` `B` `F` `C` `L` `N` `R` open the screens.

As the family grows you can hand parts of it to your people from the Family screen: the Sunday table, the street,
wars, factions, the Commission and the day-to-day news. They decide the way the AI would decide for someone of your
temperament, and the chronicle records who answered in your name.

## How it is built

The game is built in layers, and each layer has to pass automated checks across twenty simulated centuries before the
next one starts.

| Layer | What it adds | Status |
|---|---|---|
| 1. People | characters, the four feelings, memories, the Telling, favours, reputation, feuds, nemeses, births and deaths | done |
| 2. The Family and the street | neighbourhoods and venues, rackets, money and laundering, crews, the Sunday table, factions, operations, wars, the Commission, autopilot | done |
| 3. Power and the law | seats of power, elections, heat, investigations, informants, trials, prison | in progress |
| 4. The century | eight eras, every entry path, the legitimate branch, the Director | planned |
| 5. The finish | events, portraits, the engraved map, sound, the Chronicle as a book | planned |

`npm run check:centuries` runs the checks: 20 seeds, 100 years each, in parallel.

## Layout

- `src/sim/` the simulation: pure TypeScript, deterministic and seeded, runs in a Web Worker
- `src/sim/data/` names, traits and places, kept as data
- `src/headless/` the century runner and its checks
- `src/ui/` the screens (React)
