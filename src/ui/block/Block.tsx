// A neighbourhood, opened from the map: the model of its streets at the left and everything about them at the right. A switch puts it all on the
// model instead: every name written over its door, and whatever is picked opens in a card on the model itself.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { BlockHome, HoodHub, MapHood, MapMark, MapView, OutfitRow, VenueView } from '../../sim/viewtypes';
import { Hover, money } from '../components';
import { Nothing, Seg } from '../kit';
import { OpBox } from '../mapops';
import { Sheet } from '../sheet';
import { Scene } from './Scene';
import './block.css';

/** The parts of what is known about a neighbourhood. Each can be shown alone. */
export type Part = 'facts' | 'happening' | 'holds' | 'name' | 'enemies' | 'law' | 'places' | 'homes' | 'families';
type Flip = 'side' | 'map';
interface Props {
  h: MapHood; hub?: HoodHub; m: MapView; byId: Map<number, OutfitRow>; line: string;
  /** What is picked: `v` and a place's id, `h` and a door's key, or a sign's id. */
  marked?: string; onMark: (id?: string) => void; onClose: () => void;
  parts: (only?: Part) => ReactNode; place: (v: VenueView) => ReactNode; home: (x: BlockHome) => ReactNode;
}
const HEAT = (n: number) => (n > 55 ? 'raids coming' : n > 30 ? 'watched' : n > 10 ? 'noticed' : 'quiet');
const KEY: { word: string; tip: string }[] = [
  { word: 'Colours', tip: 'A place flies the colour of whoever it pays, and stands on ground washed in it. Yours are the red, with one of your men at the door.' },
  { word: 'Boards', tip: 'A place with boards across the front has been padlocked after a raid. It earns nothing until it opens again.' },
  { word: 'Lamps', tip: 'A blue lamp by a door means the place is hot. A wagon at the kerb means the precinct is watching the whole neighbourhood, and its lamp is lit when raids are coming.' },
  { word: 'Doors', tip: 'Every home on the model is a front door you could put a name to: a room is one floor of a tenement, then a flat, a house, a big house. Your own is as big as what you have bought. The grey buildings are everybody you don’t know.' },
  { word: 'The street', tip: 'Bunting goes up where they respect you. Where they are afraid of you the lamps are out and the pavements are empty. The men in blue are the beat.' },
  { word: 'Signs', tip: 'A round sign hangs over whatever is going on, above the place it is about. A dotted one is only talk. A red one is aimed at you.' },
];

