import { useEffect, useState, type ReactNode } from 'react';
import type { OrgChart, OrgCrew, OrgMan, OrgView, PersonRef } from '../../sim/viewtypes';
import { Fold, Hover, Loading, PersonLink, T, useNav } from '../components';
import { sim } from '../client';
import { useQuery } from '../hooks';
import { Swatch } from '../citymap';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const short = (name: string) => cap(name.replace(/^the /i, ''));
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Who answers to whom in an outfit: the top of the table, the crews under each capo, and the men with each made man. */
export function Organisation() {
  const [sel, setSel] = useState<number | undefined>(undefined);
  const v = useQuery<OrgView>({ q: 'org', id: sel });
  const [shut, setShut] = useState<Record<string, boolean>>({});
  // a man outside the life has no outfit of his own to look at: start him on the strongest
  useEffect(() => { if (v && !v.chart && sel === undefined && v.choices.length) setSel(v.choices[0].id); }, [v, sel]);
  if (!v) return <Loading what="Drawing up the chart" />;
  const ch = v.chart;
  const pick = (
    <div className="org-pick" role="group" aria-label="Which outfit">
      {v.choices.map((x) => (
        <button key={x.id} type="button" className={`org-opt${x.atWar ? ' war' : ''}`} aria-pressed={ch?.id === x.id} onClick={() => setSel(x.mine ? undefined : x.id)} title={x.atWar ? 'At war with you' : undefined}>
          <Swatch pattern={x.pattern} size={14} />{short(x.name)}{x.mine ? ' (yours)' : ''}
        </button>
      ))}
    </div>
  );
  if (!ch) return <div className="org">{pick}</div>;

  // the few men the underboss and the consigliere keep are drawn in their own boxes, not among the capos' crews
  const crews = ch.crews.filter((k) => !k.picked);
  const few = (seat: string) => ch.crews.find((k) => k.picked === seat);
  const isShut = (k: OrgCrew, i: number) => `${ch.id}.${k.capo.id}` in shut ? shut[`${ch.id}.${k.capo.id}`] : !(k.yours || (i === 0 && crews.length <= 2));
  const setAll = (s: boolean) => setShut(Object.fromEntries(crews.map((k) => [`${ch.id}.${k.capo.id}`, s])));
  const hidden = ch.crews.reduce((n, k) => n + k.hidden, 0) + ch.stray.hidden;
  const c = ch.counts;

  return (
    <div className="org">
      {pick}
      <p className="org-sum">
        <b>{cap(ch.name)}</b>, {ch.kindLabel}: {plural(c.men, 'man', 'men')}, of them {c.capos} <Rank ch={ch} r="capo" many={c.capos !== 1} />, {c.soldiers} <Rank ch={ch} r="soldier" many={c.soldiers !== 1} /> and {c.associates} <Rank ch={ch} r="associate" many={c.associates !== 1} />.
        {ch.conn ? <> Outside it, {plural(ch.conn, 'connected guy')} {ch.conn === 1 ? 'has a post' : 'have posts'} in its places. <T k="connected">Who are they?</T></> : ''}
        {ch.mine ? '' : hidden > 0 ? <> You can put a name to the men at the top and to the capos. Below them, only to the ones you have dealt with, or who have made a name. The rest are counted, not named. <T k="intel">Why?</T></> : ''}
      </p>

      <div className="org-tier"><Node p={ch.boss} stamp={<Rank ch={ch} r="boss" up />} you={ch.you} empty="The chair is empty" /></div>
      {(ch.underboss || ch.consigliere) && (
        <div className={`org-tier${few('underboss') || few('consigliere') ? ' wide' : ''}`}>
          {ch.underboss && <Node p={ch.underboss} stamp={<Rank ch={ch} r="underboss" up />} you={ch.you} few={few('underboss')} />}
          {ch.consigliere && <Node p={ch.consigliere} stamp={<Rank ch={ch} r="consigliere" up />} you={ch.you} few={few('consigliere')} />}
        </div>
      )}

      {crews.length > 0 && (
        <>
          <div className="org-crews-bar">
            <span className="small muted">{plural(crews.length, 'crew')}, the biggest first{ch.mine ? ', yours at the head' : ''}</span>
            <span className="foldbar"><button type="button" className="plink" onClick={() => setAll(true)}>Fold all</button><span aria-hidden="true"> · </span><button type="button" className="plink" onClick={() => setAll(false)}>Open all</button></span>
          </div>
          <div className="org-crews">
            {crews.map((k, i) => <Crew key={k.capo.id} k={k} chart={ch} shut={isShut(k, i)} onToggle={() => setShut({ ...shut, [`${ch.id}.${k.capo.id}`]: !isShut(k, i) })} />)}
          </div>
        </>
      )}

      {(ch.stray.soldiers.length > 0 || ch.stray.associates.length > 0 || ch.stray.hidden > 0) && (
        <div className="org-crews">
          <div className="org-crew">
            <div className="org-crew-head"><span /><div><div className="stamp">No capo</div><div className="nm">Answering to nobody in particular</div></div><span className="small muted">{ch.stray.soldiers.length + ch.stray.associates.length + ch.stray.hidden} men</span></div>
            <div className="org-crew-body">
              <ul className="org-list">{ch.stray.soldiers.map((m) => <li key={m.ref.id}><Man m={m} you={ch.you} /></li>)}{ch.stray.associates.map((m) => <li key={m.ref.id}><Man m={m} you={ch.you} /></li>)}</ul>
              {ch.stray.hidden > 0 && <p className="small muted">and {ch.stray.hidden} more you could not name</p>}
            </div>
          </div>
        </div>
      )}

      {ch.mine && <Chain ch={ch} />}
    </div>
  );
}

