import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Summary } from '../sim/viewtypes';
import { sim } from './client';
import { EngravingDefs, HalftoneDefs, money, NavCtx, type Nav, type PageName, type Screen, type StoryLetter, TipProvider, Hover, PlacesCtx, typo, type PlaceRow } from './components';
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
import { attend, install } from './audio';
import { exportWorld, saveWorld } from './save';
import type { World } from '../sim/types';
import { edition, type MenuGroup } from '../edition/ui';
import { Badge, hoursWord, setTabsNow, tabsNow } from './kit';
import { Settings, type Look } from './Settings';
import { MOVES_TIP, Standing } from './Standing';
import './frame.css';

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
const labelOf = (s: Summary | undefined, key: Screen) => menuOf(s).flatMap((g) => g.items).find((i) => i.key === key)?.label ?? NAV_ALL[key]?.label ?? edition.names?.find((n) => n.key === key)?.name ?? '';
/** A page as it was left: what was on it, which tabs were open everywhere, and how far down he had read. */
interface Left { screen: Screen; person?: number; houseId?: number; tabs: Record<string, string>; y: number; back?: string }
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
  const lastMonth = useRef(-1);
  const lastYear = useRef(-1);
  const lastDay = useRef(-1);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { sim.start().then(() => setReady(true)); install(); }, []);
  // A phone drops a page that nobody is looking at, and one evening can be a long time in the playing. So the book is put away when he looks
  // somewhere else, and whenever a screen asks for it ('lt-keep').
  useEffect(() => {
    if (!started) return;
    const keep = () => { if (!sim.latest?.gameOver) void autosave(); }, away = () => { if (document.visibilityState === 'hidden') keep(); };
    document.addEventListener('visibilitychange', away); window.addEventListener('lt-keep', keep);
    return () => { document.removeEventListener('visibilitychange', away); window.removeEventListener('lt-keep', keep); };
  }, [started]);
  useEffect(() => sim.subscribe((s) => {
    setSummary(s);
    const m = Math.floor(s.day / 30.44);
    // refetch on the month, and on every new day too, so hours-gated buttons wake when the hours come back
    const d = Math.floor(s.day);
    if (m !== lastMonth.current || d !== lastDay.current) { lastMonth.current = m; lastDay.current = d; setTick((t) => t + 1); }
    const y = Math.floor(s.day / 365.25);
    if (lastYear.current !== -1 && y !== lastYear.current && !s.ironman) autosave();
    lastYear.current = y;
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
  // every page he has been on, so the browser's own Back leads to the last one as he left it. The first of them is the title page
  const trail = useRef<Left[]>([]), at_ = useRef(0), here = useRef<Left>({ screen, tabs: {}, y: 0 });
  const [came, setCame] = useState<string>();
  here.current = { screen, person, houseId, tabs: tabsNow(), y: 0, back: came };
  const leaving = () => { trail.current[at_.current] = { ...here.current, tabs: tabsNow(), y: Math.max(mainRef.current?.scrollTop ?? 0, window.scrollY) }; };
  const show = (s: Screen, id?: number) => {
    setScreen(s);
    if (s === 'dossier') { setPerson(id); if (waitingRef.current) setAside(true); }
    if (s === 'house') setHouseId(id);
    setPaperOpen(false);
  };
  const turn = useCallback((to: Screen, id: number | undefined, at: string[] | undefined, link: boolean) => {
    const m = edition.moved?.(to, at), s = m?.key ?? to, spots = m?.at ?? at, was = here.current;
    const same = s === was.screen && (s !== 'dossier' || id === was.person) && (s !== 'house' || id === was.houseId);
    if (!same) {
      leaving();
      setCame(link ? (was.screen === 'dossier' && document.querySelector('main.page h1')?.textContent) || labelOf(sim.latest, was.screen) || undefined : undefined);
      trail.current.length = ++at_.current;
      try { history.pushState({ lt: at_.current }, ''); } catch { /* a page inside another page may not be let */ }
    }
    if (spots || linked.current) setVisit((n) => n + 1);
    linked.current = !!spots;
    setSpot(spots && [...spots]);
    show(s, id);
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' }); if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const go = useCallback((s: Screen, id?: number, at?: string[]) => turn(s, id, at, true), [turn]);
  const goBack = useCallback(() => history.back(), []);
  const beginTrail = () => { trail.current = []; at_.current = 1; setTabsNow({}); setCame(undefined); try { history.replaceState({ lt: 0 }, ''); history.pushState({ lt: 1 }, ''); } catch { /* as above */ } };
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
  const names = summary && menuOf(summary).flatMap((g) => g.items).map((i) => `${i.label}|${i.key}`).join('\n');
  const pages = useMemo<PageName[]>(() => [...(names ?? '').split('\n').filter(Boolean).map((x) => { const [name, key] = x.split('|'); return { name, key: key as Screen }; }), ...(edition.names ?? [])], [names]);
  const [mapTo, setMapTo] = useState<Nav['mapTo']>();
  const toMap = useCallback((hood: number, venue?: number, mark?: string) => { setMapTo((m) => ({ hood, venue, mark, n: (m?.n ?? 0) + 1 })); go('city'); if (pendingNow) setAside(true); }, [go, pendingNow]);
  useEffect(() => { setAside(false); }, [summary?.pending[0]?.id]);
  const [places, setPlaces] = useState<PlaceRow[]>([]);
  useEffect(() => { if (started) sim.query<PlaceRow[]>({ q: 'placenames' }).then((r) => { if (r) setPlaces(r); }); }, [started, tick]);
  const placesCtx = useMemo(() => ({ rows: places }), [places]);
  const nav: Nav = useMemo(() => ({ screen, person, go, spot, toast: showToast, refresh, tick, letter, epilogue: openEpilogue, score: setScoreId, map: toMap, mapTo, title: labelOf(summary, screen), back: came ? { label: came, go: goBack } : undefined, pages }), [screen, person, go, spot, showToast, refresh, tick, letter, openEpilogue, toMap, mapTo, names, came, goBack, pages]);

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
  // the sound is told what is on the screen, and works the rest out: the year, the place, the weather, the mood (src/ui/audio/)
  const card = epiOpen ? 'end' as const : summary?.talk ? 'talk' as const : summary?.room ? 'room' as const : summary?.hour ? 'hour' as const : score !== undefined ? 'score' as const : undefined;
  useEffect(() => { attend({ started, s: summary, screen, card }); }, [started, summary, screen, card]);
  const endEpilogue = (a: EpilogueAct) => {
    setEpiOpen(false);
    if (sim.latest?.ending && !sim.latest.ending.shown) sim.command({ c: 'epilogue_seen' });
    if (a === 'run') sim.command({ c: 'speed', speed: 1 });
    if (a === 'chronicle') go('chronicle');
    if (a === 'title') toTitle();
  };

  const save = async (slot = 'manual') => {
    const w = await sim.query<World>({ q: 'save' });
    const s = sim.latest;
    if (!w || !s) return;
    const ok = await saveWorld(s.ironman ? 'ironman' : slot, w, { house: s.houseName, name: s.player ? `${s.player.first} ${s.player.last}` : '', date: s.dateLong, day: s.day, who: s.player });
    if (ok) play('save');
    showToast(ok ? 'The book is saved.' : 'This browser would not keep the save. Use Export instead.');
  };
  async function autosave() {
    const w = await sim.query<World>({ q: 'save' });
    const s = sim.latest;
    if (w && s) await saveWorld(s.ironman ? 'ironman' : 'autosave', w, { house: s.houseName, name: s.player ? `${s.player.first} ${s.player.last}` : '', date: s.dateLong, day: s.day, who: s.player });
  }
  /** The book is put away as it stands, and the title page comes up with it at the top. */
  const toTitle = async () => { setSettings(false); await sim.command({ c: 'pause', paused: true }); if (!sim.latest?.gameOver) await autosave(); setStarted(false); };
  const exportSave = async () => {
    const w = await sim.query<World>({ q: 'save' });
    if (!w) return;
    const r = await exportWorld(w, `${sim.latest?.houseName ?? 'house'}-${sim.latest?.day ?? 0}`);
    showToast(r === 'download' ? 'Save exported.' : r === 'copied' ? 'Save copied to the clipboard.' : r === 'declined' ? 'Export cancelled.' : 'Export was blocked by the browser.');
  };

  const [settings, setSettings] = useState(false), shutSettings = useCallback(() => setSettings(false), []);
  const settingsOpen = useRef(false);
  settingsOpen.current = settings;
  const setLook = (l: Partial<Look>) => {
    if (l.theme) setTheme(l.theme);
    if (l.contrast) setContrast(l.contrast);
    if (l.scale) setScale(l.scale);
    if (l.sound !== undefined) { setSoundEnabled(l.sound); setSound(l.sound); }
  };

  // the browser's Back and Forward
  const title_ = useRef(toTitle);
  title_.current = toTitle;
  useEffect(() => {
    if (!started) return;
    const on = (e: PopStateEvent) => {
      const n = (e.state as { lt?: number } | null)?.lt;
      if (n === undefined) return;
      if (n === 0) { void title_.current(); return; }
      leaving();
      const p = trail.current[n];
      if (!p) return;
      at_.current = n;
      setTabsNow(p.tabs); setCame(p.back); setSpot(undefined); linked.current = true; setVisit((v) => v + 1); show(p.screen, p.screen === 'house' ? p.houseId : p.person);
      // the page comes in a moment after it is asked for, and grows
      const until = performance.now() + 1500, main = mainRef.current, stop = () => { over = true; };
      let over = false;
      const put = () => { const box = main && main.scrollHeight > main.clientHeight + 1 && getComputedStyle(main).overflowY !== 'visible' ? main : document.scrollingElement; if (box) box.scrollTo({ top: p.y, behavior: 'instant' }); if (!over && performance.now() < until && (!box || Math.abs(box.scrollTop - p.y) > 1)) requestAnimationFrame(put); };
      for (const m of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.addEventListener(m, stop, { once: true, passive: true });
      requestAnimationFrame(put);
    };
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, [started]);

  // on a phone the menu is one long line, and the open page's name is brought into it
  const railRef = useRef<HTMLElement>(null);
  useEffect(() => { const r = railRef.current, b = r?.querySelector<HTMLElement>('button.on'); if (r && b && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2 }); }, [screen, started, narrow]);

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
      if (sim.latest?.pending.length || sim.latest?.talk || sim.latest?.room || sim.latest?.hour || open(sim.latest) || scoreOpen.current || storyOpen.current || answeredOpen.current || epiRef.current || settingsOpen.current) return;
      // somebody going through the paper with the Tab key is pressing what he has come to, and not stopping the clock
      if (e.key === ' ' && tabbing && (e.target as HTMLElement)?.closest?.('.morning')) return;
      if (e.key === ' ') { e.preventDefault(); sim.command({ c: 'pause', paused: !sim.latest?.paused }); return; }
      if (/^[1-5]$/.test(e.key)) { sim.command({ c: 'speed', speed: Number(e.key) }); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === 'p') { tabbing = true; if (narrow) setPaperOpen((o) => !o); else document.querySelector<HTMLElement>('aside.paper button')?.focus(); return; }
      const item = menuOf(sim.latest).flatMap((g) => g.items).find((n) => n.kbd.toLowerCase() === e.key.toLowerCase());
      if (item) turn(item.key, undefined, undefined, false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer, true);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onPointer, true); };
  }, [started, turn, narrow]);

  if (!ready) return <div className="loading">Setting the table…</div>;
  if (!started) return <><HalftoneDefs /><EngravingDefs /><TipProvider><Start onStarted={() => { setStarted(true); setPaperSeen(-1); beginTrail(); setSpot(undefined); setVisit((n) => n + 1); show(edition.home ?? 'house'); }} /><button type="button" className="plink title-sound" aria-pressed={sound} onClick={() => setLook({ sound: !sound })}><Hover className="plain-tip" tip={<div>Music, the room you’re in, and every small noise. There is more under Settings once a book is open.</div>}>{sound ? 'Sound is on' : 'Sound is off'}</Hover></button></TipProvider></>;

  const s = summary;
  const Own = edition.screens?.[screen];
  const calls = s && (edition.calls?.(s) ?? s.calls);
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
            <div className="date"><span className="weekday">{s?.dateLong.replace(/, .*/, ', ')}</span>{s?.dateLong.replace(/^\w+, /, '')}{s?.era && <small><Hover tip={<><h5>{s.era.name}</h5><div>{s.era.line}</div></>}>{s.era.name}</Hover></small>}</div>
            {s?.player && <div className="stat who"><b>{s.player.first} {s.player.last}</b><span className="age">{s.player.age}</span><span className="purse">{money(s.player.wealth)}</span></div>}
            {s?.player && (s.away ? <div className="stat hours"><Hover tip={<><h5>In uniform</h5><div>You have been away since {s.away.since}. Your people answer your letters and keep your chair warm. There are no hours in the day for anything here until you are home.</div></>}>{s.away.where ? s.away.where.charAt(0).toUpperCase() + s.away.where.slice(1) : 'Overseas'} until {s.away.until}</Hover></div>
              : <div className="stat hours"><span className="evenings" aria-hidden="true">{Array.from({ length: s.player.apMax }, (_, i) => <i key={i} className={i < s.player!.ap ? 'on' : ''} />)}</span><Hover tip={<><h5>Hours left today</h5><div>For dealing with people and planning work. You get six every morning, and a seventh if you keep a man to drive you.</div></>}>{hoursWord(s.player.ap)} left</Hover></div>)}
            <Speed s={s} />
            {narrow && <PaperButton page={s?.paper} seen={paperSeen} open={() => setPaperOpen(true)} />}
            {narrow && <button type="button" className="btn set-btn" onClick={() => setSettings(true)}>Settings</button>}
          </header>
          {s?.threats && <Standing list={s.threats} onGo={(t) => toMap(t.hood, undefined, t.mark)} />}
          <div className="side-cloth">
            <nav className="rail" aria-label="Pages" ref={railRef}>
              {menuOf(s).map((g) => <div className="grp" key={g.items[0].key} role="group" aria-label={g.title}>
                <h4>{g.title}</h4>
                {g.items.map(({ key, label, kbd }) => { const c = calls?.[key]; return <button key={key} className={screen === key ? 'on' : ''} aria-current={screen === key ? 'page' : undefined} aria-keyshortcuts={kbd} onClick={() => turn(key, undefined, undefined, false)}><span>{typo(label)}{c && <Badge n={c.n} soon={c.soon} tip={<><h5>Waiting on you</h5>{c.lines.map((x, i) => <div key={i}><b>{x.who}</b>{x.tie ? ` (${x.tie})` : ''}: {typo(x.text)}</div>)}{c.n > c.lines.length && <div>and {c.n - c.lines.length} more</div>}</>} />}{key === 'city' && s?.threats && <Badge n={s.threats.length} soon={s.threats.some((t) => t.sure)} tip={<>{MOVES_TIP}{s.threats.map((t) => <div key={t.op}>{typo(t.text)}</div>)}</>} />}</span><kbd>{kbd}</kbd></button>; })}
              </div>)}
            </nav>
            <div className="side-foot"><button type="button" onClick={() => save()}>Save</button><button type="button" onClick={() => setSettings(true)}>Settings</button></div>
          </div>
          <main className="page" ref={mainRef}>
            {!Own && PAGE_ART[screen] && <Vignette key={`art-${screen}`} k={PAGE_ART[screen]} className="page-art" />}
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
        {settings && <Settings look={{ theme, contrast, scale, sound }} set={setLook} you={s?.player} save={() => save()} exporting={exportSave} title={() => void toTitle()} shut={shutSettings} />}
        {toast && <div className="toast" role="status" onClick={() => setToast(undefined)}>{toast}</div>}
      </TipProvider>
      </PlacesCtx.Provider>
    </NavCtx.Provider>
  );
}

