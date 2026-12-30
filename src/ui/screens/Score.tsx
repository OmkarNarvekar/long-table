// A big score, from the file on it to the money on the table: the days before, the night itself on the plan of the place, the
// streets afterwards, and who gets what. The sim decides everything (sim/heist); this only shows it and passes on what is said.
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { ScoreAct } from '../../sim/heist';
import type { CardView, CountView, EndView, FileView, LegCard, MapView, NightView, OrderTarget, RoadView, ScoreScreen } from '../../sim/heist/view';
import type { Env4, Plan, Post } from '../../sim/heist/types';
import { cap1, Hover, money, Pips, typo, useNav } from '../components';
import { hoursWord, KV, Nothing, Seg, Tabs } from '../kit';
import { Face, Faces, PersonRow } from '../people';
import { PlanDrawing } from '../plan';
import { chanceOf, PickOne, Tick } from '../sheet';
import { Stage, StAnswer, StAnswers, StBar, StCame, StLog, StPips, StSeats, StTold, Waiting } from '../stage/Stage';
import { sim } from '../client';
import { play } from '../sound';
import '../heist.css';

type Act = (a: ScoreAct) => Promise<ScoreScreen | undefined>;
const days = (n: number) => (n <= 0 ? 'tonight' : n === 1 ? 'tomorrow night' : `in ${n} days`);
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const about = (p: number) => `About ${Math.round(p * 100)} in 100.`;
const and = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** What the finger is on, under the drawing. */
const Drawn = ({ say, children }: { say?: ReactNode; children: ReactNode }) => <div className="scr-set"><div className="scr-draw">{children}</div><p className="scr-say" aria-live="polite">{typeof say === 'string' ? typo(say) : say}</p></div>;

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
  if (!s) return <Waiting />;
  if (s.stage === 'file' && s.file) return <File f={s.file} act={act} msg={msg} note={note} look={load} onClose={close} />;
  if (s.stage === 'night' && s.night && map) return <Night id={id} label={s.label} n={s.night} map={map} act={act} msg={msg} />;
  if (s.stage === 'road' && s.road) return <Road r={s.road} act={act} />;
  if (s.stage === 'count' && s.count) return <CountTable k={s.count} label={s.label} act={act} />;
  if (s.stage === 'end' && s.end) return <End e={s.end} onClose={close} />;
  return null;
}

// ---------------------------------------------------------------- the file

const CUTS: { k: Plan['cut']; l: string; tip: string }[] = [
  { k: 'even', l: 'Even shares', tip: 'Nobody complains.' },
  { k: 'small', l: 'More for you', tip: 'They’ll remember who counted it.' },
  { k: 'big', l: 'More for them', tip: 'People queue up to work with somebody who pays.' },
];
const WILL: Record<string, string> = { yes: 'Will come', maybe: 'Might come', no: 'Won’t come' };
type Part = 'way' | 'men' | 'days' | 'bag';

