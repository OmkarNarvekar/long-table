// What he spends, under the account: the evenings that he could give, and what he pays for by the month.
import type { SpendCard, SpendView } from '../../sim/spend';
import { sim } from '../client';
import { Fold, Hover, money, useNav } from '../components';
import { useQuery } from '../hooks';
import { KV, Nothing, Sub } from '../kit';
import { PersonRow } from '../people';
import { Answer, Answers } from '../sheet';

/** Which engraving heads the story of an evening. */
const ART: Record<string, string> = { table: 'table', night: 'stage', feast: 'street', envelopes: 'envelope', party: 'stage' };
type Result = { ok: boolean; text: string };
type Buy = (c: SpendCard, opt?: string, evening?: boolean) => void;

export function SpendSection() {
  const nav = useNav(), v = useQuery<SpendView>({ q: 'spend' });
  if (!v || !v.groups.length) return null;
  const done = async (r: Result | undefined, evening?: SpendCard) => {
    nav.refresh();
    if (!r || !r.text) return;
    if (r.ok && evening) nav.letter({ title: evening.label, text: r.text, art: ART[evening.key] ?? 'table', stamp: 'AN EVENING' }); else nav.toast(r.text);
  };
  const buy: Buy = (c, opt, evening = false) => void sim.command<Result>({ c: 'spend', key: c.key, opt }).then((r) => done(r, evening ? c : undefined));
  const letGo = (c: SpendCard) => void sim.command<Result>({ c: 'letgo', key: c.key }).then((r) => done(r));
  const weekly = (id: number, on: boolean) => void sim.command<Result>({ c: 'weekly', target: id, on }).then((r) => done(r));
  const paid = v.weekly.reduce((n, x) => n + x.price, 0);
  const aside = (g: SpendView['groups'][number]) => {
    if (g.key === 'party') return undefined;
    const up = g.cards.reduce((n, c) => n + (c.owned ? c.upkeep ?? 0 : 0), 0) + (g.key === 'men' ? paid : 0);
    return up ? `${money(up)} a month` : `${g.cards.filter((c) => c.owned).length} of ${g.cards.length}`;
  };
  return (
    <section className="section">
      <div className="tab-label"><span><Hover tip={<><h5>Where it goes</h5><div>Living as somebody of your place has to costs {money(v.living)} a month, and what you keep up costs {money(v.monthly)}. It’s all taken on the first. If you can’t pay one month you lose whatever you couldn’t pay for, and people notice.</div></>}>Where it goes</Hover></span><span>{money(v.living + v.monthly)} a month</span></div>
      {v.monthly > 0 ? <KV rows={[{ k: 'Living the way you do', v: money(v.living) }, { k: 'What you keep up', v: money(v.monthly) }]} /> : <p className="rk-hint">All of it goes on living the way you do.</p>}
      {v.groups.map((g) => (
        <Fold key={g.key} id={`spend-${g.key}`} title={g.label} aside={aside(g)} shut>
          <div className="sp-list">{g.cards.map((c) => <Thing key={c.key} c={c} evening={g.key === 'party'} buy={buy} letGo={letGo} />)}</div>
          {g.key === 'men' && <>
            <Sub aside={paid ? `${money(paid)} a month` : undefined} tip="An envelope on the first Friday, with no name on it. Somebody on a weekly comes quicker when you call, and now and then brings you a piece of work.">On a weekly</Sub>
            {v.weekly.map((x) => <PersonRow key={x.ref.id} p={x.ref} end={<button type="button" className="btn" onClick={() => weekly(x.ref.id, false)}>Stop it</button>} line={`${money(x.price)} a month`} />)}
            {v.crew.map((x) => <PersonRow key={x.ref.id} p={x.ref} end={<button type="button" className="btn" onClick={() => weekly(x.ref.id, true)}>Put on a weekly</button>} line={`It would be ${money(x.price)} a month`} />)}
            {!v.crew.length && !v.weekly.length && <Nothing>Nobody runs with you yet. Do a few jobs with the same hands and they will, and they’ll expect to be fed.</Nothing>}
          </>}
        </Fold>
      ))}
    </section>
  );
}

/** Something bought, kept up, or given for an evening. */
function Thing({ c, evening, buy, letGo }: { c: SpendCard; evening: boolean; buy: Buy; letGo: (c: SpendCard) => void }) {
  const month = c.upkeep ? `${money(c.upkeep)} a month` : undefined;
  return (
    <article className={`sp-card${c.owned ? ' on' : ''}`}>
      <h4>{c.label}</h4>
      <p><Hover tip={c.blurb}>{c.effect}</Hover>{c.note ? ` ${c.note}` : ''}</p>
      {c.owned ? <p className="sp-own"><span>{month ?? 'Yours'}</span><button type="button" className="plink" onClick={() => letGo(c)}>{c.sells ? `Sell it for ${money(c.sells)}` : 'Let it go'}</button></p>
        : <Answers keys={false}>{c.tiers
          ? c.tiers.map((t) => <Answer key={t.key} say={t.label} hint={t.hint} off={t.enabled ? undefined : t.reason ?? c.reason ?? true} price={{ hours: c.hours, money: t.price }} onPick={() => buy(c, t.key, evening)} />)
          : <Answer say={evening ? 'Hold it' : 'Buy it'} off={c.enabled ? undefined : c.reason ?? true} price={{ hours: evening ? c.hours : undefined, money: c.price, more: month && `then ${month}` }} onPick={() => buy(c, undefined, evening)} />}</Answers>}
    </article>
  );
}
