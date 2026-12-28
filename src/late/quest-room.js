// The room of the quests: a wall of stones with the shields of old quests, and below them a red cloth on which the papers hang. The
// secretary at her desk is the same as in the room of the deals. Everything is measured from the top of the whole picture.
const QUEST_CLOTH = { x: 22, y: 21, width: 164, height: 56 }; // the numbers of its papers are in deals.css
const QUEST_ROD = { x: 18, y: 19, width: 172 };
const QUEST_SHIELDS = { x: 27, y: 4, step: 24 };
const QUEST_LIGHT = { x: 104, y: 40, radius: 60 };

const QUESTS_ICON = [
  's.........s.', 'Ss.......sS.', '.SsGGGGGsS..', '..GRRRNNG...', '..GRRRNNG...', '..GRRRNNG...', '..GNNNRRG...', '..GNNNRRG...',
  '..gGNNRGg...', '.eg.GNG.ge..', 'gg...G...gg.', 'g.........g.',
]; // a shield in front of two swords
ICONS.quests = {
  size: [14, 14],
  draw(layer) {
    layer.outlined((part) => part.map(QUESTS_ICON, TROPHY_INKS, 1, 1));
  },
};

// The two colours of a shield are "a" and "b", its edge is "e".
const QUEST_SHIELD = [
  'eeeeeeeeeee', 'eaaaaabbbbe', 'eaaaaabbbbe', 'eaaaaabbbbe', 'eaaaaabbbbe', 'ebbbbbaaaae', 'ebbbbbaaaae', '.ebbbbaaae.', '.ebbbbaaae.',
  '..ebbbaae..', '...ebbae...', '....eee....',
];

function drawQuestShields(layer) {
  const { red, blue, green, purple, white, gold } = PALETTE;
  const colors = [
    [red[2], white[3]], [blue[2], gold[3]], [green[2], white[3]], [purple[2], gold[3]], [red[2], gold[3]], [blue[2], white[3]], [green[2], gold[3]],
  ];
  const { x, y, step } = QUEST_SHIELDS;
  colors.forEach(([a, b], index) => {
    const inks = { a, b, e: gold[3] };
    const left = x + index * step;
    layer.outlined((part) => part.map(QUEST_SHIELD, inks, left, y));
  });
}

function drawQuestCloth(part) {
  const { wood, gold, red } = PALETTE;
  const { x, y, width, height } = QUEST_CLOTH;
  const right = x + width;
  const bottom = y + height;
  part.rect(QUEST_ROD.x, QUEST_ROD.y, QUEST_ROD.width, 2, wood[3]);
  [QUEST_ROD.x - 2, QUEST_ROD.x + QUEST_ROD.width - 1].forEach((end) => part.rect(end, QUEST_ROD.y - 1, 3, 4, gold[3]));
  part.rect(x, y, width, height, red[2]);
  part.rect(x, y, width, 1, red[3]);
  part.rect(x + 2, y, 1, height, gold[2]);
  part.rect(right - 3, y, 1, height, gold[2]);
  part.rect(x, bottom - 3, width, 1, gold[3]);
  for (let fringe = x; fringe < right; fringe += 4) part.rect(fringe, bottom, 2, 2, gold[3]);
}

function lightQuestRoom(layer) {
  const { x, y, radius } = QUEST_LIGHT;
  layer.context.globalCompositeOperation = 'lighter';
  drawGlow(layer, x, y, radius, '255, 196, 110', 0.05);
  layer.context.globalCompositeOperation = 'source-over';
}

function drawQuestRoom() {
  const layer = new PixelLayer(VIEW.width, PLACE_HEIGHT);
  drawFlatWall(layer, { x: 0, y: 0, wide: VIEW.width, high: DEAL_FLOOR, ramp: PALETTE.stone, long: 17, course: 8 });
  drawDealFloor(layer);
  drawQuestShields(layer);
  layer.outlined(drawQuestCloth);
  dimDealRoom(layer);
  lightQuestRoom(layer);
  return layer;
}
