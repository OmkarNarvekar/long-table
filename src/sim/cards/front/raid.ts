// The morning after they came through the front, and the morning that there is no front any more.
import { NotePart, PersonPart, ReasonPart } from '../../directors/parts';
import { keptAt } from '../../places/kept';
import { EVENT } from '../formula';
import { Bond, Esteem, Name, Wound } from '../results';
import { askedFor, brought } from '../scene';
import { Crossed, Forgets, FrontPart, Hurts, NewKeeper, Rests } from './kit';

const letter = brought({ stamp: 'THE FRONT', art: 'door', formula: EVENT });
const anybody = (optional = false) => new PersonPart({ age: [0, 120], anywhere: true, optional });

const raided = letter('front_raided', {
  mood: 'tense', size: 0.5, waits: null,
  cast: { place: new FrontPart(), who: anybody(), cost: askedFor(260), last: new ReasonPart({ yes: ({ w }, x) => (keptAt(w, x.place)?.left ?? 9) <= 1 }, true) },
  title: 'They came in through the shop',
  words: `There's a door in the yard, and they didn't use it. They came in at the front of {place}, nine of them, past {who.name}, who was serving somebody. The back took them four minutes. They spent an hour on the shop. They had the drawers out and the floor up, and one of them stood in the window with his arms folded, so that people would stop and look.\n\nThere's a mark on the licence now. [last? It isn't the first, and a man from City Hall has written to say that he won't need another.|City Hall keeps count of those.] {who} has swept up, and wants to know what to tell people.`,
  answers: {
    page: {
      say: `Find a clerk who'll lose the page.`, cost: 'cost', hint: `{cost}. The licence goes back to what it was, and the shop is still short of its customers.`,
      does: [new Forgets(), new Crossed('Paid a clerk at City Hall to lose a page about the shop.', 'who')],
      ends: `The page was stuck to another page, the clerk said, and that one was about a dog. It happens in damp weather. {who} has put the licence back on its nail, and it looks as if nothing had ever happened to it.`,
    },
    blame: {
      say: `"It was {who}'s doing. You knew nothing about it."`, hint: `Free. The mark goes out of the door with {who}, and people will know why.`,
      does: [new Forgets(), new Wound('who', 'sold_out', 22), new Name('honour', -4), new Hurts(0.12, 8), new Crossed('Let somebody from the shop take the blame for what was in the back.', 'who'), new NewKeeper()],
      ends: `{who} listened to you say it to the man with the notebook. {who.He} took off {who.his} apron, folded it, and put it on the counter, and then {who.he} rang up nothing on the till so that the drawer would open, and took out {who.his} own spectacles. There's somebody new in there. {who} crosses the street now.`,
    },
    rest: {
      is: 'leave', say: `"Tell them it's a shop. For a while, it will be."`, hint: `Nothing in the back for three months. People come back sooner when they've got something else to look at.`,
      does: [new Rests(95), new Hurts(-0.15, -9), new Bond('who', 'listened', 6)],
      ends: `The table went out by the yard, at night, with its legs off. {who} has scrubbed the floor back there and put shelves up, and says that it's surprising how much room there is. A woman came in on the Friday and asked if it was true. {who} showed her the shelves.`,
    },
    open: {
      say: `"Tell them we're open."`, hint: `Free. The mark stays where it is.`,
      does: [new Esteem('who', 'stood_up', 4)],
      ends: `{who} opened at the usual time and said good morning to whoever came in, by name, and nobody asked. They were all very careful not to. The drawer by the window has never shut properly since.`,
    },
  },
  auto: 'open',
});

const licence = letter('front_licence', {
  mood: 'dark', size: 0.6, waits: null,
  cast: { place: new NotePart(() => 'the shop'), who: anybody(true), cost: askedFor(150) },
  title: 'An empty frame on a nail',
  words: `The man from City Hall had brought his own screwdriver. He took the licence for {place} down off the wall, slid it out of the frame, and put the frame back on its nail. There's a number, he said. It isn't his number. It's three.\n\n[who? {who.name} asked him if he wanted anything from the shop, since he was there, and since nobody else would be. He bought something. He paid for it.|Nobody was behind the counter by then.] There are boards across the window, and somebody has written on the boards already.`,
  answers: {
    see: {
      if: 'who', say: `See that {who} has something to live on.`, cost: 'cost', hint: `{cost}. It was {who.his} shop too, in the mornings.`,
      does: [new Bond('who', 'was_there', 14), new Name('honour', 2)],
      ends: `{who} counted it, because {who.he} has always counted things, and said that it was too much by about a third. You told {who.him} to keep the frame as well.`,
    },
    go: {
      say: `Walk past it.`, hint: `There's nothing in there any more.`,
      ends: `You walked past it. There was a boy outside with a nickel, reading the boards. He asked you when it would be open.`,
    },
  },
});
export const RAID_CARDS = [raided, licence];
