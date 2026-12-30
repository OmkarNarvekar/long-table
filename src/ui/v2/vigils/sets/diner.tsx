// The corner booth, from the player's side of the table: the window with the car park and the highway in it, four very old people with their
// backs to the wall, and whatever course it is. The light goes from white to orange to blue, and the sign outside comes on with the pie.
import type { CSSProperties } from 'react';
import type { Mood } from '../../../../sim/face';
import { Cut, type Drawing } from '../Vigil';
import './diner.css';

/** Where each of them sits in the booth, from left to right: the quiet one on one end, by the player, and the one with the telephone on the other. */
const PLACES: Record<string, { x: number; y: number }> = { quiet: { x: 34, y: 250 }, eldest: { x: 246, y: 214 }, hard: { x: 452, y: 222 }, seller: { x: 662, y: 250 } };
const NAMES = ['eldest', 'seller', 'hard', 'quiet'];
const PLATES = [[128, 560], [336, 536], [548, 536], [760, 560], [446, 640]];
/** What's on a plate by now. */
const Course = ({ at }: { at: number }) => (at < 2 ? <path className="menu" d="M-34 -20h68l6 36h-80Z" /> : at === 2 || at === 6 ? <g><path className="cup" d="M-20 -26h40l-5 30h-30Z" /><path className="ear" d="M19 -20q16 2 12 13t-15 7" /><ellipse className="brew" cx="0" cy="-26" rx="20" ry="6" /></g> : <g>
  <ellipse className="plate" cx="0" cy="0" rx="62" ry="19" /><ellipse className="well" cx="0" cy="-1" rx="43" ry="12" />
  {at === 3 && <ellipse className="soup" cx="0" cy="-2" rx="40" ry="11" />}
  {(at === 4 || at === 5) && <g><path className="loaf" d="M-32 -4q2-16 18-16h10q10 0 10 14v5h-38Z" /><ellipse className="mash" cx="19" cy="-6" rx="16" ry="9" /><path className="gravy" d="M-28 -6q14 8 34 1" /><g className="peas">{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={2 + i * 7} cy={5 + (i % 2) * 3} r="3" />)}</g></g>}
  {at === 7 && <g><path className="pie" d="M-28 4 24 -16l8 18Z" /><path className="crust" d="M-28 4 24 -16" /></g>}
  {at >= 8 && <path className="done" d="M-7 -13v25M3 -13v25" />}
</g>);

