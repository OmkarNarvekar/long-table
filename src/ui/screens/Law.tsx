import { useState } from 'react';
import type { LawView, PrecautionView } from '../../sim/view3';
import type { Choice, DeskView, ForceView } from '../../sim/force/view';
import { Fold, Hover, Loading, money, PersonLink, Portrait, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

/** The picture on the letter that comes back, by what was done. */
const ART: Record<string, string> = {
  'ask:strike': 'piers', 'ask:rectory': 'stage', 'ask:pulpit': 'stage', 'ask:peace': 'table', 'ask:load': 'truck', 'ask:hearing': 'court', 'ask:pardon': 'court', 'ask:evidence': 'court', 'ask:free': 'court', 'ask:print': 'paper', 'ask:kill': 'paper', 'ask:ruin': 'paper', 'move:own': 'stage',
  terms: 'table', give: 'envelope', ask: 'telephone', hunt: 'street', race: 'stage',
  'move:dig': 'car', 'move:squeeze': 'paper', 'move:tale': 'telephone', 'move:moved': 'stage', 'move:ruin': 'paper', 'move:shame': 'street', 'move:hurt': 'alley', 'move:kill': 'alley',
};
const hrs = (n: number) => `${n} ${n === 1 ? 'hour' : 'hours'}`;

/** A list of things that can be done. One that needs a name or a price opens and asks for it. */
export function Choices({ list, seat, title, cmd = 'force' }: { list: Choice[]; seat?: number; title: string; cmd?: 'force' | 'office' }) {
  const nav = useNav();
  const [open, setOpen] = useState<string>();
  const [arg, setArg] = useState<string>();
  const [busy, setBusy] = useState(false);
  const send = async (x: Choice, a?: string, pay?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await sim.command<string>({ c: cmd, key: x.key, seat, arg: a, pay });
      setOpen(undefined); setArg(undefined);
      nav.refresh();
      if (r) nav.letter({ title, text: r, art: ART[x.key] ?? ART[x.key.split(':')[0]] ?? 'envelope', stamp: cmd === 'force' ? 'THE DEPARTMENT' : 'SEATS OF POWER' });
    } finally { setBusy(false); }
  };
  const press = (x: Choice) => {
    if (x.subs?.length || (x.pays?.length ?? 0) > 0) { setOpen(open === x.key ? undefined : x.key); setArg(x.subs?.length === 1 ? x.subs[0].key : undefined); return; }
    void send(x);
  };
  return (
    <div className="choices">
      {list.map((x) => {
        const on = open === x.key, which = !!x.subs?.length && arg === undefined, name = x.subs?.find((s) => s.key === arg)?.label;
        return (
          <div key={x.key} className={`choice${on ? ' on' : ''}${x.hard ? ' hard' : ''}`}>
            <button className="act" disabled={!!x.block || busy} aria-expanded={x.subs || x.pays ? on : undefined} onClick={() => press(x)}>
              <span className="l">{x.label}</span>
              <span className="h">{x.block ?? x.hint}</span>
              {!x.block && <span className="m">{[x.price ? money(x.price) : '', x.odds ?? '', hrs(x.hours)].filter(Boolean).join(' · ')}</span>}
            </button>
            {on && which && <div className="pick"><span className="k">Which?</span>{x.subs!.map((s) => <button key={s.key} className="btn" disabled={busy} onClick={() => (x.pays?.length ? setArg(s.key) : send(x, s.key))}>{s.label}{s.hint && <i>{s.hint}</i>}</button>)}</div>}
            {on && !which && (x.pays?.length
              ? <div className="pick"><span className="k">{name ? `${name}. Paid how?` : 'Paid how?'}</span>{x.pays.map((p) => <button key={p.key} className="btn" disabled={!!p.block || busy} onClick={() => send(x, arg, p.key)}>{p.label}{p.block && <i>{p.block}</i>}</button>)}</div>
              : <div className="pick"><button className="btn" disabled={busy} onClick={() => send(x, arg)}>{name}</button></div>)}
          </div>
        );
      })}
    </div>
  );
}

