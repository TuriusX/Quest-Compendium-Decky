import { ItemPicture } from './ItemPicture';
import { DialogButton, Focusable, PanelSectionRow } from "@decky/ui";
import { useEffect, useState } from "react";
import { worthArea, worthFill, WorthResult, WorthTicket } from "../api";
import { onWorth, takeWorth } from "../worthBus";
import { getLocale, useT } from "../i18n";
import { openReader as openInSteamBrowser } from "./ReaderPage";
import { itemMark, partitionPicks, pickText, useLogMarks } from "../logMarks";
import { onDoneChange, readDone } from "../qcGuides";

/**
 * The quest log's database sections on the Deck (owner, Nov 15 2026; roadmap item 30, step 2): "Worth getting here"
 * (the area's best gear and spells, best first, missables badged, then its quests and people) and "Achievements here"
 * (the area's achievements, those a coming point of no return ends first), for the place Help me here or an answer
 * last set. Items open by default after Now and the warning; each section remembers being opened.
 * Ticks are the Deck guide's own. Facts not yet confirmed say so.
 */
const RARITY: [RegExp, string][] = [[/legendary|artifact|mythic|unique|exotic/i, '#f59e0b'], [/very\s*rare|epic/i, '#a855f7'], [/\brare\b/i, '#3b82f6'], [/uncommon/i, '#22c55e'], [/\bcommon\b/i, '#9ca3af']];
/** A rarity's loot color ("Very Rare" purple, "Rare" blue...), or the default for a spell level and the like. */
const rarityColor = (r: string, fallback = '#c4b0ff') => RARITY.find(([re]) => re.test(r))?.[1] || fallback;

const OPEN_KEY = "qc-deck-facts-open";
const readOpen = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(OPEN_KEY) || "{}") || {}; } catch { return {}; } };
const SHOW = 10;

export function useDeckFacts(game: string, place: string | null, active: boolean, appId=0) {
  const lang = getLocale();
  const at = JSON.stringify([game, place, lang, active, appId]);
  const [state, setState] = useState<{ at: string; facts: WorthResult | null; finding: boolean }>({ at, facts: null, finding: false });
  useEffect(() => {
    setState({ at, facts: null, finding: false });
    if (!active || !game || !place) return;
    const english = !lang || lang === "en";
    let alive = true, request = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function run(w: WorthTicket | null, tries = 0): Promise<void> {
      if (!alive || !place) return;
      clearTimeout(timer);
      const id = ++request;
      const fill = english && w?.status === "missing" && w.ticket;
      if (fill) setState(prev => ({ ...prev, finding: true }));
      const r = await (fill ? worthFill(fill, place) : worthArea(game, place, lang || "en", appId)).catch(() => null);
      if (!alive || id !== request) return;
      const valid = r?.ok && r.key && r.slug && (english || r.log === 1);
      const facts = valid && (r.worth || r.achievements?.length) ? r : null;
      const finding = r?.status === "running" && tries < 30;
      setState(prev => ({ at, facts: facts || (!r && prev.at === at ? prev.facts : null), finding }));
      if (finding) timer = setTimeout(() => void run(null, tries + 1), 4000);
    }
    void run(english ? takeWorth(game, place) : null);
    const off = onWorth(() => {
      const w = english && takeWorth(game, place);
      if (w) void run(w);
    });
    return () => { alive = false; clearTimeout(timer); off(); };
  }, [at, game, place, active, lang, appId]);
  return state.at === at ? state : { at, facts: null, finding: false };
}

