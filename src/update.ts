// "Update available": the plugin is installed by hand from GitHub and doesn't update by itself, so it checks the latest
// release at startup and every few hours (the backend caches it) and the panel says when a newer version is out.
// Offline or any problem: nothing is shown.
import { useEffect, useState } from "react";
import { toaster } from "@decky/api";
import { Navigation, QuickAccessTab } from "@decky/ui";
import { checkUpdate, type UpdateInfo } from "./api";
import { t } from "./i18n";

// Every 30 minutes, and each time the menu opens (owner, Dec 1 2026: "make sure ... the update notification pops up
// quickly so people don't miss it like i did and had to go into the settings"). The backend asks GitHub at most every
// 15 minutes.
const EVERY_MS = 30 * 60 * 1000;
const SOON_MS = 5 * 60 * 1000;
const DISMISSED_KEY = "qc-update-dismissed"; // the version the player said "Not now" to
const TOASTED_KEY = "qc-update-toasted"; // the version a Steam notification was shown for

let lastCheck = 0;

/** A newer version found: one Steam notification for it (it shows over the game), pressing it opens the menu. */
function toastOnce(res: UpdateInfo) {
  if (!res.newer || !res.latest) return;
  try {
    if (localStorage.getItem(TOASTED_KEY) === res.latest || localStorage.getItem(DISMISSED_KEY) === res.latest) return;
    localStorage.setItem(TOASTED_KEY, res.latest);
  } catch {
    return;
  }
  try {
    toaster.toast({
      title: t("update.title", { v: res.latest }),
      body: t("update.toastBody"),
      duration: 8000,
      onClick: () => { try { Navigation.OpenQuickAccessMenu(QuickAccessTab.Decky); } catch { /* the menu opens by hand */ } },
    });
  } catch {
    /* no notifications: the panel still says so */
  }
}

let info: UpdateInfo | null = null;
let timer: number | undefined;
const listeners = new Set<() => void>();

async function check() {
  lastCheck = Date.now();
  try {
    const res = await checkUpdate();
    if (res?.ok) {
      info = res;
      listeners.forEach((l) => l());
      toastOnce(res);
    }
  } catch {
    /* backend not ready or offline: try again next time */
  }
}

/**
 * Settings' "Check for updates": asks GitHub now (past the backend's cache). "newer" also clears an old "Not now", so
 * the panel shows the notice again.
 */
export async function checkNow(): Promise<{ state: "current" | "newer" | "failed"; current?: string; latest?: string }> {
  try {
    const res = await checkUpdate(true);
    if (!res?.ok) return { state: "failed", current: res?.current };
    info = res;
    if (res.newer) {
      try { localStorage.removeItem(DISMISSED_KEY); } catch { /* ignore */ }
    }
    listeners.forEach((l) => l());
    return { state: res.newer ? "newer" : "current", current: res.current, latest: res.latest };
  } catch {
    return { state: "failed" };
  }
}

/** The menu opened: check again unless that was done in the last few minutes. */
export function checkSoon(): void {
  if (Date.now() - lastCheck >= SOON_MS) void check();
}

/** At plugin load: check now and every 30 minutes. */
export function startUpdateChecks(): void {
  void check();
  window.clearInterval(timer);
  timer = window.setInterval(() => void check(), EVERY_MS);
}

export function stopUpdateChecks(): void {
  window.clearInterval(timer);
  timer = undefined;
}

const dismissedVersion = (): string => {
  try {
    return localStorage.getItem(DISMISSED_KEY) || "";
  } catch {
    return "";
  }
};

/**
 * "Update now": hand the release link to Decky's own installer (what Developer → Install Plugin from URL does), which
 * asks the player to confirm, then replaces this plugin, keeping its settings. That installer isn't a public Decky API,
 * so this returns false when it's missing or fails, and the panel shows the manual steps instead.
 * The name must be plugin.json's: Decky finds the installed copy by it (another name would install a second copy).
 */
export async function installWithDecky(url: string, version: string): Promise<boolean> {
  const backend = (window as any).DeckyBackend;
  if (!url || !backend || typeof backend.call !== "function") return false;
  try {
    const INSTALL_TYPE_UPDATE = 2; // Decky's InstallType: INSTALL, REINSTALL, UPDATE, DOWNGRADE, OVERWRITE
    await backend.call("utilities/install_plugin", url, "Quest Compendium", version, "", INSTALL_TYPE_UPDATE);
    return true;
  } catch {
    return false;
  }
}

/**
 * After an update the panel shows the new version by itself (owner, Dec 4 2026: "when you update it in the app you have
 * to back out and go back in for the update to show"). Decky keeps showing the plugin it had open (the old copy) until
 * the player backs out; so when this copy loads while its panel is open, it opens its own panel again once Decky has
 * it in its list. Decky's state isn't a public API: anything missing and nothing happens (backing out still works).
 */
export function showThisVersionIfOpen(name = "Quest Compendium"): void {
  let tries = 0;
  const tick = () => {
    try {
      const st = (window as any).DeckyPluginLoader?.deckyState;
      const s = st?.publicState?.();
      if (!s || s.activePlugin?.name !== name) return; // our panel isn't open: nothing to do
      const now = (s.plugins || []).find((p: any) => p?.name === name);
      if (now && now !== s.activePlugin) {
        st.setActivePlugin(name);
        return;
      }
    } catch {
      return;
    }
    // Decky adds this copy to its list just after loading it.
    if (++tries < 40) window.setTimeout(tick, 250);
  };
  window.setTimeout(tick, 0);
}

/** "Not now": hide the notice until a newer version than this one comes out. */
export function dismissUpdate(version: string): void {
  try {
    localStorage.setItem(DISMISSED_KEY, version);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/** The newer version to tell the player about, or null. ignoreDismissed: Settings always shows it. */
export function useUpdate(ignoreDismissed = false): UpdateInfo | null {
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  if (!info?.newer || !info.latest) return null;
  if (!ignoreDismissed && dismissedVersion() === info.latest) return null;
  return info;
}
