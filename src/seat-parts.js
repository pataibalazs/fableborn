// Materials for the steps below the throne, one for each gold level, and their edges and shadow.
const MID = 46; // the middle of the king's place
const seatMaterials = [
  { body: DAIS_LOOKS[0].ramp, trim: DAIS_LOOKS[0].ramp, cloth: PALETTE.brown, isBroken: true },
  { body: PALETTE.wood, trim: PALETTE.wood, cloth: PALETTE.red },
  { body: PALETTE.warm, trim: PALETTE.warm, cloth: PALETTE.purple },
  { body: PALETTE.warm, trim: PALETTE.gold, cloth: PALETTE.purple },
  { body: PALETTE.wood, trim: PALETTE.gold, cloth: PALETTE.purple },
  { body: PALETTE.gold, trim: PALETTE.gold, cloth: PALETTE.purple, gem: PALETTE.red[3] },
  { body: PALETTE.gold, trim: PALETTE.gold, cloth: PALETTE.red, gem: PALETTE.blue[3] },
];

// Small ornaments are golden as soon as the throne is.
const accentOf = (look) => (look.cloth === PALETTE.purple ? PALETTE.gold : look.trim);

function breakEdge(part, places) {
  places.forEach(([x, y, width, height]) => part.context.clearRect(x, y, width, height));
}

function drawFloorShadow(layer, base, width = 78) {
  const left = MID - width / 2;
  layer.rect(left, base, width, 2, 'rgba(52, 28, 72, 0.3)');
  layer.rect(left + 4, base + 2, width - 8, 1, 'rgba(52, 28, 72, 0.3)');
}
