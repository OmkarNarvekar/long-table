// What there is between the player and one other person, and what he can do about it: how the man stands, what he is after, what has
// been promised, and four doors. Everything to press here is a deed (docs/UI.md): `Deeds`, which The Threads uses too.
import { type ReactNode, useEffect, useState } from 'react';
import type { ActionOpt, ActionView, BetweenView, Dossier, PlotView, SeeRow, SitPlace, WayView, WordRow } from '../../sim/viewtypes';
import { cap1, Fold, Hover, Linked, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { actionArt } from '../art';
import { Gauge, Notice, Nothing, Price, Section, Sub } from '../kit';
import { Name, Names, PersonRow } from '../people';
import { AskSheet } from './Talk';

type Done = { ok: boolean; text: string };
/** Do it, and show what came of it as a letter. A refusal comes back, to be read on whatever was pressed. */
function useDo() {
  const nav = useNav();
  return async (cmd: Parameters<typeof sim.command>[0], title: string, stamp: string, art?: string): Promise<string | undefined> => {
    const r = await sim.command<Done | string>(cmd);
    const res = typeof r === 'string' ? { ok: true, text: r } : r;
    nav.refresh();
    if (!res?.text) return undefined;
    if (!res.ok) return res.text;
    nav.letter({ title, text: res.text, art, stamp });
    return undefined;
  };
}

/** Pieces of a line, each ending like a sentence. */
const whole = (...xs: (string | undefined | false)[]) => xs.filter((x): x is string => !!x).map((x) => (/[.!?”]$/.test(x) ? x : `${x}.`)).join(' ');
/** A story's line without the name it starts with, where the name is over it already. */
export const bare = (line: string, name: string) => (line.startsWith(`${name}: `) ? cap1(line.slice(name.length + 2)) : line);

// ---------------------------------------------------------------- deeds

/** The figures the simulation writes in one line ("3h · $60 · presence 10"), taken apart for a `Price`. */
const figures = (stat?: string) => {
  const parts = (stat ?? '').split(' · ').filter(Boolean), h = parts.find((x) => /^\d+h$/.test(x)), m = parts.find((x) => x.startsWith('$'));
  return { hours: h ? parseInt(h, 10) : undefined, money: m ? Number(m.replace(/[$,]/g, '')) : undefined, more: parts.filter((x) => x !== h && x !== m).join(' · ') || undefined };
};
export interface DeedOpt { key: string; label: string; hint?: string; block?: string; hours?: number; money?: number; odds?: string; more?: string }
export interface Deed extends DeedOpt {
  /** It hurts somebody, or can't be taken back: pressed twice, and `sure` is what the second press is called. */
  hard?: boolean; sure?: string; opts?: DeedOpt[]; tip?: ReactNode;
  /** What it does. Words that come back are a refusal, or something too small for a letter: they are read on the deed. */
  run: (opt?: string) => Promise<string | undefined | void> | void;
}
function DeedBox({ d }: { d: Deed }) {
  const [open, setOpen] = useState(false), [sure, setSure] = useState<string>(), [said, setSaid] = useState<string>(), [busy, setBusy] = useState(false);
  // pressing anything else is a change of mind
  useEffect(() => { if (!sure) return; const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.act.sure, .pick')) setSure(undefined); }; window.addEventListener('pointerdown', off); return () => window.removeEventListener('pointerdown', off); }, [sure]);
  const go = async (opt?: string) => {
    if (busy) return;
    if (d.hard && sure !== (opt ?? '_')) { setSure(opt ?? '_'); return; }
    setSure(undefined); setBusy(true); setSaid(undefined);
    try { const r = await d.run(opt); setSaid(r || undefined); if (!r) setOpen(false); } finally { setBusy(false); }
  };
  const off = d.block !== undefined, asked = sure === '_';
  return (
    <div className={`choice${open ? ' on' : ''}`}>
      <button type="button" className={`act${d.hard ? ' hard' : ''}${asked ? ' sure' : ''}`} disabled={off || busy} aria-expanded={d.opts ? open : undefined} onClick={() => (d.opts ? setOpen(!open) : void go())}>
        <span className="l">{asked ? typo(d.sure ?? `${d.label}? There’s no going back.`) : d.tip ? <Hover tip={<><h5>{typo(d.label)}</h5><div>{d.tip}</div></>}>{typo(d.label)}</Hover> : typo(d.label)}{d.opts && !off ? '…' : ''}</span>
        {(said || d.block || d.hint) && <span className={`h${said ? ' said' : ''}`} role={said ? 'status' : undefined}>{typo(said ?? d.block ?? d.hint!.replace(/\s*\b\d+h\.$/, ''))}</span>}
        {!off && <Price hours={d.hours} money={d.money} odds={d.odds} more={d.more} />}
      </button>
      {open && d.opts && (
        <div className="pick">
          {d.opts.map((o) => (
            <button key={o.key} type="button" className={`btn${d.hard ? ' blood' : ''}`} disabled={o.block !== undefined || busy} onClick={() => void go(o.key)}>
              {sure === o.key ? typo(`${o.label}. Sure?`) : typo(o.label)}
              {(o.block ?? o.hint) && <i>{typo(o.block ?? o.hint!)}</i>}
              {o.block === undefined && <Price hours={o.hours} money={o.money} odds={o.odds} more={o.more} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
/** A list of deeds. When three or more are barred for one reason it is said once, over the rest. */
export function Deeds({ list }: { list: Deed[] }) {
  const n = new Map<string, number>();
  for (const d of list) if (d.block) n.set(d.block, (n.get(d.block) ?? 0) + 1);
  const once = [...n].find(([, k]) => k >= 3)?.[0], shown = once ? list.filter((d) => d.block !== once) : list;
  return <>{once && <Nothing>{once}</Nothing>}{shown.length > 0 && <div className="choices pe-deeds">{shown.map((d) => <DeedBox key={d.key} d={d} />)}</div>}</>;
}

// ---------------------------------------------------------------- promises

export function Words({ rows, named }: { rows: WordRow[]; named?: boolean }) {
  const act = useDo();
  return (
    <>
      {rows.map((x) => (
        <div key={x.id} className={`pe-word${x.soon && x.mine ? ' soon' : ''}`}>
          <p><Linked text={typo(x.line)} p={named ? x.who : undefined} /></p>
          {(x.pay !== undefined || x.back) && <Deeds list={[
            ...(x.pay !== undefined ? [{ key: 'pay', label: 'Pay it back', money: x.pay, block: x.can ? undefined : 'You don’t have it', run: () => act({ c: 'payback', id: x.id }, 'You paid it back', 'YOUR WORD', 'envelope') }] : []),
            ...(x.back ? [{ key: 'back', label: `Tell ${x.who.sex === 'f' ? 'her' : 'him'} it can’t be done`, hint: x.back, hard: true, run: () => act({ c: 'takeback', id: x.id }, 'You took it back', 'YOUR WORD', 'door') }] : []),
          ]} />}
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- what he is after

function Want({ d, b }: { d: Dossier; b: BetweenView }) {
  const [ask, setAsk] = useState<number>();
  const nav = useNav(), act = useDo();
  const q = b.want, f = d.ref.sex === 'f';
  if (!q) return null;
  if (!q.known) return <p className="ink2">{typo(q.badWord)} You’d have to sit down with {f ? 'her' : 'him'} to find out what.</p>;
  const way = (y: WayView): Deed => {
    const subs = y.subs?.filter((s) => !s.off), many = subs && subs.length > 1;
    return { key: y.key, label: y.label, hint: y.hint, block: y.block, hours: y.hours, money: y.cost, opts: many ? subs.map((s) => ({ key: s.key, label: s.label })) : undefined, run: (sub) => act({ c: 'way', who: d.ref.id, key: y.key, sub: sub ?? subs?.[0]?.key }, y.label, f ? 'WHAT SHE WAS AFTER' : 'WHAT HE WAS AFTER', 'envelope') };
  };
  return (
    <Section title={`What ${f ? 'she' : 'he'} wants`} aside={q.bad >= 3 ? <span className="blood">{typo(q.badWord)}</span> : q.badWord}>
      <p className="pe-want"><Linked text={typo(q.line ?? '')} p={q.about} /></p>
      {q.road && !q.ways.some((y) => !y.block) && <p className="ink2">{typo(q.road.line)}{q.how && ` ${typo(q.how)}`}</p>}
      <Deeds list={[...q.ways.map(way), ...q.givers.map((g) => ({ key: `ask${g.who.id}`, label: `Ask ${g.who.first} ${g.who.last}, whose it is to give`, hint: g.text, block: g.bar, run: () => setAsk(g.who.id) }))]} />
      {ask !== undefined && <AskSheet id={ask} start="for_him" sub={String(d.ref.id)} onClose={(did) => { setAsk(undefined); if (did) nav.refresh(); }} />}
    </Section>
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
  return (
    <div className="pe-plot">
      <header><h3>{typo(p.title)}</h3><Hover tip={<><h5>{p.pct} in 100</h5>{p.basis.map((x, i) => <div key={i}>{typo(x)}</div>)}</>}>{typo(p.pctWord)}</Hover></header>
      <p>{typo(p.line)} <span className="ink2">{typo(whole(p.risk))}{p.heir && <> It would go to <Name p={p.heir} />.</>}</span></p>
      {p.room && <Room r={p.room} />}
      {p.ready !== undefined && <Gauge label="How ready" n={p.ready} word={p.readyWord} />}
      {p.knew.length > 0 && <Notice>Knows about it and isn’t in it: <Names list={p.knew} />.</Notice>}
      {p.in.length > 0 && <Sub>With you</Sub>}
      {p.in.map((x) => <PersonRow key={x.who.id} p={x.who} line={whole(x.brings)} end={<button type="button" className="plink" onClick={() => act({ c: 'plot', op: 'out', id: p.id, who: x.who.id }, `Without ${x.who.first}`, 'THE PLOT', 'door')}>Leave {x.who.sex === 'f' ? 'her' : 'him'} out</button>} />)}
      {p.could.length > 0 && <Sub>Who could be asked</Sub>}
      {p.could.map((x) => (
        <PersonRow key={x.who.id} p={x.who} note={VERDICT[x.verdict]} line={whole(x.block ?? x.brings, x.why, x.risk)}
          end={x.block ? undefined : <button type="button" className="btn" onClick={() => setAsk(x.who.id)}>Ask {x.who.sex === 'f' ? 'her' : 'him'} in</button>} />
      ))}
      <Deeds list={p.acts.map((a) => ({ key: a.key, label: a.label, hint: a.hint, block: a.off, hours: a.hours, hard: true, run: () => act({ c: 'plot', op: a.key, id: p.id }, a.label, 'THE PLOT', a.key === 'table' ? 'table' : a.key === 'go' ? 'car' : 'door') }))} />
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

const ways = (n: number) => (n === 0 ? 'Not today' : n === 1 ? 'One way' : `${n} ways`);
/** What hurts nobody, though it is behind the fourth door. */
const SOFT = new Set(['dig', 'watch', 'yard']);

function Places({ d, b, keep }: { d: Dossier; b: BetweenView; keep: Deed[] }) {
  const nav = useNav();
  const xs = useQuery<SitPlace[]>(b.no ? null : { q: 'places', id: d.ref.id });
  const [all, setAll] = useState(false);
  const f = d.ref.sex === 'f';
  const sit = async (key: string) => { const r = await sim.command<string>({ c: 'sit', who: d.ref.id, place: key }); nav.refresh(); return r || undefined; };
  const can = xs?.filter((x) => !x.why) ?? [], cannot = xs?.filter((x) => x.why) ?? [];
  return (
    <>
      {b.no && <Nothing>{b.no}</Nothing>}
      <Deeds list={can.map((x) => ({ key: x.key, label: x.label, hint: [x.tasteWord, x.hint].filter(Boolean).join(' '), hours: x.hours, money: x.cost, more: x.private ? 'the two of you' : undefined, run: () => sit(x.key) }))} />
      {cannot.length > 0 && <p><button type="button" className="plink" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Leave those out' : `${cannot.length} more, not today`}</button></p>}
      {all && <Deeds list={cannot.map((x) => ({ key: x.key, label: x.label, block: x.why, run: () => {} }))} />}
      {keep.length > 0 && <><Sub>Only keep {f ? 'her' : 'him'} company</Sub><Deeds list={keep} /></>}
    </>
  );
}

function Asks({ d, verbs }: { d: Dossier; verbs: Deed[] }) {
  const nav = useNav();
  const xs = useQuery<{ key: string; label: string; hint?: string; off?: boolean; req?: string; subs?: { key: string; off?: boolean }[] }[]>({ q: 'asks', id: d.ref.id });
  const [open, setOpen] = useState<{ key: string; sub?: string }>();
  if (xs && !xs.length && !verbs.length) return <Nothing>{`There’s nothing you could ask ${d.ref.sex === 'f' ? 'her' : 'him'} for just now.`}</Nothing>;
  return (
    <>
      <Deeds list={[...(xs ?? []).map((a) => ({ key: a.key, label: a.label, hint: a.hint, block: a.off ? a.req ?? 'Not today' : undefined, hours: 1, run: () => setOpen({ key: a.key, sub: a.subs?.find((s) => !s.off)?.key }) })), ...verbs]} />
      {open && <AskSheet id={d.ref.id} start={open.key} sub={open.sub} onClose={(did) => { setOpen(undefined); if (did) nav.refresh(); }} />}
    </>
  );
}

/** How he stands with the player, what he is after and what has been promised; and then what the player can do. */
export function Between({ d }: { d: Dossier }) {
  const b = d.between!;
  const [door, setDoor] = useState<Door>();
  const [ask, setAsk] = useState<string>();
  const nav = useNav(), act = useDo();
  useEffect(() => { setDoor(undefined); }, [d.ref.id]);
  const f = d.ref.sex === 'f', him = f ? 'her' : 'him', He = f ? 'She' : 'He', by = (k: Door) => d.actions.filter((a) => doorOf(a) === k);
  const n = (k: Door) => by(k).filter((a) => a.enabled || a.opts?.some((o) => o.enabled)).length;
  const opt = (o: ActionOpt): DeedOpt => ({ key: o.key, label: o.label, hint: o.hint, block: o.enabled ? undefined : o.reason ?? 'Not today', ...figures(o.stat), odds: o.odds });
  const deed = (a: ActionView, k: Door): Deed => {
    const one = a.opts?.length === 1 ? a.opts[0] : undefined, run = (key?: string) => { const o = one ?? a.opts?.find((x) => x.key === key); return act({ c: 'act', key: a.key, target: d.ref.id, opt: o?.key }, o ? o.label : a.label, STAMP[k], actionArt(a.key, o?.key)); };
    const hard = k === 'against' && !SOFT.has(a.key);
    if (one) return { ...opt(one), key: a.key, label: a.label, hint: one.label === a.label ? one.hint : `${one.label}. ${one.hint}`, block: one.enabled ? undefined : one.reason ?? a.reason ?? 'Not today', hard, run };
    return { key: a.key, label: a.label, hint: a.hint, block: a.enabled || a.opts?.some((o) => o.enabled) ? undefined : a.reason ?? 'Not today', hours: a.opts?.length ? undefined : a.hours, opts: a.opts?.length ? a.opts.map(opt) : undefined, hard, run };
  };
  const deeds = (k: Door) => by(k).map((a) => deed(a, k)), asks = b.asks + n('ask');
  const doors: [Door, string, string][] = [
    ['sit', 'Sit down', b.no ? 'Not today' : b.lastSat ? `Last in ${b.lastSat}` : 'You never have'],
    ['ask', 'Ask for something', asks ? `${asks} ${asks === 1 ? 'thing' : 'things'}` : 'Nothing today'],
    ['do', 'Do something', ways(n('do'))],
    ['against', `Move against ${him}`, b.plot ? 'It has begun' : ways(n('against'))],
  ];
  return (
    <>
      <p className="pe-stand">{typo(b.stand)}</p>
      {d.frozen && <Notice>{d.frozen}</Notice>}
      {d.seat?.you && <Notice>{d.seat.you}</Notice>}
      <Want d={d} b={b} />
      {b.trouble && <Section title="What’s wrong" aside={b.trouble.title}><p>{typo(b.trouble.line)} {b.trouble.can > 0 && <button type="button" className="plink" onClick={() => setDoor('do')}>You could do something about it</button>}</p></Section>}
      {b.words.length > 0 && <Section title="Promised"><Words rows={b.words} /></Section>}
      {b.inIt && <p>{He} is with you against <Name p={b.inIt.against} />.</p>}
      {b.join && !b.inIt && <p>You’re moving against <Name p={b.join.against} />. <button type="button" className="plink" onClick={() => setAsk('join')}>Ask {him} in</button></p>}
      {b.hire && <p>{typo(b.hire.text)} <button type="button" className="plink" onClick={() => setAsk(b.hire!.key)}>Ask {him} to come and work for you</button></p>}
      {ask && <AskSheet id={d.ref.id} start={ask} onClose={(did) => { setAsk(undefined); if (did) nav.refresh(); }} />}
      <div className="pe-doors">
        {doors.map(([k, label, sub]) => (
          <button key={k} type="button" aria-expanded={door === k} className={`${door === k ? 'on' : ''}${k === 'against' ? ' hard' : ''}`} onClick={() => setDoor(door === k ? undefined : k)}><b>{label}</b><span>{sub}</span></button>
        ))}
      </div>
      {door && (
        <div className="pe-door">
          {door === 'sit' && <>{d.freeEvening && <p className="ink2">{typo(d.freeEvening)}</p>}<Places d={d} b={b} keep={deeds('sit')} /></>}
          {door === 'ask' && <Asks d={d} verbs={deeds('ask')} />}
          {door === 'do' && (by('do').length ? <Deeds list={deeds('do')} /> : <Nothing>{`There’s nothing you can do for ${him} today.`}</Nothing>)}
          {door === 'against' && <>{d.seat?.behind && <p className="ink2">{typo(d.seat.behind)}</p>}{b.plot && <PlotCard p={b.plot} />}<Deeds list={deeds('against')} /></>}
        </div>
      )}
    </>
  );
}

/** The player's own page: what he has promised, what he has been promised, and what he has moving. */
export function Mine({ d }: { d: Dossier }) {
  const m = d.mine!;
  return (
    <>
      {m.words.length > 0 && <Section title="Promised" aside={`${m.words.length}`}><Words rows={m.words} named /></Section>}
      {m.plots.length > 0 && <Section title="Begun">{m.plots.map((p) => <PlotCard key={p.id} p={p} />)}</Section>}
    </>
  );
}

/** Who the player ought to see, and why. On the House page, because that is where the day starts. */
export function ToSee(): ReactNode {
  const xs = useQuery<SeeRow[]>({ q: 'tosee' });
  if (!xs?.length) return null;
  return <Fold id="h.tosee" title="To see" aside={`${xs.length}`}>{xs.map((x) => <PersonRow key={x.who.id} p={x.who} note={x.who.kin ? `your ${x.who.kin}` : x.who.role} line={cap1(x.why)} end={x.soon ? 'soon' : undefined} tone="blood" />)}</Fold>;
}
