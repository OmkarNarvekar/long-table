// Everything about the book itself and not about the story: how it looks, how it sounds, and how to put it away.
import type { ReactNode } from 'react';
import { Seg } from './kit';
import { setPortraitStyle, usePortraitStyle } from './portraitstyle';
import { Sheet } from './sheet';

export interface Look { theme: string; contrast: string; scale: number; sound: boolean }
const Row = ({ k, children }: { k: string; children: ReactNode }) => <div><span className="k">{k}</span>{children}</div>;
export function Settings({ look, set, save, exporting, title, shut }: { look: Look; set: (l: Partial<Look>) => void; save: () => void; exporting: () => void; title: () => void; shut: () => void }) {
  const portraits = usePortraitStyle(); // kept by itself, because every portrait in the game listens to it
  return (
    <Sheet size="s" title="Settings" onClose={shut} className="set-sheet" foot={<><button type="button" className="btn" onClick={save}>Save</button><button type="button" className="btn" onClick={exporting}>Export a copy</button><button type="button" className="btn" onClick={title}>Title page</button></>}>
      <div className="set-rows">
        <Row k="Paper"><Seg label="Paper" on={look.theme === 'dark' ? 'dark' : 'light'} set={(theme) => set({ theme })} list={[{ k: 'light', l: 'Day' }, { k: 'dark', l: 'Night' }]} /></Row>
        <Row k="Contrast"><Seg label="Contrast" on={look.contrast === 'high' ? 'high' : 'normal'} set={(contrast) => set({ contrast })} list={[{ k: 'normal', l: 'Normal' }, { k: 'high', l: 'High' }]} /></Row>
        <Row k="Text size"><Seg label="Text size" on={String(Math.round(look.scale * 100))} set={(k) => set({ scale: Number(k) / 100 })} list={['90', '100', '110', '120'].map((k) => ({ k, l: `${k}%` }))} /></Row>
        <Row k="Portraits"><Seg label="Portraits" on={portraits} set={setPortraitStyle} list={[{ k: 'colour', l: 'Colour', tip: 'Every face printed in flat inks, like the cover of a magazine. What people wear, and what you buy them, shows in its own colours.' }, { k: 'classic', l: 'Classic', tip: 'Every face cut in black lines on paper, like an old newspaper engraving.' }]} /></Row>
        <Row k="Sound"><Seg label="Sound" on={look.sound ? 'on' : 'off'} set={(k) => set({ sound: k === 'on' })} list={[{ k: 'off', l: 'Off' }, { k: 'on', l: 'On', tip: 'A paper sliding, a pen scratching, a bell somewhere down the avenue.' }]} /></Row>
      </div>
    </Sheet>
  );
}
