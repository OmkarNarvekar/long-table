// The Corner in v2. While you are small it opens on the step: your few, the beat cop, the kids across the street. What you hold is
// one tab along, on the base game's own Corner page.
import { useState } from 'react';
import type { CornerView } from '../../sim/corner/view';
import type { streetView } from '../../sim/v2/small';
import type { outfitsView } from '../../sim/v2/views';
import { sim } from '../client';
import { Hover, Loading, money, PersonLink, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { READS } from '../DoorCard';
import { StreetScene } from '../StreetScene';
import { CornerScreen } from '../screens/Corner';
import { ToTheBooks } from './books/Books';
import { ToThePractice } from './practice/Practice';
import { ToTheWork } from './lives/Living';
import { ToTheShop } from './honest/Shop';
import type { Brief } from './menu';
import { Acts, cap, Card, count, Gauge, Log, order, Tabs, usePage, useTab, W, type Row } from './bits';

type Step = NonNullable<ReturnType<typeof streetView>>;
type Gang = { in: boolean; of?: string; leader?: number; men: { id: number; line: string }[]; words?: number; acts: never[] };

export function V2Corner() {
  const [tab, setTab] = useTab<'step' | 'places'>('corner', 'step');
  const v = usePage<Step>('street');
  const shop = usePage<{ on: boolean }>('honest');
  const { books, practice, living } = (sim.latest?.ext ?? {}) as Partial<Brief>;
  if (shop?.on) return <ToTheShop />;
  if (books?.on) return <ToTheBooks />;
  if (practice?.on) return <ToThePractice />;
  if (living?.on) return <ToTheWork />;
  if (v === undefined || shop === undefined) return <Loading what="Walking down the street" />;
  if (v === null) return <CornerScreen />;
  return <><Tabs label="The corner" on={tab} set={setTab} list={[{ key: 'step', label: 'The step' }, { key: 'places', label: 'Table and places' }]} />{tab === 'places' ? <CornerScreen /> : <StepPage v={v} />}</>;
}

/** Give it a name, whatever size it is. */
export function NameBox({ name, alias, small }: { name: string; alias?: string; small?: boolean }) {
  const nav = useNav(), [open, setOpen] = useState(false), [text, setText] = useState(''), ideas = usePage<string[]>('names') as unknown as string[] | undefined;
  const save = (n: string) => { if (!n.trim()) return; void order(nav, 'rename', n.trim()); setOpen(false); setText(''); };
  return (
    <div className="v2-name">
      <button className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave the name alone' : small ? 'Call it something' : 'Change the name'}</button>
      {alias && <span className="small muted">The street still says “{alias}”.</span>}
      {open && <form onSubmit={(e) => { e.preventDefault(); save(text); }}><label className="sr" htmlFor="v2-name">The name</label><input id="v2-name" autoFocus maxLength={36} value={text} placeholder={name} onChange={(e) => setText(e.target.value)} /><button className="btn primary" disabled={!text.trim()}>That's us</button>
        {Array.isArray(ideas) && <div className="v2-ideas">{ideas.map((x) => <button type="button" key={x} className="btn" onClick={() => save(x)}>{cap(x)}</button>)}</div>}</form>}
    </div>
  );
}

function StepPage({ v }: { v: NonNullable<ReturnType<typeof usePage<Step>>> }) {
  const nav = useNav(), c = useQuery<CornerView>({ q: 'corner' }), g = usePage<Gang>('gang'), out = usePage<ReturnType<typeof outfitsView>>('outfits');
  const b = sim.latest?.ext as { name?: string; alias?: string; leads: boolean } | undefined, r = v.refs, h = c?.hoods.find((x) => x.id === c.hood);
  return (
    <div className="corner v2-step">
      <header className="corner-head"><div><h1>{b?.name ? cap(b.name) : 'The step'}</h1><p className="ink2">{v.hood}. {v.crewless ? 'You\'re on your own.' : v.leads ? out?.me ? `${cap(out.me.size)}, ${out.me.presenceWord.replace('of them', 'of you')}.` : '' : 'You\'re one of them, and somebody else runs it.'} {v.nights ? `${count(v.nights, 'night')} so far.` : ''}</p>{v.leads && b?.name && <NameBox name={b.name} alias={b.alias} small />}</div></header>
      {c && h && <figure className="corner-scene"><StreetScene hood={c.hood} name={h.name} year={c.street.year} month={c.street.month} look={c.street.look} heat={c.street.heat} places={c.street.places} doors={c.street.doors} /><figcaption><span><b><Hover tip={READS}>{h.name}</Hover></b>. What there is to do tonight is on <button className="plink" onClick={() => nav.go('work')}>The Work</button>.</span></figcaption></figure>}
      <div className="v2-gauges">{v.gauges.map((x) => <Gauge key={x.k} label={x.k} n={x.n} tip={x.tip} tone={x.bad ? 'law' : undefined} />)}<div className="v2-gauge"><span className="k"><Hover tip="Everybody puts in, and everybody knows how much is in it.">The box</Hover></span><b>{money(v.box)}</b></div></div>
      {(v.rent || v.parole || v.collector) && <div className="notice calm">{v.rent && <div><b>The room.</b> {v.rent.owed > 0 ? `You owe ${money(v.rent.owed)} for it.` : 'It\'s paid.'}</div>}{v.parole && <div><b>The man with your file.</b> {v.parole.missed ? `You've missed him ${v.parole.missed === 1 ? 'once' : 'twice'}. He counts to three.` : 'He sees you once a month, and writes down what you say.'}</div>}{v.collector && <div><b>The man in the good coat.</b> {v.collector.line}</div>}</div>}
      {g?.words !== undefined && <Gauge label="The language" n={g.words} tip="Words that you don't know yet are blank in your letters. They fill in as you learn." word={g.words < 35 ? 'You know the words for bread, and for no.' : g.words < 70 ? 'You get the joke, a minute later.' : 'People have stopped shouting at you.'} />}

      <div className="tab-label"><span>YOUR FEW</span><span><W k="heeds">who listens</W></span></div>
      <div className="desk-grid v2-grid">{v.friends.map((f) => {
        const p = r[f.id]; if (!p) return null;
        const rows: Row[] = [{ k: 'Good at', v: { nerve: 'keeping his head', cunning: 'seeing round corners', presence: 'talking', acumen: 'numbers', discretion: 'saying nothing' }[f.good] }, { k: 'Wants', v: f.want ? `${cap(f.want)}${f.eased ? '. You\'ve seen to it' : ''}` : 'You don\'t know yet' }, ...(f.fear ? [{ k: 'Afraid of', v: cap(f.fear) }] : []), ...(f.secret ? [{ k: 'Secret', v: f.secret }] : [])];
        return <Card key={f.id} p={p} refs={r} top={f.second ? 'Your second' : f.gone ? 'Went another way' : 'A friend'} line={`${f.age}${f.away ? `, ${f.away}` : ''}`} flag={f.slip ? <><b>Careful</b><span>{f.slip}</span></> : undefined} rows={rows} acts={f.acts} tabs="Spend an hour" art="alley"><Gauge label={<W k="heeds">Listens to you</W>} n={f.heeds} /></Card>;
      })}
        {v.friends.length === 0 && <p className="muted">Nobody yet. It's a big city, and it's full of people who are waiting for somebody.</p>}</div>

      <div className="columns">
        <div>
          <div className="tab-label"><span>WHAT TO DO WITH THE DAY</span></div><p className="ink2">Your job, what's going on in the street, how you run your corner and what you want are all on <button className="plink" onClick={() => nav.go('day')}>The Day</button>.</p><Acts list={v.acts} refs={r} art="street" />
          {g && g.acts.length > 0 && <><div className="tab-label"><span>{g.in ? 'YOU AND THE ONE WHO RUNS IT' : 'OTHER PEOPLE\'S CREWS'}</span></div>{g.in && g.leader !== undefined && g.refs[g.leader] && <p>{<PersonLink p={g.refs[g.leader]} />} runs it. {count(g.men.filter((m) => m.line.startsWith('Would')).length, 'man', 'men')} would come with you if you left.</p>}<Acts list={g.acts} refs={g.refs} art="alley" /></>}
        </div>
        <div>
          {v.orders.length > 0 && <><div className="tab-label"><span><W k="heeds">WHAT YOU'VE TOLD THEM</W></span></div><div className="autopilot">{v.orders.map((o) => <label key={o.key} className="toggle"><input type="checkbox" checked={o.on} onChange={() => void order(nav, 'order', o.key)} /><span><b>{o.label}</b><br /><span className="small muted">{(o as { hint?: string }).hint}</span></span></label>)}</div></>}
          {v.gang && <><div className="tab-label"><span><W k="tier">BECOMING A GANG</W></span></div><ul className="v2-checks">{v.gang.map((x) => <li key={x.k} className={x.done ? 'done' : ''}><Hover tip={x.tip}>{x.k}</Hover></li>)}</ul></>}
          {!v.gang && out?.next && <Next n={out.next} />}
        </div>
      </div>

      <div className="tab-label"><span>THE STREET</span></div>
      <div className="desk-grid v2-grid">
        {v.cop && r[v.cop.id] && <Card p={r[v.cop.id]} top="The beat cop" line={v.cop.mood} />}
        {v.kids && r[v.kids.boss] && <Card p={r[v.kids.boss]} top={`${cap(v.kids.name)}, across the street`} line={`${v.kids.n === 1 ? 'Only him' : `${v.kids.n} of them`}. ${v.kids.line ? 'There is a line in chalk down the middle of the road.' : 'They\'re looking at you.'}`} acts={v.kids.acts} tabs="Do something about them" art="alley" />}
        {v.klass.map((k) => r[k.id] && <Card key={k.id} p={r[k.id]} top={<Hover tip="People who were young on this street when you were. You'll hear about them for the rest of your life.">The class of {c?.street.year && c.street.year < 1930 ? 1920 : 'your year'}</Hover>} line={k.line} />)}
      </div>
      {v.tin && <p className="small ink2">Your name is on a tin of {v.tin.what}. It has brought in {money(v.tin.made)} so far, all of it honest.</p>}
      {v.story.length > 0 && <><div className="tab-label"><span>THE STORY SO FAR</span></div><Log rows={v.story.map((x) => ({ d: x.d, t: typo(x.t) }))} /></>}
    </div>
  );
}
export function Next({ n }: { n: { label: string; rows: { k: string; have: number; need: number; cash?: boolean }[]; time: number; years: number } }) {
  return <><div className="tab-label"><span><W k="tier">TO BE TAKEN FOR {n.label.toUpperCase()}</W></span></div><dl className="v2-need">{n.rows.map((x) => <div key={x.k} className={x.have >= x.need ? 'done' : ''}><dt>{x.k === 'Street cred' ? <W k="cred">{x.k}</W> : x.k === 'Regard' ? <W k="regard">{x.k}</W> : x.cash ? <W k="putby">{x.k}</W> : x.k}</dt><dd>{x.cash ? `${money(x.have)} of ${money(x.need)}` : `${Math.round(x.have)} of ${x.need}`}</dd></div>)}<div><dt><Hover tip="People need to get used to an idea.">Time</Hover></dt><dd>{Math.round(n.time * 100)}% of {n.years < 1 ? `${Math.round(n.years * 12)} months` : count(n.years, 'year')}</dd></div></dl></>;
}
