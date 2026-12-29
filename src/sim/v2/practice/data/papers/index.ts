// Every kind of agreement. To add one, write its file and put it in the list.
import type { Paper } from '../../kit';
import { fighter } from './fighter';
import { house } from './house';
import { ice } from './ice';
import { lease } from './lease';
import { loan } from './loan';
import { nobody } from './nobody';
import { partners } from './partners';
import { will } from './will';
import { works } from './works';
export const PAPERS: Paper[] = [lease, will, ice, house, partners, loan, works, fighter, nobody];
export const paperOf = (key: string): Paper => PAPERS.find((p) => p.key === key)!;
