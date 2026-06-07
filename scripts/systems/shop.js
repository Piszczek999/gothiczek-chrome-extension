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

    weaponList.querySelectorAll(".shop-item").forEach((item, i) => {
      const weapon = weapons[i];
      const goldDamageRatio = (weapon.price / weapon.damage).toFixed(2);

      const span = document.createElement("span");
      span.className = "shop-item-stat";
      span.textContent = `${goldDamageRatio}zł/⚔`;

      item.insertBefore(span, item.children[1]);
    });

    armorList.querySelectorAll(".shop-item").forEach((item, i) => {
      const armor = armors[i];
      const goldArmorRatio = (armor.price / armor.defense).toFixed(2);

      const span = document.createElement("span");
      span.className = "shop-item-stat";
      span.textContent = `${goldArmorRatio}zł/🛡`;

      item.insertBefore(span, item.children[1]);
    });
  },
};
