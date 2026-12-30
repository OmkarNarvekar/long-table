// The page for somebody who keeps other people's books: the shelf, whose it is, a month of it, and what he knows.
import { useEffect } from 'react';
import type { booksView } from '../../../sim/v2/books/view';
import { Loading, money, PersonLink, useNav } from '../../components';
import { PersonCard, PersonRow } from '../../people';
import { Acts, cap, count, Gauge, Nothing, Notice, PageHead, Section, Sub, usePage, W } from '../bits';
import { Halves, Line, Month, said, Trade, wordsOf, Years } from '../trade/Trade';
import { BooksFront } from '../trade/windows';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof booksView>>>>>;
type Client = V['clients'][number];
export function ToTheBooks() { const nav = useNav(); useEffect(() => nav.go('books'), []); return <Loading what="Climbing the stairs" />; }

const doubtWord = (n: number) => wordsOf(n, [[16, 'He thinks of you as tidy'], [41, 'He has noticed you'], [71, 'He reads yours with his coat off'], [101, 'He has a drawer with your name on it']]);
export function V2Books() {
  const v = usePage<NonNullable<ReturnType<typeof booksView>>>('books');
  if (v === undefined) return <Loading what="Climbing the stairs" />;
  if (v === null) return <><PageHead /><Nothing>You don’t keep anybody’s books.</Nothing></>;
  const odd = v.clients.filter((k) => k.odd), m = v.money, f = v.family;
  return (
    <Trade page="books" kicker={v.rung.label} line={v.rung.line} log={v.log}
      tip={<>They bring you their <W k="bkclients">boxes</W>. When <W k="bkodd">something doesn’t add up</W>, you sit down with it at night, and you say a name.</>}
      window={(go) => <BooksFront go={go} b={{ sign: 'Bookkeeper', year: v.year, room: v.room, clients: v.clients.map((k) => ({ firm: cap(k.firm), odd: k.odd?.t })), clerks: v.clerks.length, doubt: v.doubt, doubtWord: `${doubtWord(v.doubt)}.`, bag: f?.drop || undefined }} />}
      figures={[
        { k: <W k="bkmonth">A month</W>, v: money(m.net), word: `${count(v.clients.length, 'client')}, and room for ${v.room}`, tone: m.net < 0 ? 'blood' : undefined },
        { k: <W k="bkname">What people say</W>, v: said(v.name), word: v.rung.next ? `Next: ${v.rung.next.charAt(0).toLowerCase()}${v.rung.next.slice(1)}` : 'There’s nobody above you' },
        { k: <W k="bkdoubt">The tax man</W>, v: v.doubt > 50 ? 'Wonders' : v.doubt > 15 ? 'Has noticed' : 'Isn’t curious', word: doubtWord(v.doubt), tone: v.doubt > 50 ? 'blood' : undefined },
      ]}
      tabs={{
        today: <>
          <Section title={<W k="bkodd">Doesn’t add up</W>} aside={odd.length ? count(odd.length, 'box', 'boxes') : undefined}>{odd.length ? <Cards v={v} list={odd} /> : <Nothing>Everything on the shelf adds up, as far as anybody knows.</Nothing>}</Section>
          <Section title="The desk"><Acts list={v.deskActs} refs={v.refs} art="papers" wide /></Section>
        </>,
        people: <>
          <Section title={<W k="bkclients">Whose books</W>} aside={<W k="bkshelf">{`${v.clients.length} of ${v.room}`}</W>}><Cards v={v} list={v.clients.filter((k) => !k.odd)} /></Section>
          <Section title={<W k="bkclerks">Clerks</W>}>{v.clerks.map((x) => v.refs[x.id] && <PersonRow key={x.id} p={v.refs[x.id]} line={x.craft} />)}{!v.clerks.length && <Nothing>Nobody. It’s a quiet room.</Nothing>}</Section>
        </>,
        money: <>
          <Section title={<W k="bkmonth">A month of it</W>}><Month left={m.net} rows={[{ k: 'Your clients', n: m.fees }, { k: <><W k="bksmall">Small books</W>, {m.small} of them</>, n: m.smallPay }, m.board > 0 && { k: 'The bank’s chair', n: m.board }, { k: 'The room', n: -m.rent }, m.wages > 0 && { k: 'Clerks', n: -m.wages }]} /></Section>
          {f && <Theirs v={v} f={f} />}
        </>,
        kept: <Kept v={v} />,
      }} />
  );
}
const Cards = ({ v, list }: { v: V; list: Client[] }) => <div className="tr-cards">{list.map((k) => (
  <PersonCard key={k.k} p={v.refs[k.owner.id]} top={k.family ? 'The family’s own' : cap(k.what)} name={cap(k.firm)} line={v.refs[k.owner.id] && <PersonLink p={v.refs[k.owner.id]} />} flag={k.odd ? `${count(k.odd.left, 'month')} before they give up on you` : undefined} soon={!!k.odd && k.odd.left < 2} quirk={k.odd?.t}
    open={!!k.odd} deeds={k.acts.length ? <Acts list={k.acts} refs={v.refs} art="papers" /> : undefined}
    rows={[{ k: 'Pays you', v: `${money(k.fee)} a month` }, { k: <W k="bktrust">Trusts you</W>, v: k.trust >= 80 ? 'With anything' : k.trust >= 55 ? 'With most things' : k.trust >= 30 ? 'With the books' : 'Counts it after you' }, { k: 'Since', v: `${k.since}` }]} />
))}</div>;

