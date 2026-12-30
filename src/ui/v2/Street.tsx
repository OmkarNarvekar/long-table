// The Corner in v2. It is the base game's own page, with one more tab while you are small: the step, your few, the beat cop, and the kids
// across the street.
import { useState } from 'react';
import type { streetView } from '../../sim/v2/small';
import type { outfitsView } from '../../sim/v2/views';
import { sim } from '../client';
import { Hover, Loading, money, typo, useNav } from '../components';
import { PersonCard, PersonRow } from '../people';
import { CornerScreen } from '../screens/Corner';
import { Tick } from '../sheet';
import { ToTheBooks } from './books/Books';
import { ToTheShop } from './honest/Shop';
import { ToTheWork } from './lives/Living';
import type { Brief } from './menu';
import { ToThePractice } from './practice/Practice';
import { Acts, cap, count, Gauge, KV, Log, Nothing, Notice, order, Section, usePage, W } from './bits';
import type { CardRow } from '../people';
import './ledger/Ledger';

type Step = NonNullable<ReturnType<typeof streetView>>;
type V = NonNullable<ReturnType<typeof usePage<Step>>>;
type Gang = { in: boolean; of?: string; leader?: number; men: { id: number; line: string }[]; words?: number; acts: never[] };

export function V2Corner() {
  const v = usePage<Step>('street'), shop = usePage<{ on: boolean }>('honest'), out = usePage<ReturnType<typeof outfitsView>>('outfits');
  const { books, practice, living, name, alias } = (sim.latest?.ext ?? {}) as Partial<Brief> & { name?: string; alias?: string };
  if (shop?.on) return <ToTheShop />;
  if (books?.on) return <ToTheBooks />;
  if (practice?.on) return <ToThePractice />;
  if (living?.on) return <ToTheWork />;
  if (v === undefined || shop === undefined) return <Loading what="Walking down the street" />;
  if (v === null) return <CornerScreen wish={false} />;
  const crew = v.crewless ? 'You’re on your own.' : v.leads ? (out?.me ? `${name ? cap(name) : cap(out.me.size)}: ${out.me.presenceWord.replace('of them', 'of you')}.` : '') : 'Somebody else runs it.';
  return <CornerScreen wish={false} step={{ label: 'The step', body: <StepTab v={v} next={out?.next} /> }} line={`${crew}${v.nights ? ` ${count(v.nights, 'night')} so far.` : ''}`} under={v.leads && name ? <NameBox name={name} alias={alias} small /> : undefined} />;
}

/** Give it a name, whatever size it is. */
export function NameBox({ name, alias, small }: { name: string; alias?: string; small?: boolean }) {
  const nav = useNav(), [open, setOpen] = useState(false), [text, setText] = useState(''), ideas = usePage<string[]>('names') as unknown as string[] | undefined;
  const save = (n: string) => { if (!n.trim()) return; void order(nav, 'rename', n.trim()); setOpen(false); setText(''); };
  return (
    <div className="v2-name">
      <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave the name alone' : small ? 'Call it something' : 'Change the name'}</button>
      {alias && <span className="nothing">The street still says “{alias}”.</span>}
      {open && <form onSubmit={(e) => { e.preventDefault(); save(text); }}><label className="sr" htmlFor="v2-name">The name</label><input id="v2-name" autoFocus maxLength={36} value={text} placeholder={name} onChange={(e) => setText(e.target.value)} /><button type="submit" className="btn primary" disabled={!text.trim()}>That’s us</button>
        {Array.isArray(ideas) && <div className="v2-ideas">{ideas.map((x) => <button type="button" key={x} className="btn" onClick={() => save(x)}>{cap(x)}</button>)}</div>}</form>}
    </div>
  );
}

const GOOD = { nerve: 'keeping his head', cunning: 'seeing round corners', presence: 'talking', acumen: 'numbers', discretion: 'saying nothing' } as const;
function Friend({ f, r }: { f: V['friends'][number]; r: V['refs'] }) {
  const p = r[f.id];
  if (!p) return null;
  const good = GOOD[f.good].replace('his', p.sex === 'f' ? 'her' : 'his');
  const rows: CardRow[] = [{ k: 'Good at', v: good }, { k: 'Wants', v: f.want ? `${cap(f.want)}${f.eased ? '. You’ve seen to it' : ''}` : 'You don’t know yet' }, ...(f.fear ? [{ k: 'Afraid of', v: cap(f.fear) }] : []), ...(f.secret ? [{ k: 'Secret', v: f.secret }] : [])];
  return <PersonCard p={p} top={f.second ? 'Your second' : f.gone ? 'Went another way' : undefined} line={`${f.age}${f.away ? `, ${f.away}` : ''}`} flag={f.slip} rows={rows} deeds={f.acts.length ? <Acts list={f.acts} refs={r} art="alley" /> : undefined} press="Spend an hour"><Gauge label={<W k="heeds">Listens to you</W>} n={f.heeds} /></PersonCard>;
}

