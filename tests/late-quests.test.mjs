// The two quests with numbers of their own: the bet with the king of the next village, and the cold winter.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, loadRules, sensibleKing } from './realm/kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const TOWN = { gold: 1500, bread: 60, wood: 60, people: 200, happiness: 70 };
const LARGE_TOWN = { ...TOWN, people: 300 }; // King Hops does not bet with a smaller one

// A kingdom on the morning of the day on which this quest begins, after some quiet weeks without deals.
function withQuest(id, { seed = 1, days = 24, amounts = TOWN } = {}) {
  const run = loadRules(seed);
  run(`[...LATE_STORIES.keys()].filter((id) => id !== '${id}').forEach((id) => LATE_STORIES.delete(id)); LATE_RULES.chance = 0;`);
  run('Object.assign(TRIBUTE_RULES, { gold: Infinity, people: Infinity })'); // no war with the Great Kingdom, so nobody else takes people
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
  const refused = withQuest('neighbour', { amounts: LARGE_TOWN });
  assert.equal(paperOf(refused), undefined, 'no paper before the answer');
  const seen = refused.playDay(alwaysNo);
  const visit = seen.find(({ request }) => request.id === 'neighbour');
  assert.match(visit.request.words, /you get 80 gold\. If not, I get \d+ gold/);
  assert.equal(own(refused, 'neighbour'), null);
  const king = withQuest('neighbour', { amounts: LARGE_TOWN });
  king.playDay(({ id }) => id === 'neighbour');
  const { rows, bar } = paperOf(king);
  assert.deepEqual(rows.map(([label]) => label), ['Your people', 'His people', 'Evenings left']);
  assert.equal(rows[2][1], 4);
  assert.ok(bar.rival >= 80 && bar.rival <= 90, String(bar.rival));
});

test('the other village stays between 80 and 90, and the king who loses pays what was said, but never more than he has', () => {
  const king = withQuest('neighbour', { amounts: LARGE_TOWN });
  king.playDay(({ id }) => id === 'neighbour');
  let said;
  for (let evening = 2; evening <= 5; evening += 1) {
    nextDay(king, { gold: 800, happiness: 60 });
    const { rival, lose } = own(king, 'neighbour');
    said = lose;
    assert.ok(rival >= 80 && rival <= 90, String(rival));
    king.playDay(alwaysNo);
  }
  const card = cardOf(king, 'neighbour');
  assert.equal(own(king, 'neighbour'), null);
  assert.match(card.line, /You lost the bet/);
  assert.equal(card.change.gold, -said);
  assert.equal(card.picture, 'neighbour-bad');
  const { evening } = king.run("LATE_STORIES.get('neighbour')");
  const poor = { ...LARGE_TOWN, gold: 30, happiness: 60 };
  assert.equal(evening({ amounts: poor, own: { evenings: 1, rival: 80, isOn: true, win: 80, lose: 300 } }).change.gold, -30);
});

test('people with more happiness than his win the bet, and Zark has nothing to do with it', () => {
  const run = loadRules(1);
  const { evening, visitorsOf } = run("LATE_STORIES.get('neighbour')");
  const lastEvening = { evenings: 1, rival: 80, isOn: true }; // as older kingdoms have saved it
  assert.equal(evening({ amounts: { ...TOWN, happiness: 95 }, own: lastEvening }).change.gold, 500);
  assert.equal(evening({ amounts: { ...TOWN, happiness: 60 }, own: lastEvening }).change.gold, -500);
  assert.deepEqual(plain(visitorsOf({ day: 26, own: { beginDay: 25, isOn: true } })), []);
});

test('the winter is announced three days before, and a warm storeroom has its price', () => {
  const king = withQuest('winter');
  const [first] = king.playDay(({ id }) => id === 'winter').filter(({ request }) => request.id === 'winter');
  assert.deepEqual(plain(first.request.change), { gold: -150, wood: -40 });
  assert.match(first.request.words, /one loaf in five/);
  nextDay(king);
  assert.deepEqual(paperOf(king).rows[0], ['It begins', 'in 2 days']);
  for (const day of [1, 2]) {
    assert.equal(king.playDay(alwaysNo).length, 7, `day ${day}`);
    nextDay(king);
  }
  assert.deepEqual(paperOf(king).rows[0], ['Cold evenings left', 5]);
});

function playWinter(bread, isPrepared) {
  const king = withQuest('winter');
  king.playDay(({ id }) => isPrepared && id === 'winter');
  const cards = [];
  while (own(king, 'winter')) {
    nextDay(king, { bread, people: 200, happiness: 60 });
    king.playDay(alwaysNo);
    cards.push(cardOf(king, 'winter'));
  }
  return cards;
}

test('the frost ruins a fifth of the bread, but nothing in a warm storeroom', () => {
  const cold = playWinter(300, false);
  assert.equal(cold.length, 7);
  assert.deepEqual(cold.slice(0, 2), [null, null]);
  const { bread } = cold[2].change;
  assert.ok(bread <= -50 && bread >= -65, String(bread)); // 300 without the supper
  assert.match(cold[2].line, /ruins one loaf in five/);
  assert.equal(cold[3].line, undefined);
  const warm = playWinter(300, true);
  assert.match(warm[2].line, /storeroom is warm/);
  assert.equal(warm[2].change.bread, undefined);
  [cold, warm].forEach((cards) => assert.equal(cards[6].picture, 'winter-good'));
  assert.deepEqual(plain(warm[6].change), { happiness: 10 });
  const lastCold = plain(cold[6].change);
  assert.equal(lastCold.happiness, 10);
  assert.ok(lastCold.bread <= -50 && lastCold.bread >= -65, `also on the last evening: ${lastCold.bread}`);
});

test('a fifth of the people leaves when the bread has run out in the winter', () => {
  const hungry = playWinter(0, true);
  assert.equal(hungry[6].picture, 'winter-bad');
  assert.ok(hungry[6].change.people <= -35 && hungry[6].change.people >= -45, String(hungry[6].change.people));
  assert.equal(hungry[6].change.happiness, undefined);
});

test('the paper of the winter says how much bread is enough', () => {
  const kingdom = new TestKingdom({ seed: 1, amounts: { bread: 7, people: 200 } });
  const { audience, run } = kingdom;
  const { quest } = run('LATE_STORIES').get('winter');
  const own = { isKnown: true, evenings: 5, isPrepared: true };
  const { bars: [bar] } = quest({ day: 1, amounts: { gold: 100, people: 200, bread: 7, happiness: 50 }, own, audience });
  assert.deepEqual([bar.value, bar.of], [27, 40], 'what is there and the 20 loaves of the baker, for the supper of 200 people');
});

test('nobody asks for more than 24 wood in the first four days', () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { gold: 150, bread: 20, wood: 20, people: 15 } });
    for (let day = 1; day <= 4; day += 1) {
      const isUsual = ({ request }) => !kingdom.run('LATE_VISITORS').has(request.id); // the others only come to a king with much gold
      const usual = kingdom.playDay(sensibleKing).filter(isUsual);
      const woods = usual.map(({ request }) => request.change?.wood ?? 0);
      assert.ok(Math.min(...woods) >= -24, `seed ${seed}, day ${day}: ${woods}`);
      kingdom.sleep();
    }
  }
});
