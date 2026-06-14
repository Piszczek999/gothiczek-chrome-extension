async function generateCampRaport() {
  async function fetchCampMembers() {
    try {
      const res = await fetch("/api/camps/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) {
        console.error(res);
        return;
      }
      const data = await res.json();
      return data.camps.new.members.concat(
        data.camps.old.members,
        data.camps.swamp.members,
        data.banitaMembers,
      );
    } catch (e) {
      console.error("Error fetching data:", e);
    }
  }

  async function fetchRanking() {
    try {
      const res = await fetch("/api/game/ranking");
      if (!res.ok) {
        console.error(res);
        return;
      }
      return await res.json();
    } catch (e) {
      console.error("Error fetching data:", e);
    }
  }

  function getWeaponByName(name) {
    return App.state.gameData.weapons.find((w) => w.name === name);
  }
  function getArmorByName(name) {
    return App.state.gameData.armors.find((a) => a.name === name);
  }
  function getAmuletByName(name) {
    return App.state.gameData.amulets.find((a) => a.name === name);
  }
  function getBeltByName(name) {
    return App.state.gameData.belts.find((b) => b.name === name);
  }
  function getRingByName(name) {
    return App.state.gameData.rings.find((r) => r.name === name);
  }

  const members = await fetchCampMembers();
  const rankingPlayers = await fetchRanking();

  return members.map((m) => {
    const r = rankingPlayers.find((p) => p.name === m.charName);
    return {
      userId: m.userId,
      campReputation: m.campReputation ?? 0,
      charName: m.charName,
      joinedAt: m.joinedAt ?? 0,
      level: m.level,
      strength: m.strength,
      amulet: getWeaponByName(r.equippedWeaponName)?.damage || 0,
      amulet: getAmuletByName(r.equippedAmuletName)?.damageBonus || 0,
      armor: getArmorByName(r.equippedArmorName)?.defense || 0,
      belt: getBeltByName(r.equippedBeltName)?.damageBonus || 0,
      ring: getRingByName(r.equippedRingName)?.damageBonus || 0,
      campId: r.campId ?? "banita",
      gold: r.gold,
      exp: r.exp,
    };
  });
}
