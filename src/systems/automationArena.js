class ArenaAutomationSystem {
  constructor() {
    this.arenaTimer = null;
    this.preArenaActivity = null;
    this.preArenaForagingAreaId = null;
    this.preArenaMonsterId = null;
  }

  init() {
    this.scheduleArena();

    socket.on("arena_finished", () => this.onArenaFinished());
  }

  scheduleArena() {
    clearTimeout(this.arenaTimer);

    const { arenaState } = App.state.character;
    if (!arenaState || arenaState.active) {
      setTimeout(() => this.scheduleArena(), 10 * SECOND);
      return;
    }
    const delay =
      Math.max(0, (arenaState?.cooldownUntil ?? 0) - Date.now()) + SECOND;

    log(`scheduleArena: for ${formatTime(delay)}`);

    this.arenaTimer = setTimeout(
      () => this.autoArena().catch(console.error),
      delay,
    );
  }

  async autoArena() {
    try {
      const { arenaState, activity, inExpedition } = App.state.character;

      if (
        !arenaState ||
        arenaState.active ||
        activity?.type in ["brewing", "cooking"] ||
        inExpedition
      )
        return;

      const prevActivity = activity?.type || (App.state.inMine ? "mining" : "");

      this.preArenaActivity = prevActivity;

      if (prevActivity === "hunting") {
        this.preArenaMonsterId = activity.monsterId;
      }

      if (prevActivity === "foraging") {
        this.preArenaForagingAreaId = activity.areaId;
      }

      await ext.automation.stopActivity();
      App.showSection("arena");

      log("autoArena: enter arena");
      await App.enterArena();

      App.renderActivityDisplay();
    } finally {
      this.scheduleArena();
    }
  }

  async onArenaFinished() {
    log("onArenaFinished");
    await ext.automation.startActivity(this.preArenaActivity);
    this.preArenaActivity = null;
    this.preArenaForagingAreaId = null;
    this.preArenaMonsterId = null;
  }
}
