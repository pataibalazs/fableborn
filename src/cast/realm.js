// The two who come because of the state of the kingdom: the tax collector and the angry villagers. They are not in the
// guest book, so nobody plans them, and the book of faces does not count them. When they come and what they take or bring
// stands in realm-rules.js, their looks in realm-looks.js. {gold} and {price} become whole numbers, see quests/realm-visitors.js.
// The tax collector leaves no choice, so nobody refuses him. "again" is what he says when the people have paid him within the last week.
const REALM_VISITORS = [
  {
    id: 'tax-collector', name: 'Bill Overdue', rank: 'court', voice: { voice: 'ambrose', tone: 2 },
    visits: [
      {
        words: 'You owe gold, Your Majesty! So today your people pay you {gold} gold, and they will be less happy. You cannot say no here. I am already on my way.',
        again: 'You owe gold again! So your people pay you {gold} gold once more, and now they are really angry. You cannot say no here. I am already on my way.',
        thanks: 'I must run fast. They throw turnips at me.',
      },
      {
        words: 'You owe gold, Your Majesty! I knock on every door, and by supper your people pay you {gold} gold. They will be less happy. There is no choice, you can only nod.',
        again: 'You owe gold again! I knock on every door once more, and your people pay you {gold} gold. Now they are really angry. There is no choice, you can only nod.',
        thanks: 'I knock with my hand. If nobody opens, I use my foot.',
      },
      {
        words: 'You owe gold, Your Majesty! From today whoever has a chimney pays. It brings you {gold} gold, but your people will be less happy. You have no choice, and they have none, either.',
        again: 'You owe gold again! So whoever has a chimney pays once more. It brings you {gold} gold, but your people are really angry now. You have no choice, and they have none, either.',
        thanks: 'I counted the chimneys already. Now I am stuck in one.',
      },
      {
        words: 'You owe gold, Your Majesty! Beards grow for free, so now a beard costs money. It brings you {gold} gold, but your people will be less happy. You can say yes, or you can say yes.',
        again: 'You owe gold again! So a beard costs money once more. It brings you {gold} gold, but your people are really angry now. You can say yes, or you can say yes.',
        thanks: 'I measure every beard. I wear a helmet, to be safe.',
      },
      {
        words: 'You owe gold, Your Majesty! Whoever sneezes must pay, and I bring the pepper. It brings you {gold} gold, but your people will be less happy. Nobody can say no to this tax.',
        again: 'You owe gold again! I still have a lot of pepper, and whoever sneezes must pay. It brings you {gold} gold, but your people are really angry now. Nobody can say no.',
        thanks: 'Bless you all! One coin each, please.',
      },
      {
        words: 'The word \'no\' is broken today, Your Majesty. I checked it. You owe gold, so your people pay you {gold} gold, and they will be less happy. That is how it is.',
        again: 'The word \'no\' is still broken, and you owe gold again! So your people pay you {gold} gold, and now they are really angry. That is how it is.',
        thanks: 'The word \'no\' will work again when you have more gold.',
      },
      {
        words: 'You owe gold to everybody, Your Majesty. Even to the geese! So your people pay you {gold} gold, and they will be less happy. Nobody asks you, and nobody asks the geese.',
        again: 'You owe gold to the geese again! So your people pay you {gold} gold, and now they are really angry. Nobody asks you, and nobody asks the geese.',
        thanks: 'The geese are calm again. The people are not.',
      },
      {
        words: 'You owe gold, Your Majesty! Your people look out of the window for free. That is over. It brings you {gold} gold, but they will be less happy. You have no choice.',
        again: 'You owe gold again! So looking out of the window costs money once more. It brings you {gold} gold, but your people are really angry now. You have no choice.',
        thanks: 'One man closed his eyes. He does not want to pay.',
      },
    ],
  },
  {
    id: 'angry-villagers', name: 'The Angry Villagers', rank: 'common', voice: { voice: 'gus', tone: -2 },
    // They want gold, and the bigger the kingdom, the more. A king who has nothing left only has to listen to them.
    visits: [
      { pays: 'gold', words: 'WE WANT MONEY! Give us {price} gold! We wanted to say more, but the drum is too loud. Will you pay?', thanks: 'Hm. Good. We are still angry, but now we have money.', sorry: 'BOO! Play the drum louder! And we take some of your coins!' },
      { pays: 'gold', words: 'WE ARE SO ANGRY! We are angry every day, and that is hard work! Give us {price} gold for it. Will you pay?', thanks: 'Good. We go home now. But we still look angry.', sorry: 'Then we shout for free, and we take the coins on the table!' },
      { pays: 'gold', words: 'OUR PITCHFORKS ARE SHARP! We want {price} gold. If not, we poke your most expensive things! Will you pay?', thanks: 'Fine! Then we only poke the hay.', sorry: 'Too late! We poked your purse, and gold fell out!' },
      { pays: 'gold', words: 'WE HAD A MEETING! Everybody shouted! Give us {price} gold, and we hold the next meeting far away. Will you pay?', thanks: 'Good! Next time we shout behind the wall.', sorry: 'Then we meet here! And your gold pays for our soup!' },
      { pays: 'nothing', words: 'WE WANTED MONEY! But you are even poorer than we are! Will you at least look sad?', thanks: 'He looks so sad! Good. Now we feel a little better.', sorry: 'Not even that! What is a king for?' },
    ],
  },
];

