import { useEffect, useRef, useState } from 'react';
import { listSaves, loadWorld, type SaveMeta } from '../save';
import { sim } from '../client';
import type { World } from '../../sim/types';

const HOUSE_NAMES = ['Ferrante', 'Abbadessa', 'Locascio', 'Scarpaci', 'Ingrassia', 'Benvenuto', 'Caruana', 'Tramonte', 'Viscardi', 'Montalbo'];
const FIRST_NAMES = ['Salvatore', 'Tommaso', 'Vincenzo', 'Carmine', 'Gaetano', 'Domenico', 'Nunzio', 'Ettore', 'Rocco', 'Cosimo'];

export function StartScreen({ onStarted }: { onStarted: () => void }) {
  const [house, setHouse] = useState(() => HOUSE_NAMES[Math.floor(Math.random() * HOUSE_NAMES.length)]);
  const [first, setFirst] = useState(() => FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]);
  const [seed, setSeed] = useState(() => String(Math.floor(Math.random() * 99999)));
  const [ironman, setIronman] = useState(false);
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { listSaves().then(setSaves); }, []);

  const begin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await sim.command({ c: 'new', opts: { seed: Number(seed) || 1, houseName: house.trim() || undefined, firstName: first.trim() || undefined } });
    if (ironman) await sim.command({ c: 'ironman' });
    await sim.command({ c: 'step', days: 1 });
    setBusy(false);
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
      if (!w || w.version !== 1 || !w.people) throw new Error('not a save');
      await sim.command({ c: 'load', world: w });
      onStarted();
    } catch { setErr('That file is not a Long Table save.'); }
  };
  return (
    <div className="start">
      <div className="frontis">
        <div className="over">New Harrow · 1920</div>
        <h1>The Long Table</h1>
        <div className="sub">A chronicle of one family, across a hundred years</div>
        <div className="ornament" />
        <p className="epigraph">You begin as a young man of a small house on the Kingsferry piers, an associate of an outfit that does not yet know your name. Your father is a made man. Your family carries an old wound. What you do with both is the story.</p>
        <form onSubmit={begin}>
          <div className="field"><label htmlFor="f-first">Your given name</label><input id="f-first" value={first} onChange={(e) => setFirst(e.target.value)} /></div>
          <div className="field"><label htmlFor="f-house">Your family's name</label><input id="f-house" value={house} onChange={(e) => setHouse(e.target.value)} /></div>
          <div className="field"><label htmlFor="f-seed">The city's seed <span className="muted">(the same seed gives the same century)</span></label><input id="f-seed" value={seed} onChange={(e) => setSeed(e.target.value.replace(/\D/g, ''))} inputMode="numeric" /></div>
          <label className="small ink2"><input type="checkbox" checked={ironman} onChange={(e) => setIronman(e.target.checked)} /> Ironman: one save, no Back Room</label>
          <button className="btn primary" style={{ fontSize: 20, minHeight: 48 }} disabled={busy}>{busy ? 'Setting the table…' : 'Open the book'}</button>
        </form>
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
          <button className="plink" onClick={() => fileRef.current?.click()}>Load a save from a file</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </p>
        {err && <p className="blood">{err}</p>}
      </div>
    </div>
  );
}
