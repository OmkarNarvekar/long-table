// A person's file, the player's own or anybody else's. Three tabs: what is between the two of you and what you can do about it, what he is
// like, and what is written down. Your own speaks to you; everybody else's says he or she (`voice`).
import { type ReactNode, useMemo } from 'react';
import { edition } from '../../edition/ui';
import { HERITAGE_LABEL } from '../../sim/data/names';
import type { FeelingKey, Heritage } from '../../sim/types';
import type { Dossier, FeelingView, MemoryView, PersonRef } from '../../sim/viewtypes';
import { cap1, Fold, FrameLine, HoodLink, Hover, Loading, LookLine, money, PlaceLink, T, TradeRow, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { type Fact, Gauge, KV, Nothing, Notice, PageHead, Pull, Section, Sub, Tabs, useTab } from '../kit';
import { Face, Faces, fullName, Name, Names, PersonRow, Sitter } from '../people';
import { Clip } from './Chronicle';
import { bare, Between, Mine } from './Between';

const FEEL: [FeelingKey, string][] = [['affection', 'Affection'], ['respect', 'Respect'], ['fear', 'Fear'], ['trust', 'Trust']];
type Skill = keyof NonNullable<Dossier['skills']>;
const SKILLS: [Skill, string, string][] = [
  ['nerve', 'Nerve', 'Violence, and holding up under pressure. It decides who fronts a move on a place and whether a place is held when someone moves on it, and it is the odds on rough jobs.'],
  ['cunning', 'Cunning', 'Schemes, lies and reading a room. It is the odds on takeovers and scams, how well a plot stays hidden, and spotting a liar. It doesn’t change what a place earns.'],
  ['acumen', 'Acumen', 'A head for money. It sets how many places one person can mind, from one to four and one more for each rank, and how much each brings in, from 60% to 155% of the usual. It helps to sell stolen goods.'],
  ['presence', 'Presence', 'Command and persuasion. It helps in takeovers and sit-downs, and counts toward who is picked for promotion. It doesn’t change what a place earns.'],
  ['discretion', 'Discretion', 'Staying off paper and keeping quiet. Places minded by a discreet man draw about a quarter less heat, and by a loud one a quarter more. It is also how likely a lookout is to talk.'],
];
const HOW = 'Some of it is born. Traits add or take away, and each step in the trade that goes with it adds a point. It runs from 0 to 20.';
const ACT_LABEL: Record<string, string> = {
  befriend: 'spent time with', favour: 'did a favour for', gift: 'sent money to', insult: 'insulted', slap: 'humiliated', threaten: 'threatened',
  plot_beating: 'began planning a beating of', plot_murder: 'began planning the murder of', plot_ruin: 'began working to ruin', dig: 'dug into the affairs of',
  seduce: 'set out to seduce', skim: 'began skimming from', reconcile: 'reached out to make peace with', call_in: 'called in a debt from', ask_favour: 'asked a favour of', press: 'kept the old grievance alive against',
};
const SECRET: Record<string, string> = { affair: 'is carrying on with someone', skim: 'has been skimming', body: 'knows where a body is buried', debt: 'owes money to the wrong people', romance: 'has been seeing someone in secret' };

/** How the file speaks of him: he, she or you, living or dead. */
const voice = (p: PersonRef, you: boolean) => {
  const f = p.sex === 'f', live = p.alive;
  return { you, live, he: you ? 'you' : f ? 'she' : 'he', He: you ? 'You' : f ? 'She' : 'He', him: you ? 'you' : f ? 'her' : 'him', his: you ? 'your' : f ? 'her' : 'his', His: you ? 'Your' : f ? 'Her' : 'His',
    is: live ? (you ? 'are' : 'is') : 'was', has: live ? (you ? 'have' : 'has') : 'had', can: live ? 'can' : 'could' };
};
type Voice = ReturnType<typeof voice>;
/** The game writes a life down in the third person. On his own page it is told to him. */
const YOURS: Record<string, string> = { he: 'you', him: 'you', his: 'your', himself: 'yourself', she: 'you', her: 'your', herself: 'yourself' };
const told = (s: string, v: Voice) => (!v.you ? s : s.replace(/\b(he|she) (was|is|has)\b/gi, (_, a: string, b: string) => `${a[0] < 'a' ? 'You' : 'you'} ${{ was: 'were', is: 'are', has: 'have' }[b.toLowerCase()]}`)
  .replace(/\b(himself|herself|he|him|his|she|her)\b/gi, (x) => { const y = YOURS[x.toLowerCase()]; return x[0] < 'a' ? cap1(y) : y; }));

export function DossierScreen({ id }: { id?: number }) {
  const pid = id ?? sim.latest?.player?.id;
  const d = useQuery<Dossier>(pid !== undefined ? { q: 'dossier', id: pid } : null);
  if (pid === undefined) return <Nothing>There’s nobody to read about yet.</Nothing>;
  if (!d) return <Loading />;
  return <File key={d.ref.id} d={d} />;
}

type Page = 'you' | 'is' | 'file';
function File({ d }: { d: Dossier }) {
  const p = d.ref, you = sim.latest?.player?.id === p.id, v = voice(p, you);
  // a dead man he never had anything to do with has only what he was, and his file
  const us = v.live || !!d.favours.length || !!d.stories?.length || !nought(d.towardYou) || !nought(d.youToward);
  const [tab, setTab] = useTab<Page>(`dossier${p.id}`, us ? 'you' : 'file');
  const place = cap1(p.post);
  const to = [p.kin && `your ${p.kin}`, p.tie && `your ${p.tie}`].filter(Boolean).join(p.tie === 'rival' ? ', and ' : ' and ');
  const line = v.live ? `${place}, ${p.age}.${to ? ` ${cap1(to)}.` : ''}` : d.bio;
  return (
    <div className="pe-file">
      <div className="side">
        <div className="photo"><Sitter p={p} size={220} /></div>
        <Facts d={d} v={v} />
      </div>
      <div className="body">
        <PageHead title={fullName(p)} kicker={p.nick ? `“${p.nick}”` : you ? 'Your own file' : (HERITAGE_LABEL[p.heritage as Heritage] ?? p.heritage)} line={line} />
        <Tabs<Page> label="The file" on={tab} set={setTab} list={[...(us ? [{ key: 'you' as const, label: you ? 'You' : `You and ${v.him}` }] : []), { key: 'is', label: `What ${v.he} ${v.is}` }, { key: 'file', label: 'The file' }]} />
        <div className="page">
          {tab === 'you' && (you ? <Own d={d} /> : <YouAnd d={d} v={v} />)}
          {tab === 'is' && <><What d={d} v={v} />{v.live && !you && edition.OnFile && <edition.OnFile id={p.id} />}</>}
          {tab === 'file' && <Written d={d} v={v} />}
        </div>
      </div>
    </div>
  );
}

/** A quarrel by its noun, which may or may not have brought its own article. */
const quarrel = (noun: string, you: boolean) => `a ${noun.replace(/^an? /i, '').toLowerCase()} between ${you ? 'you' : 'them'}`;

function Facts({ d, v }: { d: Dossier; v: Voice }) {
  const nav = useNav(), p = d.ref;
  const known = ['only what the street knows', 'a little', 'well', 'through and through'][d.intel];
  const born = d.bio.match(/^Born (?:in )?(\d{4})/)?.[1];
  const rows: (Fact | false | undefined)[] = [
    !!born && v.live && { k: 'Born', v: born },
    { k: v.live ? 'Lives in' : 'Lived in', v: <HoodLink name={d.hood} /> },
    !!d.address && v.live && { k: <Hover tip="Everybody has a front door of their own. Men move to be near their captain, or the place they run, or away from a street that has been lost. A man counts for more in a war over the neighbourhood that he lives in.">Front door</Hover>, v: d.address },
    d.work && { k: v.live ? 'Work' : 'Worked as', v: <Hover className="term" tip={<><h5>{cap1(d.work.label)}</h5><div>{typo(d.work.does)}</div></>}>{d.work.label}</Hover> },
    { k: 'House', v: <button type="button" className="plink" onClick={() => nav.go('house', p.houseId)}>{p.house}</button> },
    { k: <T k="standing">Standing</T>, v: p.standing },
    d.wealth !== undefined && !v.you && { k: 'Money', v: money(d.wealth) },
    d.health !== undefined && v.live && { k: 'Health', v: d.health >= 80 ? 'good' : d.health >= 55 ? 'fair' : d.health >= 30 ? 'poor' : 'failing', tone: d.health < 30 ? 'blood' : undefined },
    d.hand?.by && { k: <T k="righthand">Right hand</T>, v: <Name p={d.hand.by} quiet /> },
    d.hand?.of && { k: <T k="righthand">Speaks for</T>, v: <Name p={d.hand.of} quiet /> },
    d.knows && { k: <T k="cannameyou">Has on you</T>, v: <>{typo(d.knows.list)}. {p.first} {typo(d.knows.word)}.</>, tone: d.knows.tongue === 'talks' ? 'blood' : undefined },
    !v.you && { k: <T k="intel">You know {v.him}</T>, v: `${known}${d.intelSource && d.intel === 2 ? `, through ${d.intelSource}` : ''}` },
  ];
  const like = d.likeness && (v.you ? d.likeness.replace(/^(He|She) has/, 'You have').replace(/\b(his|her)\b/g, 'your') : d.likeness);
  return (
    <div className="pe-facts">
      <FrameLine p={p} />
      {!v.you && <LookLine p={p} />}
      {like && <p className="like">{typo(like)}</p>}
      <KV rows={rows} />
    </div>
  );
}

// ---------------------------------------------------------------- the first tab

function Own({ d }: { d: Dossier }) {
  const s = d.seat;
  const empty = !s && !d.stories?.length && !d.mine?.words.length && !d.mine?.plots.length && !d.nemesis && !d.nemesisOf;
  return (
    <>
      {d.frozen && <Notice>{d.frozen}</Notice>}
      {s && (
        <Section title="Your name">
          <Gauge label="Feared" n={s.word} tip="How frightened people are of you. It goes up when a threat is kept and down when one is not. It is a name, so it can be wrong." tone={s.word >= 70 ? 'blood' : undefined} />
          <p>{typo(s.said)} {typo(s.last)}</p>
          {s.powers && <p className="ink2">{typo(s.powers)}</p>}
        </Section>
      )}
      {(d.nemesis || d.nemesisOf) && <Against d={d} />}
      {d.mine && <Mine d={d} />}
      <Stories d={d} title="What you’re in" />
      {empty && <Nothing>Nobody is waiting on you and nothing is owed. It won’t last.</Nothing>}
    </>
  );
}
const Against = ({ d }: { d: Dossier }) => (
  <>
    {d.nemesis && <Notice><T k="nemesis">Nemesis</T>: <Name p={d.nemesis.who} quiet />, since {d.nemesis.since}.</Notice>}
    {d.nemesisOf && <Notice><Names list={d.nemesisOf} /> {d.nemesisOf.length === 1 ? 'has' : 'have'} sworn to finish you.</Notice>}
  </>
);

function YouAnd({ d, v }: { d: Dossier; v: Voice }) {
  return (
    <>
      {d.between && <Between d={d} />}
      <Feelings d={d} v={v} />
      <InOffice d={d} />
      <Stories d={d} title="Between you" />
      {d.favours.length > 0 && (
        <Section title="The book" tip="What your house and theirs owe each other. A favour owed can be called in, and one you owe will be.">
          {d.favours.map((f) => <div key={f.id} className={`pe-line${f.direction === 'you_owe' ? ' blood' : f.direction === 'owes_you' ? ' brass' : ''}`}><p><b>{f.direction === 'owes_you' ? 'Owed to you' : f.direction === 'you_owe' ? 'You owe' : 'Between others'}.</b> {typo(cap1(f.what))}</p><span>{f.size}, {f.year}</span></div>)}
        </Section>
      )}
    </>
  );
}

/** He is one of the player's people inside the system. What can be done about it is on Seats of Power. */
function InOffice({ d }: { d: Dossier }) {
  const nav = useNav(); if (!d.placed) return null;
  return <Section title="On the inside" tip="Somebody you’ve put in an office, or helped up in one." aside={<button type="button" className="plink" onClick={() => nav.go('seats', undefined, ['people', `who-${d.ref.id}`])}>Seats of Power</button>}><div className="pe-line brass"><p>{typo(d.placed.line)}</p><span>{d.placed.list ? <T k="thelist">on a list</T> : 'yours'}</span></div></Section>;
}
function Stories({ d, title }: { d: Dossier; title: string }) {
  const nav = useNav(), scheme = d.scheme && !d.between?.plot ? d.scheme : undefined;
  if (!scheme && !d.stories?.length) return null;
  return (
    <Section title={title} aside={<button type="button" className="plink" onClick={() => nav.go('threads', undefined, ['stories'])}>The Threads</button>}>
      {scheme && <div className="pe-line"><p><b>{typo(scheme.label)}.</b> {typo(cap1(scheme.word))}. {typo(cap1(scheme.risk))}.</p><span>yours</span></div>}
      {d.stories?.map((x) => <div key={x.id} className="pe-line"><p><b>{typo(x.name)}.</b> {typo(bare(x.line, x.name))}</p><span>{x.heat}</span></div>)}
    </Section>
  );
}

/** A feeling, said of somebody: "he would trust you with his life". The game keeps the words without the person in them. */
function felt(word: string, who: Voice, of: string) {
  let s = word.replace('his life', `${who.his} life`);
  if (!who.live) s = s.replace(/^is\b/, 'was').replace(/^has\b/, 'had').replace(/^would trust/, 'would have trusted').replace(/^would not believe/, 'would not have believed').replace(/^(mostly )?([a-z]+)s\b/, (all, m = '', x: string) => (x === 'wa' ? all : `${m}${x.endsWith('e') ? x : `${x}e`}d`));
  else if (who.you) s = s.replace(/^is\b/, 'are').replace(/^has\b/, 'have').replace(/^(mostly )?([a-z]+)s\b/, '$1$2');
  const at = s.search(/ (with (his|her|your) life|under oath|highly)$/);
  return `${who.He} ${at < 0 ? `${s} ${of}` : `${s.slice(0, at)} ${of}${s.slice(at)}`}.`;
}
const signed = (n: number) => `${n > 0 ? '+' : ''}${n}`;
function Why({ k, f, head }: { k: FeelingKey; f: FeelingView; head: string }) {
  const rows = f.memories.filter((m) => m.contrib[k]).sort((a, b) => Math.abs(b.contrib[k]!) - Math.abs(a.contrib[k]!)).slice(0, 6);
  return (
    <div className="pe-why">
      <b>{typo(head)} <i>{signed(f.value[k])}</i></b>
      <div><span>Blood, temper and reputation</span><i>{signed(f.base[k])}</i></div>
      {rows.map((m) => <div key={m.id}><span>{typo(m.line)}</span><i>{signed(m.contrib[k]!)}</i></div>)}
    </div>
  );
}
const nought = (f?: FeelingView) => !f || (FEEL.every(([k]) => Math.abs(f.value[k]) < 8) && !f.memories.length);
function Feelings({ d, v }: { d: Dossier; v: Voice }) {
  const his = d.towardYou, mine = d.youToward, me = voice({ ...d.ref, alive: true }, true);
  if (!his && !mine) return null;
  if (nought(his) && nought(mine) && (!his || !v.live)) return null;
  if (nought(his) && nought(mine)) return <Section title="Feelings"><Nothing>{`You and ${v.he} are nothing much to each other yet.`}</Nothing></Section>;
  return (
    <Section title="Feelings" aside={his ? <><T k="loyalty">loyalty</T> {his.loyalty}{his.hostility !== 'none' && <span className="blood"> · {his.hostility}</span>}</> : undefined}>
      {!his && v.live && <p className="ink2">You’ve nobody close enough to {v.him} to know what {v.he} feels about you. <T k="intel">Why?</T></p>}
      {FEEL.map(([k, label]) => (
        <div key={k} className="pe-feel">
          <T k={k}>{label}</T>
          <Hover className="bar-tip" tip={<><h5>{label}</h5>{his && <Why k={k} f={his} head={felt(his.word[k], v, 'you')} />}{mine && <Why k={k} f={mine} head={felt(mine.word[k], me, v.him)} />}</>}>
            <span className="bar">{mine && <i className="mine" style={{ left: `${(mine.value[k] + 100) / 2}%` }} />}{his && <i style={{ left: `${(his.value[k] + 100) / 2}%` }} />}</span>
          </Hover>
          <span className={(his ?? mine)!.value[k] <= -30 && k !== 'fear' ? 'blood' : ''}>{typo(his ? felt(his.word[k], v, 'you') : felt(mine!.word[k], me, v.him))}</span>
        </div>
      ))}
      {his && his.memories.length > 0 && <Fold id="d.feel.them" title={`What ${v.he} ${v.live ? 'remembers' : 'remembered'}`}><Memories list={his.memories} /></Fold>}
      {mine && mine.memories.length > 0 && <Fold id="d.feel.you" title="What you remember" shut><Memories list={mine.memories} /></Fold>}
    </Section>
  );
}
const TIMES = ['', '', 'Twice.', 'Three times.', 'Four times.', 'Five times.', 'Six times.'];
function Memories({ list }: { list: MemoryView[] }) {
  const rows = useMemo(() => {
    const m = new Map<string, { m: MemoryView; n: number; weight: number; told: number }>();
    for (const x of list) { const y = m.get(x.line); if (y) { y.n++; y.weight += x.weight; y.told += x.told; } else m.set(x.line, { m: x, n: 1, weight: x.weight, told: x.told }); }
    return [...m.values()].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 7);
  }, [list]);
  return (
    <>{rows.map(({ m, n, weight, told }) => (
      <div key={m.id} className={`pe-line${m.kind === 'bond' || m.kind === 'debt' ? ' brass' : /wound|betrayal|humiliation/.test(m.kind) ? ' blood' : ''}`}>
        <p>{m.help ? <Hover tip={<>{typo(m.help)} <span className="muted">Weight {Math.round(weight)}.</span></>}>{typo(m.line)}</Hover> : typo(m.line)}{n > 1 && <span className="ink2"> {TIMES[n] ?? `${n} times.`}</span>}{told > 0 && <span className="ink2"> Retold {told === 1 ? 'once' : `${told} times`}.</span>}</p>
        <span>{['wound', 'debt', 'betrayal', 'humiliation', 'bond'].includes(m.kind) ? <T k={m.kind}>{m.kind}</T> : m.kind}</span>
      </div>
    ))}</>
  );
}

