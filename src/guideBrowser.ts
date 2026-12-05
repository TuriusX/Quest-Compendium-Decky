// The guide browser: real web pages (GameFAQs, Neoseeker, Fandom, your own guides, ...) that stay alive while you play.
// Up to MAX_PAGES pages open at once (owner, Dec 4 2026: "I want the guides tab in the decky version to also be a browser
// so people can bring up their own guides like in the desktop version"); each is its own Steam browser view.
//
// It uses Steam's own built-in browser component: the plugin creates one browser view and keeps it in memory,
// then shows it on the plugin's full-screen Guide page. Leaving the page (back to the game) doesn't destroy it,
// so "Resume guide" brings you straight back to the same page, scroll position and all.
//
// These are internal Steam pieces, looked up at runtime. If a Steam update ever changes them, guides fall back
// to Steam's regular browser instead of breaking.
import { findClassModule, findModuleExport, findSP, Navigation, Router } from "@decky/ui";
import { useEffect, useState } from "react";
import { openInSteamBrowser } from "./browser";
import { guideAdblock, guideRefocus, guideZoom } from "./api";

export const GUIDE_ROUTE = "/quest-compendium/guide";
const VIEW_NAME = "QuestCompendiumGuide";
const LAST_URL_KEY = "qc-guide-last-url";

interface SteamBrowserView {
  on?: (event: string, cb: (...args: any[]) => void) => void;
  GoBack?: () => void;
  GoForward?: () => void;
  Reload?: () => void;
  SetFocus?: (focus: boolean) => void;
}

export interface SteamBrowser {
  LoadURL: (url: string) => void;
  Destroy?: () => void;
  URL?: string;
  m_browserView?: SteamBrowserView;
}

export interface GuidePageInfo {
  id: number;
  url: string;
  title: string;
}

/** The page on screen (open, url, title) and every open page (up to MAX_PAGES), newest last. */
export interface GuideInfo {
  open: boolean;
  url: string;
  title: string;
  pages: GuidePageInfo[];
  active: number;
  /** The page shows in the Guides tab itself (not the full-screen page). */
  here: boolean;
  /** The full-screen guide page is up (the Guides tab doesn't show the page then: one view, one place). */
  fullScreen: boolean;
}

const MAX_PAGES = 3;
interface Page extends GuidePageInfo {
  browser: SteamBrowser;
}
let pages: Page[] = [];
let active = 0;
let nextId = 1;
// Pages in the menu (owner, Dec 4 2026: "if it's possible to pull up the sites in the just main part of the app under
// guides that would be nice too"): a page opened from the Guides tab shows in the tab, filling it; Full screen and answer
// links use the full-screen page.
let here = false;
let fullScreen = false;

// Each game keeps its own last page (owner, Nov 17 2026: aligned with the desktop app's Guides tab). The Guides tab says
// which game is on (setGuideGame); pages opened then are remembered for it.
let gameKey = "";
const lastKey = () => (gameKey ? `${LAST_URL_KEY}:${gameKey}` : LAST_URL_KEY);
const remember = (url: string) => {
  try {
    localStorage.setItem(lastKey(), url);
  } catch {
    /* convenience only */
  }
};
export function setGuideGame(key: string): void {
  gameKey = (key || "").trim().toLowerCase().slice(0, 80);
}

const snapshot = (): GuideInfo => {
  const a = pages.find((p) => p.id === active);
  return { open: !!a, url: a?.url ?? "", title: a?.title ?? "", pages: pages.map(({ id, url, title }) => ({ id, url, title })), active, here: here && !!a, fullScreen };
};
let info: GuideInfo = snapshot();
const listeners = new Set<() => void>();
// Ads are blocked on guide pages (main.py AdBlocker) while any is open.
let adblockOn = false;
function changed(): void {
  info = snapshot();
  if (adblockOn !== pages.length > 0) {
    adblockOn = pages.length > 0;
    guideAdblock(adblockOn).catch(() => {
      /* pages show with their ads */
    });
  }
  listeners.forEach((l) => l());
}

