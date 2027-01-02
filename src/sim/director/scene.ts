// What the Director and everybody who works for it have in common. A scene is anything that can be put in front of the player: a letter,
// a visit, a case in court. A sub-director looks after one side of the game: it has scenes, says which could be played, and stages them.

import type { Ctx } from '../world';
import type { Part, Ref } from './casting';
import type { Fact } from './facts';

/** Who and what is in a scene, by the name of the part. It is what a save keeps, with the scene's own name: ids and words, nothing else. */
export type Cast = Record<string, Ref>;

export abstract class Scene {
  constructor(readonly id: string) {}
  /** The parts, in the order they are filled. A later one can look at who has the earlier ones. */
  parts: Record<string, Part> = {};
  /** What has to be true of the player. */
  needs: readonly Fact[] = [];
  /** What the Director goes by when it weighs one scene against another. How it feels, from -1 (grief) to 1 (a joke), how loud it is, from 0 to 1,
   *  and what it is like: any words will do, as long as two scenes that a player would think alike share one. */
  get tone(): number { return 0; }
  get size(): number { return this.waits === undefined ? 0.6 : 0.4; }
  get like(): readonly string[] { return []; }
  /** The most days it can wait for a quiet morning. Without it the scene is news, and is told at once. */
  get waits(): number | undefined { return undefined; }
  /** Small talk: it's told and counted like any other, so that it doesn't come round too soon, but nobody is any more part of the story for being in it. */
  aside = false;
  /** The post: something to be read and put away, or somebody waiting downstairs. It takes no part in how the story is paced, unless it was chosen. */
  get post(): boolean { return false; }
  /** Written over another scene of the same name on purpose. */
  get replaces(): boolean { return false; }
  /** It stays open after it has been handed over, until it reports. */
  get runs(): boolean { return false; }
  /** The cast as it goes in: whatever the one who brought it left out is added here. */
  ready(_c: Ctx, cast: Cast): Cast { return cast; }
  /** It can wait as a rule, but not this time. */
  urgent(_cast: Cast): boolean { return false; }
  /** Is there anybody to tell it to? */
  reaches(c: Ctx): boolean { return !!c.w.people[c.w.player.charId]; }
  /** After a wait: are they all still there, and is it still so? */
  still(c: Ctx, cast: Cast): boolean {
    return this.needs.every((f) => f.holds(c.w)) && Object.entries(this.parts).every(([k, p]) => (cast[k] === undefined ? p.optional : p.holds(c, cast[k], cast)));
  }
  /** Whom and what it is using, so that nobody is in two scenes at once. */
  uses(cast: Cast): string[] { return Object.entries(this.parts).flatMap(([k, p]) => (cast[k] === undefined || cast[k] === -1 || !p.sole ? [] : [`${p.of}:${cast[k]}`])); }
  /** The people in it. */
  who(cast: Cast): number[] { return Object.entries(this.parts).flatMap(([k, p]) => (p.of === 'person' && typeof cast[k] === 'number' && Number(cast[k]) >= 0 ? [Number(cast[k])] : [])); }
  /** Nobody is playing: it settles itself, with no more of a cast than it was brought with. */
  abstract alone(c: Ctx, cast: Cast): void;
  /** Put it in front of the player, wherever this kind of scene is shown. False if it could not be told after all. */
  abstract open(c: Ctx, cast: Cast): boolean;
}

/** What a sub-director says about a scene before it is played, in words that are the same for all of them. */
export interface Pitch {
  scene: Scene;
  /** Whoever is in it already. */
  given?: Cast;
  /** How likely, against the others. */
  weight: number;
  /** 0 to 1: how much it matters, how big and loud it is, how well the player knows the people. */
  matters?: number; size?: number; known?: number;
  /** Something left unfinished that it takes up. */
  picksUp?: string;
}
/** Something that is on its way already, on a day of its own: a quarrel that is going to break, a debt that will be called in. The Director may
 *  hurry it along when the years are flat, or hold it back while there has been too much. Whoever has it says how, and leaves a sign of it. */
export interface Brewing { what: string; day: number; /** 0 to 1 */ size: number; move(c: Ctx, day: number): void }
/** What is said about it afterwards. */
export interface Report { ending: string; changed?: number[]; /** 0 to 1. A big one buys the player some quiet. */ size?: number; unfinished?: string }
/** Something called out to the room: a need or a piece of news, from nobody in particular. */
export interface Word { what: string; about?: Cast }

export abstract class SubDirector {
  abstract readonly name: string;
  /** Pitches it will see turned down for want of a cast before it gives up for the month. */
  readonly tries: number = 10;
  /** How loudly it asks, against the others who have something this month. */
  readonly claim: number = 1;
  /** Its scenes, and whoever answers in the player's place in its part of the game. Asked for once, when it is hired. */
  scenes(): Scene[] { return []; }
  standIns(): StandIn[] { return []; }
  /** Has it anything to offer this month? It is asked once a month, so this is the place for its dice. */
  ready(_c: Ctx): boolean { return false; }
  pitches(_c: Ctx): Pitch[] { return []; }
  /** What it has that is on its way, and could come sooner or later. */
  brewing(_c: Ctx): Brewing[] { return []; }
  /** Its way of filling a scene, if it isn't to be left to the casting office. */
  cast?(c: Ctx, p: Pitch): Cast | undefined;
  /** Its pitch was taken. */
  chosen(_c: Ctx, _p: Pitch): void {}
  /** Nobody is playing. What would have come up this month comes up all the same, and settles itself. */
  alone(_c: Ctx): void {}
  /** Somebody has called something out. An answer, if it has one. */
  hears(_c: Ctx, _word: Word): Cast | undefined { return undefined; }
}

/** Somebody who answers in the player's place: his people when he has handed the work over, or his family while he is overseas. */
export interface StandIn { takes(c: Ctx, scene: Scene, cast: Cast): boolean }