function File({ f, act, msg, note, look, onClose }: { f: FileView; act: Act; msg?: string; note?: string; look: (w: string) => void; onClose: () => void }) {
  const [say, setSay] = useState<string>(), [part, setPart] = useState<Part>('way'), nav = useNav();
  const set = (q: Partial<Plan>) => void act({ do: 'plan', plan: { ...f.plan, ...q } });
  const known = f.facts.filter((x) => x.known).length, coming = f.men.filter((m) => !m.you && !m.out).length, on = f.taken ? part : 'way';
  const bag = (k: string) => set({ bag: f.plan.bag.includes(k) ? f.plan.bag.filter((x) => x !== k) : [...f.plan.bag, k] });
  const later = async () => { const r = await act({ do: 'later' }); if (!r?.file?.tonight) { if (r?.msg) nav.toast(r.msg); onClose(); } };
  const short = coming < f.crew[0];
  const foot = !f.taken ? { go: { label: 'Take it on', hint: 'An hour to set going', off: f.no ?? f.ways.find((w) => w.key === f.way)?.why, on: () => void act({ do: 'take', way: f.way }) }, quiet: { label: 'Not yet', on: onClose } }
    : { go: f.tonight ? { label: 'Go', hint: short ? `It wants ${f.crew[0]} with you, and you have ${coming || 'nobody'}` : 'The car is outside', on: () => void act({ do: 'go' }) } : { label: 'Close the file', on: onClose },
      ...(f.tonight ? { quiet: { label: 'Not tonight', on: () => void later() } } : {}),
      walk: { label: 'Burn the file', tip: 'You let it go. Everything spent on it is gone, and the men will hear.', sure: 'Everything spent on it is gone. Burn it', on: () => void act({ do: 'off' }).then(onClose) } };
  return (
    <Stage title={f.label} sub={`${f.street}, ${f.hood}`} view={on} onEscape={onClose} className="scr"
      strip={<><StPips label={<Hover tip={known < f.facts.length ? 'What there is to know about the place, and how much of it you know. The days before it are for the rest.' : 'You know all that there is to know about the place.'}>Known</Hover>} n={known} of={f.facts.length} />{f.taken && <StPips round label={<Hover tip={`It needs ${f.crew[0]}, and there’s room in the car for ${f.crew[1]}.`}>With you</Hover>} n={f.plan.crew.length} of={f.crew[1]} />}</>}
      end={f.taken ? <><b>{f.tonight ? 'Tonight' : f.night}</b>{!f.tonight && ` ${days(f.days ?? 0)}`}</> : `It keeps until ${f.expires}`}
      set={<Drawn say={say}><div className="scr-sheet lit"><PlanDrawing map={f.map} blind={!f.facts.find((x) => x.k === 'goods')?.known} onSay={setSay} /></div></Drawn>}
      foot={{ ...foot, more: <Worth f={f} /> }}>
      {f.taken && <Tabs<Part> label="The file" on={part} set={setPart} list={[{ key: 'way', label: 'The way in' }, { key: 'men', label: 'Who comes' }, { key: 'days', label: 'The days before' }, { key: 'bag', label: 'The bag' }]} />}
      {msg && <StCame>{msg}</StCame>}
      {on === 'way' && <>
        <StTold>{note ?? f.blurb}</StTold>
        {f.ground && <p className="blood">{typo(f.ground)}</p>}
        <PickOne label="The way in" on={f.way} set={(k) => (f.taken ? set({ approach: k }) : look(k))} list={f.ways.map((w) => ({ k: w.key, l: w.label, line: `${w.hint} ${w.how}. It wants ${w.wants}.`, end: [w.at, w.cost ? money(w.cost) : ''].filter(Boolean).join(' · '), off: f.taken ? w.why : undefined }))} />
        {f.ways.find((w) => w.key === f.way)?.why && !f.taken && <p className="blood small">{typo(f.ways.find((w) => w.key === f.way)!.why!)}</p>}
        <KV rows={[!f.taken && { k: 'It asks for', v: `${f.crew[0] === f.crew[1] ? f.crew[0] : `${Math.max(1, f.crew[0])} to ${f.crew[1]}`} with you: ${f.roles.join(', ')}` }, { k: 'The police', v: typo(f.law) }, { k: 'The car', v: `${cap1(typo(f.car))}.` }, f.taken && { k: 'The place', v: typo(f.waryWord), tone: f.wary >= 45 ? 'blood' : undefined }]} />
      </>}
      {on === 'men' && <Men f={f} set={set} act={act} />}
      {on === 'days' && <>
        {f.legs.map((l) => <Leg key={l.k} l={l} faces={f.faces} hours={f.hours} act={act} />)}
        <KV rows={f.facts.map((x) => ({ k: x.known ? x.n : <span className="scr-ask">{x.n}</span>, v: typo(x.s) }))} />
        <StLog max={9} list={f.notes.map((x) => <span key={x.when + x.s} className={x.k === 'bad' ? 'blood' : ''}>{x.when}. {typo(x.s)}</span>).reverse()} />
      </>}
      {on === 'bag' && <>
        <p className="ink2">There’s room for {f.bagRoom}.</p>
        <div>{f.bag.map((b) => <Tick key={b.k} on={!!b.on} set={() => bag(b.k)} say={b.n} hint={b.what} off={b.no ?? (!b.on && f.plan.bag.length >= f.bagRoom ? 'There’s no more room in it.' : undefined)} end={b.cost ? money(b.cost) : 'free'} />)}</div>
      </>}
    </Stage>
  );
}
/** What it is worth to him, which moves with everything that is chosen. */
const Worth = ({ f }: { f: FileView }) => (
  <p className="stg-comes"><b><Hover tip={f.worth !== undefined ? 'What there is in the place.' : 'If the talk is right. Somebody would have to go and look.'}>{f.worth !== undefined ? `About ${money(f.worth)}` : `${money(f.pay[0])} to ${money(f.pay[1])}`}</Hover></b><span><Hover tip="Your own part, if you get all of it.">{money(f.end)} of it yours</Hover></span>{f.taken && f.upFront > 0 && <span className={f.upFront > f.wealth ? 'blood' : ''}><Hover tip={`You’d pay it on the night. You have ${money(f.wealth)}.`}>{money(f.upFront)} to get ready</Hover></span>}</p>
);

