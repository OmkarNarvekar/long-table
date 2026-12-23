import { useState } from 'react';
import { HERITAGE_LABEL } from '../../sim/data/names';
import type { Heritage } from '../../sim/types';
import type { ActionView, Dossier, FeelingView, MemoryView } from '../../sim/viewtypes';
import type { FeelingKey } from '../../sim/types';
import { DeadList, Fold, FoldAll, Hover, Loading, Meter, money, PersonLink, Portrait, T, TradeRow, TraitChip, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Clip } from './Chronicle';
import { actionArt } from '../art';

const DOSSIER_FOLDS = ['d.stories', 'd.rep', 'd.character', 'd.feel.them', 'd.feel.you', 'd.killed', 'd.grudges', 'd.friends', 'd.rivalry', 'd.bonds', 'd.assoc', 'd.secrets', 'd.book', 'd.act.kind', 'd.act.hard', 'd.act.scheme', 'd.act.home', 'd.act.crew', 'd.act.family', 'd.why', 'd.family', 'd.record'];
const FEEL_LABEL: Record<FeelingKey, string> = { affection: 'Affection', respect: 'Respect', fear: 'Fear', trust: 'Trust' };
const SKILL_LABEL: Record<string, string> = { nerve: 'Nerve', cunning: 'Cunning', acumen: 'Acumen', presence: 'Presence', discretion: 'Discretion' };
const SKILL_DESC: Record<string, string> = {
  nerve: 'Violence, intimidation, holding up under pressure.', cunning: 'Schemes, lies, spotting lies, reading a room.',
  acumen: 'Running rackets, laundering, negotiating money.', presence: 'Command, persuasion, how a room goes quiet.',
  discretion: 'Staying off paper, keeping secrets, the heat they draw.',
};
const ACT_LABEL: Record<string, string> = {
  befriend: 'spent time with', favour: 'did a favour for', gift: 'sent money to', insult: 'insulted', slap: 'humiliated', threaten: 'threatened',
  plot_beating: 'began planning a beating of', plot_murder: 'began planning the murder of', plot_ruin: 'began working to ruin', dig: 'dug into the affairs of',
  seduce: 'set out to seduce', skim: 'began skimming from', reconcile: 'reached out to make peace with', call_in: 'called in a debt from', ask_favour: 'asked a favour of', press: 'kept the old grievance alive against',
};

