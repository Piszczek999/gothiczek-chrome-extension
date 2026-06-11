class AutomationSystem {
  constructor() {
    this.arenaTimer = null;
    this.farmTimer = null;
    this.robTimer = null;
    this.burglaryTimer = null;

    this.lastActivity = null;
    this.lastAreaId = null;
    this.lastMonsterId = null;
  }
  // ─────────────────────────────────────────────

  init() {
    this.scheduleArena();

    if (App.state.farmOwned) this.scheduleFarm();

    if (App.state.character.skills?.kieszonkowiec) {
      this.scheduleRob();
    }

    if (App.state.character.skills?.otwieranie_zamkow) {
      this.scheduleBurglary();
    }

    socket.on("arena_finished", () => this.onArenaFinished());
    socket.on("monstrum_update", () => this.autoCampBoss());
    socket.on("war_update", () => this.autoJoinWar());
  }

  // ─────────────────────────────────────────────
  // scheduling
  // ─────────────────────────────────────────────

  scheduleArena(additionalDelay = 0) {
    clearTimeout(this.arenaTimer);

    const { arenaState } = App.state.character;

    const delay = arenaState.active
      ? 10 * SECOND
      : Math.max(0, (arenaState?.cooldownUntil ?? 0) - Date.now());

    this.log("scheduleArena", delay + additionalDelay);

    this.arenaTimer = setTimeout(
      () => this.autoArena().catch(console.error),
      delay + additionalDelay,
    );
  }

  scheduleRob(additionalDelay = 0) {
    clearTimeout(this.robTimer);

    const delay = Math.max(
      0,
      (App.state.character.robCooldownUntil ?? 0) - Date.now(),
    );

    this.log("scheduleRob", delay + additionalDelay);

    this.robTimer = setTimeout(
      () => this.autoRob().catch(console.error),
      delay + additionalDelay,
    );
  }

  scheduleBurglary(additionalDelay = 0) {
    clearTimeout(this.burglaryTimer);

    const { arenaState } = App.state.character;

    const delay = arenaState.active
      ? 10 * SECOND
      : Math.max(
          0,
          (App.state.character.burglaryCooldownUntil ?? 0) - Date.now(),
        );

    this.log("scheduleBurglary", delay + additionalDelay);

    this.burglaryTimer = setTimeout(
      () => this.autoBurglary().catch(console.error),
      delay + additionalDelay,
    );
  }

  scheduleFarm(additionalDelay = 0) {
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
      delay = Math.min(5 * MINUTE, Math.max(0, nextHarvestAt - Date.now()));
    } else {
      delay = Math.max(0, nextHarvestAt - Date.now());
    }

    this.log("scheduleFarm", delay + additionalDelay);

    this.farmTimer = setTimeout(
      () => this.autoFarm().catch(console.error),
      delay + additionalDelay,
    );
  }

  // ─────────────────────────────────────────────
  // automation
  // ─────────────────────────────────────────────

  async autoArena() {
    try {
      const { arenaState, activity } = App.state.character;

      if (!arenaState || arenaState.active) return;
      if (activity?.type === "brewing" || activity?.type === "cooking") return;

      const cooldownLeft = (arenaState.cooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      const prevActivity = activity?.type || (App.state.inMine ? "mining" : "");

      this.lastActivity = prevActivity;

      if (prevActivity === "hunting") {
        this.lastMonsterId = activity.monsterId;
      }

      if (prevActivity === "foraging") {
        this.lastAreaId = activity.areaId;
      }

      App.showSection("arena");
      await this.enterArena();
      App.renderActivityDisplay();
    } finally {
      this.scheduleArena(30 * SECOND);
    }
  }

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
    } catch (e) {
      console.error("Error fetching data:", e);
    } finally {
      this.scheduleRob();
    }
  }

  async autoBurglary() {
    try {
      if (!App.state.character.skills?.otwieranie_zamkow) return;

      const cooldownLeft =
        (App.state.character.burglaryCooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      await App._doBurglary(true);
    } finally {
      this.scheduleBurglary();
    }
  }

  async autoFarm() {
    try {
      await fetchFarm();

      const plots = App.state.farmPlots;

      if (plots.some((p) => p.state === "ready")) {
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

        await App.confirmSow(seeds[0].itemId, i);

        seeds[0].quantity -= 1;
        if (seeds[0].quantity <= 0) seeds.shift();
      }
    } finally {
      this.scheduleFarm();
    }
  }

  async autoCampBoss() {
    const data = App.state.monstrumData?.[App.state.myCampId];

    if (!data?.spawnedAt) return;

    const alreadyIn = data.participants?.some(
      (p) => p.userId === App.state.character.userId,
    );

    if (!alreadyIn) await App.campJoinFight();
  }

  async autoJoinWar() {
    try {
      const res = await fetch("/api/war/state", {
        headers: { Authorization: "Bearer " + token },
      });

      if (!res.ok) {
        console.warn("[autoJoinWar] failed:", res.status);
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

          if (!joinRes.ok) return;

          await fetch("/api/war/style", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + token,
            },
            body: JSON.stringify({
              warId: war.id,
              style: ["defensive", "fast", "balanced"][
                Math.floor(Math.random() * 3)
              ],
            }),
          });
        }),
      );
    } catch (e) {
      console.error("Error fetching data:", e);
    }
  }

  // ─────────────────────────────────────────────
  // arena resume
  // ─────────────────────────────────────────────

  onArenaFinished() {
    const map = {
      foraging: () => App.startForaging(this.lastAreaId),
      hunting: () => App.startHunt(this.lastMonsterId),
      guard: () => App.startGuard(),
      fishing: () => App.doStartFishing(),
      mining: () => {},
      brewing: () => console.error("invalid state: brewing"),
      cooking: () => console.error("invalid state: cooking"),
    };

    const fn = map[this.lastActivity];

    if (fn) fn();
    else {
      console.error("unknown activity:", this.lastActivity);
    }
  }

  log(name, delay) {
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

  async enterArena() {
    try {
      const res = await fetch("/api/game/arena/enter", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      const char = App.state.character;
      if (char && data.inventory) {
        char.inventory = data.inventory;
      }
      if (char && data.arenaState) {
        char.arenaState = data.arenaState;
        var sNow = data.arenaState.serverNow || Date.now();
        var rem = data.arenaState.nextBattleAt
          ? data.arenaState.nextBattleAt - sNow
          : 5000;
        char.arenaState.nextBattleAt = Date.now() + Math.max(0, rem);
      }
      App.renderArena();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  }
}

// App.state.socket.on("war_update", async () => {
//   const res = await fetch("/api/war/state", {
//     headers: { Authorization: "Bearer " + localStorage["mg_token"] },
//   });

//   if (!res.ok) {
//     console.warn("[autoJoinWar] failed:", res.status);
//     return;
//   }

//   const data = await res.json();
//   const wars = data?.wars ?? [];
//   const joinable = wars.filter(
//     (w) => (w.status === "active" || w.status === "countdown") && !w.iAmJoined,
//   );

//   await Promise.allSettled(
//     joinable.map(async (war) => {
//       const joinRes = await fetch("/api/war/join", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: "Bearer " + localStorage["mg_token"],
//         },
//         body: JSON.stringify({ warId: war.id }),
//       });

//       if (!joinRes.ok) return;

//       await fetch("/api/war/style", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: "Bearer " + localStorage["mg_token"],
//         },
//         body: JSON.stringify({
//           warId: war.id,
//           style: "balanced",
//         }),
//       });
//     }),
//   );
// });

// App.state.warData.history[0].rounds
//   .filter((r) => r.wave === 1)
//   .map((r) => ({
//     style: r.defenderStyle,
//     strength: r.defenderBase,
//   }))
//   .reduce((acc, value) => {
//     const key = value.style;

//     if (!acc[key]) {
//       acc[key] = { count: 0, strength: 0 };
//     }

//     acc[key].count += 1;
//     acc[key].strength += value.strength;

//     return acc;
//   }, {});

// const token = localStorage.getItem("mg_token");
// let arenaTimer;
// let lastActivity;
// let lastMonsterId;
// let lastForagingArea;
// let enteringArena = false;

// const onArenaFinished = (data) => {
//   const map = {
//     foraging: () => App.startForaging(lastForagingArea),
//     hunting: () => App.startHunt(lastMonsterId),
//     guard: () => App.startGuard(),
//     fishing: () => App.doStartFishing(),
//     mining: () => {},
//     brewing: () => console.error("invalid state: brewing"),
//   };

//   const fn = map[lastActivity];

//   if (fn) fn();
//   else {
//     console.error("unknown activity:", this.lastActivity);
//   }
//   scheduleArena();
// };

// const onMonstrumUpdate = () => {
//   const myCampId = App.state.myCampId;
//   if (!myCampId || myCampId !== "new") return;

//   const { state, participants } = App.state.monstrumData.new;
//   if (state !== "joining") return;

//   const alreadyIn = participants.some(
//     (p) => p.userId === App.state.character.userId,
//   );
//   if (!alreadyIn) App.campJoinFight();
// };

// const onWarUpdate = async () => {
//   const data = App.state.warData;
//   if (!data) return;
//   const wars = data.wars ?? [];

//   for (const war of wars) {
//     if (war.status !== "active" && war.status !== "countdown") continue;

//     const canJoin = war.iAmAttacker || war.type !== "napad";
//     if (!canJoin) continue;

//     if (war.iAmJoined) continue;

//     const joinRes = await fetch("/api/war/join", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify({ warId: war.id }),
//     });

//     if (!joinRes.ok) continue;

//     await fetch("/api/war/style", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization: `Bearer ${token}`,
//       },
//       body: JSON.stringify({
//         warId: war.id,
//         style: ["defensive", "fast", "balanced"][Math.floor(Math.random() * 3)],
//       }),
//     });
//   }
// };

// const enterArena = async () => {
//   if (enteringArena) return;
//   enteringArena = true;

//   try {
//     const { activity } = App.state.character;
//     if (activity?.type === "brewing" || activity?.type === "cooking") {
//       scheduleArena(1000);
//       return;
//     }

//     if (App.state.inMine) App.mineGame.leave();
//     lastActivity = activity?.type;

//     if (lastActivity === "hunting") {
//       lastMonsterId = activity?.monsterId;
//     }

//     if (lastActivity === "foraging") {
//       lastForagingArea = activity?.areaId;
//     }

//     App.state.character.activity = null;
//     await App.enterArena();
//   } finally {
//     enteringArena = false;
//   }
// };

// const scheduleArena = (addTime) => {
//   if (arenaTimer) clearTimeout(arenaTimer);

//   const { arenaState } = App.state.character;

//   const delay = arenaState.active
//     ? 30 * SECOND
//     : Math.max(0, (arenaState?.cooldownUntil ?? 0) - Date.now());

//   arenaTimer = setTimeout(
//     () => enterArena().catch(console.error),
//     delay + (addTime ?? 0),
//   );
// };

// App.state.socket.on("arena_finished", onArenaFinished);
// App.state.socket.on("monstrum_update", onMonstrumUpdate);
// App.state.socket.on("war_update", onWarUpdate);

// console.log("init init");

// if (!App.state.character.arenaState.active) scheduleArena();
