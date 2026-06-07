class TimersSystem {
  constructor() {}

  // ─────────────────────────────────────────────

  init() {
    this.loop();
  }

  // ─────────────────────────────────────────────
  // main loop
  // ─────────────────────────────────────────────

  loop() {
    setTimeout(() => this.loop(), 1000);

    this.renderArenaTimer();
    this.renderGuardTimer();
    this.renderFarmTimer();
    this.renderBrewingTimer();
    this.renderCampTimer();
    this.renderThieveGuildTimer();
  }

  // ─────────────────────────────────────────────
  // individual timers
  // ─────────────────────────────────────────────

  renderArenaTimer() {
    this.renderTimer(
      "nav-arena",
      App.state.character.arenaState?.cooldownUntil || 0,
      5 * HOUR,
      [
        { below: 5 * MINUTE, color: "yellow" },
        { below: HOUR, color: "orange" },
        { color: "orangered" },
      ],
    );
  }

  renderGuardTimer() {
    const activity = App.state.character.activity;

    this.renderTimer(
      "nav-guard",
      activity.guardEndTime || 0,
      activity.guardDurationHours * HOUR,
      [
        { below: 5 * MINUTE, color: "yellow" },
        { below: HOUR, color: "orange" },
        { color: "orangered" },
      ],
      true,
    );
  }

  renderCampTimer() {
    const data = App.state.monstrumData?.[App.state.myCampId];

    if (!data) return;

    const isSpawned = !!data.spawnedAt;

    const cooldownUntil = isSpawned
      ? data.joinWindowEndsAt
      : data.nextSpawnAt || 0;

    const duration = isSpawned ? 20 * MINUTE : 3 * HOUR;

    this.renderTimer(
      "nav-camp",
      cooldownUntil,
      duration,
      [
        { below: 5 * MINUTE, color: "yellow" },
        { below: HOUR, color: "orange" },
        { color: "orangered" },
      ],
      true,
    );
  }

  renderBrewingTimer() {
    const activity = App.state.character.activity;

    const bRem = Math.max(0, (activity.brewEndTime || 0) - Date.now());

    const bQueue = activity.brewQueue || [];
    let totalQueueMs = bRem;

    for (let i = 0; i < bQueue.length; i++) {
      const rec = App.POTION_RECIPES[bQueue[i].potionId];
      if (rec) totalQueueMs += rec.brewMs;
    }

    this.renderTimer(
      "nav-alchemy",
      Date.now() + bRem,
      App.POTION_RECIPES[activity.potionId]?.brewMs ?? totalQueueMs,
      [
        { below: 5 * MINUTE, color: "yellow" },
        { below: HOUR, color: "orange" },
        { color: "orangered" },
      ],
      true,
    );
  }

  async renderFarmTimer() {
    const farmPlots = App.state.farmPlots;
    if (!App.state.farmOwned) return;

    if (
      !farmPlots ||
      farmPlots.some((p) => p.growthDuration + p.plantedAt < Date.now())
    ) {
      await fetchFarm();
    }

    const hasSeed = App.state.character.inventory.some((item) =>
      Object.keys(App.SEED_DEFINITIONS).includes(item.itemId),
    );

    const hasEmptyPlot = farmPlots.some((p) => p.state === "empty");

    let cooldownUntil = 0;
    let duration = 0;

    if (hasSeed && hasEmptyPlot) {
      cooldownUntil = 0;
      duration = 0;
    } else if (farmPlots.some((p) => p.state === "ready")) {
      cooldownUntil = 0;
      duration = 0;
    } else if (farmPlots.some((p) => p.state === "growing")) {
      const growing = farmPlots.filter((p) => p.state === "growing");

      let shortest = growing[0];

      for (const plot of growing) {
        if (plot.remainingMs < shortest.remainingMs) {
          shortest = plot;
        }
      }

      cooldownUntil = shortest.plantedAt + shortest.growthDuration;

      duration = shortest.growthDuration || 0;
    }

    this.renderTimer(
      "nav-farm",
      cooldownUntil,
      duration,
      [
        { below: 5 * MINUTE, color: "yellow" },
        { below: HOUR, color: "orange" },
        { color: "orangered" },
      ],
      !hasSeed,
    );
  }

  async renderThieveGuildTimer() {
    const char = App.state.character;

    let shortestCd = Number.MAX_VALUE;
    let duration = 0;

    const hasRob = char.skills?.kieszonkowiec;
    const hasBurglary = char.skills?.otwieranie_zamkow;

    if (!hasRob && !hasBurglary) return;

    if (hasRob) {
      shortestCd = char.robCooldownUntil;
      duration = 3 * HOUR;
    }

    if (hasBurglary) {
      const cd = char.burglaryCooldownUntil;

      if (cd < shortestCd) {
        shortestCd = cd;
        duration = 5 * HOUR;
      }
    }

    this.renderTimer(
      "nav-thieves",
      shortestCd,
      duration,
      [
        { below: 5 * MINUTE, color: "yellow" },
        { below: 30 * MINUTE, color: "orange" },
        { color: "orangered" },
      ],
      false,
    );
  }

  // ─────────────────────────────────────────────
  // core renderer
  // ─────────────────────────────────────────────

  renderTimer(
    elementId,
    cooldownUntil,
    totalDuration,
    thresholds,
    hideWhenReady = false,
  ) {
    const remaining = Math.max(0, cooldownUntil - Date.now());

    const button = document.getElementById(elementId);
    if (!button) return;

    const totalSeconds = Math.ceil(remaining / 1000);

    const hours = Math.floor(totalSeconds / 3600)
      .toString()
      .padStart(2, "0");

    const minutes = Math.floor((totalSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0");

    const seconds = Math.floor(totalSeconds % 60)
      .toString()
      .padStart(2, "0");

    const timeText =
      remaining >= HOUR ? `${hours}:${minutes}` : `${minutes}:${seconds}`;

    let overlay = button.querySelector(".cd-overlay");

    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "cd-overlay";

      overlay.innerHTML = `
        <span class="cd-text"></span>
        <div class="cd-bar-track">
          <div class="cd-bar-fill"></div>
        </div>
      `;

      button.style.position = "relative";
      button.appendChild(overlay);
    }

    const progressPct = remaining > 0 ? (remaining / totalDuration) * 100 : 100;

    const barColor =
      remaining <= 0
        ? "#2ecc71"
        : (
            thresholds.find(
              (t) => t.below !== undefined && remaining < t.below,
            ) ?? thresholds.at(-1)
          ).color;

    const text = overlay.querySelector(".cd-text");
    text.style.background =
      remaining <= 0 ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.8)";

    text.style.padding = "4px";
    text.style.border = remaining <= 0 ? "none" : `1px solid ${barColor}`;
    text.style.borderBottom = "none";
    text.style.color = barColor;
    text.textContent = remaining > 0 ? timeText : "";

    const fill = overlay.querySelector(".cd-bar-fill");
    fill.style.width = `${progressPct}%`;
    fill.style.background = barColor;

    overlay.style.display =
      hideWhenReady && (!remaining || remaining <= 0) ? "none" : "";
  }
}
