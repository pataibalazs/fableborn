// The four tricks for a rich king: Max Iznop, the dice, the thief and Al Kemist.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, alwaysYes, loadRules } from './realm/kingdom.mjs';

const RICH = { gold: 2000, bread: 300, wood: 300, people: 60, happiness: 60 };
const plain = (value) => JSON.parse(JSON.stringify(value));
const run = loadRules(5);
const storyOf = (id) => run('LATE_STORIES').get(id);

// One story alone, day after day, without the rest of the kingdom. decide(request, visitorId) gives the answer, "opened" writes the
// story down and reads it again every evening. Returns { gold, wood, people, cards, visits, own } at the end.
function playStory(id, decide, { days = 12, own, amounts: start = RICH } = {}) {
  const story = storyOf(id);
  let amounts = { ...start };
  let memory = own ?? plain(story.begin({ day: 1, amounts }));
  const cards = [];
  const visits = [];
  const add = (change = {}) => Object.entries(change).forEach(([key, count]) => { amounts = { ...amounts, [key]: amounts[key] + count }; });
  for (let day = 1; day <= days && memory !== null; day += 1) {
    const names = story.visitorsOf({ day, amounts, own: memory });
    const ids = names.map((name) => name.replace('first:', ''));
    ids.forEach((visitorId) => {
      if (memory === null) return;
      const request = story.requestOf({ visitorId, day, amounts, own: memory });
      const accepted = decide(request, visitorId);
      visits.push({ day, visitorId, request, accepted });
      memory = plain(story.answer({ visitorId, accepted, request, day, amounts, own: memory }));
      if (accepted) [request.change, request.luckChange].forEach(add);
    });
    const evening = memory === null ? null : story.evening({ day, amounts, own: memory });
    if (!evening) continue;
    add(evening.change);
    if (evening.line) cards.push({ day, line: evening.line, picture: evening.picture });
    memory = plain(evening.own);
  }
  return { ...amounts, cards, visits, own: memory };
}

test('Max Iznop keeps his word twice, asks for a lot, and runs away with it for ever', () => {
  const { gold, cards, visits, own } = playStory('macs', alwaysYes);
  assert.deepEqual(visits.map(({ request }) => request.change.gold), [-100, -150, -1470]);
  assert.match(visits[2].request.words, /1470 from you I bring 2940/, '70% of the gold, and twice as much for it');
  assert.equal(gold, RICH.gold + 50 + 50 - 1470);
  assert.deepEqual(cards.map(({ picture }) => picture), ['macs-good', 'macs-good', 'macs-bad']);
  assert.match(cards[2].line, /run away with your 1470 gold/);
  assert.equal(own.isGone, true);
  visits.forEach(({ request }) => assert.doesNotMatch(request.words, /\bsure|certain|guarantee/i));
});

test('he brings the gold on the same evening, as he has said', () => {
  const { cards, visits } = playStory('macs', alwaysYes);
  visits.forEach(({ day, request }, index) => {
    assert.match(request.words, /this evening/);
    assert.equal(cards[index].day, day);
  });
});

test('whoever says no to the large sum keeps the profit and hears about the others', () => {
  const { gold, cards } = playStory('macs', ({ change }) => change.gold > -300);
  assert.equal(gold, RICH.gold + 100);
  assert.match(cards.at(-1).line, /Not with yours/);
});

test('he waits for a richer king before he asks for the large sum', () => {
  const poor = storyOf('macs').visitorsOf({ day: 9, amounts: { gold: 600 }, own: { step: 2, comesDay: 5 } });
  assert.deepEqual(plain(poor), []);
});

const CHANCES = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]; // of 36, for every sum

test('the king loses more often than he wins, and nothing else is better for one of them', () => {
  const { luckySum } = run('DICE_RULES');
  const wins = CHANCES.reduce((sum, count, total) => (total <= luckySum ? sum + count : sum), 0);
  assert.equal(wins, 15, 'of 36');
});

test('the dice are fair: every sum comes as often as it should', () => {
  const counts = Array(13).fill(0);
  const rounds = 36000;
  for (let i = 0; i < rounds; i += 1) {
    const { faces } = run('newDiceRound')(0, 1);
    faces.forEach((face) => assert.ok(face >= 1 && face <= 6 && Number.isInteger(face)));
    counts[faces[0] + faces[1]] += 1;
  }
  CHANCES.forEach((chance, sum) => assert.ok(Math.abs(counts[sum] - chance * 1000) < 260, `${sum}: ${counts[sum]}`));
});

test('the stake is a fifth of the gold, at least 200 and at most 1000', () => {
  const stakes = [700, 1000, 1500, 2500, 5000, 20000].map((gold) => run('stakeOfDice')({ gold }));
  assert.deepEqual(stakes, [200, 200, 300, 500, 1000, 1000]);
  const { visitorsOf } = storyOf('dice');
  const comesFor = (gold) => visitorsOf({ day: 1, amounts: { gold }, own: { comesDay: 1 } }).length;
  assert.deepEqual([comesFor(400), comesFor(390)], [1, 0], 'never more than half of the gold');
});

test('the king gets or pays the same sum, and after a win he comes again, three days at most', () => {
  const amounts = { ...RICH, gold: 2500 };
  const winning = { round: 0, faces: [2, 4], comesDay: 1 };
  const losing = { ...winning, faces: [3, 4] };
  const story = storyOf('dice');
  const request = story.requestOf({ own: winning, amounts });
  assert.match(request.words, /6 or less, you get 500 gold. If they make more, you pay me 500/);
  assert.equal(request.change.gold + request.luckChange.gold, 500);
  assert.match(request.thanks, /6/);
  const lost = story.requestOf({ own: losing, amounts });
  assert.equal(lost.luckChange, undefined);
  assert.equal(lost.change.gold, -500);
  const next = story.answer({ accepted: true, day: 1, own: winning });
  assert.deepEqual([next.round, next.comesDay], [1, 2]);
  assert.equal(story.answer({ accepted: false, day: 1, own: winning }), null);
  assert.equal(story.answer({ accepted: true, day: 1, own: losing }), null);
  assert.equal(story.answer({ accepted: true, day: 3, own: { ...winning, round: 2 } }), null);
});

