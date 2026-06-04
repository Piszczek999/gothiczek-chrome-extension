Ext.automation = {
  lastActivity: null,
  lastMonsterId: null,
  lastAreaId: "okolice",
  arenaActive: false,

  async init() {
    Ext.automation.loop();
    setInterval(Ext.automation.autoJoinWar, 300_000);
    socket.on("arena_finished", Ext.automation.onArenaFinished);
  },

  async loop() {
    Ext.automation.autoArena();
    Ext.automation.autoCampBoss();
    Ext.automation.autoFarm();
    Ext.automation.autoRob();
    Ext.automation.autoBurglary();

    setTimeout(Ext.automation.loop, 5000);
    // 5 minutes
  },

  async autoArena() {
    const arenaState = App.state.character.arenaState;
    if (!arenaState || arenaState.active) return;

    const activity = App.state.character.activity;
    if (activity?.type === "brewing") return;

    if ((arenaState.cooldownUntil || 0) < Date.now()) {
      Ext.automation.arenaActive = true;

      Ext.automation.lastActivity =
        activity?.type || (App.state.inMine ? "mining" : "");
      if (Ext.automation.lastActivity === "hunting")
        Ext.automation.lastMonsterId = activity.monsterId;

      if (Ext.automation.lastActivity === "foraging")
        Ext.automation.lastAreaId = activity.areaId;

      const res = await fetch("/api/game/arena/enter", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();

      App.state.character.arenaState = data.arenaState;
      App.state.character.arenaState.active = true;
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
    if (App.state.farmOwned === false) return;

    if (
      !farmPlots ||
      farmPlots.some((p) => p.growthDuration + p.plantedAt < Date.now())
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

  async autoJoinWar() {
    const res = await fetch("/api/war/state", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok) {
      container.innerHTML =
        '<div class="panel-box"><div class="panel-box-body" style="color:#e05555">Błąd ładowania.</div></div>';
      return;
    }
    const data = await res.json();
    App.state.warData = data;

    var wars = data?.wars ?? [];
    wars.forEach(async (war) => {
      if (
        (war.status === "active" || war.status === "countdown") &&
        !war.iAmJoined
      ) {
        await fetch("/api/war/join", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ warId: war.id }),
        });

        await fetch("/api/war/style", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ warId: war.id, style: "balanced" }),
        });
      }
    });
  },

  async autoRob() {
    if (!App.state.character.skills?.kieszonkowiec) return;

    if (App.state.character.robCooldownUntil < Date.now()) {
      const res = await fetch("/api/game/thieves-guild", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });
      const data = await res.json();

      const targetId =
        data.targets.find((t) => t.campId !== "new")?.userId ||
        data.targets[0].userId;

      await App._doRob(targetId, "targetName");
    }
  },

  async autoBurglary() {
    if (!App.state.character.skills?.otwieranie_zamkow) return;

    if (App.state.character.burglaryCooldownUntil < Date.now()) {
      await App._doBurglary();
    }
  },

  onArenaFinished() {
    Ext.automation.arenaActive = false;
    if (!Ext.automation.lastActivity) return;
    switch (Ext.automation.lastActivity) {
      case "foraging":
        App.doStartForaging(Ext.automation.lastAreaId);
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
