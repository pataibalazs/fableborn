// The guests with a hard choice: the riddles of the Dark One, the real beast, the mine that falls in, and the captain on the walls.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { assertFits } from './bubbles.mjs';
import { TestKingdom, loadRules } from './realm/kingdom.mjs';

const plain = (value) => JSON.parse(JSON.stringify(value));
const START = { gold: 2000, bread: 300, wood: 300, people: 200, happiness: 60 };
const DARK_ONE = 'the-dark-one';
const BEAST = 'horrible-beast';
const MINER = 'cole-digwell';

// Puts a guest at the front of the queue, as if he had been planned for now.
function bring(kingdom, id) {
  const { audience } = kingdom;
  audience.guestBook.chooseBeast(id, kingdom.amounts, kingdom.day);
  const request = audience.introduce(audience.guestBook.requestOf(id));
  kingdom.queue = [request, ...kingdom.queue.filter((other) => other.id !== id).slice(0, 5)];
}

function answerFirst(kingdom, accepted) {
  const { audience, day, amounts, run } = kingdom;
  const request = audience.readyRequest(kingdom.queue[0], day, amounts);
  const change = run('changeOfAnswer')(request, accepted, audience.roleOf(request.id), amounts);
  kingdom.amounts = run('amountsAfter')(amounts, change);
  if (accepted) audience.begin(request, day);
  audience.record(request, day, accepted, 1);
  kingdom.queue.shift();
  kingdom.callNext();
  return { request, before: amounts, after: kingdom.amounts };
}

// ---- the Dark One
test('every pair of answers is right about as often as the others, and each visit draws a new one', () => {
  const run = loadRules(3);
  const counts = new Map();
  const visits = 9000;
  for (let visit = 0; visit < visits; visit += 1) {
    const { right } = run('drawRiddle')(visit, visit + 1);
    const pair = right.join('');
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }
  assert.equal(counts.size, 9);
  counts.forEach((count, pair) => assert.ok(count > 850 && count < 1150, `${pair}: ${count}`));
});

test('all riddles fit into the bubble and onto the buttons, and he does not repeat himself on the next visits', () => {
  const run = loadRules();
  const { first, second } = plain(run('RIDDLES'));
  [...first, ...second].forEach(({ ask, answers }) => {
    assertFits({ words: ask }, DARK_ONE);
    assert.equal(new Set(answers).size, 3);
    answers.forEach((answer) => assert.ok(answer.length <= 10, answer));
  });
  const asked = first.map((riddle, visit) => run('drawRiddle')(visit, 1).questions[0]);
  assert.deepEqual([...asked].sort(), [0, 1, 2, 3]);
});

test('his riddle stays the same when the page is opened again in the middle of his visit, and is gone after the answer', () => {
  const kingdom = new TestKingdom({ amounts: START, day: 1 });
  bring(kingdom, DARK_ONE);
  const ready = () => kingdom.audience.readyRequest(kingdom.queue[0], kingdom.day, kingdom.amounts);
  const before = plain(ready());
  assert.equal(before.questions.done, 0);
  assert.equal(before.change.gold, 300, 'never more than 300');
  kingdom.audience.noteRightGuess();
  kingdom.reopen();
  const after = plain(ready());
  assert.equal(kingdom.queue[0].id, DARK_ONE);
  assert.deepEqual(after.questions, { ...before.questions, done: 1 });
  assert.deepEqual(after.bubbles, [before.questions.asks[1]], 'he goes on with the second question');
  answerFirst(kingdom, false);
  assert.equal(kingdom.audience.riddle, null);
});

test('a damaged riddle is no kingdom', () => {
  const run = loadRules();
  const isRiddle = run('isRiddle');
  const riddle = { day: 4, questions: [0, 1], right: [2, 0], done: 1 };
  assert.equal(isRiddle(riddle), true);
  [{ right: [3, 0] }, { right: [1] }, { questions: [9, 0] }, { done: 2 }, { day: 'x' }].forEach((lie) => assert.equal(isRiddle({ ...riddle, ...lie }), false, JSON.stringify(lie)));
});

// ---- the beast
test('after two refusals the real beast comes once with the same words and another look, and a no costs a fifth of the people', () => {
  const kingdom = new TestKingdom({ amounts: START });
  kingdom.run('REAL_BEAST').isWaiting = false; // he waits for a later version
  const { guestBook } = kingdom.audience;
  const refuse = () => {
    bring(kingdom, BEAST);
    return answerFirst(kingdom, false);
  };
  [refuse(), refuse()].forEach(({ request, before, after }) => {
    assert.equal(request.carries, undefined);
    assert.equal(after.people, before.people);
  });
  bring(kingdom, BEAST);
  kingdom.reopen();
  const [waiting] = kingdom.queue;
  const { visits, look } = guestBook.guests.get(BEAST);
  assert.equal(waiting.carries, 'real', 'also after closing the page');
  assert.equal(`${waiting.words} (Ow, my foot!)`, visits[2].words, 'he says what the children would have said, without their whisper');
  assert.notEqual(waiting.look, look);
  const { before, after } = answerFirst(kingdom, false);
  assert.equal(after.people, before.people - before.people * 0.2);
  assert.ok(after.happiness < before.happiness);
  assert.equal(refuseAgain(kingdom).carries, undefined, 'only once');
});

