// The two who come because of the state of the kingdom: the tax collector and the angry villagers. They are not in the
// guest book, so nobody plans them, and the book of faces does not count them. When they come and what they take or bring
// stands in realm-rules.js, their looks in realm-looks.js. {gold} and {price} become whole numbers, see quests/realm-visitors.js.
const REALM_VISITORS = [
  {
    id: 'tax-collector', name: 'Bill Overdue', rank: 'court', voice: { voice: 'ambrose', tone: 2 },
    visits: [
      { words: 'Your purse echoes. Shall I tax your people? It brings you {gold} gold, but they will be less happy.', thanks: 'I take the short way back. They throw turnips.', sorry: 'The people will dance. Your purse will not.' },
      { words: 'I could knock on every door! Your people pay you {gold} gold by supper, but they will be less happy.', thanks: 'I knock twice. The third time I use my foot.', sorry: 'Then I knock on my own door. Nobody opens there, either.' },
      { words: 'A tax on chimneys! It brings you {gold} gold, but your people will be less happy. Smoke and all. Shall I?', thanks: 'I have already counted them. From above. I am stuck a little.', sorry: 'Then the smoke goes free. It never says thank you.' },
      { words: 'Beards grow for free! A beard tax brings you {gold} gold, but your people will be less happy. Shall I?', thanks: 'I bring a ruler. And a helmet.', sorry: 'Then I have shaved for nothing.' },
      { words: 'A tax on sneezing brings you {gold} gold! I bring the pepper. But your people will be less happy. May I?', thanks: 'Bless them all! That will be one coin each.', sorry: 'What a pity. The pepper was fresh.' },
      { words: 'My letter asks your people for {gold} gold, all for you. But they will be less happy. May I send it?', thanks: 'I drew a flower on it. They will hate the flower.', sorry: 'Then I send only the flower.' },
      { words: 'Shade is still free! A tax on it brings you {gold} gold, but your people will be less happy. Shall I?', thanks: 'I measure at six. The shade is longer then.', sorry: 'Then I lie down in it. Free of charge. How odd.' },
      { words: 'They look out of windows for free! A tax brings you {gold} gold, but they will be less happy. Shall I?', thanks: 'One has shut his eyes already. Clever man.', sorry: 'Then they may go on looking. At me, mostly.' },
    ],
    forcedVisits: [
      { words: 'Nobody lends you a button any more. So your people pay you {gold} gold, and they will be less happy.', thanks: 'Very wise. There was no other button.' },
      { words: 'Your debts have debts. A tax brings you {gold} gold, but your people will be less happy. Just say yes.', thanks: 'See? That was almost like deciding.' },
      { words: 'I drew two boxes: yes, and yes. A tax brings you {gold} gold, but your people will be less happy.', thanks: 'You took the first one. Most kings do.' },
      { words: 'You owe everybody. Even the geese! A tax brings you {gold} gold, but your people will be less happy.', thanks: 'The geese are calm again. The people are not.' },
      { words: 'Your people pay you {gold} gold today, and they will be less happy. You may nod, or you may nod slowly.', thanks: 'Beautiful! I felt that nod in my knees.' },
      { words: 'The no is broken today, I looked at it. A tax brings you {gold} gold, but your people will be less happy.', thanks: 'The no will be mended when you are rich again.' },
    ],
  },
  {
    id: 'angry-villagers', name: 'The Angry Villagers', rank: 'common', voice: { voice: 'gus', tone: -2 },
    // They want gold, and the bigger the kingdom, the more. A king who has nothing left only has to listen to them.
    visits: [
      { pays: 'gold', words: 'WE WANT MONEY! {price} gold! We had more reasons, but the drum was too loud!', thanks: 'Hm. Good. We are still angry, but richer.', sorry: 'BOO! Drummer! Louder! And we take some of those coins!' },
      { pays: 'gold', words: 'WE ARE BACK! {price} gold! Being angry every day is work, and work must be paid!', thanks: 'We go home now. Slowly. Frowning.', sorry: 'Then we shout for free, and we take the coins on the table!' },
      { pays: 'gold', words: 'OUR PITCHFORKS ARE SHARP! {price} gold, or we point them at things! Expensive things!', thanks: 'Fine! We point them at the hay. For now.', sorry: 'Too late! We pointed at your purse, and it fell over!' },
      { pays: 'gold', words: 'WE HAD A MEETING! Everybody shouted! {price} gold, and we have the next one far away!', thanks: 'Good! Far away means behind the wall.', sorry: 'Then we meet here! Your purse pays for the soup!' },
      { pays: 'nothing', words: 'WE WANTED MONEY! But you are poorer than we are! Will you at least look sorry?', thanks: 'He looks terrible. Good. We feel a little better!', sorry: 'Not even that! What is a king for?' },
    ],
  },
];

