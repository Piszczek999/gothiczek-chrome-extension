class GoldSystem {
  constructor() {}

  init() {
    hookFunctionn(App, "updateCharacterUI", () => this.updateTotalGold());
  }

  updateTotalGold() {
    const goldParent = document.querySelector(
      "#game-screen > header > div.header-stats > div:nth-child(4)",
    );

    const charGold = App.state.character.gold;
    const bagValue = this.calculateBagGoldValue();
    const guardPotionsValue = this.calculateGuardPotionsValue();

    const goldSumElement = document.createElement("span");
    goldSumElement.id = "gold-sum";
    goldSumElement.className = "stat-val";
    goldSumElement.textContent = `(${charGold + bagValue + guardPotionsValue} zł łącznie)`;

    const tooltip = document.createElement("span");
    tooltip.id = "gold-sum-tooltip";
    tooltip.innerHTML = `
      💰 <b>${bagValue} zł</b> po sprzedaniu zawartości plecaka<br>
      🧪 <b>${guardPotionsValue} zł</b> po wytworzeniu(${this.getCraftablePotionsAmount()}) i użyciu(${this.getGuardPotionsAmount()}) mikstur wartownika
    `;

    goldSumElement.appendChild(tooltip);

    const existingSumElement = document.getElementById("gold-sum");

    if (existingSumElement) {
      goldParent.replaceChild(goldSumElement, existingSumElement);
    } else {
      goldParent.appendChild(goldSumElement);
    }
  }

  calculateBagGoldValue() {
    const excludeIds = new Set(
      Object.keys(App.SEED_DEFINITIONS).concat(
        Object.values(App.SEED_DEFINITIONS).map((s) => s.yieldItemId),
        Object.keys(App.POTION_RECIPES || {}),
        Array.from(App.FORAGING_IDS),
      ),
    );

    const ORE_IDS_SELL = new Set(App.CRAFT_NOSELL);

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
      if (!itemInfo || itemInfo?.noSell || !itemInfo.price) return;

      const sellPrice = App.state.character.skills.negocjator
        ? Math.ceil(itemInfo.price * 1.05)
        : itemInfo.price;

      goldSum += item.quantity * sellPrice;
    });

    return goldSum;
  }

  calculateGuardPotionsValue() {
    const char = App.state.character;

    const potions = this.getGuardPotionsAmount();
    const craftPotions = this.getCraftablePotionsAmount();

    const guardRateBase = 10 + ((char.level || 1) - 1) * 2;
    const guardRate = char.skills?.straznik ? guardRateBase * 2 : guardRateBase;

    const camp = App.state.campData?.[App.state.myCampId];
    const bonus = camp?.bonus?.type === "guard30" ? 1.3 : 1;

    const earned = Math.floor(4 * guardRate * bonus);

    return earned * (potions + craftPotions);
  }

  getGuardPotionsAmount() {
    return (
      App.state.character.inventory.find(
        (i) => i.itemId === "mikstura_wartownika",
      )?.quantity || 0
    );
  }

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
  }
}
