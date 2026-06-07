class ArenaRewardsSystem {
  constructor() {
    this.results = [];
    this.rewards = null;
  }

  init() {
    socket.on("arena_battle_result", (d) => this.onBattleResult(d));
    socket.on("arena_finished", () => this.logRewards());
  }

  onBattleResult(data) {
    if (!data.win) return;

    if (data.oppNumber === 1) {
      this.results.length = 0;
    }

    this.results.push({
      oppNumber: data.oppNumber,
      oppName: data.oppName,
      oppScore: data.oppScore,
      gold: data.reward.gold,
      items: data.reward.items,
    });

    if (data.rewardPool) {
      this.rewards = data.rewardPool;
    }
  }

  logRewards() {
    console.log(this.results);
    console.log("All rewards:", this.rewards);

    for (const r of this.results) {
      console.log(
        `#${r.oppNumber} ${r.oppName} - ${[
          `${r.gold} zł`,
          ...(r.items?.map((i) => `${i.qty} ${i.itemId}`) ?? []),
        ].join(", ")}`,
      );
    }
  }
}
