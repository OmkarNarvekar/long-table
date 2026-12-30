// The umbrella, drawn. Every panel of it is somebody, shaded by how much they're carrying. Touch one to see who it is.
import { useState } from 'react';
import type { Page } from '../../../sim/v2/named';
import type { lawView } from '../../../sim/v2/law';
import { Hover, Linked, money, typo } from '../../components';
import { Face, Faces, Name, PersonCard, PersonRow } from '../../people';
import { Acts, cap, count, Gauge, KV, Nothing, Notice, Section, Sub, W } from '../bits';
import { OutfitName } from '../Outfits';
import './cover.css';

type LawV = Page<ReturnType<typeof lawView>>;
type V = LawV['cover'];
const X = 160, R = 148, H = 104, TOP = 26;
const rim = (i: number, n: number) => X - Math.cos((Math.PI * i) / n) * R;
const panel = (i: number, n: number) => { const a = rim(i, n), b = rim(i + 1, n); return `M${X} ${TOP}Q${a} ${TOP} ${a} ${H}Q${(a + b) / 2} ${H - 15} ${b} ${H}Q${b} ${TOP} ${X} ${TOP}Z`; };
function Drawn({ v, on, pick }: { v: V; on?: number; pick: (id: number) => void }) {
  const fs = v.friends, n = Math.max(fs.length, 1), wet = !!v.storm || !!v.clouds;
  return (
    <svg className={`cv-art ${v.state}`} viewBox="0 0 320 214" role="img" aria-label={`${v.word}. ${v.line}`}>
      {wet && <path className="rain" d={Array.from({ length: v.storm ? 26 : 9 }, (_, i) => { const x = (i * 67) % 318, y = (i * 41) % 84; return `M${x} ${y}l-5 16`; }).join('')} />}
      <path className="stick" d={`M${X} ${TOP - 12}V${TOP}M${X} ${H - 8}V188C${X} 208 ${X + 24} 208 ${X + 24} 190`} />
      {fs.length ? fs.map((f, i) => <path key={f.id} d={panel(i, n)} className={`p${on === f.id ? ' on' : ''}${f.away ? ' gone' : ''}`} style={{ fill: f.away ? 'none' : `color-mix(in srgb, var(--blood) ${Math.round(f.load * 0.8)}%, var(--paper-2))` }} onClick={() => pick(f.id)} />) : <path d={panel(0, 1)} className="p gone" />}
      {v.storm && v.storm.told > 0 && <path className="tear" d={`M${X + 44} ${TOP + 16}l9 20l-11 8l14 24l-8 12`} />}
    </svg>
  );
}
const some = (r: LawV['refs'], id: number) => (r[id] ? <Name p={r[id]} /> : <>Somebody</>);
export function Cover({ v, law, words }: { v: V; law: LawV; words?: { label: string; word: string }[] }) {
  const r = law.refs, [on, setOn] = useState<number>(), f = v.friends.find((x) => x.id === on) ?? v.friends[0], s = v.storm, u = law.umbrella;
  return (
    <div className="cv">
      <div className="cv-top">
        <figure><Drawn v={v} on={f?.id} pick={setOn} /></figure>
        <div>
          <p className={`cv-state${v.state === 'torn' ? ' blood' : ''}`}><W k="umbrella">{v.word}</W></p><p className="ink2">{typo(v.line)}</p>
          {v.keeps.length > 0 && <ul className="cv-keeps">{v.keeps.map((k) => <li key={k.key} className={k.up ? 'up' : ''}><Hover tip={<><h5>{k.label}</h5><div>{typo(k.tip)} {k.up ? 'Somebody could see to it.' : k.n ? 'You know somebody, but not today.' : 'You don’t know anybody for that.'}</div></>}>{k.label}</Hover></li>)}</ul>}
          {words && <KV rows={words.map((w) => ({ k: w.label, v: cap(w.word) }))} />}
        </div>
      </div>
      {v.clouds && <Notice>{some(r, v.clouds.by)} has been told to find out who helps you. {typo(v.clouds.why)} The first of your people will be sent for around {v.clouds.on}.</Notice>}
      {s && <Section title={<W k="cvstorm">It’s raining</W>} aside={`week ${s.week} of ${s.of}`} id="cover.storm">
        {r[s.by] && <PersonRow p={r[s.by]} line={<>Seeing your people, one a week.{s.next && <> Next is {some(r, s.next.who)}. {typo(s.next.word)}.</>}</>} />}
        {s.told > 0 ? <Gauge label={<W k="cvtold">What they’ve got</W>} n={(s.told / s.need) * 100} tone="blood" word={`${Math.min(s.told, s.need)} of the ${s.need} that they need`} /> : <Nothing>Nobody has told them anything yet.</Nothing>}
        {s.lines.map((l, i) => <p key={i} className={`cv-line${l.blood ? ' blood' : ''}`}><Linked text={l.t} /></p>)}<Acts wide list={s.acts} refs={r} art="paper" /></Section>}
      {v.friends.length > 0 && <Section title={<W k="cvfriend">Who’s holding it</W>} id="cover.friends">
        <div className="cv-hold">
          <Faces label="Who’s holding it">{v.friends.map((x) => <Face key={x.id} p={r[x.id]} name="last" note={x.away ? 'by the sea' : undefined} bar={x.load} gone={!!x.away} mark={x.load > 80 ? 'bending' : undefined} on={f?.id === x.id} onPick={() => setOn(x.id)} />)}</Faces>
          {f && <PersonCard key={f.id} p={r[f.id]} top={<Hover tip={typo(f.tip)}>{typo(f.title)}</Hover>} line={f.away ? `By the sea, until ${f.away}` : `${f.keeps.join(', ')}. ${f.where}.`} flag={f.load > 80 ? 'Carrying too much' : undefined} soon deeds={f.acts.length > 0 && <Acts list={f.acts} refs={r} art="table" />} press="What to do"
            rows={[{ k: <W k="cvload">Carrying</W>, v: f.loadWord, tone: f.load > 80 ? 'blood' : undefined }, { k: <W k="cvwarm">With you</W>, v: f.warmWord }, f.over && { k: <W k="cvover">Got there through</W>, v: some(r, f.over.who) }, !!f.stood && { k: 'Storms', v: `Stood through ${f.stood}` }]}>
            <div className="cv-did"><Sub><W k="cvdid">{f.clean ? 'What they’ve done for you' : 'What they could tell somebody'}</W></Sub>{f.did.length ? <ol>{f.did.map((d, i) => <li key={i}><time>{d.y}</time><span>{typo(d.t)}.</span></li>)}</ol> : <Nothing>Nothing yet.</Nothing>}{f.more > 0 && <p className="muted small">And {count(f.more, 'more thing')} before that.</p>}</div></PersonCard>}
        </div></Section>}
      {v.acts.length > 0 && <Section title={<W k="cvask">Ask for something</W>} id="cover.ask"><Acts wide list={v.acts} refs={r} art="telephone" /></Section>}
      {(u || law.holds.length > 0 || law.acts.length > 0) && <Section title={<W k="cvrent">Somebody else’s</W>} id="cover.rent">
        {u && <p className="cv-say"><b>{typo(cap(u.from))}</b> hold one over you for {money(u.price)} a month. {typo(u.good)}.{u.left !== undefined && <> <W k="cvcalls">{u.left ? `${count(u.left, 'call')} left this year.` : 'You’ve used all of this year’s calls.'}</W></>}{u.both && ' They can ask your friends for things, too.'}</p>}
        {law.holds.length > 0 && <p className="cv-say">You keep the rain off {law.holds.map((h, i) => <span key={h.id}>{i ? (i === law.holds.length - 1 ? ' and ' : ', ') : ''}<OutfitName id={h.id}>{h.name}</OutfitName> ({money(h.price)} a month)</span>)}. When the police look at them, one of your people has to ring.</p>}
        <Acts wide list={law.acts} refs={r} art="envelope" /></Section>}
      {v.theirs.length > 0 && <Section title={<W k="cvtheirs">Who keeps the others dry</W>} id="cover.theirs"><div className="cv-theirs">{v.theirs.map((t) => <PersonCard key={t.id} p={r[t.id]} top={typo(t.title)} line={typo(t.outfit)} rows={[{ k: 'Carrying', v: t.word, tone: t.load > 80 ? 'blood' : undefined }]} press="Make it heavier" deeds={t.acts.length > 0 && <Acts list={t.acts} refs={r} art="telephone" />} />)}</div></Section>}
      {(v.signs.length > 0 || v.past.length > 0 || v.log.length > 0) && <Section title={<W k="cvsky">The sky</W>} id="cover.sky">{v.signs.map((t) => <p key={t} className="cv-line">{typo(t)}</p>)}
        <ol className="cv-past">{[...v.past.map((q) => ({ y: q.y, t: `${q.broke ? 'It came through.' : 'It blew over.'} ${q.stood} stood${q.fell ? `, and ${q.fell} talked` : ''}.` })), ...v.log].map((l, i) => <li key={i}><time>{l.y}</time><span><Linked text={l.t} /></span></li>)}</ol></Section>}
    </div>
  );
}
/** The bonds that are out. */
export function Bonds({ v, refs: r }: { v: NonNullable<LawV['bail']>; refs: LawV['refs'] }) {
  return (
    <Section title={<W k="bonds">Out on bail</W>} id="law.bail" aside={v.nights > 0 ? `${count(v.nights, 'night')} at the courthouse` : undefined}>
      <div className="dp-two"><div>
        {v.bonds.map((b) => { const line = <>{money(b.sum)}, against {typo(b.on)}. {b.ran ? 'Nobody knows where they are.' : `${typo(cap(b.word))}.`}{b.sold && <span className="blood"> {typo(cap(b.sold))} have the paper.</span>}</>, deeds = <Acts list={b.acts} refs={r} art="alley" />; return r[b.who] ? <PersonRow key={b.id} p={r[b.who]} line={line} end={b.ran ? 'gone' : `court on ${b.due}`} tone={b.ran ? 'blood' : undefined}>{deeds}</PersonRow> : <div key={b.id}>{line}{deeds}</div>; })}
        {!v.bonds.length && <Nothing>Nobody of yours is out on a bond.</Nothing>}
        {v.past.length > 0 && <><Sub>Nights before</Sub><ol className="cv-past">{v.past.map((p, i) => <li key={i}><time>{p.y}</time><span>{p.home} of {p.of} home by breakfast. {p.talked ? `${p.talked} talked.` : 'Nobody talked.'}</span></li>)}</ol></>}
      </div><div>
        {v.lenders.map((l) => r[l.id] && <PersonRow key={l.id} p={r[l.id]} note={l.kind} line={l.tip} end={`${l.fee}% on the bond`} />)}
        {v.paper.map((b) => r[b.who] && <PersonRow key={b.id} p={r[b.who]} note={b.outfit} line="You’ve got the paper on this one."><Acts list={b.acts} refs={r} art="telephone" /></PersonRow>)}
        <Acts list={v.acts} refs={r} art="envelope" />
      </div></div>
    </Section>
  );
}
