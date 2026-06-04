Ext.hunt = {
  _expGoldRatio: parseFloat(localStorage.getItem("hunt_ratio")) ?? 0.5,
  sortedMonsters: [],
  sortedMonstersTurbo: [],
  monsterStats: new Map(),

  get expGoldRatio() {
    return Ext.hunt._expGoldRatio;
  },
  set expGoldRatio(value) {
    Ext.hunt._expGoldRatio = value;
    localStorage.setItem("hunt_ratio", value);

    Ext.hunt.updateMonstersStats();
  },

  init() {
    hookFunctionn(App, "renderMonsters", Ext.hunt.onRenderMonsters);
    if (App.state.currentSection == "hunt") Ext.hunt.onRenderMonsters();
  },

  onRenderMonsters() {
    Ext.hunt.updateMonstersStats();
    Ext.hunt.renderMonsterStats();
    Ext.hunt.addPriorityHelper();
    if (Ext.hunt.sortedMonsters.length > 1) Ext.hunt.addTurboButton();
  },

  // ─── Stats ──────────────────────────────────────────────────────────────────

  renderMonsterStats() {
    Ext.hunt.renderStatToMonsters((monsterId, monsterElement) => {
      const monster = Ext.hunt.monsterStats.get(monsterId);

      if (!monster) return ["?", "?"];

      return [
        `⭐ ${monster.expPerHour.toFixed(2)}/h`,
        `🪙 ${monster.goldPerHour.toFixed(2)}/h`,
      ];
    });
  },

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
  },

  buildMonsterStats(monster) {
    const expPerHour = Ext.hunt.getExpPerHour(monster.id);
    const goldPerHour = Ext.hunt.getGoldPerHour(monster.id);

    const expPerHourTurbo = Ext.hunt.getExpPerHourTurbo(monster.id);

    const goldPerHourTurbo = Ext.hunt.getGoldPerHourTurbo(monster.id);

    return {
      ...monster,
      expPerHour,
      goldPerHour,
      expPerHourTurbo,
      goldPerHourTurbo,
    };
  },

  // ─── Calculations ────────────────────────────────────────────────────────────

  getExpPerHour(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const damage = App.state.character.damage;
    const huntTime = Ext.hunt.getHuntTime(monster.hp, damage);

    return (3600 / huntTime) * monster.exp;
  },

  getHuntTime(monsterHp, characterDamage) {
    const tropiciel = App.state.character.skills?.tropiciel;
    const hunterPotion = App.state.character.activeEffects?.hunterPotion;
    if (hunterPotion) return 1.5 + (tropiciel ? 4.5 : 6);

    const base = Math.ceil(monsterHp / characterDamage) * 1.5;
    return base + (tropiciel ? 4.5 : 6);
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
    const damage = App.state.character.damage;
    const huntTime = Ext.hunt.getHuntTime(monster.hp, damage);

    return (3600 / huntTime) * Ext.hunt.getAvgGoldPerKill(monsterId);
  },

  getGoldPerHourTurbo(monsterId) {
    const { kills, cycleTime } = Ext.hunt.calculateTurboCycle(monsterId);

    return (3600 / cycleTime) * kills * Ext.hunt.getAvgGoldPerKill(monsterId);
  },

  getExpPerHourTurbo(monsterId) {
    const { monster, kills, cycleTime } =
      Ext.hunt.calculateTurboCycle(monsterId);

    return (3600 / cycleTime) * kills * monster.exp;
  },

  switchTurboMode() {
    Ext.hunt.turboActive = !Ext.hunt.turboActive;
    if (Ext.hunt.turboActive) socket.on("tick_update", Ext.hunt.onTickUpdate);
    else socket.off("tick_update", Ext.hunt.onTickUpdate);
  },

  onTickUpdate(data) {
    if (Ext.automation?.arenaActive) return;

    if (data.expGained && !App.state.huntSwitchTimer) {
      const currentMonsterId = App.state.character.activity.monsterId;
      const monsters = Ext.hunt.sortedMonstersTurbo.slice(0, 2);
      const nextId =
        monsters[0].id === currentMonsterId ? monsters[1].id : monsters[0].id;
      App.doStartHunt(nextId);
    }
  },

  calculateTurboCycle(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const damage = App.state.character.damage;

    const waitTime = App.state.character.skills?.tropiciel ? 4.5 : 6;

    const huntTime = Ext.hunt.getHuntTime(monster.hp, damage);

    const kills = Math.ceil(20 / huntTime);

    const cycleTime = kills * huntTime - waitTime + 0.1;

    return { monster, kills, cycleTime };
  },

  // ─── UI ──────────────────────────────────────────────────────────────────────

  refreshTurboButton(button) {
    const active = Ext.hunt.turboActive;

    button.textContent = active ? "Turbo On" : "Turbo Off";

    button.className = active ? "btn btn-primary" : "btn btn-secondary";
  },

  refreshLabels() {
    const priority = document.getElementById("hunt-ratio-label");

    if (priority) Ext.hunt.updatePriorityLabel(priority);

    const turbo = document.getElementById("hunt-turbo-label");

    if (turbo) Ext.hunt.updateTurboLabel(turbo);
  },

  updateMonstersStats() {
    Ext.hunt.monsterStats.clear();
    const char = App.state.character;

    const monsters = App.state.gameData.monsters.map((monster) => {
      const stats = Ext.hunt.buildMonsterStats(monster);

      Ext.hunt.monsterStats.set(monster.id, stats);

      return stats;
    });
    const available = monsters.filter(
      (m) =>
        char.level >= (m.levelReq || 1) &&
        (char.defense || 0) >= (m.defenseReq || 0),
    );

    const maxExp = Math.max(...available.map((m) => m.expPerHour), 1);
    const maxGold = Math.max(...available.map((m) => m.goldPerHour), 1);

    const maxExpTurbo = Math.max(...available.map((m) => m.expPerHourTurbo), 1);
    const maxGoldTurbo = Math.max(
      ...available.map((m) => m.goldPerHourTurbo),
      1,
    );

    const r = Ext.hunt.expGoldRatio;

    available.forEach((monster) => {
      monster.score =
        r * (monster.expPerHour / maxExp) +
        (1 - r) * (monster.goldPerHour / maxGold);

      monster.scoreTurbo =
        r * (monster.expPerHourTurbo / maxExpTurbo) +
        (1 - r) * (monster.goldPerHourTurbo / maxGoldTurbo);
    });

    Ext.hunt.sortedMonsters = [...available].sort((a, b) => b.score - a.score);

    Ext.hunt.sortedMonstersTurbo = [...available].sort(
      (a, b) => b.scoreTurbo - a.scoreTurbo,
    );

    Ext.hunt.refreshLabels();
  },

  addTurboButton() {
    const title = document.querySelector("#section-hunt > div.section-title");
    if (!title || document.getElementById("hunt-skip-btn")) return;

    const button = document.createElement("button");
    button.id = "hunt-skip-btn";
    button.className = "btn btn-secondary";
    button.style.width = "auto";
    button.textContent = "Turbo Mode";

    const turboLabel = document.createElement("span");
    turboLabel.id = "hunt-turbo-label";

    Ext.hunt.updateTurboLabel(turboLabel);

    button.addEventListener("click", () => {
      Ext.hunt.switchTurboMode();
      Ext.hunt.refreshTurboButton(button);
    });

    title.appendChild(button);
    title.appendChild(turboLabel);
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
    slider.value = String(Ext.hunt.expGoldRatio);

    const expLabel = document.createElement("span");
    expLabel.textContent = "⭐";
    expLabel.title = "Doświadczenie";

    const valueLabel = document.createElement("span");
    valueLabel.id = "hunt-ratio-label";

    Ext.hunt.updatePriorityLabel(valueLabel);

    // Setting expGoldRatio triggers updateAvailableMonsters + refreshUI
    slider.addEventListener("input", () => {
      Ext.hunt.expGoldRatio = parseFloat(slider.value);
    });

    wrapper.appendChild(goldLabel);
    wrapper.appendChild(slider);
    wrapper.appendChild(expLabel);
    wrapper.appendChild(valueLabel);

    title.appendChild(wrapper);
  },

  updatePriorityLabel(label) {
    const monster = Ext.hunt.sortedMonsters[0];
    if (!monster) {
      label.innerHTML = "<span>Brak potworów</span>";
      return;
    }
    const { expPerHour, goldPerHour } = monster;

    label.innerHTML = `
        <span>${monster.name}</span>
        <span>⭐ ${expPerHour.toFixed(2)}/h</span>
        <span>🪙 ${goldPerHour.toFixed(2)}/h</span>
    `;
  },

  updateTurboLabel(turboLabel) {
    const monsters = Ext.hunt.sortedMonstersTurbo.slice(0, 2);
    if (!monsters.length) {
      turboLabel.innerHTML = "<span>Brak potworów</span>";
      return;
    }

    const avgExp =
      monsters.reduce((sum, m) => sum + m.expPerHourTurbo, 0) / monsters.length;

    const avgGold =
      monsters.reduce((sum, m) => sum + m.goldPerHourTurbo, 0) /
      monsters.length;

    const monstersHtml = monsters
      .map(
        (monster) => `
            <span class="hunt-turbo-monster">
                <span>${monster.name}</span>
                <span>⭐ ${monster.expPerHourTurbo.toFixed(2)}/h</span>
                <span>🪙 ${monster.goldPerHourTurbo.toFixed(2)}/h</span>
            </span>
        `,
      )
      .join("");

    turboLabel.innerHTML = `
      ${monstersHtml}
      <span class="hunt-turbo-monster hunt-turbo-avg">
        <span>Średnia</span>
        <span>⭐ ${avgExp.toFixed(2)}/h</span>
        <span>🪙 ${avgGold.toFixed(2)}/h</span>
      </span>
    `;
  },
};
