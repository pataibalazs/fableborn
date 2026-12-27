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

// ---- choosing the language: one flag, and the others come out when it is pressed
function flagPicture(id) {
  const flag = document.createElement('img');
  flag.src = `icons/flags/${id}.svg`;
  flag.width = 40;
  flag.height = 28;
  flag.alt = '';
  return flag;
}

// The name is for readers and for the mouse that waits on it. Every language has its own, so everybody finds the way back.
function flagButton({ id, name }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.lang = id;
  button.title = name;
  button.setAttribute('aria-label', name);
  button.append(flagPicture(id));
  return button;
}

function showLanguages(place) {
  const own = LANGUAGES.find(({ id }) => id === language.id);
  const others = LANGUAGES.filter(({ id }) => id !== language.id);
  const opener = flagButton(own);
  const menu = document.createElement('div');
  const isOpen = () => !menu.hidden;
  const setOpen = (willOpen) => {
    menu.hidden = !willOpen;
    opener.setAttribute('aria-expanded', String(willOpen));
  };
  others.forEach((other) => {
    const button = flagButton(other);
    button.addEventListener('click', () => chooseLanguage(other.id));
    menu.append(button);
  });
  menu.className = 'other-languages';
  opener.addEventListener('click', () => {
    if (isOpen()) chooseLanguage(own.id); // the flag that is shown already is a choice, too
    setOpen(!isOpen());
  });
  place.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    event.preventDefault(); // the window around it stays open
    event.stopPropagation();
    setOpen(false);
    opener.focus();
  });
  // Whoever goes on with the keyboard does not leave the flags open behind. Safari names nobody when a button is pressed.
  place.addEventListener('focusout', ({ relatedTarget }) => {
    const isGone = relatedTarget !== null && !place.contains(relatedTarget);
    if (isGone) setOpen(false);
  });
  document.addEventListener('pointerdown', ({ target }) => { if (!place.contains(target)) setOpen(false); });
  setOpen(false);
  place.replaceChildren(opener, menu);
}

document.documentElement.lang = language.id;
if (language.id !== 'en') {
  translateTexts(document.documentElement);
  translateAttributes(document);
  showPicturesOfTheLanguage();
}
document.querySelectorAll('.languages').forEach(showLanguages);
document.documentElement.style.visibility = '';
