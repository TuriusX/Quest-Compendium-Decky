/** Only promote an item the current instruction names. Never rank by proximity,
 * rarity, old pins or words from another step. Call after excluding hidden/found. */
export function focusItem<T extends {name:string; elsewhere?:boolean}>(text:string, gear:readonly T[]):T|undefined {
  const clean = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
  const action = clean(text);
  let best:T|undefined, length=0;
  for (const item of gear) {
    if (item.elsewhere || !item.name) continue;
    const name = clean(item.name);
    const i = action.indexOf(name);
    if (i<0 || name.length<2 || name.length<=length) continue;
    const word = /[\p{L}\p{N}]/u;
    if (!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(name)
      && (word.test(action[i-1]||'') || word.test(action[i+name.length]||''))) continue;
    best=item;
    length=name.length;
  }
  return best;
}
// A matching icon belongs on the task, with credit, zoom and reporting still in
// its details. Never fold a second picture based on a similar name alone.
export function sameStepIcon(text:string, items:readonly {name:string;elsewhere?:boolean;card?:{pic?:string;picHidden?:boolean}}[], image:string) {
  const card=focusItem(text,items)?.card;
  if (!card?.pic || card.picHidden) return false;
  const id=(url:string)=>url.match(/\/api\/wiki-pic\/([a-f0-9]{24,40})$/)?.[1];
  return !!id(image) && id(image)===id(card.pic);
}
