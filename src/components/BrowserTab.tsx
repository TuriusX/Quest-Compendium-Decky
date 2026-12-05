import { DialogButton, Focusable, PanelSection, PanelSectionRow } from "@decky/ui";
import { FaArrowLeft, FaChevronRight, FaExpand, FaGlobe, FaPlay, FaSearch, FaStar, FaTimes } from "react-icons/fa";
import { openTyping } from "./TypeModal";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getState, guideFind } from "../api";
import { QcGuidesPanel } from "./QcGuidesPanel";
import { siteLabel, siteSearchUrl, suggestedSites, webSearchUrl } from "../browser";
import { useCurrentGame } from "../game";
import {
  addressOrSearch, closeGuidePage, currentGuideBrowser, guideBrowserSupported, guideFullScreen, guideMenuZoom, guideZoomHere, hideGuideHere, lastGuideUrl,
  nextGuideZoom, openGuide, removeSaved,
  resumeGuide, savedGuides, setGuideGame, showGuidePage, typeFullScreen, useGuideInfo, type GuideInfo,
} from "../guideBrowser";
import { GuideView } from "./GuideView";
import { addEventListener, removeEventListener, useQuickAccessVisible } from "@decky/api";
import { getLocale, useT } from "../i18n";

export const DEFAULT_SITES = ["gamefaqs.gamespot.com", "neoseeker.com", "fandom.com", "ign.com", "reddit.com", "youtube.com"];

const domainOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/**
 * A page in the Guides tab itself (owner, Dec 4 2026: "pull up the sites in the just main part of the app under guides"):
 * it fills the tab under a slim bar (◀ Guides back to the list, the page's Back, Full screen, Close). The page stays
 * open when the menu closes, like the full-screen one.
 */
function GuideHere({ guide }: { guide: GuideInfo }) {
  const t = useT();
  const browser = currentGuideBrowser();
  const view = browser?.m_browserView;
  // Shown only while the menu is open (the page isn't left over the game when the menu closes).
  const menuOpen = useQuickAccessVisible();
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(420);
  // Smaller pages here (Aa picks the size); as the site made them again in full screen or once this closes.
  const [zoom, setZoom] = useState(guideMenuZoom);
  useEffect(() => {
    guideZoomHere(true);
    return () => guideZoomHere(false);
  }, []);
  // A text box tapped in the page: typing happens full screen (the keyboard pushes a page in the menu out of it).
  useEffect(() => {
    if (!menuOpen) return;
    const l = addEventListener("qc_guide_typing", (() => typeFullScreen()) as any);
    return () => void removeEventListener("qc_guide_typing", l);
  }, [menuOpen]);
  // The page fills the rest of the menu: the menu never scrolls under it (Steam's page view doesn't follow a scroll).
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (el) setHeight(Math.max(260, Math.floor(window.innerHeight - el.getBoundingClientRect().top - 10)));
    };
    fit();
    const later = setTimeout(fit, 250);
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(later);
      window.removeEventListener("resize", fit);
    };
  }, []);
  return (
    <div className="qc-here">
      <Focusable className="qc-here-bar" flow-children="horizontal">
        <DialogButton className="qc-here-back" onClick={hideGuideHere}>
          ◀ {t("tab.guides")}
        </DialogButton>
        <div className="qc-here-title qc-ellipsis">{guide.title || domainOf(guide.url)}</div>
        <DialogButton className="qc-here-icon qc-here-zoom" aria-label={t("gp.textSize", { pct: Math.round(zoom * 100) })} onClick={() => setZoom(nextGuideZoom())}>
          Aa<span className="qc-here-pct">{Math.round(zoom * 100)}</span>
        </DialogButton>
        <DialogButton className="qc-here-icon" aria-label={t("gp.back")} disabled={!view?.GoBack} onClick={() => view?.GoBack?.()}>
          <FaArrowLeft />
        </DialogButton>
        <DialogButton className="qc-here-icon" aria-label={t("gp.fullScreen")} onClick={guideFullScreen}>
          <FaExpand />
        </DialogButton>
        <DialogButton className="qc-here-icon" aria-label={t("guides.closePage")} onClick={() => closeGuidePage(guide.active)}>
          <FaTimes />
        </DialogButton>
      </Focusable>
      <div ref={ref} className="qc-here-view" style={{ height }}>
        {browser ? <GuideView key={guide.active} browser={browser} pageId={guide.active} preferred={false} visible={menuOpen} /> : null}
      </div>
    </div>
  );
}