/** Who comes, what each of them does, and how it is shared. Press somebody to give him something else to do. */
function Men({ f, set, act }: { f: FileView; set: (q: Partial<Plan>) => void; act: Act }) {
  const [who, setWho] = useState<number>(), m = f.men.find((x) => x.id === who) ?? f.men[0], full = f.plan.crew.length >= f.crew[1];
  const flip = (id: number) => { setWho(undefined); set({ crew: f.plan.crew.includes(id) ? f.plan.crew.filter((x) => x !== id) : [...f.plan.crew, id] }); };
  const n = (k: Post) => f.posts.find((p) => p.k === k)?.n ?? '', rest = f.cands.filter((c) => !c.in);
  return <>
    <Faces label="Who comes">{f.men.map((x) => <Face key={x.id} p={x.ref} size="l" name={x.n} note={<span className={x.out ? 'blood' : ''}>{x.out ?? n(x.post)}</span>} on={x.id === m.id} onPick={() => setWho(x.id)} />)}</Faces>
    <div className="scr-post">
      <div className="stg-row"><span><b>{m.n}</b> <Pips level={m.good} /> {m.note}</span><Seg<Post> label={`What ${m.you ? 'you do' : `${m.n} does`}`} on={m.post} set={(k) => set({ posts: { ...f.plan.posts, [m.id]: k } })} list={f.posts.map((p) => ({ k: p.k, l: p.n, tip: cap1(p.say) }))} /></div>
      {!m.you && <button type="button" className="plink" onClick={() => flip(m.id)}>Leave {m.n} at home</button>}
    </div>
    <div className="stg-row"><span>How it’s shared</span><Seg<Plan['cut']> label="How it’s shared" on={f.plan.cut} set={(cut) => set({ cut })} list={CUTS} /></div>
    <div>{rest.map((c) => <PersonRow key={c.id} p={c.ref} line={c.trades.map((t) => t.n).join(', ') || 'no trade yet'} note={`${WILL[c.word]}${c.why ? `: ${c.why}` : ''}`} tone={c.word === 'no' ? 'blood' : undefined}
      end={c.word === 'yes' || c.asked === 1 ? <button type="button" className="btn small" disabled={full} onClick={() => flip(c.id)}>{full ? 'No room' : 'Bring'}</button> : c.word === 'maybe' ? <button type="button" className="btn small" disabled={c.asked === -1 || full} onClick={() => void act({ do: 'ask', who: c.id })}>{c.asked === -1 ? 'Said no' : full ? 'No room' : 'Ask'}</button> : undefined} />)}</div>
    {f.cands.length === 0 && <Nothing>There’s nobody you can ask. They come through your crew, your family, and the people who owe you.</Nothing>}
  </>;
}

/** Something to be seen to beforehand, and whoever is sent. */
function Leg({ l, faces, hours, act }: { l: LegCard; faces: FileView['faces']; hours: number; act: Act }) {
  const [who, setWho] = useState<number>(), m = l.men.find((x) => x.id === who) ?? l.men.find((x) => !x.hours || x.hours <= hours) ?? l.men[0];
  const doing = l.out && `${l.out.n === 'You' ? 'You’re' : `${l.out.n} is`} on it, ${l.out.days === 1 ? 'until tomorrow' : `for ${l.out.days} days`}`;
  return (
    <section className={`scr-leg${l.done ? ' done' : ''}`}>
      <h3>{typo(l.label)}<span>{l.done ? 'done' : l.cost ? money(l.cost) : ''}</span></h3>
      {!l.done && <p className="ink2">{typo(doing ?? l.no ?? l.what)}</p>}
      {!l.done && !l.out && !l.no && m && <div className="send"><Faces label={`Who goes: ${l.label}`}>{l.men.map((x) => <Face key={x.id} p={faces[x.id]} size="s" name={x.n} on={x.id === m.id} onPick={() => setWho(x.id)} />)}</Faces>
        <button type="button" className="btn" disabled={m.hours > hours} onClick={() => void act({ do: 'leg', k: l.k, by: m.id })}><b>{m.n === 'You' ? 'Go yourself' : `Send ${m.n}`}</b><small>{m.hours > hours ? 'You haven’t the hours today' : [m.hours ? hoursWord(m.hours) : '', chanceOf(m.p)].filter(Boolean).join(' · ')}</small></button></div>}
    </section>
  );
}

