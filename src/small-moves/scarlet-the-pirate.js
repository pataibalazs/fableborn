// Captain Forgetbeard does not know which way is up: now and then he turns his map over, and the next time back again.
{
  const TURN = { first: 1.5, every: 10, seconds: 0.5 };
  const TURN_DRAWINGS = [[0.17, 'half'], [0.31, 'edge'], [0.5, 'halfTurned']]; // see drawingAt()
  const TURN_BACK_DRAWINGS = [[0.17, 'halfTurned'], [0.31, 'edge'], [0.5, 'half']];

  SMALL_MOVES['scarlet-the-pirate'] = (visitor) => {
    let isTurned = false;
    let wasTurning = false;

    return {
      pose(pose) {
        const moment = momentOf(visitor, TURN);
        const isTurning = moment !== null;
        if (wasTurning && !isTurning) isTurned = !isTurned; // also when the king answers in the middle of it
        wasTurning = isTurning;
        const mapAtRest = isTurned ? 'turned' : undefined;
        if (!isTurning) return { ...pose, map: mapAtRest };
        const drawings = isTurned ? TURN_BACK_DRAWINGS : TURN_DRAWINGS;
        const map = drawingAt(moment, drawings);
        return { ...pose, map };
      },
    };
  };
}
