import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CallCount, Summary } from '../sim/viewtypes';
import { sim } from './client';
import { EngravingDefs, HalftoneDefs, money, NavCtx, type Nav, type Screen, type StoryLetter, TipProvider, Hover, PlacesCtx, type PlaceRow } from './components';
import { DossierScreen } from './screens/Dossier';
import { HouseScreen } from './screens/House';
import { BoardScreen } from './screens/Board';
import { ChronicleScreen } from './screens/Chronicle';
import { MorningPaper, PaperButton, PaperSheet, Stopped, useNarrow } from './Paper';
import { CityScreen } from './screens/City';
import { FamilyScreen } from './screens/Family';
import { LedgerScreen } from './screens/Ledger';
import { BackRoomScreen } from './screens/BackRoom';
import { DecisionCard, StoryCard, type Answered } from './screens/Decision';
import { TalkCard } from './screens/Talk';
import { RoomCard } from './screens/Room';
import { HourCard } from './screens/Pen';
import { WorkScreen } from './screens/Work';
import { ScoreOverlay } from './screens/Score';
import { SeatsScreen } from './screens/Seats';
import { LawScreen } from './screens/Law';
import { YardScreen } from './screens/Yard';
import { ThreadsScreen } from './screens/Threads';
import { WarRoomScreen } from './screens/WarRoom';
import { Vignette, type ArtKey } from './art';
import { StartScreen } from './screens/Start';
import { CornerScreen } from './screens/Corner';
import { EpilogueBook, type EpilogueAct } from './screens/Epilogue';
import { play, setSoundEnabled, soundEnabled } from './sound';
import { exportWorld, saveWorld } from './save';
import type { World } from '../sim/types';
import { edition, type MenuGroup } from '../edition/ui';

const NAV_GROUPS: { title: string; keys: Screen[] }[] = [
  { title: 'Your house', keys: ['house', 'dossier', 'threads', 'board'] },
  { title: 'The business', keys: ['city', 'rackets', 'family', 'work', 'war', 'ledger'] },
  { title: 'Law and order', keys: ['seats', 'law', 'yard'] },
  { title: 'The record', keys: ['chronicle'] },
  { title: 'Cheats', keys: ['backroom'] },
];
const NAV_ALL: Partial<Record<Screen, { label: string; kbd: string }>> = {
  house: { label: 'The House', kbd: 'H' },
  dossier: { label: 'The Dossier', kbd: 'D' },
  board: { label: 'The Board', kbd: 'B' },
  family: { label: 'The Family', kbd: 'F' },
  city: { label: 'The City', kbd: 'C' },
  rackets: { label: 'The Corner', kbd: 'K' },
  work: { label: 'The Work', kbd: 'J' },
  seats: { label: 'Seats of Power', kbd: 'S' },
  war: { label: 'The War Room', kbd: 'X' },
  law: { label: 'The Department', kbd: 'W' },
  threads: { label: 'The Threads', kbd: 'T' },
  yard: { label: 'The Yard', kbd: 'Y' },
  ledger: { label: 'The Ledger', kbd: 'L' },
  chronicle: { label: 'The Chronicle', kbd: 'N' },
  backroom: { label: 'The Back Room', kbd: 'R' },
};
const MENU: MenuGroup[] = NAV_GROUPS.map((g) => ({ title: g.title, items: g.keys.map((key) => ({ key, ...NAV_ALL[key]! })) }));
const menuOf = (s?: Summary): MenuGroup[] => (s && edition.menu ? edition.menu(s) : MENU);
const open = (s?: Summary) => !!s && !!edition.holding?.(s);

/** The engraving at the head of a page. The dossier has a portrait there already, the chronicle a title page and the department its figures. */
const PAGE_ART: Partial<Record<Screen, ArtKey>> = {
  house: 'street', board: 'alley', family: 'table', city: 'piers', rackets: 'bar', work: 'truck', seats: 'court', war: 'car',
  threads: 'envelope', yard: 'bars', ledger: 'vault', backroom: 'cards',
};

const Start = edition.Start ?? StartScreen;