// ---------------------------------------------------------------- the night

const HUSH: Record<string, [string, string]> = { quiet: ['Nobody move', 'As you were'], guise: ['Act natural', 'As you were'], open: ['Shout at them', 'Shout at them'] };
const HUSH_TIP: Record<string, string> = { quiet: 'Everybody stops, and waits for the place to go back to sleep. The clock doesn’t stop.', guise: 'Everybody drops what he’s doing, and does what he’s supposed to be here for.', open: 'It buys quiet. Each time it buys less.' };
const METER_TIP: Record<string, string> = { quiet: 'How near the place is to waking up. Noise fills it, and keeping still lets it down again.', guise: 'How long people have been looking at you. A good story lets it down again.', open: 'How near somebody in the room is to doing something brave or stupid.' };
/** How long a step of the clock lasts on the screen. */
const RATE: Record<string, number> = { quiet: 230, guise: 250, open: 360 };

/** Something has happened, the clock has stopped, and somebody has to say. */
const Slip = ({ c, choose }: { c: CardView; choose: (key: string) => void }) => <>
  <StTold>{`${c.title}\n\n${c.text}`}</StTold>
  <StAnswers>{c.opts.map((o) => <StAnswer key={o.key} say={o.label} hint={o.hint} off={o.off} price={{ money: o.cost, odds: o.p === undefined ? undefined : chanceOf(o.p), why: o.p === undefined ? undefined : about(o.p), more: o.who === 'You' ? 'yourself' : o.who }} onPick={() => choose(o.key)} />)}</StAnswers>
</>;

