// The desk at night, with the lamp on: somebody's box to read, or a month to make up. The papers lie on the desk, and what they say when two of
// them are put together is on the page. The sim deals the papers and keeps the secret; this only shows what has been looked at.
import { useReducer, useRef, useState } from 'react';
import type { eveningView } from '../../../sim/v2/books/view';
import type { Page } from '../../../sim/v2/named';
import { cap1, Hover, money, typo } from '../../components';
import { Tick } from '../../sheet';
import { cap, count, W } from '../bits';
import { room } from '../../stage/room';
import { Lamplight, Opposite, Stamped } from '../lives/scene';
import { Stage, StAnswer, StAnswers, StBar, StCame, StFace, StLog, StPips, StSaid, StSeats, StTold, StWord, usePlay, Waiting, type Playing, type StageProps } from '../stage/Stage';
import './books.css';

type Any = Page<NonNullable<ReturnType<typeof eveningView>>>;
type Evening = Extract<Any, { kind: 'evening' }>;
type Forge = Extract<Any, { kind: 'forge' }>;

export function DeskOverlay() {
  const { v, ...s } = usePlay<Any>({ page: 'booksdesk', act: 'books' });
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  return v.kind === 'evening' ? <Box key={v.id} v={v} {...s} /> : <Lie key={v.id} v={v} {...s} />;
}
type With<V> = Omit<Playing<Any>, 'v'> & { v: V };

// ---------------------------------------------------------------- somebody's box

type Cell = { r: number; w: number };
type Said = { how: 'same' | 'near' | 'far' | 'none' | 'out'; a: number; b: number; w: number; over?: boolean; gap?: number; again?: boolean };
const nice = (n: number) => n.toLocaleString('en-US');
/** What two figures say about each other. */
function verdict(v: Evening, s: Said): { good?: boolean; label: string; t: string } {
  const a = v.rows[s.a]?.label, b = v.rows[s.b]?.label, wk = v.weeks[s.w], by = v.rows[s.b]?.by[s.w], who = by && v.refs[by.id];
  if (s.how === 'none') return { label: `${a} and ${b}`, t: 'Those two don’t say anything about each other.' };
  if (s.how === 'out') return { label: `${a} and ${b}`, t: 'There’s no light left to read by.' };
  if (s.how === 'same') return { good: true, label: 'They agree', t: `Between “${a}” and “${b}”, nothing went wrong in the ${wk}.` };
  return { good: false, label: `${s.over ? 'There’s too much' : 'It’s short'}${s.gap ? ` by about ${money(s.gap)}` : ''}`, t: s.how === 'near' ? `There’s nothing between “${a}” and “${b}”, so in the ${wk} it happened here.${who ? ` ${who.first} ${who.last} signed for it.` : ''}` : `In the ${wk} it happened somewhere between “${a}” and “${b}”.` };
}

