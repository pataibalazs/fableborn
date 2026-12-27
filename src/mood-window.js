// The small window behind the happiness counter: how content the people are, and how many come or leave because of it.
// "to" is the greatest happiness that still has the word.
const MOOD_WORDS = [
  { to: HAPPINESS_RULES.unrestBelow - 1, word: 'Angry', about: 'They stand outside with signs and shout.' },
  { to: HAPPINESS_RULES.calmFrom - 1, word: 'Grumpy', about: 'They sigh when somebody mentions the king.' },
  { to: 59, word: 'Content', about: 'Nobody cheers, and nobody shouts.' },
  { to: 79, word: 'Happy', about: 'They hum when they walk past the castle.' },
  { to: HAPPINESS_RULES.most, word: 'Delighted', about: 'They wave at the castle, even when nobody looks out.' },
];

const moodWordFor = (happiness) => MOOD_WORDS.find(({ to }) => happiness <= to);

// What the end of the day brings when nothing changes any more before it.
function moodNewsFor(amounts) {
  const arriving = newcomersFor(amounts);
  const leaving = countOfLeaving(amounts);
  if (leaving === 1) return 'If it stays like this, 1 person leaves in the evening.';
  if (leaving > 0) return `If it stays like this, ${shortAmount(leaving)} people leave in the evening.`;
  if (arriving === 0) return 'If it stays like this, nobody new comes in the evening.';
  if (arriving === 1) return 'If it stays like this, 1 new person comes in the evening.';
  return `If it stays like this, ${shortAmount(arriving)} new people come in the evening.`;
}

// How much of the joy is gone in the morning, or '' when nothing is.
function meltNewsFor(amounts) {
  const melting = happinessThatMelts(amounts);
  return melting === 0 ? '' : `People get used to good things: ${melting} of it will be gone by morning.`;
}

class MoodWindow {
  constructor(dialog, stockBar) {
    this.dialog = dialog;
    this.stockBar = stockBar;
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
    const { word, about } = moodWordFor(happiness);
    const icon = heartFor(happiness);
    const share = (happiness / HAPPINESS_RULES.most) * 100;
    const meltNews = meltNewsFor(amounts);
    const meltElement = dialog.querySelector('.mood-melt');
    dialog.querySelector('.mood-heart').innerHTML = iconPicture(icon);
    dialog.querySelector('.mood-word').textContent = translated(word);
    dialog.querySelector('.mood-amount').textContent = translated(`${happiness} of ${HAPPINESS_RULES.most}`);
    dialog.querySelector('.mood-about').textContent = translated(about);
    dialog.querySelector('.mood-mark').style.left = `${share}%`;
    dialog.querySelector('.mood-news').textContent = translated(moodNewsFor(amounts));
    meltElement.textContent = meltNews && translated(meltNews);
    meltElement.hidden = meltNews === '';
    dialog.querySelector('.mood-help').hidden = happiness >= HAPPINESS_RULES.calmFrom; // a tip for those who need it
  }
}
