Ext.hunt = {
  huntRatio: parseFloat(localStorage.getItem("hunt_ratio")) || 0.5,
  availableMonsters: [],
  availableMonstersTurbo: [],

  init() {
    hookFunctionn(App, "renderMonsters", Ext.hunt.onHuntSection);
    if (App.state.currentSection == "hunt") Ext.hunt.onHuntSection();
  },

  onHuntSection() {
    Ext.hunt.updateAvailableMonsters();
    Ext.hunt.addExpPerHourToMonsters();
    Ext.hunt.addGoldPerHourToMonsters();
    Ext.hunt.addPriorityHelper(() => {
      const turboLabel = document.getElementById("hunt-turbo-label");
      if (turboLabel) Ext.hunt.updateTurboLabel(turboLabel);
    });
    if (Ext.hunt.availableMonsters.length > 1) Ext.hunt.addTurboButton();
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
    const monster = App.state.gameData.monsters[monsterId];
    const damage = App.state.character.damage;
    const waitTime = App.state.character.skills?.tropiciel ? 4.5 : 6;
    const huntTime = Ext.hunt.getHuntTime(monster.hp, damage);
    const cycleKills = Math.ceil(20 / huntTime);
    const cycleTime = cycleKills * huntTime - waitTime + 0.1; // 0.1s latency

    return (
      (3600 / cycleTime) * cycleKills * Ext.hunt.getAvgGoldPerKill(monsterId)
    );
  },

  getExpPerHourTurbo(monsterId) {
    const monster = App.state.gameData.monsters[monsterId];
    const damage = App.state.character.damage;
    const waitTime = App.state.character.skills?.tropiciel ? 4.5 : 6;
    const huntTime = Ext.hunt.getHuntTime(monster.hp, damage);
    const cycleKills = Math.ceil(20 / huntTime);
    const cycleTime = cycleKills * huntTime - waitTime + 0.1; // 0.1s latency

    return (3600 / cycleTime) * cycleKills * monster.exp;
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

  getMonsterScoreTurbo(monsterId) {
    const r = Ext.hunt.huntRatio;
    const monsters = Ext.hunt.availableMonsters;

    const maxExp = Math.max(
      ...monsters.map((m) => Ext.hunt.getExpPerHourTurbo(m.id)),
    );
    const maxGold = Math.max(
      ...monsters.map((m) => Ext.hunt.getGoldPerHourTurbo(m.id)),
    );

    const exp = Ext.hunt.getExpPerHourTurbo(monsterId) / (maxExp || 1);
    const gold = Ext.hunt.getGoldPerHourTurbo(monsterId) / (maxGold || 1);

    return r * exp + (1 - r) * gold;
  },

  switchTurboMode() {
    Ext.hunt.turboActive = !Ext.hunt.turboActive;
    if (Ext.hunt.turboActive) socket.on("tick_update", Ext.hunt.onTickUpdate);
    else socket.off("tick_update", Ext.hunt.onTickUpdate);
  },

  onTickUpdate(data) {
    if (data.expGained && !App.state.huntSwitchTimer) {
      const currentMonsterId = App.state.character.activity.monsterId;
      const monsters = Ext.hunt.availableMonstersTurbo.slice(0, 2);
      const nextId =
        monsters[0].id === currentMonsterId ? monsters[1].id : monsters[0].id;
      App.doStartHunt(nextId);
    }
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
    Ext.hunt.availableMonstersTurbo = available.sort(
      (a, b) =>
        Ext.hunt.getMonsterScoreTurbo(b.id) -
        Ext.hunt.getMonsterScoreTurbo(a.id),
    );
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
      button.textContent = Ext.hunt.turboActive ? "Turbo On" : "Turbo Off";
      button.classList.toggle("btn-secondary", !Ext.hunt.turboActive);
      button.classList.toggle("btn-primary", Ext.hunt.turboActive);
    });

    title.appendChild(button);
    title.appendChild(turboLabel);
  },

  addPriorityHelper(onUpdate) {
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
      onUpdate?.();
    });

    wrapper.appendChild(goldLabel);
    wrapper.appendChild(slider);
    wrapper.appendChild(expLabel);
    wrapper.appendChild(valueLabel);

    title.appendChild(wrapper);
  },

  updateTurboLabel(turboLabel) {
    const monsters = Ext.hunt.availableMonstersTurbo.slice(0, 2);
    if (!monsters.length) {
      turboLabel.innerHTML = "<span>Brak potworów</span>";
      return;
    }

    const avgExp = (
      monsters.reduce((sum, m) => sum + Ext.hunt.getExpPerHourTurbo(m.id), 0) /
      monsters.length
    ).toFixed(2);
    const avgGold = (
      monsters.reduce((sum, m) => sum + Ext.hunt.getGoldPerHourTurbo(m.id), 0) /
      monsters.length
    ).toFixed(2);

    const monstersHtml = monsters
      .map((monster) => {
        const expPerHour = Ext.hunt.getExpPerHourTurbo(monster.id).toFixed(2);
        const goldPerHour = Ext.hunt.getGoldPerHourTurbo(monster.id).toFixed(2);
        return `
      <span class="hunt-turbo-monster">
        <span>${monster.name}</span>
        <span>⭐ ${expPerHour}/h</span>
        <span>🪙 ${goldPerHour}/h</span>
      </span>
    `;
      })
      .join("");

    turboLabel.innerHTML = `
    ${monstersHtml}
    <span class="hunt-turbo-monster hunt-turbo-avg">
      <span>Średnia</span>
      <span>⭐ ${avgExp}/h</span>
      <span>🪙 ${avgGold}/h</span>
    </span>
  `;
  },
};
