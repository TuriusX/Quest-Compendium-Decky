import { chooseAccent, useAccent } from "../accents";
import { CompanionLink } from "./Companion";
import { DialogButton, Focusable, ButtonItem, DropdownItem, Field, PanelSection, PanelSectionRow, Spinner, TextField, ToggleField } from "@decky/ui";
import { useEffect, useState } from "react";
import { getQuota, getState, PluginState, saveSettings, Settings, testScreenshot, unlink } from "../api";
import { siteLabel } from "../browser";
import { getLocale, LOCALE_OPTIONS, LocaleSetting, setLocaleSetting, useT } from "../i18n";
import { setChat, useChat } from "../store";
import { PremiumQR } from "./PremiumQR";
import { DiscordQR } from "./DiscordQR";
import { ThemeStyle } from "../theme";
import { playingAssets, choices, accents, deckLabels } from "../playing";
import { Logo, PageHeader } from "./Brand";
import { DEFAULT_SITES } from "./BrowserTab";
import { LinkView } from "./LinkView";
import { CheckForUpdates, UpdateNotice } from "./UpdateNotice";
import { PerfCheck } from "./PerfCheck";

import { talkPrefs, setTalkPref } from "../talk";

/** Settings and account, moved out of the Quick Access panel so the panel stays focused on asking and reading. */
export function SettingsPage() {
  const t = useT();
  const chat = useChat();
  const [panel, setPanel] = useState("answers");
  const accent = useAccent();
  const labels = deckLabels[getLocale()] || deckLabels.en;
  const sections = [
    ["answers", t("settings.answers")], ["appearance", labels[0]], ["guides", t("sites.title")],
    ["account", t("account.title")], ["support", labels[1]],
  ];
  const [read, setRead] = useState(() => talkPrefs().read);
  const [ps, setPs] = useState<PluginState | null>(null);
  const [backendDown, setBackendDown] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [diag, setDiag] = useState<string | null>(null);
  const [newSite, setNewSite] = useState("");
  const [siteError, setSiteError] = useState<string | null>(null);

  const refreshState = async () => {
    try {
      const state = await getState();
      setLocaleSetting(state.settings.locale ?? "auto");
      setPs(state);
      setBackendDown(false);
    } catch {
      setBackendDown(true);
    }
  };

  const refreshQuota = async () => {
    try {
      const res = await getQuota();
      if (res.ok && res.quota) setChat({ quota: res.quota });
    } catch {
      /* best-effort */
    }
  };

  useEffect(() => {
    void refreshState();
  }, []);

  const updateSettings = async (patch: Partial<Settings>) => {
    if (!ps) return;
    setPs(prev => prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev); // optimistic
    try {
      await saveSettings(patch);
    } catch {
      void refreshState();
    }
  };

  return (
    <div className="qc-page qc-deck-settings">
      <ThemeStyle />
      <div className="qc-page-inner">
        <PageHeader title={t("settings.title")} sub={ps ? t("settings.sub", { v: ps.version }) : null} />
        {/* A newer version on GitHub: how to update (always shown here, even after "Not now" in the panel). */}
        <UpdateNotice inSettings />

        {backendDown && (
          <div className="qc-note qc-err" style={{ margin: "8px 0" }}>
            {t("backend.down")}
          </div>
        )}
        {!ps && !backendDown && <Spinner style={{ width: 32, height: 32 }} />}

        <Focusable className="qc-settings-grid" flow-children="horizontal">
          <Focusable className="qc-settings-nav" flow-children="vertical">
            {sections.map(([key, name]) => (
              <DialogButton key={key} data-section={key} aria-pressed={panel===key}
                onClick={()=>{if(panel!==key){setShowLink(false); setPanel(key);}}}>{name}</DialogButton>
            ))}
          </Focusable>
          <Focusable className="qc-settings-body" flow-children="vertical" key={panel}>
            {panel==="appearance" && (
              <div className="qc-deck-colors">
                <h2>{labels[0]}</h2>
                <div className="qc-color-sample" style={{backgroundImage:'linear-gradient(90deg,#0c1218ed,#10181b44),url("'+playingAssets+'hollow.webp")'}}>
                  <Logo size={42}/><span>Quest Compendium</span>
                  <b>{labels[2+choices.indexOf(accent)]}</b>
                </div>
                {[0,5].map(offset=><Focusable className="qc-swatches" key={offset} flow-children="horizontal">
                  {choices.slice(offset,offset+5).map((id,index)=>
                    <DialogButton key={id} data-accent={id} aria-pressed={accent===id}
                      onClick={()=>chooseAccent(id)}>
                      <i aria-hidden="true" style={{background:accents[id]}}>{accent===id?"✓":""}</i>
                      <span>{labels[2+offset+index]}</span>
                    </DialogButton>)}
                </Focusable>)}
              </div>
            )}
            {ps && panel==="answers" && (
              <PanelSection title={t("settings.answers")}>
                <PanelSectionRow>
                  <DropdownItem
                    label={t("settings.language")}
                    description={t("settings.languageDesc")}
                    rgOptions={LOCALE_OPTIONS}
                    selectedOption={ps.settings.locale ?? "auto"}
                    onChange={(opt) => {
                      const locale = opt.data as LocaleSetting;
                      setLocaleSetting(locale);
                      void updateSettings({ locale });
                    }}
                  />
                </PanelSectionRow>
                <PanelSectionRow>
                  <ToggleField label={t("talkt.read")} checked={read}
                    onChange={(on) => { setTalkPref("read", on); setRead(on); }} />
                </PanelSectionRow>
                <PanelSectionRow>
                  <ToggleField
                    label={t("settings.shot")}
                    description={
                      ps.tools.gamescopectl ? t("settings.shotDesc") : t("settings.shotNA")
                    }
                    checked={ps.settings.include_screenshot && ps.tools.gamescopectl}
                    disabled={!ps.tools.gamescopectl}
                    onChange={(on) => updateSettings({ include_screenshot: on })}
                  />
                </PanelSectionRow>
                <PanelSectionRow>
                  <ToggleField
                    label={t("settings.autoSwitch")}
                    description={t("settings.autoSwitchDesc")}
                    checked={ps.settings.auto_switch !== false}
                    onChange={(on) => updateSettings({ auto_switch: on })}
                  />
                </PanelSectionRow>
                <PanelSectionRow>
                  <ToggleField
                    label={t("settings.recap")}
                    description={t("settings.recapDesc")}
                    checked={ps.settings.recap !== false}
                    onChange={(on) => updateSettings({ recap: on })}
                  />
                </PanelSectionRow>
                <PanelSectionRow>
                  <ButtonItem
                    layout="inline"
                    label={t("settings.check")}
                    description={diag ?? t("settings.checkDesc")}
                    disabled={!ps.tools.gamescopectl}
                    onClick={async () => {
                      setDiag(t("settings.capturing"));
                      try {
                        const r = await testScreenshot();
                        setDiag(
                          r.ok
                            ? t("settings.works", { kb: Math.round((r.bytes ?? 0) / 1024), ms: r.ms ?? 0 })
                            : t("settings.failed", { error: r.error ?? "?" }),
                        );
                      } catch {
                        setDiag(t("settings.failedBackend"));
                      }
                    }}
                  >
                    {t("settings.test")}
                  </ButtonItem>
                </PanelSectionRow>
              </PanelSection>
            )}

            {ps && panel==="guides" && (
              <PanelSection title={t("sites.title")}>
                <PanelSectionRow>
                  <div className="qc-note qc-muted">{t("sites.desc")}</div>
                </PanelSectionRow>
                {(ps.settings.guide_sites ?? DEFAULT_SITES).map((d) => (
                  <PanelSectionRow key={d}>
                    <ButtonItem
                      layout="inline"
                      label={siteLabel(d)}
                      description={siteLabel(d) !== d ? d : undefined}
                      onClick={() => updateSettings({ guide_sites: (ps.settings.guide_sites ?? DEFAULT_SITES).filter((x) => x !== d) })}
                    >
                      {t("sites.remove")}
                    </ButtonItem>
                  </PanelSectionRow>
                ))}
                <PanelSectionRow>
                  <TextField
                    label={t("sites.add")}
                    description={siteError ?? t("sites.addDesc")}
                    value={newSite}
                    onChange={(e) => {
                      setNewSite(e.target.value);
                      setSiteError(null);
                    }}
                  />
                </PanelSectionRow>
                <PanelSectionRow>
                  <ButtonItem
                    layout="below"
                    disabled={!newSite.trim()}
                    onClick={() => {
                      const d = newSite.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");
                      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) {
                        setSiteError(t("sites.invalid"));
                        return;
                      }
                      const current = ps.settings.guide_sites ?? DEFAULT_SITES;
                      if (!current.includes(d)) void updateSettings({ guide_sites: [...current, d].slice(0, 12) });
                      setNewSite("");
                    }}
                  >
                    {t("sites.addBtn")}
                  </ButtonItem>
                </PanelSectionRow>
                <PanelSectionRow>
                  <ButtonItem layout="below" onClick={() => updateSettings({ guide_sites: DEFAULT_SITES })}>
                    {t("sites.reset")}
                  </ButtonItem>
                </PanelSectionRow>
              </PanelSection>
            )}

            {ps && panel==="account" && (
              <PanelSection title={t("account.title")}>
                {ps.linked ? (
                  <>
                    <PanelSectionRow>
                      <Field label={t("account.signedIn")} description={ps.email ?? undefined} />
                    </PanelSectionRow>
                    {/* The plan: Premium, or Free with Get Premium (a QR code to buy on a phone). */}
                    <PanelSectionRow>
                      <Field label={t("premium.plan")} description={chat.quota?.isPremium ? t("tier.premium") : t("premium.free")} />
                    </PanelSectionRow>
                    <CompanionLink />
                    {!chat.quota?.isPremium && <PremiumQR linked />}
                    <PanelSectionRow>
                      <ButtonItem
                        layout="inline"
                        label={t("account.device")}
                        onClick={async () => {
                          await unlink();
                          setShowLink(false);
                          await refreshState();
                          await refreshQuota();
                        }}
                      >
                        {t("account.unlink")}
                      </ButtonItem>
                    </PanelSectionRow>
                  </>
                ) : (
                  <>
                    <PanelSectionRow>
                      <div className="qc-note qc-muted">
                        {ps.relinkNeeded
                          ? t("account.expired")
                          : t("account.guest")}
                      </div>
                    </PanelSectionRow>
                    {showLink ? (
                      <LinkView
                        onLinked={async () => {
                          await refreshState();
                          await refreshQuota();
                          setShowLink(false);
                        }}
                      />
                    ) : (
                      <PanelSectionRow>
                        <ButtonItem layout="inline" label={t("account.linkPhone")} onClick={() => setShowLink(true)}>
                          {t("account.link")}
                        </ButtonItem>
                      </PanelSectionRow>
                    )}
                  </>
                )}
              </PanelSection>
            )}

            {panel==="support" && <>
              <CheckForUpdates />
              <PerfCheck />
              <DiscordQR />
            </>}
          </Focusable>
        </Focusable>
      </div>
    </div>
  );
}
