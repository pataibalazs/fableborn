// The small movements of single guests, see src/small-moves.js.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from './load-game.mjs';

test('the page loads every movement, after the tools and before the hall needs them', () => {
  const page = readFileSync(gameFile('index.html'), 'utf8');
  const files = readdirSync(gameFile('src/small-moves'));
  const placeOf = (path) => page.indexOf(`<script src="${path}"></script>`);
  const tools = placeOf('src/small-moves/step-tools.js');
  files.forEach((file) => {
    const place = placeOf(`src/small-moves/${file}`);
    assert.ok(place > 0 && place >= tools && place < placeOf('src/hall-shows.js'), file);
  });
  assert.ok(placeOf('src/small-moves.js') < placeOf('src/visitors.js'));
});
