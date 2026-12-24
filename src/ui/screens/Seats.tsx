import type { SeatRow, SeatsView } from '../../sim/view3';
import type { BizView } from '../../sim/viewtypes';
import { Fold, Hover, Loading, money, PersonLink, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';

const HOLD_TIP: Record<string, string> = {
  owned: 'On your payroll. They do what they are paid to do, mostly, and they never miss a Friday.',
  compromised: 'You know something about them. Cheaper than an envelope, and they would love to see you dead for it.',
  indebted: 'Their family owes yours. A debt can be called in.',
  friendly: 'Well disposed to your people. Not bought, not yet. They take the free lunch and call it a coincidence.',
  neutral: 'Nobody has reached them, or nobody you know.',
  crusader: 'An honest one, with a cause. Money is an insult to them, and a threat is a headline. Give them a wide berth, and a very wide funeral.',
};
const ART: Record<string, string> = { drop: 'envelope', envelope: 'envelope', secret: 'paper', favour: 'envelope', threat: 'street', dig: 'telephone' };

const mine = (i: SeatsView['insts'][number]) => i.seats.filter((x) => x.holdKey === 'owned').length;

export function SeatsScreen() {
  const nav = useNav();
  const v = useQuery<SeatsView>({ q: 'seats' });
  if (!v) return <Loading what="Reading the city directory" />;
  const act = async (b: BizView, row: SeatRow) => {
    const r = await sim.command<string>({ c: 'seat', key: b.key, target: row.id });
    if (!r) { nav.refresh(); return; }
    nav.letter({ title: `${row.title}${row.holder ? `: ${row.holder.first} ${row.holder.last}` : ''}`, text: r, art: ART[b.key] ?? 'envelope', stamp: 'SEATS OF POWER' });
  };
  return (
    <div className="seats">
      <h1>Seats of Power</h1>
      <p className="ink2">Every office in New Harrow has a man in it, and every man has a price, a debt, a secret or a cause. Whoever holds the offices decides whose doors are kicked in, whose case is heard and whose name is in the paper. Pay the ones you can, frighten the ones you must, and leave the honest ones alone.</p>
      <div className="ledger-top">
        <div className="big-number"><span className="k">Your outfit's payroll</span><span className="v">{money(v.payroll)}</span><span className="small muted">a month, in envelopes</span></div>
        {v.cover.map((c) => (
          <div key={c.label} className="big-number"><span className="k">{c.label}</span><span className="v cover-word">{c.word}</span></div>
        ))}
      </div>
      {v.canApproach ? <div className="notice">{v.canApproach}</div> : v.reach && <p className="small muted">{v.reach}</p>}

      {v.elections.length > 0 && (
        <>
          <div className="tab-label"><span>ELECTIONS</span></div>
          {v.elections.map((e, i) => (
            <div key={i} className="election">
              <div><b className="cond">{e.office}</b> <span className="muted small">{e.date}</span></div>
              {e.candidates.map((c, j) => (
                <div key={j} className="cand-row">
                  <span>{c.ref ? <PersonLink p={c.ref} /> : 'A candidate'}{c.reformer && <span className="tag law">reform</span>}{c.backed && <span className="tag blood">your money</span>}</span>
                  <span className="op-bar"><i style={{ width: `${c.share}%` }} /></span>
                  <span className="num">{c.share}%</span>
                </div>
              ))}
            </div>
          ))}
        </>
      )}

      {[...v.insts].sort((x, y) => mine(y) - mine(x)).map((inst) => {
        const own = mine(inst), n = inst.seats.length;
        const aside = own ? `${own} of ${n} in your pocket` : `${n} ${n === 1 ? 'seat' : 'seats'}, none yours`;
        if (inst.key === 'police') {
          return (
            <Fold key={inst.key} id="seats.police" title="POLICE" aside={own ? `${own} desks yours` : 'the Department'}>
              <p className="small muted">{inst.blurb}</p>
              <div className="notice">The police are the Department now: the captains and what each one wants, the commissioner, vice and the detectives, and what can be asked of them. It has a page of its own. <button className="plink" onClick={() => nav.go('law')}>Go to the Department</button></div>
            </Fold>
          );
        }
        return (
          <Fold key={inst.key} id={`seats.${inst.key}`} title={inst.label.toUpperCase()} aside={aside}>
            <p className="small muted">{inst.blurb}</p>
            {inst.seats.map((s) => (
              <div key={s.id} className={`seat-row ${s.holdKey}`}>
                <div className="who">
                  <div className="t">{s.title}</div>
                  <div className="small muted">{[s.title.toLowerCase().includes(s.label.toLowerCase()) ? '' : s.label, s.area].filter(Boolean).join(', ')}{s.elected && s.next ? `${s.area || !s.title.toLowerCase().includes(s.label.toLowerCase()) ? '. ' : ''}Up for election ${s.next}` : ''}</div>
                  <div className="small">{s.holder ? <PersonLink p={s.holder} /> : <span className="muted">vacant</span>}</div>
                </div>
                <div className="hold">
                  <Hover tip={<div className="small">{HOLD_TIP[s.holdKey]}</div>}><span className={`hold-word ${s.holdKey}`}>{s.hold}</span></Hover>
                  {s.pay ? <div className="small">{money(s.pay)} a month from you</div> : <div className="small muted">their price: about {money(s.price)} a month</div>}
                  {s.theirs && <div className="small blood">in {s.theirs}'s pocket</div>}
                  {s.crusade && <div className="small law">{s.crusade}</div>}
                </div>
                <div className="actions compact">
                  {!v.canApproach && s.actions.map((b) => (
                    <button key={b.key} className={`act${b.key === 'threat' ? ' hard' : ''}`} disabled={!b.enabled} title={b.enabled ? `${b.hint} Two hours.` : b.reason} onClick={() => act(b, s)}>
                      <span className="l">{b.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </Fold>
        );
      })}
    </div>
  );
}