export function Block({ h, hub, m, byId, line, marked, onMark, onClose, parts, place, home }: Props) {
  const [flip, setFlip] = useState<Flip>(() => { try { return (localStorage.getItem('lt-blockflip') as Flip) || 'side'; } catch { return 'side'; } }), [part, setPart] = useState<Part>(), side = useRef<HTMLDivElement>(null);
  const turn = (f: Flip) => { setFlip(f); setPart(undefined); try { localStorage.setItem('lt-blockflip', f); } catch { /* private mode */ } };
  const venues = m.venuesByHood[h.id] ?? [], marks = m.marks.filter((k) => k.hood === h.id && k.kind !== 'raid' && k.kind !== 'blood');
  const pick = (id: string) => { setPart(undefined); onMark(marked === id ? undefined : id); };
  // with the summary at the side, whatever is picked on the model is brought into view there
  useEffect(() => {
    if (flip !== 'side' || !marked || !hub) return;
    const t = window.setTimeout(() => { const el = side.current?.querySelector(marked.startsWith('v') ? `#venue-${marked.slice(1)}` : marked.startsWith('h') ? `#home-${marked.slice(1).replace(/\W+/g, '-')}` : '.cy-op.picked'); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
    return () => window.clearTimeout(t);
  }, [marked, flip, !!hub]); // eslint-disable-line react-hooks/exhaustive-deps

  const v = marked?.startsWith('v') ? venues.find((x) => `v${x.id}` === marked) : undefined, door = marked?.startsWith('h') ? hub?.block.homes.find((x) => `h${x.key}` === marked) : undefined, mk: MapMark | undefined = marked ? marks.find((x) => x.id === marked) : undefined;
  const chips: { k: Part; l: string; n?: number; tip: string }[] = hub ? [
    { k: 'happening', l: 'Happening', n: marks.length, tip: 'What you have heard is going on here, and what you can do about it.' },
    { k: 'holds', l: 'Who holds it', n: hub.outfits.length, tip: 'Every outfit with a place here or men living here, and how hard it holds the ground.' },
    ...(h.sentiment || h.deeds ? [{ k: 'name' as Part, l: 'Your name', tip: 'What the street makes of your outfit, and what you can do for your name here.' }] : []),
    ...(hub.opps.length ? [{ k: 'enemies' as Part, l: 'Enemies', n: hub.opps.length, tip: 'People living here who hold something against you.' }] : []),
    { k: 'law', l: 'The law', n: hub.law.seats.length || undefined, tip: 'Whoever sits for these streets, whose pocket they are in, and the men who walk the beat.' },
    { k: 'places', l: 'Places', n: venues.length, tip: 'Every place of business here, in a list.' },
    { k: 'homes', l: 'Doors', n: hub.block.homes.length, tip: 'Every front door you could put a name to, in a list.' },
    { k: 'families', l: 'Families', tip: 'The families of note who live here.' },
  ] : [];
  const card = part ? { title: chips.find((c) => c.k === part)?.l ?? '', body: parts(part) } : v ? { title: 'A place of business', body: place(v) } : door ? { title: 'A front door', body: home(door) } : mk ? { title: 'What’s happening', body: <OpBox mk={mk} box={mk.op !== undefined ? m.favours[mk.op] : undefined} picked /> } : undefined;

  return (
    <Sheet size="l" tall className={`nb ${flip}`} kicker={line} title={h.name} onClose={onClose}
      aside={<Seg label="Where the details go" on={flip} set={turn} list={[{ k: 'side', l: 'Summary at the side', tip: 'The model at the left, and everything about these streets in a column at the right. Whatever is picked on the model is found in the column.' }, { k: 'map', l: 'All on the model', tip: 'The model takes the whole window. Every name is written over its door, and whatever is picked opens in a card on the model itself.' }]} />}>
      <div className="nb-model night">
        <Scene h={h} hub={hub} venues={venues} marks={marks} byId={byId} year={m.year} all={flip === 'map'} picked={marked} onPick={pick} />
        {!hub && <p className="nb-wait">Asking around {h.name}…</p>}
        {flip === 'map' && hub && <div className="nb-hud">
          <div className="nb-facts">
            <span><Hover tip="How hard the law is looking at this neighbourhood. It cuts what every place here earns, and when it’s bad enough the raids come.">Heat</Hover> <b className={h.heat > 55 ? 'blood' : ''}>{HEAT(h.heat)}</b></span>
            {h.ears && <span><Hover tip="How well you hold this ground. It decides how much of what goes on here you hear about.">Your hold</Hover> <b>{h.ears.word}</b></span>}
            {h.income !== undefined && <span><Hover tip="What your places here brought in last month.">Takings</Hover> <b>{money(h.income)}</b></span>}
            {h.sentiment && <span><Hover tip="What the street makes of your outfit: how well it likes you, and how much it dreads you.">The street</Hover> <b>{h.sentiment.respect > 30 ? 'respects you' : h.sentiment.respect < -30 ? 'resents you' : h.sentiment.fear > 60 ? 'is afraid of you' : 'is of two minds'}</b></span>}
          </div>
          <div className="nb-chips" role="group" aria-label="What to look at">{chips.map((c) => <button key={c.k} type="button" className="btn" aria-pressed={part === c.k} onClick={() => { onMark(undefined); setPart(part === c.k ? undefined : c.k); }}><Hover className="plain-tip" tip={c.tip}>{c.l}</Hover>{c.n !== undefined && <i>{c.n}</i>}</button>)}</div>
        </div>}
        <div className="nb-key"><span>How to read it</span>{KEY.map((k) => <Hover key={k.word} className="term" tip={<><h5>{k.word}</h5><div>{k.tip}</div></>}>{k.word}</Hover>)}</div>
        {flip === 'map' && card && <aside className="nb-card lit" aria-label={card.title}>
          <header><span>{card.title}</span><button type="button" className="plink" onClick={() => { setPart(undefined); onMark(undefined); }}>Put it away</button></header>
          <div className="nb-card-body cy cy-panel">{card.body}</div>
        </aside>}
      </div>
      {flip === 'side' && <div className="nb-side cy cy-panel" ref={side}>{parts()}{!hub && <Nothing>{`Asking around ${h.name}…`}</Nothing>}</div>}
    </Sheet>
  );
}
