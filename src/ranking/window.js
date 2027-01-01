// The ranking in a window of the game, so nobody has to leave his kingdom for it.
async function askRanking(path, method = 'GET', values = null) {
  const isChange = values !== null;
  const { status, body } = isChange ? await sendToServer(path, method, values) : await askServer(path);
  if (status !== 200) throw new Error(body.error);
  return body;
}

function pictureOfTab(key) {
  const image = makeElement('span', 'ranking-picture');
  image.innerHTML = iconPicture(key);
  return image;
}

function makeRankingParts() {
  const tabs = makeElement('div', 'ranking-tabs');
  const list = makeElement('ol', 'ranking-list');
  const words = makeElement('p', 'ranking-words');
  const pager = makeElement('nav', 'ranking-pager');
  const foot = makeElement('footer', 'ranking-foot');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', translated('What is compared'));
  words.setAttribute('role', 'status');
  pager.setAttribute('aria-label', translated('More kingdoms'));
  return { tabs, list, words, pager, foot };
}

class RankingWindow extends RankingList {
  constructor(stage) {
    const parts = makeRankingParts();
    super(parts, { ask: askRanking, pictureOfTab, linkClass: 'account-link' });
    this.dialog = makeElement('dialog', 'wardrobe ranking-window');
    this.dialog.setAttribute('aria-labelledby', 'ranking-title');
    const top = makeElement('header', 'wardrobe-top');
    const heading = makeElement('h2', '', translated('Ranking'));
    const closeButton = makeAnswer('Close');
    heading.id = 'ranking-title';
    top.append(heading, closeButton);
    const { tabs, list, words, pager, foot } = parts;
    this.dialog.append(top, tabs, list, words, pager, foot);
    closeButton.addEventListener('click', () => this.dialog.close());
    this.dialog.addEventListener('close', () => sound.play('button'));
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.dialog.close(); // a tap on the dark area around the window
    });
    stage.append(this.dialog);
  }

  async open(isSignedIn) {
    this.isSignedIn = isSignedIn;
    this.rankings = null;
    this.show(RANKING_WORDS.loading);
    this.dialog.showModal();
    sound.play('panel');
    await this.goTo({ page: 1 });
    this.scrollUp();
  }

  scrollUp() {
    this.list.scrollTo(0, 0);
  }
}
