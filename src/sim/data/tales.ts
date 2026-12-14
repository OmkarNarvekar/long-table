// How the work ends, in its own words, kind by kind. (Filled in below; see Tale in jobs.ts.)
import type { Tale } from './jobs';

export const TALES: Record<string, Tale> = {
  payroll: {
    win: {
      sidewalk: ['The paymaster\'s car came down {street} exactly when it was meant to, and the guards never got a hand to their holsters.'],
      office: ['The paymaster was counting when the door opened, and he finished counting for you, very carefully.'],
      box: ['Two cars closed on the paymaster\'s on {street}, and by the time the guards were out of the doors it was over.'],
      turkey: ['Nobody looks at a man with a turkey. You walked out through the front gate with the satchel under it.'],
    },
    mess: ['It went off, but a guard got a good look at somebody\'s face and a patrolman got a better look at the car.', 'The satchel came out, and so did two shots. Nobody was hit. Everybody on {street} heard.'],
    fail: ['The paymaster did not come down {street} that Friday, or any Friday you could see, and you stood in the cold for three hours.', 'The guards had been told. They were standing in the wrong places, which is to say the right ones, and it was over in a minute.'],
  },
};
