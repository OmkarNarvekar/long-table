import { useEffect, useState } from 'react';
import type { Decision } from '../../sim/types';
import { sim } from '../client';
import { play } from '../sound';
import { type StoryLetter, useNav } from '../components';
import { JOB_ART, LETTER_ART, MOMENT_ART, Vignette } from '../art';

const STAMPS: Record<string, string> = {
  kin_killed: 'A DEATH IN THE FAMILY', survived_attempt: 'AN ATTEMPT', beaten: 'A BEATING', insulted: 'IN PUBLIC', betrayed_spouse: 'AT HOME',
  affair_found: 'AT HOME', skim_found: 'THE ENVELOPES', plot_found: 'A WARNING', warned_of_plot: 'A WARNING', plot_betrayed: 'SOLD OUT',
  asked_to_join: 'A REQUEST', scheme_ready: 'READY', favour_called: 'A DEBT CALLED IN', favour_asked: 'A REQUEST', peace_offered: 'AN OFFER OF PEACE',
  new_boss: 'THE TABLE', promoted: 'THE TABLE', made: 'THE OATH', passed_over: 'THE TABLE', succession: 'THE HOUSE GOES ON', came_of_age: 'COMING OF AGE', house_ended: 'THE END',
  telling: 'THE TELLING', upbringing: 'THE CHILDREN', marriage_offer: 'A MATCH', notice: 'NOTICE',
  petition: 'A PETITION', racket_given: 'THE STREET', faction_invite: 'A QUIET WORD', faction_demand: 'A QUIET WORD', war: 'WAR', sitdown: 'THE SIT-DOWN',
  commission_vote: 'THE COMMISSION', op_result: 'THE STREET', election: 'ELECTION NIGHT', case_known: 'THE LAW', indicted: 'INDICTED', trial_lawyer: 'THE TRIAL',
  trial_witness: 'THE TRIAL', verdict: 'THE VERDICT', verdict_news: 'THE VERDICT', law_trouble: 'THE LAW', witness: 'A WITNESS', rat_sign: 'A RAT',
  rat_found: 'A RAT', test_result: 'THE TEST', flip_offer: 'AN OFFER', exposed: 'THE PAPERS', yard_test: 'THE YARD', guard_offer: 'THE YARD', propose_made: 'THE BOOKS',
  job_beat: 'THE WORK', job_done: 'THE WORK', pinched: 'PICKED UP', deniable_report: 'OFF THE BOOKS', deniable_caught: 'OFF THE BOOKS',
  deniable_cracking: 'OFF THE BOOKS', deniable_flipped: 'OFF THE BOOKS', moment: 'LATER THAT NIGHT', christening: 'THE FONT', neighbour: 'A REQUEST',
  priest_visit: 'THE PARISH',
  crackdown: 'THE CRACKDOWN', cd_inside: 'THE CRACKDOWN', cd_witness: 'THE CRACKDOWN', cd_lead: 'THE CRACKDOWN', cd_feed: 'THE CRACKDOWN', cd_strings: 'THE CRACKDOWN',
  cd_raid: 'A TELEPHONE CALL', cd_squeeze: 'THE CRACKDOWN', cd_end: 'THE CRACKDOWN', war_ambush: 'THE WAR', war_chance: 'THE WAR', war_defector: 'THE WAR',
  war_feeler: 'THE WAR', war_restless: 'THE MATTRESSES',
  era_turn: 'THE TIMES', navy_deal: 'THE NAVY', draft_notice: 'THE DRAFT BOARD', home_from_war: 'HOME', summit_invite: 'AN INVITATION',
  subpoena: 'A SUBPOENA', island_offer: 'AN OFFER', island_rumours: 'THE ISLAND', northmoor_offer: 'AN OFFER', northmoor_sale: 'AN OFFER',
  pl_soldier: 'THE BEGINNING', pl_street: 'THE BEGINNING', pl_born: 'THE BEGINNING', pl_married: 'THE BEGINNING', pl_godson: 'THE BEGINNING',
  pl_recognised: 'THE BEGINNING', pl_professional: 'THE BEGINNING', pl_boat: 'THE BEGINNING', pl_inside: 'THE BEGINNING', pl_defector: 'THE BEGINNING',
};

function artFor(d: Decision): string {
  const c = d.ctx ?? {};
  if (typeof c.art === 'string') return c.art;
  if (d.kind === 'moment' && typeof c.kind === 'string') return MOMENT_ART[c.kind] ?? 'bar';
  if ((d.kind === 'job_beat' || d.kind === 'job_done') && typeof c.cat === 'string') return JOB_ART[c.cat] ?? 'alley';
  return LETTER_ART[d.kind] ?? 'paper';
}

export function DecisionCard({ d }: { d: Decision }) {
  const nav = useNav();
  const [result, setResult] = useState<string>();
  const [chosen, setChosen] = useState<string>();
  useEffect(() => { setResult(undefined); setChosen(undefined); }, [d.id]);
  const choose = async (key: string) => {
    play('choose');
    setChosen(key);
    const r = await sim.command<string>({ c: 'decide', id: d.id, key });
    if (r) setResult(r); else nav.refresh();
    if (!r) setChosen(undefined);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (chosen) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setResult(undefined); setChosen(undefined); nav.refresh(); } return; }
      const n = Number(e.key);
      if (n >= 1 && n <= d.options.length && !d.options[n - 1].off) { e.preventDefault(); choose(d.options[n - 1].key); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="dec-title">
      <div className="letter">
        <Vignette k={artFor(d)} />
        <div className="stamp"><span>{typeof d.ctx?.stamp === 'string' ? d.ctx.stamp : STAMPS[d.kind] ?? 'A MATTER'}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="dec-title">{d.title}</h2>
        <div className="body">{d.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
        {!chosen && (
          <div className="opts">
            {d.options.map((o, i) => (
              <button key={o.key} className="opt" disabled={o.off} onClick={() => choose(o.key)}>
                <span className="type muted" style={{ marginRight: 8 }}>{i + 1}</span>{o.label}{o.req && <span className="req">{o.req}</span>}
                {o.hint && <span className="hint">{o.hint}</span>}
                {o.facts && (
                  <span className="facts-line">
                    {o.facts.odds !== undefined && <span><b>{o.facts.odds} in 100</b>{o.facts.basis ? `, ${o.facts.basis}` : ''}.</span>}
                    {o.facts.good && <span><i>If it holds:</i> {o.facts.good}.</span>}
                    {o.facts.bad && <span><i>If it does not:</i> {o.facts.bad}.</span>}
                    {o.facts.because && <span className="because">{o.facts.because}</span>}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {chosen && result && (
          <>
            <div className="result">{result.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
            <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn primary" autoFocus onClick={() => { setResult(undefined); setChosen(undefined); nav.refresh(); }}>Go on</button></div>
          </>
        )}
      </div>
    </div>
  );
}

/** What happened when the player did something: a letter in the middle of the page, closed with a click or Enter. */
export function StoryCard({ l, onClose }: { l: StoryLetter; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="story-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="letter story">
        <Vignette k={l.art} />
        <div className="stamp"><span>{l.stamp ?? 'YOUR OWN HAND'}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="story-title">{l.title}</h2>
        <div className="body">{l.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
        <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn primary" autoFocus onClick={onClose}>Go on</button></div>
      </div>
    </div>
  );
}
