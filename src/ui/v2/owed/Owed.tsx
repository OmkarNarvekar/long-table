// Who has the player's money, who has lent him some, and what he is keeping under the floor for other people. It is a part of The Ledger:
// it has no page head of its own, and `Owed` is the whole of the tab.
import type { Page } from '../../../sim/v2/named';
import type { owedView } from '../../../sim/v2/owed/owed';
import { Loading, money, typo } from '../../components';
import { Name, PersonRow } from '../../people';
import { Acts, count, Log, Nothing, Section, usePage, W } from '../bits';
import './owed.css';

type V = Page<ReturnType<typeof owedView>>;
const sum = (xs: number[]) => (xs.length ? money(xs.reduce((a, b) => a + b, 0)) : undefined);
export function Owed() {
  const v = usePage<ReturnType<typeof owedView>>('owed') as V | null | undefined;
  if (v === undefined) return <Loading what="Looking under the floor" />;
  if (v === null) return null;
  const r = v.refs;
  return (
    <div className="owed">
      <div className="columns">
        <div>
          <Section title={<W k="oweyou">Who owes you</W>} aside={sum(v.lent.map((l) => l.left))}>
            {v.lent.length ? v.lent.map((l) => r[l.id] && <PersonRow key={l.id} p={r[l.id]} end={money(l.left)} tone={l.late > 0 ? 'blood' : undefined} line={`${l.for_}. ${l.word}${l.late > 1 ? `, by ${count(l.late, 'month')}` : ''}.`}><Acts list={l.acts} refs={r} art="door" /></PersonRow>) : <Nothing>Nobody. Have something to spare, and somebody will come and stand outside.</Nothing>}
          </Section>
        </div>
        <div>
          <Section title={<W k="oweothers">Who you owe</W>} aside={sum(v.owes.map((b) => b.left))}>
            {v.owes.length ? v.owes.map((b) => r[b.id] && <PersonRow key={b.id} p={r[b.id]} end={money(b.left)} tone={b.late > 0 ? 'blood' : undefined} line={<>{typo(b.label)}. {money(b.pays)} a month{b.late ? `, and you’ve missed ${b.late}` : ''}.{b.was !== undefined && r[b.was] ? <> It was <Name p={r[b.was]} /> that you borrowed it from.</> : ''}</>}><Acts list={b.acts} refs={r} art="paper" /></PersonRow>) : <Nothing>Nobody at all.</Nothing>}
            <Acts list={v.acts} refs={r} art="table" />
          </Section>
          <Section title={<W k="owetin">Under the floor</W>} aside={sum(v.tins.map((t) => t.sum - t.short))}>
            {v.tins.length ? v.tins.map((t) => r[t.id] && <PersonRow key={t.id} p={r[t.id]} end={money(t.sum - t.short)} tone={t.short > 0 ? 'blood' : undefined} line={`Since ${t.since}.${t.short > 0 ? ` There's ${money(t.short)} missing.` : ''}`}><p className="owed-told">{typo(`"${t.told}"`)}</p><Acts list={t.acts} refs={r} art="door" /></PersonRow>) : <Nothing>A button, in a tin that was here before you.</Nothing>}
          </Section>
        </div>
      </div>
      {v.log.length > 0 && <Section title="Lately"><Log rows={v.log.map((x) => ({ d: x.d, t: x.t }))} /></Section>}
    </div>
  );
}
