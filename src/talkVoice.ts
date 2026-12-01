// Talk replies spoken as they're written (owner, Dec 1 2026, the Deck redesigned around Talk; the desktop's
// src/utils/talkVoice.ts): each finished sentence goes to the voice at once, so speaking starts with the first sentence.
// Pure (no Decky imports), so it can be tested.

/** The sentences of `text` past `from` that are finished (all of the rest once the reply is final), and where they end. */
export function nextSentences(text: string, from: number, final: boolean): { sentences: string[]; upTo: number } {
  const s = String(text || "");
  const rest = s.slice(from);
  const out: string[] = [];
  let used = 0;
  // A sentence ends at . ! ? … (or a line break), with any closing quote or bracket, before a space or the end.
  // (Sticky: each sentence starts where the last ended, so nothing is ever skipped; "1.5" and "Mt.Gelmir" don't end one.)
  const re = /(?:[^.!?…\n]|[.!?…]+(?=[^\s.!?…"'”’)\]]))*?(?:[.!?…]+["'”’)\]]*(?=\s)|\n+)/y;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rest)) && m[0]) {
    const piece = m[0].trim();
    // Very short pieces ("Yes." "OK.") wait for the next sentence, so the voice doesn't stop and start.
    if (piece.replace(/\W/g, "").length < 12 && !final) {
      const more = re.exec(rest);
      if (!more || !more[0]) break;
      const both = `${piece} ${more[0].trim()}`.trim();
      if (both) out.push(both);
      used = re.lastIndex;
      continue;
    }
    if (piece) out.push(piece);
    used = re.lastIndex;
  }
  if (final) {
    const tail = rest.slice(used).trim();
    if (tail) out.push(tail);
    used = rest.length;
  }
  return { sentences: out, upTo: from + used };
}

/** Speech as plain words: what a voice shouldn't read out (markdown marks, links) taken out. */
export function speakable(text: string): string {
  return String(text || "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_#`>]/g, "").replace(/\s+/g, " ").trim();
}

export type TalkMsg = { id: string; role: "user" | "assistant"; text: string; at: number };

/** Both copies' Talk messages, by id, oldest first, the newest `keep` (a Talk message is never edited after it's written). */
export function mergeTalkMsgs(a: TalkMsg[], b: TalkMsg[], keep = 40): TalkMsg[] {
  const byId = new Map<string, TalkMsg>();
  for (const m of [...b, ...a]) if (m && m.id && m.text) byId.set(m.id, m);
  return [...byId.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)).slice(-keep);
}
