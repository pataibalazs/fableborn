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
    assert.deepEqual(hear(story, id, false), { isSpreading: true }, id);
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

test('on one evening of ten 10 happiness and 5 percent of the people are gone, and never without a no', () => {
  const story = storyOf(loadRules(1));
  const evenings = Array.from({ length: 5000 }, () => story.evening({ amounts: TOWN, own: { isSpreading: true } }));
  const heard = evenings.filter(Boolean);
  assert.ok(heard.length > 420 && heard.length < 580, String(heard.length));
  heard.forEach(({ change, own }) => {
    assert.deepEqual(plain(change), { happiness: -10, people: -10 });
    assert.deepEqual(plain(own), { isSpreading: false }, 'once is enough');
  });
  const quiet = Array.from({ length: 200 }, () => story.evening({ amounts: TOWN, own: { isSpreading: false } }));
  assert.ok(quiet.every((evening) => evening === null));
});

test('the last people of a small town stay', () => {
  const run = loadRules(1);
  const people = run('UNREST_RULES.peopleWhoStay');
  assert.deepEqual(plain(run('changeByFalseNews')({ ...TOWN, people })), { happiness: -10 });
});
