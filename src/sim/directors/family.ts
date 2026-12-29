// The family's sub-director. It has the letters of the house: the children, the marriage, the matches, the old people and the dead. Some
// are brought to it when something has happened (a child is born, somebody is found out), and the rest it offers when there is room.
import { CHILDREN_CARDS } from '../cards/family/children';
import { CHRISTENING_CARDS } from '../cards/family/christening';
import { HOUSE_CARDS } from '../cards/family/house';
import { MARRIAGE_CARDS } from '../cards/family/marriage';
import { MATCH_CARDS } from '../cards/family/matches';
import { Subject } from './subject';

export const FAMILY = new Subject('the family', [...CHILDREN_CARDS, ...MARRIAGE_CARDS, ...MATCH_CARDS, ...HOUSE_CARDS, ...CHRISTENING_CARDS]);