/** A rank in this outfit's own words, with a helper that says which seat of a Family it is. */
function Rank({ ch, r, many, up }: { ch: OrgChart; r: string; many?: boolean; up?: boolean }) {
  const t = ch.titles[r];
  if (!t) return <>{r}</>;
  const word = many ? t.many : t.one;
  const std = t.one.toLowerCase() === r;
  const tip = <><h5>{cap(t.one)}</h5><div>{t.note}</div>{!std && <div className="muted">Same seat as the {r === 'consigliere' ? 'consigliere' : r} of a Family.</div>}</>;
  return <Hover tip={tip}>{up ? cap(word) : word}</Hover>;
}

function Node({ p, stamp, you, empty, few }: { p?: PersonRef; stamp: ReactNode; you: number; empty?: string; few?: OrgCrew }) {
  return (
    <div className={`org-node${(p && p.id === you) || few?.yours ? ' you' : ''}`}>
      <div className="stamp">{stamp}{p && p.id === you ? ' · you' : ''}</div>
      <div className="nm">{p ? <PersonLink p={p} /> : <i className="muted">{empty ?? 'nobody'}</i>}</div>
      {p && <div className="small muted">{p.age}{p.kin ? ` · your ${p.kin}` : ''}</div>}
      {few && <Few k={few} you={you} />}
    </div>
  );
}

/** The Button Men or the Bag Men: four at the most, so they are always on show, in the box of the man they answer to. */
function Few({ k, you }: { k: OrgCrew; you: number }) {
  return (
    <div className="org-few">
      <div className="org-few-head"><b className="stamp">{k.picked === 'underboss' ? 'The Button Men' : 'The Bag Men'}</b><span className="small muted">{plural(k.men, 'man', 'men')} · {plural(k.venues, 'place')}</span></div>
      {k.men > 0 && <CrewWords k={k} />}
      {k.soldiers.length + k.loose.length > 0 && <ul className="org-list">{[...k.soldiers, ...k.loose].map((m) => <li key={m.ref.id}><Man m={m} you={you} /></li>)}</ul>}
      {k.hidden > 0 && <p className="small muted org-more">{k.soldiers.length + k.loose.length ? `and ${k.hidden} more` : k.hidden} you could not name</p>}
      {k.open && <p className="small org-open"><b className="cond">{plural(k.open.n, 'place')} open.</b> {k.open.names.length || k.open.you ? `Names up: ${[...(k.open.you ? ['you'] : []), ...k.open.names].join(', ')}.` : 'Nobody has asked yet.'}</p>}
    </div>
  );
}

const SR = (
  <><h5>Sr. associate</h5><div>The associate a soldier leans on: the one with a name on the street who has been longest in the crew. The likeliest to come to the table asking to be made.</div></>
);

function Man({ m, you }: { m: OrgMan; you: number }) {
  const me = m.ref.id === you;
  return (
    <span className="org-man">
      <PersonLink p={m.ref} />
      {me && <b className="otag you">you</b>}
      {m.own && <Hover tip={<><h5>With you</h5><div>Your own man. He comes before anybody else calls, you take a small piece of what he earns, and his trouble is yours.</div></>}><b className="otag mine">with you</b></Hover>}
      {m.yours && <Hover tip={<><h5>Runs with you</h5><div>Comes when you call, without going through the capo.</div></>}><b className="otag mine">runs with you</b></Hover>}
      {m.senior && <Hover tip={SR}><b className="otag">sr. associate</b></Hover>}
    </span>
  );
}

