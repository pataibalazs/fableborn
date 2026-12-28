// The second page: every deal with the picture that it shows in the evening, and its numbers folded away. Everything is
// read from the game's own rules, see quests/missions.js and deals/pictures.js.
const OR = 'or';

const isSameChange = (one, other) => JSON.stringify(one) === JSON.stringify(other);

// Several changes with nothing but another number of gold are one: from the least to the most.
function asOneRange(changes) {
  const [first] = changes;
  const withoutGold = changes.map((change) => ({ ...change, gold: 0 }));
  const isOnlyGold = withoutGold.every((change) => isSameChange(change, withoutGold[0]));
  if (changes.length < 2 || !isOnlyGold) return undefined;
  const amounts = changes.map(({ gold = 0 }) => gold);
  const least = Math.min(...amounts);
  const most = Math.max(...amounts);
  return { everyEvening: { ...first, gold: least }, mostGold: most };
}

// Several changes of the same goods in the same direction are one, too: more gold for more wood. Every good from the least to the most.
function asRanges(changes) {
  const directions = changes.map((change) => Object.entries(change).map(([key, amount]) => [key, Math.sign(amount)]));
  const isSameDirection = directions.every((direction) => isSameChange(direction, directions[0]));
  if (changes.length < 2 || !isSameDirection) return undefined;
  const goods = Object.keys(changes[0]);
  return goods.map((key) => {
    const amounts = changes.map((change) => change[key]);
    const bySize = [...amounts].sort((one, other) => Math.abs(one) - Math.abs(other));
    return { key, least: bySize[0], most: bySize.at(-1) };
  });
}

function rangeChip({ key, least, most }) {
  const text = least === most ? signed(least) : `${signed(least)} to ${signed(most)}`;
  return goodChip(key, text);
}

// A deal can be another one on every visit. Each different change once, with "or" between them.
function changesWithOr(changes, mostGold) {
  const different = changes.filter((change, index) => changes.findIndex((other) => isSameChange(change, other)) === index);
  const filled = different.filter((change) => chipsOf(change).length > 0);
  const range = asOneRange(filled);
  if (range) return eveningChips(range);
  const ranges = asRanges(filled);
  if (ranges) return ranges.filter(({ most }) => most !== 0).map(rangeChip);
  return filled.flatMap((change, index) => {
    const choice = document.createElement('span');
    choice.className = 'choice';
    choice.append(...eveningChips({ everyEvening: change, mostGold }));
    return index === 0 ? [choice] : [translated(OR), choice];
  });
}

function atOnceOfDeal({ requests, role }) {
  const signings = requests.filter(({ mission, isInvention }) => mission || isInvention);
  return signings.map((request) => {
    const change = changeOfAnswer(request, true, role, EXAMPLE_KINGDOM);
    return partsOfAnswer(request, true, change).now;
  });
}

// What it brings in the evening: [label, parts]
function eveningRow({ id }) {
  const { everyEvening, mostGold, isInvention } = MISSIONS[id];
  if (id === DIPLOMAT) return ['Result', ['every fourth evening', ': ', 'somebody comes with an offer']];
  if (isInvention) return ['Every evening', [`one of these ${INVENTIONS.good.length + INVENTIONS.bad.length} inventions`]];
  return ['Every evening', changesWithOr(everyEvening, mostGold)];
}

function dealRows(guest) {
  const { goesOn, stopped } = MISSION_MOODS;
  const rows = [
    ['At once', changesWithOr(atOnceOfDeal(guest))],
    eveningRow(guest),
    ['For the repair', guest.id === MINE.guest ? chipsOf({ gold: -MINE.rescue.least, wood: -MINE.rescue.wood }) : []],
    ['Ended by the king', chipsOf(stopped)],
    ['Signed again', chipsOf(goesOn)],
  ];
  return rows.filter(([, parts]) => parts.length > 0); // no row for nothing
}

function rowsAsList(rows) {
  const list = document.createElement('dl');
  rows.forEach(([label, parts]) => {
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = translated(label);
    value.append(...translatedParts(parts));
    list.append(term, value);
  });
  return list;
}

// ---- the pictures of the evening
// An invention has its name below the picture. What is said and what it changes is only shown on an open card.
function eveningFigureOf(deal, { title, words, parts = [] } = {}) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  const more = document.createElement('p');
  const effect = document.createElement('span');
  more.className = 'evening-words';
  if (words) more.textContent = translated(words);
  effect.className = 'effect';
  effect.append(...parts);
  if (title) caption.append(translated(title));
  if (parts.length > 0) more.append(effect);
  if (words) caption.append(more);
  figure.append(dealPicture(deal), caption);
  return figure;
}

function eveningPictures({ id, look }) {
  if (MISSIONS[id].isInvention) {
    const inventions = [...INVENTIONS.good, ...INVENTIONS.bad];
    return inventions.map(({ title, everyEvening }) => {
      const { words } = pictureOfDeal(id, title);
      return eveningFigureOf({ id, look, title }, { title, words, parts: chipsOf(everyEvening) });
    });
  }
  return [eveningFigureOf({ id, look })];
}

// What is said in the evening, on the open card. The inventions have theirs below their pictures.
function eveningWords(id) {
  if (MISSIONS[id].isInvention) return [];
  const { words } = pictureOfDeal(id);
  const [{ announced }] = ENVOYS;
  const said = id === DIPLOMAT ? announced : EVENING_LINES_OF_MISSIONS[id]?.[0] ?? words;
  const line = document.createElement('p');
  line.className = 'about';
  line.textContent = translated(said);
  return [line];
}

function dealItem(guest) {
  const { id, name, looks } = guest;
  const [{ look }] = looks;
  const item = document.createElement('li');
  const pictures = document.createElement('div');
  const title = document.createElement('h3');
  const owner = document.createElement('p');
  const figures = eveningPictures({ id, look });
  item.className = figures.length > 1 ? 'deal has-many' : 'deal';
  pictures.className = 'evenings';
  pictures.append(...figures);
  title.textContent = translated(MISSIONS[id].title);
  owner.className = 'owner';
  owner.textContent = translated(name);
  const numbers = rowsAsList(dealRows(guest));
  const more = foldedAway(...eveningWords(id), numbers);
  item.append(pictures, title, owner, more);
  return item;
}

function showDeals() {
  const owners = guestsOfToday().filter(({ id }) => id in MISSIONS);
  const list = document.createElement('ul');
  const items = newestFirst(owners).map(dealItem);
  list.className = 'deals';
  list.append(...items);
  showCount('#deals', owners.length);
  document.getElementById('deals-page').append(list);
}

// The address says which of the two pages is open.
function showPageOfAddress() {
  const isDeals = window.location.hash === '#deals';
  document.getElementById('characters').hidden = isDeals;
  document.getElementById('deals-page').hidden = !isDeals;
  document.querySelectorAll('.pages a').forEach((link) => {
    const isOpen = link.hash === (isDeals ? '#deals' : '#characters');
    if (isOpen) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
}

showDeals();
showPageOfAddress();
window.addEventListener('hashchange', showPageOfAddress);
