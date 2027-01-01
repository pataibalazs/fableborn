// The pictures that a guest leaves for the evening, on his card on the page of the characters: one for each way in which it can
// end. They are those of the game, see deals/pictures.js and deals/outcome-pictures.js.
const ONLY_EVENING_TITLE = 'In the evening';
const MINE_TITLES = { bad: 'When the mine falls in', good: 'After the repair', lost: 'When nobody helps' };

// When luck was good and when it was bad: { good, bad }
function titlesOfLuck({ share, onDays }) {
  if (onDays) {
    const otherDays = onDays === 'even' ? 'odd' : 'even';
    return { good: `On ${onDays} days`, bad: `On ${otherDays} days` };
  }
  const percent = Math.round(share * 100);
  return { good: `With luck (${percent}%)`, bad: `Without luck (${100 - percent}%)` };
}

// What stands below the picture of an outcome.
function titleOfOutcome(id, outcome) {
  if (id === DIPLOMAT) return ENVOYS.find(({ look }) => look === outcome).announced;
  if (id === MINE.guest) return MINE_TITLES[outcome];
  const isLuck = outcome === 'good' || outcome === 'bad';
  if (!isLuck) return ONLY_EVENING_TITLE;
  const [luck] = allLuckOf(id);
  const titles = titlesOfLuck(luck);
  return titles[outcome];
}

// [{ outcome, title }], empty for most guests. Only what can end in several ways has an outcome.
function eveningCardsOf(id) {
  const usual = { title: ONLY_EVENING_TITLE };
  const outcomes = Object.keys(OUTCOME_PICTURES[id] ?? {});
  const cards = outcomes.map((outcome) => ({ outcome, title: titleOfOutcome(id, outcome) }));
  if (id === MINE.guest) return [usual, ...cards]; // most of its evenings are quiet
  if (cards.length > 0) return cards;
  const hasPicture = pictureOfDeal(id) !== undefined;
  return hasPicture ? [usual] : [];
}

function eveningPictureItem({ id, look }, { outcome, title }) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = translated(title);
  figure.append(dealPicture({ id, look, outcome }), caption);
  return figure;
}

// A list of elements, because most guests have none.
function eveningPicturesOnCard({ id, looks }) {
  const evenings = eveningCardsOf(id);
  if (evenings.length === 0) return [];
  const [{ look }] = looks;
  const pictures = document.createElement('div');
  const figures = evenings.map((evening) => eveningPictureItem({ id, look }, evening));
  pictures.className = 'evening-pictures';
  pictures.append(...figures);
  return [pictures];
}
