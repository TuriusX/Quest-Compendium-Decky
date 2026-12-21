import { useEffect, useState } from "react";
import { localScene, playingAssets } from "../playing";
import { gameArt } from "../api";
import type { RunningGame } from "../running";

/**
 * The game's box art in the top card (owner, Dec 4 2026: "make the current game part show the box art like the desktop
 * app does"). Steam games: the player's own library art when they set one, else Steam's portrait art, else its header.
 * Emulated and streamed games: the all-games search's cover (IGDB) by name. Pictures that don't load are skipped;
 * with none the card shows no picture.
 */
const steamBase = (appId: number) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}`;
const STEAM_MAX = 0x7fffffff;
const IGDB = /^(https:\/\/images\.igdb\.com\/igdb\/image\/upload\/)t_[a-z0-9_]+(\/[^/]+)$/i;

/** The player's own portrait art for a Steam app (set in Steam's library), when Steam offers it. */
function customCapsule(appId: number): string {
  try {
    const store = (window as any).appStore;
    const overview = store?.GetAppOverviewByAppID?.(appId);
    const urls = overview ? store?.GetCustomVerticalCapsuleURLs?.(overview) : null;
    return Array.isArray(urls) && typeof urls[0] === "string" ? urls[0] : "";
  } catch {
    return "";
  }
}

function steamPictures(appId: number): string[] {
  return [customCapsule(appId), `${steamBase(appId)}/library_600x900.jpg`, `${steamBase(appId)}/header.jpg`].filter(Boolean);
}

// Looked up once per name this session.
const byName = new Map<string, Promise<string[]>>();
function namePictures(name: string): Promise<string[]> {
  const k = name.toLowerCase();
  if (!byName.has(k)) {
    byName.set(
      k,
      gameArt(name)
        .then((r) => {
          if (!r?.ok) return [];
          const igdb = String(r.art || "").match(IGDB);
          const cover = igdb ? `${igdb[1]}t_cover_big_2x${igdb[2]}` : "";
          const id = Number(r.appId) || 0;
          return [cover, ...(id > 0 && id < 1e9 ? steamPictures(id).slice(1) : []), igdb ? "" : String(r.art || "")].filter(Boolean);
        })
        .catch(() => []),
    );
  }
  return byName.get(k)!;
}

export function GameArt({ game, place }: { game: RunningGame | null; place?: string|null }) {
  const scene = game && !game.ask ? localScene(game.appId,game.name,place) : undefined;
  const [failed,setFailed]=useState<string>();
  const local = scene && scene!==failed ? scene : undefined;
  const [list, setList] = useState<string[]>([]);
  const [i, setI] = useState(0);
  const key = game?.ask ? "" : game?.key || "";
  useEffect(() => {
    let alive = true;
    setI(0);
    if (local || !game || game.ask || !game.name) { setList([]); return; }
    if (game.appId > 0 && game.appId < STEAM_MAX) { setList(steamPictures(game.appId)); return; }
    setList([]);
    namePictures(game.name).then((l) => alive && setList(l));
    return () => {
      alive = false;
    };
  }, [key, game?.name,local]);
  if (local) return <img className="qc-scene" key={local} src={playingAssets+local} alt="" onError={()=>setFailed(local)}/>;
  const src = list[i];
  if (!src) return null;
  // A single static image. Keep custom artwork and the library fallback.
  return (
    <>
      <img className="qc-head-art" src={src} alt="" onError={() => setI((n) => n + 1)} />
    </>
  );
}
