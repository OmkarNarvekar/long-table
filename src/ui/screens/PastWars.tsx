// The past wars tab of the War Room: the list of finished wars, and the page for each one (data from sim/warpast.ts).
import { useState, type ReactNode } from 'react';
import type { PastDead, PastSide, PastWarsView, PastWarView, WarLine } from '../../sim/warpast';
import type { PersonRef } from '../../sim/viewtypes';
import { Fold, FoldAll, Loading, PersonLink, typo } from '../components';
import { useQuery } from '../hooks';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nameOf = (p: PersonRef) => (p.nick ? `${p.first} "${p.nick}" ${p.last}` : `${p.first} ${p.last}`);

/** A sentence with everybody named in it made into the way to his page. */
function Line({ l }: { l: WarLine }) {
  const out: ReactNode[] = [];
  let rest = l.text, k = 0;
  while (rest) {
    let at = -1, hit: PersonRef | undefined;
    for (const p of l.who) { const i = rest.indexOf(nameOf(p)); if (i >= 0 && (at < 0 || i < at)) { at = i; hit = p; } }
    if (!hit) { out.push(typo(rest)); break; }
    out.push(typo(rest.slice(0, at)), <PersonLink key={k++} p={hit} />);
    rest = rest.slice(at + nameOf(hit).length);
  }
  return <>{out}</>;
}
const Lines = ({ rows }: { rows: WarLine[] }) => <>{rows.map((l, i) => <div key={i} className="mem"><span><Line l={l} /></span><span className="wt">{l.date ?? ''}</span></div>)}</>;

export function PastWars() {
  const [open, setOpen] = useState<number>();
  const [mine, setMine] = useState(false);
  const v = useQuery<PastWarsView>({ q: 'pastwars' });
  if (open !== undefined) return <OneWar id={open} back={() => setOpen(undefined)} />;
  if (!v) return <Loading what="Finding the old clippings" />;
  const ours = v.rows.filter((r) => r.ours).length;
  const rows = mine ? v.rows.filter((r) => r.ours) : v.rows;
  return (
    <div>
      <h1>Past wars</h1>
      <p className="ink2">Every war the city has finished, newest first. Open one to see what it was over, who died, who made his name in it, and what it left behind.</p>
      {v.rows.length === 0 && <div className="empty">No war has ended yet. Give it time.</div>}
      {ours > 0 && ours < v.rows.length && (
        <div className="filters">
          <button className={mine ? '' : 'on'} onClick={() => setMine(false)}>The whole city ({v.rows.length})</button>
          <button className={mine ? 'on' : ''} onClick={() => setMine(true)}>Ours ({ours})</button>
        </div>
      )}
      {rows.map((r) => (
        <button key={r.id} type="button" className={`past-row${r.ours ? ' ours' : ''}`} onClick={() => setOpen(r.id)}>
          <span className="yr">{r.years}</span>
          <span><b className="cond">{r.name}</b>{r.ours && <span className="tag blood">ours</span>}<span className="small ink2">{cap(r.a)} against {r.b}. {r.result}</span></span>
          <span className="wt">{r.dead ? `${r.dead} dead` : 'nobody dead'}{r.leaders > 0 && <span className="small muted">{r.leaders} from the top</span>}</span>
        </button>
      ))}
    </div>
  );
}

