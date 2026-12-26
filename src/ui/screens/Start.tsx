import { useEffect, useMemo, useRef, useState } from 'react';
import { listSaves, loadWorld, type SaveMeta } from '../save';
import { sim } from '../client';
import { Frontispiece } from '../frontispiece';
import type { Heritage, World } from '../../sim/types';
import type { HistoryStep } from '../../sim/host';
import { BOOKMARKS, heritagesFor, PATHS, type PathDef, type PathKey } from '../../sim/data/paths';
import { FIRST, HERITAGE_LABEL, LAST } from '../../sim/data/names';

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

/** `paths` replaces the ways in, in the order given. The first of them is the one that is picked to begin with. */
export function StartScreen({ onStarted, paths = PATHS, sub = 'A chronicle of one family, across a hundred years' }: { onStarted: () => void; paths?: PathDef[]; sub?: string }) {
  const [year, setYear] = useState(1920);
  const [path, setPath] = useState<PathKey>(paths[0].key);
  const [heritage, setHeritage] = useState<Heritage>('italian');
  const [house, setHouse] = useState(() => pick(LAST.italian));
  const [first, setFirst] = useState(() => pick(FIRST.italian.m));
  const [named, setNamed] = useState(false);   // once the player types a name, the dice stop rolling it
  const [seed, setSeed] = useState(() => String(Math.floor(Math.random() * 99999)));
  const [ironman, setIronman] = useState(false);
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HistoryStep>();
  const [err, setErr] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { listSaves().then(setSaves); }, []);

  const peoples = useMemo(() => heritagesFor(year), [year]);
  useEffect(() => { if (!peoples.includes(heritage)) setHeritage('italian'); }, [peoples, heritage]);
  useEffect(() => {
    if (named) return;
    setFirst(pick(FIRST[heritage].m));
    setHouse(pick(LAST[heritage]));
  }, [heritage, named]);

  const reroll = () => { setNamed(false); setFirst(pick(FIRST[heritage].m)); setHouse(pick(LAST[heritage])); };

  const begin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(undefined);
    await sim.command({ c: 'new', opts: { seed: Number(seed) || 1, houseName: house.trim() || undefined, firstName: first.trim() || undefined, path, heritage, startYear: year } });
    if (year > 1920) {
      // the city lives through the years before the bookmark, a year at a time, so there is a past to read
      let r: HistoryStep | undefined;
      setHistory({ year: 1920, to: year, done: false });
      do { r = await sim.command<HistoryStep>({ c: 'history' }); if (r) setHistory(r); } while (r && !r.done);
    }
    if (ironman) await sim.command({ c: 'ironman' });
    await sim.command({ c: 'step', days: 1 });
    setBusy(false); setHistory(undefined);
    onStarted();
  };
  const cont = async (slot: string) => {
    setBusy(true);
    const w = await loadWorld(slot);
    if (w) { await sim.command({ c: 'load', world: w }); onStarted(); } else setErr('That save could not be read.');
    setBusy(false);
  };
  const importFile = async (f: File) => {
    try {
      const w = JSON.parse(await f.text()) as World;
      if (!w || typeof w.version !== 'number' || !w.people || !w.player) throw new Error('not a save');
      await sim.command({ c: 'load', world: w });
      onStarted();
    } catch { setErr('That file is not a Long Table save.'); }
  };
  const pd = paths.find((p) => p.key === path)!;
  const bm = BOOKMARKS.find((b) => b.year === year)!;
  const pct = history ? Math.round(((history.year - 1920) / Math.max(1, history.to - 1920)) * 100) : 0;
  return (
    <div className="start"><div className="start-in">
      <header className="frontis hero">
        <Frontispiece year={year} />
        <div className="hero-text">
          <div className="over">New Harrow · {year}</div>
          <h1>The Long Table</h1>
          <div className="sub">{sub}</div>
        </div>
      </header>
      <div className="frontis wide">
        <div className="ornament" />
        <form onSubmit={begin} className="newgame">
          <div className="tab-label"><span>THE YEAR</span><span>{bm.era}</span></div>
          <div className="years" role="radiogroup" aria-label="The year you begin">
            {BOOKMARKS.map((b) => (
              <button type="button" key={b.year} role="radio" aria-checked={year === b.year} className={`act${year === b.year ? ' current' : ''}`} onClick={() => setYear(b.year)} disabled={busy}>
                <span className="l">{b.year} · {b.era}</span>
                <span className="h">{b.line}{b.year > 1920 ? ' The city lives through the years before it first.' : ''}</span>
              </button>
            ))}
          </div>

          <div className="tab-label"><span>HOW YOU CAME IN</span><span>{pd.label}</span></div>
          <div className="paths" role="radiogroup" aria-label="How you came into the life">
            {paths.map((p) => (
              <button type="button" key={p.key} role="radio" aria-checked={path === p.key} className={`act${path === p.key ? ' current' : ''}`} onClick={() => setPath(p.key)} disabled={busy}>
                <span className="l">{p.label}</span>
                <span className="h">{p.line}</span>
              </button>
            ))}
          </div>
          <div className="pathnote">
            <div><span className="k">In your favour</span>{pd.strength}</div>
            <div className="minus"><span className="k">Against you</span>{pd.weakness}</div>
          </div>

          <div className="tab-label"><span>WHO YOU ARE</span><button type="button" className="plink" onClick={reroll} disabled={busy}>other names</button></div>
          <div className="who">
            <div className="field"><label htmlFor="f-her">Your people</label>
              <select id="f-her" value={heritage} onChange={(e) => setHeritage(e.target.value as Heritage)} disabled={busy}>
                {peoples.map((h) => <option key={h} value={h}>{HERITAGE_LABEL[h]}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="f-first">Your given name</label><input id="f-first" value={first} onChange={(e) => { setNamed(true); setFirst(e.target.value); }} disabled={busy} /></div>
            <div className="field"><label htmlFor="f-house">Your family's name</label><input id="f-house" value={house} onChange={(e) => { setNamed(true); setHouse(e.target.value); }} disabled={busy} /></div>
            <div className="field"><label htmlFor="f-seed">The city's seed</label><input id="f-seed" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))} inputMode="numeric" disabled={busy} title="The same seed gives the same city" /></div>
          </div>
          <div className="go">
            <label className="small ink2"><input type="checkbox" checked={ironman} onChange={(e) => setIronman(e.target.checked)} disabled={busy} /> Ironman: one save, no Back Room</label>
            <button className="btn primary" style={{ fontSize: 20, minHeight: 48 }} disabled={busy}>{busy ? (history ? 'The city is living…' : 'Setting the table…') : 'Open the book'}</button>
          </div>
          {history && (
            <div className="history" aria-live="polite">
              <div className="small ink2">{history.done ? `${year}. Your story begins.` : `${history.year}. The city lives through the years before you.`}</div>
              <div className="bar"><div style={{ width: `${pct}%` }} /></div>
            </div>
          )}
        </form>
        <p className="epigraph">{pd.line} What you do with it is the story.</p>
        {saves.length > 0 && (
          <div style={{ marginTop: 28, textAlign: 'left', width: 'min(440px, 100%)', marginInline: 'auto' }}>
            <div className="tab-label"><span>CONTINUE</span></div>
            {saves.slice(0, 5).map((s) => (
              <button key={s.slot} className="act" style={{ width: '100%', marginBottom: 6 }} onClick={() => cont(s.slot)} disabled={busy}>
                <span className="l">{s.name} of the {s.house} house</span>
                <span className="h">{s.date} · saved {new Date(s.savedAt).toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}
        <p style={{ marginTop: 18 }}>
          <button className="plink" onClick={() => fileRef.current?.click()} disabled={busy}>Load a save from a file</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </p>
        {err && <p className="blood">{err}</p>}
      </div>
    </div></div>
  );
}