function refuseAgain(kingdom) {
  bring(kingdom, BEAST);
  return answerFirst(kingdom, false).request;
}

test('the children always whisper, and the real beast never does, in all four languages', () => {
  const run = loadRules();
  const visits = run("new GuestBook().guests.get('horrible-beast').visits");
  visits.forEach((visit) => {
    const real = run('asRealBeast')(visit);
    const said = [real.words, ...(real.bubbles ?? []), real.thanks, real.sorry].join(' ');
    [visit.words, visit.thanks, visit.sorry].forEach((text) => assert.match(text, /\(.+\)/));
    assert.doesNotMatch(said, /[()]/);
    ['es', 'hu', 'de'].forEach((language) => {
      const file = readFileSync(new URL(`../src/languages/${language}.js`, import.meta.url), 'utf8');
      const line = file.split('\n').find((text) => text.startsWith(`    '${real.words}'`));
      assert.ok(line, `${language}: ${real.words}`);
      assert.doesNotMatch(line, /[()]/);
    });
  });
});

test('nobody is eaten when the real beast is paid, a small village or a poor king never meets it, and the last people always stay', () => {
  const run = loadRules();
  assert.equal(run('isTimeForRealBeast')({ refused: 5 }, START, 250), false, 'he waits for a later version');
  run('REAL_BEAST').isWaiting = false;
  const paid = new TestKingdom({ amounts: START });
  paid.audience.guestBook.planner.history.get(BEAST).refused = 2;
  bring(paid, BEAST);
  const { before, after } = answerFirst(paid, true);
  assert.equal(after.people, before.people);
  assert.ok(after.gold <= before.gold - 150);
  const isTime = (amounts, price = 250) => run('isTimeForRealBeast')({ refused: 5 }, { ...START, ...amounts }, price);
  assert.deepEqual([isTime({}), isTime({ people: 29 }), isTime({ gold: 200 })], [true, false, false]);
  const visit = run('asRealBeast')(run('new GuestBook()').guests.get(BEAST).visits[0]);
  const { changeIfRefused } = run('readyRequest')({ ...visit, id: BEAST }, 5, { ...START, people: 6 });
  assert.equal(changeIfRefused.people, -1);
});

// ---- the mine
const NEVER = 0.99;
const ALWAYS = 0;

// A kingdom with a mine, in which chance does what the test wants when the evening comes.
function kingdomWithMine(amounts = START) {
  const kingdom = new TestKingdom({ amounts });
  kingdom.run('CROWN_RULES.richFrom = Infinity; GUEST_STORY_RULES.firstDay = Infinity'); // whoever comes with a story would take a place
  bring(kingdom, MINER);
  answerFirst(kingdom, true);
  const mine = () => kingdom.audience.effects.missionOf(MINER);
  const evening = (chance = NEVER) => {
    kingdom.run(`Math.random = () => ${chance}`);
    const before = kingdom.amounts;
    kingdom.amounts = kingdom.audience.endDay(kingdom.day, before);
    kingdom.run('Math.random = chance');
    const card = kingdom.audience.effects.arrived.find(({ id }) => id === MINER);
    kingdom.sleep();
    return card;
  };
  const rescuer = () => kingdom.queue.find(({ id }) => id === `rescue-${MINER}`);
  const answerRescuer = (accepted) => {
    const request = rescuer();
    kingdom.queue = [request, ...kingdom.queue.filter((other) => other !== request)];
    return answerFirst(kingdom, accepted);
  };
  return { kingdom, mine, evening, rescuer, answerRescuer };
}

function fallIn({ evening }) {
  const safe = Array.from({ length: 7 }, () => evening(ALWAYS));
  const card = evening(ALWAYS);
  return { safe, card };
}

test('the mine brings gold every evening and never falls in during the first week', () => {
  const setup = kingdomWithMine();
  const { safe, card } = fallIn(setup);
  safe.forEach(({ change, outcome }) => {
    assert.ok(change.gold === 20 && change.wood === -5);
    assert.equal(outcome, undefined);
  });
  assert.deepEqual([card.outcome, plain(card.change)], ['bad', {}]);
  assert.match(card.line, /Eight people/);
  assert.equal(setup.mine().isCollapsed, true);
});

