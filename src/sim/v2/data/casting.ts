// Who turns up in the middle of a job. A scene that has a stranger in it is played by somebody who lives in the city, with a name
// and a memory. `from` is what the scene says when nobody has been cast, and `to` is what it says when {n} has. The `as` is a row of
// CASTS. The words after it were written about a man or a woman, so whoever is cast has to be one too.
export type Cast = 'police' | 'official' | 'clerk' | 'press' | 'priest' | 'union' | 'boy' | 'oldwoman' | 'woman' | 'widow' | 'oldman' | 'man' | 'worker' | 'heavy' | 'keeper' | 'buyer' | 'flame' | 'mark';
export const CASTS: Record<Cast, { sex: 'm' | 'f'; roles?: string[]; age: [number, number] }> = {
  police: { sex: 'm', roles: ['patrolman'], age: [20, 62] }, official: { sex: 'm', roles: ['official', 'clerk'], age: [24, 66] }, clerk: { sex: 'm', roles: ['clerk'], age: [22, 66] }, press: { sex: 'm', roles: ['reporter', 'editor'], age: [20, 68] },
  priest: { sex: 'm', roles: ['priest'], age: [26, 80] }, union: { sex: 'm', roles: ['unionman', 'dockworker'], age: [28, 66] }, boy: { sex: 'm', roles: ['child'], age: [8, 12] }, oldwoman: { sex: 'f', age: [46, 80] }, woman: { sex: 'f', age: [22, 75] }, widow: { sex: 'f', age: [35, 80] },
  oldman: { sex: 'm', age: [55, 78] }, man: { sex: 'm', roles: ['clerk', 'baker', 'shopkeeper', 'dockworker'], age: [22, 66] }, worker: { sex: 'm', roles: ['dockworker', 'baker'], age: [21, 62] }, heavy: { sex: 'm', roles: ['dockworker'], age: [21, 45] }, keeper: { sex: 'm', roles: ['shopkeeper', 'baker'], age: [26, 68] },
  buyer: { sex: 'm', age: [20, 90] }, flame: { sex: 'f', age: [17, 60] }, mark: { sex: 'm', age: [16, 90] },
};
export interface Part_ { as: Cast; from: RegExp; to: string }
const p = (as: Cast, from: RegExp, to: string): Part_ => ({ as, from, to });
export const CASTING: Record<string, Part_> = {
  beat_cop: p('police', /^A patrolman has/, '{n} walks the beat here. He has'),
  cop_cousin: p('police', /^The patrolman on the beat turns out/, '{n}, who walks the beat here, turns out'),
  driver_fight: p('worker', /^The driver has/, '{n} is the driver, and he has'),
  fence_low: p('buyer', /^The fence on (.+?) turns/, '{n}, who buys things on $1, turns'),
  watchman: p('oldman', /^An old man in a watchman's cap is sitting by the freight door/, '{n} is the watchman. He\'s sitting by the freight door in his cap,'),
  seen: p('woman', /^A woman at a window on (.+?) was looking/, '{n} was at her window on $1, looking'),
  hero: p('man', /^A customer in a camel-hair coat has/, '{n}, in a camel-hair coat, has'),
  owner_back: p('man', /^The owner of the car has/, '{n} owns the car, and he has'),
  press: p('press', /^A reporter from (.+?) has/, '{n}, from $1, has'),
  cheat_caught: p('man', /^A dentist who has lost four hundred dollars stands/, '{n} has lost four hundred dollars. He stands'),
  welcher: p('man', /^A man who bet four thousand dollars he did not have on the wrong fighter has/, '{n} bet four thousand dollars that he didn\'t have, on the wrong fighter. He has'),
  inspector: p('official', /^One of the city inspectors has/, '{n}, one of the city inspectors, has'),
  honest_man: p('official', /"I think you sent this by mistake\."/, '"I think you sent this by mistake." It\'s signed by {n}.'),
  bodyguard: p('heavy', /A man the size of a door is standing/, '{n}, who is the size of a door, is standing'),
  kid_bike: p('boy', /^A boy of about ten on a bicycle has/, '{n} is about ten. He has a bicycle, and he has'),
  priest_passing: p('priest', /^A priest is coming up (.+?) under an umbrella: the one who married you\./, '{n}, the priest, is coming up $1 under an umbrella.'),
  old_face: p('oldwoman', /^There is a woman here who used to live on your mother's landing\./, '{n} is here. She used to live on your mother\'s landing.'),
  widow_at_sale: p('widow', /^The house on the block is hers\./, 'The house on the block belongs to {n}.'),
  crooked_clerk: p('clerk', /^The clerk who was going to look the other way has/, '{n} was going to look the other way. Now he has'),
  rival_bidder: p('man', /^A man in a good coat, who belongs to nobody you know, is/, '{n}, in a good coat, is'),
  inspector_early: p('official', /^The man from the city is/, '{n}, from the city, is'),
  partner_skims: p('keeper', /^The man who runs the place for you has/, '{n} runs the place for you, and he has'),
  union_agent: p('union', /^The business agent of the local has/, '{n}, the business agent of the local, has'),
  loose_tongue: p('man', /^A man at the bar on (.+?) has/, '{n} is at the bar on $1. He has'),
  v2_inspector: p('official', /^A man from the city has/, '{n}, from the city, has'),
  q_late: p('oldman', /^The man who locks up at ten has/, '{n} locks up at ten, and tonight he has'),
  t_oldlove: p('flame', /^A voice says your first name\. You/, 'Somebody says your first name. It\'s {n}. You'),
  t_heart: p('mark', /^The man in front of you has/, '{n} has'),
  t_photo: p('man', /^A man with a tripod is/, '{n} has a tripod, and he is'),
  t_price: p('clerk', /^The man who was going to look the other way has/, '{n} was going to look the other way. He has'),
  t_generous: p('mark', /^He has put/, '{n} has put'),
  t_cousinout: p('mark', /^The man you have come about has/, '{n}, the man you have come about, has'),
};
/** These know him already, by what the scene says about them. */
export const FAMILIAR = new Set(['old_face', 't_oldlove']);
/** What each way of dealing with somebody leaves in his head. What isn't here leaves nothing by itself. */
export const TREATED: Record<string, 'paid' | 'kind' | 'leant' | 'rough'> = Object.fromEntries([
  ...'envelope pay coin lunch split cut share refund buy'.split(' ').map((k) => [k, 'paid']), ...'talk nod soft let doctor pills chat drink walk greet carry quiet yes'.split(' ').map((k) => [k, 'kind']),
  ...'scare lean dirt out word visit over find vote face look'.split(' ').map((k) => [k, 'leant']), ...'hit floor tie both break example'.split(' ').map((k) => [k, 'rough']),
]);
/** The morning after. */
export const AFTERWARDS: Record<'paid' | 'kind' | 'leant' | 'rough', string[]> = {
  paid: ['{n} has your money, and knows your face. That can be useful, if you\'re polite.', '{n} bought something with it, and thought of you.', '{n} didn\'t count it until you\'d gone. {He} was pleased.'],
  kind: ['{n} has told somebody that you were very civil.', '{n} liked you. People do sometimes, for no good reason.', '{n} will say hello, the next time.'],
  leant: ['{n} will know you the next time, and won\'t smile.', '{n} hasn\'t said anything about it. {He} has been thinking about it, though.', '{n} has started to go home by another street.'],
  rough: ['{n} is telling people that {he} walked into a door.', '{n} has a plaster on, and a long memory.'],
};
/** Seeing somebody about it before the night. */
export const SQUARED = {
  pay: ['{n} put it in {his} hat, and put the hat on. {He} won\'t be there that night.', '{n} asked for a little more, for the look of it, and got it. {He} has a bad back that day.'],
  ask: ['{n} said that you needn\'t have asked. {He} has an aunt to visit that night.', '{n} looked at you for a while, and said that {he} owed you that much.'],
  scare: ['{n} listened with {his} hands flat on the table. {He} will be at home that night, with the lights on.', 'You told {n} what street {he} lives on. {He} knew it already, but {he} hadn\'t heard you say it.'],
  bad: ['{n} heard you out, and thanked you for coming. {He} will be there that night, and {he}\'ll be ready.', '{n} said no. {He} said it nicely, and then {he} wrote something down.'],
};
