// What things cost: two years of every price that he pays, what people have told him, and how often each of them was right.
import { PersonLink, Portrait, typo } from '../../components';
import { W } from '../bits';
import type { V } from './Counter';

const WIDE = 240, HIGH = 56;
/** Two years of one price. The thin line is what it costs in an ordinary year. */
function Line({ row, label, word }: { row: number[]; label: string; word: string }) {
  const top = Math.max(150, ...row) + 8, low = Math.min(75, ...row) - 6, x = (i: number) => WIDE - (row.length - 1 - i) * (WIDE / 23), y = (n: number) => HIGH - ((n - low) / (top - low)) * HIGH, last = row[row.length - 1];
  return (
    <svg className="hs-line" viewBox={`-2 -4 ${WIDE + 8} ${HIGH + 8}`} role="img" aria-label={`${label}, the last ${row.length} months. ${word} now.`}>
      <line x1={0} x2={WIDE} y1={y(100)} y2={y(100)} className="usual" />
      {row.length > 1 && <polyline points={row.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(' ')} className={last > 125 ? 'dear' : ''} />}
      {last !== undefined && <circle cx={WIDE} cy={y(last)} r={3} className={last > 125 ? 'dear' : ''} />}
    </svg>
  );
}
export function Market({ v }: { v: V }) {
  const m = v.market;
  return <>
    <div className="tab-label"><span><W k="supply">WHAT YOU BUY IN</W></span><span>two years of it</span></div>
    <div className="hs-goods">{m.rows.map((r) => <div key={r.key}><div className="t"><b>{r.label}</b><span className={r.now > 125 ? 'blood' : ''}>{r.now > 0 ? `${r.now}%` : ''}</span></div><Line row={r.row} label={r.label} word={r.word} /><div className="small ink2">{r.word}.{r.main.length ? ` Most of what ${r.main.join(' and ')} ${r.main.length > 1 ? 'buy' : 'buys'}.` : ''}</div></div>)}</div>
    <p className="small muted"><W k="hsusual">100%</W> is an ordinary year, and the thin line. What your own suppliers think of you: {v.supply.toLowerCase()}.</p>
    <div className="columns"><div>
      <div className="tab-label"><span><W k="hsnews">WHAT YOU'VE HEARD</W></span></div>
      {m.news.length === 0 && <p className="muted">Nothing. It's what people say when they've got nothing to tell you.</p>}
      {m.news.map((n, i) => <div key={i} className="hs-news">{n.who !== undefined && v.refs[n.who] && <Portrait p={v.refs[n.who]} size={34} />}<div><b>{n.g}</b>. {typo(n.t)}{/[.!?]$/.test(n.t) ? '' : '.'} <span className="small muted">{n.when}.{n.who !== undefined && v.refs[n.who] ? <> <PersonLink p={v.refs[n.who]} /> told you. {typo(n.record ?? '')}.</> : null}</span></div></div>)}
    </div><div>
      <div className="tab-label"><span><W k="hsears">WHO'S WORTH LISTENING TO</W></span></div>
      {m.ears.length === 0 && <p className="muted">You don't know yet. Somebody has to be right first.</p>}
      {m.ears.length > 0 && <dl className="v2-need">{m.ears.map((e) => v.refs[e.id] && <div key={e.id}><dt><PersonLink p={v.refs[e.id]} /></dt><dd>{e.yes} right, {e.no} wrong</dd></div>)}</dl>}
    </div></div>
  </>;
}
