// The stories for every king: the plant in the cellar, Hugo and his ants, and Blind Odile with her true words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TestKingdom, alwaysNo, alwaysYes, loadRules } from './realm/kingdom.mjs';

const USUAL = { gold: 400, bread: 200, wood: 60, people: 60, happiness: 60 };
const IDS = ['cellar', 'ants', 'seer'];
const plain = (value) => JSON.parse(JSON.stringify(value));
const run = loadRules(5);
const storyOf = (id) => run('LATE_STORIES').get(id);

// One story alone, day after day, without the rest of the kingdom. decide(request, visitorId) gives the answer.
function playStory(id, decide, { days = 12, own, amounts: start = USUAL } = {}) {
  const story = storyOf(id);
  const facts = new Set();
  let amounts = { ...start };
  let memory = own ?? plain(story.begin({ day: 1, amounts, facts }));
  const cards = [];
  const visits = [];
  const add = (change = {}) => Object.entries(change).forEach(([key, count]) => { amounts = { ...amounts, [key]: amounts[key] + count }; });
  for (let day = 1; day <= days && memory !== null; day += 1) {
    const ids = story.visitorsOf({ day, amounts, own: memory });
    ids.forEach((visitorId) => {
      const request = story.requestOf({ visitorId, day, amounts, own: memory });
      const accepted = decide(request, visitorId);
      visits.push({ day, visitorId, request, accepted });
      memory = plain(story.answer({ visitorId, accepted, request, day, amounts, own: memory, facts }));
      if (accepted) add(request.change);
    });
    const evening = memory === null ? null : story.evening({ day, amounts, own: memory });
    if (!evening) continue;
    add(evening.change);
    if (evening.line) cards.push({ day, line: evening.line, picture: evening.picture });
    memory = plain(evening.own);
  }
  return { ...amounts, cards, visits, own: memory };
}

// ---- the plant
test('the plant eats more and more, flowers, and then gives 60 gold every third day for good', () => {
  const { bread, gold, cards, visits } = playStory('cellar', alwaysYes, { days: 17 });
  assert.equal(visits.length, 3);
  assert.equal(bread, USUAL.bread - 3 * 10 - 3 * 20 - 2 * 20);
  assert.deepEqual(cards.map(({ day, picture }) => [day, picture]), [[8, 'cellar-good']]);
  assert.equal(gold, USUAL.gold + 3 * 60);
});

test('cut down at once it costs nothing, later it is angry, and without bread it withers', () => {
  const never = playStory('cellar', alwaysNo);
  assert.deepEqual([never.bread, never.cards.length, never.own], [USUAL.bread, 0, null]);
  let answers = 0;
  const half = playStory('cellar', () => { answers += 1; return answers === 1; });
  assert.equal(half.bread, USUAL.bread - 30 - 50);
  assert.match(half.cards[0].line, /ate 50 loaves/);
  const poor = playStory('cellar', alwaysYes, { amounts: { ...USUAL, bread: 15 } });
  assert.deepEqual([poor.bread, poor.cards[0].picture, poor.own], [5, 'cellar-withered', null]);
});

// ---- the ants
test('a friend of the ants gets wood, and the robbers leave their gold behind', () => {
  const { gold, bread, wood, visits, cards, own } = playStory('ants', alwaysYes, { days: 20 });
  assert.equal(visits.length, 4);
  assert.deepEqual([bread, wood, gold], [USUAL.bread - 60, USUAL.wood + 15, USUAL.gold - 50 + 150]);
  assert.deepEqual(cards.map(({ picture }) => picture), ['ants-good']);
  assert.equal(own, null);
});

test('an enemy of the ants loses bread on three evenings, is asked once more, and then again', () => {
  const { bread, visits, cards, own } = playStory('ants', alwaysNo, { days: 20 });
  assert.equal(visits.length, 2);
  assert.equal(bread, USUAL.bread - 6 * 12);
  assert.deepEqual(cards.map(({ picture }) => picture), ['ants-war', 'ants-war']);
  assert.equal(own, null);
});

test('without the ants the robbers take a part of the gold, but never more than 200', () => {
  const own = { step: 'robbers', wars: 0, comesDay: 1 };
  assert.equal(playStory('ants', alwaysNo, { own }).gold, USUAL.gold - 60);
  const rich = playStory('ants', alwaysNo, { own, amounts: { ...USUAL, gold: 5000 } });
  assert.equal(rich.gold, 4800);
});

// ---- Blind Odile
const KNIGHT = 'sir-cedric-clatterby';
// She stands before the king of a whole kingdom. "prepare" gets the kingdom before she looks at it.
function seerBefore(prepare = () => {}, { amounts = USUAL, day = 30 } = {}) {
  const own = loadRules(5);
  const kingdom = new TestKingdom({ seed: 5, amounts, run: own });
  const { audience } = kingdom;
  const { late, effects } = audience;
  prepare(kingdom, late);
  const facts = new Set();
  const world = { audience, effects, facts, day, amounts: { ...USUAL, ...amounts }, visitorId: 'late-seer', own: {} };
  const story = own('LATE_STORIES').get('seer');
  return { kingdom, late, world, story, tip: () => story.requestOf(world).riddle };
}
const fightsOf = (id, results, day = 20) => results.map((isWon) => ({ id, day, isWon }));

