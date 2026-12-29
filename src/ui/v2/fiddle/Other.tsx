// The other ways to make money out of a shop: what each of them gets him, who pays for it, and whoever has agreed a price with him.
import type { fiddleView } from '../../../sim/v2/fiddle/fiddle';
import { Fold, Linked, PersonLink, Portrait, typo } from '../../components';
import { Acts, Gauge, W, type Refs } from '../bits';

type V = ReturnType<typeof fiddleView>;
function Ring({ r, refs }: { r: NonNullable<V['ring']>; refs: Refs }) {
  return <section className="v2-ring">
    <div className="tab-label"><span><W k="fdring">WHOEVER AGREED THE PRICE</W></span><span><W k="fdtrips">{r.trips} {r.trips === 1 ? 'errand' : 'errands'} left this month</W></span></div>
    <p className={r.talk ? 'notice' : 'ink2'}>{typo(r.talk ?? 'Everybody seems to be keeping to it.')}</p>
    <div className="v2-gauges"><Gauge label={<W k="fdeyes">Who has noticed</W>} n={r.eyes} word={`${r.word}.`} tone={r.eyes > 45 ? 'blood' : undefined} /></div>
    <div className="v2-allies">{r.bakers.map((b) => refs[b.id] && <div key={b.id}><Portrait p={refs[b.id]} size={42} /><div><PersonLink p={refs[b.id]} /><div className={`small ${b.found ? 'blood' : 'muted'}`}>{typo(b.shop)}{b.found ? `. ${b.found}` : b.tried.length ? '. Nothing so far' : ''}</div><Acts list={b.acts} refs={refs} art="door" /></div></div>)}</div>
  </section>;
}
export function Other({ v, refs }: { v: V; refs: Refs }) {
  return <div className="v2-other">
    <p className="ink2">There are other things that a shop is good for. They all work, and <W k="fdpays">somebody always pays</W>.</p>
    {v.ring && <Ring r={v.ring} refs={refs} />}
    {v.rows.map((r) => <Fold key={r.key} id={`fd-${r.key}`} title={r.label} aside={r.now ? <b>now</b> : undefined}>
      {r.now && <p className="notice"><Linked text={`${r.now}.`.replace(/\.\.$/, '.')} /></p>}
      <p className="small"><b>What you get</b>: {typo(r.gets.charAt(0).toLowerCase() + r.gets.slice(1))}.<br /><b><W k="fdpays">Who pays</W></b>: {typo(r.pays.charAt(0).toLowerCase() + r.pays.slice(1))}</p>
      <Acts list={r.acts} refs={refs} art="paper" />
    </Fold>)}
  </div>;
}
