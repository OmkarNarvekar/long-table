// The page for somebody who practises law: who is on the stairs, who else is in it, a month of it, and what's in the drawer.
import { useEffect } from 'react';
import type { practiceView } from '../../../sim/v2/practice/view';
import { Hover, Loading, money, PersonLink, useNav } from '../../components';
import { PersonCard, PersonRow } from '../../people';
import { Acts, cap, count, Gauge, Nothing, Notice, PageHead, Section, usePage, W } from '../bits';
import { Drawer, Halves, Line, Month, said, Trade, wordsOf } from '../trade/Trade';
import { PracticeFront } from '../trade/windows';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof practiceView>>>>>;
export function ToThePractice() { const nav = useNav(); useEffect(() => nav.go('practice'), []); return <Loading what="Climbing the stairs" />; }

export function V2Practice() {
  const v = usePage<NonNullable<ReturnType<typeof practiceView>>>('practice');
  if (v === undefined) return <Loading what="Climbing the stairs" />;
  if (v === null) return <><PageHead /><Nothing>You don’t practise law.</Nothing></>;
  const m = v.money, f = v.family, r = v.refs, full = (id?: number) => (id !== undefined && r[id] ? `${r[id].first} ${r[id].last}` : 'Somebody');
  return (
    <Trade page="practice" kicker={v.rung.label} line={v.rung.line} log={v.log} waiting={v.waiting.length}
      tip={<>People come up <W k="prstairs">the stairs</W>. What you write for them goes in <W k="prdrawer">the drawer</W>, and one day somebody reads it out.</>}
      notice={v.shut && <Notice tone="law">You can’t practise until {v.shut.y}. It’s about {count(v.shut.left, 'month')}.</Notice>}
      window={(go) => <PracticeFront go={go} p={{ year: v.year, room: v.room, waiting: v.waiting.map((x) => ({ who: full(x.who), about: `${x.label}. ${money(x.fee)}, and will wait ${count(x.left, 'month')}.` })), deals: v.deals.length, phone: f ? `${cap(f.name ?? 'A family')} can ring it at any hour. That’s ${money(f.fee)} a month.` : undefined, clerks: v.clerks.length, shut: !!v.shut, grand: v.name > 65 }} />}
      figures={[
        { k: <W k="prmonth">A month</W>, v: money(m.net), word: `${count(v.waiting.length, 'person', 'people')} waiting, and ${count(v.room, 'chair')}`, tone: m.net < 0 ? 'blood' : undefined },
        { k: <W k="prname">What people say</W>, v: said(v.name), word: v.rung.next ? `Next: ${v.rung.next.charAt(0).toLowerCase()}${v.rung.next.slice(1)}` : 'There’s nobody above you' },
        { k: <W k="prbar">The Bar</W>, v: v.bar > 50 ? 'Asking' : v.bar > 20 ? 'Listening' : 'Quiet', word: wordsOf(v.bar, [[21, 'They think that you’re dull'], [51, 'They’ve heard your name'], [76, 'Somebody has asked for your file'], [101, 'They’ve got a letter ready']]), tone: v.bar > 55 ? 'blood' : undefined },
      ]}
      tabs={{
        today: <>
          <Section title={<W k="prstairs">On the stairs</W>} aside={`${v.waiting.length} of ${count(v.room, 'chair')}`}>
            {v.waiting.length ? <div className="tr-cards">{v.waiting.map((x) => <PersonCard key={x.k} p={r[x.who]} top={x.label} quirk={x.t} open deeds={<Acts list={x.acts} refs={r} art={x.kind === 'case' ? 'court' : 'papers'} />} end={money(x.fee)}
              rows={[...(x.other !== undefined && r[x.other] ? [{ k: 'With', v: <PersonLink p={r[x.other]} /> }] : []), { k: 'Will wait', v: count(x.left, 'month') }]} />)}</div> : <Nothing>There’s nobody on the stairs. You can hear the ovens.</Nothing>}
          </Section>
          {v.cases.length > 0 && <Section title={<W k="prcases">On the court’s list</W>}><div className="tr-cards">{v.cases.map((x) => <PersonCard key={x.k} p={r[x.who]} top={`About ${x.crime}`} open deeds={x.acts.length ? <Acts list={x.acts} refs={r} art="court" /> : undefined} rows={[{ k: 'It’s heard in', v: count(x.days, 'day') }, ...(x.seated ? [{ k: 'Your six', v: x.seated }] : [])]} />)}</div></Section>}
          <Section title="The desk"><Acts list={v.deskActs} refs={r} art="papers" wide /></Section>
        </>,
        people: <>
          {f && <Section title="The telephone" aside={f.name}><PersonCard p={r[f.boss.id]} line={f.inside ? 'Inside, for now.' : undefined} rows={[{ k: <W k="prphone">For it</W>, v: `${money(f.fee)} a month` }, { k: 'Since', v: `${f.since}` }]} open deeds={<Acts list={f.acts} refs={r} art="papers" wide />}>
            <Gauge label={<W k="prfam">What they think of you</W>} n={f.trust} tone={f.trust < 25 ? 'blood' : undefined} word={f.trust > 70 ? 'You’d be asked to sit down' : f.trust > 40 ? 'You’re useful' : 'You’re watched'} />
          </PersonCard></Section>}
          <Halves>
            <Section title={<W k="prclerks">Clerks</W>}>{v.clerks.map((x) => r[x.id] && <PersonRow key={x.id} p={r[x.id]} line={x.craft} />)}{!v.clerks.length && <Nothing>Nobody. You type your own letters.</Nothing>}</Section>
            <Section title={<W k="prfoes">Opposite you</W>}>{v.foes.map((x) => r[x.id] && <PersonRow key={x.id} p={r[x.id]} line={<Hover tip={x.tip}>{x.nature}</Hover>} end={`You ${x.you}, them ${x.them}`} />)}{!v.foes.length && <Nothing>You haven’t sat opposite anybody yet.</Nothing>}</Section>
          </Halves>
        </>,
        money: <Section title={<W k="prmonth">A month of it</W>}><Month left={m.net} rows={[{ k: <><W k="prsmall">Small work</W>, {m.small} of them</>, n: m.smallPay }, m.family > 0 && { k: 'The telephone', n: m.family }, m.bench > 0 && { k: 'Tuesdays, in a robe', n: m.bench }, { k: 'The room', n: -m.rent }, m.wages > 0 && { k: 'Clerks', n: -m.wages }]} /></Section>,
        kept: <>
          <Section title={<W k="prdrawer">The drawer</W>} aside={v.read > 0 ? <W k="prheld">{`Read out ${count(v.read, 'time')}, held ${v.held === v.read ? 'every time' : v.held}`}</W> : undefined}>{v.deals.map((d) => <Deal key={d.k} v={v} d={d} />)}{!v.deals.length && <Nothing>The drawer is empty. It sticks, as well.</Nothing>}</Section>
          {v.past.length > 0 && <Section title="Finished with">{v.past.map((d) => <Deal key={d.k} v={v} d={d} />)}</Section>}
          <Section title={<W k="prtold">Told with the door shut</W>}>{v.told.length ? <div className="tr-cards">{v.told.map((x, i) => <PersonCard key={i} p={r[x.id]} top={`${x.y}`} line={x.by !== undefined && r[x.by] ? <>Told by <PersonLink p={r[x.by]} /></> : undefined} quirk={x.t} deeds={x.acts.length ? <Acts list={x.acts} refs={r} art="papers" /> : undefined} />)}</div> : <Nothing>Nobody has told you anything yet that you’d have to forget.</Nothing>}</Section>
        </>,
      }} />
  );
}
function Deal({ v, d }: { v: V; d: V['deals'][number] }) {
  const a = v.refs[d.who], b = v.refs[d.other], last = d.past[d.past.length - 1];
  return <Drawer title={`${d.label}, for ${a ? `${a.first} ${a.last}` : 'somebody'}${b ? `, with ${b.first} ${b.last}` : ''}`} aside={`${last ? `${last.how}. ` : ''}${d.y}${d.until ? ` to ${d.until}` : ''}`}>
    {d.past.map((x, i) => <Line key={i}>{`${x.how}, ${x.y}.`}</Line>)}{d.clerk && <Line>A clerk wrote it.</Line>}
    <dl className="kv-rows">{d.lines.map((l) => <div key={l.label}><dt>{l.label}{!l.theirs && <> <em>yours</em></>}</dt><dd>{l.t}</dd></div>)}</dl>
  </Drawer>;
}
