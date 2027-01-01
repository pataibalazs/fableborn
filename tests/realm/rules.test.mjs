// Debt, taxes, happiness and unrest: the rules alone, and kingdoms that are played with them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gameFile } from '../load-game.mjs';
import { MONDAY, openPage, PLANS, TUESDAY } from '../open-page.mjs';
import { alwaysNo, alwaysYes, loadRules, seededRandom, sensibleKing, TestKingdom } from './kingdom.mjs';

const run = loadRules();
const rules = run(`({
  STOCK_LIMITS, HAPPINESS_RULES, GROWTH, DEBT_RULES, UNREST_RULES, REALM_VISITORS, REALM_WORDS, amountsAfter, amountsOfMorning, arrivalsFor, calmingFor, bringsHelp, goodsInNeed, changeOfAnswer, countOfLeaving,
  eveningLineAbout, isKingdom, leavingLine, levelOf, missingGoodFor, moodOf, whyNotPayable, readyRequest, realmRequest, realmVisitorsAfter, giftsOfRealm, withHappiness, morningLine, offerOfCollector,
})`);
const plain = (value) => JSON.parse(JSON.stringify(value));
const RICH = { gold: 500, bread: 300, wood: 300, people: 100, happiness: 50 };
const WORST = { gold: -300, bread: 0, wood: -20, happiness: 0 };
const newBakery = (values = {}) => Object.assign(run('new Bakery()'), values);
const eveningGifts = (amounts, bakery = newBakery()) => {
  const plan = bakery.planFor(amounts);
  return plain(rules.giftsOfRealm(amounts, plan));
};
const isWhole = (amounts) => Object.values(amounts).every(Number.isInteger);

test('a price may lead exactly to the limit and not one further', () => {
  const debts = { gold: 300, bread: 0, wood: 20, people: -5 }; // the last five always stay
  Object.entries(debts).forEach(([key, debt]) => {
    const amounts = { ...RICH, [key]: 7 };
    const toTheLimit = { [key]: -(7 + debt) };
    const oneMore = { [key]: -(8 + debt) };
    assert.equal(rules.missingGoodFor(toTheLimit, amounts), undefined, `${key} to the limit`);
    assert.equal(rules.missingGoodFor(oneMore, amounts), key, `${key} one further`);
    const after = rules.amountsAfter(amounts, toTheLimit);
    assert.equal(after[key], 0 - debt);
  });
});

test('at the limit everything that costs is blocked, and everything free or good is not', () => {
  const amounts = { ...WORST, people: 10 };
  assert.equal(rules.missingGoodFor({ gold: -1 }, amounts), 'gold');
  assert.equal(rules.missingGoodFor({ gold: -1, bread: 5 }, amounts), 'gold');
  assert.equal(rules.missingGoodFor({ gold: 9, bread: -1 }, amounts), 'bread');
  assert.equal(rules.missingGoodFor({ gold: 9 }, amounts), undefined);
  assert.equal(rules.missingGoodFor({}, amounts), undefined);
  assert.equal(rules.missingGoodFor(undefined, amounts), undefined);
});

test('the reason beside a grey button is true: what people lend, what is needed and what is owed', () => {
  const reason = (change, amounts) => rules.whyNotPayable(change, { ...RICH, ...amounts });
  assert.equal(reason({ gold: -500 }, { gold: 200 }), '');
  assert.equal(reason({ gold: -500 }, { gold: 199 }), 'You can only borrow 300 gold. This needs 200 in your purse.');
  assert.equal(reason({ gold: -500 }, { gold: 150 }), 'You can only borrow 300 gold. This needs 200 in your purse.');
  assert.equal(reason({ gold: -301 }, { gold: 0 }), 'You can only borrow 300 gold. This needs 1 in your purse.');
  assert.equal(reason({ gold: -300 }, { gold: -20 }), 'You can borrow 300 gold. You already owe 20.');
  assert.equal(reason({ gold: -200 }, { gold: -120 }), 'You can borrow 300 gold. You already owe 120.');
  assert.equal(reason({ gold: -12 }, { gold: -289 }), 'You can borrow 300 gold. You already owe 289.');
  [-290, -300].forEach((gold) => assert.equal(reason({ gold: -20 }, { gold }), rules.REALM_WORDS.blocked.gold));
  assert.equal(reason({ bread: -25 }, { bread: 4 }), rules.REALM_WORDS.tooMuch.bread);
  assert.equal(reason({ gold: -150, wood: -60 }, { wood: 39 }), 'You can only borrow 20 wood. For this you need 40 of your own.');
  assert.equal(reason({ wood: -15 }, { wood: -6 }), 'You can borrow 20 wood. You already owe 6.');
  assert.equal(reason({ wood: -25 }, { wood: 5 }), '');
  assert.equal(reason({ wood: -1 }, { wood: -20 }), rules.REALM_WORDS.blocked.wood);
  assert.equal(reason({ bread: -5 }, { bread: 5 }), '');
  assert.equal(reason({ bread: -1 }, { bread: 0 }), rules.REALM_WORDS.blocked.bread);
  assert.equal(reason({ people: -5 }, { people: 3 }), rules.REALM_WORDS.blocked.people);
  assert.equal(reason({ gold: 30 }, { gold: -300 }), '');
  assert.equal(reason(undefined, {}), '');
});

