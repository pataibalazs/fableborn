// The secret group: the herald warns of it with its sign, its people come one by one, and a yes always does damage in the evening.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from '../realm/kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const RICH = { gold: 2000, bread: 200, wood: 100, people: 100, happiness: 60 };
const RESTED = { late: { hasTrapRested: () => true } };
const TOO_SOON = { late: { hasTrapRested: () => false } };

function groupWith(luck) {
  const run = loadRules(1);
  const story = run('LATE_STORIES').get('crown');
  run('Math').random = () => luck;
  return { run, story, people: Object.keys(plain(run('CROWN_PEOPLE'))) };
}

test('at first only the herald comes, and he does not say what the sign is', () => {
  const { story } = groupWith(0);
  const own = story.begin({});
  const warning = story.announces({ own });
  assert.match(warning, /secret group[^]*the same sign/);
  assert.doesNotMatch(warning, /crown/);
  assert.deepEqual(plain(story.visitorsOf({ day: 9, own, audience: RESTED })), []);
  const { own: next } = story.evening({ own, amounts: RICH });
  assert.equal(story.announces({ own: next }), undefined, 'he says it once');
});

test('they come one by one, each of them once, and never right after another trap', () => {
  const { story, people } = groupWith(0);
  let own = { left: people };
  const seen = [];
  while (own) {
    assert.deepEqual(plain(story.visitorsOf({ day: 9, own, audience: TOO_SOON })), []);
    const [visitorId] = story.visitorsOf({ day: 9, own, audience: RESTED });
    seen.push(visitorId);
    own = story.answer({ visitorId, accepted: false, own });
  }
  assert.deepEqual(seen, people);
  assert.equal(people.length, 6);
});

test('all of them ask for nothing, and whoever says yes always loses something in the evening', () => {
  const { run, story, people } = groupWith(0);
  const lost = people.map((visitorId) => {
    assert.deepEqual(plain(story.requestOf({ visitorId }).change), {});
    const own = story.answer({ visitorId, accepted: true, own: { left: people } });
    const { change, line, picture, title, look } = story.evening({ own, amounts: RICH });
    const { name } = run('realmVisitorsById').get(visitorId);
    assert.equal(picture, visitorId);
    assert.match(line, /^The secret group was at work again\. Somebody /);
    [title, line].forEach((text) => assert.doesNotMatch(text, new RegExp(`${name}|\\b(he|she|his|her)\\b`, 'i')));
    assert.notEqual(look, visitorId, 'nobody is told who it was');
    assert.doesNotMatch(line, /\{/);
    return plain(change);
  });
  assert.deepEqual(lost, [{ gold: -300 }, { bread: -50 }, { wood: -30 }, { happiness: -8 }, { happiness: -6 }, { gold: -200 }]);
});

test('a poor king never loses more than he has, and at most half of his gold', () => {
  const { run } = groupWith(0);
  const lostOf = (id, amounts) => plain(run('damageOfCrown')(id, { ...RICH, ...amounts }).change);
  assert.deepEqual(lostOf('crown-cookies', { gold: 120 }), { gold: -60 });
  assert.deepEqual(lostOf('crown-broom', { bread: 7 }), { bread: -7 });
});

test('everybody of the group has a look, a picture of the evening and a voice of his own', () => {
  const { run, people } = groupWith(0);
  people.forEach((id) => {
    assert.ok(run('LATE_LOOKS')[id], id);
    assert.ok(run('realmVisitorsById').get(id).voice, id);
  });
});

test('what belongs to a later version never begins, however long somebody plays', () => {
  const run = loadRules(1);
  const waiting = plain([...run('WAITING_STORIES')]);
  waiting.forEach((id) => assert.ok(run('LATE_STORIES').has(id), id));
  const kingdom = new TestKingdom({ seed: 4, amounts: { ...RICH, gold: 5000 }, run });
  for (let day = 1; day <= 120; day += 1) {
    kingdom.playDay(() => false);
    kingdom.amounts = { ...RICH, gold: 5000 };
    kingdom.sleep();
  }
  const { begun } = kingdom.audience.late;
  assert.deepEqual(waiting.filter((id) => id in begun), []);
  assert.ok(begun.crown >= 1, 'the secret group was there');
});
