// Empty a building for a developer. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const evict = new Lean({
  key: 'evict', label: 'Empty a building for a developer', noun: 'the building',
  blurb: "A man from a real estate company wants the rent-controlled tenants out of a building on {street}, and he'd rather not hear how, he gets sick.",
  cat: 'muscle', from: 1950, to: 2019, victim: 'civilian', mark: 'm',
  place: { wealthMax: 3 },
  crew: [1, 2], roles: ['muscle'], lead: { nerve: 0.6, acumen: 0.4 },
  fits: { greedy: 0.05, collegeman: 0.03, merciful: -0.06 },
  pay: [1000, 4500], heat: 4, danger: 0.05, base: 0.66, respect: 2,
  beats: ['press', 'hard_case'],
  ways: [
    { key: 'buyout', label: 'Pay them to go', hint: '$400 spread around, and most of them take it and cry.', skill: 'acumen', cost: 400, odds: 0.08,
      win: [
        'A hundred and thirty dollars spread across the floors. Most of the tenants took it and packed in the night with their children and their lamps, and by the end of the month the building was empty.',
        'Cash, a handshake and a promise of an apartment in a better borough. Eleven of the fourteen families took it, and the other three were not hard to persuade.',
      ] },
    { key: 'freeze', label: 'No heat, no water, and rats in the hall', hint: 'It works. The whole block will know whose rats they are.', skill: 'nerve', menace: 3, harm: 'threat',
      win: [
        'No heat, no water, rats in the hall. By the first frost the old building was a ruin and the last tenants left in the snow, and the neighbourhood knew who did it.',
        'The boiler failed in November and was never mended, and a building full of old people and children discovered they had other relations.',
      ] },
  ],
  mess: [
    'A woman with a good memory told a reporter about the building, and the newspaper called it a scandal.',
    'An old man would not go. He sat on the stairs in his coat until two men who hated the job carried him out.',
  ],
  fail: [
    'The tenants had a lawyer, a priest and a petition, and the building stayed full.',
    { t: 'A building inspector came that week and found the heat on, the water on and not a rat anywhere. He never did work out why.', ways: ['freeze'] },
    { t: 'They took the money, every one of them, and stayed.', ways: ['buyout'] },
  ],
  turns: [
    { key: 'rooming', blurb: 'The rooming house on {street} has forty tenants and two bathrooms, and an owner who would like it to have none of the first and plenty of the second, at a higher rent.', pay: 1.1 },
    { key: 'old_man', blurb: "{victim} was born in the building on {street}, in the same bed, and won't take money to leave. His sister is in the building. So is her parrot, which swears.", pay: 0.8, odds: -0.04 },
    { key: 'shop_below', blurb: 'The man who owns the shop under the building on {street} wants the flats above it empty for a year so the shop can be sold to a chain. The chain sells hosiery, and the owner calls it progress.', pay: 1.2 },
    { key: 'unsafe', blurb: 'The city has declared the building on {street} unsafe. A man in a good camel coat is very sorry about it, and very interested in who owns the lot.', odds: 0.04, heat: 1 },
  ],
  leads: [
    { def: 'torch', chance: 0.3, note: "The landlord whose building you emptied would like it to burn before the insurance lapses. He's started saying so to people, which is stupid, and also a job." },
  ],
  more: [
    { title: 'The canaries', text: 'The building is empty up to the fourth floor. On the fifth there is an old man with forty canaries, who says he will go for nothing if somebody finds room for the birds.', opts: [
      { label: '"Nothing is a good price. Open the windows."', hint: 'He goes tonight, and the street will see how.', ok: { pay: 1.3, fx: 'outrage' }, okText: 'There were canaries on the wires over {street} until the first frost. People still talk about it, and they use your name.' },
      { label: '"Find him a room. One with a south window."', hint: 'It comes out of the money.', ok: { pay: 0.85, fx: 'mercy' }, okText: 'It took two trucks, one for him and one for the birds. He has sent a photograph.' },
    ] },
  ],
});