test('no amount falls below its limit, whatever happens', () => {
  const amounts = { gold: -299, bread: 19, wood: 0, people: 3, happiness: 1 };
  const after = rules.amountsAfter(amounts, { gold: -50, bread: -50, wood: -50, people: -50, happiness: -50 });
  assert.deepEqual(plain(after), { gold: -300, bread: 0, wood: -20, people: 3, happiness: 0 });
  assert.equal(rules.amountsAfter({ ...RICH, people: 8 }, { people: -50 }).people, 5, 'the last five stay');
});

test('happiness is a scale from 0 to 100, and people who come or go do not move it', () => {
  const amounts = { ...RICH, people: 100, happiness: 80 };
  assert.equal(rules.amountsAfter(amounts, { people: 7 }).happiness, 80);
  assert.equal(rules.amountsAfter(amounts, { people: -10 }).happiness, 80);
  assert.equal(rules.amountsAfter(amounts, { happiness: 999 }).happiness, 100);
  assert.equal(rules.amountsAfter(amounts, { happiness: -999 }).happiness, 0);
});

test('every yes moves the happiness, a joke and a villager most, equally in a small and in a big kingdom, and a no costs nothing by itself', () => {
  const stepOf = (role, accepted, people, happiness = 45) => rules.changeOfAnswer({ id: 'x', change: { gold: -3 }, changeIfRefused: {} }, accepted, role, { people, happiness }).happiness;
  const others = ['trade', 'lasting'];
  others.forEach((role) => {
    assert.ok(stepOf('villager', true, 10) > stepOf(role, true, 10), role);
    assert.ok(stepOf(role, true, 10) > 0);
  });
  assert.ok(stepOf('funny', true, 10) >= stepOf('villager', true, 10));
  assert.ok(stepOf(undefined, true, 10) > 0, 'somebody without a role');
  ['villager', 'funny', 'trade', 'lasting'].forEach((role) => {
    assert.equal(stepOf(role, true, 5000), stepOf(role, true, 5), role);
    assert.equal(stepOf(role, false, 10), undefined, role);
  });
  const hurts = rules.changeOfAnswer({ id: 'x', changeIfRefused: { happiness: -3 } }, false, 'villager', { people: 10, happiness: 50 });
  assert.equal(hurts.happiness, -3, 'only when somebody is hurt by the no');
  assert.ok(stepOf('villager', true, 10, 60) < stepOf('villager', true, 10, 40), 'a yes is worth less to happy people');
  const change = rules.changeOfAnswer({ id: 'x', change: { gold: -3 } }, true, 'funny', { people: 10, happiness: 50 });
  assert.equal(change.gold, -3);
});

test('between the ends of the scale every yes to everybody can be seen', () => {
  [1, 25, 39, 49, 50, 51, 99].forEach((happiness) => {
    ['villager', 'funny', 'trade', 'lasting', undefined].forEach((role) => {
      const before = { ...RICH, happiness };
      const change = rules.changeOfAnswer({ id: 'x', change: {}, changeIfRefused: {} }, true, role, before);
      const { happiness: later } = rules.amountsAfter(before, change);
      assert.ok(later > happiness, `${role}: from ${happiness} to ${later}`);
    });
  });
});

test('every night the mood goes five back to the average, from above and from below', () => {
  const morningAfter = (happiness) => rules.amountsOfMorning({ ...RICH, happiness }).happiness;
  assert.equal(morningAfter(90), 85);
  assert.equal(morningAfter(53), 50);
  assert.equal(morningAfter(51), 50);
  assert.equal(morningAfter(50), 50);
  assert.deepEqual([48, 40, 0].map(morningAfter), [50, 45, 5]);
  assert.equal(rules.amountsOfMorning({ ...RICH, happiness: 40 }, 5).happiness, 35, 'who is hungry sleeps badly');
  const hungry = rules.amountsOfMorning({ ...RICH, happiness: 90 }, 5);
  assert.equal(hungry.happiness, 80, 'hunger comes on top of it');
});

test('calm, grumbling and unrest begin exactly where they should, however many people there are', () => {
  const moodAt = (happiness, people = 100) => rules.moodOf({ people, happiness });
  [1, 100, 5000].forEach((people) => {
    const moods = [100, 50, 40, 39, 31, 30, 29, 0].map((happiness) => moodAt(happiness, people));
    assert.deepEqual(moods, ['calm', 'calm', 'calm', 'grumbling', 'grumbling', 'grumbling', 'unrest', 'unrest']);
  });
  assert.equal(moodAt(3, 0), 'calm', 'an empty kingdom has nobody who could be angry');
});

