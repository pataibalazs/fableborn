function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = path;
    script.addEventListener('load', resolve);
    script.addEventListener('error', reject);
    document.body.append(script);
  });
}

// Asked as early as possible. Until there is an answer nothing in the game can be pressed.
const playGate = new PlayGate(document.querySelector('.stage'));
const whoPlays = playGate.pass();

// Whoever may play plays on the server, see distant-court.js. For everybody else the hall is only a picture behind the gate, and
// the page begins again when he has come in. On one's own computer without a server the game counts here.
async function openKingdom() {
  const who = await playGate.firstAnswer;
  const mayPlay = playGate.isWelcome(who);
  if (who?.isCountedHere && mayPlay && who.user) {
    await openDistantKingdom(playGate);
    return;
  }
  whoPlays.then((player) => { if (player?.isCountedHere && player.user) location.reload(); });
  if (DayPlan.hasServer) await dayPlanOpened;
}

// Begins the game as soon as today's guests are known, see day-plan.js. So nobody in the hall has to be swapped later.
// Signing in comes last, because it needs the kingdom that main.js has opened.
async function beginGame() {
  await openKingdom();
  await loadScript('src/main.js');
  await loadScript('src/account.js');
}

// A page can stay open for days. On a new date it begins again from what was saved, so that the guests of this date come
// before anybody has been seen. Nothing happens when the kingdom could not be saved or the page could not be loaded.
const openedOn = localDate();
function lookForNewDate() {
  const isNewDate = localDate() !== openedOn;
  const isSaved = kingdomSave.text !== null && !kingdomSave.isOff;
  const canLoad = DayPlan.hasServer && navigator.onLine;
  if (!document.hidden && isNewDate && isSaved && canLoad) location.reload();
}

document.addEventListener('visibilitychange', lookForNewDate);
beginGame();
