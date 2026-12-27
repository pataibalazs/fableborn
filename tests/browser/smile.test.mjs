// After a yes everybody with a human face smiles. Masks, monsters and animals keep the face they have.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertNoProblems, options, useBrowser } from './realm-page.mjs';

const page = useBrowser();
const ANIMALS = ['midnight-mittens', 'chestnut', 'bumbles', 'goldie-the-wish-fish', 'sir-rave-of-the-crab'];
const MONSTERS = ['grumbold', 'horrible-beast', 'don-banana', 'mawrice'];
const HIDDEN_FACES = ['sir-evenfall', 'sir-oddbright', 'shady-sid', 'doctor-pricey', 'the-dark-one'];
const ALWAYS_GRINNING = ['count-valentin-plumeworth', 'doc-tremor'];
const SAME_FACE = [...ANIMALS, ...MONSTERS, ...HIDDEN_FACES, ...ALWAYS_GRINNING];
const MOST_CHANGED = 14; // squares: two mouths and their corners, so no mouth gets big
// How many squares of the head are different with a smile.
const CHANGED_SQUARES = `(look) => {
  const squaresOf = (smiling) => {
    const { head } = personSprite(look, { ...STANDING, smiling }, false, 1);
    const { data } = head.context.getImageData(0, 0, SPRITE.width, SPRITE.height);
    forgetDrawings(look);
    return new Uint32Array(data.buffer);
  };
  const serious = squaresOf(false);
  const smiling = squaresOf(true);
  return serious.filter((color, i) => color !== smiling[i]).length;
}`;

test('every human guest smiles, and nobody gets a big mouth', options, async () => {
  const tab = await page.open();
  const changes = await tab.run(`(() => {
    const changedSquares = ${CHANGED_SQUARES};
    const guests = [...audience.guestBook.guests.values()].filter(({ comesToCourt }) => comesToCourt);
    return guests.map(({ id }) => [id, changedSquares(audience.personOf(id).look)]);
  })()`);
  const sameFaces = changes.filter(([, count]) => count === 0).map(([id]) => id);
  assert.deepEqual(sameFaces.sort(), [...SAME_FACE].sort());
  changes.forEach(([id, count]) => assert.ok(count <= MOST_CHANGED, `${id}: ${count} squares`));
  assertNoProblems(tab);
});

test('the friends of Al Liance and the tax collector smile, too', options, async () => {
  const tab = await page.open();
  const changes = await tab.run(`(() => {
    const changedSquares = ${CHANGED_SQUARES};
    const alone = ENVOYS.map(({ look }) => [look, changedSquares(PICTURE_LOOKS['al-liance ' + look])]);
    return [...alone, ['tax-collector', changedSquares(REALM_LOOKS[TAX_COLLECTOR])]];
  })()`);
  assert.equal(changes.length, 10);
  changes.forEach(([name, count]) => assert.ok(count > 0 && count <= MOST_CHANGED, `${name}: ${count} squares`));
});