test('an average town grows by 8 of 100 people up to a hundred, more slowly above, and always rounded up', () => {
  const arriving = (people, happiness = 50) => rules.arrivalsFor({ people, happiness });
  assert.deepEqual([1, 10, 20, 21, 99, 100].map((people) => arriving(people)), [1, 1, 2, 2, 8, 8]);
  assert.deepEqual([1000, 2000, 3000, 20000, 400000].map((people) => arriving(people)), [25, 40, 45, 300, 6000]);
  for (let people = 1; people <= 4000; people += 1) assert.ok(people + arriving(people) >= people - 1 + arriving(people - 1), `${people} people`);
});

test('happiness multiplies the growth: it hardly grows at 30, and nobody comes below it', () => {
  const arriving = (people, happiness) => rules.arrivalsFor({ people, happiness });
  assert.deepEqual([100, 75, 50, 40, 30, 29, 0].map((happiness) => arriving(1000, happiness)), [100, 60, 40, 23, 5, 0, 0]);
  assert.equal(arriving(5, 30), 1, 'as long as anybody comes, there is at least one');
  assert.equal(arriving(0, 50), 1, 'also into an empty town');
  for (let happiness = 1; happiness <= 100; happiness += 1) {
    const isMoreOrEqual = arriving(5000, happiness) >= arriving(5000, happiness - 1);
    assert.ok(isMoreOrEqual, `from ${happiness - 1} to ${happiness}`);
  }
});

test('every evening brings the tax and the bread, takes the supper, and brings either new people or people who leave', () => {
  const giftsAt = (happiness, bakery) => eveningGifts({ ...RICH, people: 100, happiness }, bakery).map(({ id, change }) => [id, change]);
  const usual = [['taxes', { gold: 55 }], ['supper', { bread: -20 }]];
  assert.deepEqual(giftsAt(100, newBakery({ bought: { oven: 1, worker: 0, shelf: 0 } })), [...usual, ['newcomers', { people: 20 }]]);
  assert.deepEqual(giftsAt(29), [['taxes', { gold: 32 }], ['supper', { bread: -20 }], ['leavers', { people: -2 }]]);
  assert.deepEqual(giftsAt(0), [['taxes', { gold: 0 }], ['supper', { bread: -20 }], ['leavers', { people: -30 }]]);
  const poor = { ...RICH, bread: 12 };
  const [, baked] = eveningGifts(poor);
  assert.deepEqual([baked.id, baked.change], ['bakery', { bread: 8, gold: -8 }]);
  const morning = rules.amountsOfMorning(RICH);
  assert.deepEqual([morning.gold, morning.people], [RICH.gold, RICH.people], 'nothing more comes in the night');
});

test('the more people, the more tax, but nobody pays more than 2 gold', () => {
  const taxAt = (people) => run('taxOf')({ ...RICH, people });
  assert.deepEqual([0, 5, 27, 28, 199, 200, 599, 600, 1000, 1001, 1500, 2000, 3000, 4000, 4001, 5000, 5001, 6001, 7001, 8001, 9000, 9001, 10000, 90000].map(taxAt), [0, 10, 54, 55, 55, 150, 150, 240, 240, 330, 330, 430, 630, 830, 1030, 1030, 1230, 1430, 1630, 1830, 1830, 2030, 2030, 2230]);
});

test('at the top of every step the tax still pays the bread of everybody, with a little left', () => {
  const tops = [199, 599, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];
  const left = tops.map((people) => run('taxOf')({ people, happiness: 50 }) - run('loavesFor')({ people }));
  assert.deepEqual(left, [16, 31, 40, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]);
});

test('below the average unhappy people pay less and less tax, and at 0 nothing', () => {
  const taxAt = (happiness) => run('taxOf')({ people: 100, happiness });
  assert.deepEqual([100, 50, 40, 25, 0].map(taxAt), [55, 55, 44, 28, 0]);
});

test('every evening one loaf is eaten for 5 people', () => {
  const eatenBy = (people) => run('loavesFor')({ people });
  assert.deepEqual([4, 5, 9, 10, 100, 9000].map(eatenBy), [0, 1, 1, 2, 20, 1800]);
});

