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
  run('LATE_RULES.firstDay = Infinity; CROWN_RULES.richFrom = Infinity; GUEST_STORY_RULES.firstDay = Infinity');
  run('Object.assign(TRIBUTE_RULES, { gold: Infinity, people: Infinity })');
  return new TestKingdom({ seed, amounts: TOWN, run });
}

const visitOf = (seen, id) => seen.find(({ request }) => request.id === id);

test('each friend comes again after about 36 days, and they come in turn', () => {
  const run = loadRules(5);
  const friends = run('ENVOYS');
  const wanted = run('GUEST_SETTINGS').daysBetweenFriends;
  const metOn = {};
  const breaks = [];
  for (let day = 1; day <= 4000; day += 1) {
    const friend = run('drawEnvoy')(friends, metOn);
    if (!friend) continue;
    if (metOn[friend.id]) breaks.push(day - metOn[friend.id]);
    metOn[friend.id] = day;
  }
  const average = breaks.reduce((sum, days) => sum + days, 0) / breaks.length;
  assert.equal(Object.keys(metOn).length, 9);
  assert.ok(Math.abs(average - wanted) < 4, `${average}`);
  assert.ok(Math.min(...breaks) >= 9, 'eight others are there in between');
});

// What they bring and want in a town of 150 people.
function visitsOfFriends(run, places) {
  const requests = run('ENVOYS').map(({ id, look }) => [look, run('envoyRequest')({ id }, TOWN, places)]);
  const visits = requests.map(([look, { change, teaches, stays }]) => {
    const amounts = Object.entries(change).filter(([, amount]) => amount !== 0);
    return [look, plain({ ...Object.fromEntries(amounts), ...teaches, ...(stays && { stays }) })];
  });
  return Object.fromEntries(visits);
}

test('the friends bring presents or offers, and what a large town pays is more', () => {
  const run = loadRules();
  const places = { bakery: run('new Bakery()'), yard: run('new Yard()') };
  assert.deepEqual(visitsOfFriends(run, places), {
    'desert-queen': { place: 'bakery', part: 'worker' }, 'tea-master': { stays: true }, highlander: { gold: -50, wood: 40, happiness: -4 },
    'llama-trader': { gold: -45, bread: 45, happiness: 1 }, hussar: { gold: 50 }, 'mask-maker': { gold: -80, happiness: 11 },
    singer: { gold: -40, people: 15, happiness: 1 }, drummer: { gold: 85, wood: -25, happiness: 1 }, northerner: { place: 'yard', part: 'axe' },
  });
  const inCity = run('envoyRequest')({ id: 'envoy-highlander' }, { ...TOWN, people: 3000 }, places);
  assert.deepEqual(plain(inCity.change), { gold: -400, wood: 600, happiness: -4 });
});

test('an offer of a friend can be a present again with one word in the settings', () => {
  const run = loadRules();
  run('GUEST_SETTINGS').friendsComeWith['envoy-drummer'] = 'present';
  assert.deepEqual(visitsOfFriends(run).drummer, { gold: 50 });
});

test('Aino builds a sledge when there is nothing left to sharpen', () => {
  const run = loadRules();
  const yard = run('new Yard()');
  while (yard.canGetBetter('axe')) yard.addPart('axe');
  const { northerner } = visitsOfFriends(run, { bakery: run('new Bakery()'), yard });
  assert.deepEqual(northerner, { wood: -15, happiness: 7 });
});

