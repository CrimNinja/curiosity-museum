// Keeps the rooms, their pages and the lobby's stamps in step with each other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ROOMS } from '../js/rooms.js';

test('every room folder is in the registry, and the other way round', () => {
  assert.deepEqual(readdirSync('rooms').sort(), ROOMS.map(r => r.id).sort());
});

for (const room of ROOMS) test(`${room.id}: page, script and stamps line up`, () => {
  assert.ok(existsSync(`rooms/${room.id}/index.html`));
  const js = readFileSync(`rooms/${room.id}/room.js`, 'utf8');
  assert.deepEqual([...js.matchAll(/^  \{ id: '([\w-]+)'/gm)].map(m => m[1]), room.quests);
  for (const q of room.quests) assert.match(js, new RegExp(`win\\('${q}'\\)`), `${q} can be won`);
  assert.match(room.door(), /<rect/);
});
