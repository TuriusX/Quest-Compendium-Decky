import { useState } from 'react';

// The same local preference format is used in the Deck companion. The server's item ID
// is stable even when a more specific place changes the order within this chapter.
type Mark = 'pin' | 'found' | 'hide';
type Marks = Record<string, Mark>;
const prefix = (scope: string) => 'qc-log-items:' + encodeURIComponent(scope) + ':';

export function clearLogMarks(scope: string) {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(prefix(scope))) localStorage.removeItem(key);
  } catch { /* storage unavailable */ }
}

function readMarks(key: string): Marks {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    return Object.fromEntries(Object.entries(data).filter(([, v]) => v === 'pin' || v === 'found' || v === 'hide')) as Marks;
  } catch { return {}; }
}

export function useLogMarks(scope: string, game: string, area: string, play = '') {
  const key = prefix(scope) + JSON.stringify([game, area, play]);
  const [state, setState] = useState(() => ({ key, marks: readMarks(key) }));
  const marks = state.key === key ? state.marks : readMarks(key);
  function mark(id: string, action?: Mark, aliases: string[] = []) {
    const next = { ...marks };
    for (const alias of aliases) delete next[alias];
    if (action) next[id] = action;
    else delete next[id];
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* session only */ }
    setState({ key, marks: next });
  }
  return { marks, mark };
}

// A later ranked result may replace the guide's own ID. Restore also clears the old ID.
export function itemMark(g: { id: string; aliases?: string[] }, marks: Marks) {
  return marks[g.id] || g.aliases?.map(id => marks[id]).find(Boolean);
}

export function partitionPicks<T extends { id: string; elsewhere?: boolean; aliases?: string[] }>(
  gear: T[], done: Set<string>, marks: Marks
) {
  const pinned: T[] = [], nearby: T[] = [], elsewhere: T[] = [], found: T[] = [], hidden: T[] = [];
  for (const g of gear) {
    // Older Remove and guide checkmarks are ambiguous. Keep those entries off the list.
    if (done.has(g.id) || g.aliases?.some(id => done.has(id))) continue;
    const action = itemMark(g, marks);
    if (action === 'found') found.push(g);
    else if (action === 'hide') hidden.push(g);
    else if (action === 'pin') pinned.push(g);
    else if (g.elsewhere) elsewhere.push(g);
    else nearby.push(g);
  }
  const limit = Math.max(0, 3 - pinned.length);
  return { featured: [...pinned, ...nearby.slice(0, limit)], more: nearby.slice(limit), elsewhere, found, hidden };
}

const words: Record<string, string[]> = {
  en: ['Pin','Unpin','Mark found','Hide','Found','Hidden','Restore','Elsewhere or later','Best for'],
  es: ['Fijar','Desfijar','Ya lo tengo','Ocultar','Encontrados','Ocultos','Restaurar','En otro lugar o más tarde','Ideal para'],
  pt: ['Fixar','Desafixar','Já encontrei','Ocultar','Encontrados','Ocultos','Restaurar','Em outro local ou depois','Ideal para'],
  de: ['Anheften','Lösen','Gefunden','Ausblenden','Gefunden','Ausgeblendet','Einblenden','Woanders oder später','Geeignet für'],
  fr: ['Épingler','Détacher','Obtenu','Masquer','Trouvés','Masqués','Restaurer','Ailleurs ou plus tard','Idéal pour'],
  ru: ['Закрепить','Открепить','Уже есть','Скрыть','Найдено','Скрыто','Вернуть','В другом месте или позже','Кому подходит'],
  ja: ['固定','固定解除','入手済みにする','隠す','入手済み','非表示','元に戻す','別の場所・後で','おすすめ'],
  ko: ['고정','고정 해제','획득 완료','숨기기','획득함','숨김','복원','다른 장소 또는 나중에','추천 대상'],
  zh: ['置顶','取消置顶','标为已获得','隐藏','已获得','已隐藏','恢复','其他地点或稍后','适合'],
};
export function pickText(locale: string) {
  const [pin, unpin, collect, hide, found, hidden, restore, elsewhere, fit] = words[locale] || words.en;
  return { pin, unpin, collect, hide, found, hidden, restore, elsewhere, fit };
}
