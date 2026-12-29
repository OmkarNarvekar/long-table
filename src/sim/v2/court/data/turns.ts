// The second story. When the first one has gone, the witness changes it, and the paper that spoils the new one was in your hand all along.
import { Table, Turn } from '../kit';

export const TURNS = new Table([
  new Turn('told', { after: 'place', says: 'All right. I wasn\'t there. But {x} was, and told me all about it that same night.', name: 'Surgeon\'s list', doors: ['day', 'who'],
    proves: 'St. Vincent\'s, {D}. {x}, both tonsils out this morning. Not to speak for a week.', headline: 'Tonsils Out, Case Collapses', you: '{x} couldn\'t have told anybody anything.' }),
  new Turn('eggs', { after: 'place', says: 'I wasn\'t there. But {c} told me about it, the next morning, over eggs at the Blue Plate.', name: 'Notice from the health department', doors: ['day', 'mind'],
    proves: 'The Blue Plate Diner. Shut by order from {D-2} until {D+9}. Mice.', headline: 'No Eggs, Only Mice', you: 'There weren\'t any eggs the next morning. There were mice.' }),
  new Turn('line', { after: 'time', to: 1948, says: 'I know what time it was, because the number 9 tram had just gone by.', name: 'Tram inspector\'s log', doors: ['day', 'mind'],
    proves: '{D}. Number 9 line. No cars at all from noon. There was a piano on the track.', headline: 'Piano on the Track', you: 'There weren\'t any trams.' }),
  new Turn('fight', { after: 'time', from: 1927, to: 1962, dark: true, says: 'It was when the big fight finished. I heard it on somebody\'s wireless, through a window.', name: 'Sports page', doors: ['day', 'mind'],
    proves: '{D+1}. LAST NIGHT\'S FIGHT CALLED OFF. Champion has a cold.', headline: 'Champion\'s Cold Decides It', you: 'There wasn\'t any fight.' }),
  new Turn('film', { after: 'time', from: 1958, dark: true, says: 'It was when the big film on the television finished. I could see it through somebody\'s window.', name: 'Television page', doors: ['day', 'mind'],
    proves: '{D+1}. Many readers have complained that last night\'s film was not shown. The mayor\'s speech ran on until two.', headline: 'Mayor Talks, Witness Walks', you: 'There wasn\'t a film. There was the mayor.' }),
  new Turn('dog', { after: 'time', says: 'I know what time it was because of the dog. He always wants to go out then, and we\'d just gone out.', name: 'Kennel bill', doors: ['day', 'who'],
    proves: 'One dog, brown, the property of {w}. In with us from {D-3} to {D+2}. Bit nobody.', headline: 'Dog Was in Kennel', you: 'The dog was in a kennel.' }),
  new Turn('window', { after: 'see', dark: true, says: 'There was the light from the drugstore window. I saw {c.him} go through that.', name: 'Card in a window', doors: ['day', 'time'],
    proves: 'The drugstore on {street}. Shut from {D-1} to {D+1} for a wedding. Blinds down, lights off.', headline: 'Lights Off, Blinds Down', you: 'There wasn\'t a light in that window. They were all at a wedding.' }),
  new Turn('voice', { after: 'see', says: 'I didn\'t need to see {c.him}. I heard {c.him}. I\'d know that voice anywhere.', name: 'Doctor\'s letter', doors: ['day', 'mind'],
    proves: '{w}. Both ears stopped up on {D-1}. Heard nothing that I said, and shouted at my nurse. To come back on {D+4}.', headline: 'Witness Heard Nothing', you: 'You couldn\'t have heard a brass band.' }),
  new Turn('sickbed', { after: 'why', when: (f) => f.k !== undefined, says: 'I hadn\'t been at work. I\'d been sitting with my {kin}, who\'s not well.', name: 'Postcard', doors: ['day', 'who'],
    proves: 'To {w}, from Halifax, {D-1}. “Arrived safe. The sea was very rough and I wasn\'t. Staying a month. {kf}.”', headline: '{Kin} Was in Halifax', you: 'Your {kin} was eight hundred miles away.' }),
  new Turn('church', { after: 'why', says: 'I hadn\'t been at work. I\'d been at St. Anthony\'s, helping with the candles. I go every week.', name: 'Letter from a priest', doors: ['who', 'mind'],
    proves: 'Dear {w}, we haven\'t seen you since your christening. The door is always open. St. Anthony\'s, {month} {Y}.', headline: 'Not Since the Christening', you: 'They haven\'t seen you at St. Anthony\'s since your christening.' }),
  new Turn('once', { after: 'rel', says: 'We\'ve met, then. Once, at somebody\'s wedding. I didn\'t even catch the name.', name: 'Page of an address book', doors: ['who', 'mind'],
    proves: '{w}\'s own. “{c}. Lives in {home}. NEVER lend anything. NEVER trust. Still has my umbrella.”', headline: '“Still Has My Umbrella”', you: 'You wrote the name down. You wrote “never” twice.' }),
  new Turn('fond', { after: 'rel', says: 'We\'ve met, then. I didn\'t like to say. I\'ve always been very fond of {c.him}.', name: 'Letter that was never posted', doors: ['who', 'mind'],
    proves: '“I hope they catch {cf} at something, and I hope that I\'m there to see it.” Signed, {w}, {D-5}.', headline: 'The Letter Was Never Posted', you: 'That\'s an odd way to be fond of somebody.' }),
]);
