class ShopSystem {
  constructor() {}

  init() {
    hookFunctionn(App, "renderShop", () => this.addPowerRatioToItems());
  }

  addPowerRatioToItems() {
    const weaponList = document.getElementById("shop-weapons");
    const armorList = document.getElementById("shop-armors");

    if (!weaponList || !armorList) return;

    const weapons = App.state.gameData.weapons || [];
    const armors = App.state.gameData.armors || [];

    const weaponTab = App.state.shopTabWeapon || "gold";
    const armorTab = App.state.shopTabArmor || "gold";

    const filteredWeapons = weapons.filter(
      (w) => (w.shopTab || "gold") === weaponTab,
    );

    const filteredArmors = armors.filter(
      (a) => (a.shopTab || "gold") === armorTab,
    );

    weaponList.querySelectorAll(".shop-item").forEach((item, i) => {
      const weapon = filteredWeapons[i];
      if (!weapon?.damage) return;

      const price = weapon.medalGold || weapon.repGold || weapon.price;

      const ratio = (price / weapon.damage).toFixed(0);

      const span = document.createElement("span");
      span.className = "shop-item-stat";
      span.textContent = `${ratio}zł/⚔`;

      item.insertBefore(span, item.children[1]);
    });

    armorList.querySelectorAll(".shop-item").forEach((item, i) => {
      const armor = filteredArmors[i];
      if (!armor?.defense) return;

      const price = armor.medalGold || armor.repGold || armor.price;

      const ratio = (price / armor.defense).toFixed(0);

      const span = document.createElement("span");
      span.className = "shop-item-stat";
      span.textContent = `${ratio}zł/🛡`;

      item.insertBefore(span, item.children[1]);
    });
  }
}
