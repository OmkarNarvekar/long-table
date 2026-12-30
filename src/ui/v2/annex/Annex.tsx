// The Annex, on The Department: who comes to see you, what they owe you, what they've written, and what you have on them.
import type { annexView } from '../../../sim/v2/annex/annex';
import { typo } from '../../components';
import { Section, Sub } from '../../kit';
import { PersonCard } from '../../people';
import { Acts, count, W, type Refs } from '../bits';

const Typed = ({ rows }: { rows: { y: number; t: string }[] }) => <ol className="dp-file">{rows.map((l, i) => <li key={i}><time>{l.y}</time><span>{typo(l.t)}</span></li>)}</ol>;
export function Annex({ v, refs }: { v: NonNullable<ReturnType<typeof annexView>>; refs: Refs }) {
  return (
    <Section title={<W k="annex">The Annex</W>} id="law.annex" aside={`since ${v.since}`}>
      <PersonCard p={refs[v.who]} line={v.alive ? v.stands : 'There’s nobody at that number any more'} rows={[
        { k: <W k="annexdoor">Doors they owe</W>, v: v.owed ? count(v.owed, 'door') : 'None' }, v.did ? { k: 'You’ve done', v: count(v.did, 'thing') } : undefined,
      ]} />
      <Acts list={v.acts} refs={refs} art="piers" />
      {v.file.length > 0 && <><Sub><W k="annexfile">What they’ve written</W></Sub><Typed rows={v.file} /></>}
      {v.on.length > 0 && <><Sub><W k="annexon">What you have on them</W></Sub><Typed rows={v.on} /></>}
    </Section>
  );
}
