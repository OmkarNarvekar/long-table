// Who lives where: a plan of the city with a mark for each neighbourhood, the one that's been picked close up, and the player's own people with
// what each of them would say if they were asked to come.
import { useState } from 'react';
import type { Page } from '../../../sim/v2/named';
import type { HomesView } from '../../../sim/v2/homes/view';
import { Hover, Loading, money, typo } from '../../components';
import { Face, Faces, PersonRow } from '../../people';
import { Acts, count, KV, Nothing, Section, usePage, W } from '../bits';

type V = Page<HomesView>;
const FEW = 6;
type Mind = NonNullable<V['people'][number]['mind']>;
const Answer = ({ m }: { m: Mind }) => <Hover tip={<><h5>{typo(m.word)}</h5><KV rows={m.notes.map((n) => ({ k: typo(n.t), v: n.n > 0 ? `+${n.n}` : `${n.n}`.replace('-', '−'), tone: n.n < 0 ? 'blood' as const : undefined }))} /></>}>{typo(m.word)}</Hover>;

function Plan({ v, pick }: { v: V; pick: (h: number) => void }) {
  return (
    <svg className="own-plan" viewBox="230 20 720 660" role="group" aria-label="The city, by neighbourhood">
      {v.hoods.map((h) => { const r = 9 + Math.min(17, h.men * 2.2), on = h.hood === v.at, home = h.hood === v.home; return (
        <g key={h.hood} role="button" tabIndex={0} aria-pressed={on} aria-label={`${h.name}. ${h.men} of yours live here${home ? ', and so do you' : ''}`} className={`${on ? 'on' : ''}${home ? ' home' : ''}${h.war ? ' war' : ''}${h.men || h.held ? ' ours' : ''}`} onClick={() => pick(h.hood)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(h.hood); } }}>
          <title>{`${h.name}${home ? ', where you live' : ''}${h.men ? `. ${count(h.men, 'man', 'men')}` : ''}`}</title>
          <circle className="hit" cx={h.x} cy={h.y} r={24} /><circle className="dot" cx={h.x} cy={h.y} r={r} />
          {h.men > 0 && <text x={h.x} y={h.y + 5}>{h.men}</text>}
          {(on || home) && <text className="name" x={h.x} y={h.y - r - 7}>{h.name}</text>}
        </g>); })}
    </svg>
  );
}
function One({ v }: { v: V }) {
  const s = v.sel, home = v.at === v.home;
  return (
    <Section title={s.name} aside={s.borough} tip="Pick a neighbourhood on the plan or in the list to see what it’s like, and who’d come with you.">
      {home && <p className="line"><W k="hmhome">You live here</W>: {typo(v.address)}{v.since ? `, since ${v.since}` : ''}.</p>}
      <KV rows={[{ k: <Hover tip="It decides the rents. Somebody without money won’t follow you to a street that they can’t pay for.">The street</Hover>, v: s.rich }, v.life && { k: <W k="hmmen">Your outfit here</W>, v: s.men ? count(s.men, 'man', 'men') : 'Nobody' }, v.life && { k: <W k="hmheld">Places</W>, v: s.held || 'None' }, !!s.lord && { k: <W k="hmlord">{s.theirs ? 'Whose ground it is' : 'Also here'}</W>, v: s.lord, tone: s.theirs ? 'blood' : undefined }, s.war && { k: <W k="hmwar">Being fought over</W>, v: 'Yes', tone: 'blood' }]} />
      {s.faces.length > 0 && <Faces>{s.faces.map((f) => v.refs[f.id] && <Face key={f.id} p={v.refs[f.id]} size="s" />)}</Faces>}
      {s.coming.length > 0 && <><p className="muted own-who">Have said that they’ll come</p><Faces>{s.coming.map((f) => v.refs[f.id] && <Face key={f.id} p={v.refs[f.id]} size="s" />)}</Faces></>}
      <Acts list={s.go} refs={v.refs} art="door" />
    </Section>
  );
}
export function Where({ house }: { house: () => void }) {
  const [at, setAt] = useState<number>(), [all, setAll] = useState(false), v = usePage<HomesView>('homes', at) as V | null | undefined;
  if (v === undefined) return <Loading what="Looking for the street" />;
  if (v === null) return null;
  const pick = (h: number) => setAt(h), away = v.people.filter((p) => !p.there), there = v.people.filter((p) => p.there);
  return <>
    <p className="line own-lives">You live in <b>{v.name}</b>. {v.address && typo(v.address)}.</p>
    <div className="columns">
      <div>
        <Plan v={v} pick={pick} />
        <label className="own-pick">Neighbourhood <select value={v.at} onChange={(e) => pick(Number(e.target.value))}>{v.boroughs.map((b) => <optgroup key={b} label={b}>{v.hoods.filter((h) => h.borough === b).map((h) => <option key={h.hood} value={h.hood}>{h.name}{h.men ? ` (${h.men})` : ''}</option>)}</optgroup>)}</select></label>
      </div>
      <One v={v} />
    </div>
    <Section title={v.at === v.home ? 'Who would come and live near you' : `Who would come to ${v.sel.name}`} tip={<>They go by what they think of you, who they’d have to bring, what they look after, the rents, and whose ground it is.</>}>
      {away.length ? <><div className="own-folk">{(all ? away : away.slice(0, FEW)).map((p) => v.refs[p.id] && (
        <PersonRow key={p.id} p={v.refs[p.id]} line={<>{typo(p.at)}, {p.hood}{p.brings > 0 ? `. Would bring ${p.brings} more` : ''}</>} end={p.bunk ? 'Goes where you go' : p.coming ? `Coming to ${p.coming}` : p.mind ? <Answer m={p.mind} /> : undefined}><Acts list={p.acts} refs={v.refs} art="door" /></PersonRow>))}</div>{away.length > FEW && <p className="own-none"><button type="button" className="plink" onClick={() => setAll(!all)}>{all ? 'Only the likeliest' : `And ${count(away.length - FEW, 'more', 'more')}`}</button></p>}</> : <Nothing>Everybody that you could ask lives there.</Nothing>}
    </Section>
    <div className="columns">
      <Section title={<W k="hmbunk">The bunk room</W>} aside={v.bunk.beds ? `${v.bunk.men.length} of ${v.bunk.beds}` : undefined}>
        {v.bunk.beds ? (v.bunk.men.length ? <div className="own-folk">{v.people.filter((p) => p.bunk).map((p) => v.refs[p.id] && <PersonRow key={p.id} p={v.refs[p.id]} line="Eats at your table"><Acts list={p.acts.filter((a) => a.key.startsWith('hb.'))} refs={v.refs} art="door" /></PersonRow>)}</div> : <Nothing>The beds are made. Nobody’s in them.</Nothing>) : <Nothing>You haven’t got one.</Nothing>}
        <Acts list={v.bunk.acts} refs={v.refs} art="door" />
        {!v.bunk.beds && v.life && <p className="own-none"><button type="button" className="plink" onClick={house}>Give a room to it</button></p>}
      </Section>
      <Section title={<W k="hmmoves">Who has moved</W>}>
        {v.moves.length ? <ol className="own-past own-moved">{v.moves.map((m, i) => <li key={i}><b>{m.d}</b><span>{v.refs[m.id] ? `${v.refs[m.id].first} ${v.refs[m.id].last}` : 'Somebody'}: {m.from} to {m.to}, {typo(m.why)}.</span></li>)}</ol> : <Nothing>Nobody has moved lately.</Nothing>}
      </Section>
    </div>
    {there.length > 0 && <p className="own-none">Already in {v.sel.name}: {there.map((p) => v.refs[p.id]).filter(Boolean).map((r) => `${r.first} ${r.last}`).join(', ')}.</p>}
  </>;
}