test('the morning says why the people are less happy, with the number that is really missing', () => {
  const evenings = [[76, 0], [50, 5], [80, 10], [1, 5], [50, 0], [0, 15]];
  const lines = evenings.map(([happiness, hunger]) => {
    const before = { ...RICH, happiness };
    const line = rules.morningLine(before, hunger);
    const lost = happiness - rules.amountsOfMorning(before, hunger).happiness;
    if (lost > 0) assert.ok(line.includes(`\u2212${lost} happiness`), line);
    else assert.equal(line, '');
    return line;
  });
  assert.match(lines[0], /^Yesterday's joy is gone/);
  assert.match(lines[1], /no bread/);
  assert.match(lines[2], /joy is gone, and there was no bread/);
});

test('whoever takes at least 40 gold for joy gives all of it, also to happy people', () => {
  const joyOf = (gold, happiness) => rules.changeOfAnswer({ id: 'x', change: { gold: -gold, happiness: 10 } }, true, 'trade', { ...RICH, happiness }).happiness;
  assert.deepEqual([joyOf(40, 40), joyOf(40, 90), joyOf(39, 40), joyOf(39, 90)], [10, 10, 10, 2]);
});

test('a no to an unfair law or to a theft makes the people a little happier', () => {
  const { guests } = run('new GuestBook()');
  const refusalOf = (id, words) => guests.get(id).visits.find((visit) => visit.words.includes(words)).changeIfRefused;
  assert.deepEqual(plain(refusalOf('chancellor-quillby', 'loud goose')), { happiness: 1 });
  assert.deepEqual(plain(refusalOf('midnight-mittens', 'open cupboard')), { happiness: 1 });
});

test('nothing grows without an end, so a kingdom can always be saved', () => {
  let amounts = { ...RICH, happiness: 100 };
  const bakery = newBakery({ ownBakers: 1e12 });
  for (let day = 0; day < 1000; day += 1) {
    const gifts = eveningGifts(amounts, bakery);
    amounts = gifts.reduce((before, { change }) => rules.amountsAfter(before, change), amounts);
  }
  assert.equal(amounts.people, 1e12);
  assert.ok(Number.isSafeInteger(amounts.people));
});

test('below 30 people leave every evening, the unhappier the more, but five always stay', () => {
  const leavingOf = (people, happiness) => rules.countOfLeaving({ people, happiness });
  assert.deepEqual([leavingOf(1000, 30), leavingOf(1000, 0)], [0, 300]);
  assert.ok(leavingOf(1000, 29) >= 10);
  for (let happiness = 1; happiness < 30; happiness += 1) assert.ok(leavingOf(1000, happiness) < leavingOf(1000, happiness - 1), `at ${happiness}`);
  assert.deepEqual([[7, 0], [6, 0], [5, 0], [2, 0], [50, 29]].map(([people, happiness]) => leavingOf(people, happiness)), [2, 1, 0, 0, 1]);
});

test('the tax collector comes to everybody who owes gold, and never leaves a choice', () => {
  const isComing = (gold) => rules.realmVisitorsAfter({ ...RICH, gold }).some(({ id }) => id === 'tax-collector');
  assert.deepEqual([50, 0, -1, -300].map(isComing), [false, false, true, true]);
  const request = rules.realmRequest({ id: 'tax-collector' });
  const isForcedAt = (gold) => rules.readyRequest(request, 3, { ...RICH, gold }).isForced;
  assert.deepEqual([-1, -189, -290, -300].map(isForcedAt), [true, true, true, true]);
});

test('he fills the purse up to 100 gold, takes nobody away and hurts more than any no to a guest, the more the deeper the debt was', () => {
  const { guests } = run('new GuestBook()');
  const losses = [...guests.values()].flatMap(({ visits }) => visits.map(({ changeIfRefused }) => -(changeIfRefused?.happiness ?? 0)));
  const dearestNo = Math.max(...losses);
  const request = rules.realmRequest({ id: 'tax-collector' });
  [[-1, 5, 17], [-60, 100, 18], [-300, 60000, 23]].forEach(([gold, people, sadness]) => {
    const { change } = rules.readyRequest(request, 3, { ...RICH, gold, people });
    assert.deepEqual(plain(change), { gold: 100 - gold, happiness: -sadness });
    assert.ok(-change.happiness > 2 * dearestNo);
  });
});

test('each time within a week he hurts more, and after a quiet week it begins again', () => {
  const costOn = (taxDays, day) => -rules.offerOfCollector({ gold: 60 }, taxDays, day).change.happiness;
  assert.deepEqual([costOn([], 5), costOn([5], 6), costOn([5, 6], 7), costOn([5, 6, 7], 8)], [15, 20, 25, 25]);
  assert.deepEqual([costOn([5], 12), costOn([5], 13)], [20, 15]);
  const audience = run('new Audience()');
  const request = rules.realmRequest({ id: 'tax-collector' });
  const amounts = { ...RICH, gold: -50 };
  const costNow = (day) => -audience.readyRequest(request, day, amounts).change.happiness;
  audience.record(request, 3, false, 1);
  assert.equal(costNow(4), 18, 'he has collected nothing');
  audience.record(request, 4, true, 1);
  assert.equal(costNow(5), 23);
  const reopened = run('new Audience()');
  const packed = plain(run('packAudience')(audience, []));
  run('unpackAudience')(reopened, { ...packed, day: 5, decisions: 0 });
  assert.deepEqual([plain(reopened.taxDays), reopened.angryDay], [[4], 0]);
});

test('after a no the angry villagers take a tenth of the gold and at least 50, but never more than there is', () => {
  const takenFrom = (gold) => {
    const request = rules.readyRequest(rules.realmRequest({ id: 'angry-villagers' }), 3, { ...RICH, gold, happiness: 10 });
    return plain(request.changeIfRefused);
  };
  assert.deepEqual([2000, 400, 50, 30].map(takenFrom), [{ gold: -200, happiness: -4 }, { gold: -50, happiness: -4 }, { gold: -50, happiness: -4 }, { gold: -30, happiness: -4 }]);
  assert.deepEqual([19, 0, -80].map(takenFrom), [{ happiness: -4 }, { happiness: -4 }, { happiness: -4 }]);
});

test('the prices of the angry villagers grow slowly', () => {
  const priceFor = (people, gold = 5000) => -rules.calmingFor('gold', { ...RICH, gold, people, happiness: 10 }).change.gold;
  assert.deepEqual([10, 29, 30, 59, 60, 800].map((people) => priceFor(people)), [150, 150, 200, 200, 250, 250]);
  assert.equal(priceFor(10, 87), 80, 'they take what is there and leave no debt');
});


test('the collector says before the answer that the people pay the king, how much, and that they will be less happy', () => {
  const request = rules.realmRequest({ id: 'tax-collector' });
  for (let day = 1; day <= 10; day += 1) {
    [-1, -300].forEach((gold) => {
      const { words } = rules.readyRequest(request, day, { ...RICH, gold });
      const collected = 100 - gold;
      assert.match(words, new RegExp(`(brings you|[Yy]our people pay you) ${collected} gold`), 'the king does not pay it');
      assert.match(words, /([Yy]our people|[Tt]hey) will be less happy/);
    });
  }
});

test('the words name exactly the numbers that are taken, on every day', () => {
  [5, 10, 87, 400].forEach((people) => {
    for (let day = 1; day < 13; day += 1) {
      [{ ...RICH, people, happiness: 0 }, { ...WORST, people }].forEach((amounts) => {
        ['tax-collector', 'angry-villagers'].forEach((id) => {
          const request = rules.readyRequest(rules.realmRequest({ id }), day, amounts);
          const allWords = `${request.words} ${request.thanks} ${request.sorry}`;
          assert.doesNotMatch(allWords, /[{}]|undefined|NaN/);
          const price = Object.entries(request.change).find(([key]) => key !== 'happiness');
          if (price) assert.ok(request.words.includes(String(Math.abs(price[1]))), request.words);
          assert.equal(rules.missingGoodFor(request.change, amounts), undefined, 'both can always get a yes');
          assert.ok(isWhole(request.change) && isWhole(request.changeIfRefused));
        });
      });
    }
  });
});

test('there are words for every reason, every mood and every number of people who leave', () => {
  const { blocked, forced, hungry, calm, grumbling, unrest } = rules.REALM_WORDS;
  const fed = newBakery();
  ['gold', 'bread', 'wood', 'people'].forEach((key) => assert.ok(blocked[key].length > 5));
  assert.ok(forced.length > 5);
  for (let day = 1; day < 9; day += 1) {
    const lineAfter = (morning, evening, bakery = fed) => rules.eveningLineAbout(morning, { ...RICH, ...evening }, { day, bakery });
    assert.equal(lineAfter(RICH, {}), null);
    assert.ok(hungry.includes(lineAfter(RICH, {}, newBakery({ isHungry: true, hungryEvenings: 1 }))));
    assert.ok(grumbling.includes(lineAfter(RICH, { happiness: 35 })));
    assert.ok(unrest.includes(lineAfter(RICH, { happiness: 15 })));
    assert.ok(calm.includes(lineAfter({ ...RICH, happiness: 35 }, {})), 'all is well again');
    const goesOn = rules.eveningLineAbout({ ...RICH, happiness: 15 }, { ...RICH, happiness: 15 }, { day, bakery: fed, leftCount: 12 });
    assert.equal(goesOn, rules.leavingLine(12, day), 'an unrest that goes on is told by those who leave');
    assert.doesNotMatch(rules.leavingLine(1, day), /[{}]|\d/);
    assert.match(rules.leavingLine(12, day), /12/);
  }
});

test('debts look like the poorest hall and village', () => {
  ['gold', 'bread', 'wood', 'people'].forEach((key) => assert.equal(rules.levelOf(key, -20), 0));
});

// ---- whole kingdoms
const KINGS = {
  sensible: sensibleKing, yes: alwaysYes, no: alwaysNo,
  greedy: (request) => (request.change?.gold ?? 0) <= 0, // pays every price that he can
};

test('every day has seven decisions, in whole numbers and inside the limits, whoever rules', () => {
  Object.entries(KINGS).forEach(([name, king]) => {
    [1, 2, 3].forEach((seed) => {
      const worst = seed === 1 ? { ...WORST, people: 40 } : {};
      const kingdom = new TestKingdom({ seed, amounts: worst });
      for (let day = 1; day <= 40; day += 1) {
        const seen = kingdom.playDay(king);
        assert.equal(seen.length, 7, `${name}, day ${day}`);
        const ids = seen.map(({ request }) => request.id);
        assert.equal(new Set(ids).size, 7, `${name}, day ${day}: ${ids}`);
        seen.forEach(({ after }) => {
          assert.ok(isWhole(after));
          Object.entries(rules.STOCK_LIMITS).forEach(([key, limit]) => assert.ok(after[key] >= limit, `${key} ${after[key]}`));
        });
        kingdom.sleep();
      }
    });
  });
});

test('unrest brings angry villagers on every third day, empty pockets bring the tax collector first, and besides whoever helps nobody else moves', () => {
  for (let seed = 1; seed <= 6; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { ...WORST, people: 80 } });
    let lastAnger = -Infinity;
    for (let day = 1; day <= 12; day += 1) {
      kingdom.playDay(alwaysNo);
      const evening = kingdom.amounts;
      const planned = kingdom.queue.map(({ id }) => id);
      kingdom.sleep();
      const coming = kingdom.queue.map(({ id }) => id);
      const isUnrest = rules.moodOf(evening) === 'unrest';
      const isOwing = evening.gold < 0;
      const areRested = day + 1 - lastAnger >= rules.UNREST_RULES.restDays;
      const areComing = coming.includes('angry-villagers');
      assert.equal(areComing, isUnrest && areRested, `seed ${seed}, day ${day + 1}`);
      if (areComing) lastAnger = day + 1;
      assert.equal(coming[0] === 'tax-collector', isOwing);
      assert.equal(coming.length, planned.length);
      const guests = kingdom.queue.filter(({ id }) => !id.startsWith('tax-') && !id.startsWith('angry-'));
      const staying = guests.map(({ id }) => id).filter((id) => planned.includes(id));
      const newOnes = guests.filter(({ id }) => !planned.includes(id));
      const areAllHelping = newOnes.every((request) => rules.goodsInNeed(evening, kingdom.audience.bakery).some((good) => rules.bringsHelp(request, good)));
      assert.ok(areAllHelping, newOnes.map(({ id }) => id).join(', '));
      const plannedOnes = planned.filter((id) => staying.includes(id));
      assert.deepEqual(plain(staying), plain(plannedOnes), 'the others keep their order');
    }
  }
});