export function DossierScreen({ id }: { id?: number }) {
  const nav = useNav();
  const pid = id ?? sim.latest?.player?.id;
  const d = useQuery<Dossier>(pid !== undefined ? { q: 'dossier', id: pid } : null);
  if (pid === undefined) return <div className="empty">Choose someone to read about.</div>;
  if (!d) return <Loading />;
  const p = d.ref;
  const you = sim.latest?.player?.id === p.id;
  return (
    <div className="file">
      <div className="side">
        <Portrait p={p} size={220} />
        {d.likeness && <div className="likeness">{d.likeness}</div>}
        <div className="type">FILE NO. {String(p.id).padStart(5, '0')} · {(HERITAGE_LABEL[p.heritage as Heritage] ?? p.heritage).toUpperCase()}</div>
        <dl className="facts">
          <dt>Age</dt><dd>{p.alive ? p.age : `died ${p.died}`}</dd>
          <dt>House</dt><dd><button className="plink" onClick={() => nav.go('house', p.houseId)}>{p.house}</button></dd>
          <dt>Place</dt><dd>{p.role}</dd>
          {d.outfit && <><dt>Outfit</dt><dd>{d.outfit}</dd></>}
          <dt>Lives in</dt><dd>{d.hood}</dd>
          {p.kin && <><dt>To you</dt><dd>your {p.kin}</dd></>}
          <dt><T k="standing">Standing</T></dt><dd>{p.standing}</dd>
          {d.knows && <><dt>Has on you</dt><dd>{d.knows.list}<br /><span className={`small ${d.knows.tongue === 'talks' ? 'blood' : 'muted'}`}>{p.first} {d.knows.word}</span></dd></>}
          {d.wealth !== undefined && <><dt>Money</dt><dd>{money(d.wealth)}</dd></>}
          {d.health !== undefined && <><dt>Health</dt><dd>{d.health}</dd></>}
        </dl>
        <div>
          <Fold id="d.rep" title="REPUTATION">
          <Meter label="Honour" value={d.rep.honour} tip="Keeps their word. Built from what people saw and heard." />
          <Meter label="Menace" value={d.rep.menace} tip="How frightening the street finds them." />
          <Meter label="Generosity" value={d.rep.generosity} tip="Paid funerals, Christmas turkeys, envelopes." />
          <Meter label="Cunning" value={d.rep.cunning} tip="A reputation for schemes that worked." />
          </Fold>
        </div>
        <IntelNote d={d} />
      </div>

      <div>
        <div className="name">
          {p.nick && <div className="nick">“{p.nick}”</div>}
          <h1>{p.first} {p.last}{p.tie && <span className={`tie ${p.tie}`} style={{ fontSize: '.4em' }}>your {p.tie}</span>}</h1>
          <p className="ink2" style={{ marginTop: 8 }}>{d.bio}</p>
        </div>

        <FoldAll ids={DOSSIER_FOLDS} />
        {(d.scheme || (d.stories && d.stories.length > 0)) && (
          <Fold id="d.stories" title={you ? 'THE STORIES YOU ARE IN' : 'WHAT IS RUNNING BETWEEN YOU'} aside={`${(d.stories?.length ?? 0) + (d.scheme ? 1 : 0)}`}>
            {d.scheme && (
              <div className="mem">
                <span><b>Your scheme:</b> {d.scheme.label}. <span className="ink2">{d.scheme.word.charAt(0).toUpperCase() + d.scheme.word.slice(1)}. {d.scheme.risk.charAt(0).toUpperCase() + d.scheme.risk.slice(1)}.</span></span>
                <button className="plink" onClick={() => nav.go('threads')}>The Threads</button>
              </div>
            )}
            {d.stories?.map((x) => (
              <div key={x.id} className="mem">
                <span><b>{x.name}</b> <span className="muted small">{x.noun !== x.name ? `${x.noun}, ` : ''}{x.heat}</span><div className="small ink2">{x.line}</div></span>
                <button className="plink" onClick={() => nav.go('threads')}>{x.mine ? 'Yours' : 'See'}</button>
              </div>
            ))}
          </Fold>
        )}
        <Fold id="d.character" title="CHARACTER" aside={d.hiddenTraits > 0 ? `${d.hiddenTraits} trait${d.hiddenTraits > 1 ? 's' : ''} unknown` : undefined}>
        {d.knownFor && <>
          <h4 className="who-h">What {you ? 'you can' : p.sex === 'm' ? 'he can' : 'she can'} do <span className="muted small">the trades jobs ask for</span></h4>
          {d.knownFor.length === 0 && <p className="muted small">Nothing in particular.</p>}
          {d.knownFor.map((k) => <TradeRow key={k.role} k={k} />)}
          {d.course && <p className="small ink2">{d.course}</p>}
        </>}
        {d.traits.length + d.hiddenTraits > 0 && <h4 className="who-h">What {you ? 'you are' : p.sex === 'm' ? 'he is' : 'she is'} like, and why</h4>}
        {d.traits.map((t) => (
          <div key={t.key} className="trait-row">
            <TraitChip k={t.key} />
            <span><span className="small">{t.does || t.desc}</span>{t.from && <span className="muted small"> · {t.from}</span>}</span>
          </div>
        ))}
        {d.hiddenTraits > 0 && <p className="muted small">{d.hiddenTraits === 1 ? 'One more thing' : `${d.hiddenTraits} more things`} about {p.sex === 'm' ? 'him' : 'her'} you do not know yet. <T k="intel">Why?</T></p>}
        {(d.skills || d.skillWords) && (
          <div style={{ marginTop: 10 }}>
            {Object.keys(SKILL_LABEL).map((k) => d.skills
              ? <Meter key={k} label={SKILL_LABEL[k]} value={d.skills![k as keyof typeof d.skills]} min={0} max={20} tip={SKILL_DESC[k]} />
              : <div key={k} className="meter"><span className="lab">{SKILL_LABEL[k]}</span><span className="small ink2"><i>{d.skillWords![k as keyof typeof d.skillWords]}</i></span><span /></div>)}
          </div>
        )}
        {d.ahead && d.ahead.length > 0 && <>
          <h4 className="who-h">What could change you</h4>
          {d.ahead.map((x) => (
            <div key={x.cause} className="ahead-row small"><span>{x.cause}</span><span className="muted">{x.now >= x.of ? 'any day now' : x.of > 1 ? (x.of > 1000 ? `${money(x.now)} of ${money(x.of)}` : `${x.now} of ${x.of}`) : 'not yet'}</span><span className="ink2">{x.to.join(', or ')}</span></div>
          ))}
          <p className="muted small">When one of these comes, you get a letter and you choose which way it takes you.</p>
        </>}
        {(d.ambition || d.fear) && <p className="small" style={{ marginTop: 8 }}>{d.ambition && <><b className="cond">Ambition.</b> {d.ambition}. </>}{d.fear && <><b className="cond">Fears.</b> {d.fear}.</>}</p>}
        </Fold>

        {!you && d.towardYou && <FeelingBlock title="WHAT THEY FEEL ABOUT YOU" f={d.towardYou} />}
        {!you && !d.towardYou && <><div className="tab-label"><span>WHAT THEY FEEL ABOUT YOU</span></div><div className="fogged">You have no one close enough to {p.sex === 'm' ? 'him' : 'her'} to know what {p.sex === 'm' ? 'he' : 'she'} remembers about you. <T k="intel">Why?</T></div></>}
        {!you && d.youToward && <FeelingBlock title="WHAT YOU FEEL ABOUT THEM" f={d.youToward} you />}

        {d.nemesis && <><div className="tab-label"><span><T k="nemesis">NEMESIS</T></span></div><p><PersonLink p={d.nemesis.who} />, since {d.nemesis.since}.</p></>}
        {d.nemesisOf && <><div className="tab-label"><span>SWORN AGAINST {you ? 'YOU' : p.sex === 'm' ? 'HIM' : 'HER'}</span></div><p className="blood">{d.nemesisOf.map((n, i) => <span key={n.id}>{i > 0 && ', '}<PersonLink p={n} /></span>)}</p></>}

        {d.killed && d.killed.length > 0 && (
          <Fold id="d.killed" title={you ? 'WHO YOU HAVE KILLED' : `WHO ${p.sex === 'm' ? 'HE' : 'SHE'} HAS KILLED`} aside={`${d.killed.length}`}>
            <DeadList rows={d.killed} />
            {d.killedWith && d.killedWith.length > 0 && <><h4 className="who-h">{you ? 'And the ones you stood by for' : 'And the ones present when others did it'}</h4><DeadList rows={d.killedWith} /></>}
          </Fold>
        )}

        {d.grudges && d.grudges.length > 0 && <>
          <Fold id="d.grudges" title={`KNOWN RIVALS AND ENEMIES · WHAT ${you ? 'YOU CARRY' : p.sex === 'm' ? 'HE CARRIES' : 'SHE CARRIES'}`} aside={<T k="grudge">grudge · rival · nemesis</T>}>
          {d.grudges.map((g) => <div key={g.who.id} className="mem wound"><span><PersonLink p={g.who} /> <span className="muted small">{g.level}{g.quarrel ? ` · a ${g.quarrel} between them` : ''}</span><br /><span className="small ink2">{g.line}</span></span><span className="wt">{g.hatred}</span></div>)}
          </Fold>
        </>}
        {d.friends && d.friends.length > 0 && <>
          <Fold id="d.friends" title={`FRIENDS · ${you ? 'YOUR' : p.sex === 'm' ? 'HIS' : 'HER'} SWORN FRIENDS`} aside={<T k="friend">{d.friends.length} of 4</T>}>
          {d.friends.map((b) => <div key={b.who.id} className="mem bond"><span><PersonLink p={b.who} /><br /><span className="small ink2">{b.line ?? `${p.first} and ${b.who.first} have given each other their word.`}</span></span></div>)}
          </Fold>
        </>}
        {d.rivalry && d.rivalry.length > 0 && <>
          <Fold id="d.rivalry" title={`RIVALS · NAMED, NOT ONLY DISLIKED`} aside={<T k="rival">{d.rivalry.length} of 2</T>}>
          {d.rivalry.map((b) => <div key={b.who.id} className="mem wound"><span><PersonLink p={b.who} /><br /><span className="small ink2">{b.line ?? `${p.first} and ${b.who.first} are known to be rivals.`}</span></span></div>)}
          </Fold>
        </>}
        {d.bonds && d.bonds.length > 0 && <>
          <Fold id="d.bonds" title="WARMLY REGARDED · NOT SWORN FRIENDS" aside={`${d.bonds.length}`}>
          {d.bonds.map((b) => <div key={b.who.id} className="mem bond"><span><PersonLink p={b.who} />{b.quarrel && <span className="muted small"> · a {b.quarrel} between them</span>}<br /><span className="small ink2">{b.line ?? `${p.first} is easy in ${b.who.first}'s company, and it has been noticed.`}</span></span><span className="wt">{b.affection}</span></div>)}
          </Fold>
        </>}
        {d.associates && d.associates.length > 0 && <>
          <Fold id="d.assoc" title="KNOWN ASSOCIATES" aside={`${d.associates.length}`}>
          <p>{d.associates.map((a, i) => <span key={a.who.id}>{i > 0 && ' · '}<span className="muted small">{a.rel}</span> <PersonLink p={a.who} /></span>)}</p>
          </Fold>
        </>}

        {d.secrets && d.secrets.length > 0 && <>
          <Fold id="d.secrets" title="SECRETS IN YOUR POSSESSION">
          {d.secrets.map((s, i) => <p key={i} className="small"><span className="type blood">{s.kind.toUpperCase().replace('_', ' ')}</span> {secretLine(s.kind, p.first)}{s.about ? <> · <PersonLink p={s.about} /></> : null} <span className="muted">({s.year})</span></p>)}
          </Fold>
        </>}

        {d.favours.length > 0 && <>
          <Fold id="d.book" title={<T k="favour">THE BOOK</T>}>
          {d.favours.map((f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.direction === 'owes_you' ? 'Owes your house: ' : 'Your house owes: '}{f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>)}
          </Fold>
        </>}

        {!you && d.actions.length > 0 && <Actions d={d} />}

        {d.why && d.why.length > 0 && <>
          <Fold id="d.why" title={`WHY DID ${p.sex === 'm' ? 'HE' : 'SHE'} DO THAT?`} aside={you ? undefined : 'from your sources'}>
          {d.why.map((w, i) => (
            <div key={i} className="why"><span className="muted">{w.month} {w.year}.</span> <b>{p.first} {ACT_LABEL[w.act] ?? w.act}</b> {w.target && <PersonLink p={w.target} />}. <span className="small ink2">{w.why.join('; ')}.</span></div>
          ))}
          </Fold>
        </>}

        <Fold id="d.family" title="FAMILY">
        <p>{d.family.map((f, i) => <span key={f.who.id + f.rel}>{i > 0 && ' · '}<span className="muted small">{f.rel}</span> <PersonLink p={f.who} /></span>)}</p>
        </Fold>

        {d.chronicle.length > 0 && <>
          <Fold id="d.record" title="IN THE RECORD">
          {d.chronicle.slice(0, 12).map((e) => <Clip key={e.id} e={e} />)}
          </Fold>
        </>}
      </div>
    </div>
  );
}

function IntelNote({ d }: { d: Dossier }) {
  const lvl = ['Only what the street knows', 'An acquaintance', 'Well informed', 'An open book'][d.intel];
  return <div className="small muted"><T k="intel">What you know</T>: {lvl}{d.intelSource && d.intel === 2 ? `, through ${d.intelSource}` : ''}.</div>;
}

function FeelingBlock({ title, f, you }: { title: string; f: FeelingView; you?: boolean }) {
  return (
    <Fold id={you ? 'd.feel.you' : 'd.feel.them'} title={title} aside={<><T k="loyalty">loyalty</T> {f.loyalty}{f.hostility !== 'none' ? ` · ${f.hostility}` : ''}</>}>
      <div className="feelings">
        {(['affection', 'respect', 'fear', 'trust'] as FeelingKey[]).map((k) => (
          <Hover key={k} as="div" className="feel" tip={() => <FeelingTip k={k} f={f} />}>
            <div className="k"><T k={k}>{FEEL_LABEL[k]}</T></div>
            <div className={`v ${f.value[k] < 0 ? 'neg' : ''}`}>{f.value[k] > 0 ? '+' : ''}{f.value[k]}</div>
            <div className="w">{f.word[k]}</div>
          </Hover>
        ))}
      </div>
      {f.memories.length > 0 && <div style={{ marginTop: 6 }}>{f.memories.slice(0, 6).map((m) => <MemoryRow key={m.id} m={m} you={you} />)}</div>}
    </Fold>
  );
}

function FeelingTip({ k, f }: { k: FeelingKey; f: FeelingView }) {
  const rows = f.memories.filter((m) => m.contrib[k]).sort((a, b) => Math.abs(b.contrib[k]!) - Math.abs(a.contrib[k]!)).slice(0, 8);
  return (
    <>
      <h5>{FEEL_LABEL[k]}: {f.value[k]}</h5>
      <div className="row"><span>Kinship, temperament, reputation</span><b>{f.base[k] > 0 ? '+' : ''}{f.base[k]}</b></div>
      {rows.map((m) => <div key={m.id} className="row"><span>{m.line}</span><b className={m.contrib[k]! < 0 ? 'blood' : ''}>{m.contrib[k]! > 0 ? '+' : ''}{m.contrib[k]}</b></div>)}
    </>
  );
}

function MemoryRow({ m, you }: { m: MemoryView; you?: boolean }) {
  const kinds: Record<string, string> = { wound: 'wound', debt: 'debt', betrayal: 'betrayal', humiliation: 'humiliation', bond: 'bond' };
  return (
    <div className={`mem ${m.kind}`}>
      <span>{m.line}{m.told > 0 && <span className="heard"> Retold {m.told} {m.told === 1 ? 'time' : 'times'}.</span>}</span>
      <span className="wt">{kinds[m.kind] ? <T k={kinds[m.kind]}>{m.kind}</T> : m.kind} {m.weight}</span>
    </div>
  );
  void you;
}

const GROUP_STAMP: Record<ActionView['group'], string> = { kind: 'KINDNESS AND DEBT', hard: 'PRESSURE', scheme: 'A SCHEME', family: 'THE FAMILY', home: 'AT HOME', crew: 'THE CREW' };

function Actions({ d }: { d: Dossier }) {
  const nav = useNav();
  const groups: [ActionView['group'], string][] = [['home', 'AT HOME'], ['crew', 'THE CREW'], ['kind', 'KINDNESS AND DEBT'], ['hard', 'PRESSURE'], ['scheme', 'SCHEMES'], ['family', 'FAMILY']];
  const hours = sim.latest?.player?.ap ?? 0;
  const run = async (a: ActionView, opt?: string) => {
    const r = await sim.command<{ ok: boolean; text: string } | string>({ c: 'act', key: a.key, target: d.ref.id, opt });
    const res = typeof r === 'string' ? { ok: true, text: r } : r;
    if (!res || !res.text) { nav.refresh(); return; }
    if (!res.ok) { nav.toast(res.text); nav.refresh(); return; }
    const o = a.opts?.find((x) => x.key === opt);
    nav.letter({ title: o ? o.label : a.label, text: res.text, art: actionArt(a.key, opt), stamp: GROUP_STAMP[a.group] });
  };
  return (
    <>
      <div className="hours-line">
        <span><b>{hours}</b> of {sim.latest?.player?.apMax ?? 6} hours left today</span>
        {d.freeEvening && <span className="muted">{d.freeEvening}</span>}
      </div>
      {groups.map(([g, label]) => {
        const list = d.actions.filter((a) => a.group === g);
        if (!list.length) return null;
        return (
          <Fold key={g} id={`d.act.${g}`} title={label}>
            <div className="verbs">
              {list.map((a) => (a.opts?.length ? <VerbCard key={a.key} a={a} run={run} /> : (
                <div key={a.key} className={`verb ${a.group}${a.enabled ? '' : ' off'}`}>
                  <div className="l">{a.label}</div>
                  <div className="h">{a.enabled ? a.hint : a.reason}</div>
                  <div className="foot"><span className="stat">{a.hours ? `${a.hours}h` : ''}</span><button className="btn" disabled={!a.enabled} onClick={() => run(a)}>Do it</button></div>
                </div>
              )))}
            </div>
          </Fold>
        );
      })}
    </>
  );
}

function VerbCard({ a, run }: { a: ActionView; run: (a: ActionView, opt?: string) => void }) {
  const opts = a.opts!;
  const [pick, setPick] = useState<string>(a.def ?? opts[0].key);
  const o = opts.find((x) => x.key === pick) ?? opts.find((x) => x.key === a.def) ?? opts[0];
  return (
    <div className={`verb ${a.group}${a.enabled ? '' : ' off'}`}>
      <div className="l">{a.label}</div>
      <div className="h">{a.hint}</div>
      {opts.length > 1 ? (
        <select value={o.key} onChange={(e) => setPick(e.target.value)} aria-label={`How: ${a.label}`}>
          {opts.map((x) => <option key={x.key} value={x.key}>{x.label}{x.enabled ? (x.odds ? `  · ${x.odds}` : '') : '  · not now'}</option>)}
        </select>
      ) : <div className="only">{o.label}</div>}
      <div className={`oh${o.enabled ? '' : ' why'}`}>{o.enabled ? o.hint : o.reason}</div>
      <div className="foot">
        <span className="stat">{o.stat}</span>
        {o.enabled && o.odds && <span className="odds" title={o.oddsN !== undefined ? `About ${o.oddsN} in 100` : 'How they are likely to take it'}>{o.odds}</span>}
        <button className="btn" disabled={!o.enabled} onClick={() => run(a, o.key)}>Do it</button>
      </div>
    </div>
  );
}

function secretLine(kind: string, first: string) {
  switch (kind) {
    case 'affair': return `${first} is carrying on with someone.`;
    case 'skim': return `${first} has been skimming.`;
    case 'body': return `${first} knows where a body is buried.`;
    case 'debt': return `${first} owes money to the wrong people.`;
    case 'romance': return `${first} has been seeing someone in secret.`;
    default: return `${first} is hiding something.`;
  }
}