// The words of a visit can be several speech bubbles, see quests/bubbles.js.
REALM_VISITORS.forEach(({ visits }) => {
  visits.forEach((visit) => {
    const said = spokenWords(visit.words);
    Object.assign(visit, said);
  });
});

const REALM_WORDS = {
  // why Accept cannot be pressed: somebody asks for more than the king can borrow ...
  tooMuch: {
    gold: 'You can only borrow {most} gold. This needs {needed} in your purse.',
    goldInDebt: 'You can borrow {most} gold. You already owe {debt}.',
    bread: 'You do not have so much bread. Bake more of it.',
    wood: 'You can only borrow {most} wood. For this you need {needed} of your own.',
    woodInDebt: 'You can borrow {most} wood. You already owe {debt}.',
  },
  // ... or nobody lends anything any more
  blocked: {
    gold: 'Nobody lends the king any more.',
    bread: 'No bread is left. Bake more of it.',
    wood: 'Nobody lends the king any more wood.',
    people: 'There are not enough people left for this.',
  },
  forced: 'The king has no choice today.', // why Refuse cannot be pressed
  // the first line of the morning, why the people are less happy
  morning: {
    faded: "Yesterday's joy is gone: {less} happiness",
    noBread: 'There was no bread for supper: {less} happiness',
    both: 'The joy is gone, and there was no bread: {less} happiness',
  },
  firstDebt: 'You owe {debt} gold. You can only borrow {most}. Bill Overdue is coming.', // told once
  // the evening lines
  grumbling: [
    'The people are a little angry.',
    'Somebody wrote "Hmpf" on the castle wall.',
    'At the well they talk about the king. In a low voice.',
    'The baker made a bun with your face. It looks angry.',
    'People still wave at the castle. Much slower than before.',
    'Three people sighed at the same time. It was windy.',
  ],
  unrest: [
    'The people are angry. They have made signs.',
    'There are torches in the village. It is not a party.',
    'The village has a new song. It laughs at the king.',
    'Carts block the street. There is a cat on top.',
    'All pitchforks are sold. Not because of the hay.',
  ],
  hungry: [
    'Many went to bed hungry and dreamed of pies.',
    'The soup tonight was only warm water.',
    'There was a noise all night. It was hungry bellies.',
  ],
  // see breadWarning()
  shortTomorrow: 'There is not enough bread for tomorrow.',
  bakeryFull: 'New people turned back. Your bakery cannot feed more of them.',
  noBakery: 'New people turned back. They look for a town with a bakery.',
  leaving: [
    '{count} people have packed their carts and left.',
    '{count} people moved to a king with better soup.',
    '{count} people left. They took the good chairs.',
    '{count} people went to look for a quieter kingdom.',
  ],
  leavingOne: [
    'Somebody has packed a cart and left.',
    'Somebody left forever. He came back once, for his hat.',
  ],
  calm: [
    'The signs are firewood now. It was a warm evening.',
    'The people are happy again. The goat, too.',
    'The angry song has a new ending. It is quite nice.',
    'Somebody rubbed out the "Hmpf" and drew a heart.',
  ],
};
