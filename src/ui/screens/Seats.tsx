// Seats of Power: the directory in the hall of a big building. Black felt, white letters pressed into it, a line for each office and who has it.
// Yours are in brass, somebody else's have their owner's hatch, and a letter hangs crooked, with the name ringed in chalk, where somebody wants something of him.
import { useState, type ReactNode } from 'react';
import type { SeatsView } from '../../sim/view3';
import type { PersonRef } from '../../sim/viewtypes';
import type { OfficeDesk, OfficeView } from '../../sim/office/view';
import { Fold, Hover, Linked, Loading, money, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Swatch } from '../citymap';
import { Notice, PageHead, Section, Strip, Tabs, useTab } from '../kit';
import { PlacedScreen } from './Placed';
import { fullName, Name, PersonCard, PersonRow } from '../people';
import { Desk, deskId, useCome, type DeskProps } from './Desk';
import './seats.css';

type Extra = Pick<DeskProps, 'more' | 'rows' | 'quirk'>;
const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
type Rest = OfficeView['insts'][number]['rest'][number];
/** Which of the words that say who looks after him belongs to a floor. */
const COVER: Record<string, string> = { courts: 'Courts', press: 'Press', federal: 'Federal' };
const short = (s: string) => s.replace(/^President, |^Special Agent in Charge, (the )?/, '').replace(/^Ward boss of /, 'Ward boss, ').replace(/^Pastor of /, '').replace(/^(Editor|Columnist) (of|at) the /, '$1, ');
/** The letter that has slipped: always the same one in the same name. */
const Slipped = ({ text }: { text: string }) => { const at = [...text].map((c, i) => (/[a-z]/i.test(c) ? i : -1)).filter((i) => i > 0), i = at[(text.length * 7) % at.length]; return <>{text.slice(0, i)}<i className="dir-slip">{text[i]}</i>{text.slice(i + 1)}</>; };

function Line({ id, title, who, d, on, turn, children }: { id: number; title: string; who?: PersonRef; d?: OfficeDesk; on: boolean; turn: (to: boolean) => void; children: ReactNode }) {
  const box = useCome(deskId(id), () => turn(true)), name = short(title), day = document.documentElement.dataset.theme !== 'dark';
  return (
    <div ref={box} className={`dir-line${d?.yours ? ' yours' : ''}${d ? '' : ' far'}${on ? ' on' : ''}${d?.flag ? ' due' : ''}`}>
      <button type="button" aria-expanded={on} onClick={() => turn(!on)}>
        <span className="of">{d?.flag ? <Slipped text={typo(name)} /> : typo(name)}</span><span className="dots" aria-hidden="true" />
        <span className="who">{who ? typo(fullName(who)) : 'vacant'}</span><span className="mark">{d?.whose && <Swatch pattern={d.whose.pattern} size={14} />}</span>
        {d?.flag && <span className="sr"> wants something of you</span>}
      </button>
      {on && <div className={`dir-card${day ? ' lit' : ''}`}>{children}</div>}
    </div>
  );
}