function OneWar({ id, back }: { id: number; back: () => void }) {
  const v = useQuery<PastWarView>({ q: 'pastwar', id }, [id]);
  if (!v) return <Loading what="Finding the old clippings" />;
  const secs = ['cause', 'dead', 'men', 'end', 'after', 'diary'].map((x) => `pw-${x}`);
  const came = v.seats.length + v.feuds.length + v.ground.length + v.after.length;
  return (
    <div className="past-war">
      <button type="button" className="plink" onClick={back}>◂ All the past wars</button>
      <h1>{v.name}</h1>
      <p className="ink2">{v.when}. It lasted {v.length}.</p>
      <div className="past-sides">{v.sides.map((s, i) => <Side key={i} s={s} />)}</div>
      {v.gaps.length > 0 && <div className="notice calm">{v.gaps.map((g, i) => <div key={i}>{g}</div>)}</div>}
      <FoldAll ids={secs} />

      <Fold id="pw-cause" title="WHAT IT WAS OVER">
        <Lines rows={v.cause} />
        {v.opening && <div className="clip"><div className="when"><span>From the paper that week</span></div>{typo(v.opening)}</div>}
      </Fold>

      <Fold id="pw-men" title="THE MEN WHO COUNTED" aside={v.players.length || undefined}>
        {v.players.length === 0 && <div className="muted small">Nobody made a name for himself in this one.</div>}
        {v.players.map((p, i) => (
          <div key={i} className="mem"><span><PersonLink p={p.ref} /> <span className="small muted">{p.side}</span><div className="small ink2"><Line l={p.what} /></div></span><span /></div>
        ))}
      </Fold>

      <Fold id="pw-dead" title="THE DEAD" tone="blood" aside={v.sides[0].dead + v.sides[1].dead || 'none'}>
        <div className="columns">{v.sides.map((s, i) => (
          <div key={i}>
            <div className="tab-label"><span>{s.name.toUpperCase()}</span><span>{s.dead}</span></div>
            {s.fallen.map((d) => <Dead key={d.ref.id} d={d} />)}
            {s.dead === 0 && <div className="muted small">Nobody.</div>}
            {s.unnamed > 0 && <div className="muted small">{s.unnamed} more, with no name kept.</div>}
          </div>
        ))}</div>
      </Fold>

      <Fold id="pw-end" title="HOW IT ENDED">
        <Lines rows={v.end} />
        {v.closing && <div className="clip"><div className="when"><span>From the paper that week</span></div>{typo(v.closing)}</div>}
      </Fold>

      <Fold id="pw-after" title="WHAT CAME OF IT">
        {came === 0 && <div className="muted small">Nothing anybody wrote down.</div>}
        {v.seats.length > 0 && <><div className="tab-label"><span>WHO STEPPED UP</span></div><Lines rows={v.seats} /></>}
        {v.feuds.length > 0 && <><div className="tab-label"><span>BAD BLOOD</span></div><Lines rows={v.feuds} /></>}
        {v.ground.length > 0 && <><div className="tab-label"><span>THE GROUND</span></div><Lines rows={v.ground} /></>}
        {v.after.length > 0 && <><div className="tab-label"><span>AND LATER</span></div><Lines rows={v.after} /></>}
      </Fold>

      {v.diary.length > 0 && <Fold id="pw-diary" title="THE WAR, MONTH BY MONTH" shut aside={v.diary.length}><Lines rows={v.diary} /></Fold>}
    </div>
  );
}

const Dead = ({ d }: { d: PastDead }) => (
  <div className="mem"><span><PersonLink p={d.ref} /> <span className={`small ${d.top ? 'blood' : 'muted'}`}>{d.rank}</span><div className="small ink2">{cap(d.how)}. {d.by && <Line l={d.by} />}</div></span><span className="wt">{d.date}</span></div>
);

function Side({ s }: { s: PastSide }) {
  const row = (k: string, x?: [number, number], money = false) => x && <div className="ledger-row"><span>{k}</span><span>{money ? `$${x[0].toLocaleString()}` : x[0]} before, {money ? `$${x[1].toLocaleString()}` : x[1]} after</span></div>;
  return (
    <div className="past-side">
      <div className="tab-label"><span>{s.name.toUpperCase()}{s.ours ? ' (OURS)' : ''}</span><span>{s.won ? 'came out ahead' : ''}</span></div>
      <div className="big-number"><span className="k">Dead</span><span className="v">{s.dead}</span>{s.leaders > 0 && <span className="small blood">{s.leaders} from the top</span>}</div>
      {row('Men', s.men)}{row('Places', s.places)}{row('Money', s.cash, true)}
      {s.now && <div className="small muted">{cap(s.now)}</div>}
    </div>
  );
}
