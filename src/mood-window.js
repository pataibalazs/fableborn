// The small window behind the happiness counter: how content the people are, and how many come or leave because of it.
// "to" is the greatest happiness that still has the word.
const MOOD_WORDS = [
  { to: HAPPINESS_RULES.unrestBelow - 1, word: 'Angry' },
  { to: HAPPINESS_RULES.calmFrom - 1, word: 'Grumpy' },
  { to: 59, word: 'Content' },
  { to: 79, word: 'Happy' },
  { to: HAPPINESS_RULES.most, word: 'Delighted' },
];

const moodWordFor = (happiness) => MOOD_WORDS.find(({ to }) => happiness <= to);

// What the end of the day brings when nothing changes any more before it.
function moodNewsFor(amounts, audience) {
  const { arriving, wanting, isFed } = audience.planOfEvening(amounts);
  const leaving = countOfLeaving(amounts);
  if (leaving === 1) return 'If it stays like this, 1 person leaves in the evening.';
  if (leaving > 0) return `If it stays like this, ${shortAmount(leaving)} people leave in the evening.`;
  const wouldCome = arriving === 0 && wanting > 0;
  if (wouldCome && !isFed) return 'This evening nobody new comes: there is too little bread.';
  if (wouldCome && audience.bakery.isOpen) return 'This evening nobody new comes: the bakery is full.';
  if (arriving === 0) return 'If it stays like this, nobody new comes in the evening.';
  if (arriving === 1) return 'If it stays like this, 1 new person comes in the evening.';
  return `If it stays like this, ${shortAmount(arriving)} new people come in the evening.`;
}

class MoodWindow {
  constructor(dialog, stockBar, audience) {
    this.dialog = dialog;
    this.audience = audience;
    this.stockBar = stockBar;
    this.isEveningTold = () => false; // whether the evening has brought everything already, so there is nothing to announce
    this.button = stockBar.labelOf('happiness');
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.button.addEventListener('click', () => this.open());
    const closeButton = dialog.querySelector('#mood-close');
    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => sound.play('button'));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close(); // a tap on the dark area around the window
    });
  }

  open() {
    this.write();
    this.dialog.showModal();
    sound.play('panel');
  }

  write() {
    const { dialog } = this;
    const amounts = this.stockBar.amounts();
    const { happiness } = amounts;
    const { word } = moodWordFor(happiness);
    const icon = heartFor(happiness);
    const share = (happiness / HAPPINESS_RULES.most) * 100;
    dialog.querySelector('.mood-heart').innerHTML = iconPicture(icon);
    dialog.querySelector('.mood-word').textContent = translated(word);
    dialog.querySelector('.mood-amount').textContent = translated(`${happiness} of ${HAPPINESS_RULES.most}`);
    dialog.querySelector('.mood-mark').style.left = `${share}%`;
    const news = dialog.querySelector('.mood-news');
    news.hidden = this.isEveningTold();
    if (!news.hidden) news.textContent = translated(moodNewsFor(amounts, this.audience));
    dialog.querySelector('.mood-help').hidden = happiness >= HAPPINESS_RULES.calmFrom; // a tip for those who need it
  }
}
