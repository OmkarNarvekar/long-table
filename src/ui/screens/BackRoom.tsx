import { useEffect, useRef, useState } from 'react';
import type { CheatCmd, CheatResult } from '../../sim/cheats';
import type { Dossier, PersonRef } from '../../sim/viewtypes';
import { TRAITS } from '../../sim/data/traits';
import { PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

const SKILLS = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'] as const;

export function BackRoomScreen() {
  const nav = useNav();
  const me = sim.latest?.player;
  const [targetId, setTargetId] = useState<number | undefined>(me?.id);
  const target = useQuery<Dossier>(targetId !== undefined ? { q: 'dossier', id: targetId } : null, [targetId]);
  const [log, setLog] = useState<{ ok: boolean; msg: string }[]>([]);
  const run = async (cmd: CheatCmd) => {
    const r = await sim.command<CheatResult>({ c: 'cheat', cmd });
    setLog((l) => [...l, r].slice(-40));
    nav.toast(r.msg);
    nav.refresh();
  };
  if (sim.latest?.ironman) return <div><h1>The Back Room</h1><p className="ink2">This is an ironman book. The Back Room is closed.</p></div>;
  const t = target?.ref;
  const isMe = t?.id === me?.id;
  return (
    <div>
      <h1>The Back Room</h1>
      <p className="ink2">Nothing in the city is out of reach here. Every change is written down and can be undone. The world will still react to what you make of yourself: a man nobody can stop draws envy, rivals, and eventually federal attention.</p>
      <div className="filters">
        <button className="btn" onClick={async () => { const r = await sim.command<CheatResult>({ c: 'undo' }); nav.toast(r.msg); nav.refresh(); }}>Undo last change</button>
        <button className={`btn ${sim.latest?.fog ? '' : 'primary'}`} onClick={() => run({ op: 'fog', on: !sim.latest?.fog })}>{sim.latest?.fog ? 'Lift the fog' : 'Restore the fog'}</button>
        <button className="btn" onClick={() => run({ op: 'revealSecrets' })}>Learn every secret</button>
        <button className="btn" onClick={() => run({ op: 'skipYears', years: 1 })}>Let a year pass</button>
        <button className="btn" onClick={() => run({ op: 'skipYears', years: 10 })}>Let ten years pass</button>
      </div>

      <div className="tab-label"><span>LEGEND PRESETS</span><span>applied to you</span></div>
      <div className="presets">
        {([['legend', 'The Living Legend', 'Every skill at 20, Hero of the Street, feared across the city.'], ['untouchable', 'The Untouchable', 'No bullet finds you.'], ['patriarch', 'The Patriarch', 'A long life, strong children, a house that will not cross you.'], ['owns_city', 'Owns the City', 'Every boss fears and respects you.'], ['feared', 'Feared', 'Everyone of note is afraid of you.'], ['beloved', 'Beloved', 'Everyone of note likes and trusts you.']] as const).map(([k, l, h]) => (
          <button key={k} className="act" onClick={() => run({ op: 'preset', name: k })}><span className="l">{l}</span><span className="h">{h}</span></button>
        ))}
      </div>

      <div className="tab-label"><span>WAR AND THE STATE</span><span>for your outfit</span></div>
      <div className="presets">
        <button className="act" onClick={() => run({ op: 'war' })}><span className="l">Start a war</span><span className="h">With the strongest outfit you are not already fighting.</span></button>
        <button className="act" onClick={() => run({ op: 'crackdown', level: 'city' })}><span className="l">Bring a crackdown</span><span className="h">A special prosecutor and a squad of detectives, with your outfit's name on the door.</span></button>
        <button className="act" onClick={() => run({ op: 'crackdown', level: 'federal' })}><span className="l">Bring the federal government</span><span className="h">A strike force with a federal budget and no friends at City Hall.</span></button>
        <button className="act" onClick={() => run({ op: 'peace' })}><span className="l">Make peace</span><span className="h">Every war settled at a table; the task force disbanded.</span></button>
      </div>

      <div className="backroom" style={{ marginTop: 22 }}>
        <div className="panel">
          <h3>Character</h3>
          <PersonPicker value={t} onPick={(p) => setTargetId(p.id)} me={me} />
          {t && target && <>
            <p className="small" style={{ margin: '8px 0' }}>Working on <PersonLink p={t} />{isMe ? ' (you)' : ''}.</p>
            {SKILLS.map((k) => <SkillSlider key={k + t.id} label={k} value={target.skills?.[k] ?? 8} onCommit={(v) => run({ op: 'skill', id: t.id, skill: k, value: v })} />)}
            <div className="tab-label"><span>TRAITS</span></div>
            <div>{target.traits.map((tr) => <button key={tr.key} className="chip" onClick={() => run({ op: 'trait', id: t.id, trait: tr.key, on: false })} title="Remove">{tr.label} ×</button>)}</div>
            <select className="btn" style={{ marginTop: 6, width: '100%' }} value="" onChange={(e) => e.target.value && run({ op: 'trait', id: t.id, trait: e.target.value, on: true })}>
              <option value="">Add a trait…</option>
              {Object.values(TRAITS).map((tr) => <option key={tr.key} value={tr.key}>{tr.label}</option>)}
            </select>
            <div className="filters">
              <button className="btn" onClick={() => run({ op: 'money', id: t.id, amount: 5000 })}>+ $5,000</button>
              <button className="btn" onClick={() => run({ op: 'money', id: t.id, amount: 50000 })}>+ $50,000</button>
              <button className="btn" onClick={() => run({ op: 'immortal', id: t.id, on: true })}>Cannot die</button>
              <button className="btn" onClick={() => run({ op: 'health', id: t.id, value: 100 })}>Full health</button>
              <button className="btn" onClick={() => run({ op: 'age', id: t.id, years: Math.max(16, t.age - 10) })}>Ten years younger</button>
              <button className="btn" onClick={() => run({ op: 'standing', id: t.id, value: 90 })}>Standing 90</button>
              <button className="btn" onClick={() => run({ op: 'rank', id: t.id, rank: 'boss' })}>Make boss</button>
              <button className="btn" onClick={() => run({ op: 'child', id: t.id })}>A child</button>
              <button className="btn" onClick={() => run({ op: 'clearGrudges', id: t.id })}>The city forgets</button>
              <button className="btn" onClick={() => run({ op: 'loyalAll', id: t.id })}>Unbreakable loyalty</button>
            </div>
          </>}
        </div>

        <div className="panel">
          <h3>Between two people</h3>
          {t && me && !isMe ? <>
            <p className="small">You and <PersonLink p={t} />.</p>
            <div className="filters">
              <button className="btn" onClick={() => run({ op: 'feeling', a: t.id, b: me.id, key: 'affection', value: 90 })}>They love you</button>
              <button className="btn" onClick={() => run({ op: 'feeling', a: t.id, b: me.id, key: 'fear', value: 90 })}>They fear you</button>
              <button className="btn" onClick={() => run({ op: 'feeling', a: t.id, b: me.id, key: 'trust', value: 90 })}>They trust you</button>
              <button className="btn" onClick={() => run({ op: 'feeling', a: t.id, b: me.id, key: 'respect', value: 90 })}>They revere you</button>
              <button className="btn" onClick={() => run({ op: 'erase', holder: t.id, subject: me.id })}>They forget you</button>
              <button className="btn" onClick={() => run({ op: 'implant', holder: t.id, subject: me.id, kind: 'debt', weight: 60 })}>They owe you their life</button>
              <button className="btn" onClick={() => run({ op: 'implant', holder: t.id, subject: me.id, kind: 'wound', weight: 80 })}>Give them a reason to hate you</button>
              <button className="btn" onClick={() => run({ op: 'nemesis', holder: t.id, target: me.id })}>Make them your nemesis</button>
              <button className="btn" onClick={() => run({ op: 'nemesis', holder: me.id, target: t.id })}>Swear vengeance on them</button>
              <button className="btn" onClick={() => run({ op: 'endNemesis', holder: t.id })}>End their vendetta</button>
              <button className="btn" onClick={() => run({ op: 'friends', a: me.id, b: t.id })}>Fast friends</button>
              <button className="btn" onClick={() => run({ op: 'marry', a: me.id, b: t.id })}>Marry them</button>
              <button className="btn" onClick={() => run({ op: 'playAs', id: t.id })}>Play as them</button>
              <button className="btn blood" onClick={() => run({ op: 'kill', id: t.id })}>Kill them</button>
            </div>
          </> : <p className="muted small">Choose someone other than yourself on the left.</p>}
          <div className="tab-label"><span>THE CONSOLE</span><span>type help</span></div>
          <Console onResult={(r) => { setLog((l) => [...l, r].slice(-40)); nav.refresh(); }} log={log} />
        </div>
      </div>
      <div className="filters" style={{ marginTop: 14 }}>
        <label className="small"><input type="checkbox" defaultChecked={false} onChange={(e) => run({ op: 'hideCheats', on: e.target.checked })} /> Hide Back Room changes from the Chronicle</label>
      </div>
    </div>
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

export function PersonPicker({ value, onPick, me }: { value?: PersonRef; onPick: (p: PersonRef) => void; me?: PersonRef }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<PersonRef[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return; }
    let live = true;
    sim.query<PersonRef[]>({ q: 'search', text: q }).then((r) => { if (live) setRes(r ?? []); });
    return () => { live = false; };
  }, [q]);
  return (
    <div>
      <div className="search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={value ? `${value.first} ${value.last}` : 'Search the city by name'} aria-label="Search people" />
        {me && <button className="btn" onClick={() => { onPick(me); setQ(''); }}>Me</button>}
      </div>
      {res.length > 0 && <div className="results">{res.map((p) => <button key={p.id} onClick={() => { onPick(p); setQ(''); setRes([]); }}>{p.first} {p.last}{p.nick ? ` “${p.nick}”` : ''} <span className="muted small">· {p.age}, {p.role}, the {p.house} house</span></button>)}</div>}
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
