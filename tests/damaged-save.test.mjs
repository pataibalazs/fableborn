// A kingdom in this browser that cannot be read any more is put aside before a new one begins, so nothing of it is lost.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Device, memoryStorage, SAVE_KEY } from './album/device.mjs';

const DAMAGED_KEY = 'king-game-damaged';
const goodText = () => {
  const device = new Device();
  device.meet('chestnut');
  device.save();
  return device.storage.getItem(SAVE_KEY);
};
const putAside = (text, before = {}) => {
  const entries = text === null ? before : { ...before, [SAVE_KEY]: text };
  const storage = memoryStorage(entries);
  const device = new Device({ storage });
  return { aside: storage.getItem(DAMAGED_KEY), device };
};

test('a cut text and a kingdom with a wrong field are put aside, and a new kingdom begins', () => {
  const good = goodText();
  const cut = good.slice(0, 500);
  const wrong = JSON.stringify({ ...JSON.parse(good), taxDays: [0] });
  for (const text of [cut, wrong, '{}x']) {
    const { aside, device } = putAside(text);
    assert.equal(aside, text);
    assert.equal(device.saved.decisions, 0);
  }
});

test('a kingdom with debts that is closed while somebody asks is a good one', () => {
  const debts = { gold: -300, bread: 0, wood: -20, people: 40, happiness: 0 };
  const whenAsked = { ...debts, id: 'chestnut', day: 1, chance: 0.5 };
  const text = JSON.stringify({ ...JSON.parse(goodText()), whenAsked });
  assert.equal(putAside(text).aside, null);
  const broken = JSON.stringify({ ...JSON.parse(text), whenAsked: { ...whenAsked, gold: -301 } });
  assert.equal(putAside(broken).aside, broken, 'the field is looked at');
});

test('nothing is put aside for a good kingdom, for a new player and after "Start a new kingdom"', () => {
  assert.equal(putAside(goodText()).aside, null);
  const { aside, device } = putAside(null);
  assert.equal(aside, null);
  device.meet('chestnut');
  device.restart();
  assert.equal(device.storage.getItem(DAMAGED_KEY), null);
});

test('a small kingdom that is damaged later does not push the large one out', () => {
  const large = goodText().slice(0, -1);
  const small = large.slice(0, 200);
  assert.equal(putAside(small, { [DAMAGED_KEY]: large }).aside, large);
  assert.equal(putAside(large, { [DAMAGED_KEY]: small }).aside, large);
});
