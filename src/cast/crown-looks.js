// The secret group, see late/secret-crown.js: completely ordinary people of the town with empty hands. They are drawn by the kit
// like every other villager. On six of them only the red scarf tells who they are: its lower end hangs down in three points, so it
// is a crown that is upside down. It is the same on all six, and nothing else on them is red. Nobody of them wears purple, or brown,
// on which the scarf could not be seen. The last three have no sign at all.
{
  const P = PALETTE;
  const { paint } = LOOK_TOOLS;

  // ---- the sign: a small dark red scarf that goes round the neck like a collar and has three points in front. Whoever does not look
  // closely misses it. The clothes are seen between the points. The sign in the picture of the evening has the same shape.
  const SCARF = [
    'rr.....rr',
    '.rrrrrrr.',
    '..r.r.r..',
  ];
  const SCARF_COLORS = { r: P.red[1] };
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
    'crown-cookies': { build: 'old', hair: 'grey', style: 'bun', top: 'green', skirt: true }, // an old lady
    'crown-broom': { hair: 'brown', top: 'plaster', legs: 'blue' }, // a young man
    'crown-candles': { hair: 'orange', style: 'ponytail', top: 'blue', skirt: true }, // a young woman
    'crown-song': { hair: 'brown', skin: 'brown', style: 'long', top: 'teal', skirt: true }, // a woman with long hair
    'crown-bell': { build: 'round', hair: 'grey', style: 'bald', top: 'blue', legs: 'black' }, // a stout older man
    'crown-letters': { hair: 'gold', top: 'green', legs: 'brown', hat: 'beret', capColor: 'brown', face: shortBeard }, // a man with a cap
  };
  Object.entries(MEMBERS).forEach(([name, look]) => {
    const front = look.build === 'old' ? LOW_SCARF : USUAL_SCARF;
    LATE_LOOKS[name] = { ...look, id: `late-${name}`, front };
  });

  // Nothing on them is strange, only a word that they say.
  const MOST_SECRET = {
    'crown-apples': { build: 'round', hair: 'brown', top: 'gold', legs: 'brown', hat: 'straw' }, // a stout farmer
    'crown-signs': { hair: 'brown', skin: 'tan', style: 'braids', top: 'green', skirt: true }, // a young woman with braids
    'crown-news': { build: 'old', hair: 'grey', top: 'plaster', legs: 'black' }, // an old man
  };
  Object.entries(MOST_SECRET).forEach(([name, look]) => {
    LATE_LOOKS[name] = { ...look, id: `late-${name}` };
  });
}
