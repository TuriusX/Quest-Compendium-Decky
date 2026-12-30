import { DialogButton, Focusable, Navigation } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import type { VideoChoice } from "../api";
import { openInSteamBrowser } from "../browser";
import { useT } from "../i18n";
import { ThemeStyle } from "../theme";
import { carriesOn, isStuck, LISTEN, mmss, PAUSED, PLAYING, readPlayer, resumeAt } from "../videoWatch";

/**
 * The plugin's own video player (owner, Nov 16 2026): a video from an answer plays full screen on a plugin page, inside
 * Steam's own screen rather than in Steam's web browser (which sometimes drew a blank page, sound only). YouTube's
 * privacy-mode player with its ads as YouTube serves them, starting at the moment the answer is about. B returns to the
 * game; Steam's browser stays one press away if the player can't play here. When YouTube stops a video partway, it
 * carries on from there by itself, and says so with YouTube's error number (videoWatch.ts).
 */
export const VIDEO_ROUTE = "/quest-compendium/video";

let playing: { video: VideoChoice; others: VideoChoice[] } | null = null;

export const watchUrl = (v: VideoChoice) => `https://www.youtube.com/watch?v=${v.videoId}${v.start > 0 ? `&t=${Math.round(v.start)}s` : ""}`;
const embedUrl = (v: VideoChoice, start: number) =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.videoId)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1${start > 0 ? `&start=${Math.round(start)}` : ""}`;

/** Open a video in the plugin's player (with the answer's other videos one press away). */
export function openVideo(video: VideoChoice, others: VideoChoice[] = []): void {
  playing = { video, others: others.filter((o) => o.videoId !== video.videoId) };
  Navigation.CloseSideMenus();
  Navigation.Navigate(VIDEO_ROUTE);
}

export function VideoPage() {
  const t = useT();
  const [now, setNow] = useState(playing);
  const [paused, setPaused] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const id = now?.video.videoId;
  // This (re)start of the video: n counts them, from is where it began. "stopped" is YouTube's last error in this video.
  const [run, setRun] = useState({ n: 0, from: now?.video.start || 0 });
  const [stopped, setStopped] = useState<{ at: number; code: number } | null>(null);
  const [stuck, setStuck] = useState(false);
  const at = useRef(run.from);
  const carryOn = () => setRun((r) => ({ n: r.n + 1, from: resumeAt(at.current) }));
  useEffect(() => {
    const el = frame.current;
    // The page is drawn in Steam's main window while the plugin's code runs in another: the messages go to the page's.
    const win = el?.ownerDocument.defaultView;
    if (!el || !win) return;
    at.current = run.from;
    setPaused(false);
    setStuck(false);
    const p = { played: false, state: -1, movedAt: Date.now() };
    let heard = false, failed = false;
    const listen = () => LISTEN.forEach((m) => el.contentWindow?.postMessage(m, "*"));
    const onMessage = (e: MessageEvent) => {
      if (e.source !== el.contentWindow) return;
      const news = readPlayer(e.data);
      if (!news || failed) return;
      heard = true;
      if (news.state !== undefined) {
        p.state = news.state;
        if (news.state === PLAYING || news.state === PAUSED) setPaused(news.state === PAUSED);
      }
      if (news.time && news.time !== at.current) {
        at.current = news.time;
        p.played = true;
        p.movedAt = Date.now();
        setStuck(false);
      }
      if (news.error !== undefined) {
        failed = true;
        setStopped({ at: at.current, code: news.error });
        if (carriesOn(run.from, at.current)) carryOn();
        else setStuck(true);
      }
    };
    win.addEventListener("message", onMessage);
    el.addEventListener("load", listen);
    // Only while this page is open: ask again until the player answers, then watch that the video keeps moving.
    const timer = setInterval(() => {
      if (!heard) listen();
      else if (!failed) setStuck(isStuck(p, Date.now()));
    }, 1000);
    return () => {
      clearInterval(timer);
      win.removeEventListener("message", onMessage);
      el.removeEventListener("load", listen);
    };
  }, [id, run]);
  if (!now) {
    return (
      <div className="qc-video-page">
        <ThemeStyle />
        <DialogButton onClick={() => Navigation.NavigateBack()}>◀ {t("gp.game")}</DialogButton>
      </div>
    );
  }
  const v = now.video;
  // YouTube's player API by message (enablejsapi=1): play and pause from the controller.
  const command = (func: "playVideo" | "pauseVideo") =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
  const toggle = () => {
    command(paused ? "playVideo" : "pauseVideo");
    setPaused(!paused);
  };
  const play = (o: VideoChoice) => {
    const all = [now.video, ...now.others];
    playing = { video: o, others: all.filter((x) => x.videoId !== o.videoId) };
    setNow(playing);
    setStopped(null);
    setRun((r) => ({ n: r.n + 1, from: o.start || 0 }));
  };
  return (
    <div className="qc-video-page">
      <ThemeStyle />
      <Focusable className="qc-video-bar" flow-children="horizontal">
        <DialogButton className="qc-video-btn" onClick={() => Navigation.NavigateBack()}>◀ {t("gp.game")}</DialogButton>
        <div className="qc-video-title">{v.title}</div>
        <DialogButton className="qc-video-btn" onClick={toggle}>{paused ? t("video.play") : t("video.pause")}</DialogButton>
        <DialogButton className="qc-video-btn" onClick={() => openInSteamBrowser(watchUrl(v))}>{t("video.steam")}</DialogButton>
      </Focusable>
      {(stopped || stuck) && (
        <Focusable className="qc-video-others" flow-children="horizontal">
          {stopped && <span className="qc-video-title">{t("video.stopped", { time: mmss(stopped.at), code: stopped.code })}</span>}
          {stuck && <DialogButton className="qc-video-btn" onClick={carryOn}>{t("video.continue", { time: mmss(resumeAt(at.current)) })}</DialogButton>}
        </Focusable>
      )}
      <div className="qc-video-frame">
        <iframe
          key={`${v.videoId}:${run.n}`}
          ref={frame}
          src={embedUrl(v, run.from)}
          title={v.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      {now.others.length > 0 && (
        <Focusable className="qc-video-others" flow-children="horizontal">
          <span className="qc-video-others-h">{t("visual.others")}</span>
          {now.others.slice(0, 3).map((o) => (
            <DialogButton key={o.videoId} className="qc-video-btn" onClick={() => play(o)}>{o.title}</DialogButton>
          ))}
        </Focusable>
      )}
    </div>
  );
}