test('the tax collector is the first guest of every morning as long as there are debts, and comes only once a day', () => {
  let offers = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { gold: -150 } });
    for (let day = 1; day <= 12; day += 1) {
      const seen = kingdom.playDay(alwaysNo);
      const visits = seen.filter(({ request }) => request.id === 'tax-collector');
      const owed = seen.some(({ after }) => after.gold < 0);
      assert.equal(visits.length, owed ? 1 : 0, `seed ${seed}, day ${day}`);
      visits.forEach(({ before }) => assert.ok(before.gold < 0, 'what he says about the purse is true'));
      const isOwing = kingdom.amounts.gold < 0;
      kingdom.sleep();
      const places = kingdom.queue.flatMap(({ id }, place) => (id === 'tax-collector' ? [place] : []));
      assert.deepEqual(plain(places), isOwing ? [0] : []);
      offers += visits.length;
    }
  }
  assert.ok(offers >= 12, `${offers} offers`); // after each of them the purse has 100 gold
});

test('as soon as an answer leads into debt, the collector is the very next one, and the day keeps its seven', () => {
  for (let seed = 1; seed <= 12; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { gold: 5 } });
    const usual = new TestKingdom({ seed, amounts: { gold: 50 } }).playDay(alwaysNo).map(({ request }) => request.id);
    const debtAfter = (seed % 7) + 1; // the answer after which gold is missing
    let answered = 0;
    const seen = kingdom.playDay((request, { amounts }) => {
      answered += 1;
      if (answered === debtAfter) request.changeIfRefused = { gold: -30 - amounts.gold };
      return false;
    });
    const ids = seen.map(({ request }) => request.id);
    assert.equal(ids.length, 7);
    assert.equal(ids.indexOf('tax-collector'), debtAfter < 7 ? debtAfter : -1);
    const missing = usual.filter((id) => !ids.includes(id));
    assert.equal(missing.length, debtAfter < 7 ? 1 : 0, 'one guest makes room');
    const [gone] = missing;
    if (gone) assert.equal(kingdom.audience.guestBook.planner.history.get(gone).visitsDone, 0, `${gone} has not been heard`);
  }
});

