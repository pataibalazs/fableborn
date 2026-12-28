// The two quests with numbers of their own: the bet with the king of the next village, and the cold winter.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, loadRules, sensibleKing } from './realm/kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const ZARK = 'zark-muckerberg';
const TOWN = { gold: 1500, bread: 60, wood: 60, people: 200, happiness: 70 };

// A kingdom on the morning of the day on which this quest begins, after some quiet weeks without deals.
function withQuest(id, { seed = 1, days = 24, amounts = TOWN } = {}) {
  const run = loadRules(seed);
  run(`[...LATE_STORIES.keys()].filter((id) => id !== '${id}').forEach((id) => LATE_STORIES.delete(id)); LATE_RULES.chance = 0;`);
  const kingdom = new TestKingdom({ seed, run, amounts });
  for (let day = 1; day < days; day += 1) {
    kingdom.playDay(alwaysNo);
    kingdom.sleep();
    kingdom.amounts = { ...amounts };
  }
  run('LATE_RULES.chance = 1');
  kingdom.playDay(alwaysNo);
  kingdom.amounts = { ...amounts };
  kingdom.sleep();
  kingdom.amounts = { ...amounts };
  assert.ok(kingdom.audience.late.isRunning(id), `${id} has not begun`);
  return kingdom;
}

const own = (kingdom, id) => plain(kingdom.audience.late.running[id] ?? null);
const paperOf = (kingdom) => plain(kingdom.audience.late.papers(kingdom.day, kingdom.amounts))[0];
const cardOf = (kingdom, id) => plain(kingdom.audience.effects.arrived.find((gift) => gift.id === `late-${id}`) ?? null);

function nextDay(kingdom, amounts = {}) {
  kingdom.sleep();
  kingdom.amounts = { ...kingdom.amounts, ...amounts };
}

test('King Hops asks for the bet, a no ends it, and a yes gives a paper with both numbers', () => {
  const refused = withQuest('neighbour');
  assert.equal(paperOf(refused), undefined, 'no paper before the answer');
  const seen = refused.playDay(alwaysNo);
  const visit = seen.find(({ request }) => request.id === 'neighbour');
  assert.match(visit.request.words, /500 gold/);
  assert.equal(own(refused, 'neighbour'), null);
  const king = withQuest('neighbour');
  king.playDay(({ id }) => id === 'neighbour');
  const { rows, bar } = paperOf(king);
  assert.deepEqual(rows.map(([label]) => label), ['Your people', 'His people', 'Evenings left', 'His plan for tonight']);
  assert.equal(rows[2][1], 4);
  assert.ok(bar.rival > 90, String(bar.rival));
});

test('without false news the other village stays above 90, and the king who loses pays, but never more than half of his gold', () => {
  const king = withQuest('neighbour');
  king.playDay((request) => request.id === 'neighbour' || request.id === ZARK);
  for (let evening = 2; evening <= 5; evening += 1) {
    nextDay(king, { gold: 800, happiness: 60 });
    assert.ok(own(king, 'neighbour').rival > 90);
    king.playDay(({ id }) => id === ZARK);
    king.audience.effects.stop(ZARK);
  }
  const card = cardOf(king, 'neighbour');
  assert.equal(own(king, 'neighbour'), null);
  assert.match(card.line, /You lost the bet/);
  assert.ok(card.change.gold <= -350 && card.change.gold >= -500, String(card.change.gold));
  assert.equal(card.picture, 'neighbour-bad');
});

test('Zark comes on the second day; whoever refuses him hears of the false news, and people with 85 win', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const king = withQuest('neighbour', { seed });
    king.playDay(({ id }) => id === 'neighbour');
    nextDay(king);
    const seen = king.playDay(alwaysNo);
    assert.ok(seen.some(({ request }) => request.id === ZARK), `seed ${seed}`);
    assert.match(cardOf(king, 'neighbour').line, /false news/);
    assert.equal(paperOf(king).rows[3][1], 'A party, but everybody quarrels');
    for (let evening = 3; evening <= 5; evening += 1) {
      nextDay(king);
      const again = king.playDay(alwaysNo);
      assert.ok(!again.some(({ request }) => request.id === ZARK), 'only once');
    }
    assert.ok(cardOf(king, 'neighbour'), `seed ${seed}`);
  }
  const { evening } = loadRules(1)("LATE_STORIES.get('neighbour')");
  const lastEvening = { evenings: 1, rival: 80, isOn: true, hasQuarrel: true };
  assert.equal(evening({ amounts: { ...TOWN, happiness: 85 }, own: lastEvening }).change.gold, 500);
  assert.equal(evening({ amounts: { ...TOWN, happiness: 60 }, own: lastEvening }).change.gold, -500);
});

test('the winter is announced three days before, and whoever sends for them finds the baker and the woodcutter', () => {
  const king = withQuest('winter');
  const [first] = king.playDay(({ id }) => id === 'winter').filter(({ request }) => request.id === 'winter');
  assert.equal(first.request.change.gold, -100);
  assert.match(first.request.words, /about \d+ bread and \d+ wood/);
  nextDay(king);
  assert.deepEqual(paperOf(king).rows[0], ['It begins', 'in 2 days']);
  for (const day of [1, 2]) {
    const seen = king.playDay(alwaysNo);
    const sellers = seen.filter(({ request }) => ['crumbs', 'timber-tom'].includes(request.id));
    assert.deepEqual(sellers.map(({ request }) => request.sells?.price), [2, 2], `day ${day}`);
    assert.equal(seen.length, 7);
    nextDay(king);
  }
  assert.deepEqual(paperOf(king).rows[0], ['Cold evenings left', 5]);
});

function playWinter(amounts) {
  const king = withQuest('winter');
  king.playDay(alwaysNo);
  const cards = [];
  while (own(king, 'winter')) {
    nextDay(king, { ...amounts, people: 200, happiness: 60 });
    king.playDay(alwaysNo);
    cards.push(cardOf(king, 'winter'));
  }
  return { king, cards };
}

test('full stores: twice the bread, some wood, and glad people; empty ones: people leave', () => {
  const good = playWinter({ bread: 300, wood: 300 });
  assert.equal(good.cards.length, 7);
  assert.deepEqual(good.cards.slice(0, 2), [null, null]);
  const { bread, wood } = good.cards[2].change;
  assert.ok(bread <= -10 && bread >= -12 && wood <= -8 && wood >= -10, `${bread} bread, ${wood} wood`); // about 200 people
  assert.match(good.cards[2].line, /The winter is here/);
  assert.equal(good.cards[3].line, undefined);
  assert.equal(good.cards[6].picture, 'winter-good');
  assert.equal(good.cards[6].change.happiness, 20);
  const bad = playWinter({ bread: 0, wood: 0 });
  assert.equal(bad.cards[6].picture, 'winter-bad');
  assert.ok(bad.cards[6].change.people <= -40, String(bad.cards[6].change.people));
  assert.ok(bad.cards[3].change.happiness < 0);
});

test('nobody asks for more than 24 wood in the first four days', () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { gold: 150, bread: 20, wood: 20, people: 15 } });
    for (let day = 1; day <= 4; day += 1) {
      const woods = kingdom.playDay(sensibleKing).map(({ request }) => request.change?.wood ?? 0);
      assert.ok(Math.min(...woods) >= -24, `seed ${seed}, day ${day}: ${woods}`);
      kingdom.sleep();
    }
  }
});
