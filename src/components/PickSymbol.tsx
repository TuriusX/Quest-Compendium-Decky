// A category symbol when the catalog has no verified item picture. Never presented as game art.
const symbols: [RegExp, string][] = [
  [/\bmap\b/i, 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15'],
  [/\b(knife|sword|greatsword|blade|dagger)\b/i, 'M8 13L17 4l4-1-1 4-9 9 M6 11l7 7 M8.5 15.5l-5 5 M3 19l2 2'],
  [/\b(ash of war|spell|magic|incantation)\b/i, 'M12 2Q13 11 21 12Q13 13 12 22Q11 13 3 12Q11 11 12 2Z M19 3v4 M17 5h4'],
  [/\bshield\b/i, 'M12 2l8 3v6q0 6-8 11-8-5-8-11V5z M12 6v11 M8 10h8'],
  [/\b(ring|amulet)\b/i, 'M8 5l2-2h4l2 2-4 5z M9 8a7 7 0 1 0 6 0'],
  [/\b(key|lockpick)\b/i, 'M13 11a5 5 0 1 0-1-1L3 19v2h4v-3h3v-3z M17 7h.1'],
  [/\b(ore|alloy|gem)\b/i, 'M3 9l4-5h10l4 5-9 12z M3 9h18 M9 9l3-5 3 5-3 12z'],
];
export function PickSymbol({ name }: { name: string }) {
  const path = symbols.find(([pattern]) => pattern.test(name))?.[1] ||
    'M3 11h18v9H3z M3 11V8q0-4 4-4h10q4 0 4 4v3 M7 4v7 M17 4v7 M10 11v4h4v-4';
  return <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}
