# The Long Table

A crime-dynasty game set in New Harrow, a city of five boroughs, from 1920 to 2019. One house, one century: the people
in it remember what was done to them, tell it to their children, and act on it.

It runs entirely in the browser. There is no server.

## Playing it

To play, download `play.html` from the top of this repository and double-click it. It opens in your browser and needs
nothing else (no install, no internet). Do not open `index.html`: that is the source page and browsers refuse to run it
from disk.

`play.html` is a copy of the build. After changing the game, refresh it with `npm run build:play`.

To build it yourself:

```
npm install
npm run build      # writes dist/index.html
npm run dev        # a live development server
```

Keys: `space` pauses (on the night of a score it holds the clock, and `1` to `9` answer or pick a man), `1` to `5` set the speed, `H` `D` `B` `F` `C` `J` `S` `X` `W` `Y` `L` `N` `R` `K` open the screens. `P` goes to The Morning Paper, which is behind a button on a small screen.

When the hundred years are up, on the first of January, 2020, the clock stops once and the last chapter opens: how the house
stood, who sat in the chair, what the century cost it, what the city made of it. You can let the years run on after that: the
city keeps earning and working in the last era's terms, with no new eras or set pieces. If the last of the name dies sooner,
the book closes then. The Chronicle (`N`) is set as a book, with the family tree, a chapter for each era and an In memoriam,
and it prints. The rail has a night paper, a high-contrast theme and a text size.

It has sound, which is on unless you turn it off (Settings, Sound). A band plays what was played that year, from rags on a
gramophone in 1920 to a cut-up record in 2010; no tune is played twice, and every one starts from a few notes that belong to
your house. The room you are in can be heard (a clock and a fire at home, the street, the back room, the Yard), it rains when
it rains, and the house hears what happens to it: a shot some streets off, the bell for its dead. The instruments are
recordings in the public domain (docs/SOUND.md).

You have six hours a day for dealing with people and planning work. Family, friends, and anyone who respects or fears
you make time: everything with them takes an hour less. Doing the same thing with the same person again within a month
counts for less.

Everybody near you is after something: his button, a crew, a place of his own, a husband for his daughter, somebody off his
back. A person's page says what it is, if you know, what you could really do about it, who decides, and what would tip him.
Nobody asks a man for what is past his reach, and a promise comes with the time to keep it. Even an associate can ask a girl
what she has in mind and bring somebody to Sunday lunch, or count another man's till for three evenings and take what he
found to the capo. If it can't be done, say so while it is early. Under all that are four doors.
Sit down with him: pick the place, say things, watch his guard and his temper, and he will raise things of his own. Ask him
for something: his reasons for and against are on the page with their weight, and you can put money, a debt, your word or a
threat on the scale. Do something for him, or move against him. Your word has a date on it, and a broken one is remembered
at every table you sit down to. A plot can have other men in it, each with his own reason, and each one is a man who knows.

Some evenings you go to. A wedding, a wake, a feast day or the boss's table comes as a card, and what you put in the
envelope is noticed. With nothing to put in one you can still go, and carry chairs. Then you are in the room, with a plan of
it and everybody standing where he would stand, and there is time for a few things: go over to somebody, take him outside,
walk him over to a man he isn't speaking to, sit down at the cards, dance, say a few words, or stand and watch. When you give the evening yourself you say who is asked and who sits
next to you, and the ones left off the list hear that there was one.

The Work is where jobs come from: your capo, your crew, tips from people who owe you, and your own ideas. What is
offered depends on the neighbourhood, the places in it, and what kind of man you are; a docks bruiser and a college man
see different work. You pick the approach, the crew and the split, and the job comes back to you mid-way with a choice.
Men who come through jobs with you become your set.

The big scores are played out. You get a plan of the place with most of it blank, and some days to fill it in: send men to sit in a
doorway, follow a wire, buy somebody a drink. You choose the way in, who comes and what goes in the bag. On the night the men
move about the plan with the clock running, and they know their work, but you can tell any of them to do something else. When
something goes wrong the clock stops and you say what happens. Then there is the drive home, if anybody follows, and the money
on a table with everybody looking at it. An everyday job stays quick: one button does it the usual way, and now and then, when it
has gone well, there is something more to be had by staying.