test('Odile wants 5 percent of the gold, but at least 100, and 50 in a village', () => {
  const costWith = (gold, people) => {
    const { story, world } = seerBefore();
    return -story.requestOf({ ...world, amounts: { ...USUAL, gold, people } }).change.gold;
  };
  assert.deepEqual([costWith(300, 100), costWith(300, 200), costWith(1000, 300), costWith(4000, 300)], [50, 100, 100, 200]);
  const { story, world } = seerBefore();
  const { words, changeIfRefused } = story.requestOf(world);
  assert.match(words, /^I see nothing, Your Majesty, and still I know everything\. For 50 gold/);
  assert.deepEqual(plain(changeIfRefused), { happiness: -1 });
});

test('while the man stands on the road she names the best and the weakest fighter of this day', () => {
  const onRoad = (kingdom, late) => { late.running.blocker = { days: 1 }; };
  const even = seerBefore(onRoad, { day: 30 }).tip();
  const odd = seerBefore(onRoad, { day: 31 }).tip();
  assert.match(even, /today: Sir Evenfall\. The weakest one today: Sir Oddbright\./);
  assert.match(odd, /today: Sir Oddbright\. The weakest one today: Sir Evenfall\./);
  const withoutEvenfall = seerBefore((kingdom, late) => {
    onRoad(kingdom, late);
    kingdom.audience.settleKnight('sir-evenfall', true);
  }, { day: 30 }).tip();
  assert.match(withoutEvenfall, /today: Monky\./, 'nobody can send a family that mourns');
});

test('while Kenji lives here and is at home, he is the best one', () => {
  const { late, tip } = seerBefore((kingdom, stories) => { stories.running.blocker = { days: 1 }; });
  late.running.kenji = {};
  assert.match(tip(), /^Kenji beats the man on the road for sure/);
});

test('when somebody of the secret group comes in the next three days she says it, and then he really comes', () => {
  const RICH = { amounts: { ...USUAL, gold: 2000 } };
  const people = Object.keys(run('CROWN_PEOPLE'));
  people.forEach((id) => {
    const comesSoon = { left: [id], strikes: 1, lastDay: 27, delay: 0 };
    const { late, story, world, tip } = seerBefore((kingdom, stories) => { stories.running.crown = { ...comesSoon }; }, RICH);
    assert.match(tip(), /^In the next three days somebody comes /, id);
    assert.doesNotMatch(tip(), /neck|scarf|fts|sign/i, id);
    story.answer({ ...world, accepted: false });
    assert.equal(late.running.crown.promisedDay, undefined, 'without gold she promises nothing');
    story.answer({ ...world, accepted: true });
    assert.equal(late.running.crown.promisedDay, 32);
    const crown = run('LATE_STORIES').get('crown');
    const comes = crown.visitorsOf({ day: 32, own: late.running.crown, amounts: { ...USUAL, gold: 0 } });
    assert.deepEqual(plain(comes), [id]);
  });
});

test('she says nothing about the secret group when nobody can know whether somebody comes', () => {
  const tipWith = (crown, gold) => seerBefore((kingdom, late) => { late.running.crown = crown; }, { amounts: { ...USUAL, gold } }).tip();
  const soon = { left: ['crown-duck'], strikes: 1, lastDay: 27, delay: 0 };
  const calm = [tipWith({ ...soon, lastDay: 29 }, 2000), tipWith(soon, 600), tipWith({ ...soon, isNews: true }, 2000), tipWith({ ...soon, left: [] }, 2000)];
  calm.forEach((words) => assert.match(words, /Monky is the best one/));
});

test('the record of the knights is counted rightly, without the fights of today and without those of a dead brother', () => {
  const fights = [
    ...fightsOf(KNIGHT, [true, true, false]), ...fightsOf('monky', [false, true, false, false]),
    ...fightsOf('sir-evenfall', [true, true]), { id: 'sir-evenfall', day: 22, isWon: false, isDead: true },
    ...fightsOf('monky', [true, true, true], 30), // today: a secret until the evening
  ];
  const { tip, late } = seerBefore((kingdom, stories) => { fights.forEach((fight) => stories.noteFight(fight)); });
  assert.equal(tip(), 'Your best fighter so far: Sir Bastian Steele, with 2 of 3 fights won. The weakest one: Monky, with only 1 of 4.');
  assert.deepEqual(plain(late.recordOfFighters(30)).map(({ id }) => id).sort(), ['monky', KNIGHT]);
});

test('without a clear record she says how often the fighters win, and that is true', () => {
  const equal = seerBefore((kingdom, late) => { [...fightsOf(KNIGHT, [true]), ...fightsOf('monky', [true])].forEach((fight) => late.noteFight(fight)); });
  assert.match(equal.tip(), /He wins six of ten fights\. Sir Osbert Rustwick is the weakest one\. He wins only two\./);
  const { monky, 'sir-osbert-rustwick': osbert } = run('FIGHTERS_OF_ROAD');
  assert.deepEqual([monky.winShare, osbert.winShare], [0.6, 0.2]);
});