/** One policeman with a desk: what he takes, what he wants, and the four things that can be done about him. */
export function Desk({ d, cmd = 'force', tone = '' }: { d: Omit<DeskView, 'sideKey'>; cmd?: 'force' | 'office'; tone?: string }) {
  const [tab, setTab] = useState<string>();
  const g = d.groups.find((x) => x.key === tab);
  return (
    <article className={`desk${tone}`} id={`desk-${d.id}`}>
      <header>
        {d.who && <Portrait p={d.who} size={52} />}
        <div>
          <div className="t">{d.house}{d.home && <span className="tag">your street</span>}</div>
          <div className="n">{d.who ? <PersonLink p={d.who} /> : 'Nobody'}</div>
          <div className="small muted">{d.side}{d.area ? ` · ${d.area}` : ''}</div>
        </div>
      </header>
      {d.quirk && <p className="quirk">{d.quirk}</p>}
      <dl>
        {d.places && <div><dt>Yours</dt><dd>{d.places}</dd></div>}
        {d.rows.map((r) => <div key={r.k} className={r.tone}><dt>{r.k}</dt><dd>{r.v}</dd></div>)}
      </dl>
      {d.trust && <div className="trust"><span className="op-bar"><i style={{ width: `${Math.max(3, d.trust.n)}%` }} /></span><span className="small">{d.trust.word}</span></div>}
      {d.notes.map((n, i) => <div key={i} className="small note">{n}</div>)}
      {d.groups.length > 0 && (
        <div className="desk-tabs">
          {d.groups.map((x) => <button key={x.key} className={`btn${tab === x.key ? ' primary' : ''}${x.key === 'move' ? ' against' : ''}`} aria-expanded={tab === x.key} onClick={() => setTab(tab === x.key ? undefined : x.key)}>{x.label}</button>)}
        </div>
      )}
      {g && <Choices key={g.key} list={g.choices} seat={d.id} title={d.called} cmd={cmd} />}
    </article>
  );
}

/** The part of the page that is about them. */
function Force({ f }: { f: ForceView }) {
  return (
    <>
      <div className="dept">
        <div className="count"><b>{f.size.men}</b><span>policemen</span></div>
        <div className="count us"><b>{f.size.yours}</b><span>{f.size.name}</span></div>
        <p>They have a boss, and captains with ground of their own, and about <b>{f.size.pad}</b> a month goes up their stairs. You can hit them. You can't beat them. They're the biggest outfit in the city, and they were here first.</p>
      </div>
      {f.shut && <div className="notice">{f.shut}</div>}
      {f.left && <div className="notice calm">{f.left}</div>}
      {f.stand && (
        <div className="stand">
          <div className="rungs" role="img" aria-label={f.stand.rungs[f.stand.rung]}>{f.stand.rungs.map((r, i) => <span key={r} className={i === f.stand!.rung ? 'on' : i < f.stand!.rung ? 'past' : ''}>{r}</span>)}</div>
          <p>{f.stand.line} {f.stand.calm}{f.stand.sore ? ` ${f.stand.sore}` : ''}</p>
        </div>
      )}
      {f.squad && <div className="notice law-notice">{f.squad}</div>}
      {f.hunt && (
        <Fold id="dept.hunt" tone="blood" title="A DEAD POLICEMAN" aside={f.hunt.since}>
          <div className="case you"><b className="cond big">{f.hunt.title}</b><div>{f.hunt.line} {f.hunt.raids}</div></div>
          {f.hunt.choices.length > 0 && <Choices list={f.hunt.choices} title="The dead policeman" />}
        </Fold>
      )}
      {f.race && (
        <Fold id="dept.race" tone="law" title="WHO GETS THE CHAIR" aside={`${f.race.days} days`}>
          <p className="small ink2">{f.race.line}{f.race.no ? ` ${f.race.no}` : ''}</p>
          {f.race.men.map((x) => (
            <article key={x.id} className={`desk runner${x.yours ? ' yours' : ''}`}>
              <header><Portrait p={x.who} size={44} /><div><div className="n"><PersonLink p={x.who} />{x.yours && <span className="tag blood">yours</span>}</div><div className="small muted">{x.called}, {x.side}</div></div><b className="pct">{x.chance}%</b></header>
              <span className="op-bar"><i style={{ width: `${x.chance}%` }} /></span>
              <div className="small">{x.money}.</div>
              {x.choices.length > 0 && <Choices list={x.choices} title={x.called} />}
            </article>
          ))}
        </Fold>
      )}
      {f.ground.length > 0 && <Fold id="dept.ground" title="YOUR PRECINCTS" aside={`${f.ground.length}`}><div className="desks">{f.ground.map((d) => <Desk key={d.id} d={d} />)}</div></Fold>}
      <Fold id="dept.down" title="DOWNTOWN" aside={f.chair?.called}>
        {f.chair && <p className="small ink2">{f.chair.line}</p>}
        <div className="sides">
          {f.sides.map((s) => <div key={s.key} className={f.chair?.side === s.key ? 'on' : ''}><b>{s.name}</b><span className="pips" aria-label={`${s.n} desks`}>{Array.from({ length: s.n }, (_, i) => <i key={i} />)}{!s.n && <span className="small muted">no desks</span>}</span><span className="small muted">{s.lives}</span></div>)}
        </div>
        <div className="desks">{f.downtown.map((d) => <Desk key={d.id} d={d} />)}</div>
      </Fold>
    </>
  );
}

