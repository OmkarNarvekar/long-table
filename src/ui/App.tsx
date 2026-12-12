import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Summary } from '../sim/viewtypes';
import { sim } from './client';
import { HalftoneDefs, money, NavCtx, type Nav, type Screen, TipProvider } from './components';
import { DossierScreen } from './screens/Dossier';
import { HouseScreen } from './screens/House';
import { BoardScreen } from './screens/Board';
import { ChronicleScreen, Clip } from './screens/Chronicle';
import { CityScreen } from './screens/City';
import { FamilyScreen } from './screens/Family';
import { LedgerScreen } from './screens/Ledger';
import { BackRoomScreen } from './screens/BackRoom';
import { DecisionCard } from './screens/Decision';
import { StartScreen } from './screens/Start';
import { exportWorld, saveWorld } from './save';
import type { World } from '../sim/types';

const NAV: { key: Screen; label: string; kbd: string }[] = [
  { key: 'house', label: 'The House', kbd: 'H' },
  { key: 'dossier', label: 'The Dossier', kbd: 'D' },
  { key: 'board', label: 'The Board', kbd: 'B' },
  { key: 'family', label: 'The Family', kbd: 'F' },
  { key: 'city', label: 'The City', kbd: 'C' },
  { key: 'ledger', label: 'The Ledger', kbd: 'L' },
  { key: 'chronicle', label: 'The Chronicle', kbd: 'N' },
  { key: 'backroom', label: 'The Back Room', kbd: 'R' },
];

