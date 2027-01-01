// The large paper on the board of the deals: what a deal brings on every level, what the next level needs, and the button that ends it.
// What a deal brings here is what the evening pays, see partOfEvening() in quests/effects.js: also with the people and in the mood of now.
const PAPER_WORDS = {
  brings: 'What it brings each evening',
  costs: 'What it costs each evening',
  halfGold: 'Sad town: half the gold',
  noGold: 'Sad town: no gold',
  friends: 'Now and then a friend comes with a present.',
  secret: 'We will see tonight.',
  atRest: (level) => `Level ${level} rests now`,
  needs: (level) => `Level ${level} needs`,
  level: (level) => `Level ${level}`,
  grow: 'Grow it',
  largest: 'The largest',
  end: 'End the deal',
  closeMine: 'Close the mine',
  untilRepair: 'It brings nothing until you pay for the repair.',
  peopleInside: 'The miners are inside!',
  minerComes: 'The miner is on his way to you',
  ownerComes: 'The owner is on the way to you',
  ownerComesTomorrow: 'The owner comes tomorrow',
};
// What hangs over the picture of a deal that rests, and what its button says.
const RESTING_WORDS = { ended: { sign: 'Closed', button: 'Ended' }, noPower: { sign: 'No power', button: 'No power' }, collapsed: { sign: 'Fallen in' }, strike: { sign: 'On strike' } };

// 'ended', 'noPower', 'collapsed', 'strike', or undefined while it works.
function restOfDeal({ isStopping, isCutOff, isCollapsed, strike = 0 }) {
  if (isCutOff) return 'noPower';
  if (isStopping) return 'ended';
  if (isCollapsed) return 'collapsed';
  return strike > 0 ? 'strike' : undefined;
}

function titleOfDeal({ id, title, isSecret }) {
  const isKnown = title !== undefined && !isSecret;
  return isKnown ? title : MISSIONS[id].title;
}

const isFriendDeal = ({ id }) => id === DIPLOMAT;

// ---- what an evening brings
// { change, mostGold }: "mostGold" only when the gold is not the same every evening. A deal without levels has only the first one.
function eveningOnLevel(deal, level, amounts) {
  const { id, wage = 0 } = deal;
  const { everyEvening = partOfEvening(deal), mostGold } = MISSIONS[id];
  const goldShare = shareOfSadTown(amounts);
  const town = { works: level, goldShare };
  const change = changeOfDeal(everyEvening, town);
  if (wage > 0) change.gold = (change.gold ?? 0) - wage;
  if (mostGold === undefined) return { change };
  const most = changeOfDeal({ gold: mostGold }, town);
  return { change, mostGold: most.gold - wage };
}

const eveningNow = (deal, amounts) => {
  const level = workingLevel(deal, amounts);
  return eveningOnLevel(deal, level, amounts);
};

// What the king has no more after the end of it: the same with the other sign.
function changeAfterEnd({ change, mostGold }) {
  const entries = Object.entries(change).map(([key, amount]) => [key, -amount]);
  const lost = { change: Object.fromEntries(entries) };
  if (mostGold !== undefined) lost.mostGold = -mostGold;
  return lost;
}

function signedAmount(amount) {
  if (amount === 0) return '0';
  const sign = amount > 0 ? '+' : '\u2212';
  const size = shortAmount(Math.abs(amount));
  return `${sign}${size}`;
}

// ---- small parts of the page
function dealPart(tag, className, ...children) {
  const part = document.createElement(tag);
  part.className = className;
  part.append(...children);
  return part;
}

const dealText = (tag, className, text) => {
  const shown = translated(text);
  return dealPart(tag, className, shown);
};

const dealIcons = new Map(); // drawn once each
function dealIcon(key) {
  if (dealIcons.has(key)) return dealIcons.get(key);
  const icon = drawIcon(key);
  const picture = pictureOf(icon);
  dealIcons.set(key, picture);
  return picture;
}

// One of the goods with its number: only a screen reader hears its name.
function dealGood(key, text, className = '') {
  const good = document.createElement('span');
  const name = document.createElement('span');
  good.className = `deal-good ${className}`;
  good.innerHTML = dealIcon(key);
  name.className = 'only-for-readers';
  name.textContent = ` ${translated(key)}`;
  good.append(text, name);
  return good;
}

function dealGoods({ change, mostGold }) {
  return Object.entries(change).map(([key, amount]) => {
    const isRange = key === 'gold' && mostGold !== undefined && mostGold !== amount;
    const most = isRange ? [shortAmount(Math.abs(mostGold))] : [];
    const text = [signedAmount(amount), ...most].join('\u2013'); // +10–15
    return dealGood(key, text, amount < 0 ? 'is-less' : '');
  });
}

