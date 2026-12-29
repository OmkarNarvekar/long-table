// The Annex, on the page about the law: who comes to see you, what they owe you, what they've written, and what you have on them.
import type { annexView } from '../../../sim/v2/annex/annex';
import { Acts, Card, count, Log, W, type Refs } from '../bits';

export function Annex({ v, refs }: { v: NonNullable<ReturnType<typeof annexView>>; refs: Refs }) {
  return (
    <>
      <div className="tab-label"><span><W k="annex">THE ANNEX</W></span></div>
      <div className="columns"><div>
        <Card p={refs[v.who]} refs={refs} top={`Since ${v.since}`} line={v.alive ? v.stands : 'There\'s nobody at that number any more'} rows={[
          { k: <W k="annexdoor">Doors they owe you</W>, v: v.owed ? count(v.owed, 'door') : 'None' }, ...(v.did ? [{ k: 'Things you\'ve done for them', v: String(v.did) }] : []),
        ]} />
        <Acts list={v.acts} refs={refs} art="piers" />
      </div><div>
        <div className="small muted"><W k="annexfile">What they've written</W></div>
        <Log rows={v.file.map((l) => ({ t: `${l.y}. ${l.t}` }))} />
        {v.on.length > 0 && <><div className="small muted"><W k="annexon">What you have on them</W></div><Log rows={v.on.map((l) => ({ t: `${l.y}. ${l.t}` }))} /></>}
      </div></div>
    </>
  );
}
