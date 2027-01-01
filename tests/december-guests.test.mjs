// The eight guests of December 26, 2026: who dies after a no, what the evening brings, and how long it stays calm.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules, withoutRealm } from './realm/kingdom.mjs';
import { openPage } from './open-page.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const START = { gold: 1000, bread: 100, wood: 50, people: 100, happiness: 50 };
const requestOf = (id, visit = 0) => ({ ...guests.get(id).visits[visit], id });
const lookOf = ({ id, carries }) => run('new GuestBook()').lookOf(id, carries);

test('Ragnar and Attila take a tenth of the people and leave sad people behind, sadder in a larger town', () => {
  ['ragnar-lothbrok', 'attila-the-hungry'].forEach((id) => {
    const afterNo = (people) => plain(run('requestWithNumbers')(requestOf(id), { ...START, people }).changeIfRefused);
    assert.deepEqual(afterNo(100), { people: -10, happiness: -5 });
    assert.deepEqual(afterNo(50), { people: -5, happiness: -5 });
    assert.deepEqual(afterNo(1010), { people: -101, happiness: -10 });
    assert.equal(afterNo(5).people, 0, 'the last ones stay');
  });
});

test('Kingsley insults the people, or they pay him for it: one of the two, by chance', () => {
  const audience = run('new Audience()');
  const outcomes = [];
  for (let day = 1; day <= 200; day += 1) {
    const ready = audience.readyRequest(requestOf('kingsley-knockoff'), day, START);
    audience.begin(ready, day);
    const after = withoutRealm(run, START, plain(audience.endDay(day, START)));
    const { line, outcome } = audience.effects.arrived.find(({ id }) => id === 'kingsley-knockoff');
    const comfort = 5; // there was enough bread
    const expected = [{ ...START, happiness: START.happiness - 8 + comfort }, { ...START, gold: START.gold + 25 }];
    assert.deepEqual(after, expected[outcome]);
    assert.ok(line.length > 20);
    outcomes.push(outcome);
    audience.whenAsked = null;
  }
  const insults = outcomes.filter((outcome) => outcome === 0).length;
  assert.ok(insults > 70 && insults < 130, `${insults} of 200`);
});

test('Al Liance comes alone, and his deal brings nothing but friends: news on about every fourth evening, and somebody in the morning', async () => {
  const ENVOYS = plain(run('ENVOYS').map(({ id, announced }) => ({ id, announced })));
  const request = requestOf('al-liance');
  const page = await openPage();
  assert.equal(lookOf(request), run("TODAYS_LOOKS['al-liance']"));
  page.audience.begin(request, 1);
  const announced = new Map(ENVOYS.map((envoy) => [envoy.id, envoy.announced]));
  const told = [];
  const evenings = 1000;
  for (let day = 1; day <= evenings; day += 1) {
    const { effects } = page.audience;
    const evening = withoutRealm(run, START, plain(page.audience.endDay(day, START)));
    assert.deepEqual(evening, START, `day ${day}`);
    const news = effects.arrived.filter(({ id }) => id === 'al-liance');
    const coming = plain(effects.envoysOfTomorrow(page.audience.places));
    assert.equal(news.length, coming.length, `day ${day}`);
    if (coming.length === 0) continue;
    const [{ id }] = coming;
    assert.equal(news[0].line, announced.get(id), `day ${day}`);
    told.push(id);
    page.audience.record(coming[0], day + 1, true, 1);
  }
  assert.ok(told.length > evenings * 0.2 && told.length < evenings * 0.3, `${told.length} of ${evenings} evenings`);
  assert.equal(new Set(told).size, ENVOYS.length, 'all of them come');
  const { audience } = await openPage({ saved: page.save() });
  assert.deepEqual(plain(audience.effects.heard), plain(page.audience.effects.heard));
  audience.effects.askToStop('al-liance');
  assert.deepEqual(plain(audience.effects.envoysOfTomorrow(audience.places)), []);
});

