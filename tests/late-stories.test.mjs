// When the traps and quests of a rich king begin, who comes because of them, and what of it is saved.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, alwaysYes, loadRules } from './realm/kingdom.mjs';

const RICH = { gold: 2000, bread: 200, wood: 200, people: 60, happiness: 60 };
const plain = (value) => JSON.parse(JSON.stringify(value));

// Only the stories of the test are in the game: one with two visitors, one quest, and one that asks for a usual guest.
const TEST_STORIES = `
  LATE_STORIES.clear();
  Object.assign(LATE_RULES, { chance: 1, firstDay: 2, daysBetween: 4 });
  const seen = [];
  addLateVisitor('test-lender', { name: 'The Test Lender', voice: { voice: 'gus', tone: 0 }, look: lateLook('lender') });
  addLateVisitor('test-friend', { name: 'The Test Friend', voice: { voice: 'gus', tone: 0 }, look: lateLook('friend') });
  addLateVisitor('test-giant', { name: 'The Test Giant', voice: { voice: 'gus', tone: 0 }, look: lateLook('giant') });
  addLateStory({
    id: 'lender', restDays: 9, most: { gold: 300 },
    isReady: ({ amounts, audience, facts }) => amounts.gold > 700 && Boolean(audience.guestBook) && !facts.has('no-lender'),
    begin: ({ day }) => ({ dueDay: day + 2, count: 1 }),
    visitorsOf: ({ day, own }) => (own.isPaid ? [] : ['test-friend', 'first:test-lender']),
    requestOf: ({ visitorId, own }) => ({ words: 'Give me 100 gold, says ' + visitorId + '. // Will you?', thanks: 'Yes.', sorry: 'No.', change: { gold: -100 }, changeIfRefused: { happiness: -1 } }),
    answer: ({ visitorId, accepted, own, amounts }) => {
      seen.push([visitorId, accepted, amounts.gold]);
      return accepted ? { ...own, isPaid: true } : null;
    },
    evening: ({ day, own }) => (day < own.dueDay ? { own, change: { gold: 5 } } : { own: null, change: { gold: 300 }, line: 'The gold is back.', picture: 'nothing-drawn' }),
    face: 'test-lender',
  });
  addLateStory({
    id: 'giant', isQuest: true, restDays: Infinity,
    isReady: ({ day }) => day > 12,
    begin: () => ({ evenings: 5, heard: 0 }),
    visitorsOf: ({ own }) => (own.evenings === 5 ? ['test-giant', 'nanette-slick'] : []),
    requestOf: () => ({ words: 'I stand in the way.', thanks: 'Ha.', sorry: 'Ho.' }),
    answer: ({ own }) => own,
    hears: ({ own }) => ({ ...own, heard: own.heard + 1 }),
    blocksRoad: () => true,
    evening: ({ own }) => ({ own: own.evenings > 1 ? { ...own, evenings: own.evenings - 1 } : null, change: { happiness: -1 }, name: 'The Giant' }),
    quest: ({ own }) => ({ title: 'The giant', goal: 'Wait.', rows: [['Evenings left', String(own.evenings)]], bar: { value: own.evenings, of: 5 } }),
  });
`;

function rich({ seed = 1, day = 1, amounts = RICH } = {}) {
  const run = loadRules(seed);
  run(TEST_STORIES);
  const kingdom = new TestKingdom({ seed, amounts, day, run });
  return kingdom;
}

const keepRich = (kingdom) => { kingdom.amounts = { ...RICH }; };
const isLate = ({ id }) => id.startsWith('test-');

test('nothing begins for a king who cannot pay, and the day has seven decisions with and without a story', () => {
  const poor = rich({ amounts: { ...RICH, gold: 700 } });
  for (let day = 1; day <= 8; day += 1) {
    assert.equal(poor.playDay(alwaysNo).length, 7);
    poor.amounts = { ...RICH, gold: 700 };
    poor.audience.noteMood(poor.amounts);
    poor.sleep();
  }
  assert.deepEqual(plain(poor.audience.late.begun), {});
  const king = rich();
  king.playDay(alwaysNo);
  keepRich(king);
  king.audience.noteMood(king.amounts);
  king.sleep();
  const seen = king.playDay(alwaysYes);
  assert.equal(seen.length, 7);
  assert.equal(seen[0].request.id, 'test-lender', 'the first one of the day');
  assert.deepEqual(seen.filter(({ request }) => isLate(request)).length, 2);
  assert.equal(seen[0].after.gold, seen[0].before.gold - 100, 'the price is the one that was said');
  assert.deepEqual(plain(seen[0].request.bubbles), ['Give me 100 gold, says test-lender.', 'Will you?']);
});

