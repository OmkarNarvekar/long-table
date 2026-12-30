// The inside of the last tram, from the player's own seat: three windows with the rain on them, the straps, and whoever has sat down opposite.
import type { CSSProperties } from 'react';
import { Cut, type Drawing } from '../Vigil';
import './tram.css';

const CARDS = [['MRS. OTT\'S COCOA', 'For the nerves'], ['HALLORAN & SONS', 'Hats made well'], ['HAVE YOU WRITTEN TO MOTHER?', ''], ['DR. PELL\'S LIVER SALTS', 'Ask at any druggist']];
/** What goes by outside. The same houses every night. */
const Outside = ({ x, n }: { x: number; n: number }) => (
  <g clipPath={`url(#tr-w${n})`}>
    <rect className="dark" x={x} y="160" width="252" height="250" />
    <g className="by" style={{ '--n': n } as CSSProperties}>{Array.from({ length: 8 }, (_, i) => { const h = 90 + ((i * 53 + n * 31) % 110), bx = x - 40 + i * 74; return <g key={i}><rect className={i % 2 ? 'h1' : 'h2'} x={bx} y={410 - h} width="70" height={h} />{[0, 1, 2, 3].map((k) => ((i * 7 + k * 5 + n) % 4 === 0 ? <rect key={k} className="lit-w" x={bx + 12 + (k % 2) * 28} y={426 - h + Math.floor(k / 2) * 34} width="14" height="18" /> : null))}</g>; })}</g>
    <circle className="lamp" cx={x} cy="238" r="9" style={{ '--n': n } as CSSProperties} />
    <g className="rain">{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${x + 8 + i * 17} ${150 + ((i * 47) % 90)}l-14 ${46 + ((i * 29) % 40)}`} />)}</g>
  </g>
);

export const tram: Drawing | undefined = ({ v, d, spot, met }) => {
  const up = d.up === true, away = v.beat?.key === 'last', far = v.refs[Number((d.friend as { id?: number } | undefined)?.id)];
  return <div className={`tr-set${away ? ' still' : ''}`}>
    <svg className="vg-set tr-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>{[0, 1, 2].map((n) => <clipPath key={n} id={`tr-w${n}`}><rect x={48 + n * 276} y="160" width="252" height="250" rx="16" /></clipPath>)}</defs>
      <rect className="wall" width="900" height="700" /><path className="roof" d="M0 0H900V58Q450 92 0 58Z" />
      {[170, 450, 730].map((x) => <g key={x}><rect className="rim" x={x - 34} y="40" width="68" height="12" /><path className="globe" d={`M${x - 26} 52h52q-4 26-26 26t-26-26Z`} /></g>)}
      <g className="cards">{CARDS.map(([a, b], i) => <g key={a} transform={`translate(${26 + i * 214} 92)`}><rect width="204" height="50" /><text x="102" y={b ? 23 : 31}>{a}</text>{b && <text className="s" x="102" y="40">{b}</text>}</g>)}</g>
      {[0, 1, 2].map((n) => <Outside key={n} x={48 + n * 276} n={n} />)}
      <g {...spot('window')}>{[0, 1, 2].map((n) => <g key={n}><rect className="frame" x={48 + n * 276} y="160" width="252" height="250" rx="16" /><path className="sash" d={`M${48 + n * 276} 226H${300 + n * 276}`} /></g>)}</g>
      <g className="sign" key={v.clock.at}><rect x="66" y="282" width="216" height="46" /><text x="174" y="313" textLength={String(d.stop ?? '').length > 13 ? 196 : undefined} lengthAdjust="spacingAndGlyphs">{String(d.stop ?? '')}</text></g>
      <rect className="rail" x="0" y="426" width="900" height="10" />{Array.from({ length: 26 }, (_, i) => <rect key={i} className="slat" x={i * 35} y="440" width="31" height="150" />)}
      <rect className="seat" x="0" y="590" width="900" height="26" /><rect className="floor" x="0" y="616" width="900" height="84" />
      {far && <g><Cut p={far} x={58} y={436} size={142} hat /><rect className="box" x="92" y="582" width="74" height="34" /><path className="string" d="M92 599h74M129 582v34M129 582q-10-16 0-20 10 4 0 20" /></g>}
      <g {...spot('cord')}><path className="cord" d="M0 150Q225 164 450 150T900 150" />{spot('cord') && <path className="pull" d="M790 155v44l-7 12h14l-7-12" />}</g>
      <g className="straps">{[110, 268, 640, 800].map((x, i) => <g key={x} style={{ '--n': i, transformOrigin: `${x}px 150px` } as CSSProperties}><path d={`M${x} 150v52`} /><path className="loop" d={`M${x - 13} 228q0-26 13-26t13 26-13 22-13-22Z`} /></g>)}</g>
    </svg>
    {!up && met}
    <svg className="vg-set tr-front" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {!up && met && v.beat?.who?.id === (d.him as { id: number }).id && <g className="lap">
        <g {...spot('coat')}><path className="hit" d="M590 610h110v90H590Z" /><path className="sag" d="M596 648q34 30 74 14M604 664q30 24 70 14M612 682q26 16 62 10" /></g>
        <g {...spot('envelope')}><path className="env" d="M356 604l178-13 9 88-180 15Z" /><path className="flap" d="M356 604l96 44 82-57" /><path className="ink" d="M392 664l86-8M394 676l58-5" /></g>
        <g {...spot('hands')}><path className="hand" d="M330 640q24-20 42-6l10 10q6 8-4 10l-30 6-12 26h-22ZM566 630q-24-18-42-4l-10 12q-4 8 6 9l28 3 16 28h22Z" /></g>
      </g>}
      {up && <g className="news">
        <g {...spot('shoes')}><path className="shoe" d="M322 668q-8-40 24-46 30-4 34 26l4 34h-60ZM472 648q4-30 34-26 32 6 24 46l-2 14h-60Z" /><path className="lace" d="M336 640h30M338 650h30M486 640h30M484 650h30" /></g>
        <path className="page" d="M450 92 40 60V600l410 22Z" /><path className="page b" d="M450 92 860 60V600L450 622Z" /><path className="fold" d="M450 92V622" />
        <text className="mast" x="245" y="136" transform="rotate(2 245 136)">THE EVENING CLARION</text><text className="head" x="655" y="140" transform="rotate(-2 655 140)">RACING RESULTS</text>
        {[0, 1].map((side) => <g key={side} transform={`translate(${side ? 480 : 72} ${side ? 160 : 156}) skewY(${side ? -3 : 3})`}>{Array.from({ length: 3 }, (_, c) => Array.from({ length: 25 }, (_, r) => ((side === 0 && c === 0 && r < 11) ? null : <path key={`${c}-${r}`} className="col" d={`M${c * 122} ${r * 16}h${r % 7 === 6 ? 60 : 108}`} />)))}{side === 0 && <rect className="cut" width="108" height="160" />}</g>)}
        <path className="thumb" d="M22 380q34-20 58 2 10 16-10 20l-44 14ZM878 380q-34-20-58 2-10 16 10 20l44 14Z" />
      </g>}
    </svg>
  </div>;
};
