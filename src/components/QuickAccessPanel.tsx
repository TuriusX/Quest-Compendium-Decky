import { playingLabels } from "../playing";
import { UpdateNotice } from "./UpdateNotice";
import { checkSoon, useUpdate } from "../update";
import {editFor} from "../companion";
import {Shot,validTargets} from "./PrecisionShot";
import {CompanionStatus,useCompanion} from "./Companion";
import {collection,installmentFor,installments,needsArea,focusText as contextLabels,type Focus,type Installment} from "../askFocus";
import {
  ButtonItem,
  DialogButton,
  Focusable,
  PanelSection,
  PanelSectionRow,
  TextField,
} from "@decky/ui";
import { offerWorth } from "../worthBus";
import { useEffect, useRef, useState } from "react";
import { FaChevronDown, FaChevronRight, FaChevronUp, FaCog, FaComments, FaKeyboard, FaMicrophone, FaPlus, FaRegCommentDots, FaTrash } from "react-icons/fa";
import { ask, AskRequest, AnswerModel, getQuota, getState, saveSettings, learnGame, PluginState, Turn, visual, drawn, getRecap, saveRecap, chronicle, saveTurn, eraseGame, funnelOpened, funnelStep } from "../api";
import { deckMid } from "../accountSync";
import { TalkTab } from "./TalkTab";
import { FirstAsk } from "./FirstAsk";
import { Logo } from "./Brand";
import { openTyping } from "./TypeModal";
import { askReading, clearTalk, forgetTalk, getTalk, readAnswer, readMore, readRecapAloud, stopVoice, switchTalk, useTalk } from "../talk";
import { sharedHistory } from "../talkVoice";
import { balancesOf, deviceTimeZone, modelLabel, questionsLine } from "../answerModel";
import { AnswerMeter } from "./AnswerMeter";
import { currentGame, fallbackGameName, refreshGame, useCurrentGame } from "../game";
import { followGame } from "../running";
import { forgetPlace, lastPlace, rememberPlace } from "../qcGuides";
import { guideContextFor } from "../guideHere";
import { MissablesHere } from "./MissablesHere";
import { setTab, toggleQuestLog, useBrowser } from "../browser";
import { ONE_TAB } from "../oneTab";
import {actionGear,besideVideo,actionContext,actionVisual,asksForAction} from "../questAction";
import {useStepIcon} from "../useStepIcon";
import {stepIcon} from "../api";
import { focusedTurn, checkedSteps } from "../logFocus";
import { AreaButton, focusCss } from "./QuestFocus";
import { getLocale, aiLanguageName, setLocaleSetting, useT } from "../i18n";
import { ANSWER_ROUTE, openPage, SETTINGS_ROUTE } from "../routes";
import { forgetConversation, getChat, hideDrawn, hideVisual, keepRecentShots, lastAnswerTurn, lastMarkedAnswer, lastQuestion, mergeQuota, resetConversation, setChat, setTurnDrawn, setTurnVisual, switchConversation, useChat } from "../store";
import { DeckVisual } from "./DeckVisual";
import { DeckDrawn } from "./DeckDrawn";
import { agoText, recapFrom, recapShowing, RECAP_GAP_MS, setRecapShowing } from "../recap";
import { ThemeStyle } from "../theme";
import { AnswerBlocks } from "./AnswerBlocks";
import { TargetShot } from "./TargetShot";
import { sameStepIcon } from "../focusItem";
import { focusMedia } from "../focusMedia";
import { checkAnswerMarkers, isChecking } from "../markerCheck";
import { ReportedNote } from "./ReportAnswer";
import { VoteButtons } from "./VoteButtons";
import { BrowserTab } from "./BrowserTab";
import { PointChecklist } from "./PointChecklist";
import { QuestLog } from "./QuestLog";
import { DeckAchievements } from "./DeckAchievements";
import { SignInNudge } from "./SignInNudge";
import { LinkView } from "./LinkView";
import { storyPhrase } from "../format";
import { quickChips, quickLabelKey, type QuickId } from "../quick";
import { PremiumQR, TrialEndsNote } from "./PremiumQR";
import { clearLogMarks } from "../logMarks";
import { DeckFacts, useDeckFacts } from "./DeckFacts";
import { askVoicePress, askVoiceSend, setAskSender, useAskVoice } from "../askVoice";
import { GamepadButton } from "@decky/ui";
import { addEventListener, removeEventListener, useQuickAccessVisible } from "@decky/api";
import { GameArt } from "./GameArt";

// How long an answer usually takes (seconds), for the working state's bar: a guide, not a promise.
const TYPICAL_S: Record<AnswerModel, number> = { pro: 25, fast: 8 };

/**
 * "Working on it" (owner, Nov 16 2026 redesign): what's happening (the screenshot taken, the answer being written by
 * Pro or Fast), the seconds so far against the usual time, and that the answer waits here. It takes focus, so the
 * panel scrolls to it and the D-pad is on the answer when it lands. Ticks only while it shows.
 */
function Working({ shot, model }: { shot: boolean; model: AnswerModel }) {
  const t = useT();
  const [start] = useState(Date.now);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);
  // What the answer is doing before it's written (main.py _ask_streamed; owner, Dec 12 2026: "I like how the web app
  // tells the player what its doing as its searching for the answer"): "Tracking Barcus's travels…", "Searching the web…".
  const [step, setStep] = useState("");
  useEffect(() => {
    const l = addEventListener("qc_ask_step", ((e: { text?: string; searching?: boolean }) => {
      if (e?.searching) setStep(t("work.searching"));
      else if (typeof e?.text === "string" && e.text.trim()) setStep(e.text.trim());
    }) as any);
    return () => { removeEventListener("qc_ask_step", l as any); };
  }, []);
  const secs = Math.floor((now - start) / 1000);
  const typical = TYPICAL_S[model];
  const pct = Math.min(95, Math.round((secs / typical) * 100));
  return (
    <Focusable className="qc-working" focusClassName="qc-focused" noFocusRing autoFocus>
      {shot && (
        <div className="qc-step qc-step-done"><i aria-hidden="true" />{t("work.shot")}</div>
      )}
      <div className="qc-step qc-step-now">
        <i aria-hidden="true" />
        <span>{step ? `${step}…` : t("work.askingQ")}</span>
        <span className="qc-step-time">{secs} s · {t("work.typical", { s: typical })}</span>
      </div>
      <div className="qc-bar"><b style={{ width: `${pct}%` }} /></div>
      <div className="qc-note qc-muted">{t("work.leave")}</div>
    </Focusable>
  );
}

// Stands for the questions countdown in the status strip's parts (it ticks on its own: TopUp).
const TOPUP = "\u0000topup";

/**
 * The questions countdown ("Pro 1 · Fast 3 · ⏱ 5:26:41"), ticking every second by itself so the rest of the panel
 * (the answer, the quest log) isn't drawn again each second.
 */
function TopUp({ quota }: { quota: ReturnType<typeof getChat>["quota"] }) {
  const t = useT();
  const visible = useQuickAccessVisible();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!visible) return; // nothing ticks while the menu is closed
    setNow(Date.now());
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [visible]);
  return <>{questionsLine(quota, t, now)}</>;
}


// Which of a collection's games, by conversation: the one picked for the next question (null once it's asked) and the one
// the last question was about. Kept here so a pick is still there after the menu closes.
const collectionGames=new Map<string|null,{picked:string|null;askedFor:Installment|null}>();

