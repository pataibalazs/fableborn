// Stands right behind the texts of a page: translates what is written there, and fills the places where the language can be chosen.
const TEXT_ATTRIBUTES = ['alt', 'aria-label', 'placeholder', 'title'];
const tidyText = (text) => text.trim().replace(/\s+/g, ' ');

function translateTexts(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { currentNode: node } = walker;
    const text = tidyText(node.data);
    const translation = translated(text);
    if (translation === text) continue;
    const [before] = node.data.match(/^\s*/);
    const [after] = node.data.match(/\s*$/);
    node.data = `${before}${translation}${after}`;
  }
}

function translateAttributes(root) {
  TEXT_ATTRIBUTES.forEach((attribute) => {
    root.querySelectorAll(`[${attribute}]`).forEach((element) => {
      const text = element.getAttribute(attribute);
      const translation = translated(text);
      if (translation !== text) element.setAttribute(attribute, translation);
    });
  });
}

// A picture of the game has the same name in every language, with the language behind it: hall.webp, hall-de.webp.
function showPicturesOfTheLanguage() {
  document.querySelectorAll('img[data-in-every-language]').forEach((picture) => {
    const english = picture.getAttribute('src');
    const own = english.replace('.webp', `-${language.id}.webp`);
    picture.setAttribute('src', own);
  });
}

// Every language has its own name, so everybody finds the way back.
function languageButton({ id, name }) {
  const button = document.createElement('button');
  const isChosen = id === language.id;
  button.type = 'button';
  button.lang = id;
  button.textContent = name;
  button.setAttribute('aria-pressed', String(isChosen));
  button.addEventListener('click', () => chooseLanguage(id));
  return button;
}

function showLanguages(place) {
  const buttons = LANGUAGES.map(languageButton);
  place.replaceChildren(...buttons);
}

document.documentElement.lang = language.id;
if (language.id !== 'en') {
  translateTexts(document.documentElement);
  translateAttributes(document);
  showPicturesOfTheLanguage();
}
document.querySelectorAll('.languages').forEach(showLanguages);
document.documentElement.style.visibility = '';
