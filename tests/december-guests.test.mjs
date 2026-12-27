// The eight guests of December 26, 2026: who dies after a no, what the evening brings, and how long it stays calm.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from './realm/kingdom.mjs';
import { openPage } from './open-page.mjs';

const run = loadRules();
const plain = (value) => JSON.parse(JSON.stringify(value));
const { guests } = run('new GuestBook()');
const START = { gold: 1000, bread: 100, wood: 50, people: 100, happiness: 50 };
const requestOf = (id, visit = 0) => ({ ...guests.get(id).visits[visit], id });
const lookOf = ({ id, carries }) => run('new GuestBook()').lookOf(id, carries);

test('Ragnar takes five of a hundred people and at least two, Attila always three and some happiness', () => {
  const ragnar = (people) => plain(run('hungryRequest')(requestOf('ragnar-lothbrok'), { ...START, people }).changeIfRefused);
  const attila = (people) => plain(run('hungryRequest')(requestOf('attila-the-hungry'), { ...START, people }).changeIfRefused);
  assert.deepEqual(ragnar(100), { people: -5 });
  assert.deepEqual(ragnar(20), { people: -2 });
  assert.deepEqual(attila(100), { happiness: -2, people: -3 });
  assert.deepEqual(attila(5), { happiness: -2 }, 'the last ones stay');
});

test('Kingsley always does harm, in four ways', () => {
  const audience = run('new Audience()');
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    audience.begin(requestOf('kingsley-knockoff'), 1);
    const after = plain(audience.endDay(i + 1, START));
    const changes = Object.keys(START).filter((key) => after[key] !== START[key]);
    assert.equal(changes.length, 1);
    const [key] = changes;
    seen.add(`${key} ${after[key] - START[key]}`);
    const { line } = audience.effects.arrived.find(({ id }) => id === 'kingsley-knockoff');
    assert.ok(line.length > 20);
  }
  assert.deepEqual([...seen].sort(), ['bread -20', 'gold -60', 'happiness -8', 'people -3']);
});

test('Al Liance never comes alone: five people from five countries, and every friendship brings something else', async () => {
  const visits = [0, 1, 2, 3, 4].map((visit) => requestOf('al-liance', visit));
  const looks = visits.map(lookOf);
  assert.equal(new Set(looks).size, 5);
  assert.ok(looks.every(Boolean));
  assert.ok(looks.every((look) => look !== run("TODAYS_LOOKS['al-liance']")), 'somebody stands before him');
  const brought = visits.map(({ mission }) => JSON.stringify(mission.everyEvening));
  assert.equal(new Set(brought).size, 5);
  for (const request of visits) {
    const page = await openPage();
    page.audience.begin(request, 1);
    const { audience } = await openPage({ saved: page.save() });
    assert.equal(audience.effects.running[0].title, request.mission.title);
    const after = plain(audience.endDay(1, START));
    Object.entries(request.mission.everyEvening).forEach(([key, amount]) => assert.equal(after[key] - START[key], amount, `${request.mission.title}: ${key}`));
    const { line } = audience.effects.arrived.find(({ id }) => id === 'al-liance');
    assert.ok(run('EVENING_LINES_OF_MISSIONS')[request.mission.title].includes(line));
  }
});

test('a journey of Al Liance that an older kingdom still knows becomes the friendship with the desert', async () => {
  const page = await openPage();
  page.audience.begin(requestOf('al-liance', 0), 1);
  const saved = JSON.parse(JSON.stringify(page.save()));
  const [old] = saved.effects.running;
  delete old.title;
  Object.assign(old, { evenings: 7, left: { gold: 60 }, friends: 2, diary: Array.from({ length: 7 }, () => ({ change: { gold: 8 }, line: 'I had tea.', friends: 2 })) });
  const { audience } = await openPage({ saved });
  const [effect] = plain(audience.effects.running);
  assert.equal(effect.title, 'Friends of the desert');
  assert.equal(effect.evenings, 7);
  assert.deepEqual(effect.left, { gold: 140 });
});

test('Doctor Downside costs fifteen gold every evening until he is stopped, and he always has something to say', () => {
  const audience = run('new Audience()');
  audience.begin(requestOf('doctor-downside'), 1);
  let amounts = { ...START };
  for (let day = 1; day <= 40; day += 1) {
    const after = plain(audience.endDay(day, amounts));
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
  assert.equal(change(20).happiness, 20);
  assert.equal(change(70).happiness, 20);
});
