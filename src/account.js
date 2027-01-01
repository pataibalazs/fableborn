// The account of whoever plays: the button for it, its window, and the button of the ranking. gate.js has let the player in before, and the
// kingdom itself is on the server, see distant-court.js.
const START_CHECK_EVERY = 100; // milliseconds
const READING_TIME = 1000; // milliseconds; the second half of a double click must not delete an account
const PANEL_COPY = 'king-game-before-panel'; // see src/panel/kingdom.js

// ---- the button and its windows
const PLAYER_ROWS = [
  '....oooo....', '...ollllo...', '..ollllmmo..', '..olllmmmo..', '..ollmmmmo..', '...ommmmo...', '....oooo....',
  '..oolllloo..', '.ollllllmmo.', 'ollllllmmmmo', 'olllllmmmmmo', 'oooooooooooo',
];

function playerPicture(isSignedIn) {
  const { gold, stone } = PALETTE;
  const tones = isSignedIn ? gold : stone;
  const colors = { l: tones[4], m: tones[3], o: OUTLINE };
  const box = new PixelLayer(16, 16);
  box.map(PLAYER_ROWS, colors, 2, 2);
  return pictureOf(box);
}

// Only admins load it, see src/panel. It changes nothing but the kingdom of this browser.
const PANEL_SCRIPTS = ['src/panel/things.js', 'src/panel/kingdom.js', 'src/panel/distant-kingdom.js', 'src/panel/parts.js', 'src/panel/guests.js', 'src/panel/window.js'];
async function openAdminPanel() {
  try {
    if (typeof AdminPanel === 'undefined') {
      for (const path of PANEL_SCRIPTS) await loadScript(path);
    }
    await AdminPanel.open();
  } catch {
    places.announce('The admin panel did not load');
  }
}

// It belongs to the kingdom that is left.
function forgetPanelCopy() {
  try {
    sessionStorage.removeItem(PANEL_COPY);
  } catch {
    // nothing can be kept in this browser, so there is no copy
  }
}

class AccountWindow {
  constructor(stage) {
    this.dialog = makeElement('dialog', 'wardrobe account-window');
    this.dialog.setAttribute('aria-labelledby', 'account-title');
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close(); // a tap on the dark area around the window
    });
    stage.append(this.dialog);
  }

  // Every button closes the window, also the small ones at the bottom. Returns the value of the chosen one, or null when it was only closed.
  open({ title, words, cards = [], buttons, smallButtons = [], withPrivacy = false }) {
    const top = makeElement('header', 'wardrobe-top');
    const heading = makeElement('h2', '', translated(title));
    const text = makeElement('p', 'account-words', translated(words));
    const list = makeElement('div', 'account-answers');
    heading.id = 'account-title';
    top.append(heading);
    const cardRow = makeElement('div', 'account-cards');
    cardRow.append(...cards);
    const foot = makeElement('footer', 'account-foot');
    if (withPrivacy) foot.append(makePrivacyLink());
    this.dialog.replaceChildren(top, text, cardRow, list, foot);
    return new Promise((resolve) => {
      let chosen = null;
      buttons.forEach(({ button }) => list.append(button));
      smallButtons.forEach(({ button }) => foot.append(button));
      [...buttons, ...smallButtons].forEach(({ value, button }) => {
        button.addEventListener('click', () => {
          chosen = value;
          this.dialog.close();
        });
      });
      this.dialog.addEventListener('close', () => resolve(chosen), { once: true });
      this.dialog.showModal();
      sound.play('panel');
    });
  }
}

