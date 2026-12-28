// The room of the quests, behind its button beside that of the deals. A quest is something that goes on for some days and that the
// king cannot end: its paper shows how it stands now, see quest() in the stories of this folder.
Object.assign(BACKGROUND, { quests: { ...BACKGROUND.deals } });

const NO_QUESTS = 'No quest is going on now. When one begins, a paper here shows every day how it stands.';
const QUESTS_LABEL = 'The board with the quests';
const QUEST_GREETINGS = {
  none: 'No quest today, Your Majesty.',
  some: 'This is how it stands today, Your Majesty.',
};

const QUESTS_ICON = [
  '..q.........', '..qRRRRRRR..', '..qRRRRRRRR.', '..qRRccRRRRR', '..qRccccRRR.', '..qRRccRRR..', '..qRRRRRRRR.', '..qrrrrrrrrr',
  '..q.........', '..q.........', '..q.........', '.UUU........',
];
ICONS.quests = {
  size: [15, 14],
  draw(layer) {
    layer.outlined((part) => part.map(QUESTS_ICON, TROPHY_INKS, 1, 1));
  },
};

// One line of the paper that is as full as the number says: { label, value, of, isRival }. Without a label the line is wider.
function questBar({ label, value, of, isRival = false }) {
  const row = document.createElement('div');
  const track = document.createElement('i');
  const fill = document.createElement('b');
  const share = clamp(value / of, 0, 1);
  row.className = isRival ? 'quest-bar is-rival' : 'quest-bar';
  row.setAttribute('aria-hidden', 'true'); // the numbers stand in the lines, too
  fill.style.width = `${share * 100}%`;
  track.append(fill);
  if (label) {
    const name = document.createElement('span');
    name.textContent = translated(label);
    row.append(name);
  }
  row.append(track);
  return row;
}

// "rival" is the number of somebody who wants to be better.
function questBars({ value, of, rival, label, rivalLabel }) {
  const own = questBar({ label, value, of });
  if (rival === undefined) return [own];
  const other = questBar({ label: rivalLabel, value: rival, of, isRival: true });
  return [own, other];
}

class QuestsPlace extends BoardPlace {
  constructor(tools) {
    super('quests', tools, { label: QUESTS_LABEL, nothing: NO_QUESTS });
  }

  get quests() {
    const { audience, day, stock } = this.game;
    const amounts = stock.amounts();
    return audience.late.papers(day, amounts);
  }

  papers() {
    return this.quests.map((quest) => this.paperOf(quest));
  }

  greeting() {
    return this.quests.length > 0 ? QUEST_GREETINGS.some : QUEST_GREETINGS.none;
  }

  // "bar" is one number, also beside that of a rival, and "bars" are several.
  paperOf({ id, look, title, goal, rows, bar, bars = [] }) {
    const { look: drawnLook } = this.game.audience.personOfGift({ isLate: true, look });
    const paper = document.createElement('li');
    const numbers = document.createElement('div');
    const lines = rows.map(([label, value]) => [label, [String(value)]]);
    const allBars = bar ? questBars(bar) : bars.map(questBar);
    paper.className = 'deal-paper quest-paper';
    paper.dataset.quest = id;
    numbers.className = 'quest-numbers';
    numbers.append(paperTable(lines), ...allBars);
    paper.append(paperHead({ id, look: drawnLook }, title, goal), numbers);
    return paper;
  }
}

const createQuestsButton = (button, places) => new BoardButton(button, places, {
  place: 'quests',
  label: 'Quests',
  countNow() {
    const { audience, day, stock } = places.game;
    const amounts = stock.amounts();
    return audience.late.papers(day, amounts).length;
  },
  labelFor: (count) => `Quests, ${count} running`,
});
