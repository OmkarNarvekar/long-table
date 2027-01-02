// Your people inside the system: six ladders with everybody you have standing on them, and the one you've chosen beside what can be done for him and
// what he can do for you. It is a tab of Seats of Power, in both editions. What the lists hold is worked out in sim/placed/view.ts.
import { useEffect, useState } from 'react';
import type { PlacedFor, PlacedLadder, PlacedMan, PlacedView } from '../../sim/placed/view';
import { Hover, Linked, Loading, money, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { Gauge, Nothing, Notice, Section, Strip } from '../kit';
import { Face, Name, PersonCard, PickPeople } from '../people';
import { chanceOf } from '../sheet';
import { Choices } from './Desk';
import './placed.css';

const FROM: Record<PlacedFor['from'], { label: string; tip: string }> = {
  family: { label: 'Your family', tip: 'Blood, and whoever has married it. They’ll stay yours longer than anybody, and it’s the first thing that anybody asks about.' },
  friend: { label: 'Your friends', tip: 'They’ll do it because it’s you.' },
  crew: { label: 'Your own men', tip: 'They need clean hands and a clean sheet. Going into anything but the unions means leaving the outfit, and a man who has sworn can’t.' },
  known: { label: 'People who think well of you', tip: 'They like you, or they owe you. Some of them are in already, and would take a hand.' },
  street: { label: 'Looking for a start', tip: 'They’re bright, they’re young, and nobody has ever asked them what they’d like to be. They’ll know who did.' },
};
const ORDER = ['family', 'friend', 'crew', 'known', 'street'] as const;

/** One ladder: the top rung at the top, and everybody standing where he has got to. */
function Ladder({ l, men, on, pick }: { l: PlacedLadder; men: Map<number, PlacedMan>; on?: number; pick: (id: number) => void }) {
  return (
    <section className={`pl-l${l.hold.n ? ' mine' : ''}`} aria-label={l.label}>
      <h3><Hover tip={<><h5>{l.label}</h5><div>{typo(l.tip)}</div></>}>{typo(l.label)}</Hover></h3>
      <p className="pl-l-hold"><Hover tip={<><h5>{typo(l.hold.label)}</h5><div>{typo(l.hold.tip)}</div></>}>{l.hold.label}</Hover></p>
      <ol>
        {[...l.rungs].reverse().map((r) => (
          <li key={r.name} className={r.men.length ? 'pl-held' : ''}>
            {r.men.length > 0 && <div className="pl-on">{r.men.map((id) => { const m = men.get(id); return m && <Face key={id} p={m.ref} size="s" name="first" on={on === id} onPick={() => pick(id)} />; })}</div>}
            <div className="pl-rung"><Hover tip={<><h5>{r.name}</h5>{r.seat && <div>{r.who ? <>An office. <Name p={r.who} quiet /> has it now.</> : 'An office, with a name on the door. It’s on the board with the others.'}</div>}<div>{r.years >= 90 ? 'There’s nothing over it.' : typo(`About ${r.years < 1 ? 'half a year' : r.years === 1 ? 'a year' : `${r.years} years`} here before a name can go up for the next.`)}</div></>}>{r.name}</Hover></div>
          </li>
        ))}
      </ol>
      {l.club.on ? <p className="pl-l-club"><Hover tip="They meet on the first Thursday. Nobody who’s in it is remarked on so much, and nobody forgets so fast who else is.">A society</Hover></p> : null}
    </section>
  );
}

function About({ m, shut }: { m: PlacedMan; shut?: string }) {
  const [tab, setTab] = useState<'help' | 'ask' | 'log'>('help'), n = m.next;
  useEffect(() => setTab('help'), [m.ref.id]);
  return (
    <div className="dk open yours pl-about">
      <PersonCard p={m.ref} open lead top={m.ladder} line={typo(`${m.is[0].toUpperCase()}${m.is.slice(1)} since ${m.since} · ${m.tie}`)}
        flag={n?.line.startsWith('On the list') ? <><b><T k="thelist">On a list</T></b><span>{typo(n.line.slice(13))}</span></> : undefined}
        deeds={<div className="desk-tabs dk-tabs">{(['help', 'ask', 'log'] as const).map((k) => <button key={k} type="button" className={`btn${tab === k ? ' on' : ''}`} aria-expanded={tab === k} onClick={() => setTab(k)}>{k === 'help' ? 'Help' : k === 'ask' ? 'Ask' : 'So far'}</button>)}</div>}>
        <Gauge label="Record" n={m.record.n} word={m.record.word} tip="What their own people think of their work. It’s what gets a name on a list, and up it. Going up a rung starts a new one." />
        <Gauge label="Yours" n={m.yours.n} word={m.yours.word} tip="What they feel they owe you, with blood and friendship counted in. It wears off a little every month, and faster the higher they get. Under 30 they stop counting as yours, and an office they hold stops counting with them." />
        <Gauge label="Talk" n={m.talk.n} word={m.talk.word} tone={m.talk.n >= 38 ? 'blood' : undefined} mark={38} tip="How many have noticed whose they are. It hurts them on a list, and past the mark two men may come round with a ledger. It dies down by itself when you leave them alone." />
        <Gauge label="To be found" n={m.bent.n} word={m.bent.word} tone={m.bent.n >= 45 ? 'blood' : undefined} tip="What they’ve done for you that could be read out at a hearing. Nobody forgets this one. If there ever is a hearing, it’s what they go by." />
        {n && <p className="dk-note">{n.line.startsWith('On the list') ? typo(`To be ${n.is}.`) : typo(n.line)}{n.odds !== undefined && <> <Hover tip={<><h5>{typo(`To be ${n.is}`)}</h5><ul className="pl-why">{n.causes.map((c) => <li key={c.label} className={c.n < 0 ? 'blood' : ''}><span>{typo(c.label)}</span><b>{c.n > 0 ? '+' : '−'}{Math.round(Math.abs(c.n) * 100)}</b></li>)}</ul><div className="muted">About {Math.round(n.odds * 100)} in 100, as things stand.</div></>}>{`It’s ${chanceOf(n.odds)}`}</Hover>.</>}</p>}
        {m.behind && <p className="dk-note"><Name p={m.behind} quiet /> held the door.</p>}
      </PersonCard>
      <div className="dk-does">
        {shut ? <Nothing>{shut}</Nothing> : tab === 'log' ? <ul className="dp-dated">{m.log.map((l, i) => <li key={i}><span><Linked text={l.text} /></span><time>{l.when}</time></li>)}</ul>
          : <Choices key={`${m.ref.id}${tab}`} list={tab === 'help' ? m.help : m.ask} seat={m.ref.id} title={`${m.ref.first} ${m.ref.last}`} cmd="placed" />}
      </div>
    </div>
  );
}

/** Who could go in, and how. It's only looked up when it's wanted. */
function PutIn({ first, full }: { first?: number; full?: string }) {
  const list = useQuery<PlacedFor[]>({ q: 'placedfor' }), [at, setAt] = useState<number | undefined>(first);
  useEffect(() => { if (first !== undefined) setAt(first); }, [first]);
  if (!list) return <Loading what="Asking around" />;
  if (!list.length) return <Nothing>Nobody you know is looking for that kind of work this month.</Nothing>;
  const x = list.find((y) => y.ref.id === at);
  return (
    <>
      {full && <Notice tone="calm">{full}</Notice>}
      <div className="pl-in">
        <div className="pl-who">{ORDER.map((k) => { const here = list.filter((y) => y.from === k); return here.length > 0 && <div key={k}><h4 className="sub"><span><Hover tip={<><h5>{FROM[k].label}</h5><div>{FROM[k].tip}</div></>}>{FROM[k].label}</Hover></span></h4><PickPeople label={FROM[k].label} on={at} onPick={setAt} list={here.map((y) => ({ p: y.ref, line: y.line, note: k === 'street' ? (y.what.startsWith('from your') ? undefined : y.what.replace(', looking for a start', '')) : y.what }))} /></div>; })}</div>
        <div className="pl-where">{x ? <><h4 className="sub"><span><Hover tip="By the front door it’s free, and it can go wrong. Money always works, and people notice. Or somebody of yours who’s in already holds the door. The Irish got the police like that, one cousin at a time.">{typo(`Where ${x.ref.first} could go`)}</Hover></span></h4><Choices key={x.ref.id} list={x.choices} seat={x.ref.id} title={`${x.ref.first} ${x.ref.last}`} cmd="placed" /></> : <Nothing>Choose somebody first.</Nothing>}</div>
      </div>
    </>
  );
}

export function PlacedScreen() {
  const nav = useNav(), v = useQuery<PlacedView>({ q: 'placed' }), [at, setAt] = useState<number>(), [want, setWant] = useState<number>();
  // a link from somebody's file leads to him
  useEffect(() => { const i = nav.spot?.findIndex((s) => s.startsWith('who-')) ?? -1; if (i < 0) return; const id = Number(nav.spot!.splice(i, 1)[0].slice(4)); setAt(id); setWant(id); }, [nav.spot]);
  if (!v) return <Loading what="Looking them up" />;
  const men = new Map(v.men.map((m) => [m.ref.id, m])), m = men.get(at ?? -1) ?? v.men[0], clubs = v.ladders.flatMap((l) => (l.club.choice && l.hold.n >= 3 ? [{ ...l.club.choice, label: `${l.club.choice.label.replace('for them', 'for')} ${l.label.toLowerCase()}` }] : []));
  return (
    <>
      {v.men.length > 0 && <Strip items={[
        { k: 'Inside', v: v.men.length, word: 'of 14', tip: 'How many of yours are on a ladder. Fourteen is as many as one person can look after.' },
        { k: 'Worth', v: v.ease, tip: 'What they do without being asked. Every month you’re looked at a little less, and the higher they are the less it is. Only the ones who are still yours count.' },
        (v.pays > 0 || v.dues > 0) && { k: 'In money', v: `${money(v.pays - v.dues)} a month`, tip: 'The pay from jobs that nobody does, less what the societies cost.' },
      ]} />}
      <div className="pl-ladders">{v.ladders.map((l) => <Ladder key={l.key} l={l} men={men} on={m?.ref.id} pick={(id) => { setAt(id); if (window.innerWidth < 761) window.setTimeout(() => document.querySelector('.pl-about')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }} />)}</div>
      {m && <About m={m} shut={v.shut} />}
      {clubs.length > 0 && !v.shut && <Section title="A society" tip="A hall over a furniture shop, with a flag and a burial fund. Everybody in it has a reason to know you. They’re talked about less, and they forget more slowly."><Choices list={clubs} title="The society" cmd="placed" /></Section>}
      <Section title="Put somebody in" id="seats.putin" tip="Anybody you know can go: a cousin, a friend, a boy from the next street, one of your own with a clean sheet. They start at the bottom. The first is the hard one, and then that one holds the door for the next.">
        {v.shut ? <Nothing>{v.shut}</Nothing> : <PutIn first={want !== undefined && !men.has(want) ? want : undefined} full={v.full} />}
      </Section>
      {v.gone.length > 0 && <Section title="No longer inside"><ul className="dp-dated">{v.gone.map((g) => <li key={g.ref.id}><span><Name p={g.ref} quiet />{typo(` ${g.line}`)}</span><time>{g.when}</time></li>)}</ul></Section>}
    </>
  );
}
