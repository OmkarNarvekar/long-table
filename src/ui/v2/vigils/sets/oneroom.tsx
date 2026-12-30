// The back room, from his own chair: the shutters with a line of the street in them, the stair door, the stove, the billiard table, and everybody
// where they are, each with something white on. How far the lamp reaches is how much oil there is. Every shot leaves a hole, and in the end light.
import { Cut, type Drawing } from '../Vigil';
import './oneroom.css';

/** What each of them has on, over their picture: it's the same thing every time, and it's in plain sight. */
const Sign = ({ k, s }: { k: string; s: number }) => (k === 'napkin' ? <path className="or-white" d={`M${s * 0.2} ${s * 0.42}Q${s * 0.5} ${s * 1.12} ${s * 0.8} ${s * 0.42}L${s * 0.72} ${s * 0.44}Q${s * 0.5} ${s * 0.92} ${s * 0.28} ${s * 0.44}ZM${s * 0.42} ${s * 0.05}l${s * 0.08} ${s * 0.06} ${s * 0.1}-${s * 0.08}-${s * 0.02} ${s * 0.12}Z`} />
  : k === 'scarf' ? <path className="or-white" d={`M${s * 0.24} ${s * 0.86}Q${s * 0.5} ${s * 1.02} ${s * 0.76} ${s * 0.86}v${s * 0.13}Q${s * 0.5} ${s * 1.14} ${s * 0.24} ${s * 0.99}Z`} />
    : k === 'sling' ? <path className="or-white" d={`M${s * 0.3} ${s * 0.92}L${s * 0.88} ${s * 1.06} ${s * 0.84} ${s * 1.2}H${s * 0.2}Z`} />
      : k === 'apron' ? <path className="or-white" d={`M${s * 0.32} ${s * 1.0}h${s * 0.36}v${s * 0.2}h-${s * 0.36}ZM${s * 0.32} ${s * 1.0}l-${s * 0.04}-${s * 0.12}M${s * 0.68} ${s * 1.0}l${s * 0.04}-${s * 0.12}`} />
        : <path className="or-white" d={`M${s * 0.12} ${s * 1.02}l${s * 0.24}-${s * 0.1} ${s * 0.06} ${s * 0.28}h-${s * 0.34}ZM${s * 0.88} ${s * 1.02}l-${s * 0.24}-${s * 0.1}-${s * 0.06} ${s * 0.28}h${s * 0.34}Z`} />);
const SPOTS = [[300, 392], [452, 380], [604, 392], [200, 440], [700, 440]] as const, HOLES = [[402, 190], [468, 240], [436, 150], [500, 176], [384, 262], [452, 292], [520, 226], [420, 226]] as const;

export const oneroom: Drawing | undefined = ({ v, d, met, spot }) => {
  const n = (k: string) => Number(d[k] ?? 0), lamp = n('lamp'), at = v.clock.at, dawn = at >= 9, reach = (d.low ? 120 : 190) + lamp * 2.2, end = v.end?.key;
  const kind = (id: number) => (end === 'white' ? String(d.sign) : id === n('tooth') ? 'napkin' : id === n('throat') ? 'scarf' : id === n('arm') ? 'sling' : id === n('host') ? 'apron' : 'jacket');
  const bare = (id: number) => d.lent && id === n('told'), out = end === 'white' || ['alone', 'never', 'gave', 'wrong', 'talked', 'went'].includes(end ?? ''), here = v.people.filter((p) => !p.gone);
  const one = (id: number, x: number, y: number, s: number, key: string | number) => <g key={key}><Cut p={v.refs[id]} x={x} y={y} size={s} />{!bare(id) && <g transform={`translate(${x} ${y})`}><Sign k={d.lent && id === n('lad') ? String(d.lent) : kind(id)} s={s} /></g>}<text className="or-name" x={x + s / 2} y={y + s * 1.2 + 22}>{v.refs[id]?.first}</text></g>;
  if (out) return <svg className="vg-set or or-out" viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect className="or-night" width="900" height="700" />{[0, 1, 2, 3, 4].map((i) => <rect key={i} className="or-house" x={i * 190 - 30} y={90 + ((i * 47) % 70)} width="180" height="460" />)}<rect className="or-lit" x="410" y="180" width="74" height="96" />
    <rect className="or-road" y="548" width="900" height="152" /><path className="or-pool" d="M120 700 300 548h330l190 152Z" /><rect className="or-box" x="742" y="430" width="38" height="58" /><path className="or-post" d="M761 488v92" />
    {end === 'white' ? here.map((p, i) => one(p.id, 60 + i * (780 / Math.max(1, here.length)), 392 + (i % 2) * 18, 138, p.id)) : null}
  </svg>;
  return <><svg className={`vg-set or${dawn ? ' dawn' : ''}`} viewBox="0 0 900 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect className="or-wall" width="900" height="700" /><ellipse className="or-glow" cx="450" cy="470" rx={reach * 1.5} ry={reach} /><ellipse className="or-glow b" cx="450" cy="480" rx={reach} ry={reach * 0.68} />
    <g {...spot('window')}><rect className="or-frame" x="352" y="112" width="196" height="216" /><rect className="or-shut" x="362" y="122" width="84" height="196" /><rect className="or-shut" x="454" y="122" width="84" height="196" /><rect className="or-gap" x="446" y="122" width="8" height="196" /></g>
    {HOLES.slice(0, n('holes')).map(([x, y], i) => <g key={i}><circle className="or-hole" cx={x} cy={y} r="7" />{dawn && <path className="or-ray" d={`M${x} ${y}l${(x - 450) * 2.4 - 26} 330h52Z`} />}</g>)}
    <rect className="or-door" x="712" y="150" width="124" height="330" /><circle className="or-knob" cx="728" cy="322" r="6" /><g><rect className="or-stove" x="74" y="286" width="104" height="180" /><rect className="or-fire" x="94" y="356" width="64" height="44" /><path className="or-pipe" d="M126 286V0" /></g>
    <rect className="or-pic" x="226" y="128" width="78" height="98" /><circle className="or-hole" cx="272" cy="166" r="6" /><rect className="or-cal" x="600" y="140" width="66" height="84" /><path className="or-ink" d="M610 164h46M610 180h46M610 196h30" />
    {here.map((p, i) => (p.id === n('win') ? one(p.id, 372, 196, 112, p.id) : p.id === n('sta') ? one(p.id, 716, 262, 112, p.id) : one(p.id, SPOTS[i % 5][0] - 50, SPOTS[i % 5][1], 100, p.id)))}
    <path className="or-table" d="M60 604 150 536h600l90 68v96H60Z" /><path className="or-rail" d="M60 604h780" /><g className="or-lamp"><path d="M432 566h36l8-56h-52Z" /><path className="or-flame" d="M450 552q-14-18 0-34 14 16 0 34Z" /><path className="or-wire" d="M424 510q26-46 52 0" /></g>
    {n('bread') > 0 && <path className="or-bread" d={`M560 580q0-26 26-26h${n('bread') * 18}q22 0 22 26Z`} />}
  </svg>{met}</>;
};
