let socket = null;
let token = null;

// Hook App.connectSocket
Ext = {
  async init() {
    Ext.setFakeAudio();
    socket = App.state.socket;
    token = localStorage.getItem("mg_token");
    await Ext.initFarm();
    Ext.mineQuest.init();
    //   Ext.mineGame.init();
    Ext.hunt.init();
    Ext.bag.init();
    Ext.gold.init();
    Ext.timers.init();
    Ext.automation.init();
  },

  setFakeAudio() {
    const audio = new Audio("/dzwieki/Wyspa_Khorinis.mp3");
    audio.loop = true;
    audio.volume = 0.01;
    document.addEventListener("click", () => audio.play(), { once: true });
    document.addEventListener("keydown", () => audio.play(), { once: true });
  },

  async initFarm() {
    if (!App.state.farmPlots) {
      const res = await fetch("/api/game/farm", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      const data = await res.json();

      if (!data.farmOwned) return;

      App.state.farmPlots = data.plots;
      App.state.farmFetchTime = Date.now();
    }
  },
};