test('the nine friends of Al Liance stand beside him, take the place of a guest, and say what they bring and what it costs', async () => {
  const page = await openPage();
  const { audience } = page;
  const ENVOYS = run('ENVOYS');
  assert.equal(ENVOYS.length, 9);
  assert.equal(new Set(ENVOYS.map(({ id }) => audience.personOf(id).look.id)).size, 9);
  ENVOYS.forEach(({ id, announced }) => {
    const planned = audience.guestBook.requests.slice(0, 7);
    const coming = audience.withPlacesFor([{ id }], planned, 2);
    assert.equal(coming.length, planned.length, 'never one decision more');
    const waiting = coming.find((request) => request.id === id);
    const request = audience.readyRequest(waiting, 2, START);
    assert.equal(request.name, 'Al Liance');
    request.bubbles.forEach((bubble) => assert.ok(bubble.length <= 180, bubble));
    assert.ok(announced.length <= 80, announced); // it stands below the picture of the evening
    [request.thanks, request.sorry].forEach((words) => assert.ok(words.length <= 66, words));
    const amounts = Object.values(request.change);
    const price = request.change.gold < 0 ? -request.change.gold : 0;
    assert.ok(price === 0 || request.words.includes(`${price} gold`), `${id} says his price`);
    const isSpecial = request.teaches !== undefined || request.stays === true;
    assert.ok(isSpecial || amounts.some((amount) => amount > 0), `${id} brings something`);
    assert.deepEqual(plain(request.changeIfRefused), {}, 'nobody is hurt when they go home');
  });
});

test('an older friendship of Al Liance that brought something every evening goes on as the one of today', async () => {
  const page = await openPage();
  const saved = JSON.parse(JSON.stringify(page.save()));
  const old = { id: 'al-liance', evenings: 7, isMission: true, atOnce: { gold: -100 }, soFar: { gold: 20 } };
  const journey = { ...old, left: { gold: 60 }, friends: 2, diary: Array.from({ length: 7 }, () => ({ change: { gold: 8 }, line: 'I had tea.', friends: 2 })) };
  const friends = { ...old, left: { gold: 140 }, title: 'Friends of the desert' };
  for (const effect of [journey, friends]) {
    saved.effects.running = [effect];
    saved.effects.arrived = [{ id: 'al-liance', change: { gold: 20 }, isDeal: true, title: 'Friends of the desert', line: 'A caravan came.' }];
    const { audience } = await openPage({ saved });
    const [{ left, isOpen, title, soFar }] = plain(audience.effects.running);
    assert.deepEqual([left, isOpen, title, soFar], [{}, true, undefined, { gold: 20 }]);
    assert.deepEqual(withoutRealm(run, START, plain(audience.endDay(1, START))), START);
  }
});

test('Doctor Downside costs fifteen gold every evening until he is stopped, and he always has something to say', () => {
  const audience = run('new Audience()');
  audience.begin(requestOf('doctor-downside'), 1);
  let amounts = { ...START };
  for (let day = 1; day <= 40; day += 1) {
    const after = withoutRealm(run, amounts, plain(audience.endDay(day, amounts)));
    assert.equal(after.gold - amounts.gold, -15);
    assert.ok(audience.effects.arrived.find(({ id }) => id === 'doctor-downside').line);
    amounts = { ...after, happiness: START.happiness };
  }
});

test('Monky comes first when the people are angry, and after his work nobody riots for five days', () => {
  const audience = run('new Audience()');
  const { planner } = audience.guestBook;
  audience.noteMood(START);
  assert.equal(planner.isUrgent('monky'), false);
  assert.equal(planner.daysOf('monky'), planner.settingsOf('monky').days);
  audience.noteMood({ ...START, happiness: 0 });
  assert.equal(planner.isUrgent('monky'), true);
  assert.equal(planner.daysOf('monky'), run('GUEST_SETTINGS').daysWhenUrgent);
  const queue = ['old-nemo', 'nanette-slick', 'linus-hum'].map((id) => requestOf(id));
  const angry = [{ id: 'angry-villagers' }];
  const comingOf = () => audience.withPlacesFor(angry, queue, 2).filter(({ id }) => id === 'angry-villagers').length;
  assert.equal(comingOf(), 1);
  audience.begin(requestOf('monky'), 1);
  assert.equal(comingOf(), 0);
  for (let day = 1; day <= 5; day += 1) audience.endDay(day, START);
  assert.equal(comingOf(), 1);
});

test('the party of the crab makes happy people happier, too', () => {
  const change = (happiness) => plain(run('changeOfAnswer')(requestOf('sir-rave-of-the-crab'), true, 'funny', { ...START, happiness }));
  assert.deepEqual([change(20), change(70)], [{ gold: -50, wood: -25, happiness: 12 }, { gold: -50, wood: -25, happiness: 12 }]);
});