function Night({ id, label, n, map, act, msg }: { id: number; label: string; n: NightView; map: MapView; act: Act; msg?: string }) {
  const [paused, setPaused] = useState(false);
  const [fast, setFast] = useState(false);
  const [sel, setSel] = useState<number>();
  const [targets, setTargets] = useState<OrderTarget[]>();
  const [menu, setMenu] = useState<{ t: OrderTarget; x: number; y: number }>();
  const [say, setSay] = useState<string>();
  const [rest, setRest] = useState(!!msg);
  const box = useRef<HTMLDivElement>(null);
  const coming = !!n.law && !n.law.here;
  // with the police on the road every step of the clock is longer, because every step of it matters more
  const ms = Math.round((RATE[n.mode] * (coming ? 2 : 1)) / (fast ? 2 : 1));
  const drop = useCallback(() => { setSel(undefined); setTargets(undefined); setMenu(undefined); }, []);

  // the clock
  const halted = paused || rest || !!n.stop || !!n.over || sel !== undefined;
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
    const b = box.current!.getBoundingClientRect();
    setMenu({ t, x: Math.max(4, Math.min(e.clientX - b.left, b.width - 236)), y: Math.max(4, Math.min(e.clientY - b.top, b.height - 40 - t.verbs.length * 48)) });
  };
  const choose = async (key: string) => { play('choose'); setRest(true); await act({ do: 'choose', key }); };
  const big = async (a: ScoreAct) => { drop(); play('choose'); await act(a); };

  const key = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (/^[1-9]$/.test(k) && !n.stop) { const m = n.men[Number(k) - 1]; if (m) void pick(m.id); return true; }
    if (k === ' ' && !(e.target as HTMLElement).closest?.('button')) { setPaused((p) => !p); return true; }
    if (k === 'h' && !n.stop && !n.signal) { void big({ do: 'hush' }); return true; }
    if (k === 'n' && !n.stop && n.signal) { void big({ do: 'now' }); return true; }
    return false;
  };
  // the last thing decided has a place of its own above the log, so the log doesn't say it twice
  const said = [...n.log].reverse().find((l) => l.s === n.word?.s), log = n.log.filter((l) => l !== said);
  const man = n.men.find((m) => m.id === sel), left = n.men.filter((m) => m.st === 'in'), aboard = n.men.some((m) => m.st === 'car');
  const go = n.stop ? undefined : n.signal && n.moment ? { label: 'Now', hint: chanceOf(n.moment.p), on: () => void big({ do: 'now' }) }
    : { label: n.car.v > 0 ? `Drive, with ${money(n.car.v)}` : 'Drive', off: !aboard && 'There’s nobody in the car yet', ...(left.length ? { sure: `${and(left.map((m) => m.n))} still in there. Drive` } : {}), on: () => void big({ do: 'drive' }) };
  return (
    <Stage title={label} sub={n.signal ? `${n.clock}, waiting` : `${n.clock}, ${mmss(n.t)} in`} tall className="scr" view={n.stop ? `${n.stop.k}${n.t}` : 'night'} onKey={key} onEscape={drop}
      strip={<><StBar label={<Hover tip={METER_TIP[n.mode]}>{n.meter}</Hover>} n={n.stir} low={n.stir >= 78} word={n.gauge} />{n.law && <span className="scr-law" role="status"><b>The police</b> {n.law.s.toLowerCase()}{n.law.secs !== undefined && <b className="t">{mmss(n.law.secs)}</b>}</span>}</>}
      end={<><Hover tip="What’s in the car already. It comes home if the car does.">In the car</Hover> <b>{money(n.car.v)}</b>{n.hand > 0 && <> · <Hover tip="What they’re still carrying.">in hand</Hover> <b>{money(n.hand)}</b></>}</>}
      set={<Drawn say={say ?? (n.stop ? undefined : man ? `${man.you ? 'You' : man.n}: where, or what?` : n.signal ? 'Watch the street. Say when.' : 'Left alone, they know the plan. Point at a man to change it.')}><div className="scr-plan" ref={box}>
        <PlanDrawing map={map} night={n} targets={targets} picked={sel} onMan={(m) => void pick(m)} onTarget={onTarget} onSay={setSay} ms={ms} />
        {menu && <div className="scr-menu lit" style={{ left: menu.x, top: menu.y }}><b>{typo(cap1(menu.t.n))}</b>{menu.t.verbs.map((v) => <button key={v.key} type="button" onClick={() => void order(menu.t, v.key)}>{typo(v.label)}{v.hint && <i>{typo(v.hint)}</i>}</button>)}</div>}
      </div></Drawn>}
      foot={{ go, leave: { on: () => void big({ do: 'run' }), tip: 'They finish it without you, and tell you about it.', sure: 'They’ll finish it without you. Go home' },
        more: !n.stop && <div className="scr-pace"><Seg<'hold' | 'on' | 'fast'> label="The clock" on={paused ? 'hold' : fast ? 'fast' : 'on'} set={(k) => { setPaused(k === 'hold'); if (k !== 'hold') setFast(k === 'fast'); }} list={[{ k: 'hold', l: 'Hold', tip: 'The clock stops, and they wait where they are.' }, { k: 'on', l: 'Go on' }, { k: 'fast', l: 'Faster' }]} />
          {!n.signal && <><button type="button" className="btn" onClick={() => void big({ do: 'hush' })}><Hover className="plain-tip" tip={HUSH_TIP[n.mode]}>{HUSH[n.mode][n.hush ? 1 : 0]}</Hover></button><button type="button" className="btn" disabled={!!n.out} onClick={() => void big({ do: 'out' })}>{n.out ? 'They’re coming' : 'Everybody out'}</button></>}</div> }}>
      {n.stop ? <Slip c={n.stop} choose={(k) => void choose(k)} /> : n.signal && n.moment ? <StTold><p>{cap1(chanceOf(n.moment.p))}, if it’s now.</p>{n.moment.why.length > 0 && <p>{n.moment.why.map((w) => typo(cap1(w))).join('. ')}.</p>}</StTold>
        : n.word ? <StCame good={n.word.ok}>{n.word.s}</StCame> : msg && <StCame>{msg}</StCame>}
      {!n.stop && <div className="scr-crew" role="group" aria-label="Your people">{n.men.map((m) => { const out = m.st === 'dead' || m.st === 'held' || m.hurt >= 2; return (
        <button key={m.id} type="button" className={`${sel === m.id ? 'on' : ''}${out ? ' out' : ''}`} aria-pressed={sel === m.id} disabled={!!n.signal} onClick={() => void pick(m.id)}>
          <span className="nm"><b className={m.hurt ? 'blood' : ''}>{m.n}</b><small>{m.post}</small></span>
          <span className="dg">{typo(m.doing)}{m.calm < 28 && m.st === 'in' && <em>, and shaking</em>}{m.pct !== undefined && <span className="bar"><i style={{ width: `${Math.round(m.pct * 100)}%` }} /></span>}</span>
          <span className="ld" aria-label={m.load > 0.04 ? 'carrying something' : undefined}>{[0.05, 0.4, 0.75].filter((q) => m.load >= q).map((q) => <svg key={q} viewBox="0 0 10 12" aria-hidden="true"><path d="M3.4 1H6.6L6 3Q9.4 5.6 8.6 9.6Q5 11.8 1.4 9.6Q.6 5.6 4 3Z" /></svg>)}</span>
        </button>); })}</div>}
      <StLog max={8} list={log.map((l) => <span key={l.t + l.s} className={l.k === 'bad' ? 'blood' : l.k === 'law' ? 'law' : ''}><i className="scr-t">{mmss(l.t)}</i>{typo(l.s)}</span>)} />
    </Stage>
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
  const said = (at: number) => { const g = go.get(at), x = r.exits.find((e) => e.at === at); const to = x ? `${x.n[0].toUpperCase()}${x.n.slice(1)}. ` : ''; return !g ? to || undefined : g.shut ? `${to}The street is up.` : g.k === 'alley' ? `${to}An alley. You’d get through it clean: ${chanceOf(g.p ?? 1)}.` : burst && g.far !== undefined ? `${to}Two corners, foot flat: ${chanceOf(r.burst)}.` : `${to}Along the street.`; };
  return (
    <Stage title="The road home" sub={r.stop ? 'Across the road' : r.seen ? 'They can see you' : 'They’ve lost sight of you'} tall className="scr" view={r.stop ? 'stop' : 'road'}
      strip={<span className={r.seen ? 'blood' : ''}><Hover tip="They move when you do. Get to one of the places marked, or out of their sight for long enough.">{r.seen ? 'They’re behind you' : r.hid ? 'Lamps off, engine off' : 'Nobody in the mirror'}</Hover></span>} end={<>In the back <b>{money(r.load)}</b></>}
      set={<Drawn say={say ?? (r.stop ? undefined : `Point at a corner.${r.lanes.some((l) => l.shut) ? ' A cross is a street that’s up.' : ''}`)}>
          <svg className="pln road" viewBox={`${x0} ${y0} ${w} ${h}`} role="img" aria-label="The streets">
            {r.lanes.map((l, i) => { const a = C(l.a), b = C(l.b); return l.k === 'alley' ? <path key={i} className="alley" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} /> : <path key={i} className="edge" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />; })}
            {r.lanes.map((l, i) => { const a = C(l.a), b = C(l.b); return l.k === 'alley' ? null : <path key={i} className="way" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />; })}
            {r.lanes.filter((l) => l.shut).map((l, i) => { const a = C(l.a), b = C(l.b), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; return <path key={i} className="up" d={`M${x - 1.6} ${y - 1.6}L${x + 1.6} ${y + 1.6}M${x + 1.6} ${y - 1.6}L${x - 1.6} ${y + 1.6}`} />; })}
            {r.exits.map((e) => { const c = C(e.at); return <g key={e.at} className="home" transform={`translate(${c.x} ${c.y})`}><rect x={-3.4} y={-3.4} width={6.8} height={6.8} /><text y={c.y < y0 + h / 2 ? -4.8 : 6.8} textAnchor="middle" fontSize={3}>{e.n.toUpperCase()}</text></g>; })}
            {r.corners.map((c) => { const g = go.get(c.id); return <circle key={c.id} className={g && !g.shut && !r.stop ? `turn${burst && g.far !== undefined ? ' burst' : ''}` : 'corner'} cx={c.x} cy={c.y} r={g && !g.shut ? 3 : 1.2} onMouseEnter={() => setSay(said(c.id))} onMouseLeave={() => setSay(undefined)} onClick={() => void turn(c.id)} />; })}
            {r.cops.map((p, i) => { const c = C(p.at); return <g key={i} className={`cops${p.ghost ? ' ghost' : ''}${p.out ? ' wreck' : ''}`} style={{ transform: `translate(${c.x}px, ${c.y}px)` }}><rect x={-3.2} y={-1.9} width={6.4} height={3.8} rx={0.9} /><circle r={0.8} />{p.out && <path d="M-3 -2.6L3 2.6M3 -2.6L-3 2.6" />}</g>; })}
            <g className="us" style={{ transform: `translate(${me.x}px, ${me.y}px)` }}><rect x={-3.4} y={-2} width={6.8} height={4} rx={1} /><path d="M1.2 -1.5V1.5" /></g>
          </svg>
      </Drawn>}
      foot={{ leave: { label: 'Leave it to the driver', tip: 'Whoever has the wheel takes the whole road home as he sees it.', on: () => void act({ do: 'lose' }) } }}>
      {r.stop ? <Slip c={r.stop} choose={(key) => void act({ do: 'stand', key })} /> : <>
        <StTold>{r.log[r.log.length - 1]?.s ?? 'There’s a car behind.'}</StTold>
        <Tick on={burst} set={setBurst} say="Foot flat" hint="Two corners in the time of one, on a straight street." end={<Hover tip={about(r.burst)}>{chanceOf(r.burst)}</Hover>} />
        <StAnswers label="What else you could do">
          <StAnswer say="Pull in, and put the lamps out" hint={r.seen ? 'They can see you doing it.' : 'They may go by.'} onPick={() => void act({ do: 'wait' })} />
          {r.canThrow && <StAnswer say="Throw a sack out of the back" hint="They stop for money. So does everybody." onPick={() => void act({ do: 'throw' })} />}
          {r.shoot !== undefined && <StAnswer say="Shoot at the tyres" hint="They’ll shoot too." price={{ odds: chanceOf(r.shoot), why: about(r.shoot) }} onPick={() => void act({ do: 'shoot' })} />}
        </StAnswers></>}
      <StLog max={6} list={(r.stop ? r.log : r.log.slice(0, -1)).map((l) => <span key={l.s} className={l.k === 'bad' ? 'blood' : ''}>{typo(l.s)}</span>)} />
    </Stage>
  );
}

