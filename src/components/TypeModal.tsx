// Typing in a dialog of its own (owner, Dec 1 2026: "typing with your finger has been broken for a long time. pushing a
// letter sometimes goes through and sometimes doesn't"). The type boxes sat inside the Quick Access panel, which redraws
// itself many times a minute (the running game, the counts, Talk) and moves focus to new answers: letters typed on the
// touch keyboard mid-redraw were lost. A dialog lives apart from the panel (showModal), and here the text is kept by the
// box itself (React only learns whether it's empty), so nothing redraws the box while it's typed in.
import { DialogButton, Focusable, ModalRoot, TextField, showModal } from "@decky/ui";
import { useRef, useState } from "react";
import { t } from "../i18n";

type TypingOptions = {
  title: string; label: string; sendLabel: string; onSend: (text: string) => void;
  initial?: string; checkBeforeSend?: () => string | undefined;
};

function TypeModal({ title, label, sendLabel, onSend, initial = "", checkBeforeSend, closeModal }: TypingOptions & { closeModal?: () => void }) {
  const text = useRef(initial);
  const sent = useRef(false);
  const [has, setHas] = useState(!!initial.trim());
  const [error, setError] = useState("");
  const submit = () => {
    const q = text.current.trim();
    if (!q || sent.current) return;
    const issue = checkBeforeSend?.();
    if (issue) return setError(issue);
    sent.current = true;
    closeModal?.();
    onSend(q);
  };
  return (
    <ModalRoot closeModal={closeModal} onOK={submit} bOKDisabled={!has}>
      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 10 }}>{title}</div>
      <TextField
        label={label}
        defaultValue={initial}
        focusOnMount
        bShowClearAction
        onChange={(e) => {
          text.current = String((e.target as HTMLInputElement).value ?? "").slice(0, 2000);
          const now = !!text.current.trim();
          setHas((was) => (was === now ? was : now));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
      />
      {error && <div role="alert">{error}</div>}
      <Focusable style={{ display: "flex", gap: 8, marginTop: 12 }} flow-children="horizontal">
        <DialogButton onClick={() => closeModal?.()}>{t("talkt.cancel")}</DialogButton>
        <DialogButton disabled={!has} onClick={submit}>{sendLabel}</DialogButton>
      </Focusable>
    </ModalRoot>
  );
}

/** Opens the typing dialog; onSend gets the text when it's sent (Enter, or the Send button). */
export function openTyping(o: TypingOptions): void {
  showModal(<TypeModal {...o} />);
}