export function SeatsScreen({ extra }: { extra?: (seat: number) => Extra | undefined }) {
  const nav = useNav(), v = useQuery<SeatsView>({ q: 'seats' }), o = useQuery<OfficeView>({ q: 'offices' }), [at, setAt] = useState<{ id: number; key?: string }>(), [tab, setTab] = useTab<'offices' | 'people'>('seats', 'offices');
  if (!v || !o) return <Loading what="Reading the city directory" />;
  const floors = o.insts.filter((x) => x.key !== 'prison'), mine = floors.reduce((n, x) => n + x.yours, 0), waiting = o.wants.length, calls = sim.latest?.calls;
  const open = (id: number, d?: OfficeDesk) => ({ on: at?.id === id, turn: (to: boolean) => setAt(to ? { id, key: d?.flag ? 'give' : undefined } : undefined) });
  const link = (key: 'law' | 'yard', name: string, n?: number) => <button type="button" className="dir-door" onClick={() => nav.go(key, undefined, key === 'law' ? ['force'] : ['yard'])}><span className="of">{name}</span><span className="dots" aria-hidden="true" /><span className="who">{n ? `${n} waiting on you` : 'another building'}</span><span className="mark" /></button>;
  return (
    <div className="dir">
      <PageHead title="Seats of Power" art="stage" line={waiting ? `${waiting === 1 ? 'One of them wants' : `${WORD[waiting] ?? waiting} of them want`} something of you.` : mine ? `${mine === 1 ? 'One of these names is' : `${WORD[mine] ?? mine} of these names are`} yours.` : 'None of these names is yours.'}
        tip="Everybody in an office wants something. See to it and they remember. Pay them and they work for you by the month. Leave them alone and somebody else won’t. A name in brass is yours, a hatched square is somebody else’s, and a letter hangs crooked, with the name ringed in chalk, where somebody wants something of you."
        tabs={<Tabs label="Seats of Power" on={tab} set={setTab} list={[{ key: 'offices', label: 'The offices', n: waiting || undefined }, { key: 'people', label: 'Your people' }]} />} />
      {tab === 'people' ? <PlacedScreen /> : <>
      {o.shut && !extra && <Notice tone="calm">{o.shut}</Notice>}
      {(o.fees > 0 || o.gain > 0) && <Strip items={[{ k: 'Costs you', v: `${money(o.fees)} a month`, tip: 'What your arrangements here come to. The police aren’t counted.' }, { k: 'Brought you', v: money(o.gain), word: 'last month', tip: 'What they were worth to you last month, as near as money can say it.' }]} />}
      <svg className="dir-defs" aria-hidden="true"><filter id="dir-chalk" x="-5%" y="-30%" width="110%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" result="d" /><feComponentTransfer in="n" result="g"><feFuncA type="discrete" tableValues="0 .55 1 1 .8 1" /></feComponentTransfer><feComposite in="d" in2="g" operator="in" /></filter></svg>
      <div className="dir-board night">
        {floors.map((f, i) => { const word = v.cover.find((c) => c.label === COVER[f.key])?.word; return (
          <section key={f.key} aria-label={f.label}>
            <h2><b>{floors.length - i}</b><Hover tip={<><h5>{f.label}</h5><div>{typo(f.blurb)}</div>{word && <div>Who looks out for you there: {word.toLowerCase()}.</div>}<div className="muted">{f.yours ? `${f.yours} of ${f.n} yours.` : 'None of them yours.'}</div></>}>{f.label}</Hover></h2>
            <div>
              {f.desks.map((d) => { const x = extra?.(d.id); return <Line key={d.id} id={d.id} title={d.house} who={d.who} d={d} {...open(d.id, d)}><Desk d={d} cmd="office" at={at?.key} setAt={(key) => setAt({ id: d.id, key })} more={x?.more} rows={x?.rows} quirk={d.quirk ? undefined : x?.quirk} /></Line>; })}
              {f.rest.map((r) => <Line key={r.id} id={r.id} title={r.title} who={r.who} {...open(r.id)}><Far r={r} shut={o.shut} x={extra?.(r.id)} at={at?.key} setAt={(key) => setAt({ id: r.id, key })} /></Line>)}
            </div>
          </section>
        ); })}
        <section className="out"><h2><b /></h2><div>{link('law', 'The police', calls?.law?.n)}{link('yard', 'The prisons', calls?.yard?.n)}</div></section>
      </div>
      {o.against.length > 0 && <Section title="Against you" tip="People whom somebody else pays, and what each of them could do to you." id="seats.against">{o.against.map((x, i) => (x.ref ? <PersonRow key={i} p={x.ref} note={x.who.replace(fullName(x.ref), '').replace(/^, |, $/g, '')} line={`Could ${x.could}.`} end={`paid by ${x.by}`} tone="blood" /> : <p key={i}>{typo(`${x.who} could ${x.could}. ${x.by} pay for it.`)}</p>))}</Section>}
      {v.elections.length > 0 && <Section title="Elections" id="seats.votes"><div className="dir-votes">{v.elections.map((e, i) => (
        <article key={i}><header><h3>{typo(e.office)}</h3><time>{e.date}</time></header>
          {e.candidates.map((c, j) => <div key={j} className={c.backed ? 'yours' : ''}><span>{c.ref ? <Name p={c.ref} quiet /> : 'Somebody else'}{c.backed && <small>your money</small>}{c.reformer && <small>reform</small>}</span><b>{c.share}%</b><i><em style={{ width: `${c.share}%` }} /></i></div>)}
        </article>))}</div></Section>}
      {o.log.length > 0 && <Fold id="seats.log" title="What you’ve heard" aside={o.log[0].when} shut><ul className="dp-dated">{o.log.map((l, i) => <li key={i}><span><Linked text={l.text} /></span><time>{l.when}</time></li>)}</ul></Fold>}
      </>}
    </div>
  );
}
/** Somebody whose door he can't knock on himself: who it is, what the office does, and whatever the talk of the town can be used for. */
function Far({ r, shut, x, at, setAt }: { r: Rest; shut?: string; x?: Extra; at?: string; setAt: (k?: string) => void }) {
  if (!r.who || !x?.more || !Object.keys(x.more).length) return <PersonCard p={r.who} dim={!r.who} top={r.title} name={r.who ? undefined : 'Nobody'} line={r.who ? r.line : 'The office is empty this month.'}><p className="dk-note">{typo(!r.who ? '' : shut ?? 'Nobody of your standing gets past the secretary.')}</p></PersonCard>;
  return <Desk cmd="office" d={{ id: r.id, house: r.title, called: fullName(r.who), who: r.who, side: r.line, quirk: '', home: false, rows: [], notes: shut ? [] : ['Nobody of your standing gets past the secretary.'], groups: [] }} at={at} setAt={setAt} more={x.more} rows={x.rows} quirk={x.quirk} />;
}
