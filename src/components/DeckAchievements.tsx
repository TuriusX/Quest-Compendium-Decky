import { DialogButton, Focusable, PanelSectionRow } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { achievementFill, achievementHelp, achievementVideo, AchHelpResult, AchHelpTip, guideAchievements } from "../api";
import { getLocale, useT } from "../i18n";
import { openVideo } from "./VideoPage";

/**
 * Achievement help on the Deck for any Steam game (owner, Dec 2 2026: "PS5 game help inspired"; server:
 * achievementHelp.ts). In the quest log tab, folded: the game's achievements (still to get first, easiest first), what's
 * unlocked read from Steam's own files on this Deck (no public profile needed), and for each one a card: how to get it,
 * where, Ask about this, Watch how. Tips are looked up the first time anyone opens a game (25 at a time, kept for
 * everyone); a game with an achievement guide uses the guide's. English only for now, as on the desktop.
 */
const OPEN_KEY = "qc-deck-ach-open";
const SHOW = 10;
const POLL_MS = 5000;
const POLL_TRIES = 36;
const loose = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "");

type Tip = { how?: string; place?: string; missable?: boolean; looked: boolean };

export function DeckAchievements({ appId, game, onAsk }: { appId: number; game: string; onAsk: (text: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState<boolean>(() => { try { return localStorage.getItem(OPEN_KEY) === "1"; } catch { return false; } });
  const [help, setHelp] = useState<AchHelpResult | null>(null);
  const [guideTips, setGuideTips] = useState<Map<string, Tip> | null>(null);
  const [filling, setFilling] = useState(false);
  const [limited, setLimited] = useState(false);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [video, setVideo] = useState<Record<string, string>>({});
  const at = useRef(0);
  const english = !getLocale() || getLocale().startsWith("en");

  // Read the game (the list and what's unlocked show even folded: the header counts them).
  useEffect(() => {
    setHelp(null);
    setGuideTips(null);
    setLimited(false);
    setOpenRow(null);
    at.current = appId;
    if (!appId) return;
    void achievementHelp(appId, game).then((r) => { if (at.current === appId && r?.ok) setHelp(r); }).catch(() => {});
  }, [appId, game]);

  // Opened: a guide's tips, or what's still missing looked up now (two parts at a time); someone else's lookup waited for.
  useEffect(() => {
    if (!open || !appId || !english || !help) return;
    let stop = false;
    if (help.status === "guide" && help.key && !guideTips) {
      void guideAchievements(help.key, "en").then((g) => {
        if (stop || !g?.ok || !g.guide) return;
        setGuideTips(new Map(g.guide.list.map((x) => [loose(x.englishName || x.name), { how: x.how, place: x.areaName, missable: x.missable, looked: false }])));
      }).catch(() => {});
      return () => { stop = true; };
    }
    const todo = help.status === "guide" ? [] : [...(help.batches || [])];
    if (todo.length && !filling && !limited) {
      setFilling(true);
      const worker = async () => {
        for (let b = todo.shift(); b !== undefined && !stop; b = todo.shift()) {
          const r = await achievementFill(appId, game, b).catch(() => null);
          if (stop || !r?.ok) continue;
          if (r.limited) { setLimited(true); todo.length = 0; }
          setHelp((h) => (h ? { ...h, status: r.status || h.status, tips: { ...(h.tips || {}), ...(r.tips || {}) }, batches: r.batches || [] } : h));
        }
      };
      void Promise.all([worker(), worker()]).finally(() => { if (!stop) setFilling(false); });
    } else if (help.status === "running") {
      let tries = 0;
      const poll = async () => {
        if (stop || tries++ >= POLL_TRIES) return;
        const r = await achievementHelp(appId, game).catch(() => null);
        if (stop || !r?.ok) return;
        setHelp((h) => ({ ...r, unlocked: r.unlocked ?? h?.unlocked }));
        if (r.status === "running") setTimeout(() => void poll(), POLL_MS);
      };
      setTimeout(() => void poll(), POLL_MS);
    }
    return () => { stop = true; };
  }, [open, appId, help?.status, help?.batches?.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = help?.list || [];
  if (!appId || !list.length) return null;
  const unlocked = new Set((help?.unlocked || []).map(loose));
  const known = Array.isArray(help?.unlocked);
  const tips = new Map<string, Tip>(Object.values(help?.tips || {}).map((x: AchHelpTip) => [loose(x.name), { how: x.how, place: x.place, missable: x.missable, looked: true }]));
  const tipFor = (name: string): Tip | undefined => guideTips?.get(loose(name)) || tips.get(loose(name));
  const byRarity = (a: { rarity: number | null }, b: { rarity: number | null }) => (b.rarity ?? -1) - (a.rarity ?? -1);
  const todo = list.filter((a) => !unlocked.has(loose(a.name))).sort(byRarity);
  const done = list.filter((a) => unlocked.has(loose(a.name)));
  const toggleOpen = () => setOpen((o) => { try { localStorage.setItem(OPEN_KEY, o ? "0" : "1"); } catch { /* this session only */ } return !o; });

  const watch = async (name: string) => {
    setVideo((v) => ({ ...v, [name]: t("ach.findingVideo") }));
    const r = await achievementVideo(appId, game, name).catch(() => null);
    if (r?.ok && r.video) {
      setVideo((v) => ({ ...v, [name]: "" }));
      openVideo(r.video);
    } else {
      setVideo((v) => ({ ...v, [name]: r?.ok && r.status === "none" ? t("ach.noVideo") : t("ach.videoLater") }));
    }
  };

  const row = (a: { name: string; desc: string; rarity: number | null }, got: boolean) => {
    const isOpen = openRow === a.name;
    const tip = tipFor(a.name);
    return (
      <div key={a.name} className="qc-facts-item">
        <DialogButton className="qc-facts-row" onClick={() => setOpenRow(isOpen ? null : a.name)}>
          <span className="qc-facts-dot" style={{ background: got ? "#22c55e" : a.rarity !== null && a.rarity < 10 ? "#f59e0b" : undefined }} />
          <span className="qc-facts-txt">
            <span className="qc-facts-line">
              <b>{got ? "✓ " : ""}{a.name}</b>
              {tip?.missable && !got && <span className="qc-facts-miss">{t("ach.missable")}</span>}
              {a.rarity !== null && <span className="qc-facts-pct"> {t("logfacts.players", { n: `${a.rarity}%` })}</span>}
            </span>
            {a.desc && <span className="qc-facts-sub">{a.desc}</span>}
          </span>
        </DialogButton>
        {isOpen && (
          <div className="qc-card">
            <span className="qc-facts-sub"><b>{t("card.how")}</b> {tip?.how || (filling || help?.status === "running" ? t("ach.lookingUp") : limited ? t("ach.limited") : t("ach.noTip"))}</span>
            {tip?.place && <span className="qc-facts-sub"><b>{t("card.where")}</b> {tip.place}</span>}
            {tip?.looked && tip.how && <span className="qc-card-note">{t("ach.notChecked")}</span>}
            <Focusable className="qc-card-btns" flow-children="horizontal">
              <DialogButton className="qc-card-btn" onClick={() => onAsk(t("ach.askQ", { name: a.name }))}>💬 {t("ach.ask")}</DialogButton>
              {!got && <DialogButton className="qc-card-btn" disabled={video[a.name] === t("ach.findingVideo")} onClick={() => void watch(a.name)}>▶ {t("ach.watch")}</DialogButton>}
            </Focusable>
            {video[a.name] && <span className="qc-facts-sub">{video[a.name]}</span>}
          </div>
        )}
      </div>
    );
  };

  return (
    <PanelSectionRow>
      <Focusable className="qc-facts" flow-children="vertical">
        <DialogButton className="qc-facts-head" onClick={toggleOpen}>
          <span>{open ? "▾" : "▸"} 🏆 {t("ach.title")}</span>
          <span className="qc-facts-n">{known ? t("ach.count", { done: done.length, total: list.length }) : list.length}</span>
        </DialogButton>
        {open && (
          <>
            {!known && <div className="qc-facts-sub qc-muted">{t("ach.notOnDeck")}</div>}
            {english && (filling || help?.status === "running") && <div className="qc-facts-finding">{t("ach.lookingUpAll")}</div>}
            {(all ? todo : todo.slice(0, SHOW)).map((a) => row(a, false))}
            {todo.length > SHOW && (
              <DialogButton className="qc-facts-more" onClick={() => setAll((x) => !x)}>
                {all ? t("logfacts.showLess") : t("logfacts.showAll", { n: todo.length })}
              </DialogButton>
            )}
            {done.length > 0 && (
              <DialogButton className="qc-facts-more" onClick={() => setShowDone((x) => !x)}>
                {showDone ? "▾" : "▸"} {t("ach.unlockedGroup", { n: done.length })}
              </DialogButton>
            )}
            {showDone && done.map((a) => row(a, true))}
          </>
        )}
      </Focusable>
    </PanelSectionRow>
  );
}
