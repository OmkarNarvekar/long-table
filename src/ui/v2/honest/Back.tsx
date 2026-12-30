// What there is behind an honest shop: what it brings in, who is looking, what the shop hides, and what is on the licence.
import type { backView } from '../../../sim/v2/honest/back';
import { Hover, money } from '../../components';
import { Licence, Why } from '../../screens/PlaceBooks';
import { Acts, count, Gauge, Nothing, Section, Sub, W, type Refs } from '../bits';
import { Halves, Line } from '../trade/Trade';

export function Back({ b, refs }: { b: NonNullable<ReturnType<typeof backView>>; refs: Refs }) {
  const n = b.now;
  return (
    <Section title={<W k="shopback">Behind the wall</W>} aside={n?.label}>
      {n ? <>
        <Line><>{n.line} {n.dark > 0 ? `Dark for ${count(n.dark, 'more week', 'more weeks')}.` : <>It brings in about {money(n.takes)} a month{n.share ? <>, after <W k="backthird">a third</W> for {n.share}</> : ''}.</>}</></Line>
        <Gauge label={<W k="backheat">Who is looking</W>} n={n.heat} word={n.word} tone={n.heat > 45 ? 'blood' : undefined} />
        <Licence marks={b.marks} hits={b.hits} years={b.years} />
        {(n.cover.length > 0 || n.brings.length > 0) && <Halves>
          <div><Sub aside={`${n.hidden}%`}><W k="backhides">What the shop hides</W></Sub><Why xs={n.cover} /></div>
          <div><Sub><Hover tip="Households that buy in the shop because of what is behind it, or don’t.">What it does to the shop</Hover></Sub>{n.brings.length ? <Why xs={n.brings} unit="" /> : <Nothing>Nothing that you’d notice.</Nothing>}</div>
        </Halves>}
      </> : <><Nothing>There are sacks in it.</Nothing>{b.marks > 0 && <Licence marks={b.marks} hits={b.hits} years={b.years} />}</>}
      <Acts list={b.acts} refs={refs} art="door" wide />
    </Section>
  );
}
