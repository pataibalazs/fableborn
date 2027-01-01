// Long missions, which the king calls deals, and how he gets rid of them. He ends one in the room of the deals (deals/place.js),
// and it rests at once. The next guest is the one who runs it: angry, and with the same paper to sign once more. After a yes it
// goes on as before. After a no it is over. Nobody takes anything for it, and its owner can come with a new one on another day.
const STOP_VISIT = 'stop-';
const MISSION_MOODS = { stopped: { happiness: -1 }, goesOn: { happiness: -1 } };

// Who only comes with his offer when there is power and everything else for it, see findsNoRoom() in audience.js.
const WAITS_FOR_ROOM = ['zark-muckerberg'];

const MISSION_WORDS = {
  'telon-pusk': {
    voice: { voice: 'basil', tone: -1 },
    stop: { words: 'You turned off my data center, my barn full of thinking boxes! Nobody does that to me! Sign here, and it hums again. Then I pay you every evening. Will you sign?', thanks: 'I knew it! It hums again. It is so happy!', sorry: 'Fine. FINE. Then I hum alone. Hmmmmm.' },
  },
  'shady-sid': {
    voice: { voice: 'shape', tone: 4 },
    stop: { words: 'Psst! Somebody closed my secret market. That was a mistake, right? Sign here, and I open it again. Then you get gold every evening. Deal?', thanks: 'Good king. My market opens again tonight.', sorry: 'Hm. Sleep well. I know where your window is.' },
  },
  'professor-oops': {
    voice: { voice: 'ambrose', tone: -1 },
    stop: { words: 'You switched it off? It was smarter than everybody in this hall. Sign it again. I left my coffee for this.', thanks: 'Of course it stays on. Why did you wake me up?', sorry: 'There. It is off. My coffee is cold now, too.' },
  },
  'adam-wondra': {
    voice: { voice: 'woody', tone: 2 },
    stop: { words: 'You closed my bar?! There are still people on the climbing wall, Your Majesty! Will you sign again?', thanks: 'Good! Come and climb with us, Your Majesty!', sorry: 'Fine. I tell them. They will come down one by one.' },
  },
  'barnaby-bugg': {
    voice: { voice: 'ambrose', tone: 4 },
    stop: { words: 'You closed the museum?! Four thousand beetles are crying, Your Majesty! Horst, too! Will you sign again?', thanks: 'The beetles are clapping! It sounds like rain.', sorry: 'Then I let the beetles out. Please lift your feet!' },
  },
  'cole-digwell': {
    voice: { voice: 'gus', tone: -2 },
    stop: { words: 'You closed my mine, Your Majesty! There is still so much gold in the hill! Sign here, and we go in again. Then I bring you gold every evening. Will you sign?', thanks: 'Good! We take our lamps and go in again.', sorry: 'Then we close the way in. The hill keeps its gold.' },
  },
  'zark-muckerberg': {
    voice: { voice: 'ben', tone: 1 },
    stop: { words: 'You left my network?! Nobody leaves, Your Majesty! You only have to read nine hundred pages. Do you come back?', thanks: 'I knew that you would stay. I always know.', sorry: 'Then all the villages hear bad things about your people!' },
  },
  'sven-sweatson': {
    voice: { voice: 'bear', tone: 2 },
    stop: { words: 'You put out my fire, Your Majesty? Eleven people are still sitting in there and want to sweat! Sign here, and it gets hot again. Yes?', thanks: 'Good! More water on the stones. Sssss!', sorry: 'Then I open the door. Now everybody is cold.' },
  },
  'baron-bubbles': {
    voice: { voice: 'basil', tone: 4 },
    stop: { words: 'You pulled out the plug, Your Majesty! The water is gone, and forty people are sitting there with soap on their heads! Shall I fill it again?', thanks: 'Here comes the water! Close your eyes!', sorry: 'Then they go home with the soap on. It will rain soon.' },
  },
  'al-liance': {
    voice: { voice: 'robin', tone: -2 },
    stop: { words: 'You sent my friends home, Your Majesty! They came from so far away! Shall they come again with their presents?', thanks: 'Wonderful! They were all still waiting at the door.', sorry: 'Then I say goodbye to them for you.' },
  },
  'doctor-downside': {
    voice: { voice: 'ambrose', tone: 5 },
    stop: { words: 'You switched my machine off, Your Majesty! Everything fell down, even my mother! Shall I switch it on again, and you pay every evening?', thanks: 'Very good! My mother is floating again, too.', sorry: 'Watch your head! Here comes the soup.' },
  },
};