// ---------------------------------------------------------------- the second tab: what he is like

function What({ d, v }: { d: Dossier; v: Voice }) {
  const s = d.seat, r = d.runs, rep = d.rep, pull = (n: number) => (n + 100) / 2, unheard = !rep.honour && !rep.menace && !rep.generosity && !rep.cunning;
  return (
    <div className="pe-two">
      <div>
        {d.traits.length + d.hiddenTraits > 0 && (
          <Section title={<T k="nature">Nature</T>} aside={d.hiddenTraits > 0 ? <T k="mask">{d.hiddenTraits === 1 ? 'one thing you don’t know' : `${d.hiddenTraits} things you don’t know`}</T> : undefined}>
            {!d.traits.length && <Nothing>{`You’ve only ever seen ${v.him} from across a room.`}</Nothing>}
            {d.traits.map((t) => <div key={t.key} className="pe-trait"><Hover className={`chip ${t.group}`} tip={<><h5>{t.label}</h5>{t.does && <div>{typo(t.does)}{/[.!?]$/.test(t.does) ? '' : '.'}</div>}</>}>{t.label}</Hover><p>{typo(t.desc)}{t.from && <span className="ink2"> {typo(cap1(told(t.from, v)))}.</span>}</p></div>)}
          </Section>
        )}
        {(d.ambition || d.fear) && <KV rows={[!!d.ambition && { k: v.live ? 'Wants' : 'Wanted', v: `${d.ambition.replace(/^Wants? /, '').replace(/^./, (c) => c.toUpperCase())}` }, !!d.fear && { k: v.live ? (v.you ? 'You fear' : 'Fears') : 'Feared', v: d.fear }]} />}
        {d.knownFor && (
          <Section title={v.live ? `What ${v.he} can do` : `What ${v.he} could do`} tip="The trades a job asks for. Each is learned by doing it, and three marks is a master.">
            {d.knownFor.length === 0 ? <Nothing>Nothing in particular.</Nothing> : d.knownFor.map((k) => <TradeRow key={k.role} k={k} />)}
            {d.course && <p className="ink2">{typo(told(d.course, v))}</p>}
          </Section>
        )}
      </div>
      <div>
        {(d.skills || d.skillWords) && (
          <Section title="Skill">
            {SKILLS.map(([k, label, desc]) => d.skills
              ? <Gauge key={k} label={label} n={d.skills[k] * 5} word={d.skillWords?.[k]} tip={<>{desc} {HOW} <b>{cap1(v.he)} {v.has} {d.skills[k]}.</b></>} />
              : <div key={k} className="pe-line"><p><Hover tip={<><h5>{label}</h5>{desc}</>}>{label}</Hover></p><span>{d.skillWords![k]}</span></div>)}
          </Section>
        )}
        <Section title="Reputation" tip="What people say, true or not. It comes from what was seen and heard.">
          {unheard ? <Nothing>{`Nobody has a word to say about ${v.him}, good or bad.`}</Nothing> : <>
            <Pull n={pull(rep.honour)} left="A liar" right="Keeps a promise" tip="Honour. Built from promises kept and broken where people could see." />
            <Pull n={pull(rep.menace)} left="Harmless" right="Frightening" tip="Menace. How dangerous the street finds them." />
            <Pull n={pull(rep.generosity)} left="Tight" right="Open-handed" tip="Generosity. Paid funerals, Christmas turkeys, envelopes." />
            <Pull n={pull(rep.cunning)} left="Simple" right="Deep" tip="Cunning. A name for schemes that worked." />
          </>}
          {s && !v.you && <><Gauge label="Feared" n={s.word} tone={s.word >= 70 ? 'blood' : undefined} tip="How frightened people are. It goes up when a threat is kept and down when one is not. It is a name, so it can be wrong." /><p>{typo(s.said)} {s.truth && <b>{typo(s.truth)} </b>}<span className="ink2">{typo(s.last)}</span></p></>}
        </Section>
        {(d.picked || d.crewed) && <p>{d.picked && typo(d.picked)} {d.crewed && typo(d.crewed)}</p>}
        {r && (r.places.length > 0 || r.cap > 0) && (
          <Section title={<T k="rackets">Places</T>} aside={<Hover tip={typo(r.line)}>{r.places.length >= r.cap ? 'no room for more' : `room for ${r.cap - r.places.length}`}</Hover>}>
            {r.places.length === 0 ? <Nothing>{`${v.He} ${v.you ? 'mind' : v.live ? 'minds' : 'minded'} no place.`}</Nothing> : r.places.map((x) => (
              <div key={x.id} className="pe-line">
                <p><PlaceLink hood={x.hoodId} venue={{ id: x.id, name: x.name, hood: x.hoodId, hoodName: x.hood, kind: '', street: x.street }}>{cap1(x.name)}</PlaceLink> <span className="ink2">{x.why ? typo(cap1(x.why)) : `${cap1(x.racketLabel ?? 'no racket')}, ${x.hood}.`}</span></p>
                {x.earned !== undefined && <span>{money(x.earned)} last month</span>}
              </div>
            ))}
          </Section>
        )}
        {d.ahead && d.ahead.length > 0 && (
          <Section title="Turnings" tip="When one of these comes you get a letter, and you choose which way it takes you.">
            {d.ahead.map((x) => <div key={x.cause} className="pe-ahead"><Gauge label={x.cause} n={(x.now / Math.max(1, x.of)) * 100} word={x.now >= x.of ? 'any day now' : x.of > 1000 ? `${money(x.now)} of ${money(x.of)}` : x.of > 1 ? `${x.now} of ${x.of}` : 'not yet'} /><span className="ink2">{x.to.map((t, i) => (i ? t : t.charAt(0).toUpperCase() + t.slice(1))).join(', or ')}</span></div>)}
          </Section>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the third tab: what is written down

interface Known { who: PersonRef; note: string[]; end?: ReactNode; line?: string }
function Written({ d, v }: { d: Dossier; v: Voice }) {
  const { foes, friends, circle, warm } = useMemo(() => {
    const foes = new Map<number, Known>(), friends = new Map<number, Known>(), rel = new Map<number, string>(), kinOf = new Set(d.family.map((f) => f.who.id));
    const add = (to: Map<number, Known>, who: PersonRef, x: { note?: string; end?: ReactNode; line?: string }) => { const k = to.get(who.id) ?? { who, note: [] }; if (x.note && !k.note.includes(x.note)) k.note.push(x.note); k.end ??= x.end; k.line ??= x.line; to.set(who.id, k); };
    d.associates?.forEach((a) => rel.set(a.who.id, a.rel)); d.family.forEach((f) => rel.set(f.who.id, f.rel));
    d.nemesisOf?.forEach((n) => add(foes, n, { end: 'sworn enemy' }));
    d.grudges?.forEach((g) => add(foes, g.who, { note: g.quarrel && quarrel(g.quarrel, v.you), end: <Hover tip={<><h5>{cap1(g.level)}</h5>{g.help && <div>{typo(g.help)}</div>}<div className="muted">Hatred {g.hatred} of 100.</div></>}>{g.level}</Hover>, line: g.line }));
    d.rivalry?.forEach((b) => add(foes, b.who, { end: 'rival', line: b.line ?? `They are known to be rivals.` }));
    d.friends?.forEach((b) => add(friends, b.who, { end: 'sworn friend', line: b.line ?? 'They have given each other their word.' }));
    for (const x of [...foes.values(), ...friends.values()]) { const r = rel.get(x.who.id); if (r) x.note.unshift(r); }
    const warm = (d.bonds ?? []).filter((b) => !foes.has(b.who.id) && !friends.has(b.who.id)), close = new Set(warm.map((b) => b.who.id));
    const seen = new Set<number>(), circle: { who: PersonRef; rel: string }[] = [];
    for (const f of [...d.family, ...(d.associates ?? [])]) if (!seen.has(f.who.id) && !(close.has(f.who.id) && !kinOf.has(f.who.id)) && !foes.has(f.who.id) && !friends.has(f.who.id)) { seen.add(f.who.id); circle.push(f); }
    return { foes: [...foes.values()], friends: [...friends.values()], circle, warm: warm.filter((b) => !kinOf.has(b.who.id)).map((b) => ({ who: b.who, rel: b.quarrel ? quarrel(b.quarrel, v.you) : rel.get(b.who.id) ?? (b.line?.match(/since (\d{4})/) ? `since ${b.line.match(/since (\d{4})/)![1]}` : '') })) };
  }, [d]);
  const kin = new Set(d.family.map((f) => f.who.id)), fam = circle.filter((c) => kin.has(c.who.id)), men = circle.filter((c) => !kin.has(c.who.id));
  const rows = (xs: Known[]) => xs.map((x) => <PersonRow key={x.who.id} p={x.who} quiet note={x.note.map((n) => told(n, v)).join(', ') || undefined} line={x.line && told(x.line, v)} end={x.end} />);
  const faces = (xs: typeof circle, label: string) => <Faces label={label}>{xs.map((c) => (c.who.alive ? <Face key={c.who.id} p={c.who} name note={told(c.rel, v)} /> : <Face key={c.who.id} p={c.who} name note={told(c.rel, v)} turned />))}</Faces>;
  const any = !!(d.career?.length || d.killed?.length || d.sly?.length || (!v.you && d.why?.length) || d.chronicle.length);
  return (
    <>
      {fam.length > 0 && <Section title="Family">{faces(fam, 'Family')}</Section>}
      {friends.length > 0 && <Section title={<T k="friend">Friends</T>}>{rows(friends)}</Section>}
      {warm.length > 0 && <Section title="Easy with">{faces(warm, 'Easy with')}</Section>}
      {foes.length > 0 && <Section title={<T k="grudge">Enemies</T>}>{rows(foes)}</Section>}
      {men.length > 0 && <Section title="Seen with">{faces(men, 'Seen with')}</Section>}
      {!!d.secrets?.length && <Section title="Secrets you hold">{d.secrets.map((s, i) => <div key={i} className="pe-line blood"><p>{d.ref.first} {SECRET[s.kind] ?? 'is hiding something'}{s.about && <>: <Name p={s.about} quiet /></>}.</p><span>{s.year}</span></div>)}</Section>}
      {any && (
        <div className="pe-folds">
          {!!d.career?.length && <Fold id="d.career" title={v.live ? `How ${v.he} got here` : `How ${v.his} life went`}>{d.career.map((x, i) => <div key={i} className="pe-year"><span>{x.year || 'Earlier'}</span><p><b>{typo(x.what)}.</b> {x.known ? typo(told(x.why, v)) : <T k="careerGap">{typo(told(x.why, v))}</T>}</p></div>)}</Fold>}
          {!!d.killed?.length && (
            <Fold id="d.killed" title={v.you ? 'Who you’ve killed' : `Who ${v.he} killed`} aside={`${d.killed.length}`} shut>
              {d.killed.map((r, i) => <PersonRow key={i} p={r.ref} face={false} quiet note={r.ref.role} line={`${cap1(r.how)}.`} end={r.date} />)}
              {!!d.killedWith?.length && <><Sub>{v.you ? 'You stood by for these' : `${v.He} stood by for these`}</Sub>{d.killedWith.map((r, i) => <PersonRow key={i} p={r.ref} face={false} quiet note={r.ref.role} line={`${cap1(r.how)}.`} end={r.date} />)}</>}
            </Fold>
          )}
          {!!d.sly?.length && <Fold id="d.sly" title={<T k="sly">Behind other men’s backs</T>} shut>{d.sly.map((x, i) => <div key={i} className="pe-year"><span>{x.year}</span><p>{typo(x.line)}{x.out && <b className="blood"> It came out.</b>}</p></div>)}</Fold>}
          {!v.you && !!d.why?.length && <Fold id="d.why" title={`Why ${v.he} did it`} shut>{d.why.map((w, i) => <div key={i} className="pe-year"><span>{w.month.slice(0, 3)} {w.year}</span><p>{v.He} {ACT_LABEL[w.act] ?? w.act.replace(/_/g, ' ')} {w.target && <Name p={w.target} quiet />}. <span className="ink2">{typo(cap1(w.why.join(', ')))}.</span></p></div>)}</Fold>}
          {d.chronicle.length > 0 && <Fold id="d.record" title="In the record" shut>{d.chronicle.slice(0, 12).map((e) => <Clip key={e.id} e={e} />)}</Fold>}
        </div>
      )}
    </>
  );
}
