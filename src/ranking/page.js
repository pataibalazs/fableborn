// The page of the ranking, for everybody who comes from the front page. The address knows what is shown, for example
// /ranking?by=gold&page=2, so the arrows of the browser work as well.
const TAB_PICTURES = { people: 'front/pictures/people.webp', gold: 'front/pictures/gold.webp' };

function pictureOfTab(key) {
  const image = makeElement('img');
  image.src = TAB_PICTURES[key];
  image.alt = '';
  return image;
}

class RankingPage extends RankingList {
  constructor() {
    const partOf = (name) => document.getElementById(`ranking-${name}`);
    const parts = { tabs: partOf('tabs'), list: partOf('list'), words: partOf('words'), pager: partOf('pager'), foot: partOf('foot') };
    super(parts, { ask: askServer, pictureOfTab, linkClass: 'quiet' });
  }

  async begin() {
    this.readAddress();
    this.show(RANKING_WORDS.loading);
    window.addEventListener('popstate', () => {
      this.readAddress();
      this.load();
    });
    this.isSignedIn = await this.findReader();
    await this.load();
  }

  async findReader() {
    try {
      const { user } = await askServer('/api/me');
      return Boolean(user);
    } catch {
      return false; // the ranking can be read without an account
    }
  }

  // ---- what the address says
  readAddress() {
    const { searchParams } = new URL(location.href);
    const wanted = searchParams.get('by');
    const known = RANKINGS.find(({ key }) => key === wanted) ?? RANKINGS[0];
    const page = Number(searchParams.get('page'));
    this.chosen = known.key;
    this.page = Number.isInteger(page) && page > 0 ? page : 1;
  }

  goTo({ chosen = this.chosen, page = 1 }) {
    const address = new URL(location.href);
    address.searchParams.set('by', chosen);
    address.searchParams.set('page', page);
    history.pushState(null, '', address);
    return super.goTo({ chosen, page });
  }

  scrollUp() {
    window.scrollTo(0, 0);
  }
}

const rankingPage = new RankingPage();
rankingPage.begin();