test('a kingdom that is opened again remembers that the collector was here today', () => {
  const kingdom = new TestKingdom({ seed: 3, amounts: { gold: -150 } });
  const { audience } = kingdom;
  const waiting = [...kingdom.queue];
  const withHim = audience.callCollector(waiting, 6, 1, kingdom.amounts);
  assert.equal(withHim[0].id, 'tax-collector');
  assert.equal(audience.callCollector(withHim, 6, 1, kingdom.amounts).filter(({ id }) => id === 'tax-collector').length, 1);
  audience.record(withHim[0], 1, false, 1);
  assert.equal(audience.callCollector(waiting, 6, 1, kingdom.amounts), waiting);
  const reopened = run('new Audience()');
  const packed = run('packAudience')(audience, waiting);
  const saved = { ...plain(packed), day: 1, decisions: 1, today: [{ id: 'tax-collector', accepted: false }] };
  run('unpackAudience')(reopened, saved);
  assert.equal(reopened.collectorDay, 1);
});

test('the tax collector takes the place of a trade guest who is waiting, the angry villagers that of a villager', () => {
  let tradesGone = 0;
  for (let seed = 1; seed <= 6; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { gold: -1, people: 80, happiness: 5 } }); // the tax of the evening pays the debt
    const today = kingdom.queue.map(({ id }) => id);
    const seen = kingdom.playDay(alwaysNo).map(({ request }) => request.id);
    const tomorrow = kingdom.queue.map(({ id }) => id);
    kingdom.sleep();
    const coming = kingdom.queue.map(({ id }) => id);
    const goneToday = today.filter((id) => !seen.includes(id));
    const goneTomorrow = tomorrow.filter((id) => !coming.includes(id));
    const roleOf = (id) => kingdom.audience.roleOf(id);
    const [, ...waiting] = today;
    const isTradeWaiting = waiting.map(roleOf).includes('trade');
    if (isTradeWaiting) tradesGone += 1;
    assert.deepEqual([goneToday.length, goneTomorrow.length], [1, 1]);
    assert.equal(roleOf(goneToday[0]) === 'trade', isTradeWaiting);
    assert.equal(roleOf(goneTomorrow[0]), 'villager');
    [...goneToday, ...goneTomorrow].forEach((id) => {
      const { visitsDone, lastPlanned } = kingdom.audience.guestBook.planner.history.get(id);
      assert.equal(visitsDone, 0);
      assert.ok(lastPlanned < 2, `${id} is not marked as seen`);
    });
  }
  assert.ok(tradesGone >= 4, `${tradesGone} trades`);
});

