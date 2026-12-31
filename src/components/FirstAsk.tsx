import { DialogButton } from "@decky/ui";
import { useState } from "react";
import { FaCamera, FaChevronRight, FaKeyboard, FaReply } from "react-icons/fa";
import { starterCopy, starterGame, starterQuestions } from "../firstAsk";
import { currentGame, type RunningGame } from "../game";
import { getLocale, useT } from "../i18n";
import { quickLabelKey, type QuickId } from "../quick";
import { getChat } from "../store";
import { openTyping } from "./TypeModal";

type Props = {
  game: RunningGame | null;
  /** Nothing is running: an invitation to start a game or ask about any game, instead of questions about "here". */
  noGame: boolean;
  gameKey: string | null;
  ready: boolean;
  more: QuickId[];
  onSend: (text: string, quick?: QuickId) => void;
};

export function FirstAsk({ game, noGame, gameKey, ready, more, onSend }: Props) {
  const t = useT();
  const locale = getLocale();
  const copy = starterCopy[locale];
  const [example, setExample] = useState(false);
  const elden = game && starterGame(game.appId, game.name) === "elden";
  const [question, answer] = elden ? copy.erDemo : copy.bgDemo;
  const image = elden ? "er.webp" : "rosymorn-monastery.webp";
  const prompts: {text: string; id?: QuickId}[] = game
    ? starterQuestions(locale, game).map(text => ({ text }))
    : (["next", "missable"] as const).map(id => ({ text: t(quickLabelKey(id)), id }));

  const edit = (initial: string, id?: QuickId) => {
    const running = currentGame()?.key;
    openTyping({
      initial, title: t("ask.typeTitle"), label: t("ask.typeLabel"), sendLabel: t("ask.button"),
      // The modal lives outside Quick Access and can outlast the current game.
      checkBeforeSend: () => getChat().gameKey !== gameKey || running !== currentGame()?.key ||
        (game && game.key !== running) ? copy.changed : undefined,
      // The quick intent can override the words of a custom question. Keep it only for the original label.
      onSend: text => onSend(text, text === initial ? id : undefined),
    });
  };

  const pick = (text: string, id?: QuickId, initial = text) => (
    <DialogButton key={id || text} className="qc-sug qc-starter" disabled={!ready} onClick={() => edit(initial, id)}>
      <FaKeyboard aria-hidden="true" className="qc-sug-icon" />
      <span className="qc-sug-text">{text}</span>
      <FaChevronRight aria-hidden="true" className="qc-sug-go" />
    </DialogButton>
  );
  return (
    <>
      {!example && <div className="qc-starter-hint">{noGame ? copy.noGame : copy.hint}</div>}
      {!example && noGame && pick(copy.anyGame, undefined, "")}
      {!example && !noGame && prompts.map(({ text, id }) => pick(text, id))}
      <DialogButton key="example" className="qc-sug qc-example-toggle" aria-expanded={example}
        onClick={() => setExample(open => !open)}>
        {example ? <FaReply aria-hidden="true" /> : <FaCamera aria-hidden="true" />}
        <span className="qc-sug-text">{example ? copy.back : copy.demo}</span>
      </DialogButton>
      {example && <div className="qc-example" aria-live="polite">
        <div>{copy.free}</div>
        <img alt="" src={"http://127.0.0.1:1337/plugins/Quest%20Compendium/assets/" + image} />
        <small>{elden ? "ELDEN RING" : "Baldur’s Gate 3"}</small>
        <strong>{question}</strong>
        {answer}
      </div>}
      {more.map(id => pick(t(quickLabelKey(id)), id))}
    </>
  );
}
