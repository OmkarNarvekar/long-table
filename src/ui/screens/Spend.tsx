import type { SpendCard, SpendTier, SpendView } from '../../sim/spend';
import { sim } from '../client';
import { Fold, money, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';

/** Which engraving heads the story of an evening. */
const ART: Record<string, string> = { table: 'table', night: 'stage', feast: 'street', envelopes: 'envelope', party: 'stage' };
type Result = { ok: boolean; text: string };

/** Where the money goes: the table, the men, the guns and the car, the house. Bought here, kept up by the month. */
export function SpendSection() {
  const nav = useNav();
  const v = useQuery<SpendView>({ q: 'spend' });
  if (!v) return null;

  const done = async (r: Result | undefined, evening?: SpendCard) => {
    nav.refresh();
    if (!r || !r.text) return;
    if (r.ok && evening) nav.letter({ title: evening.label, text: r.text, art: ART[evening.key] ?? 'table', stamp: 'AN EVENING' });
    else nav.toast(r.text);
  };
  const buy = (c: SpendCard, opt?: string, evening = false) => sim.command<Result>({ c: 'spend', key: c.key, opt }).then((r) => done(r, evening ? c : undefined));
  const letGo = (c: SpendCard) => sim.command<Result>({ c: 'letgo', key: c.key }).then((r) => done(r));
  const weekly = (id: number, on: boolean) => sim.command<Result>({ c: 'weekly', target: id, on }).then((r) => done(r));

  const aside = (g: SpendView['groups'][number]) => {
    const have = g.cards.filter((c) => c.owned).length;
    const up = g.cards.filter((c) => c.owned && c.upkeep).reduce((n, c) => n + (c.upkeep ?? 0), 0) + (g.key === 'men' ? v.weekly.reduce((n, x) => n + x.price, 0) : 0);
    if (g.key === 'party') return `${g.cards.length} ways to spend an evening`;
    return `${have} of ${g.cards.length}${up ? ` · ${money(up)} a month` : ''}`;
  };

  return (
    <>
      <div className="tab-label"><span>WHERE IT GOES</span><span>{money(v.living + v.monthly)} a month, standing</span></div>
      <p className="small muted">Living, as a man of your place has to: {money(v.living)} a month. Everything you keep up below: {money(v.monthly)} a month, taken on the first. A man who cannot pay one month loses what he could not pay for, and the men notice.</p>
      {v.groups.map((g) => (
        <Fold key={g.key} id={`spend-${g.key}`} title={g.label} aside={aside(g)} shut={g.key !== 'party'}>
          <p className="small muted">{g.blurb}</p>
          <div className="precs">
            {g.cards.map((c) => <SpendCardView key={c.key} c={c} evening={g.key === 'party'} buy={buy} letGo={letGo} />)}
          </div>
          {g.key === 'men' && (
            <>
              <div className="tab-label"><span>ON A WEEKLY</span><span>{v.weekly.length ? `${money(v.weekly.reduce((n, x) => n + x.price, 0))} a month` : ''}</span></div>
              <p className="small muted">An envelope on the first Friday, with no name on it. A man on a weekly comes quicker when you call him and now and then brings you a piece of work.</p>
              {v.weekly.length === 0 && <p className="muted small">Nobody yet.</p>}
              {v.weekly.map((x) => (
                <div key={x.ref.id} className="wk-row"><span><PersonLink p={x.ref} /></span><span className="muted small">{money(x.price)} a month</span><button className="btn" onClick={() => weekly(x.ref.id, false)}>Take him off</button></div>
              ))}
              {v.crew.length > 0 && <div className="tab-label"><span>YOUR MEN</span><span>who run with you</span></div>}
              {v.crew.map((x) => (
                <div key={x.ref.id} className="wk-row"><span><PersonLink p={x.ref} /></span><span className="muted small">{money(x.price)} a month</span><button className="btn" onClick={() => weekly(x.ref.id, true)}>Put him on a weekly</button></div>
              ))}
              {v.crew.length === 0 && v.weekly.length === 0 && <p className="muted small">You have no men of your own yet. Run a few jobs with the same hands and they will be, and they will expect to be fed.</p>}
            </>
          )}
        </Fold>
      ))}
    </>
  );
}

function SpendCardView({ c, evening, buy, letGo }: { c: SpendCard; evening: boolean; buy: (c: SpendCard, opt?: string, evening?: boolean) => void; letGo: (c: SpendCard) => void }) {
  const price = c.tiers ? `from ${money(c.price)}` : money(c.price);
  return (
    <div className={`prec spend${c.owned ? ' on' : ''}`}>
      <div className="top"><span className="l">{c.label}</span><span className="price">{price}{c.upkeep ? ` · ${money(c.upkeep)} a month` : ''}{evening && c.hours ? ` · ${c.hours}h` : ''}</span></div>
      <div className="h">{c.blurb}</div>
      <div className="fx small">{c.effect}</div>
      {c.note && <div className="muted small">{c.note}</div>}
      {c.tiers && <div className="tiers">{c.tiers.map((t) => <Tier key={t.key} t={t} go={() => buy(c, t.key, evening)} />)}</div>}
      <div className="foot">
        {c.owned && <span className="tag law">yours</span>}
        {!c.owned && !c.tiers && !c.enabled && c.reason && <span className="muted small">{c.reason}</span>}
        {c.tiers && !c.tiers.some((t) => t.enabled) && c.reason && <span className="muted small">{c.reason}</span>}
        {c.owned && <button className="btn" onClick={() => letGo(c)}>{c.sells ? `Sell it for ${money(c.sells)}` : 'Let it go'}</button>}
        {!c.owned && !c.tiers && <button className="btn primary" disabled={!c.enabled} title={c.reason} onClick={() => buy(c, undefined, evening)}>{evening ? 'Hold it' : 'Buy it'}</button>}
      </div>
    </div>
  );
}

function Tier({ t, go }: { t: SpendTier; go: () => void }) {
  return (
    <div className={`tier${t.enabled ? '' : ' off'}`}>
      <span className="nm">{t.label}</span>
      <span className="go"><span className="price">{money(t.price)}</span><button className="btn" disabled={!t.enabled} title={t.reason} onClick={go}>Hold it</button></span>
      <span className="hint">{t.hint}</span>
      {!t.enabled && t.reason && <span className="why">{t.reason}</span>}
    </div>
  );
}
