// What people come to you for, and what they say about you. Two tabs of The Work, or of The Talk for somebody who has gone straight and has
// no page for the work.
import { useState, type ReactNode } from 'react';
import type { townView } from '../../sim/v2/town/page';
import { Hover, Linked, Loading, money, typo } from '../components';
import { PersonCard } from '../people';
import { Acts, cap, Gauge, left, Log, Nothing, Pull, Section, usePage, W } from './bits';
import './town.css';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof townView>>>>;

export function Known({ part }: { part: 'trades' | 'remarks' }) {
  const v = usePage<ReturnType<typeof townView>>('town');
  if (!v) return <Loading what="Listening at the barber's" />;
  return part === 'trades' ? <Trades v={v} /> : <Remarks v={v} />;
}

// ---------------------------------------------------------------- trades

function Trades({ v }: { v: V }) {
  const t = v.trades, has = t.mine.filter((k) => k.n > 0), none = t.mine.filter((k) => !k.n);
  return <>
    <Section title={<W k="trade">Known for</W>}>
      {has.length > 0 && <div className="tw-trades tw-two">{has.map((k) => <Gauge key={k.k} label={k.label} tip={k.tip} n={k.n} word={cap(k.rank)} />)}</div>}
      <p className="tw-line">{has.length ? 'Nobody would come to you for ' : 'Nobody comes to you for anything. It could be '}{none.map((k, i) => <span key={k.k}>{i ? i === none.length - 1 ? ' or ' : ', ' : ''}<Hover tip={<><h5>{k.label}</h5><div>{typo(k.tip)}</div></>}>{k.label.charAt(0).toLowerCase() + k.label.slice(1)}</Hover></span>)}.</p>
      <Acts list={t.acts} refs={v.refs} art="street" wide />
    </Section>
    <Section title={<W k="needs">Wanted</W>}>
      {t.needs.length ? <div className="v2-grid desk-grid">{t.needs.map((n) => <PersonCard key={n.id} p={v.refs[n.who]} top={n.label} line={n.to === 'you' ? 'It’s yours' : n.to ? `${cap(n.to)} have it` : 'Nobody has it yet'} quirk={`${n.text}.`} rows={[{ k: 'Pays about', v: money(n.pay) }, { k: 'Before', v: left(n.days), tone: n.days < 5 ? 'blood' : undefined }]} open deeds={n.acts.length ? <Acts list={n.acts} refs={v.refs} art="envelope" /> : undefined} />)}</div> : <Nothing>Nothing that you've heard about. You hear more once you're known for something.</Nothing>}
    </Section>
    {t.crews.length > 0 && <Section title={<W k="rivalcrews">Who else does it</W>}><div className="v2-grid desk-grid">{t.crews.map((o) => <PersonCard key={o.id} p={v.refs[o.boss]} top={cap(o.name)} line={`${o.label}, ${o.hood}. ${cap(o.rank)}.`} deeds={o.acts.length ? <Acts list={o.acts} refs={v.refs} art="street" /> : undefined} />)}</div></Section>}
    {t.gone.length > 0 && <Section title="Before now"><Log rows={t.gone} refs={v.refs} /></Section>}
  </>;
}

// ---------------------------------------------------------------- what they say

const SAID: [number, string][] = [[45, 'Think the world of you'], [15, 'Have heard good things'], [3, 'Have heard something good'], [-3, 'Haven\'t heard much'], [-15, 'Have heard something bad'], [-45, 'Have heard bad things'], [-999, 'Cross the road']];
type Tale = V['tales']['mine'][number];
function Remarks({ v }: { v: V }) {
  const t = v.tales, list = (title: ReactNode, l: Tale[]) => l.length > 0 && <Section title={title}>{l.map((x) => <Remark key={x.id} x={x} v={v} />)}</Section>;
  return <>
    <Section title={<W k="says">Who thinks what</W>}><div className="tw-says">{t.says.map((s) => <Pull key={s.key} n={50 + s.n / 2} left={<Hover tip={<div>{typo(s.tip)}</div>}>{s.label}</Hover>} right={SAID.find(([k]) => s.n > k)![1]} />)}</div></Section>
    {list(<W k="tale">Stories</W>, t.mine) || <Section title={<W k="tale">Stories</W>}><Nothing>There aren't any yet. Do something.</Nothing></Section>}
    {list(<W k="untold">Untold</W>, t.untold)}{list('Other people', t.others)}
  </>;
}
function Remark({ x, v }: { x: Tale; v: V }) {
  const [open, setOpen] = useState(false), up = x.does.filter((d) => d.n > 0), down = x.does.filter((d) => d.n < 0), names = (l: typeof up) => l.map((d) => d.a.toLowerCase()).join(', ');
  return (
    <article className="tw-tale">
      <p><Linked text={typo(`${x.t}.`)} />{x.grew && <> <W k="grown">It has grown</W>.</>}{x.false && <span className="muted"> It isn’t true.</span>}</p>
      <span>{x.at.length ? <Hover tip={<div>{x.at.join(', ')}.{x.how ? ` ${typo(x.how)}.` : ''}</div>}>{x.at.length === 1 ? `Told in ${x.at[0]}` : `Told in ${x.at.length} neighbourhoods`}</Hover> : 'Nobody knows'}{up.length > 0 && <>. Goes down well with {names(up)}</>}{down.length > 0 && <>. <span className="blood">Badly with {names(down)}</span></>}.</span>
      {x.acts.length > 0 && <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave it' : 'What to do about it'}</button>}
      {open && <Acts list={x.acts} refs={v.refs} art="street" />}
    </article>
  );
}
