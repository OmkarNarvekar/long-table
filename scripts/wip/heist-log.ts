import { mk } from './heist-tune';
import { play } from '/home/user/long-table/src/sim/heist/robot';
const [key, seed, nm, lvl, cased] = [process.argv[5], +process.argv[6], +process.argv[7], +process.argv[8], +process.argv[9]];
const e = mk(key, seed, nm, lvl, cased); let last = 0, i = 0;
while (!e.n.over && i++ < 6000) { const st = e.n.stop; const b = e.n.log.length; if (st) console.log(`      ## ${st.k} m=${st.m} f=${st.f}`); play(e); if (e.n.log.length < b) last = Math.max(0, last - 30); for (; last < e.n.log.length; last++) { const l = e.n.log[last]; console.log(`${Math.floor(l.t / 60)}:${String(l.t % 60).padStart(2, '0')} [${Math.round(e.n.stir)}] ${l.k ?? ''} ${l.s}`); } }
console.log(e.n.men.map((m) => `${m.n}:${m.post}:${m.end}:${m.st}:h${m.hurt}`).join(' '), JSON.stringify(e.n.law), 'v', e.n.car.v, 'load', e.n.car.load, '/', e.n.car.cap, 'tail', e.n.tail);
