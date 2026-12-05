import { Focusable } from "@decky/ui";
import { memo, useLayoutEffect, useRef } from "react";
import { browserContainerClass, getBrowserContainer, placeGuideIn, type SteamBrowser } from "../guideBrowser";

const FOCUS_CLASS = "qc-guide-focus";

/**
 * A live guide page: Steam's browser display, set up the way Steam's own web browser is (owner, Dec 4 2026: "it bugs
 * out again when I try to type something into a box"):
 *  - external, with the browser's own class: Steam's web-browser handling, the on-screen keyboard's included;
 *  - the controller's focus goes into the page itself when it reaches the view (not left on the toolbar), so the keys
 *    typed go to the page's box;
 *  - drawn once per page: the toolbar's updates (a new title, the page count) don't redraw the page under the keyboard.
 *
 * In the Guides tab (inMenu) the page is drawn where the menu shows it (the menu is its own window: owner, Dec 4 2026,
 * "the browser is popped out of the side of the screen and on top of the game") and only while the menu is open.
 */
export const GuideView = memo(function GuideView({
  browser, pageId, preferred = true, visible = true,
}: { browser: SteamBrowser; pageId: number; preferred?: boolean; visible?: boolean }) {
  const Container = getBrowserContainer();
  const place = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = place.current;
    if (!el) return;
    const win = el.ownerDocument?.defaultView;
    const put = () => {
      placeGuideIn(win);
      const r = el.getBoundingClientRect();
      const v: any = browser.m_browserView;
      if (visible && r.width > 0 && r.height > 0) v?.SetBounds?.(r.left, r.top, r.width, r.height);
    };
    put();
    // Again once the menu has slid in and the layout has settled.
    const timers = [setTimeout(put, 120), setTimeout(put, 400), setTimeout(put, 900)];
    const RO = (win as any)?.ResizeObserver ?? (typeof ResizeObserver !== "undefined" ? ResizeObserver : null);
    const ro = RO ? new RO(put) : null;
    ro?.observe(el);
    win?.addEventListener("resize", put);
    return () => {
      timers.forEach(clearTimeout);
      ro?.disconnect();
      win?.removeEventListener("resize", put);
    };
  }, [browser, pageId, visible]);
  if (!Container) return null;
  return (
    <div ref={place} className="qc-guide-place">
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
          visible={visible}
          external={true}
          displayURLBar={false}
          autoFocus={false}
          hideForModals={true}
        />
      </Focusable>
    </div>
  );
});
