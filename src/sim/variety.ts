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
    `${cap(place)}. ${N} people watched ${nm(by)} put ${his(by)} hand on your face. The room has gone quiet and is waiting to see what you are.`,
    `${cap(place)}. ${nm(by)} said it loud enough for the whole room: that you are an errand boy with a good tailor, and everybody knows who does your thinking. ${N} people laughed, and then stopped laughing, and looked at you.`,
    `${cap(place)}. ${nm(by)} would not take your hand. ${He(by)} let it hang in the air between you in front of ${lower} people until you took it back, then turned and said something to the man beside ${him(by)}, who looked at your shoes.`,
    `${cap(place)}. ${nm(by)} poured ${his(by)} drink on the floor at your feet, slowly, the old way, the way they do it in the villages to say that a man is already dead. ${N} people saw it. The old ones know what it means.`,
    `${cap(place)}. ${nm(by)} called you by the name the boys on the block called you when you were twelve, the one you broke a nose over, and asked whether you were going to cry about it. ${N} people heard ${him(by)} ask.`,
  ]);
}

export function beatenText(w: World, p: Person, by: Person): string {
  const street = HOODS[p.hood]?.streets[0] ?? 'the avenue';
  return vpick(w.day * 3 + by.id, [
    `You can breathe through one side of your nose. The doctor says the ribs will knit by spring. ${nm(by)} did not even come ${self(by)}.`,
    `They caught you in the vestibule of your own building, three of them, with the light bulb unscrewed. It was over in a minute. You lay on the tiles and listened to them walk away, unhurried, one of them whistling. They were ${nm(by)}'s men. They made sure you knew it.`,
    `Two men waited for you behind the club with a tyre iron. You will walk with a cane until summer. Before they left, one of them crouched down and told you who had sent them, very clearly, twice: ${nm(by)}.`,
    `You woke up in the hospital with your jaw wired and your mother at the bedside with her rosary. You were found in the gutter on ${street}, the nurse says. The men who did it said a name while they did it, over and over, so that you would remember it: ${nm(by)}.`,
  ]);
}

export function peaceText(w: World, f: Person): string {
  return vpick(w.day + f.id, [
    `A priest brings the message: ${nm(f)} would like to put things right between you.`,
    `${nm(f)}'s sister came to your door with a cake and a message, and would not come in: ${he(f)} would like to put things right between you, before it is too late for both of you.`,
    `A lawyer you have never met telephoned the club. His client, ${nm(f)}, would like to meet: neutral ground, no guns, two people each, and the old business finished.`,
    `At a funeral, at the graveside, ${nm(f)} came and stood beside you and said, without looking at you, that this has gone on long enough.`,
    `A note came under the door, in a careful hand, unsigned. You knew the hand. ${nm(f)} would like to talk.`,
  ]);
}

export function creditorLine(w: World, cr: Person): string {
  return vpick(w.day + cr.id, [
    `${nm(cr)} is sitting in your kitchen. ${He(cr)} would like something in return.`,
    `${nm(cr)} is sitting in your kitchen with ${his(cr)} hat on ${his(cr)} knee, admiring the children. ${He(cr)} would like something in return.`,
    `${nm(cr)} sent word by ${his(cr)} youngest, who is waiting on the stoop for an answer. ${He(cr)} would like something in return.`,
    `${nm(cr)} stopped you outside Mass, took your arm, and walked you to the corner as if you were old friends. ${He(cr)} would like something in return.`,
    `${nm(cr)} telephoned the club, which ${he(cr)} has never done. ${He(cr)} would like something in return, and ${he(cr)} would like it soon.`,
  ]);
}

export function readyLine(w: World, seed: number): string {
  return vpick(w.day + seed, [
    'Everything is in place.',
    'The car is gassed and parked two streets away, with the keys under the mat.',
    'It is set. The man who will open the back door has been paid half.',
    'All it needs now is a word from you.',
    'The last piece fell into place this morning, over coffee, with a nod.',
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
    `The table is cleared and the children are told to sit still. ${nm(elder)} pours the last of the ${drink(h)} and starts, as ${he(elder)} always starts, with the year: ${year}.`,
    `The dishes are in the sink and the men have loosened their belts. ${nm(elder)} taps a spoon on a glass, and the room goes quiet, because everybody knows what comes now, and the youngest are sent to sit on the floor by ${his(elder)} chair.`,
    `Somebody turns off the radio. ${nm(elder)} has had exactly enough ${drink(h)}, and looks around the table at every face, one by one, as if counting who is missing, and then begins with the year: ${year}.`,
    `Every ${occasion.split(',')[0]} it is the same story, and every year the children who have heard it mouth the words along with ${nm(elder)}, and every year ${he(elder)} tells it as if for the first time.`,
    `The candles are low and what is left of ${sunday(h)} is cold on the plates. ${nm(elder)} takes out the old photograph with the torn corner and props it up where everyone can see it, and begins.`,
  ]);
}
void feast;
