Ext.shop = {
  init() {
    hookFunctionn(App, "renderShop", Ext.shop.AddPowerRatioToItems);
  },

  AddPowerRatioToItems() {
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
      (w) => (w.shopTab || "gold") === armorTab,
    );

    weaponList.querySelectorAll(".shop-item").forEach((item, i) => {
      const weapon = filteredWeapons[i];
      const price = weapon.medalGold || weapon.repGold || weapon.price;
      const goldDamageRatio = (price / weapon.damage).toFixed(0);

      const span = document.createElement("span");
      span.className = "shop-item-stat";
      span.textContent = `${goldDamageRatio}zł/⚔`;

      item.insertBefore(span, item.children[1]);
    });

    armorList.querySelectorAll(".shop-item").forEach((item, i) => {
      const armor = filteredArmors[i];
      const price = armor.medalGold || armor.repGold || armor.price;
      const goldArmorRatio = (price / armor.defense).toFixed(0);

      const span = document.createElement("span");
      span.className = "shop-item-stat";
      span.textContent = `${goldArmorRatio}zł/🛡`;

      item.insertBefore(span, item.children[1]);
    });
  },
};
