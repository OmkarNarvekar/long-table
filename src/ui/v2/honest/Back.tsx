// What there is behind an honest shop: what it brings in, who is looking, what the shop hides, and what is on the licence.
import type { backView } from '../../../sim/v2/honest/back';
import { Hover, money, typo } from '../../components';
import { Licence, Why } from '../../screens/PlaceBooks';
import { Acts, count, Gauge, W, type Refs } from '../bits';

export function Back({ b, refs }: { b: NonNullable<ReturnType<typeof backView>>; refs: Refs }) {
  const n = b.now;
  return (
    <div className="v2-back">
      <div className="tab-label"><span><W k="shopback">THE BACK</W></span>{n && <span>{n.label}</span>}</div>
      {n ? <>
        <p className="ink2">{typo(n.line)} {n.dark > 0 ? <b>Dark for {count(n.dark, 'more week', 'more weeks')}.</b> : <>It brings in about <b>{money(n.takes)}</b> a month{n.share ? <>, after <W k="backthird">a third</W> for {n.share}</> : ''}.</>}</p>
        <div className="v2-gauges"><Gauge label={<W k="backheat">Who is looking</W>} n={n.heat} word={`${n.word}.`} tone={n.heat > 45 ? 'blood' : undefined} /></div>
        <Licence marks={b.marks} hits={b.hits} years={b.years} />
        {(n.cover.length > 0 || n.brings.length > 0) && <div className="columns"><div>
          <div className="small muted"><W k="backhides">What the shop hides</W>: {n.hidden}%</div><Why xs={n.cover} />
        </div><div>
          <div className="small muted"><Hover tip="Households that buy in the shop because of what is behind it, or don't."><span>What it does to the shop</span></Hover></div>{n.brings.length ? <Why xs={n.brings} unit="" /> : <p className="small muted">Nothing that you'd notice.</p>}
        </div></div>}
      </> : <>
        <p className="ink2">There are sacks in it.</p>
        {b.marks > 0 && <Licence marks={b.marks} hits={b.hits} years={b.years} />}
      </>}
      <Acts list={b.acts} refs={refs} art="door" />
    </div>
  );
}
