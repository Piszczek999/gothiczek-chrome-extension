Ext.automation = {
  lastActivity: null,
  lastMonsterId: null,

  async init() {
    Ext.automation.loop();

    hookFunctionn(
      App,
      "onArenaBattleResult",
      Ext.automation.onArenaBattleResult,
    );
  },

  async loop() {
    Ext.automation.autoArena();
    Ext.automation.autoCampBoss();
    Ext.automation.autoFarm();
    setTimeout(Ext.automation.loop, 5000);
  },

  async autoArena() {
    const arenaState = App.state.character.arenaState;
    if (arenaState && arenaState.active) return;

    const activity = App.state.character.activity;
    if (activity?.type === "brewing") return;

    if ((arenaState?.cooldownUntil || 0) < Date.now()) {
      Ext.automation.lastActivity =
        activity?.type || (App.state.inMine ? "mining" : "");
      if (Ext.automation.lastActivity === "hunting")
        Ext.automation.lastMonsterId = activity.monsterId;

      const res = await fetch("/api/game/arena/enter", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();

      App.state.character.arenaState = data.arenaState;
      App.state.character.activity = { type: null };

      App.renderActivityDisplay();
      App.showSection("arena");
    }
  },

  async autoCampBoss() {
    const monstrumData = App.state.monstrumData?.[App.state.myCampId];
    if (!monstrumData) return;

    const isSpawned = !!monstrumData.spawnedAt;
    const alreadyIn = (monstrumData.participants || []).some(
      (p) => p.userId === App.state.character.userId,
    );
    if (isSpawned && !alreadyIn) await App.campJoinFight();
  },

  async autoFarm() {
    const farmPlots = App.state.farmPlots;
    if (
      App.state.farmOwned !== false &&
      (!farmPlots ||
        farmPlots.some((p) => p.growthDuration + p.plantedAt < Date.now()))
    ) {
      await Ext.fetchFarm();
    }

    //auto harvest
    if (farmPlots.some((p) => p.state === "ready")) await App.harvestAll();

    // auto seed
    let seeds = App.state.character.inventory.filter(
      (item) => item.itemId in App.SEED_DEFINITIONS,
    );
    for (let i = 0; i < farmPlots.length; i++) {
      if (!seeds.length) break;

      if (farmPlots[i].state !== "empty") {
        continue;
      }

      await App.confirmSow(seeds[0].itemId, i);

      seeds[0].quantity -= 1;
      if (seeds[0].quantity <= 0) {
        seeds.shift();
      }
    }
  },

  onArenaBattleResult() {
    if (!Ext.automation.lastActivity) return;
    switch (Ext.automation.lastActivity) {
      case "foraging":
        App.doStartForaging();
        break;
      case "brewing":
        console.error("it shouldnt happen");
        break;
      case "mining":
        // todo start mining
        break;
      case "hunting":
        App.doStartHunt(Ext.automation.lastMonsterId);
        break;
      case "guard":
        App.doStartGuard();
        break;

      default:
        console.error("unknown activity");
        break;
    }
  },
};
