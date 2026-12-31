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

test('Ragnar and Attila take a tenth of the people, at least two and three, and leave sad people behind, sadder in a larger town', () => {
  const ragnar = (people) => plain(run('hungryRequest')(requestOf('ragnar-lothbrok'), { ...START, people }).changeIfRefused);
  const attila = (people) => plain(run('hungryRequest')(requestOf('attila-the-hungry'), { ...START, people }).changeIfRefused);
  assert.deepEqual(ragnar(100), { happiness: -5, people: -10 });
  assert.deepEqual(ragnar(50), { happiness: -3, people: -5 });
  assert.deepEqual(ragnar(20), { happiness: -3, people: -2 });
  assert.deepEqual(attila(100), { happiness: -5, people: -10 });
  assert.deepEqual(attila(121), { happiness: -7, people: -12 });
  assert.deepEqual(attila(1015), { happiness: -10, people: -101 });
  assert.deepEqual(attila(20), { happiness: -3, people: -3 });
  assert.deepEqual(attila(5), { happiness: -3 }, 'the last ones stay');
});

test('Kingsley always insults the people, and nothing else', () => {
  const audience = run('new Audience()');
  for (let day = 1; day <= 50; day += 1) {
    audience.begin(requestOf('kingsley-knockoff'), day);
    const after = withoutRealm(run, START, plain(audience.endDay(day, START)));
    assert.deepEqual(after, { ...START, happiness: START.happiness - 8 });
    const { line, outcome } = audience.effects.arrived.find(({ id }) => id === 'kingsley-knockoff');
    assert.ok(line.length > 20);
    assert.equal(outcome, 0);
  }
});

test('Al Liance comes alone, and his deal brings nothing but people: news on about every tenth evening, and somebody in the morning', async () => {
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
    const coming = plain(effects.envoysOfTomorrow());
    assert.equal(news.length, coming.length, `day ${day}`);
    if (coming.length === 0) continue;
    const [{ id }] = coming;
    assert.equal(news[0].line, announced.get(id), `day ${day}`);
    told.push(id);
    page.audience.record(coming[0], day + 1, true, 1);
  }
  assert.ok(told.length > evenings * 0.06 && told.length < evenings * 0.14, `${told.length} of ${evenings} evenings`);
  assert.equal(new Set(told).size, ENVOYS.length, 'all of them come');
  const { audience } = await openPage({ saved: page.save() });
  assert.deepEqual(plain(audience.effects.heard), plain(page.audience.effects.heard));
  audience.effects.askToStop('al-liance');
  assert.deepEqual(plain(audience.effects.envoysOfTomorrow()), []);
});

test('the nine friends of Al Liance stand beside him, take the place of a guest, and bring a present for nothing', async () => {
  const page = await openPage();
  const { audience } = page;
  const ENVOYS = run('ENVOYS');
  assert.equal(ENVOYS.length, 9);
  assert.equal(new Set(ENVOYS.map(({ id }) => audience.personOf(id).look.id)).size, 9);
  ENVOYS.forEach(({ id, announced }) => {
    const planned = audience.guestBook.requests.slice(0, 7);
    const coming = audience.makeRoomFor([{ id }], planned, 2);
    assert.equal(coming.length, planned.length, 'never one decision more');
    const waiting = coming.find((request) => request.id === id);
    const request = audience.readyRequest(waiting, 2, START);
    assert.equal(request.name, 'Al Liance');
    request.bubbles.forEach((bubble) => assert.ok(bubble.length <= 180, bubble));
    assert.ok(announced.length <= 80, announced); // it stands below the picture of the evening
    [request.thanks, request.sorry].forEach((words) => assert.ok(words.length <= 66, words));
    const { happiness, ...goods } = request.change;
    const amounts = [happiness ?? 0, ...Object.values(goods)];
    assert.ok(amounts.every((amount) => amount >= 0), `${id} asks for nothing`);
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
  assert.equal(planner.extraRestOf('monky'), 10);
  audience.noteMood({ ...START, happiness: 0 });
  assert.equal(planner.isUrgent('monky'), true);
  assert.equal(planner.extraRestOf('monky'), 0);
  const queue = ['old-nemo', 'nanette-slick', 'linus-hum'].map((id) => requestOf(id));
  const angry = [{ id: 'angry-villagers' }];
  const comingOf = () => audience.makeRoomFor(angry, queue, 2).filter(({ id }) => id === 'angry-villagers').length;
  assert.equal(comingOf(), 1);
  audience.begin(requestOf('monky'), 1);
  assert.equal(comingOf(), 0);
  for (let day = 1; day <= 5; day += 1) audience.endDay(day, START);
  assert.equal(comingOf(), 1);
});

test('the party of the crab makes happy people happier, too', () => {
  const change = (happiness) => plain(run('changeOfAnswer')(requestOf('sir-rave-of-the-crab'), true, 'funny', { ...START, happiness }));
  assert.deepEqual([change(20), change(70)], [{ gold: -200, happiness: 12 }, { gold: -200, happiness: 12 }]);
});