// Some deals need so much power that they cannot run beside those of the other side. Whoever signs one of them cuts off the others
// at once. Their owners come on the next morning, angry, and want to sign again; that is a conflict once more.
const POWER_SIDES = [['telon-pusk', 'zark-muckerberg'], ['sven-sweatson', 'baron-bubbles']];
const POWER_VISIT = 'power-';
const POWER_WORDS = {
  'telon-pusk': { words: 'You took my power, Your Majesty! My boxes were just thinking about the whole universe. And now? Dark! Only because some people want to sit around and be warm! // Sign here, and my data center hums again, and I pay you every evening. Then the others will be cold. Will you sign?', thanks: 'Ha! It hums again! Tell them to buy a sweater.', sorry: 'Then I go to the moon. Nobody is warm there!' },
  'zark-muckerberg': { words: 'You switched off my network, Your Majesty! The pictures were gone, and people had to talk to each other! Only because somebody wants to be warm! // Sign here, and everybody can look at everybody again. I pay you every evening, and the others will be cold. Will you sign?', thanks: 'Good. I missed them. I still saw them, of course.', sorry: 'Then I write letters to all the villages. Nothing good about your people!' },
  'sven-sweatson': { words: 'It is COLD in my sauna, Your Majesty! Eleven people sit there in their towels, and I can hear their teeth. You gave our power to boxes with wires! // Sign here, and I make it hot again, and I pay you every evening. Then the boxes stay dark. Will you sign?', thanks: 'Good! Uncle Olaf is thawing already.', sorry: 'Then I sweat alone. I am so angry, it works.' },
  'baron-bubbles': { words: 'My bath is ICE, Your Majesty! The duck is stuck in it! You gave our power to boxes with wires! // Sign here, and the water gets warm again, and everybody is happy. Then the boxes stay dark. Will you sign?', thanks: 'The duck is free! It says thank you.', sorry: 'Then we skate on it. The duck goes first.' },
};

const isAboutMission = ({ id }) => id.startsWith(STOP_VISIT) || id.startsWith(POWER_VISIT);
const missionGuestOf = ({ id }) => id.replace(STOP_VISIT, '').replace(POWER_VISIT, '');

// Whose deal a yes to this request would start or start again; undefined when it is about none.
function dealSignedBy(request) {
  if (isAboutMission(request)) return missionGuestOf(request);
  return request.mission ? request.id : undefined;
}

// Who cannot have a deal while this one has.
function rivalsInPower(guestId) {
  const others = POWER_SIDES.filter((side) => !side.includes(guestId));
  const needsPower = others.length < POWER_SIDES.length;
  return needsPower ? others.flat() : [];
}

// The yes to somebody who has come back angry because of the power: then the others do not come back as well, or it would never end.
const endsRivalsQuietly = ({ id }) => id.startsWith(POWER_VISIT);

// They stand beside the tax collector and the angry villagers: nobody plans them.
function addMissionVisitor(id, { name, rank, voice, look, visit }) {
  REALM_VISITORS.push({ id, name, rank, voice, visits: [visit] });
  REALM_LOOKS[id] = look;
  IDS_OF_THE_REALM.add(id);
}

Object.entries(MISSION_WORDS).forEach(([guestId, { voice, stop }]) => {
  const { name, rank } = TODAYS_CAST.get(guestId);
  const owner = { name, rank, voice, look: TODAYS_LOOKS[guestId] };
  const said = spokenWords(stop.words);
  Object.assign(stop, said);
  addMissionVisitor(`${STOP_VISIT}${guestId}`, { ...owner, visit: stop });
  const power = POWER_WORDS[guestId];
  if (!power) return;
  const saidAboutPower = spokenWords(power.words);
  Object.assign(power, saidAboutPower);
  addMissionVisitor(`${POWER_VISIT}${guestId}`, { ...owner, visit: power });
});

// What somebody says who comes about a mission.
function missionRequest(request) {
  const { stopped, goesOn } = MISSION_MOODS;
  return { ...request, change: { ...goesOn }, changeIfRefused: { ...stopped } };
}
