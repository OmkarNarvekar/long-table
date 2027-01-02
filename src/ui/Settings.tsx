// Everything about the book itself and not about the story: how it looks, how it sounds, and how to put it away. The portraits have a tab of
// their own, with somebody sitting for them, so that each choice is seen before it's met on a page.
import type { ReactNode } from 'react';
import { edition } from '../edition/ui';
import type { PersonRef } from '../sim/viewtypes';
import { Hover, typo } from './components';
import { Seg, Tabs, useTab } from './kit';
import { Portrait } from './portrait';
import { FIRST, POSES, poseOf, setLooks, useLooks, type Part } from './portraitstyle';
import { Sheet } from './sheet';

export interface Look { theme: string; contrast: string; scale: number; sound: boolean }
const Row = ({ k, tip, children }: { k: string; tip?: string; children: ReactNode }) => <div><span className="k">{tip ? <Hover className="term" tip={<><h5>{k}</h5><div>{typo(tip)}</div></>}>{k}</Hover> : k}</span>{children}</div>;

const PARTS: { k: Part; l: string; tip: string; things?: true }[] = [
  { k: 'hats', l: 'Hats', tip: 'Everybody’s, from a flat cap to a policeman’s. Without them you see more of the face.' },
  { k: 'hair', l: 'Haircuts and beards', tip: 'The ones that were paid for at the barber’s. Without them people have the hair that they were born with.', things: true },
  { k: 'eyes', l: 'Glasses', tip: 'Spectacles, sunglasses and monocles.' },
  { k: 'smokes', l: 'Cigars and cigarettes', tip: 'And pipes, and toothpicks.' },
  { k: 'jewels', l: 'Jewellery and flowers', tip: 'What’s round a neck or on a lapel. A tie counts with the clothes.' },
  { k: 'clothes', l: 'Bought clothes', tip: 'Suits, dresses, coats and ties out of the shops. Without them people wear what’s usual for their work and the year.', things: true },
  { k: 'hands', l: 'Things held up', tip: 'A watch, a ring, a glass or a gun, and the hand that holds it.', things: true },
  { k: 'pets', l: 'Animals', tip: 'The cat under an arm, the parrot on a shoulder.', things: true },
  { k: 'behind', l: 'Things behind', tip: 'A painting on the wall, a car through the window.', things: true },
];

function Book({ look, set }: { look: Look; set: (l: Partial<Look>) => void }) {
  return (
    <div className="set-rows">
      <Row k="Paper"><Seg label="Paper" on={look.theme === 'dark' ? 'dark' : 'light'} set={(theme) => set({ theme })} list={[{ k: 'light', l: 'Day' }, { k: 'dark', l: 'Night' }]} /></Row>
      <Row k="Contrast"><Seg label="Contrast" on={look.contrast === 'high' ? 'high' : 'normal'} set={(contrast) => set({ contrast })} list={[{ k: 'normal', l: 'Normal' }, { k: 'high', l: 'High' }]} /></Row>
      <Row k="Text size"><Seg label="Text size" on={String(Math.round(look.scale * 100))} set={(k) => set({ scale: Number(k) / 100 })} list={['90', '100', '110', '120'].map((k) => ({ k, l: `${k}%` }))} /></Row>
      <Row k="Sound"><Seg label="Sound" on={look.sound ? 'on' : 'off'} set={(k) => set({ sound: k === 'on' })} list={[{ k: 'off', l: 'Off' }, { k: 'on', l: 'On', tip: 'A paper sliding, a pen scratching, a bell somewhere down the avenue.' }]} /></Row>
      {edition.sitter && <Town />}
    </div>
  );
}
function Town() {
  const { town } = useLooks();
  return <Row k="What others have" tip="Other people go to the shops too. This is the page that lists what they’ve bought, the same again on their files, and who got to a thing before you did. Hidden, they still buy, and a letter can still come of it."><Seg label="What others have" on={town} set={(x) => setLooks({ town: x })} list={[{ k: 'show', l: 'Shown' }, { k: 'hide', l: 'Hidden' }]} /></Row>;
}