test('whoever has lost his place comes on a later day', () => {
  const A_YEAR = 365; // only two animals come in a week, so one in 150 kingdoms waits longer than 120 days for a certain one
  for (let seed = 1; seed <= 12; seed += 1) {
    const kingdom = new TestKingdom({ seed, amounts: { gold: -200 } });
    const planned = kingdom.queue.map(({ id }) => id);
    const firstDay = kingdom.playDay(alwaysNo);
    const [gone] = planned.filter((id) => !firstDay.some(({ request }) => request.id === id)); // so he was not there on the same day
    assert.ok(gone, `nobody made room, seed ${seed}`);
    kingdom.sleep();
    let wait = 0; // 1 is the next day
    let isBack = false;
    while (!isBack && wait < A_YEAR) {
      wait += 1;
      const seen = kingdom.playDay(sensibleKing);
      isBack = seen.some(({ request }) => request.id === gone);
      kingdom.sleep();
    }
    assert.ok(isBack, `${gone} never came`);
  }
});

test('from the worst situation a sensible king nearly always gets out of the unrest within ten days and everybody is happy within about three weeks, however big the kingdom is', () => {
  const slow = []; // since the tax collector is strict and nobody can send him away, it takes some days longer
  const late = []; // by chance nobody sells bread for a long time: 4 of 120 kingdoms on December 27, 2026
  [0, 5, 10, 30, 60, 150, 1000].forEach((people) => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const kingdom = new TestKingdom({ seed, amounts: { ...WORST, people } });
      let daysToPeace = null;
      let daysToJoy = null;
      for (let day = 1; day <= 25; day += 1) {
        kingdom.playDay(sensibleKing);
        const { amounts } = kingdom;
        const isPeaceful = rules.moodOf(amounts) !== 'unrest' && amounts.gold > -290;
        const isJoyful = rules.moodOf(amounts) === 'calm' && amounts.bread >= 0;
        if (isPeaceful) daysToPeace ??= day;
        if (isJoyful) daysToJoy ??= day;
        kingdom.sleep();
      }
      const place = `${people} people, seed ${seed}`;
      assert.ok(daysToPeace !== null && daysToPeace <= 16, `${place}: peace after ${daysToPeace}`);
      if (daysToPeace > 10) slow.push(place);
      if (daysToJoy === null || daysToJoy > 24) late.push(place);
    }
  });
  assert.ok(slow.length <= 8, `no peace in time: ${slow}`);
  assert.ok(late.length <= 8, `not calm in time: ${late}`); // of 84, and every size of a town has the same guests
});

test('the dearest guest can be paid with nothing but borrowed gold, down to 50 of debts; only for Isabella Rose the king has to save', () => {
  const { guests } = run('new GuestBook()');
  const changes = [...guests.values()].filter(({ id, comesToCourt }) => comesToCourt && id !== 'florian-holdstill').flatMap(({ visits }) => visits.map(({ change }) => change ?? {}));
  const prices = changes.map(({ gold = 0 }) => gold);
  const dearest = Math.min(...prices);
  const missingWith = (gold) => rules.missingGoodFor({ gold: dearest }, { ...RICH, gold });
  const least = rules.STOCK_LIMITS.gold - dearest;
  assert.equal(least, -50); // the second picture of Coco Splatt costs 250
  assert.equal(missingWith(least), undefined);
  assert.equal(missingWith(least - 1), 'gold');
});