const NAMED = <><h5>What they call themselves</h5><div>A few men who have got close enough to want a name. It is theirs, and it stays with them if somebody else comes to lead them.</div></>;

/** The player's own crew, or his own few: he can say what they are called. */
function NameIt({ name }: { name?: string }) {
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState('');
  const [said, setSaid] = useState('');
  const save = async (n: string) => { setSaid(await sim.command<string>({ c: 'crew_name', name: n })); setOpen(false); nav.refresh(); };
  if (!open) return (
    <p className="small org-name"><button type="button" className="plink" onClick={() => { setVal(name ? cap(name) : ''); setSaid(''); setOpen(true); }}>{name ? 'Change what your men are called' : 'Give your men a name'}</button>{said && <span className="muted" role="status"> {said}</span>}</p>
  );
  return (
    <form className="small org-name" onSubmit={(e) => { e.preventDefault(); if (val.trim()) save(val); }}>
      <input value={val} maxLength={28} autoFocus aria-label="What your men are called" onChange={(e) => setVal(e.target.value)} />
      <button type="submit" className="plink" disabled={!val.trim()}>That's it</button>
      {name && <button type="button" className="plink" onClick={() => save('')}>No name</button>}
      <button type="button" className="plink" onClick={() => setOpen(false)}>Leave it</button>
    </form>
  );
}

/** The word for how tight a crew is, and what it does and what moves it. */
export function TightWord({ t }: { t: { word: string; note: string; n: number } }) {
  const odds = t.n >= 62 ? 'Tight crews work better, by up to four points on the odds of a job they do together.' : t.n <= 38 ? 'Loose crews work worse, by as much as four points off the odds of a job they do together.' : 'A middling crew changes nothing on a job. Tighter helps by up to four points, looser costs as much.';
  return <Hover tip={<><h5>{cap(t.word)}</h5><div>{t.note}</div><div>{odds}</div><div>Work done together and fair splits bring a crew closer. So does a lawyer for a man inside, and standing up for one who was wronged. Men who trust their capo settle higher. Losses, small ends, insults nobody answers, and two men who cannot share a room pull it apart.</div></>}><span className="term">{t.word}</span></Hover>;
}

/** How a crew stands with itself, and what it is known for. */
function CrewWords({ k }: { k: OrgCrew }) {
  if (!k.tight && !k.known) return null;
  return (
    <div className="small ink2">
      {k.tight && <TightWord t={k.tight} />}
      {k.known && <>{k.tight ? ' · ' : ''}<Hover tip={<><h5>Known for it</h5><div>Most of what they have done lately is one kind of work. More of it comes their way and they are better at it, and the police know it too.</div></>}><span className="term">known for {k.known}</span></Hover></>}
    </div>
  );
}

