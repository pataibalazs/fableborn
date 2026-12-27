// The pictures of what turns out only in the evening: how the race of Granny Turbo went, or what the cat has brought. The card of
// such an evening then looks like that of a one-time event, see cardsOfLuck() in game.js. Whoever is not in this table comes
// back himself and tells it, without a picture.
// OUTCOME_PICTURES[guest id][outcome] = draw(layer, { look }). The outcome is 'good' or 'bad', the place in the list of
// "outcomes" from 0 for Kingsley Knockoff, and 'ill' for Coughing Carl, see drawLuck() and illnessOf() in quests/todays-cast.js.
const OUTCOME_PICTURES = {};

// The drawing for it, or undefined. Evenings that an older version has saved do not know their outcome.
const outcomePicture = (id, outcome) => OUTCOME_PICTURES[id]?.[outcome];
