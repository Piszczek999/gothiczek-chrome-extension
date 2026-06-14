let socket;
let token;

const SECOND = 1000;
const MINUTE = SECOND * 60;
const HOUR = MINUTE * 60;

class ExtensionController {
  constructor() {
    this.hunt = new HuntSystem();
    this.gold = new GoldSystem();
    this.timers = new TimersSystem();
    this.automation = new AutomationSystem();
    this.shop = new ShopSystem();
    // this.arena = new ArenaRewardsSystem();
  }

  async init() {
    this.setFakeAudio();

    socket = App.state.socket;
    token = localStorage.getItem("mg_token");

    await fetchFarm();

    this.hunt.init();
    this.gold.init();
    this.timers.init();
    this.automation.init();
    this.shop.init();
    // this.arena.init();
  }

  setFakeAudio() {
    const audio = new Audio("/dzwieki/Wyspa_Khorinis.mp3");
    audio.loop = true;
    audio.volume = 0.01;

    document.addEventListener("click", () => audio.play(), { once: true });
    document.addEventListener("keydown", () => audio.play(), { once: true });
  }
}
async function fetchFarm() {
  try {
    const res = await fetch("/api/game/farm", {
      headers: { Authorization: "Bearer " + token },
    });

    if (!res.ok) return;

    const data = await res.json();

    App.state.farmOwned = data.owned;
    if (!data.owned) return;

    App.state.farmPlots = data.plots;
    App.state.farmFetchTime = Date.now();
  } catch (e) {
    console.error("Error fetching farm data:", e);
  }
}
