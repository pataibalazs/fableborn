// The stories for every king: Lord Ferdinand, the plant in the cellar, Hugo and his ants, and Blind Odile with her ten guests.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, alwaysYes, loadRules } from './realm/kingdom.mjs';

const USUAL = { gold: 400, bread: 200, wood: 60, people: 60, happiness: 60 };
const IDS = ['noble', 'cellar', 'ants', 'seer'];
const plain = (value) => JSON.parse(JSON.stringify(value));
const run = loadRules(5);
const storyOf = (id) => run('LATE_STORIES').get(id);
const GUESTS = Object.keys(run('SEEN_GUESTS'));

// One story alone, day after day, without the rest of the kingdom. decide(request, visitorId) gives the answer.
function playStory(id, decide, { days = 12, own, amounts: start = USUAL } = {}) {
  const story = storyOf(id);
  const facts = new Set();
  let amounts = { ...start };
  let memory = own ?? plain(story.begin({ day: 1, amounts, facts }));
  const cards = [];
  const visits = [];
  const add = (change = {}) => Object.entries(change).forEach(([key, count]) => { amounts = { ...amounts, [key]: amounts[key] + count }; });
  for (let day = 1; day <= days && memory !== null; day += 1) {
    const ids = story.visitorsOf({ day, amounts, own: memory });
    ids.forEach((visitorId) => {
      const request = story.requestOf({ visitorId, day, amounts, own: memory });
      const accepted = decide(request, visitorId);
      visits.push({ day, visitorId, request, accepted });
      memory = plain(story.answer({ visitorId, accepted, request, day, amounts, own: memory, facts }));
      if (accepted) add(request.change);
    });
    const evening = memory === null ? null : story.evening({ day, amounts, own: memory });
    if (!evening) continue;
    add(evening.change);
    if (evening.line) cards.push({ day, line: evening.line, picture: evening.picture });
    memory = plain(evening.own);
  }
  return { ...amounts, cards, visits, own: memory };
}

// ---- Lord Ferdinand
test('what Lord Ferdinand pays is worth about 50 gold more today than what he collects, in a town of any size', () => {
  [12, 20, 60, 2000].forEach((people) => {
    const amounts = { ...USUAL, people };
    const [first] = playStory('noble', alwaysNo, { amounts }).visits;
    const part = run('partOfNoble')(amounts);
    const nights = Array.from({ length: 20 }, (_, index) => index + 1);
    const collected = nights.reduce((sum, night) => sum + part / 1.03 ** night, 0);
    const gain = first.request.change.gold - collected;
    assert.ok(gain >= 45 && gain <= 55, `${people} people: ${gain}`);
  });
  const priceAtUsual = run('priceOfRight')(USUAL);
  assert.equal(playStory('noble', alwaysNo).visits[0].request.change.gold, priceAtUsual);
});

test('one sold right takes a third of the tax on twenty evenings, and then it is over', () => {
  let answers = 0;
  const { gold, cards, own } = playStory('noble', () => { answers += 1; return answers === 1; }, { days: 40 });
  assert.equal(gold, USUAL.gold + 300 - 20 * 17);
  assert.deepEqual(cards.map(({ day, picture }) => [day, picture]), [[20, 'noble-good']]);
  assert.equal(own, null);
});

test('whoever sells both rights can buy them back for what they are worth, or loses a third of his gold', () => {
  const wise = playStory('noble', alwaysYes, { days: 40 });
  assert.equal(wise.visits.length, 3);
  const [first, second, third] = wise.visits.map(({ request }) => request.change.gold);
  assert.ok(first > 0 && second > 0 && third < 0);
  assert.ok(Math.abs(wise.gold - USUAL.gold) <= 20, 'nothing for nothing');
  const greedy = playStory('noble', ({ change }) => change.gold > 0, { days: 40 });
  assert.deepEqual(greedy.cards.map(({ picture }) => picture), ['noble-bad', 'noble-good']);
  assert.ok(greedy.gold < wise.gold - 100, `${greedy.gold}, ${wise.gold}`);
});

// ---- the plant
test('the plant eats more and more, flowers, and then gives 60 gold every third day for good', () => {
  const { bread, gold, cards, visits } = playStory('cellar', alwaysYes, { days: 17 });
  assert.equal(visits.length, 3);
  assert.equal(bread, USUAL.bread - 3 * 10 - 3 * 20 - 2 * 20);
  assert.deepEqual(cards.map(({ day, picture }) => [day, picture]), [[8, 'cellar-good']]);
  assert.equal(gold, USUAL.gold + 3 * 60);
});

