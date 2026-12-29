// The first script of the page. It notes every other one that does not arrive: a game without a part of its rules would still
// begin, and it would save a kingdom in which this part is missing. This file needs none of the others.
const LOST_WORDS = {
  title: 'Something is missing',
  words: 'A part of the game did not arrive. Please load the page again. Nothing is lost.',
  button: 'Load again',
};
const lostParts = []; // their addresses
let isLossShown = false;

document.addEventListener('error', ({ target }) => {
  if (target instanceof HTMLScriptElement) lostParts.push(target.src);
}, { capture: true });

const inLanguageIfKnown = (text) => (typeof translated === 'function' ? translated(text) : text);

function makeLostWindow() {
  const dialog = document.createElement('dialog');
  const top = document.createElement('header');
  const title = document.createElement('h2');
  const words = document.createElement('p');
  const row = document.createElement('div');
  const button = document.createElement('button');
  const face = document.createElement('span');
  dialog.className = 'wardrobe gate-window lost-window';
  title.id = 'lost-title';
  dialog.setAttribute('aria-labelledby', title.id);
  top.className = 'wardrobe-top';
  words.className = 'account-words';
  row.className = 'account-answers';
  button.className = 'answer accept';
  button.type = 'button';
  face.className = 'face';
  title.textContent = inLanguageIfKnown(LOST_WORDS.title);
  words.textContent = inLanguageIfKnown(LOST_WORDS.words);
  face.textContent = inLanguageIfKnown(LOST_WORDS.button);
  button.append(face);
  row.append(button);
  top.append(title);
  dialog.append(top, words, row);
  button.addEventListener('click', () => location.reload());
  return dialog;
}

// Nothing else can be pressed any more, and the window cannot be closed.
function askToLoadAgain() {
  if (isLossShown) return;
  isLossShown = true;
  const dialog = makeLostWindow();
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  dialog.addEventListener('close', () => dialog.showModal()); // browsers let the second Escape through
  document.querySelector('.stage').append(dialog);
  dialog.showModal();
}

// All scripts that stand in the page have been here by now, or are lost. The last one is start.js.
document.addEventListener('DOMContentLoaded', () => {
  const isComplete = lostParts.length === 0 && typeof beginGame === 'function';
  if (!isComplete) askToLoadAgain();
});
