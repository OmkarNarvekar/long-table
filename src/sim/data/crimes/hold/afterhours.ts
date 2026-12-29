// Open an after-hours spot. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const afterhours = new Hold({
  key: 'afterhours', label: 'Open an after-hours spot', noun: 'the after-hours spot',
  blurb: 'The bars on {street} close at four. Nobody in them wants to go home, and nobody is looking forward to who is waiting there.',
  cat: 'hustle', from: 1934, to: 2019, pace: 'week', oneGo: true, months: 1,
  place: { night: true },
  crew: [1, 2], roles: ['talker', 'muscle'], lead: { acumen: 0.5, presence: 0.5 },
  fits: { drinker: 0.06, handsome: 0.06, spendthrift: 0.04, philanderer: 0.04 },
  pay: [900, 3800], heat: 4, danger: 0.1, base: 0.7, respect: 2,
  beats: ['beat_cop', 'brawl'],
  ways: [
    { key: 'cellar', label: 'A cellar with a peephole', hint: 'Bottles at a dollar a shot and a big man on the door who knows every face.', skill: 'acumen',
      win: [
        'A peephole in the door and a man behind it who knew every face on {street}. Bottles went at a dollar a shot and the cellar stayed full till the milk came.',
        'Down the steps, through the door with the eye in it, into a room of smoke and decent gin. A dozen people had somewhere better to be and no wish to go there.',
      ] },
    { key: 'loft', label: 'A loft with a band and a coat check', hint: 'The theatre crowd, the swells, and money that does not count its change.', skill: 'presence', pay: 1.4, heat: 2,
      win: [
        "A band, a coat check and a bar in a loft over a printer's. The swells came in their furs and went out at dawn, and the cloakroom shelf piled up with money like hats.",
        'The theatre crowd arrived at one, laughing, and stayed till the stairs were full of sunlight. The cashbox came out fuller than the glasses.',
      ] },
  ],
  mess: [
    { t: 'A man who never got the password kept knocking until somebody opened, and the neighbours counted every knock.', ways: ['cellar'] },
    'Somebody sang in the street at four in the morning. A policeman never forgets a song.',
    { t: 'The printer downstairs came in early and found a trombone on his machine.', ways: ['loft'] },
  ],
  fail: [
    { t: 'The agents came down the steps at eleven with an axe and a cheerful interest in the bottles.', ways: ['cellar'] },
    { t: 'A dead night. The theatres were dark for a holiday, the swells were all in the country, and the only customers were the band.', ways: ['loft'] },
    { t: "The floor had been passed for paper and not for dancing. At two o'clock the printer could see somebody's shoe.", ways: ['loft'] },
    "The first customer was the landlord, and he'd only come to find out what the noise was.",
  ],
  turns: [
    { key: 'band', blurb: 'The band from the Rialto finishes at two and has nowhere to go but the back room on {street}. The room fills with people who want to hear the trumpet, and the trumpet wants a drink.', pay: 1.15 },
    { key: 'waiters', blurb: 'The waiters from the big hotels come off at three and drink until six. They have the best tips in the city and the worst manners, and they hate everybody they served.', from: 1934, to: 1975, pay: 1.05 },
    { key: 'fights', blurb: 'The fights let out at eleven. Every man in the crowd wants somewhere to explain what he saw, and why the referee is a bum.', from: 1934, to: 1975, odds: 0.03 },
    { key: 'newsroom', blurb: 'The night staff of the morning papers finish at four. There is a room on {street} where they go to forget what they wrote, and they drink rye out of coffee cups.', pay: 0.9, heat: -1 },
    { key: 'disco', label: 'Run an after-hours disco', blurb: "The clubs close at four. The people spilling out onto {street} aren't ready to be sensible, haven't run out of money, and one of them has lost a shoe.", from: 1974, to: 1995, pay: 1.3, heat: 2 },
    { key: 'bartenders', blurb: "The bartenders from the big hotels come off at four with the best tips in the city and nowhere to spend them. So they spend them in a room on {street}, on each other's drinks.", pay: 1.1 },
    { key: 'newmoney', label: 'Open an after-hours spot for the new money', blurb: 'The young men who made a fortune before thirty want a room where the champagne is warm and nobody looks at the door. There is a place on {street} with no sign and a very polite man.', from: 1996, pay: 1.35, heat: 2 },
  ],
  leads: [
    { def: 'show', chance: 0.3, note: 'The singer at the after-hours place found a note under her door. Her manager wants a big man at the end of the bar when she goes on, preferably one who looks like he reads.' },
  ],
  more: [
    { title: 'He wants a piano', text: 'At six the last of them should be going home. There is a man in a dinner jacket who wants to buy the whole room a drink, and then another, and then he wants the piano brought down from the flat upstairs.', ways: [0], opts: [
      { label: '"Get him his piano."', hint: 'He has a roll like a cabbage. It is six in the morning.', skill: 'presence', base: 0.57, ok: { pay: 1.6, heat: 2 }, bad: { pay: 0.9, heat: 8 }, okText: 'It took five men. He played one song, badly, and paid for a hundred and forty drinks.', badText: "The flat upstairs belonged to a sergeant's mother, and so did the piano." },
      { label: '"It\'s Sunday, pal. Go and see your mother."', hint: 'The till as it is, and the door shut.', ok: {}, okText: 'He cried, and tipped the cook, and walked off down the middle of {street}.' },
    ] },
  ],
});