test('cut down at once it costs nothing, later it is angry, and without bread it withers', () => {
  const never = playStory('cellar', alwaysNo);
  assert.deepEqual([never.bread, never.cards.length, never.own], [USUAL.bread, 0, null]);
  let answers = 0;
  const half = playStory('cellar', () => { answers += 1; return answers === 1; });
  assert.equal(half.bread, USUAL.bread - 30 - 50);
  assert.match(half.cards[0].line, /ate 50 loaves/);
  const poor = playStory('cellar', alwaysYes, { amounts: { ...USUAL, bread: 15 } });
  assert.deepEqual([poor.bread, poor.cards[0].picture, poor.own], [5, 'cellar-withered', null]);
});

// ---- the ants
test('a friend of the ants gets wood, and the robbers leave their gold behind', () => {
  const { gold, bread, wood, visits, cards, own } = playStory('ants', alwaysYes, { days: 20 });
  assert.equal(visits.length, 4);
  assert.deepEqual([bread, wood, gold], [USUAL.bread - 60, USUAL.wood + 15, USUAL.gold - 50 + 150]);
  assert.deepEqual(cards.map(({ picture }) => picture), ['ants-good']);
  assert.equal(own, null);
});

test('an enemy of the ants loses bread on three evenings, is asked once more, and then again', () => {
  const { bread, visits, cards, own } = playStory('ants', alwaysNo, { days: 20 });
  assert.equal(visits.length, 2);
  assert.equal(bread, USUAL.bread - 6 * 12);
  assert.deepEqual(cards.map(({ picture }) => picture), ['ants-war', 'ants-war']);
  assert.equal(own, null);
});

test('without the ants the robbers take a part of the gold, but never more than 200', () => {
  const own = { step: 'robbers', wars: 0, comesDay: 1 };
  assert.equal(playStory('ants', alwaysNo, { own }).gold, USUAL.gold - 60);
  const rich = playStory('ants', alwaysNo, { own, amounts: { ...USUAL, gold: 5000 } });
  assert.equal(rich.gold, 4800);
});

// ---- Blind Odile
const seen = (guest, truth) => ({ guest, truth, visit: 0 });
const valueOf = ({ gold, bread, wood, people, happiness }) => gold + bread * 3 + wood * 3 + people * 10 + happiness * 10;

test('Odile sees only the approved guests, and without them she stays at home', () => {
  const approved = run('SEER_APPROVED');
  assert.deepEqual([...approved], ['well', 'prisoner', 'cup', 'oak', 'field', 'bread']);
  assert.equal(storyOf('seer').isReady({ amounts: USUAL }), true);
  const all = approved.splice(0);
  assert.equal(storyOf('seer').isReady({ amounts: USUAL }), false);
  approved.push(...all);
});

test('there are ten guests, and for each of them her sentence tells the right answer', () => {
  assert.equal(GUESTS.length, 10);
  GUESTS.filter((guest) => guest !== 'well').forEach((guest) => {
    const worth = [0, 1].map((truth) => [true, false].map((answer) => {
      const decide = (request, visitorId) => (visitorId === 'late-seer' ? true : answer);
      return valueOf(playStory('seer', decide, { own: seen(guest, truth) }));
    }));
    const [[yesInFirst, noInFirst], [yesInSecond, noInSecond]] = worth;
    assert.ok(yesInFirst > noInFirst, `${guest}, first truth: yes ${yesInFirst}, no ${noInFirst}`);
    assert.ok(noInSecond > yesInSecond, `${guest}, second truth: yes ${yesInSecond}, no ${noInSecond}`);
  });
});

test('the new spring is always poisoned, and a tenth of the people die', () => {
  [0, 1].forEach((truth) => {
    const amounts = { ...USUAL, people: 200 };
    const own = (isAccepted) => ({ ...seen('well', truth), isAccepted });
    const { change } = storyOf('seer').evening({ day: 3, amounts, own: own(true) });
    assert.deepEqual({ ...change }, { happiness: -8, people: -20 });
    assert.deepEqual({ ...storyOf('seer').evening({ day: 3, amounts, own: own(false) }).change }, {});
  });
});

test('the false lady and the false baker only look like the real ones', () => {
  const nameOf = ({ visitorId }) => run('realmVisitorsById').get(visitorId).name;
  ['cup', 'bread'].forEach((guest) => {
    const [real, twin] = [0, 1].map((truth) => playStory('seer', alwaysYes, { own: seen(guest, truth) }).visits[1]);
    assert.deepEqual([real.visitorId, twin.visitorId], [`late-seen-${guest}`, `late-seen-${guest}-false`]);
    assert.equal(real.request.words, twin.request.words);
    assert.equal(nameOf(real), nameOf(twin));
  });
});

test('whoever waits for the wheat hears of it one day later, and not before', () => {
  const own = { ...seen('field', 1), comesDay: 4, isAccepted: false };
  const eveningOf = (day) => storyOf('seer').evening({ day, amounts: USUAL, own });
  const first = eveningOf(4);
  const second = eveningOf(5);
  assert.deepEqual([first.own, first.line], [own, undefined]);
  assert.deepEqual([second.own, second.change.bread], [null, 90]);
});