// Plays until the lender stands before the king on the next day.
function untilLender(seed = 1) {
  const king = rich({ seed });
  king.playDay(alwaysNo);
  keepRich(king);
  king.audience.noteMood(king.amounts);
  king.sleep();
  return king;
}

test('when a story ends with an answer, somebody else comes instead of its second visitor', () => {
  const king = untilLender();
  const seen = king.playDay((request) => !isLate(request));
  assert.equal(seen.length, 7);
  assert.equal(seen.filter(({ request }) => isLate(request)).length, 1);
  assert.deepEqual(plain(king.audience.late.running), {});
  assert.deepEqual(plain(king.audience.late.ended), { lender: 2 });
});

test('the evening brings what the story says, once, and tells it on a card with the name of its visitor', () => {
  const king = untilLender();
  king.playDay(alwaysYes);
  const [quiet] = king.audience.effects.arrived.filter((gift) => gift.isLate);
  assert.deepEqual(plain(quiet), { id: 'late-lender', isLate: true, change: { gold: 5 }, title: 'The Test Lender', look: 'test-lender', evenings: 0 });
  const again = king.audience.endDay(king.day, king.amounts);
  assert.deepEqual(plain(again), plain(king.amounts), 'not twice');
  king.sleep();
  king.playDay(alwaysNo);
  king.sleep();
  king.playDay(alwaysNo);
  const gift = king.audience.effects.arrived.find(({ isLate: isStory }) => isStory);
  assert.equal(gift.line, 'The gold is back.');
  assert.equal(gift.change.gold, 300);
  assert.equal(king.audience.personOfGift(gift).name, 'The Test Lender');
});

test('a new story begins on the fourth day after the last one, never the same twice in a row, and a quest never beside another', () => {
  const king = rich();
  const begins = [];
  for (let day = 1; day <= 40; day += 1) {
    king.playDay(alwaysYes);
    keepRich(king);
    king.audience.noteMood(king.amounts);
    const before = king.audience.late.lastBegin;
    king.sleep();
    const { lastBegin, lastId } = king.audience.late;
    if (lastBegin !== before) begins.push([king.day, lastId]);
  }
  const days = begins.map(([day]) => day);
  const breaks = days.slice(1).map((day, index) => day - days[index]);
  assert.ok(breaks.every((count) => count >= 4), String(days));
  assert.deepEqual(begins.map(([, id]) => id).slice(0, 3), ['lender', 'giant', 'lender']);
  assert.equal(begins.filter(([, id]) => id === 'giant').length, 1, 'only once');
});

test('nobody new comes while a story blocks the road, it hears the others, a usual guest can be asked for, and its paper has numbers', () => {
  const king = rich({ day: 1 });
  king.run('LATE_STORIES').delete('lender');
  let seen = [];
  while (!king.audience.late.isRunning('giant')) {
    king.playDay(alwaysNo);
    keepRich(king);
    king.audience.noteMood(king.amounts);
    king.sleep();
  }
  const [paper] = king.audience.late.papers(king.day, king.amounts);
  assert.deepEqual(plain(paper), { id: 'giant', look: 'giant', title: 'The giant', goal: 'Wait.', rows: [['Evenings left', '5']], bar: { value: 5, of: 5 } });
  seen = king.playDay(alwaysNo);
  const ids = seen.map(({ request }) => request.id);
  assert.ok(ids.includes('test-giant') && ids.includes('nanette-slick'), String(ids));
  assert.equal(king.audience.late.running.giant.heard, 6);
  assert.ok(!king.audience.effects.arrived.some(({ id }) => id === 'newcomers'));
});

test('no story begins before the eighth day of a kingdom, and then on every second day at most', () => {
  const run = loadRules();
  const { firstDay, daysBetween } = run('LATE_RULES');
  assert.deepEqual([firstDay, daysBetween], [8, 2]);
});

test('everything of a story is saved, days move with the admin panel, and older kingdoms open', () => {
  const king = untilLender();
  const before = plain(king.audience.late.pack());
  king.reopen();
  assert.deepEqual(plain(king.audience.late.pack()), before);
  assert.equal(king.playDay(alwaysYes)[0].request.id, 'test-lender');
  king.audience.late.moveDay(10);
  const { running, lastBegin } = king.audience.late;
  assert.deepEqual([running.lender.dueDay, running.lender.count, lastBegin], [14, 1, 12]);
  king.audience.late.unpack(undefined);
  assert.deepEqual(plain(king.audience.late.running), {});
  king.audience.late.unpack({ running: { unknown: {} } });
  assert.deepEqual(plain(king.audience.late.running), {});
});
