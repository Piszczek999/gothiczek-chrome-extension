class HuntSystem {
  constructor() {
    this._expGoldRatio = parseFloat(localStorage.getItem("hunt_ratio")) ?? 0.5;

    this.sortedMonsters = [];
    this.monsterStats = new Map();
    this._originalDamage = null;
  }

  // ─── getter/setter ────────────────────────────────────────────────

  get expGoldRatio() {
    return this._expGoldRatio;
  }

  set expGoldRatio(value) {
    this._expGoldRatio = value;
    localStorage.setItem("hunt_ratio", value);

    this.updateMonstersStats();
  }

  // ─── init ─────────────────────────────────────────────────────────

  init() {
    this._originalDamage = App.state.character.damage;

    hookFunctionn(App, "renderMonsters", () => this.onRenderMonsters(), {
      patchFlag: "__huntPatched",
    });
    hookFunctionn(App, "updateCharacterUI", () => this.updateMonstersStats(), {
      patchFlag: "__huntPatched",
    });

    if (App.state.currentSection === "hunt") {
      this.onRenderMonsters();
    }

    App.state.socket.on("weather_update", this.updateMonstersStats);
  }

  // ─── lifecycle ───────────────────────────────────────────────────

  onRenderMonsters() {
    this.updateMonstersStats();
    this.renderMonsterStats();
    this.addPriorityHelper();
  }

  // ─── stats rendering ──────────────────────────────────────────────

  renderMonsterStats() {
    this.renderStatToMonsters((monsterId) => {
      const monster = this.monsterStats.get(monsterId);

      if (!monster) return ["?", "?"];

      return [
        `⭐ ${monster.expPerHour.toFixed(2)}/h`,
        `🪙 ${monster.goldPerHour.toFixed(2)}/h`,
      ];
    });
  }

  renderStatToMonsters(labelFn) {
    const grid = document.getElementById("monsters-grid");
    if (!grid) return;

    [...grid.children].forEach((element, i) => {
      const stats = element.querySelector(".mon-stats");
      if (!stats) return;

      labelFn(i, element).forEach((text) => {
        const stat = document.createElement("span");
        stat.className = "mon-stat";
        stat.innerHTML = `<span style="color:#9dff00">${text}</span>`;
        stats.appendChild(stat);
      });
    });
  }

  // ─── calculations ────────────────────────────────────────────────

  buildMonsterStats(monster) {
    return {
      ...monster,
      expPerHour: this.getExpPerHour(monster.id),
      goldPerHour: this.getGoldPerHour(monster.id),
    };
  }

  getExpPerHour(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const damage = App.state.character.damage;

    const huntTime = this.getHuntTime(monster.hp, damage);

    return (3600 / huntTime) * monster.exp;
  }

  getHuntTime(monsterHp, characterDamage) {
    const tropiciel = App.state.character.skills?.tropiciel;
    const hunterPotion = App.state.character.activeEffects?.hunterPotion;
    const weather = App._weatherData?.id === "bright_moon";

    let killTime = Math.ceil(monsterHp / characterDamage) * 1.5;
    let waitTime = 6;
    if (tropiciel) waitTime -= 1.5;
    if (weather) waitTime -= 1.5;
    if (hunterPotion) killTime = 1.5;

    return killTime + waitTime;
  }

  getAvgGoldPerKill(monsterId) {
    const { drops } = App.state.gameData.monsters[monsterId];

    return drops.reduce((sum, drop) => {
      const item = App.state.gameData.items[drop.itemId];

      const price = App.state.character.skills?.negocjator
        ? Math.ceil(item.price * 1.05)
        : item.price;

      return sum + price * drop.chance;
    }, 0);
  }

  getGoldPerHour(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const damage = App.state.character.damage;

    const huntTime = this.getHuntTime(monster.hp, damage);

    return (3600 / huntTime) * this.getAvgGoldPerKill(monsterId);
  }

  // ─── UI logic ────────────────────────────────────────────────────

  refreshLabels() {
    const priority = document.getElementById("hunt-ratio-label");
    if (priority) this.updatePriorityLabel(priority);

    const damageLabel = document.getElementById("hunt-damage-label");
    if (damageLabel) this.updateDamageLabel(damageLabel);
  }

  updateMonstersStats() {
    if (!this.monsterStats) return;
    this.monsterStats.clear();

    const char = App.state.character;

    const monsters = App.state.gameData.monsters.map((monster) => {
      const stats = this.buildMonsterStats(monster);
      this.monsterStats.set(monster.id, stats);
      return stats;
    });

    const available = monsters.filter(
      (m) =>
        char.level >= (m.levelReq || 1) &&
        (char.defense || 0) >= (m.defenseReq || 0),
    );

    const maxExp = Math.max(...available.map((m) => m.expPerHour), 1);
    const maxGold = Math.max(...available.map((m) => m.goldPerHour), 1);

    const r = this.expGoldRatio;

    available.forEach((monster) => {
      monster.score =
        r * (monster.expPerHour / maxExp) +
        (1 - r) * (monster.goldPerHour / maxGold);
    });

    this.sortedMonsters = [...available].sort((a, b) => b.score - a.score);

    this.refreshLabels();
  }

  addPriorityHelper() {
    const title = document.querySelector("#section-hunt > div.section-title");

    if (!title || document.getElementById("hunt-ratio-wrapper")) return;

    // ─── exp/gold ratio slider ────────────────────────────────────

    const wrapper = document.createElement("div");
    wrapper.id = "hunt-ratio-wrapper";

    const goldLabel = document.createElement("span");
    goldLabel.textContent = "🪙";
    goldLabel.title = "Złoto";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "1";
    slider.step = "0.01";
    slider.value = String(this.expGoldRatio);

    const expLabel = document.createElement("span");
    expLabel.textContent = "⭐";
    expLabel.title = "Doświadczenie";

    const valueLabel = document.createElement("span");
    valueLabel.id = "hunt-ratio-label";

    this.updatePriorityLabel(valueLabel);

    slider.addEventListener("input", () => {
      this.expGoldRatio = parseFloat(slider.value);
    });

    const huntButton = document.createElement("button");
    huntButton.id = "hunt-best-monster";
    huntButton.className = "btn btn-primary";
    huntButton.textContent = "🎯 Hunt";

    huntButton.addEventListener("click", () => {
      const monster = this.sortedMonsters[0];

      if (!monster) return;

      App.startHunt(monster.id);
    });

    wrapper.appendChild(goldLabel);
    wrapper.appendChild(slider);
    wrapper.appendChild(expLabel);
    wrapper.appendChild(valueLabel);
    wrapper.appendChild(huntButton);

    title.appendChild(wrapper);

    // ─── damage slider ────────────────────────────────────────────

    const damageWrapper = document.createElement("div");
    damageWrapper.id = "hunt-damage-wrapper";

    const damageIcon = document.createElement("span");
    damageIcon.textContent = "⚔️";
    damageIcon.title = "Obrażenia";

    const maxDamage = Math.min(
      this._originalDamage * 5,
      App.state.gameData.weapons.reduce((max, w) => Math.max(max, w.damage), 0),
    );

    const damageSlider = document.createElement("input");
    damageSlider.type = "range";
    damageSlider.id = "hunt-damage-slider";
    damageSlider.min = "1";
    damageSlider.max = String(maxDamage);
    damageSlider.step = "1";
    damageSlider.value = String(App.state.character.damage);

    const damageLabel = document.createElement("span");
    damageLabel.id = "hunt-damage-label";

    this.updateDamageLabel(damageLabel);

    damageSlider.addEventListener("input", () => {
      App.state.character.damage = parseInt(damageSlider.value, 10);
      this.updateMonstersStats();
    });

    const damageResetButton = document.createElement("button");
    damageResetButton.id = "hunt-damage-reset";
    damageResetButton.className = "btn btn-secondary";
    damageResetButton.textContent = "↺";
    damageResetButton.title = "Resetuj obrażenia";

    damageResetButton.addEventListener("click", () => {
      App.state.character.damage = this._originalDamage;
      damageSlider.value = String(this._originalDamage);
      this.updateMonstersStats();
    });

    damageWrapper.appendChild(damageIcon);
    damageWrapper.appendChild(damageSlider);
    damageWrapper.appendChild(damageLabel);
    damageWrapper.appendChild(damageResetButton);

    title.appendChild(damageWrapper);
  }

  updateDamageLabel(label) {
    const current = App.state.character.damage;
    const isModified = current !== this._originalDamage;

    label.innerHTML = isModified
      ? `<span class="hunt-damage-modified">⚔️ ${current} <s class="hunt-damage-original">${this._originalDamage}</s></span>`
      : `<span>⚔️ ${current}</span>`;
  }

  updatePriorityLabel(label) {
    const monster = this.sortedMonsters[0];

    if (!monster) {
      label.innerHTML = "<span>Brak potworów</span>";
      return;
    }

    label.innerHTML = `
      <span>${monster.name}</span>
      <span>⭐ ${monster.expPerHour.toFixed(2)}/h</span>
      <span>🪙 ${monster.goldPerHour.toFixed(2)}/h</span>
    `;
  }
}