function Theirs({ v, f }: { v: V; f: NonNullable<V['family']> }) {
  return <Section title="Their money" aside={f.name}>
    {!!f.drop && <Notice>There’s {money(f.drop)} in a laundry bag under your desk. It has to be in somebody’s name.</Notice>}
    <Halves>
      <PersonCard p={v.refs[f.boss.id]} open deeds={<Acts list={f.acts} refs={v.refs} art="money" />} rows={[{ k: <W k="bkhid">You’ve put away</W>, v: money(f.total) }, ...(f.kept ? [{ k: <W k="bkkept">What stuck</W>, v: money(f.kept), tone: 'blood' as const }] : [])]}>
        <Gauge label={<W k="bkfam">What they think of you</W>} n={f.trust} tone={f.trust < 25 ? 'blood' : undefined} word={f.trust > 70 ? 'You’d be missed' : f.trust > 40 ? 'You’re useful' : 'You’re watched'} />
      </PersonCard>
      <div><Sub><W k="bkpots">Whose name it’s in</W></Sub>{f.pots.map((x, i) => v.refs[x.id] && <PersonRow key={i} p={v.refs[x.id]} line={`${x.what}, since ${x.y}`} end={money(x.n)} />)}{!f.pots.length && <Nothing>Nobody yet. Find somebody who never had any.</Nothing>}</div>
    </Halves>
  </Section>;
}
function Kept({ v }: { v: V }) {
  return <>
    <Section title={<W k="bkknown">The other book</W>} aside={v.known.length ? 'Each good for one thing, once' : undefined}>
      {v.known.length ? <div className="tr-cards">{v.known.map((x, i) => <PersonCard key={i} p={v.refs[x.id]} top={`${cap(x.firm)}, ${x.y}`} quirk={x.t} line={x.dead ? 'Dead. It doesn’t matter now.' : undefined} dim={x.dead} deeds={x.acts.length ? <Acts list={x.acts} refs={v.refs} art="papers" /> : undefined} />)}</div> : <Nothing>There’s nothing in it. When you catch somebody, you can write it here and say nothing.</Nothing>}
    </Section>
    <Section title={<W k="bksigned">Your name on it</W>}>
      {v.tricks.length > 0 && <Line><><W k="bktricks">He knows to look for</W> {v.tricks.join(', ')}.</></Line>}
      {v.signed.length ? <Years rows={v.signed.map((x) => ({ y: x.y, bad: x.read, t: `${cap(x.firm)} had ${money(x.n)} that it never made.${x.read ? ' Somebody has read this one.' : ''}` }))} /> : <Nothing>There isn’t a page in the city with your name on it that isn’t so.</Nothing>}
      <Acts list={v.signedActs} refs={v.refs} art="papers" wide />
    </Section>
    {v.best > 0 && <Section title={<W k="bkrun">Read right</W>}><Line>{`${v.run} in a row. Your best is ${v.best}.`}</Line></Section>}
  </>;
}
