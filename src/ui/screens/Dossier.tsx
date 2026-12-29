import { HERITAGE_LABEL } from '../../sim/data/names';
import type { Heritage } from '../../sim/types';
import type { Dossier, FeelingView, MemoryView } from '../../sim/viewtypes';
import type { FeelingKey } from '../../sim/types';
import { DeadList, FrameLine, LookLine, Fold, FoldAll, Hover, Loading, Meter, money, PersonLink, PlaceLink, HoodLink, Portrait, T, TradeRow, TraitChip, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Clip } from './Chronicle';
import { Between, Mine } from './Between';

const DOSSIER_FOLDS = ['d.stories', 'd.rep', 'd.character', 'd.feel.them', 'd.feel.you', 'd.killed', 'd.grudges', 'd.friends', 'd.rivalry', 'd.bonds', 'd.assoc', 'd.secrets', 'd.career', 'd.sly', 'd.book', 'd.words', 'd.why', 'd.family', 'd.record'];
const FEEL_LABEL: Record<FeelingKey, string> = { affection: 'Affection', respect: 'Respect', fear: 'Fear', trust: 'Trust' };
const SKILL_LABEL: Record<string, string> = { nerve: 'Nerve', cunning: 'Cunning', acumen: 'Acumen', presence: 'Presence', discretion: 'Discretion' };
const WHERE = ' Born with some; traits add or take away; each step in the matching trade adds a point (0 to 20).';
const SKILL_DESC: Record<string, string> = {
  nerve: 'Violence and holding up under pressure. Does: decides who fronts a move on a place and whether a place is held when someone moves on it, shakedowns, and the odds on rough jobs.' + WHERE,
  cunning: 'Schemes, lies and reading a room. Does: the odds on takeovers and scams, how well plots stay hidden, and spotting a liar. It does not change what a place earns.' + WHERE,
  acumen: 'Head for money. Does: sets how many places he can mind (1 to 4, one more per rank) and how much each brings in (60% to 155% of usual). Also helps fence stolen goods.' + WHERE,
  presence: 'Command and persuasion. Does: helps in takeovers and sit-downs, and counts toward who is picked for promotion. It does not change what a place earns.' + WHERE,
  discretion: 'Staying off paper and keeping quiet. Does: the heat his places draw (about 25% less at the top, 25% more at the bottom), and how likely a lookout or door man is to talk.' + WHERE,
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
        <FrameLine p={p} />
        {!you && <LookLine p={p} />}
        {d.likeness && <div className="likeness">{d.likeness}</div>}
        <div className="type">FILE NO. {String(p.id).padStart(5, '0')} · {(HERITAGE_LABEL[p.heritage as Heritage] ?? p.heritage).toUpperCase()}</div>
        <dl className="facts">
          <dt>Age</dt><dd>{p.alive ? p.age : `died ${p.died}`}</dd>
          <dt>House</dt><dd><button className="plink" onClick={() => nav.go('house', p.houseId)}>{p.house}</button></dd>
          <dt>Place</dt><dd>{p.role}</dd>
          {d.outfit && <><dt><T k="outfit">Outfit</T></dt><dd>{d.outfit}</dd></>}
          <dt>{p.alive ? 'Lives in' : 'Lived in'}</dt><dd><HoodLink name={d.hood} /></dd>
          {p.kin && <><dt>To you</dt><dd>your {p.kin}</dd></>}
          <dt><T k="standing">Standing</T></dt><dd>{p.standing}</dd>
          {d.hand?.by && <><dt><T k="righthand">Right hand</T></dt><dd><PersonLink p={d.hand.by} /></dd></>}
          {d.hand?.of && <><dt><T k="righthand">Carries the word of</T></dt><dd><PersonLink p={d.hand.of} /></dd></>}
          {d.knows && <><dt><T k="cannameyou">Has on you</T></dt><dd>{d.knows.list}<br /><span className={`small ${d.knows.tongue === 'talks' ? 'blood' : 'muted'}`}>{p.first} {d.knows.word}</span></dd></>}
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

        {d.seat && (
          <div className="seat-name">
            <h4 className="who-h">{you ? 'What your name is worth' : `What people say about ${p.sex === 'm' ? 'him' : 'her'}`}</h4>
            <Meter label="Feared" value={d.seat.word} tip="How frightened people are. It goes up when a threat is kept and down when one is not. It is a name, so it can be wrong." />
            <p className="small">{d.seat.said}{d.seat.truth && <b> {d.seat.truth}</b>}</p>
            {d.seat.behind && <p className="small">{d.seat.behind}</p>}
            <p className="small ink2">{d.seat.last}</p>
            {d.seat.you && <p className="small blood">{d.seat.you}</p>}
            {d.seat.powers && <p className="small muted">{d.seat.powers}</p>}
          </div>
        )}
        {d.picked && <p className="small"><b>{d.picked}</b></p>}
        {d.crewed && <p className="small">{d.crewed}</p>}
        {d.frozen && <p className="small blood">{d.frozen}</p>}
        {!you && d.between && <Between d={d} />}
        {you && d.mine && <Mine d={d} />}

        <FoldAll ids={DOSSIER_FOLDS} />
        {!you && d.towardYou && <FeelingBlock title={`WHAT ${p.sex === 'm' ? 'HE' : 'SHE'} ${p.alive ? 'FEELS' : 'FELT'} ABOUT YOU`} f={d.towardYou} />}
        {!you && !d.towardYou && p.alive && <><div className="tab-label"><span>{p.sex === 'm' ? 'WHAT HE FEELS ABOUT YOU' : 'WHAT SHE FEELS ABOUT YOU'}</span></div><div className="fogged">You have no one close enough to {p.sex === 'm' ? 'him' : 'her'} to know what {p.sex === 'm' ? 'he' : 'she'} remembers about you. <T k="intel">Why?</T></div></>}
        {!you && d.youToward && <FeelingBlock title={p.sex === 'm' ? 'WHAT YOU FEEL ABOUT HIM' : 'WHAT YOU FEEL ABOUT HER'} f={d.youToward} you />}
        {((d.scheme && !d.between?.plot) || (d.stories && d.stories.length > 0)) && (
          <Fold id="d.stories" title={you ? 'THE STORIES YOU ARE IN' : 'WHAT IS RUNNING BETWEEN YOU'} aside={`${(d.stories?.length ?? 0) + (d.scheme && !d.between?.plot ? 1 : 0)}`}>
            {d.scheme && !d.between?.plot && (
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
          <h4 className="who-h">What {you ? 'you' : p.sex === 'm' ? 'he' : 'she'} {p.alive ? 'can' : 'could'} do <span className="muted small">the trades jobs ask for</span></h4>
          {d.knownFor.length === 0 && <p className="muted small">Nothing in particular.</p>}
          {d.knownFor.map((k) => <TradeRow key={k.role} k={k} />)}
          {d.course && <p className="small ink2">{d.course}</p>}
        </>}
        {d.traits.length + d.hiddenTraits > 0 && <h4 className="who-h"><T k="nature">What {you ? 'you' : p.sex === 'm' ? 'he' : 'she'} {!p.alive ? 'was' : you ? 'are' : 'is'} like, and why</T></h4>}
        {d.traits.map((t) => (
          <div key={t.key} className="trait-row">
            <TraitChip k={t.key} />
            <span><span className="small">{t.does || t.desc}</span>{t.from && <span className="muted small"> · {t.from}</span>}</span>
          </div>
        ))}
        {d.hiddenTraits > 0 && <p className="muted small">{d.hiddenTraits === 1 ? 'One more thing' : `${d.hiddenTraits} more things`} about {p.sex === 'm' ? 'him' : 'her'} you do not know yet. <T k="intel">Why?</T> <T k="mask">Some men hide it.</T></p>}
        {(d.skills || d.skillWords) && (
          <div style={{ marginTop: 10 }}>
            {Object.keys(SKILL_LABEL).map((k) => d.skills
              ? <Meter key={k} label={SKILL_LABEL[k]} value={d.skills![k as keyof typeof d.skills]} min={0} max={20} tip={SKILL_DESC[k]} />
              : <div key={k} className="meter"><span className="lab">{SKILL_LABEL[k]}</span><span className="small ink2"><i>{d.skillWords![k as keyof typeof d.skillWords]}</i></span><span /></div>)}
          </div>
        )}
        {d.runs && (d.runs.places.length > 0 || d.runs.cap > 0) && <>
          <h4 className="who-h"><T k="rackets">Places and rackets</T></h4>
          {d.runs.places.length === 0 ? <p className="small muted">Minds no place.</p> : d.runs.places.map((x) => (
            <div key={x.id} className="ahead-row small">
              <span><Hover tip={x.why ?? x.name}><b>{x.name}</b></Hover> <PlaceLink hood={x.hoodId} venue={{ id: x.id, name: x.name, hood: x.hoodId, hoodName: x.hood, kind: '', street: x.street }}>(on the map)</PlaceLink>{x.racketLabel ? ` · ${x.racketLabel}` : ' · no racket'} · <HoodLink name={x.hood} /></span>
              <span className="muted">{x.earned !== undefined ? `${money(x.earned)} last month` : ''}</span>
            </div>
          ))}
          <p className="muted small"><T k="acumen">{d.runs.line}</T> {d.runs.places.length >= d.runs.cap ? 'He has all he can carry.' : `Room for ${d.runs.cap - d.runs.places.length} more.`}</p>
        </>}
        {d.ahead && d.ahead.length > 0 && <>
          <h4 className="who-h">What could change you</h4>
          {d.ahead.map((x) => (
            <div key={x.cause} className="ahead-row small"><span>{x.cause}</span><span className="muted">{x.now >= x.of ? 'any day now' : x.of > 1 ? (x.of > 1000 ? `${money(x.now)} of ${money(x.of)}` : `${x.now} of ${x.of}`) : 'not yet'}</span><span className="ink2">{x.to.join(', or ')}</span></div>
          ))}
          <p className="muted small">When one of these comes, you get a letter and you choose which way it takes you.</p>
        </>}
        {(d.ambition || d.fear) && <p className="small" style={{ marginTop: 8 }}>{d.ambition && <><b className="cond">Ambition.</b> {d.ambition}. </>}{d.fear && <><b className="cond">{p.alive ? 'Fears' : 'Feared'}.</b> {d.fear}.</>}</p>}
        </Fold>

        {d.nemesis && <><div className="tab-label"><span><T k="nemesis">NEMESIS</T></span></div><p><PersonLink p={d.nemesis.who} />, since {d.nemesis.since}.</p></>}
        {d.nemesisOf && <><div className="tab-label"><span>SWORN AGAINST {you ? 'YOU' : p.sex === 'm' ? 'HIM' : 'HER'}</span></div><p className="blood">{d.nemesisOf.map((n, i) => <span key={n.id}>{i > 0 && ', '}<PersonLink p={n} /></span>)}</p></>}

        {d.killed && d.killed.length > 0 && (
          <Fold id="d.killed" title={you ? 'WHO YOU HAVE KILLED' : `WHO ${p.sex === 'm' ? 'HE' : 'SHE'} HAS KILLED`} aside={`${d.killed.length}`}>
            <DeadList rows={d.killed} />
            {d.killedWith && d.killedWith.length > 0 && <><h4 className="who-h">{you ? 'And the ones you stood by for' : 'And the ones present when others did it'}</h4><DeadList rows={d.killedWith} /></>}
          </Fold>
        )}

        {d.grudges && d.grudges.length > 0 && <>
          <Fold id="d.grudges" title={`KNOWN RIVALS AND ENEMIES · WHAT ${you ? 'YOU CARRY' : `${p.sex === 'm' ? 'HE' : 'SHE'} ${p.alive ? 'CARRIES' : 'CARRIED'}`}`} aside={<T k="grudge">grudge · rival · nemesis</T>}>
          {d.grudges.map((g) => <div key={g.who.id} className="mem wound"><span><PersonLink p={g.who} /> <span className="muted small">{g.level}{g.quarrel ? ` · a ${g.quarrel} between them` : ''}</span><br /><span className="small ink2">{g.help && g.line ? <Hover tip={g.help}><span className="term">{g.line}</span></Hover> : g.line}</span></span><span className="wt">{g.hatred}</span></div>)}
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

        {d.career && d.career.length > 0 && <>
          <Fold id="d.career" title="CAREER" aside={<T k="career">how {p.sex === 'm' ? 'he' : 'she'} got where {p.sex === 'm' ? 'he' : 'she'} is</T>}>
          {d.career.map((x, i) => <p key={i} className="small"><span className="muted">{x.year ? `${x.year}.` : 'Earlier.'}</span> <b>{x.what}.</b> {x.known ? x.why : <T k="careerGap">{x.why}</T>}</p>)}
          </Fold>
        </>}

        {d.sly && d.sly.length > 0 && <>
          <Fold id="d.sly" title={`HOW ${p.sex === 'm' ? 'HE' : 'SHE'} GETS ON`} aside={<T k="sly">behind other men's backs</T>}>
          {d.sly.map((x, i) => <p key={i} className="small"><span className="muted">{x.year}.</span> {x.line}{x.out && <span className="blood"> It came out.</span>}</p>)}
          </Fold>
        </>}

        {d.favours.length > 0 && <>
          <Fold id="d.book" title={<T k="favour">THE BOOK</T>}>
          {d.favours.map((f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.direction === 'owes_you' ? 'Owes your house: ' : 'Your house owes: '}{f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>)}
          </Fold>
        </>}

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
      {rows.map((m) => <div key={m.id} className="row"><span>{m.help ? <Hover tip={m.help}><span className="term">{m.line}</span></Hover> : m.line}</span><b className={m.contrib[k]! < 0 ? 'blood' : ''}>{m.contrib[k]! > 0 ? '+' : ''}{m.contrib[k]}</b></div>)}
    </>
  );
}

function MemoryRow({ m, you }: { m: MemoryView; you?: boolean }) {
  const kinds: Record<string, string> = { wound: 'wound', debt: 'debt', betrayal: 'betrayal', humiliation: 'humiliation', bond: 'bond' };
  return (
    <div className={`mem ${m.kind}`}>
      <span>{m.help ? <Hover tip={m.help}><span className="term">{m.line}</span></Hover> : m.line}{m.told > 0 && <span className="heard"> Retold {m.told} {m.told === 1 ? 'time' : 'times'}.</span>}</span>
      <span className="wt">{kinds[m.kind] ? <T k={kinds[m.kind]}>{m.kind}</T> : m.kind} {m.weight}</span>
    </div>
  );
  void you;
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