export function App() {
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [summary, setSummary] = useState<Summary>();
  const [screen, setScreen] = useState<Screen>('house');
  const [person, setPerson] = useState<number>();
  const [houseId, setHouseId] = useState<number>();
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState<string>();
  const [story, setStory] = useState<StoryLetter>();
  const storyOpen = useRef(false);
  storyOpen.current = !!story;
  // a big score: the file the player opened, or the night that has come round for him
  const [scoreId, setScoreId] = useState<number>();
  const closeScore = useCallback(() => setScoreId(undefined), []);
  const [epiOpen, setEpiOpen] = useState(false);
  const epiRef = useRef(false);
  epiRef.current = epiOpen;
  const [theme, setTheme] = useState<string>(() => { try { return localStorage.getItem('lt-theme') ?? 'light'; } catch { return 'light'; } });
  const [contrast, setContrast] = useState<string>(() => { try { return localStorage.getItem('lt-contrast') ?? 'normal'; } catch { return 'normal'; } });
  const [scale, setScale] = useState<number>(() => { try { return Number(localStorage.getItem('lt-scale') ?? 1); } catch { return 1; } });
  const [sound, setSound] = useState<boolean>(soundEnabled);
  // the paper has a column of its own, or on a small screen a button. `paperSeen` is the newest thing in it when it was last open
  const narrow = useNarrow();
  const [paperOpen, setPaperOpen] = useState(false);
  const [paperSeen, setPaperSeen] = useState(-1);
  const shutPaper = useCallback(() => setPaperOpen(false), []);
  useEffect(() => { if (!narrow) setPaperOpen(false); }, [narrow]);
  const lastSound = useRef(-1);
  const lastMonth = useRef(-1);
  const lastYear = useRef(-1);
  const lastDay = useRef(-1);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { sim.start().then(() => setReady(true)); }, []);
  useEffect(() => sim.subscribe((s) => {
    setSummary(s);
    const m = Math.floor(s.day / 30.44);
    // refetch on the month, and on every new day too, so hours-gated buttons wake when the hours come back
    const d = Math.floor(s.day);
    if (m !== lastMonth.current || d !== lastDay.current) { lastMonth.current = m; lastDay.current = d; setTick((t) => t + 1); }
    const y = Math.floor(s.day / 365.25);
    if (lastYear.current !== -1 && y !== lastYear.current && !s.ironman) autosave();
    lastYear.current = y;
    // what the house hears: a shot a long way off, and the bell for its own dead (only if sound is on, and never at the first look)
    const noise = s.paper?.sound;
    if (noise && lastSound.current !== -1 && noise.id > lastSound.current) play(noise.play);
    lastSound.current = noise?.id ?? Math.max(lastSound.current, 0);
  }), []);
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = theme; r.dataset.contrast = contrast; r.style.setProperty('--scale', String(scale));
    try { localStorage.setItem('lt-theme', theme); localStorage.setItem('lt-contrast', contrast); localStorage.setItem('lt-scale', String(scale)); } catch { /* private mode */ }
  }, [theme, contrast, scale]);

  // a letter that is waiting for an answer is set aside while the map or somebody's page shows, so a name in it can be looked up; a bar brings it back
  const [aside, setAside] = useState(false);
  const pendingNow = !!summary?.pending.length, waitingRef = useRef(false);
  waitingRef.current = pendingNow;
  // where on the page a link leads, for the page to open there. Whoever goes there uses it up. A page reached by a link starts afresh,
  // and so does the next one after it, or the menu would lead back to where the link had been
  const [spot, setSpot] = useState<string[]>();
  const [visit, setVisit] = useState(0), linked = useRef(false);
  const go = useCallback((s: Screen, id?: number, at?: string[]) => {
    setScreen(s);
    if (at || linked.current) setVisit((n) => n + 1);
    linked.current = !!at;
    setSpot(at && [...at]);
    if (s === 'dossier') { setPerson(id); if (waitingRef.current) setAside(true); }
    if (s === 'house') setHouseId(id);
    setPaperOpen(false);
    mainRef.current?.scrollTo({ top: 0 });
  }, []);
  // a reply is said once, here, and the paper won't say it again: a long one stays up long enough to be read
  const toastOff = useRef(0);
  const showToast = useCallback((m: string) => {
    setToast(m); window.clearTimeout(toastOff.current);
    toastOff.current = window.setTimeout(() => setToast(undefined), Math.min(12000, Math.max(3200, 1200 + m.split(/\s+/).length * 300)));
  }, []);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const letter = useCallback((l: StoryLetter) => setStory(l), []);
  const closeStory = useCallback(() => { setStory(undefined); setTick((t) => t + 1); }, []);
  const openEpilogue = useCallback(() => setEpiOpen(true), []);
  const [mapTo, setMapTo] = useState<Nav['mapTo']>();
  const toMap = useCallback((hood: number, venue?: number) => { setMapTo((m) => ({ hood, venue, n: (m?.n ?? 0) + 1 })); go('city'); if (pendingNow) setAside(true); }, [go, pendingNow]);
  useEffect(() => { setAside(false); }, [summary?.pending[0]?.id]);
  const [places, setPlaces] = useState<PlaceRow[]>([]);
  useEffect(() => { if (started) sim.query<PlaceRow[]>({ q: 'placenames' }).then((r) => { if (r) setPlaces(r); }); }, [started, tick]);
  const placesCtx = useMemo(() => ({ rows: places }), [places]);
  const nav: Nav = useMemo(() => ({ screen, person, go, spot, toast: showToast, refresh, tick, letter, epilogue: openEpilogue, score: setScoreId, map: toMap, mapTo }), [screen, person, go, spot, showToast, refresh, tick, letter, openEpilogue, toMap, mapTo]);

  // the book is full, or the house is finished: put the last chapter in front of the player, once
  const ending = summary?.ending;
  const first = summary?.pending[0];
  const due = first && (first.kind === 'score_tonight' || first.kind === 'score_night') ? Number(first.ctx.job) : undefined;
  useEffect(() => { if (due !== undefined) setScoreId(due); }, [due]);
  const score = due ?? scoreId;
  const scoreOpen = useRef(false);
  scoreOpen.current = score !== undefined;
  // what came of the letter just answered stays on the desk until it has been read; if the answer sat the player down with
  // somebody, or walked him into a room, he is there already and it is in the paper
  const [answered, setAnswered] = useState<Answered>();
  const answeredOpen = useRef(false);
  answeredOpen.current = !!answered;
  const held = open(summary);
  const elsewhere = !!summary?.talk || !!summary?.room || !!summary?.hour || held;
  useEffect(() => { if (answered && elsewhere) { setAnswered(undefined); sim.command({ c: 'read' }); } }, [answered, elsewhere]);
  const nothingPending = !!summary && summary.pending.length === 0 && !summary.talk && !summary.room && !summary.hour && !held && !story && !answered && score === undefined;
  useEffect(() => { if (started && ending && !ending.shown && nothingPending) setEpiOpen(true); }, [started, ending, nothingPending]);
  // a letter arrives: paper on the desk
  const letterId = story ? -1 : summary?.talk ? -2 : summary?.room ? -3 : summary?.hour ? -4 : held ? -5 : summary?.pending[0]?.id;
  useEffect(() => { if (started && letterId !== undefined) play('letter'); }, [started, letterId]);
  const endEpilogue = (a: EpilogueAct) => {
    setEpiOpen(false);
    if (sim.latest?.ending && !sim.latest.ending.shown) sim.command({ c: 'epilogue_seen' });
    if (a === 'run') sim.command({ c: 'speed', speed: 1 });
    if (a === 'chronicle') go('chronicle');
    if (a === 'title') { setStarted(false); sim.command({ c: 'pause', paused: true }); }
  };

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
    // whether he is getting about by the keyboard. The browser can't be asked: once a key is down it says yes to whoever clicked, too
    let tabbing = false;
    const onPointer = () => { tabbing = false; };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') tabbing = true;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (sim.latest?.pending.length || sim.latest?.talk || sim.latest?.room || sim.latest?.hour || open(sim.latest) || scoreOpen.current || storyOpen.current || answeredOpen.current || epiRef.current) return;
      // somebody going through the paper with the Tab key is pressing what he has come to, and not stopping the clock
      if (e.key === ' ' && tabbing && (e.target as HTMLElement)?.closest?.('.morning')) return;
      if (e.key === ' ') { e.preventDefault(); sim.command({ c: 'pause', paused: !sim.latest?.paused }); return; }
      if (/^[1-5]$/.test(e.key)) { sim.command({ c: 'speed', speed: Number(e.key) }); return; }
      const item = menuOf(sim.latest).flatMap((g) => g.items).find((n) => n.kbd.toLowerCase() === e.key.toLowerCase());
      if (e.metaKey || e.ctrlKey) return;
      if (item) go(item.key);
      else if (e.key.toLowerCase() === 'p') { tabbing = true; if (narrow) setPaperOpen((o) => !o); else document.querySelector<HTMLElement>('aside.paper button')?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer, true);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onPointer, true); };
  }, [started, go, narrow]);

  if (!ready) return <div className="loading">Setting the table…</div>;
  if (!started) return <><HalftoneDefs /><EngravingDefs /><TipProvider><Start onStarted={() => { setStarted(true); setPaperSeen(-1); go(edition.home ?? 'house'); }} /></TipProvider></>;

  const s = summary;
  const Own = edition.screens?.[screen];
  const decision = s?.pending[0];
  // whatever has come in over the page has come in over the paper too
  const covered = !!story || !!s?.talk || !!s?.room || !!s?.hour || held || score !== undefined || !!answered || (!!decision && !aside);
  const paper = <MorningPaper s={s} onRead={setPaperSeen} end={s?.gameOver && <div className="notice">Your house has no one left in the life. The phone has stopped ringing, and the book is closed. <button className="plink" onClick={openEpilogue}>Read the last chapter</button></div>} />;
  return (
    <NavCtx.Provider value={nav}>
      <PlacesCtx.Provider value={placesCtx}>
      <TipProvider>
        <HalftoneDefs /><EngravingDefs />
        <div className="app" inert={(epiOpen && !decision && !answered && !story && !s?.talk && !s?.room && !s?.hour && !held) || (narrow && paperOpen) ? true : undefined}>
          <header className="masthead">
            <div className="title">{edition.title}<small>the {s?.houseName} house</small></div>
            <div className="date" title={s?.era?.line}>{s?.dateLong}{s?.era && <small>{s.era.name}</small>}</div>
            {s?.player && <div className="stat"><span><b>{s.player.first} {s.player.last}</b>, {s.player.age} · {money(s.player.wealth)}</span></div>}
            {s?.player && <Hover as="div" className="stat" tip="Hours left today for dealing with people and planning work. Six every morning, and a seventh if you keep a man to drive you."><span className="evenings">{Array.from({ length: s.player.apMax }, (_, i) => <i key={i} className={i < s.player!.ap ? 'on' : ''} />)}</span><span>{s.player.ap}h today</span></Hover>}
            <Speed s={s} />
            {narrow && <PaperButton page={s?.paper} seen={paperSeen} open={() => setPaperOpen(true)} />}
          </header>
          <nav className="rail" aria-label="Screens">
            {menuOf(s).map((g) => <div className="grp" key={g.title} role="group" aria-label={g.title}>
              <h4>{g.title}</h4>
              {g.items.map(({ key, label, kbd }) => <button key={key} className={screen === key ? 'on' : ''} onClick={() => go(key)}><span>{label}{s?.calls?.[key] && <Waiting c={s.calls[key]!} />}</span><kbd>{kbd}</kbd></button>)}
            </div>)}
            <div className="spacer" />
            <div className="foot">
              <button onClick={() => save()}>Save</button>
              <button onClick={exportSave}>Export save</button>
              <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? 'Day paper' : 'Night paper'}</button>
              <button onClick={() => setContrast(contrast === 'high' ? 'normal' : 'high')}>{contrast === 'high' ? 'Normal contrast' : 'High contrast'}</button>
              <button onClick={() => { setSoundEnabled(!sound); setSound(!sound); }} aria-pressed={sound} title="A paper sliding, a pen scratching, a bell somewhere down the avenue. Off unless you turn it on.">{sound ? 'Sound on' : 'Sound off'}</button>
              <button onClick={() => setScale(scale >= 1.2 ? 0.9 : Math.round((scale + 0.1) * 10) / 10)}>Text size {Math.round(scale * 100)}%</button>
              <button onClick={() => { setStarted(false); sim.command({ c: 'pause', paused: true }); }}>Title page</button>
            </div>
          </nav>
          <main className="page" ref={mainRef}>
            {s?.away && <div className="away-banner" role="status"><b>OVERSEAS.</b> You have been in uniform since {s.away.since}{s.away.where ? `, ${s.away.where}` : ''}. Your people answer your letters and keep your chair warm; there are no hours in the day for anything here until you come home, around {s.away.until}.</div>}
            {!Own && PAGE_ART[screen] && !s?.away && <Vignette key={`art-${screen}`} k={PAGE_ART[screen]} className="page-art" />}
            <Fragment key={visit}>{Own ? <Own /> : <>
            {screen === 'house' && <HouseScreen id={houseId} />}
            {screen === 'dossier' && <DossierScreen id={person} />}
            {screen === 'board' && <BoardScreen />}
            {screen === 'city' && <CityScreen />}
            {screen === 'rackets' && <CornerScreen />}
            {screen === 'family' && <FamilyScreen />}
            {screen === 'work' && <WorkScreen />}
            {screen === 'seats' && <SeatsScreen />}
            {screen === 'war' && <WarRoomScreen />}
            {screen === 'law' && <LawScreen />}
            {screen === 'threads' && <ThreadsScreen />}
            {screen === 'yard' && <YardScreen />}
            {screen === 'ledger' && <LedgerScreen />}
            {screen === 'chronicle' && <ChronicleScreen />}
            {screen === 'backroom' && <BackRoomScreen />}
            </>}</Fragment>
          </main>
          {!narrow && <aside className="paper" aria-label="The Morning Paper" inert={covered || undefined}>{paper}</aside>}
        </div>
        {narrow && !paperOpen && !covered && s?.paper?.stop && <Stopped bar stop={s.paper.stop} />}
        {/* sheets opened from a page land here: over the page, under any letter that arrives */}
        <div id="sheets" />
        {narrow && paperOpen && <PaperSheet shut={shutPaper} covered={covered}>{paper}</PaperSheet>}
        {story ? <StoryCard l={story} onClose={closeStory} /> : s?.talk ? <TalkCard /> : s?.room ? <RoomCard /> : s?.hour ? <HourCard /> : held && edition.Overlay ? <edition.Overlay /> : score !== undefined ? <ScoreOverlay key={score} id={score} note={due === score && first?.kind === 'score_tonight' ? first.text : undefined} onClose={closeScore} /> : (decision || answered) && (aside && !answered ? <div className="letter-aside" role="region" aria-label="A letter is waiting"><span>A letter is waiting for your answer: <i>{decision!.title}</i></span><button type="button" className="btn primary" onClick={() => setAside(false)}>Back to the letter</button></div> : <DecisionCard d={(decision ?? answered?.d)!} done={answered} setDone={setAnswered} />)}
        {epiOpen && !decision && !answered && !story && !s?.talk && !s?.room && !s?.hour && !held && <EpilogueBook onAct={endEpilogue} />}
        {toast && <div className="toast" role="status" title="Press to put it away" onClick={() => setToast(undefined)}>{toast}</div>}
      </TipProvider>
      </PlacesCtx.Provider>
    </NavCtx.Provider>
  );
}

/** The number beside a page's name: how many people on it are waiting on the player, and who. */
function Waiting({ c }: { c: CallCount }) {
  return (
    <Hover className={`waiting${c.soon ? ' soon' : ''}`} tip={<><h5>Waiting on you</h5>{c.lines.map((x, i) => <div key={i}><b>{x.who}</b>{x.tie ? ` (${x.tie})` : ''}: {x.text}</div>)}{c.n > c.lines.length && <div>and {c.n - c.lines.length} more</div>}</>}>
      {c.n}<span className="sr"> waiting on you</span>
    </Hover>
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
