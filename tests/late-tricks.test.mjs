// The seven tricks for a rich king: Max Zipon, Sam Straw, the two maps, the dice, the thief, the bridge and Al Kemist.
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

test('Max Zipon keeps his word twice, asks for a lot, and runs away with it for ever', () => {
  const { gold, cards, visits, own } = playStory('macs', alwaysYes);
  assert.deepEqual(visits.map(({ request }) => request.change.gold), [-100, -200, -700]);
  assert.equal(gold, RICH.gold + 50 + 100 - 700);
  assert.deepEqual(cards.map(({ picture }) => picture), ['macs-good', 'macs-good', 'macs-bad']);
  assert.match(cards[2].line, /run away with your 700 gold/);
  assert.equal(own.isGone, true);
  visits.forEach(({ request }) => assert.doesNotMatch(request.words, /\bsure|certain|guarantee/i));
});

test('he brings the gold on the evening that he has named', () => {
  const { cards, visits } = playStory('macs', alwaysYes);
  const [first, second, third] = visits;
  assert.match(first.request.words, /tomorrow evening/);
  assert.equal(cards[0].day, first.day + 1);
  assert.equal(cards[1].day, second.day + 1);
  assert.match(third.request.words, /in two days/);
  assert.equal(cards[2].day, third.day + 2);
});

test('whoever says no to the large sum keeps the profit and hears about the others', () => {
  const { gold, cards } = playStory('macs', ({ change }) => change.gold > -300);
  assert.equal(gold, RICH.gold + 150);
  assert.match(cards.at(-1).line, /Not with yours/);
});

test('he never wants more than half of the gold, and waits for a richer king', () => {
  const start = { ...RICH, gold: 900 };
  const { visits } = playStory('macs', alwaysYes, { amounts: start });
  assert.equal(visits[2].request.change.gold, -500, 'half of 1050');
  const poor = storyOf('macs').visitorsOf({ day: 9, amounts: { gold: 600 }, own: { step: 2, comesDay: 5 } });
  assert.deepEqual(plain(poor), []);
});

test('Sam Straw comes back when he has left something, and never when he only gives his word', () => {
  [0, 1, 2].forEach((visit) => {
    const honest = playStory('loan', alwaysYes, { own: { isHonest: true, visit, comesDay: 1 } });
    assert.equal(honest.gold, RICH.gold + 150);
    assert.match(honest.visits[0].request.words, /horse|\bring\b|key/);
    assert.equal(honest.cards[0].day, 5);
    assert.equal(honest.own, null);
    const other = playStory('loan', alwaysYes, { own: { isHonest: false, visit, comesDay: 1 } });
    assert.equal(other.gold, RICH.gold - 400);
    assert.doesNotMatch(other.visits[0].request.words, /horse|\bring\b|key/);
    assert.equal(other.own.isGone, true);
  });
});

const TREASURE = (place, rhyme = 0) => ({ place, rhyme: storyOf('treasure').words.rhymes[place][rhyme], isRhymeKnown: false, bought: [] });
const MAPS = { mountain: 'late-treasure-left', lake: 'late-treasure-right' };

test('the right map brings 700 gold, the wrong one an empty hole, and both together a small loss', () => {
  Object.entries(MAPS).forEach(([place, brother]) => {
    const other = Object.values(MAPS).find((id) => id !== brother);
    const right = playStory('treasure', (request, id) => id === brother, { own: TREASURE(place) });
    assert.equal(right.gold, RICH.gold + 450);
    const wrong = playStory('treasure', (request, id) => id === other, { own: TREASURE(place) });
    assert.equal(wrong.gold, RICH.gold - 250);
    assert.equal(wrong.cards[0].picture, 'treasure-bad');
    const both = playStory('treasure', (request, id) => id in { [brother]: 1, [other]: 1 }, { own: TREASURE(place) });
    assert.equal(both.gold, RICH.gold - 50);
    assert.equal(both.cards[0].picture, 'treasure-good');
    const none = playStory('treasure', alwaysNo, { own: TREASURE(place) });
    assert.equal(none.gold, RICH.gold);
    assert.equal(none.own, null);
  });
});

test('the gossip comes first, her rhyme stays readable beside both brothers, and only for those who have paid', () => {
  const { visits } = playStory('treasure', (request, id) => id === 'late-gossip', { own: TREASURE('lake', 2) });
  assert.deepEqual(visits.map(({ visitorId }) => visitorId), ['late-gossip', MAPS.mountain, MAPS.lake]);
  const [gossip, ...brothers] = visits;
  assert.match(gossip.request.riddle, /boots/);
  brothers.forEach(({ request }) => assert.equal(request.note, gossip.request.riddle));
  const { visits: unpaid } = playStory('treasure', alwaysNo, { own: TREASURE('lake') });
  unpaid.slice(1).forEach(({ request }) => assert.equal(request.note, undefined));
});

test('every place has at least three rhymes with two lines, and none of them names the place', () => {
  const { rhymes } = storyOf('treasure').words;
  Object.values(rhymes).forEach((list) => {
    assert.ok(list.length >= 3);
    list.forEach((rhyme) => {
      assert.equal(rhyme.split(' / ').length, 2);
      assert.doesNotMatch(rhyme, /mountain|lake|brother|shirt|lie/i);
    });
  });
});

const CHANCES = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]; // of 36, for every sum

// What an offer brings in the long run, for a stake of 1.
function worthOf({ from, to, times }) {
  const wins = CHANCES.reduce((sum, count, total) => (from === undefined ? total <= to : total >= from) ? sum + count : sum, 0);
  return (wins * times - (36 - wins)) / 36;
}

