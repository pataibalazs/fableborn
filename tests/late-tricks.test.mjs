// The four tricks for a rich king: Max Iznop, the dice, the thief and Al Kemist.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, alwaysYes, loadRules } from './realm/kingdom.mjs';

const RICH = { gold: 2000, bread: 300, wood: 300, people: 60, happiness: 60 };
const RICH_TOWN = { ...RICH, people: 300 }; // for those who do not come to a village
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

test('Max Iznop keeps his word once, and later he runs away with the gold for ever', () => {
  const rules = run('MACS_RULES');
  rules.runsAway = 0;
  const honest = playStory('macs', alwaysYes, { days: 80 });
  assert.deepEqual(honest.visits.map(({ day }) => day), [1, 34, 67], 'every 33 days');
  const profits = honest.visits.map(({ request }) => request.loan.brings - request.loan.takes);
  assert.equal(honest.gold, RICH.gold + profits.reduce((sum, gold) => sum + gold, 0));
  rules.runsAway = 1;
  const { cards, visits, own } = playStory('macs', alwaysYes, { days: 80 });
  rules.runsAway = 1 / 3;
  assert.deepEqual(cards.map(({ picture }) => picture), ['macs-good', 'macs-bad'], 'never on the first visit');
  assert.ok(cards[1].line.includes(`run away with your ${visits[1].request.loan.takes} gold`), cards[1].line);
  assert.equal(own.isGone, true);
  visits.forEach(({ request }) => assert.doesNotMatch(request.words, /\bsure|certain|guarantee/i));
});

test('he brings the gold on the same evening, as he has said, and a no only sends him away for a while', () => {
  const { cards, visits } = playStory('macs', alwaysYes, { days: 3 });
  const [{ day, request }] = visits;
  assert.match(request.words, /this evening/);
  assert.equal(cards[0].day, day);
  const refused = playStory('macs', alwaysNo, { days: 40 });
  assert.equal(refused.gold, RICH.gold);
  assert.deepEqual(refused.visits.map((visit) => visit.day), [1, 34]);
});