export function QuickAccessPanel() {
  const t = useT();
  const qamVisible = useQuickAccessVisible();
  const game = useCurrentGame(qamVisible);
  const chat = useChat();
  const browser = useBrowser();
  useEffect(() => { if (qamVisible) checkSoon(); }, [qamVisible]);
  const update=useUpdate();


  // From install to first question (main.py funnel_step): the panel opened, a game detected; never in the way.
  useEffect(() => { if (qamVisible) funnelOpened().catch(() => {}); }, [qamVisible]);
  useEffect(() => { if (game) funnelStep("game").catch(() => {}); }, [game?.name]);
  const [ps, setPs] = useState<PluginState | null>(null);
  // Asking, Help me here and a new answer bring the answer area into view (it's above the question box).
  const answerTop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (chat.busy || chat.freshAnswer || chat.error) answerTop.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [chat.busy, chat.freshAnswer, chat.error]);
  const [backendDown, setBackendDown] = useState(false);
  // Subscribe (owner, Nov 15 2026): on its own row under the strip, so the game's name keeps its room; it opens the
  // Premium QR code right under it.
  const [showSub, setShowSub] = useState(false);
  // Sign up / Sign in pressed: the "Link with your phone" QR code under it.
  const [showLink, setShowLink] = useState(false);
  // The rest of the quick questions, opened by More... in their row (Nov 24 2026, Deck audit).
  const [moreOpen, setMoreOpen] = useState(false);
  // The question being worked on: whether a screenshot went with it, and which model answers (the working state).
  const [working, setWorking] = useState<{ shot: boolean; model: AnswerModel }>({ shot: false, model: "pro" });
  // One ask button (owner, Nov 21 2026, as desktop 0.9.7): no Pro / Fast pick. Every question asks for a best answer;
  // the server answers with a quick one when today's best answers are used. The note stays until the next question.
  const [modelNote, setModelNote] = useState("");

  const [savingMode, setSavingMode] = useState(false);
  const [modeFailed, setModeFailed] = useState(false);
  const chooseMode = async (mode: "standard" | "roleplay") => {
    if (!ps || savingMode || chat.busy || mode === ps.settings.mode) return;
    stopVoice();
    setSavingMode(true);
    setModeFailed(false);
    try {
      if (!await saveSettings({ mode })) throw new Error("save");
      setPs(prev => prev && ({ ...prev, settings: { ...prev.settings, mode } }));
    } catch { setModeFailed(true); }
    finally { setSavingMode(false); }
  };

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
      const res = await getQuota(deviceTimeZone());
      if (res.ok && res.quota) setChat({ quota: mergeQuota(getChat().quota, res.quota) });
    } catch {
      /* quota display is best-effort */
    }
  };

  useEffect(() => {
    void refreshState();
    void refreshQuota();
  }, []);

  // Which kind of answer the next question gets: best while any are left today (or before the counts are known).
  const bal = balancesOf(chat.quota);
  const nextKind: AnswerModel = bal.pro === 0 && (bal.fast ?? 0) > 0 ? "fast" : "pro";
  // The last best answer was just used (the counts dropped to none): say so once, until the next question.
  const prevPro = useRef<number | null>(null);
  useEffect(() => {
    // (Switching between the server's two models is silent since Nov 22 2026: no note.)
    prevPro.current = bal.pro;
  }, [bal.pro]);

  // Following the game that starts (owner, Oct 30 2026; the desktop app's rule, with each game's conversation as the
  // Deck's tab): a game that had a conversation gets it back ("Switched to X" for a few seconds); a new one starts its
  // own (nothing to open: the panel follows the running game). With "Follow the game you start" off, a conversation
  // with questions in it stays, and Switch moves to the running game's. A game waiting for "Which game is this?"
  // changes nothing until it's answered.
  const [switchedTo, setSwitchedTo] = useState<string | null>(null);
  const [pendingSwitch, setPendingSwitch] = useState<string | null>(null);
  const followKey = game?.ask ? undefined : game?.key ?? null;
  const switchTo = (key: string | null) => {
    setPendingSwitch(null);
    if (switchConversation(key) && key && game) setSwitchedTo(game.name);
  };
  // The account's questions for this game (owner, Dec 1 2026): asked on the desktop app, the web app or another Deck.
  // Only while visible, other devices can add to the
  // conversation in the order they were asked. Linked accounts only (main.py account_turns); never while answering.
  const sync=useCompanion(game,ps?.progressSession,qamVisible,chat.gameKey,chat.busy);
  // Talk keeps one conversation per game, like Ask (src/talk.ts).
  useEffect(() => switchTalk(chat.gameKey), [chat.gameKey]);
  const talkState = useTalk();
  // "Where was I?" (session companion step 1): a game that starts after a day or more away shows what the player was
  // last doing there, at the top of the Ask tab, until dismissed or the next question.
  const [recap, setRecap] = useState(recapShowing());
  // Delete this playthrough (owner, Dec 6 2026: "a way to easily delete playthroughs that erase it everywhere but with an
  // are you sure you want to delete this playthrough warning"): asked first, in the panel.
  const [delAsk, setDelAsk] = useState<string | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delNote, setDelNote] = useState<string | null>(null);
  const deletePlay = async () => {
    if (!game || delBusy) return;
    const key = game.key;
    setDelBusy(true);
    stopVoice();
    forgetConversation(key);
    forgetTalk(key);
    clearLogMarks(key);
    forgetPlace(game.name);
    if (recap?.key === key) setRecap(null);
    const r = await eraseGame({ game: { name: game.name, appId: game.appId }, gameKey: key }).catch(() => null);
    setDelBusy(false);
    setDelAsk(null);
    setDelNote(r && r.account === false ? t("del.offline") : null);
  };
  const recapCheckedRef = useRef<string | null>(null);
  useEffect(() => {
    const key = followKey;
    if (!ps || !key || ps.settings.recap === false || recapCheckedRef.current === key) return;
    recapCheckedRef.current = key;
    if (recapShowing()?.key === key) return;
    const g = game;
    void getRecap({ gameKey: key }).then(async (r) => {
      if (r?.recap && Date.now() - r.recap.at >= RECAP_GAP_MS) {
        // "Previously on…" first (owner, Dec 5 2026): the story's recap, read aloud unless Read aloud is off; else the
        // app's own "Where was I?".
        if (ps.linked && g?.name) {
          setPrev({ key, recap: "", note: "", busy: true });
          const c = await chronicle({ game: { name: g.name, appId: g.appId || 0 }, tz: deviceTimeZone(), write: true }).catch(() => null);
          if (c?.recap) {
            setPrev({ key, recap: c.recap, note: "", busy: false });
            if (readRecapAloud(g.name, c.recap)) setPrevReading(true);
            return;
          }
          setPrev(null);
        }
        const v = { key, recap: r.recap };
        setRecapShowing(v);
        setRecap(v);
      }
    }).catch(() => {});
  }, [followKey, !!ps]);
  const closeRecap = () => { setRecapShowing(null); setRecap(null); };
  // "Previously on…" (the Chronicle; owner, Dec 5 2026: "I want it in all apps"): a button at the top of Ask while the
  // story is open to the linked account; the recap is read aloud in the game's narrator voice unless Read aloud is off.
  const [storyOn, setStoryOn] = useState(false);
  const [prev, setPrev] = useState<{ key: string; recap: string; note: string; busy: boolean } | null>(null);
  const [prevReading, setPrevReading] = useState(false);
  useEffect(() => {
    setStoryOn(false);
    if (!ps?.linked || !game?.name) return;
    let alive = true;
    void chronicle({ game: { name: game.name, appId: game.appId || 0 }, tz: deviceTimeZone() }).then((c) => { if (alive) setStoryOn(!!c?.on && c.ok !== false); }).catch(() => {});
    return () => { alive = false; };
  }, [ps?.linked, game?.name]);
  const PREV_REASONS: Record<string, string> = { little: "prev.little", day: "prev.limit", account: "prev.limit", busy: "prev.busy" };
  const pressPrev = async () => {
    const key = getChat().gameKey;
    if (!game?.name || !key) return;
    stopVoice();
    setPrevReading(false);
    setPrev({ key, recap: "", note: "", busy: true });
    const c = await chronicle({ game: { name: game.name, appId: game.appId || 0 }, tz: deviceTimeZone(), write: true }).catch(() => null);
    if (c?.recap) {
      setPrev({ key, recap: c.recap, note: "", busy: false });
      if (readRecapAloud(game.name, c.recap, false, () => setPrevReading(false))) setPrevReading(true);
    } else setPrev({ key, recap: "", note: t(c?.reason ? PREV_REASONS[c.reason] || "prev.failed" : c?.ok ? "prev.upToDate" : "prev.failed"), busy: false });
  };
  const closePrev = () => { if (prevReading) stopVoice(); setPrevReading(false); setPrev(null); };
  useEffect(() => {
    if (!ps) return;
    const step = followGame(followKey, getChat().gameKey, { auto: ps.settings.auto_switch !== false, hasHistory: getChat().history.length > 0, busy: getChat().busy });
    if (step === "wait") return; // (run again when the answer is in: chat.busy below)
    if (step === "switch") switchTo(followKey!);
    else if (step === "offer") setPendingSwitch(followKey!);
    else if (followKey !== undefined) setPendingSwitch(null);
  }, [followKey, !!ps, chat.busy]);
  useEffect(() => {
    if (!switchedTo) return;
    const id = setTimeout(() => setSwitchedTo(null), 4000);
    return () => clearTimeout(id);
  }, [switchedTo]);
  // "Which game is this?" (an emulator's file with no name in it): asked once, remembered for that file on this Deck.
  const [whichName, setWhichName] = useState("");
  const answerWhich = async (name: string) => {
    if (!game?.ask) return;
    await learnGame(game.ask.key, name).catch(() => false);
    setWhichName("");
    refreshGame();
  };

  // A new answer takes focus once (autoFocus only acts when the blocks mount), then the flag is cleared.
  useEffect(() => {
    if (chat.freshAnswer) setChat({ freshAnswer: false });
  }, [chat.freshAnswer]);

  /**
   * opts.shot: always take a screenshot (Next turn needs the fight as it is now), even with screenshots off.
   * opts.quick: a quick question's id (its label is the question; the server adds what it asks for).
   * opts.audio: hold to talk's recording (the question is spoken; a screenshot goes with it).
   */
  // (Help me here was taken out on Dec 1 2026, owner: "It is not needed anymore in these apps.")

  type Options={shot?:boolean;quick?:QuickId;audio?:string;noChat?:boolean;focus?:Focus;failedShot?:boolean};
  const lastOptions=useRef<{key:string|null;q:string;opts:Options}|null>(null);
  // titles: the "Which game?" button of a collection (no question waits for it); otherwise "Where are you now?".
  const [choice,setChoice]=useState<{key:string|null;q:string;opts:Options;titles?:string[];capture:boolean}|null>(null);
  const [,redraw]=useState(0);
  const {picked,askedFor}=collectionGames.get(chat.gameKey)??{picked:null,askedFor:null};
  const setCollectionGame=(key:string|null,picked:string|null,askedFor:Installment|null)=>{collectionGames.set(key,{picked,askedFor});redraw(n=>n+1);};
  const installment=picked??askedFor?.installment;
  const labels=contextLabels(getLocale());
  useEffect(()=>{setChoice(null);},[chat.gameKey]);
  const canFollow=!!chat.history.length && chat.history[chat.history.length-1].role==="assistant"
    && !!chat.history[chat.history.length-1].text?.trim()&&!chat.history[chat.history.length-1].chat
    && !chat.busy&&!chat.pending&&!chat.error&&!chat.limitReached
    && (!picked||picked===askedFor?.installment);
  const submit = async (question:string,opts:Options={})=>{
    const q = question.trim();
    if (!q || getChat().busy || !ps) return;
    const askedIn = getChat().gameKey;
    const running = currentGame() ?? game;
    // Only the game's name and Steam app go with a question (none while "Which game is this?" is unanswered).
    const liveGame = running && !running.ask ? { name: running.name, appId: running.appId } : null;
    if(opts.quick==="after"&&!canFollow&&!(lastOptions.current?.opts===opts&&getChat().pending===q))return;
    setChoice(null);
    const sameContext = !running || running.key === askedIn;
    if(!sameContext){setChat({error:t("game.switch")});return;}
    const gameName=liveGame?.name||fallbackGameName(askedIn)||"";
    const appId=Number(liveGame?.appId);
    const capture=!!(ps.tools.gamescopectl&&running&&!opts.failedShot);
    const focus={...opts.focus};
    // A collection with no game picked is asked as it is (as the desktop app since Dec 21 2026).
    if(collection(gameName,appId))
      Object.assign(focus,installmentFor({titles:installments(gameName,appId),question:q,retry:focus.installment,picked:picked||undefined,prior:askedFor}));
    const history=getChat().history.filter(m=>!focus.since||Number(m.at)>=focus.since);
    const placeNow=focus.area||(!focus.fresh&&!focus.generalAdvice&&liveGame?.name?lastPlace(liveGame.name):null);
    const objNow = sameContext ? focusedTurn(history) : null;
    const includeScreenshot=!!(capture&&(opts.shot||ps.settings.include_screenshot)&&!focus.generalAdvice&&!focus.area);
    const requireArea=!focus.generalAdvice&&needsArea({game:gameName,question:q,quick:opts.quick,place:placeNow||undefined,
      voice:!!opts.audio,objective:opts.quick==="next"&&!!objNow?.objective});
    if(requireArea&&!includeScreenshot){
      setChoice({key:askedIn,q,opts:{...opts,focus},capture});return;
    }
    const req: AskRequest = {
      installment:focus.installment,generalAdvice:focus.generalAdvice,requireArea,
      question: q,
      mode: ps.settings.mode,
      // A screenshot is only useful while a game is actually running.
      includeScreenshot,
      // Only the words go back to the server (not the screenshots kept for the answer page).
      // Talk's too, in the order things were said (owner, Dec 6 2026: Ask didn't know what Talk had just said).
      history: sharedHistory(history, !focus.installment&&getTalk().gameKey === getChat().gameKey ? getTalk().msgs : [], 10),
      game: liveGame,
      language: aiLanguageName(),
      // Always a best answer when one is left (the server decides: quick ones after, and for simple lookups).
      answerModel: "pro",
      timeZone: deviceTimeZone(),
      ...(opts.quick ? { quick: opts.quick } : {}),
      ...(opts.audio ? { audio: opts.audio } : {}),
      ...(objNow?.objective ? {objective:objNow.objective} : {}),
      ...(sameContext ? {checkedSteps:checkedSteps(history)} : {}),
      ...(opts.noChat ? { noChat: true } : {}),
    };
    lastOptions.current=opts.audio?null:{key:askedIn,q,opts:{...opts,focus}};
    setWorking({ shot: !!req.includeScreenshot, model: nextKind });
    setModelNote("");
    setChat({ busy: true, pending: q, error: null, notice: null, screenshotNote: null, limitReached: false, signInNudge: false, freshAnswer: false });
    try {
      // Where the player last was (not confirmed) and that guide area's ticks: the answer uses that guide page and can
      // mark the guide's unticked entries it sees. A quick, cached lookup that gives up rather than delay the question.
      if(placeNow){
        req.place={name:placeNow,confirmed:!!focus.area};
        if(liveGame?.name&&!focus.installment)req.guideDone=await guideContextFor(liveGame.name,placeNow);
      }
      if(getChat().gameKey!==askedIn||(currentGame()?.key||askedIn)!==askedIn){setChat({busy:false,pending:null});return;}
      const res = await ask(req);
      if(res.needsArea){
        setChat({busy:false,pending:null,screenshotNote:t("answer.shotFailed",{error:res.screenshotError||"?"})});
        if(getChat().gameKey===askedIn)setChoice({key:askedIn,q,opts:{...opts,focus,failedShot:true},capture:false});
        return;
      }
      // `pending` stays set on errors so Retry can send the same question again.
      const patch: Partial<ReturnType<typeof getChat>> = {
        busy: false,
        signInNudge: !!res.signInNudge,
        notice: res.notice ?? null,
        screenshotNote:
          res.screenshot === "failed" ? t("answer.shotFailed", { error: res.screenshotError ?? "?" }) : null,
      };
      if (res.quota) patch.quota = mergeQuota(getChat().quota, res.quota);
      // Premium past the month's safety cap: quick answers until the 1st, said once here.
      if (res.ok && res.limitReached) {
        patch.pending = null;
        patch.limitReached = true;
        patch.error = res.text ?? t("answer.limit");
      } else if (res.ok && res.text) {
        if(focus.installment)setCollectionGame(askedIn,null,{installment:focus.installment,since:focus.since!});
        if(focus.area&&liveGame?.name)rememberPlace(liveGame.name,focus.area);
        if (liveGame?.name) offerWorth(focus.installment||liveGame.name, res.worth);
        if (res.place?.name && liveGame?.name) rememberPlace(liveGame.name, res.place.name);
        const askedAt = Date.now();
        const answerTurn: Turn = { role: "assistant", text: res.text, at: askedAt + 1 };
        if (res.screenshot === "attached") answerTurn.sawShot = true;
        if (res.qtype) answerTurn.qtype = res.qtype;
        if (res.modelUsed) answerTurn.model = res.modelUsed;
        // A quick reply (one question tab): "Answer in full" under it.
        if (res.chat) answerTurn.chat = true;
        if(res.pointRequested&&!res.points?.length&&!(res.shot&&validTargets(res.precision)))answerTurn.pointMiss=true;
        if(res.shot&&validTargets(res.precision)){
          answerTurn.precision=res.precision;
          answerTurn.shot=res.shot;
        }else if (res.shot && res.points?.length) {
          answerTurn.shot = res.shot;
          answerTurn.points = res.points;
          // Checked before they count: close-ups of each spot, markers that aren't really there left out.
          answerTurn.checkId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        }
        // The quest log: its title and steps (in a fight, the battle plan).
        if (res.title) answerTurn.title = res.title;
        if (res.sourceLinks?.length) answerTurn.sourceLinks = res.sourceLinks;
        if (res.steps?.length) answerTurn.steps = res.steps;
        if (typeof res.nowGoal==="boolean") answerTurn.nowGoal=res.nowGoal;
        if (answerTurn.steps?.some(s=>s.kind!=="warning") && asksForAction(res.heard || q)) answerTurn.nowGoal=true;
        if (res.combat) answerTurn.combat = true;
        if (res.place?.name) answerTurn.place = res.place.name;
        if (res.place?.story) answerTurn.story = storyPhrase(res.place.story);
        // Visual answers: found after the answer is stored; this id finds the answer again.
        answerTurn.visualId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        patch.pending = null;
        patch.freshAnswer = true;
        const before = [...getChat().history];
        const progress: NonNullable<ReturnType<typeof editFor>>[]=[];
        // The objective's steps the question said are done come off; one the screenshot shows finished is offered.
        // (Only in the conversation it was asked in: B4.)
        const sameGame = getChat().gameKey === askedIn;
        const ot = objNow && sameGame ? before[objNow.index] : undefined;
        if (objNow?.objective && ot && ot.role === "assistant" && ot.steps===objNow.turn.steps && ot.doneSteps===objNow.turn.doneSteps) {
          for(const i of res.objectiveDone || []){
            const edit=editFor(before,ot,i,true);
            if(edit&&!ot.doneSteps?.includes(i))progress.push(edit);
          }
          const done = new Set([...(ot.doneSteps ?? []), ...(res.objectiveDone ?? [])]);
          const looks = (res.objectiveLooksDone ?? []).filter((i) => !done.has(i) && !!ot.steps?.[i]);
          before[objNow.index] = { ...ot, doneSteps: [...done].sort((a, b) => a - b), looksDone: looks.length ? Math.min(...looks) : undefined };
        }
        // (A spoken question: the words the server wrote out, not "Voice message".)
        const askedText = opts.audio && res.heard ? res.heard : q;
        if(answerTurn.nowGoal!==false && answerTurn.steps?.some(s=>s.kind!=="warning")) {
          for(let i=0;i<before.length;i++)if(before[i].selected)before[i]={...before[i],selected:false};
        }
        patch.history = keepRecentShots([...before, { role: "user", text: askedText, at: askedAt, mid: deckMid(answerTurn.visualId!) }, answerTurn]);
        // The account (linked Decks): this question and answer go to the game's space, so the desktop app and the web
        // app show it too (main.py save_turn; a guest's stay on this Deck until they link one).
        if (liveGame) {
          void saveTurn({ ...(ps.progressSession ? { session:ps.progressSession } : {}), progress,
            game: liveGame,
            turn: { companionNow:answerTurn.nowGoal!==false, id: answerTurn.visualId!, q: opts.audio ? res.heard || "" : q, voice: !!opts.audio, at: askedAt, answer: res.text, model: res.modelUsed, title: res.title, steps: res.steps, combat: res.combat, sources: res.sourceLinks },
            place: res.place?.name ? res.place : null,
          }).catch(() => {});
        }
        // Read aloud as the desktop's pop-up card does (owner, Dec 4 2026): the first part, with the menu open or closed.
        if (sameGame) readAnswer(answerTurn.visualId!, res.text, liveGame?.name || fallbackGameName(getChat().gameKey), false, req.mode === "roleplay");
        if (answerTurn.checkId && answerTurn.shot && answerTurn.points) {
          const { checkId, shot, points } = answerTurn;
          // After the answer is stored (the check finds it again by its checkId).
          setTimeout(() => void checkAnswerMarkers(checkId, shot, points, liveGame?.name ?? ""), 0);
        }
      } else {
        patch.error = res.error ?? t("answer.error");
      }
      setChat(patch);
      const fresh = patch.history?.[patch.history.length - 1];
      // "Where was I?": what this answer says the player is doing, kept for the next time they come back.
      const recapKey = getChat().gameKey;
      if (fresh && fresh.role === "assistant" && recapKey) void saveRecap({ gameKey: recapKey, ...recapFrom(fresh, opts.audio ? "" : q) }).catch(() => {});
      if (recapShowing()) closeRecap();
      if (fresh?.visualId) {
        const vid = fresh.visualId;
        // No running game needed: the server takes the game the question names first, then this one (the running
        // game, else the conversation's, else the last played).
        const visualGame = focus.installment || liveGame?.name || fallbackGameName(getChat().gameKey);
        // A voice question's text is the stand-in "Voice message": the server takes the topic from the answer.
        // (One question tab: a spoken question's written-out words, so the video is picked for what was asked.)
        const said = opts.audio ? String(res.heard || "").trim() : "";
        void visual({ game: visualGame, question: said || q, answer: fresh.text, focus:actionContext(fresh.steps,res.place?.sure ? fresh.place : undefined,req.checkedSteps), ...(opts.audio && !said ? { shotOnly: true } : {}) })
          .then((r) => { if (r?.visual) setTurnVisual(vid, r.visual, r.ref); })
          .catch(() => {});
        // Drawn answers (owner, Nov 18 2026): the answer drawn on this question's screenshot, or an illustration, when
        // seeing it helps (the server decides; most answers get none).
        void drawn({ game: visualGame, question: said || q, answer: fresh.text, ...(opts.audio && !said ? { shotOnly: true } : {}) })
          .then((r) => { if (r?.drawn) setTurnDrawn(vid, r.drawn); })
          .catch(() => {});
      }
    } catch {
      setChat({ busy: false, error: t("backend.down") });
    }
  };

  const last = lastAnswerTurn(chat);
  const answer = last?.turn.text ?? null;
  // Reading is a view of the existing turn, never a second copy of its history.
  // A newly received answer always wins. Reopening Quick Access resumes the task.
  const [reading,setReading]=useState(false);
  useEffect(()=>{
    if (!qamVisible) setReading(false);
    else if (chat.freshAnswer) setReading(true);
  },[qamVisible,chat.freshAnswer]);
  useEffect(()=>setReading(false),[chat.gameKey]);
  const [typeLabel,latestLabel,currentLabel,signLabel]=playingLabels[getLocale()];
  const marked = lastMarkedAnswer(chat);
  const asked = lastQuestion(chat);
  const earlier = Math.max(0, chat.history.filter((turn) => turn.role === "user").length - 1);
  const q = chat.quota;
  // The questions left, as one count (the top card's chip).
  const leftN: number | null = bal.pro !== null || bal.fast !== null ? (bal.pro ?? 0) + (bal.fast ?? 0) : typeof q?.left === "number" ? q.left : null;
  // Answer-first: once there's a question in flight, an answer or a problem, it sits right under Help me here.
  const showAnswerSection = chat.busy || !!answer || !!chat.error || !!chat.notice || !!chat.screenshotNote;
  const canRetry = !!chat.error && !chat.busy && !chat.limitReached && !!chat.pending;

  // The header's second line: place · story beat · collected · next questions.
  const points = last?.turn.points ?? [];
  // (No "n/m collected": markers aren't ticked any more, Nov 20 2026.)
  const collected = null;
  const nextTopUp = questionsLine(chat.quota, t, Date.now()) ? TOPUP : null;
  // (The questions left are in the chip; the countdown shows when they run out.)
  const here = game && !game.ask && game.key===chat.gameKey ? last?.turn.place || lastPlace(game.name) : null;
  const subParts = (game ? [here || t("card.askScreen"), last?.turn.place ? last?.turn.story : null, collected] : [t("card.askAnything"), collected])
    .filter((s): s is string => !!s);
  // The quest log (opened with the Q): the latest answer that has one.
  const logTurn = focusedTurn(chat.history);
  // Next turn (a fight): a fresh screenshot and a short question for whoever acts now; its answer replaces the plan.
  const canNextTurn = !!ps?.tools.gamescopectl && !!game;
  const nextTurn = () => submit(t("log.nextTurnQ"), { shot: true });
  // Speak (owner, Nov 20 2026, as the desktop's voice): press A (or tap) and talk; it sends with a screenshot by itself
  // once you stop talking (main.py VoiceEnd), or press again to send sooner. Holding A and letting go still sends then.
  // The listening lives in askVoice.ts so it carries on, and asks, with the menu closed (owner, Dec 4 2026).
  const voice = useAskVoice();
  const talking = voice.listening;
  const talkError = voice.error === "nothing" ? t("talk.nothing") : voice.error;
  setAskSender((audio) => void submit(t("talk.voice"), { audio, shot: true }));
  // Steam also sends a click when A comes back up: a click right after a gamepad press isn't a touch tap.
  const lastPadAt = useRef(0);
  const padDownAt = useRef(0);
  const talkStart = () => {
    if (talking || chat.busy || !ps) return;
    void askVoicePress(t("talk.failed"));
  };
  const talkEnd = () => void askVoiceSend(t("talk.failed"));
  const canTalk = !!ps?.tools.recorder;
  const askQuick = (id: QuickId) => submit(t(quickLabelKey(id)), { quick: id, ...(id === "where" ? { shot: true } : {}) });
  // The chips that fit (as in the desktop app): starters before an answer, two follow-ups after it ("Show me where on
  // screen" needs an answer about a screenshot and a fresh screenshot of the game now).
  const chips = quickChips({ noGame: !game && !chat.history.length, asked: canFollow, combat: !!last?.turn.combat, canShowWhere: canNextTurn && !!last?.turn.sawShot && !last.turn.precision });
  const tab = browser.tab;
  const firstAsk = ONE_TAB && chat.history.length === 0 && !chat.busy;
  const starterGame = game && !game.ask && !game.stream && game.key === chat.gameKey ? game : null;
  useEffect(() => setMoreOpen(false), [chat.gameKey, firstAsk]);

  // ---- Header: the game, where you are, and the questions left (one card, two lines) ----
  const canReadStep = !!(ONE_TAB && tab==="companion" && qamVisible && logTurn?.current && answer
    && !chat.busy && !chat.error && !chat.pending && !last?.turn.collapsed
    && !chat.notice && !chat.screenshotNote && !chat.limitReached);
  const showStep = canReadStep && !chat.freshAnswer && !reading;
  const header = (
    <PanelSectionRow>
      <div className="qc-head">
        <div className="qc-landscape" data-reading={tab==="companion" && !showStep && showAnswerSection ? "" : undefined} data-place={here ? "" : undefined}>
        {qamVisible && <GameArt key={game?.key} game={game} place={here} />}
        <div className="qc-head-text">
          <div className="qc-head-game">{game?.ask ? t("game.whichGame") : game ? game.name : t("card.noGame")}</div>
          <div className="qc-head-sub">
            {subParts.map((part, i) => (
              <span key={i}>
                {i > 0 && <span className="qc-strip-sep">·</span>}
                {part}
              </span>
            ))}
          </div>
        </div>
        </div>
        <Focusable className="qc-head-actions" flow-children="horizontal">
          <DialogButton className="qc-log-toggle" aria-label={t("tab.log")} aria-expanded={tab === "log"}
            onOKActionDescription={t("tab.log")} onClick={toggleQuestLog}>
            <Logo size={25} />
            <span>{t("tab.log")}</span>
          </DialogButton>
          {/* The questions left (owner, Nov 24 2026, Deck audit): the one count on the panel, and the way into Premium. Pressed,
              it shows when more arrive and, off Premium, the Premium QR code (Subscribe was a button beside Help me here). */}
          <DialogButton className={`qc-chip qc-chip-btn${q?.isPremium ? " qc-chip-gold" : ""}${leftN === 0 ? " qc-chip-out" : ""}`} disabled={!q} onClick={() => setShowSub((v) => !v)} aria-expanded={showSub}>
            {tab === "talk" && talkState.left !== null ? t("talkt.chip", { n: talkState.left }) : !q ? t("card.checking") : t("status.left", { n: leftN ?? "?" })}
            <span className="qc-chip-caret" aria-hidden="true">{showSub ? "▾" : "▸"}</span>
          </DialogButton>
          {ps && !ps.linked ? (
            <DialogButton className="qc-cta" aria-label={t("signin.both")} onClick={() => setShowLink(v=>!v)} aria-expanded={showLink}>{signLabel}</DialogButton>
          ) : ps?.linked && q && !q.isPremium ? (
            <DialogButton className="qc-cta" onClick={() => setShowSub(v=>!v)} aria-expanded={showSub}>{t("premium.subscribe")}</DialogButton>
          ) : null}
        </Focusable>
      </div>
    </PanelSectionRow>
  );

  // ---- Working on it: what's happening, how long it usually takes; scrolled into view and focused ----
  const workingRow = chat.busy && (
    <PanelSectionRow>
      <div className="qc-working-wrap">
        {chat.pending && (
          <div className="qc-asked">
            <b>{t("answer.asked")}</b> {chat.pending}
          </div>
        )}
        <Working shot={working.shot} model={working.model} />
      </div>
    </PanelSectionRow>
  );

  // ---- The answer (newest first), its picture or video, then votes, sources and the full answer on one row ----
  const answerRows = showAnswerSection && (
    <>
      {workingRow}
      {chat.notice && (
        <PanelSectionRow>
          <div className="qc-note qc-warn">{chat.notice}</div>
        </PanelSectionRow>
      )}
      {chat.screenshotNote && (
        <PanelSectionRow>
          <div className="qc-note qc-muted">
            {chat.screenshotNote} {t("answer.withoutShot")}
          </div>
        </PanelSectionRow>
      )}
      {chat.error && !chat.busy && (
        <PanelSectionRow>
          <div className="qc-error-row">
            {chat.pending && (
              <div className="qc-asked">
                <b>{t("answer.asked")}</b> {chat.pending}
              </div>
            )}
            {/* Takes over focus from the working row, so Retry is one press down. */}
            <Focusable className={chat.limitReached ? "qc-block qc-note qc-warn" : "qc-block qc-note qc-err"} focusClassName="qc-focused" noFocusRing autoFocus>
              {chat.error}
            </Focusable>
            {canRetry && <DialogButton onClick={() => submit(chat.pending ?? "",lastOptions.current?.key===chat.gameKey&&lastOptions.current.q===chat.pending?lastOptions.current.opts:{})}>{t("ask.retry")}</DialogButton>}
          </div>
        </PanelSectionRow>
      )}
      {chat.limitReached && nextTopUp && (
        <PanelSectionRow>
          <div className="qc-note qc-muted"><TopUp quota={chat.quota} /></div>
        </PanelSectionRow>
      )}
      {/* Out of questions: Get Premium, a QR code to buy it on a phone (the Deck can't take payments). */}
      {chat.limitReached && !chat.signInNudge && !q?.isPremium && <PremiumQR linked={!!ps?.linked} />}
      {answer && last && !chat.busy && !canRetry && (
        <>
          {asked && (
            <PanelSectionRow>
              <div className="qc-asked">
                <b>{t("answer.asked")}</b> {asked}
              </div>
            </PanelSectionRow>
          )}
          {!last.turn.collapsed&&last.turn.pointMiss&&<PanelSectionRow><div className="qc-note">{t('spot.noMatch')}</div></PanelSectionRow>}
          {!last.turn.collapsed&&last.turn.shot&&last.turn.precision&&<PanelSectionRow><Shot key={last.turn.visualId} Button={DialogButton} title={t('shot.alt')} frame={{image:last.turn.shot,targets:last.turn.precision}}/></PanelSectionRow>}
          <PanelSectionRow>
            {/* A short page at a time. Full answer keeps its uninterrupted layout. */}
            {last.turn.collapsed ? (
              <ReportedNote turnIndex={last.index} />
            ) : (
              <div className="qc-answer" key={`${chat.gameKey}:${last.turn.visualId || last.index}`}>
                <AnswerBlocks paged text={answer} autoFocusFirst={chat.freshAnswer} />
                {/* Which model answered (owner, Nov 22 2026: e.g. "Gemini 4 Hydrogen (medium)"), under the answer as on the
                    desktop (Nov 24 2026). */}
                {modelLabel(last.turn.model) && <div className="qc-answer-kind qc-muted qc-answer-kind-end">{modelLabel(last.turn.model)}</div>}
              </div>
            )}
          </PanelSectionRow>
          {!last.turn.collapsed && (
            <PanelSectionRow>
              <Focusable className="qc-reader-row" flow-children="horizontal">
                <DialogButton className="qc-mini-btn" onClick={() => openPage(ANSWER_ROUTE)}>
                  {last.turn.sourceLinks?.length ? t("answer.fullSources", { n: last.turn.sourceLinks.length }) : t("answer.full")}
                </DialogButton>
                {/* Read aloud / Keep reading / Stop (owner, Dec 4 2026, as the desktop's card and its Keep reading). */}
                {(() => {
                  const r = askReading();
                  const mine = r.id === (last.turn.visualId || `a${last.index}`);
                  if (mine && r.reading) return <DialogButton className="qc-mini-btn qc-read-btn" onClick={() => stopVoice()}>■ {t("answer.stopReading")}</DialogButton>;
                  if (mine && r.more) return <DialogButton className="qc-mini-btn qc-read-btn" onClick={() => readMore(ps?.settings.mode === "roleplay")}>🔊 {t("answer.keepReading")}</DialogButton>;
                  return <DialogButton className="qc-mini-btn qc-read-btn" onClick={() => readAnswer(last.turn.visualId || `a${last.index}`, last.turn.text, game?.name || fallbackGameName(getChat().gameKey), true, ps?.settings.mode === "roleplay")}>🔊 {t("answer.readAloud")}</DialogButton>;
                })()}
              </Focusable>
            </PanelSectionRow>
          )}
          {marked && (
            <PanelSectionRow>
              {/* The AI marked spots on the screenshot: they're drawn on it in the full answer. */}
              <ButtonItem layout="below" onClick={() => openPage(ANSWER_ROUTE)}>
                📍 {t(marked.points!.length === 1 ? "shot.marked1" : "shot.markedN", { n: marked.points!.length })}
              </ButtonItem>
            </PanelSectionRow>
          )}
          {/* Its drawing (drawn answers): first, when there is one. */}
          {!last.turn.collapsed && last.turn.drawn && !last.turn.drawnHidden && (
            <PanelSectionRow>
              <DeckDrawn drawn={last.turn.drawn} onWrong={() => hideDrawn(last.index)} />
            </PanelSectionRow>
          )}
          {/* Its picture or video: it arrives a few seconds after the answer. */}
          {!last.turn.collapsed && last.turn.visual && !last.turn.visualHidden && (
            <PanelSectionRow>
              <DeckVisual compact visual={last.turn.visual} visualRef={last.turn.visualRef} onWrong={() => hideVisual(last.index)} />
            </PanelSectionRow>
          )}
          {!last.turn.collapsed && (
            <PanelSectionRow>
              <Focusable className="qc-mini" flow-children="horizontal">
                <VoteButtons info={{ turn: last.turn, turnIndex: last.index, question: asked ?? "", game: game?.name ?? "" }} />
                {/* A quick reply (one question tab, Dec 13 2026): its question asked properly, for the whole answer. */}
                {last.turn.chat && asked && asked !== "Voice message" && (
                  <DialogButton className="qc-mini-btn" disabled={chat.busy} onClick={() => void submit(asked, { shot: true, noChat: true })}>
                    {t("one.answerInFull")}
                  </DialogButton>
                )}
                {/* (Report this answer is on the full answer page: owner, Nov 24 2026, Deck audit, one row less here.) */}
              </Focusable>
            </PanelSectionRow>
          )}
          {points.length > 0 && (
            <PanelSectionRow>
              <PointChecklist turn={last.turn} turnIndex={last.index} />
            </PanelSectionRow>
          )}
          {/* What the guide marks missable in the place this answer is about, not ticked yet (no question used). */}
          {game?.name && last.turn.place && <MissablesHere game={game.name} place={last.turn.place} row />}
          {earlier > 0 && (
            <PanelSectionRow>
              <div className="qc-note qc-muted">{t(earlier === 1 ? "answer.earlier1" : "answer.earlierN", { n: earlier })}</div>
            </PanelSectionRow>
          )}
        </>
      )}
      {chat.signInNudge && !chat.busy && <SignInNudge onLinked={refreshState} />}
    </>
  );

  // ---- The question box: quick questions, talk, type, Pro / Fast ----
  // Speak first, then the quick questions in one row ending in More..., then typing (owner, Nov 24 2026, Deck audit: on
  // a controller every row is a press; talking is the main way to ask on a Deck).
  const pick=(name:string)=>{setChoice(null);setCollectionGame(chat.gameKey,name,askedFor);};
  const resume=(f:Focus,shot=false)=>{
    if(choice&&choice.key===getChat().gameKey)void submit(choice.q,{...choice.opts,shot,focus:{...choice.opts.focus,...f}});
  };
  const quickRow = choice&&choice.key===chat.gameKey ? (
    <PanelSectionRow>
      <Focusable className="qc-suggest" flow-children="vertical">
        <strong>{choice.titles?labels.game:labels.where}</strong>
        {choice.titles?.length ? choice.titles.map(name=><DialogButton key={name} className="qc-sug" onClick={()=>pick(name)}>{name}</DialogButton>):
          <DialogButton className="qc-sug" onClick={()=>openTyping({title:choice.titles?labels.game:labels.where,
            label:choice.titles?labels.game:labels.hint,sendLabel:t("ask.button"),onSend:text=>{
              const v=text.trim().slice(0,80);if(v){if(choice.titles)pick(v);else resume({area:v});}
            }})}>{choice.titles?labels.game:labels.hint}</DialogButton>}
        {!choice.titles&&choice.capture&&<DialogButton className="qc-sug" onClick={()=>resume({},true)}>{labels.photo}</DialogButton>}
        {!choice.titles&&<DialogButton className="qc-sug" onClick={()=>resume({generalAdvice:true})}>{labels.general}</DialogButton>}
        <DialogButton className="qc-sug" onClick={()=>setChoice(null)}>{labels.cancel}</DialogButton>
      </Focusable>
    </PanelSectionRow>
  ) : (
    <>
      {/* Quick questions as a calm list of suggestions, not a grid of grey boxes (owner, Dec 4 2026: "a bunch of cramped
          together buttons. The grey buttons especially seem amateurish"). */}
      <PanelSectionRow>
        <Focusable className="qc-suggest" flow-children="vertical">
          {installment&&<DialogButton className="qc-sug" disabled={chat.busy} onClick={()=>setCollectionGame(chat.gameKey,null,null)}>{installment} ×</DialogButton>}
          {firstAsk && <FirstAsk key={chat.gameKey} game={starterGame} noGame={!game} gameKey={chat.gameKey} ready={!!ps}
            more={moreOpen ? [...chips.shown.slice(starterGame ? 0 : 2), ...chips.extra] : []}
            onSend={(text, quick) => void submit(text, { quick })} />}
          {!firstAsk && chips.shown.slice(0, chips.extra.length > 0 ? 2 : 3).map((id) => (
            <DialogButton key={id} className="qc-sug" disabled={chat.busy || !ps} onClick={() => askQuick(id)}>
              <FaRegCommentDots className="qc-sug-icon" aria-hidden="true" />
              <span className="qc-sug-text">{t(quickLabelKey(id))}</span>
              <FaChevronRight className="qc-sug-go" aria-hidden="true" />
            </DialogButton>
          ))}
          {!firstAsk && moreOpen && chips.extra.length > 0 && [...chips.shown.slice(2), ...chips.extra].map((id) => (
            <DialogButton key={id} className="qc-sug" disabled={chat.busy || !ps} onClick={() => { setMoreOpen(false); askQuick(id); }}>
              <FaRegCommentDots className="qc-sug-icon" aria-hidden="true" />
              <span className="qc-sug-text">{t(quickLabelKey(id))}</span>
              <FaChevronRight className="qc-sug-go" aria-hidden="true" />
            </DialogButton>
          ))}
          {/* A collection: say which game it is, if you like (under the questions: none of them waits for it). */}
          {!installment && starterGame && collection(starterGame.name, starterGame.appId) && (
            <DialogButton className="qc-sug" disabled={chat.busy || !ps}
              onClick={() => setChoice({ key: chat.gameKey, q: "", opts: {}, titles: installments(starterGame.name, starterGame.appId), capture: false })}>
              {labels.game}
            </DialogButton>
          )}
          {chips.extra.length > 0 && (
            <DialogButton className="qc-sug qc-sug-quiet" disabled={chat.busy || !ps} onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen}>
              <span className="qc-sug-text">{moreOpen ? t("more.less") : t("more.button")}</span>
              {moreOpen ? <FaChevronUp className="qc-sug-go" aria-hidden="true" /> : <FaChevronDown className="qc-sug-go" aria-hidden="true" />}
            </DialogButton>
          )}
        </Focusable>
      </PanelSectionRow>
    </>
  );
  // Speak sits at the top of Ask, purple (owner, Dec 4 2026: "The speak button there should also always be on top so
  // players can see it and not be grey but purple so it stands out").
  const typeButton = (
    <DialogButton className="qc-sug qc-sug-type" disabled={chat.busy || !ps}
      aria-label={answer ? t("ask.typeFollowup") : t("ask.typeBtn")}
      onClick={() => openTyping({ title: t("ask.typeTitle"), label: answer ? t("ask.followup") : t("ask.typeLabel"), sendLabel: t("ask.button"), onSend: (text) => void submit(text) })}>
      <FaKeyboard className="qc-sug-icon" aria-hidden="true" />
      <span>{typeLabel}</span>
    </DialogButton>
  );
  const speakRow = (
    <PanelSection>
      <PanelSectionRow>
        <Focusable className="qc-play-controls" flow-children="horizontal">
          {canTalk && <DialogButton
            disabled={chat.busy || !ps}
            onButtonDown={(e: any) => {
              if (e?.detail?.button !== GamepadButton.OK) return;
              lastPadAt.current = Date.now();
              padDownAt.current = Date.now();
              // Pressed again while listening: send now.
              if (talking) talkEnd();
              else talkStart();
            }}
            onButtonUp={(e: any) => {
              if (e?.detail?.button !== GamepadButton.OK) return;
              lastPadAt.current = Date.now();
              // Held while speaking, then let go: send then. A quick press keeps listening until you stop talking.
              if (talking && Date.now() - padDownAt.current >= 700) talkEnd();
            }}
            onClick={() => {
              if (Date.now() - lastPadAt.current < 800) return;
              if (talking) talkEnd();
              else talkStart();
            }}
            className={`qc-speak${talking ? " qc-talking" : ""}${!showAnswerSection ? " qc-speak-hero" : ""}`}
          >
            {/* Nothing asked yet: a big inviting card (as Talk's mic); after an answer, a slim bar above it. */}
            <span className="qc-speak-dot" aria-hidden="true"><FaMicrophone /></span>
            <span className="qc-speak-text">
              <span className="qc-speak-big">{talking ? t("talk.listening") : t("talk.button")}</span>
              {!showAnswerSection && !talking && <span className="qc-speak-sub">{t("talkt.pressSub")}</span>}
            </span>
          </DialogButton>}
          {typeButton}
        </Focusable>
          {talkError && <div className="qc-note qc-muted" style={{ marginTop: 4 }}>{talkError}</div>}
      </PanelSectionRow>
    </PanelSection>
  );
  const composer = (
    <PanelSection>
      {quickRow}
      {/* (The questions-left row went into the top card's chip, Nov 24 2026.) */}
      {modelNote && (
        <PanelSectionRow>
          <div className="qc-note qc-meter-note" style={{ marginTop: 4 }}>{modelNote}</div>
        </PanelSectionRow>
      )}
      {/* Typing in its own dialog (Dec 1 2026: letters typed on the touch keyboard went missing in the panel). */}
      {!ONE_TAB && tab==="talk" && <PanelSectionRow>{typeButton}</PanelSectionRow>}
    </PanelSection>
  );

  // ---- The Quick tab (was Talk; second since Dec 7 2026, Full first): talk to the game's narrator; Full answer (was Go
  // deeper) asks again in Full ----
  const talkGame = game && !game.ask ? { name: game.name, appId: game.appId } : (() => {
    const name = fallbackGameName(chat.gameKey);
    return name ? { name, appId: 0 } : null;
  })();
  // Talk sees the screen while a game runs (owner, Dec 1 2026; the server reads it when the words are about it).
  const talkScreen = !!ps && !!ps.settings.include_screenshot && !!ps.tools.gamescopectl && !!game && !game.ask;
  // Go deeper: the Talk question asked again as a full answer in Ask (the button, X, or saying "tell me more").
  const goDeeper = (question: string) => { setTab("companion"); void submit(question, { shot: true }); };
  const talkCtx = { gameKey: chat.gameKey, game: talkGame, place: talkGame ? lastPlace(talkGame.name) : null, language: aiLanguageName(), timeZone: deviceTimeZone(), screen: talkScreen, onDeeper: goDeeper };
  // "Previously on…" at the top of Talk (where the Deck opens) and of Ask.
  const prevRow = (storyOn || prev) && game?.name && (
    <PanelSectionRow>
      {!prev || prev.key !== getChat().gameKey ? (
        <DialogButton className="qc-mini-btn" onClick={() => void pressPrev()}>{t("prev.button")}</DialogButton>
      ) : (
        <Focusable className="qc-recap" flow-children="vertical">
          <div className="qc-recap-head">{t("prev.title", { game: game.name })}</div>
          {prev.busy ? <div className="qc-note qc-muted">{t("prev.writing")}</div> : prev.recap ? <div className="qc-recap-text">{prev.recap}</div> : <div className="qc-note qc-muted">{prev.note}</div>}
          {!prev.busy && (
            <Focusable style={{ display: "flex", gap: 6, marginTop: 6 }} flow-children="horizontal">
              {prev.recap && (
                <DialogButton className="qc-mini-btn" onClick={() => {
                  if (prevReading) { stopVoice(); setPrevReading(false); }
                  else if (readRecapAloud(game.name, prev.recap, true, () => setPrevReading(false))) setPrevReading(true);
                }}>{prevReading ? t("prev.stop") : t("prev.read")}</DialogButton>
              )}
              <DialogButton className="qc-mini-btn" onClick={closePrev}>{t("recap.gotIt")}</DialogButton>
            </Focusable>
          )}
        </Focusable>
      )}
    </PanelSectionRow>
  );
  const talkTab = (
    <>
    {prevRow && <PanelSection>{prevRow}</PanelSection>}
    <TalkTab
      ctx={talkCtx}
      ready={!!ps}
      canListen={canTalk}
      onDeeper={goDeeper}
    />
    {/* The same action bar as Ask's (owner, Dec 1 2026: "add a settings bar to the talk tab as well"). */}
    <PanelSection>
      <PanelSectionRow>
        <Focusable className="qc-actions qc-ghostbar" flow-children="horizontal">
          {talkState.msgs.length > 0 && (
            <DialogButton disabled={talkState.phase === "thinking"} onClick={() => clearTalk()}>
              <FaPlus size={11} />
              {t("btn.new")}
            </DialogButton>
          )}
          <DialogButton onClick={() => openPage(SETTINGS_ROUTE)}>
            <FaCog size={12} />
            {t("btn.settings")}
          </DialogButton>
        </Focusable>
      </PanelSectionRow>
    </PanelSection>
    </>
  );

  // ---- The quest log ----
  // One subscription for the entire panel. Changing tabs never spends another ticket.
  const areaLog = useDeckFacts(game?.name || "", game ? lastPlace(game.name) : null, !!(qamVisible && game && !game.ask), game?.appId || 0);
  const [areaOpen,setAreaOpen] = useState(false);
  useEffect(()=>setAreaOpen(false),[areaLog.at,chat.gameKey,logTurn?.turn.visualId,logTurn?.turn.at,tab]);
  const focusText = logTurn?.current ? logTurn.current.text+' '+(logTurn.current.detail||'') : '';
  const currentStep=logTurn?.current ? logTurn.turn.steps?.[Number(logTurn.current.id)] : undefined;
  const showingLog=qamVisible && (showStep || tab==="log");
  const icon=useStepIcon(!!(showingLog && !areaOpen && game && !game.ask),
    JSON.stringify([chat.gameKey,logTurn?.turn.visualId,logTurn?.current?.id]),game?.name||"",game?.appId||0,
    currentStep?.pick,areaLog.facts?.worth?.gear,stepIcon);
  const currentGear=actionGear(currentStep,areaLog.facts?.worth?.gear||[],icon?.card);
  const focusedItem=showingLog && game && !areaOpen && logTurn?.current && <DeckFacts key={areaLog.at+logTurn.current.id} scope={game.key} {...areaLog} focusStep={currentStep?.text || focusText}
        facts={{ok:true,key:areaLog.facts?.key||icon?.key,slug:areaLog.facts?.slug||"action",
          worth:{gear:currentGear,people:[],quests:[],todo:[]}}}/>;
  let iconInDetails=false;
  const media = (()=>{
    if (!showingLog || !logTurn?.current || areaOpen) return null;
    const {turn,index,current}=logTurn;
    const currentVisual=actionVisual(turn.visual,turn.steps,Number(current.id));
    const picked=focusMedia(focusText,{...turn,visual:currentVisual},isChecking(turn.checkId)?undefined:turn.shot,turn.steps?.filter(s=>s.kind!=="warning").length===1);
    const key=JSON.stringify([turn.visualId,turn.at,index,current.id]);
    if (picked?.kind==="spot") return <TargetShot key={key} Button={DialogButton} src={picked.shot} point={picked.point} alt={t("shot.alt")}/>;
    if (picked?.kind==="drawn" && turn.drawn) return <DeckDrawn key={key} drawn={turn.drawn} onWrong={()=>{if(getChat().history[index]?.drawn===turn.drawn) hideDrawn(index)}}/>;
    iconInDetails = picked?.kind==="visual" && currentVisual?.kind==="picture"
      && sameStepIcon(currentStep?.text || focusText,currentGear,currentVisual.url);
    if (picked?.kind==="visual" && currentVisual) return <>
      <DeckVisual key={key} compact={currentVisual.kind==="video"} visual={currentVisual}
      visualRef={turn.visualRef} onWrong={()=>{if(getChat().history[index]?.visual===turn.visual) hideVisual(index)}}/></>;
    return null;
  })();
  const beside = currentStep && logTurn && actionVisual(logTurn.turn.visual,logTurn.turn.steps,Number(logTurn.current?.id))?.kind==="video"
    && besideVideo(currentStep,currentGear);
  const logTab = (
    <PanelSection>
      <style>{focusCss}</style>
      {tab==="log" && <CompanionStatus status={sync.status}/>}
      {logTurn ? (
        <PanelSectionRow>
          <QuestLog detailMedia={iconInDetails ? media : undefined} item={!media || beside || iconInDetails ? focusedItem : null} busy={chat.busy} change={sync.change} people={areaLog.facts?.worth?.people} ask={initial=>openTyping({initial,title:t("ask.typeTitle"),label:t("ask.followup"),sendLabel:t("ask.button"),
            onSend:text=>{setTab("companion");void submit(text);}})} key={`${chat.gameKey}:${logTurn.turn.visualId || logTurn.index}`} turn={logTurn.turn} turnIndex={logTurn.index} onNextTurn={canNextTurn ? nextTurn : undefined} nextTurnDisabled={chat.busy || !ps} />
        </PanelSectionRow>
      ) : (
        <PanelSectionRow>
          <div className="qc-empty">{t("log.empty")}</div>
        </PanelSectionRow>
      )}
      {media && !iconInDetails && <PanelSectionRow>{media}</PanelSectionRow>}
      {game && (areaLog.facts || areaLog.finding || (!game.ask && game.appId>0)) && <PanelSectionRow>
        <AreaButton playing Button={DialogButton} locale={getLocale()} open={areaOpen} place={lastPlace(game.name) || undefined} toggle={()=>setAreaOpen(!areaOpen)}/>
      </PanelSectionRow>}
      {game && areaOpen && <DeckFacts key={areaLog.at} scope={game.key} {...areaLog} />}
      {!logTurn?.current && <PanelSectionRow>
        <DialogButton className="qc-sug" disabled={chat.busy || !ps} onClick={() => openTyping({initial:t(quickLabelKey("next")),title:t("ask.typeTitle"),label:t("ask.followup"),sendLabel:t("ask.button"),
          onSend:text=>{setTab("companion");void submit(text);}})}>
          <FaRegCommentDots className="qc-sug-icon" aria-hidden="true" />
          <span className="qc-sug-text">{t(quickLabelKey("next" as QuickId))}</span>
          <FaChevronRight className="qc-sug-go" aria-hidden="true" />
        </DialogButton>
      </PanelSectionRow>}
      {/* Achievement help for any Steam game (owner, Dec 2 2026): the list, what's unlocked here, how to get each. */}
      {areaOpen && game && !game.ask && game.appId > 0 && (
        <DeckAchievements appId={game.appId} game={game.name} onAsk={(text) => { setTab("companion"); void submit(text); }} />
      )}
    </PanelSection>
  );

  return (
    <>
      <ThemeStyle />

      <PanelSection>
        {header}
        {/* Front and center (owner, Dec 4 2026: "Guests need front and center on all apps a button to sign up and sign in
            and people who have signed in and not subscribed need a subscribe button"): beside the Q in the header. */}
        {showLink && ps && !ps.linked && (
          <LinkView
            autoStart
            onLinked={async () => {
              await refreshState();
              await refreshQuota();
              setShowLink(false);
            }}
          />
        )}
        {switchedTo && (
          <PanelSectionRow>
            <div className="qc-game-note" role="status">✓ {t("game.switched", { game: switchedTo })}</div>
          </PanelSectionRow>
        )}
        {pendingSwitch && game && !game.ask && (
          <PanelSectionRow>
            <Focusable className="qc-game-note qc-game-switch" flow-children="horizontal">
              <span>▶ {t("game.playing", { game: game.name })}</span>
              <DialogButton className="qc-game-btn" onClick={() => switchTo(pendingSwitch)}>{t("game.switch")}</DialogButton>
            </Focusable>
          </PanelSectionRow>
        )}
        {game?.ask && (
          <PanelSectionRow>
            <div className="qc-game-ask">
              <div className="qc-game-ask-q">{t("game.whichGameIn", { emulator: game.ask.emulator })}</div>
              <TextField value={whichName} onChange={(e) => setWhichName(e.target.value)} label={t("game.namePlaceholder")} />
              <Focusable className="qc-game-ask-row" flow-children="horizontal">
                <DialogButton disabled={!whichName.trim()} onClick={() => void answerWhich(whichName.trim())}>{t("game.save")}</DialogButton>
                <DialogButton onClick={() => void answerWhich("")}>{t("game.notGame")}</DialogButton>
              </Focusable>
            </div>
          </PanelSectionRow>
        )}
        {/* A free trial's last day: it ends tomorrow, then $4.99/month. */}
        <TrialEndsNote trialEnd={q?.trialEnd} />
        {update && <PanelSectionRow><UpdateNotice /></PanelSectionRow>}
        {backendDown && (
          <PanelSectionRow>
            <div className="qc-note qc-err">{t("backend.down")}</div>
          </PanelSectionRow>
        )}
        {showSub && q && (
          <PanelSectionRow>
            <div className="qc-chip-card">
              {/* The count with when more arrive ("6 questions left · in 5:25"), or just the count. */}
              {nextTopUp ? <div className="qc-note"><TopUp quota={chat.quota} /></div> : <AnswerMeter quota={chat.quota} />}
            </div>
          </PanelSectionRow>
        )}
        {showSub && q && !q.isPremium && <PremiumQR linked={!!ps?.linked} startOpen />}
        <PanelSectionRow>
          <Focusable className="qc-tabs" flow-children="horizontal">
            {/* Full first, then Quick (owner, Dec 7 2026: Talk is now Quick and Ask is now Full, as the desktop and web app). */}
            {/* (One question tab, Dec 13 2026: Ask, Quest log, Guides.) */}
            {(ONE_TAB ? [["companion", t("tab.one")], ["browser", t("tab.guides")]] as const : [["companion", t("tab.ask")], ["talk", t("tab.talk")], ["browser", t("tab.guides")]] as const).map(([id, label]) => (
              <DialogButton key={id} aria-pressed={tab === id} className={tab === id ? "qc-tab qc-tab-active" : "qc-tab"} onClick={() => setTab(id)}>
                {label}
              </DialogButton>
            ))}
          </Focusable>
        </PanelSectionRow>
        {/* What each mode gives, always under the tabs (players stayed in Quick and never found the full answer). */}
        {!ONE_TAB && (tab === "talk" || tab === "companion") && (
          <PanelSectionRow>
            <div className="qc-mode-line">{t(tab === "talk" ? "modeline.quick" : "modeline.full")}</div>
          </PanelSectionRow>
        )}
      </PanelSection>

      {tab === "talk" && !ONE_TAB ? (
        talkTab
      ) : tab === "browser" ? (
        <BrowserTab />
      ) : tab === "log" ? (
        logTab
      ) : (
        <>
          {/* A new answer scrolls here: Speak stays in view with the answer under it (owner, Dec 4 2026). */}
          <div ref={answerTop} />
          {speakRow}
          {canReadStep &&
            <PanelSectionRow><DialogButton className="qc-play-switch" aria-expanded={!showStep} onClick={()=>setReading(showStep)}>
              <span>{showStep ? latestLabel : currentLabel}</span><FaChevronRight size={11}/>
            </DialogButton></PanelSectionRow>}
          {showStep && logTab}
          {ps && <PanelSectionRow>
            <Focusable flow-children="horizontal" className="qc-reader-row qc-voice">
              {(["standard", "roleplay"] as const).map(mode => (
                <DialogButton key={mode} aria-pressed={ps.settings.mode === mode} aria-disabled={savingMode || chat.busy}
                  className="qc-mini-btn" onClick={() => void chooseMode(mode)}>
                  {ps.settings.mode === mode ? "✓ " : ""}{t(mode === "roleplay" ? "talkt.immersive" : "mode.standard")}
                </DialogButton>
              ))}
            </Focusable>
            {modeFailed && <div role="alert">{t("settings.failed", { error: t("settings.style") })}</div>}
          </PanelSectionRow>}
          <PanelSection>
            {/* (Help me here moved to the Talk tab, Dec 1 2026; its note lands here in Ask.) */}
            {prevRow}
            {recap && recap.key === getChat().gameKey && (
              <PanelSectionRow>
                <Focusable className="qc-recap" flow-children="vertical">
                  <div className="qc-recap-head">{t("recap.question")}{agoText(Date.now() - recap.recap.at, t) ? ` · ${t("recap.lastPlayed", { when: agoText(Date.now() - recap.recap.at, t) })}` : ""}</div>
                  {recap.recap.place && <div className="qc-recap-place">{recap.recap.place}</div>}
                  {recap.recap.title && <div className="qc-recap-title">{recap.recap.title}</div>}

                  {recap.recap.lastAsked && <div className="qc-recap-asked">{t("recap.lastAsked", { q: recap.recap.lastAsked })}</div>}
                  <DialogButton className="qc-mini-btn" style={{ marginTop: 6 }} onClick={closeRecap}>{t("recap.gotIt")}</DialogButton>
                </Focusable>
              </PanelSectionRow>
            )}
            {/* Nothing asked yet: what Full gives (owner, Dec 7 2026). */}
            {!firstAsk && !showAnswerSection && !(recap && recap.key === getChat().gameKey) && (
              <PanelSectionRow>
                <div className="qc-empty qc-mode-empty">
                  <div className="qc-mode-empty-title">{t("ask.emptyTitle")}</div>
                  {t("ask.emptyBody")}
                </div>
              </PanelSectionRow>
            )}
            {!showStep && answerRows}
          </PanelSection>

          {composer}

          {!showStep && !logTurn?.current && (!!areaLog.facts?.worth || !!logTurn) && (
            <PanelSectionRow>
              <DialogButton className="qc-sug" onClick={() => setTab("log")}>
                <span className="qc-sug-text">{t("tab.log")}</span>
                <FaChevronRight className="qc-sug-go" aria-hidden="true" />
              </DialogButton>
            </PanelSectionRow>
          )}

          <PanelSection>
            <PanelSectionRow>
              <Focusable className="qc-actions qc-ghostbar" flow-children="horizontal">
                {chat.history.length > 0 && (
                  <>
                    <DialogButton onClick={() => openPage(ANSWER_ROUTE)}>
                      <FaComments size={12} />
                      {t("btn.conversation")}
                    </DialogButton>
                    <DialogButton disabled={chat.busy} onClick={() => resetConversation(getChat().gameKey)}>
                      <FaPlus size={11} />
                      {t("btn.new")}
                    </DialogButton>
                  </>
                )}
                <DialogButton onClick={() => openPage(SETTINGS_ROUTE)}>
                  <FaCog size={12} />
                  {t("btn.settings")}
                </DialogButton>
              </Focusable>
            </PanelSectionRow>
            {game && !game.ask && (delAsk === game.key ? (
              <PanelSectionRow>
                <Focusable className="qc-recap qc-del" flow-children="vertical">
                  <div className="qc-recap-head">{t("del.title")}</div>
                  <div className="qc-recap-asked" style={{ color: "#e4e1ee", fontSize: 13 }}>{t("del.body", { game: game.name })}</div>
                  <Focusable className="qc-del-row" flow-children="horizontal">
                    <DialogButton className="qc-mini-btn" disabled={delBusy} onClick={() => void deletePlay()}>{t("del.confirm")}</DialogButton>
                    <DialogButton className="qc-mini-btn" disabled={delBusy} onClick={() => setDelAsk(null)}>{t("del.keep")}</DialogButton>
                  </Focusable>
                </Focusable>
              </PanelSectionRow>
            ) : (
              <PanelSectionRow>
                {delNote && <div className="qc-recap-asked">{delNote}</div>}
                <DialogButton className="qc-mini-btn" disabled={chat.busy} onClick={() => { setDelNote(null); setDelAsk(game.key); }}>
                  <FaTrash size={10} style={{ marginRight: 6 }} />
                  {t("btn.deletePlay")}
                </DialogButton>
              </PanelSectionRow>
            ))}
          </PanelSection>
        </>
      )}
    </>
  );
}
