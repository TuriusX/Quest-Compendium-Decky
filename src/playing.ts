// The plugin's static route works offline. Never load an image by a player-provided URL.
export const playingAssets = "http://127.0.0.1:1337/plugins/Quest%20Compendium/assets/";
export const playingLabels = {
  en: ["Type","Latest answer","Current step","Sign in"],
  es: ["Escribir","Última respuesta","Paso actual","Entrar"],
  pt: ["Digitar","Última resposta","Etapa atual","Entrar"],
  de: ["Tippen","Letzte Antwort","Aktueller Schritt","Anmelden"],
  fr: ["Écrire","Dernière réponse","Étape en cours","Connexion"],
  ru: ["Ввести","Последний ответ","Текущий шаг","Войти"],
  ja: ["入力","最新の回答","現在の手順","ログイン"],
  ko: ["입력","최근 답변","현재 단계","로그인"],
  zh: ["输入","最新回答","当前步骤","登录"],
};

const scenes: Record<string,string> = {
  "nautiloid":"bg.webp",
  "ravagedbeach":"ravaged-beach.webp",
  "overgrownruins":"overgrown-ruins.webp",
  "emeraldgrove":"emerald-grove.webp",
  "hollow":"hollow.webp",
  "druidgroveundergroundpassage":"druid-grove-underground-passage.webp",
  "sunlitwetlands":"sunlit-wetlands.webp",
  "putridbog":"putrid-bog.webp",
  "ancientabode":"ancient-abode.webp",
  "blightedvillage":"blighted-village.webp",
  "whisperingdepths":"whispering-depths.webp",
  "goblincamp":"goblin-camp.webp",
  "shatteredsanctum":"shattered-sanctum.webp",
  "defiledtemple":"defiled-temple.webp",
  "underdark":"underdark.webp",
  "seluniteoutpost":"sel-nite-outpost.webp",
  "decrepitvillage":"decrepit-village.webp",
  "arcanetower":"arcane-tower.webp",
  "grymforge":"grymforge.webp",
  "risenroad":"risen-road.webp",
  "tollhouse":"tollhouse.webp",
  "waukeensrest":"waukeens-rest.webp",
  "mountainpass":"mountain-pass.webp",
  "rosymornmonastery":"rosymorn-monastery.webp"
};
const key = (s:string) => s.normalize("NFD").toLowerCase().replace(/^the /,"").replace(/[^a-z0-9]/g,"");

export function localScene(id:number, title:string, location?:string|null) {
  const area=key(location || "");
  if(id===1086940 || ["baldursgate3","bg3","baldursgateiii"].includes(key(title))) {
    if (!location) return "bg.webp";
    return Object.prototype.hasOwnProperty.call(scenes,area) ? scenes[area] : undefined;
  }
  if((id===1245620 || key(title)==="eldenring") && (!location || area==="limgrave")) return "er.webp";
  return undefined;
}