function Portraits({ you }: { you?: PersonRef }) {
  const l = useLooks(), colour = l.style === 'colour', shop = !!edition.sitter, parts = PARTS.filter((p) => shop || !p.things);
  const flip = (k: Part) => setLooks({ hide: l.hide.includes(k) ? l.hide.filter((x) => x !== k) : [...l.hide, k] });
  const as = JSON.stringify({ ...l, town: 0 }) === JSON.stringify({ ...FIRST, town: 0 });
  return <>
    <div className="set-sit">
      {you?.face && <figure><Portrait p={you} size={132} /><figcaption>You</figcaption></figure>}
      {edition.sitter && <figure><Portrait p={edition.sitter} size={132} /><figcaption>Anybody else</figcaption></figure>}
      <div className="small-ones" aria-hidden="true">{you?.face && <Portrait p={you} size={56} />}{edition.sitter && <Portrait p={edition.sitter} size={56} />}</div>
    </div>
    <div className="set-rows">
      <Row k="Printed in" tip="How every face in the game is drawn."><Seg label="Printed in" on={l.style} set={(style) => setLooks({ style })} list={[{ k: 'colour', l: 'Colour', tip: 'Every face printed in flat inks, like the cover of a magazine. What people wear, and what you buy them, shows in its own colours.' }, { k: 'classic', l: 'Classic', tip: 'Every face cut in black lines on paper, like an old newspaper engraving.' }]} /></Row>
      {colour && <Row k="Border" tip="What sets a picture in colour off from the page."><Seg label="Border" on={l.border} set={(border) => setLooks({ border })} list={[{ k: 'mount', l: 'Card mount', tip: 'A margin of pale card with a line ruled on it, the way a studio sent a photograph home.' }, { k: 'line', l: 'Thin line', tip: 'One dark line round the picture.' }, { k: 'none', l: 'None', tip: 'The picture runs to its edge.' }]} /></Row>}
      {colour && <Row k="Inks" tip="How strong the colours are."><Seg label="Inks" on={l.ink} set={(ink) => setLooks({ ink })} list={[{ k: 'full', l: 'Full', tip: 'As they came off the press.' }, { k: 'soft', l: 'Soft', tip: 'As they’d be after some years in a window. Quieter on the page.' }]} /></Row>}
      <Row k="Pose" tip="Three ready-made answers. To choose for yourself, go by the list under it."><Seg label="Pose" on={poseOf(l)} set={(k) => setLooks(POSES[k])} list={[{ k: 'all', l: 'Everything', tip: 'People hold up what they’re proud of, and it’s hung behind them if it won’t go in a hand.' }, ...(shop ? [{ k: 'down' as const, l: 'Hands down', tip: 'Nobody holds anything up, and the animals stay at home. Hats and clothes still show.' }] : []), { k: 'mugshot', l: 'Mugshot', tip: 'Head and shoulders against a bare wall, looking at you. Hats and clothes still show.' }]} /></Row>
      <div className="set-parts" role="group" aria-label="What shows in a portrait">{parts.map((p) => (
        <label key={p.k}><input type="checkbox" checked={!l.hide.includes(p.k)} onChange={() => flip(p.k)} /><Hover className="term" tip={<><h5>{p.l}</h5><div>{typo(p.tip)}</div><div>Hidden things are still worn, and still count.</div></>}>{p.l}</Hover></label>
      ))}</div>
      <Row k="Behind them" tip="What a large portrait is taken in front of."><Seg label="Behind them" on={l.ground} set={(ground) => setLooks({ ground })} list={[{ k: 'room', l: 'Their room', tip: 'The club, the piers, the back of a bar: wherever you’d go to find them.' }, { k: 'plain', l: 'Bare wall' }, { k: 'police', l: 'The precinct', tip: 'The wall with the feet and inches on it. Everybody gets there in the end.' }]} /></Row>
      {shop && <Row k="Other people" tip="How much of a wardrobe everybody but you is drawn with."><Seg label="Other people" on={l.others} set={(others) => setLooks({ others })} list={[{ k: 'all', l: 'Dressed up', tip: 'What they’ve bought or been given, and ordinary things of their own to fill in the rest.' }, { k: 'own', l: 'What’s theirs', tip: 'Only what was bought by them, or given or left to them. If it’s in the picture, you could have it off them.' }, { k: 'plain', l: 'Plain', tip: 'Nothing out of the shops, so that yours is the hat people remember.' }]} /></Row>}
      {shop && <Row k="You" tip="Whether you’re drawn by the same rules as everybody else."><Seg label="You" on={l.you} set={(x) => setLooks({ you: x })} list={[{ k: 'same', l: 'Like the rest', tip: 'What’s hidden is hidden on you as well.' }, { k: 'all', l: 'Everything on', tip: 'Whatever is hidden on other people, you’re drawn with all of it.' }]} /></Row>}
      <Row k="Faces" tip="Whether a face shows what somebody is feeling."><Seg label="Faces" on={l.faces} set={(faces) => setLooks({ faces })} list={[{ k: 'felt', l: 'Show feelings', tip: 'Once you know somebody, you can see in their face what they think of you.' }, { k: 'straight', l: 'Kept straight', tip: 'Nobody gives anything away. You’ll have to read it on their file.' }]} /></Row>
    </div>
    {!as && <p className="set-back"><button type="button" className="plink" onClick={() => setLooks({ ...FIRST, town: l.town })}>Put the portraits back as they came</button></p>}
  </>;
}

export function Settings({ look, set, you, save, exporting, title, shut }: { look: Look; set: (l: Partial<Look>) => void; you?: PersonRef; save: () => void; exporting: () => void; title: () => void; shut: () => void }) {
  const [tab, setTab] = useTab<'book' | 'faces'>('settings', 'book');
  return (
    <Sheet size="s" title="Settings" onClose={shut} className="set-sheet" foot={<><button type="button" className="btn" onClick={save}>Save</button><button type="button" className="btn" onClick={exporting}>Export a copy</button><button type="button" className="btn" onClick={title}>Title page</button></>}>
      <Tabs label="Settings" on={tab} set={setTab} list={[{ key: 'book', label: 'The book' }, { key: 'faces', label: 'Portraits' }]} />
      {tab === 'book' ? <Book look={look} set={set} /> : <Portraits you={you} />}
    </Sheet>
  );
}
