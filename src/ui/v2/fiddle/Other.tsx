// The other ways to make money out of a shop: what each of them gets him, who pays for it, and whoever has agreed a price with him.
import type { fiddleView } from '../../../sim/v2/fiddle/fiddle';
import { Linked } from '../../components';
import { PersonCard } from '../../people';
import { Acts, cap, Gauge, KV, Notice, Section, W, type Refs } from '../bits';
import { Drawer, Line } from '../trade/Trade';

type V = ReturnType<typeof fiddleView>;
const Ring = ({ r, refs }: { r: NonNullable<V['ring']>; refs: Refs }) => (
  <Section title={<W k="fdring">The agreed price</W>} aside={<W k="fdtrips">{`${r.trips} ${r.trips === 1 ? 'errand' : 'errands'} left`}</W>}>
    {r.talk ? <Notice>{r.talk}</Notice> : <Line>Everybody seems to be keeping to it.</Line>}
    <Gauge label={<W k="fdeyes">Who has noticed</W>} n={r.eyes} word={r.word} tone={r.eyes > 45 ? 'blood' : undefined} />
    <div className="tr-cards">{r.bakers.map((b) => refs[b.id] && <PersonCard key={b.id} p={refs[b.id]} line={b.shop} flag={b.found || undefined} quirk={!b.found && b.tried.length ? 'Nothing so far.' : undefined} deeds={b.acts.length ? <Acts list={b.acts} refs={refs} art="door" /> : undefined} />)}</div>
  </Section>
);
export function Other({ v, refs }: { v: V; refs: Refs }) {
  return <>
    {v.ring && <Ring r={v.ring} refs={refs} />}
    <Section title={<W k="fdpays">Other ways</W>}>
      {v.rows.map((r) => <Drawer key={r.key} title={r.label} aside={r.now ? 'Now' : undefined} open={!!r.now}>
        {r.now && <Notice><Linked text={`${r.now}.`.replace(/\.\.$/, '.')} /></Notice>}
        <KV rows={[{ k: 'What you get', v: cap(r.gets) }, { k: 'Who pays', v: cap(r.pays) }]} />
        <Acts list={r.acts} refs={refs} art="paper" wide />
      </Drawer>)}
    </Section>
  </>;
}
