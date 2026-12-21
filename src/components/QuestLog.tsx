import type {LocalPerson} from "../questBrief";
import { useState } from "react";
import { DialogButton, Focusable } from "@decky/ui";
import type { Turn } from "../api";
import { QuestFocus } from "./QuestFocus";
import { beforeChoice } from "../questAction";
import { taskRows } from "../logFocus";
import { getLocale, useT } from "../i18n";
import { getChat, toggleStep, answerLooksDone } from "../store";

/**
 * The answer's quest log, like the desktop app's: its title, then the 1-4 things to keep in mind (steps to take,
 * choices labelled, warnings in amber): each a short objective with one line saying where or how, or for older answers
 * the longer step with the answer's sentence under it. The original remove action (owner, Nov 20 2026) stored the same indexes.
 * Keep those completions visible now so Steam focus stays on the same row and A can undo it at any time.
 * In a fight the steps are the Battle plan (this turn's action, kill order, key tactic), with Next turn under them: a
 * fresh screenshot and a short question for whoever acts now.
 */
export function QuestLog({
  turn,
  turnIndex,
  people,
  busy,change,item,detailMedia,
  onNextTurn,
  nextTurnDisabled,
  ask,
}: {
  ask: (question:string)=>void;
  turn: Turn;
  turnIndex: number;
  people?:LocalPerson[];
  change:(turn:Turn,index:number,done:boolean)=>void;
  busy:boolean;
  item?:React.ReactNode;
  detailMedia?:React.ReactNode;
  onNextTurn?: () => void;
  nextTurnDisabled?: boolean;
}) {
  const t = useT();
  const [expanded,setExpanded] = useState(false);
  const rows=taskRows(turn);
  const steps=turn.steps || [];
  const current=rows.find(r=>!r.done);
  const leading=!turn.combat && beforeChoice(steps,Number(current?.id));
  const warning=steps.find((s,i)=>s.kind==="warning" && (i>0 || turn.combat));
  if (!rows.length) return null;
  return (
    <Focusable className="qc-pts qc-focus-log" flow-children="vertical">
      {leading && <div className="qc-note" style={{color:"#f6d399"}}>⚠ {steps[0].text}</div>}
      <QuestFocus playing item={item} locale={getLocale()} people={people} Button={DialogButton} rows={rows}
        heading={turn.combat?t("log.battle"):undefined}
        goal={turn.title || rows[0].text} complete={!current}
        toggle={s=>{if(!busy&&getChat().history[turnIndex]===turn){change(turn,Number(s.id),!s.done);toggleStep(turnIndex,Number(s.id));}}}
        expanded={expanded} expand={setExpanded} context={!turn.combat} ask={ask}>{detailMedia}</QuestFocus>
      {!leading && current && warning && (turn.combat || rows.length===1 || expanded) && <div className="qc-note" style={{color:"#f6d399"}}>⚠ {warning.label || warning.text}</div>}
      {/* Looks done (Nov 20 2026): a later screenshot showed this step finished. Offered, never removed by itself. */}
      {turn.looksDone !== undefined && current?.id===String(turn.looksDone) && steps[turn.looksDone] && (
        <div className="qc-looks">
          <div className="qc-note">✓ {t("log.looksDone", { step: steps[turn.looksDone]?.label || steps[turn.looksDone]?.text || "" })}</div>
          <Focusable flow-children="horizontal" style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <DialogButton className="qc-mini-btn" disabled={busy} onClick={() => {if(getChat().history[turnIndex]!==turn)return;change(turn,turn.looksDone!,true);answerLooksDone(turnIndex,true)}}>{t("log.looksDoneYes") + " ✓"}</DialogButton>
            <DialogButton className="qc-mini-btn" onClick={() => answerLooksDone(turnIndex, false)}>{t("log.looksDoneNo")}</DialogButton>
          </Focusable>
        </div>
      )}

      {turn.combat && onNextTurn && (
        <DialogButton className="qc-next-turn" disabled={nextTurnDisabled} onClick={onNextTurn}>
          ⟳ {t("log.nextTurn")}
          <span className="qc-pt-sub">{t("log.nextTurnHint")}</span>
        </DialogButton>
      )}
    </Focusable>
  );
}
