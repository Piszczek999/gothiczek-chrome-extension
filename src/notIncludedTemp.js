App.state.socket.on("war_update", async () => {
  const res = await fetch("/api/war/state", {
    headers: { Authorization: "Bearer " + localStorage["mg_token"] },
  });

  if (!res.ok) {
    console.warn("[autoJoinWar] failed:", res.status);
    return;
  }

  const data = await res.json();
  const wars = data?.wars ?? [];
  const joinable = wars.filter(
    (w) => (w.status === "active" || w.status === "countdown") && !w.iAmJoined,
  );

  await Promise.allSettled(
    joinable.map(async (war) => {
      const joinRes = await fetch("/api/war/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage["mg_token"],
        },
        body: JSON.stringify({ warId: war.id }),
      });

      if (!joinRes.ok) return;

      await fetch("/api/war/style", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage["mg_token"],
        },
        body: JSON.stringify({
          warId: war.id,
          style: "balanced",
        }),
      });
    }),
  );
});

App.state.warData.history[0].rounds
  .filter((r) => r.wave === 1)
  .map((r) => ({
    style: r.defenderStyle,
    strength: r.defenderBase,
  }))
  .reduce((acc, value) => {
    const key = value.style;

    if (!acc[key]) {
      acc[key] = { count: 0, strength: 0 };
    }

    acc[key].count += 1;
    acc[key].strength += value.strength;

    return acc;
  }, {});

const token = localStorage.getItem("mg_token");
let arenaTimer;
let lastActivity;
let lastMonsterId;
let lastForagingArea;
let enteringArena = false;

const onArenaFinished = (data) => {
  const map = {
    foraging: () => App.startForaging(lastForagingArea),
    hunting: () => App.startHunt(lastMonsterId),
    guard: () => App.startGuard(),
    fishing: () => App.doStartFishing(),
    mining: () => {},
    brewing: () => console.error("invalid state: brewing"),
  };

  const fn = map[lastActivity];

  if (fn) fn();
  else {
    console.error("unknown activity:", this.lastActivity);
  }
  scheduleArena();
};

const onMonstrumUpdate = () => {
  const myCampId = App.state.myCampId;
  if (!myCampId || myCampId !== "new") return;

  const { state, participants } = App.state.monstrumData.new;
  if (state !== "joining") return;

  const alreadyIn = participants.some(
    (p) => p.userId === App.state.character.userId,
  );
  if (!alreadyIn) App.campJoinFight();
};

const onWarUpdate = async () => {
  const data = App.state.warData;
  if (!data) return;
  const wars = data.wars ?? [];

  for (const war of wars) {
    if (war.status !== "active" && war.status !== "countdown") continue;

    const canJoin = war.iAmAttacker || war.type !== "napad";
    if (!canJoin) continue;

    if (war.iAmJoined) continue;

    const joinRes = await fetch("/api/war/join", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ warId: war.id }),
    });

    if (!joinRes.ok) continue;

    await fetch("/api/war/style", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        warId: war.id,
        style: ["defensive", "fast", "balanced"][Math.floor(Math.random() * 3)],
      }),
    });
  }
};

const enterArena = async () => {
  if (enteringArena) return;
  enteringArena = true;

  try {
    const { activity } = App.state.character;
    if (activity?.type === "brewing" || activity?.type === "cooking") {
      scheduleArena(1000);
      return;
    }

    if (App.state.inMine) App.mineGame.leave();
    lastActivity = activity?.type;

    if (lastActivity === "hunting") {
      lastMonsterId = activity?.monsterId;
    }

    if (lastActivity === "foraging") {
      lastForagingArea = activity?.areaId;
    }

    App.state.character.activity = null;
    await App.enterArena();
  } finally {
    enteringArena = false;
  }
};

const scheduleArena = (addTime) => {
  if (arenaTimer) clearTimeout(arenaTimer);

  const { arenaState } = App.state.character;

  const delay = arenaState.active
    ? 30 * SECOND
    : Math.max(0, (arenaState?.cooldownUntil ?? 0) - Date.now());

  arenaTimer = setTimeout(
    () => enterArena().catch(console.error),
    delay + (addTime ?? 0),
  );
};

App.state.socket.on("arena_finished", onArenaFinished);
App.state.socket.on("monstrum_update", onMonstrumUpdate);
App.state.socket.on("war_update", onWarUpdate);

console.log("init init");

if (!App.state.character.arenaState.active) scheduleArena();
