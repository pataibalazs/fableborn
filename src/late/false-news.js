// Zark Muckerberg after a no: he has no deal here, so he tells the other villages bad things about our people. On one of the next evenings
// our people hear of it and are sad. That happens once after a no, and only when the king could have said yes. Then it is quiet until he
// asks again, and it is over as soon as the king signs with him.
const FALSE_NEWS_RULES = {
  evenings: { least: 1, most: 6 }, // after the no; he asks again a few days later
  sadness: -10, // happiness
};
const NETWORK_OWNER = 'zark-muckerberg';
const VISITS_OF_NETWORK_OWNER = [NETWORK_OWNER, `${STOP_VISIT}${NETWORK_OWNER}`, `${POWER_VISIT}${NETWORK_OWNER}`];

const FALSE_NEWS_WORDS = {
  title: 'False news',
  line: 'Zark tells the other villages bad things about our people. We heard it, and we are sad.',
};

// It waits all the time for his answer.
addLateStory({
  id: 'false-news',
  beginsByItself: true,
  words: FALSE_NEWS_WORDS,

  isReady: () => true,
  begin: () => ({ isSpreading: false }),
  visitorsOf: () => [],

  // Also when the king has ended the deal with him and does not sign again.
  hears({ request, accepted, amounts, own }) {
    const isAboutNetwork = VISITS_OF_NETWORK_OWNER.includes(request.id);
    if (!isAboutNetwork) return own;
    if (accepted) return { isSpreading: false };
    const hadChoice = missingGoodFor(request.change, amounts) === undefined;
    return hadChoice ? { isSpreading: true, evenings: wholeBetween(FALSE_NEWS_RULES.evenings) } : own;
  },

  // "evenings" is how many are left, with this one. Older kingdoms have not counted them.
  evening({ own }) {
    if (!own.isSpreading) return null;
    const { evenings = 1 } = own;
    if (evenings > 1) return { own: { ...own, evenings: evenings - 1 } };
    const { title, line } = FALSE_NEWS_WORDS;
    const change = { happiness: FALSE_NEWS_RULES.sadness };
    return { own: { isSpreading: false }, change, title, line, look: NETWORK_OWNER };
  },
});