// main.js can start later than this script, because it waits for the guests of the day. Its first frame saves the game.
async function waitForGame() {
  while (typeof saveKingdom !== 'function') {
    await new Promise((resolve) => setTimeout(resolve, START_CHECK_EVERY));
  }
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

const PODIUM_ROWS = [
  '.....oo.....', '....ollo....', '...olllmo...', '....olmo....', '...oooooo...', '...ollmmo...',
  'oooolmmmo...', 'ollolmmmoooo', 'olmolmmmolmo', 'olmolmmmolmo', 'olmolmmmolmo', 'oooooooooooo',
];
function podiumPicture() {
  const { gold } = PALETTE;
  const colors = { l: gold[4], m: gold[3], o: OUTLINE };
  const box = new PixelLayer(16, 16);
  box.map(PODIUM_ROWS, colors, 2, 2);
  return pictureOf(box);
}

class Account {
  constructor(button) {
    this.button = button;
    this.window = new AccountWindow(document.querySelector('.stage'));
    this.user = null;
    this.rankingButton = document.getElementById('ranking-button');
    this.rankingButton.innerHTML = podiumPicture();
    this.rankingWindow = new RankingWindow(document.querySelector('.stage'));
    this.rankingButton.addEventListener('click', () => this.rankingWindow.open(this.user !== null));
    button.addEventListener('click', () => this.open());
  }

  async begin() {
    const who = await whoPlays;
    if (!who) return; // no server: the game stays as it is
    const { loginReady, user } = who;
    const hasAccounts = loginReady || user !== null;
    document.getElementById('ideas-link').hidden = false;
    if (hasAccounts) await waitForGame();
    this.user = user;
    this.rankingButton.hidden = false;
    if (!hasAccounts) return;
    this.showButton();
    this.tellFailure();
  }

  showButton() {
    const label = this.user ? `Signed in as ${this.user.name}` : 'Sign in';
    this.button.innerHTML = playerPicture(this.user !== null);
    this.button.setAttribute('aria-label', translated(label));
    this.button.hidden = false;
  }

  tellFailure() {
    const hasFailed = playGate.takeFailure();
    if (hasFailed) places.announce('Signing in did not work');
  }

  // Somebody was signed out in another window, or the session has ended.
  async signInAgain() {
    const who = await playGate.pass({ isPlaying: true });
    if (who?.user) location.reload();
  }

  async open() {
    if (this.user) {
      await this.openSignedIn();
      return;
    }
    const title = 'Take your kingdom with you';
    const words = 'Sign in, and your kingdom goes on where you left it, on every device.';
    const buttons = [{ value: 'login', button: makeAnswer('Sign in with Google') }, { value: null, button: makeAnswer('Not now', 'refuse') }];
    const answer = await this.window.open({ title, words, buttons, withPrivacy: true });
    if (answer === 'login') location.assign('/api/auth/google');
  }

  async openSignedIn() {
    const { name, isAdmin, kingdomName } = this.user;
    const words = `You are signed in as ${name}. Your kingdom is saved in your account.`;
    const cards = kingdomName ? [this.makeNameCard(kingdomName)] : [];
    const buttons = [{ value: null, button: makeAnswer('Back to the game') }, { value: 'logout', button: makeAnswer('Sign out', 'refuse') }];
    const panelButton = { value: 'panel', button: makeLinkButton('Admin panel') };
    const deleteButton = { value: 'delete', button: makeLinkButton('Delete my account') };
    const smallButtons = isAdmin ? [panelButton, deleteButton] : [deleteButton];
    const answer = await this.window.open({ title: 'Your account', words, cards, buttons, smallButtons, withPrivacy: true });
    if (answer === 'logout') await this.signOut();
    if (answer === 'panel') await openAdminPanel();
    if (answer === 'delete') await this.askAboutDeleting();
  }

  makeNameCard(kingdomName) {
    const card = makeElement('section', 'account-card account-name');
    const heading = makeElement('h3', '', kingdomName);
    const link = makeLinkButton('Change the name');
    heading.dir = 'auto';
    link.addEventListener('click', () => this.rename());
    card.append(heading, link);
    return card;
  }

  async rename() {
    this.window.dialog.close();
    const newName = await playGate.rename(this.user.kingdomName);
    if (newName) this.user.kingdomName = newName;
    this.open();
  }

  async askAboutDeleting() {
    const words = 'This will be gone: your kingdom, its name, its place in the ranking, your nickname, your votes, and all you wrote to the king, with all answers to it. Nobody can bring any of it back.';
    const deleteButton = makeAnswer('Delete it', 'refuse');
    deleteButton.disabled = true;
    setTimeout(() => { deleteButton.disabled = false; }, READING_TIME);
    const buttons = [{ value: null, button: makeAnswer('Keep it') }, { value: 'delete', button: deleteButton }];
    const answer = await this.window.open({ title: 'Delete your account?', words, buttons });
    if (answer === 'delete') await this.deleteAccount();
  }

  async deleteAccount() {
    let isSignedOut = false; // in another window, or the session has ended: then nothing was deleted now
    try {
      const { status } = await sendToServer('/api/me', 'DELETE', {});
      isSignedOut = status === 401;
      if (status !== 200 && !isSignedOut) throw new Error('refused');
    } catch {
      places.announce('Deleting did not work');
      return;
    }
    this.user = null;
    this.showButton();
    if (isSignedOut) {
      places.announce('You were signed out. Sign in again to delete.');
      await this.signInAgain();
      return;
    }
    const buttons = [{ value: null, button: makeAnswer('Close') }];
    await this.window.open({ title: 'Your account is deleted', words: 'Your kingdom is gone too. Goodbye, Your Majesty!', buttons });
    this.leave();
  }

  // From here on nobody plays, except on one's own computer. The page begins again with the question who is there.
  leave() {
    if (playGate.isNeeded) location.reload();
  }

  async signOut() {
    try {
      const { status } = await sendToServer('/api/auth/logout', 'POST', {});
      if (status !== 200) throw new Error('refused');
    } catch {
      places.announce('Signing out did not work');
      return;
    }
    this.user = null;
    this.showButton();
    this.leave();
  }
}

if (typeof location === 'object' && location.protocol.startsWith('http')) {
  const account = new Account(document.getElementById('account'));
  account.begin();
}
