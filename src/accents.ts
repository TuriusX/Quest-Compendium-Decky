import { useState, useEffect } from "react";

import { parseAccent, type Accent } from "./playing";

const key = "quest-compendium:deck:accent";
function read(): Accent {
  try { return parseAccent(localStorage.getItem(key)); }
  catch { return "gold"; }
}
let current = read();
const subscribers = new Set<()=>void>();
function subscribe(listener:()=>void) {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}
export function chooseAccent(next: Accent) {
  if (current === next) return;
  current = next;
  try { localStorage.setItem(key,next); } catch { /* Retain it for this session. */ }
  subscribers.forEach(fn=>fn());
}
export function useAccent() {
  const [accent, setAccent] = useState(current);
  useEffect(() => {
    setAccent(current);
    return subscribe(() => setAccent(current));
  }, []);
  return accent;
}
