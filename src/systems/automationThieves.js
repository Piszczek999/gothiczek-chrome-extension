class ThievesAutomationSystem {
  constructor() {
    this.robTimer = null;
    this.burglaryTimer = null;
  }

  init() {
    if (App.state.character.skills?.kieszonkowiec) {
      this.scheduleRob();
    }

    if (App.state.character.skills?.otwieranie_zamkow) {
      this.scheduleBurglary();
    }
  }

  scheduleRob() {
    clearTimeout(this.robTimer);

    const delay =
      Math.max(0, (App.state.character.robCooldownUntil ?? 0) - Date.now()) +
      SECOND;

    log(`scheduleRob: for ${formatTime(delay)}`);

    this.robTimer = setTimeout(
      () => this.autoRob().catch(console.error),
      delay,
    );
  }

  scheduleBurglary() {
    clearTimeout(this.burglaryTimer);

    const { arenaState } = App.state.character;

    const delay = arenaState.active
      ? 10 * SECOND
      : Math.max(
          0,
          (App.state.character.burglaryCooldownUntil ?? 0) - Date.now(),
        ) + SECOND;

    log(`scheduleBurglary: for ${formatTime(delay)}`);

    this.burglaryTimer = setTimeout(
      () => this.autoBurglary().catch(console.error),
      delay,
    );
  }

  async autoRob() {
    try {
      if (!App.state.character.skills?.kieszonkowiec) return;

      const cooldownLeft =
        (App.state.character.robCooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      const res = await fetch("/api/game/thieves-guild", {
        headers: { Authorization: "Bearer " + token },
      });

      if (!res.ok) return;

      const data = await res.json();

      const target =
        data.targets?.find((t) => t.campId !== "new") ?? data.targets?.[0];

      if (!target) return;

      log("autoRob: rob player", target.name);
      await App._doRob(target.userId, target.name ?? "targetName");
    } catch (e) {
      error("Error fetching data:", e);
    } finally {
      this.scheduleRob();
    }
  }

  async autoBurglary() {
    try {
      if (!App.state.character.skills?.otwieranie_zamkow) return;

      const cooldownLeft =
        (App.state.character.burglaryCooldownUntil ?? 0) - Date.now();

      if (cooldownLeft > 0) return;

      log("autoBurglary: do burglary");
      await App._doBurglary(true);
    } finally {
      this.scheduleBurglary();
    }
  }
}
