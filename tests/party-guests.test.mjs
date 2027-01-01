// The server knows from a short list whose yes has a picture of its own in the evening. The pictures themselves only the page has, so
// here both have to agree.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';

test('the list of the parties has everybody whose yes has a picture, and nobody else', () => {
  const run = loadGame({ last: 'src/start-over.js', without: ['src/day-plan.js', 'src/sound.js', 'src/save.js'], before: 'var BACKGROUND = {};' });
  const list = [...run('PARTY_GUESTS')];
  const withPicture = [...run("Object.keys(OUTCOME_PICTURES).filter((id) => OUTCOME_PICTURES[id].yes)")];
  assert.deepEqual(list.sort(), withPicture.sort());
});
