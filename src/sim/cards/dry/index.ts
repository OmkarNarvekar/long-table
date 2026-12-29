// The Dry Years: the headline story of 1920 to 1933, from the first still to the night that it is all legal again. The chapters are in
// early.ts and late.ts, and how such a story works is in directors/saga.ts.
import { Saga } from '../../directors/saga';
import { EARLY } from './early';
import { tells } from './kit';
import { LATE } from './late';

export const DRY_YEARS = tells(new Saga({
  key: 'dry', name: 'The Dry Years', line: 'A copper still in a wash-house, and what you make of it before it is legal to drink again.',
  // what each of them brings in, in a month, to a capo
  pays: { 'still:half': 60, 'still:lean': 90, 'sold:halves': -30, 'still:up': 25, 'boat:buy': 60, 'boat:load': 35, 'price:split': -15, 'price:sugar': 30, 'badge:pay': -10 },
  stops: ['last:sell'], rests: 12, chapters: [...EARLY, ...LATE],
}));
