function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = path;
    script.addEventListener('load', resolve);
    script.addEventListener('error', reject);
    document.body.append(script);
  });
}

// Without one of its scripts the game does not begin, see lost-parts.js.
const isPageComplete = lostParts.length === 0;

// Asked as early as possible. Until there is an answer nothing in the game can be pressed.
const playGate = isPageComplete ? new PlayGate(document.querySelector('.stage')) : null;
const whoPlays = playGate?.pass();

// Begins the game as soon as today's guests are known, see day-plan.js. So nobody in the hall has to be swapped later.
// Signing in comes last, because it needs the kingdom that main.js has opened.
async function beginGame() {
  if (DayPlan.hasServer) await dayPlanOpened;
  try {
    await loadScript('src/main.js');
    await loadScript('src/account.js');
  } catch {
    askToLoadAgain();
  }
}

// A page can stay open for days. On a new date it begins again from what was saved, so that the guests of this date come
// before anybody has been seen. Nothing happens when the kingdom could not be saved or the page could not be loaded.
const openedOn = isPageComplete ? localDate() : null;
function lookForNewDate() {
  const isNewDate = localDate() !== openedOn;
  const isSaved = kingdomSave.text !== null && !kingdomSave.isOff;
  const canLoad = DayPlan.hasServer && navigator.onLine;
  if (!document.hidden && isNewDate && isSaved && canLoad) location.reload();
}

if (isPageComplete) {
  document.addEventListener('visibilitychange', lookForNewDate);
  beginGame();
}
