class CampAutomationSystem {
  constructor() {
    this.monstrumJoining = false;
    this.warJoining = false;
  }

  init() {
    socket.on("monstrum_update", () => this.onMonstrumUpdate());
    socket.on("war_update", () => this.onWarUpdate());
  }

  async onMonstrumUpdate() {
    const data = App.state.monstrumData?.[App.state.myCampId];

    if (!data?.spawnedAt) return;

    const alreadyIn = data.participants?.some(
      (p) => p.userId === App.state.character.userId,
    );

    if (!alreadyIn && !this.monstrumJoining) {
      this.monstrumJoining = true;
      try {
        log("onMonstrumUpdate: joining fight");
        await App.campJoinFight();
      } finally {
        this.monstrumJoining = false;
      }
    }
  }

  async onWarUpdate() {
    const data = App.state.warData;
    if (!data) return;
    const wars = data.wars ?? [];

    for (const war of wars) {
      if (war.status !== "active" && war.status !== "countdown") continue;

      const canJoin = war.iAmAttacker || war.type !== "napad";
      if (!canJoin) continue;

      if (war.iAmJoined || this.warJoining) continue;
      this.warJoining = true;
      try {
        log("onWarUpdate: joining war");

        const joinRes = await fetch("/api/war/join", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ warId: war.id }),
        });
        if (!joinRes.ok) continue;

        const style = ["defensive", "fast", "balanced"][
          Math.floor(Math.random() * 3)
        ];

        log("onWarUpdate: choosing style:", style);

        await fetch("/api/war/style", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            warId: war.id,
            style: style,
          }),
        });
      } finally {
        this.warJoining = false;
      }
    }
  }
}
