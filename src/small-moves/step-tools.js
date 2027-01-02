// What several small movements need.

// The drawing for a moment of a habit. "drawings" is a list of [until this second, drawing]; before and after the habit it is undefined.
function drawingAt(moment, drawings) {
  if (moment === null) return undefined;
  const current = drawings.find(([until]) => moment < until);
  return current?.[1];
}

// Somebody heavy moves his two feet by turns. This tells whether it is the turn of the other one. A foot moves from "push" over "pass"
// and "reach" to "stride", see walkingLegs() in visitors.js; "drawing" counts them back from the end of the way.
function movesOtherFoot({ distanceLeft }) {
  const drawing = Math.floor((distanceLeft / STEP_LENGTH) * STEP_DRAWINGS.length + 0.5);
  const steps = Math.floor((drawing + 2) / STEP_DRAWINGS.length);
  return steps % 2 === 1;
}