// ---------------------------------------------------------------- the table

const ENV: { k: string; l: string; tip: string }[] = [{ k: '-2', l: 'Nothing', tip: 'It’ll be remembered for as long as anybody lives.' }, { k: '-1', l: 'Short', tip: 'Half of what was agreed.' }, { k: '0', l: 'What was agreed', tip: 'Nobody will say a word about it.' }, { k: '1', l: 'Something over', tip: 'Half as much again. That’s remembered too.' }];
const STAMP: Record<string, string> = { caught: 'Taken', dead: 'Dead', foot: 'On foot' };

function CountTable({ k, label, act }: { k: CountView; label: string; act: Act }) {
  const env = Object.fromEntries(k.rows.map((r) => [r.id, r.env])) as Record<number, Env4>, paid = k.take > 0, [who, setWho] = useState<number>();
  const weigh = (q: Partial<{ env: Record<number, Env4>; up: 'true' | 'short' }>) => void act({ do: 'weigh', env, up: k.up, ...q });
  const open = k.can ? k.rows.find((r) => r.id === who && !r.you) ?? k.rows.find((r) => !r.you) : undefined;
  return (
    <Stage title={label} sub="The table" className="scr" end={paid ? <><b>{money(k.take)}</b> of about {money(k.worth)}</> : <b>Nothing</b>} table={paid ? <Notes n={k.take / Math.max(1, k.worth)} /> : ''}
      set={<><Lamp /><StSeats hats on={open?.id} onPick={open && setWho} list={k.rows.map((r) => ({ p: r.ref, name: r.n, note: paid ? money(r.got) : undefined, stamp: STAMP[r.end], tone: r.end === 'dead' || r.end === 'caught' ? 'bad' : undefined, gone: r.end === 'dead' || r.end === 'caught' }))} /></>}
      foot={{ go: { label: k.can ? 'Push it across the table' : 'Go home', on: () => { play('choose'); void act({ do: 'count' }); } } }}>
      <StTold>{[paid ? 'Somebody shuts the door, and you count it.' : 'Nobody sits down.', k.why].filter(Boolean).join('\n\n')}</StTold>
      <div>{k.rows.map((r) => (
        <div key={r.id} className={`scr-row${r === open ? ' open' : ''}`}>
          <button type="button" disabled={!open || !!r.you} onClick={() => setWho(r.id)}><span><b>{r.n}</b>{r.to && r.got > 0 && `, ${r.to}`}<small>{typo(r.line)}</small></span>{paid && <b className="sum">{money(r.got)}</b>}</button>
          {r === open && <Seg label={`What ${r.n} gets`} on={String(r.env)} set={(x) => weigh({ env: { ...env, [r.id]: Number(x) as Env4 } })} list={ENV} />}
        </div>))}
        {paid && k.house && <div className="scr-row"><div className="ln"><span><b>{k.house.n}</b><small>{k.up === 'true' ? 'The house takes its piece of what you say there was.' : `You say there was ${money(k.house.told)}.`}{k.house.who && ` ${k.house.who} reads the papers, and so do they.`}</small></span><b className="sum">{money(k.house.got)}</b></div>
          {k.can && <Seg label="What you tell the house" on={k.up} set={(up) => weigh({ up })} list={[{ k: 'true', l: 'The true figure' }, { k: 'short', l: 'A smaller one', tip: 'You keep the difference, until somebody does the sum.' }]} />}</div>}
        {paid && k.capo ? <div className="scr-row"><div className="ln"><span><b>Your capo</b><small>He didn’t ask. He never does.</small></span><b className="sum">{money(k.capo)}</b></div></div> : null}
      </div>
    </Stage>
  );
}
/** The money, in bundles: as much of the table is covered as came out of the place. */
const Notes = ({ n }: { n: number }) => <span className="scr-notes" aria-hidden="true">{Array.from({ length: Math.max(1, Math.min(9, Math.round(n * 9))) }, (_, i) => <i key={i} />)}</span>;
const Lamp = () => <svg className="stg-wall" viewBox="0 0 900 640" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect className="a" width="900" height="640" /><path className="b" d="M0 330H900V640H0Z" /><path className="l" d="M0 330H900M120 330V640M340 330V640M560 330V640M780 330V640" /><path className="scr-light" d="M390 96L60 640H840L510 96Z" /><path className="scr-shade" d="M448 0H452V56H480L520 100H380L420 56H448Z" /></svg>;

