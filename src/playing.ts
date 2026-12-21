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

// Device preference only. Do not send a theme to the game, backend or another account.
export const accents = {
  gold:"#efd097", amber:"#ffb56e", red:"#ff887f", pink:"#f5a5cd", purple:"#bb9bff",
  blue:"#8db7ff", cyan:"#72dce3", luigi:"#90d9a5", masterchief:"#bccb92", silver:"#c4ced9",
} as const;
export type Accent = keyof typeof accents;
export const choices = Object.keys(accents) as Accent[];
export function parseAccent(value: string | null): Accent {
  return value && Object.prototype.hasOwnProperty.call(accents,value) ? value as Accent : "gold";
}

// Index order follows choices. These are ordinary color names so they also fit at Deck text sizes.
export const deckLabels = {
  en:["Appearance","Help & updates","Gold","Amber","Red","Pink","Violet","Blue","Cyan","Green","Olive","Silver"],
  es:["Apariencia","Ayuda y actualizaciones","Oro","Ámbar","Rojo","Rosa","Violeta","Azul","Cian","Verde","Oliva","Plata"],
  pt:["Aparência","Ajuda e atualizações","Ouro","Âmbar","Vermelho","Rosa","Violeta","Azul","Ciano","Verde","Oliva","Prata"],
  de:["Darstellung","Hilfe und Updates","Gold","Bernstein","Rot","Rosa","Violett","Blau","Cyan","Grün","Oliv","Silber"],
  fr:["Apparence","Aide et mises à jour","Or","Ambre","Rouge","Rose","Violet","Bleu","Cyan","Vert","Olive","Argent"],
  ru:["Оформление","Помощь и обновления","Золотой","Янтарный","Красный","Розовый","Фиолетовый","Синий","Голубой","Зелёный","Оливковый","Серебро"],
  ja:["外観","ヘルプと更新","ゴールド","琥珀色","赤","ピンク","紫","青","シアン","緑","オリーブ","シルバー"],
  ko:["화면 설정","도움말 및 업데이트","금색","호박색","빨간색","분홍색","보라색","파란색","하늘색","녹색","올리브색","은색"],
  zh:["外观","帮助与更新","金色","琥珀色","红色","粉色","紫色","蓝色","青色","绿色","橄榄色","银色"],
};