import { focusItem } from "../focusItem";
export function DeckFacts({ scope, facts, finding, focusStep }: ReturnType<typeof useDeckFacts> & { scope: string; focusStep?:string }) {
  const t = useT();
  const key = facts?.key || "", slug = facts?.slug || "";
  const words = pickText(getLocale());
  const { marks, mark } = useLogMarks(scope, key, slug);

  const [open, setOpen] = useState<Record<string, boolean>>(readOpen);
  const [all, setAll] = useState<Record<string, boolean>>({});
  const [, setTick] = useState(0);
  // The item card (item 30, step 2): pressing an item opens it inline, pressing again closes it.
  const [openItem, setOpenItem] = useState<string | null>(null);

  useEffect(() => onDoneChange(() => setTick((n) => n + 1)), []);

  const w = facts?.worth;
  // No tick boxes (owner, Nov 20 2026, as on the desktop): an item is removed from the list (kept where its tick was,
  // so items ticked before stay off too).
  const allGear = w?.gear || [];
  const achs = facts?.achievements || [];
  if (focusStep && !facts) return null;
  if (finding && !facts) {
    return (
      <PanelSectionRow>
        <div className="qc-facts">
          <div className="qc-facts-head qc-facts-finding-head"><span>{t("logfacts.worth")}</span></div>
          <div className="qc-facts-finding">{t("logfacts.finding")}</div>
        </div>
      </PanelSectionRow>
    );
  }
  if (!facts || (!allGear.length && !w?.quests?.length && !w?.people?.length && !w?.todo?.length && !achs.length)) return null;
  const isOpen = (id: string) => open[id] ?? (id === "worth");
  const toggle = (id: string) => setOpen((o) => { const n = { ...o, [id]: !isOpen(id) }; try { localStorage.setItem(OPEN_KEY, JSON.stringify(n)); } catch { /* this session only */ } return n; });
  const done = key && slug ? readDone(key, slug) : new Set<string>();
  const { featured, more: extra, elsewhere, found, hidden } = partitionPicks(allGear, done, marks);
  const count = featured.length + extra.length;
  const extras = [
    ...(w?.quests || []).map(x => ({ name: x.name, detail: [x.giver, x.reward].filter(Boolean).join(" · ") })),
    ...(w?.people || []).map(x => ({ name: x.name, detail: [x.where, x.why].filter(Boolean).join(" · ") })),
    ...(w?.todo || []).map(x => ({ name: x.name, detail: x.why })),
  ];
  const head = (id: string, title: string, count: number) => (
    <DialogButton className="qc-facts-head" onClick={() => toggle(id)}>
      <span>{isOpen(id) ? "▾" : "▸"} {title}</span><span className="qc-facts-n">{count}</span>
    </DialogButton>
  );
  const more = (id: string, n: number) => (n > SHOW ? (
    <DialogButton className="qc-facts-more" onClick={() => setAll((a) => ({ ...a, [id]: !a[id] }))}>
      {all[id] ? t("logfacts.showLess") : t("logfacts.showAll", { n })}
    </DialogButton>
  ) : null);
  const flip = (id: string) => setAll(a => ({ ...a, [id]: !a[id] }));
  type Gear = typeof allGear[number];
  const row = (g: Gear) => {
    const pinned = itemMark(g, marks) === "pin";
    const open = openItem === g.id;
    return (
      <div key={g.id} className={focusStep?"qc-facts-item qc-spotlight":"qc-facts-item"}>
      <DialogButton className="qc-facts-row" aria-label={focusStep ? g.name : undefined} aria-expanded={open} onClick={() => setOpenItem(open ? null : g.id)}>
        <span className="qc-good-icon">
          <ItemPicture key={g.card?.pic} src={g.card?.pic} name={g.name}/>
        </span>
        <span className="qc-facts-txt">
          <span className="qc-facts-line">
            <b>{pinned && "★ "}{g.name}</b>
            {g.rarity && <span className="qc-facts-rar" style={{ color: rarityColor(g.rarity) }}> {g.rarity}</span>}
            {(g.missable || g.lost) && <span className="qc-facts-miss">{t("logfacts.missable")}</span>}
          </span>
          {!open && (g.effect || g.why) && <span className="qc-good-summary">{g.effect || g.why}</span>}
          {!open && !focusStep && (g.where || !g.why && !g.effect && g.how) && <span className="qc-good-summary qc-good-location">{g.where || g.how}</span>}
          {(g.lost || g.lockout) && <span className="qc-facts-warn">{g.lost ? t("logfacts.goneAt", { when: g.lost }) : g.lockout}</span>}
        </span>
      </DialogButton>
      {open && (
        <div className="qc-card">
          <ItemPicture key={g.card?.pic} src={g.card?.pic} name={g.name} large/>
          {(g.effect || g.why) && <span className="qc-facts-sub">{g.effect || g.why}</span>}
          {g.fit && (g.effect || !g.why?.includes(g.fit)) && <span className="qc-facts-sub"><b>{words.fit}</b> · {g.fit}</span>}
          {g.where && <span className="qc-facts-sub"><b>{t("card.where")}</b> {g.where}</span>}
          {g.how && <span className="qc-facts-sub"><b>{t("card.how")}</b> {g.how}</span>}
          {g.confirmed === false && <span className="qc-card-note">{t("card.unchecked")}</span>}
          <Focusable className="qc-card-btns" flow-children="horizontal">
            {!g.temporary && <><DialogButton className="qc-card-btn" onClick={() => { mark(g.id, pinned ? undefined : "pin", g.aliases); setOpenItem(null); }}>{pinned ? words.unpin : words.pin}</DialogButton>
            <DialogButton className="qc-card-btn" onClick={() => { mark(g.id, "found", g.aliases); setOpenItem(null); }}>{words.collect}</DialogButton>
            <DialogButton className="qc-card-btn" onClick={() => { mark(g.id, "hide", g.aliases); setOpenItem(null); }}>{words.hide}</DialogButton></>}
            {g.card?.page && (
              <DialogButton className="qc-card-btn" onClick={() => openInSteamBrowser(g.card!.page!.url)}>📖 {t("card.wiki", { site: g.card.page.site })}</DialogButton>
            )}
          </Focusable>
        </div>
      )}
      </div>
    );
  };
  const shelf = (id: "found" | "hidden" | "elsewhere", items: Gear[]) => items.length > 0 && (
    <>
      <DialogButton className="qc-facts-more" onClick={() => flip(id)}>
        {all[id] ? "▾" : "▸"} {words[id]} · {items.length}
      </DialogButton>
      {all[id] && items.map(g => id === "elsewhere" ? row(g) :
        <DialogButton key={g.id} className="qc-facts-row" onClick={() => mark(g.id, undefined, g.aliases)}>{words.restore} · {g.name}</DialogButton>)}
    </>
  );
  if (focusStep) {
    const match=focusItem(focusStep,[...featured,...extra]);
    return match ? <Focusable className="qc-facts" flow-children="vertical">{row(match)}</Focusable> : null;
  }
  const ach = [...achs].sort((x, y) => Number(!!y.lost) - Number(!!x.lost) || Number(!!y.missable) - Number(!!x.missable));

  return (
    <>
      {(count + elsewhere.length + found.length + hidden.length + extras.length > 0) && (
        <PanelSectionRow>
          <Focusable className="qc-facts" flow-children="vertical">
            {head("worth", t("logfacts.worth"), count)}
            {isOpen("worth") && (
              <>
                {featured.map(row)}
                {all.worth && extra.map(row)}
                {extra.length > 0 && <DialogButton className="qc-facts-more" onClick={() => flip("worth")}>
                  {all.worth ? t("logfacts.showLess") : t("logfacts.showAll", { n: count })}
                </DialogButton>}
                {shelf("elsewhere", elsewhere)}
                {shelf("found", found)}
                {shelf("hidden", hidden)}
                {extras.length > 0 && (
                  <DialogButton className="qc-facts-row" onClick={() => flip("extras")}>
                    <span className="qc-facts-txt">
                      {extras.map((x, index) => <span key={index}><b>{x.name}</b>
                        {all.extras && x.detail && <span className="qc-facts-sub">{x.detail}</span>}
                      </span>)}
                    </span>
                  </DialogButton>
                )}
              </>
            )}
          </Focusable>
        </PanelSectionRow>
      )}
      {ach.length > 0 && (
        <PanelSectionRow>
          <Focusable className="qc-facts" flow-children="vertical">
            {head("ach", t("logfacts.ach"), ach.length)}
            {isOpen("ach") && (
              <>
                {(all.ach ? ach : ach.slice(0, SHOW)).map((a) => (
                  <div key={a.name} className="qc-facts-ach">
                    <span className="qc-facts-line">
                      <b>{a.name}</b>
                      {(a.missable || a.lost) && <span className="qc-facts-miss">{t("logfacts.missable")}</span>}
                      {a.rarity && <span className="qc-facts-pct"> {t("logfacts.players", { n: a.rarity })}</span>}
                    </span>
                    {a.lost && <span className="qc-facts-warn">{t("logfacts.goneAt", { when: a.lost })}</span>}
                    {a.how && <span className="qc-facts-sub">{a.how}</span>}
                  </div>
                ))}
                {more("ach", ach.length)}
              </>
            )}
          </Focusable>
        </PanelSectionRow>
      )}
    </>
  );
}