test('she does not come back only to say the same again, and not to a king who cannot pay', () => {
  const { story, world } = seerBefore();
  const isReady = (more = {}) => Array.from({ length: 40 }, () => story.isReady({ ...world, ...more })).includes(true);
  assert.equal(isReady(), true);
  assert.equal(isReady({ amounts: { ...USUAL, gold: 49 } }), false);
  assert.equal(isReady({ day: 7 }), false);
  story.answer({ ...world, accepted: true });
  assert.equal(isReady(), false);
});

test('the fights are kept with the kingdom and move with the day', () => {
  const { kingdom, late } = seerBefore();
  late.noteFight({ id: 'monky', day: 20, isWon: true });
  const saved = plain(late.pack());
  assert.ok(kingdom.run('fits')(saved, kingdom.run('LATE_EXAMPLE')));
  late.unpack(saved);
  late.moveDay(5);
  assert.deepEqual(plain(late.fights), [{ id: 'monky', day: 25, isWon: true }]);
  const { fights, ...older } = saved;
  assert.ok(kingdom.run('fits')(older, kingdom.run('LATE_EXAMPLE')), 'an older kingdom has none');
  late.unpack(older);
  assert.deepEqual(plain(late.fights), []);
});

test('a kingdom that was saved while the older seer was there goes on', () => {
  const { story, world } = seerBefore();
  const own = { guest: 'well', truth: 0, visit: 1, comesDay: 31 };
  assert.deepEqual(plain(story.visitorsOf({ ...world, own })), ['late-seer']);
  assert.match(story.requestOf({ ...world, own }).riddle, /Monky/);
  assert.equal(story.answer({ ...world, own, accepted: true }), null);
});

// ---- in a whole kingdom
function kingdomWith(ids, { seed = 3, amounts = USUAL, firstDay = 1 } = {}) {
  const own = loadRules(seed);
  own('WAITING_STORIES').clear(); // the test is about parts that wait for a later version
  const others = [...own('LATE_STORIES').keys()].filter((id) => !ids.includes(id));
  others.forEach((id) => own('LATE_STORIES').delete(id));
  Object.assign(own('GUEST_STORY_RULES'), { chance: 1, firstDay });
  return new TestKingdom({ seed, amounts, run: own });
}

function nextDay(king, decide, amounts = USUAL) {
  const seenToday = king.playDay(decide);
  king.amounts = { ...amounts };
  king.audience.noteMood(king.amounts);
  king.sleep();
  king.reopen();
  return seenToday;
}

test('they come to a king who is not rich, are saved every night, and leave seven decisions a day', () => {
  IDS.forEach((id) => {
    const king = kingdomWith([id]);
    const visitors = new Set();
    for (let day = 1; day <= 14; day += 1) {
      const seenToday = nextDay(king, (request) => request.id.startsWith('late-'));
      assert.equal(seenToday.length, 7, `${id}, day ${day}`);
      seenToday.filter(({ request }) => request.id.startsWith('late-')).forEach(({ request }) => visitors.add(request.id));
    }
    assert.ok(visitors.size >= 1, id);
  });
});

test('nobody of them comes in the first week', () => {
  const king = kingdomWith(IDS, { firstDay: run('GUEST_STORY_RULES').firstDay });
  for (let day = 1; day <= 7; day += 1) {
    const seenToday = nextDay(king, alwaysNo);
    assert.ok(!seenToday.some(({ request }) => request.id.startsWith('late-')), `day ${day}`);
  }
});

test('a trap can begin although a guest came yesterday, and at least four days lie between two of the guests', () => {
  const king = kingdomWith([...IDS, 'macs'], { amounts: { ...USUAL, gold: 2000 } });
  king.run('LATE_RULES').chance = 1;
  const begins = [];
  let known = null;
  for (let day = 1; day <= 30; day += 1) {
    nextDay(king, alwaysNo, { ...USUAL, gold: 2000 });
    const { lastGuestBegin } = king.audience.late;
    if (lastGuestBegin !== known) begins.push(lastGuestBegin);
    known = lastGuestBegin;
  }
  begins.slice(1).forEach((day, index) => assert.ok(day - begins[index] >= 4, String(begins)));
  assert.ok(king.audience.late.begun.macs >= 1);
});

test('the man on the road also comes while another quest is running', () => {
  const amounts = { ...USUAL, people: 300 };
  const kingdom = new TestKingdom({ seed: 5, amounts, run });
  const { late } = kingdom.audience;
  late.running.roaches = {};
  const isReady = (id) => Array.from({ length: 60 }, () => late.isReady(storyOf(id), 40, amounts)).includes(true);
  assert.equal(isReady('blocker'), true);
  assert.equal(isReady('neighbour'), false, 'everybody else waits');
});
