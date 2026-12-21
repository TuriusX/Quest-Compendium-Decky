import { playingAssets, accents } from "./playing";
import { useAccent } from "./accents";

// Originally violet on both platforms (owner, Nov 16 2026). Use the local selection on every screen.
const ACCENT = "var(--qc-deck-accent,#efd097)";
const GOLD = "#f4d59b";

const CSS = `
@font-face{font-family:QCInter;src:url("${playingAssets}inter.woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:QCLora;src:url("${playingAssets}lora.woff2");font-weight:400 700;font-display:swap}
.qc-logo { object-fit: contain; display: block; flex: 0 0 auto; }

.qc-card {
  background: linear-gradient(135deg, rgba(var(--qc-deck-rgb,239,208,151),0.22), rgba(var(--qc-deck-rgb,239,208,151),0.06));
  border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.45);
  border-radius: 10px;
  padding: 10px 12px;
  width: 100%;
  box-sizing: border-box;
}
.qc-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.qc-brand-text { min-width: 0; }
.qc-brand-title { font-size: 15px; font-weight: 700; color: #f4f1ff; line-height: 1.2; }
.qc-brand-sub { font-size: 12px; color: #b5bdc0; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qc-chip {
  font-size: 11px; font-weight: 600; padding: 2px 9px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.08); color: #e5edef;
}
.qc-chip-gold { background: rgba(232, 184, 74, 0.2); color: ${GOLD}; }

/* The running game: "Switched to X", "Playing X · Switch" (automatic switching off), "Which game is this?" */
.qc-game-note { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; font-size: 12px; color: #a7f3d0; background: rgba(16, 185, 129, 0.12); border-radius: 8px; padding: 6px 10px; box-sizing: border-box; }
.qc-game-note > span { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qc-game-btn { flex: 0 0 auto; width: auto !important; min-width: 0 !important; padding: 4px 12px !important; font-size: 12px !important; }
.qc-game-ask { display: flex; flex-direction: column; gap: 6px; width: 100%; font-size: 12px; color: #e5edef; }
.qc-game-ask-q { font-weight: 600; }
.qc-game-ask-row { display: flex; gap: 6px; }
.qc-game-ask-row > * { flex: 1 1 0; min-width: 0 !important; }

/* Status strip under the header card: game · place · collected, with the quota chip on the right */
.qc-strip { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; font-size: 12px; color: #b5bdc0; }
.qc-strip-info { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qc-strip-info b { color: #e5edef; font-weight: 600; }
.qc-strip-sep { opacity: 0.5; margin: 0 5px; }
.qc-strip > .qc-chip { flex: 0 0 auto; white-space: nowrap; }
.qc-help-row { display: flex; gap: 8px; width: 100%; }
.qc-facts { display: flex; flex-direction: column; gap: 4px; width: 100%; min-width: 0; box-sizing: border-box; overflow: hidden; }
.qc-facts > .qc-facts-head { width: auto !important; align-self: stretch; min-width: 0 !important; text-align: left !important; display: flex !important; justify-content: space-between; box-sizing: border-box; padding: 4px 8px !important; font-size: 12px !important; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; background: transparent !important; color: #b5bdc0 !important; }
.qc-facts-n { font-weight: 600; letter-spacing: 0; color: #8b84a8; }
.qc-facts .qc-facts-row { width: auto !important; align-self: stretch; min-width: 0 !important; display: flex !important; gap: 8px; align-items: flex-start; text-align: left !important; box-sizing: border-box; padding: 5px 8px !important; font-size: 13px !important; background: rgba(255,255,255,.03) !important; white-space: normal !important; }
.qc-facts-done { opacity: .5; }
.qc-facts-box { flex: 0 0 auto; width: 14px; height: 14px; margin-top: 2px; border: 1.5px solid #a1a1aa; border-radius: 3px; font-size: 10px; line-height: 12px; text-align: center; color: #0b0a10; }
.qc-looks { width: 100%; padding: 6px 8px; border-radius: 6px; background: rgba(74, 222, 128, .08); border: 1px solid rgba(74, 222, 128, .28); box-sizing: border-box; }
.qc-pt-undo { opacity: .85; }
.qc-facts-dot { flex: 0 0 auto; width: 7px; height: 7px; margin-top: 6px; border-radius: 50%; background: #71717a; }
.qc-facts-txt { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
.qc-facts-line { display: block; }
.qc-facts-pct { font-size: 11px; color: #6ee7b7; }
.qc-facts-txt b, .qc-facts-ach b { color: #fff; }
.qc-facts-rar { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #c4b0ff; }
.qc-facts-miss { display: inline-block; margin-left: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #fcd34d; border: 1px solid rgba(251,191,36,.4); border-radius: 3px; padding: 0 3px; }
.qc-facts-unc { margin-left: 6px; font-size: 10px; color: #a1a1aa; border: 1px dashed #71717a; border-radius: 8px; padding: 0 5px; }
.qc-facts-sub { display: block; font-size: 12px; color: #a1a1aa; }
.qc-facts-warn { display: block; font-size: 12px; color: #fcd34d; }
.qc-facts-item { display: flex; flex-direction: column; gap: 4px; }
.qc-card { display: flex; flex-direction: column; gap: 4px; margin: 0 0 4px 22px; padding: 8px; border-left: 2px solid rgba(var(--qc-deck-rgb,239,208,151),.5); background: rgba(255,255,255,.03); border-radius: 0 6px 6px 0; }
.qc-good-icon { display:grid; place-items:center; flex:0 0 42px; height:42px; border-radius:7px; background:radial-gradient(ellipse at top,#38314c,#15131f); color:${ACCENT}; font-size:23px; }
.qc-good-icon img { width:42px; height:42px; object-fit:contain; }
.qc-good-summary { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; font-size:12px; color:#ddd9eb; margin-top:3px; }
.qc-good-location { color:#c7bcf0; }
.qc-facts-item .qc-facts-rar { display:inline-block; white-space:nowrap; filter:brightness(1.25); }
.qc-facts-item .qc-facts-line { display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 5px; }
.qc-facts-item .qc-facts-miss { margin-left:0; }
.qc-facts .qc-facts-row { line-height:1.35 !important; height:auto !important; overflow-wrap:anywhere; border-radius:8px !important; padding:8px !important; }
.qc-facts .qc-card-btns { flex-wrap:wrap; }
.qc-facts .qc-card-btns > .qc-card-btn { white-space:normal !important; overflow-wrap:anywhere; max-width:100%; min-height:30px; }
.qc-facts .qc-facts-row.gpfocus, .qc-facts .qc-facts-row:focus-visible { outline:2px solid #d3c3ff !important; background:#43386b !important; }
.qc-facts-item .qc-card { width:auto; margin-left:8px; overflow-wrap:anywhere; }
.qc-card-pic { display: block; max-width: 100%; max-height: 76px; object-fit: contain; align-self: center; }
.qc-facts-finding { font-size: 12px; color: #a39cc0; padding: 2px 4px 6px; }
.qc-facts-finding-head { pointer-events: none; }
.qc-sources { margin-top: 8px; display: flex; flex-direction: column; gap: 4px; }
.qc-sources-h { font-size: 10.5px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #8b84a8; padding: 0 2px; }
.qc-card-note { font-size: 11px; font-style: italic; color: #8b84a8; }
.qc-card-btns { display: flex; gap: 6px; margin-top: 4px; }
.qc-card-btns > .qc-card-btn { flex: 1 1 auto; width: auto !important; min-width: 0 !important; padding: 3px 8px !important; font-size: 12px !important; }
.qc-facts-ach { display: flex; flex-direction: column; font-size: 13px; padding: 4px 8px; box-sizing: border-box; min-width: 0; }
.qc-facts > .qc-facts-more { width: auto !important; min-width: 0 !important; align-self: flex-start; padding: 2px 8px !important; font-size: 12px !important; color: #c4b0ff !important; background: transparent !important; }
.qc-facts > .gpfocus, .qc-facts > :focus { outline: 2px solid #fff; }
.qc-help-row > .qc-help-btn { flex: 1 1 auto; width: auto !important; min-width: 0 !important; padding: 4px 10px !important; font-size: 13px !important; font-weight: 700; border: 1px solid ${ACCENT} !important; background: rgba(var(--qc-deck-rgb,239,208,151),.12) !important; color: #d9c8ff !important; border-radius: 6px !important; }
.qc-help-row > .qc-sub-btn { flex: 0 0 auto; width: auto !important; min-width: 0 !important; padding: 4px 12px !important; font-size: 13px !important; font-weight: 700; white-space: nowrap; background: ${ACCENT} !important; color: #0b0a10 !important; border-radius: 6px !important; }
.qc-help-row > .gpfocus, .qc-help-row > :focus { outline: 2px solid #fff; box-shadow: 0 0 10px rgba(var(--qc-deck-rgb,239,208,151),.7); }

.qc-presets { display: flex; gap: 6px; width: 100%; }
.qc-presets > * { flex: 1 1 0; min-width: 0 !important; padding: 8px 4px !important; font-size: 12px !important; line-height: 1.2 !important; }

.qc-asked { font-size: 12px; color: #b5bdc0; margin: 2px 0 8px; line-height: 1.4; }
.qc-asked b { color: #d8d1f2; font-weight: 600; }

.qc-answer { border-left: 3px solid ${ACCENT}; padding-left: 4px; margin: 2px 0 6px; }
.qc-block { padding: 3px 8px; border-radius: 6px; font-size: 13.5px; line-height: 1.5; color: #ecebf2; transition: background 0.12s; }
.qc-block.qc-focused, .qc-block.gpfocus { background: rgba(var(--qc-deck-rgb,239,208,151),0.2); box-shadow: inset 0 0 0 1px rgba(var(--qc-deck-rgb,239,208,151),0.55); }
.qc-block b { color: #fff; font-weight: 700; }
.qc-h { font-size: 14.5px; font-weight: 700; color: ${GOLD}; margin-top: 6px; }
.qc-li { display: flex; gap: 7px; }
.qc-li-mark { flex: 0 0 auto; color: ${ACCENT}; font-weight: 700; min-width: 10px; }
.qc-li-cont { padding-left: 17px; }

.qc-note { font-size: 12px; line-height: 1.4; }
.qc-warn { color: #facc15; }
.qc-offer { color: #6ee7b7; font-weight: 600; text-align: center; }
.qc-err { color: #f87171; }
.qc-muted { opacity: 0.75; }
.qc-thinking { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #d8d1f2; padding: 6px 8px; border-radius: 6px; }
.qc-thinking.qc-focused, .qc-thinking.gpfocus { background: rgba(var(--qc-deck-rgb,239,208,151),0.14); }
.qc-dots { display: inline-flex; gap: 4px; flex: 0 0 auto; }
.qc-dots > span { width: 7px; height: 7px; border-radius: 2px; background: ${ACCENT}; animation: qc-pulse 1.2s ease-in-out infinite; }
.qc-dots > span:nth-child(2) { animation-delay: 0.2s; }
.qc-dots > span:nth-child(3) { animation-delay: 0.4s; }
@keyframes qc-pulse { 0%, 80%, 100% { opacity: 0.25; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }
.qc-error-row { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.qc-error-row > button { min-width: 0 !important; padding: 6px 10px !important; font-size: 12px !important; }

/* Square numbered badges for marked points (same look in the panel checklist and on the screenshot) */
.qc-badge { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; min-width: 20px; height: 20px;
  padding: 0 3px; box-sizing: border-box; border-radius: 2px; background: ${ACCENT}; color: #120e22;
  font-family: QCInter, monospace; font-size: 12px; font-weight: 700; line-height: 1; }
.qc-badge-done { background: #6f6a84; color: #1a1726; }

/* Checklist of marked points under an answer */
.qc-pts { display: flex; flex-direction: column; gap: 4px; width: 100%; margin-top: 4px; }
.qc-missable { font-size: 12px; line-height: 1.4; color: #fbbf24; padding: 0 8px 2px; }
.qc-pts > .qc-pt { display: flex !important; align-items: flex-start !important; gap: 8px; text-align: left !important;
  padding: 6px 8px !important; min-width: 0 !important; background: rgba(255, 255, 255, 0.04) !important; }
.qc-pts > .qc-pt.gpfocus { background: rgba(var(--qc-deck-rgb,239,208,151),0.24) !important; }
.qc-pt-text { display: flex; flex-direction: column; min-width: 0; }
/* A marked thing's close-up from the screenshot (markers v2) */
.qc-closeup { display: block; flex-shrink: 0; border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.16); background-color: #000; background-repeat: no-repeat; }
.qc-pt-label { font-size: 13px; font-weight: 600; line-height: 1.3; color: #f4f1ff; }
.qc-pt-sub { font-size: 12px; line-height: 1.35; color: #b5bdc0; margin-top: 1px; }
.qc-pt-done .qc-pt-label { color: #c4bdd6; text-decoration: line-through; }
.qc-pt-done .qc-pt-sub { color: #b5bdc0; }
/* "Missable in <area>" under an answer, and guide-backed markers (amber, like the guide's missables) */
.qc-miss { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 4px; background: rgba(251, 191, 36, 0.08);
  border: 1px solid rgba(251, 191, 36, 0.35); }
.qc-miss-title { font-size: 12.5px; font-weight: 700; color: #fde68a; margin-bottom: 4px; }
.qc-miss-list { display: flex; flex-direction: column; gap: 3px; }
.qc-miss-list > .qc-miss-item { display: flex !important; flex-direction: column !important; align-items: flex-start !important;
  text-align: left !important; padding: 5px 8px !important; min-width: 0 !important; background: rgba(255, 255, 255, 0.03) !important; }
.qc-miss-list > .qc-miss-item.gpfocus { background: rgba(251, 191, 36, 0.18) !important; }
.qc-miss-list > .qc-miss-more { padding: 4px 8px !important; min-width: 0 !important; font-size: 12px !important; color: #fde68a !important; }
.qc-badge-guide { background: #f59e0b; color: #1a1726; }
.qc-mk-guide .qc-mk-frame { border-color: #f59e0b; box-shadow: 0 0 0 2px rgba(10, 8, 18, 0.9), 0 0 10px rgba(245, 158, 11, 0.6); }
.qc-update-fail { font-size: 12px; color: #fca5a5; margin-top: 4px; }
.qc-update-row > .qc-update-now { background: rgba(var(--qc-deck-rgb,239,208,151),0.35) !important; }
/* "Version X is out": how to update a manual install */
.qc-update { width: 100%; padding: 8px 10px; box-sizing: border-box; border-radius: 4px; background: rgba(251, 191, 36, 0.1);
  border: 1px solid rgba(251, 191, 36, 0.45); }
.qc-update-title { font-size: 13px; font-weight: 700; color: #fde68a; }
.qc-update-steps { margin: 6px 0 0; padding-left: 18px; font-size: 12px; line-height: 1.4; color: #e5edef; }
.qc-update-steps li { margin-bottom: 3px; }
.qc-update-url { font-family: monospace; font-size: 11px; color: #c4b5fd; word-break: break-all; margin-top: 2px; }
.qc-update-row { display: flex; gap: 6px; margin-top: 6px; }
.qc-update-row > * { flex: 1 1 0; min-width: 0 !important; padding: 4px 8px !important; font-size: 12px !important; }
/* Today's best answers left (one ask button, Nov 21 2026): a small meter, amber once only quick answers are left */
.qc-meter { display: flex; align-items: center; gap: 6px; width: 100%; box-sizing: border-box; padding: 5px 8px; border-radius: 6px;
  background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.1); font-size: 13px; font-weight: 600; color: #e7e5ee; }
.qc-meter-bars { display: inline-flex; gap: 2px; }
.qc-meter-bars > i { width: 4px; height: 13px; border-radius: 2px; background: rgba(255, 255, 255, 0.15); }
.qc-meter-bars > i.on { background: ${ACCENT}; }
.qc-meter-quick { color: #f2d9a6; border-color: rgba(251, 191, 36, 0.35); }
.qc-meter-note { color: #c4a8ff; font-size: 12px; }
.qc-answer-kind { font-size: 11px; margin-bottom: 4px; }
/* The quest log: section label, warnings in amber, a fight's top targets in red, Next turn */
.qc-log-sec { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #b5bdc0; padding: 2px 8px 0; }
.qc-log-battle { color: #f87171; }
.qc-badge-warn { background: #fbbf24; color: #1a1726; }
.qc-pts > .qc-step-warn .qc-pt-label { color: #fbbf24; }
.qc-badge-rank { background: #ef4444; color: #fff; }
.qc-pts > .qc-next-turn { display: flex !important; flex-direction: column !important; align-items: flex-start !important;
  text-align: left !important; padding: 6px 8px !important; margin-top: 2px; }

/* Bottom row: conversation / new / settings */
.qc-actions { display: flex; gap: 6px; width: 100%; }
.qc-actions > * { flex: 1 1 0; min-width: 0 !important; padding: 7px 4px !important; font-size: 12px !important;
  display: flex !important; align-items: center; justify-content: center; gap: 5px; white-space: nowrap; overflow: hidden; }
.qc-actions svg { flex: 0 0 auto; }

/* Full-screen pages */
.qc-page {
  margin-top: 40px; height: calc(100% - 40px); overflow-y: auto; box-sizing: border-box;
  padding: 16px 40px 48px;
  background: linear-gradient(180deg, rgba(var(--qc-deck-rgb,239,208,151),0.14), rgba(var(--qc-deck-rgb,239,208,151),0) 260px);
}
.qc-page-inner { max-width: 920px; margin: 0 auto; }
.qcgp-list { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.qcgp-row { display: flex !important; flex-direction: column; align-items: flex-start !important; text-align: left !important; padding: 8px 10px !important; min-width: 0 !important; }
.qcgp-row-title { font-size: 14px; font-weight: 700; color: #f4f1ff; line-height: 1.3; }
.qcgp-row-sub { font-size: 12px; color: #b5bdc0; line-height: 1.3; margin-top: 2px; }
.qcgp-back { padding: 6px 10px !important; min-width: 0 !important; text-align: left !important; font-size: 13px !important; }
.qcgp-title { font-size: 16px; font-weight: 700; color: #f4f1ff; line-height: 1.3; }
.qcgp-area { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.qcgp-section { font-size: 14px; font-weight: 700; color: #f4f1ff; margin-top: 10px; }
.qcgp-text { font-size: 13px; line-height: 1.45; color: #e4e0f5; padding: 4px 6px; border-radius: 4px; }
.qcgp-check { display: flex !important; align-items: flex-start !important; gap: 8px; text-align: left !important; padding: 6px 8px !important; min-width: 0 !important; }
.qcgp-check-text { font-size: 13px; line-height: 1.4; }
.qcg-done .qcgp-check-text { opacity: 0.55; text-decoration: line-through; }
.qcgp-nav { padding: 6px 10px !important; min-width: 0 !important; font-size: 13px !important; margin-top: 4px; }
.qcgp-top { display: flex; align-items: stretch; gap: 6px; width: 100%; }
.qcgp-top-end { justify-content: flex-end; }
/* Back with the game's name takes the row; a long name is cut to one line with "…". */
.qcgp-top > .qcgp-back:not(.qcgp-fs) { flex: 1 1 0; width: auto !important; overflow: hidden; }
.qcgp-back-label { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qcgp-art { position: relative; aspect-ratio: 460 / 215; overflow: hidden; border-radius: 6px; background: #0c0d14; flex-shrink: 0; }
.qcgp-art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.qcgp-art-ph { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: 700; color: rgba(255,255,255,0.8); background: linear-gradient(135deg, rgba(var(--qc-deck-rgb,239,208,151),0.35), #1a1530 55%, #0c0d14); font-size: 13px; letter-spacing: 0.04em; }
.qcgp-art-thumb { width: 72px; }
.qcgp-art-banner { width: 100%; border: 1px solid rgba(255,255,255,0.1); }
.qcgp-art-banner .qcgp-art-ph { font-size: 22px; }
.qcgp-row-art { flex-direction: row !important; align-items: center !important; gap: 10px; }
.qcgp-row-text { display: flex; flex-direction: column; min-width: 0; }
.qcgp-fs { flex: 0 0 auto; width: auto !important; min-width: 40px !important; padding: 6px 10px !important; text-align: center !important; font-size: 13px !important; white-space: nowrap; }
.qcgp-sort { display: flex; gap: 6px; width: 100%; }
.qcgp-sort > * { flex: 1 1 0; min-width: 0 !important; padding: 4px 8px !important; font-size: 12px !important; }
.qcgp-sort .qcgp-on { background: rgba(var(--qc-deck-rgb,239,208,151),0.35) !important; color: #fff !important; }
.qcgp-checked { color: #6ee7b7; }
/* A search result's entry: highlighted where the guide opened. */
.qcgp-hit { box-shadow: 0 0 0 2px ${ACCENT} !important; background: rgba(var(--qc-deck-rgb,239,208,151),0.18) !important; }
.qcgp-jump { border-left: 3px solid ${ACCENT} !important; }
/* The website's guide data: pictures (with caption and credit), kind icons, walkthrough steps, coming-soon names. */
.qcgp-pic { display: flex; flex-direction: column; gap: 3px; }
.qcgp-pic img { width: 100%; max-width: 300px; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 6px; background: #0c0d14; }
.qcg-full .qcgp-pic img { max-width: 600px; }
.qcgp-pic-cap { font-size: 12px; color: #b5bdc0; }
.qcgp-pic-credit { font-size: 11px; color: #8f88ad; }
.qcgp-thumb { width: 40px; height: 40px; object-fit: cover; border-radius: 4px; flex-shrink: 0; margin-left: auto; }
.qcgp-kind { width: 16px; height: 16px; flex-shrink: 0; margin-top: 2px; }
.qcgp-kind-inline { display: inline-block; vertical-align: -3px; margin: 0 6px 0 0; }
.qcgp-step-num { color: ${ACCENT}; font-weight: 800; margin-right: 6px; }
.qcgp-step-warn { color: #fbbf24; }
.qcgp-soon { opacity: 0.55; font-size: 12px; color: #b5bdc0; line-height: 1.4; padding: 2px 6px; }
.qcgp-group { font-size: 13px; font-weight: 700; color: #e4e0f5; margin-top: 4px; }
.qcgp-row-line { display: flex; align-items: baseline; gap: 8px; width: 100%; }
.qcgp-progress { margin-left: auto; font-size: 12px; font-weight: 700; color: ${ACCENT}; flex-shrink: 0; }
.qcgp-miss { display: flex; flex-direction: column; gap: 6px; padding: 6px 8px; border-radius: 6px; background: rgba(251, 191, 36, 0.08); border: 1px solid rgba(251, 191, 36, 0.25); }
.qcgp-sechead { display: flex !important; justify-content: space-between; align-items: center; text-align: left !important; padding: 6px 10px !important; min-width: 0 !important; font-size: 14px !important; font-weight: 700 !important; margin-top: 6px; }
/* Full-screen reader: the same guide with more room */
.qcg-full .qcgp-row-title { font-size: 18px; }
.qcg-full .qcgp-row-sub { font-size: 14px; }
.qcg-full .qcgp-title { font-size: 24px; }
.qcg-full .qcgp-section { font-size: 18px; }
.qcg-full .qcgp-text, .qcg-full .qcgp-check-text { font-size: 17px; }
.qcg-full .qcgp-sechead { font-size: 18px !important; padding: 10px 14px !important; }
.qcg-full .qcgp-row { padding: 10px 14px !important; }
.qcg-full .qcgp-check { padding: 8px 12px !important; }
.qcg-pad { margin: 12px 8px; }
.qcg-pad-x { margin: 0 8px 8px; }
.qcg-list { display: flex; flex-direction: column; gap: 8px; }
.qcg-row { display: flex !important; flex-direction: column; align-items: flex-start !important; text-align: left !important; padding: 10px 14px !important; }
.qcg-row-title { font-size: 18px; font-weight: 700; color: #f4f1ff; }
.qcg-row-sub { font-size: 14px; color: #b5bdc0; margin-top: 2px; }
.qcg-area-title { font-size: 24px; font-weight: 700; color: #f4f1ff; margin: 4px 8px 2px; }
.qcg-text { font-size: 17px; line-height: 1.5; color: #e4e0f5; padding: 6px 10px; border-radius: 6px; }
.qcg-section { margin-top: 18px; }
.qcg-section-title { font-size: 19px; font-weight: 700; color: #f4f1ff; margin: 0 8px 8px; }
.qcg-count { font-size: 15px; font-weight: 400; color: #b5bdc0; }
.qcg-check { display: flex !important; align-items: flex-start !important; gap: 10px; text-align: left !important; padding: 8px 12px !important; margin-bottom: 6px; }
.qcg-box { font-size: 20px; line-height: 1.2; }
.qcg-check-text { font-size: 17px; line-height: 1.45; }
.qcg-done .qcg-check-text { opacity: 0.55; text-decoration: line-through; }
.qcg-strong { font-weight: 700; color: #f4f1ff; }
.qcg-detail { color: #cfc8ea; }
/* Lists in a summary box (services and people, quests, ...): a small heading, then one entry per row. */
.qcg-list-head { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #a98ef5; padding: 8px 6px 2px; }
.qcg-full .qcg-list-head { font-size: 14px; }
.qcg-li { padding-left: 12px; text-indent: -12px; }
.qcg-li::before { content: "• "; color: #a98ef5; }
.qcg-tag { margin-left: 8px; font-size: 12px; font-weight: 800; color: #fbbf24; }
.qcg-nav { display: flex; justify-content: space-between; gap: 12px; margin-top: 24px; }
.qc-page-head { display: flex; align-items: center; gap: 16px; margin-bottom: 18px; }
.qc-page-title { font-size: 26px; font-weight: 700; color: #f4f1ff; line-height: 1.15; }
.qc-page-sub { font-size: 14px; color: #b5bdc0; margin-top: 2px; }
.qc-page-actions { margin-left: auto; display: flex; gap: 10px; }
.qc-page-actions > * { min-width: 120px !important; }
.qc-page .qc-block { font-size: 18px; line-height: 1.55; padding: 5px 12px; }
.qc-page .qc-h { font-size: 21px; margin-top: 10px; }
.qc-page .qc-li-cont { padding-left: 20px; }
.qc-page .qc-note { font-size: 14px; }
.qc-section-label { font-size: 13px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b5bdc0; margin: 24px 0 10px; }

.qc-q {
  margin: 20px 0 10px auto; max-width: 75%; width: fit-content;
  background: ${ACCENT}; color: #fff; border-radius: 16px 16px 4px 16px;
  padding: 10px 16px; font-size: 17px; line-height: 1.45;
}
.qc-q.qc-focused, .qc-q.gpfocus { box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.7); }
.qc-a { background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.3); border-radius: 16px 16px 16px 4px; padding: 8px 4px; }
/* Visual answers (Nov 14 2026): the video or picture under an answer (DeckVisual.tsx). */
.qc-vis { display: block; margin: 8px 8px 10px; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.35); background: rgba(12, 10, 20, 0.55); overflow: hidden; }
.qc-vis-thumb { position: relative; display: block; width: 100%; aspect-ratio: 16 / 9; background: #000; }
.qc-vis-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.qc-vis-len { position: absolute; right: 6px; bottom: 6px; padding: 1px 5px; background: rgba(0, 0, 0, 0.8); color: #fff; font: 600 12px/1.4 monospace; }
.qc-vis-start { position: absolute; left: 6px; bottom: 6px; padding: 1px 5px; background: rgba(0, 0, 0, 0.8); color: #fff; font-size: 12px; }
.qc-vis-title { padding: 6px 8px 0; font-size: 13px; line-height: 1.3; color: #f2efff; font-weight: 600; }
.qc-vis-meta { padding: 2px 8px 6px; font-size: 11.5px; color: #a8a3bd; }
/* Drawn answers (Nov 18 2026): an illustration is labelled on the picture itself (DeckDrawn.tsx). */
.qc-drawn { position: relative; }
/* "Where was I?" (session companion step 1): the recap at the top of the Ask tab (QuickAccessPanel.tsx). */
.qc-recap { display: block; margin: 4px 0 6px; padding: 8px 10px; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.45); background: rgba(var(--qc-deck-rgb,239,208,151),0.1); border-radius: 4px; }
.qc-recap-head { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #c4b5fd; }
.qc-recap-place { font-size: 11.5px; color: #a8a3bd; margin-top: 2px; }
.qc-recap-title { font-size: 15px; font-weight: 700; color: #fff; margin: 3px 0 4px; }
.qc-recap-step { display: flex; gap: 6px; align-items: baseline; font-size: 13px; color: #e4e1ee; margin: 2px 0; }
.qc-recap-step span { flex: none; width: 16px; height: 16px; border-radius: 50%; background: ${ACCENT}; color: #16101f; font-size: 10.5px; font-weight: 800; display: inline-grid; place-items: center; }
.qc-recap-text { font-size: 13.5px; line-height: 1.45; color: #f1eefb; font-style: italic; margin: 3px 0 2px; }
.qc-recap-asked { font-size: 12px; color: #a8a3bd; margin-top: 4px; }
.qc-recap.qc-del { border-color: rgba(248, 113, 113, 0.5); background: rgba(248, 113, 113, 0.08); }
.qc-recap.qc-del .qc-recap-head { color: #fca5a5; }
.qc-del-row { display: flex; gap: 6px; margin-top: 8px; }
.qc-del-row > * { flex: 1; min-width: 0; }
.qc-drawn-tag { position: absolute; left: 6px; top: 6px; padding: 1px 6px; background: rgba(0, 0, 0, 0.78); color: #fff; font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; border-radius: 3px; }
.qc-vis-pic { display: block; margin: 0 auto; max-width: 100%; max-height: 200px; object-fit: contain; }
.qc-vis-row { display: flex; align-items: center; gap: 8px; padding: 4px 6px; margin: 0 4px; border-radius: 3px; }
.qc-vis-row img { width: 72px; aspect-ratio: 16 / 9; object-fit: cover; flex: none; }
.qc-vis-row-t { font-size: 12px; line-height: 1.25; color: #e5edef; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.qc-vis-row-m { font-size: 11px; color: #8e89a3; }
.qc-vis-row.qc-focused { background: rgba(var(--qc-deck-rgb,239,208,151),0.25); outline: 2px solid ${ACCENT}; }
.qc-vis-others { padding: 6px 4px 6px; border-top: 1px solid rgba(255, 255, 255, 0.08); }
.qc-vis-others-h { padding: 0 6px 4px; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; color: #8e89a3; }
.qc-vis-book { flex: none; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: rgba(var(--qc-deck-rgb,239,208,151),0.18); border-radius: 6px; font-size: 16px; }
.qc-vis-note { padding: 4px 8px 8px; font-size: 11px; color: #8e89a3; text-align: center; }
/* Marked screenshot in answers: numbered spots the AI pointed at */
.qc-shot-wrap { display: block; margin: 4px 8px 10px; }
.qc-shot { position: relative; display: block; max-width: 100%; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.45); overflow: hidden; }
.qc-shot img { display: block; width: 100%; height: auto; }
.qc-mk { position: absolute; width: 0; height: 0; }
.qc-mk-frame { position: absolute; left: -18px; top: -18px; width: 36px; height: 36px; box-sizing: border-box; border-radius: 2px;
  border: 3px solid ${ACCENT}; box-shadow: 0 0 0 2px rgba(10, 8, 18, 0.9); }
.qc-mk .qc-mk-num { position: absolute; left: -10px; top: -44px; box-shadow: 0 0 0 2px rgba(10, 8, 18, 0.9); }
.qc-mk-rank .qc-mk-frame { left: -22px; top: -22px; width: 44px; height: 44px; border: 4px solid #ef4444;
  box-shadow: 0 0 0 2px rgba(10, 8, 18, 0.9), 0 0 12px rgba(239, 68, 68, 0.75); }
.qc-mk-rank .qc-mk-num { top: -50px; }
.qc-mk-list { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 14px; color: #e5edef; }
.qc-mk-list li { display: flex; align-items: center; gap: 6px; }
/* Being checked: dashed, dimmed frames and a blinking number until the check says which are really there. */
.qc-shot-checking .qc-mk-frame { border-style: dashed; opacity: 0.7; }
.qc-shot-checking .qc-mk-num { animation: qc-blink 1s steps(2) infinite; }
@keyframes qc-blink { 50% { opacity: 0.35; } }
.qc-mk-note { margin: 6px 0 0; font-size: 12px; color: #a9a3bf; }

/* Tabs: a quiet segmented control; the active tab is marked by an underline, not a filled button. */
.qc-tabs { display: flex; gap: 2px; width: 100%; padding: 2px; box-sizing: border-box; border-radius: 8px; background: rgba(255, 255, 255, 0.04); }
.qc-tabs > .qc-tab {
  flex: 1 1 0; min-width: 0 !important; padding: 5px 4px !important; font-size: 12px !important; font-weight: 600;
  background: transparent !important; color: #9d96b8 !important; border-radius: 6px !important;
  box-shadow: inset 0 -2px 0 transparent;
}
.qc-tabs > .qc-tab-active { color: #f4f1ff !important; background: rgba(var(--qc-deck-rgb,239,208,151),0.14) !important; box-shadow: inset 0 -2px 0 ${ACCENT}; }
.qc-tabs > .qc-tab.gpfocus { background: rgba(255, 255, 255, 0.16) !important; color: #fff !important; }

/* Reader browser */
.qc-toolbar { display: flex; gap: 6px; width: 100%; }
.qc-toolbar > * { flex: 1 1 0; min-width: 0 !important; padding: 6px 4px !important; font-size: 12px !important; }
.qc-section-mini { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #b5bdc0; margin-top: 4px; }
.qc-result { padding: 8px 9px; border-radius: 8px; margin-bottom: 6px; background: rgba(255, 255, 255, 0.04); }
.qc-result.qc-focused, .qc-result.gpfocus, .qc-link.qc-focused, .qc-link.gpfocus {
  background: rgba(var(--qc-deck-rgb,239,208,151),0.22); box-shadow: inset 0 0 0 1px rgba(var(--qc-deck-rgb,239,208,151),0.6);
}
.qc-result-title { font-size: 13px; font-weight: 700; color: #f4f1ff; line-height: 1.3; }
.qc-result-domain { font-size: 11px; color: ${GOLD}; margin-top: 2px; }
.qc-result-snippet { font-size: 12px; color: #c9c3e0; line-height: 1.35; margin-top: 3px; max-height: 3.9em; overflow: hidden; }
.qc-page-t { font-size: 15px; font-weight: 700; color: #f4f1ff; line-height: 1.3; }
.qc-overview { font-size: 12.5px; line-height: 1.45; color: #e5edef; padding: 8px 9px; border-radius: 8px; margin-bottom: 8px;
  background: rgba(var(--qc-deck-rgb,239,208,151),0.12); border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.35); }
.qc-overview.qc-focused, .qc-overview.gpfocus { box-shadow: inset 0 0 0 1px rgba(var(--qc-deck-rgb,239,208,151),0.8); }
.qc-overview-label { font-size: 10.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: ${GOLD}; margin-bottom: 3px; }
.qc-result-flag { font-size: 11px; color: #facc15; margin-top: 3px; opacity: 0.85; }
.qc-link { font-size: 12.5px; color: #c4b5fd; padding: 5px 8px; border-radius: 6px; }

/* Lo-fi pixel type, matching the desktop and web app */
.qc-brand-title, .qc-page-title, .qc-page-t, .qc-h { font-family: QCLora, 'Motiva Sans', sans-serif; letter-spacing: 0.01em; }
.qc-chip, .qc-section-mini, .qc-overview-label { font-family: QCInter, 'Motiva Sans', sans-serif; letter-spacing: 0.02em; }
.qc-chip { font-weight: 400; }

/* Segmented "mana" bar for Pro questions */
.qc-mana { display: inline-flex; gap: 2px; margin-left: 6px; vertical-align: middle; }
.qc-mana > span { width: 4px; height: 9px; display: block; }

/* Desk scene strip */
.qc-scene { display: block; width: 100%; height: 64px; object-fit: cover; object-position: 22% 62%; image-rendering: auto; opacity: 0.7; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.35); border-radius: 6px; }

/* The plugin's video player (VideoPage.tsx): a slim bar, the player filling the rest, other videos under it */
.qc-video-page { margin-top: 40px; height: calc(100% - 40px); display: flex; flex-direction: column; box-sizing: border-box; background: #000; }
.qc-video-bar { display: flex; align-items: center; gap: 8px; padding: 6px 16px; background: #120e22; border-bottom: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.35); }
.qc-video-title { flex: 1 1 auto; min-width: 0; font-size: 13px; font-weight: 600; color: #f4f1ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qc-video-btn { flex: 0 0 auto; width: auto !important; min-width: 0 !important; padding: 4px 12px !important; font-size: 12px !important; max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qc-video-frame { flex: 1 1 auto; min-height: 380px; position: relative; }
.qc-video-frame iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.qc-video-others { display: flex; align-items: center; gap: 8px; padding: 6px 16px; background: #120e22; }
.qc-video-others-h { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #b5bdc0; flex: none; }

/* ---- Redesign (owner, Nov 16 2026): one header card, three tabs, the working state, one row under the answer ---- */
.qc-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 11px; width: 100%; min-width: 0; box-sizing: border-box; padding: 8px 10px; border-radius: 8px;
  background: linear-gradient(135deg, rgba(var(--qc-deck-rgb,239,208,151),.16), rgba(var(--qc-deck-rgb,239,208,151),.04)); border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.32); }
.qc-head-text { flex: 1 1 0; min-width: 0; }
/* The game's box art (owner, Dec 4 2026: "show the box art like the desktop app does"), and the same art blurred faintly
   behind the card. */
.qc-head { position: relative; overflow: hidden; }
.qc-head > *:not(.qc-head-bg) { position: relative; z-index: 1; }
.qc-head-bg { position: absolute; inset: -16px; z-index: 0; background-size: cover; background-position: center; filter: blur(14px) saturate(1.15); opacity: 0.3; pointer-events: none; }
.qc-head-art { flex: 0 0 auto; width: 36px; height: 54px; object-fit: cover; border-radius: 5px; border: 1px solid rgba(255,255,255,.14); box-shadow: 0 2px 8px rgba(0,0,0,.45); background: rgba(0,0,0,.3); }
.qc-head-game { font-size: 14px; font-weight: 700; color: #f4f1ff; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.qc-head-sub { font-size: 11.5px; color: #b5bdc0; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.qc-head-actions > .qc-chip { flex: 0 1 auto; max-width: 52%; white-space: normal !important; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
/* The chip as a button (Nov 24 2026, Deck audit): the one count, and the way into Premium. */
.qc-head-actions > .qc-chip-btn { width: auto !important; min-width: 0 !important; height: auto !important; padding: 6px 10px !important; border-radius: 999px !important; background: rgba(0,0,0,.3) !important; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.5) !important; color: #efeaff !important; font-size: 11px !important; line-height: 1.2 !important; display: inline-flex !important; align-items: center; gap: 5px; }
.qc-head-actions > .qc-chip-btn.qc-chip-gold { border-color: rgba(232,184,74,.6) !important; color: #f3d27a !important; }
.qc-head-actions > .qc-chip-btn.qc-chip-out { border-color: rgba(251,191,36,.6) !important; color: #fcd34d !important; }
.qc-chip-caret { font-size: 9px; opacity: .8; }
/* Sign up / Sign in (guests) and Subscribe (signed in, not Premium) under the game's name (owner, Dec 4 2026: front and center). */
.qc-cta { width: 100% !important; min-height: 32px !important; padding: 5px 10px !important; border-radius: 10px !important; background: rgba(var(--qc-deck-rgb,239,208,151),.08) !important; border: 1.5px solid ${ACCENT} !important; color: #d9c8ff !important; font-weight: 800 !important; font-size: 13px !important; box-shadow: none; }
.qc-cta.gpfocus, .qc-cta:hover { background: ${ACCENT} !important; color: #120d1f !important; }
.qc-cta.gpfocus, .qc-cta:focus-visible { outline: 2px solid #fff !important; outline-offset: 2px; }
.qc-chip-card { width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 8px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); display: flex; flex-direction: column; gap: 4px; }
.qc-answer-kind-end { margin: 6px 0 0; }
/* More... at the end of the quick questions; the rest open in rows of two under it. */
.qc-presets > .qc-more-btn { flex: 0 0 auto !important; width: auto !important; min-width: 0 !important; padding: 8px 10px !important; color: #d9c8ff !important; }
.qc-presets-more { flex-wrap: wrap; }
.qc-presets-more > * { flex: 1 1 calc(50% - 6px) !important; }
.qc-tabs > .qc-tab { flex: 1 1 0; min-width: 0 !important; }
.qc-working-wrap { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.qc-working { display: flex; flex-direction: column; gap: 7px; padding: 10px; border-radius: 8px; background: rgba(var(--qc-deck-rgb,239,208,151),.12); }
.qc-working.qc-focused { box-shadow: 0 0 0 2px rgba(255,255,255,.8); }
.qc-step { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #b5bdc0; }
.qc-step > i { flex: none; width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(255,255,255,.25); box-sizing: border-box; }
.qc-step-done { color: #e5edef; }
.qc-step-done > i { background: #6ee7b7; border-color: #6ee7b7; }
.qc-step-now { color: #f4f1ff; font-weight: 600; }
.qc-step-now > i { border-color: ${ACCENT}; border-top-color: transparent; animation: qc-spin 1s linear infinite; }
@keyframes qc-spin { to { transform: rotate(360deg); } }
.qc-step-time { margin-left: auto; font-size: 11px; font-weight: 500; color: #a39cc0; font-variant-numeric: tabular-nums; white-space: nowrap; }
.qc-bar { height: 3px; border-radius: 2px; background: rgba(255,255,255,.12); overflow: hidden; }
.qc-bar > b { display: block; height: 100%; background: ${ACCENT}; transition: width 1s linear; }
.qc-mini { display: flex; gap: 6px; flex-wrap: wrap; align-items: flex-start; width: 100%; }
.qc-mini-btn { flex: 1 1 auto; width: auto !important; min-width: 0 !important; padding: 4px 10px !important; font-size: 12px !important; white-space: nowrap; }
/* Under an answer: outlined, not grey boxes (owner, Dec 4 2026). */
.qc-mini > .qc-mini-btn, .qc-vote-btn { background: rgba(255,255,255,.035) !important; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.20) !important; border-radius: 8px !important; box-shadow: none !important; }
.qc-mini > .qc-mini-btn { color: #e5edef !important; }
.qc-mini > .qc-mini-btn.gpfocus, .qc-mini > .qc-mini-btn:focus-visible, .qc-mini > .qc-mini-btn:hover, .qc-vote-btn.gpfocus, .qc-vote-btn:focus-visible, .qc-vote-btn:hover { background: rgba(var(--qc-deck-rgb,239,208,151),.16) !important; border-color: ${ACCENT} !important; }
.qc-mini > .qc-read-btn { color: #d9c8ff !important; }
.qc-empty { font-size: 13px; color: #b5bdc0; line-height: 1.45; padding: 4px 2px; }
/* Quick and Full (owner, Dec 7 2026): the line under the tabs saying what the mode gives, and the empty state's title. */
.qc-mode-line { font-size: 11.5px; color: #9d96b8; line-height: 1.35; padding: 0 2px; margin-top: -2px; }
.qc-mode-empty { text-align: center; padding: 6px 4px; }
.qc-mode-empty-title { font-size: 14px; font-weight: 800; color: #f4f1ff; margin-bottom: 3px; }
.qc-talking { outline: 2px solid ${ACCENT}; }
.qc-speak { width: 100% !important; display: flex !important; align-items: center; justify-content: center; gap: 10px; min-height: 42px !important; padding: 6px 12px !important; border-radius: 12px !important; background: ${ACCENT} !important; color: #120d1f !important; font-weight: 800 !important; font-size: 15px !important; box-shadow: 0 0 12px rgba(var(--qc-deck-rgb,239,208,151),.35); }
.qc-speak-dot { display: inline-flex; align-items: center; justify-content: center; }
.qc-speak-text { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.qc-speak-big { font-size: 15px; font-weight: 800; }
.qc-speak-sub { font-size: 11px; font-weight: 600; opacity: .75; }
/* Nothing asked yet: a big card with a round mic, like Talk's (owner, Dec 4 2026). */
.qc-speak.qc-speak-hero { flex-direction: column; gap: 8px; padding: 16px 12px !important; border-radius: 14px !important; background: linear-gradient(165deg, rgba(var(--qc-deck-rgb,239,208,151),.30), rgba(var(--qc-deck-rgb,239,208,151),.10)) !important; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.55) !important; color: #f4f1ff !important; box-shadow: none; }
.qc-speak-hero .qc-speak-dot { width: 48px; height: 48px; border-radius: 50%; background: ${ACCENT}; color: #120d1f; font-size: 20px; box-shadow: 0 0 16px rgba(var(--qc-deck-rgb,239,208,151),.55); }
.qc-speak-hero .qc-speak-big { font-size: 17px; }
.qc-speak.qc-speak-hero.qc-talking { background: linear-gradient(165deg, rgba(110,231,183,.26), rgba(110,231,183,.08)) !important; border-color: rgba(110,231,183,.65) !important; color: #f4f1ff !important; outline: none; box-shadow: 0 0 0 3px rgba(110,231,183,.15); }
.qc-speak-hero.qc-talking .qc-speak-big { font-size: 15px; }
.qc-speak-hero.qc-talking .qc-speak-dot { background: #6ee7b7; box-shadow: 0 0 16px rgba(110,231,183,.6); }
/* Quick questions: calm suggestion rows (owner, Dec 4 2026: "The grey buttons especially seem amateurish"). */
.qc-suggest { display: flex; flex-direction: column; gap: 6px; width: 100%; }
.qc-sug { width: 100% !important; min-width: 0 !important; display: flex !important; align-items: center; justify-content: flex-start !important; gap: 10px; text-align: left !important; padding: 9px 12px !important; min-height: 0 !important; border-radius: 10px !important; background: rgba(255,255,255,.035) !important; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.20) !important; color: #e5edef !important; font-size: 13px !important; font-weight: 600 !important; line-height: 1.25 !important; box-shadow: none !important; }
.qc-sug.gpfocus, .qc-sug:focus-visible, .qc-sug:hover { background: rgba(var(--qc-deck-rgb,239,208,151),.16) !important; border-color: ${ACCENT} !important; color: #fff !important; }
.qc-sug-icon { flex: 0 0 auto; color: ${ACCENT}; font-size: 13px; }
.qc-sug-text { flex: 1 1 auto; min-width: 0; }
.qc-sug-go { flex: 0 0 auto; font-size: 10px; opacity: .45; }
.qc-sug-quiet { background: transparent !important; border-color: transparent !important; color: #b5bdc0 !important; justify-content: center !important; padding: 5px 12px !important; font-size: 12px !important; }
.qc-sug-quiet .qc-sug-text { flex: 0 0 auto; }
.qc-sug[disabled], .qc-sug.Disabled { opacity: .5; }
.qc-sug-on { border-color: rgba(var(--qc-deck-rgb,239,208,151),.6) !important; background: rgba(var(--qc-deck-rgb,239,208,151),.10) !important; }
.qc-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qc-sug-address { border-color: rgba(var(--qc-deck-rgb,239,208,151),.45) !important; background: rgba(var(--qc-deck-rgb,239,208,151),.08) !important; }
/* A row with a small × beside it (open pages, My guides). */
.qc-row2 { display: flex; gap: 6px; width: 100%; align-items: stretch; }
.qc-row2 > .qc-sug { flex: 1 1 auto; width: auto !important; min-width: 0 !important; }
.qc-x { flex: 0 0 auto; width: 38px !important; min-width: 38px !important; padding: 0 !important; display: flex !important; align-items: center; justify-content: center; border-radius: 10px !important; background: transparent !important; border: 1px solid rgba(255,255,255,.10) !important; color: #b5bdc0 !important; font-size: 12px !important; }
.qc-x.gpfocus, .qc-x:focus-visible, .qc-x:hover { border-color: #f87171 !important; color: #fecaca !important; background: rgba(248,113,113,.10) !important; }
/* Site tiles: the same calm look as the suggestion rows. */
.qc-site-grid > .qc-tile { background: rgba(255,255,255,.035) !important; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.20) !important; border-radius: 10px !important; color: #e5edef !important; font-weight: 600 !important; box-shadow: none !important; padding: 9px 6px !important; }
.qc-site-grid > .qc-tile.gpfocus, .qc-site-grid > .qc-tile:focus-visible, .qc-site-grid > .qc-tile:hover { background: rgba(var(--qc-deck-rgb,239,208,151),.16) !important; border-color: ${ACCENT} !important; color: #fff !important; }
.qc-guide-count { flex: 0 0 auto; display: inline-block; padding: 0 7px; border-radius: 9px; background: rgba(var(--qc-deck-rgb,239,208,151),.25); color: #e5edef; font-size: 11px; }
.qc-guide-bar > .qc-guide-saved { color: ${GOLD} !important; }
/* The bottom bars (New, Conversation, Settings): quiet text buttons, not grey boxes. */
.qc-ghostbar > * { background: transparent !important; color: #b5bdc0 !important; box-shadow: none !important; border: 1px solid transparent !important; }
.qc-ghostbar > .gpfocus, .qc-ghostbar > *:focus-visible, .qc-ghostbar > *:hover { background: rgba(255,255,255,.06) !important; color: #fff !important; border-color: rgba(var(--qc-deck-rgb,239,208,151),.35) !important; }
.qc-speak.gpfocus, .qc-speak:focus-visible { outline: 2px solid #fff !important; outline-offset: 2px; }
.qc-speak.qc-talking { background: #6ee7b7 !important; box-shadow: 0 0 0 3px rgba(110,231,183,.3); outline: none; }
.qc-speak[disabled], .qc-speak.Disabled { opacity: .55; }
.qc-vis-pic-btn { display: block; border-radius: 6px; overflow: hidden; }
.qc-vis-pic-btn.qc-focused { box-shadow: 0 0 0 2px #fff; }

/* The reader and the full-screen picture (ReaderPage.tsx, PicturePage.tsx) */
.qc-reader-page { margin-top: 40px; height: calc(100% - 40px); display: flex; flex-direction: column; box-sizing: border-box; background: #0e0c16; }
.qc-reader-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 24px 24px; }
.qc-reader-text { max-width: 760px; margin: 0 auto; font-size: 15px; line-height: 1.55; color: #ece9f6; }
.qc-reader-site { font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #a39cc0; margin-bottom: 8px; }
.qc-reader-wait { display: flex; align-items: center; gap: 10px; color: #b5bdc0; font-size: 13px; padding: 20px 0; }
.qc-pic-full { flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 12px; }
.qc-pic-full img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 6px; }
.qc-pic-credit { flex: none; font-size: 11px; color: #a39cc0; }

/* Guide browser page: slim toolbar + live page filling the rest */
.qc-guide-page { margin-top: 40px; height: calc(100% - 40px); display: flex; flex-direction: column; box-sizing: border-box; }
.qc-guide-bar { display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: #120e22; border-bottom: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.35); }
.qc-guide-bar > button { min-width: 0 !important; width: auto !important; padding: 6px 14px !important; font-size: 13px !important; flex: 0 0 auto; }
.qc-guide-bar > .qc-guide-game { background: ${ACCENT} !important; color: #171b20 !important; }
.qc-guide-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; color: #b5bdc0; padding: 0 6px; }
.qc-guide-view { flex: 1 1 auto; position: relative; min-height: 0; }
.qc-guide-view > * { width: 100%; height: 100%; }
.qc-guide-place { width: 100%; height: 100%; }
.qc-guide-focus { width: 100%; height: 100%; }
.qc-guide-focus > * { width: 100% !important; height: 100% !important; }
/* A page in the Guides tab (GuideHere): a slim bar, then the page filling the rest of the menu. */
.qc-here { display: flex; flex-direction: column; gap: 8px; padding: 2px 12px 0; }
.qc-here-bar { display: flex; align-items: center; gap: 6px; }
.qc-here-bar > button { min-width: 0 !important; width: auto !important; flex: 0 0 auto; padding: 6px 10px !important; font-size: 13px !important; }
.qc-here-bar > .qc-here-back { background: ${ACCENT} !important; color: #171b20 !important; }
.qc-here-bar > .qc-here-icon { padding: 6px 9px !important; display: inline-flex !important; align-items: center; justify-content: center; }
.qc-here-title { flex: 1 1 auto; min-width: 0; font-size: 12px; color: #b9b2cc; }
.qc-here-bar > .qc-here-zoom { font-size: 12px; font-weight: 700; gap: 2px; }
.qc-here-pct { font-size: 9px; font-weight: 600; opacity: 0.7; align-self: flex-end; }
.qc-here-view { position: relative; border-radius: 8px; overflow: hidden; border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),0.35); background: #0d0a18; }

/* Guides: favorite sites (2 per row) and external-link marker */
.qc-site-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; width: 100%; }
.qc-site-grid > * { min-width: 0 !important; padding: 7px 4px !important; font-size: 12px !important; }
.qc-link-ext { opacity: 0.6; font-size: 11px; }
/* Talk (Dec 1 2026): the big talk button, the conversation, the reply being written. Talk's own green. */
.qc-talk-wrap { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.qc-talk-mic { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 12px 8px; border-radius: 12px; border: 1px solid rgba(110,231,183,.45); background: rgba(110,231,183,.08); text-align: center; color: #f4f1ff; }
.qc-talk-mic.qc-talk-focus { outline: 2px solid #fff; outline-offset: 2px; background: rgba(110,231,183,.16); }
.qc-talk-mic.qc-talk-live { background: rgba(110,231,183,.18); box-shadow: 0 0 0 3px rgba(110,231,183,.22); }
.qc-talk-mic.qc-talk-off { opacity: .6; }
.qc-talk-mic-dot { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; border: 2px solid #6ee7b7; background: rgba(110,231,183,.14); color: #6ee7b7; font-size: 17px; }
.qc-talk-live .qc-talk-mic-dot { animation: qc-talk-pulse 1.4s ease-in-out infinite; }
@keyframes qc-talk-pulse { 50% { box-shadow: 0 0 0 7px rgba(110,231,183,.15); } }
.qc-talk-mic-big { font-weight: 800; font-size: 14px; }
.qc-talk-mic-sub { font-size: 11px; color: #b5bdc0; }
.qc-deeper-btn { width: 100% !important; display: flex !important; flex-direction: column; align-items: center; gap: 2px; padding: 8px 10px !important; border-radius: 10px !important; background: ${ACCENT} !important; color: #120d1f !important; box-shadow: 0 0 12px rgba(var(--qc-deck-rgb,239,208,151),.4); }
.qc-deeper-btn.gpfocus, .qc-deeper-btn:focus-visible { outline: 2px solid #fff !important; outline-offset: 2px; }
.qc-deeper-main { display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 800; }
.qc-deeper-key { font-size: 10px; font-weight: 800; border: 1.5px solid currentColor; border-radius: 50%; width: 15px; height: 15px; display: inline-flex; align-items: center; justify-content: center; opacity: .75; }
.qc-deeper-sub { font-size: 11px; font-weight: 600; opacity: .8; }
.qc-deeper-hint { font-size: 11px; color: #b5bdc0; text-align: center; margin-top: -2px; }
.qc-small-btn { min-height: 28px !important; padding: 4px 10px !important; font-size: 12px !important; }
.qc-talk-conv { display: flex; flex-direction: column; gap: 6px; }
.qc-talk-you { align-self: flex-end; max-width: 88%; background: #2a2148; padding: 5px 9px; border-radius: 10px 10px 2px 10px; font-size: 12.5px; color: #f4f1ff; }
.qc-talk-ai { align-self: flex-start; max-width: 96%; background: rgba(255,255,255,.04); border: 1px solid rgba(var(--qc-deck-rgb,239,208,151),.22); padding: 6px 9px; border-radius: 10px 10px 10px 2px; font-size: 12.5px; color: #e5edef; white-space: pre-wrap; }
.qc-talk-who { font-size: 10.5px; color: #6ee7b7; font-weight: 700; margin-bottom: 2px; }
.qc-talk-writing { border-color: rgba(110,231,183,.45); }
/* Quick Access. Use the player's existing game art and native Steam focus targets. */
.qc-head { border-radius: 12px; border: 1px solid ${ACCENT}35; background: #1a2024; }
.qc-head-bg { filter: saturate(1.1); opacity: .62; inset: 0; }
.qc-head-game { font-size: 17px; font-family: Georgia, "Liberation Serif", serif; white-space: normal; overflow-wrap: anywhere; }
.qc-head-sub { color: #e5d9f4; margin-top: 3px; white-space: normal; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.qc-tabs { padding: 0; gap: 3px; background: #151421; }
.qc-tabs > .qc-tab { min-height: 34px; height: auto !important; white-space: normal !important; overflow-wrap: anywhere; line-height: 1.25 !important; }
.qc-tabs > .qc-tab-active { color: #dbc6ff !important; box-shadow: inset 0 -3px #bf99ff; }
.qc-speak:not(.qc-talking) { color: #201532 !important; background: #c5a5ff !important; border-radius: 9px !important; box-shadow: none; }
.qc-speak.qc-speak-hero:not(.qc-talking) { flex-direction: row; padding: 10px !important; }
.qc-speak-hero:not(.qc-talking) .qc-speak-dot { width: 28px; height: 28px; background: transparent; box-shadow: none; flex-shrink: 0; }
.qc-speak-hero:not(.qc-talking) .qc-speak-big { font-size: 15px; }
.qc-asked { font-size: 16px; line-height: 1.35; color: #f8f5ff; font-weight: 650; overflow-wrap: anywhere; }
.qc-asked b { display: block; font-size: 11px; color: ${ACCENT}; }
.qc-pts { background: #1a2024; border: 1px solid #bcccd238; padding: 7px; border-radius: 12px; box-sizing: border-box; }
.qc-pts.qc-focus-log { background:none; border:0; padding:0; }
.qc-spotlight .qc-good-icon { width:68px; height:68px; flex:0 0 68px; }
.qc-spotlight .qc-good-icon img { width:64px; height:64px; }
.qc-spotlight .qc-good-summary { display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
.qc-pts .qc-log-sec { display: flex; align-items: center; gap: 7px; padding: 5px; }
.qc-count { margin-left: auto; white-space: nowrap; font-variant-numeric: tabular-nums; }
.qc-progress { display: flex; gap: 3px; flex: 0 0 45px; }
.qc-progress i { height: 4px; border-radius: 2px; background: #514961; flex: 1; }
.qc-progress i.filled { background: #ccaaff; }
.qc-pts > .qc-pt { width: 100%; height: auto !important; white-space: normal !important; padding: 9px 6px !important; border-radius: 6px !important; }
.qc-pt-text { overflow-wrap: anywhere; }
.qc-pts > .qc-pt .qc-badge { border-radius: 5px; }
.qc-pts > .qc-pt-done .qc-badge { color: #231634; background: #c5a5ff; }
.qc-pts > .qc-pt.gpfocus, .qc-pts > .qc-pt:focus-visible, .qc-tabs > .qc-tab.gpfocus { outline: 2px solid white !important; outline-offset: -1px; }
/* Keep controls off the title line, even for long translations and a three-digit balance. */
.qc-head-actions {
  flex: 0 0 100%; display: flex; gap: 10px; align-items: center; justify-content: space-between;
  min-width: 0; box-sizing: border-box; padding-top: 6px; border-top: 1px solid #f0dbff24;
}
.qc-head-actions > .qc-log-toggle {
  display: flex !important; align-items: center; justify-content: flex-start !important; gap: 7px;
  min-width: 0 !important; width: auto !important; height: auto !important; min-height: 34px;
  padding: 3px 7px 3px 3px !important; border-radius: 8px !important; border: none !important;
  background: transparent !important; color: #ffdfa1 !important; box-shadow: none !important;
  font-size: 13px !important; line-height: 1.25 !important; font-weight: 600 !important;
  white-space: normal !important; overflow-wrap: anywhere; text-align: left !important;
}
.qc-head-actions > .qc-log-toggle[aria-expanded="true"] { background: #f3c97724 !important; }
.qc-log-toggle.gpfocus, .qc-log-toggle:focus-visible, .qc-log-toggle:hover,
.qc-head-actions > .qc-chip-btn.gpfocus, .qc-head-actions > .qc-chip-btn:focus-visible { outline: 2px solid #ffdea0 !important; }
@media (prefers-reduced-motion: no-preference) {
  .qc-log-toggle[aria-expanded="true"] img { animation: qc-log-light .45s ease-out; }
  @keyframes qc-log-light { 45% { transform: scale(1.12); filter: brightness(1.5) drop-shadow(0 0 4px #e9b863); } }
}
.qc-starter-hint { color: #cdc4df; font-size: 12px; line-height: 1.4; margin-bottom: 2px; }
.qc-sug.qc-starter, .qc-sug.qc-example-toggle { height: auto !important; white-space: normal !important; overflow-wrap: anywhere; }
.qc-sug.qc-example-toggle { color: #ffde99 !important; border-color: #d8ad623d !important; }
.qc-example { color: #eee9f9; background: #1a2024; border-radius: 10px; padding: 10px; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
.qc-example div, .qc-example small { color: #f5d59a; font-size: 12px; }
.qc-example img { display: block; width: 100%; aspect-ratio: 2.2; object-fit: cover; border-radius: 6px; margin: 8px 0 4px; }
.qc-example strong { display: block; font-size: 14px; margin: 6px 0; }

.qc-reader-row { display:flex; align-items:center; gap:6px; width:100%; margin:5px 0; }
.qc-reader-row .qc-mini-btn, .qc-fold, .qc-preview { border-radius:8px !important; min-width:0 !important; padding:6px !important; background:#263135 !important; color:#e5edef !important; font-size:12px !important; line-height:1.3 !important; white-space:normal !important; overflow-wrap:anywhere; min-height:32px; }
.qc-reader-row .qc-mini-btn { flex:1 1 0; align-self:stretch; }
.qc-voice { background:#191727; border-radius:9px; }
.qc-voice .qc-mini-btn[aria-pressed="true"] { background:#503c7f !important; color:white !important; box-shadow:inset 0 0 0 1px #ae8df1 !important; }
.qc-pages { font-size:12px; font-variant-numeric:tabular-nums; gap:12px; margin-bottom:8px; color:#e7d4ff; }
.qc-pages .qc-mini-btn { font-size:16px !important; }
.qc-pages [aria-disabled="true"] { color:#9388a4 !important; background:#262338 !important; }
.qc-fold, .qc-preview { width:100% !important; margin:5px 0; }
.qc-preview { display:flex !important; align-items:center; text-align:left !important; gap:10px; }
.qc-preview img { flex:0 0 74px; width:74px; height:52px; border-radius:5px; object-fit:contain; background:#191723; }
.qc-preview span { min-width:0; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; overflow:hidden; }
.qc-preview b { display:block; color:${ACCENT}; }
.qc-reader-row .qc-mini-btn:is(.gpfocus,:focus-visible), .qc-fold:is(.gpfocus,:focus-visible), .qc-preview:is(.gpfocus,:focus-visible) { outline:2px solid ${ACCENT} !important; outline-offset:1px; }
.qc-good-summary:not(.qc-good-location) { -webkit-line-clamp:3; }

/* Playing. Keep every selector scoped to Quest Compendium inside Steam. */
.qc-head, .qc-tabs, .qc-play-controls, .qc-pts, .qc-asked, .qc-answer, .qc-sug, .qc-facts, .qc-reader-row {
 font-family: QCInter, 'Motiva Sans', sans-serif;
}
.qc-head {
 flex-direction:column; flex-wrap:nowrap; align-items:stretch; gap:0; padding:0;
 background:#111719; color:#f9f6ed; border:1px solid #344043; border-radius:14px;
}
.qc-head .qc-head-actions {
 order:-1;flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;
 gap:3px;border:0;padding:5px 7px;margin:0;box-sizing:border-box;width:100%;
}
.qc-head .qc-head-actions :is(.qc-cta,.qc-chip-btn,.qc-log-toggle) {
 display:flex!important;align-items:center;justify-content:center;gap:4px;
 font:550 12px/1.3 QCInter,'Motiva Sans',sans-serif!important;letter-spacing:0;
 min-height:35px!important;height:auto!important;min-width:0!important;width:auto!important;
 padding:4px!important;color:#e7edef!important;border:0!important;border-radius:7px!important;
 background:none!important;box-shadow:none!important;white-space:normal!important;overflow-wrap:anywhere;
}
.qc-head .qc-head-actions .qc-log-toggle{margin-right:auto;flex:0 1 auto;color:${ACCENT}!important;font-weight:650!important;font-size:13px!important}
.qc-head .qc-head-actions .qc-cta{color:${ACCENT}!important}
.qc-head .qc-head-actions .qc-chip-out{color:#ffbd9a!important}
.qc-head .qc-landscape{
 position:relative;display:flex;box-sizing:border-box;align-items:center;min-height:84px;
 isolation:isolate;gap:11px;padding:12px 13px;background:linear-gradient(112deg,#202b2e,#384840);
}
.qc-landscape .qc-scene{position:absolute;z-index:-2;inset:0;object-fit:cover;object-position:center 43%;width:100%;height:100%}
.qc-landscape:before{content:'';position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,#0d1216ae,transparent),linear-gradient(0deg,#101719e6,transparent)}
.qc-landscape .qc-head-text{align-self:end;text-shadow:0 1px 4px #000a}
.qc-landscape .qc-head-game,.qc-landscape .qc-head-sub{white-space:normal;overflow-wrap:anywhere;text-overflow:clip;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.qc-landscape .qc-head-game{font:500 21px/1.23 QCLora,Georgia,serif;letter-spacing:-.025em;color:#fff9ef}
.qc-landscape .qc-head-sub{font:500 12px/1.4 QCInter,sans-serif;color:#dae7e7;margin-top:4px}
.qc-landscape[data-place] .qc-head-game{font:630 12px/1.4 QCInter,sans-serif;color:${ACCENT};letter-spacing:0}
.qc-landscape[data-place] .qc-head-sub{font:500 23px/1.2 QCLora,Georgia,serif;letter-spacing:-.025em;color:#fff9ef}
.qc-landscape[data-place] .qc-head-sub span+span{font:500 12px/1.4 QCInter,sans-serif;letter-spacing:0}
.qc-tabs{background:#131a1d;border-radius:10px;gap:0}
.qc-tabs .qc-tab{border:0!important;border-radius:0!important;box-shadow:none!important;color:#c6d3d5!important;background:none!important;font-size:14px!important;font-weight:550!important;min-height:39px!important}
.qc-tabs .qc-tab-active{color:${ACCENT}!important;box-shadow:inset 0 -2px ${ACCENT}!important}
.qc-play-controls{display:flex;align-items:stretch;gap:9px;width:100%;box-sizing:border-box}
.qc-play-controls .qc-speak,.qc-play-controls .qc-sug-type,.qc-play-switch{
 display:flex!important;justify-content:center;align-items:center;gap:8px;
 height:auto!important;min-height:44px!important;width:auto!important;min-width:0!important;
 margin:0!important;padding:8px 6px!important;white-space:normal!important;overflow-wrap:anywhere;
 border-radius:11px!important;box-sizing:border-box!important;font:570 15px/1.3 QCInter,sans-serif!important;
 color:#edf1ec!important;background:#192125!important;border:1px solid #455156!important;box-shadow:none!important
}
.qc-play-controls .qc-speak{flex:1.3 1 0;color:#221a10!important;background:${ACCENT}!important;border:none!important;box-shadow:none!important}
.qc-play-controls .qc-speak.qc-talking{background:#9fe1c3!important}
.qc-play-controls .qc-speak .qc-speak-dot{width:auto!important;height:auto!important;color:inherit;background:none!important;box-shadow:none!important}
.qc-play-controls .qc-speak-big{font-size:15px;font-weight:630}
.qc-play-controls .qc-speak-sub{font-size:10px;line-height:1.3}
.qc-play-controls .qc-sug-type{flex:1 1 0}
.qc-play-controls .qc-sug-type .qc-sug-icon{color:#eef3ee}
.qc-play-switch{width:100%!important;min-height:38px!important;font-size:13px!important;padding-inline:12px!important;justify-content:space-between}
.qc-answer{border:1px solid #374448;background:#1a2125;color:#ebf0ed;border-radius:13px;padding:12px;line-height:1.54;font-weight:430;box-sizing:border-box}
.qc-asked{font:500 20px/1.28 QCLora,Georgia,serif;color:#fffaf1;margin:12px 1px}
.qc-asked b{color:#b0cfda;font:650 10px/1.4 QCInter,sans-serif;text-transform:uppercase;letter-spacing:.13em;margin-bottom:6px}
.qc-reader-row.qc-voice{background:#111719}
.qc-reader-row.qc-voice .qc-mini-btn[aria-pressed="true"]{background:rgba(var(--qc-deck-rgb),.12)!important;color:${ACCENT}!important;box-shadow:inset 0 0 0 1px rgba(var(--qc-deck-rgb),.55)!important}
.qc-pts.qc-focus-log .qf-card{--portrait:62px;padding:14px 11px 0}
.qc-pts.qc-focus-log .qf-summary strong{font-size:19px}
.qc-pts.qc-focus-log .qf-summary small{font-size:12px}
.qc-pts.qc-focus-log .qf-actions button{font-size:12.5px!important}
.qc-pts.qc-focus-log .qf-actions button.qf-primary{color:${ACCENT}!important;background:rgba(var(--qc-deck-rgb),.14)!important;border:1px solid rgba(var(--qc-deck-rgb),.52)!important}
.qc-pts.qc-focus-log .qc-spotlight .qc-card{margin:9px 0;padding:9px;color:#edf1ef;background:#131a1d;box-sizing:border-box}
.qc-head button:is(.gpfocus,:focus-visible),.qc-tabs .qc-tab:is(.gpfocus,:focus-visible),.qc-play-switch:is(.gpfocus,:focus-visible),.qc-play-controls button:is(.gpfocus,:focus-visible){outline:2px solid #ffe3ab!important;outline-offset:2px}
.qc-head button:is(.gpfocus,:focus-visible){outline-offset:0!important}
.qc-head button:hover,.qc-play-switch:hover{background:#324041!important}
.qc-pic-caption{color:#bfd0d4;font-size:13px;line-height:1.4;overflow-wrap:anywhere}
.qc-head .qc-landscape[data-reading]{min-height:54px;padding-block:7px}
.qc-head .qc-landscape[data-reading] .qc-head-sub{font-size:17px}
.qc-head .qc-landscape[data-reading] .qc-head-art{width:26px;height:38px}
.qc-head-actions button:disabled{opacity:.6}
.qc-suggest .qc-sug:not(.qc-sug-on){background:#192125!important;color:#e4ecec!important;border-color:#394448!important}
.qc-pts.qc-focus-log .qc-card-btns{flex-wrap:wrap}
.qc-pts.qc-focus-log .qc-card-btn{flex:1 1 auto;white-space:normal!important;overflow-wrap:anywhere}

/* A readable title takes priority over the old two-line cut-off. */
.qc-head .qc-landscape .qc-head-game,.qc-head .qc-landscape .qc-head-sub{
 display:block; -webkit-line-clamp:unset; overflow:visible; text-wrap:balance;
}
.qc-head .qc-landscape .qc-head-text{min-width:0;flex:1}
.qc-head .qc-landscape .qc-scene{border:none;opacity:1}
.qc-head .qc-head-actions .qc-log-toggle[aria-expanded=true]{background:rgba(var(--qc-deck-rgb),.15)!important}
.qc-game-note>span{white-space:normal;overflow-wrap:anywhere}
.qc-sync-status{font:500 12px/1.45 QCInter,sans-serif;color:#ffdc99}
.qc-page.qc-deck-settings{padding:18px clamp(18px,4vw,60px) 64px;background:#10171af7;color:#f4f5ec;font:15px/1.45 QCInter,"Motiva Sans",sans-serif}
.qc-deck-settings .qc-page-inner{max-width:1080px}
.qc-deck-settings .qc-page-head{border-bottom:1px solid #ffffff1e;padding-bottom:16px;margin:0 0 16px}
.qc-deck-settings .qc-page-title,.qc-deck-colors h2{font:500 29px/1.25 QCLora,Georgia,serif;color:#fffaf0;margin:0}
.qc-deck-settings .qc-page-sub{font-size:14px;margin-top:4px}
.qc-settings-grid{display:grid;grid-template-columns:minmax(165px,23%) minmax(0,1fr);gap:22px;align-items:start}
.qc-settings-nav{display:flex;flex-direction:column;gap:6px;position:sticky;top:0;background:#11191c;border-radius:16px;padding:6px}
.qc-settings-body{box-sizing:border-box;padding:14px 20px 24px;background:#182125;border:1px solid #ffffff16;border-radius:16px;min-width:0}
.qc-deck-settings :is(.qc-settings-nav,.qc-swatches,.qc-page-actions) button{
 min-height:50px!important;min-width:0!important;width:100%!important;height:auto!important;box-sizing:border-box!important;
 font:550 16px/1.35 QCInter,sans-serif!important;white-space:normal!important;overflow-wrap:anywhere;
 padding:12px 16px!important;text-align:left!important;color:#d8e3e6!important;border:1px solid transparent!important;
 border-radius:11px!important;background:#1d292d!important;box-shadow:none!important
}
.qc-deck-settings .qc-page-actions button{min-width:124px!important;text-align:center!important}
.qc-deck-settings :is(.qc-settings-nav,.qc-swatches) button[aria-pressed=true]{
 background:rgba(var(--qc-deck-rgb),.13)!important;color:var(--qc-deck-accent)!important;border-color:rgba(var(--qc-deck-rgb),.52)!important
}
.qc-deck-settings button:is(.gpfocus,:focus-visible){outline:3px solid #fff!important;outline-offset:2px!important}
.qc-deck-settings :is(.qc-settings-nav,.qc-swatches,.qc-page-actions) button:hover{background:#364348!important}
.qc-deck-colors{padding:7px 3px}
.qc-color-sample{background-size:cover;background-position:center 40%;display:flex;align-items:center;gap:14px;min-height:96px;border-radius:12px;padding:8px 19px;margin:20px 0 24px;font:500 23px/1.2 QCLora,Georgia,serif}
.qc-color-sample b{margin-left:auto;font:650 15px/1.25 QCInter,sans-serif;padding:8px 15px;border-radius:10px;color:#161b20;background:var(--qc-deck-accent)}
.qc-swatches{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:10px}
.qc-deck-settings .qc-swatches button{padding:15px 4px!important;text-align:center!important;display:flex!important;flex-direction:column;gap:10px;align-items:center;font-size:14px!important}
.qc-swatches i{display:grid;place-items:center;width:35px;height:35px;border-radius:50%;font:700 18px/1 QCInter,sans-serif;color:#12181a}
@media(max-width:900px){
 .qc-settings-grid{grid-template-columns:172px minmax(0,1fr);gap:12px}
 .qc-settings-body{padding:10px}
 .qc-swatches{gap:6px}
 .qc-color-sample{font-size:19px;padding:6px 12px;gap:8px}
 .qc-deck-settings .qc-settings-nav button{font-size:14px!important;padding:10px!important}
}

`;

/** Render once per screen (panel or page). Duplicate style tags are harmless. */
export function ThemeStyle() {
  const color = accents[useAccent()];
  const rgb = [1,3,5].map(i => parseInt(color.slice(i,i+2),16)).join(",");
  // Only the tiny variable declaration changes on selection. Never restyle Steam controls.
  return <><style>{":root{--qc-deck-accent:"+color+";--qc-deck-rgb:"+rgb+"}"}</style><style>{CSS}</style></>;
}
