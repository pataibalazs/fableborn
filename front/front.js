// Every guest gets two answers. What the guest says then, and what comes of it, stands in the bubble in place of the question.
{
  const ANSWERS = ['yes', 'no'];
  const BUTTON_WORDS = { yes: 'Accept', no: 'Refuse' }; // the same as in the game

  function show(entry, answered) {
    ANSWERS.forEach((answer) => {
      const isAnswered = answer === answered;
      const button = entry.querySelector(`[data-answer="${answer}"]`);
      entry.classList.toggle(`has-${answer}`, isAnswered);
      button.setAttribute('aria-pressed', String(isAnswered));
    });
  }

  // The same button again brings the question back.
  function choose(entry, answer) {
    const isTakenBack = entry.classList.contains(`has-${answer}`);
    const answered = isTakenBack ? null : answer;
    show(entry, answered);
  }

  function addAnswers(entry) {
    const place = entry.querySelector('.pick');
    const name = entry.querySelector('h3').textContent;
    place.setAttribute('role', 'group'); // three times the same two buttons: a reader hears who gets the answer
    place.setAttribute('aria-label', name);
    ANSWERS.forEach((answer) => {
      const button = document.createElement('button');
      const words = BUTTON_WORDS[answer];
      button.type = 'button';
      button.dataset.answer = answer;
      button.textContent = translated(words);
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => choose(entry, answer));
      place.append(button);
    });
  }

  const entries = document.querySelectorAll('#cases > li');
  entries.forEach(addAnswers);
}

// Whoever has played in this browser reads on the buttons where the kingdom goes on.
{
  const KINGDOM_KEY = 'king-game-kingdom'; // both the same as in src/save.js
  const KINGDOM_VERSION = 2;

  function savedDay() {
    try {
      const text = localStorage.getItem(KINGDOM_KEY);
      const kingdom = JSON.parse(text);
      const isReadable = kingdom?.version === KINGDOM_VERSION && Number.isInteger(kingdom.day);
      const isPlayed = isReadable && (kingdom.day > 1 || kingdom.decisions > 0); // the window before the game leaves an empty one
      return isPlayed ? kingdom.day : null;
    } catch {
      return null; // no storage, or something in it that nobody can read
    }
  }

  const day = savedDay();
  const hasKingdom = day !== null;
  if (hasKingdom) {
    const buttons = document.querySelectorAll('.answer > .face');
    buttons.forEach((button) => { button.textContent = translated(`Back to day ${day}`); });
  }
}

// Some links lead to the other address of the game. The language that somebody has chosen here goes along, see languageOfAddress().
{
  const chosen = savedLanguage();
  const links = chosen ? document.querySelectorAll('a[href^="/"]') : [];
  links.forEach((link) => {
    const page = link.getAttribute('href');
    if (page !== '/') link.setAttribute('href', `${page}?language=${chosen}`);
  });
}