test('at the strong door the thief is caught for ever, and without it a fifth of the gold is gone now and then', () => {
  const safe = playStory('thief', alwaysYes, { days: 60 });
  assert.equal(safe.gold, RICH.gold - 150);
  assert.equal(safe.wood, RICH.wood - 40);
  assert.deepEqual(safe.cards.map(({ picture }) => picture), ['thief-good']);
  assert.equal(safe.own.hasDoor, true);
  const open = playStory('thief', alwaysNo, { days: 60 });
  assert.ok(open.gold >= 560 && open.gold < RICH.gold, String(open.gold));
  assert.ok(open.cards.every(({ picture }) => picture === 'thief-bad'));
  assert.equal(open.cards[0].line, `A thief took ${RICH.gold / 5} gold in the night. The treasury has no strong door.`);
  const poor = playStory('thief', alwaysNo, { days: 60, amounts: { ...RICH, gold: 700 } });
  assert.equal(poor.gold, 700, 'he only comes to a rich king');
});

test('the king can flirt with the architect: she tells him off, goes without a door, and next time she only talks about the door', () => {
  const story = storyOf('thief');
  const own = plain(story.begin({ day: 1, amounts: RICH }));
  const first = run('withThird')(story.requestOf({ own }));
  assert.match(first.sorry, /not for compliments/);
  assert.equal(run('moodOfAnswer')(first, false), 'sad');
  assert.deepEqual(plain(first.changeIfRefused), {});
  const secondsFor = (accepted) => run('moreTimeToRead')({ thanks: 'Thank you!', sorry: first.sorry }, accepted);
  assert.ok(secondsFor(false) > 2, 'there is time to read it');
  assert.equal(secondsFor(true), 0, 'only what is said counts');
  const after = plain(story.answer({ request: first, accepted: false, day: 1, own }));
  assert.equal(after.hasDoor, undefined);
  const comesAgain = (day) => plain(story.visitorsOf({ day, amounts: RICH, own: after })).length > 0;
  assert.deepEqual([comesAgain(9), comesAgain(10)], [false, true]);
  const second = story.requestOf({ own: after });
  assert.match(second.words, /only talk about the door/);
  assert.match(second.third.thanks, /^AGAIN\?/);
});

test('Al Kemist only makes smoke, and he comes for a lot of wood', () => {
  const { gold, wood, cards } = playStory('alchemist', alwaysYes);
  assert.deepEqual([gold, wood], [RICH.gold * 0.85, RICH.wood * 0.6], '15% of the gold and 40% of the wood');
  assert.equal(cards[0].picture, 'alchemist-bad');
  const { isReady } = storyOf('alchemist');
  assert.equal(isReady({ amounts: { gold: 2000, wood: 149 } }), false);
  assert.equal(isReady({ amounts: { gold: 2000, wood: 150 } }), true);
  const poorer = storyOf('alchemist').requestOf({ amounts: { gold: 800, wood: 150 } });
  assert.deepEqual(plain(poorer.change), { gold: -200, wood: -100 }, 'and never less than this');
});

// ---- in a whole kingdom
function kingdomWith(id, seed = 3) {
  const own = loadRules(seed);
  const ids = [...own('LATE_STORIES').keys()];
  ids.filter((other) => other !== id).forEach((other) => own('LATE_STORIES').delete(other));
  own('LATE_RULES').chance = 1;
  return new TestKingdom({ seed, amounts: RICH, run: own });
}

function nextRichDay(king, decide) {
  const seen = king.playDay(decide);
  king.amounts = { ...RICH };
  king.audience.noteMood(king.amounts);
  king.sleep();
  king.reopen();
  return seen;
}

test('every trick begins, is saved every night, and leaves seven decisions a day', () => {
  ['macs', 'dice', 'thief', 'alchemist'].forEach((id) => {
    const king = kingdomWith(id);
    const visitors = new Set();
    const cards = [];
    for (let day = 1; day <= 14; day += 1) {
      const seen = nextRichDay(king, (request) => request.id.startsWith('late-'));
      assert.equal(seen.length, 7, `${id}, day ${day}`);
      seen.filter(({ request }) => request.id.startsWith('late-')).forEach(({ request }) => visitors.add(request.id));
      cards.push(...king.audience.effects.arrived.filter(({ isLate, line }) => isLate && line));
    }
    const known = { macs: 1, dice: 1, thief: 1, alchemist: 1 };
    assert.equal(visitors.size, known[id], id);
    if (id !== 'dice') assert.ok(cards.length > 0, id);
    cards.forEach((gift) => assert.ok(king.audience.personOfGift(gift).name, id));
  });
});

test('what the dice bring is the number that was said, also in the purse of the kingdom', () => {
  const king = kingdomWith('dice');
  nextRichDay(king, alwaysNo);
  const { request, before, after } = king.playDay(alwaysYes).find(({ request: asked }) => asked.id === 'late-dice');
  const [, prize, stake] = request.words.match(/get (\d+) gold\. .*pay me (\d+)/);
  const difference = after.gold - before.gold;
  assert.equal(difference, request.luckChange ? Number(prize) : -Number(stake));
});
