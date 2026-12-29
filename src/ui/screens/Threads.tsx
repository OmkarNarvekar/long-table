import { useState } from 'react';
import type { ThreadCardView, ThreadsView } from '../../sim/threads/view';
import { Fold, Hover, Loading, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { PlotCard } from './Between';
import { sim } from '../client';

/** The picture on the letter that comes back after a thing is done, by the kind of story. */
const ART: Record<string, string> = { rivalry: 'bars', skirmish: 'alley', bond: 'table', vendetta: 'envelope', plan: 'paper', courting: 'table', oath: 'ring', race: 'stage', place: 'table' };

/** One story, as a card: what it is, how hot, who is in it, the last few things that happened, and what can be done. */
function ThreadCard({ t }: { t: ThreadCardView }) {
  const nav = useNav();
  const [busy, setBusy] = useState(false);
  const act = async (key: string, label: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await sim.command<string>({ c: 'thread', id: t.id, key });
      if (!r) { nav.refresh(); return; }
      nav.letter({ title: label, text: r, art: ART[t.kind] ?? 'table', stamp: t.noun.toUpperCase() });
    } finally { setBusy(false); }
  };
  return (
    <div className={`outfit-card thread${t.heat >= 70 ? ' war' : ''}`}>
      <div className="crew-head"><span>{t.name}</span><span className="muted small">{t.noun !== t.name ? `${t.noun}, ` : ''}since {t.since}</span></div>
      <div className="small ink2">{t.line}</div>
      <div className="small">
        <span className="muted">{t.stage}</span>
        {' · '}
        {t.progress
          ? <><Hover tip="How far along the race is. Five turns: the whisper, who speaks for you, a rival's move, the old man's test, and his choice. A race that stands still for five months is given up.">{t.progress.word}</Hover>
            <span className="op-bar inline"><i style={{ width: `${t.progress.pct}%` }} /></span></>
          : <><Hover tip="How hot it has got">{t.heatWord}</Hover>
            <span className="op-bar inline"><i style={{ width: `${Math.min(100, Math.max(4, t.heat))}%` }} /></span></>}
        {t.waiting && <span className="wtag">a letter is waiting</span>}
      </div>
      {t.people.length > 0 && <div className="small">{t.people.map((p, i) => <span key={p.id}>{i > 0 ? ', ' : ''}<PersonLink p={p} /></span>)}</div>}
      {t.log.length > 0 && (
        <div className="thread-log">
          {t.log.map((l, i) => <div key={i} className="mem"><span className="small ink2">{l.text}</span><span className="wt">{l.when}</span></div>)}
        </div>
      )}
      {t.acts.length > 0 && (
        <div className="actions compact" style={{ marginTop: 6 }}>
          {t.acts.map((a) => (
            <button key={a.key} className="act" disabled={!a.enabled || busy} onClick={() => act(a.key, a.label)} title={a.enabled ? `${a.hint} (${a.hours} ${a.hours === 1 ? 'hour' : 'hours'})` : a.reason}>
              <span className="l">{a.label}</span><span className="h">{a.enabled ? `${a.hint} · ${a.hours}h` : a.reason}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ThreadsScreen() {
  const nav = useNav();
  const v = useQuery<ThreadsView>({ q: 'threads' });
  const [sure, setSure] = useState<number>();
  if (!v) return <Loading what="Reading the room" />;

  const callOff = async (id: number) => {
    if (sure !== id) { setSure(id); return; }
    setSure(undefined);
    const r = await sim.command<string>({ c: 'scheme_off', id });
    nav.refresh();
    if (r) nav.toast(r);
  };
  const plan = async (id: number, name: string) => {
    const r = await sim.command<string>({ c: 'plan', target: id });
    if (!r) { nav.refresh(); return; }
    nav.letter({ title: `A plan against ${name}`, text: r, art: 'paper', stamp: 'THE THREADS' });
  };

  return (
    <div className="threads">
      <h1>The Threads</h1>
      <p className="ink2">Nothing in this city happens once. A slight becomes a grudge, a favour becomes a debt, a grudge becomes a plan. This page keeps hold of the strings: your road up, what you have set moving, the stories you are in, and the ones the club is talking about. A letter will come when one of them needs you. You have {v.hours} {v.hours === 1 ? 'hour' : 'hours'} left today to give them.</p>

      {v.road && (
        <Fold id="t.road" title="YOUR ROAD" aside={v.road.rank}>
          <p className="small ink2">{v.road.headline}</p>
          {v.road.lines.length > 0 && (
            <div className="oath">
              {v.road.lines.map((k) => (
                <div key={k.label} className={`oath-row${k.ok ? ' ok' : ''}`}>
                  <span className="tick" role="img" aria-label={k.ok ? 'done' : 'not yet'}>{k.ok ? '✓' : '·'}</span>
                  <b>{k.label}</b>
                  <span className="small ink2">{k.note}</span>
                </div>
              ))}
            </div>
          )}
          {v.road.notes.map((n, i) => <p key={i} className="small ink2">{n}</p>)}
        </Fold>
      )}

      {v.sagas.map((s) => (
        <Fold key={s.key} id={`t.saga.${s.key}`} title={s.name.toUpperCase()} aside={s.over ? 'it is over' : `since ${s.since}`}>
          <p className="small ink2">{s.line} <Hover tip="A story that runs for years, a letter at a time. What you answer in one decides who turns up in the next, what they think of you, and how it ends. The next letter picks its own month.">How this works</Hover></p>
          <div className="small">
            <Hover tip="What you've been handed so far. It's paid over with each letter, and goes in your own pocket.">Paid to you</Hover> ${s.paid.toLocaleString()}
            {s.monthly > 0 && <> · <Hover tip="What your share comes to in a month. It goes up with your rank, and with what you've put into it.">A month</Hover> about ${s.monthly.toLocaleString()}</>}
            {s.owing > 0 && <> · <Hover tip="What has come in since the last letter. You get it with the next one. Nobody keeps more than a year and a half of it for you.">Put by</Hover> ${s.owing.toLocaleString()}</>}
          </div>
          {s.people.length > 0 && <div className="small"><Hover tip="The people from it who are still about, on your side or not. They remember what you did.">Who's in it</Hover>: {s.people.map((p, i) => <span key={p.id}>{i > 0 ? ', ' : ''}<PersonLink p={p} /></span>)}</div>}
          <div className="thread-log">{s.told.map((l, i) => <div key={i} className="mem"><span className="small ink2">{l.text}</span><span className="wt">{l.when}</span></div>)}</div>
        </Fold>
      ))}

      <Fold id="t.schemes" title="YOUR SCHEMES" aside={v.schemes.length ? `${v.schemes.length} running` : 'none'}>
        {v.schemes.length === 0 && <div className="fogged">You have nothing set moving. Everything good starts with a quiet word. Schemes are started from a man's dossier: a beating, a ruin, a seduction, a skim, worse. One at a time.</div>}
        {v.plots?.map((x) => <PlotCard key={x.id} p={x} />)}
        <div className="grid2">
          {v.schemes.filter((s) => !v.plots?.some((x) => x.id === s.id)).map((s) => (
            <div key={s.id} className="outfit-card">
              <div className="crew-head"><span>{s.label}</span><span className="muted small">since {s.since}</span></div>
              <div className="small">Against <PersonLink p={s.target} /></div>
              <div className="small ink2">{s.why}</div>
              <div className="small">{s.word}<span className="op-bar inline"><i style={{ width: `${Math.max(3, s.progress)}%` }} /></span>{s.ready ? ' It is ready, and waiting on you.' : ''}</div>
              <div className="small muted">{s.risk}</div>
              {s.accomplices.length > 0 && <div className="small">In on it: {s.accomplices.map((p, i) => <span key={p.id}>{i > 0 ? ', ' : ''}<PersonLink p={p} /></span>)}</div>}
              <div className="actions compact" style={{ marginTop: 6 }}>
                <button className="act hard" onClick={() => callOff(s.id)} title="Whatever was said about it stays where it was said">
                  <span className="l">{sure === s.id ? 'Sure? Call it off' : 'Call it off'}</span>
                  <span className="h">{sure === s.id ? 'Press again to end it' : 'End it and send the men home'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </Fold>

      <Fold id="t.mine" title="STORIES YOU ARE IN" aside={v.mine.length ? `${v.mine.length}` : 'none'}>
        {v.mine.length === 0 && <div className="fogged">Nothing is running that touches you directly. It will not stay that way. Be at the club, be useful, make an enemy or a friend, and keep your hat on a hook near the door.</div>}
        <div className="grid2">{v.mine.map((t) => <ThreadCard key={t.id} t={t} />)}</div>
      </Fold>

      <Fold id="t.around" title="TALK IN THE CLUB" aside={v.around.length ? `${v.around.length}` : 'quiet'}>
        {v.around.length === 0 && <div className="fogged">Nothing worth the telling just now.</div>}
        <div className="grid2">{v.around.map((t) => <ThreadCard key={t.id} t={t} />)}</div>
      </Fold>

      {v.plans.length > 0 && (
        <Fold id="t.plans" title="A PLAN AGAINST ANOTHER OUTFIT" aside="from the top of the table" shut>
          <p className="small ink2">A war does not start with a shot. It starts with someone who looks, and then someone who listens, and then a reason. Pick an outfit and the plan begins as a story you carry: a look at them, a man on the inside, allies, a pretext, then the blow or the walk away. Nobody is committed until the last step.</p>
          {v.plans.map((x) => (
            <div key={x.id} className="mem">
              <span>{x.name} <span className="muted small">{x.kind}, {x.weight}{x.war ? ', at war with us' : ''}{x.grudge > 0 ? `, grudge ${x.grudge}` : ''}</span></span>
              <button className="plink" onClick={() => plan(x.id, x.name)}>Begin a plan</button>
            </div>
          ))}
        </Fold>
      )}

      <Fold id="t.closed" title="SETTLED LATELY" aside={v.closed.length ? `${v.closed.length}` : undefined} shut>
        {v.closed.length === 0 && <div className="muted small">Nothing has ended lately.</div>}
        {v.closed.map((x, i) => (
          <div key={i} className="mem"><span>{x.name} <span className="muted small">{x.noun}: {x.outcome}</span>{x.last && <div className="small ink2">{x.last}</div>}</span><span className="wt">{x.when}</span></div>
        ))}
      </Fold>
    </div>
  );
}
