import { useEffect, useState } from 'react';
import type { Decision } from '../../sim/types';
import type { DecisionView } from '../../sim/viewtypes';
import { sim } from '../client';
import { play } from '../sound';
import { BLANK, Named, T, type StoryLetter, useNav } from '../components';
import { JOB_ART, LETTER_ART, MOMENT_ART, Vignette } from '../art';

const STAMPS: Record<string, string> = {
  match_offer: 'THE FAMILY', match_counter: 'THE FAMILY', match_bolt: 'THE FAMILY', kin_wedding: 'THE FAMILY', kin_asks: 'THE FAMILY', kin_war: 'THE FAMILY', kin_widow: 'THE FAMILY', kin_blood: 'THE FAMILY', heir_passed: 'THE FAMILY', heir_lesson: 'THE FAMILY', heir_brother: 'THE CHAIR',
  kin_killed: 'A DEATH IN THE FAMILY', survived_attempt: 'AN ATTEMPT', beaten: 'A BEATING', insulted: 'IN PUBLIC', betrayed_spouse: 'AT HOME',
  affair_found: 'AT HOME', romance_found: 'FOUND OUT', skim_found: 'THE ENVELOPES', plot_found: 'A WARNING', warned_of_plot: 'A WARNING', plot_betrayed: 'SOLD OUT',
  asked_to_join: 'A REQUEST', scheme_ready: 'READY', favour_called: 'A DEBT CALLED IN', favour_asked: 'A REQUEST', peace_offered: 'AN OFFER OF PEACE',
  new_boss: 'THE TABLE', promoted: 'THE TABLE', made: 'THE OATH', passed_over: 'THE TABLE', succession: 'THE HOUSE GOES ON', came_of_age: 'COMING OF AGE', house_ended: 'THE END',
  telling: 'THE TELLING', upbringing: 'THE CHILDREN', marriage_offer: 'A MATCH', notice: 'NOTICE',
  petition: 'A PETITION', racket_given: 'THE STREET', faction_invite: 'A QUIET WORD', faction_demand: 'A QUIET WORD', war: 'WAR', sitdown: 'THE SIT-DOWN',
  commission_vote: 'THE COMMISSION', op_result: 'THE STREET', election: 'ELECTION NIGHT', case_known: 'THE LAW', indicted: 'INDICTED', trial_lawyer: 'THE TRIAL',
  trial_witness: 'THE TRIAL', verdict: 'THE VERDICT', verdict_news: 'THE VERDICT', law_trouble: 'THE LAW', witness: 'A WITNESS', rat_sign: 'A RAT',
  rat_found: 'A RAT', test_result: 'THE TEST', flip_offer: 'AN OFFER', exposed: 'THE PAPERS', yard_test: 'THE YARD', guard_offer: 'THE YARD', propose_made: 'THE BOOKS',
  score_word: 'THE FILE', score_tonight: 'TONIGHT', score_night: 'TONIGHT', score_short: 'THE SHORT ENVELOPE', score_face: 'A WITNESS', score_letters: 'WHAT WAS IN THE BOX', score_loud: 'LOOSE MONEY', score_back: 'WHAT WAS IN THE BOX',
  job_beat: 'THE WORK', job_done: 'THE WORK', pinched: 'PICKED UP', deniable_report: 'OFF THE BOOKS', deniable_caught: 'OFF THE BOOKS',
  deniable_cracking: 'OFF THE BOOKS', deniable_flipped: 'OFF THE BOOKS', moment: 'LATER THAT NIGHT', christening: 'THE FONT', neighbour: 'A REQUEST', home_trouble: 'TROUBLE AT HOME', help_offered: 'AN OFFER OF HELP',
  priest_visit: 'THE PARISH', talk_call: 'A WORD WITH YOU', word_due: 'YOUR WORD', word_broke: 'A BROKEN WORD', word_house: 'YOUR WORD', word_inherited: 'YOUR WORD', chair_refused: 'THE TABLE', plot_seen: 'SOMEBODY NOTICED',
  gather_photo: 'IN A DRAWER', gather_wedding: 'AN INVITATION', gather_wake: 'A DEATH', gather_table: 'AN INVITATION', gather_feast: "THE SAINT'S DAY", gather_ours: 'A DEATH IN THE FAMILY', gather_own: 'YOUR OWN TABLE',
  seat_offer: 'THE TABLE', picked_offer: 'A PLACE FOR YOU', feared_yours: 'YOUR NAME', feared_warning: 'A WARNING', feared_price: 'A PRICE', feared_due: 'WHAT CAME OF IT', feared_last: 'A WARNING', name_second: 'YOUR TABLE',
  gripe_ask: 'YOUR TABLE', gripe_mine: 'YOUR CREW',
  work_taken: 'WHOSE WORK IT WAS', work_mine: 'WHOSE WORK IT WAS', work_rule: 'YOUR TABLE',
  pen_yard: 'YARD TIME', pen_fix: 'THE YARD', pen_owed: 'A DEBT', pen_done: 'THE YARD', pen_minder: 'YOUR TABLE', pen_raid: 'TROUBLE COMING', pen_visit: 'VISITING DAY', pen_hole: 'THE HOLE', pen_gate: 'THE GATE', pen_back: 'YOUR TABLE', pen_friend: 'FROM INSIDE',
  cn_waiting: 'YOUR TABLE', cn_urgent: 'YOUR TABLE', cn_played: 'YOUR TABLE', cn_raid: 'TROUBLE COMING', cn_held: 'IN THE NIGHT', cn_lost: 'IN THE NIGHT', cn_name: 'THE CORNER', cn_fall: 'THE CORNER', cn_heir: 'THE CORNER', cn_ride: 'THE CORNER', cn_dinner: 'LUNCH', cn_rules: 'THE MOUNTAINS', cn_short: 'THE ENVELOPE', cn_angle: 'AN ANGLE', cn_copied: 'AN ANGLE', cn_sold: 'YOUR FRIENDS', cn_table_found: 'YOUR FRIENDS', cn_owner: 'THE CORNER', cn_theft: 'THE CORNER',
  conn_touched: 'WITH YOU', conn_pinched: 'WITH YOU', conn_trouble: 'WITH YOU', post_restless: 'IN HAND',
  house_name: 'IN HAND', house_matter: 'IN HAND',
  crew_aim: 'THE CREW', crew_name: 'THE CREW', crew_wrong: 'THE CREW', crew_square: 'THE CREW', crew_even: 'THE CREW', man_asks: 'THE CREW', man_inside: 'PICKED UP', man_drifting: 'THE CREW',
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

/** A letter that has been answered, and what came of it. */
export type Answered = { d: DecisionView; result: string };

export function DecisionCard({ d, done, setDone }: { d: DecisionView; done?: Answered; setDone: (a: Answered | undefined) => void }) {
  const nav = useNav();
  // The letter that was answered stays on the desk, with what came of it, until the player says "Go on": the next letter
  // in the pile (it may already be waiting) must not take its place before the outcome has been read. The page keeps hold of
  // it (App.tsx), because the last letter in the pile is gone from the desk the moment it is answered.
  const [sending, setSending] = useState(false);
  const shown = done?.d ?? d;
  const choose = async (key: string) => {
    if (sending || done) return;
    play('choose');
    setSending(true);
    const asked = d;
    const r = await sim.command<string>({ c: 'decide', id: asked.id, key });
    setSending(false);
    const off = asked.kind === 'score_word' && key === 'open';   // straight to the plan, and nothing to read first
    if (key === 'corner' && !r) nav.go('rackets');   // the letter only said that there was something to see to
    if (off) { nav.score(Number(asked.ctx.job)); sim.command({ c: 'read' }); }
    if (r && !off) setDone({ d: asked, result: r }); else nav.refresh();
  };
  const goOn = () => { setDone(undefined); sim.command({ c: 'read' }); nav.refresh(); };
  // A letter is answered by clicking an answer, and by nothing else: no stray key, and no click beside the paper, can answer
  // it for the player (the speed keys 1 to 5 used to pick the matching option). Once it is answered, Enter reads on.
  useEffect(() => {
    if (!done) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); goOn(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="dec-title">
      <div className="letter">
        <Vignette k={artFor(shown)} />
        <div className="stamp"><span>{typeof shown.ctx?.stamp === 'string' ? shown.ctx.stamp : STAMPS[shown.kind] ?? 'A MATTER'}</span><span>{sim.latest?.dateLong}</span></div>
        <h2 id="dec-title">{shown.title}</h2>
        <div className="body">{(() => { const seen = new Set<number>(); return shown.text.split('\n\n').map((p, i) => <p key={i}><Named text={p} who={(shown as DecisionView).who} seen={seen} /></p>); })()}{BLANK.test(shown.text) && <p className="small muted"><T k="blank">The blanks</T> are words that you don't know yet.</p>}</div>
        {!done && (
          <div className="opts">
            {shown.options.map((o, i) => (
              <button key={o.key} className="opt" disabled={o.off || sending} onClick={() => choose(o.key)}>
                <span className="type muted" style={{ marginRight: 8 }}>{i + 1}</span>{o.label}{o.req && <span className="req">{o.req}</span>}
                {o.hint && <span className="hint">{o.hint}</span>}
                {o.facts && (
                  <span className="facts-line">
                    {o.facts.odds !== undefined && <span><b>{o.facts.odds} in 100</b>{o.facts.basis ? `, ${o.facts.basis}` : ''}.</span>}
                    {o.facts.good && <span><i>{o.facts.odds === undefined ? "Then:" : "If it holds:"}</i> {o.facts.good}.</span>}
                    {o.facts.bad && <span><i>If it does not:</i> {o.facts.bad}.</span>}
                    {o.facts.because && <span className="because">{o.facts.because}</span>}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {done && (
          <>
            <div className="result">{done.result.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
            <div style={{ marginTop: 14, textAlign: 'right' }}><button className="btn primary" autoFocus onClick={goOn}>Go on</button></div>
          </>
        )}
      </div>
    </div>
  );
}

/** What happened when the player did something: a letter in the middle of the page, closed with its button, Enter or Escape. */
export function StoryCard({ l, onClose }: { l: StoryLetter; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="veil" role="dialog" aria-modal="true" aria-labelledby="story-title">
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
