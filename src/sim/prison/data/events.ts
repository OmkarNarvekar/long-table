// Days on the block. Most of them are weather: a fight, a bad meal, a bus from the city. Each one leaves something
// behind, in the tension, in what the guards see, in who is here, so that a quiet week and a bad week are different.
import { newConvict } from '../../prison';
import { price } from '../../stories/kit';
import { first, his, He, theirs } from '../../text';
import { registerEvent, sectionDef, sectionName } from '../kit';
import { shakedown, tell } from '../danger';
import { carOf, hereIn, meOf } from '../state';
import { inmates } from '../../prison';
import { isAlive } from '../../world';

const secs = (m: { ps: { sec?: Record<string, unknown> } }) => Object.keys(m.ps.sec ?? {}).filter((k) => k !== 'hole');
const nameOf = (m: { ps: { key: never } }, k: string) => k;
void nameOf;

registerEvent({
  key: 'brawl', weight: (m) => 0.5 + m.ps.tension / 35,
  run: (m) => {
    const k = m.c.rng.pick(secs(m));
    const s = m.ps.sec![k];
    s.scrut = Math.min(100, s.scrut + 10); m.ps.tension = Math.min(100, m.ps.tension + 2);
    return `Two men went at each other over a card game in ${sectionName(sectionDef(k)!, m.ps.key).toLowerCase()}. It was over in half a minute and took six guards to prove it. The guards will be watching that door for a week.`;
  },
});
registerEvent({
  key: 'bad_meal', weight: (m) => (m.ps.sec?.mess?.held ? 0.4 : 1.2),
  run: (m) => { m.ps.tension = Math.min(100, m.ps.tension + 3); return 'Supper was grey and the same as yesterday, with something in it that was not meat. Nobody said anything. Somebody banged a spoon, once, and the whole hall waited to see who would join.'; },
});
registerEvent({
  key: 'visit_day', weight: () => 0.8,
  run: (m) => {
    const o = m.me.outfitId !== null ? m.w.outfits[m.me.outfitId] : undefined;
    if (o && o.cash > 400) { const n = price(m.w, 15); m.me.wealth += n; return `Visiting day. Your people put $${n} on the books for you, and a man in a good coat told you the family is well, which means nobody has said what happened.`; }
    meOf(m.me.inside!).fear = Math.max(0, meOf(m.me.inside!).fear - 1);
    return 'Visiting day. Nobody came for you, and you stayed in your cell and listened to the names being called.';
  },
});
registerEvent({
  key: 'new_batch', weight: (m) => (inmates(m.w, m.ps.key).length < 30 ? 0.9 : 0.4),
  run: (m) => { newConvict(m.c, m.ps.key); m.ps.tension = Math.min(100, m.ps.tension + 1); return 'A bus came in from the city at dawn. Eleven new men, one of them crying, two of them known to somebody. By lunch the tier knew all their names.'; },
});
registerEvent({
  key: 'bad_count', weight: (m) => 0.6 + m.ps.tension / 80,
  run: (m) => { for (const s of Object.values(m.ps.sec!)) s.scrut = Math.min(100, s.scrut + 4); return 'The count came up one short at four. Everybody stood where they were for two hours, until a man was found asleep behind the boilers. The guards were not forgiving.'; },
});
registerEvent({
  key: 'shakedown_day', weight: (m) => 0.3 + meOf(m.me.inside!).scrut / 60 + (m.ps.lock ?? 0) * 0.3,
  run: (m) => { shakedown(m.c, m.ps, m.me); return ''; },
});
registerEvent({
  key: 'overdose', weight: (m) => (m.ps.market?.pills ?? 1) < 1.2 ? 0.8 : 0.3,
  run: (m) => {
    const x = inmates(m.w, m.ps.key).filter((p) => isAlive(p) && p.id !== m.me.id && p.inside && p.inside.juice < 25 && p.sex === 'm')[0];
    if (!x) return '';
    x.health = Math.max(8, x.health - 30); m.ps.tension = Math.min(100, m.ps.tension + 2);
    if (m.ps.sec?.infirmary) m.ps.sec.infirmary.scrut = Math.min(100, m.ps.sec.infirmary.scrut + 12);
    return `${first(x)} was carried to the infirmary at midnight, grey and shaking, with a mouthful of something that was not ${theirs(x)} to have. ${He(x)} will live. The doctor asked a lot of questions and the guards asked more.`;
  },
});
registerEvent({
  key: 'rotation', weight: () => 0.5,
  run: (m) => {
    const g = m.c.rng.pick(m.ps.staff ?? []);
    if (!g) return '';
    const was = g.post; g.post = m.c.rng.pick(secs(m)); g.owner = was === g.post ? g.owner : undefined;
    return `The captain moved the guards around on Monday. ${g.name} is on a different door now, and anybody who had an understanding with him will have to have it again.`;
  },
});
registerEvent({
  key: 'rumour', weight: () => 1,
  run: (m) => {
    const top = m.cars[0]; const k = m.c.rng.pick(secs(m));
    if (!top) return '';
    m.ps.sec![k].inf[top.key] = Math.max(0, (m.ps.sec![k].inf[top.key] ?? 0) - 3);
    return `Word on the tier is that ${top.name} are about to be squeezed in ${sectionName(sectionDef(k)!, m.ps.key).toLowerCase()}. Word on the tier is usually wrong, and always worth knowing.`;
  },
});
registerEvent({
  key: 'letter_home', weight: () => 0.7,
  run: (m) => { meOf(m.me.inside!).fear = Math.max(0, meOf(m.me.inside!).fear - 2); return 'A letter from your mother, four pages, the saints in every paragraph. She wants to know if you are eating. You read it twice, and put it under the mattress with the others.'; },
});
registerEvent({
  key: 'lockdown_called', weight: (m) => (m.ps.tension > 55 && !m.ps.lockdownUntil ? 0.7 : 0),
  run: (m) => { m.ps.lockdownUntil = m.w.day + m.c.rng.int(4, 8); m.ps.tension = Math.max(0, m.ps.tension - 8); return 'The captain called a lockdown at noon. The yard was cleared, the sections shut, and the price of everything went up before the doors had closed.'; },
});
registerEvent({
  key: 'priest', weight: () => 0.5,
  run: (m) => { const my = meOf(m.me.inside!); my.scrut = Math.max(0, my.scrut - 3); return 'The priest came round the tier on Thursday, as he does, and stopped at your cell. He said nothing about anything. The guard behind him looked somewhere else.'; },
});
registerEvent({
  key: 'cold', weight: () => 0.6,
  run: (m) => { m.ps.tension = Math.min(100, m.ps.tension + 1); return 'The heat failed on the north tier and stayed failed for four days. Men wore their blankets to breakfast, and nobody was in a good mood.'; },
});
registerEvent({
  key: 'crew_trouble', weight: (m) => ((carOf(m.cars, m.me)?.men.length ?? 0) >= 2 ? 0.5 : 0),
  run: (m) => {
    const mine = carOf(m.cars, m.me); const x = mine?.men.find((p) => p.id !== m.me.id);
    if (!x) return '';
    const o = hereIn(m.w, m.ps, 'yard').find((p) => p.id !== x.id && carOf(m.cars, p) !== mine);
    if (!o) return '';
    m.ps.tension = Math.min(100, m.ps.tension + 2);
    return `${first(x)}, who runs with you, was shoved in the yard by ${first(o)}. Neither went further. Everybody who saw it is waiting to see what you do about it.`;
  },
});
void tell;
