Ext.gold = {
  init() {
    hookFunctionn(App, "updateCharacterUI", Ext.gold.updateTotalGold);
  },

  updateTotalGold() {
    const goldParent = document.querySelector(
      "#game-screen > header > div.header-stats > div:nth-child(4)",
    );
    const charGold = App.state.character.gold;
    const bagValue = Ext.gold.calculateBagGoldValue();
    const guardPotionsValue = Ext.gold.calculateGuardPotionsValue();

    const goldSumElement = document.createElement("span");
    goldSumElement.id = "gold-sum";
    goldSumElement.className = "stat-val";
    goldSumElement.textContent = `(${charGold + bagValue + guardPotionsValue} zł łącznie)`;

    const tooltip = document.createElement("span");
    tooltip.id = "gold-sum-tooltip";
    tooltip.innerHTML = `
      💰 <b>${bagValue} zł</b> po sprzedaniu zawartości plecaka<br>
      🧪 <b>${guardPotionsValue} zł</b> po wytworzeniu(${Ext.gold.getCraftablePotionsAmount()}) i użyciu(${Ext.gold.getGuardPotionsAmount()}) mikstur wartownika
    `;
    goldSumElement.appendChild(tooltip);

    const existingSumElement = document.getElementById("gold-sum");
    if (existingSumElement) {
      goldParent.replaceChild(goldSumElement, existingSumElement);
    } else {
      goldParent.appendChild(goldSumElement);
    }
  },

  calculateBagGoldValue() {
    const excludeIds = new Set(
      Object.keys(App.SEED_DEFINITIONS).concat(
        Object.values(App.SEED_DEFINITIONS).map(function (s) {
          return s.yieldItemId;
        }),
        Object.keys(App.POTION_RECIPES || {}),
        Array.from(App.FORAGING_IDS),
      ),
    );
    const ORE_IDS_SELL = App.CRAFT_NOSELL;
    ORE_IDS_SELL.delete("skora_owcy");
    ORE_IDS_SELL.delete("skora_wilka");
    ORE_IDS_SELL.delete("skora_kretoszczura");
    ORE_IDS_SELL.delete("skora_bestii");
    let goldSum = 0;
    App.state.character.inventory.forEach((item) => {
      if (excludeIds.has(item.itemId)) return;
      if (ORE_IDS_SELL.has(item.itemId)) return;
      if (App.getWeaponById(item.itemId) || App.getArmorById(item.itemId))
        return;

      const itemInfo = App.state.gameData.items[item.itemId];
      if (itemInfo.noSell) return;

      const sellPrice = App.state.character.skills.negocjator
        ? Math.ceil(itemInfo.price * 1.05)
        : itemInfo.price;
      goldSum += item.quantity * sellPrice;
    });
    return goldSum;
  },

  calculateGuardPotionsValue() {
    const char = App.state.character;
    const potions = Ext.gold.getGuardPotionsAmount();
    const recipe = App.POTION_RECIPES.mikstura_wartownika.recipe;

    if (!recipe) return 0;

    const craftPotions = Ext.gold.getCraftablePotionsAmount();
    const guardRateBase = 10 + ((char.level || 1) - 1) * 2;
    const guardRate = char.skills?.straznik ? guardRateBase * 2 : guardRateBase;
    const _g30 =
      App.state.campData &&
      App.state.myCampId &&
      App.state.campData[App.state.myCampId] &&
      App.state.campData[App.state.myCampId].bonus &&
      App.state.campData[App.state.myCampId].bonus.type === "guard30"
        ? 1.3
        : 1;
    const earned = Math.floor(4 * guardRate * _g30);
    return earned * (potions + craftPotions);
  },

  getGuardPotionsAmount() {
    return (
      App.state.character.inventory.find(
        (i) => i.itemId === "mikstura_wartownika",
      )?.quantity || 0
    );
  },

  getCraftablePotionsAmount() {
    const recipe = App.POTION_RECIPES.mikstura_wartownika.recipe;
    return Math.min(
      ...Object.keys(recipe).map((ingredient) =>
        Math.floor(
          (App.state.character.inventory.find((i) => i.itemId === ingredient)
            ?.quantity || 0) / recipe[ingredient],
        ),
      ),
    );
  },
};
