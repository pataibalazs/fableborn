// The pictures of what came of a yes: how the race of Granny Turbo went, or the wedding of Bridget. The card of the evening then
// looks like that of a one-time event, see withOutcomePicture() in game.js. Whoever is not in this table is on his card himself.
// OUTCOME_PICTURES[guest id][outcome] = draw(layer, { look }). The outcome is 'good' or 'bad', the place in the list of
// "outcomes" from 0 for Kingsley Knockoff, 'ill' for Coughing Carl, and 'yes' when there is only one way it can go. The drawings are
// in luck-pictures.js, race-pictures.js, quest-pictures.js, knight-pictures.js and supper-pictures.js.
const OUTCOME_PICTURES = {
  'granny-purl': { good: drawLuckRecordStep, bad: drawLuckNoStep },
  'scarlet-the-pirate': { good: drawLuckTreasure, bad: drawLuckOldBoot },
  'griselda-the-witch': { good: drawLuckRisingChart, bad: drawLuckFallingChart },
  'nanette-slick': racePictures(),
  'coughing-carl': { ill: drawLuckGraves },
  'sir-evenfall': { good: drawKnightVictory, bad: drawKnightBones },
  'sir-oddbright': { good: drawKnightVictory, bad: drawKnightBones },
  'kingsley-knockoff': { 0: drawKingsleyHats },
  'bridget-again': { yes: drawBridgetCake },
  'sir-rave-of-the-crab': { yes: drawRaveNight },
  'florian-holdstill': { yes: drawIsabellaWedding },
  'cole-digwell': MINE_PICTURES, // on all the other evenings it has the usual picture of the deal
  'al-liance': supperPictures(), // the look of the envoy who comes tomorrow
};

// The drawing for it, or undefined. Evenings that an older version has saved do not know their outcome.
const outcomePicture = (id, outcome) => OUTCOME_PICTURES[id]?.[outcome];

// Whether the yes to this request comes with the picture 'yes'. That of Isabella Rose is only for her wedding.
function hasPictureOfYes({ id, isWedding }) {
  const isOtherVisit = id === WEDDING.guest && !isWedding;
  return !isOtherVisit && outcomePicture(id, 'yes') !== undefined;
}