function Box({ v, send, fresh, home, wait, touch, quake, go: press, busy }: With<Evening>) {
  const [pick, setPick] = useState<Cell>(), [said, setSaid] = useState<Said>(), [beam, setBeam] = useState<Said>(), [slow, setSlow] = useState(false), [cut, setCut] = useState<{ who: number; word?: string; right?: boolean }>(), [on, setOn] = useState<number>(), [n, setN] = useState(v.stage === 'over' && v.right ? v.says.length : 1), held = busy || slow;
  const order = (a: number, b: number) => { const l = v.line; return l.includes(a) && l.includes(b) ? (l.indexOf(a) < l.indexOf(b) ? [a, b] : [b, a]) : a > b ? [a, b] : [b, a]; };
  const tap = async (r: number, w: number) => {
    if (held) return;
    if (!pick || pick.w !== w) { room.play('ask'); setPick({ r, w }); setSaid(undefined); return; }
    if (pick.r === r) { setPick(undefined); return; }
    const [a, b] = order(pick.r, r), it: Said = { how: 'none', a, b, w }; setSlow(true); setPick(undefined); setSaid(undefined); setBeam(it);
    try {
      const q = await send({ k: 'look', a, b, w }) as Partial<Said> & { none?: boolean; out?: boolean } | undefined;
      const res: Said = { ...it, ...q, how: !q || q.none ? 'none' : q.out ? 'out' : q.how! };
      if (res.how !== 'none' && res.how !== 'out' && !res.again) { room.play('heart'); await wait(620); }
      if (res.how === 'near' && !res.again) { room.play('slam'); quake(); } else room.play(res.how === 'far' ? 'shut' : 'page');
      setSaid(res); setBeam(undefined); await fresh();
    } finally { setBeam(undefined); setSlow(false); }
  };
  const name = async (who: number) => {
    if (held) return; setSlow(true); room.music('');
    try {
      setCut({ who }); for (let i = 0; i < 3; i++) { room.play('heart'); await wait(760); }
      const r = await send({ k: 'name', who }) as { right?: boolean } | undefined, him = v.refs[who]?.sex === 'f' ? 'her' : 'him', right = !!r?.right;
      room.play('slam'); quake(); setCut({ who, right, word: who === 0 ? (right ? 'Nobody did it' : 'Somebody did') : right ? `It was ${him}` : `It wasn’t ${him}` }); await wait(600); room.play(right ? 'win' : 'lose'); await wait(1700); setN(1); await fresh(); room.music('hush');
    } finally { setSlow(false); setCut(undefined); }
  };
  const go = (arg: unknown) => { setPick(undefined); setSaid(undefined); void press(arg); };
  const how = (r: number, w: number) => { const c: string[] = []; if (pick?.r === r && pick.w === w) c.push('pick'); if (beam && beam.w === w && (beam.a === r || beam.b === r)) c.push('beam'); for (const l of v.looks) if (l.w === w && (l.a === r || l.b === r)) c.push(l.how); return [...new Set(c)].join(' '); };
  const base: Omit<StageProps, 'set'> = { title: cap1(v.firm), sub: `${v.hood ? `${v.hood}, ` : ''}${v.year}`, busy: held, className: 'bk', onTouch: touch, strip: <StPips label={<W k="bklamp">The lamp</W>} n={v.left} of={v.all} />, end: v.run > 1 ? <W k="bkrun">{`${count(v.run, 'box', 'boxes')} read right, one after another`}</W> : undefined }, wall = <Lamplight low={v.left < 1} />;
  if (cut) return <Stage {...base} view="cut" over={cut.word && <StWord good={cut.right}>{cut.word}</StWord>} set={<>{wall}{cut.who > 0 && <Opposite label="Who you named" p={v.refs[cut.who]} mood="uneasy" />}</>} table=""><StSaid own>{cut.who ? `“${v.refs[cut.who]?.first} ${v.refs[cut.who]?.last},” you said.` : '“It was only a bad month,” you said.'}</StSaid></Stage>;
  if (v.stage === 'name') { const x = v.people.find((q) => q.id === on), p = x && v.refs[x.id], nobody = on === 0; return (
    <Stage {...base} view={on ?? 'who'} table="" tall onEscape={() => setOn(undefined)}
      set={<>{wall}<StSeats label="Who it might have been" on={on || undefined} onPick={(id) => { room.play('ask'); setOn(on === id ? undefined : id); }} list={v.people.map((q) => ({ p: v.refs[q.id], mood: on === q.id ? 'uneasy' : undefined, note: q.job, mark: q.against.length ? <i className="bk-marks" title={count(q.against.length, 'paper', 'papers')}>{q.against.map((t) => <i key={t} />)}</i> : undefined }))} /></>}
      foot={{ go: { label: nobody ? 'Say that it was nobody' : `Say that it was ${p?.first}`, off: on === undefined && 'You haven’t said who', hint: 'If you’re wrong, somebody pays for it.', on: () => on !== undefined && void name(on) }, quiet: v.left > 0 ? { label: 'Back to the papers', on: () => { setOn(undefined); go('back'); } } : undefined }}>
      {x && p ? <><header><h3>{p.first} {p.last}</h3><p className="bk-job">{typo(x.job)}</p></header>{x.against.length ? x.against.map((t) => <StCame key={t} good={false}>{t}</StCame>) : <p>You haven’t got anything on {p.sex === 'f' ? 'her' : 'him'}.</p>}</>
      : <><StTold>Who was it?</StTold><p>They’ll believe you, whatever you say.</p>
        {v.people.some((q) => q.against.length > 0) && <div className="tab-label"><span><W k="bkagainst">WHAT YOU’VE GOT</W></span></div>}{v.people.filter((q) => q.against.length > 0).map((q) => <StCame key={q.id} good={false} label={`${v.refs[q.id]?.first} ${v.refs[q.id]?.last}`}>{q.against.join('\n\n')}</StCame>)}</>}
      <StAnswers keys={false}><StAnswer say={'"Nobody did it."'} hint="It was only a bad month, and there’s a note for all of it." state={nobody ? 'kept' : undefined} busy={held} onPick={() => { room.play('ask'); setOn(0); }} /></StAnswers>
    </Stage>); }
  if (v.stage !== 'desk') { const over = v.stage === 'over', all = n >= v.says.length, id = v.culprit?.id ?? (v.named || undefined), p = id === undefined ? undefined : v.refs[id]; return (
    <Stage {...base} view={`${v.stage}${n}`} table="" set={<>{wall}<Opposite label="Who it was" p={p} mood={v.right ? 'grief' : 'calm'} stamp={v.right ? 'Right' : 'Wrong'} tone={v.right ? 'good' : 'bad'} />{!p && <Stamped good={!!v.right}>{v.right ? 'Right' : 'Wrong'}</Stamped>}</>}
      foot={!all ? { go: { label: 'Go on', on: () => { room.play('page'); setN(n + 1); } } } : over ? { go: { label: 'Put out the lamp', on: () => void home() } } : undefined}>
      {v.says.slice(0, n).map((t) => <StTold key={t}>{t}</StTold>)}
      {all && !over && <><div className="tab-label"><span>WHAT WILL YOU DO WITH IT?</span></div><StAnswers label="What to do with it">{v.uses.map((u) => <StAnswer key={u.key} say={u.label} hint={u.hint} hard={u.hard} sure="There’s no taking it back. Do it?" busy={held} onPick={() => go({ k: 'use', use: u.key })} />)}</StAnswers></>}
      {all && over && <>{v.ends && <StTold>{v.ends}</StTold>}{v.gains.map((g) => <StCame key={g} good={v.right || undefined}>{g}</StCame>)}</>}
    </Stage>); }
  const now = said && verdict(v, said);
  return (
    <Stage {...base} view="desk" tall onEscape={() => setPick(undefined)} set={<>{wall}<div className="bk-desk"><div className="bk-paper lit">
      <table className="bk-sheet"><thead><tr><th scope="col"><W k="bkpapers">The papers</W></th>{v.weeks.map((w, i) => <th key={w} scope="col">{w.replace(' week', '')}{v.notes.some((q) => q.w === i) && <sup>*</sup>}</th>)}</tr></thead>
        <tbody>{v.rows.map((r) => <tr key={r.r} className={r.r === v.wage || r.r === Math.min(...v.hours) ? 'gap' : ''}><th scope="row"><Hover tip={<><h5>{r.label}</h5><div>{typo(r.tip)}</div></>}>{typo(r.label)}</Hover><small>{r.unit === '$' ? 'dollars' : r.unit === 'hrs' ? 'hours' : r.unit}</small></th>
          {r.figs.map((q, w) => { const by = r.by[w]; return <td key={w}><button type="button" className={how(r.r, w)} aria-pressed={pick?.r === r.r && pick.w === w} aria-label={`${r.label}, ${v.weeks[w]}: ${q}`} onClick={() => void tap(r.r, w)}>{nice(q)}{by && v.refs[by.id] && <i>{v.refs[by.id].first}</i>}</button></td>; })}</tr>)}</tbody></table>
      <p className="bk-price">It sells at {v.price}. An hour is paid ${v.rate}. <W k="bkadds">What ought to agree</W></p></div></div></>}
      foot={{ go: { label: 'Say who it was', hint: v.left ? 'You can come back to the papers, while there’s light.' : 'It’s late, and they’re waiting.', on: () => go('ready') }, walk: { on: () => void home(), sure: 'Take the box back, and say you couldn’t see it?', tip: 'They’d trust you a little less, and whoever it was would go on doing it.' } }}>
      {v.quote && !v.looks.length && !said && <StSaid>{v.quote}</StSaid>}
      {now ? <StCame good={now.good} label={now.label}>{now.t}</StCame>
        : beam ? <StTold>You held them side by side, under the lamp.</StTold> : pick ? <StTold>{`${v.rows[pick.r].label}, ${v.weeks[pick.w]}.\n\nAnd what else, from the same week?`}</StTold>
        : !v.left ? <StTold>The lamp has burned down. You’ll have to go by what you’ve got.</StTold>
        : !v.looks.length ? <StTold>{v.first ? 'Goods come in at the top, and money goes to the bank at the bottom.\n\nBegin with the top and the bottom of one week. If they don’t agree, something happened in between.' : 'Any two figures from the same week ought to agree.'}</StTold> : null}
      {v.notes.map((q) => <p key={q.w} className="bk-note"><b>* {v.weeks[q.w]}.</b> {typo(q.t)}</p>)}
      <StLog max={12} list={v.looks.filter((l) => !(said && l.a === said.a && l.b === said.b && l.w === said.w)).map((l) => { const q = verdict(v, l); return <><b className={q.good ? 'ok' : 'no'}>{q.label}.</b> {q.t}</>; })} />
    </Stage>
  );
}