test('every offer of the dice is what its list says: good or bad for the king', () => {
  const { good, bad } = run('DICE_OFFERS');
  good.forEach((offer) => assert.ok(worthOf(offer) > 0.1, JSON.stringify(offer)));
  bad.forEach((offer) => assert.ok(worthOf(offer) < -0.1, JSON.stringify(offer)));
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

test('the dice pay what was said, and after a win he comes for more, three days at most', () => {
  const offer = { from: 8, times: 2.5 };
  const winning = { round: 0, offer, faces: [4, 4], comesDay: 1 };
  const story = storyOf('dice');
  const request = story.requestOf({ own: winning });
  assert.match(request.words, /8 or more, you get 250 gold. If they make less, you pay me 100/);
  assert.equal(request.change.gold + request.luckChange.gold, 250);
  assert.match(request.thanks, /8/);
  const lost = story.requestOf({ own: { ...winning, faces: [3, 4] } });
  assert.equal(lost.luckChange, undefined);
  assert.equal(lost.change.gold, -100);
  const next = story.answer({ accepted: true, day: 1, own: winning });
  assert.deepEqual([next.round, next.comesDay], [1, 2]);
  assert.equal(story.answer({ accepted: false, day: 1, own: winning }), null);
  assert.equal(story.answer({ accepted: true, day: 1, own: { ...winning, faces: [1, 1] } }), null);
  assert.equal(story.answer({ accepted: true, day: 3, own: { ...winning, round: 2 } }), null);
});

test('the strong door keeps the thief out for ever, and without it a fifth of the gold is gone now and then', () => {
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

test('the bridge costs five days, says its whole price at once, and pays it back in two weeks', () => {
  const { visits, cards } = playStory('bridge', alwaysYes, { days: 5 });
  assert.equal(visits.length, 5);
  const [question] = visits;
  assert.match(question.request.words, /600 gold and 125 wood in all/);
  assert.equal(cards[0].day, 5);
  const costs = -visits.reduce((sum, { request }) => sum + request.change.gold, 0);
  assert.equal(costs, 600);
  const later = playStory('bridge', alwaysYes, { days: 5 + 14 });
  assert.ok(later.gold >= RICH.gold, 'the gold is back');
  assert.equal(later.people, RICH.people + 10);
  assert.match(later.cards.at(-1).line, /630 gold and 10 new people/);
});

test('a bridge that is given up falls down, and a no at the start costs nothing', () => {
  let days = 0;
  const half = playStory('bridge', () => { days += 1; return days < 3; });
  assert.equal(half.gold, RICH.gold - 240);
  assert.deepEqual(half.cards.map(({ picture }) => picture), ['bridge-bad']);
  const never = playStory('bridge', alwaysNo);
  assert.deepEqual([never.gold, never.cards.length, never.own], [RICH.gold, 0, null]);
});

test('Al Kemist only makes smoke, and he comes for a lot of wood', () => {
  const { gold, wood, cards } = playStory('alchemist', alwaysYes);
  assert.deepEqual([gold, wood], [RICH.gold - 200, RICH.wood - 60]);
  assert.equal(cards[0].picture, 'alchemist-bad');
  const { isReady } = storyOf('alchemist');
  assert.equal(isReady({ amounts: { gold: 2000, wood: 89 } }), false);
  assert.equal(isReady({ amounts: { gold: 2000, wood: 90 } }), true);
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
  ['macs', 'loan', 'treasure', 'dice', 'thief', 'bridge', 'alchemist'].forEach((id) => {
    const king = kingdomWith(id);
    const visitors = new Set();
    const cards = [];
    for (let day = 1; day <= 14; day += 1) {
      const seen = nextRichDay(king, (request) => request.id.startsWith('late-'));
      assert.equal(seen.length, 7, `${id}, day ${day}`);
      seen.filter(({ request }) => request.id.startsWith('late-')).forEach(({ request }) => visitors.add(request.id));
      cards.push(...king.audience.effects.arrived.filter(({ isLate, line }) => isLate && line));
    }
    const known = { macs: 1, loan: 1, treasure: 3, dice: 1, thief: 1, bridge: 1, alchemist: 1 };
    assert.equal(visitors.size, known[id], id);
    if (id !== 'dice') assert.ok(cards.length > 0, id);
    cards.forEach((gift) => assert.ok(king.audience.personOfGift(gift).name, id));
  });
});

test('the gossip is the first one of the day, and both brothers come on the same day', () => {
  const king = kingdomWith('treasure');
  nextRichDay(king, alwaysNo);
  const seen = king.playDay(alwaysYes).map(({ request }) => request.id);
  assert.equal(seen[0], 'late-gossip');
  assert.ok(seen.includes(MAPS.mountain) && seen.includes(MAPS.lake), String(seen));
});

test('what the dice bring is the number that was said, also in the purse of the kingdom', () => {
  const king = kingdomWith('dice');
  nextRichDay(king, alwaysNo);
  const { request, before, after } = king.playDay(alwaysYes).find(({ request: asked }) => asked.id === 'late-dice');
  const [, prize, stake] = request.words.match(/(\d+) gold\. .*pay me (\d+)/);
  const difference = after.gold - before.gold;
  assert.equal(difference, request.luckChange ? Number(prize) : -Number(stake));
});

test('a guest of a story never takes the place of an attacker', () => {
  const run = loadRules();
  const audience = run('new Audience()');
  audience.noteMood({ gold: 1000, bread: 1000, wood: 1000, people: 400, happiness: 50 });
  const attackers = ['grumbold', 'ragnar-lothbrok', 'attila-the-hungry'];
  const requests = attackers.map((id) => audience.introduce(audience.guestBook.requestOf(id)));
  const withStory = audience.withPlacesFor([{ id: 'late-loan' }], requests, 30);
  const ids = withStory.map(({ id }) => id);
  assert.deepEqual([...ids], attackers);
});
