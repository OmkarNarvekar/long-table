// The drawing for the vigil `eight` (sim/v2/vigils/data/eight.ts): the defence table from the player's chair. Seven real faces in a row, each
// with their own thing in front of them, the window with the month in it, the calendar, the flag, the clock that has stopped, the jury with
// number six's knitting (a red row for a day that went well), and the artist's pad when somebody's in the box. In the washroom there are four
// basins, and the taps only run for the one who has something taped to his chest.
import type { PersonRef } from '../../../../sim/viewtypes';
import { Cut, type Drawing } from '../Vigil';
import './eight.css';

interface One { id: number; habit: string; gone: boolean; kind: boolean }
interface D { month: number; row: One[]; wool: string; wash: boolean; water: boolean; phones: boolean; safe: string; cake: string; evening: boolean; lunch: boolean; three: boolean; witness?: { id: number }; me: { id: number }; other?: { id: number } }
const MONTH = ['SEPT', 'OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUNE'], STEP = 106, LEFT = 79, SEAT = (i: number) => LEFT + i * STEP;

/** What each of them keeps on the table. There's more of it as the months go by. */
function Own({ habit, x, m }: { habit: string; x: number; m: number }) {
  const y = 508, n = Math.min(7, 1 + m);
  switch (habit) {
    case 'birds': return <g className="ei-paper">{Array.from({ length: n }, (_, i) => <path key={i} d={`M${x + 8 + (i % 4) * 21} ${y + 10 - Math.floor(i / 4) * 17}l9 -11l3 7l9 -3l-7 9z`} />)}</g>;
    case 'pills': return <g>{Array.from({ length: 3 + n }, (_, i) => <ellipse key={i} className={i % 3 ? 'ei-paper' : 'ei-redfill'} cx={x + 8 + i * 8} cy={y + 8} rx={2 + i * 0.35} ry={2 + i * 0.25} />)}<path className="ei-ink" d={`M${x + 76} ${y + 11}v-15h11v15z`} /></g>;
    case 'law': return <g><path className="ei-brick" d={`M${x + 12} ${y + 13}v-${22}h62v22z`} /><path className="ei-paper" d={`M${x + 15} ${y + 9}h59v-4h-59z`} /><path className="ei-line" d={`M${x + 12 + m * 5} ${y - 9}v26`} /></g>;
    case 'photos': return <g>{Array.from({ length: Math.min(4, n) }, (_, i) => <g key={i} transform={`translate(${x + 6 + i * 21} ${y - 13}) rotate(${i % 2 ? 5 : -5})`}><rect className="ei-paper" width="18" height="24" /><circle className="ei-ink" cx="9" cy="9" r="4" /><path className="ei-ink" d="M3 20q6 -9 12 0z" /></g>)}</g>;
    case 'temper': return <g>{Array.from({ length: n }, (_, i) => <path key={i} className="ei-pencil" d={`M${x + 8 + i * 11} ${y + 12}l${5 + (i % 3) * 3} -${9 + (i % 2) * 6}`} />)}</g>;
    case 'food': return <g><path className="ei-straw" d={`M${x + 16} ${y + 9}h54l-5 -12h-44z`} /><path className="ei-paper" d={`M${x + 13} ${y + 13}h60v-4h-60z`} /><path className="ei-line" d={`M${x + 72} ${y - 12}v20`} /></g>;
    case 'sleep': return <path className="ei-green" d={`M${x + 10} ${y + 13}q-6 -22 12 -20q22 -6 44 0q16 -2 10 20q-32 7 -66 0z`} />;
    case 'pray': return <g><path className="ei-paper" d={`M${x + 38} ${y + 12}v-30h9v30z`} /><path className="ei-flame" d={`M${x + 42.5} ${y - 32}q7 8 0 14q-7 -6 0 -14z`} />{Array.from({ length: 9 }, (_, i) => <circle key={i} className="ei-ink" cx={x + 8 + i * 9} cy={y + 13 + Math.sin(i) * 2} r="2.2" />)}</g>;
    case 'odds': return <g><rect className="ei-paper" x={x + 14} y={y - 12} width="50" height="25" />{[0, 1, 2, 3].map((i) => <path key={i} className="ei-line" d={`M${x + 19} ${y - 7 + i * 5}h${20 + ((i * 7 + m * 3) % 20)}`} />)}<circle className="ei-gold" cx={x + 78} cy={y + 9} r="6" /></g>;
    default: return <g><rect className="ei-gold" x={x + 28} y={y - 18} width="32" height="31" /><rect className="ei-glass" x={x + 32} y={y - 14} width="24" height="23" /></g>;
  }
}
/** What's outside: leaves, then snow, then flies. */
function Out({ m }: { m: number }) {
  const snow = m >= 3 && m <= 5, dark = m >= 2 && m <= 5;
  return (
    <g>
      <rect className={dark ? 'ei-dusk' : 'ei-sky'} x="350" y="40" width="200" height="190" />
      <path className="ei-roofs" d="M350 230v-62h28v-22h32v36h26v-52h12v-20h6v20h14v44h36v-24h30v36h16v44z" />
      {snow && <path className="ei-paper" d="M350 230v-11q50 -12 100 -2t100 -3v16z" />}
      {snow && Array.from({ length: 22 }, (_, i) => <circle key={i} className="ei-snow" style={{ animationDelay: `${-(i % 7)}s` }} cx={358 + ((i * 53) % 186)} cy={46 + ((i * 37) % 170)} r={1.8 + (i % 3)} />)}
      {(m === 1 || m === 2) && Array.from({ length: 7 }, (_, i) => <path key={i} className="ei-leaf" style={{ animationDelay: `${-i}s` }} d={`M${366 + i * 26} ${70 + ((i * 41) % 90)}q8 -8 14 0q-6 8 -14 0z`} />)}
      {m >= 7 && <path className="ei-green" d="M350 230v-30q20 -26 44 -8q26 -24 44 6l0 32z" />}
      <path className="ei-frame" d="M350 40h200v190h-200zM450 40v190M350 135h200" />
      <path className="ei-sill" d="M338 230h224v12h-224z" />
    </g>
  );
}
/** Twelve of them, and number six. What she's making has a row in it for every day in court. */
function Jury({ wool, m }: { wool: string; m: number }) {
  const rows = wool.slice(-14), long = Math.min(118, 14 + m * 9);
  return (
    <g>
      <path className="ei-box" d="M604 172h236v112h-236z" />
      {Array.from({ length: 12 }, (_, i) => { const x = 624 + (i % 6) * 38, y = i < 6 ? 116 : 152; return <g key={i}><path className={i % 3 === 1 ? 'ei-stone' : i % 3 === 2 ? 'ei-ash' : 'ei-line2'} d={`M${x - 15} ${y + 40}q2 -24 15 -24t15 24z`} /><circle className="ei-face" cx={x} cy={y + 5} r="11" /><path className="ei-ink" d={i % 4 === 0 ? `M${x - 12} ${y + 3}q2 -15 12 -14t12 14q-6 -9 -12 -8t-12 8z` : i % 4 === 1 ? `M${x - 11} ${y - 1}h22q-3 -9 -11 -9t-11 9z` : i % 4 === 2 ? `M${x - 13} ${y + 13}q-3 -26 13 -24q16 -2 13 24l-5 -1q2 -15 -8 -14t-8 14z` : `M${x - 11} ${y + 1}q4 -13 12 -12t10 12q-8 -6 -22 0z`} /></g>; })}
      <path className="ei-rail" d="M598 190h248v14h-248z" />
      <g>{Array.from({ length: Math.max(1, rows.length) }, (_, i) => <rect key={i} className={rows[i] === 'r' ? 'ei-redfill' : 'ei-ash'} x="800" y={200 + (i * long) / Math.max(1, rows.length)} width="26" height={long / Math.max(1, rows.length) + 0.6} />)}<path className="ei-needle" d="M790 198l46 -16M836 200l-44 -20" /></g>
    </g>
  );
}
const Phones = ({ x, y }: { x: number; y: number }) => <g><path className="ei-band" d={`M${x + 17} ${y + 52}q-2 -50 33 -50t33 50`} /><rect className="ei-ink" x={x + 10} y={y + 44} width="13" height="27" rx="5" /><rect className="ei-ink" x={x + 77} y={y + 44} width="13" height="27" rx="5" /></g>;