function Crew({ k, chart, shut, onToggle }: { k: OrgCrew; chart: OrgChart; shut: boolean; onToggle: () => void }) {
  const named = k.soldiers.length + k.soldiers.reduce((n, s) => n + s.guys.length, 0) + k.loose.length;
  return (
    <div className={`org-crew${k.yours ? ' yours' : ''}`}>
      <div className="org-crew-head">
        <button type="button" className="org-toggle" aria-expanded={!shut} aria-label={`${shut ? 'Open' : 'Fold'} the crew of ${k.capo.first} ${k.capo.last}`} onClick={onToggle}><i className="chev" aria-hidden="true" /></button>
        <div>
          <div className="stamp">{k.name ? <>{chart.crewNote ? <Hover tip={<><h5>{cap(k.name)}</h5><div>{chart.crewNote}</div></>}>{cap(k.name)}</Hover> : cap(k.name)} · <Rank ch={chart} r="capo" /></> : <Rank ch={chart} r="capo" up />}{k.yours ? ' · your crew' : ''}{k.capo.id === chart.you ? ' · you' : ''}</div>
          <div className="nm"><PersonLink p={k.capo} /></div>
          {k.restless && (
            <div className="small ink2"><Hover tip={<><h5>{k.restless.open ? 'Counting men' : 'Restless'}</h5><div>{k.restless.why}</div><div>{k.restless.open ? 'The other capos are being bid for, by him and by the boss, before anybody goes to war. Money and a promised chair both count.' : 'A capo with bad blood, work that keeps going to another crew, a chair he was passed over for, or no trust in the boss may start talking. A boss who keeps his capos content never hears it.'}</div></>}><span className="term">{k.restless.open ? 'counting men' : 'restless'}</span></Hover></div>
          )}
          <CrewWords k={k} />
        </div>
        <span className="small muted">{plural(k.men, 'man', 'men')} · {plural(k.venues, 'place')}</span>
      </div>
      {k.rename && <NameIt name={k.name} />}
      {!shut && (
        <div className="org-crew-body">
          {k.aim && <p className="org-aim"><b className="cond">This season.</b> {k.aim.line}. <span className="muted">{cap(k.aim.so)}, until {k.aim.until}.</span></p>}
          {k.soldiers.length > 0 && (
            <ul className="org-list">
              {k.soldiers.map((s) => (
                <li key={s.ref.id} className="org-sol">
                  <div className="org-sol-head"><Man m={s} you={chart.you} /><span className="small muted"> · {chart.titles.soldier?.one === 'soldier' ? <T k="made">soldier</T> : <Rank ch={chart} r="soldier" />}{s.name && <> · <Hover tip={NAMED}><span className="term">{cap(s.name)}</span></Hover></>}</span></div>
                  {s.rename && <NameIt name={s.name} />}
                  {s.guys.length > 0 && <ul className="org-guys">{s.guys.map((g) => <li key={g.ref.id}><Man m={g} you={chart.you} /></li>)}</ul>}
                </li>
              ))}
            </ul>
          )}
          {k.loose.length > 0 && (
            <>
              <div className="org-label">{chart.mine ? 'Answering to the capo directly' : 'Associates, with the capo or with a made man you cannot name'}</div>
              <ul className="org-list">{k.loose.map((m) => <li key={m.ref.id}><Man m={m} you={chart.you} /></li>)}</ul>
            </>
          )}
          {k.hidden > 0 && <p className="small muted org-more">{named ? 'and ' : ''}{k.hidden} {named ? 'more ' : ''}you could not name</p>}
          {!named && !k.hidden && <p className="small muted"><i>nobody yet</i></p>}
        </div>
      )}
    </div>
  );
}

/** Who the player answers to, step by step up to the boss, and the men who run with him. */
function Chain({ ch }: { ch: OrgChart }) {
  return (
    <Fold id="f.chain" title="WHO YOU ANSWER TO" aside={ch.line.length ? `${plural(ch.line.length, 'step')} to the boss` : 'nobody'}>
      {ch.line.length === 0 ? (
        <p className="ink2">Nobody stands above you. Everything the outfit does is done in your name, and so is every mistake.</p>
      ) : (
        <ol className="org-chain">
          {ch.line.map((l) => (
            <li key={l.ref.id}>
              <span className="as">{l.as}</span>
              <span className="who"><PersonLink p={l.ref} /></span>
              <span className="small ink2">{l.note}</span>
            </li>
          ))}
        </ol>
      )}
      {ch.own && (
        <>
          <div className="org-label">Your own men, {ch.own.men.length} of {ch.own.max}</div>
          {ch.own.men.length ? (
            <p>{ch.own.men.map((g, i) => <span key={g.id}>{i ? ', ' : ''}<PersonLink p={g} /></span>)}. They come first when you call, and go with you if you are given a crew. Leave one alone too long and somebody else will have him.</p>
          ) : (
            <p className="small muted">Nobody yet. Ask a man to come and work for you, from the top of his page: one with no outfit, or an associate who is with another soldier.</p>
          )}
        </>
      )}
      {ch.hire && ch.hire.length > 0 && (
        <>
          <div className="org-label">Who would come and work for you</div>
          {[true, false].map((yes) => { const xs = ch.hire!.filter((h) => h.yes === yes); return xs.length ? (
            <p key={String(yes)}>{yes ? 'If you asked today: ' : 'After a good evening, or for an envelope: '}{xs.map((h, i) => <span key={h.ref.id}>{i ? ', ' : ''}<PersonLink p={h.ref} />{h.from ? ` (with ${h.from})` : ' (nobody’s man)'}</span>)}.</p>
          ) : null; })}
          <p className="small muted">Ask from the top of his page. Whoever has him now will have to be squared.</p>
        </>
      )}
      <div className="org-label">The men who run with you</div>
      {ch.guys.length ? (
        <p>{ch.guys.map((g, i) => <span key={g.id}>{i ? ', ' : ''}<PersonLink p={g} /></span>)}. They come when you call, without going through the capo.</p>
      ) : (
        <p className="small muted">Nobody yet. Ask someone in the crew to run with you, from their page under The crew, and they will come when you call without the capo having to say so.</p>
      )}
    </Fold>
  );
}