test('he asks for a tenth to a quarter of the gold, and never for more than there is', () => {
  const { requestOf, visitorsOf } = storyOf('macs');
  const askedWith = (chance) => -requestOf({ amounts: { ...RICH, chance }, own: { step: 0 } }).change.gold;
  assert.deepEqual([askedWith(0), askedWith(1)], [200, 500]);
  assert.deepEqual(plain(visitorsOf({ day: 9, amounts: { ...RICH, gold: 20 }, own: { step: 1, comesDay: 5 } })), []);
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

test('the stake is a fifth of the gold, the win follows the town, and nobody plays who cannot pay', () => {
  const sums = (gold, people) => plain(run('sumsOfDice')({ ...RICH, gold, people }));
  assert.deepEqual([sums(150, 100), sums(2500, 100), sums(2500, 3000)], [{ stake: 100, win: 200 }, { stake: 500, win: 200 }, { stake: 500, win: 400 }]);
  const { visitorsOf } = storyOf('dice');
  const comesFor = (gold) => visitorsOf({ day: 1, amounts: { ...RICH, gold }, own: { comesDay: 1 } }).length;
  assert.deepEqual([comesFor(100), comesFor(90)], [1, 0]);
});

test('the king gets or pays the sums that were said, and after a win he comes again, three days at most', () => {
  const amounts = { ...RICH, gold: 2500 };
  const winning = { round: 0, faces: [2, 4], comesDay: 1 };
  const losing = { ...winning, faces: [3, 4] };
  const story = storyOf('dice');
  const request = story.requestOf({ own: winning, amounts });
  assert.match(request.words, /6 or less, you win 200 gold. If they make more, you pay me 500/);
  assert.equal(request.change.gold + request.luckChange.gold, 200);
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

test('at the strong door the thief is caught, after fifty days the door is worn out, and without one he may come to a full treasury', () => {
  const safe = playStory('thief', alwaysYes, { days: 45 });
  const [{ request }] = safe.visits;
  assert.deepEqual(plain(request.change), { gold: -300, wood: -40 });
  assert.equal(safe.gold, RICH.gold - 300);
  assert.deepEqual(safe.cards.map(({ picture }) => picture), ['thief-good']);
  const later = playStory('thief', alwaysYes, { days: 60 });
  assert.deepEqual(later.visits.map(({ day }) => day), [1, 51]);
  assert.match(later.visits[1].request.words, /worn out/);
  const nights = Array.from({ length: 200 }, () => playStory('thief', alwaysNo, { days: 20 }));
  const robbed = nights.filter(({ cards }) => cards.length > 0);
  assert.ok(robbed.length > 70 && robbed.length < 130, `${robbed.length} of 200`);
  robbed.forEach(({ cards, gold }) => {
    assert.equal(cards.length, 1);
    assert.ok(cards[0].day <= 3, 'on one of the next nights');
    assert.equal(cards[0].line, 'A thief took 600 gold in the night. The treasury has no strong door.');
    assert.equal(gold, RICH.gold - 600);
  });
  const poor = playStory('thief', alwaysNo, { days: 60, amounts: { ...RICH, gold: 700 } });
  assert.equal(poor.gold, 700, 'he only comes to a full treasury');
});

test('the king can flirt with the architect: she tells him off, goes without a door, and next time she only talks about the door', () => {
  const story = storyOf('thief');
  const own = plain(story.begin({ day: 1, amounts: RICH }));
  const first = run('withThird')(story.requestOf({ own, amounts: RICH }));
  assert.match(first.sorry, /not for compliments/);
  assert.equal(run('moodOfAnswer')(first, false), 'sad');
  assert.deepEqual(plain(first.changeIfRefused), {});
  const secondsFor = (accepted) => run('moreTimeToRead')({ thanks: 'Thank you!', sorry: first.sorry }, accepted);
  assert.ok(secondsFor(false) > 2, 'there is time to read it');
  assert.equal(secondsFor(true), 0, 'only what is said counts');
  const after = plain(story.answer({ request: first, accepted: false, day: 1, own }));
  assert.equal(after.hasDoor, undefined);
  const comesAgain = (day) => plain(story.visitorsOf({ day, amounts: RICH, own: after })).length > 0;
  assert.deepEqual([comesAgain(50), comesAgain(51)], [false, true]);
  const second = story.requestOf({ own: after, amounts: RICH });
  assert.match(second.words, /only talk about the door/);
  assert.match(second.third.thanks, /^AGAIN\?/);
});

test('Al Kemist only makes smoke, and he only comes to a town with enough people, gold and wood', () => {
  const town = { ...RICH, people: 300 };
  const { gold, wood, cards } = playStory('alchemist', alwaysYes, { days: 1, amounts: town });
  assert.deepEqual([gold, wood], [RICH.gold * 0.85, RICH.wood - 40]);
  assert.equal(cards[0].picture, 'alchemist-bad');
  const { isReady } = storyOf('alchemist');
  const comesTo = (amounts) => isReady({ amounts: { ...town, ...amounts } });
  assert.deepEqual([comesTo({}), comesTo({ people: 199 }), comesTo({ wood: 39 }), comesTo({ gold: 49 })], [true, false, false, false]);
});

// ---- in a whole kingdom
function kingdomWith(id, seed = 3) {
  const own = loadRules(seed);
  const ids = [...own('LATE_STORIES').keys()];
  ids.filter((other) => other !== id).forEach((other) => own('LATE_STORIES').delete(other));
  Object.assign(own('LATE_RULES'), { chance: 1, firstDay: 2 });
  return new TestKingdom({ seed, amounts: RICH_TOWN, run: own });
}

function nextRichDay(king, decide) {
  const seen = king.playDay(decide);
  king.amounts = { ...RICH_TOWN };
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
  const [, prize, stake] = request.words.match(/win (\d+) gold\. .*pay me (\d+)/);
  const difference = after.gold - before.gold;
  assert.equal(difference, request.luckChange ? Number(prize) : -Number(stake));
});