/** Four basins, a long mirror, and the two of you in it. */
function Wash({ me, other, water }: { me?: PersonRef; other?: PersonRef; water: boolean }) {
  return (
    <svg className="vg-set" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect className="ei-tile" width="900" height="700" />
      <path className="ei-grout" d={Array.from({ length: 15 }, (_, i) => `M0 ${i * 50}h900`).join('') + Array.from({ length: 19 }, (_, i) => `M${i * 50} 0v700`).join('')} />
      <path className="ei-lampcone" d="M450 0L120 470h660z" /><rect className="ei-ink" x="390" y="0" width="120" height="18" />
      <rect className="ei-gold" x="140" y="76" width="620" height="352" /><rect className="ei-glass" x="152" y="88" width="596" height="328" />
      <path className="ei-shine" d="M190 88l-38 60v-60zM300 88l-148 230v-60l110 -170z" />
      <clipPath id="ei-mirror"><rect x="152" y="88" width="596" height="328" /></clipPath>
      <g clipPath="url(#ei-mirror)"><Cut p={other} x={214} y={134} size={300} mood={water ? 'grief' : 'uneasy'} /><Cut p={me} x={448} y={150} size={284} mood="calm" /></g>
      <path className="ei-shelf" d="M60 474h780v18h-780z" />
      {[0, 1, 2, 3].map((i) => { const x = 98 + i * 182; return <g key={i}><path className="ei-paper" d={`M${x} 492h158q-6 86 -56 92h-46q-50 -6 -56 -92z`} /><path className="ei-basin" d={`M${x + 14} 500h130q-8 40 -42 44h-46q-34 -4 -42 -44z`} /><path className="ei-pipe" d={`M${x + 79} 476v-26q0 -12 12 -12h10M${x + 66} 450h26`} />{water && <path className="ei-water" style={{ animationDelay: `${-i * 0.3}s` }} d={`M${x + 101} 442v92`} />}<path className="ei-pipe" d={`M${x + 79} 584v90`} /></g>; })}
      <rect className="ei-floor" y="668" width="900" height="32" />
    </svg>
  );
}

