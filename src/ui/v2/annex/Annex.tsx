// The Annex, on the page about the law: two rooms, the one who comes to see you, what they've written about you, and what you've written about them.
import type { annexView } from '../../../sim/v2/annex/annex';
import { Acts, Card, count, Log, W, type Refs } from '../bits';
import { Rooms, type RoomsView } from './Rooms';

const lines = (xs: { y: number; t: string }[]) => xs.map((l) => ({ t: `${l.y}. ${l.t}` }));
export function Annex({ v, refs }: { v: NonNullable<ReturnType<typeof annexView>>; refs: Refs }) {
  return (
    <>
      <div className="tab-label"><span><W k="annex">THE ANNEX</W></span></div>
      <Rooms v={v.rooms as RoomsView} />
      <p className="ax-whose"><W k="annexwhose">{v.whose}</W></p>
      <div className="columns"><div>
        <Card p={refs[v.who]} refs={refs} top={`Since ${v.since}`} line={v.alive ? v.stands : 'There\'s nobody at that number any more'} rows={[
          { k: <W k="annexdoor">Doors they owe you</W>, v: v.owed ? count(v.owed, 'door') : 'None' }, ...(v.did ? [{ k: 'Things you\'ve done for them', v: String(v.did) }] : []),
          { k: <W k="annexknows">Who knows</W>, v: v.knows.length ? v.knows.map((id) => refs[id]?.first ?? '').filter(Boolean).join(', ') : 'Nobody' },
        ]} />
        <Acts list={v.acts} refs={refs} art="piers" />
      </div><div>
        <div className="small muted"><W k="annexfile">What they've written</W></div>
        <Log rows={lines(v.file)} />
        {v.mine && <><div className="small muted"><W k="annexmine">What you've written</W></div><Log rows={lines(v.mine)} /></>}
        {v.on.length > 0 && <><div className="small muted"><W k="annexon">What you have on them</W></div><Log rows={lines(v.on)} /></>}
      </div></div>
    </>
  );
}
