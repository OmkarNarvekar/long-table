import { useState } from 'react';
import type { ChronicleView } from '../../sim/viewtypes';
import { Loading } from '../components';
import { useQuery } from '../hooks';

export function Clip({ e }: { e: ChronicleView }) {
  return (
    <div className={`clip ${e.mine ? 'mine' : ''} w${e.weight} ${e.cheat ? 'cheat' : ''}`}>
      <div className="when"><span>{e.date}</span></div>
      {e.head && e.weight >= 3 && <div className="head">{e.head}</div>}
      <div>{e.text}</div>
    </div>
  );
}

type Filter = 'all' | 'mine' | 'front';

export function ChronicleScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(150);
  const entries = useQuery<ChronicleView[]>({ q: 'chronicle', limit, mineOnly: filter === 'mine', minWeight: filter === 'front' ? 3 : undefined }, [filter, limit]);
  if (!entries) return <Loading what="Pulling the clippings" />;
  const byYear = new Map<number, ChronicleView[]>();
  for (const e of entries) {
    const y = Number(e.date.split(' ').pop());
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(e);
  }
  return (
    <div>
      <h1>The Chronicle</h1>
      <p className="ink2">The city's record, as far as it reaches you: clippings, obituaries, wedding notices, and the things your own family knows.</p>
      <div className="filters">
        {([['all', 'Everything you know'], ['mine', 'Your family'], ['front', 'Front page']] as [Filter, string][]).map(([k, l]) => (
          <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      {entries.length === 0 && <div className="empty">Nothing yet. The year is young.</div>}
      {[...byYear.entries()].map(([y, list]) => (
        <section key={y}>
          <div className="chron-year">{y}</div>
          <div className="chron">{list.map((e) => <Clip key={e.id} e={e} />)}</div>
        </section>
      ))}
      {entries.length >= limit && <p style={{ marginTop: 20 }}><button className="btn" onClick={() => setLimit(limit + 200)}>Older clippings</button></p>}
    </div>
  );
}