test('the king sees that the mine fell in and that it is open again, also when he has switched off its picture', () => {
  const setup = kingdomWithMine();
  setup.kingdom.audience.effects.hidePicture(MINER);
  const { safe, card } = fallIn(setup);
  safe.forEach(({ isQuiet }) => assert.equal(isQuiet, true));
  assert.equal(card.isQuiet, undefined);
  setup.answerRescuer(true);
  assert.equal(setup.evening().isQuiet, undefined);
  assert.equal(setup.evening().isQuiet, true);
});

test('the miner comes on the next day as the last one, and with a yes the mine works again on the same evening', () => {
  const setup = kingdomWithMine({ ...START, wood: 400 });
  fallIn(setup);
  const { kingdom, answerRescuer, evening, mine } = setup;
  assert.equal(kingdom.queue.at(-1).id, `rescue-${MINER}`);
  assert.ok(kingdom.run('fits')(plain(kingdom.audience.effects.pack()), kingdom.run('EFFECTS_EXAMPLE')), 'it can be saved');
  const { request, before, after } = answerRescuer(true);
  assertFits(request, MINER);
  const fifth = Math.floor(before.gold / 50) * 10;
  assert.ok(fifth >= 400);
  assert.deepEqual([after.gold - before.gold, after.wood - before.wood, after.people - before.people], [-fifth, -80, 0]);
  const card = evening(ALWAYS);
  assert.deepEqual([card.outcome, card.line], ['good', 'All eight are out, and the mine is open again.']);
  assert.equal(card.change.gold, 20);
  assert.equal(mine().reopened, undefined);
  assert.equal(evening(ALWAYS).outcome, undefined, 'safe for some evenings again');
});

test('after a no the eight stay inside: the town gets sadder, and the miner asks again every day until they are lost on the third evening', () => {
  const setup = kingdomWithMine();
  fallIn(setup);
  const { kingdom, rescuer, answerRescuer, evening, mine } = setup;
  const asked = [];
  const cards = [1, 2, 3].map(() => {
    const { request, before, after } = answerRescuer(false);
    asked.push(request.words);
    assert.deepEqual(plain(after), plain(before), 'nothing happens before the evening');
    assert.ok(kingdom.run('fits')(plain(kingdom.audience.effects.pack()), kingdom.run('EFFECTS_EXAMPLE')), 'it can be saved');
    return evening(ALWAYS);
  });
  assert.equal(new Set(asked).size, 3, 'he says something else every day');
  assert.deepEqual(cards.map(({ change }) => plain(change)), [{ happiness: -5 }, { happiness: -5 }, { people: -8, happiness: -10 }]);
  assert.deepEqual(cards.map(({ isQuiet, outcome }) => [isQuiet, outcome]), [[true, undefined], [true, undefined], [undefined, 'lost']]);
  assert.equal(rescuer(), undefined);
  [1, 2, 3, 4].forEach(() => assert.equal(evening(ALWAYS), undefined, 'nothing comes'));
  assert.ok(rescuer(), 'some days later he asks for the mine');
  const again = answerRescuer(false);
  assert.doesNotMatch(again.request.words, /people|eight/i);
  assert.equal(mine().isCollapsed, true);
  for (let day = 0; day < 4; day += 1) evening(ALWAYS);
  const opened = answerRescuer(true);
  assert.deepEqual([opened.after.gold - opened.before.gold, opened.after.wood - opened.before.wood], [-150, -60]);
  assert.equal(evening().line, 'The way is free, and the mine is open again.');
});

test('the miner wants a fifth of the gold but at least 400, and the mine only falls in when the king could help', () => {
  const run = loadRules();
  const price = (gold) => plain(run('priceOfRescue')({ gold }));
  assert.deepEqual([price(900), price(2000), price(4000)], [{ gold: 400, wood: 80 }, { gold: 400, wood: 80 }, { gold: 800, wood: 80 }]);
  const setup = kingdomWithMine();
  for (let day = 0; day < 7; day += 1) setup.evening(ALWAYS);
  setup.kingdom.amounts = { ...START, gold: 600 };
  assert.equal(setup.evening(ALWAYS).outcome, undefined);
  setup.kingdom.amounts = { ...START };
  assert.equal(setup.evening(ALWAYS).outcome, 'bad');
});

test('whoever has too little wood for the mine meets somebody who sells wood on the same day, before the miner', () => {
  const setup = kingdomWithMine();
  fallIn(setup);
  const { kingdom } = setup;
  kingdom.amounts = { ...kingdom.amounts, wood: 20 }; // he has built something, and he has not helped yet
  setup.evening();
  assert.ok(kingdom.amounts.wood < 60);
  const sellers = kingdom.queue.filter(({ sells }) => sells?.good === 'wood');
  assert.equal(sellers.length, 1);
  assert.ok(kingdom.queue.indexOf(sellers[0]) < kingdom.queue.length - 1);
  assert.equal(kingdom.queue.length, 6);
});

