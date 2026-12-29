import { useState } from 'react';
import type { LawView, PrecautionView } from '../../sim/view3';
import type { CoolOffer, CoolScope } from '../../sim/coolheat';
import type { ChainView } from '../../sim/chainview';
import type { Choice, DeskView, ForceView } from '../../sim/force/view';
import type { Caller } from '../../sim/office/calls';
import { Fold, Hover, Loading, money, PersonLink, Portrait, setFolds, T, useNav, WhosIn } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

/** The picture on the letter that comes back, by what was done. */
const ART: Record<string, string> = {
  care: 'bars', guard: 'bars', 'give:go': 'bars', 'give:rent': 'door', 'give:call': 'door', 'give:best': 'court', 'give:local': 'court', 'give:bail': 'court', 'give:board': 'court', 'give:appeal': 'court',
  'ask:strike': 'piers', 'ask:rectory': 'stage', 'ask:pulpit': 'stage', 'ask:peace': 'table', 'ask:load': 'truck', 'ask:hearing': 'court', 'ask:pardon': 'court', 'ask:evidence': 'court', 'ask:free': 'court', 'ask:print': 'paper', 'ask:kill': 'paper', 'ask:ruin': 'paper', 'move:own': 'stage',
  bonus: 'envelope', drink: 'bar', teach: 'table', warn: 'alley', pit: 'bar', home: 'door', 'ask.beat': 'envelope', 'ask.talk': 'street',
  terms: 'table', give: 'envelope', ask: 'telephone', hunt: 'street', race: 'stage',
  'move:dig': 'car', 'move:squeeze': 'paper', 'move:tale': 'telephone', 'move:moved': 'stage', 'move:ruin': 'paper', 'move:shame': 'street', 'move:hurt': 'alley', 'move:kill': 'alley',
};
const hrs = (n: number) => `${n} ${n === 1 ? 'hour' : 'hours'}`;

type Cmd = 'force' | 'office' | 'yard' | 'racket' | 'corner';
const STAMP: Record<Cmd, string> = { force: 'THE DEPARTMENT', office: 'SEATS OF POWER', yard: 'THE YARD', racket: 'THE CORNER', corner: 'THE CORNER' };
const WANTS: Record<Cmd, string> = { force: 'wantsarrest', office: 'wantsoffice', yard: 'wantsman', racket: 'wantsracket', corner: 'wantscorner' };
/** Where a card is on the page. A man inside and a seat can have the same number. */
const deskId = (id: number, man?: boolean) => `${man ? 'man' : 'desk'}-${id}`;

