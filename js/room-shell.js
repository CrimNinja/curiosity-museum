// What every room shares: the sign at the top, the list of things to find, the footer.
import { ROOMS } from './rooms.js';
import { hasStamp, addStamp, FLOWER } from './stamps.js';

export function openRoom(id) {
  const here = ROOMS.findIndex(r => r.id === id);
  const next = ROOMS[(here + 1) % ROOMS.length];
  document.querySelector('.sign').innerHTML = `<nav class="wrap" aria-label="Museum">
    <a class="home" href="../../">Curiosity museum</a>
    ${ROOMS.map((r, i) => `<a href="../${r.id}/"${i === here ? ' aria-current="page"' : ''}>${r.short}</a>`).join('')}</nav>`;
  document.querySelector('.foot').innerHTML = `<div class="wrap"><a href="../${next.id}/">Next room: ${next.name}</a><a href="../../">Back to the lobby</a></div>`;
}

// quests: [{ id, title, ask, hint, why, extra? }]. Returns win(id).
export function hangQuests(room, quests) {
  const list = document.querySelector('.quests');
  list.innerHTML = quests.map(q => `<li id="find-${q.id}" class="${hasStamp(room, q.id) ? 'won' : ''}">
    <span class="stamp">${FLOWER}</span>
    <div class="body"><h3>${q.title}<span class="sr done">${hasStamp(room, q.id) ? ' (found)' : ''}</span></h3><p>${q.ask}</p>${q.extra || ''}
    <details><summary>A nudge</summary><p>${q.hint}</p></details>
    <p class="why">${q.why}</p></div></li>`).join('');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let timer;
  return id => {
    if (!addStamp(room, id)) return false;
    const li = document.getElementById(`find-${id}`), quest = quests.find(q => q.id === id);
    li.classList.add('won', 'fresh');
    li.querySelector('.done').textContent = ' (found)';
    toast.innerHTML = `<span class="stamp won">${FLOWER}</span><span><b>${quest.title}</b><a href="#find-${id}">See why it works</a></span>`;
    toast.classList.add('up');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('up'), 7000);
    return true;
  };
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
