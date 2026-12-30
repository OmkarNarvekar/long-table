// Everything about the book itself and not about the story: how it looks, how it sounds, and how to put it away.
import { useEffect, useRef, type ReactNode } from 'react';
import { Sheet } from './components';
import { Seg } from './kit';

export interface Look { theme: string; contrast: string; scale: number; sound: boolean }
export function Settings({ look, set, save, exporting, title, shut }: { look: Look; set: (l: Partial<Look>) => void; save: () => void; exporting: () => void; title: () => void; shut: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') shut(); };
    box.current?.focus(); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); was?.focus?.({ preventScroll: true }); };
  }, [shut]);
  const Row = ({ k, children }: { k: string; children: ReactNode }) => <div><span className="k">{k}</span>{children}</div>;
  return (
    <Sheet>
      <div className="veil" onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
        <div className="set-sheet" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Settings">
          <header><h2>Settings</h2><button type="button" className="plink" onClick={shut}>Close</button></header>
          <div className="set-rows">
            <Row k="Paper"><Seg label="Paper" on={look.theme === 'dark' ? 'dark' : 'light'} set={(theme) => set({ theme })} list={[{ k: 'light', l: 'Day' }, { k: 'dark', l: 'Night' }]} /></Row>
            <Row k="Contrast"><Seg label="Contrast" on={look.contrast === 'high' ? 'high' : 'normal'} set={(contrast) => set({ contrast })} list={[{ k: 'normal', l: 'Normal' }, { k: 'high', l: 'High' }]} /></Row>
            <Row k="Text size"><Seg label="Text size" on={String(Math.round(look.scale * 100))} set={(k) => set({ scale: Number(k) / 100 })} list={['90', '100', '110', '120'].map((k) => ({ k, l: `${k}%` }))} /></Row>
            <Row k="Sound"><Seg label="Sound" on={look.sound ? 'on' : 'off'} set={(k) => set({ sound: k === 'on' })} list={[{ k: 'off', l: 'Off' }, { k: 'on', l: 'On', tip: 'A paper sliding, a pen scratching, a bell somewhere down the avenue.' }]} /></Row>
          </div>
          <footer><button type="button" className="btn" onClick={save}>Save</button><button type="button" className="btn" onClick={exporting}>Export a copy</button><button type="button" className="btn" onClick={title}>Title page</button></footer>
        </div>
      </div>
    </Sheet>
  );
}
