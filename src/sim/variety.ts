// More than one way to tell the letters that come most often: the slap in public, the beating, the offer of peace,
// the debt called in, the plan that is ready, the Telling. The variant is chosen from the day and the people in it,
// so a letter reads the same if it is read twice, and differently the next time it happens.
import type { Heritage, Person, World } from './types';
import { numberWord } from './text';
import { feast, drink, sunday } from './stories/flavor';
import { HOODS } from './data/places';

const He = (p: Person) => (p.sex === 'm' ? 'He' : 'She');
const he = (p: Person) => (p.sex === 'm' ? 'he' : 'she');
const him = (p: Person) => (p.sex === 'm' ? 'him' : 'her');
const his = (p: Person) => (p.sex === 'm' ? 'his' : 'her');
const self = (p: Person) => (p.sex === 'm' ? 'himself' : 'herself');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nm = (p: Person) => (p.nick ? `${p.first} "${p.nick}" ${p.last}` : `${p.first} ${p.last}`);
export const vpick = <T>(seed: number, xs: readonly T[]): T => xs[Math.abs(Math.floor(seed)) % xs.length];

export function insultText(w: World, by: Person, place: string, n: number): string {
  const N = cap(numberWord(n)), lower = numberWord(n);
  return vpick(w.day * 7 + by.id, [
    `${cap(place)}. ${nm(by)} pats your cheek, twice, the way you'd pat a kid who recited his piece, and ${lower} people watch ${him(by)} do it. Nobody is eating any more. A waiter freezes with the bread basket. Everybody wants to see what you've got in you.`,
    `${cap(place)}. ${nm(by)} says it loud enough for the back tables to get it too: you're an errand boy in a good suit, and everybody knows whose brains are in the suit. ${N} people laugh. Then they look at your face and stop, and start studying the tablecloth.`,
    `${cap(place)}. ${nm(by)} looks at your hand like there's something on it. ${He(by)} lets it hang there in front of ${lower} people until you take it back, then turns and mutters to the man beside ${him(by)}, who looks at your shoes and grins.`,
    `${cap(place)}. ${nm(by)} tips ${his(by)} glass out on the floor at your feet, slowly, the old village way, which means that man is as good as in the ground. ${N} people see it. The old men look at their hands.`,
    `${cap(place)}. ${nm(by)} calls you by the name the kids on the block used when you were twelve, the one you broke a nose over, and asks if you're going to cry about it. ${N} people hear ${him(by)} ask. Somebody at the bar laughs into his glass.`,
  ]);
}

export function beatenText(w: World, p: Person, by: Person): string {
  const street = HOODS[p.hood]?.streets[0] ?? 'the avenue';
  return vpick(w.day * 3 + by.id, [
    `You can breathe through one side of your nose. The doctor, a little Greek with cold hands, says the ribs will knit by spring. ${nm(by)} didn't even come ${self(by)}. Sent the boys, like you were a delivery.`,
    `They got you in the vestibule of your own building, three of them, with the bulb unscrewed. It took a minute. You lay on the tiles and listened to them go, nice and slow, one of them whistling. They were ${nm(by)}'s boys, and they made sure you knew it.`,
    `Two guys waited behind the club with a tyre iron. You'll be walking with a cane till summer. Before they left, one of them crouched down, close enough for you to smell his breakfast, and told you who sent them. He said it twice, nice and clear: ${nm(by)}.`,
    `You woke up in the hospital with your jaw wired and your mother in the chair with her rosary going. The nurse says a milkman found you in the gutter on ${street}. The men who did it kept saying a name while they worked, so you'd have it for later: ${nm(by)}.`,
  ]);
}

export function peaceText(w: World, f: Person): string {
  return vpick(w.day + f.id, [
    `A priest from the parish comes to the door with his hat in his hands, looking like the one in trouble. Your mother has already given him coffee and an opinion. ${nm(f)} wants to put things right between you.`,
    `${nm(f)}'s sister came to your door with a cake in a box and wouldn't come in. She said ${he(f)} wanted to put things right between you, before it was too late for both of you. She said it twice, in case you missed it the first time.`,
    `A lawyer you never met telephoned the club, very polite and very expensive. His client, ${nm(f)}, wants a sit-down: neutral ground, no guns, two men each, and the old business finished.`,
    `At a funeral, at the graveside, ${nm(f)} came and stood next to you and said, to the hole in the ground and not to you, that this had gone on long enough.`,
    `A note came under the door, in careful handwriting, no signature, on the back of a racing form with three horses circled and none of them a winner. You knew the hand. ${nm(f)} wants to talk.`,
  ]);
}

export function creditorLine(w: World, cr: Person): string {
  return vpick(w.day + cr.id, [
    `${nm(cr)} is sitting in your kitchen, and ${he(cr)} wants something in return.`,
    `${nm(cr)} is sitting in your kitchen with ${his(cr)} hat on ${his(cr)} knee, eating your bread and telling your kids they're the spit of you. ${He(cr)} wants something in return.`,
    `${nm(cr)} sent word by ${his(cr)} youngest, who's waiting on the stoop with a lollipop for an answer. ${He(cr)} wants something in return.`,
    `${nm(cr)} caught you outside Mass, took your arm, and walked you round the corner like you were old pals. Bay rum and a big smile. ${He(cr)} wants something in return.`,
    `${nm(cr)} telephoned the club, which ${he(cr)} has never done, and asked for you by name, spelling it for the girl. ${He(cr)} wants something in return, and ${he(cr)} wants it soon.`,
  ]);
}

export function readyLine(w: World, seed: number): string {
  return vpick(w.day + seed, [
    'It\'s all set. Don\'t jinx it by talking about it.',
    'The car is gassed and parked two streets away, with the keys under the mat.',
    'The man with the back door has half his money and a very short memory for the other half.',
    'All it wants now is a word from you.',
    'The last piece went into place this morning, over coffee, with one nod and a ten-dollar tip for a waitress who will remember nothing.',
  ]);
}

/** The two great tables of the year, as each family keeps them. */
export function tellingOccasion(h: Heritage, spring: boolean): string {
  if (h === 'jewish') return spring ? 'Passover' : 'Hanukkah';
  if (h === 'russian') return spring ? 'Passover' : 'New Year\'s Eve';
  if (h === 'chinese') return spring ? 'Qingming, at the graves' : 'the winter solstice dinner';
  if (h === 'puertorican' || h === 'dominican') return spring ? 'Easter' : 'Nochebuena';
  return spring ? 'Easter' : 'Christmas';
}

export function tellingOpening(w: World, elder: Person, h: Heritage, occasion: string, year: number): string {
  return vpick(w.day + elder.id, [
    `The table is cleared and the children are told to sit still. ${nm(elder)} pours the last of the ${drink(h)} and starts, the way ${he(elder)} always starts, with the year: ${year}.`,
    `The dishes are in the sink and the men have loosened their belts. ${nm(elder)} taps a spoon on a glass, and the room goes quiet, because everybody knows what comes now, and the youngest are sent to sit on the floor by ${his(elder)} chair.`,
    `Somebody turns off the radio. ${nm(elder)} has had exactly enough ${drink(h)}, and looks around the table at every face, one by one, counting who is missing, and then begins with the year: ${year}.`,
    `Every ${occasion.split(',')[0]} it is the same story, and every year the children who have heard it mouth the words along with ${nm(elder)}, and every year ${he(elder)} tells it like the first time, with the pauses in the same places.`,
    `The candles are low and what is left of ${sunday(h)} is cold on the plates. ${nm(elder)} takes out the old photograph with the torn corner and props it up where everyone can see it, and begins.`,
  ]);
}
void feast;