export function LawScreen() {
  const nav = useNav();
  const v = useQuery<LawView>({ q: 'law' });
  const f = useQuery<ForceView>({ q: 'force' });
  if (!v || !f) return <Loading what="Reading the case files" />;
  const toggle = async (p: PrecautionView) => {
    const r = await sim.command<string>({ c: 'precaution', key: p.key, on: !p.on });
    if (r) nav.toast(r);
    nav.refresh();
  };
  return (
    <div className="law-screen">
      <h1>The Department</h1>
      <Force f={f} />
      {v.trouble.length > 0 && v.trouble.map((t, i) => <div key={i} className="notice">{t}</div>)}

      <Fold id="dept.files" title="OPEN FILES" aside={v.cases.length ? `${v.cases.length}` : 'none'}>
        <div className="ledger-top heats">
          <div className="big-number"><span className="k"><Hover tip="How much the law is looking at you.">Your heat</Hover></span><span className="v">{v.heat}</span><span className="small muted">{v.heatWord}</span></div>
          {v.outfitHeat !== undefined && <div className="big-number"><span className="k"><Hover tip="How much the law is looking at your whole outfit, not only at you.">Your outfit's heat</Hover></span><span className="v">{v.outfitHeat}</span></div>}
          <div className="big-number"><span className="k"><Hover tip="How loud the city and the papers are about the killing. Furious means every killing is front-page news.">The city's outrage</Hover></span><span className="v">{v.outrage}</span><span className="small muted">{v.outrageWord}</span></div>
          {v.cover.map((c) => <div key={c.label} className="big-number"><span className="k">{c.label}</span><span className="v cover-word">{c.word}</span></div>)}
        </div>
        {(v.reform || v.fed) && <div className="notice law-notice">{[v.reform, v.fed].filter(Boolean).join(' ')}</div>}
        {v.cases.length === 0 && <div className="fogged">No investigation your people know about. Ask your lawyer, and then ask the lawyer's lawyer.</div>}
        {v.cases.map((c) => (
          <div key={c.id} className={`case${c.you ? ' you' : ''}`}>
            <div className="case-head">
              <span className="cond"><b>{c.agency}</b>{c.enterprise && <span className="tag law">enterprise case</span>}{c.you && <span className="tag blood">you are in it</span>}</span>
              <span className="muted small">opened {c.started} · {c.phase}</span>
            </div>
            <div className="small">{c.why}{c.lead && <> Led by <PersonLink p={c.lead} />.</>}</div>
            {c.targets.length > 0 && <div className="small">Looking at: {c.targets.map((t, i) => <span key={t.id}>{i ? ', ' : ''}<PersonLink p={t} /></span>)}</div>}
            <div className="small muted">{c.sources ? `${c.sources} ${c.sources === 1 ? 'source' : 'sources'} talking` : 'no sources yet'}{c.wiretap ? `. ${c.wiretap}` : ''}{c.trial ? `. Trial ${c.trial}` : ''}</div>
            {c.strength && <div className="small blood">{c.strength}</div>}
            {c.defendants.length > 0 && (
              <div className="defs small">
                {c.defendants.map((d) => (
                  <div key={d.ref.id}><PersonLink p={d.ref} />: {d.charge}{d.verdict ? `, ${d.verdict}${d.years ? `, ${d.years} ${d.years === 1 ? 'year' : 'years'}` : ''}` : ''}</div>
                ))}
              </div>
            )}
          </div>
        ))}
      </Fold>

      <Fold id="dept.head" title="KEEPING YOUR HEAD DOWN" aside={`${v.precautions.filter((p) => p.on).length || 'nothing'} in place`} shut>
        <p className="small muted">Paid by the month, kept until you let them go.</p>
        <div className="precs">
          {v.precautions.map((p) => (
            <div key={p.key} className={`prec${p.on ? ' on' : ''}`}>
              <div className="top"><span className="l">{p.label}</span><span className="price">{money(p.price)} a month</span></div>
              <div className="h">{p.blurb}</div>
              <div className="fx small">{p.effect}</div>
              <div className="foot">
                {p.on && <span className="tag law">in place</span>}
                {!p.enabled && !p.on && <span className="muted small">{p.reason}</span>}
                {(p.enabled || p.on) && <button className={`btn${p.on ? '' : ' primary'}`} onClick={() => toggle(p)}>{p.on ? 'Let it go' : 'Take it on'}</button>}
              </div>
            </div>
          ))}
        </div>
      </Fold>

      {(f.log.length > 0 || f.wall.length > 0) && (
        <Fold id="dept.log" title="WHAT YOU'VE HEARD" aside={f.log[0]?.when} shut>
          {f.log.map((l, i) => <div key={i} className="mem"><span className="small">{l.text}</span><span className="wt">{l.when}</span></div>)}
          {f.wall.length > 0 && <><div className="tab-label"><span>THE WALL AT HEADQUARTERS</span></div>{f.wall.map((l, i) => <div key={i} className="mem"><span className="small">{l.text}</span><span className="wt">{l.when}</span></div>)}</>}
        </Fold>
      )}
      {f.rest.length > 0 && (
        <Fold id="dept.rest" title="THE OTHER PRECINCTS" aside={`${f.rest.length}`} shut>
          {f.rest.map((r) => <div key={r.id} className="mem"><span><b className="cond">{r.house}</b> {r.who ? <PersonLink p={r.who} /> : 'nobody'} <span className="muted small">{r.side}</span></span><span className="wt">{r.area}</span></div>)}
        </Fold>
      )}
      <Fold id="dept.rats" title="RATS" aside={v.rats.length ? `${v.rats.length}` : 'none found out, yet'} shut>
        {v.rats.map((r) => <div key={r.ref.id} className="mem"><span><PersonLink p={r.ref} /> <span className="muted small">{r.outfit}</span></span><span className="wt">{r.status}</span></div>)}
      </Fold>
      <Fold id="dept.heads" title="HEADLINES" aside={v.scandals.length ? `${v.scandals.length}` : 'nothing the city is angry about'} shut>
        {v.scandals.map((s, i) => <div key={i} className="clip"><div className="when"><span>{s.date}</span></div>{s.text}</div>)}
      </Fold>
    </div>
  );
}