const upArrow = () => {
  const arrow = document.createElement('span');
  arrow.className = 'deal-arrow';
  arrow.innerHTML = '<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h1v1h1v1h1v1h1v1H5v3H2V4H0V3h1V2h1V1h1z"/></svg>';
  return arrow;
};

function dealButton(className, act, ...children) {
  const button = dealPart('button', className, ...children);
  button.type = 'button';
  button.disabled = act === null;
  if (act) button.addEventListener('click', act);
  return button;
}

// ---- the levels
// { n, step, works, isReached, isNext, isNow, isTooSmall, isAtRest }
function levelsOf(deal, amounts, canBuy) {
  const level = levelOfDeal(deal);
  const works = workingLevel(deal, amounts);
  const isClosed = isDealAtRest(deal);
  return Array.from({ length: MOST_DEAL_LEVEL }, (_, index) => {
    const n = index + 1;
    const step = DEAL_LEVELS[index - 1];
    const isTooSmall = step !== undefined && amounts.people < step.people;
    const isReached = n <= level && !isClosed;
    const isNow = n === works && !isClosed;
    const isNext = n === level + 1 && canBuy && canGrowDeal(deal, amounts);
    return { n, step, isReached, isNow, isNext, isTooSmall, isAtRest: isReached && isTooSmall };
  });
}

function levelRow(deal, amounts, { n, step, isReached, isNow, isNext, isTooSmall, isAtRest }) {
  const evening = eveningOnLevel(deal, n, amounts);
  const goods = dealGoods(evening);
  const square = document.createElement('i');
  const name = dealText('span', 'only-for-readers', PAPER_WORDS.level(n));
  const brings = dealPart('span', 'deal-goods', ...goods);
  const people = isTooSmall ? [dealGood('people', shortAmount(step.people))] : [];
  const row = dealPart('li', 'deal-level', square, name, brings, ...people);
  const states = { 'is-reached': isReached, 'is-now': isNow, 'is-next': isNext, 'is-far': isTooSmall || isDealAtRest(deal), 'is-at-rest': isAtRest };
  Object.entries(states).forEach(([state, isOn]) => row.classList.toggle(state, isOn));
  if (isNow) row.setAttribute('aria-current', 'true');
  return row;
}

// ---- the button of the next level
// What is still missing says how much there is; what is already there steps back.
function neededGood(key, step, amounts) {
  const has = amounts[key];
  const needs = step[key];
  if (has >= needs) return dealGood(key, shortAmount(needs), 'is-there');
  const have = shortAmount(has);
  return dealGood(key, `${have} / ${shortAmount(needs)}`, 'is-missing');
}

function growButton(deal, amounts, canBuy, grow) {
  const next = nextLevelOf(deal);
  if (!next) {
    const largest = translated(PAPER_WORDS.largest);
    return dealButton('deal-grow', null, largest);
  }
  if (amounts.people < next.people) {
    const people = neededGood('people', next, amounts);
    return dealButton('deal-grow is-short', null, people);
  }
  if (!canPayFor(next, amounts)) {
    const goods = ['gold', 'wood'].map((key) => neededGood(key, next, amounts));
    return dealButton('deal-grow is-short', null, ...goods);
  }
  const verb = translated(PAPER_WORDS.grow);
  const price = ['gold', 'wood'].map((key) => dealGood(key, shortAmount(next[key])));
  return dealButton('deal-grow is-ready', canBuy ? grow : null, upArrow(), verb, ...price);
}

// The line above the button, and the button.
function nextLevelParts(deal, amounts, canBuy, grow) {
  const level = levelOfDeal(deal);
  const works = workingLevel(deal, amounts);
  const rest = restOfDeal(deal);
  if (isDealAtRest(deal)) {
    const { sign, button = sign } = RESTING_WORDS[rest];
    const words = translated(button);
    return [dealText('p', 'deal-next', ''), dealButton('deal-grow', null, words)];
  }
  if (works < level) {
    const missing = neededGood('people', DEAL_LEVELS[level - 2], amounts);
    return [dealText('p', 'deal-next', PAPER_WORDS.atRest(level)), dealButton('deal-grow is-short', null, missing)];
  }
  const button = growButton(deal, amounts, canBuy, grow);
  if (level === MOST_DEAL_LEVEL) return [dealText('p', 'deal-next', PAPER_WORDS.level(level)), button];
  const isReady = canGrowDeal(deal, amounts);
  const words = isReady ? PAPER_WORDS.level(level + 1) : PAPER_WORDS.needs(level + 1);
  return [dealText('p', 'deal-next', words), button];
}

