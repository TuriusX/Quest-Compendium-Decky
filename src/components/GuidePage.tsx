import { DialogButton, Focusable } from "@decky/ui";
import { FaSearch, FaStar, FaRegStar } from "react-icons/fa";
import { useEffect } from "react";
import { addressOrSearch, backToGame, closeGuide, currentGuideBrowser, getBrowserContainer, isSaved, openGuide, setGuideFullScreen, toggleSaved, useGuideInfo } from "../guideBrowser";
import { GuideView } from "./GuideView";
import { useT } from "../i18n";
import { ThemeStyle } from "../theme";
import { openTyping } from "./TypeModal";
import { currentGame } from "../game";

const domainOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/**
 * Full-screen guide page: a live web page with a slim toolbar. Leaving keeps the page alive. Go to (an address or a
 * search) and ★ Save (this game's My guides) make it a browser for your own guides (owner, Dec 4 2026).
 */
export function GuidePage() {
  const t = useT();
  const info = useGuideInfo();
  const browser = currentGuideBrowser();
  const Container = getBrowserContainer();
  const view = browser?.m_browserView;
  const saved = isSaved(info.url);
  // Up: the Guides tab doesn't show the page in the menu meanwhile (one page can only be drawn in one place).
  useEffect(() => {
    setGuideFullScreen(true);
    return () => setGuideFullScreen(false);
  }, []);
  const goTo = () =>
    openTyping({
      title: t("gp.addressTitle"),
      label: t("gp.addressLabel"),
      sendLabel: t("gp.go"),
      onSend: (text) => text.trim() && openGuide(addressOrSearch(text, currentGame()?.name ?? ""), { inPlace: true }),
    });

  return (
    <div className="qc-guide-page">
      <ThemeStyle />
      <Focusable className="qc-guide-bar" flow-children="horizontal">
        <DialogButton className="qc-guide-game" onClick={backToGame}>
          ◀ {t("gp.game")}
        </DialogButton>
        <DialogButton disabled={!view?.GoBack} onClick={() => view?.GoBack?.()}>
          {t("gp.back")}
        </DialogButton>
        <DialogButton disabled={!view?.GoForward} onClick={() => view?.GoForward?.()}>
          {t("gp.forward")}
        </DialogButton>
        <DialogButton disabled={!view?.Reload} onClick={() => view?.Reload?.()}>
          {t("gp.reload")}
        </DialogButton>
        {/* How many pages are open (the Guides tab switches between them). */}
        {info.pages.length > 1 && <span className="qc-guide-count">{info.pages.length}</span>}
        <div className="qc-guide-title">{info.title || domainOf(info.url)}</div>
        <DialogButton onClick={goTo}>
          <FaSearch size={11} /> {t("gp.address")}
        </DialogButton>
        <DialogButton className={saved ? "qc-guide-saved" : undefined} disabled={!info.url} onClick={toggleSaved}>
          {saved ? <FaStar size={12} /> : <FaRegStar size={12} />} {saved ? t("gp.saved") : t("gp.save")}
        </DialogButton>
        <DialogButton onClick={closeGuide}>{t("gp.close")}</DialogButton>
      </Focusable>
      <div className="qc-guide-view">
        {browser && Container ? (
          <GuideView key={info.active} browser={browser} pageId={info.active} />
        ) : (
          <div className="qc-note qc-muted" style={{ margin: 24 }}>
            {t("gp.nothingOpen")}
          </div>
        )}
      </div>
    </div>
  );
}