// ---------------------------------------------------------------- how it ended

const RESULT: Record<string, string> = { clean: 'Clean', messy: 'Messy', failed: 'Empty-handed', busted: 'Busted' };
const END: Record<string, string> = { home: 'home', foot: 'home, on foot', caught: 'taken', dead: 'dead' };
export function End({ e, onClose }: { e: EndView; onClose: () => void }): ReactNode {
  return (
    <Stage title={e.label} sub={RESULT[e.result] ?? cap1(e.result)} className="scr" onEscape={onClose} foot={{ go: { label: 'Close the file', on: onClose } }} table=""
      strip={<span>{e.end.mins} {e.end.mins === 1 ? 'minute' : 'minutes'}{e.end.shots ? `, ${e.end.shots} ${e.end.shots === 1 ? 'shot' : 'shots'}` : e.end.quiet ? ', and nobody the wiser' : ''}</span>} end={<b>{e.end.take > 0 ? money(e.end.take) : 'Nothing'}</b>}
      set={<><Lamp /><StSeats hats list={e.end.men.map((m) => ({ p: e.refs[m.id], name: m.n, note: m.got ? money(m.got) : END[m.end], stamp: STAMP[m.end], tone: m.end === 'dead' || m.end === 'caught' ? 'bad' : undefined, gone: m.end === 'dead' || m.end === 'caught' }))} /></>}>
      <StTold>{e.text}</StTold>
      <div>{e.end.men.map((m) => <div key={m.id} className="scr-row"><div className="ln"><span><b>{m.n}</b><small>{typo(m.line)}</small></span></div></div>)}</div>
    </Stage>
  );
}
