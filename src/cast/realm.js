// The two who come because of the state of the kingdom: the tax collector and the angry villagers. They are not in the
// guest book, so nobody plans them, and the book of faces does not count them. When they come and what they take or bring
// stands in realm-rules.js, their looks in realm-looks.js. {gold} and {price} become whole numbers, see quests/realm-visitors.js.
// "again" is what the tax collector says instead when the people have paid him within the last week.
const REALM_VISITORS = [
  {
    id: 'tax-collector', name: 'Bill Overdue', rank: 'court', voice: { voice: 'ambrose', tone: 2 },
    visits: [
      {
        words: 'You owe gold, Your Majesty! I am Bill Overdue, and I collect the taxes. A tax brings you {gold} gold, but your people will be less happy. Shall I do it?',
        again: 'You owe gold again! It is me, Bill Overdue! A tax brings you {gold} gold, but your people have just paid, so they will be angry. Shall I do it?',
        thanks: 'I must run fast. They throw turnips at me.', sorry: 'Your people are glad. Your purse stays empty.',
      },
      {
        words: 'You owe gold, Your Majesty! I collect the taxes. I can knock on every door! By supper your people pay you {gold} gold, but they will be less happy. Shall I go?',
        again: 'You owe gold again! I collect the taxes. I can knock on every door! By supper your people pay you {gold} gold, but they have just paid, so they will be angry. Shall I go?',
        thanks: 'I knock with my hand. If nobody opens, I use my foot.', sorry: 'Then I go home. Nobody opens the door there, either.',
      },
      {
        words: 'You owe gold, Your Majesty! I have a new tax: whoever has a chimney must pay! It brings you {gold} gold, but your people will be less happy. Shall I collect it?',
        again: 'You owe gold again! I have a new tax: whoever has a chimney must pay! It brings you {gold} gold, but your people have just paid, so they will be angry. Shall I collect it?',
        thanks: 'I counted the chimneys already. Now I am stuck in one.', sorry: 'Then smoke stays free. It never says thank you.',
      },
      {
        words: 'You owe gold, Your Majesty! Beards grow for free! I want a new tax: a beard costs money. It brings you {gold} gold, but your people will be less happy. Shall I collect it?',
        again: 'You owe gold again! Beards grow for free! I want a new tax: a beard costs money. It brings you {gold} gold, but your people have just paid, so they will be angry. Shall I?',
        thanks: 'I measure every beard. I wear a helmet, to be safe.', sorry: 'What a pity. I cut off my own beard for this.',
      },
      {
        words: 'You owe gold, Your Majesty! I have a new tax: whoever sneezes must pay! I bring the pepper. The tax brings you {gold} gold, but your people will be less happy. May I?',
        again: 'You owe gold again! I have a new tax: whoever sneezes must pay! I bring the pepper. The tax brings you {gold} gold, but your people have just paid, so they will be angry. May I?',
        thanks: 'Bless you all! One coin each, please.', sorry: 'What a pity. Now I have so much pepper.',
      },
      {
        words: 'You owe gold, Your Majesty! I collect the taxes. My letter asks your people for {gold} gold, all for you. But they will be less happy. May I send it?',
        again: 'You owe gold again! I collect the taxes. My letter asks your people for {gold} gold, all for you. But they have just paid, so they will be angry. May I send it?',
        thanks: 'I drew a flower on the letter. Maybe that helps.', sorry: 'Then I send only the flower.',
      },
      {
        words: 'You owe gold, Your Majesty! Sitting in the shade is still free! I want a tax on it. It brings you {gold} gold, but your people will be less happy. Shall I collect it?',
        again: 'You owe gold again! Sitting in the shade is still free! I want a tax on it. It brings you {gold} gold, but your people have just paid, so they will be angry. Shall I collect it?',
        thanks: 'I measure the shade in the evening. It is longer then.', sorry: 'Then I will lie in the shade, too. It is free!',
      },
      {
        words: 'You owe gold, Your Majesty! Your people look out of the window for free! I want a tax on it. It brings you {gold} gold, but they will be less happy. Shall I collect it?',
        again: 'You owe gold again! Your people look out of the window for free! I want a tax on it. It brings you {gold} gold, but they have just paid, so they will be angry. Shall I collect it?',
        thanks: 'One man closed his eyes. He does not want to pay.', sorry: 'Then they can look for free. I will wave to them.',
      },
    ],
    forcedVisits: [
      { words: 'You owe too much, and nobody lends you anything now. So your people pay you {gold} gold, and they will be less happy. You have to say yes. Okay?', thanks: 'Very good. There was no other way.' },
      { words: 'You owe so much that I cannot count it on my fingers! A tax brings you {gold} gold, but your people will be less happy. You have to say yes. Okay?', thanks: 'See? That was easy.' },
      { words: 'You owe a lot of gold. A tax brings you {gold} gold, but your people will be less happy. You can say yes, or you can say yes. Do you say yes?', thanks: 'You took the first yes. Most kings do.' },
      { words: 'You owe gold to everybody. Even to the geese! A tax brings you {gold} gold, but your people will be less happy. You have to say yes. Okay?', thanks: 'The geese are calm again. The people are not.' },
      { words: 'You owe a lot of gold. So today your people pay you {gold} gold, and they will be less happy. You cannot say no. You can only nod. Do you nod?', thanks: 'That was a very nice nod! Thank you.' },
      { words: 'The word \'no\' is broken today. I checked it. A tax brings you {gold} gold, but your people will be less happy. So you have to say yes. Okay?', thanks: 'The word \'no\' will work again when you have more gold.' },
    ],
  },
  {
    id: 'angry-villagers', name: 'The Angry Villagers', rank: 'common', voice: { voice: 'gus', tone: -2 },
    // They want gold, and the bigger the kingdom, the more. A king who has nothing left only has to listen to them.
    visits: [
      { pays: 'gold', words: 'WE WANT MONEY! We are the angry villagers. Give us {price} gold! We wanted to say more, but the drum is too loud. Will you pay?', thanks: 'Hm. Good. We are still angry, but now we have money.', sorry: 'BOO! Play the drum louder! And we take some of your coins!' },
      { pays: 'gold', words: 'WE ARE SO ANGRY! We are the angry villagers. We are angry every day, and that is hard work! Give us {price} gold for it. Will you pay?', thanks: 'Good. We go home now. But we still look angry.', sorry: 'Then we shout for free, and we take the coins on the table!' },
      { pays: 'gold', words: 'OUR PITCHFORKS ARE SHARP! We are the angry villagers, and we want {price} gold. If not, we poke your most expensive things! Will you pay?', thanks: 'Fine! Then we only poke the hay.', sorry: 'Too late! We poked your purse, and gold fell out!' },
      { pays: 'gold', words: 'WE HAD A MEETING! All the angry villagers shouted! Give us {price} gold, and we hold the next meeting far away. Will you pay?', thanks: 'Good! Next time we shout behind the wall.', sorry: 'Then we meet here! And your gold pays for our soup!' },
      { pays: 'nothing', words: 'WE WANTED MONEY! We are the angry villagers. But you are even poorer than we are! Will you at least look sad?', thanks: 'He looks so sad! Good. Now we feel a little better.', sorry: 'Not even that! What is a king for?' },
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
    gold: 'You can only borrow {most} gold. This needs {needed} in your purse.',
    goldInDebt: 'You can borrow {most} gold. You already owe {debt}.',
    bread: 'Nobody lends that much bread. First you need more of your own.',
    wood: 'You can only borrow {most} wood. For this you need {needed} of your own.',
    woodInDebt: 'You can borrow {most} wood. You already owe {debt}.',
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
  // with bread for only a few more evenings, see breadWarning()
  lastSuppers: 'Bread for two more suppers.',
  lastSupper: 'Bread for one more supper.',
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
