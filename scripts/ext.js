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
    this.arena = new ArenaRewardsSystem();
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
    this.arena.init();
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

async function generateCampRaport() {
  async function fetchCampMembers() {
    try {
      const res = await fetch("/api/camps/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) {
        console.error(res);
        return;
      }
      const data = await res.json();
      return data.camps.new.members.concat(
        data.camps.old.members,
        data.camps.swamp.members,
      );
    } catch (e) {
      console.error("Error fetching data:", e);
    }
  }

  async function fetchRanking() {
    try {
      const res = await fetch("/api/game/ranking");
      if (!res.ok) {
        console.error(res);
        return;
      }
      return await res.json();
    } catch (e) {
      console.error("Error fetching data:", e);
    }
  }

  function getWeaponByName(name) {
    return App.state.gameData.weapons.find((w) => w.name === name);
  }
  function getArmorByName(name) {
    return App.state.gameData.armors.find((a) => a.name === name);
  }
  function getAmuletByName(name) {
    return App.state.gameData.amulets.find((a) => a.name === name);
  }
  function getBeltByName(name) {
    return App.state.gameData.belts.find((b) => b.name === name);
  }
  function getRingByName(name) {
    return App.state.gameData.rings.find((r) => r.name === name);
  }

  const members = await fetchCampMembers();
  const rankingPlayers = await fetchRanking();

  return members.map((m) => {
    const r = rankingPlayers.find((p) => p.name === m.charName);
    return {
      userId: m.userId,
      campReputation: m.campReputation,
      charName: m.charName,
      joinedAt: m.joinedAt,
      level: m.level,
      strength: m.strength,
      amulet: getWeaponByName(r.equippedWeaponName)?.damage || 0,
      amulet: getAmuletByName(r.equippedAmuletName)?.damageBonus || 0,
      armor: getArmorByName(r.equippedArmorName)?.defense || 0,
      belt: getBeltByName(r.equippedBeltName)?.damageBonus || 0,
      ring: getRingByName(r.equippedRingName)?.damageBonus || 0,
      campId: r.campId,
      gold: r.gold,
      exp: r.exp,
    };
  });
}
