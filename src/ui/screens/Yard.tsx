// The Yard. From the street: his people in there, what each is asking for, and whoever holds the keys. From inside it's Pen.tsx.
import type { YardView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import type { OutsideView } from '../../sim/yard/view';
import type { PenView } from '../../sim/pen/view';
import { cap1, Fold, Linked, Loading, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Gauge, Nothing, Notice, PageHead, Section } from '../kit';
import { PersonRow } from '../people';
import { Choices, Desks } from './Desk';
import { PenPage } from './Pen';
import './law.css';
import './yard.css';

const ART: Record<string, string> = { yard: 'bars', job: 'bars', recruit: 'bars', hit_inside: 'alley', word_out: 'telephone', parole: 'court', escape: 'bars' };
const WORD = ['Nobody', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

const Prisons = ({ v }: { v: YardView }) => (
  <Section title="The prisons" id="yard.prisons">
    <div className="yd-prisons">{v.prisons.map((p) => (
      <article key={p.key}><header><h3>{typo(cap1(p.name.replace(/^the /, '')))}</h3><span>{p.total} inside{p.ours ? `, ${p.ours} of yours` : ''}</span></header>
        <Gauge label="Tension" n={p.tension} word={p.tension >= 75 ? 'about to go' : p.tension >= 50 ? 'tight' : p.tension >= 25 ? 'restless' : 'quiet'} tone={p.tension >= 75 ? 'blood' : undefined} tip={`How close it is to a riot.${p.riots ? ` There have been ${p.riots}.` : ''}`} />
        {(p.kitchen || p.laundry) && <p>{typo([p.kitchen && `${cap1(p.kitchen)} have the kitchen.`, p.laundry && `${cap1(p.laundry)} have the laundry.`].filter(Boolean).join(' '))}</p>}
      </article>))}</div>
  </Section>
);

function Outside({ v }: { v: OutsideView }) {
  const theirs = v.men.filter((d) => d.groups.length > 0), rest = v.men.filter((d) => !d.groups.length), keys = [...v.officials].sort((a, b) => Number(!!b.flag) - Number(!!a.flag));
  return (
    <>
      {v.shut && <Notice tone="calm">{v.shut}</Notice>}
      <Section title={<T k="yourmen">Your people inside</T>} id="yard.men">
        {theirs.length > 0 ? <Desks list={theirs} cmd="yard" /> : <Nothing>When somebody of yours goes in, this is where you look after him.</Nothing>}
        {rest.length > 0 && <Fold id="yard.rest" title="Others you know in there" aside={rest.length} shut>{rest.map((d) => d.who && <PersonRow key={d.id} p={d.who} line={`${d.house}. ${d.side}.`} end={d.rows[0] && `${d.rows[0].k.toLowerCase()} ${d.rows[0].v}`} />)}</Fold>}
      </Section>
      {keys.length > 0 && <Section title={<T k="keyholders">Who holds the keys</T>} id="yard.keys"><Desks list={keys} cmd="office" /></Section>}
      {v.guards.map((g) => (
        <Section key={g.key} title={<T k="screws">{`The guards at ${g.name}`}</T>} id={`yard.guards.${g.key}`}>
          <ul className="yd-guards">{[...g.rows].sort((a, b) => Number(!b.choice?.block) - Number(!a.choice?.block)).map((r) => (
            <li key={r.id} className={r.line === 'yours' ? 'yours' : ''}><b>{r.name}</b><span>{r.line || (r.choice?.block && typo(r.choice.block))}</span><p>{typo(cap1(r.trait))}. Walks {typo(r.post)}.</p>{r.choice && !r.choice.block && <Choices list={[r.choice]} title={r.name} cmd="yard" />}</li>))}</ul>
        </Section>
      ))}
      {v.log.length > 0 && <Fold id="yard.log" title="What you’ve heard" aside={v.log[0].when} shut><ul className="dp-dated">{v.log.map((l, i) => <li key={i}><span><Linked text={l.text} /></span><time>{l.when}</time></li>)}</ul></Fold>}
    </>
  );
}

export function YardScreen() {
  const nav = useNav(), v = useQuery<YardView>({ q: 'yard' }), out = useQuery<OutsideView>({ q: 'outside' }), pen = useQuery<PenView | null>({ q: 'pen' }), you = v?.you;
  if (!v || !out || (v.you && !v.you.pretrial && pen === undefined)) return <Loading what="Counting heads" />;
  const go = async (sec: string) => { await sim.command({ c: 'prisonGo', sec } as never); nav.refresh(); };
  const act = async (b: BizView) => { const r = await sim.command<string>({ c: 'inside', key: b.key, target: b.target }); nav.refresh(); if (r) nav.letter({ title: b.label, text: r, art: ART[b.key] ?? 'bars', stamp: 'THE YARD' }); };
  if (you) {
    const line = you.pretrial ? `Waiting on a trial for ${you.crime}, in ${you.until}.` : <>For {typo(you.crime)}. Out {you.until}{you.parole ? <>, and the <T k="parole">board</T> in {you.parole}</> : you.board ? <>, and the <T k="parole">parole board</T> will hear you now</> : null}.</>;
    const ours = v.ours.length > 0 && <Section title="Your people in other rooms like it" id="yard.ours">{v.ours.map((x) => <PersonRow key={x.ref.id} p={x.ref} line={`${cap1(x.prison.replace(/^the /, ''))}, for ${x.crime}.`} end={x.pretrial ? `trial ${x.until}` : `out ${x.until}`} />)}</Section>;
    return <PenPage v={pen ?? undefined} you={you} kicker={you.prison.replace(/^the /, '')} line={line} act={act} go={go} ours={ours} prisons={<Prisons v={v} />} />;
  }
  const n = out.men.filter((d) => d.groups.length > 0).length, w = out.wants.length;
  return (
    <div className="yd">
      <PageHead title="The Yard" art="bars" line={n ? `${WORD[n] ?? n} of your people ${n === 1 ? 'is' : 'are'} in there${w ? `, and ${w === 1 ? 'somebody wants' : `${(WORD[w] ?? String(w)).toLowerCase()} people want`} something of you` : ''}.` : 'Nobody of yours is in there. Keep it that way.'}
        tip="Halloran Island is for the ones waiting on a trial or doing short time, Coldwater is for the long stretches, and the federal pen comes once the government takes an interest. Inside, juice is everything: who you are, who you know, who’d hurt somebody for you. Your people do easier time when somebody remembers them, and they talk less." />
      <Outside v={out} />
      <Prisons v={v} />
    </div>
  );
}
