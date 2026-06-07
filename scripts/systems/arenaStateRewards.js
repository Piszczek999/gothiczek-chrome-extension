Ext.arenaStateRewards = {
  results: [],
  rewards: null,

  init() {
    socket.on("arena_battle_result", Ext.arenaStateRewards.onArenaBattleResult);
    socket.on("arena_finished", Ext.arenaStateRewards.logArenaRewards);
  },

  onArenaBattleResult(data) {
    if (!data.win) return;

    const { results } = Ext.arenaStateRewards;
    if (data.oppNumber === 1) results.splice(0, results.length);

    results.push({
      oppNumber: data.oppNumber,
      oppName: data.oppName,
      gold: data.reward.gold,
      items: data.reward.items,
    });

    if (data.rewardPool) Ext.arenaStateRewards.rewards = data.rewardPool;
  },

  logArenaRewards() {
    console.log(Ext.arenaStateRewards.results);
    console.log("All rewards:", Ext.arenaStateRewards.rewards);

    Ext.arenaStateRewards.results.forEach((r) =>
      console.log(
        `#${r.oppNumber} ${r.oppName} - ${[`${r.gold} zł`, ...r.items?.map((i) => `${i.qty} ${i.itemId}`)].join(", ")}`,
      ),
    );
  },
};

// App.state.socket.on("arena_battle_result", (d) =>
//   console.log(
//     d.oppNumber,
//     d.oppName,
//     d.reward.items?.map((i) => `${i.qty} ${i.itemId}`).join(", "),
//   ),
// );
