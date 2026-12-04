// Speak in Ask (owner, Nov 20 2026, as the desktop's voice): press A and talk; it sends with a screenshot by itself once
// you stop talking (main.py VoiceEnd), or press again to send sooner.
//
// It lives here, not in the panel (owner, Dec 4 2026: "i asked a voice question and then returned to the game and it
// didn't ask"): the panel unmounts whenever the menu closes, so the listening, and the question it sends, must carry on
// without it. The panel hands over how to send (setAskSender) each time it draws.
import { useEffect, useState } from "react";
import { startRecording, stopRecording, voiceState } from "./api";
import { setAskListening, stopVoice } from "./talk";

export interface AskVoiceState {
  listening: boolean;
  /** "nothing" (nothing was heard) or an error message, until the next try. */
  error: string | null;
}

let state: AskVoiceState = { listening: false, error: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<AskVoiceState>) => {
  state = { ...state, ...patch };
  setAskListening(state.listening);
  listeners.forEach((l) => l());
};

export function useAskVoice(): AskVoiceState {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return state;
}

/** How the recorded question is sent (the panel's submit, from its latest drawing). */
let sender: ((audio: string) => void) | null = null;
export function setAskSender(send: (audio: string) => void): void {
  sender = send;
}

let starting = false;
/** Start listening (A or a tap); pressed again while listening, send now. */
export async function askVoicePress(failed: string): Promise<void> {
  if (state.listening) return askVoiceSend(failed);
  if (starting) return;
  starting = true;
  stopVoice(); // an answer being read stops for the next question
  set({ error: null });
  const r = await startRecording(true).catch((e) => ({ ok: false, error: String(e?.message || e) }));
  starting = false;
  if (!r.ok) return void set({ error: r.error || failed });
  set({ listening: true });
  // Listening for the end of what's said: it sends, or stops quietly when nothing was said.
  while (state.listening) {
    await new Promise((res) => setTimeout(res, 200));
    if (!state.listening) return;
    const v = await voiceState().catch(() => null);
    if (!v || v.state === "listen" || v.state === "manual") continue;
    if (v.state === "end") return askVoiceSend(failed);
    if (v.state === "nothing") {
      set({ listening: false });
      await stopRecording().catch(() => null);
      return void set({ error: "nothing" });
    }
    if (v.state === "idle") return void set({ listening: false });
  }
}

/** Stop listening and send what was said (pressed again, held and let go, or the end of talking). */
export async function askVoiceSend(failed: string): Promise<void> {
  if (!state.listening) return;
  set({ listening: false });
  const r: { ok: boolean; audio?: string; error?: string } = await stopRecording().catch((e) => ({ ok: false, error: String(e?.message || e) }));
  if (r.ok && r.audio && sender) sender(r.audio);
  else set({ error: r.error || failed });
}
