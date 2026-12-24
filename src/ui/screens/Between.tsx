// What there is between the player and one other person, and what he can do about it. A man's page used to end in a wall
// of buttons; now it opens on how he feels, what he is after and what has been promised, and there are four doors.
import { type ReactNode, useEffect, useState } from 'react';
import type { ActionOpt, ActionView, BetweenView, Dossier, PlotView, SeeRow, SitPlace, WayView, WordRow } from '../../sim/viewtypes';
import { cap1, Fold, Hover, Linked, money, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { actionArt } from '../art';
import { AskSheet } from './Talk';

type Done = { ok: boolean; text: string };
/** Do it, and show what came of it as a letter; a refusal is a line at the foot of the page. */
function useDo() {
  const nav = useNav();
  return async (cmd: Parameters<typeof sim.command>[0], title: string, stamp: string, art?: string) => {
    const r = await sim.command<Done | string>(cmd);
    const res = typeof r === 'string' ? { ok: true, text: r } : r;
    if (!res?.text) { nav.refresh(); return; }
    if (!res.ok) { nav.toast(res.text); nav.refresh(); return; }
    nav.letter({ title, text: res.text, art, stamp });
  };
}
const price = (hours: number, cost: number) => [hours ? `${hours}h` : '', cost ? money(cost) : ''].filter(Boolean).join(' · ');

// ---------------------------------------------------------------- promises

export function Words({ rows, named }: { rows: WordRow[]; named?: boolean }) {
  const act = useDo();
  return (
    <>
      {rows.map((x) => (
        <div key={x.id} className={`word-row${x.soon && x.mine ? ' soon' : ''}`}>
          <span><Linked text={x.line} p={named ? x.who : undefined} /></span>
          {x.pay !== undefined && <button className="btn" disabled={!x.can} onClick={() => act({ c: 'payback', id: x.id }, 'You paid it back', 'YOUR WORD', 'envelope')}>{x.can ? `Pay ${money(x.pay)}` : `${money(x.pay)}, and you do not have it`}</button>}
          {x.back && <button className="plink small" title={x.back} onClick={() => act({ c: 'takeback', id: x.id }, 'You took it back', 'YOUR WORD', 'door')}>Tell {x.who.sex === 'f' ? 'her' : 'him'} it can’t be done</button>}
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- what he is after

function Way({ id, y }: { id: number; y: WayView }) {
  const act = useDo();
  const subs = y.subs?.filter((s) => !s.off);
  const [sub, setSub] = useState(subs?.[0]?.key);
  return (
    <div className="way">
      <div><b className="cond">{y.label}</b>{(y.block ?? y.hint) && <div className={`small ${y.block ? 'blood' : 'muted'}`}>{y.block ?? y.hint}</div>}
        {subs && subs.length > 1 && <select className="wide" value={sub} onChange={(e) => setSub(e.target.value)} aria-label={y.label}>{subs.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>}</div>
      <span className="stat">{price(y.hours, y.cost)}</span>
      <button className="btn" disabled={!!y.block} onClick={() => act({ c: 'way', who: id, key: y.key, sub }, y.label, 'WHAT HE WAS AFTER', 'envelope')}>Do it</button>
    </div>
  );
}

function Want({ d, b }: { d: Dossier; b: BetweenView }) {
  const [ask, setAsk] = useState<number>();
  const nav = useNav();
  const q = b.want, f = d.ref.sex === 'f';
  if (!q) return null;
  if (!q.known) return <p className="want-none">{q.badWord} You would have to sit down with {f ? 'her' : 'him'} to find out what.</p>;
  return (
    <div className={`want b${q.bad}`}>
      <div className="tab-label"><span>WHAT {f ? 'SHE' : 'HE'} IS AFTER</span><span>{q.badWord}</span></div>
      <p><Linked text={q.line ?? ''} p={q.about} /></p>
      {q.road && <p className={`road r${q.road.n}`}>{q.road.line}{q.how && ` ${q.how}`}</p>}
      {q.ways.map((y) => <Way key={y.key} id={d.ref.id} y={y} />)}
      {q.givers.map((g) => (
        <div key={g.who.id} className="way">
          <div><b className="cond">It is <PersonLink p={g.who} />’s to give</b><div className={`small ${g.bar ? 'blood' : 'muted'}`}>{g.text}</div></div>
          <span className="stat" />
          <button className="btn" disabled={!!g.bar} onClick={() => setAsk(g.who.id)}>Ask {g.who.first}</button>
        </div>
      ))}
      {ask !== undefined && <AskSheet id={ask} start="for_him" sub={String(d.ref.id)} onClose={(did) => { setAsk(undefined); if (did) nav.refresh(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------- a plot

function Room({ r }: { r: NonNullable<PlotView['room']> }) {
  const all = Math.max(1, r.for + r.idle + r.against);
  return (
    <div className="roombar" role="img" aria-label={`With you ${r.for}, undecided ${r.idle}, against ${r.against}`}>
      <div className="bar"><i className="f" style={{ width: `${(r.for / all) * 100}%` }} /><i className="u" style={{ width: `${(r.idle / all) * 100}%` }} /><i className="a" style={{ width: `${(r.against / all) * 100}%` }} /></div>
      <div className="small muted"><span>with you</span><span>waiting to see</span><span>against</span></div>
    </div>
  );
}
const VERDICT: Record<PlotView['could'][number]['verdict'], string> = { yes: 'would come in', near: 'might be turned', no: 'would not', unknown: 'who knows' };

export function PlotCard({ p }: { p: PlotView }) {
  const nav = useNav();
  const act = useDo();
  const [ask, setAsk] = useState<number>();
  const [sure, setSure] = useState<string>();
  const doIt = (k: 'table' | 'go' | 'off', label: string) => {
    if (sure !== k) { setSure(k); return; }
    setSure(undefined);
    act({ c: 'plot', op: k, id: p.id }, label, 'THE PLOT', k === 'table' ? 'table' : k === 'go' ? 'car' : 'door');
  };
  return (
    <div className="plot">
      <div className="plot-head">
        <h3>{p.title}</h3>
        <Hover className="term" tip={<><h5>{p.pct} in 100</h5>{p.basis.map((x, i) => <div key={i} className="small">{x}</div>)}</>}><span className="pct"><b>{p.pct}</b> in 100, {p.pctWord}</span></Hover>
      </div>
      <p className="ink2">{p.line} {p.risk}</p>
      {p.room && <Room r={p.room} />}
      {p.ready !== undefined && <div className="small">{p.readyWord}<span className="op-bar inline"><i style={{ width: `${Math.max(3, p.ready)}%` }} /></span></div>}
      {p.heir && <p className="small ink2">It would go to <PersonLink p={p.heir} />.</p>}
      <ul className="small ink2">{p.basis.map((x, i) => <li key={i}>{x}</li>)}</ul>
      {p.in.length > 0 && <h4 className="who-h">With you</h4>}
      {p.in.map((x) => <div key={x.who.id} className="way"><div><PersonLink p={x.who} /><div className="small muted">{x.brings}</div></div><span className="stat" /><button className="plink small" onClick={() => act({ c: 'plot', op: 'out', id: p.id, who: x.who.id }, `Without ${x.who.first}`, 'THE PLOT', 'door')}>Leave {x.who.sex === 'f' ? 'her' : 'him'} out</button></div>)}
      {p.knew.length > 0 && <p className="small blood">Knows about it and is not in it: {p.knew.map((q, i) => <span key={q.id}>{i > 0 && ', '}<PersonLink p={q} /></span>)}.</p>}
      {p.could.length > 0 && <h4 className="who-h">Who could be asked</h4>}
      {p.could.map((x) => (
        <div key={x.who.id} className="way">
          <div><PersonLink p={x.who} /> <span className={`tone ${x.verdict}`}>{VERDICT[x.verdict]}</span><div className="small muted">{[x.brings, x.why, x.risk].filter(Boolean).join(' ')}</div></div>
          <span className="stat" />
          <button className="btn" disabled={!!x.block} title={x.block} onClick={() => setAsk(x.who.id)}>Ask {x.who.sex === 'f' ? 'her' : 'him'} in</button>
        </div>
      ))}
      <div className="plot-acts">
        {p.acts.map((a) => (
          <button key={a.key} className={`act${a.key === 'off' ? '' : ' hard'}`} disabled={!!a.off} onClick={() => doIt(a.key, a.label)}>
            <span className="l">{sure === a.key ? `${a.label}. Sure?` : a.label}</span><span className="h">{a.off ?? a.hint}{a.hours && !a.off ? ` · ${a.hours}h` : ''}</span>
          </button>
        ))}
      </div>
      {ask !== undefined && <AskSheet id={ask} start="join" onClose={(did) => { setAsk(undefined); if (did) nav.refresh(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------- the four doors

type Door = 'sit' | 'ask' | 'do' | 'against';
const ASK = new Set(['callin', 'askfavour', 'errand', 'lessons', 'elders', 'asktrade', 'asktrade_home', 'job_with', 'in_ask', 'in_bring', 'in_tier', 'in_letter']);
const KEEP = new Set(['evening', 'athome', 'daysout', 'club', 'birthday', 'runwith', 'wake']);
const HELP = new Set(['standup']);
const doorOf = (a: ActionView): Door => (ASK.has(a.key) ? 'ask' : KEEP.has(a.key) ? 'sit' : HELP.has(a.key) ? 'do' : a.group === 'hard' || a.group === 'scheme' || a.key === 'vendetta' ? 'against' : 'do');
const STAMP: Record<Door, string> = { sit: 'AN EVENING', ask: 'ASKING', do: 'KINDNESS AND DEBT', against: 'A HARD THING' };

const ways = (n: number) => (n === 0 ? 'not today' : n === 1 ? '1 way' : `${n} ways`);
/** One thing that can be done, as one line; its ways open under it. */
function VerbRow({ a, id, door }: { a: ActionView; id: number; door: Door }) {
  const act = useDo(), label = a.label;
  const [open, setOpen] = useState(false);
  const run = (o?: ActionOpt) => act({ c: 'act', key: a.key, target: id, opt: o?.key }, o ? o.label : a.label, STAMP[door], actionArt(a.key, o?.key));
  const one = !a.opts?.length ? undefined : a.opts.length === 1 ? a.opts[0] : undefined;
  const off = one ? !one.enabled : !a.enabled;
  if (!a.opts?.length || one) {
    return (
      <div className={`vrow${off ? ' off' : ''}`}>
        <div><b className="cond">{label}</b>{one && one.label !== a.label && <span className="ink2">. {one.label}</span>}<div className="small muted">{off ? one?.reason ?? a.reason : one?.hint ?? a.hint}</div></div>
        <span className="stat">{one?.stat ?? (a.hours ? `${a.hours}h` : '')}{one?.enabled && one.odds ? <em title={one.oddsN !== undefined ? `About ${one.oddsN} in 100` : undefined}>{one.odds}</em> : null}</span>
        <button className="btn" disabled={off} onClick={() => run(one)}>Do it</button>
      </div>
    );
  }
  return (
    <div className={`vgroup${open ? ' open' : ''}${a.enabled ? '' : ' off'}`}>
      <button className="vhead" aria-expanded={open} onClick={() => setOpen(!open)}><span><i className="chev" aria-hidden="true" /><b className="cond">{label}</b> <span className="small muted">{a.hint}</span></span><span className="stat">{ways(a.opts.filter((o) => o.enabled).length)}</span></button>
      {open && a.opts.map((o) => (
        <div key={o.key} className={`vrow sub${o.enabled ? '' : ' off'}`}>
          <div>{o.label}<div className="small muted">{o.enabled ? o.hint : o.reason}</div></div>
          <span className="stat">{o.stat}{o.enabled && o.odds ? <em title={o.oddsN !== undefined ? `About ${o.oddsN} in 100` : undefined}>{o.odds}</em> : null}</span>
          <button className="btn" disabled={!o.enabled} onClick={() => run(o)}>Do it</button>
        </div>
      ))}
    </div>
  );
}

function Places({ d, b, keep }: { d: Dossier; b: BetweenView; keep: ActionView[] }) {
  const nav = useNav();
  const xs = useQuery<SitPlace[]>(b.no ? null : { q: 'places', id: d.ref.id });
  const [all, setAll] = useState(false);
  const f = d.ref.sex === 'f';
  const sit = async (key: string) => { const r = await sim.command<string>({ c: 'sit', who: d.ref.id, place: key }); if (r) nav.toast(r); nav.refresh(); };
  const can = xs?.filter((x) => !x.why) ?? [], cannot = xs?.filter((x) => x.why) ?? [];
  return (
    <>
      <p className="small ink2">{b.no ?? `Where you sit changes how ${f ? 'she' : 'he'} talks. You can ask, tell, give your word, or lean on ${f ? 'her' : 'him'}, and ${f ? 'she' : 'he'} may have something to put to you.`}{b.lastSat ? ` You last sat down in ${b.lastSat}.` : ''}</p>
      {can.map((x) => (
        <button key={x.key} className="place" onClick={() => sit(x.key)}>
          <span><b className="cond">{x.label}</b> <span className="small muted">{x.tasteWord && <b className={x.taste < 0 ? 'blood' : ''}>{x.tasteWord} </b>}{x.hint}</span></span>
          <span className="stat">{x.private ? 'alone · ' : ''}{price(x.hours, x.cost)}</span>
        </button>
      ))}
      {cannot.length > 0 && <p className="small"><button className="plink" onClick={() => setAll(!all)}>{all ? 'Hide' : `${cannot.length} more, not today`}</button></p>}
      {all && cannot.map((x) => <div key={x.key} className="small muted">{x.label}. {x.why}</div>)}
      {keep.length > 0 && <><h4 className="who-h">Or only keep {f ? 'her' : 'him'} company</h4>{keep.map((a) => <VerbRow key={a.key} a={a} id={d.ref.id} door="sit" />)}</>}
    </>
  );
}

function Asks({ d, verbs }: { d: Dossier; verbs: ActionView[] }) {
  const nav = useNav();
  const xs = useQuery<{ key: string; label: string; hint?: string; off?: boolean; req?: string; subs?: { key: string; off?: boolean }[] }[]>({ q: 'asks', id: d.ref.id });
  const [open, setOpen] = useState<{ key: string; sub?: string }>();
  return (
    <>
      {xs && !xs.length && !verbs.length && <p className="muted small">There is nothing you could ask of {d.ref.sex === 'f' ? 'her' : 'him'} just now.</p>}
      {xs?.map((a) => (
        <div key={a.key} className={`vrow${a.off ? ' off' : ''}`}>
          <div><b className="cond">{a.label}</b><div className="small muted">{a.off ? a.req : a.hint}</div></div>
          <span className="stat">1h</span>
          <button className="btn" disabled={a.off} onClick={() => setOpen({ key: a.key, sub: a.subs?.find((s) => !s.off)?.key })}>See what {d.ref.sex === 'f' ? 'she' : 'he'} weighs</button>
        </div>
      ))}
      {verbs.map((a) => <VerbRow key={a.key} a={a} id={d.ref.id} door="ask" />)}
      {open && <AskSheet id={d.ref.id} start={open.key} sub={open.sub} onClose={(did) => { setOpen(undefined); if (did) nav.refresh(); }} />}
    </>
  );
}

/** How he stands with the player, what he is after and what has been promised; and then what the player can do. */
export function Between({ d }: { d: Dossier }) {
  const b = d.between!;
  const [door, setDoor] = useState<Door>();
  const [ask, setAsk] = useState<string>();
  const nav = useNav();
  useEffect(() => { setDoor(undefined); }, [d.ref.id]);
  const f = d.ref.sex === 'f', him = f ? 'her' : 'him', by = (k: Door) => d.actions.filter((a) => doorOf(a) === k);
  const n = (k: Door) => by(k).filter((a) => a.enabled || a.opts?.some((o) => o.enabled)).length;
  const doors: [Door, string, string][] = [
    ['sit', `Sit down with ${him}`, b.no ? b.no : `${b.places} ${b.places === 1 ? 'place' : 'places'}${b.lastSat ? `, last in ${b.lastSat}` : ', and you never have'}`],
    ['ask', `Ask ${him} for something`, b.asks + n('ask') ? `${b.asks + n('ask')} ${b.asks + n('ask') === 1 ? 'thing' : 'things'} ${f ? 'she' : 'he'} could do` : 'Nothing today'],
    ['do', `Do something for ${him}`, n('do') ? ways(n('do')) : 'Nothing you can manage today'],
    ['against', `Move against ${him}`, b.plot ? 'There is a plot running' : ways(n('against'))],
  ];
  const hours = sim.latest?.player?.ap ?? 0;
  return (
    <section className="between">
      <p className="stand">{b.stand}{b.loyalty !== undefined && <span className="small muted"> Loyalty {b.loyalty > 0 ? '+' : ''}{b.loyalty}.</span>}</p>
      {b.mem && <p className={`small ${b.mem.bad ? 'blood' : 'ink2'}`}>{b.mem.text}</p>}
      <Want d={d} b={b} />
      {b.trouble && (
        <div className="want">
          <div className="tab-label"><span>WHAT IS WRONG</span><span>{b.trouble.title}</span></div>
          <p>{b.trouble.line} {b.trouble.can > 0 ? <button className="plink small" onClick={() => setDoor('do')}>You could do something about it</button> : <span className="small muted">There is nothing you can do about it today.</span>}</p>
        </div>
      )}
      {b.words.length > 0 && <><div className="tab-label"><span>WHAT HAS BEEN PROMISED</span></div><Words rows={b.words} /></>}
      {b.inIt && <p className="small ink2">{f ? 'She' : 'He'} is with you against <PersonLink p={b.inIt.against} />.</p>}
      {b.join && !b.inIt && <p className="small">You are moving against <PersonLink p={b.join.against} />. <button className="plink" onClick={() => setAsk('join')}>Ask {him} in</button></p>}
      {b.hire && <p className="small">{b.hire.text} <button className="plink" onClick={() => setAsk(b.hire!.key)}>Ask {him} to come and work for you</button></p>}
      {ask && <AskSheet id={d.ref.id} start={ask} onClose={(did) => { setAsk(undefined); if (did) nav.refresh(); }} />}
      <div className="doors" role="tablist">
        {doors.map(([k, label, sub]) => (
          <button key={k} role="tab" aria-selected={door === k} className={`door${door === k ? ' on' : ''}${k === 'against' ? ' hard' : ''}`} onClick={() => setDoor(door === k ? undefined : k)}>
            <span className="l">{label}</span><span className="h">{sub}</span>
          </button>
        ))}
      </div>
      {door && (
        <div className="door-body">
          <div className="hours-line"><span><b>{hours}</b> of {sim.latest?.player?.apMax ?? 6} hours left today</span>{door === 'sit' && d.freeEvening && <span className="muted">{d.freeEvening}</span>}</div>
          {door === 'sit' && <Places d={d} b={b} keep={by('sit')} />}
          {door === 'ask' && <Asks d={d} verbs={by('ask')} />}
          {door === 'do' && <>{b.want?.known && b.want.ways.length > 0 && <p className="small ink2">What {f ? 'she' : 'he'} is after comes first, and it is above. These are the ordinary kindnesses.</p>}{by('do').map((a) => <VerbRow key={a.key} a={a} id={d.ref.id} door="do" />)}</>}
          {door === 'against' && <>{b.plot && <PlotCard p={b.plot} />}{by('against').map((a) => <VerbRow key={a.key} a={a} id={d.ref.id} door="against" />)}</>}
        </div>
      )}
    </section>
  );
}

/** The player's own page: what he has promised, what he has been promised, and what he has moving. */
export function Mine({ d }: { d: Dossier }) {
  const m = d.mine!;
  if (!m.words.length && !m.plots.length) return null;
  return (
    <section className="between">
      {m.words.length > 0 && <Fold id="d.words" title="YOUR WORD, AND THEIRS" aside={`${m.words.length}`}><Words rows={m.words} named /></Fold>}
      {m.plots.map((p) => <PlotCard key={p.id} p={p} />)}
    </section>
  );
}

/** Who the player ought to see, and why. On the House page, because that is where the day starts. */
export function ToSee(): ReactNode {
  const xs = useQuery<SeeRow[]>({ q: 'tosee' });
  if (!xs?.length) return null;
  return (
    <Fold id="h.tosee" title="PEOPLE TO SEE" aside={`${xs.length}`}>
      {xs.map((x) => (
        <div key={x.who.id} className={`see ${x.tone}${x.soon ? ' soon' : ''}`}>
          <span><PersonLink p={x.who} /> <span className="muted small">{x.who.kin ? `your ${x.who.kin}` : x.who.role}</span></span>
          <span className="small ink2">{cap1(x.why)}</span>
        </div>
      ))}
    </Fold>
  );
}
