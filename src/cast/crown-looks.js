// The secret group, see late/secret-crown.js: six completely ordinary people of the town with empty hands. They are drawn by the kit
// like every other villager. Only the red scarf tells who they are: its lower end hangs down in three points, so it is a crown that is
// upside down. It is the same on all of them, and nothing else on them is red.
{
  const P = PALETTE;
  const { paint } = LOOK_TOOLS;

  // ---- the sign: a scarf round the neck with three points and a darker ball at each tip. The clothes are seen between them. The sign on
  // the walls of the evening pictures has the same shape, see deals/crown-pictures.js.
  const SCARF = [
    '.rrrrrrr.',
    'rrrrrrrrr',
    'bbbbbbbbb',
    '.rr.r.rr.',
    '.r..r..r.',
    '.b..b..b.',
  ];
  const SCARF_COLORS = { b: P.red[2], r: P.red[3] };
  const scarfAt = (top) => (brush) => paint(brush, SCARF, SCARF_COLORS, 2, top);
  const USUAL_SCARF = scarfAt(10);
  const LOW_SCARF = scarfAt(11); // the head of an old person hangs lower and would cover it

  // A beard of the kit would hide the scarf, so this one is short and leaves the mouth free.
  const shortBeard = (brush) => {
    const hair = P.gold[2];
    brush(1, 6, 2, 2, hair);
    brush(2, 8, 3, 1, hair);
    brush(7, 8, 3, 1, hair);
    brush(3, 9, 6, 1, hair);
  };

  const MEMBERS = {
    'crown-cookies': { build: 'old', hair: 'grey', style: 'bun', top: 'purple', skirt: true }, // an old lady
    'crown-broom': { hair: 'brown', top: 'plaster', legs: 'blue' }, // a young man
    'crown-candles': { hair: 'orange', style: 'ponytail', top: 'blue', skirt: true }, // a young woman
    'crown-song': { hair: 'black', skin: 'brown', style: 'long', top: 'teal', skirt: true }, // a woman with long hair
    'crown-bell': { build: 'round', hair: 'grey', style: 'bald', top: 'stone', legs: 'black' }, // a stout older man
    'crown-letters': { hair: 'gold', top: 'green', legs: 'brown', hat: 'beret', capColor: 'brown', face: shortBeard }, // a man with a cap
  };
  Object.entries(MEMBERS).forEach(([name, look]) => {
    const front = look.build === 'old' ? LOW_SCARF : USUAL_SCARF;
    LATE_LOOKS[name] = { ...look, id: `late-${name}`, front };
  });
}