test('nobody gets into debt who only pays what he has', () => {
  for (let seed = 1; seed <= 8; seed += 1) {
    const costsEveryEvening = (request) => (request.mission?.everyEvening.gold ?? 0) < 0 || request.isInvention === true || request.id === 'kingsley-knockoff'; // he does not know what he will have then
    const careful = (request, { amounts }) => !costsEveryEvening(request) && Object.entries(request.change ?? {}).every(([key, difference]) => difference >= 0 || amounts[key] + difference >= 0);
    const kingdom = new TestKingdom({ seed });
    for (let day = 1; day <= 30; day += 1) {
      const seen = kingdom.playDay(careful);
      assert.ok(seen.every(({ request }) => request.id !== 'tax-collector'));
      assert.ok(kingdom.amounts.gold >= 0);
      kingdom.sleep();
    }
  }
});

// ---- closing the page
test('closed and opened every morning, a kingdom goes on in the same way', () => {
  [1, 2, 3, 4].forEach((seed) => {
    const amounts = { ...WORST, people: 60 };
    const kingdom = new TestKingdom({ seed, amounts });
    const random = seededRandom(seed);
    for (let day = 1; day <= 15; day += 1) {
      kingdom.playDay(() => random() < 0.5);
      kingdom.sleep();
      const before = kingdom.queue.map(({ id, isForced }) => `${id} ${isForced ?? ''}`);
      const stock = plain(kingdom.amounts);
      kingdom.reopen();
      const after = kingdom.queue.map(({ id, isForced }) => `${id} ${isForced ?? ''}`);
      assert.deepEqual(plain(after), plain(before));
      assert.deepEqual(plain(kingdom.amounts), stock);
    }
  });
});

test('on a new date the guests of this date come, and the two others still come as well', async () => {
  const page = await openPage({ date: MONDAY });
  page.playDay();
  const visitors = [{ id: 'tax-collector' }, { id: 'angry-villagers' }];
  page.queue = page.audience.makeRoomFor(visitors, page.queue, page.day);
  const saved = page.save();
  const tomorrow = await openPage({ date: TUESDAY, storage: page.storage, saved });
  const requests = tomorrow.playDay();
  const ids = requests.map(({ id }) => id);
  assert.equal(ids.length, 7);
  assert.equal(ids[0], 'tax-collector');
  assert.ok(ids.includes('angry-villagers'));
  assert.ok(ids.filter((id) => PLANS[TUESDAY].includes(id)).length >= 4); // one of them can make room for somebody with wood
  const next = tomorrow.playDay().map(({ id }) => id);
  assert.equal(next.length, 7, 'and the day after has its seven, too');
  assert.ok(!next.includes('tax-collector'));
});

test('kingdoms from before the happiness open with average people, and damaged ones do not open', () => {
  const oldSaves = JSON.parse(readFileSync(gameFile('tests/old-saves.json'), 'utf8'));
  oldSaves.forEach((saved) => {
    assert.ok(!('happiness' in saved.stock));
    assert.ok(rules.isKingdom(saved));
    const { stock, morning } = rules.withHappiness(saved);
    assert.equal(stock.happiness, 50);
    assert.equal(morning.happiness, 50);
    assert.equal(stock.gold, saved.stock.gold);
  });
  const [good] = oldSaves;
  const withStock = (amounts) => ({ ...good, stock: { ...good.stock, ...amounts }, morning: { ...good.morning, ...amounts } });
  assert.ok(rules.isKingdom(withStock(WORST)), 'the deepest debts');
  assert.ok(rules.isKingdom(withStock({ happiness: -20 })), 'the older scale went down to -20');
  [{ gold: -301 }, { bread: -21 }, { wood: -21 }, { people: -1 }, { happiness: -21 }, { happiness: 'x' }, { happiness: null }, { gold: null }].forEach((amounts) => {
    assert.ok(!rules.isKingdom(withStock(amounts)), JSON.stringify(amounts));
  });
});

test('happiness of the older scale is converted once, and never again', () => {
  const [good] = JSON.parse(readFileSync(gameFile('tests/old-saves.json'), 'utf8'));
  const openedWith = (people, happiness, mark = {}) => {
    const amounts = { ...good.stock, people, happiness };
    const saved = { ...good, ...mark, stock: amounts, morning: amounts };
    assert.ok(rules.isKingdom(saved));
    return rules.withHappiness(saved).stock.happiness;
  };
  const examples = [[100, 100, 50], [100, 50, 25], [100, 150, 75], [100, 999, 100], [40, -20, 0], [87, 100, 57], [0, 15, 50]];
  examples.forEach(([people, before, after]) => assert.equal(openedWith(people, before), after, `${before} of ${people}`));
  const mark = { happinessScale: 100 };
  assert.equal(openedWith(400, undefined, mark), 50, 'a mark without a happiness');
  [0, 23, 50, 100].forEach((happiness) => assert.equal(openedWith(400, happiness, mark), happiness));
});

test('what the game writes has the mark of the new scale', () => {
  const save = run('kingdomSave');
  const written = JSON.parse(save.textOf({ day: 3 }));
  assert.equal(written.happinessScale, 100);
});
