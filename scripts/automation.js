Ext.automation = {
  lastActivity: null,
  lastMonsterId: null,
  lastAreaId: "okolice",
  _farmFetching: false,

  init() {
    Ext.automation._scheduleLoop();
    setInterval(Ext.automation.autoJoinWar, 300_000);
    socket.on("arena_finished", Ext.automation.onArenaFinished);
  },

  _scheduleLoop() {
    setTimeout(async () => {
      try {
        await Promise.allSettled([
          Ext.automation.autoArena(),
          Ext.automation.autoCampBoss(),
          Ext.automation.autoFarm(),
          Ext.automation.autoRob(),
          Ext.automation.autoBurglary(),
        ]);
      } catch (err) {
        console.error("[automation] loop error:", err);
      } finally {
        Ext.automation._scheduleLoop();
      }
    }, 5000);
  },

  async autoArena() {
    const { arenaState, activity } = App.state.character;
    if (!arenaState || arenaState.active) return;
    if (activity?.type === "brewing") return;
    if ((arenaState.cooldownUntil ?? 0) >= Date.now()) return;
    App.state.character.arenaState.active = true;

    const prevActivity = activity?.type || (App.state.inMine ? "mining" : "");
    Ext.automation.lastActivity = prevActivity;
    if (prevActivity === "hunting")
      Ext.automation.lastMonsterId = activity.monsterId;
    if (prevActivity === "foraging")
      Ext.automation.lastAreaId = activity.areaId;

    const res = await fetch("/api/game/arena/enter", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok) {
      console.warn("[autoArena] enter failed:", res.status);
      App.state.character.arenaState.active = false;
      return;
    }

    const data = await res.json();
    App.state.character.arenaState = { ...data.arenaState, active: true };
    App.state.character.activity = { type: null };

    App.renderActivityDisplay();
    App.showSection("arena");
  },

  async autoCampBoss() {
    const monstrumData = App.state.monstrumData?.[App.state.myCampId];
    if (!monstrumData?.spawnedAt) return;

    const alreadyIn = monstrumData.participants?.some(
      (p) => p.userId === App.state.character.userId,
    );
    if (!alreadyIn) await App.campJoinFight();
  },

  async autoFarm() {
    if (App.state.farmOwned === false) return;

    const farmPlots = App.state.farmPlots;
    const now = Date.now();

    const needsRefresh =
      !farmPlots || farmPlots.some((p) => p.plantedAt + p.growthDuration < now);

    if (needsRefresh && !Ext.automation._farmFetching) {
      Ext.automation._farmFetching = true;
      try {
        await Ext.fetchFarm();
      } finally {
        Ext.automation._farmFetching = false;
      }
    }

    const plots = App.state.farmPlots;
    if (!plots) return;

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

  async autoRob() {
    if (!App.state.character.skills?.kieszonkowiec) return;
    if ((App.state.character.robCooldownUntil ?? 0) >= Date.now()) return;

    const res = await fetch("/api/game/thieves-guild", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok) return;

    const data = await res.json();
    const target =
      data.targets?.find((t) => t.campId !== "new") ?? data.targets?.[0];
    if (!target) return;

    await App._doRob(target.userId, target.name ?? "targetName");
  },

  async autoBurglary() {
    if (!App.state.character.skills?.otwieranie_zamkow) return;
    if ((App.state.character.burglaryCooldownUntil ?? 0) >= Date.now()) return;

    await App._doBurglary();
  },

  onArenaFinished() {
    App.state.character.arenaState.activity = false;
    const { lastActivity, lastAreaId, lastMonsterId } = Ext.automation;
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
