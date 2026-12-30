import { useEffect, useMemo, useRef, useState } from 'react';
import { listSaves, loadWorld, type SaveMeta } from '../save';
import { sim } from '../client';
import { Frontispiece } from '../frontispiece';
import { Hover, Portrait, typo } from '../components';
import { Section } from '../kit';
import { edition } from '../../edition/ui';
import type { Heritage, World } from '../../sim/types';
import type { HistoryStep } from '../../sim/host';
import { BOOKMARKS, heritagesFor, PATHS, type PathDef, type PathKey } from '../../sim/data/paths';
import { FIRST, HERITAGE_LABEL, LAST } from '../../sim/data/names';

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

/** Ways in that belong together, under one head. `either` is a life that a woman can lead as well: her name is enough. */
export interface PathGroup { title: string; paths: (PathDef & { either?: boolean })[] }
/** His name, and his house where the name doesn't already say it. */
const titled = (s: SaveMeta) => (s.name.endsWith(` ${s.house}`) ? s.name : `${s.name} of the ${s.house} house`);
/** `groups` replaces the ways in, in the order given. The first of them is the one that is picked to begin with. */
export function StartScreen({ onStarted, groups = [{ title: 'How you came in', paths: PATHS }], sub = 'A chronicle of one family, across a hundred years' }: { onStarted: () => void; groups?: PathGroup[]; sub?: string }) {
  const paths = groups.flatMap((g) => g.paths), [older, setOlder] = useState(false);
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
    setErr(undefined);
    try {
      const w = JSON.parse(await f.text()) as World;
      if (!w || typeof w.version !== 'number' || !w.people || !w.player) throw new Error('not a save');
      const no = edition.refuse?.(w);
      if (no) { setErr(no); return; }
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
        {saves[0] && (
          <section className="again" aria-label="Your book">
            {saves[0].who ? <Portrait p={saves[0].who} size={84} /> : <span />}
            <div><div className="n">{titled(saves[0])}</div><div className="s">{saves[0].date}{saves[0].who?.age ? `. ${saves[0].who.age} years old` : ''}</div></div>
            <button type="button" className="btn primary open-book" onClick={() => cont(saves[0].slot)} disabled={busy}>Carry on</button>
          </section>
        )}
        <div className="others">
          {saves.length > 1 && <button type="button" className="plink" aria-expanded={older} onClick={() => setOlder(!older)}>{older ? 'Put the others back' : 'Other books'}</button>}
          {older && saves.slice(1, 6).map((s) => (
            <button key={s.slot} type="button" className="act" onClick={() => cont(s.slot)} disabled={busy}>
              <span className="l">{titled(s)}</span>
              <span className="h">{s.date}. Saved {new Date(s.savedAt).toLocaleString()}</span>
            </button>
          ))}
          <button type="button" className="plink" onClick={() => fileRef.current?.click()} disabled={busy}>Load a book from a file</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
          {err && <span className="blood">{err}</span>}
        </div>
        <form onSubmit={begin} className="newgame">
          <Section title="The year">
            <div className="years" role="radiogroup" aria-label="The year you begin">
              {BOOKMARKS.map((b) => (
                <button type="button" key={b.year} role="radio" aria-checked={year === b.year} className={`act${year === b.year ? ' current' : ''}`} onClick={() => setYear(b.year)} disabled={busy}>
                  <span className="l">{b.year} · {b.era}</span>
                  <span className="h">{typo(b.line)}</span>
                </button>
              ))}
            </div>
          </Section>
          {groups.map((g) => (
            <Section key={g.title} title={g.title}>
              <div className={`paths${g.paths.length <= 3 ? ' of3' : ''}`} role="radiogroup" aria-label={g.title}>
                {g.paths.map((p) => (
                  <button type="button" key={p.key} role="radio" aria-checked={path === p.key} className={`act${path === p.key ? ' current' : ''}`} onClick={() => setPath(p.key)} disabled={busy}>
                    <span className="l">{typo(p.label)}</span>
                    <span className="h">{typo(p.line)}</span>
                  </button>
                ))}
              </div>
            </Section>
          ))}
          <div className="tab-label"><span>Who you are</span><button type="button" className="plink" onClick={reroll} disabled={busy}>other names</button></div>
          <div className="pathnote" aria-live="polite">
            <div><span className="k">In your favour</span>{typo(pd.strength)}</div>
            <div className="minus"><span className="k">Against you</span>{typo(pd.weakness)}</div>
          </div>
          <div className="who">
            <div className="field"><label htmlFor="f-her">Your people</label>
              <select id="f-her" value={heritage} onChange={(e) => setHeritage(e.target.value as Heritage)} disabled={busy}>
                {peoples.map((h) => <option key={h} value={h}>{HERITAGE_LABEL[h]}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="f-first">{pd.either ? <Hover tip={<div>Write a woman’s name here, and you’ll be a woman.</div>}>Your given name</Hover> : 'Your given name'}</label><input id="f-first" value={first} onChange={(e) => { setNamed(true); setFirst(e.target.value); }} disabled={busy} /></div>
            <div className="field"><label htmlFor="f-house">Your family's name</label><input id="f-house" value={house} onChange={(e) => { setNamed(true); setHouse(e.target.value); }} disabled={busy} /></div>
            <div className="field"><label htmlFor="f-seed"><Hover tip={<div>The same number gives the same city, with the same people in it.</div>}>The city’s number</Hover></label><input id="f-seed" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))} inputMode="numeric" disabled={busy} /></div>
          </div>
          <div className="go">
            <label className="small ink2"><input type="checkbox" checked={ironman} onChange={(e) => setIronman(e.target.checked)} disabled={busy} /> Ironman: one save, no Back Room</label>
            <button className="btn primary open-book" disabled={busy}>{busy ? (history ? 'The city is living…' : 'Setting the table…') : saves[0] ? 'Begin another life' : 'Open the book'}</button>
          </div>
          {history && (
            <div className="history" aria-live="polite">
              <div className="small ink2">{history.done ? `${year}. Your story begins.` : `${history.year}. The city lives through the years before you.`}</div>
              <div className="bar"><div style={{ width: `${pct}%` }} /></div>
            </div>
          )}
        </form>
      </div>
    </div></div>
  );
}
