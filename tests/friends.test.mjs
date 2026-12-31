// The friends of Al Liance and what they bring, and Kenji the samurai, who can stay.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, loadRules } from './realm/kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const TOWN = { gold: 500, bread: 200, wood: 200, people: 150, happiness: 60 };
const ON_ROAD = 'kenji-road';
const ON_MISSION = 'kenji-mission';

// Only the wanted stories run, and none begins by itself but that of Kenji.
function quietKingdom(seed = 1) {
  const run = loadRules(seed);
  run('LATE_RULES.richFrom = Infinity; Object.assign(CROWN_RULES, { richFrom: Infinity, lastQuietDay: Infinity }); GUEST_STORY_RULES.firstDay = Infinity');
  run('Object.assign(TRIBUTE_RULES, { gold: Infinity, people: Infinity })');
  return new TestKingdom({ seed, amounts: TOWN, run });
}

const visitOf = (seen, id) => seen.find(({ request }) => request.id === id);

test('on one evening in ten somebody is on his way, and every one of the nine comes some time', () => {
  const run = loadRules(5);
  const friends = run('ENVOYS');
  const drawn = Array.from({ length: 4000 }, () => run('drawEnvoy')(friends)).filter(Boolean);
  const share = drawn.length / 4000;
  assert.ok(share > 0.08 && share < 0.12, `${share}`);
  assert.equal(new Set(drawn.map(({ id }) => id)).size, 9);
});

test('every friend has a present and wants nothing for it', () => {
  const run = loadRules();
  const presents = Object.fromEntries(run('ENVOYS').map(({ look, change, teaches, stays }) => [look, plain({ ...change, ...teaches, ...(stays && { stays }) })]));
  assert.deepEqual(presents, {
    'desert-queen': { place: 'bakery', part: 'worker' }, 'tea-master': { stays: true }, highlander: { wood: 10 }, 'llama-trader': { bread: 20 }, hussar: { gold: 50 },
    'mask-maker': { happiness: 5 }, singer: { people: 5 }, drummer: { gold: 50 }, northerner: { place: 'yard', part: 'axe' },
  });
});

test('the baker of Semira and the axes of Aino are one level more, for nothing', () => {
  const { audience, run } = quietKingdom();
  const answerYes = (look) => {
    const request = run('envoyRequest')({ id: `envoy-${look}` });
    audience.begin(request, 1);
  };
  answerYes('desert-queen');
  answerYes('northerner');
  assert.deepEqual([audience.bakery.levelOf('worker'), audience.yard.levelOf('axe')], [2, 2]);
});

test('nobody teaches what cannot get better, nobody brings people on a closed road, and Kenji comes only once', () => {
  const { audience } = quietKingdom();
  const looks = () => plain(audience.friendsWhoCanCome).map(({ look }) => look);
  assert.equal(looks().length, 9);
  audience.bakery.bought.worker = 6;
  audience.yard.isOpen = false;
  audience.storybook.facts.add('kenji-lives-here');
  assert.deepEqual(looks(), ['highlander', 'llama-trader', 'hussar', 'mask-maker', 'singer', 'drummer']);
  audience.late.running.blocker = { days: 1, fights: [], tried: 0 };
  assert.equal(looks().includes('singer'), false);
});

function kingdomWithKenji(seed) {
  const kingdom = quietKingdom(seed);
  const request = kingdom.run('envoyRequest')({ id: 'envoy-tea-master' });
  kingdom.audience.begin(request, 1);
  return kingdom;
}

// Plays these days and returns on which of them Kenji was there with this request.
function daysOfVisits(kingdom, id, days, answer = () => false) {
  const found = [];
  for (let i = 0; i < days; i += 1) {
    kingdom.amounts = { ...TOWN };
    const seen = kingdom.playDay((request) => request.id === id && answer());
    if (visitOf(seen, id)) found.push(kingdom.day);
    kingdom.amounts = { ...TOWN };
    kingdom.sleep();
  }
  return found;
}

test('Kenji asks every twelfth day whether he may help somewhere else', () => {
  const kingdom = kingdomWithKenji(2);
  const days = daysOfVisits(kingdom, ON_MISSION, 40);
  assert.ok(days.length >= 3, `${days}`);
  const [first, second, third] = days;
  assert.deepEqual([second - first, third - second], [12, 12]);
});

test('he is gone for three days and comes home with 100 gold, also when the page was closed meanwhile', () => {
  const kingdom = kingdomWithKenji(3);
  let leftOn = null;
  let home = null;
  for (let i = 0; i < 20 && home === null; i += 1) {
    kingdom.amounts = { ...TOWN };
    const seen = kingdom.playDay(({ id }) => id === ON_MISSION);
    if (visitOf(seen, ON_MISSION)) leftOn = kingdom.day;
    const card = kingdom.audience.effects.arrived.find(({ id }) => id === 'late-kenji');
    if (card) home = { day: kingdom.day, change: plain(card.change) };
    kingdom.reopen();
    kingdom.sleep();
  }
  assert.ok(leftOn !== null);
  assert.deepEqual(home, { day: leftOn + 3, change: { gold: 100 } });
});

test('when a giant closes the road Kenji offers to beat him instead of the paid fighters, for nothing, and he wins', () => {
  const kingdom = kingdomWithKenji(4);
  const { audience, run } = kingdom;
  audience.late.begin(run('LATE_STORIES').get('blocker'), 1, kingdom.amounts);
  let visit;
  for (let i = 0; i < 4 && !visit; i += 1) {
    const seen = kingdom.playDay(({ id }) => id === ON_ROAD);
    visit = visitOf(seen, ON_ROAD);
    if (visit) break;
    kingdom.amounts = { ...TOWN };
    kingdom.sleep();
  }
  assert.deepEqual(plain(visit.request.change), {});
  assert.equal(audience.late.isRoadBlocked, false);
  const card = audience.effects.arrived.find(({ id }) => id === 'late-blocker');
  assert.match(card.line, /Kenji hit him once/);
});

test('while Kenji is away the others offer themselves for the road', () => {
  const kingdom = kingdomWithKenji(4);
  const { audience, run } = kingdom;
  audience.late.begin(run('LATE_STORIES').get('blocker'), 1, kingdom.amounts);
  const story = run('LATE_STORIES').get('blocker');
  const own = { ...audience.late.running.blocker, days: 2 };
  const visitorsWith = (kenji) => {
    audience.late.running.kenji = kenji;
    return plain(story.visitorsOf({ audience, effects: audience.effects, day: 3, own, amounts: TOWN }));
  };
  assert.deepEqual(visitorsWith({ askDay: 9 }), [ON_ROAD]);
  assert.equal(visitorsWith({ askDay: 9, homeDay: 5 }).includes(ON_ROAD), false);
});