// The words of a visit can be several speech bubbles, see quests/bubbles.js.
REALM_VISITORS.forEach(({ visits, forcedVisits = [] }) => {
  const all = [...visits, ...forcedVisits];
  all.forEach((visit) => {
    const said = spokenWords(visit.words);
    Object.assign(visit, said);
  });
});

const REALM_WORDS = {
  // why Accept cannot be pressed: somebody asks for more than the king can borrow ...
  tooMuch: {
    gold: 'People lend at most {most} gold. For this you need {needed} in your purse.',
    goldInDebt: 'People lend at most {most} gold, and you owe {debt} already.',
    bread: 'Nobody lends that much bread. First you need more of your own.',
    wood: 'Nobody lends that much wood. First you need more of your own.',
  },
  // ... or nobody lends anything any more
  blocked: {
    gold: 'Nobody lends the king any more.',
    bread: 'Nobody lends the king any more bread.',
    wood: 'Nobody lends the king any more wood.',
    people: 'There are not enough people left for this.',
  },
  forced: 'The king has no choice today.', // why Refuse cannot be pressed
  // the first line of the morning, why the people are less happy
  morning: {
    faded: "Yesterday's joy has faded: {less} happiness",
    noBread: 'There was no bread for supper: {less} happiness',
    both: 'The joy has faded, and there was no bread: {less} happiness',
  },
  firstDebt: 'You owe {debt} gold. People lend a king up to {most}. Bill Overdue is on his way.', // told once
  // the evening lines
  grumbling: [
    'The people are grumbling a little.',
    'Somebody wrote "Hmpf" on the castle wall.',
    'At the well they talk about the king. In a low voice.',
    'The baker made a bun with your face. It looks cross.',
    'People still wave at the castle. Much slower than before.',
    'Three people sighed at the same time. It was windy.',
  ],
  unrest: [
    'The people are angry. They have made signs.',
    'There are torches in the village. It is not a party.',
    'The village has a new song. The king is not the hero.',
    'A barricade stands in the lane. There is a cat on top.',
    'All pitchforks are sold out. The hay is not amused.',
  ],
  hungry: [
    'Many went to bed hungry and counted sheep pies.',
    'The soup tonight was water with a story.',
    'You could hear a rumble all night. It was not thunder.',
  ],
  leaving: [
    '{count} people have packed their carts and left.',
    '{count} people moved to a king with better soup.',
    '{count} people left. They took the good chairs.',
    '{count} people went to look for a quieter kingdom.',
  ],
  leavingOne: [
    'Somebody has packed a cart and left.',
    'Somebody left for good. He came back once, for his hat.',
  ],
  taxed: [
    'The extra tax is paid. Nobody waved at Bill Overdue.',
    'Bill Overdue counted the coins. The people counted, too.',
    'The purse makes a sound again. The village makes a long face.',
  ],
  calm: [
    'The signs are firewood now. It was a warm evening.',
    'The people are happy again. The goat, too.',
    'The angry song has a new ending. It is quite nice.',
    'Somebody rubbed out the "Hmpf" and drew a heart.',
  ],
};
