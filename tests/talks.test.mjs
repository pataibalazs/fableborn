// Conversations with some guests, see src/quests/talks.js: they are off until the owner of the game has chosen them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './realm/kingdom.mjs';

const RICH = { gold: 2000, bread: 300, wood: 300, people: 60, happiness: 60 };
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadTalks(forms = {}) {
  const run = loadRules(7);
  run(`Object.assign(TALK_FORMS, ${JSON.stringify(forms)})`);
  return run;
}

// What a guest says now. "own" is what his story knows, "next" is the id of the one behind him, "visit" is how often he has been here.
function requestWithTalk(run, id, { story, own, next = null, visit = 0, last } = {}) {
  const setting = JSON.stringify({ id, story, own, next, visit, last, amounts: RICH });
  return run(`(({ id, story, own, next, visit, last, amounts }) => {
    const audience = new Audience();
    if (story) {
      audience.late.running[story] = own;
      audience.late.expected[id] = story;
    } else audience.guestBook.planner.history.get(id).visitsDone = visit;
    if (last !== undefined) audience.lastAnswers[id] = last;
    const asked = story ? realmRequest({ id }) : audience.introduce(audience.guestBook.requestOf(id));
    const ready = audience.readyRequest(asked, 5, amounts);
    return withTalk(ready, { audience, amounts, next: next && { id: next } });
  })(${setting})`);
}

const maps = (place, isRhymeKnown = false) => ({ story: 'treasure', own: { place, rhyme: 'a / b', isRhymeKnown, bought: [] } });

test('only the queue may join in, and with every form off nobody says anything more', () => {
  const chosen = loadTalks();
  assert.deepEqual(plain(chosen('TALK_FORMS')), { queue: true, remembers: false });
  const run = loadTalks({ queue: false });
  const requests = [
    requestWithTalk(run, 'late-treasure-left', { ...maps('lake'), next: 'late-treasure-right' }),
    requestWithTalk(run, 'mawrice', { visit: 1, last: true }),
  ];
  requests.forEach((request) => {
    assert.equal(request.speakers, undefined);
  });
  assert.equal(requests[1].change.people, -3);
});

test('nobody writes down an answer while the talks are off', () => {
  const run = loadTalks();
  run("var audience = new Audience(); audience.record(audience.introduce(audience.guestBook.requestOf('mawrice')), 5, true, 1)");
  assert.deepEqual(plain(run('audience.lastAnswers')), {});
  run("TALK_FORMS.remembers = true; audience.record(audience.introduce(audience.guestBook.requestOf('mawrice')), 5, true, 1)");
  assert.deepEqual(plain(run('audience.lastAnswers')), { mawrice: true });
});

test('a brother in the queue joins in, and the liar speaks of the other place', () => {
  const run = loadTalks({ queue: true });
  const next = 'late-treasure-right';
  const liar = requestWithTalk(run, 'late-treasure-left', { ...maps('lake'), next });
  const honest = requestWithTalk(run, 'late-treasure-left', { ...maps('mountain'), next });
  assert.deepEqual(plain(liar.speakers), ['', 'next', '']);
  assert.match(liar.bubbles[2], /frogs/);
  assert.match(honest.bubbles[2], /goat/);
  const alone = requestWithTalk(run, 'late-treasure-left', { ...maps('lake'), next: 'crumbs' });
  const withRhyme = requestWithTalk(run, 'late-treasure-left', { ...maps('lake', true), next });
  assert.equal(alone.speakers, undefined);
  assert.equal(withRhyme.speakers, undefined);
});

test('the watchman warns the king of Lord Ferdinand', () => {
  const run = loadTalks({ queue: true });
  const own = { rights: [], comesDay: 5 };
  const request = requestWithTalk(run, 'late-noble', { story: 'noble', own, next: 'late-watchman' });
  assert.match(request.bubbles[1], /measured your throne/);
});

test('the bride and the mountain come back with what the king said last time', () => {
  const run = loadTalks({ remembers: true });
  const brideAfterYes = requestWithTalk(run, 'bridget-again', { visit: 2, last: true });
  const brideAfterNo = requestWithTalk(run, 'bridget-again', { visit: 2, last: false });
  const unknown = requestWithTalk(run, 'mawrice', { visit: 1 });
  const afterYes = requestWithTalk(run, 'mawrice', { visit: 1, last: true });
  const afterNo = requestWithTalk(run, 'mawrice', { visit: 1, last: false });
  assert.equal(brideAfterYes.change.bread, 15);
  assert.equal(brideAfterNo.change.bread, undefined);
  assert.ok(brideAfterNo.changeIfRefused.happiness < 0);
  assert.equal(unknown.change.people, -3);
  assert.equal(afterYes.change.people, -2);
  assert.equal(afterNo.changeIfRefused.happiness, 0);
});

test('every sentence fits into one bubble', () => {
  const run = loadTalks();
  const textsOf = (value) => {
    if (typeof value === 'string') return [value];
    return value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : [];
  };
  const talks = plain(run('[BROTHERS_TALK, WATCHMAN_TALK, BRIDE_TALK, MOUNTAIN_TALK]'));
  const tooLong = textsOf(talks).filter((text) => text.length > 180);
  assert.deepEqual(tooLong, []);
});