Before you move on a place you sit down and say who goes in first, who watches the street, and who stays to run it. Men are
in one place at a time, so a good man out on your work is not minding his own place. Once you are made you can have up to
five associates of your own, won over, asked for or taken from other soldiers, and they come with you when you make capo. You
can ask a man himself to come and work for you, whoever he is with, from the top of his page: he weighs it, and if he says
yes somebody has to square the one who had him. Your own blood can be asked even after you sent them off to school or the
bar, and comes sooner when somebody has hurt the family; whichever parent got them out will mind. Take him without a word and that one will be round to count his men. A
crew gets tighter or looser with how its men are treated. Each place you have a say in can be run quietly or squeezed, handed
to another man, turned to another trade or let go, and a job done there leaves its mark on it for a season.

You can play tall. Take three places in hand (up to six, for a man who is good at it) and open their books: what goes back in,
how the trade is worked (pay 600 to 1, or cut the popular numbers), what is earned on the side, who the place is for, who stands
at up to five posts, and which of your trades feed one another. Thirty kinds of improvement can go in, with no limit on how many or on how
often each is done over, though each costs more than the last and adds less. The till can save up for one and buy it by itself.
You can put something on for a night, and deal with the competition. Every plus and minus is on the page, and so is what each choice would be worth a year from now. Or play
wide: one order from the Ledger, and every man who minds a place for you runs it himself, as well as he knows how.

Families who owe yours can be called on to put one of theirs to work for you off the books: a deniable, who carries,
watches, drives, burns and takes the fall, until their nerves go.

The War Room (`X`) is where wars and crackdowns are fought. A war is a campaign over neighbourhoods: each side picks a
way of fighting it (go after their men, take the street, go for the head, go to the mattresses, keep earning, look for
a table), the fronts move corner by corner, leaders go to ground and are hunted, and it ends at a table or when one side
breaks. A crackdown is the state going to war with one outfit: a named prosecutor or agent, a task force, political will
that the newspapers feed and budgets drain, and an appetite for scalps. It is fought in the street (raids, and, for the
rowdier crews, shootouts that end in the morning papers) and in the shadows: buying a man on the task force, leaning on
witnesses, pulling strings at City Hall, handing a rival to the feds instead, or, once, the man himself. A soldier walks
the avenue and asks for war work; a capo commits his crew and buys detectives; the boss sets the posture and gives the
orders nobody says out loud.

**Whose word it was.** A serious order comes down through somebody, and each man can name only the one who told him. A capo gives his men their orders himself, or keeps a right hand they go through, named or dropped in one press on the Department page or the man's own. When somebody low down talks, the case climbs one man at a time, and there are five ways to take a link out: look after him, send him abroad, ask him to do the years, sit his brother in the courtroom, or have him killed. Everybody else in the city plays by the same rules, and sometimes the link is you.

The Corner (`K`) is what's yours, one neighbourhood at a time: your street, drawn as it looks tonight, and what it looked
like in other years. People come to your table with their troubles, and you have time for three of them; whoever you don't
see does something about it alone. Your places are here, with their books, the people at the posts, the regulars and a back
room. Crew want places of their own, so the posts can go to connected guys: people from the neighbourhood who are with you
and not of you, who take a wage and have to be looked after. One of them can run a place for you as pit boss. Other men want
your places, and you may hear of it in time to do something: put men in it, pay them, talk, or hit them first. Every month an
envelope goes up to the old man, and what you keep out of it goes in a tin. And the street gives you a name, out of what
you've done, that decides who comes to see you and how it's likely to end. Say how you usually are, and an evening can be
left to go that way. More in `docs/CORNER.md`.

The Department (`W`) is the biggest outfit in the city, and nobody beats it. It has a boss with a chair, captains who hold
ground, three sides that can't stand each other, and money that goes upstairs every month. A captain has terms: so much a
month, and the things he won't have on his streets. He needs arrests, quiet and a commissioner who's pleased with him, and
those can be given to him: somebody else's card room, a gun, a name, one of your own. A policeman who owes you will tear up a
paper, warn you, or have somebody else's place raided. He can be followed, shamed, moved to the harbour launch, or hurt. He can be killed
too, and then every family in the city is raided until somebody hands over the man who did it. When the commissioner's chair
is empty the captains fight over it, and you can back one. It's kept a game: a blow is seen coming, there are always at least two
ways out, and then there's a quiet spell.

As the family grows you can hand parts of it to your people from the Family screen: the Sunday table, the street,
wars, factions, the Commission and the day-to-day news. They decide the way the AI would decide for someone of your
temperament, and the chronicle records who answered in your name.

### Starting

A game can start in 1920 (the Dry Years), 1946 (the Boom) or 1970 (the Bad Years); a later start plays the history up
to it first, so the city you walk into has its feuds and its dead already. There are ten ways into the life: the
soldier's son, off the street, born into it, married in, the godson, recognised, the professional, off the boat, raised
inside and the defector. Each builds a different house with different ties and a different first letter, and each has
something in your favour and something against you. Every heritage the city has in that year is playable.