export function useGuideInfo(): GuideInfo {
  const [snap, setSnap] = useState<GuideInfo>(info);
  useEffect(() => {
    const l = () => setSnap(info);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return snap;
}

/** The browser of the page on screen. */
export const currentGuideBrowser = (): SteamBrowser | null => pages.find((p) => p.id === active)?.browser ?? null;

const mainWindow = (): any => (Router as any)?.WindowStore?.GamepadUIMainWindowInstance;

// Steam's browser display component, found once by what its code contains.
let container: any | undefined;
export function getBrowserContainer(): any | null {
  if (container === undefined) {
    try {
      container =
        findModuleExport((e: any) => {
          if (typeof e !== "function") return false;
          const src = Function.prototype.toString.call(e);
          return src.includes("displayURLBar") && src.includes("BExternalTriggeredLoad");
        }) ?? null;
    } catch {
      container = null;
    }
  }
  return container;
}

/**
 * The class Steam's own web browser gives its page (its layout and on-screen keyboard handling go with it); "" when this
 * Steam version doesn't have it.
 */
let containerClass: string | undefined;
export function browserContainerClass(): string {
  if (containerClass === undefined) {
    try {
      containerClass = String((findClassModule((m: any) => !!m?.MainBrowserContainer) as any)?.ExternalBrowserContainer || "");
    } catch {
      containerClass = "";
    }
  }
  return containerClass;
}

/**
 * Pages in the Guides tab are shown smaller (owner, Dec 4 2026: "the webpage is like super zoomed in and cramped"), at
 * the size the player picked there (Aa); full screen shows them as the site made them.
 */
export const GUIDE_ZOOMS = [0.55, 0.65, 0.75, 0.85, 1];
const ZOOM_KEY = "qc-guide-zoom";
export function guideMenuZoom(): number {
  try {
    const z = Number(localStorage.getItem(ZOOM_KEY));
    return GUIDE_ZOOMS.includes(z) ? z : 0.75;
  } catch {
    return 0.75;
  }
}
/** The next size (Aa): smaller each tap, then back to the largest. */
export function nextGuideZoom(): number {
  const all = GUIDE_ZOOMS, i = all.indexOf(guideMenuZoom());
  const z = all[(i <= 0 ? all.length : i) - 1];
  try { localStorage.setItem(ZOOM_KEY, String(z)); } catch { /* this session only */ }
  void guideZoom(z).catch(() => {});
  return z;
}
/** In the Guides tab (on: its zoom) or not (1). */
export function guideZoomHere(on: boolean): void {
  void guideZoom(on ? guideMenuZoom() : 1).catch(() => {});
}

/** The full-screen page says when it's up (GuidePage mounts and unmounts). */
export function setGuideFullScreen(on: boolean): void {
  if (fullScreen === on) return;
  fullScreen = on;
  changed();
}

/** True if this Steam version offers the pieces the guide browser needs. */
export function guideBrowserSupported(): boolean {
  return typeof mainWindow()?.CreateBrowserView === "function" && !!getBrowserContainer();
}

/**
 * Where a page is drawn. Steam places a page by the main window's corner, but the quick access menu is its own window
 * (owner, Dec 4 2026, a photo: the page in the Guides tab showed over the game, left of the menu): a page shown in the
 * menu is moved by the menu window's place on screen.
 */
let boundsOffset = { x: 0, y: 0 };
function mainDomWindow(): Window | null {
  const mw = mainWindow();
  try {
    return mw?.BrowserWindow ?? mw?.m_BrowserWindow ?? findSP() ?? null;
  } catch {
    return null;
  }
}
/** The offset of the window `win` from the main window (0, 0 for the main window itself). */
export function windowOffset(win: Window | null | undefined, main: Window | null = mainDomWindow()): { x: number; y: number } {
  if (!win || !main || win === main) return { x: 0, y: 0 };
  const sx = (win.screenX || 0) - (main.screenX || 0);
  const sy = (win.screenY || 0) - (main.screenY || 0);
  // Where the screen position isn't reported, the menu sits on the right edge, full height.
  const x = sx > 0 ? sx : Math.max(0, (main.innerWidth || 0) - (win.innerWidth || 0));
  return { x, y: sy > 0 ? sy : 0 };
}
/**
 * A page shown in `win` (the quick access menu or the main window): the page is drawn where that window shows it.
 * The menu is always right of the screen's left edge: when its place reads as 0 (the on-screen keyboard coming up moves
 * and resizes the menu; owner, Dec 4 2026, a photo: the page jumped out of the menu when a text box was clicked), the
 * last place it was seen at is kept.
 */
let placedIn: Window | null = null;
let lastMenuOffset: { x: number; y: number } | null = null;
export function placeGuideIn(win: Window | null | undefined): void {
  placedIn = win ?? null;
  const main = mainDomWindow();
  const o = windowOffset(win, main);
  const inMenu = !!win && !!main && win !== main;
  if (inMenu && o.x > 0) lastMenuOffset = o;
  boundsOffset = inMenu && o.x <= 0 && lastMenuOffset ? { x: lastMenuOffset.x, y: o.y > 0 ? o.y : lastMenuOffset.y } : o;
}
function shiftBounds(b: SteamBrowser): void {
  const v: any = b.m_browserView;
  if (!v || v.__qcShift || typeof v.SetBounds !== "function") return;
  try {
    const own = v.SetBounds.bind(v);
    // Steam also places the page itself (the keyboard coming up and going): measured again each time.
    v.SetBounds = (x: number, y: number, w: number, h: number) => {
      if (placedIn) placeGuideIn(placedIn);
      return own(x + boundsOffset.x, y + boundsOffset.y, w, h);
    };
    v.__qcShift = true;
  } catch {
    /* drawn where Steam puts it */
  }
}

function newPage(): Page | null {
  try {
    const id = nextId++;
    const created: SteamBrowser | undefined = mainWindow()?.CreateBrowserView(`${VIEW_NAME}${id}`);
    if (!created || typeof created.LoadURL !== "function") return null;
    shiftBounds(created);
    const page: Page = { id, url: "", title: "", browser: created };
    const view = created.m_browserView;
    view?.on?.("finished-request", (url: string, title: string) => {
      if (typeof url === "string" && url.startsWith("http")) {
        page.url = url;
        if (typeof title === "string" && title) page.title = title;
        if (page.id === active) remember(url);
        changed();
      }
    });
    view?.on?.("set-title", (title: string) => {
      if (typeof title === "string" && title) {
        page.title = title;
        changed();
      }
    });
    pages.push(page);
    return page;
  } catch {
    return null;
  }
}

function destroyLater(b: SteamBrowser): void {
  b.m_browserView?.SetFocus?.(false);
  setTimeout(() => {
    try {
      b.Destroy?.();
    } catch {
      /* ignore */
    }
  }, 250);
}

/**
 * Open a link from an answer (its wiki page, a source, a video) in the guide browser, which shows pages and video
 * over a game, with B back to the game and "Resume guide" to return; Steam's browser where it's unsupported.
 */
let lastWeb = { url: "", at: 0 };
export function openWeb(url: string): void {
  const now = Date.now();
  if (url === lastWeb.url && now - lastWeb.at < 1500) return; // A and a tap on the same row: once
  lastWeb = { url, at: now };
  openGuide(url);
}

/**
 * Open a page in the guide browser (or Steam's browser if unsupported) and show it. It opens as a new page, so the guide
 * you were reading stays open; with MAX_PAGES open, the one looked at longest ago makes room. inPlace: the page on
 * screen goes there instead (the guide page's own address box).
 */
export function openGuide(url: string, opts: { inPlace?: boolean; here?: boolean } = {}): void {
  if (!guideBrowserSupported()) {
    openInSteamBrowser(url);
    return;
  }
  let page = opts.inPlace ? pages.find((p) => p.id === active) ?? null : null;
  if (!page) {
    if (pages.length >= MAX_PAGES) {
      const oldest = pages.find((p) => p.id !== active) ?? pages[0];
      pages = pages.filter((p) => p !== oldest);
      destroyLater(oldest.browser);
    }
    page = newPage();
  }
  if (!page) {
    openInSteamBrowser(url);
    return;
  }
  // The page looked at last goes to the end (the oldest is the first to make room).
  pages = [...pages.filter((p) => p !== page), page];
  page.browser.LoadURL(url);
  page.url = url;
  page.title = "";
  active = page.id;
  remember(url);
  here = !!opts.here && !fullScreen;
  changed();
  if (here) return;
  Navigation.CloseSideMenus();
  Navigation.Navigate(GUIDE_ROUTE);
}

/** Show an open page (the Guides tab's Open pages): in the tab (opts.here), or full screen. */
export function showGuidePage(id: number, opts: { here?: boolean } = {}): void {
  const page = pages.find((p) => p.id === id);
  if (!page) return;
  pages = [...pages.filter((p) => p !== page), page];
  active = id;
  here = !!opts.here && !fullScreen;
  changed();
  if (here) return;
  Navigation.CloseSideMenus();
  Navigation.Navigate(GUIDE_ROUTE);
}

/** The Guides tab's ◀ Guides: back to the list, the page stays open. */
export function hideGuideHere(): void {
  currentGuideBrowser()?.m_browserView?.SetFocus?.(false);
  here = false;
  changed();
}

/** The page in the Guides tab goes full screen. */
export function guideFullScreen(): void {
  here = false;
  changed();
  Navigation.CloseSideMenus();
  Navigation.Navigate(GUIDE_ROUTE);
}

/**
 * A text box tapped in the page in the Guides tab: typing happens full screen (owner, Dec 4 2026, a photo: "You may need to
 * have it go full screen during typing because this happens and it basically just crashes the app"; the on-screen
 * keyboard pushed the page out of the menu). The box is focused again there, so the keyboard comes back up.
 */
export function typeFullScreen(): void {
  if (!here || fullScreen) return;
  guideFullScreen();
  setTimeout(() => void guideRefocus().catch(() => {}), 900);
}

/** Close one open page; closing the page on screen shows the next one, or goes back when none is left. */
export function closeGuidePage(id: number, fromPage = false): void {
  const page = pages.find((p) => p.id === id);
  if (!page) return;
  pages = pages.filter((p) => p !== page);
  destroyLater(page.browser);
  if (active === id) {
    active = pages.length ? pages[pages.length - 1].id : 0;
    here = false; // closing the page in the tab goes back to the list
  }
  if (!pages.length) {
    try {
      localStorage.removeItem(lastKey());
    } catch {
      /* ignore */
    }
  }
  changed();
  if (fromPage && !pages.length) Navigation.NavigateBack();
}

/** The page to offer under "Resume guide": the open one, or this game's last one from a previous session. */
export function lastGuideUrl(): string | null {
  if (info.open && info.url) return info.url;
  try {
    return localStorage.getItem(lastKey());
  } catch {
    return null;
  }
}

/** Jump back into the open guide exactly where it was (or reopen the last page after a restart). */
export function resumeGuide(): void {
  if (pages.some((p) => p.id === active)) {
    Navigation.CloseSideMenus();
    Navigation.Navigate(GUIDE_ROUTE);
    return;
  }
  const last = lastGuideUrl();
  if (last) openGuide(last);
}

/** Leave the guide page and go back to the game. The pages stay alive for "Resume guide". */
export function backToGame(): void {
  currentGuideBrowser()?.m_browserView?.SetFocus?.(false);
  Navigation.NavigateBack();
}

/** Close the page on screen (the guide page's Close). */
export function closeGuide(): void {
  if (active) closeGuidePage(active, true);
  else Navigation.NavigateBack();
}

/** When the plugin unloads, release the browsers. */
export function destroyGuideBrowser(): void {
  for (const p of pages) {
    try {
      p.browser.Destroy?.();
    } catch {
      /* ignore */
    }
  }
  pages = [];
  active = 0;
}

// ---- Saved guides (each game's own list, on this Deck) ----

const SAVED_KEY = "qc-guide-saved";
export interface SavedGuide {
  url: string;
  title: string;
  at: number;
}
const savedKey = () => `${SAVED_KEY}:${gameKey || "-"}`;
export function savedGuides(): SavedGuide[] {
  try {
    const v = JSON.parse(localStorage.getItem(savedKey()) || "[]");
    return Array.isArray(v) ? v.filter((g) => g && typeof g.url === "string") : [];
  } catch {
    return [];
  }
}
function writeSaved(list: SavedGuide[]): void {
  try {
    localStorage.setItem(savedKey(), JSON.stringify(list.slice(0, 30)));
  } catch {
    /* ignore */
  }
  changed();
}
export const isSaved = (url: string): boolean => !!url && savedGuides().some((g) => g.url === url);
/** Save the page on screen to this game's guides, or take it off when it's saved already. */
export function toggleSaved(): void {
  const a = pages.find((p) => p.id === active);
  if (!a?.url) return;
  const list = savedGuides();
  writeSaved(list.some((g) => g.url === a.url) ? list.filter((g) => g.url !== a.url) : [{ url: a.url, title: a.title, at: Date.now() }, ...list]);
}
export function removeSaved(url: string): void {
  writeSaved(savedGuides().filter((g) => g.url !== url));
}

/**
 * What was typed in the address box: an address opens as is, anything else is a regular web search for just those words
 * (owner, Dec 4 2026: "I also don't need the web browser to search based on the game that's playing").
 */
export function addressOrSearch(typed: string): string {
  const s = typed.trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (!/\s/.test(s) && /^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(s)) return `https://${s}`;
  return `https://www.google.com/search?q=${encodeURIComponent(s)}`;
}