export const eight: Drawing | undefined = ({ v, d: raw, met, spot }) => {
  const d = raw as unknown as D, m = d.month; if (!d.row) return null;
  if (d.wash) return <Wash me={v.refs[d.me.id]} other={d.other && v.refs[d.other.id]} water={d.water} />;
  const near = d.witness ? undefined : v.beat?.who?.id, hot = v.people, look = (id: number) => hot.find((q) => q.id === id)?.mood;
  return (
    <>
      <svg className={`vg-set${d.evening ? ' ei-late' : ''}`} viewBox="0 -40 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect className="ei-wall" y="-60" width="900" height="760" /><path className="ei-panel" d="M0 252h900v220h-900z" />
        <path className="ei-line" d={Array.from({ length: 13 }, (_, i) => `M${i * 72 + 18} 268h36v180h-36z`).join('')} />
        <Out m={m} />
        {/* the flag, the calendar and the clock */}
        <path className="ei-pole" d="M112 60v240" /><circle className="ei-gold" cx="112" cy="54" r="8" /><path className="ei-flag" d="M116 66q44 12 76 2v118q-40 12 -76 0z" /><path className="ei-stripe" d="M116 96q44 10 76 2M116 122q44 10 76 2M116 148q44 10 76 2M116 172q44 10 76 2" /><rect className="ei-bluefill" x="116" y="70" width="34" height="38" />
        <g><rect className="ei-paper" x="232" y="112" width="88" height="96" /><rect className="ei-redfill" x="232" y="112" width="88" height="18" /><text className="ei-month" x="276" y="162">{MONTH[m]}</text>{Array.from({ length: 21 }, (_, i) => <path key={i} className={i < m * 2 + 2 ? 'ei-cross' : 'ei-dot'} d={i < m * 2 + 2 ? `M${240 + (i % 7) * 11} ${174 + Math.floor(i / 7) * 10}l5 5m0 -5l-5 5` : `M${242 + (i % 7) * 11} ${177 + Math.floor(i / 7) * 10}h2`} />)}</g>
        <circle className="ei-paper" cx="276" cy="66" r="25" /><circle className="ei-ring" cx="276" cy="66" r="25" /><path className="ei-hand" d="M276 66l-9 9M276 66l-15 -9" />
        <Jury wool={d.wool} m={m} />
        {/* the government's table */}
        <g>{(d.three ? [0, 1, 2] : [0, 1, 2, 3]).map((i) => <g key={i}><path className="ei-ink" d={`M${28 + i * 46} 330q2 -34 20 -34t20 34z`} /><circle className="ei-face" cx={48 + i * 46} cy="284" r="13" /><path className="ei-line2" d={`M${35 + i * 46} 282q2 -15 13 -14t13 14q-10 -7 -26 0z`} /></g>)}<path className="ei-shelf" d="M10 326h210v12h-210z" />{Array.from({ length: 3 + Math.min(4, m) }, (_, i) => <rect key={i} className="ei-straw" x={16 + (i % 4) * 50} y={342 + Math.floor(i / 4) * 26} width="44" height="24" />)}</g>
        {/* the seven, and their chairs */}
        {d.row.map((q, i) => { const x = SEAT(i), at = spot(`p${q.id}`); return <g key={q.id}><path className="ei-chair" d={`M${x + 8} 500v-108q43 -16 90 0v108z`} />{q.gone ? <path className="ei-line" d={`M${x + 22} 404v84M${x + 53} 400v88M${x + 84} 404v84`} /> : q.id === near ? null : <g {...at}><Cut p={v.refs[q.id]} x={x} y={366} size={126} mood={look(q.id)} />{d.phones && <Phones x={x + 2} y={366} />}</g>}{q.kind && <path className="ei-redfill" d={`M${x + 4} 500q50 -14 98 0v7h-98z`} />}</g>; })}
        {/* the table */}
        <path className="ei-cloth" d="M44 492h812l44 124h-900z" /><path className="ei-drop" d="M0 616h900v84h-900z" /><path className="ei-fold" d="M290 494l-26 122v84M606 494l30 122v84" />
        {d.row.map((q, i) => (q.gone ? null : <g key={q.id} transform={`translate(${SEAT(i) + 49} 512) scale(1.25) translate(${-SEAT(i) - 49} -508)`}><Own habit={q.habit} x={SEAT(i)} m={m} /></g>))}
        {d.lunch && Array.from({ length: 16 }, (_, i) => <g key={i} transform={`translate(${262 + (i % 8) * 46} ${540 + Math.floor(i / 8) * 28})`}><path className="ei-paper" d="M0 20l17 -20l19 20z" /><path className="ei-ham" d="M5 15l12 -13l14 13z" /><path className="ei-line" d="M0 20h36" /></g>)}
        {/* it says NOT GUILTY on it, and there wasn't room: the last two letters are round the side */}
        {d.cake === 'words' && <g transform="translate(450 540)">
          <ellipse className="ei-paper" cy="70" rx="160" ry="20" />
          <path className="ei-straw" d="M-128 0v62a128 30 0 0 0 256 0V0Z" /><path className="ei-cream" d="M-128 34a128 30 0 0 0 256 0" />
          <path className="ei-paper" d="M-128 0a128 34 0 0 1 256 0v10q-10 18-22 8t-22 12q-12 14-24 2t-26 10q-14 12-28 0t-28 2q-14 10-28-4t-26 0q-12 4-20-10t-20-2q-14-2-12-28Z" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = -91 + i * 26, y = -14 - Math.round(Math.sin(((i + 0.5) / 8) * Math.PI) * 12); return <g key={i}><path className="ei-wax" d={`M${x - 3} ${y}v-32h6v32Z`} /><path className="ei-flame" d={`M${x} ${y - 52}q10 12 0 20q-10-8 0-20z`} /></g>; })}
          <text className="ei-icing big" x="-4" y="16">NOT GUIL</text><text className="ei-icing big" transform="translate(100 56) rotate(-9)">TY</text>
        </g>}
        {/* the caterer's safe, in sponge: a brass wheel in yellow icing, and the clock that somebody brought */}
        {d.cake === 'safe' && <g transform="translate(450 506)">
          <ellipse className="ei-paper" cy="62" rx="150" ry="17" />
          <path className="ei-brick" d="M80-42l30-20V40L80 58Z" /><path className="ei-cream" d="M80-9l30-20M80 25l30-20" /><path className="ei-straw" d="M-96-42l30-20H110L80-42Z" /><path className="ei-ink" d="M-96-42H80V58H-96Z" /><path className="ei-door" d="M-84-30H68V46H-84Z" /><path className="ei-paper" d="M-96-42l30-20H110L80-42v8q-8 16-16 2t-18 4q-8 20-18 2t-20-2q-10 8-18-2t-22 6q-10 18-18-2t-20-4q-12 8-20 0t-22 4q-12 10-14-6Z" />
          {[-20, 30].map((hy) => <path key={hy} className="ei-gold" d={`M60 ${hy - 8}h14v16h-14z`} />)}
          {d.safe || v.end?.key === 'safe' ? <path className="ei-ink" d="M-60-18H40V32H-60Z" /> : <><g className="ei-wheel" transform="translate(-48 8)"><circle r="23" /><circle r="6" /><path d="M-30 0H30M0-30V30M-21-21L21 21M21-21L-21 21" /></g></>}
          {[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(${-54 + i * 32} -52)`}><path className="ei-wax" d="M-3 0v-26h6V0Z" /><path className="ei-flame" d="M0-46q10 12 0 20q-10-8 0-20z" /></g>)}
        </g>}
        {d.safe && <g transform="translate(0 -66)"><path className="ei-ink" d="M326 432h248v196h-248z" /><path className="ei-shelf" d="M342 448h180v164h-180z" /><path className="ei-line" d="M342 532h180" /><path className="ei-stone" d="M522 448l64 -22v212l-64 -26z" /><circle className="ei-gold" cx="556" cy="532" r="15" />{d.safe === 'ham' ? <g><path className="ei-paper" d="M382 530q50 10 100 0v-5h-100zM398 524l34 -38l38 38z" /><path className="ei-ham" d="M408 516l24 -26l27 26z" /></g> : d.safe === 'clock' ? <g className="ei-tick"><circle className="ei-paper" cx="432" cy="502" r="27" /><circle className="ei-ring" cx="432" cy="502" r="27" /><path className="ei-hand" d="M432 502v-17M432 502l11 7" /><circle className="ei-gold" cx="415" cy="474" r="8" /><circle className="ei-gold" cx="449" cy="474" r="8" /></g> : <g><rect className="ei-paper" x="374" y="466" width="116" height="62" />{Array.from({ length: 8 }, (_, i) => <g key={i}><circle className="ei-ink" cx={384 + i * 14} cy="496" r="5" /><path className="ei-line" d={`M${384 + i * 14} 503v16M${384 + i * 14} 506l5 -17`} /></g>)}</g>}</g>}
        {/* flies, and then more flies */}
        {m >= 8 && Array.from({ length: m === 8 ? 6 : 2 }, (_, i) => <g key={i} className="ei-fly" style={{ animationDelay: `${-i * 1.3}s` }}><circle className="ei-ink" cx={250 + i * 74} cy={300 + ((i * 47) % 70)} r="3" /><path className="ei-line" d={`M${247 + i * 74} ${297 + ((i * 47) % 70)}l-5 -4m11 4l5 -4`} /></g>)}
      </svg>
      {!d.witness && met}
      <svg className="vg-set" viewBox="0 -40 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {/* your own place: the cup, which is never empty, and the notebook */}
        <g transform="translate(0 -38)"><path className="ei-paper" d="M112 642h64l-7 44h-50z" /><ellipse className="ei-coffee" cx="144" cy="643" rx="30" ry="7" /><path className="ei-ring" d="M175 650q22 2 16 17t-21 8" /><path className="ei-steam" d="M134 630q-8 -12 0 -22t0 -20M152 630q-8 -12 0 -22t0 -20" /></g>
        {d.witness && <g className="ei-pad" transform="translate(600 20) scale(.84) translate(-586 -250)"><path className="ei-shelf" d="M586 250h230v300h-230z" /><rect className="ei-sheet" x="598" y="268" width="206" height="270" /><Cut p={v.refs[d.witness.id]} x={606} y={286} size={230} /><path className="ei-line" d="M612 522q46 -10 88 0t88 -4" /><path className="ei-pencil" d="M768 560l44 -78" /><rect className="ei-gold" x="672" y="242" width="58" height="18" /></g>}
      </svg>
    </>
  );
};
