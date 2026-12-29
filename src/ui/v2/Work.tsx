// The Work in v2. Everything there is to do, large or small, is a lead: somebody told you, somebody loses by it, and you go and do it
// yourself, send a man, or leave it. Under it, what the last jobs left behind.
import { Ladders } from './High';
import { useState } from 'react';
import type { JobCard, WorkView } from '../../sim/view3';
import type { workView } from '../../sim/v2/workpage';
import { sim } from '../client';
import { Fold, Hover, Loading, money, PersonLink, Portrait, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { ARCH_DESC, Deniables, payLine, PlanJob, Said, Trades, wordOf } from '../screens/Work';
import { Acts, cap, Card, count, Gauge, Log, usePage, W } from './bits';
import { Craft, Regard } from './Craft';
import { Cases, LooseCard, Robbed } from './Trail';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof workView>>>>;
type Face = V['faces'][number];
type Find = V['finds'][number];

export function V2Work() {
  const nav = useNav(), b = useQuery<WorkView>({ q: 'work' }), v = usePage<ReturnType<typeof workView>>('work'), [plan, setPlan] = useState<number>();
  if (!b || !v) return <Loading what="Asking around" />;
  const r = v.refs, planning = b.board.find((j) => j.id === plan && !j.score);
  const say = async (cmd: Parameters<typeof sim.command>[0], ok = '') => { const x = await sim.command<string>(cmd); if (x || ok) nav.toast(x || ok); nav.refresh(); };
  const idea = async (key: string, hood: number) => { const x = await sim.command<string | { job: number; score?: boolean }>({ c: 'job_own', key, hood }); if (typeof x === 'string') { nav.toast(x); return; } nav.refresh(); if (x.score) nav.score(x.job); else await sim.command({ c: 'ext', act: 'do', arg: { key: `out.go:${x.job}` } }).then((no) => { if (no) { nav.toast(`${String(no)} It's on your list now.`); } nav.refresh(); }); };
  const n = b.board.length + v.finds.length, other = v.loose.filter((l) => !v.cases.some((k) => k.job === l.job));
  return (
    <div className="work v2-work">
      <h1>The Work</h1>
      <p className="ink2">Everything here came from somebody, and takes something from somebody. Go yourself, send a man, or leave it alone. It can be anywhere in the city.</p>
      <div className="you-strip">
        <div><span className="k">What you are</span><span className="v"><Hover tip={ARCH_DESC[b.you.archetype] ?? ''}>{b.you.word}</Hover></span></div>
        <div><span className="k"><T k="trades">Good at</T></span><span className="v">{b.you.specialities.join(', ') || 'nothing yet'}</span></div>
        <div><span className="k"><Hover tip="Going out on a job takes three hours, a small night takes two.">Hours today</Hover></span><span className="v">{b.you.hours} of {b.you.dayHours}</span></div>
      </div>

      {v.robbed && <Robbed v={v.robbed} />}
      <Ladders v={v} />
      {(v.cases.length > 0 || v.low !== undefined) && <Cases v={v} />}
      {other.length > 0 && <><div className="tab-label blood"><span><W k="loose">NOT OVER YET</W></span></div>
        <div className="desk-grid v2-grid">{other.map((l) => <LooseCard key={l.id} l={l} r={r} about />)}</div></>}

      {v.hauls.length > 0 && <><div className="tab-label"><span><W k="cellar">IN THE CELLAR</W></span></div>
        <div className="desk-grid v2-grid">{v.hauls.map((h) => <Card key={h.id} refs={r} top={h.since < 1 ? 'Since this month' : `For ${count(h.since, 'month')}`} name={typo(h.label)} rows={[{ k: 'Worth', v: money(h.worth) }]} acts={h.acts} art="car" tabs="What to do with it"><Gauge label="How badly it's wanted" n={h.hot} tone="law" word={h.word} tip="The better buyers won't touch a thing until this has come down. It comes down by itself, in weeks." /></Card>)}</div></>}

      {b.hand.length > 0 && <><div className="tab-label"><span>IN HAND</span></div>{b.hand.map((x) => <div key={x.id} className="run-row hand"><div><b>{x.label}</b> <span className="muted">in {x.hood}</span></div><div className="small">{x.days <= 0 ? 'It is tonight' : x.days === 1 ? 'Tomorrow night' : `${x.night}, in ${x.days} days`}.</div><button className="btn primary" onClick={() => nav.score(x.id)}>Open the file</button></div>)}</>}
      {b.running.length > 0 && <><div className="tab-label"><span>UNDER WAY</span></div>{b.running.map((x) => <div key={x.id} className="run-row"><div><b>{x.label}</b> <span className="muted">in {x.hood}, {x.approach.toLowerCase()}</span></div><div className="small">{x.mine ? 'Your job' : <>Led by <PersonLink p={x.leader} /></>}{x.crew.map((c, i) => <span key={c.id}>{i ? ', ' : ', with '}<PersonLink p={c} /></span>)}. {x.due && <span className="muted">Happens {x.due}.</span>}</div></div>)}</>}

      <div className="tab-label"><span>WHAT YOU'VE HEARD</span><span>{n ? count(n, 'lead') : ''}</span></div>
      {!b.you.canLead && b.you.why && <div className="notice">{b.you.why}</div>}
      {n === 0 && <p className="muted">Nobody has told you anything lately. Go and look for it.</p>}
      <div className="jobs">
        {b.board.map((j) => <Lead key={j.id} j={j} f={v.faces[j.id]} r={r} you={b.you} onPlan={() => (j.score ? nav.score(j.id) : setPlan(j.id))} onSend={() => void say({ c: 'job_send', job: j.id }, 'It is set.')} onDrop={() => void say({ c: 'job_drop', job: j.id })} />)}
        {v.finds.map((f) => <Small key={f.id} f={f} r={r} />)}
      </div>
      <div className="columns v2-look"><div><div className="tab-label"><span><W k="lookwork">LOOK FOR MORE</W></span></div>
        {v.looking.map((l) => <p key={l.hood} className="notice calm">You're asking about in {l.hood}. You should hear something in {count(l.days, 'day')} or so.</p>)}
        <Acts list={v.look} art="street" /></div>
        <div><div className="tab-label"><span><W k="knowing">WHERE YOU KNOW YOUR WAY</W></span></div>{v.known.map((h) => <Gauge key={h.name} label={h.name} n={h.n} />)}</div></div>

      <div className="columns"><div><Craft v={v} /></div><div><Regard v={v} /></div></div>

      {b.ideas.length > 0 && <Fold id="v2-ideas" title="YOUR OWN IDEAS" aside="an hour to put together"><div className="ideas">{b.ideas.map((x) => <div key={`${x.key}-${x.hoodId}`} className="idea"><div className="top"><span className="cat">{x.cat}</span>{x.fit && <span className="fit">{x.fit}</span>}</div><div className="l">{x.label}</div><div className="h">{x.blurb}</div><div className="foot"><span className="muted small">{x.hood}</span><button className="btn" disabled={!b.you.canLead || b.you.hours < 1} onClick={() => void idea(x.key, x.hoodId)}>Put it together</button></div></div>)}</div></Fold>}

      <div className="columns">
        <div>
          <div className="tab-label"><span><W k="buyer">WHO BUYS FROM YOU</W></span></div>
          {v.buyers.length === 0 && <p className="muted small">Nobody yet. You'll meet them.</p>}
          {v.buyers.map((x) => <div key={x.who} className="mem"><span>{r[x.who] && <PersonLink p={r[x.who]} />} <span className="muted small">{x.label}. {typo(x.line)}</span></span><span className="wt"><Hover tip="What you get for each dollar's worth.">{x.rate}¢</Hover></span></div>)}
          {(v.secrets.length > 0 || v.told.length > 0) && <><div className="tab-label"><span><W k="secrets">WHAT NOBODY KNOWS</W></span></div>
            {v.secrets.map((s, i) => <div key={i} className="mem"><span>{typo(s.label)} <span className="muted small">{s.months} months more, and it's safe</span></span><span className="wt">{money(s.take)}</span></div>)}
            {v.told.map((d, i) => <div key={i} className="mem"><span>{typo(d.label)} <span className="muted small">{d.claimed ? 'Everybody knows that it was you.' : d.blamed ? `They blame ${d.blamed} for it.` : 'Nobody ever found out.'}</span></span><span className="wt">{money(d.take)}</span></div>)}
            <Acts list={v.claim} art="car" /></>}
        </div>
        <div>
          <div className="tab-label"><span>DONE</span></div>
          {b.done.length === 0 && <p className="muted small">Nothing yet.</p>}
          {b.done.map((d) => <Hover key={d.id} as="div" className={`done-row ${d.result}`} tip={<div className="small">{d.text}</div>}><span className="yr">{d.date}</span>{d.score ? <button className="plink" onClick={() => nav.score(d.id)}>{d.label}</button> : <span>{d.label}</span>}<span className={`res ${d.result}`}>{d.result === 'clean' ? (d.take ? money(d.take) : 'clean') : d.result}</span></Hover>)}
          {v.gone.length > 0 && <><div className="tab-label"><span><Hover tip="Leads that you left alone. Somebody else may have wanted them more.">WHAT BECAME OF THE REST</Hover></span></div><Log rows={v.gone} /></>}
        </div>
      </div>
      {b.set.length > 0 && <Fold id="v2-set" title="PEOPLE YOU'VE WORKED WITH" aside={count(b.set.length, 'name')}>{b.set.map((x) => <div key={x.ref.id} className="mem"><span><PersonLink p={x.ref} /> <span className="muted small">{x.roles.join(', ')}</span></span><span className="wt">{count(x.jobs, 'job')}</span></div>)}</Fold>}
      <Trades v={b} />
      {b.deniables.length > 0 && <Deniables v={b} />}
      {planning && <PlanJob j={planning} onClose={() => setPlan(undefined)} />}
    </div>
  );
}

const Chip = ({ f }: { f: { whose: string; short: string; tip?: string; tip2?: string } }) => <span className={`v2-whose ${f.whose}`}><Hover tip={<><h5>{f.short}</h5><div>{f.tip2 ?? f.tip}</div></>}>{f.short}</Hover></span>;

/** One job. The same shape whatever it is: where, who told you, who loses, what you know, and what to do about it. */
function Lead({ j, f, r, you, onPlan, onSend, onDrop }: { j: JobCard; f?: Face; r: V['refs']; you: WorkView['you']; onPlan: () => void; onSend: () => void; onDrop: () => void }) {
  const best = j.approaches.find((a) => a.key === j.def) ?? j.approaches[0], pay = j.usual?.pay ?? best?.pay, by = f?.by !== undefined ? r[f.by] : undefined, who = f?.who !== undefined ? r[f.who] : undefined, mine = f?.acts.some((a) => a.key.startsWith('out.go'));
  return (
    <article className={`jobcard ${j.cat} v2-leadcard`}>
      <div className="top"><span className="cat">{f?.night ? <Hover tip={<><h5>{f.night.label}</h5><div>{f.night.tip}</div></>}>{f.night.label}</Hover> : j.catLabel}</span>{f && <Chip f={f} />}</div>
      <div className="l">{typo(j.label)}</div>
      <div className="small muted">{j.venue ? `${j.venue}, ` : ''}{j.hood}{f && <>: <W k="knowing">{f.home ? 'home' : f.knowWord}</W></>}. Until {j.expires}.</div>
      <p className="h">{typo(j.blurb)}</p>
      {f?.asked !== undefined && r[f.asked] && <div className="job-mark small"><PersonLink p={r[f.asked]} /> <W k="asked">asked for you</W>.</div>}
      {j.meant && <div className="job-mark small">This was put aside for <PersonLink p={j.meant} />'s crew.</div>}
      {j.eye && <div className="job-mark small"><PersonLink p={j.eye.by} />'s crew will have it on {j.eye.until}, if you don't.</div>}
      {by && <div className="v2-from"><Portrait p={by} size={38} /><div className="small">{f?.how ? typo(f.how) : <><PersonLink p={by} /> wants it done.</>} {f?.wants && <span className="ink2">{typo(f.wants)}</span>}</div></div>}
      {f && (who || f.firm) && <div className="small"><b><W k="whosemoney">Who loses</W>:</b> {who ? <PersonLink p={who} /> : cap(f.firm!)}. <span className="ink2">{typo(f.line)}</span></div>}
      {j.word && <div className="small"><b><Said word={j.word} />:</b> {wordOf(j.word)}.</div>}
      {f?.moves.map((m) => <div key={m} className="small ink2">{typo(m)}</div>)}
      {f && (f.seen.length > 0 || f.more) && <div className="v2-known small"><b><W k="scouting">What you've seen</W>:</b> {f.seen.length === 0 ? 'nothing yet.' : ''}{f.seen.length > 0 && <ul>{f.seen.map((s) => <li key={s.title}><Hover tip={s.text}>{s.title}</Hover>{s.id !== undefined && r[s.id] && <>: <PersonLink p={r[s.id]} /></>}{s.helps.length > 0 && <span className="muted"> (somebody for {s.helps.join(', or ')})</span>}</li>)}</ul>}{f.known ? ' There are no more surprises in it.' : ''}</div>}
      <dl className="figures">{pay && <div><dt><Hover tip="What it should bring in, before anybody is paid.">Pays</Hover></dt><dd>{payLine(pay)}</dd></div>}<div><dt><Hover tip="How rough it gets for whoever is there if it goes wrong.">Risk</Hover></dt><dd>{j.danger}</dd></div></dl>
      <Acts list={f?.acts} art="alley" />
      <div className="foot"><button className="btn" onClick={onDrop}>Let it go</button>
        {j.send && !f?.acts.some((a) => a.key.startsWith('up.')) && <button className="btn" disabled={you.hours < 1} title={`${j.send.n} does it, and about ${money(j.send.pay[0])} to ${money(j.send.pay[1])} comes up to you. The risk is his.`} onClick={onSend}>Send {j.send.n.split(' ')[0]}</button>}
        {(j.score || !mine) && <button className="btn primary" disabled={!you.canLead || !j.fits} title={j.fits ? undefined : j.noFit} onClick={onPlan}>{j.score ? 'Open the file' : 'Set it up'}</button>}</div>
    </article>
  );
}
function Small({ f, r }: { f: Find; r: V['refs'] }) {
  const by = f.by !== undefined ? r[f.by] : undefined;
  return (
    <article className="jobcard v2-leadcard small-lead">
      <div className="top"><span className="cat"><Hover tip="Quick work for a small crew. A few choices, and home by two.">A small night</Hover></span><Chip f={f} /></div>
      <div className="l">{typo(cap(f.place))}</div>
      <div className="small muted">{f.hood}: <W k="knowing">{f.home ? 'home' : f.knowWord}</W>. For {count(f.days, 'more day')}.</div>
      <p className="h">{typo(f.line)} <b>{cap(f.prize)}.</b> {typo(f.about)}</p>
      <div className="small ink2">In the way: {f.way}. {typo(f.wayLine)}</div>
      {by && <div className="v2-from"><Portrait p={by} size={38} /><div className="small"><PersonLink p={by} /> heard about it.</div></div>}
      <dl className="figures"><div><dt>About</dt><dd>{money(f.pay)}</dd></div><div><dt>Risk</dt><dd>{f.risk}</dd></div></dl>
      <Acts list={f.acts} art="alley" />
    </article>
  );
}
