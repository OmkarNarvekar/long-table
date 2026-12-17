// The order of a face's genes, shared by the simulation (which works them out) and the screens (which draw them).
export const GENES = ['head', 'jaw', 'cheek', 'chin', 'brow', 'eyeSize', 'eyeSet', 'lid', 'noseLen', 'noseW', 'bridge', 'mouthW', 'lips', 'ears', 'curl', 'hairTone', 'skin', 'hairline', 'grey', 'beard'] as const;
export type GeneKey = typeof GENES[number];
export const GI = Object.fromEntries(GENES.map((k, i) => [k, i])) as Record<GeneKey, number>;
