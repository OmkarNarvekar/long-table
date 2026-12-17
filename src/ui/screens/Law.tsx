import type { LawView, PrecautionView } from '../../sim/view3';
import { Loading, money, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

export function LawScreen() {
  const nav = useNav();
  const v = useQuery<LawView>({ q: 'law' });
  if (!v) return <Loading what="Reading the case files" />;
  const toggle = async (p: PrecautionView) => {
    const r = await sim.command<string>({ c: 'precaution', key: p.key, on: !p.on });
    if (r) nav.toast(r);
    nav.refresh();
  };
  return (
    <div className="law-screen">
      <h1>The Law</h1>
      <p className="ink2">What the other side knows, as far as your people can tell: the investigations open against your outfit and your friends, the men who turned, the headlines that made the city angry. The police see heat. The newspapers see outrage. The federal men, once they come, see an enterprise.</p>
      <div className="ledger-top">
        <div className="big-number"><span className="k">Your heat</span><span className="v">{v.heat}</span><span className="small muted">{v.heatWord}</span></div>
        {v.outfitHeat !== undefined && <div className="big-number"><span className="k">Your outfit's heat</span><span className="v">{v.outfitHeat}</span></div>}
        <div className="big-number"><span className="k">The city's outrage</span><span className="v">{v.outrage}</span><span className="small muted">{v.outrageWord}</span></div>
        {v.cover.map((c) => <div key={c.label} className="big-number"><span className="k">{c.label}</span><span className="v cover-word">{c.word}</span></div>)}
      </div>
      {(v.reform || v.fed) && <div className="notice law-notice">{[v.reform, v.fed].filter(Boolean).join(' ')}</div>}
      {v.trouble.length > 0 && v.trouble.map((t, i) => <div key={i} className="notice">{t}</div>)}

      <div className="tab-label"><span>KEEPING YOUR HEAD DOWN</span><span>paid by the month, kept until you let them go</span></div>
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

      <div className="tab-label"><span>OPEN FILES</span><span>{v.cases.length ? 'what your sources can see' : ''}</span></div>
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

      <div className="columns">
        <div>
          <div className="tab-label"><span>RATS</span></div>
          {v.rats.length === 0 && <div className="muted small">None found out. Yet.</div>}
          {v.rats.map((r) => <div key={r.ref.id} className="mem"><span><PersonLink p={r.ref} /> <span className="muted small">{r.outfit}</span></span><span className="wt">{r.status}</span></div>)}
        </div>
        <div>
          <div className="tab-label"><span>HEADLINES</span></div>
          {v.scandals.length === 0 && <div className="muted small">Nothing the city is angry about.</div>}
          {v.scandals.map((s, i) => <div key={i} className="clip"><div className="when"><span>{s.date}</span></div>{s.text}</div>)}
        </div>
      </div>
    </div>
  );
}
