// The Back Room: one search over every lever there is, who it is being worked on, and the levers in groups that fold.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CheatCmd, CheatResult } from '../../sim/cheats';
import type { Dossier, MapView, PersonRef } from '../../sim/viewtypes';
import type { SeatsView } from '../../sim/view3';
import type { AmbitionKind, EraKey, FearKind } from '../../sim/types';
import { ERAS } from '../../sim/data/eras';
import { TRAITS } from '../../sim/data/traits';
import { TRADE, TRADE_KEYS, LEVELS } from '../../sim/data/trades';
import { Fold, Hover, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { Nothing, PageHead, Section, Sub } from '../kit';
import { PersonRow } from '../people';
import { Tick } from '../sheet';
import { edition } from '../../edition/ui';
import { sim } from '../client';
import './backroom.css';

const SKILLS = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const;
const AMBITIONS: [AmbitionKind, string][] = [['rise', 'To rise in the outfit'], ['chair', 'The boss\'s chair'], ['wealth', 'To be rich'], ['legit', 'To go straight'], ['children', 'A future for the children'], ['peace', 'To keep the family safe']];
const FEARS: [FearKind, string][] = [['prison', 'Prison'], ['poverty', 'Being poor again'], ['bullet', 'A bullet'], ['disgrace', 'Disgrace'], ['god', 'God'], ['children', 'Losing a child']];
const HAPPENINGS: [string, string][] = [['insulted', 'Someone insults you in public'], ['favour_asked', 'Someone comes to ask a favour'], ['family', 'Something happens at home'], ['peace_offered', 'A rival offers peace'], ['warned_of_plot', 'Word of a plot against you'], ['plot_found', 'A plot is found out']];


// ---------------------------------------------------------------- one lever, and a group of them

/** What is in the search box. Every group goes by it, whichever edition it belongs to. */
const Find = createContext('');
export interface Lever { key: string; label: string; hint?: string; /** why it can't be pulled */ off?: string; hard?: boolean; do?: () => void; /** a choice to make first */ subs?: { key: string; label: string; hint?: string; do: () => void }[] }
/** Something to set and not to press, and the words that find it. */
export interface Tool { key: string; words: string; node: ReactNode }
const has = (q: string, ...xs: (string | undefined)[]) => { const t = xs.filter(Boolean).join(' ').toLowerCase(); return q.toLowerCase().split(/\s+/).every((w) => t.includes(w)); };

export function Group({ id, title, tip, aside, levers = [], tools = [], open, note }: { id: string; title: string; tip?: ReactNode; aside?: ReactNode; levers?: Lever[]; tools?: Tool[]; open?: boolean; note?: ReactNode }) {
  const q = useContext(Find).trim(), [at, setAt] = useState<string>();
  const list = q ? levers.filter((l) => has(q, title, l.label, l.hint, ...(l.subs ?? []).flatMap((s) => [s.label, s.hint]))) : levers, set = q ? tools.filter((t) => has(q, title, t.words)) : tools;
  if (!list.length && !set.length) return null;
  const body = <>
    {set.length > 0 && <div className="br-tools">{set.map((t) => <div key={t.key}>{t.node}</div>)}</div>}
    {list.length > 0 && <div className="br-levers">{list.map((l) => (
      <div key={l.key} className={at === l.key ? 'on' : ''}>
        <button type="button" className={`act${l.hard ? ' hard' : ''}`} disabled={l.off !== undefined} aria-expanded={l.subs ? at === l.key : undefined} onClick={() => (l.subs ? setAt(at === l.key ? undefined : l.key) : l.do?.())}><span className="l">{typo(l.label)}{l.subs && l.off === undefined ? '…' : ''}</span>{(l.off ?? l.hint) && <span className="h">{typo(l.off ?? l.hint!)}</span>}</button>
        {at === l.key && l.subs && <div className="br-subs">{l.subs.map((s) => <button type="button" key={s.key} className="btn" onClick={() => { setAt(undefined); s.do(); }}><span>{typo(s.label)}{s.hint && <i>{typo(s.hint)}</i>}</span></button>)}</div>}
      </div>
    ))}</div>}
    {note}
  </>, name = tip ? <Hover tip={<><h5>{title}</h5><div>{tip}</div></>}>{title}</Hover> : title;
  return q ? <Section title={name} aside={aside}>{body}</Section> : <Fold id={`lever-${id}`} title={name} aside={aside} shut={!open}>{body}</Fold>;
}
/** A list to choose from, which does it as soon as something is chosen unless it is only being set. */
const Pick = ({ label, value = '', on, children }: { label: string; value?: string | number; on: (v: string) => void; children: ReactNode }) => <select className="btn" value={value} onChange={(e) => on(e.target.value)} aria-label={label}><option value="">{label}…</option>{children}</select>;

// ---------------------------------------------------------------- the room

const ELSE = 'Choose somebody other than yourself.';
export function BackRoomScreen() {
  const nav = useNav(), me = sim.latest?.player, [targetId, setTargetId] = useState<number | undefined>(me?.id), [q, setQ] = useState('');
  const target = useQuery<Dossier>(targetId !== undefined ? { q: 'dossier', id: targetId } : null, [targetId]), kept = useQuery<{ day: number; label: string } | null>({ q: 'kept' });
  const map = useQuery<MapView>({ q: 'map' }), seats = useQuery<SeatsView>({ q: 'seats' });
  const [log, setLog] = useState<CheatResult[]>([]), [hood, setHood] = useState<number>(), [seat, setSeat] = useState<number>(), [giveTo, setGiveTo] = useState<number>(), [hidden, setHidden] = useState(false);
  const told = (r: CheatResult) => { setLog((l) => [...l, r].slice(-40)); nav.toast(r.msg); nav.refresh(); };
  const host = async (c: 'undo' | 'keep' | 'rollback') => told(await sim.command<CheatResult>({ c })), run = async (cmd: CheatCmd) => told(await sim.command<CheatResult>({ c: 'cheat', cmd }));
  if (sim.latest?.ironman) return <PageHead art="cards" line="This is an ironman book. The Back Room is closed." />;
  const t = target?.ref, isMe = t?.id === me?.id, other = t && !isMe ? t : undefined, name = other?.first ?? 'you', num = (v: string) => (v === '' ? undefined : Number(v));
  const go = (key: string, label: string, cmd: CheatCmd, hint?: string, hard?: boolean): Lever => ({ key, label, hint, hard, do: () => void run(cmd) });
  /** One that needs somebody else to be chosen. */
  const to = (key: string, label: string, cmd: (id: number) => CheatCmd, hint?: string, hard?: boolean): Lever => (other ? go(key, label, cmd(other.id), hint, hard) : { key, label, off: ELSE });
  const need = (l: Lever, ok: boolean, off: string): Lever => (ok ? l : { ...l, off });
  const feel = (key: string, label: string, k: 'affection' | 'fear' | 'trust' | 'respect') => to(key, label, (id) => ({ op: 'feeling', a: id, b: me!.id, key: k, value: 90 }));
  const allSeats = (seats?.insts ?? []).flatMap((i) => i.seats), place = 'Choose a neighbourhood first.', chair = 'Choose a seat first.';
  return (
    <Find.Provider value={q}><div className="br">
      <PageHead art="cards" line="Nothing in the city is out of reach here." tip="Every change is written down and can be undone. The city will still have an opinion of what you make of yourself: a man nobody can stop draws envy, rivals, and in the end federal attention." />
      <div className="br-bar">
        <input className="br-find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a lever" aria-label="Find a lever" />
        <div className="br-who"><PersonPicker value={t} onPick={(p) => setTargetId(p.id)} me={isMe ? undefined : me} /></div>
      </div>
      <div className="br-row">
        <button type="button" className="btn" onClick={() => host('undo')}>Undo the last one</button>
        <Hover className="plain-tip" tip={<div>Keep the city as it is now, try something wild, and come back if you don’t like it.</div>}><button type="button" className="btn" onClick={() => host('keep')}>Keep this moment</button></Hover>
        <button type="button" className="btn" disabled={!kept} onClick={() => host('rollback')}>{kept ? `Go back to ${kept.label}` : 'Go back to it'}</button>
      </div>

      {t && target && <Group id="person" title={isMe ? 'You' : `${t.first} ${t.last}`} open tools={[
        { key: 'skills', words: `skills ${SKILLS.join(' ')}`, node: <div>{SKILLS.map((k) => <SkillSlider key={k + t.id} label={k} value={target.skills?.[k] ?? 8} onCommit={(v) => run({ op: 'skill', id: t.id, skill: k, value: v })} />)}</div> },
        { key: 'traits', words: `traits ${Object.values(TRAITS).map((x) => x.label).join(' ')}`, node: <><Sub>Traits</Sub><div className="br-chips">{target.traits.map((tr) => <button key={tr.key} type="button" className="chip" onClick={() => run({ op: 'trait', id: t.id, trait: tr.key, on: false })} aria-label={`Take away: ${tr.label}`}>{tr.label} ×</button>)}</div><Pick label="Add a trait" on={(v) => v && run({ op: 'trait', id: t.id, trait: v, on: true })}>{Object.values(TRAITS).map((tr) => <option key={tr.key} value={tr.key}>{tr.label}</option>)}</Pick></> },
        { key: 'trades', words: `trades teach ${TRADE_KEYS.map((r) => TRADE[r].name).join(' ')}`, node: <><Sub>Trades</Sub><Pick label="Teach or take away a trade" on={(v) => { const [r, l] = v.split(':'); if (r) void run({ op: 'trade', id: t.id, role: r as never, level: Number(l) }); }}>{TRADE_KEYS.map((r) => <optgroup key={r} label={TRADE[r].name}>{LEVELS.map((lv, i) => <option key={i} value={`${r}:${i}`}>{TRADE[r].name}: {lv.word}</option>)}<option value={`${r}:-1`}>{TRADE[r].name}: forget it</option></optgroup>)}</Pick></> },
        { key: 'wants', words: `ambition fear wants ${AMBITIONS.map((x) => x[1]).join(' ')} ${FEARS.map((x) => x[1]).join(' ')}`, node: <><Sub>What {isMe ? 'you want' : 'they want'}, and what {isMe ? 'you fear' : 'they fear'}</Sub><div className="br-row"><Pick label={target.ambition ?? 'What they want'} on={(v) => v && run({ op: 'ambition', id: t.id, kind: v as AmbitionKind })}>{AMBITIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Pick><Pick label={target.fear ? `Fears: ${target.fear}` : 'What they fear'} on={(v) => v && run({ op: 'fear', id: t.id, fear: v as FearKind })}>{FEARS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Pick></div></> },
      ]} levers={[
        go('m5', '$5,000', { op: 'money', id: t.id, amount: 5000 }), go('m50', '$50,000', { op: 'money', id: t.id, amount: 50000 }), go('immortal', 'Cannot die', { op: 'immortal', id: t.id, on: true }), go('health', 'Full health', { op: 'health', id: t.id, value: 100 }), go('age', 'Ten years younger', { op: 'age', id: t.id, years: Math.max(16, t.age - 10) }),
        go('standing', 'Standing 90', { op: 'standing', id: t.id, value: 90 }), go('boss', 'Make boss', { op: 'rank', id: t.id, rank: 'boss' }), go('child', 'A child', { op: 'child', id: t.id }), go('grudges', 'The city forgets', { op: 'clearGrudges', id: t.id }), go('loyal', 'Unbreakable loyalty', { op: 'loyalAll', id: t.id }), go('silent', 'Will never talk', { op: 'unflippable', id: t.id, on: true }),
      ]} />}
      {me && <Group id="two" title={other ? `You and ${other.first}` : 'You and somebody'} levers={[
        feel('love', 'They love you', 'affection'), feel('dread', 'They fear you', 'fear'), feel('trust', 'They trust you', 'trust'), feel('revere', 'They revere you', 'respect'), to('forget', 'They forget you', (id) => ({ op: 'erase', holder: id, subject: me.id })), to('life', 'They owe you their life', (id) => ({ op: 'implant', holder: id, subject: me.id, kind: 'debt', weight: 60 })),
        to('hate', 'Give them a reason to hate you', (id) => ({ op: 'implant', holder: id, subject: me.id, kind: 'wound', weight: 80 })), to('nemesis', 'Make them your nemesis', (id) => ({ op: 'nemesis', holder: id, target: me.id })), to('swear', 'Swear vengeance on them', (id) => ({ op: 'nemesis', holder: me.id, target: id })), to('unswear', 'End their vendetta', (id) => ({ op: 'endNemesis', holder: id })),
        to('friends', 'Fast friends', (id) => ({ op: 'friends', a: me.id, b: id })), to('marry', 'Marry them', (id) => ({ op: 'marry', a: me.id, b: id })), to('adopt', 'Adopt them', (id) => ({ op: 'adopt', id })), to('small', 'They owe you a favour', (id) => ({ op: 'favour', id, size: 'small' })), to('large', 'They owe you a great one', (id) => ({ op: 'favour', id, size: 'large' })), to('as', 'Play as them', (id) => ({ op: 'playAs', id })), to('kill', 'Kill them', (id) => ({ op: 'kill', id }), undefined, true),
      ]} />}

      {edition.BackRoom && <edition.BackRoom run={(key, arg) => void run({ op: 'ext', key, arg, target: targetId })} target={t} />}

      <Group id="legends" title="Legends" aside="You" levers={([['legend', 'The Living Legend', 'Every skill at 20, Hero of the Street, feared across the city.'], ['untouchable', 'The Untouchable', 'No bullet finds you, no case survives, and nobody around you will talk.'], ['patriarch', 'The Patriarch', 'A long life, strong children, a house that will not cross you.'], ['owns_city', 'Owns the City', 'Every boss fears you, and every seat of power is on your payroll, down to the man who sweeps the courthouse.'], ['feared', 'Feared', 'Everyone of note is afraid of you.'], ['beloved', 'Beloved', 'Everyone of note likes and trusts you.']] as const).map(([k, l, h]) => go(k, l, { op: 'preset', name: k }, h))} />
      <Group id="war" title="War and the state" aside="Your outfit" levers={[
        go('war', 'Start a war', { op: 'war' }, 'With the strongest outfit you are not already fighting.'), go('peace', 'Make peace', { op: 'peace' }, 'Every war settled at a table; the task force disbanded.'), go('crack', 'Bring a crackdown', { op: 'crackdown', level: 'city' }, 'A special prosecutor and a squad of detectives, with your outfit\'s name on the door.'), go('fed', 'Bring the federal government', { op: 'crackdown', level: 'federal' }, 'A strike force with a federal budget and no friends at City Hall.'),
        go('police', 'The Department forgets', { op: 'police' }, 'Every sore feeling for a man lost, the heat cleared, the captains easy again.'), go('party', 'Give an evening', { op: 'party' }, 'Hire a hall and write the invitations; the letters come to your desk.'),
      ]} />
      <Group id="talk" title="Loyalty and informants" levers={[
        go('rats', 'Show me the rats', { op: 'revealRats' }), go('secrets', 'Learn every secret', { op: 'revealSecrets' }), go('shut', 'Nobody of ours ever talks', { op: 'unflippableAll', on: true }), go('human', 'Only human again', { op: 'unflippableAll', on: false }), to('flip', other ? `Turn ${name} into an informant` : 'Turn somebody', (id) => ({ op: 'flip', id, on: true })), to('unflip', other ? `${name} stops talking` : 'Stop somebody talking', (id) => ({ op: 'flip', id, on: false })),
      ]} />
      <Group id="money" title="Money" aside="Your outfit" levers={[go('dirty', '$10,000, dirty', { op: 'cash', dirty: 10000 }), go('clean', '$10,000, clean', { op: 'cash', clean: 10000 }), go('lots', '$100,000, clean', { op: 'cash', clean: 100000 }), go('debts', 'Tear up what we owe', { op: 'cancelDebts' }), go('fronts', 'Every place a front', { op: 'fronts' })]} />
      <Group id="law" title="Heat and trials" levers={[
        go('heat', 'Clear the heat', { op: 'heat', value: 0 }), go('cases', 'Drop every case', { op: 'closeCases' }), go('acquit', 'Acquit at trial', { op: 'acquit' }), go('pardon', other ? `Pardon ${name}` : 'Pardon me', { op: 'release', id: t?.id }), ...(t ? [go('walks', other ? `${name} walks at trial` : 'You walk at trial', { op: 'verdict', id: t.id, guilty: false })] : []), to('guilty', other ? `${name} is convicted` : 'A verdict of guilty', (id) => ({ op: 'verdict', id, guilty: true })),
      ]} />
      <Group id="turf" title="Turf" tools={[{ key: 'hood', words: 'neighbourhood outfit turf hand it over take every place win its heart', node: <div className="br-row"><Pick label="A neighbourhood" value={hood} on={(v) => setHood(num(v))}>{(map?.hoods ?? []).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</Pick><Pick label="Or give it to" value={giveTo} on={(v) => setGiveTo(num(v))}>{(map?.outfits ?? []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Pick></div> }]} levers={[
        need(go('take', 'Take every place in it', { op: 'giveHood', hood: hood! }), hood !== undefined, place), need(go('heart', 'Win its heart', { op: 'sentiment', hood: hood!, respect: 40, fear: 10 }), hood !== undefined, place), need(go('hand', 'Hand it over', { op: 'giveHood', hood: hood!, outfit: giveTo }), hood !== undefined && giveTo !== undefined, 'Choose a neighbourhood, and who gets it.'),
      ]} />
      <Group id="seats" title="Seats of power" tools={[{ key: 'seat', words: 'seat of power put in it own', node: <Pick label="A seat" value={seat} on={(v) => setSeat(num(v))}>{allSeats.map((x) => <option key={x.id} value={x.id}>{x.title}{x.holder ? ` (${x.holder.first} ${x.holder.last})` : ' (empty)'}</option>)}</Pick> }]} levers={[
        ...(t ? [need(go('put', `Put ${isMe ? 'yourself' : name} in it`, { op: 'seat', seat: seat!, id: t.id }), seat !== undefined, chair)] : []), need(go('own', 'Own it', { op: 'ownSeat', seat }), seat !== undefined, chair), go('all', 'Own every seat', { op: 'ownSeat' }), go('rig', 'Fix the next elections', { op: 'rig' }),
      ]} />
      <Group id="world" title="Time" levers={[
        go('fog', sim.latest?.fog ? 'Lift the fog' : 'Restore the fog', { op: 'fog', on: !sim.latest?.fog }, sim.latest?.fog ? 'See everything, whether or not you could know it.' : 'Only what you could know.'), go('y1', 'Let a year pass', { op: 'skipYears', years: 1 }), go('y10', 'Let ten years pass', { op: 'skipYears', years: 10 }),
        { key: 'era', label: 'Jump to an era', hint: 'Your family is run by its own people until then.', subs: ERAS.map((x) => ({ key: x.key, label: x.name, hint: `${x.from}`, do: () => void run({ op: 'era', key: x.key as EraKey }) })) }, { key: 'event', label: 'Make something happen', subs: HAPPENINGS.map(([k, l]) => ({ key: k, label: l, do: () => void run({ op: 'event', kind: k }) })) }, go('think', 'How the city is thinking', { op: 'reasoning' }, 'It’s written in the console.'),
      ]} note={<p className="nothing">The console also says what <Hover tip={<><h5>The Director</h5><div>It chooses which scene you are told next, and when. It goes by how big and how sad the last few were, by whom you know, and by what was left unfinished. It uses only what is in the city already, and it never settles how anything ends.</div><div className="small">Resting: there has been a lot, so the next will be small. Building: things are getting bigger. Breaking: it has been quiet for long enough.</div></>}>the Director</Hover> makes of your story.</p>} />
      {!q && <>
        <Fold id="lever-console" title="The console" aside="Type help" shut><Console onResult={(r) => { setLog((l) => [...l, r].slice(-40)); nav.refresh(); }} log={log} /></Fold>
        <Tick on={hidden} set={(on) => { setHidden(on); void run({ op: 'hideCheats', on }); }} say="Keep all this out of The Chronicle" />
      </>}
      {q && <div className="br-none"><Nothing>That’s everything called “{q}”.</Nothing></div>}
    </div></Find.Provider>
  );
}

function SkillSlider({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <div className="slider-row">
      <span className="cond" style={{ textTransform: 'capitalize' }}>{label}</span>
      <input type="range" min={0} max={20} value={v} onChange={(e) => setV(Number(e.target.value))} onMouseUp={() => onCommit(v)} onKeyUp={() => onCommit(v)} onTouchEnd={() => onCommit(v)} aria-label={label} />
      <span className="cond">{v}</span>
    </div>
  );
}

/** Who it is being worked on, and a way to choose somebody else. */
export function PersonPicker({ value, onPick, me }: { value?: PersonRef; onPick: (p: PersonRef) => void; me?: PersonRef }) {
  const [q, setQ] = useState(''), [res, setRes] = useState<PersonRef[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return; }
    let live = true;
    sim.query<PersonRef[]>({ q: 'search', text: q }).then((r) => { if (live) setRes(r ?? []); });
    return () => { live = false; };
  }, [q]);
  const pick = (p: PersonRef) => { onPick(p); setQ(''); setRes([]); };
  return (
    <div className="br-pick">
      <div className="search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={value ? `Working on ${value.first} ${value.last}` : 'Somebody in the city'} aria-label="Who it is for" />{me && <button type="button" className="btn" onClick={() => pick(me)}>Me</button>}</div>
      {res.length > 0 && <div className="br-found">{res.map((p) => <PersonRow key={p.id} p={p} line={`${p.age}, ${p.post}, the ${p.house} house`} onPick={() => pick(p)} />)}</div>}
    </div>
  );
}

function Console({ onResult, log }: { onResult: (r: { ok: boolean; msg: string }) => void; log: { ok: boolean; msg: string }[] }) {
  const [line, setLine] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [log]);
  const submit = async () => {
    if (!line.trim()) return;
    const r = await sim.command<CheatResult>({ c: 'console', line });
    onResult({ ok: r.ok, msg: `> ${line}\n${r.msg}` });
    setHist((h) => [line, ...h].slice(0, 30)); setHi(-1); setLine('');
  };
  return (
    <div>
      <div className="console" ref={box}>
        {log.length === 0 && <span className="muted">The Back Room is open. Type “help”.</span>}
        {log.map((l, i) => <div key={i} className={l.ok ? 'ok' : 'err'}>{l.msg}</div>)}
      </div>
      <div className="console-input">
        <input value={line} onChange={(e) => setLine(e.target.value)} placeholder='nerve 20 · money 5000 · nemesis "name"' aria-label="Console"
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') submit();
            if (e.key === 'ArrowUp') { const n = Math.min(hist.length - 1, hi + 1); setHi(n); if (hist[n]) setLine(hist[n]); }
            if (e.key === 'ArrowDown') { const n = Math.max(-1, hi - 1); setHi(n); setLine(n >= 0 ? hist[n] : ''); }
          }} />
      </div>
    </div>
  );
}