test('the foreseen guest comes on the next day and says the same in both truths', () => {
  GUESTS.forEach((guest) => {
    const [first, second] = [0, 1].map((truth) => playStory('seer', alwaysYes, { own: seen(guest, truth) }).visits);
    assert.deepEqual(first.map(({ day, visitorId }) => [day, visitorId]), [[1, 'late-seer'], [2, `late-seen-${guest}`]]);
    assert.equal(first[1].request.words, second[1].request.words);
    assert.notEqual(first[0].request.riddle, second[0].request.riddle);
    assert.equal(first[0].request.change.gold, -60);
  });
});

test('whoever does not pay hears nothing, and nobody comes', () => {
  const { visits, cards, gold } = playStory('seer', alwaysNo, { own: seen('chest', 0) });
  assert.deepEqual([visits.length, cards.length, gold], [1, 0, USUAL.gold]);
});

test('nobody loses more than he has', () => {
  const poor = { gold: 90, bread: 16, wood: 40, people: 8, happiness: 50 };
  GUESTS.forEach((guest) => [0, 1].forEach((truth) => [true, false].forEach((answer) => {
    const own = { ...seen(guest, truth), isAccepted: answer };
    const { change } = storyOf('seer').evening({ day: 3, amounts: poor, own });
    Object.entries(change).filter(([key]) => key !== 'happiness').forEach(([key, amount]) => assert.ok(poor[key] + amount >= 0, `${guest} ${key} ${amount}`));
  })));
});

// ---- in a whole kingdom
function kingdomWith(ids, { seed = 3, amounts = USUAL, firstDay = 1 } = {}) {
  const own = loadRules(seed);
  own('WAITING_STORIES').clear(); // the test is about parts that wait for a later version
  const others = [...own('LATE_STORIES').keys()].filter((id) => !ids.includes(id));
  others.forEach((id) => own('LATE_STORIES').delete(id));
  own('SEER_APPROVED').splice(0, Infinity, ...GUESTS);
  Object.assign(own('GUEST_STORY_RULES'), { chance: 1, firstDay });
  return new TestKingdom({ seed, amounts, run: own });
}

function nextDay(king, decide, amounts = USUAL) {
  const seenToday = king.playDay(decide);
  king.amounts = { ...amounts };
  king.audience.noteMood(king.amounts);
  king.sleep();
  king.reopen();
  return seenToday;
}

test('they come to a king who is not rich, are saved every night, and leave seven decisions a day', () => {
  IDS.forEach((id) => {
    const king = kingdomWith([id]);
    const visitors = new Set();
    for (let day = 1; day <= 14; day += 1) {
      const seenToday = nextDay(king, (request) => request.id.startsWith('late-'));
      assert.equal(seenToday.length, 7, `${id}, day ${day}`);
      seenToday.filter(({ request }) => request.id.startsWith('late-')).forEach(({ request }) => visitors.add(request.id));
    }
    assert.ok(visitors.size >= (id === 'seer' ? 2 : 1), id);
  });
});

test('nobody of them comes in the first week', () => {
  const king = kingdomWith(IDS, { firstDay: run('GUEST_STORY_RULES').firstDay });
  for (let day = 1; day <= 7; day += 1) {
    const seenToday = nextDay(king, alwaysNo);
    assert.ok(!seenToday.some(({ request }) => request.id.startsWith('late-')), `day ${day}`);
  }
});

test('a trap can begin although a guest came yesterday, and at least four days lie between two of the guests', () => {
  const king = kingdomWith([...IDS, 'macs'], { amounts: { ...USUAL, gold: 2000 } });
  king.run('LATE_RULES').chance = 1;
  const begins = [];
  let known = null;
  for (let day = 1; day <= 30; day += 1) {
    nextDay(king, alwaysNo, { ...USUAL, gold: 2000 });
    const { lastGuestBegin } = king.audience.late;
    if (lastGuestBegin !== known) begins.push(lastGuestBegin);
    known = lastGuestBegin;
  }
  begins.slice(1).forEach((day, index) => assert.ok(day - begins[index] >= 4, String(begins)));
  assert.ok(king.audience.late.begun.macs >= 1);
});

test('nobody whom Odile sees comes twice before all the others were here', () => {
  const facts = new Set();
  const { begin, answer } = storyOf('seer');
  const approved = run('SEER_APPROVED').splice(0, Infinity, ...GUESTS);
  const came = Array.from({ length: 10 }, (_, index) => {
    const own = begin({ facts });
    answer({ visitorId: 'late-seer', accepted: true, day: index, own, facts });
    return own.guest;
  });
  assert.equal(new Set(came).size, 10);
  run('SEER_APPROVED').splice(0, Infinity, ...approved);
});
