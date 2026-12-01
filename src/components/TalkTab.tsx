// The Talk tab (owner, Dec 1 2026: "redesign the decky app around talk first"; design page
// https://claude.ai/artifact/2nWSfTxgRTTT2sd3Xqkm36): what the panel opens on. A to talk (it sends when you stop
// talking; A again sends now, B cancels), the reply written and read by the game's narrator, X Go deeper (a full answer
// in Ask), Y Say it again. Typing, two quick questions and Help me here sit under it.
import { DialogButton, Focusable, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import type { ReactNode } from "react";
import { FaMicrophone } from "react-icons/fa";
import { useT } from "../i18n";
import { cancelListening, lastExchange, listen, sayAgain, send, setTalkPref, stopVoice, talkPrefs, useTalk, type TalkCtx } from "../talk";

export function TalkTab({ ctx, ready, canListen, onDeeper, onHelp, helping, typeBox }: {
  ctx: TalkCtx;
  ready: boolean;
  /** The Deck has a recorder (pw-record or arecord). */
  canListen: boolean;
  /** Go deeper: the question asked again as a full answer, in Ask. */
  onDeeper: (q: string) => void;
  onHelp: () => void;
  helping: boolean;
  /** The typed box (the panel's AskBox, sending to Talk). */
  typeBox: ReactNode;
}) {
  const t = useT();
  const s = useTalk();
  const prefs = talkPrefs();
  const last = lastExchange();
  const busy = s.phase === "thinking";
  const deeper = () => {
    const ex = lastExchange();
    if (ex && !busy) onDeeper(ex.q);
  };
  const again = () => {
    if (lastExchange() && !busy) sayAgain(ctx);
  };
  const mic = () => {
    if (ready && !busy) void listen(ctx);
  };
  const micLabel = s.phase === "listening" ? t("talkt.listening") : s.phase === "thinking" ? t("talkt.thinking") : last ? t("talkt.answerBack") : t("talkt.press");
  const micSub = s.phase === "listening" ? t("talkt.listeningSub") : s.phase === "thinking" ? "" : t("talkt.pressSub");
  // The last two exchanges, oldest first, then the reply being written.
  const shown = s.msgs.slice(-4);

  return (
    <PanelSection>
      <PanelSectionRow>
        <Focusable
          className="qc-talk-wrap"
          flow-children="vertical"
          onSecondaryButton={deeper}
          onSecondaryActionDescription={last ? t("talkt.deeper") : undefined}
          onOptionsButton={again}
          onOptionsActionDescription={last ? t("talkt.again") : undefined}
        >
          {canListen ? (
            <Focusable
              className={`qc-talk-mic${s.phase === "listening" ? " qc-talk-live" : ""}${!ready || busy ? " qc-talk-off" : ""}`}
              focusClassName="qc-talk-focus"
              noFocusRing
              autoFocus
              onActivate={mic}
              onClick={mic}
              onOKActionDescription={s.phase === "listening" ? t("talkt.sendNow") : t("tab.talk")}
              onCancelButton={s.phase === "listening" ? () => void cancelListening() : undefined}
              onCancelActionDescription={s.phase === "listening" ? t("talkt.cancel") : undefined}
            >
              <span className="qc-talk-mic-dot" aria-hidden="true"><FaMicrophone /></span>
              <span className="qc-talk-mic-big">{micLabel}</span>
              {micSub && <span className="qc-talk-mic-sub">{micSub}</span>}
            </Focusable>
          ) : (
            <div className="qc-note qc-muted">{t("talkt.noMic")}</div>
          )}

          {(shown.length > 0 || s.live) && (
            <div className="qc-talk-conv">
              {shown.map((m) => (
                <div key={m.id} className={m.role === "user" ? "qc-talk-you" : "qc-talk-ai"}>
                  {m.role === "assistant" && <div className="qc-talk-who">{prefs.immersive ? t("talkt.narrator") : t("talkt.reply")}</div>}
                  {m.text}
                </div>
              ))}
              {s.live && (
                <>
                  {s.live.q && <div className="qc-talk-you">{s.live.q}</div>}
                  <div className="qc-talk-ai qc-talk-writing">
                    <div className="qc-talk-who">{prefs.immersive ? t("talkt.narrator") : t("talkt.reply")}</div>
                    {s.live.text || "…"}
                  </div>
                </>
              )}
            </div>
          )}
          {s.error && <div className="qc-note qc-err">{s.error}</div>}

          {last && !busy && (
            <Focusable className="qc-presets" flow-children="horizontal">
              <DialogButton onClick={deeper}>{t("talkt.deeper")}</DialogButton>
              {s.phase === "speaking" ? (
                <DialogButton onClick={() => stopVoice()}>{t("talkt.stop")}</DialogButton>
              ) : prefs.read ? (
                <DialogButton onClick={again}>{t("talkt.again")}</DialogButton>
              ) : null}
            </Focusable>
          )}
        </Focusable>
      </PanelSectionRow>

      <PanelSectionRow>
        <Focusable className="qc-presets" flow-children="horizontal">
          <DialogButton disabled={!ready || busy} onClick={() => void send({ text: t("talkt.qNow") }, ctx)}>{t("talkt.qNow")}</DialogButton>
          <DialogButton disabled={!ready || busy} onClick={() => void send({ text: t("talkt.qMiss") }, ctx)}>{t("talkt.qMiss")}</DialogButton>
        </Focusable>
      </PanelSectionRow>
      <PanelSectionRow>
        <Focusable className="qc-help-row" flow-children="horizontal">
          <DialogButton className="qc-help-btn" disabled={helping} onClick={onHelp}>
            {helping ? t("help.working") : t("help.button")}
          </DialogButton>
        </Focusable>
      </PanelSectionRow>
      {typeBox}

      <PanelSectionRow>
        <ToggleField label={t("talkt.immersive")} description={t("talkt.immersiveSub")} checked={prefs.immersive} onChange={(v) => setTalkPref("immersive", v)} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t("talkt.read")} checked={prefs.read} onChange={(v) => setTalkPref("read", v)} />
      </PanelSectionRow>
      {canListen && (
        <PanelSectionRow>
          <ToggleField label={t("talkt.relisten")} description={t("talkt.relistenSub")} checked={prefs.relisten} onChange={(v) => setTalkPref("relisten", v)} />
        </PanelSectionRow>
      )}
      {s.left !== null && (
        <PanelSectionRow>
          <div className="qc-note qc-muted">{s.left === 1 ? t("talkt.leftOne") : t("talkt.left", { n: s.left })}</div>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}
