// What is most likely to be changed again about the guests, all in one place.
const GUEST_SETTINGS = {
  guestsPerDay: 7,
  leastRest: 3, // days: nobody comes again sooner, whatever his own number of days is
  // Days between two visits of those who attack or frighten. They never come sooner. All four together: one about every four days.
  daysOfAttackers: { 'attila-the-hungry': 17, 'ragnar-lothbrok': 17, grumbold: 17, 'horrible-beast': 17 },
  daysBetweenAttacks: 3, // at least, so they do not all come in the same days
  daysWhenUrgent: 5, // Monky, while the people are unhappy
  daysOfLostDeal: 30, // whoever has lost his power to somebody else, or whose deal the king has ended, rests so long before he asks again
  // The most that Attila and Ragnar ask for, as a part of the king's gold. null: as much as the size of the town says.
  mostShareOfAttackers: null,
  // Days between two visits of those who come with a story of their own, see src/late. A story needs about two days to find its place.
  daysOfStories: { dice: 20, macs: 33, alchemist: 30, blast: 21, 'statue-fine': 30, fire: 22, neighbour: 50, thief: 50, roaches: 50 },
  // Before this day these rare ones never come for the first time, so there are still new faces after the first weeks.
  firstDays: { 'dozy-dave': 10, 'just-norman': 16, bumbles: 23, 'paloma-daub': 30, fungilina: 37, 'a-quiet-stranger': 45 },
  daysBetweenFriends: 36, // for each of the friends whom Al Liance brings
  // What these friends come with: 'offer' is a trade, 'present' is free. See envoys.js.
  friendsComeWith: { 'envoy-drummer': 'offer', 'envoy-llama-trader': 'offer', 'envoy-mask-maker': 'offer' },
};

const DAYS_TO_BEGIN = 2; // as long as a story waits on average until it may begin
const restOfStory = (id) => GUEST_SETTINGS.daysOfStories[id] - DAYS_TO_BEGIN;
