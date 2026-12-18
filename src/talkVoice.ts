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

// ---- Ask answers read aloud (owner, Dec 4 2026: "The ask also doesn't talk ... like it does in the desktop version") ----
// The desktop's pop-up card (electron/answerCard.cjs spokenParts, same numbers): the answer in plain words, cut into parts
// of about READ_WORDS words (some 25 seconds aloud), each ending where a paragraph ends, or a sentence in a long one. The
// first part is read; Keep reading reads the next.
const READ_WORDS = 65;
const wordCount = (s: string) => String(s || "").split(/\s+/).filter(Boolean).length;
// Presentation only. Keep the original text, including exact map positions, in the answer.
export function spokenAnswer(text: string): string {
  const words = String(text || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[\^?\d+\]|https?:\/\/\S+|<\/?[a-z][^>\n]*>/gi, '')
    .replace(/^(?=[ \t:|]*---)[ \t:|-]+$/gm, '')
    .replace(/^[ \t]*[>|]+|[|][ \t]*$/gm, '')
    .replace(/[ \t]*\|[ \t]*/g, ', ')
    .replace(/^[ \t]*(?:(?:#{1,6}|[-*•+▪‣]|\d{1,3}[.)])[ \t]+)+/gm, '')
    .replace(/[*_`~]/g, '')
    // Named landmarks often have a redundant map reference. Keep unlabelled numeric
    // pairs, standalone destinations, stats, dice, puzzle combinations and explicit directions.
    .replace(/(\p{L}[\p{L}’'-]{0,80})[ \t]*\([ \t]*X\s*:?\s*[+−-]?\d+(?:\.\d+)?[,;\s]+Y\s*:?\s*[+−-]?\d+(?:\.\d+)?\s*\)/giu,
      (all, word) => /^(?:at|to|is|are|near|from|coordinates?|position|go|and|or)$/i.test(word) ? all : word)
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return words.map((line, i) => i + 1 < words.length && !/[.!?…,:;。！？：]["'”’)]?$/.test(line) ? line + '.' : line)
    .join(' ').replace(/\s+/g, ' ').trim();
}

export function spokenParts(text: string): string[] {
  // Paragraphs: blank lines, and each list item on its own.
  const paras = String(text || "")
    .split(/\n\s*\n|\n(?=\s*(?:[-•*]|\d+[.)])\s)/)
    .map(spokenAnswer)
    .filter(Boolean)
    .map((line, i, all) => i + 1 < all.length && !/[.!?…,:;。！？：]["'”’)]?$/.test(line) ? line + "." : line)
    .filter(Boolean);
  const parts: string[] = [];
  let cur = "";
  for (const p of paras) {
    // A long paragraph goes sentence by sentence (so a part can end inside it, at a sentence's end).
    const pieces = wordCount(p) > READ_WORDS * 1.5 ? p.split(/(?<=[.!?…])\s+|(?<=[。！？])/u).map((x) => x.trim()).filter(Boolean) : [p];
    for (const piece of pieces) {
      // (A paragraph that would take it well past the mark waits for the next part; up to 30% over, it's finished.)
      if (cur && wordCount(cur) + wordCount(piece) > READ_WORDS * 1.3 && wordCount(cur) >= READ_WORDS * 0.5) {
        parts.push(cur);
        cur = piece;
      } else cur = cur ? `${cur} ${piece}` : piece;
      // Inside a long paragraph: a sentence's end, once enough has been said.
      if (pieces.length > 1 && wordCount(cur) >= READ_WORDS) {
        parts.push(cur);
        cur = "";
      }
    }
    // Enough said by the end of a paragraph: a natural place to stop.
    if (wordCount(cur) >= READ_WORDS * 0.7) {
      parts.push(cur);
      cur = "";
    }
  }
  // A short last bit goes with the part before it (never a Keep reading for one line).
  if (cur) {
    if (parts.length && wordCount(cur) < 15) parts[parts.length - 1] += ` ${cur}`;
    else parts.push(cur);
  }
  return parts;
}

/**
 * Ask and Talk as one conversation (owner, Dec 6 2026: "talk and ask not knowing what each one answered in a playthrough";
 * the desktop and web apps' utils/sharedHistory.ts). Each sends the other's recent messages too, in the order they
 * happened, so the newest exchange is last and "it" means what was said most recently. Ask turns from before Dec 1 2026
 * have no time: they count as the oldest. Ties keep each one's own order, Ask's first.
 */
export function sharedHistory(
  ask: { role: string; text: string; at?: number }[],
  talk: { role: string; text: string; at?: number }[],
  n = 6,
): { role: "user" | "assistant"; text: string }[] {
  const ok = (m: { role: string; text: string }) => (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim() !== "";
  const all = [
    ...ask.filter(ok).map((m, i) => ({ m, i, from: 0 })),
    ...talk.filter(ok).map((m, i) => ({ m, i, from: 1 })),
  ];
  all.sort((a, b) => (Number(a.m.at) || 0) - (Number(b.m.at) || 0) || a.from - b.from || a.i - b.i);
  return all.slice(-n).map(({ m }) => ({ role: m.role as "user" | "assistant", text: m.text }));
}
