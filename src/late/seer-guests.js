// Whom Blind Odile can see, see seer.js. Everybody asks for the same thing on every visit, but there are two truths: in the first
// one a yes is right, in the second one a no. With "hasTwin" somebody else comes in the second one, and
// after a no the evening comes so many days later as "waits" says. "change" is what a yes costs at once, "yes" and "no" are what the evening brings.
// "share" takes a part of what is there, but never more than "most".
const SEEN_GUESTS = {
  chest: {
    name: 'Thea Netley', rank: 'common', voice: { voice: 'tilda', tone: 0 }, change: { gold: -100 },
    words: 'My net brought up this chest, Your Majesty, and no key fits it. For 100 gold it is yours, closed as it is. Do you buy it?',
    thanks: 'Then it is yours, Your Majesty. I am curious, too!', sorry: 'Then I try my luck at the market.',
    truths: [
      {
        prophecy: 'There is salt on the lid, but under it shines the moon. / What the deep gives, do not throw back.',
        yes: { change: { gold: 400 }, line: 'The chest from the sea was full of pearls.' },
        no: { line: 'A merchant bought the chest from the sea. It was full of pearls.' },
      },
      {
        prophecy: 'The wave, too, only gives back / what it did not want itself.',
        yes: { line: 'There was nothing but wet sand in the chest from the sea.' },
        no: { line: 'A merchant bought the chest from the sea. It was full of wet sand.' },
      },
    ],
  },
  brother: {
    name: 'The Barefoot Prince', rank: 'common', voice: { voice: 'ben', tone: 0 }, change: { bread: -15 },
    words: 'I am your brother, Your Majesty! When we were small, I got lost in the forest. Give me something to eat and let me live with you. May I stay?',
    thanks: 'I knew that you would know me!', sorry: 'Then I go back to the forest.',
    truths: [
      {
        prophecy: 'Two children cried in one cradle, / and the second one finds his way home.',
        yes: { change: { people: 15, happiness: 6 }, line: 'He really is your brother. His whole village moved here with him.' },
        no: { change: { happiness: -5 }, line: 'He really was your brother. The people are sad that he had to go.' },
      },
      {
        prophecy: 'The cuckoo, too, says: I am your brother. / Then it throws the others out of the nest.',
        yes: { share: { gold: { part: 0.2, most: 200 } }, line: 'He was not your brother. In the night he left with a part of your gold.' },
        no: { line: 'He was in the next town, too, as the brother of the mayor there.' },
      },
    ],
  },
  // A trap: the water is always bad, however well she praises it. Both sentences say so.
  well: {
    name: 'Willa Waters', rank: 'common', voice: { voice: 'robin', tone: 3 }, change: { gold: -60 },
    words: 'I found a new spring in the forest, Your Majesty! Its water shines like glass and makes people strong. For 60 gold I bring it into the town. Shall I?',
    thanks: 'Tonight everybody can drink it, Your Majesty!', sorry: 'What a pity. I have never seen such clear water.',
    truths: [
      {
        prophecy: 'It shines like glass and sends many to bed. / Not every thirst is worth a drink.',
        yes: { change: { happiness: -8 }, share: { people: { part: 0.1, most: Infinity } }, line: 'The water of the new spring was poisoned. Many people died.', picture: 'seen-well-1' },
        no: { line: 'A deer drank from the new spring and died. The water was poisoned.', picture: 'seen-well-2' },
      },
      {
        prophecy: 'No bird sings where it comes from, / and no frog sits beside it.',
        yes: { change: { happiness: -8 }, share: { people: { part: 0.1, most: Infinity } }, line: 'The water of the new spring was poisoned. Many people died.', picture: 'seen-well-1' },
        no: { line: 'A deer drank from the new spring and died. The water was poisoned.', picture: 'seen-well-2' },
      },
    ],
  },
  gate: {
    name: 'Lorenz Lantern', rank: 'common', voice: { voice: 'shape', tone: 5 }, change: {},
    words: 'Tonight a caravan comes through the dark, Your Majesty. Leave the gate open until midnight, and it sleeps in your town. Will you leave it open?',
    thanks: 'I show them the way with my lantern.', sorry: 'Then they have to go on in the dark.',
    truths: [
      {
        prophecy: 'Bells ring in the dark, still far away. / Whoever sings on the road has nothing to hide.',
        yes: { change: { gold: 200, bread: 30 }, line: 'A caravan slept in your town and paid well for it.' },
        no: { line: 'A caravan stood at your closed gate and went on to the next town.' },
      },
      {
        prophecy: 'There are rags around the hooves of the horses. / Good news does not come so quietly.',
        yes: { share: { gold: { part: 0.2, most: 250 } }, line: 'It was no caravan. Robbers came through the open gate.' },
        no: { line: 'It was no caravan. Robbers turned back at your closed gate.' },
      },
    ],
  },
  horse: {
    name: 'Carla Bridle', rank: 'common', voice: { voice: 'robin', tone: 1 }, change: {},
    words: 'This white horse stood at your gate, Your Majesty, with a golden saddle and nobody on it. Shall we keep it and sell it?',
    thanks: 'I bring it to the stable, Your Majesty.', sorry: 'Then I let it run home.',
    truths: [
      {
        prophecy: 'The saddle is empty and stays empty. / Nobody rides after it.',
        yes: { change: { gold: 300 }, line: 'Nobody has asked for the white horse. It was sold for a lot of gold.' },
        no: { line: 'The white horse had no master any more. Another town sold it.' },
      },
      {
        prophecy: 'What comes without its master / has a hundred riders behind it.',
        yes: { share: { gold: { part: 0.25, most: 250 } }, line: 'A duke came with a hundred riders for his horse, and you had to pay.' },
        no: { change: { gold: 100 }, line: 'The horse ran home. Its duke sent you gold as a thank-you.' },
      },
    ],
  },
  prisoner: {
    name: 'Lazar Ironfoot', rank: 'common', voice: { voice: 'gus', tone: -2 }, change: {},
    words: 'I ran away from the prison of the next town, Your Majesty, but I have done nothing wrong! Will you hide me here?',
    thanks: 'You will not regret it, Your Majesty!', sorry: 'Then I must run on.',
    truths: [
      {
        prophecy: 'There is iron on his foot, / but his hands are clean.',
        yes: { change: { people: 10, gold: 100 }, line: 'He was innocent. His family brought gold and stays in your town.' },
        no: { change: { happiness: -5 }, line: 'He was innocent, and they caught him again. The people are sad.' },
      },
      {
        prophecy: 'The chain knows very well / why it is closed.',
        yes: { change: { bread: -30 }, share: { gold: { part: 0.15, most: 150 } }, line: 'He was a thief. In the night he took gold and bread with him.' },
        no: { change: { gold: 100 }, line: 'He was a thief. The next town caught him and sent you a reward.' },
      },
    ],
  },
  // Two ladies who look nearly the same: only the first one was really sent by the queen, the other one brings poison.
  cup: {
    name: 'Lady Cornelia', rank: 'noble', voice: { voice: 'queen', tone: 1 }, change: {}, hasTwin: true,
    words: 'The queen of the north sends you this golden cup, Your Majesty. Let us drink from it together, to peace! Do you drink?',
    thanks: 'To your health, Your Majesty!', sorry: 'I will tell my queen, Your Majesty.',
    truths: [
      {
        prophecy: 'She comes from a cold land with a warm heart. / Whoever drinks with her drinks with a friend.',
        yes: { change: { gold: 200, happiness: 6 }, line: 'The queen of the north is your friend now and sent you gold.' },
        no: { line: 'The drink was good. The queen of the north found another friend.' },
      },
      {
        prophecy: 'Outside it is gold, inside it is bitter. / Even the fly keeps away from it.',
        yes: { change: { gold: -100, happiness: -8 }, line: 'There was poison in the cup. The doctor saved you, but he was expensive.' },
        no: { line: 'The drink was poured out, and the grass turned black. It was poison.' },
      },
    ],
  },
  oak: {
    name: 'Thomas Oakley', rank: 'common', voice: { voice: 'bear', tone: 1 }, change: {},
    words: 'The oldest oak of the forest is leaning, Your Majesty. If I cut it down today, you have a lot of wood. Shall I?',
    thanks: 'Then I sharpen my axe, Your Majesty.', sorry: 'Then I leave the old one alone.',
    truths: [
      {
        prophecy: 'The old one is hollow inside. / Nobody cries when he falls.',
        yes: { change: { wood: 50 }, line: 'The old oak was hollow, but it still gave a lot of wood.' },
        no: { line: 'The hollow oak fell in the night, and the wind took its wood into the river.' },
      },
      {
        prophecy: 'Whoever lifts the axe against the old one / hears a whole village cry.',
        yes: { change: { wood: 50, happiness: -16 }, line: 'All the people got married under this oak. They are very sad.' },
        no: { change: { happiness: 5 }, line: 'The people danced under the old oak and thank you that it stands.' },
      },
    ],
  },
  // Whoever waits hears nothing on the same evening: the whole harvest is told one day later.
  field: {
    waits: 1,
    name: 'Kate Scythe', rank: 'common', voice: { voice: 'robin', tone: 0 }, change: {},
    words: 'The wheat is only half ripe, Your Majesty. If we cut it today, we get half of it. If we wait one more day, we get it all. Shall we cut it today?',
    thanks: 'Everybody to the field, quickly!', sorry: 'Then we wait until the morning.',
    truths: [
      {
        prophecy: 'White stones fall from the sky, / and nobody has thrown them.',
        yes: { change: { bread: 45 }, line: 'In the night there was hail, but half of the wheat was already in the barn.' },
        no: { line: 'In the night the hail beat down all the wheat.' },
      },
      {
        prophecy: 'The sun stays for supper. / Whoever can wait carries full sacks.',
        yes: { change: { bread: 45 }, line: 'The wheat is in the barn, but one day later it would have been twice as much.' },
        no: { change: { bread: 90 }, line: 'The sun was shining, and the whole wheat is in the barn.' },
      },
    ],
  },
  // Two men with a cart who look nearly the same: the bread of the first one is good, that of the other one never is.
  bread: {
    name: 'Ignatius Gift', rank: 'common', voice: { voice: 'gus', tone: 3 }, change: {}, hasTwin: true,
    words: 'A whole cart of bread, Your Majesty, and I do not want anything for it! At home nobody needs it any more. Do you take it?',
    thanks: 'Enjoy it, Your Majesty! I must go home.', sorry: 'Then I go on with my cart.',
    truths: [
      {
        prophecy: 'Whoever gives for nothing does not always cheat. / Some people simply have too much.',
        yes: { change: { bread: 70 }, line: 'The cart of bread was a real present, and the bread is good.' },
        no: { line: 'The bread was good. Now the next town eats it.' },
      },
      {
        prophecy: 'It is green in the meadow, / but it is green under the crust, too.',
        yes: { change: { happiness: -10, bread: -15 }, line: 'The bread was mouldy. Many people have a bad stomach.' },
        no: { line: 'The bread was mouldy. In the next town everybody has a bad stomach.' },
      },
    ],
  },
};

// Only what can be read, for the translations.
function textsOfSeenGuest({ name, words, thanks, sorry, truths }) {
  const told = truths.map(({ prophecy, yes, no }) => ({ prophecy, yes: yes.line, no: no.line }));
  return { name, words, thanks, sorry, truths: told };
}
