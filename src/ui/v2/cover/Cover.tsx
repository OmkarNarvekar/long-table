// The umbrella, drawn. Every panel of it is somebody, shaded by how much they're carrying. Touch one to see who it is.
import { useState } from 'react';
import type { Page } from '../../../sim/v2/named';
import type { lawView } from '../../../sim/v2/law';
import { Hover, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, cap, Card, count, Gauge, Log, W } from '../bits';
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
      {fs.length ? fs.map((f, i) => <path key={f.id} d={panel(i, n)} className={`p${on === f.id ? ' on' : ''}${f.away ? ' gone' : ''}`} style={{ fill: f.away ? 'none' : `color-mix(in srgb, var(--blood) ${Math.round(f.load * 0.8)}%, var(--paper-2, #ddd2b8))` }} onClick={() => pick(f.id)} />) : <path d={panel(0, 1)} className="p gone" />}
      {v.storm && v.storm.told > 0 && <path className="tear" d={`M${X + 44} ${TOP + 16}l9 20l-11 8l14 24l-8 12`} />}
    </svg>
  );
}
export function Cover({ v, law }: { v: V; law: LawV }) {
  const r = law.refs, [on, setOn] = useState<number>(), f = v.friends.find((x) => x.id === on) ?? v.friends[0], s = v.storm, link = (id: number) => (r[id] ? <PersonLink p={r[id]} /> : 'Somebody');
  return (
    <div className="cv">
      <div className="cv-top"><Drawn v={v} on={f?.id} pick={setOn} /><div><h1><W k="umbrella">{v.word}</W></h1><p className="ink2">{typo(v.line)}</p>
        {v.keeps.length > 0 && <ul className="cv-keeps">{v.keeps.map((k) => <li key={k.key} className={k.up ? 'up' : ''}><Hover tip={<><h5>{k.label}</h5><div>{typo(k.tip)} {k.up ? 'Somebody could see to it.' : k.n ? 'You know somebody, but not today.' : 'You don\'t know anybody for that.'}</div></>}>{k.label}</Hover></li>)}</ul>}</div></div>
      {v.clouds && <p className="notice">{link(v.clouds.by)} has been told to find out who helps you. {typo(v.clouds.why)} The first of your people will be sent for around {v.clouds.on}.</p>}
      {s && <section className="cv-storm"><div className="tab-label"><span><W k="cvstorm">IT'S RAINING</W></span><span>week {s.week} of {s.of}</span></div>
        <div className="cv-by">{r[s.by] && <Portrait p={r[s.by]} size={64} />}<div>{link(s.by)} is seeing your people, one a week.{s.next && <> Next is {link(s.next.who)}. <span className="ink2">{typo(s.next.word)}.</span></>}</div></div>
        <Gauge label={<W k="cvtold">What they've got</W>} n={(s.told / s.need) * 100} tone="blood" word={s.told ? `${Math.min(s.told, s.need)} of the ${s.need} that they need` : 'Nothing yet'} />
        {s.lines.map((l, i) => <p key={i} className={`cv-line${l.blood ? ' blood' : ''}`}>{typo(l.t)}</p>)}<Acts list={s.acts} refs={r} art="paper" /></section>}
      {v.friends.length > 0 && <><div className="tab-label"><span><W k="cvfriend">WHO'S HOLDING IT</W></span><span>{count(v.friends.length, 'person', 'people')}</span></div>
        <div className="cv-row" role="tablist">{v.friends.map((x) => r[x.id] && <button key={x.id} role="tab" aria-selected={f?.id === x.id} aria-label={`${r[x.id].name}, ${x.title}. ${x.loadWord}`} className={x.away ? 'gone' : ''} onClick={() => setOn(x.id)}><Portrait p={r[x.id]} size={54} /><i style={{ width: `${Math.max(4, x.load)}%` }} className={x.load > 80 ? 'hot' : ''} /></button>)}</div>
        {f && <Card key={f.id} p={r[f.id]} refs={r} top={<Hover tip={typo(f.tip)}>{typo(f.title)}</Hover>} line={f.away ? `By the sea, until ${f.away}` : `${f.keeps.join(', ')}. ${f.where}.`} flag={f.load > 80 ? 'Bending' : undefined} acts={f.acts} tabs="What you can do" art="table"
          rows={[{ k: <W k="cvload">Carrying</W>, v: f.loadWord, tone: f.load > 80 ? 'blood' : undefined }, { k: <W k="cvwarm">With you</W>, v: f.warmWord }, ...(f.over ? [{ k: <W k="cvover">Got there through</W>, v: link(f.over.who) }] : []), ...(f.stood ? [{ k: 'Storms', v: `Stood through ${f.stood}` }] : [])]}>
          <div className="cv-did"><b><W k="cvdid">{f.clean ? 'What they\'ve done for you' : 'What they could tell somebody'}</W></b>{f.did.length ? f.did.map((d, i) => <div key={i}><span>{d.y}</span>{typo(d.t)}.</div>) : <div>Nothing yet.</div>}{f.more > 0 && <div className="muted">And {count(f.more, 'more thing')} before that.</div>}</div></Card>}</>}
      <div className="tab-label"><span><W k="cvask">ASK FOR SOMETHING</W></span></div><Acts list={v.acts} refs={r} art="telephone" />
      {(law.umbrella || law.holds.length > 0 || law.acts.length > 0) && <div className="tab-label"><span><W k="cvrent">SOMEBODY ELSE'S</W></span></div>}
      {law.umbrella ? <p><b>{cap(law.umbrella.from)}</b> hold one over you for {money(law.umbrella.price)} a month. {law.umbrella.good}.{law.umbrella.left !== undefined && <> <W k="cvcalls">{law.umbrella.left ? `${count(law.umbrella.left, 'call')} left this year.` : 'You\'ve used all of this year\'s calls.'}</W></>}{law.umbrella.both && ' They can ask your friends for things, too.'}</p> : null}
      {law.holds.map((h) => <div key={h.id} className="mem"><span>You keep the rain off {h.name}<div className="small muted">{money(h.price)} a month. When the police look at them, one of your people has to ring.</div></span></div>)}
      <Acts list={law.acts} refs={r} art="envelope" />
      {v.theirs.length > 0 && <><div className="tab-label"><span><W k="cvtheirs">WHO KEEPS THE OTHERS DRY</W></span></div><div className="desk-grid v2-grid">{v.theirs.map((t) => <Card key={t.id} p={r[t.id]} refs={r} top={typo(t.outfit)} line={typo(t.title)} rows={[{ k: 'Carrying', v: t.word, tone: t.load > 80 ? 'blood' : undefined }]} acts={t.acts} tabs="Make it heavier" art="telephone" />)}</div></>}
      {(v.signs.length > 0 || v.past.length > 0) && <><div className="tab-label"><span><W k="cvsky">THE SKY</W></span></div>{v.signs.map((t) => <p key={t} className="cv-line">{typo(t)}</p>)}{v.past.map((q, i) => <p key={i} className="cv-line">{q.y}. {q.broke ? 'It came through.' : 'It blew over.'} {q.stood} stood{q.fell ? `, and ${q.fell} talked` : ''}.</p>)}</>}
      {v.log.length > 0 && <Log rows={v.log} />}
    </div>
  );
}
/** The bonds that are out, on the page about you and the law. */
export function Bonds({ v, refs }: { v: NonNullable<LawV['bail']>; refs: LawV['refs'] }) {
  const link = (id: number) => (refs[id] ? <PersonLink p={refs[id]} /> : 'Somebody');
  return <><div className="tab-label"><span><W k="bonds">OUT ON BAIL</W></span>{v.nights > 0 && <span>{count(v.nights, 'night')} at the courthouse</span>}</div>
    <div className="columns"><div>
      {v.bonds.map((b) => <div key={b.id} className="cv-bond"><b>{link(b.who)}</b>, {money(b.sum)}, against {typo(b.on)}.<div className="small muted">{b.ran ? 'Nobody knows where he is.' : `Court is on ${b.due}. ${typo(b.word)}.`}{b.sold && <span className="blood"> {cap(b.sold)} have the paper.</span>}</div><Acts list={b.acts} refs={refs} art="alley" /></div>)}
      {!v.bonds.length && <p className="ink2">Nobody of yours is out on a bond.</p>}
      {v.past.map((p, i) => <div key={i} className="mem"><span>{p.y}. {p.home} of {p.of} home by breakfast<div className="small muted">{p.talked ? `${p.talked} talked` : 'Nobody talked'}</div></span></div>)}
    </div><div>
      {v.lenders.map((l) => <div key={l.id} className="mem"><span>{link(l.id)}, {typo(l.kind)}<div className="small muted">{l.fee}% on the bond. {typo(l.tip)}</div></span></div>)}
      {v.paper.map((b) => <div key={b.id} className="cv-bond">You've got the paper on <b>{link(b.who)}</b>, of {typo(b.outfit)}.<Acts list={b.acts} refs={refs} art="telephone" /></div>)}
      <Acts list={v.acts} refs={refs} art="envelope" />
    </div></div></>;
}
