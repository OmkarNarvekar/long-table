// The top of the ladder and the bottom of it: who can name him (on The Work), his own chair (`OwnChair`, for The Family and The Chairs), and what is left when he has lost it (on The Day).
import type { chairsView } from '../../sim/v2/chairs/page';
import type { dayView } from '../../sim/v2/day/page';
import type { workView } from '../../sim/v2/workpage';
import { sim } from '../client';
import { Hover, Linked, money, typo } from '../components';
import { Face, Name, Names, PersonCard, PersonRow } from '../people';
import { Acts, cap, count, Gauge, Log, Section, Sub, type usePage, W } from './bits';
import './high.css';

type Of<F extends (...a: never[]) => unknown> = NonNullable<ReturnType<typeof usePage<ReturnType<F>>>>;
type Work = Of<typeof workView>;
type Chairs = Of<typeof chairsView>;
type Day = Of<typeof dayView>;

/** The steps between a man in a room at the precinct and the player, with how far the police have climbed. */
export function Ladders({ v }: { v: Work }) {
  if (!v.ladders.length) return null; const r = v.refs;
  return <Section title={<W k="ladder">Who can name you</W>} tone="blood" aside={v.ladders.length > 1 ? count(v.ladders.length, 'job') : undefined}>
    {v.ladders.map((l) => { const man = r[l.rungs[l.at]]; return <article key={l.id} className="desk hi-ladder">
      <header><div><h3 className="n">{typo(cap(l.label))}</h3><div className="hi-where">{l.hood}. They’ll ask again in {count(l.days, 'day')}.{l.held > 0 && ` ${man?.sex === 'f' ? 'She' : 'He'} has kept quiet ${l.held === 1 ? 'once' : 'twice'}.`}</div></div></header>
      <div className="hi-rungs">{l.rungs.map((id, i) => r[id] && <Face key={id} p={r[id]} name="full" on={i === l.at} gone={i < l.at} note={i < l.at ? 'has said a name' : i === l.at ? 'is being asked' : 'could be next'} />)}{sim.latest?.player && <Face p={sim.latest.player} name="You" />}</div>
      <Gauge label={<W k="willhesay">Will {man?.sex === 'f' ? 'she' : 'he'} say it</W>} n={l.n * 2} tone="law" word={l.word} />
      <Log rows={l.log} />
      <Acts wide list={l.acts} refs={r} art="alley" />
    </article>; })}
  </Section>;
}

/** What the family is for and who is behind it, or, for a capo, what the man above him wants and who he keeps to himself. Given the page
 *  of The Chairs, or anything that carries its `own` and `refs`. */
export function OwnChair({ v, id = 'own', backers = true }: { v: Pick<Chairs, 'own' | 'refs'>; id?: string; /** The capos, and how far behind him each one is. The Family says it on their own cards. */ backers?: boolean }) {
  const o = v.own; if (!o) return null; const l = o.line, k = o.cap, r = v.refs, boss = k?.boss !== undefined ? r[k.boss] : undefined;
  return <Section id={id} title={<W k="ownchair">Your own chair</W>}>
    {l && <>
      <div className="columns">
        <div>
          <Sub><W k="myline">What the family is for</W></Sub>
          {l.now ? <p className="hi-line"><b>{typo(l.now.label)}</b>, for {l.now.months < 1 ? 'less than a month' : count(l.now.months, 'month')}. {typo(l.now.tip)}</p> : <p className="nothing">You haven’t said. They’re all doing whatever they like.</p>}
          {l.now?.size !== undefined && <Gauge label={<W k="shrunk">{`What’s left of ${l.now.name}`}</W>} n={l.now.size} tone="blood" word={l.now.hits ? `${count(l.now.hits, 'job')}, ${money(l.now.took)}` : `${l.now.size} in 100`} />}
        </div>
        <Acts list={l.acts} refs={r} art="envelope" />
      </div>
      {backers && <><Sub><W k="behind">Are they behind you</W></Sub>
      {l.caps.length === 0 ? <p className="nothing">You haven’t got any capos.</p> : <div className="v2-grid">{l.caps.map((c) => <PersonCard key={c.id} p={r[c.id]} line={count(c.men, 'man', 'men')} quirk={c.wants} deeds={c.acts.length > 0 && <Acts list={c.acts} refs={r} art="envelope" />} press="Bring round"><Gauge label="Behind you" n={c.n} word={c.word} /></PersonCard>)}</div>}</>}
    </>}
    {k && <div className="columns">
      <div>
        <Sub><W k="above">The man above you</W></Sub>
        {boss && <PersonRow p={boss} line={`You’ve done what you were asked ${k.kept === 1 ? 'once' : `${k.kept} times`}, and not done it ${k.broke === 1 ? 'once' : `${k.broke} times`}.`} />}
        {k.ask ? <><p className="hi-line"><Hover tip={<><h5>{k.ask.label}</h5><div>{typo(k.ask.tip)}</div></>}><b>{typo(cap(k.ask.what))}</b></Hover>. {k.ask.days ? `${count(k.ask.days, 'day')} left` : 'Today'}.{k.ask.slow && ' You said yes, and left it at that.'}{k.ask.job && <> “{typo(k.ask.job)}” is on <Linked text="The Work" />.</>}</p><Acts list={k.acts} refs={r} art="envelope" /></> : <p className="nothing">Nothing is wanted of you at the moment.</p>}
      </div>
      <div>
        <Sub><W k="quietcrew">A quiet crew</W></Sub>
        {k.own.length > 0 ? <p className="hi-line"><Names list={k.own.map((x) => r[x])} />{k.ownKnown && '. Your boss knows about them'}.</p> : <p className="nothing">Everybody who works for you is on the books.</p>}
        <Acts list={k.ownActs} refs={r} art="alley" />
      </div>
    </div>}
    <Log rows={o.log} />
    <Acts wide list={o.go} art="street" />
  </Section>;
}

export function Fallen({ v }: { v: Day }) {
  const f = v.fall; if (!f) return null; const r = v.refs, host = f.host !== undefined ? r[f.host] : undefined, serve = f.for !== undefined ? r[f.for] : undefined, boss = f.boss !== undefined ? r[f.boss] : undefined;
  return <Section title={<W k="fallen">What’s left</W>} tone="blood" aside={`${f.since} since ${f.name}`}>
    <div className="columns">
      <div className="hi-fall">
        <p className="hi-line">You sleep in {f.hood}{host ? <>, at <Name p={host} quiet />’s</> : ''}.{serve && <> You work for <Name p={serve} quiet />, who used to work for you.</>}{boss && f.rank === 'boss' && <> <Name p={boss} quiet /> has your chair.</>}</p>
        <Gauge label={<W k="looking">Looking for you</W>} n={f.hot} tone="blood" word={`${f.word}${f.by ? `. It’s ${f.by}` : ''}`} />
        <Gauge label={<W k="talkedof">Talk of you</W>} n={f.back} word={f.would ? `${count(f.would, 'person', 'people')} would come if you asked` : 'Nobody would come yet'} />
        {f.helped.length > 0 && <p className="hi-line">Opened the door: <Names list={f.helped.map((x) => r[x])} />.</p>}
      </div>
      <Acts list={f.acts} refs={r} art="street" />
    </div>
  </Section>;
}
