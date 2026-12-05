import { definePlugin, routerHook } from "@decky/api";
import { staticClasses } from "@decky/ui";
import type { ReactElement } from "react";
import { AnswerPage } from "./components/AnswerPage";
import { GuidePage } from "./components/GuidePage";
import { QcGuidesFullPage } from "./components/QcGuidesPanel";
import { QC_GUIDES_ROUTE } from "./qcGuides";
import { BookIcon, Logo } from "./components/Brand";
import { QuickAccessPanel } from "./components/QuickAccessPanel";
import { SettingsPage } from "./components/SettingsPage";
import { VIDEO_ROUTE, VideoPage } from "./components/VideoPage";
import { READER_ROUTE, ReaderPage } from "./components/ReaderPage";
import { PICTURE_ROUTE, PicturePage } from "./components/PicturePage";
import { destroyGuideBrowser, GUIDE_ROUTE } from "./guideBrowser";
import { ANSWER_ROUTE, SETTINGS_ROUTE } from "./routes";
import { showThisVersionIfOpen, startUpdateChecks, stopUpdateChecks } from "./update";

const ROUTES: [string, () => ReactElement][] = [
  [ANSWER_ROUTE, AnswerPage],
  [SETTINGS_ROUTE, SettingsPage],
  [GUIDE_ROUTE, GuidePage],
  [QC_GUIDES_ROUTE, QcGuidesFullPage],
  [VIDEO_ROUTE, VideoPage],
  [READER_ROUTE, ReaderPage],
  [PICTURE_ROUTE, PicturePage],
];

export default definePlugin(() => {
  for (const [path, page] of ROUTES) routerHook.addRoute(path, page, { exact: true });
  // "Update available": check the latest release now and every few hours (silent when offline).
  startUpdateChecks();
  showThisVersionIfOpen();

  return {
    name: "Quest Compendium",
    titleView: (
      // One line, smaller, the logo as tall as the name (owner, Dec 4 2026: the two-line title "kind of dominate[s] the top
      // of the page"; before that, "make the quest compendium icon there bigger so it is in line with the name").
      <div className={staticClasses.Title} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 17, whiteSpace: "nowrap", minWidth: 0 }}>
        <Logo size="1.5em" style={{ width: "1.5em", height: "1.5em", flexShrink: 0 }} />
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>Quest Compendium</span>
      </div>
    ),
    content: <QuickAccessPanel />,
    icon: <BookIcon />,
    onDismount() {
      stopUpdateChecks();
      destroyGuideBrowser();
      for (const [path] of ROUTES) routerHook.removeRoute(path);
    },
  };
});