/** A list of things that can be done. One that needs a name or a price opens and asks for it. */
export function Choices({ list, seat, title, cmd = 'force' }: { list: Choice[]; seat?: number; title: string; cmd?: Cmd }) {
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
      if (r) nav.letter({ title, text: r, art: ART[x.key] ?? ART[x.key.split(':')[0]] ?? (cmd === 'racket' || cmd === 'corner' ? 'bar' : 'envelope'), stamp: STAMP[cmd] });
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
              {!x.block && <span className="m">{[x.price ? money(x.price) : '', x.odds ?? '', x.hours || (cmd !== 'racket' && cmd !== 'corner') ? hrs(x.hours) : ''].filter(Boolean).join(' · ')}</span>}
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

const Tie = ({ tie }: { tie?: string }) => (tie ? <span className={`tag${tie.startsWith('you owe') ? ' blood' : ' law'}`}>{tie}</span> : null);
/** Who on this page is waiting on the player. A name opens the section his card is in and goes to it. */
export function Callers({ id, list, fold }: { id: string; list: Caller[]; fold: (x: Caller) => string }) {
  if (!list.length) return null;
  const goTo = (x: Caller) => { setFolds([fold(x)], false); window.setTimeout(() => document.getElementById(deskId(x.seat, x.man))?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); };
  return (
    <Fold id={id} title="WHO WANTS SOMETHING" tone={list.some((x) => x.soon) ? 'blood' : undefined} aside={`${list.length}`}>
      <p className="small muted"><T k="calls">Waiting on you</T>. The same number stands beside the page's name.</p>
      {list.map((x) => <div key={deskId(x.seat, x.man)} className="mem"><span><button className="plink" onClick={() => goTo(x)}>{x.who}</button>: <span className="small">{x.text}</span><Tie tie={x.tie} /></span><span className={`wt${x.soon ? ' blood' : ''}`}>{x.due ? `by ${x.due}` : x.soon ? 'this month' : ''}</span></div>)}
    </Fold>
  );
}

/** One policeman with a desk: what he takes, what he wants, and the four things that can be done about him. */
export function Desk({ d, cmd = 'force', tone = '' }: { d: Omit<DeskView, 'sideKey'>; cmd?: Cmd; tone?: string }) {
  const [tab, setTab] = useState<string>();
  const g = d.groups.find((x) => x.key === tab);
  return (
    <article className={`desk${tone}${d.flag ? ' calling' : ''}`} id={deskId(d.id, cmd === 'yard')}>
      <header>
        {d.who && <Portrait p={d.who} size={52} />}
        <div>
          <div className="t">{d.house}{d.home && <span className="tag">your street</span>}</div>
          <div className="n">{d.who ? <PersonLink p={d.who} /> : 'Nobody'}</div>
          <div className="small muted">{d.side}{d.area ? ` · ${d.area}` : ''}</div>
        </div>
      </header>
      {d.flag && <div className={`desk-flag${d.flag.soon ? ' soon' : ''}`}><b><T k={WANTS[cmd]}>Wants</T></b><span>{d.flag.text}{d.flag.due ? `, by ${d.flag.due}` : ''}<Tie tie={d.flag.tie} /></span></div>}
      {d.quirk && <p className="quirk">{d.quirk}</p>}
      <WhosIn cast={d.cast} />
      <dl>
        {d.places && <div><dt>Yours</dt><dd>{d.places}</dd></div>}
        {d.rows.map((r) => <div key={r.k} className={r.tone}><dt>{r.tip ? <Hover tip={r.tip}><span>{r.k}</span></Hover> : r.k}</dt><dd>{r.v}</dd></div>)}
      </dl>
      {d.trust && <div className="trust"><span className="op-bar"><i style={{ width: `${Math.max(3, d.trust.n)}%` }} /></span><span className="small">{d.trust.tip ? <Hover tip={d.trust.tip}><span>{d.trust.word}</span></Hover> : d.trust.word}</span></div>}
      {d.notes.map((n, i) => <div key={i} className="small note">{n}</div>)}
      {d.groups.length > 0 && (
        <div className="desk-tabs">
          {d.groups.map((x) => <button key={x.key} className={`btn${tab === x.key ? ' primary' : ''}${x.key === 'move' ? ' against' : ''}${x.key === 'give' && d.flag ? ' seeto' : ''}`} aria-expanded={tab === x.key} onClick={() => setTab(tab === x.key ? undefined : x.key)}>{x.key === 'give' && d.flag ? 'See to it' : x.label}</button>)}
        </div>
      )}
      {g && <Choices key={g.key} list={g.choices} seat={d.id} title={d.called} cmd={cmd} />}
    </article>
  );
}

/** Whose word it was: the man the player's orders go through, who could name him, and how far up they have asked. */
function Chain({ v }: { v: ChainView }) {
  const nav = useNav();
  const [picking, setPicking] = useState(false);
  const hand = async (id?: number) => { const r = await sim.command<string>({ c: 'hand', id }); setPicking(false); if (r) nav.toast(r); nav.refresh(); };
  if (!v.rank && !v.names.length && !v.you.length && !v.trails.length && !v.carrying && !v.carries.length) return null;
  const asking = v.trails.filter((t) => !t.over).length;
  return (
    <Fold id="dept.chain" title="WHOSE WORD IT WAS" tone={asking ? 'blood' : undefined} aside={asking ? 'they are asking' : v.names.length ? `${v.names.length} could name you` : 'nobody could name you'}>
      {v.trails.map((t, i) => (
        <div key={i} className={`case${t.over ? '' : ' you'}`}>
          <div className="cond"><b><T k="chain">Up the chain</T>: {t.what}</b></div>
          <div className="chain-path">{t.path.map((p, k) => <span key={p.ref.id}>{k > 0 && <i aria-hidden="true">told by</i>}{p.you ? <b>you</b> : <PersonLink p={p.ref} />}{p.spoke && <span className="tag blood">talked</span>}</span>)}</div>
          <div className="small">{t.line}</div>
        </div>
      ))}
      {v.rank && (
        <div className="hand-row">
          <div><span className="small-caps"><T k="righthand">Right hand</T></span> {v.hand ? <><PersonLink p={v.hand.ref} /> <span className="small muted">since {v.hand.since}, <T k="muddle">{v.hand.muddle} in 100 passed on wrong</T></span></> : <span>Nobody. You give your orders yourself. <span className="small muted">{v.want}</span></span>}</div>
          <div className="foot">
            {v.hand && <button className="btn" onClick={() => void hand()}>Do without</button>}
            {v.could.length > 0 && <button className="btn" aria-expanded={picking} onClick={() => setPicking(!picking)}>{v.hand ? 'Change him' : 'Name one'}</button>}
          </div>
          {picking && <div className="hand-pick">{v.could.map((p) => <button key={p.ref.id} className="act" onClick={() => void hand(p.ref.id)}><span className="l">{p.ref.name}</span><span className="h">{p.note}</span></button>)}</div>}
        </div>
      )}
      {v.carrying && <p className="small">You carry the word of <PersonLink p={v.carrying} />. You are his <T k="righthand">right hand</T>.</p>}
      {v.names.length > 0 && <div className="tab-label"><span><T k="cannameyou">Who can name you</T></span></div>}
      {v.names.map((r) => <div key={r.ref.id} className="mem"><span><PersonLink p={r.ref} />{r.note && <span className="tag">{r.note}</span>} <span className="small ink2">{r.list}</span></span><span className={`wt${r.bad ? ' blood' : ''}`}>{r.word}</span></div>)}
      {v.you.length > 0 && <div className="tab-label"><span><Hover tip="The men who gave you the word for something. If the law ever turns you, these are the names they want.">Whom you can name</Hover></span></div>}
      {v.you.map((r) => <div key={r.ref.id} className="mem"><span><PersonLink p={r.ref} /> <span className="small ink2">{r.list}</span></span></div>)}
      {v.carries.length > 0 && <div className="tab-label"><span><T k="carrying">Doing your years</T></span></div>}
      {v.carries.map((r) => <div key={r.ref.id} className="mem"><span><PersonLink p={r.ref} /> <span className="small ink2">{r.what}, until {r.until}</span></span><span className={`wt${r.missed ? ' blood' : ''}`}>{money(r.pay)} a month{r.missed ? `, ${r.missed} missed` : ''}</span></div>)}
    </Fold>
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
  const cool = async (x: CoolOffer) => {
    const r = await sim.command<string>({ c: 'cool', key: x.key, target: x.target });
    if (r) nav.toast(r);
    nav.refresh();
  };
  const SCOPE: Record<CoolScope, [string, string]> = {
    you: ['YOU', 'Your own heat: what the law knows of you, the man.'],
    outfit: ['THE OUTFIT', 'The outfit\'s heat: what the law knows of all of you together. It feeds the crackdowns.'],
    place: ['PLACES', 'A place\'s heat cuts what it earns and, above 45, closes it.'],
    hood: ['NEIGHBOURHOODS', 'A neighbourhood\'s heat cuts what every place in it earns, and above 55 brings raids.'],
  };
  const hot = v.heat >= 20 || (v.outfitHeat ?? 0) >= 20;
  return (
    <div className="law-screen">
      <h1>The Department</h1>
      <Callers id="dept.wants" list={f.wants} fold={() => 'dept.ground'} />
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

      <Chain v={v.chain} />

      <Fold id="dept.fire" title="PUTTING OUT THE FIRE" aside={v.cool.length ? `${v.cool.filter((x) => x.enabled).length} you can do now` : 'nothing to do'} shut={!hot}>
        <p className="small muted">Heat fades by itself, and the retainers below speed it up. These work now and are paid once. They are not cheap, the ones that lean on a policeman can go wrong, and each can be done only now and again.</p>
        {(['you', 'outfit', 'place', 'hood'] as CoolScope[]).map((sc) => {
          const list = v.cool.filter((x) => x.scope === sc);
          if (!list.length) return null;
          return (
            <div key={sc}>
              <div className="tab-label"><span><Hover tip={SCOPE[sc][1]}>{SCOPE[sc][0]}</Hover></span></div>
              <div className="precs">
                {list.map((x) => (
                  <div key={`${x.key}:${x.target ?? ''}`} className="prec">
                    <div className="top"><span className="l">{x.label}</span><span className="price">{x.cost ? money(x.cost) : 'no cost'}</span></div>
                    <div className="h">{x.hint}</div>
                    <div className="fx small"><Hover tip={x.odds >= 1 ? 'It cannot go wrong.' : 'The chance it works. A friend in the seats of the Department raises it. When it fails, the money is gone.'}>{x.odds >= 1 ? 'Certain' : `${Math.round(x.odds * 100)} in 100`}</Hover></div>
                    <div className="foot">
                      {!x.enabled && <span className="muted small">{x.reason}</span>}
                      <button className="btn primary" disabled={!x.enabled} onClick={() => cool(x)}>Do it</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {!v.cool.length && <div className="fogged">Nobody is looking hard enough to be worth paying.</div>}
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