### The century

The hundred years run through eight eras: the Dry Years, Hard Times, the War, the Boom, Exposure, the Bad Years, the
Reckoning and the Long Shadow. Each era changes the rules (what pays, what the law cares about, who arrives in the
city), brings its own set pieces (the navy's deal on the waterfront, the draft, the island casinos, the summit in the
country, the hearings, the big federal law, the gambling town down the coast, new outfits with new trades), and asks
every outfit how it will meet the times. The AI families choose a
stance too, and some of them read the times wrong. The masthead and the Times page on the City screen say where you
are.

A favour is the answer to a trouble. Things go wrong in people's lives: a boy in the lockup, a fever, rent two months late, a
shop held up twice in a month. Whoever puts it right is owed, and nobody owes for a thing he did not agree to. The Ledger opens
on the book of debts (who owes whom, for what, and until when) and on word of who is in trouble, with what you could do about
it. A debt buys one thing, and what it buys depends on who the man is: a baker can swear you were in his shop, a clerk can lose
a sheet of paper, a boss can let a quarrel go.

The other side of the family is the legitimate branch: you can pay for a son or a niece to become a lawyer, a priest's
pupil, a reporter, a union man or a politician, keep a child out of the life, or marry one into a family that holds a
seat. Careers take years and some of them land in seats, and a seat held by family by marriage leans your way.

The Director paces the story. It holds back the quieter letters when too much is happening at once and spaces the
crises, and when a season goes by with nothing on the desk, the small letters of a life come through. A child who
inherits the house can let the family keep it until they are sixteen.

### The Back Room

The Back Room (`R`) is the cheats and sandbox menu, available at any point in a game that is not ironman: change
anyone's skills, traits, age, feelings and memories; make a nemesis or end one; marry, kill or become anyone; show the
rats, turn a man or make your people unflippable; add dirty or clean money and favours owed; take a neighbourhood or win
its heart; own a seat, put anyone in one, or fix the next elections; clear the heat, drop the cases, acquit or pardon;
start a war, a crackdown or a peace; teach any man a trade; give an evening at a hall; make the Department forget its sore feelings; jump forward to any era; and ask the city how it is thinking. It has a console
(`help` lists the verbs), presets (the Living Legend, the Patriarch, the Untouchable, Owns the City, Feared, Beloved)
and undo.

## How it is built

The game is built in layers, and each layer has to pass automated checks across twenty simulated centuries before the
next one starts.

| Layer | What it adds | Status |
|---|---|---|
| 1. People | characters, the four feelings, memories, the Telling, favours, reputation, feuds, nemeses, births and deaths | done |
| 2. The Family and the street | neighbourhoods and venues, rackets, money and laundering, crews, the Sunday table, factions, operations, wars, the Commission, autopilot | done |
| 3. Power and the law | seats of power, elections, heat, investigations, informants, trials, prison, jobs, deniables, approaches, life letters | done |
| 3b. War and the state | wars as campaigns over neighbourhoods, postures, men in hiding and the hunt; crackdowns with a named lead, a task force, will and scalps, fought in the street and the shadows; the War Room | done |
| 4. The century | eight eras with set pieces and stances, start in 1920, 1946 or 1970, ten entry paths, the legitimate branch, the Director, women running crews from the seventies, the Back Room in full | done |
| 5. The finish | 93 scenes of a life, the engraved map, the Chronicle as a book, the epilogue at the end of the hundred years | done; portraits still to come |

`npm run check:centuries` runs the checks: 20 seeds, 100 years each, in parallel.
`npm run playtest` has a robot player play three games for 25 years each, through every screen, action and letter.
`npm run check:starts` builds every entry path in 1920, 1946 and 1970 and checks what each one promises.
`npm run check:backroom` pulls every lever in the Back Room and checks the city survives it.
`npm run check:cards` tells every letter and small scene to hundreds of players of every rank, tries every answer, and checks that the people in it are real and that each one reads cleanly. `npm run check:telling` plays a few lives and measures how the Director chooses.
`npm run check:epilogue` plays four houses for a hundred years (one ended early by hand), reads the last chapter and the bound Chronicle off each, and lints every clipping of the century. The robot playtest and `check:cards` lint every letter and scene the same way, for the usual slips: a count of one with a plural noun, a doubled word, a sentence that starts in lower case.

## Layout

- `src/sim/` the simulation: pure TypeScript, deterministic and seeded, runs in a Web Worker
- `src/sim/data/` names, traits and places, kept as data
- `src/headless/` the century runner and its checks
- `src/ui/` the screens (React)