export const diner: Drawing | undefined = ({ v, d, spot, met, people }) => {
  const at = Number(d.at ?? 0), ids = String(d.chairs ?? '').split(',').map(Number), ups = String(d.ups ?? '').split(',').map(Number), under = d.under === true, out = Number(d.outside ?? 0), who = v.beat?.who?.id, away = !!who && !ids.includes(who);
  // the one who was never written in is only a photograph, and it lies flat by the book
  const photo = away && (v.beat?.key === 'missing' || v.beat?.key === 'written') ? who : 0;
  const light = at < 4 ? 'day' : at < 7 ? 'gold' : 'dusk';
  return <div className={`dn-set ${light}${under ? ' under' : ''}`}>
    <svg className="vg-set dn-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect className="wall" width="900" height="700" />
      <rect className="sky" x="40" y="44" width="820" height="260" /><rect className="low" x="40" y="180" width="820" height="124" />
      <circle className="sun" cx="690" cy={at < 4 ? 92 : at < 7 ? 176 : 330} r="26" />
      <path className="hill" d="M40 212q120-34 260-12t250-14 310 18v100H40Z" /><rect className="road" x="40" y="214" width="820" height="26" /><path className="dash" d="M40 227H860" />
      <g className="truck"><rect className="box" x="0" y="190" width="92" height="36" /><path className="cab" d="M92 200h22l10 14v12H92Z" /><circle cx="22" cy="228" r="7" /><circle cx="72" cy="228" r="7" /><circle cx="106" cy="228" r="7" /></g>
      <rect className="lot" x="40" y="240" width="820" height="64" /><path className="bays" d="M120 304l16-50M230 304l10-50M340 304l4-50M560 304l-6-50M670 304l-12-50M780 304l-18-50" />
      <g {...spot('car')} className={`grey${spot('car') ? ' vg-spot' : ''}`}><path className="body" d="M362 288v-14l24-5 18-18h72l22 18 32 4v15Z" /><path className="glass" d="M392 268l14-13h30v13ZM442 255h30l16 13h-46Z" /><circle className="wheel" cx="392" cy="289" r="9" /><circle className="wheel" cx="500" cy="289" r="9" />{at >= 8 && <rect className="lampon" x="526" y="274" width="7" height="7" />}</g>
      {out > 0 && v.refs[out] && <Cut p={v.refs[out]} x={596} y={150} size={152} hat />}
      <g className={`sign${at >= 7 ? ' lit' : ''}`}><path className="pole" d="M136 304V120" /><rect className="board" x="66" y="70" width="142" height="58" /><path className="arrow" d="M208 84l34 15-34 15Z" /><text x="137" y="111">DINER</text></g>
      <g {...spot('window')}><path className="frame" d="M40 44H860V304H40Z" /><path className="mull" d="M314 44V304M586 44V304" /></g>
      <path className="blind" d="M40 44H860V60H40ZM40 66H860V70H40ZM40 76H860V80H40Z" />
      <path className="booth" d="M0 392q0-74 74-74h752q74 0 74 74v308H0Z" />{Array.from({ length: 11 }, (_, i) => <path key={i} className="seam" d={`M${75 + i * 75} 322V540`} />)}<path className="pipe" d="M0 392q0-74 74-74h752q74 0 74 74" />
      <g className="stand"><path d="M868 330V150M850 168q18 12 36 0" /><path className="frame-w" d="M822 540v-96q0-14 14-14h34M838 540v-96M822 494h48M870 540v-110" /></g>
    </svg>
    <svg className="vg-set dn-people" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {!under && NAMES.map((k, i) => { const q = people.find((x) => x.p?.id === ids[i]), p = PLACES[k], on = who === ids[i]; return q && !q.gone && out !== ids[i] ? <g key={k} {...spot(k)} className={`one${on ? ' on' : ''}${spot(k) ? ' vg-spot' : ''}`} style={{ '--n': i } as CSSProperties}>
        <Cut p={q.p} x={p.x - (on ? 16 : 0)} y={p.y - (on ? 34 : 0)} size={on ? 330 : 290} mood={on ? v.beat?.who?.mood as Mood | undefined : q.mood} />
        {ups.includes(ids[i]) && <g className="up" transform={`translate(${p.x + 196} ${p.y + 40})`}><path className="sleeve" d="M-14 250 -10 88h28l4 162Z" /><path className="palm" d="M-12 92q-8-34-4-52 3-8 8-2l3 26 1-44q3-9 9 0l1 40 4-44q5-8 9 1l-1 46 6-30q6-6 8 3l-5 44q-3 18-14 20h-18q-6 0-7-8Z" /></g>}
      </g> : null; })}
    </svg>
    {away && !photo && met}
    <svg className="vg-set dn-front" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="top" d="M0 560q450-92 900 0v140H0Z" /><path className="edge" d="M0 560q450-92 900 0" />
      {PLATES.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(${i === 4 ? 1.24 : 1})`}><Course at={at} /></g>)}
      <g {...spot('book')} className={`book ${String(d.book)}${spot('book') ? ' vg-spot' : ''}`}>{d.book === 'open' ? <g><path className="cover" d="M352 604l92-12 96 12 8 42-104 10-100-10Z" /><path className="page" d="M358 602q46-16 86-4v50q-44-8-94-4ZM536 602q-46-16-92-4v50q46-8 98-4Z" /><path className="ink" d="M370 612q30-8 62-4M368 622q32-6 64-3M366 632q32-5 66-3M456 608q32-6 66 2M456 618q32-5 68 2M456 629q32-4 70 2" /></g> : d.book === 'shut' ? <g><path className="cover" d="M372 604h148l10 40H362Z" /><path className="band" d="M440 604l4 40" /></g> : null}</g>
      {!!photo && v.refs[photo] && <g transform="rotate(-6 310 628)"><rect className="photo" x="274" y="584" width="72" height="88" /><Cut p={v.refs[photo]} x={278} y={590} size={64} /></g>}
      <g className="things">
        <path className="sugar" d="M234 584v-38q0-8 9-8h14q9 0 9 8v38Z" /><path className="spout" d="M240 538l5-14h10l5 14Z" />
        <rect className="napkins" x="610" y="540" width="52" height="46" /><path className="shine" d="M618 548v30" />
        <g className="salt"><path d="M600 604v-24h16v24Z" /><path className="cap" d="M600 580h16l-3-8h-10Z" /></g>
        <g className="specs"><circle cx="196" cy="620" r="13" /><circle cx="228" cy="618" r="13" /><path d="M209 619h6M183 616l-14-10M241 614l12-11" /></g>
        {d.box === true && <g {...spot('pills')} className={`pills${spot('pills') ? ' vg-spot' : ''}`}><path className="tray" d="M664 608h150l6 26H660Z" />{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((c, i) => <g key={i}><rect className={i > 0 && i < 4 ? 'full' : 'lid'} x={668 + i * 21} y="611" width="18" height="18" /><text x={677 + i * 21} y="625">{c}</text></g>)}</g>}
      </g>
      {people.length > 0 && <g className="cards">{NAMES.map((k, i) => { const q = people.find((x) => x.p?.id === ids[i]); return q?.p ? <g key={k} transform={`translate(${PLACES[k].x + 104} ${k === 'quiet' || k === 'seller' ? 506 : 484})`}><rect x="-88" y="-16" width="176" height={q.note ? 38 : 24} /><text y="1">{q.p.first}</text>{q.note && <text className="s" y="16" textLength={String(q.note).length > 30 ? 168 : undefined} lengthAdjust="spacingAndGlyphs">{q.note}</text>}</g> : null; })}</g>}
    </svg>
  </div>;
};
