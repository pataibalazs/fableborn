// The pictures that a guest leaves for the evening, on his card on the page of the characters: one for each way in which it can
// end. They are those of the game, see deals/pictures.js and deals/outcome-pictures.js.
const ONLY_EVENING_TITLE = 'In the evening';

// What stands below the picture of an outcome.
function titleOfOutcome(id, outcome) {
  const luck = LUCK[id];
  const isGood = outcome === 'good';
  if (!isGood && outcome !== 'bad') return ONLY_EVENING_TITLE;
  if (luck.onDays) {
    const otherDays = luck.onDays === 'even' ? 'odd' : 'even';
    return `In the evening of ${isGood ? luck.onDays : otherDays} days`;
  }
  const percent = Math.round(luck.share * 100);
  return isGood ? `In the evening, with luck (${percent}%)` : `In the evening, without luck (${100 - percent}%)`;
}

// [{ outcome, title }], empty for most guests. Only what can end in several ways has an outcome.
function eveningsOf(id) {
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
  const evenings = eveningsOf(id);
  if (evenings.length === 0) return [];
  const [{ look }] = looks;
  const pictures = document.createElement('div');
  const figures = evenings.map((evening) => eveningPictureItem({ id, look }, evening));
  pictures.className = 'evening-pictures';
  pictures.append(...figures);
  return [pictures];
}
