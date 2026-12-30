/**
 * What YouTube's player says while a video plays (Dec 30 2026: on the Deck, videos cut out partway with YouTube's error
 * on screen). The player answers "listening" with messages: the time, playing / paused, and its errors. The video page
 * uses them to carry on from where YouTube stopped, and to show the error's number.
 */
export type PlayerNews = { time?: number; state?: number; error?: number };
export const PLAYING = 1, PAUSED = 2, ENDED = 0;

/** One message from the player, or null when it isn't one. */
export function readPlayer(data: unknown): PlayerNews | null {
  let m: any = data;
  if (typeof m === "string") {
    try { m = JSON.parse(m); } catch { return null; }
  }
  if (!m || typeof m !== "object" || typeof m.event !== "string") return null;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  if (m.event === "onError") return { error: num(m.info) ?? num(m.info?.errorCode) ?? 0 };
  if (m.event === "onStateChange") return { state: num(m.info) };
  if (m.event === "infoDelivery" || m.event === "initialDelivery") return { time: num(m.info?.currentTime), state: num(m.info?.playerState) };
  return {};
}

/** Said to the player once it has loaded: send your news, errors too. */
export const LISTEN = [
  { event: "listening", id: "qc", channel: "widget" },
  ...["onError", "onStateChange"].map((name) => ({ event: "command", func: "addEventListener", args: [name], id: "qc", channel: "widget" })),
].map((m) => JSON.stringify(m));

/**
 * After an error: carry on by itself only when the video really played since it last (re)started, so a video YouTube
 * won't play here at all never reloads over and over.
 */
export const MIN_PLAYED_S = 10;
export const carriesOn = (from: number, at: number): boolean => at - from >= MIN_PLAYED_S;
/** Where to pick up: a moment before it stopped. */
export const resumeAt = (at: number): number => Math.max(0, Math.floor(at) - 2);

/** Not moving for this long, and not paused or over: the page offers to carry on (an ad can look the same, so it only offers). */
export const STUCK_MS = 20_000;
export const isStuck = (p: { played: boolean; state: number; movedAt: number }, now: number): boolean =>
  p.played && p.state !== PAUSED && p.state !== ENDED && now - p.movedAt >= STUCK_MS;

export const mmss = (s: number): string => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`;
};