// ---------------------------------------------------------------- a month that never happened

function Lie({ v, send, fresh, home, wait, touch, quake, go: press, busy }: With<Forge>) {
  const [slow, setSlow] = useState(false), [shown, setShown] = useState(v.stage === 'desk' ? 0 : 99), queue = useRef(Promise.resolve()), eye = v.refs[v.eye.id], [, draw] = useReducer((n: number) => n + 1, 0), held = busy || slow, he = eye?.sex === 'f' ? 'she' : 'he';
  // presses on the levers follow one another, and none of them is lost
  const turn = (arg: unknown) => { room.play('blip', 240); queue.current = queue.current.then(async () => { await send(arg); await fresh(); }); };
  const go = async (arg: unknown) => { if (held) return; await queue.current; await press(arg); };
  const sign = async () => {
    if (held) return; setSlow(true);
    try { await queue.current; room.play('shut'); setShown(0); await send('sign'); const x = await fresh(); if (x?.kind !== 'forge' || x.stage === 'desk') return; room.music('');
      for (let i = 0; i < x.found.length; i++) { await wait(500); setShown(i + 0.5); room.play('heart'); await wait(900); setShown(i + 1); if (x.found[i].ok) room.play('page'); else { room.play('slam'); quake(); } await wait(1100); }
      setShown(99); room.play(x.found.every((q) => q.ok) ? 'win' : 'lose'); } finally { setSlow(false); draw(); }
  };
  const base: Omit<StageProps, 'set'> = { title: 'A month to make up', sub: `${cap(v.firm)}, ${v.year}`, busy: held, className: 'bk', onTouch: touch, end: <>You’d be paid <b>{money(v.fee)}</b></>, strip: <StBar label={<W k="bkwant">Made up</W>} n={(v.made / v.want) * 100} word={`${money(v.made)} of ${money(v.want)}`} /> };
  if (v.stage !== 'desk') { const all = shown >= 99, good = v.found.every((x) => x.ok); return (
    <Stage {...base} view={all ? 'end' : 'reads'} table="" set={<><Lamplight /><Opposite label="Who reads it" p={eye} mood={!all ? 'calm' : good ? 'respect' : 'hard'} stamp={all ? (good ? 'Passed' : 'Caught') : undefined} tone={good ? 'good' : 'bad'} /></>} foot={all ? { go: { label: 'Put on your coat', on: () => void home() } } : undefined}>
      <StTold>{`${cap1(he)} moved your lamp a little nearer, and began at the top of the page.`}</StTold>
      {v.found.map((x, i) => (shown >= i + 1 ? <StCame key={x.key} good={x.ok} label={`“${x.key}”`}>{x.t}</StCame> : shown > i ? <StCame key={x.key} label={`“${x.key}”`}>{''}</StCame> : null))}
      {all && v.ends && <StTold>{v.ends}</StTold>}
    </Stage>); }
  const short = v.want - v.made;
  return (
    <Stage {...base} view="lie" tall set={<><Lamplight /><div className="bk-desk"><div className="bk-paper lit">
      <dl className="bk-nums">{v.sheet.map((x) => <div key={x.k} className={x.up ? 'up' : ''}><dt>{x.k}</dt><dd>{x.v}</dd></div>)}</dl>
      {v.levers.map((l) => <div key={l.key} className="bk-lever"><div><b>{typo(l.label)}</b><small>{typo(l.hint)}</small></div><button type="button" aria-label={`Less: ${l.label}`} disabled={busy || l.zero} onClick={() => turn({ k: 'turn', key: l.key, n: -1 })}>−</button><span>{l.n}<small>{l.zero ? ' ' : typo(l.worth)}</small></span><button type="button" aria-label={`More: ${l.label}`} disabled={busy} onClick={() => turn({ k: 'turn', key: l.key, n: 1 })}>+</button></div>)}
      </div></div></>}
      foot={{ go: { label: 'Sign it', off: short > 0 && `It’s still ${money(Math.ceil(short))} short`, hint: 'Your name stays on it for as long as the paper lasts.', on: () => void sign() }, walk: { on: () => void press('no'), sure: 'Tell them that it can’t be done?', tip: 'They’d trust you a good deal less. Your name wouldn’t be on anything.' },
        more: <button type="button" className="btn bk-try" disabled={held || v.tries < 1} onClick={() => void go('try')}>Read it the way that {he} would<small>{v.tries ? `${cap(count(v.tries, 'more time', 'more times'))}. You’ll see the first thing that’s wrong.` : 'You’ve read it so often that you believe it.'}</small></button> }}>
      {v.hint && <StCame>{v.hint}</StCame>}
      <div className="bk-eye">{eye && <StFace p={eye} size="m" />}<div><b><W k="bkasks">{`What ${eye ? eye.last : 'he'} will ask`}</W></b><ul>{v.asks.map((t) => <li key={t}>{typo(t)}</li>)}</ul></div></div>
      {v.covers.length > 0 && <div className="tab-label"><span>TO BACK IT UP</span></div>}
      {v.covers.map((x) => <Tick key={x.key} on={x.on} set={() => turn({ k: 'cover', key: x.key })} say={x.label} hint={x.hint} end={money(x.price)} />)}
      <p className="bk-waste"><span><W k="bkwaste">What it costs to be believed</W></span><b>{money(v.waste)}</b></p>
    </Stage>
  );
}
