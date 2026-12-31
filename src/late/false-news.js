// Zark Muckerberg after a no: he has no deal here, so he tells the other villages bad things about our people. On some evenings our
// people hear of it, and a few of them believe it and move away. That happens once after a no, and only when the king could have said yes.
// It is over as soon as the king signs with him.
const FALSE_NEWS_RULES = {
  chance: 0.1, // on every evening after a no, until they have heard of it
  sadness: -10, // happiness
  leaving: 0.05, // the share of the people who move away
};
const NETWORK_OWNER = 'zark-muckerberg';
const VISITS_OF_NETWORK_OWNER = [NETWORK_OWNER, `${STOP_VISIT}${NETWORK_OWNER}`, `${POWER_VISIT}${NETWORK_OWNER}`];

const FALSE_NEWS_WORDS = {
  title: 'False news',
  line: 'Zark tells the other villages bad things about our people. Some of us heard it, were sad, and moved away.',
};

function changeByFalseNews(amounts) {
  const { sadness, leaving } = FALSE_NEWS_RULES;
  const count = thoseWhoDie(amounts, leaving); // the last ones never go
  return count > 0 ? { happiness: sadness, people: -count } : { happiness: sadness };
}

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
    return hadChoice ? { isSpreading: true } : own;
  },

  evening({ amounts, own }) {
    const isHeard = own.isSpreading && Math.random() < FALSE_NEWS_RULES.chance;
    if (!isHeard) return null;
    const { title, line } = FALSE_NEWS_WORDS;
    const change = changeByFalseNews(amounts);
    return { own: { isSpreading: false }, change, title, line, look: NETWORK_OWNER };
  },
});
