// The hearing room, from the witness's chair: the bench, the cards, nine microphones like a row of black flowers, and the machine with the red
// lamp. Now and then it's the other side of it: a round-cornered screen over a bar, with him on it in grey, and the backs of people's heads.
// The Senator's pencils are on the bench as they are: how many are whole, and whether the next one has been put down (vigils/data/cameras.ts).
import type { ReactNode } from 'react';
import { Cut, type Drawing, type V } from '../Vigil';
import './cameras.css';

type D = { view: string; lamp: boolean; left_: number; down: boolean; folded: boolean; cloth: 'on' | 'off' | 'rind'; counted: number; chart: string[]; seats: Record<string, { id: number }> };
const Pic = ({ front, children }: { front?: boolean; children: ReactNode }) => <svg className={`vg-set ${front ? 'cm-front' : 'cm-back'}`} viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{children}</svg>;
/** A head from behind, with a hat or without. */
const Back = ({ x, y, s = 1, hat, blue }: { x: number; y: number; s?: number; hat?: boolean; blue?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path className="head" d="M-62 150 Q-60 78 -24 66 L-24 40 Q-34 20 -30 -6 Q-24 -36 0 -36 Q24 -36 30 -6 Q34 20 24 40 L24 66 Q60 78 62 150 Z" />{hat && <path className={blue ? 'hat blue' : 'hat'} d="M-52 -8 Q-50 -18 -32 -20 Q-32 -58 0 -58 Q32 -58 32 -20 Q50 -18 52 -8 Z" />}</g>;
/** A lamp on a stand, and the shape of its light. */
const Lamp = ({ x, flip, on }: { x: number; flip?: boolean; on: boolean }) => <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>{on && <path className="beam" d="M34 92 L420 700 L-20 700 L18 128 Z" />}<path className="pole" d="M0 140 L0 700" /><path className="can" d="M-30 78 L22 58 L42 118 L-10 138 Z" /><path className={on ? 'glass on' : 'glass'} d="M22 58 L42 118 L52 112 L34 54 Z" /></g>;
/** The machine: seen from beside it, very black, with one red lamp. */
const Machine = ({ x, y, on }: { x: number; y: number; on: boolean }) => <g className="machine" transform={`translate(${x} ${y})`}><path d="M0 0 L150 0 L150 104 L0 104 Z" /><path d="M-54 22 L0 14 L0 90 L-54 82 Z" /><path d="M20 -62 A34 34 0 1 1 88 -62 A34 34 0 1 1 20 -62 M74 -56 A32 32 0 1 1 138 -56 A32 32 0 1 1 74 -56" /><path d="M60 104 L30 330 M90 104 L120 330 M75 104 L75 330" className="legs" /><circle className={on ? 'red on' : 'red'} cx="126" cy="20" r="11" /></g>;
/** Black flowers. */
const Mics = () => <g className="mics">{[-196, -150, -98, -50, 0, 50, 98, 150, 196].map((dx, i) => { const y = 556 + Math.abs(dx) * .16 - (i % 2) * 20; return <g key={i}><path className="stem" d={`M${450 + dx * .42} 706 Q${450 + dx * .7} 640 ${450 + dx} ${y + 20}`} /><ellipse cx={450 + dx} cy={y} rx="15" ry="22" /><path className="mesh" d={`M${437 + dx} ${y - 6} h26 M${436 + dx} ${y + 2} h28`} /></g>; })}</g>;
/** Five of them, whole or in two pieces. The next one is lying down when he needn't write the answer. */
const Pencils = ({ d, x, y }: { d: D; x: number; y: number }) => <g className="pencils" transform={`translate(${x} ${y})`}>{[0, 1, 2, 3, 4].map((i) => (i < d.left_ ? <g key={i} transform={i === d.left_ - 1 && !d.down ? 'translate(196 -34) rotate(-62)' : `translate(${i * 9} ${i * 13})`}><path className="wood" d="M0 0 L112 0 L112 8 L0 8 Z" /><path className="tip" d="M112 0 L128 4 L112 8 Z" /></g> : <g key={i} transform={`translate(${i * 9} ${i * 13})`}><path className="wood bit" d="M0 0 L46 0 L52 5 L44 8 L0 8 Z" /><path className="wood bit" d="M66 9 L74 4 L114 16 L112 24 Z" /></g>))}</g>;
const Set = ({ v, me, x, y, w, on }: { v: V; me: boolean; x: number; y: number; w: number; on: boolean }) => { const h = w * .78; return <g className="set" transform={`translate(${x} ${y})`}><rect className="case" x="-26" y="-24" width={w + 86} height={h + 50} rx="14" /><rect className={on ? 'screen on' : 'screen'} width={w} height={h} rx={w * .16} />{on && me && <g className="grey"><Cut p={v.refs[v.self.id]} x={w * .16} y={h * .1} size={h * .92} mood="calm" /></g>}{on && <path className="lines" d={Array.from({ length: Math.floor(h / 9) }, (_, i) => `M6 ${i * 9 + 7} H${w - 6}`).join(' ')} />}<circle className="knob" cx={w + 30} cy={h * .3} r="11" /><circle className="knob" cx={w + 30} cy={h * .52} r="11" /></g>; };
const Card = ({ x, y, t, w = 128 }: { x: number; y: number; t: string; w?: number }) => <g className="card" transform={`translate(${x} ${y})`}><rect x={-w / 2} width={w} height="32" /><text y="23">{t.toUpperCase()}</text></g>;
/** What's on the table in front of the bench: a cheese under a cloth, a cheese, or a rind. */
const Exhibit = ({ d, x, y }: { d: D; x: number; y: number }) => <g className="exhibit" transform={`translate(${x} ${y})`}>{d.cloth === 'on' ? <path className="cloth" d="M-74 62 L-58 6 Q-52 -22 0 -24 Q52 -22 58 6 L74 62 L48 54 L30 66 L6 56 L-20 66 L-46 54 Z" /> : d.cloth === 'off' ? <><path className="cheese" d="M-62 0 L-62 40 Q0 70 62 40 L62 0 Z" /><ellipse className="top" cx="0" cy="0" rx="62" ry="22" /></> : <><path className="cheese" d="M-62 26 Q-40 52 10 50 L8 42 Q-30 42 -52 20 Z" /><path className="knife" d="M30 44 L84 36 M84 36 L112 32" /></>}</g>;

export const cameras: Drawing | undefined = ({ v, d: given, spot, met }) => {
  const d = given as unknown as D, ref = (k: string) => v.refs[d.seats[k]?.id], last = (k: string) => ref(k)?.last ?? '', bar = d.view === 'bar', kitchen = d.view === 'kitchen', gallery = d.view === 'gallery', stairs = d.view === 'stairs', chart = d.view === 'chart', chair = d.view === 'chair';
  return (
    <div className={`cm-set cm-${d.view}`}>
      <Pic>
        {bar ? <>
          <rect className="dark" width="900" height="700" /><path className="shelf" d="M0 356 H900 M0 250 H196 M704 250 H900" />{Array.from({ length: 22 }, (_, i) => { const x = i < 11 ? 16 + i * 17 : 712 + (i - 11) * 17, h = 46 + (i * 29) % 34; return <path key={i} className={`bottle b${i % 4}`} d={`M${x} 248 V${248 - h} l4 -8 V${226 - h} h5 V${240 - h} l4 8 V248 Z`} />; })}
          <Set v={v} me x={266} y={56} w={330} on />
          {d.counted > 0 && <g className="slate"><rect x="724" y="276" width="126" height="70" /><text x="787" y="326">{d.counted}</text></g>}
        </> : kitchen ? <>
          <rect className="dark" width="900" height="700" /><path className="pane" d="M70 90 H230 V280 H70 Z M150 90 V280 M70 184 H230" /><path className="shelf" d="M0 470 H900" /><path className="glow" d="M900 250 L330 700 L900 700 Z" /><g className="stove"><rect x="60" y="400" width="190" height="260" /><path d="M96 400 Q100 356 140 356 Q182 356 186 400 Z" /></g>
          <Set v={v} me x={690} y={250} w={190} on={d.view === 'kitchen'} />
        </> : stairs ? <>
          <rect className="stonewall" width="900" height="700" /><path className="pane day" d="M610 40 H790 V300 H610 Z M700 40 V300 M610 126 H790 M610 212 H790" />{Array.from({ length: 9 }, (_, i) => <path key={i} className={`step s${i % 2}`} d={`M${i * 40} ${230 + i * 56} H900 V${286 + i * 56} H${i * 40} Z`} />)}<path className="rail" d="M30 160 L520 700 M30 160 V240 M190 336 V470 M350 512 V700" />
        </> : chart ? <>
          <rect className="wall" width="900" height="700" /><Lamp x={60} on={d.lamp} /><Lamp x={840} flip on={d.lamp} />
          <g className="easel"><path className="legs" d="M190 40 L96 700 M710 40 L804 700 M450 20 V80" /><rect className="sheet" x="150" y="56" width="600" height="448" /><text className="head" x="450" y="100">NEW HARROW</text>
            {(() => { const at = (i: number) => ({ x: 250 + (i % 3) * 200, y: 130 + Math.floor(i / 3) * 122 }), n = Math.min(9, d.chart.length); return <>{Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (__, j) => { const a = at(i), b = at(i + j + 1); return <path key={`${i}${j}`} className="line" d={`M${a.x} ${a.y + 32} L${b.x} ${b.y + 32}`} />; }))}{d.chart.slice(0, 9).map((t, i) => { const a = at(i); return <g key={t} className="box" transform={`translate(${a.x} ${a.y})`}><rect x="-88" width="176" height="64" /><text y="41" style={{ fontSize: t.length > 11 ? 18 : 23 }}>{t.toUpperCase()}</text></g>; })}</>; })()}
          </g>
        </> : chair || gallery || d.view === 'dark' ? <>
          <rect className="dark" width="900" height="700" />{!gallery && <Lamp x={70} on={d.lamp && chair} />}{[0, 1, 2].map((r) => <g key={r} className={`row r${r}`}>{Array.from({ length: 8 }, (_, i) => <Back key={i} x={i * 128 + (r % 2) * 60 - 10} y={250 + r * 84} s={.66 + r * .16} hat={(i * 7 + r * 3) % 5 !== 0} />)}</g>)}{gallery && <path className="spot" d="M450 0 L190 700 H710 Z" />}
        </> : <>
          <rect className="wall" width="900" height="700" /><path className="panel" d="M0 60 H900 M150 60 V360 M300 60 V360 M600 60 V360 M750 60 V360" /><g className="flag"><path className="pole" d="M218 40 V372" /><path d="M222 56 Q262 74 284 62 L280 236 Q256 226 222 250 Z" /><path className="bar" d="M222 92 Q256 108 283 98 M222 134 Q256 148 282 138 M222 178 Q256 190 281 180" /></g>
          <Lamp x={46} on={d.lamp} /><Lamp x={862} flip on={d.lamp} />
          <g className="others"><Back x={128} y={262} s={.8} /><Back x={660} y={262} s={.8} /></g><Cut p={ref('dairy')} x={726} y={214} size={178} mood="calm" />
        </>}
      </Pic>
      {/* he sits up behind the bench, so he's lifted until his chin clears it */}
      {!chart && !bar && (d.view === 'bench' ? <div className="cm-met">{met}</div> : met)}
      <Pic front>
        {bar ? <><path className="counter" d="M0 470 H900 V700 H0 Z" />{[70, 226, 640, 800].map((x, i) => <Back key={x} x={x} y={440 + (i % 2) * 24} s={1.1} hat={i !== 2} />)}<g className="end"><Cut p={ref('pal')} x={352} y={392} size={250} mood={v.beat?.who?.mood ?? 'uneasy'} /></g><path className="glassy" d="M604 600 L612 662 H646 L654 600 Z" /></>
          : kitchen ? <><path className="table" d="M0 610 H900 V700 H0 Z" /><path className="cup" d="M190 566 H252 L244 612 H198 Z M252 576 q22 2 4 24" /><path className="cup" d="M640 566 H702 L694 612 H648 Z M702 576 q22 2 4 24" /></>
          : gallery ? <>{[40, 240, 660, 860].map((x, i) => <Back key={x} x={x} y={560 - (i % 2) * 14} s={1.25} hat />)}</>
          : stairs ? <path className="step s0" d="M0 640 H900 V700 H0 Z" />
          : d.view === 'room' ? <><path className="table" d="M0 560 H900 V700 H0 Z" /><g {...spot('cloth')}><Exhibit d={d} x={232} y={510} /></g><g {...spot('easel')} className="covered"><path d="M640 120 L820 110 L846 560 L620 566 Z" /><path className="fold" d="M668 130 L660 556 M742 124 L744 560" /></g></>
          : chart ? <Mics />
          : chair ? <><path className="table" d="M0 590 H900 V700 H0 Z" /><Machine x={-30} y={398} on={d.lamp} /><Mics /></>
          : d.view === 'dark' ? null
          : <>
            <path className="bench" d="M0 470 H900 V700 H0 Z" /><path className="edge" d="M0 470 H900 V488 H0 Z" />
            <Card x={450} y={500} t={last('senator')} w={176} /><Card x={802} y={436} t={last('dairy')} w={146} />
            {d.folded && <path className="folded" d="M536 398 L566 390 L572 420 L542 428 Z" />}
            <Pencils d={d} x={246} y={506} /><Exhibit d={d} x={738} y={546} /><Mics /><Machine x={-34} y={470} on={d.lamp} />
          </>}
      </Pic>
    </div>
  );
};
