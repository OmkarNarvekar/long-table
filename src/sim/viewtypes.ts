// Shapes the simulation hands to the screens. Everything here has already been filtered through the fog.
import type { ChronicleEntry, Decision, FeelingKey, Feelings, Rank, SkillKey } from './types';

export interface PersonRef {
  id: number; name: string; first: string; last: string; nick?: string; sex: 'm' | 'f'; age: number; alive: boolean;
  house: string; houseId: number; rank: Rank; role: string; intel: number; died?: string; heritage: string;
  standing: number; portraitSeed: number; traits: string[]; kin?: string;
}

export interface MemoryView { id: number; line: string; kind: string; weight: number; w0: number; year: number; inherited: boolean; told: number; contrib: Partial<Record<FeelingKey, number>> }

export interface FeelingView { value: Feelings; base: Feelings; memories: MemoryView[]; word: Record<FeelingKey, string>; loyalty: number; hostility: 'none' | 'grudge' | 'rival' | 'nemesis'; hatred: number }

export interface Dossier {
  ref: PersonRef;
  intel: number;
  intelSource?: string;
  skills?: Record<SkillKey, number>;
  skillWords?: Record<SkillKey, string>;
  traits: { key: string; label: string; desc: string; group: string }[];
  hiddenTraits: number;
  ambition?: string;
  fear?: string;
  rep: { honour: number; menace: number; generosity: number; cunning: number };
  towardYou?: FeelingView;      // their feelings toward the player
  youToward?: FeelingView;      // the player's feelings toward them
  grudges?: { who: PersonRef; level: string; hatred: number; line?: string }[];
  bonds?: { who: PersonRef; affection: number; line?: string }[];
  nemesis?: { who: PersonRef; since: number; origin: string };
  nemesisOf?: PersonRef[];
  secrets?: { kind: string; about?: PersonRef; year: number; severity: number }[];
  family: { rel: string; who: PersonRef }[];
  why?: { year: number; month: string; act: string; target?: PersonRef; score: number; why: string[] }[];
  favours: { id: number; direction: 'owes_you' | 'you_owe' | 'other'; what: string; size: string; year: number; status: string }[];
  actions: ActionView[];
  bio: string;
  health?: number; wealth?: number; kills?: number; outfit?: string; hood: string;
  chronicle: ChronicleView[];
}

export interface ActionView { key: string; label: string; hint: string; enabled: boolean; reason?: string; group: 'kind' | 'hard' | 'scheme' | 'family' }

export interface ChronicleView extends ChronicleEntry { date: string; mine: boolean }

export interface HouseView {
  id: number; name: string; heritage: string; founded: number; motto?: string; telling: boolean; headId?: number;
  members: TreeNode[];
  feuds: { id: number; other: string; otherId: number; started: number; cause: string; deaths: number; heat: number; ended?: number; endReason?: string }[];
  grievances: { holder: PersonRef; subject: PersonRef; line: string; weight: number; year: number; inherited: boolean }[];
  owedTo: { id: number; debtor: PersonRef | null; debtorHouse: string; what: string; size: string; year: number }[];
  owes: { id: number; creditor: PersonRef | null; creditorHouse: string; what: string; size: string; year: number }[];
  wealth: number;
}

export interface TreeNode { ref: PersonRef; father?: number; mother?: number; spouse?: number; born: number; died?: number; gen: number; player: boolean }

export interface BoardView {
  nodes: { ref: PersonRef; ring: number; group: string }[];
  edges: { a: number; b: number; kind: 'nemesis' | 'rival' | 'grudge' | 'bond' | 'debt' | 'kin' | 'feud'; weight: number; label?: string }[];
  centre: number;
}

export interface CityView {
  boroughs: { name: string; hoods: { id: number; name: string; heritage: string[]; outfits: string[]; wealth: number }[] }[];
  outfits: { id: number; name: string; boss?: PersonRef; heritage: string; members: number; turf: string[]; dissolved?: boolean }[];
  feuds: { a: string; b: string; started: number; deaths: number; heat: number }[];
  houses: { id: number; name: string; members: number; head?: PersonRef; civilian: boolean; heritage: string }[];
}

export interface Summary {
  day: number; dateLong: string; speed: number; paused: boolean; seed: number;
  player?: PersonRef & { wealth: number; health: number; ap: number; apMax: number };
  houseName: string;
  pending: Decision[];
  chronCount: number;
  lastEntries: ChronicleView[];
  version: number;
  gameOver: boolean;
  fog: boolean;
  cheatsUsed: boolean;
  ironman: boolean;
}
