// What each shopkeeper is afraid of. The line is what you can see; the right thing to say has to be worked out from it.
import type { Fear } from '../types';
export type SayKey = 'watch' | 'box' | 'me' | 'list' | 'leave';
export const SAYS: Record<SayKey, { label: string; hint: string }> = {
  watch: { label: '"We\'d take turns to sit up at night."', hint: 'Two people and a lamp, outside every shop.' },
  box: { label: '"There\'d be a box. Whoever gets hurt is paid out of it."', hint: 'A little from everybody, every week.' },
  me: { label: '"They come to me too. It makes me sick."', hint: 'You\'ve never said it aloud.' },
  list: { label: 'Show the list of who else would do it', hint: 'With your own name at the top.' },
  leave: { label: 'Don\'t mention it. Buy something, and go', hint: 'You aren\'t sure about this one.' },
};
export const FEARS: Record<Fear, { right: SayKey; tells: string[]; yes: string; no: string }> = {
  window: { right: 'watch', tells: ['{He} has moved {his} children\'s beds to the back of the building.', '{He} sleeps in the shop on Thursdays, with a poker. {He} says that it\'s the mice.', '{He} looks up at every car that slows down.'], yes: '{n} asked who\'d sit with {him}. You said that you would. {He} thought about it, and said that {he} had a chair that folded.', no: '{n} said yes, yes, it was a disgrace. {He} was looking past you at the glass the whole time.' },
  money: { right: 'box', tells: ['There are four bills on {his} spike, and the bottom one is yellow.', '{He} waters the milk by about a cupful. Everybody knows, and nobody has said.', '{He} has let the girl go, and does the deliveries at night.'], yes: '{n} asked how much would be in the box. You told {him}. {He} did a sum on the counter with a wet finger, and wiped it off, and shook your hand.', no: '{n} said that it was all very well for people who could afford a new window. {He} said it nicely.' },
  shame: { right: 'me', tells: ['{He} paid for eleven years before anybody at home found out, and {he} still says that it\'s for the band.', '{He} goes red on a Friday, from about three o\'clock.', '{He} told you once that they\'ve never dared to come to {him}. {He} couldn\'t look at you.'], yes: '{n} didn\'t say anything. {He} went and shut the door, and pulled down the blind, and then told you all of it, from the first Friday. {He} said that {he}\'d never told anybody. {He}\'ll be there.', no: '{n} said that it doesn\'t happen here. {He} said that perhaps it happened to people who let it.' },
  alone: { right: 'list', tells: ['{He} has asked you three times this month who else was at the meeting about the drains.', '{He} always waits to see what next door puts in the window.', '{He} signed the petition about the tram, once there were forty names on it.'], yes: '{n} read the list twice, with {his} finger. "That one said yes?" {he} asked. Then {he} asked if you had a pen.', no: '{n} thought that it was a very good idea, and that somebody ought to begin.' },
  tied: { right: 'leave', tells: ['{He} has a nephew who sits at the back all day, and drives a better car than you do.', '{He} is the only one who never has {his} blind down on a Friday.', '{He} asks a great many questions, and has never been short of anything.'], yes: '', no: '' },
};
