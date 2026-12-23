import type { FactionView, PastFaction } from '../../sim/viewtypes';
import { Fold, Hover, PersonLink } from '../components';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const KIND: Record<string, string> = { young: 'Young men', old_guard: 'Old guard', narcotics: 'The drug money', claimant: 'A claim on the chair', legit: 'Going straight', blood: 'The one passed over' };

const HEARD: Record<number, string> = {
  0: 'You have heard this the way the street hears things: at the club, in the back of a car, from men who were not meant to say.',
  1: 'As a made man you are told the head count, and you know the men of your own crew who are with them.',
  2: 'You sit high enough to be told who is with them and what the leader is really after.',
};

function Faction({ x }: { x: FactionView }) {
  return (
    <div className={`fac${x.ultimatum ? ' hot' : ''}${x.yours ? ' yours' : ''}`}>
      <div className="fac-head">
        <div>
          <div className="stamp">{KIND[x.kind] ?? 'A faction'} · since {x.since}{x.yours ? ' · you are one of them' : ''}</div>
          <h4>{cap(x.label)}</h4>
        </div>
        <Hover tip={<><h5>How you know</h5><div>{HEARD[x.detail]}</div></>}><span className="small muted term">{x.members !== undefined ? `${x.members} men` : x.size}</span></Hover>
      </div>
      <dl className="fac-facts">
        {x.leader && x.kind !== 'claimant' && <><dt>Whose crowd</dt><dd><PersonLink p={x.leader} /></dd></>}
        {x.leader && x.kind === 'claimant' && <><dt>The claimant</dt><dd><PersonLink p={x.leader} /></dd></>}
        <dt>What it is about</dt><dd>{x.why}</dd>
        {x.behind && <><dt>Behind it</dt><dd>{x.behind}</dd></>}
        <dt>What they want</dt><dd>{x.demand ? <>They asked the boss to {x.demand}.</> : <span className="muted">Nothing yet. They have not gone to the boss.</span>}</dd>
        <dt>Where it stands</dt><dd>{x.stage}</dd>
        {x.known.length > 0 && <><dt>{x.detail === 2 ? 'Who is in it' : 'Men you know with them'}</dt><dd>{x.known.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<PersonLink p={p} /></span>)}</dd></>}
      </dl>
      {x.news.length > 0 && (
        <div className="fac-news">
          <div className="org-label">What is being said</div>
          <ul>{x.news.map((n, i) => <li key={i}><span className="when">{n.date}</span><span>{n.text}</span></li>)}</ul>
        </div>
      )}
    </div>
  );
}

/** The factions in the outfit, told the way the player would have heard them, and the ones that have come and gone. */
export function Factions({ list, past }: { list: FactionView[]; past: PastFaction[] }) {
  if (list.length === 0 && past.length === 0) return null;
  const hot = list.filter((x) => x.ultimatum).length;
  return (
    <Fold id="f.factions" title="FACTIONS" aside={list.length ? `${list.length} in the outfit${hot ? `, ${hot} with an ultimatum out` : ''}` : 'none just now'}>
      {list.length === 0 && <p className="ink2">Nobody is organising against the way things are run. Everybody is complaining, which is different, and cheaper.</p>}
      <div className="facs">{list.map((x) => <Faction key={x.id} x={x} />)}</div>
      {past.length > 0 && (
        <>
          <div className="org-label">Lately</div>
          {past.map((p, i) => <div key={i} className="ledger-row"><span className="yr">{p.ended}</span><span>{p.label}, since {p.since}. {p.outcome}</span><span className="sz">over</span></div>)}
        </>
      )}
    </Fold>
  );
}
