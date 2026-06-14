class AutomationSystem {
  constructor() {
    this.arena = new ArenaAutomationSystem();
    this.farm = new FarmAutomationSystem();
    this.thieves = new ThievesAutomationSystem();
    this.camp = new CampAutomationSystem();
  }
  // ─────────────────────────────────────────────

  init() {
    this.arena.init();
    this.farm.init();
    this.thieves.init();
    this.camp.init();

    socket.on("weather_update", (data) => this.onWeatherUpdate(data));
  }

  async onWeatherUpdate(data) {
    const { activity, arenaState, inExpedition } = App.state.character;
    if (
      !arenaState ||
      arenaState.active ||
      activity?.type in ["brewing", "cooking"] ||
      inExpedition
    ) {
      setTimeout(() => this.onWeatherUpdate(data), SECOND);
      return;
    }
    log("onWeatherUpdate: new weather:", data.effect.type);

    const { value, type } = data.effect;
    const map = {
      forage_exp: "foraging",
      hunt_speed: "hunting",
      fish_catch_pct: "fishing",
      mine_yield_pct: "mining",
    };

    const targetActivity = map[type] ?? "foraging";
    if (targetActivity && targetActivity !== activity?.type) {
      await this.stopActivity();
      await this.startActivity(targetActivity);
    }
  }

  async startActivity(activity) {
    log("startActivity:", activity);
    const map = {
      foraging: async () =>
        await App.doStartForaging(
          this.arena.preArenaForagingAreaId ??
            App.FORAGING_AREAS.filter(
              (a) => a.levelReq <= App.state.character.foragingLevel,
            ).reduce(
              (best, a) => (!best || a.levelReq > best.levelReq ? a : best),
              null,
            )?.id ??
            "okolice",
          false,
        ),
      hunting: async () =>
        await App.doStartHunt(
          this.arena.preArenaMonsterId ?? ext.hunt.sortedMonsters[0].id,
          false,
        ),
      fishing: async () => await App.doStartFishing(false, false),
      mining: async () =>
        await App.doStartMining(
          App.MINING_AREAS.filter(
            (a) => a.levelReq <= App.state.character.miningLevel,
          ).reduce(
            (best, a) => (!best || a.levelReq > best.levelReq ? a : best),
            null,
          )?.id ?? "main",
        ),
    };

    const fn = map[activity];
    if (fn) await fn();
    else {
      error("startActivity: unknown activity", activity);
    }
  }

  async stopActivity(force = false) {
    const { activity } = App.state.character;
    if (!activity || !activity.type) return;

    log("stopActivity:", activity.type);

    const map = {
      foraging: async () => await App.stopForaging(),
      hunting: async () => await App.stopHunt(),
      guard: async () => await App.stopGuard(),
      fishing: async () => await App.stopFishing(),
      mining: async () => await App.stopMining(),
      cooking: async () => await App.stopCooking(),
    };

    const fn = map[activity.type];
    if (fn) await fn();
    else {
      error("stopActivity: unknown activity", activity.type);
    }
  }
}