export function App() {
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [summary, setSummary] = useState<Summary>();
  const [screen, setScreen] = useState<Screen>('house');
  const [person, setPerson] = useState<number>();
  const [houseId, setHouseId] = useState<number>();
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState<string>();
  const [theme, setTheme] = useState<string>(() => { try { return localStorage.getItem('lt-theme') ?? 'light'; } catch { return 'light'; } });
  const [contrast, setContrast] = useState<string>(() => { try { return localStorage.getItem('lt-contrast') ?? 'normal'; } catch { return 'normal'; } });
  const [scale, setScale] = useState<number>(() => { try { return Number(localStorage.getItem('lt-scale') ?? 1); } catch { return 1; } });
  const lastMonth = useRef(-1);
  const lastYear = useRef(-1);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { sim.start().then(() => setReady(true)); }, []);
  useEffect(() => sim.subscribe((s) => {
    setSummary(s);
    const m = Math.floor(s.day / 30.44);
    if (m !== lastMonth.current) { lastMonth.current = m; setTick((t) => t + 1); }
    const y = Math.floor(s.day / 365.25);
    if (lastYear.current !== -1 && y !== lastYear.current && !s.ironman) autosave();
    lastYear.current = y;
  }), []);
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = theme; r.dataset.contrast = contrast; r.style.setProperty('--scale', String(scale));
    try { localStorage.setItem('lt-theme', theme); localStorage.setItem('lt-contrast', contrast); localStorage.setItem('lt-scale', String(scale)); } catch { /* private mode */ }
  }, [theme, contrast, scale]);

  const go = useCallback((s: Screen, id?: number) => {
    setScreen(s);
    if (s === 'dossier') setPerson(id);
    if (s === 'house') setHouseId(id);
    mainRef.current?.scrollTo({ top: 0 });
  }, []);
  const showToast = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? undefined : t)), 3200); }, []);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const nav: Nav = useMemo(() => ({ screen, person, go, toast: showToast, refresh, tick }), [screen, person, go, showToast, refresh, tick]);

  const save = async (slot = 'manual') => {
    const w = await sim.query<World>({ q: 'save' });
    const s = sim.latest;
    if (!w || !s) return;
    const ok = await saveWorld(s.ironman ? 'ironman' : slot, w, { house: s.houseName, name: s.player ? `${s.player.first} ${s.player.last}` : '', date: s.dateLong, day: s.day });
    showToast(ok ? 'The book is saved.' : 'This browser would not keep the save. Use Export instead.');
  };
  async function autosave() {
    const w = await sim.query<World>({ q: 'save' });
    const s = sim.latest;
    if (w && s) await saveWorld('autosave', w, { house: s.houseName, name: s.player ? `${s.player.first} ${s.player.last}` : '', date: s.dateLong, day: s.day });
  }
  const exportSave = async () => {
    const w = await sim.query<World>({ q: 'save' });
    if (!w) return;
    const r = await exportWorld(w, `${sim.latest?.houseName ?? 'house'}-${sim.latest?.day ?? 0}`);
    showToast(r === 'download' ? 'Save exported.' : r === 'copied' ? 'Save copied to the clipboard.' : r === 'declined' ? 'Export cancelled.' : 'Export was blocked by the browser.');
  };

  // keyboard: space pauses, 1–5 sets speed, letters open screens
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (sim.latest?.pending.length) return;
      if (e.key === ' ') { e.preventDefault(); sim.command({ c: 'pause', paused: !sim.latest?.paused }); return; }
      if (/^[1-5]$/.test(e.key)) { sim.command({ c: 'speed', speed: Number(e.key) }); return; }
      const item = NAV.find((n) => n.kbd.toLowerCase() === e.key.toLowerCase());
      if (item && !e.metaKey && !e.ctrlKey) go(item.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, go]);

  if (!ready) return <div className="loading">Setting the table…</div>;
  if (!started) return <><HalftoneDefs /><TipProvider><StartScreen onStarted={() => { setStarted(true); go('house'); }} /></TipProvider></>;

  const s = summary;
  const decision = s?.pending[0];
  return (
    <NavCtx.Provider value={nav}>
      <TipProvider>
        <HalftoneDefs />
        <div className="app">
          <header className="masthead">
            <div className="title">The Long Table<small>the {s?.houseName} house</small></div>
            <div className="date">{s?.dateLong}</div>
            {s?.player && <div className="stat"><span><b>{s.player.first} {s.player.last}</b>, {s.player.age} · {money(s.player.wealth)}</span></div>}
            {s?.player && <div className="stat" title="Evenings left this month for dealing with people"><span className="evenings">{Array.from({ length: s.player.apMax }, (_, i) => <i key={i} className={i < s.player!.ap ? 'on' : ''} />)}</span></div>}
            <Speed s={s} />
          </header>
          <nav className="rail" aria-label="Screens">
            {NAV.map((n) => <button key={n.key} className={screen === n.key ? 'on' : ''} onClick={() => go(n.key)}>{n.label}<kbd>{n.kbd}</kbd></button>)}
            <div className="spacer" />
            <div className="foot">
              <button onClick={() => save()}>Save</button>
              <button onClick={exportSave}>Export save</button>
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? 'Day paper' : 'Night paper'}</button>
              <button onClick={() => setContrast(contrast === 'high' ? 'normal' : 'high')}>{contrast === 'high' ? 'Normal contrast' : 'High contrast'}</button>
              <button onClick={() => setScale(scale >= 1.2 ? 0.9 : Math.round((scale + 0.1) * 10) / 10)}>Text size {Math.round(scale * 100)}%</button>
              <button onClick={() => { setStarted(false); sim.command({ c: 'pause', paused: true }); }}>Title page</button>
            </div>
          </nav>
          <main className="page" ref={mainRef}>
            {screen === 'house' && <HouseScreen id={houseId} />}
            {screen === 'dossier' && <DossierScreen id={person} />}
            {screen === 'board' && <BoardScreen />}
            {screen === 'city' && <CityScreen />}
            {screen === 'family' && <FamilyScreen />}
            {screen === 'ledger' && <LedgerScreen />}
            {screen === 'chronicle' && <ChronicleScreen />}
            {screen === 'backroom' && <BackRoomScreen />}
          </main>
          <aside className="paper" aria-label="Latest news">
            <h3>THE MORNING PAPER</h3>
            {s?.lastEntries.map((e) => <Clip key={e.id} e={e} />)}
            {s?.gameOver && <div className="notice">Your house has no one left in the life. The book is closed.</div>}
          </aside>
        </div>
        {decision && <DecisionCard d={decision} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </TipProvider>
    </NavCtx.Provider>
  );
}

function Speed({ s }: { s?: Summary }) {
  const paused = !s || s.paused;
  return (
    <div className="speed" role="group" aria-label="Game speed">
      <button className={paused ? 'on' : ''} onClick={() => sim.command({ c: 'pause', paused: !paused })} title="Pause (space)" aria-label="Pause">❚❚</button>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} className={!paused && s?.speed === n ? 'on' : ''} onClick={() => sim.command({ c: 'speed', speed: n })} title={`Speed ${n} (${n})`} aria-label={`Speed ${n}`}>
          <span className="bars">{Array.from({ length: n }, (_, i) => <span key={i} style={{ height: 4 + i * 2 }} />)}</span>
        </button>
      ))}
    </div>
  );
}
