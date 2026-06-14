class FarmAutomationSystem {
  constructor() {
    this.farmTimer = null;
  }

  init() {
    if (App.state.farmOwned) this.scheduleFarm();
  }

  scheduleFarm() {
    clearTimeout(this.farmTimer);

    const plots = App.state.farmPlots;

    const nextHarvestAt = Math.min(
      ...plots
        .filter((p) => p.state === "growing")
        .map((p) => p.plantedAt + p.growthDuration),
    );

    const hasSeeds = App.state.character.inventory.some(
      (item) => item.itemId in App.SEED_DEFINITIONS,
    );

    const isHarvestable = plots.some((p) => p.state === "ready");
    const isEmpty = plots.some((p) => p.state === "empty");
    const isPlantable = hasSeeds && isEmpty;

    let delay = 5 * MINUTE;

    if (isPlantable || isHarvestable) {
      delay = 0;
    } else if (isEmpty && !hasSeeds) {
      delay =
        Math.min(5 * MINUTE, Math.max(0, nextHarvestAt - Date.now())) + SECOND;
    } else {
      delay = Math.max(0, nextHarvestAt - Date.now());
    }

    log(`scheduleFarm: for ${formatTime(delay)}`);

    this.farmTimer = setTimeout(
      () => this.autoFarm().catch(console.error),
      delay,
    );
  }

  async autoFarm() {
    try {
      await fetchFarm();

      const plots = App.state.farmPlots;

      if (plots.some((p) => p.state === "ready")) {
        log("autoFarm: harvest all");
        await App.harvestAll();
      }

      const SEED_PRIORITY = [
        "nasiona_jagod",
        "nasiona_bagiennego_ziela",
        "nasiona_czarnego_ziela",
      ];

      const seeds = App.state.character.inventory
        .filter((item) => item.itemId in App.SEED_DEFINITIONS)
        .map((item) => ({ ...item }))
        .sort(
          (a, b) =>
            SEED_PRIORITY.indexOf(a.itemId) - SEED_PRIORITY.indexOf(b.itemId),
        );

      for (let i = 0; i < plots.length && seeds.length; i++) {
        if (plots[i].state !== "empty") continue;

        log("autoFarm: plant", seeds[0].itemId);
        await App.confirmSow(seeds[0].itemId, i);

        seeds[0].quantity -= 1;
        if (seeds[0].quantity <= 0) seeds.shift();
      }
    } finally {
      this.scheduleFarm();
    }
  }
}
