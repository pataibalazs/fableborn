// The pictures that a guest leaves for the evening, on his card on the page of the characters: one for each way in which it can
// end. They are those of the game, see deals/pictures.js and deals/outcome-pictures.js.
const ONLY_EVENING_TITLE = 'In the evening';

// When luck was good and when it was bad: { good, bad }
function titlesOfLuck({ share, onDays, isAtOnce }) {
  if (onDays) {
    const otherDays = onDays === 'even' ? 'odd' : 'even';
    return { good: `In the evening of ${onDays} days`, bad: `In the evening of ${otherDays} days` };
  }
  const percent = Math.round(share * 100);
  if (isAtOnce) return { good: `At once, with luck (${percent}%)`, bad: `At once, without luck (${100 - percent}%)` };
  return { good: `In the evening, with luck (${percent}%)`, bad: `In the evening, without luck (${100 - percent}%)` };
}

// What stands below the picture of an outcome.
function titleOfOutcome(id, outcome) {
  if (id === DIPLOMAT) return ENVOYS.find(({ look }) => look === outcome).announced;
  const isLuck = outcome === 'good' || outcome === 'bad';
  if (!isLuck) return ONLY_EVENING_TITLE;
  const titles = titlesOfLuck(LUCK[id]);
  return titles[outcome];
}

// [{ outcome, title }], empty for most guests. Only what can end in several ways has an outcome.
function eveningCardsOf(id) {
  const outcomes = Object.keys(OUTCOME_PICTURES[id] ?? {});
  if (outcomes.length > 0) return outcomes.map((outcome) => ({ outcome, title: titleOfOutcome(id, outcome) }));
  const hasPicture = pictureOfDeal(id) !== undefined;
  return hasPicture ? [{ title: ONLY_EVENING_TITLE }] : [];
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
