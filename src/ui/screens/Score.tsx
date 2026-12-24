// A big score, from the file on it to the money on the table: the days before, the night itself on the plan of the place, the
// streets afterwards, and who gets what. The sim decides everything (sim/heist); this only shows it and passes on what is said.
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { ScoreAct } from '../../sim/heist';
import type { CardView, CountView, EndView, FileView, LegCard, MapView, NightView, OrderTarget, RoadView, ScoreScreen } from '../../sim/heist/view';
import type { Env4, Plan, Post } from '../../sim/heist/types';
import { money, Pips, typo, useNav } from '../components';
import { PlanDrawing } from '../plan';
import { sim } from '../client';
import { play } from '../sound';
import '../heist.css';

type Act = (a: ScoreAct) => Promise<ScoreScreen | undefined>;
const in100 = (p: number) => `${Math.round(p * 100)} in 100`;
const paras = (s: string) => s.split(/\n\n+/).map((t, i) => <p key={i}>{typo(t)}</p>);
const days = (n: number) => (n <= 0 ? 'tonight' : n === 1 ? 'tomorrow night' : `in ${n} days`);

export function ScoreOverlay({ id, note, onClose }: { id: number; note?: string; onClose: () => void }) {
  const nav = useNav();
  const [s, setS] = useState<ScoreScreen>();
  const [map, setMap] = useState<MapView>();
  const [msg, setMsg] = useState<string>();
  const show = useCallback((r: ScoreScreen) => { setS(r); const m = r.map ?? r.file?.map; if (m) setMap(m); }, []);
  const load = useCallback(async (look?: string) => {
    const r = await sim.query<ScoreScreen | undefined>({ q: 'score', job: id, ...(look ? { look } : {}) });
    if (r) show(r); else onClose();
  }, [id, show, onClose]);
  useEffect(() => { void load(); }, [load]);
  // the city stands still while the file is open
  useEffect(() => {
    if (sim.latest?.paused !== false) return undefined;
    void sim.command({ c: 'pause', paused: true });
    return () => { void sim.command({ c: 'pause', paused: false }); };
  }, []);
  const act: Act = useCallback(async (a) => {
    const r = await sim.command<ScoreScreen | undefined>({ c: 'score', job: id, act: a });
    if (a.do !== 'tick') setMsg(r?.msg);
    if (r) show(r); else await load();
    return r;
  }, [id, show, load]);
  const close = () => { onClose(); nav.refresh(); };
  if (!s) return null;
  return (
    <div className="veil hst-veil" role="dialog" aria-modal="true" aria-label={s.label}>
      <div className={`hst st-${s.stage}`}>
        {s.stage === 'file' && s.file && <File f={s.file} act={act} msg={msg} note={note} look={load} onClose={close} />}
        {s.stage === 'night' && s.night && map && <Night id={id} label={s.label} n={s.night} map={map} act={act} msg={msg} />}
        {s.stage === 'road' && s.road && <Road r={s.road} act={act} />}
        {s.stage === 'count' && s.count && <CountTable k={s.count} act={act} />}
        {s.stage === 'end' && s.end && <End e={s.end} onClose={close} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the file

const CUTS: { key: Plan['cut']; label: string; hint: string }[] = [
  { key: 'even', label: 'Even shares', hint: 'Nobody complains.' },
  { key: 'small', label: 'The big end for you', hint: 'They will remember who counted it.' },
  { key: 'big', label: 'The big end for them', hint: 'Men line up to work with a man who pays.' },
];
const WILL: Record<string, string> = { yes: 'Will come', maybe: 'Might come', no: 'Will not come' };

function File({ f, act, msg, note, look, onClose }: { f: FileView; act: Act; msg?: string; note?: string; look: (w: string) => void; onClose: () => void }) {
  const [say, setSay] = useState<string>();
  const nav = useNav();
  const [burn, setBurn] = useState(false);
  const set = (q: Partial<Plan>) => void act({ do: 'plan', plan: { ...f.plan, ...q } });
  const pick = (k: string) => (f.taken ? set({ approach: k }) : look(k));
  const known = f.facts.filter((x) => x.known).length, coming = f.men.filter((m) => !m.you && !m.out).length;
  const flip = (id: number) => set({ crew: f.plan.crew.includes(id) ? f.plan.crew.filter((x) => x !== id) : [...f.plan.crew, id] });
  const bag = (k: string) => set({ bag: f.plan.bag.includes(k) ? f.plan.bag.filter((x) => x !== k) : [...f.plan.bag, k] });
  return (
    <>
      <header className="hst-head">
        <div>
          <div className="hst-kick">{f.taken ? 'THE FILE' : 'A SCORE'} · {`${f.street}, ${f.hood}`.toUpperCase()}</div>
          <h2>{f.label}</h2>
        </div>
        <div className="hst-when"><b>{f.taken ? (f.tonight ? 'Tonight' : f.night) : f.takes}</b><span>{f.taken ? (f.tonight ? 'The car is outside.' : days(f.days ?? 0)) : `It will keep until ${f.expires}.`}</span></div>
      </header>
      <p className="hst-lead">{typo(note ?? f.blurb)}{f.ground && <> <span className="blood">{f.ground}</span></>}</p>
      {msg && <div className="hst-msg" role="status">{typo(msg)}</div>}
      <div className="hst-file">
        <section>
          <div className="hst-plan"><PlanDrawing map={f.map} blind={!f.facts.find((x) => x.k === 'goods')?.known} onSay={setSay} /></div>
          <div className="hst-say">{say ?? 'Put a finger on the plan.'}</div>
          <Head a="WHAT YOU KNOW" b={`${known} of ${f.facts.length}`} />
          <ul className="hst-facts">{f.facts.map((x) => <li key={x.k} className={x.known ? 'known' : ''}><b>{x.n}</b><span>{typo(x.s)}</span></li>)}</ul>
        </section>
        <section>
          <Head a="THE WAY IN" />
          <div className="hst-ways" role="radiogroup" aria-label="The way in">
            {f.ways.map((w) => (
              <button key={w.key} role="radio" aria-checked={w.key === f.way} className={`hst-way${w.key === f.way ? ' on' : ''}`} disabled={f.taken && !!w.why} onClick={() => pick(w.key)}>
                <span className="top"><b>{w.label}</b><i>{w.at}</i></span>
                <span className="h">{w.why ? <span className="blood">{w.why}</span> : typo(w.hint)}</span>
                <span className="s">{w.how}. Wants {w.wants}{w.cost ? `, and ${money(w.cost)}` : ''}.</span>
              </button>
            ))}
          </div>
          {f.taken && <>
            <Head a="THE DAYS BEFORE" b={f.hours ? `${f.hours} ${f.hours === 1 ? 'hour' : 'hours'} of yours today` : 'no hours left today'} />
            <div className="hst-legs">{f.legs.map((l) => <Leg key={l.k} l={l} hours={f.hours} act={act} />)}</div>
          </>}
          {f.notes.length > 0 && <><Head a="NOTES" /><ul className="hst-notes">{f.notes.map((x, i) => <li key={i} className={x.k ?? ''}><i>{x.when}</i>{typo(x.s)}</li>)}</ul></>}
          {!f.taken && <><Head a="WHAT IT ASKS FOR" /><p>{f.crew[0] === f.crew[1] ? `${f.crew[0]} with you` : `${Math.max(1, f.crew[0])} to ${f.crew[1]} with you`}: {f.roles.join(', ')}.</p></>}
        </section>
        <section>
          {f.taken && <>
            <Head a="WHO COMES" b={`${f.plan.crew.length} of ${f.crew[1]}${f.crew[0] ? `, needs ${f.crew[0]}` : ''}`} />
            <div className="hst-men">
              {f.men.map((m) => (
                <div key={m.id} className="hst-man">
                  <span className="who"><b>{m.n}</b> <Pips level={m.good} /><small className={m.out ? 'blood' : ''}>{m.out ?? m.note}</small></span>
                  <select value={m.post} aria-label={`What ${m.you ? 'you do' : `${m.n} does`}`} title={f.posts.find((p) => p.k === m.post)?.say} onChange={(e) => set({ posts: { ...f.plan.posts, [m.id]: e.target.value as Post } })}>
                    {f.posts.map((p) => <option key={p.k} value={p.k}>{p.n}</option>)}
                  </select>
                  {m.you ? <span /> : <button className="plink" onClick={() => flip(m.id)} aria-label={`Leave ${m.n} out`}>leave out</button>}
                </div>
              ))}
            </div>
            <div className="hst-cands">
              {f.cands.filter((c) => !c.in).map((c) => (
                <div key={c.id} className={`hst-cand ${c.word}`}>
                  <span><b>{c.n} {c.ref.last}</b> <small>{c.trades.map((t) => `${t.n}${t.lv > 1 ? ` ${'\u2022'.repeat(t.lv)}` : ''}`).join(', ') || 'no trade yet'}</small><small className="why">{WILL[c.word]}{c.why ? `: ${c.why}` : ''}</small></span>
                  {c.word === 'yes' || c.asked === 1 ? <button className="btn" disabled={f.plan.crew.length >= f.crew[1]} onClick={() => flip(c.id)}>Bring</button>
                    : c.word === 'maybe' ? <button className="btn" disabled={c.asked === -1} onClick={() => void act({ do: 'ask', who: c.id })}>{c.asked === -1 ? 'Said no' : 'Ask'}</button> : <span />}
                </div>
              ))}
              {f.cands.length === 0 && <p className="small muted">Nobody you can ask. Men come through your crew, your family, your set and the people who owe you.</p>}
            </div>
            <Head a="THE BAG" b={`${f.plan.bag.length} of ${f.bagRoom}`} />
            <div className="hst-bag">
              {f.bag.map((b) => (
                <label key={b.k} className={`${b.on ? 'on' : ''}${b.no ? ' no' : ''}`} title={b.no ?? b.what}>
                  <input type="checkbox" checked={!!b.on} disabled={!!b.no || (!b.on && f.plan.bag.length >= f.bagRoom)} onChange={() => bag(b.k)} />
                  <span><b>{b.n}</b> {b.cost ? <i>{money(b.cost)}</i> : <i>free</i>}<small>{b.no ?? b.what}</small></span>
                </label>
              ))}
            </div>
            <Head a="THE SPLIT" />
            <div className="hst-cut" role="radiogroup" aria-label="The split">{CUTS.map((c) => <button key={c.key} role="radio" aria-checked={f.plan.cut === c.key} className={f.plan.cut === c.key ? 'on' : ''} title={c.hint} onClick={() => set({ cut: c.key })}>{c.label}</button>)}</div>
          </>}
          <Head a="THE NUMBERS" />
          <dl className="facts small">
            <dt>In the place</dt><dd>{f.worth !== undefined ? `about ${money(f.worth)}` : `${money(f.pay[0])} to ${money(f.pay[1])}, if the talk is right`}</dd>
            <dt>Your end</dt><dd>{money(f.end)}, if you get all of it</dd>
            {f.taken && <><dt>To get ready</dt><dd>{f.upFront ? `${money(f.upFront)} on the night, and you have ${money(f.wealth)}` : 'nothing'}</dd></>}
            <dt>The police</dt><dd>{typo(f.law)}</dd>
            <dt>The car</dt><dd>{f.car[0].toUpperCase()}{typo(f.car.slice(1))}.</dd>
            {f.taken && <><dt>The place</dt><dd className={f.wary >= 45 ? 'blood' : ''}>{typo(f.waryWord)}</dd></>}
          </dl>
        </section>
      </div>
      <footer className="hst-foot">
        {f.taken && (burn ? <span className="small">Everything spent on it is gone, and the men will hear. <button className="plink blood" onClick={async () => { await act({ do: 'off' }); onClose(); }}>Burn it</button> <button className="plink" onClick={() => setBurn(false)}>Keep it</button></span> : <button className="plink" onClick={() => setBurn(true)}>Burn the file</button>)}
        <span className="sp" />
        {!f.taken && <><span className="small muted">{f.no ?? `An hour to set going. It weighs ${f.load} of what you can carry.`}</span><button className="btn" onClick={onClose}>Not yet</button><button className="btn primary" disabled={!!f.no || !!f.ways.find((w) => w.key === f.way)?.why} onClick={() => void act({ do: 'take', way: f.way })}>Take it on</button></>}
        {f.taken && !f.tonight && <button className="btn primary" onClick={onClose}>Close the file</button>}
        {f.tonight && <>{coming < f.crew[0] && <span className="small blood">It wants {f.crew[0]} with you. You have {coming || 'nobody'}.</span>}<button className="btn" onClick={async () => { const r = await act({ do: 'later' }); if (!r?.file?.tonight) { if (r?.msg) nav.toast(r.msg); onClose(); } }}>Not tonight</button><button className="btn primary" onClick={() => void act({ do: 'go' })}>Go</button></>}
      </footer>
    </>
  );
}
const Head = ({ a, b }: { a: string; b?: string }) => <div className="tab-label"><span>{a}</span>{b && <span>{b}</span>}</div>;

function Leg({ l, hours, act }: { l: LegCard; hours: number; act: Act }) {
  const [who, setWho] = useState<number>();
  const m = l.men.find((x) => x.id === who) ?? l.men.find((x) => !x.hours || x.hours <= hours) ?? l.men[0];
  return (
    <div className={`hst-leg${l.done ? ' done' : l.out ? ' out' : ''}`}>
      <div className="top"><b>{l.label}</b>{l.done ? <i>done</i> : l.out ? <i>{l.out.n === 'You' ? 'you are' : `${l.out.n} is`} on it, {l.out.days} {l.out.days === 1 ? 'day' : 'days'}</i> : l.cost ? <i>{money(l.cost)}</i> : null}</div>
      {!l.done && <small>{typo(l.what)}</small>}
      {!l.done && !l.out && (l.no ? <small className="blood">{l.no}</small> : m && (
        <div className="send">
          <select value={m.id} aria-label={`Who goes: ${l.label}`} onChange={(e) => setWho(Number(e.target.value))}>{l.men.map((x) => <option key={x.id} value={x.id}>{x.n}, {in100(x.p)}{x.hours ? `, ${x.hours}h of yours` : ''}</option>)}</select>
          <button className="btn" disabled={m.hours > hours} title={m.hours > hours ? 'You do not have the hours today.' : undefined} onClick={() => void act({ do: 'leg', k: l.k, by: m.id })}>{m.n === 'You' ? 'Go' : 'Send'}</button>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- the night

const HUSH: Record<string, [string, string]> = { quiet: ['Nobody move', 'As you were'], guise: ['Act natural', 'As you were'], open: ['Shout at them', 'Shout at them'] };
const HUSH_TIP: Record<string, string> = { quiet: 'Everybody stops and waits for the place to go back to sleep. The clock does not stop.', guise: 'Everybody drops what he is doing and does what he is supposed to be here for.', open: 'It buys quiet. Each time it buys less.' };
/** How long a step of the clock lasts on the screen. */
const RATE: Record<string, number> = { quiet: 230, guise: 250, open: 360 };
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function Night({ id, label, n, map, act, msg }: { id: number; label: string; n: NightView; map: MapView; act: Act; msg?: string }) {
  const [paused, setPaused] = useState(false);
  const [fast, setFast] = useState(false);
  const [sel, setSel] = useState<number>();
  const [targets, setTargets] = useState<OrderTarget[]>();
  const [menu, setMenu] = useState<{ t: OrderTarget; x: number; y: number }>();
  const [say, setSay] = useState<string>();
  const [rest, setRest] = useState(!!msg);
  const [sure, setSure] = useState<'run' | 'drive'>();
  const stage = useRef<HTMLDivElement>(null);
  const coming = !!n.law && !n.law.here;
  // with the police on the road every step of the clock is longer, because every step of it matters more
  const ms = Math.round((RATE[n.mode] * (coming ? 2 : 1)) / (fast ? 2 : 1));
  const drop = useCallback(() => { setSel(undefined); setTargets(undefined); setMenu(undefined); }, []);

  // the clock
  const halted = paused || rest || !!n.stop || !!n.over || sel !== undefined || !!sure;
  useEffect(() => {
    if (halted) return undefined;
    const h = window.setTimeout(() => void act({ do: 'tick', n: 1 }), ms);
    return () => window.clearTimeout(h);
  }, [n, halted, ms, act]);
  // time to read how it turned out, before anybody moves
  useEffect(() => { if (!rest) return undefined; const h = window.setTimeout(() => setRest(false), 1500); return () => window.clearTimeout(h); }, [rest]);
  // what there is to hear
  const stopKey = n.stop ? `${n.stop.k}${n.t}` : '';
  useEffect(() => { if (stopKey) { drop(); play('knock'); } }, [stopKey, drop]);
  useEffect(() => { if (coming) play('bell'); }, [coming]);
  useEffect(() => { if (coming && n.t % 2 < 1) play('tick'); }, [coming, n.t]);

  const pick = useCallback(async (man: number) => {
    setMenu(undefined);
    if (man === -1 || man === sel || n.stop || n.signal) { drop(); return; }
    setSel(man); setTargets(await sim.query<OrderTarget[]>({ q: 'score_orders', job: id, man }));
  }, [id, n.stop, n.signal, sel, drop]);
  const order = async (t: OrderTarget, verb: string) => { const man = sel; drop(); play('choose'); if (man !== undefined) await act({ do: 'order', man, on: t.id, verb }); };
  const onTarget = (t: OrderTarget, e: MouseEvent) => {
    if (t.verbs.length === 1 && t.verbs[0].hint === undefined) { void order(t, t.verbs[0].key); return; }
    const b = stage.current!.getBoundingClientRect();
    setMenu({ t, x: Math.min(e.clientX - b.left, b.width - 230), y: Math.min(e.clientY - b.top, b.height - 40 - t.verbs.length * 46) });
  };
  const choose = async (key: string) => { play('choose'); setRest(true); await act({ do: 'choose', key }); };
  const big = async (a: ScoreAct) => { drop(); setSure(undefined); play('choose'); await act(a); };

  const live = useRef({ n, choose, pick, big, drop }); live.current = { n, choose, pick, big, drop };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const q = live.current, tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || e.metaKey || e.ctrlKey) return;
      if (/^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (q.n.stop) { const o = q.n.stop.opts[i]; if (o && !o.off) void q.choose(o.key); } else { const m = q.n.men[i]; if (m) void q.pick(m.id); }
      } else if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); } else if (e.key === 'Escape') { q.drop(); setSure(undefined); }
      else if (!q.n.stop && e.key.toLowerCase() === 'h' && !q.n.signal) void q.big({ do: 'hush' });
      else if (!q.n.stop && e.key.toLowerCase() === 'n' && q.n.signal) void q.big({ do: 'now' });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // the last thing decided has a place of its own above the log, so the log does not say it twice
  const back = [...n.log].reverse(), said = back.findIndex((l) => l.s === n.word?.s), log = back.filter((_, i) => i !== said);
  const man = n.men.find((m) => m.id === sel);
  const left = n.men.filter((m) => m.st === 'in');
  const aboard = n.men.some((m) => m.st === 'car');
  return (
    <>
      <header className="hst-head">
        <div><div className="hst-kick">{label.toUpperCase()}</div></div>
        <div className="hst-pace">
          <button className={paused ? 'on' : ''} onClick={() => setPaused(!paused)} aria-pressed={paused} title="Space">{paused ? 'Held' : 'Hold the clock'}</button>
          <button className={fast ? 'on' : ''} onClick={() => setFast(!fast)} aria-pressed={fast}>Twice as fast</button>
        </div>
      </header>
      <div className="hst-night">
        <div className="hst-stage" ref={stage}>
          <PlanDrawing map={map} night={n} targets={targets} picked={sel} onMan={(m) => void pick(m)} onTarget={onTarget} onSay={setSay} ms={ms} />
          {menu && <div className="hst-menu" style={{ left: menu.x, top: Math.max(4, menu.y) }}><div className="t">{menu.t.n}</div>{menu.t.verbs.map((v) => <button key={v.key} onClick={() => void order(menu.t, v.key)}>{v.label}{v.hint && <i>{v.hint}</i>}</button>)}</div>}
          <div className="hst-say">{say ?? (man ? `${man.you ? 'You' : man.n}: put a finger on where, or on what.` : n.signal ? 'Watch the street. Say when.' : 'Pick a man to tell him something. Left alone, they know the plan.')}</div>
        </div>
        <div className="hst-side">
          <div className="hst-dials">
            <div className="hst-clock"><b>{n.clock}</b><span>{n.signal ? 'waiting' : `${mmss(n.t)} in`}</span></div>
            <div className={`hst-gauge${n.stir >= 78 ? ' hot' : ''}`}>
              <div className="k"><span>{n.meter.toUpperCase()}</span><b>{n.gauge}</b></div>
              <div className="g" role="meter" aria-valuenow={n.stir} aria-valuemin={0} aria-valuemax={100} aria-label={n.meter}>{Array.from({ length: 25 }, (_, i) => <i key={i} className={n.stir > i * 4 ? 'on' : ''} />)}</div>
            </div>
          </div>
          {n.law && <div className={`hst-law${n.law.here ? ' here' : ''}`} role="status"><b>THE POLICE</b> {n.law.s}{n.law.secs !== undefined && <span>{mmss(n.law.secs)}</span>}</div>}
          <div className="hst-crew">
            {n.men.map((m, i) => (
              <button key={m.id} className={`${sel === m.id ? 'on' : ''}${m.hurt ? ' hurt' : ''}${m.st === 'dead' || m.st === 'held' || m.hurt >= 2 ? ' out' : ''}`} onClick={() => void pick(m.id)} disabled={!!n.stop || !!n.signal}>
                <span className="nm"><i>{i + 1}</i><b>{m.n}</b><small>{m.post}</small></span>
                <span className="dg">{m.doing}{m.calm < 28 && m.st === 'in' ? <em>, and shaking</em> : ''}{m.pct !== undefined && <span className="bar"><i style={{ width: `${Math.round(m.pct * 100)}%` }} /></span>}</span>
                <span className="ld" title={m.load > 0.04 ? 'What he is carrying' : undefined}>{[0.05, 0.4, 0.75].filter((q) => m.load >= q).map((q) => <svg key={q} viewBox="0 0 10 12" aria-hidden="true"><path d="M3.4 1H6.6L6 3Q9.4 5.6 8.6 9.6Q5 11.8 1.4 9.6Q.6 5.6 4 3Z" /></svg>)}</span>
              </button>
            ))}
          </div>
          <div className="hst-haul"><span>In the car</span><b>{money(n.car.v)}</b><span>In hand</span><b>{money(n.hand)}</b>{n.worth !== undefined && <><span>In the place</span><b>{money(n.worth)}</b></>}</div>
          <div className="hst-story">
            {n.stop ? <Slip c={n.stop} choose={choose} /> : n.signal && n.moment ? (
              <div className="hst-slip now">
                <div className="odds"><b>{Math.round(n.moment.p * 100)}</b> in 100, now</div>
                {n.moment.why.length > 0 && <ul>{n.moment.why.map((w) => <li key={w}>{typo(w)}</li>)}</ul>}
                <button className="btn primary" onClick={() => void big({ do: 'now' })}>Now</button>
              </div>
            ) : n.word && <div className={`hst-word${n.word.ok === undefined ? '' : n.word.ok ? ' ok' : ' bad'}`}>{typo(n.word.s)}</div>}
            {msg && !n.word && <div className="hst-word">{typo(msg)}</div>}
            <ol className="hst-log">{log.map((l, i) => <li key={log.length - i + l.s} className={l.k ?? ''}><i>{mmss(l.t)}</i>{typo(l.s)}</li>)}</ol>
          </div>
        </div>
      </div>
      <footer className="hst-foot">
        {sure === 'run' ? <span className="small">They will finish it without you, and tell you about it. <button className="plink" onClick={() => void big({ do: 'run' })}>Leave it to them</button> <button className="plink" onClick={() => setSure(undefined)}>Stay on it</button></span>
          : <button className="plink" onClick={() => setSure('run')}>Leave it to them</button>}
        <span className="sp" />
        {!n.signal && <button className={`btn${n.hush ? ' on' : ''}`} disabled={!!n.stop} title={HUSH_TIP[n.mode]} onClick={() => void big({ do: 'hush' })}>{HUSH[n.mode][n.hush ? 1 : 0]}</button>}
        {!n.signal && <button className="btn" disabled={!!n.stop || !!n.out} onClick={() => void big({ do: 'out' })}>Everybody out</button>}
        {!n.signal && (sure === 'drive' ? <><span className="small blood">{left.map((m) => m.n).join(' and ')} still in there.</span><button className="btn" onClick={() => setSure(undefined)}>Wait</button><button className="btn blood" onClick={() => void big({ do: 'drive' })}>Drive</button></>
          : <button className={`btn${left.length ? '' : ' primary'}`} disabled={!!n.stop || !aboard} title={aboard ? undefined : 'There is nobody in the car.'} onClick={() => (left.length ? setSure('drive') : void big({ do: 'drive' }))}>Drive{n.car.v > 0 ? `, with ${money(n.car.v)}` : ''}</button>)}
      </footer>
    </>
  );
}

/** Something has happened, the clock has stopped, and somebody has to say. */
function Slip({ c, choose }: { c: CardView; choose: (key: string) => void }) {
  return (
    <div className="hst-slip" role="alertdialog" aria-label={c.title}>
      <h3>{c.title}</h3>
      {paras(c.text)}
      <div className="os">
        {c.opts.map((o, i) => (
          <button key={o.key} disabled={!!o.off} onClick={() => choose(o.key)}>
            <i>{i + 1}</i>
            <span className="t">{typo(o.label)}{(o.off ?? o.hint) && <small>{typo(o.off ?? o.hint!)}</small>}</span>
            <span className="p">{o.p !== undefined && <b>{in100(o.p)}</b>}{o.who && <small>{o.who}</small>}{o.cost ? <small>{money(o.cost)}</small> : null}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the road

function Road({ r, act }: { r: RoadView; act: Act }) {
  const [burst, setBurst] = useState(false);
  const [say, setSay] = useState<string>();
  const C = (id: number) => r.corners[id];
  const go = new Map(r.go.map((g) => [g.at, g]));
  const xs = r.corners.map((c) => c.x), ys = r.corners.map((c) => c.y);
  const x0 = Math.min(...xs) - 11, y0 = Math.min(...ys) - 9, w = Math.max(...xs) - x0 + 11, h = Math.max(...ys) - y0 + 9;
  const turn = async (to: number) => { const g = go.get(to); if (!g || g.shut) return; play('choose'); const b = burst && g.far !== undefined; setBurst(false); await act({ do: 'turn', to, ...(b ? { burst: true } : {}) }); };
  const me = C(r.at);
  const said = (at: number) => { const g = go.get(at), x = r.exits.find((e) => e.at === at); const to = x ? `${x.n[0].toUpperCase()}${x.n.slice(1)}. ` : ''; return !g ? to || undefined : g.shut ? `${to}The street is up.` : g.k === 'alley' ? `${to}An alley. ${in100(g.p ?? 1)} that you get through it clean.` : burst && g.far !== undefined ? `${to}Two corners, foot flat. ${in100(r.burst)}.` : `${to}Along the street.`; };
  return (
    <>
      <header className="hst-head"><div><div className="hst-kick">THE ROAD HOME</div><h2>{r.stop ? 'Across the road' : r.seen ? 'They can see you' : 'They have lost sight of you'}</h2></div><div className="hst-when"><b>{money(r.load)}</b><span>in the back</span></div></header>
      <div className="hst-night">
        <div className="hst-stage">
          <svg className="pln road" viewBox={`${x0} ${y0} ${w} ${h}`} role="img" aria-label="The streets">
            {r.lanes.map((l, i) => { const a = C(l.a), b = C(l.b); return l.k === 'alley' ? <path key={i} className="alley" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} /> : <path key={i} className="edge" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />; })}
            {r.lanes.map((l, i) => { const a = C(l.a), b = C(l.b); return l.k === 'alley' ? null : <path key={i} className="way" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />; })}
            {r.lanes.filter((l) => l.shut).map((l, i) => { const a = C(l.a), b = C(l.b), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; return <path key={i} className="up" d={`M${x - 1.6} ${y - 1.6}L${x + 1.6} ${y + 1.6}M${x + 1.6} ${y - 1.6}L${x - 1.6} ${y + 1.6}`} />; })}
            {r.exits.map((e) => { const c = C(e.at); return <g key={e.at} className="home" transform={`translate(${c.x} ${c.y})`}><rect x={-3.4} y={-3.4} width={6.8} height={6.8} /><text y={c.y < y0 + h / 2 ? -4.8 : 6.8} textAnchor="middle" fontSize={3}>{e.n.toUpperCase()}</text></g>; })}
            {r.corners.map((c) => { const g = go.get(c.id); return <circle key={c.id} className={g && !g.shut && !r.stop ? `turn${burst && g.far !== undefined ? ' burst' : ''}` : 'corner'} cx={c.x} cy={c.y} r={g && !g.shut ? 3 : 1.2} onMouseEnter={() => setSay(said(c.id))} onMouseLeave={() => setSay(undefined)} onClick={() => void turn(c.id)} />; })}
            {r.cops.map((p, i) => { const c = C(p.at); return <g key={i} className={`cops${p.ghost ? ' ghost' : ''}${p.out ? ' wreck' : ''}`} style={{ transform: `translate(${c.x}px, ${c.y}px)` }}><rect x={-3.2} y={-1.9} width={6.4} height={3.8} rx={0.9} /><circle r={0.8} />{p.out && <path d="M-3 -2.6L3 2.6M3 -2.6L-3 2.6" />}</g>; })}
            <g className="us" style={{ transform: `translate(${me.x}px, ${me.y}px)` }}><rect x={-3.4} y={-2} width={6.8} height={4} rx={1} /><path d="M1.2 -1.5V1.5" /></g>
          </svg>
          <div className="hst-say">{say ?? (r.hid ? 'Lamps off, engine off. Nobody speaks.' : `Pick a corner. They move when you do.${r.lanes.some((l) => l.shut) ? ' The crosses are streets that are up.' : ''}`)}</div>
        </div>
        <div className="hst-side">
          {!r.stop && <div className="hst-drive">
            <button className={burst ? 'on' : ''} aria-pressed={burst} onClick={() => setBurst(!burst)}>Foot flat<small>Two corners in the time of one, on a straight street. {in100(r.burst)}.</small></button>
            <button onClick={() => void act({ do: 'wait' })}>Pull in and kill the lamps<small>{r.seen ? 'They can see you doing it.' : 'Let them go by, if they have not seen you.'}</small></button>
            {r.canThrow && <button onClick={() => void act({ do: 'throw' })}>Throw a sack out of the back<small>They stop for money. So does everybody.</small></button>}
            {r.shoot !== undefined && <button onClick={() => void act({ do: 'shoot' })}>Shoot at the tyres<small>{in100(r.shoot)}. They shoot too.</small></button>}
          </div>}
          <div className="hst-story">
            {r.stop && <Slip c={r.stop} choose={(key) => void act({ do: 'stand', key })} />}
            <ol className="hst-log">{[...r.log].reverse().map((l, i) => <li key={r.log.length - i + l.s} className={l.k ?? ''}>{typo(l.s)}</li>)}</ol>
          </div>
        </div>
      </div>
      <footer className="hst-foot"><button className="plink" onClick={() => void act({ do: 'lose' })}>Leave it to the driver</button><span className="sp" /></footer>
    </>
  );
}

// ---------------------------------------------------------------- the table

const ENV: { v: Env4; n: string }[] = [{ v: -2, n: 'Nothing' }, { v: -1, n: 'Short' }, { v: 0, n: 'What was agreed' }, { v: 1, n: 'And something over' }];

function CountTable({ k, act }: { k: CountView; act: Act }) {
  const env = Object.fromEntries(k.rows.map((r) => [r.id, r.env])) as Record<number, Env4>;
  const weigh = (q: Partial<{ env: Record<number, Env4>; up: 'true' | 'short' }>) => void act({ do: 'weigh', env, up: k.up, ...q });
  return (
    <>
      <header className="hst-head"><div><div className="hst-kick">THE TABLE</div><h2>{k.take > 0 ? 'Somebody shuts the door, and you count it' : 'Nobody sits down'}</h2></div><div className="hst-when"><b>{money(k.take)}</b><span>{k.take > 0 ? `of about ${money(k.worth)}` : 'on the table'}</span></div></header>
      <div className="hst-count">
        {k.why && <p className="hst-lead">{typo(k.why)}</p>}
        {k.rows.map((r) => (
          <div key={r.id} className={`row${r.end === 'dead' || r.end === 'caught' ? ' gone' : ''}`}>
            <div className="who"><b>{r.n}</b>{r.to && <small> {r.to}</small>}<span>{typo(r.line)}</span></div>
            {k.can && !r.you ? <div className="envs" role="radiogroup" aria-label={`What ${r.n} gets`}>{ENV.map((x) => <button key={x.v} role="radio" aria-checked={r.env === x.v} className={r.env === x.v ? 'on' : ''} onClick={() => weigh({ env: { ...env, [r.id]: x.v } })}>{x.n}</button>)}</div> : <span className="envs muted small">{r.you && k.can ? 'What is left' : ''}</span>}
            <b className="sum">{money(r.got)}</b>
          </div>
        ))}
        {k.house && <div className="row up"><div className="who"><b>{k.house.n}</b><span>{k.up === 'true' ? 'The house takes its piece of what you say there was.' : `You say there was ${money(k.house.told)}.`}{k.house.who && ` ${k.house.who} reads the papers, and so do they.`}</span></div>
          {k.can ? <div className="envs" role="radiogroup" aria-label="What you tell the house"><button role="radio" aria-checked={k.up === 'true'} className={k.up === 'true' ? 'on' : ''} onClick={() => weigh({ up: 'true' })}>The true figure</button><button role="radio" aria-checked={k.up === 'short'} className={k.up === 'short' ? 'on' : ''} onClick={() => weigh({ up: 'short' })}>A smaller one</button></div> : <span className="envs" />}
          <b className="sum">{money(k.house.got)}</b></div>}
        {k.capo ? <div className="row up"><div className="who"><b>Your capo</b><span>He did not ask. He never does.</span></div><span className="envs" /><b className="sum">{money(k.capo)}</b></div> : null}
      </div>
      <footer className="hst-foot"><span className="sp" /><button className="btn primary" onClick={() => { play('choose'); void act({ do: 'count' }); }}>{k.can ? 'Push it across the table' : 'Go home'}</button></footer>
    </>
  );
}

// ---------------------------------------------------------------- how it ended

const RESULT: Record<string, string> = { clean: 'CLEAN', messy: 'MESSY', failed: 'EMPTY-HANDED', busted: 'BUSTED' };
const END: Record<string, string> = { home: 'home', foot: 'home, on foot', caught: 'taken', dead: 'dead' };
export function End({ e, onClose }: { e: EndView; onClose: () => void }): ReactNode {
  return (
    <>
      <header className="hst-head"><div><div className="hst-kick">CLOSED · {RESULT[e.result] ?? e.result.toUpperCase()}</div><h2>{e.label}</h2></div><div className="hst-when"><b>{money(e.end.take)}</b><span>{e.end.mins} {e.end.mins === 1 ? 'minute' : 'minutes'}{e.end.shots ? `, ${e.end.shots} ${e.end.shots === 1 ? 'shot' : 'shots'}` : e.end.quiet ? ', and nobody the wiser' : ''}</span></div></header>
      <div className="hst-end">
        <div className="story">{paras(e.text)}</div>
        <div>
          <Head a="WHO WAS THERE" />
          {e.end.men.map((m) => <div key={m.id} className={`man ${m.end}`}><div><b>{m.n}</b> <i>{END[m.end] ?? m.end}</i><span>{typo(m.line)}</span></div><b>{m.got ? money(m.got) : ''}</b></div>)}
        </div>
      </div>
      <footer className="hst-foot"><span className="sp" /><button className="btn primary" onClick={onClose}>Close the file</button></footer>
    </>
  );
}
