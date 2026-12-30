// The Day: where he works, what is going on, how he runs his corner, and what he wants. Each half is made where it lives.
import { fallView } from '../high/fall';
import { offers, v2, type Part, type Z } from '../kit';
import { isSmall } from '../small';
import { aimView } from './aim';
import { blockView } from './block';
import { postView } from './post';
import { first, isHonest } from '../honest/state';
import { keepsBooks } from '../books/state';
import { ownPractice } from '../practice/state';
import { ownLife } from '../lives/lives';
import { chairsAt, tableView } from './table';
import { wishView } from './wish';

export const dayView = (z: Z) => ({
  ...postView(z), ...blockView(z), want: aimView(z), wish: wishView(z.w), waiting: chairsAt(z).length, street: z.w.hoods[z.me.hood].name,
  fall: fallView(z), shop: isHonest(z.w) ? first(z.w)?.name : undefined, desk: keepsBooks(z.w), law: ownPractice(z.w), life: ownLife(z.w)?.day,
  acts: isSmall(z.w) && !isHonest(z.w) ? offers(z, 0, 'st.crew', 'st.place', 'st.walk', 'st.step', 'st.tin') : [],
  // the menu has no row for a shop until he keeps one
  buy: offers(z, 0, 'ho.first'), collector: v2(z.w).small?.collector && !v2(z.w).small!.collector!.done ? v2(z.w).small!.collector!.who : undefined,
});
export const dayPage: Part = { key: 'daypage', pages: { day: dayView, daytable: tableView } };
