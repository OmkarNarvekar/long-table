// The wars that are over: all of them, by the decade, and a page for each one (data from sim/warpast.ts).
import { useState, type ReactNode } from 'react';
import type { PastDead, PastSide, PastWarsView, PastWarView, WarLine } from '../../sim/warpast';
import type { PersonRef } from '../../sim/viewtypes';
import { Fold, Hover, Loading, money, typo } from '../components';
import { useQuery } from '../hooks';
import { Nothing, Section, Seg, Sub } from '../kit';
import { Name, PersonRow } from '../people';
import '../war.css';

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
    out.push(typo(rest.slice(0, at)), <Name key={k++} p={hit} quiet />);
    rest = rest.slice(at + nameOf(hit).length);
  }
  return <>{out}</>;
}
const Lines = ({ rows }: { rows: WarLine[] }) => <>{rows.map((l, i) => <p key={i} className="war-told"><span><Line l={l} /></span>{l.date && <i>{l.date}</i>}</p>)}</>;
const Clip = ({ text }: { text?: string }) => (text ? <blockquote className="war-clip"><i>From the paper that week</i>{typo(text)}</blockquote> : null);

export function PastWars({ open: given, setOpen: give }: { open?: number; setOpen?: (id?: number) => void } = {}) {
  const [own, setOwn] = useState<number>(), open = give ? given : own, setOpen = give ?? setOwn;
  const [who, setWho] = useState<'ours' | 'all'>('all');
  const v = useQuery<PastWarsView>({ q: 'pastwars' });
  if (open !== undefined) return <OneWar id={open} back={() => setOpen(undefined)} />;
  if (!v) return <Loading what="Finding the old clippings" />;
  const ours = v.rows.filter((r) => r.ours).length, rows = who === 'ours' && ours ? v.rows.filter((r) => r.ours) : v.rows;
  const tens = new Map<string, typeof rows>(); for (const r of rows) { const d = `${r.years.slice(0, 3)}0s`; tens.set(d, [...(tens.get(d) ?? []), r]); }
  return (
    <Section title="Wars that ended" aside={rows.length || undefined}>
      {v.rows.length === 0 && <Nothing>No war has ended yet.</Nothing>}
      {ours > 0 && ours < v.rows.length && <Seg label="Whose wars" on={who} set={setWho} list={[{ k: 'all', l: 'The whole city' }, { k: 'ours', l: 'Yours' }]} />}
      {[...tens].map(([d, xs]) => <div key={d} className="war-ten"><Sub>{d}</Sub><div>{xs.map((r) => (
        <Hover key={r.id} as="div" className="plain-tip" tip={<><h5>{typo(r.name)}</h5><div>{cap(typo(r.a))} against {typo(r.b)}. {typo(r.result)}</div></>}>
          <button type="button" className={`war-past${r.ours ? ' ours' : ''}`} onClick={() => setOpen(r.id)}>
            <span className="yr">{r.years}</span><b>{typo(r.name)}</b><span className="end">{r.dead ? `${r.dead} dead` : ''}</span>
          </button>
        </Hover>))}</div></div>)}
    </Section>
  );
}

function OneWar({ id, back }: { id: number; back: () => void }) {
  const v = useQuery<PastWarView>({ q: 'pastwar', id }, [id]);
  if (!v) return <Loading what="Finding the old clippings" />;
  const [a, b] = v.sides, came = v.seats.length + v.feuds.length + v.ground.length + v.after.length;
  const was = (k: string, f: (s: PastSide) => [number, number] | undefined, cash = false) => { const xs = [f(a), f(b)], n = (x: number) => (cash ? money(x) : x); return xs.some(Boolean) && <tr><th>{k}</th>{xs.map((x, i) => <td key={i}>{x ? <>{n(x[0])} <span aria-label="then">›</span> <b>{n(x[1])}</b></> : 'nobody knows'}</td>)}</tr>; };
  return (
    <div className="war-one">
      <button type="button" className="plink" onClick={back}>All the past wars</button>
      <h2>{typo(v.name)}</h2>
      <p className="ink2">{v.when}. It lasted {v.length}.</p>
      <table className="war-sum">
        <thead><tr><td />{v.sides.map((s, i) => <th key={i} className={s.ours ? 'ours' : ''}>{cap(typo(s.name))}<span>{s.won ? 'Came out ahead' : s.now ? cap(typo(s.now)) : ''}</span></th>)}</tr></thead>
        <tbody>
          <tr><th>Dead</th>{v.sides.map((s, i) => <td key={i}><b>{s.dead}</b>{s.leaders > 0 && <span className="blood">, {s.leaders} from the top</span>}</td>)}</tr>
          {was('Men', (s) => s.men)}{was('Places', (s) => s.places)}{was('Money', (s) => s.cash, true)}
        </tbody>
      </table>
      <Section title="What it was over"><Lines rows={v.cause} /><Clip text={v.opening} /></Section>
      {v.players.length > 0 && <Section title="Who counted"><div className="columns war-pairs">{v.players.map((p, i) => <PersonRow key={i} p={p.ref} quiet note={p.side} line={<Line l={p.what} />} />)}</div></Section>}
      {a.dead + b.dead > 0 && <Section title="The dead"><div className="columns">{v.sides.map((s, i) => <div key={i}><Sub>{cap(typo(s.name))}</Sub>{s.fallen.map((d) => <Dead key={d.ref.id} d={d} />)}{s.dead === 0 && <Nothing>Nobody.</Nothing>}{s.unnamed > 0 && <Nothing>{`${s.unnamed} more, with no name kept.`}</Nothing>}</div>)}</div></Section>}
      <Section title="How it ended"><Lines rows={v.end} /><Clip text={v.closing} /></Section>
      {came > 0 && <Section title="What came of it"><Lines rows={[...v.seats, ...v.feuds, ...v.ground, ...v.after]} /></Section>}
      {v.diary.length > 0 && <Fold id="pw-diary" title="Month by month" shut aside={v.diary.length}><Lines rows={v.diary} /></Fold>}
      {v.gaps.map((g, i) => <Nothing key={i}>{g}</Nothing>)}
    </div>
  );
}
const Dead = ({ d }: { d: PastDead }) => <PersonRow p={d.ref} quiet face={d.top} note={d.rank} end={d.date} line={<>{cap(typo(d.how))}. {d.by && <Line l={d.by} />}</>} />;
