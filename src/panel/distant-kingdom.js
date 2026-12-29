// The admin panel while the server counts: it shows what the server says about the kingdom and sends only the names of the changes. What
// they do stands in kingdom.js, and lib/kingdom/panel-on-server.js runs it there. The hall shows them when the window is closed, because
// then the page begins again.
const PANEL_PATH = '/api/admin/kingdom';

class DistantPanelKingdom extends PanelKingdom {
  constructor({ messenger, ...parts }) {
    super(parts);
    this.messenger = messenger;
    this.view = null; // what usePanel() in lib/panel.mjs has returned
    this.commands = [];
  }

  // ---- the way to the server, behind whatever the game has sent before
  open() {
    return this.ask({});
  }

  ask(message) {
    const { messenger } = this;
    return messenger.inLine(async () => {
      const { status, body } = await messenger.ask({ turn: messenger.turn, ...message }, PANEL_PATH);
      if (status === 409) location.reload(); // another window has played on
      if (status !== 200) throw new Error(body?.error ?? 'no answer');
      this.view = body;
      messenger.turn = body.turn;
      album.open({ album: body.album });
    });
  }

  // "run" calls the methods below, and all that they have noted goes at once.
  async change(run) {
    this.commands = [];
    run();
    const { commands } = this;
    if (commands.length === 0) return;
    this.hasNewThings = true; // also when the answer gets lost: the server may have done it
    await this.ask({ commands });
  }

  async putBack() {
    await this.ask({ isBack: true });
    location.reload();
  }

  async showChanges() {
    if (!this.hasNewThings) return;
    await this.messenger.last;
    location.reload();
  }

  // ---- what the window shows
  get day() {
    return this.view.day;
  }

  get panelChanges() {
    return this.view.panelChanges;
  }

  get copy() {
    return this.view.copy;
  }

  get speaker() {
    const { speaker } = this.view;
    return speaker && { id: speaker };
  }

  get nextRequest() {
    return this.view.next;
  }

  get isNextTomorrow() {
    return this.view.next.isTomorrow;
  }

  amounts() {
    return this.view.stock;
  }

  yesCountOf(id) {
    return this.view.yesCounts[id] ?? 0;
  }

  nextVisitOf(id) {
    return this.view.nextVisits[id] ?? 0;
  }

  // ---- the changes
  setGood(key, amount) {
    this.commands.push(['setGood', key, amount]);
  }

  setDay(day) {
    this.commands.push(['setDay', day]);
  }

  switchThing({ guest, visit }, isOn) {
    this.commands.push(['switchThing', guest, visit, isOn]);
  }

  setFace(id, isMet) {
    this.commands.push(['setFace', id, isMet]);
  }

  setSeal(id, isGiven) {
    this.commands.push(['setSeal', id, isGiven]);
  }

  callNext(id, index) {
    this.commands.push(['callNext', id, index]);
  }
}