test('the days have seven decisions with a mine that falls in again and again, also when the page is opened anew', () => {
  const kingdom = new TestKingdom({ amounts: START, seed: 5 });
  bring(kingdom, MINER);
  answerFirst(kingdom, true);
  let rescues = 0;
  for (let day = 0; day < 80; day += 1) {
    kingdom.amounts = { ...START };
    const mine = kingdom.audience.effects.missionOf(MINER);
    if (mine) mine.safe = 0;
    const seen = kingdom.playDay((request, { canAccept }) => canAccept && !request.sells);
    if (day > 0) assert.equal(seen.length, 7);
    rescues += seen.filter(({ request }) => request.id === `rescue-${MINER}`).length;
    kingdom.sleep();
    if (day % 2 === 1) kingdom.reopen(); // also when the miner is on his way
  }
  assert.ok(rescues >= 1, `${rescues}`);
});

test('Doc Tremor pays for his explosion, and the mine falls in on the same evening for sure', () => {
  const setup = kingdomWithMine();
  const { kingdom, evening, mine } = setup;
  const blast = kingdom.run('LATE_STORIES').get('blast');
  const { effects } = kingdom.audience;
  assert.equal(blast.isReady({ amounts: START, effects }), true);
  assert.equal(blast.isReady({ amounts: { ...START, gold: 500 }, effects }), false, 'the king could not help');
  assert.equal(blast.requestOf({}).change.gold, 300);
  blast.answer({ accepted: false, effects });
  assert.equal(evening(NEVER).outcome, undefined);
  blast.answer({ accepted: true, effects });
  assert.ok(kingdom.run('fits')(plain(effects.pack()), kingdom.run('EFFECTS_EXAMPLE')), 'it can be saved');
  const card = evening(NEVER);
  assert.equal(card.outcome, 'bad');
  assert.match(card.line, /explosion/);
  assert.equal(mine().isShaken, undefined);
  assert.equal(blast.isReady({ amounts: START, effects }), false);
});

// ---- the captain
function captainOf(accepted, amounts = START) {
  const kingdom = new TestKingdom({ amounts });
  const { late, effects } = kingdom.audience;
  const { run } = kingdom;
  late.begin(run('LATE_STORIES').get('captain'), 1, amounts);
  late.expected.captain = 'captain';
  const request = late.readyRequest(run('realmRequest')({ id: 'captain' }), 1, amounts);
  late.record(request, { day: 1, accepted, amounts });
  const evenings = [];
  let now = amounts;
  for (let day = 1; day <= 7; day += 1) {
    effects.arrived = [];
    now = late.endDay({ day, amounts: now, receive: (before, gift) => effects.receive(before, gift) });
    const [gift] = effects.arrived;
    evenings.push(plain(gift ?? null));
  }
  return { request, evenings, after: now, isOver: !late.isRunning('captain') };
}

test('the captain takes twenty people for five days: their work is missing, the robbers run away, and five do not come home', () => {
  const { request, evenings, after, isOver } = captainOf(true);
  assertFits(request, 'captain');
  assert.deepEqual([START.gold - after.gold, START.people - after.people, isOver], [100, 5, true]);
  assert.equal(evenings[2].picture, 'captain-good');
  assert.match(evenings[4].line, /five people/);
  assert.deepEqual(evenings.slice(5), [null, null]);
});

test('without the captain the robbers come two days later and take a fifth of the gold, at most 500', () => {
  const stolenFrom = (gold) => {
    const { evenings, after, isOver } = captainOf(false, { ...START, gold });
    assert.deepEqual(evenings.slice(0, 2), [null, null]);
    assert.equal(evenings[2].picture, 'captain-bad');
    assert.equal(isOver, true);
    assert.equal(after.people, START.people);
    return gold - after.gold;
  };
  assert.deepEqual([800, 2000, 9000].map(stolenFrom), [160, 400, 500]);
});

test('a king who closes the mine while people are inside loses them at once, and only then', () => {
  const setup = kingdomWithMine();
  const { kingdom, mine } = setup;
  const { effects } = kingdom.audience;
  assert.equal(effects.closeMineOnPeople(false), null, 'nobody is buried');
  fallIn(setup);
  assert.deepEqual(plain(effects.closeMineOnPeople(true)), { people: -8, happiness: -10 });
  assert.deepEqual([mine().isBuried, mine().isAsking, mine().isCollapsed], [undefined, true, true]);
  assert.equal(effects.closeMineOnPeople(true), null, 'not a second time');
  assert.equal(setup.evening(ALWAYS), undefined, 'the evening does not punish him again');
});
