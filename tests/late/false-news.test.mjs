// What Zark Muckerberg does when the king has no deal with him: he tells the other villages bad things.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from '../realm/kingdom.mjs';

const TOWN = { gold: 500, bread: 60, wood: 60, people: 200, happiness: 60 };
const plain = (value) => JSON.parse(JSON.stringify(value));
const storyOf = (run) => run("LATE_STORIES.get('false-news')");
const COSTS = { wood: -50 };
const hear = (story, id, accepted, own = { isSpreading: false }, amounts = TOWN) => plain(story.hears({ request: { id, change: COSTS }, accepted, amounts, own }));

test('only a no to Zark begins it, and signing with him ends it', () => {
  const story = storyOf(loadRules(1));
  const visits = ['zark-muckerberg', 'stop-zark-muckerberg', 'power-zark-muckerberg'];
  visits.forEach((id) => {
    const { isSpreading, evenings } = hear(story, id, false);
    assert.equal(isSpreading, true, id);
    assert.ok(evenings >= 1 && evenings <= 6, `${evenings}`);
    assert.deepEqual(hear(story, id, true, { isSpreading: true }), { isSpreading: false }, id);
  });
  assert.deepEqual(hear(story, 'telon-pusk', false), { isSpreading: false });
  assert.deepEqual(hear(story, 'telon-pusk', true, { isSpreading: true }), { isSpreading: true });
});

test('a king who could not have paid him is left in peace', () => {
  const story = storyOf(loadRules(1));
  const poor = { ...TOWN, wood: 20 };
  assert.deepEqual(hear(story, 'zark-muckerberg', false, { isSpreading: false }, poor), { isSpreading: false });
  assert.deepEqual(hear(story, 'zark-muckerberg', false, { isSpreading: true }, poor), { isSpreading: true }, 'an older no still counts');
});

test('after a no the town hears it once, on the evening that was drawn, and then it is quiet', () => {
  const story = storyOf(loadRules(1));
  let own = hear(story, 'zark-muckerberg', false);
  const { evenings: wanted } = own;
  const heardOn = [];
  for (let evening = 1; evening <= 30; evening += 1) {
    const result = plain(story.evening({ amounts: TOWN, own }));
    if (!result) continue;
    own = result.own;
    if (!result.change) continue;
    assert.deepEqual(result.change, { happiness: -10 }, 'nobody leaves because of it');
    heardOn.push(evening);
  }
  assert.deepEqual(heardOn, [wanted]);
  assert.deepEqual(own, { isSpreading: false });
});

test('an older kingdom that has not counted the evenings hears it at once', () => {
  const story = storyOf(loadRules(1));
  const { change, own } = plain(story.evening({ amounts: TOWN, own: { isSpreading: true } }));
  assert.deepEqual([change, own], [{ happiness: -10 }, { isSpreading: false }]);
});
