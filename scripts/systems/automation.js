Ext.automation = {
  arenaTimer: null,
  farmTimer: null,
  robTimer: null,
  burglaryTimer: null,

  init() {
    Ext.automation.scheduleArena();
    if (App.state.farmOwned) Ext.automation.scheduleFarm();
    if (App.state.character.skills?.kieszonkowiec) Ext.automation.scheduleRob();
    if (App.state.character.skills?.otwieranie_zamkow)
      Ext.automation.scheduleBurglary();

    socket.on("arena_finished", Ext.automation.onArenaFinished);
    socket.on("monstrum_update", Ext.automation.autoCampBoss);
    socket.on("war_update", Ext.automation.autoJoinWar);
  },

  scheduleArena(additionalDelay = 0) {
    clearTimeout(Ext.automation.arenaTimer);

    const { arenaState } = App.state.character;

    const delay = arenaState.active
      ? 10 * SECOND
      : Math.max(0, (arenaState?.cooldownUntil ?? 0) - Date.now());

    log("scheduleArena", delay + additionalDelay);

    Ext.automation.arenaTimer = setTimeout(
      () => Ext.automation.autoArena().catch(console.error),
      delay + additionalDelay,
    );
  },

  scheduleRob(additionalDelay = 0) {
    clearTimeout(Ext.automation.robTimer);

    const delay = Math.max(
      0,
      (App.state.character.robCooldownUntil ?? 0) - Date.now(),
    );

    log("scheduleRob", delay + additionalDelay);
    Ext.automation.robTimer = setTimeout(
      () => Ext.automation.autoRob().catch(console.error),
      delay + additionalDelay,
    );
  },

  scheduleBurglary(additionalDelay = 0) {
    clearTimeout(Ext.automation.burglaryTimer);

    const delay = Math.max(
      0,
      (App.state.character.burglaryCooldownUntil ?? 0) - Date.now(),
    );

    log("scheduleBurglary", delay + additionalDelay);

    Ext.automation.burglaryTimer = setTimeout(
      () => Ext.automation.autoBurglary().catch(console.error),
      delay + additionalDelay,
    );
  },

  scheduleFarm(additionalDelay = 0) {
    clearTimeout(Ext.automation.farmTimer);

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
      delay = Math.min(5 * MINUTE, Math.max(0, nextHarvestAt - Date.now()));
    } else {
      delay = Math.max(0, nextHarvestAt - Date.now());
    }

    log("scheduleFarm", delay + additionalDelay);
    console.log(App.state.farmPlots);

    Ext.automation.farmTimer = setTimeout(
      () => Ext.automation.autoFarm().catch(console.error),
      delay + additionalDelay,
    );
  },

  async autoArena() {
    try {
      const { arenaState, activity } = App.state.character;

      if (!arenaState || arenaState.active) return;
      if (activity?.type === "brewing") return;

      const cooldownLeft = (arenaState.cooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      const prevActivity = activity?.type || (App.state.inMine ? "mining" : "");
      Ext.automation.lastActivity = prevActivity;
      if (prevActivity === "hunting")
        Ext.automation.lastMonsterId = activity.monsterId;
      if (prevActivity === "foraging")
        Ext.automation.lastAreaId = activity.areaId;
      console.log("set lastActivity", prevActivity, activity.monsterId);

      App.showSection("arena");
      await App.enterArena();
      App.renderActivityDisplay();
    } finally {
      Ext.automation.scheduleArena(30 * SECOND);
    }
  },

  async autoRob() {
    try {
      if (!App.state.character.skills?.kieszonkowiec) return;

      const cooldownLeft =
        (App.state.character.robCooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      const res = await fetch("/api/game/thieves-guild", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;

      const data = await res.json();
      const target =
        data.targets?.find((t) => t.campId !== "new") ?? data.targets?.[0];
      if (!target) return;

      await App._doRob(target.userId, target.name ?? "targetName");
    } finally {
      Ext.automation.scheduleRob();
    }
  },

  async autoBurglary() {
    try {
      if (!App.state.character.skills?.otwieranie_zamkow) return;

      const cooldownLeft =
        (App.state.character.burglaryCooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      await App._doBurglary();
    } finally {
      Ext.automation.scheduleBurglary();
    }
  },

  async autoFarm() {
    try {
      await Ext.fetchFarm();

      const plots = App.state.farmPlots;
      if (plots.some((p) => p.state === "ready")) await App.harvestAll();

      const seeds = App.state.character.inventory
        .filter((item) => item.itemId in App.SEED_DEFINITIONS)
        .map((item) => ({ ...item })); // shallow copy to avoid mutating state

      for (let i = 0; i < plots.length && seeds.length; i++) {
        if (plots[i].state !== "empty") continue;

        await App.confirmSow(seeds[0].itemId, i);

        seeds[0].quantity -= 1;
        if (seeds[0].quantity <= 0) seeds.shift();
      }
    } finally {
      Ext.automation.scheduleFarm();
    }
  },

  async autoCampBoss() {
    const monstrumData = App.state.monstrumData?.[App.state.myCampId];
    if (!monstrumData?.spawnedAt) return;

    const alreadyIn = monstrumData.participants?.some(
      (p) => p.userId === App.state.character.userId,
    );
    if (!alreadyIn) await App.campJoinFight();
  },

  async autoJoinWar() {
    const res = await fetch("/api/war/state", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok) {
      console.warn("[autoJoinWar] failed to load war state:", res.status);
      return;
    }

    const data = await res.json();
    App.state.warData = data;

    const wars = data?.wars ?? [];
    const joinable = wars.filter(
      (w) =>
        (w.status === "active" || w.status === "countdown") && !w.iAmJoined,
    );

    await Promise.allSettled(
      joinable.map(async (war) => {
        const joinRes = await fetch("/api/war/join", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ warId: war.id }),
        });
        if (!joinRes.ok) {
          console.warn(
            "[autoJoinWar] join failed for war",
            war.id,
            joinRes.status,
          );
          return;
        }

        await fetch("/api/war/style", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ warId: war.id, style: "balanced" }),
        });
      }),
    );
  },

  onArenaFinished() {
    const { lastActivity, lastAreaId, lastMonsterId } = Ext.automation;
    console.log("lastActivity:", lastActivity, lastMonsterId);
    if (!lastActivity) return;

    const resumeMap = {
      foraging: () => App.doStartForaging(lastAreaId),
      hunting: () => App.doStartHunt(lastMonsterId),
      guard: () => App.doStartGuard(),
      mining: () => {
        /* TODO: implement mining resume */
      },
      brewing: () =>
        console.error("[onArenaFinished] brewing should not reach here"),
    };

    const resume = resumeMap[lastActivity];
    if (resume) resume();
    else console.error("[onArenaFinished] unknown activity:", lastActivity);
  },
};

function log(name, delay) {
  const totalSeconds = Math.floor(delay / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const duration = [
    hours > 0 ? `${hours}h` : null,
    `${minutes}m`,
    `${seconds}s`,
  ]
    .filter(Boolean)
    .join(" ");

  console.log(name, "at", new Date().toLocaleTimeString(), "for", duration);
}
