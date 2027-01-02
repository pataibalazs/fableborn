// The levels of the deals, what a sad town pays, and what every deal costs and brings.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './realm/kingdom.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const withoutZeros = (change) => Object.fromEntries(Object.entries(plain(change)).filter(([, amount]) => amount !== 0));
const TOWN = { gold: 5000, bread: 500, wood: 2000, people: 300, happiness: 60 };

function townWith(ids, amounts = {}) {
  const kingdom = new TestKingdom({ seed: 1, amounts: { ...TOWN, ...amounts } });
  const { audience } = kingdom;
  audience.noteMood(kingdom.amounts);
  ids.forEach((id) => {
    const [visit] = run('TODAYS_CAST').get(id).visits;
    audience.begin({ ...visit, id }, 1);
  });
  return { audience, effects: audience.effects, amounts: kingdom.amounts };
}

// What the deal brings this evening.
function eveningOf({ effects }, id, amounts) {
  effects.followTown(amounts);
  return plain(run('partOfEvening')(effects.missionOf(id)));
}

test('every deal costs once what the king has decided, and brings it every evening', () => {
  const expected = {
    'telon-pusk': [{ gold: 100, wood: -40 }, { gold: 25, happiness: -3 }],
    'zark-muckerberg': [{ gold: -50, wood: -40 }, { gold: 25, happiness: -5 }],
    'sven-sweatson': [{ gold: -100, wood: -40 }, { gold: 10, happiness: 2 }],
    'baron-bubbles': [{ gold: -150, wood: -60 }, { gold: 5, happiness: 5 }],
    'cole-digwell': [{ gold: -150, wood: -60 }, { gold: 20, wood: -5 }],
    'shady-sid': [{ gold: -50, wood: -20, happiness: -8 }, { gold: 20, happiness: -3 }],
    'barnaby-bugg': [{ gold: -80, wood: -30 }, { gold: -3, happiness: 4 }],
    'doctor-downside': [{ gold: -150, wood: -30 }, { gold: -15 }],
  };
  Object.entries(expected).forEach(([id, [once, everyEvening]]) => {
    run('TODAYS_CAST').get(id).visits.forEach(({ change }) => assert.deepEqual(withoutZeros(change), once, id));
    assert.deepEqual(eveningOf(townWith([id]), id, TOWN), everyEvening, id);
  });
  run('TODAYS_CAST').get('al-liance').visits.forEach(({ change }) => assert.deepEqual(withoutZeros(change), { gold: -120, wood: -50 }));
  for (let i = 0; i < 20; i += 1) {
    const { gold, happiness } = eveningOf(townWith(['adam-wondra']), 'adam-wondra', TOWN);
    assert.ok(gold >= 10 && gold <= 15 && happiness === 1, `${gold} gold`);
  }
});

test('a level brings and takes the goods once more, sadness grows by one step, and joy stays', () => {
  const onLevel = (change, level) => plain(run('changeOnLevel')(change, level));
  assert.deepEqual(onLevel({ gold: 20, happiness: -3 }, 1), { gold: 20, happiness: -3 });
  assert.deepEqual(onLevel({ gold: 20, happiness: -3 }, 3), { gold: 60, happiness: -5 });
  assert.deepEqual(onLevel({ gold: 5, happiness: 5 }, 4), { gold: 20, happiness: 5 });
  assert.deepEqual(onLevel({ gold: 10, happiness: 2 }, 4), { gold: 40, happiness: 2 });
  assert.deepEqual(onLevel({ gold: 20, wood: -5 }, 2), { gold: 40, wood: -10 });
});

test('the next level costs gold and wood and needs enough people, and the fourth one is the last', () => {
  const town = townWith(['shady-sid']);
  const deal = town.effects.missionOf('shady-sid');
  const canGrow = (amounts) => run('canGrowDeal')(deal, { ...TOWN, ...amounts });
  assert.deepEqual([canGrow({ people: 199 }), canGrow({ gold: 99 }), canGrow({ wood: 49 }), canGrow({ people: 200, gold: 100, wood: 50 })], [false, false, false, true]);
  const prices = [1, 2, 3].map(() => plain(town.effects.growDeal('shady-sid')));
  assert.deepEqual(prices, [{ gold: -100, wood: -50 }, { gold: -250, wood: -125 }, { gold: -500, wood: -250 }]);
  assert.equal(canGrow({ gold: 1e6, wood: 1e6, people: 1e6 }), false);
  const worked = [100, 200, 1000, 3000].map((people) => eveningOf(town, 'shady-sid', { ...TOWN, people }).gold);
  assert.deepEqual(worked, [20, 40, 60, 80], 'a level only counts while the town has the people');
});

test('the machine, the friendship and the museum have no levels', () => {
  const without = ['doctor-downside', 'al-liance', 'barnaby-bugg'];
  const { effects } = townWith(without);
  without.forEach((id) => {
    const deal = effects.missionOf(id);
    assert.equal(run('nextLevelOf')(deal), undefined, id);
    assert.equal(run('canGrowDeal')(deal, { ...TOWN, gold: 1e6 }), false, id);
  });
});

test('a sad town pays half of the gold and a very sad one none, but what a deal costs stays', () => {
  const town = townWith(['telon-pusk', 'barnaby-bugg', 'cole-digwell']);
  const goldWith = (id, happiness) => eveningOf(town, id, { ...TOWN, happiness }).gold;
  assert.deepEqual([30, 29, 10, 9].map((happiness) => goldWith('telon-pusk', happiness)), [25, 13, 13, 0]);
  assert.deepEqual([60, 5].map((happiness) => goldWith('barnaby-bugg', happiness)), [-3, -3]);
  assert.equal(eveningOf(town, 'cole-digwell', { ...TOWN, happiness: 5 }).wood, -5);
});

test('a museum that was enlarged in an older version works on as a small one', () => {
  const town = townWith(['barnaby-bugg']);
  town.effects.missionOf('barnaby-bugg').level = 3;
  assert.deepEqual(eveningOf(town, 'barnaby-bugg', { ...TOWN, people: 3000 }), { gold: -3, happiness: 4 });
});

test('the level of a deal is saved', () => {
  const kingdom = new TestKingdom({ seed: 2, amounts: TOWN });
  const [visit] = run('TODAYS_CAST').get('shady-sid').visits;
  kingdom.audience.noteMood(kingdom.amounts);
  kingdom.audience.begin({ ...visit, id: 'shady-sid' }, 1);
  kingdom.audience.effects.growDeal('shady-sid');
  kingdom.reopen();
  assert.equal(kingdom.audience.effects.missionOf('shady-sid').level, 2);
});

test('the mine still costs wood every evening, and rests without it', () => {
  const { effects } = townWith(['cole-digwell']);
  const after = plain(effects.endDay(1, { ...TOWN, wood: 4 }, []));
  const mine = effects.arrived.find(({ id }) => id === 'cole-digwell');
  assert.deepEqual([after.wood, plain(mine.change), mine.isUnpaid], [4, {}, true]);
});
