let socket = null;
let token = null;
const Ext = {};

// Hook App.connectSocket
Ext.init = async function () {
  Ext.setFakeAudio();
  socket = App.state.socket;
  token = localStorage.getItem("mg_token");
  await Ext.fetchFarm();
  Ext.hunt.init();
  Ext.bag.init();
  Ext.gold.init();
  Ext.timers.init();
  Ext.automation.init();
  Ext.shop.init();
  Ext.arenaStateRewards.init();
};

Ext.setFakeAudio = function () {
  const audio = new Audio("/dzwieki/Wyspa_Khorinis.mp3");
  audio.loop = true;
  audio.volume = 0.01;
  document.addEventListener("click", () => audio.play(), { once: true });
  document.addEventListener("keydown", () => audio.play(), { once: true });
};

Ext.fetchFarm = async function () {
  const res = await fetch("/api/game/farm", {
    headers: { Authorization: "Bearer " + token },
  });
  if (!res.ok) return;
  const data = await res.json();

  App.state.farmOwned = data.owned;
  if (!data.owned) return;

  App.state.farmPlots = data.plots;
  App.state.farmFetchTime = Date.now();
};
