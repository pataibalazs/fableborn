// Doc Tremor wants to try his new powder beside the gold mine, and he pays for it. He says it himself: it will be a huge explosion.
// After a yes the mine falls in on the same evening, but only one time in two. To get the people out can cost more than he pays, see
// quests/mine.js.
const BLASTER = 'late-doc-tremor';
const BLAST_RULES = { gold: 300, chance: 0.5 }; // how likely the mine falls in

const BLAST_WORDS = {
  words: 'I made a new powder, Your Majesty, and tonight I want to try it beside your mine. It will be a HUGE explosion! You get {gold} gold for it. May I?',
  thanks: 'Wonderful! Please close your windows tonight.',
  sorry: 'What a pity. Then I look for another hill.',
};

// Only when people work in the mine, and when the king could pay for getting them out.
function isMineWorthABlast({ amounts, effects }) {
  const mine = effects.missionOf(MINE.guest);
  const isWorking = mine !== undefined && !mine.isCollapsed && !mine.isStopping && !mine.strike;
  return isWorking && couldHelpMiners(amounts);
}

addLateVisitor(BLASTER, { name: 'Doc Tremor', voice: { voice: 'ambrose', tone: 1 }, look: TODAYS_LOOKS['doc-tremor'] });
addLateStory({
  id: 'blast',
  face: BLASTER,
  isQuest: false,
  most: { gold: BLAST_RULES.gold },
  restDays: restOfStory('blast'),
  words: BLAST_WORDS,
  isReady: isMineWorthABlast,
  begin: () => ({ state: 'asks' }),
  visitorsOf: (world) => (isMineWorthABlast(world) ? [BLASTER] : []),
  requestOf() {
    const { gold } = BLAST_RULES;
    const { words, thanks, sorry } = BLAST_WORDS;
    return { words: filled(words, { gold }), thanks, sorry, change: { gold }, changeIfRefused: {} };
  },
  answer({ accepted, effects }) {
    const isTooStrong = Math.random() < BLAST_RULES.chance;
    if (accepted && isTooStrong) effects.shakeMine();
    return null;
  },
  evening: ({ own }) => ({ own, change: {} }),
});
