import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui";
import { useState } from "react";
import qrcode from "qrcode-generator";
import { t } from "../i18n";

/**
 * Problems or ideas? (owner, Dec 3 2026: "asking players to come to the discord for any issues they are having or
 * suggestions for the app"). Links are awkward on the Deck, so the invite is a QR code to scan with a phone, like
 * Get Premium. The same invite as the website and the Windows app.
 */
const DISCORD_INVITE = "https://discord.gg/WxdgNMXWyg";

function qrDataUrl(text: string): string {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return qr.createDataURL(5, 4);
}

export function DiscordQR() {
  const [open, setOpen] = useState(false);
  return (
    <PanelSection title={t("discord.title")}>
      <PanelSectionRow>
        <div className="qc-note qc-muted">{t("discord.note")}</div>
      </PanelSectionRow>
      {open ? (
        <PanelSectionRow>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <img src={qrDataUrl(DISCORD_INVITE)} alt={t("discord.scan")} style={{ width: 150, height: 150, imageRendering: "pixelated" }} />
            <div className="qc-note">{t("discord.scan")}</div>
            <div className="qc-note qc-muted">discord.gg/WxdgNMXWyg</div>
          </div>
        </PanelSectionRow>
      ) : (
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => setOpen(true)}>
            {t("discord.join")}
          </ButtonItem>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}
