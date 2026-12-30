// The bank's page: what's in the safe, whose it is, and who's got the rest of it.
import type { BANK } from '../../../sim/v2/lives/bank/bank';
import { Linked, money, PersonLink } from '../../components';
import { PersonRow } from '../../people';
import { Acts, count, KV, Nothing, Notice, Section, W } from '../bits';
import { Halves, Line, Trade, wordsOf } from '../trade/Trade';
import { BankFront } from '../trade/windows';
import { frame, type PageOf } from './Living';

type V = PageOf<typeof BANK.page>;
type Loan = V['loans'][number];
export function BankPage({ v }: { v: V }) {
  const r = v.refs, full = (id: number) => (r[id] ? `${r[id].first} ${r[id].last}` : 'Somebody'), nerves = wordsOf(v.nerves, [[26, 'They don’t think about it'], [51, 'Somebody asked to see the safe'], [73, 'They’re asking the clerk things'], [101, 'They’re standing about outside']]);
  return (
    <Trade {...frame(v, v.wage, 'What it pays you', { k: <W k="bknerves">Nerves</W>, v: v.nerves > 72 ? 'Bad' : v.nerves > 50 ? 'Poor' : v.nerves > 25 ? 'A little thin' : 'Good', word: nerves, tone: v.nerves > 55 ? 'blood' : undefined })} waiting={v.waiting.length}
      tip={<>What people <W k="bkowed">put in</W> isn’t in the safe. Most of it is <W k="bkout">out in the city</W>, and you’re paid for the difference.</>}
      window={(go) => <BankFront go={go} b={{ name: v.bank, year: v.year, vault: v.vault, owed: v.owed, waiting: v.waiting.map((x) => ({ who: full(x.id), about: `Wants ${money(x.sum)}, for ${x.label}.` })), nerves: v.nerves, nervesWord: `${nerves}.`, suitcase: v.family && `It’s ${money(v.family.sum)}, and you don’t look at it.` }} />}
      tabs={{
        today: <>
          {v.family && <Notice>There’s a shelf in the safe that you don’t look at. It’s {money(v.family.sum)}, and it’s {r[v.family.boss] && <PersonLink p={r[v.family.boss]} />}’s.</Notice>}
          <Section title="The door"><Acts list={v.acts} refs={r} art="table" wide /></Section>
          <Section title={<W k="bkbench">On the bench</W>} aside={v.waiting.length ? count(v.waiting.length, 'person', 'people') : undefined}>{v.waiting.map((x) => r[x.id] && <PersonRow key={x.id} p={r[x.id]} line={`For ${x.label}.`} end={money(x.sum)} />)}{!v.waiting.length && <Nothing>Nobody. The bench is cold.</Nothing>}</Section>
        </>,
        people: <Halves>
          <Section title={<W k="bksavers">Savers</W>} aside="And others, with less">{v.savers.map((x) => r[x.id] && <PersonRow key={x.id} p={r[x.id]} end={money(x.sum)} />)}{!v.savers.length && <Nothing>Nobody yet.</Nothing>}</Section>
          <Section title={<W k="bkturned">Told no</W>}>{v.turned.map((x, i) => r[x.id] && <PersonRow key={i} p={r[x.id]} line={`For ${x.label}.`} end={x.y} />)}{!v.turned.length && <Nothing>Nobody yet. It’ll come.</Nothing>}</Section>
        </Halves>,
        money: <>
          <Section title="The safe"><KV rows={[{ k: <W k="bkowed">People have put in</W>, v: money(v.owed) }, { k: <W k="bksafe">In the safe</W>, v: `${money(v.vault)}, ${v.safe} in the hundred` }, { k: <W k="bkout">Out in the city</W>, v: money(v.lent) }, { k: <W k="bkroom">You could lend</W>, v: money(v.room) }, { k: 'It pays you', v: `${money(v.wage)} a month` }]} /></Section>
          <Section title={<W k="bkloans">Out in the city</W>} aside={v.loans.length ? count(v.loans.length, 'person', 'people') : undefined}>{v.loans.map((l) => r[l.id] && <PersonRow key={l.k} p={r[l.id]} line={`For ${l.label}.`} tone={l.late > 2 ? 'blood' : undefined} end={<><b>{money(l.left)}</b><br />{late(l)}</>}><span className="tr-bar"><i style={{ width: `${Math.max(3, 100 - (l.left / (l.sum * 1.18)) * 100)}%` }} /></span></PersonRow>)}{!v.loans.length && <Nothing>Nobody. It’s all in the safe, doing nothing.</Nothing>}</Section>
        </>,
        kept: v.past.length > 0 && <Section title="What came of it">{v.past.map((x) => r[x.id] ? <PersonRow key={x.k} p={r[x.id]} line={<Linked text={x.t} />} tone={x.bad ? 'blood' : undefined} end={x.bad ? 'Gone' : undefined} /> : <Line key={x.k}>{x.t}</Line>)}</Section>,
      }} />
  );
}
const late = (l: Loan) => (l.late > 0 ? <W k="bklate">{`${count(l.late, 'month')} behind`}</W> : l.late < 0 ? 'Begins again in the spring' : `${money(l.pays)} a month`);
