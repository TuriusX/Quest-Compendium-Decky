import { DialogButton, Focusable } from "@decky/ui";
import { useCurrentGame } from "../game";
import { useT } from "../i18n";
import { getChat, hideDrawn, hideVisual, resetConversation, useChat } from "../store";
import { DeckDrawn } from "./DeckDrawn";
import { DeckVisual } from "./DeckVisual";
import { DeckSources } from "./DeckSources";
import { ThemeStyle } from "../theme";
import { AnswerBlocks } from "./AnswerBlocks";
import { MarkedShot } from "./MarkedShot";
import {Shot} from "./PrecisionShot";
import { isChecking } from "../markerCheck";

import { PageHeader } from "./Brand";
import { ReportButton, ReportedNote } from "./ReportAnswer";
import { VoteButtons } from "./VoteButtons";
import { modelLabel } from "../answerModel";

/** Full-screen reader: the whole conversation for the current game, as a scrolling chat. */
export function AnswerPage() {
  const t = useT();
  const noMatch = t("spot.noMatch");
  const chat = useChat();
  const game = useCurrentGame();
  const turns = chat.history;
  const lastUserIndex = turns.map((t) => t.role).lastIndexOf("user");

  return (
    <div className="qc-page">
      <ThemeStyle />
      <div className="qc-page-inner">
        <PageHeader title={t("conv.title")} sub={game ? game.name : null} />
        {turns.length === 0 && (
          <div className="qc-note qc-muted" style={{ margin: 8 }}>
            {t("conv.empty")}
          </div>
        )}
        {turns.map((t, i) =>
          t.role === "user" ? (
            <Focusable
              key={i}
              className="qc-q"
              focusClassName="qc-focused"
              noFocusRing
              // Start near the latest question instead of the top of a long conversation.
              autoFocus={i === lastUserIndex}
            >
              {t.text}
            </Focusable>
          ) : (
            <div key={i} className="qc-a">
              {t.collapsed ? (
                <ReportedNote turnIndex={i} />
              ) : (
                <>
                  {t.pointMiss&&<div className="qc-note">{noMatch}</div>}
                  {t.shot&&t.precision&&<Shot key={t.visualId} Button={DialogButton} title={t.precision[0].label} frame={{image:t.shot,targets:t.precision}}/>}
                  {((t.points && t.points.length > 0) || !!t.removedMarkers?.length) && (
                    <MarkedShot shot={t.shot} points={t.points ?? []} done={t.donePoints} checking={isChecking(t.checkId)} removed={t.removedMarkers} />
                  )}
                  <AnswerBlocks text={t.text} chunk={420} />
                  {/* Drawn answers: the answer drawn on its screenshot or a wiki picture, or an illustration (first). */}
                  {t.drawn && !t.drawnHidden && <DeckDrawn drawn={t.drawn} onWrong={() => hideDrawn(i)} />}
                  {/* Visual answers: the video or picture found for this answer (after it arrived). */}
                  {t.visual && !t.visualHidden && <DeckVisual visual={t.visual} visualRef={t.visualRef} onWrong={() => hideVisual(i)} />}
                  {/* Sources: the pages the answer read, or the wiki pages of what it's about (not our own guide). */}
                  {t.sourceLinks && t.sourceLinks.length > 0 && <DeckSources links={t.sourceLinks} skip={(t.visual as any)?.page?.url} />}
                  {/* Which model answered, as under the panel's answer (owner, Dec 13 2026). */}
                  {modelLabel(t.model) && <div className="qc-answer-kind qc-muted qc-answer-kind-end">{modelLabel(t.model)}</div>}
                  <Focusable style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "flex-start" }} flow-children="horizontal">
                    <VoteButtons info={{ turn: t, turnIndex: i, question: turns.slice(0, i).reverse().find((x) => x.role === "user")?.text ?? "", game: game?.name ?? "" }} />
                    <ReportButton info={{ turn: t, turnIndex: i, question: turns.slice(0, i).reverse().find((x) => x.role === "user")?.text ?? "", game: game?.name ?? "" }} />
                  </Focusable>
                </>
              )}
            </div>
          ),
        )}
        {chat.busy && <div className="qc-note qc-muted" style={{ margin: "16px 8px" }}>{t("conv.thinking")}</div>}
        {turns.length > 0 && (
          <div style={{ marginTop: 20, maxWidth: 320 }}>
            <DialogButton onClick={() => resetConversation(getChat().gameKey)}>{t("conv.new")}</DialogButton>
          </div>
        )}
      </div>
    </div>
  );
}
