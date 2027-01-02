// Small movements of single guests, while they walk in and stand before the king: a tail, a snake, a cough. Each one is a file of its
// own in the folder small-moves/.
//
//   SMALL_MOVES[id] = (visitor) => move, made once for everybody who comes. "id" is that of the guest, or of his look (an envoy has only that).
//   move: everything is optional
//     pose(pose)              gives the pose that is drawn, for example with other legs
//     motion(motion)          gives { lift, sink, headDrop }, in squares, see stampPerson()
//     behind(painter, light)  draws behind him
//     front(painter, light)   draws in front of him
//
// A habit has long rests, so that the hall stays calm: see momentOf().
const SMALL_MOVES = {};

function smallMoveOf(visitor) {
  const { request, look } = visitor;
  const makeMove = SMALL_MOVES[look.id] ?? SMALL_MOVES[request.id];
  return makeMove?.(visitor) ?? null;
}

// How many seconds ago a habit has begun, or null while it rests. It begins "first" seconds after his last word, and then again every
// "every" seconds. While he walks or speaks, and after the answer, it rests. For something at the moment when he stops: stoodFor.
function momentOf(visitor, { first = 1, every = 8, seconds }) {
  const { quietFor, reaction } = visitor;
  const isFree = !reaction && !wantsLessMotion.matches;
  if (!isFree || quietFor < first) return null;
  const sinceBegin = (quietFor - first) % every;
  return sinceBegin < seconds ? sinceBegin : null;
}

// Where a square of his own drawing is in the hall: "column" and "row" are those of a sprite that looks to the right, like SPRITE.footX.
function placeOnVisitor({ x, y, flipped }, column, row, motion = {}) {
  const { lift = 0 } = motion;
  const fromMiddle = column - SPRITE.footX;
  const side = flipped ? -fromMiddle : fromMiddle;
  return { x: x + side, y: y - SPRITE.footY + row - lift };
}
