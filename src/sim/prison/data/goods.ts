// What moves inside. Prices are 1920 dollars a measure and scale with the year the way every price in the game does.
import { registerGood } from '../kit';

registerGood({ key: 'smokes', name: 'cigarettes', base: 4, heat: 0.2 });
registerGood({ key: 'hooch', name: 'hooch', base: 8, heat: 0.8 });
registerGood({ key: 'pills', name: 'pills', base: 12, heat: 0.9, since: 1940 });
registerGood({ key: 'dope', name: 'dope', base: 25, heat: 1.6, since: 1955 });
registerGood({ key: 'blades', name: 'blades', base: 10, heat: 1.4 });
registerGood({ key: 'messages', name: 'messages out', base: 6, heat: 0.5 });
registerGood({ key: 'phones', name: 'phones', base: 60, heat: 2, since: 1992, has: (k) => k !== 'halloran' });
