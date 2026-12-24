// Which stamps this visitor has earned. Kept only in their own browser.
const KEY = 'curiosity-museum';
let memory = {};
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return memory; } };

export const hasStamp = (room, quest) => Boolean(read()[room]?.includes(quest));
export function addStamp(room, quest) {
  const all = read();
  if (all[room]?.includes(quest)) return false;
  (all[room] ??= []).push(quest);
  memory = all;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private window: the visit still works */ }
  return true;
}
export function clearStamps() {
  memory = {};
  try { localStorage.removeItem(KEY); } catch { /* nothing kept */ }
}
// A little eight-petalled flower, used as the ink of every stamp
export const FLOWER = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><g fill="none" stroke="#fffdf8" stroke-width="2.4">${
  [0, 45, 90, 135].map(a => `<ellipse rx="17" ry="6" transform="rotate(${a})"/>`).join('')}</g></svg>`;
