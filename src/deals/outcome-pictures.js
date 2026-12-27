// The pictures of what turns out only in the evening: how the race of Granny Turbo went, or what the captain has dug out. The card
// of such an evening then looks like that of a one-time event, see cardsOfLuck() in game.js. Whoever is not in this table comes
// back himself and tells it, without a picture.
// OUTCOME_PICTURES[guest id][outcome] = draw(layer, { look }). The outcome is 'good' or 'bad', the place in the list of
// "outcomes" from 0 for Kingsley Knockoff, and 'ill' for Coughing Carl, see drawLuck() and illnessOf() in quests/todays-cast.js.
// 'yes' is for guests whose yes always ends in the same way.
const OUTCOME_PICTURES = {
  'granny-purl': { good: drawLuckRecordStep, bad: drawLuckNoStep },
  'scarlet-the-pirate': { good: drawLuckTreasure, bad: drawLuckOldBoot },
  'griselda-the-witch': { good: drawLuckRisingChart, bad: drawLuckFallingChart },
  'coughing-carl': { ill: drawLuckGraves },
  'sir-evenfall': { good: drawEvenfallVictory, bad: drawEvenfallGrave },
  'sir-oddbright': { good: drawOddbrightVictory, bad: drawOddbrightLunch },
  'kingsley-knockoff': { 0: drawKingsleyHats },
  'bridget-again': { yes: drawBridgetCake },
  'sir-rave-of-the-crab': { yes: drawRaveNight },
  'florian-holdstill': { yes: drawIsabellaWedding },
};

// The drawing for it, or undefined. Evenings that an older version has saved do not know their outcome.
const outcomePicture = (id, outcome) => OUTCOME_PICTURES[id]?.[outcome];
