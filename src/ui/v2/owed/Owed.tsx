// Who owes whom, and what's under the floor.
import type { owedView } from '../../../sim/v2/owed/owed';
import type { Page } from '../../../sim/v2/named';
import { Loading, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, count, Log, usePage, W } from '../bits';
import type { ReactNode } from 'react';

type V = Page<ReturnType<typeof owedView>>;
const Row = ({ v, id, line, sum, low, children }: { v: V; id: number; line: ReactNode; sum: ReactNode; low?: boolean; children?: ReactNode }) => (v.refs[id] ? <article className="ow-row"><Portrait p={v.refs[id]} size={54} /><div><div className="ow-head"><PersonLink p={v.refs[id]} /><b>{sum}</b></div><div className={`small ${low ? 'blood' : 'muted'}`}>{line}</div>{children}</div></article> : null);
export function Owed() {
  const v = usePage<ReturnType<typeof owedView>>('owed'); if (!v) return <Loading what="Looking under the floor" />;
  return <div className="v2-owed">
    <div className="tab-label"><span><W k="oweyou">WHO OWES YOU</W></span></div>
    {v.lent.length ? v.lent.map((l) => <Row key={l.id} v={v} id={l.id} sum={money(l.left)} low={l.late > 0} line={<>{typo(l.for_)}. {l.word}{l.late > 1 ? `, by ${count(l.late, 'month', 'months')}` : ''}.</>}><Acts list={l.acts} refs={v.refs} art="door" /></Row>) : <p className="muted">Nobody. When you've got something to spare, people will know, and somebody will come and stand outside.</p>}
    <div className="tab-label"><span><W k="oweothers">WHO YOU OWE</W></span></div>
    {v.owes.length ? v.owes.map((b) => <Row key={b.id} v={v} id={b.id} sum={money(b.left)} low={b.late > 0} line={<>{b.label}. {money(b.pays)} a month{b.late ? `, and you've missed ${b.late}` : ''}.{b.was !== undefined && v.refs[b.was] ? <> It was <PersonLink p={v.refs[b.was]} /> that you borrowed it from.</> : ''}</>}><Acts list={b.acts} refs={v.refs} art="paper" /></Row>) : <p className="muted">Nobody at all.</p>}
    <Acts list={v.acts} refs={v.refs} art="table" />
    <div className="tab-label"><span><W k="owetin">UNDER THE FLOOR</W></span></div>
    {v.tins.length ? v.tins.map((t) => <Row key={t.id} v={v} id={t.id} sum={money(t.sum - t.short)} low={t.short > 0} line={<>Since {t.since}.{t.short > 0 ? ` There's ${money(t.short)} missing.` : ''}</>}><p className="ow-told">"{typo(t.told)}"</p><Acts list={t.acts} refs={v.refs} art="door" /></Row>) : <p className="muted">A button, in a tin that was here before you.</p>}
    {v.log.length > 0 && <Log rows={v.log.map((x) => ({ d: x.d, t: x.t }))} />}
  </div>;
}
