// The page with the rules of the game. Every number on it is read from the files with which the game itself counts, so the page can
// never say anything else than the game does.
const PART_NAMES_SHOWN = { oven: 'Oven', worker: 'Worker', shelf: 'Shelf' };
const GROWTH_SHOWN = { people: [100, 1000, 3000], happiness: [30, 50, 75, 100] };

const numberText = (value) => value.toLocaleString(language.numbers);
const peopleText = (from, to) => (to === Infinity ? `${numberText(from)}+` : `${numberText(from)}\u2013${numberText(to)}`);

function writeRules(id, sentences) {
  const list = document.getElementById(id);
  const items = sentences.map((sentence) => {
    const item = document.createElement('li');
    item.textContent = translated(sentence);
    return item;
  });
  list.replaceChildren(...items);
}

function tableRow(tag, texts) {
  const row = document.createElement('tr');
  const cells = texts.map((text) => {
    const cell = document.createElement(tag);
    cell.textContent = text;
    return cell;
  });
  row.append(...cells);
  return row;
}

function writeTable(id, heads, rows) {
  const table = document.getElementById(id);
  const head = document.createElement('thead');
  const body = document.createElement('tbody');
  const headTexts = heads.map((text) => translated(text));
  const headRow = tableRow('th', headTexts);
  const bodyRows = rows.map((texts) => tableRow('td', texts));
  head.append(headRow);
  body.append(...bodyRows);
  table.replaceChildren(head, body);
}

// ---- bread
function rowsOfPart(part) {
  const name = translated(PART_NAMES_SHOWN[part]);
  return BAKERY_PARTS[part].map(({ loaves, gold, wood }, index) => [name, numberText(index + 2), `+${numberText(loaves)}`, numberText(gold), numberText(wood)]);
}

function writeBread() {
  const { loafPrice, firstLoaves, hunger } = BAKERY_RULES;
  const [first, second, third] = hunger;
  const rows = Object.keys(BAKERY_PARTS).flatMap(rowsOfPart);
  writeRules('bread-rules', [
    `${PEOPLE_PER_LOAF} people eat 1 loaf every evening.`,
    `1 loaf costs ${loafPrice} gold and is ready at once.`,
    'In the evening the baker makes what is missing.',
    'New people only come when there is bread for them.',
    `Without enough bread the people lose ${first} happiness, on the next evening ${second}, then ${third}.`,
  ]);
  writeRules('capacity-rules', [
    `In the beginning the bakery can bake at most ${firstLoaves} loaves a day.`,
    'Every new level raises this capacity.',
  ]);
  writeTable('bakery-table', ['What you buy', 'Level', 'Loaves a day', 'Price in gold', 'Price in wood'], rows);
}

// ---- taxes
function writeTaxes() {
  const rows = TAX_STEPS.map(({ to, gold }, index) => {
    const from = index === 0 ? 1 : TAX_STEPS[index - 1].to + 1;
    return [peopleText(from, to), numberText(gold)];
  });
  writeRules('tax-rules', [
    'The more people you have, the more gold they pay every evening.',
    `Nobody pays more than ${TAX_PER_PERSON} gold.`,
    `Below ${HAPPINESS_RULES.average} happiness they pay less, and at 0 nothing.`,
  ]);
  writeTable('tax-table', ['People', 'Gold every evening'], rows);
}

// ---- new people
function growthShare(people, happiness) {
  const share = valueBetween(GROWTH.shares, { place: 'people', value: 'share', at: people });
  const factor = valueBetween(GROWTH.factors, { place: 'happiness', value: 'factor', at: happiness });
  const percent = share * factor * 100;
  return `${percent.toLocaleString(language.numbers, { maximumFractionDigits: 1 })}%`;
}

function writeGrowth() {
  const { people: sizes, happiness: moods } = GROWTH_SHOWN;
  const heads = ['Happiness', ...sizes.map((size) => `${numberText(size)} people`)];
  const rows = moods.map((happiness) => {
    const shares = sizes.map((size) => growthShare(size, happiness));
    return [numberText(happiness), ...shares];
  });
  writeRules('growth-rules', [
    'Happy people bring new people every evening.',
    `Below ${HAPPINESS_RULES.unrestBelow} happiness people leave.`,
  ]);
  writeTable('growth-table', heads, rows);
}

// ---- happiness
function writeHappiness() {
  const { average, everyEvening } = HAPPINESS_RULES;
  const [firstHunger] = BAKERY_RULES.hunger;
  writeRules('happiness-rules', [
    `It goes from 0 to ${HAPPINESS_RULES.most}.`,
    'Many answers and some deals change it.',
    `An evening with enough bread brings ${everyEvening}, up to ${average}.`,
    `An evening with too little bread costs ${firstHunger} or more.`,
    `Above ${average} the people get used to the joy: ${everyEvening} to ${MOST_USED_TO} less every evening.`,
  ]);
}

writeBread();
writeTaxes();
writeGrowth();
writeHappiness();
