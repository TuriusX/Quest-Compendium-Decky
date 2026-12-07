// The Talk tab (owner, Dec 1 2026: "redesign the decky app around talk first"; design page
// https://claude.ai/artifact/2nWSfTxgRTTT2sd3Xqkm36): what the panel opens on. A to talk (it sends when you stop
// talking; A again sends now, B cancels), the reply written and read by the game's narrator, X Go deeper (a full answer
// in Ask, also the big button under the reply, or say "tell me more"), Y Say it again. Two quick questions and Type instead (a dialog: owner, Dec 1 2026) sit under it. (Help me
// here was taken out on Dec 1 2026, owner: "It is not needed anymore in these apps.")
// Dec 7 2026 (owner: "Go with Quick and Full, start in Full"): Talk is shown as Quick, Ask as Full, Go deeper as Full
// answer; each reply is labelled Quick answer, and an empty Quick tab says what it gives and where the rest is.
import { DialogButton, Focusable, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { FaChevronRight, FaKeyboard, FaMicrophone, FaRegCommentDots, FaSearchPlus } from "react-icons/fa";
import { useT } from "../i18n";
import { openTyping } from "./TypeModal";
import { DEEPER_NOTE, cancelListening, lastExchange, listen, sayAgain, send, setTalkPref, stopVoice, talkPrefs, useTalk, type TalkCtx } from "../talk";

export function TalkTab({ ctx, ready, canListen, onDeeper }: {
  ctx: TalkCtx;
  ready: boolean;
  /** The Deck has a recorder (pw-record or arecord). */
  canListen: boolean;
  /** Go deeper: the question asked again as a full answer, in Ask. */
  onDeeper: (q: string) => void;
}) {
  const t = useT();
  const s = useTalk();
  const prefs = talkPrefs();
  const last = lastExchange();
  const busy = s.phase === "thinking";
  // The last reply already went deeper (the player said "tell me more"): no button under its note.
  const wentDeeper = s.msgs[s.msgs.length - 1]?.text === DEEPER_NOTE;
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
  // Each reply is labelled a quick answer (owner, Dec 7 2026); with Immersive on, the narrator is named after it.
  const who = prefs.immersive ? `${t("talkt.reply")} · ${t("talkt.narrator")}` : t("talkt.reply");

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
              onOKActionDescription={s.phase === "listening" ? t("talkt.sendNow") : t("talk.button")}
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

          {/* Nothing said yet: what Quick gives, and where the rest is (owner, Dec 7 2026). */}
          {shown.length === 0 && !s.live && (
            <div className="qc-empty qc-mode-empty">
              <div className="qc-mode-empty-title">{ctx.game?.name ? t("talkt.emptyTitle", { game: ctx.game.name }) : t("talkt.emptyTitleNoGame")}</div>
              {canListen ? t("talkt.emptyBody") : t("talkt.emptyBodyTyped")}
            </div>
          )}

          {(shown.length > 0 || s.live) && (
            <div className="qc-talk-conv">
              {shown.map((m) => (
                <div key={m.id} className={m.role === "user" ? "qc-talk-you" : "qc-talk-ai"}>
                  {m.role === "assistant" && m.text !== DEEPER_NOTE && <div className="qc-talk-who">{who}</div>}
                  {m.text === DEEPER_NOTE ? t("talkt.deeperNote") : m.text}
                </div>
              ))}
              {s.live && (
                <>
                  {s.live.q && <div className="qc-talk-you">{s.live.q}</div>}
                  <div className="qc-talk-ai qc-talk-writing">
                    <div className="qc-talk-who">{who}</div>
                    {s.live.text || "…"}
                  </div>
                </>
              )}
            </div>
          )}
          {s.error && <div className="qc-note qc-err">{s.error}</div>}

          {/* Go deeper, front and center under the reply (owner, Dec 4 2026: "a prominent go deeper button in especially
              the decky app ... I see the talk and go deeper actions a core part of the app"); saying "tell me more" does
              the same (talk.ts send, chatMode.ts DEEPER_RULE). Say it again / Stop sit under it, smaller. */}
          {last && !busy && !wentDeeper && (
            <>
              <DialogButton className="qc-deeper-btn" onClick={deeper}>
                <span className="qc-deeper-main"><FaSearchPlus aria-hidden="true" /> {t("talkt.deeper")} <span className="qc-deeper-key">X</span></span>
                <span className="qc-deeper-sub">{t("talkt.deeperSub")}</span>
              </DialogButton>
              {canListen && <div className="qc-deeper-hint">{t("talkt.sayMore")}</div>}
              {s.phase === "speaking" ? (
                <DialogButton className="qc-small-btn" onClick={() => stopVoice()}>{t("talkt.stop")}</DialogButton>
              ) : prefs.read ? (
                <DialogButton className="qc-small-btn" onClick={again}>{t("talkt.again")}</DialogButton>
              ) : null}
            </>
          )}
        </Focusable>
      </PanelSectionRow>

      {/* The same calm suggestion rows as Ask's (owner, Dec 4 2026). */}
      <PanelSectionRow>
        <Focusable className="qc-suggest" flow-children="vertical">
          {[t("talkt.qNow"), t("talkt.qMiss")].map((q) => (
            <DialogButton key={q} className="qc-sug" disabled={!ready || busy} onClick={() => void send({ text: q }, ctx)}>
              <FaRegCommentDots className="qc-sug-icon" aria-hidden="true" />
              <span className="qc-sug-text">{q}</span>
              <FaChevronRight className="qc-sug-go" aria-hidden="true" />
            </DialogButton>
          ))}
          <DialogButton className="qc-sug qc-sug-type" disabled={!ready || busy} onClick={() => openTyping({ title: t("talkt.typeTitle"), label: t("talkt.type"), sendLabel: t("talkt.send"), onSend: (text) => void send({ text }, ctx) })}>
            <FaKeyboard className="qc-sug-icon" aria-hidden="true" />
            <span className="qc-sug-text">{t("talkt.typeBtn")}</span>
          </DialogButton>
        </Focusable>
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField label={t("talkt.immersive")} description={t("talkt.immersiveSub")} checked={prefs.immersive} onChange={(v) => setTalkPref("immersive", v)} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t("talkt.read")} checked={prefs.read} onChange={(v) => setTalkPref("read", v)} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t("talkt.quiet")} description={t("talkt.quietSub")} checked={prefs.quiet} onChange={(v) => setTalkPref("quiet", v)} />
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