test('the baker of Semira and the axes of Aino are one level more, for nothing', () => {
  const { audience, run } = quietKingdom();
  const answerYes = (look) => {
    const request = run('envoyRequest')({ id: `envoy-${look}` }, TOWN, audience.places);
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
  assert.deepEqual(looks(), ['highlander', 'llama-trader', 'hussar', 'mask-maker', 'singer', 'drummer', 'northerner']);
  audience.late.running.blocker = { days: 1, fights: [], tried: 0 };
  assert.equal(looks().includes('singer'), false);
});

function kingdomWithKenji(seed) {
  const kingdom = quietKingdom(seed);
  const request = kingdom.run('envoyRequest')({ id: 'envoy-tea-master' }, TOWN, kingdom.audience.places);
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

// ---- the two ways, and the tower
const IN_TOWER = 'kenji-tower';
const kenjiStory = (kingdom) => kingdom.run('LATE_STORIES').get('kenji');
const askedKenji = (kingdom, own, visitorId, accepted, day = 20) => plain(kenjiStory(kingdom).answer({ visitorId, accepted, day, own }));
const eveningOfKenji = (kingdom, own, day) => plain(kenjiStory(kingdom).evening({ day, own }));
const SECOND_ASK = { askDay: 20, asked: 1, hasTrap: false };

test('every second time Kenji asks which way he takes: much gold over the bridge, or less for sure', () => {
  const kingdom = kingdomWithKenji(5);
  const story = kenjiStory(kingdom);
  const { words, changeIfRefused } = plain(story.requestOf({ visitorId: ON_MISSION, own: SECOND_ASK }));
  assert.match(words, /two ways/);
  assert.deepEqual(changeIfRefused, { happiness: -1 });
  const overBridge = askedKenji(kingdom, SECOND_ASK, ON_MISSION, true);
  assert.deepEqual([overBridge.homeDay, overBridge.askDay, overBridge.asked], [23, 32, 2]);
  assert.deepEqual(eveningOfKenji(kingdom, overBridge, 22).change, {});
  assert.deepEqual(eveningOfKenji(kingdom, overBridge, 23).change, { gold: 300 });
  const throughValley = askedKenji(kingdom, { ...SECOND_ASK, hasTrap: true }, ON_MISSION, false);
  assert.deepEqual(eveningOfKenji(kingdom, throughValley, 23).change, { gold: 80 }, 'there is no trap in the valley');
  const next = plain(story.requestOf({ visitorId: ON_MISSION, own: overBridge }));
  assert.match(next.words, /robbers in a village/);
});

test('whoever is caught on the bridge sits in the tower until the king pays or Kenji has dug himself out', () => {
  const kingdom = kingdomWithKenji(5);
  const story = kenjiStory(kingdom);
  const isHome = (kenji) => kingdom.run('isKenjiHome')({ running: { kenji } });
  const gone = askedKenji(kingdom, { ...SECOND_ASK, hasTrap: true }, ON_MISSION, true);
  const { own: caught, change, title } = eveningOfKenji(kingdom, gone, 23);
  assert.deepEqual([change, title, isHome(caught)], [{}, 'Where is Kenji?', false]);
  const visitors = plain(story.visitorsOf({ audience: kingdom.audience, day: 24, own: caught }));
  assert.deepEqual(visitors, [IN_TOWER]);
  const letter = plain(story.requestOf({ visitorId: IN_TOWER, own: caught }));
  assert.deepEqual([letter.change, letter.changeIfRefused], [{ gold: -120 }, { happiness: -1 }]);
  const paid = askedKenji(kingdom, caught, IN_TOWER, true, 24);
  const { own: free, line } = eveningOfKenji(kingdom, paid, 24);
  assert.deepEqual([isHome(free), free.askDay], [true, 32]);
  assert.match(line, /Kenji is free/);
  const digging = askedKenji(kingdom, caught, IN_TOWER, false, 24);
  assert.equal(isHome(digging), false);
  assert.equal(isHome(eveningOfKenji(kingdom, digging, 33).own), false);
  const { own: out, line: soup } = eveningOfKenji(kingdom, digging, 34);
  assert.deepEqual([isHome(out), out.askDay], [true, 39]);
  assert.match(soup, /with a spoon/);
});

test('a whole game with Kenji sees both ways, the tower and every way home, also when the page is closed in between', () => {
  const lines = new Set();
  for (let seed = 1; seed <= 4; seed += 1) {
    const kingdom = kingdomWithKenji(seed);
    for (let i = 0; i < 90; i += 1) {
      kingdom.amounts = { ...TOWN };
      kingdom.playDay(({ id }) => id === ON_MISSION || (id === IN_TOWER && seed % 2 === 0));
      const card = kingdom.audience.effects.arrived.find(({ id }) => id === 'late-kenji');
      if (card) lines.add(card.line.slice(0, 18));
      kingdom.reopen();
      kingdom.sleep();
    }
  }
  assert.ok(lines.size >= 5, [...lines].join(' | '));
});