function StepTab({ v, next }: { v: V; next?: Parameters<typeof Next>[0]['n'] }) {
  const nav = useNav(), g = usePage<Gang>('gang'), r = v.refs, lead = g && g.leader !== undefined ? g.refs[g.leader] : undefined;
  return (
    <div className="v2-step">
      <div className="step-now">
        {v.gauges.map((x) => <Gauge key={x.k} label={x.k} n={x.n} tip={x.tip} tone={x.bad ? 'law' : undefined} />)}
        {g?.words !== undefined && <Gauge label="The language" n={g.words} tip="Words that you don’t know yet are blank in your letters. They fill in as you learn." word={g.words < 35 ? 'Bread, and no' : g.words < 70 ? 'You get the joke late' : 'Nobody shouts now'} />}
        <KV rows={[{ k: <Hover tip="Everybody puts in, and everybody knows how much is in it.">The box</Hover>, v: money(v.box) }]} />
      </div>
      {v.rent && v.rent.owed > 0 && <Notice>You owe {money(v.rent.owed)} for the room.</Notice>}
      {v.parole && <Notice tone="law">{v.parole.missed ? `You’ve missed the man with your file ${v.parole.missed === 1 ? 'once' : 'twice'}. He counts to three.` : 'The man with your file sees you once a month, and writes down what you say.'}</Notice>}
      {v.collector && <Notice tone="calm">{v.collector.line}</Notice>}

      <Section title="Your few" aside={v.friends.length ? `${v.friends.length}` : undefined}>
        {v.friends.length ? <div className="who-cards">{v.friends.map((f) => <Friend key={f.id} f={f} r={r} />)}</div> : <Nothing>Nobody yet. It’s a big city, and it’s full of people who are waiting for somebody.</Nothing>}
      </Section>
      <div className="columns">
        <div>
          {v.acts.length > 0 && <Section title="On the step"><Acts list={v.acts} refs={r} art="street" /></Section>}
          {g && g.acts.length > 0 && <Section title={g.in ? 'Who runs it' : 'Other people’s crews'}>
            {g.in && lead && <PersonRow p={lead} line={`${count(g.men.filter((m) => m.line.startsWith('Would')).length, 'man', 'men')} would come with you if you left.`} />}
            <Acts list={g.acts} refs={g.refs} art="alley" />
          </Section>}
          {v.orders.length > 0 && <Section title={<W k="heeds">What you’ve told them</W>}>{v.orders.map((o) => <Tick key={o.key} on={o.on} set={() => void order(nav, 'order', o.key)} say={o.label} hint={(o as { hint?: string }).hint} />)}</Section>}
        </div>
        <div>
          {v.gang && <Section title={<W k="tier">Becoming a gang</W>} aside={`${v.gang.filter((x) => x.done).length} of ${v.gang.length}`}><ul className="v2-checks">{v.gang.map((x) => <li key={x.k} className={x.done ? 'done' : ''}><Hover tip={x.tip}>{x.k}</Hover></li>)}</ul></Section>}
          {!v.gang && next && <Next n={next} />}
          {v.cop && r[v.cop.id] && <Section title="The beat cop"><PersonRow p={r[v.cop.id]} line={v.cop.mood} /></Section>}
          {v.kids && r[v.kids.boss] && <Section title="Across the street" aside={cap(v.kids.name)}><PersonRow p={r[v.kids.boss]} line={`${v.kids.n === 1 ? 'Only him.' : `${v.kids.n} of them.`} ${v.kids.line ? 'There’s a line in chalk down the middle of the road.' : 'They’re looking at you.'}`} /><Acts list={v.kids.acts} refs={r} art="alley" /></Section>}
        </div>
      </div>
      {v.klass.length > 0 && <Section title="Your class" tip="People who were young on this street when you were. You’ll hear about them for the rest of your life."><div className="step-class">{v.klass.map((k) => r[k.id] && <PersonRow key={k.id} p={r[k.id]} line={`${k.line.replace(/[.]$/, '')}.`} />)}</div></Section>}
      {v.tin && <p className="rk-line">Your name is on a tin of {v.tin.what}. It has brought in {money(v.tin.made)} so far, all of it honest.</p>}
      {v.story.length > 0 && <Section title="The story so far"><Log rows={v.story.map((x) => ({ d: x.d, t: typo(x.t) }))} /></Section>}
    </div>
  );
}
/** What it takes to be taken for the next size up. */
export function Next({ n }: { n: { label: string; rows: { k: string; have: number; need: number; cash?: boolean }[]; time: number; years: number } }) {
  const long = n.years < 1 ? `${Math.round(n.years * 12)} months` : count(n.years, 'year');
  return (
    <Section title={<W k="tier">The next size up</W>} aside={cap(n.label)}>
      <div className="step-next">
        {n.rows.map((x) => <Gauge key={x.k} label={x.k === 'Street cred' ? <W k="cred">{x.k}</W> : x.k === 'Regard' ? <W k="regard">{x.k}</W> : x.cash ? <W k="putby">{x.k}</W> : x.k} n={(x.have / Math.max(1, x.need)) * 100} word={x.have >= x.need ? 'Done' : x.cash ? `${money(x.have)} of ${money(x.need)}` : `${Math.round(x.have)} of ${x.need}`} />)}
        <Gauge label="Time" n={n.time * 100} word={`of ${long}`} tip="People need to get used to an idea." />
      </div>
    </Section>
  );
}
