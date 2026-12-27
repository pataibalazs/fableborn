// The second page: every deal with its numbers, the picture that it shows in the evening, and what happens when the king ends
// it. Everything is read from the game's own rules, see quests/missions.js and deals/pictures.js.
const OR = 'or';

const isSameChange = (one, other) => JSON.stringify(one) === JSON.stringify(other);

// A deal can be another one on every visit. Each different change once, with "or" between them.
function changesWithOr(changes, mostGold) {
  const different = changes.filter((change, index) => changes.findIndex((other) => isSameChange(change, other)) === index);
  const filled = different.filter((change) => !isEmptyChange(change));
  if (filled.length === 0) return [translated('nothing')];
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

// What it brings on one evening: [label, parts] for every kind of evening that it has.
function eveningRows({ everyEvening, mostGold, isInvention }) {
  if (isInvention) return [['Each time', [`one of these ${INVENTIONS.good.length + INVENTIONS.bad.length} inventions`]]];
  return [['Each time', changesWithOr(everyEvening, mostGold)]];
}

function dealRows(guest) {
  const deal = MISSIONS[guest.id];
  const { goesOn, stopped } = MISSION_MOODS;
  const isAboutFriends = guest.id === DIPLOMAT;
  const friendRows = [['Each time', ['news in the evening, and in the morning he brings somebody with an offer']]];
  return [
    ['How long', ['until the king ends it']],
    ['Result', [isAboutFriends ? 'every fourth evening' : 'every evening']],
    ...(isAboutFriends ? friendRows : eveningRows(deal)),
    ['At once', changesWithOr(atOnceOfDeal(guest))],
    ['Ended by the king', [...chipsOf(stopped), 'and the guest comes and wants to sign again']],
    ['Signed again', ['it goes on', ...chipsOf(goesOn)]],
  ];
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
function eveningFigureOf(deal, { title, words, parts = [] }) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  const more = document.createElement('p');
  const effect = document.createElement('span');
  more.className = 'evening-words';
  more.textContent = translated(words);
  effect.className = 'effect';
  effect.append(...parts);
  if (title) caption.append(translated(title));
  if (parts.length > 0) more.append(effect);
  caption.append(more);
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
  const { words } = pictureOfDeal(id);
  const [{ announced }] = ENVOYS;
  const saidWords = id === DIPLOMAT ? announced : EVENING_LINES_OF_MISSIONS[id]?.[0] ?? words;
  return [eveningFigureOf({ id, look }, { words: saidWords })];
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
  const saidWhenEnded = everyBubble(MISSION_WORDS[id].stop);
  const more = foldedAway(rowsAsList(dealRows(guest)), sayingLine('When it is ended:', saidWhenEnded));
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
