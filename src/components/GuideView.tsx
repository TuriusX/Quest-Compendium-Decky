import { Focusable } from "@decky/ui";
import { memo } from "react";
import { browserContainerClass, getBrowserContainer, type SteamBrowser } from "../guideBrowser";

const FOCUS_CLASS = "qc-guide-focus";

/**
 * A live guide page: Steam's browser display, set up the way Steam's own web browser is (owner, Dec 4 2026: "it bugs
 * out again when I try to type something into a box"):
 *  - external, with the browser's own class: Steam's web-browser handling, the on-screen keyboard's included;
 *  - the controller's focus goes into the page itself when it reaches the view (not left on the toolbar), so the keys
 *    typed go to the page's box;
 *  - drawn once per page: the toolbar's updates (a new title, the page count) don't redraw the page under the keyboard.
 */
export const GuideView = memo(function GuideView({ browser, pageId, preferred = true }: { browser: SteamBrowser; pageId: number; preferred?: boolean }) {
  const Container = getBrowserContainer();
  if (!Container) return null;
  return (
    <Focusable
      className={FOCUS_CLASS}
      noFocusRing={true}
      preferredFocus={preferred}
      onGamepadFocus={(evt: any) => {
        // Only when the view itself gets focus: hand it to the page (a moment later, so focus settles first).
        if (!evt?.target?.classList?.contains?.(FOCUS_CLASS)) return;
        const node = evt?.detail?.focusedNode;
        setTimeout(() => node?.BChildTakeFocus?.(), 1);
      }}
    >
      <Container
        key={pageId}
        className={browserContainerClass() || undefined}
        browser={browser}
        visible={true}
        external={true}
        displayURLBar={false}
        autoFocus={false}
        hideForModals={true}
      />
    </Focusable>
  );
});
