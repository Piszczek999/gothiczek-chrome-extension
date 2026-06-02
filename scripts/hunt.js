Ext.hunt = {
  huntRatio: parseFloat(localStorage.getItem("hunt_ratio")) || 0.5,
  availableMonsters: [],

  init() {
    hookFunctionn(App, "renderMonsters", Ext.hunt.onHuntSection);
    if (App.state.currentSection == "hunt") Ext.hunt.onHuntSection();
  },

  onHuntSection() {
    Ext.hunt.updateAvailableMonsters();
    Ext.hunt.addExpPerHourToMonsters();
    Ext.hunt.addGoldPerHourToMonsters();
    Ext.hunt.addPriorityHelper();
  },

  // ─── Stats ──────────────────────────────────────────────────────────────────

  addExpPerHourToMonsters() {
    Ext.hunt.renderStatToMonsters(
      (monsterId) =>
        `Exp na godzinę: ${Ext.hunt.getExpPerHour(monsterId).toFixed(2)}`,
    );
  },

  addGoldPerHourToMonsters() {
    Ext.hunt.renderStatToMonsters(
      (monsterId) =>
        `Złoto na godzinę: ${Ext.hunt.getGoldPerHour(monsterId).toFixed(2)}`,
    );
  },

  // ─── Calculations ────────────────────────────────────────────────────────────

  getExpPerHour(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const huntTime = Ext.hunt.getHuntTime(
      monster.hp,
      App.state.character.damage,
    );
    return (3600 / huntTime) * monster.exp;
  },

  getHuntTime(monsterHp, characterDamage) {
    const base = Math.ceil(monsterHp / characterDamage) * 1.5;
    return base + (App.state.character.skills.tropiciel ? 4.5 : 6);
  },

  getAvgGoldPerKill(monsterId) {
    const { drops } = App.state.gameData.monsters[monsterId];
    return drops.reduce((sum, drop) => {
      const item = App.state.gameData.items[drop.itemId];
      const itemPrice = App.state.character.skills?.negocjator
        ? Math.ceil(item.price * 1.05)
        : item.price;
      return sum + itemPrice * drop.chance;
    }, 0);
  },

  getGoldPerHour(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const huntTime = Ext.hunt.getHuntTime(
      monster.hp,
      App.state.character.damage,
    );
    return (3600 / huntTime) * Ext.hunt.getAvgGoldPerKill(monsterId);
  },

  getMonsterScore(monsterId) {
    const r = Ext.hunt.huntRatio;
    const monsters = Ext.hunt.availableMonsters;

    const maxExp = Math.max(
      ...monsters.map((m) => Ext.hunt.getExpPerHour(m.id)),
    );
    const maxGold = Math.max(
      ...monsters.map((m) => Ext.hunt.getGoldPerHour(m.id)),
    );

    const exp = Ext.hunt.getExpPerHour(monsterId) / (maxExp || 1);
    const gold = Ext.hunt.getGoldPerHour(monsterId) / (maxGold || 1);

    return r * exp + (1 - r) * gold;
  },

  // ─── UI ──────────────────────────────────────────────────────────────────────

  renderStatToMonsters(labelFn) {
    const monstersGrid = document.getElementById("monsters-grid");
    if (!monstersGrid) return;

    [...monstersGrid.children].forEach((element, i) => {
      const monStats = element.querySelector(".mon-stats");
      if (!monStats) return;

      const stat = document.createElement("span");
      stat.className = "mon-stat";

      const inner = document.createElement("span");
      inner.textContent = labelFn(i);
      inner.style.color = "#9dff00";

      stat.appendChild(inner);
      monStats.appendChild(stat);
    });
  },

  updateAvailableMonsters() {
    const char = App.state.character;

    const available = App.state.gameData.monsters.filter((m) => {
      const locked = char.level < (m.levelReq || 1);
      const defLocked = (char.defense || 0) < (m.defenseReq || 0);
      return !locked && !defLocked;
    });

    Ext.hunt.availableMonsters = available;
    Ext.hunt.availableMonsters = available.sort(
      (a, b) => Ext.hunt.getMonsterScore(b.id) - Ext.hunt.getMonsterScore(a.id),
    );
  },

  addPriorityHelper() {
    const title = document.querySelector("#section-hunt > div.section-title");
    if (!title || document.getElementById("hunt-ratio-wrapper")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "hunt-ratio-wrapper";

    const goldLabel = document.createElement("span");
    goldLabel.textContent = "🪙";
    goldLabel.title = "Złoto";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.id = "hunt-ratio-slider";
    slider.min = "0";
    slider.max = "1";
    slider.step = "0.01";
    slider.value = String(Ext.hunt.huntRatio);

    const expLabel = document.createElement("span");
    expLabel.textContent = "⭐";
    expLabel.title = "Doświadczenie";

    const valueLabel = document.createElement("span");
    valueLabel.id = "hunt-ratio-label";

    const updateLabel = () => {
      const monster = Ext.hunt.availableMonsters[0];
      if (!monster) {
        valueLabel.innerHTML = "<span>Brak potworów</span>";
        return;
      }
      const expPerHour = Ext.hunt.getExpPerHour(monster.id).toFixed(2);
      const goldPerHour = Ext.hunt.getGoldPerHour(monster.id).toFixed(2);
      valueLabel.innerHTML = `
        <span>${monster.name}</span>
        <span>⭐ ${expPerHour}/h</span>
        <span>🪙 ${goldPerHour}/h</span>
      `;
    };

    updateLabel();

    slider.addEventListener("input", () => {
      Ext.hunt.huntRatio = parseFloat(slider.value);
      localStorage.setItem("hunt_ratio", Ext.hunt.huntRatio);
      Ext.hunt.updateAvailableMonsters();
      updateLabel();
    });

    wrapper.appendChild(goldLabel);
    wrapper.appendChild(slider);
    wrapper.appendChild(expLabel);
    wrapper.appendChild(valueLabel);

    title.appendChild(wrapper);
  },
};