/** Guides: favorite guide sites in a guide browser that stays open while you play. */
export function BrowserTab() {
  const t = useT();
  const game = useCurrentGame();
  const gameName = game?.name ?? "";
  // This game's last page under "Resume guide" (each game keeps its own).
  setGuideGame(gameName);
  const guide = useGuideInfo();
  const suggested = suggestedSites(gameName, game?.key?.startsWith("steam:") ? game.appId : 0);
  const suggestedName = (k: string) =>
    k === "steam" ? t("guides.s.steam") : k === "youtube" ? t("guides.s.youtube") : k === "map" ? t("guides.s.map") : k === "fandom" ? "Fandom" : k === "gamefaqs" ? "GameFAQs" : "Reddit";
  const [sites, setSites] = useState<string[]>(DEFAULT_SITES);
  const resumeUrl = guide.open ? guide.url : lastGuideUrl();
  const supported = guideBrowserSupported();

  // Is there a Quest Compendium guide for the game that's running?
  const [ours, setOurs] = useState<{ key: string; game: string } | null>(null);
  useEffect(() => {
    let alive = true;
    setOurs(null);
    if (!gameName) return;
    guideFind(gameName, getLocale())
      .then((r) => alive && r.ok && r.key && setOurs({ key: r.key, game: r.game || gameName }))
      .catch(() => {
        /* no guide shown */
      });
    return () => {
      alive = false;
    };
  }, [gameName]);

  useEffect(() => {
    getState()
      .then((s) => Array.isArray(s.settings.guide_sites) && s.settings.guide_sites.length > 0 && setSites(s.settings.guide_sites))
      .catch(() => {
        /* keep defaults */
      });
  }, []);

  const typeAddress = () =>
    openTyping({ title: t("gp.addressTitle"), label: t("gp.addressLabel"), sendLabel: t("gp.go"), onSend: (text) => text.trim() && open(addressOrSearch(text)) });
  const saved = gameName ? savedGuides() : [];
  // Pages picked here show in the tab (the full-screen page is a button away); answer links still open full screen.
  const open = (url: string) => openGuide(url, { here: true });
  if (supported && guide.here && guide.open && !guide.fullScreen) return <GuideHere guide={guide} />;

  // A browser for any guide (owner, Dec 4 2026: "I want the guides tab in the decky version to also be a browser so people
  // can bring up their own guides like in the desktop version"): an address box, the open pages, Quest Compendium's guide,
  // My guides (★ Save on a page), then suggested and guide sites, all in plain view.
  return (
    <>
      <PanelSection>
        <PanelSectionRow>
          <DialogButton className="qc-sug qc-sug-address" onClick={typeAddress}>
            <FaSearch className="qc-sug-icon" aria-hidden="true" />
            <span className="qc-sug-text">{t("guides.addressBtn")}</span>
          </DialogButton>
        </PanelSectionRow>
      </PanelSection>

      {guide.pages.length > 0 ? (
        <PanelSection title={t("guides.openPages")}>
          <PanelSectionRow>
            <Focusable className="qc-suggest" flow-children="vertical">
              {[...guide.pages].reverse().map((p) => (
                <Focusable key={p.id} className="qc-row2" flow-children="horizontal">
                  <DialogButton className={`qc-sug${p.id === guide.active ? " qc-sug-on" : ""}`} onClick={() => showGuidePage(p.id, { here: true })}>
                    <FaGlobe className="qc-sug-icon" aria-hidden="true" />
                    <span className="qc-sug-text qc-ellipsis">{p.title || domainOf(p.url)}</span>
                    <FaChevronRight className="qc-sug-go" aria-hidden="true" />
                  </DialogButton>
                  <DialogButton className="qc-x" aria-label={t("guides.closePage")} onClick={() => closeGuidePage(p.id)}>
                    <FaTimes />
                  </DialogButton>
                </Focusable>
              ))}
            </Focusable>
          </PanelSectionRow>
        </PanelSection>
      ) : resumeUrl ? (
        <PanelSection title={t("guides.resumeTitle")}>
          <PanelSectionRow>
            <DialogButton className="qc-sug" onClick={() => (supported ? open(resumeUrl) : resumeGuide())}>
              <FaPlay className="qc-sug-icon" aria-hidden="true" />
              <span className="qc-sug-text qc-ellipsis">{t("guides.resume")} · {domainOf(resumeUrl)}</span>
            </DialogButton>
          </PanelSectionRow>
        </PanelSection>
      ) : null}

      <PanelSection title={t("qcg.title")}>
        <QcGuidesPanel ours={ours} gameName={gameName} />
      </PanelSection>

      {gameName && (
        <PanelSection title={t("guides.myGuides", { game: gameName })}>
          <PanelSectionRow>
            {saved.length ? (
              <Focusable className="qc-suggest" flow-children="vertical">
                {saved.map((g) => (
                  <Focusable key={g.url} className="qc-row2" flow-children="horizontal">
                    <DialogButton className="qc-sug" onClick={() => open(g.url)}>
                      <FaStar className="qc-sug-icon" aria-hidden="true" />
                      <span className="qc-sug-text qc-ellipsis">{g.title || domainOf(g.url)}</span>
                      <FaChevronRight className="qc-sug-go" aria-hidden="true" />
                    </DialogButton>
                    <DialogButton className="qc-x" aria-label={t("guides.remove")} onClick={() => removeSaved(g.url)}>
                      <FaTimes />
                    </DialogButton>
                  </Focusable>
                ))}
              </Focusable>
            ) : (
              <div className="qc-note qc-muted">{t("guides.savedHint")}</div>
            )}
          </PanelSectionRow>
        </PanelSection>
      )}

      {/* Suggested for this game: the same sites as the desktop app's Guides tab. */}
      {suggested.length > 0 && (
        <PanelSection title={t("guides.suggested", { game: gameName })}>
          <PanelSectionRow>
            <Focusable className="qc-site-grid" flow-children="grid">
              {suggested.map((s) => (
                <DialogButton key={s.key} className="qc-tile" onClick={() => open(s.url)}>
                  {suggestedName(s.key)}
                </DialogButton>
              ))}
            </Focusable>
          </PanelSectionRow>
        </PanelSection>
      )}

      <PanelSection title={t("guides.searchSites")}>
        <PanelSectionRow>
          <Focusable className="qc-site-grid" flow-children="grid">
            {sites.map((d) => (
              <DialogButton key={d} className="qc-tile" onClick={() => open(siteSearchUrl(d, gameName, ""))}>
                {siteLabel(d)}
              </DialogButton>
            ))}
            <DialogButton className="qc-tile" onClick={() => open(webSearchUrl(gameName, ""))}>
              {t("guides.web")}
            </DialogButton>
          </Focusable>
        </PanelSectionRow>
        <PanelSectionRow>
          <div className="qc-note qc-muted">{supported ? t("guides.browserNote") : t("guides.fallbackNote")}</div>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}
