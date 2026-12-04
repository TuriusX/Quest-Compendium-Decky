import { DialogButton, Focusable, PanelSection, PanelSectionRow } from "@decky/ui";
import { FaChevronRight, FaGlobe, FaPlay, FaSearch, FaStar, FaTimes } from "react-icons/fa";
import { openTyping } from "./TypeModal";
import { useEffect, useState } from "react";
import { getState, guideFind } from "../api";
import { QcGuidesPanel } from "./QcGuidesPanel";
import { siteLabel, siteSearchUrl, suggestedSites, webSearchUrl } from "../browser";
import { useCurrentGame } from "../game";
import { addressOrSearch, closeGuidePage, guideBrowserSupported, lastGuideUrl, openGuide, removeSaved, resumeGuide, savedGuides, setGuideGame, showGuidePage, useGuideInfo } from "../guideBrowser";
import { getLocale, useT } from "../i18n";

export const DEFAULT_SITES = ["gamefaqs.gamespot.com", "neoseeker.com", "fandom.com", "ign.com", "reddit.com", "youtube.com"];

const domainOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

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
    openTyping({ title: t("gp.addressTitle"), label: t("gp.addressLabel"), sendLabel: t("gp.go"), onSend: (text) => text.trim() && openGuide(addressOrSearch(text, gameName)) });
  const saved = gameName ? savedGuides() : [];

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
                  <DialogButton className={`qc-sug${p.id === guide.active ? " qc-sug-on" : ""}`} onClick={() => showGuidePage(p.id)}>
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
            <DialogButton className="qc-sug" onClick={resumeGuide}>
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
                    <DialogButton className="qc-sug" onClick={() => openGuide(g.url)}>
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
                <DialogButton key={s.key} className="qc-tile" onClick={() => openGuide(s.url)}>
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
              <DialogButton key={d} className="qc-tile" onClick={() => openGuide(siteSearchUrl(d, gameName, ""))}>
                {siteLabel(d)}
              </DialogButton>
            ))}
            <DialogButton className="qc-tile" onClick={() => openGuide(webSearchUrl(gameName, ""))}>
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
