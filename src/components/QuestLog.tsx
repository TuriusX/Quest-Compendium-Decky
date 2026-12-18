import { useEffect, useState } from "react";
import { DialogButton, Focusable } from "@decky/ui";
import type { Turn } from "../api";
import { useT } from "../i18n";
import { toggleStep, answerLooksDone } from "../store";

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
  onNextTurn,
  nextTurnDisabled,
  compact = false,
}: {
  compact?: boolean;
  turn: Turn;
  turnIndex: number;
  onNextTurn?: () => void;
  nextTurnDisabled?: boolean;
}) {
  const t = useT();
  // The A button hint shows the first 3 times the log has steps, then never (owner, Nov 24 2026, Deck audit).
  const [showHint] = useState(() => { try { return Number(localStorage.getItem("qc-check-hint-seen") || 0) < 3; } catch { return true; } });
  useEffect(() => { if (!showHint) return; try { localStorage.setItem("qc-check-hint-seen", String(Number(localStorage.getItem("qc-check-hint-seen") || 0) + 1)); } catch { /* fine */ } }, [showHint]);
  const [expanded, setExpanded] = useState(false);
  const steps = turn.steps ?? [];
  if (!steps.length && !turn.title) return null;
  const done = new Set(turn.doneSteps ?? []);
  const current = steps.findIndex((s, i) => !done.has(i) && s.kind !== "warning");
  const visible = (i: number) => i === current || (!done.has(i) && steps[i].kind === "warning");
  const fold = compact && !turn.combat && steps.some((_, i) => !visible(i));
  const count = steps.reduce((n, _, i) => n + Number(done.has(i)), 0);

  return (
    <div className="qc-pts">
      {turn.title && (
        <Focusable className="qc-block qc-h" focusClassName="qc-focused" noFocusRing>
          {turn.title}
        </Focusable>
      )}
      {steps.length > 0 && (
        <div className={turn.combat ? "qc-log-sec qc-log-battle" : "qc-log-sec"}>
          {t(turn.combat ? "log.battle" : "log.answer")}
          <span className="qc-count" aria-live="polite">{count} / {steps.length}</span>
          <span className="qc-progress" aria-hidden="true">{steps.map((_, i) => <i key={i} className={done.has(i) ? "filled" : ""} />)}</span>
        </div>
      )}
      {steps.map((s, i) => {
        if (fold && !expanded && !visible(i)) return null;
        const checked = done.has(i);
        // The short objective and its where / how line when the answer has them, else the longer step and its sentence.
        const main = s.label || s.text;
        const text = s.kind === "choice" ? t("log.choice", { text: main }) : main;
        const sub = s.label ? s.where || "" : s.detail || "";
        return (
          <DialogButton
            key={i}
            aria-pressed={checked}
            className={`qc-pt${checked ? " qc-pt-done" : ""}${s.kind === "warning" ? " qc-step-warn" : ""}`}
            onClick={() => { if (compact) setExpanded(true); toggleStep(turnIndex, i); }}
          >
            <span className={s.kind === "warning" ? "qc-badge qc-badge-warn" : "qc-badge"}>
              {checked ? "✓" : s.kind === "warning" ? "!" : i + 1}
            </span>
            <span className="qc-pt-text">
              <span className="qc-pt-label">{text}</span>
              {sub && <span className="qc-pt-sub">{sub}</span>}
            </span>
          </DialogButton>
        );
      })}
      {fold && (
        <DialogButton className="qc-fold" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "▴ " + t("logfacts.showLess") : "▾ " + t("logfacts.showAll", { n: steps.length })}
        </DialogButton>
      )}
      {/* Looks done (Nov 20 2026): a later screenshot showed this step finished. Offered, never removed by itself. */}
      {turn.looksDone !== undefined && steps[turn.looksDone] && !done.has(turn.looksDone) && (
        <div className="qc-looks">
          <div className="qc-note">✓ {t("log.looksDone", { step: steps[turn.looksDone]?.label || steps[turn.looksDone]?.text || "" })}</div>
          <Focusable flow-children="horizontal" style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <DialogButton className="qc-mini-btn" onClick={() => answerLooksDone(turnIndex, true)}>{t("log.looksDoneYes")}</DialogButton>
            <DialogButton className="qc-mini-btn" onClick={() => answerLooksDone(turnIndex, false)}>{t("log.looksDoneNo")}</DialogButton>
          </Focusable>
        </div>
      )}
      {steps.length > 0 && showHint && <div className="qc-note qc-muted">{t("log.checkHint")}</div>}
      {turn.combat && onNextTurn && (
        <DialogButton className="qc-next-turn" disabled={nextTurnDisabled} onClick={onNextTurn}>
          ⟳ {t("log.nextTurn")}
          <span className="qc-pt-sub">{t("log.nextTurnHint")}</span>
        </DialogButton>
      )}
    </div>
  );
}
