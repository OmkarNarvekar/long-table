// What things cost: two years of every price that he pays, what people have told him, and how often each of them was right.
import { PersonLink } from '../../components';
import { PersonRow } from '../../people';
import { KV, Nothing, Section, W } from '../bits';
import { Line } from '../trade/Trade';
import type { V } from './Shop';

const WIDE = 240, HIGH = 56;
/** Two years of one price. The thin line is what it costs in an ordinary year. */
function Curve({ row, label, word }: { row: number[]; label: string; word: string }) {
  const top = Math.max(150, ...row) + 8, low = Math.min(75, ...row) - 6, x = (i: number) => WIDE - (row.length - 1 - i) * (WIDE / 23), y = (n: number) => HIGH - ((n - low) / (top - low)) * HIGH, last = row[row.length - 1];
  return (
    <svg className="hs-line" viewBox={`-2 -4 ${WIDE + 8} ${HIGH + 8}`} role="img" aria-label={`${label}, the last ${row.length} months. ${word} now.`}>
      <line x1={0} x2={WIDE} y1={y(100)} y2={y(100)} className="usual" />
      {row.length > 1 && <polyline points={row.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(' ')} className={last > 125 ? 'dear' : ''} />}
      {last !== undefined && <circle cx={WIDE} cy={y(last)} r={3} className={last > 125 ? 'dear' : ''} />}
    </svg>
  );
}
const stop = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
export const Prices = ({ v }: { v: V }) => (
  <Section title={<W k="supply">Prices</W>} aside={<W k="hsusual">Two years of them</W>}>
    <div className="hs-goods">{v.market.rows.map((r) => <div key={r.key}><div className="t"><b>{r.label}</b><span className={r.now > 125 ? 'blood' : ''}>{r.word}</span></div><Curve row={r.row} label={r.label} word={r.word} />{r.main.length > 0 && v.shops.length > 1 && <div className="nothing">Most of what {r.main.join(' and ')} {r.main.length > 1 ? 'buy' : 'buys'}.</div>}</div>)}</div>
  </Section>
);
export const Heard = ({ v }: { v: V }) => (
  <Section title={<W k="hsnews">Heard</W>}>
    {v.market.news.length === 0 && <Nothing>Nothing that anybody would swear to.</Nothing>}
    {v.market.news.map((n, i) => (n.who !== undefined && v.refs[n.who] ? <PersonRow key={i} p={v.refs[n.who]} note={n.g.toLowerCase()} line={`${stop(n.t)} ${n.when}.${n.record ? ` ${n.record}.` : ''}`} /> : <Line key={i}>{`${n.g}. ${stop(n.t)} ${n.when}.`}</Line>))}
  </Section>
);
export const Ears = ({ v }: { v: V }) => (v.market.ears.length ? <Section title={<W k="hsears">Worth listening to</W>}><KV rows={v.market.ears.map((e) => v.refs[e.id] && { k: <PersonLink p={v.refs[e.id]} />, v: `${e.yes} right, ${e.no} wrong` })} /></Section> : null);
