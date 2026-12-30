// The Back Room's levers for the nights that are played by the hour: each of them, by itself, without the story that puts it on.
import type { CheatDef } from '../cheats';
import { free, me, type Z } from '../kit';
import { keeping, openVigil, VIGILS } from './kit';

const here = (z: Z) => (!free(z.w, me(z.w)) ? 'Not from where you are.' : keeping(z.w) ? 'You\'re in the middle of one.' : undefined);
export const vigilLevers = (): { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } => ({
  key: 'vigils', label: 'PLAYED BY THE HOUR', tip: 'Some stories come to a night, or a day, that you play for yourself by the hour. Each of them can be put on by itself here, with whoever would do for it.',
  cheats: Object.fromEntries([...VIGILS.values()].map((v): [string, CheatDef] => [v.key, { label: v.def.name, hint: v.def.about, can: here, run: (z) => (v.def.arranges?.(z.c), openVigil(z.c, v) ? 'It has begun.' : 'The city hasn\'t got everybody that it needs.') }])),
});