const RATE = ['', 'A day a second', 'Three days a second', 'A week a second', 'Three weeks a second', 'Two months a second'];
/** The clock: stand still, or one bar that fills as far as he has pushed it. */
function Speed({ s }: { s?: Summary }) {
  const paused = !s || s.paused, now = paused ? 0 : s.speed;
  return (
    <div className={`speed${paused ? ' stopped' : ''}`} role="group" aria-label="The clock">
      <Hover className="plain-tip" tip={<div>{paused ? 'Let the days go on.' : 'Stop the clock.'} <span className="muted">Space bar</span></div>}><button type="button" className="stop" aria-pressed={paused} aria-label={paused ? 'Go on' : 'Stop the clock'} onClick={() => sim.command({ c: 'pause', paused: !paused })}>{paused ? <svg viewBox="0 0 12 12"><path d="M3 1.5v9l7-4.5z" /></svg> : <svg viewBox="0 0 12 12"><path d="M2.5 1.5h2.6v9H2.5zM6.9 1.5h2.6v9H6.9z" /></svg>}</button></Hover>
      <div className="pace">{[1, 2, 3, 4, 5].map((n) => <Hover key={n} className="plain-tip" tip={<div>{RATE[n]}. <span className="muted">{n}</span></div>}><button type="button" className={n <= now ? 'on' : ''} aria-pressed={now === n} aria-label={RATE[n]} onClick={() => sim.command({ c: 'speed', speed: n })}><i style={{ height: 5 + n * 3 }} /></button></Hover>)}</div>
    </div>
  );
}