// ---- the line below the title
function hintOfRest(deal) {
  const { isCutOff, isStopping, isAsking, isBuried, isCollapsed, strike = 0 } = deal;
  if (isCutOff) return PAPER_WORDS.ownerComesTomorrow;
  if (isStopping) return PAPER_WORDS.ownerComes;
  if (isBuried) return PAPER_WORDS.peopleInside;
  if (isCollapsed && isAsking) return PAPER_WORDS.minerComes;
  if (isCollapsed) return PAPER_WORDS.untilRepair;
  if (strike > 0) return strike === 1 ? '1 more evening' : `${strike} more evenings`;
  return undefined;
}

function dealHint(deal, amounts) {
  const { change } = eveningNow(deal, amounts);
  const { gold: usualGold = 0 } = MISSIONS[deal.id].everyEvening ?? {};
  const share = shareOfSadTown(amounts);
  const hint = hintOfRest(deal);
  if (hint) return dealText('p', 'deal-hint is-strong', hint);
  if (usualGold > 0 && share < 1) {
    const heart = heartFor(amounts.happiness);
    const words = share === 0 ? PAPER_WORDS.noGold : PAPER_WORDS.halfGold;
    const line = dealText('p', 'deal-hint is-sad', words);
    line.insertAdjacentHTML('afterbegin', dealIcon(heart));
    return line;
  }
  const isGain = Object.values(change).some((amount) => amount > 0);
  return dealText('p', 'deal-hint', isGain ? PAPER_WORDS.brings : PAPER_WORDS.costs);
}

// ---- the whole paper. "acts": { grow, end }, "end" is null when nobody can end it now.
function levelPaper(deal, { amounts, canBuy, acts }) {
  const levels = levelsOf(deal, amounts, canBuy);
  const rows = levels.map((level) => levelRow(deal, amounts, level));
  const list = dealPart('ol', 'deal-levels', ...rows);
  list.classList.toggle('has-range', MISSIONS[deal.id].mostGold !== undefined); // longer numbers
  const next = nextLevelParts(deal, amounts, canBuy, acts.grow);
  const hint = dealHint(deal, amounts);
  return [hint, list, ...next];
}

// The mine that has fallen in brings nothing, and the deals without levels are told in one line.
function plainPaper(deal, { amounts }) {
  const { isBuried, isCollapsed, isSecret, isOpen, evenings } = deal;
  const space = dealPart('span', 'deal-space');
  const hint = dealHint(deal, amounts);
  const rest = restOfDeal(deal);
  if (isBuried) return [hint, dealText('p', 'deal-tale', RESCUE_WORDS.inside), space];
  if (isCollapsed) return [hint, space];
  if (rest) return [hint, space];
  if (isSecret) return [dealText('p', 'deal-tale', PAPER_WORDS.secret), space];
  if (isFriendDeal(deal)) return [dealText('p', 'deal-tale', PAPER_WORDS.friends), space];
  const evening = eveningNow(deal, amounts);
  const line = eveningLine(evening);
  if (isOpen) return [hint, line, space];
  const left = dealText('p', 'deal-next', evenings === 1 ? '1 more evening' : `${evenings} more evenings`);
  return [hint, line, left, space];
}

function eveningLine(evening) {
  const goods = dealGoods(evening);
  const square = document.createElement('i');
  const brings = dealPart('span', 'deal-goods', ...goods);
  const row = dealPart('li', 'deal-level is-now is-reached', square, brings);
  return dealPart('ul', 'deal-levels', row);
}

function endOfPaper(deal, acts) {
  if (acts.end === null) return dealPart('span', 'deal-leave is-gone');
  const words = translated(deal.isBuried ? PAPER_WORDS.closeMine : PAPER_WORDS.end);
  const title = titleOfDeal(deal);
  const button = dealButton('deal-leave', acts.end, words);
  if (!deal.isBuried) button.setAttribute('aria-label', translated(`End the deal: ${title}`));
  return button;
}

function paperOfDeal(deal, tools) {
  const title = titleOfDeal(deal);
  const heading = dealText('h3', 'deal-heading', title);
  const isPlain = !hasLevels(deal) || deal.isCollapsed;
  const parts = isPlain ? plainPaper(deal, tools) : levelPaper(deal, tools);
  const end = endOfPaper(deal, tools.acts);
  const paper = dealPart('section', isPlain ? 'deal-sheet is-plain' : 'deal-sheet', heading, ...parts, end);
  paper.setAttribute('aria-label', translated(title));
  return paper;
}
