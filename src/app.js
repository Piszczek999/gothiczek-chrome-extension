const App = (function () {
  const App = {};

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#x27;");
  }

  function escWithLinks(str) {
    var s = String(str == null ? "" : str);
    var result = "";
    var lastIndex = 0;
    var urlRe = /(https:\/\/\S+)/g;
    var match;
    while ((match = urlRe.exec(s)) !== null) {
      result += esc(s.slice(lastIndex, match.index));
      var url = match[1];
      var trail = "";
      var tm = url.match(/[.,!?;:)]+$/);
      if (tm) {
        trail = esc(tm[0]);
        url = url.slice(0, -tm[0].length);
      }
      var eu = esc(url);
      result +=
        '<a href="' +
        eu +
        '" target="_blank" rel="noopener noreferrer" style="font-weight:bold;text-decoration:underline;color:inherit;cursor:pointer">' +
        eu +
        "</a>" +
        trail;
      lastIndex = match.index + match[0].length;
    }
    result += esc(s.slice(lastIndex));
    return result;
  }

  App.state = {
    character: null,
    gameData: null,
    selectedGuardHours: 1,
    currentSection: "hunt",
    socket: null,
    guardInterval: null,
    guardSectionInterval: null,
    rankInterval: null,
    uiInterval: null,
    farmPlots: null,
    farmFetchTime: null,
    selectedSeedPlotIndex: null,
    foragingLocalCycleStart: null,
    foragingRecentDrops: [],
    miningLocalCycleStart: null,
    miningRecentDrops: [],
    monsterDying: false,
    xardasLineIndex: 0,
    xardasTyping: false,
    xardasTimer: null,
    rankingData: [],
    rankingPage: 1,
    rankTab: "general",
    mineRankingData: [],
    mineRankingPage: 1,
    arenaRankingData: [],
    arenaRankingPage: 1,
    tavernMessages: [],
    tavernWhispers: [],
    tavernRanks: {},
    tavernChatAutoScroll: true,
    prisonData: [],
    prisonObservers: [],
    imprisoned: false,
    cachedGuardQuest: null,
    huntSwitchAllowedAt: null,
    huntSwitchTimer: null,
    huntSwitchCountdownInterval: null,
    craftingRecipes: [],
    craftTab: "materials",
    ticketUnread: false,
    respawnCountdownInterval: null,
    campTab: "members",
    campData: null,
    myCampId: null,
    isBanita: false,
    monstrumData: null,
    _monstrumTimer: null,
    _monstrumServerOffset: 0,
    campMonsterBlink: false,
    currentChatChannel: "general",
    campMessages: [],
    campChatRanks: {},
    unreadGeneral: false,
    unreadCamp: false,
    emojiList: [],
    warData: null,
    _warCountdownInterval: null,
    lastBattleResult: null,
    _warJoinAlertShown: new Set(),
    _bagTab: localStorage.getItem("mg_bag_default_tab") || "ekwipunek",
    _fishingNextCastAt: null,
    _fishingRecentCatches: [],
    _fishingTab: "main",
    _fishingBaitExpiresAt: 0,
    _fishingAnglersTimer: null,
    blacklist: [],
  };

  const _featVis = { expedition: false, fishing: false, cooking: false };

  App.POTION_RECIPES = {
    mikstura_lowcy: {
      name: "Mikstura Łowcy",
      brewMs: 20 * 60 * 1000,
      recipe: { jagoda: 3, bagienne_ziele: 3, czarne_ziele: 3 },
      description:
        "Receptura zaginionego łowcy Gorutha z Mrocznego Lasu. Przez kilka minut każde uderzenie mieczem natychmiastowo pokonuje przeciwnika.",
      effectDurationMs: 10 * 60 * 1000,
      effectType: "hunterPotion",
    },
    mikstura_wartownika: {
      name: "Mikstura Wartownika",
      brewMs: 10 * 60 * 1000,
      recipe: { jagoda: 5, bagienne_ziele: 5 },
      description:
        "Sekret straży khoriniskiej przekazywany z ust do ust. Natychmiastowo przyznaje wynagrodzenie za cztery godziny warty.",
      effectDurationMs: null,
      effectType: "guardPotion",
    },
    mikstura_wzrostu: {
      name: "Mikstura Wzrostu",
      brewMs: 30 * 60 * 1000,
      recipe: { czarne_ziele: 3 },
      description:
        "Starożytna wiedza druidów z wyspy Irdorath, zapomniana przez wieki. Wszystkie zasiane zioła na działce natychmiast dojrzewają.",
      effectDurationMs: null,
      effectType: "growthPotion",
    },
    mikstura_kopacza: {
      name: "Mikstura Kopacza",
      brewMs: 15 * 60 * 1000,
      recipe: { jagoda: 1, bagienne_ziele: 1, czarne_ziele: 4 },
      description:
        "Stary sekret górników z Kopalni Khorinis. Przez 20 minut zwiększa szansę wydobycia każdej rudy o 10%.",
      effectDurationMs: 20 * 60 * 1000,
      effectType: "minerPotion",
    },
    wywar_zielarza: {
      name: "Wywar Zielarza",
      brewMs: 25 * 60 * 1000,
      recipe: { cienistrawa: 2, ziele_lecznicze: 3 },
      description:
        "Starożytny przepis zapisany przez zielarzy Khorinis. Przez godzinę podwaja szansę znalezienia rzadkich roślin podczas zbieractwa.",
      effectDurationMs: 60 * 60 * 1000,
      effectType: "foragingPotion",
    },
    wywar_pogromcy: {
      name: "Wywar Pogromcy",
      brewMs: 10 * 60 * 1000,
      recipe: { ziele_lecznicze: 7 },
      description:
        "Tajemna mikstura dawnych pogromców potworów. Przez godzinę zwiększa łączną siłę bojową o 100 punktów podczas walki z monstrum.",
      effectDurationMs: 60 * 60 * 1000,
      effectType: "monsterSlayerPotion",
    },
  };

  App.FORAGING_AREAS = [
    {
      id: "okolice",
      name: "Okolice Khorinis",
      description:
        "Łąki i zarośla tuż za murami miasta. Dobre miejsce dla początkujących — jagody i zioła lecznicze rosną tu niemal wszędzie.",
      levelReq: 1,
      cycleDurationMs: 60000,
      xpPerCycle: 1,
      drops: [
        { itemId: "jagoda", chance: 0.2 },
        { itemId: "ziele_lecznicze", chance: 0.15 },
        { itemId: "mech_lesny", chance: 0.1 },
        { itemId: "nasiona_jagod", chance: 0.08, rare: true },
      ],
    },
    {
      id: "las",
      name: "Mroczny Las",
      description:
        "Gęsty las na południe od Khorinis. Bagienne zioła i jadowite jagody — więcej wartości dla tych, którzy znają leśne ścieżki.",
      levelReq: 2,
      cycleDurationMs: 75000,
      xpPerCycle: 2,
      drops: [
        { itemId: "bagienne_ziele", chance: 0.18 },
        { itemId: "jadowita_jagoda", chance: 0.12 },
        { itemId: "korzenie_lecznicze", chance: 0.12 },
        { itemId: "nasiona_bagiennego_ziela", chance: 0.07, rare: true },
      ],
    },
    {
      id: "bagna",
      name: "Bagna za Obozem",
      description:
        "Rozległe mokradła za Obozem na Bagnie. Torfowce i bagienne kwiaty rosną tu w obfitości — jeśli umiesz je znaleźć.",
      levelReq: 4,
      cycleDurationMs: 100000,
      xpPerCycle: 4,
      drops: [
        { itemId: "bagienne_ziele", chance: 0.15 },
        { itemId: "torfowiec", chance: 0.14 },
        { itemId: "czarne_ziele", chance: 0.12 },
        { itemId: "bagienne_kwiaty", chance: 0.09, rare: true },
        { itemId: "nasiona_bagiennego_ziela", chance: 0.08, rare: true },
      ],
    },
    {
      id: "gory",
      name: "Górskie Zbocza",
      description:
        "Strome zbocza na północ od Khorinis. Górska lawenda i gorzkie korzenie — trudne do zdobycia, niezwykle wartościowe dla alchemika.",
      levelReq: 6,
      cycleDurationMs: 130000,
      xpPerCycle: 6,
      drops: [
        { itemId: "korzenie_gorcze", chance: 0.15 },
        { itemId: "czarne_ziele", chance: 0.13 },
        { itemId: "gorska_lawenda", chance: 0.1, rare: true },
        { itemId: "nasiona_czarnego_ziela", chance: 0.07, rare: true },
      ],
    },
    {
      id: "dolina",
      name: "Dolina Mgieł",
      description:
        "Tajemnicza dolina spowijana wieczną mgłą, znana tylko starym zielarzom. Rośnie tu cienistrawa — jedyny składnik Wywaru Zielarza.",
      levelReq: 8,
      cycleDurationMs: 160000,
      xpPerCycle: 8,
      drops: [
        { itemId: "czarne_ziele", chance: 0.14 },
        { itemId: "korzenie_lecznicze", chance: 0.1 },
        { itemId: "mglista_ros", chance: 0.09, rare: true },
        { itemId: "cienistrawa", chance: 0.1, rare: true },
      ],
    },
  ];

  App.FORAGING_XP_TABLE = [
    0, 1000, 1500, 3000, 6000, 7000, 10000, 15000, 30000, 45000,
  ];
  App.FORAGING_LEVEL_NAMES = [
    "",
    "Zbieracz",
    "Znawca Ziół",
    "Tropiciel Roślin",
    "Zielarz",
    "Starszy Zielarz",
    "Mistrz Ziół",
    "Wielki Zielarz",
    "Arcymistrz Zbieractwa",
    "Legendarny Zielarz",
    "Bóg Zielarstwa",
  ];

  App.MINING_AREAS = [
    {
      id: "main",
      name: "Główna Kopalnia",
      description:
        "Najdłużej eksploatowany szyb kopalni Khorinis. Podstawowe surowce w obfitości.",
      levelReq: 1,
      cycleDurationMs: 30000,
      displayName: "głównej kopalni Khorinis",
      materials: [
        { type: "ore", itemId: "brylka_rudy", label: "Bryłka Rudy", weight: 4 },
        {
          type: "coal",
          itemId: "brylka_wegla",
          label: "Bryłka Węgla",
          weight: 3,
        },
        {
          type: "sulphur",
          itemId: "brylka_siarki",
          label: "Bryłka Siarki",
          weight: 2,
        },
        {
          type: "gold",
          itemId: "brylka_zlota",
          label: "Bryłka Złota",
          weight: 1,
        },
      ],
    },
    {
      id: "shaft",
      name: "Boczny Szyb",
      description:
        "Niższy poziom kopalni z bogatymi złożami siarki i żelaza. Wymaga doświadczenia.",
      levelReq: 20,
      cycleDurationMs: 30000,
      displayName: "bocznym szybie kopalni",
      materials: [
        {
          type: "sulphur",
          itemId: "brylka_siarki",
          label: "Bryłka Siarki",
          weight: 1,
        },
        {
          type: "iron",
          itemId: "brylka_zelaza",
          label: "Bryłka Żelaza",
          weight: 1,
        },
      ],
    },
    {
      id: "bottom",
      name: "Dno Kopalni",
      description:
        "Najgłębszy i najniebezpieczniejszy poziom. Kryje rzadką czarną rudę i złoto.",
      levelReq: 35,
      cycleDurationMs: 30000,
      displayName: "dnie kopalni",
      materials: [
        {
          type: "black_ore",
          itemId: "brylka_czarnej_rudy",
          label: "Bryłka Czarnej Rudy",
          weight: 1,
        },
        {
          type: "gold",
          itemId: "brylka_zlota",
          label: "Bryłka Złota",
          weight: 1,
        },
      ],
    },
  ];
  App.MINING_LEVEL_NAMES = [
    "Nowicjusz",
    "Pomocnik",
    "Wykopywacz",
    "Kopacz",
    "Górnik",
    "Doświadczony Górnik",
    "Weterański Górnik",
    "Ekspert",
    "Mistrz Wydobycia",
    "Wielki Kopacz",
    "Legendarny Kret",
  ];
  App._miningMaterialNames = {
    ore: "Ruda",
    coal: "Węgiel",
    sulphur: "Siarka",
    gold: "Złoto",
    iron: "Żelazo",
    black_ore: "Czarna Ruda",
  };
  App._miningXpTable = [0, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14];
  App._miningXpNeeded = function (level) {
    if (level >= 1 && level <= 10) return App._miningXpTable[level];
    return Math.floor(14 * Math.pow(1.18, level - 10));
  };
  App.FISHING_LEVEL_NAMES = [
    "",
    "Nowicjusz Wędkarski",
    "Wędkarz",
    "Wędkarz",
    "Wędkarz",
    "Rybak",
    "Rybak",
    "Rybak",
    "Rybak",
    "Rybak",
    "Doświadczony Rybak",
    "Doświadczony Rybak",
    "Doświadczony Rybak",
    "Doświadczony Rybak",
    "Doświadczony Rybak",
    "Starszy Rybak",
    "Starszy Rybak",
    "Starszy Rybak",
    "Starszy Rybak",
    "Starszy Rybak",
    "Mistrz Wędkarstwa",
    "Mistrz Wędkarstwa",
    "Mistrz Wędkarstwa",
    "Mistrz Wędkarstwa",
    "Mistrz Wędkarstwa",
    "Wielki Wędkarz",
    "Wielki Wędkarz",
    "Wielki Wędkarz",
    "Wielki Wędkarz",
    "Wielki Wędkarz",
    "Arcymistrz Wędkarski",
    "Arcymistrz Wędkarski",
    "Arcymistrz Wędkarski",
    "Arcymistrz Wędkarski",
    "Arcymistrz Wędkarski",
    "Łowca Głębin",
    "Łowca Głębin",
    "Łowca Głębin",
    "Łowca Głębin",
    "Łowca Głębin",
    "Mistrz Sieci",
    "Mistrz Sieci",
    "Mistrz Sieci",
    "Mistrz Sieci",
    "Mistrz Sieci",
    "Pan Jezior",
    "Pan Jezior",
    "Pan Jezior",
    "Pan Jezior",
    "Pan Jezior",
  ];

  App.SEED_DEFINITIONS = {
    nasiona_jagod: {
      name: "Nasiona jagód",
      growthMs: 3600000,
      yieldName: "Jagoda",
      yieldItemId: "jagoda",
    },
    nasiona_bagiennego_ziela: {
      name: "Nasiona bagiennego ziela",
      growthMs: 10800000,
      yieldName: "Bagienne ziele",
      yieldItemId: "bagienne_ziele",
    },
    nasiona_czarnego_ziela: {
      name: "Nasiona czarnego ziela",
      growthMs: 18000000,
      yieldName: "Czarne ziele",
      yieldItemId: "czarne_ziele",
    },
  };

  App.CRAFT_NOSELL = new Set([
    "brylka_rudy",
    "brylka_zlota",
    "brylka_siarki",
    "brylka_wegla",
    "brylka_zelaza",
    "brylka_czarnej_rudy",
    "skora_owcy",
    "skora_wilka",
    "skora_kretoszczura",
    "skora_bestii",
    "podpalka",
    "spoiwo",
    "magiczny_klejnot",
    "element_bizuterii",
    "zelazna_sztabka",
    "czarny_ksztaltek",
    "klamra",
    "garbowana_skora",
    "wzmacniana_skora",
    "twarda_skora",
    "pierscien_sily",
    "pierscien_potegi",
    "pierscien_wladzy",
    "pierscien_zahartowany",
    "pierscien_kutego_zelaza",
    "pierscien_mistrza_kuzni",
    "pierscien_czarnego_zelaza",
    "pierscien_straznika_kopalni",
    "pierscien_komandora",
    "pierscien_wladcy_rudy",
    "amulet_giganta",
    "amulet_tytana",
    "amulet_niezlomnego",
    "amulet_hartownika",
    "amulet_zelaznej_woli",
    "amulet_mistrza_zelaza",
    "amulet_czarnej_iskry",
    "amulet_straznika_bariery",
    "amulet_starego_obozu",
    "amulet_sniacego",
    "pas_wedrowca",
    "pas_straznika",
    "pas_gladiatora",
    "pas_zahartowany",
    "pas_zelaznego_lancucha",
    "pas_kutego_zelaza",
    "pas_czarnego_zelaza",
    "pas_runicznego_zelaza",
    "pas_mistrza_kopalni",
    "pas_wladcy_bariery",
  ]);

  App.FORAGING_IDS = new Set([
    "ziele_lecznicze",
    "mech_lesny",
    "jadowita_jagoda",
    "korzenie_lecznicze",
    "torfowiec",
    "bagienne_kwiaty",
    "korzenie_gorcze",
    "gorska_lawenda",
    "mglista_ros",
    "cienistrawa",
  ]);

  App.MONSTER_GIF_MAP = {
    0: "/potwory/chrzaszcz.gif",
    1: "/potwory/owca.gif",
    2: "/potwory/wilk.gif",
    3: "/potwory/olbrzymi%20szczur.gif",
    4: "/potwory/goblin.gif",
    5: "/potwory/kretoszczur.gif",
    6: "/potwory/olbrzymi%20szczur.gif",
    7: "/potwory/polna%20bestia.gif",
    8: "/potwory/wilk.gif",
    9: "/potwory/krwiopijca.gif",
    10: "/potwory/%C5%9Bcierwojad.gif",
    11: "/potwory/topielec.gif",
    12: "/potwory/jaszczur.gif",
    13: "/potwory/pelzacz.gif",
    14: "/potwory/goblin.gif",
    15: "/potwory/czarny%20goblin.gif",
    16: "/potwory/warg.gif",
    17: "/potwory/harpia.gif",
    18: "/potwory/kamienny_golem.gif",
    19: "/potwory/z%C4%99bacz.gif",
    20: "/potwory/smoczy%20z%C4%99bacz.gif",
    21: "/potwory/ognisty%20jaszczur.gif",
    22: "/potwory/goblin%20szkielet.gif",
    23: "/potwory/szkielet.gif",
    24: "/potwory/szkielet_wojownik.gif",
    25: "/potwory/szkielet%20mag.gif",
    26: "/potwory/lodowy_golem.gif",
    27: "/potwory/waz%20blotny.gif",
    28: "/potwory/bagienny_golem.gif",
    30: "/potwory/jaszczuroczlek.gif",
    31: "/potwory/poszukiwacz.gif",
    32: "/potwory/pan_cienia.gif",
    33: "/potwory/cieniostwor.gif",
    34: "/potwory/szkielet_cieniostwora.gif",
    35: "/potwory/troll.gif",
    36: "/potwory/demon.gif",
    37: "/potwory/ork%20elita.gif",
    38: "/potwory/czarny_troll.gif",
    40: "/potwory/smok_bagienny.gif",
    41: "/potwory/smok_kamienny.gif",
    42: "/potwory/smok_lodowy.gif",
    43: "/potwory/smok_ognisty.gif",
    44: "/potwory/smok_ozywieniec.gif",
    29: "/potwory/ognisty_golem.gif",
    39: "/potwory/ksiaze_demonow.gif",
  };

  App.MONSTER_PNG_MAP = (function () {
    var m = {};
    Object.keys(App.MONSTER_GIF_MAP).forEach(function (k) {
      m[k] = App.MONSTER_GIF_MAP[k].replace(/\.gif$/, ".png");
    });
    return m;
  })();

  App.getMonsterMode = function () {
    var v = localStorage.getItem("mg_monster_mode");
    return v === "animated" || v === "new" ? v : "classic";
  };

  App.setMonsterMode = function (mode) {
    if (mode !== "classic" && mode !== "animated" && mode !== "new")
      mode = "classic";
    localStorage.setItem("mg_monster_mode", mode);
    var btns = document.querySelectorAll("[data-monster-mode]");
    btns.forEach(function (b) {
      var active = b.getAttribute("data-monster-mode") === mode;
      b.style.border =
        "1px solid " + (active ? "var(--gold)" : "var(--border)");
      b.style.background = active ? "rgba(200,160,60,0.12)" : "transparent";
      b.style.color = active ? "var(--gold)" : "var(--text3)";
    });
    App.renderMonsters();
    App.renderActivityDisplay();
    var token = localStorage.getItem("mg_token");
    if (token) {
      fetch("/api/game/log-pref", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ key: "monster_mode", value: mode }),
      }).catch(function () {});
    }
  };

  App.getChatLines = function () {
    var v = parseInt(localStorage.getItem("mg_chat_lines"), 10);
    return !isNaN(v) && v >= 5 && v <= 30 ? v : 9;
  };

  App.applyChatLines = function () {
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) return;
    var px = App.getChatLines() * 20 + "px";
    chatEl.style.height = px;
    chatEl.style.maxHeight = px;
  };

  App.setChatLines = function (n) {
    n = Math.max(5, Math.min(30, parseInt(n, 10) || 9));
    localStorage.setItem("mg_chat_lines", String(n));
    App.applyChatLines();
    var lbl = document.getElementById("chat-lines-label");
    if (lbl) lbl.textContent = n + " linii";
  };

  App.getStickyHeader = function () {
    return localStorage.getItem("mg_sticky_header") === "1";
  };

  App.applyStickyHeader = function () {
    document.body.classList.toggle("sticky-header", App.getStickyHeader());
  };

  App.setStickyHeader = function (val) {
    localStorage.setItem("mg_sticky_header", val ? "1" : "0");
    App.applyStickyHeader();
    App._updateActivityTimers();
    var btn = document.getElementById("opt-sticky-header-btn");
    if (btn) {
      btn.style.background = val ? "rgba(200,160,60,0.12)" : "transparent";
      btn.style.border = "1px solid " + (val ? "var(--gold)" : "var(--border)");
      btn.style.color = val ? "var(--gold)" : "var(--text3)";
      btn.textContent = val ? "Włączony" : "Wyłączony";
    }
  };

  App.getMonsterImg = function (monsterId, forActivity) {
    var id = parseInt(monsterId) || 0;
    var mode = App.getMonsterMode();
    var map =
      mode === "animated"
        ? App.MONSTER_GIF_MAP
        : mode === "new"
          ? App.MONSTER_PNG_MAP
          : null;
    if (map && map[id]) {
      var size = forActivity ? 90 : 80;
      var centeredIds = new Set([
        0, 1, 17, 18, 23, 24, 26, 28, 29, 30, 32, 34, 35, 36, 38, 39, 40, 41,
        42, 43, 44,
      ]);
      var centered =
        mode === "new" || centeredIds.has(id) ? " monster-gif-center" : "";
      return (
        '<img src="' +
        map[id] +
        '" class="monster-gif' +
        centered +
        (forActivity ? " monster-gif-lg" : "") +
        '" width="' +
        size +
        '" height="' +
        size +
        '" alt="" loading="lazy">'
      );
    }
    return App.getMonsterSvg(monsterId);
  };

  App.xardasLines = [
    "Nareszcie. Myślałem, że już po tobie. Wygnanie Śniącego wyzwoliła niewyobrażalne siły. Zniszczenie Bariery było dopiero początkiem.",
    "Wszystkie istoty, które żyły w dolinie, zostały wezwane przez potężnego pana. Zgromadził on armię w głębi Górniczej Doliny. Armię ciemności... Smoków!",
    "Ruszaj, Khorinis Cię potrzebuje!",
  ];

  App.syncCharacter = async function () {
    const token = localStorage.getItem("mg_token");
    if (!token) return;
    try {
      const res = await fetch("/api/game/character", {
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.character) {
          App.state.character = data.character;
          App.fixServerTimestamps(App.state.character);
          App.updateCharacterUI(App.state.character);
          if (App.state.currentSection === "bag") App.renderBag();
          if (App.state.currentSection === "shop") App.renderShop();
          if (App.state.currentSection === "hunt") App.renderMonsters();
          if (App.state.currentSection === "red-lantern")
            App.renderRedLantern();
          if (App.state.currentSection === "barber") App.renderBarber();
          if (App.state.currentSection === "fishing") App.renderFishingView();
        }
      }
    } catch (e) {}
  };

  App.fetchOnlineCount = async function () {
    try {
      const res = await fetch("/api/game/online");
      if (!res.ok) return;
      const data = await res.json();
      const count = data.count || 0;
      const authEl = document.getElementById("online-auth-count");
      if (authEl) authEl.textContent = count;
      const gameEl = document.getElementById("online-game-count");
      if (gameEl) gameEl.textContent = count + " osób online";
    } catch (e) {}
  };

  App.init = async function () {
    const token = localStorage.getItem("mg_token");
    await App.loadGameData();
    App.fetchOnlineCount();
    setInterval(App.fetchOnlineCount, 30000);
    if (token) {
      await App.loadCraftingRecipes();
      await App.fetchCharacter();
    } else {
      App.showScreen("auth-screen");
    }
    App.setupColorPickers();
    App.initKronika();
  };

  App.loadGameData = async function () {
    const res = await fetch("/api/game/data");
    if (res.ok) App.state.gameData = await res.json();
  };

  App.loadCraftingRecipes = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/crafting/recipes", {
        headers: { Authorization: "Bearer " + token },
      });
      if (res.ok) App.state.craftingRecipes = await res.json();
    } catch (e) {}
  };

  App.showScreen = function (id) {
    [
      "loading-screen",
      "auth-screen",
      "char-create-screen",
      "xardas-screen",
      "game-screen",
    ].forEach((s) => {
      const el = document.getElementById(s);
      if (el) el.classList.add("hidden");
    });
    const target = document.getElementById(id);
    if (target) target.classList.remove("hidden");
  };

  App.switchAuthTab = function (tab) {
    document
      .getElementById("tab-login")
      .classList.toggle("active", tab === "login");
    document
      .getElementById("tab-register")
      .classList.toggle("active", tab === "register");
    const lf = document.getElementById("login-form");
    const rf = document.getElementById("register-form");
    if (lf) lf.classList.toggle("hidden", tab !== "login");
    if (rf) rf.classList.toggle("hidden", tab !== "register");
  };

  App.doLogin = async function () {
    const login = document.getElementById("login-user").value.trim();
    const password = document.getElementById("login-pass").value;
    const errEl = document.getElementById("login-error");
    errEl.textContent = "";
    errEl.classList.add("hidden");
    try {
      var _fp = null;
      try {
        if (window.getFingerprint) _fp = await window.getFingerprint();
      } catch (e) {}
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password, fp: _fp }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || "Błąd logowania";
        errEl.classList.remove("hidden");
        if (data.locked)
          errEl.style.cssText =
            "font-size:0.9rem;font-weight:bold;border-color:#c0392b;background:rgba(139,26,26,0.5)";
        else errEl.style.cssText = "";
        return;
      }
      errEl.style.cssText = "";
      localStorage.setItem("mg_token", data.token);
      if (data.userId) localStorage.setItem("mg_userId", data.userId);
      await App.fetchCharacter();
    } catch (e) {
      errEl.textContent = "Błąd połączenia z serwerem";
      errEl.classList.remove("hidden");
    }
  };

  App.openPrivacyModal = function () {
    document.getElementById("privacy-modal").classList.remove("hidden");
  };
  App.closePrivacyModal = function () {
    document.getElementById("privacy-modal").classList.add("hidden");
  };
  App.acceptPrivacyNotice = function () {
    localStorage.setItem("mg_privacy_v1", "1");
    document.getElementById("privacy-notice-modal").classList.add("hidden");
  };
  App._checkPrivacyNotice = function () {
    if (!localStorage.getItem("mg_privacy_v1")) {
      document
        .getElementById("privacy-notice-modal")
        .classList.remove("hidden");
    }
  };

  App.doRegister = async function () {
    const login = document.getElementById("reg-user").value.trim();
    const password = document.getElementById("reg-pass").value;
    const password2 = document.getElementById("reg-pass2").value;
    const errEl = document.getElementById("register-error");
    errEl.textContent = "";
    errEl.classList.add("hidden");
    if (!document.getElementById("reg-privacy").checked) {
      errEl.textContent = "Zaakceptuj politykę prywatności, aby kontynuować.";
      errEl.classList.remove("hidden");
      return;
    }
    if (password !== password2) {
      errEl.textContent = "Hasła się nie zgadzają";
      errEl.classList.remove("hidden");
      return;
    }
    try {
      var _fpReg = null;
      try {
        if (window.getFingerprint) _fpReg = await window.getFingerprint();
      } catch (e) {}
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password, fp: _fpReg }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || "Błąd rejestracji";
        errEl.classList.remove("hidden");
        return;
      }
      localStorage.setItem("mg_token", data.token);
      if (data.userId) localStorage.setItem("mg_userId", data.userId);
      await App.fetchCharacter();
    } catch (e) {
      errEl.textContent = "Błąd połączenia z serwerem";
      errEl.classList.remove("hidden");
    }
  };

  App.logout = function () {
    var _logoutToken = localStorage.getItem("mg_token");
    if (_logoutToken) {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { Authorization: "Bearer " + _logoutToken },
      }).catch(function () {});
    }
    localStorage.removeItem("mg_token");
    localStorage.removeItem("mg_userId");
    if (App.state.socket) App.state.socket.disconnect();
    if (App.state.guardInterval) clearInterval(App.state.guardInterval);
    if (App.state.guardSectionInterval)
      clearInterval(App.state.guardSectionInterval);
    if (App.state.rankInterval) clearInterval(App.state.rankInterval);
    if (App.state.uiInterval) clearInterval(App.state.uiInterval);
    if (App.state.brewCountdownInterval)
      clearInterval(App.state.brewCountdownInterval);
    window.location.reload();
  };

  App.fetchCharacter = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/character", {
        headers: { Authorization: "Bearer " + token },
      });
      if (res.status === 404) {
        App.showScreen("char-create-screen");
        return;
      }
      if (!res.ok) {
        localStorage.removeItem("mg_token");
        localStorage.removeItem("mg_userId");
        App.showScreen("auth-screen");
        return;
      }
      const data = await res.json();
      App.state.character = data.character || data;
      App.state.blacklist = App.state.character.blacklist || [];
      App.fixServerTimestamps(App.state.character);
      _featVis.expedition = !!App.state.character.expeditionVisible;
      _featVis.fishing = !!App.state.character.fishingVisible;
      _featVis.cooking = !!App.state.character.cookingVisible;
      App._applyExpeditionVisibility();
      App._applyFishingVisibility();
      App._applyCookingVisibility();
      if (data.offlineEvents && data.offlineEvents.length > 0) {
        App.showOfflineSummary(data.offlineEvents);
      }
      if (!App.state.character.xardasShown) {
        App.showXardasDialog();
      } else {
        App.enterGame();
        if (App.state.character.imprisoned) {
          App.state.imprisoned = true;
          App.applyImprisonmentLockdown();
        }
      }
    } catch (e) {
      App.showScreen("auth-screen");
    }
  };

  App._softRefreshInventory = async function () {
    var token = localStorage.getItem("mg_token");
    if (!token || !App.state.character) return;
    try {
      var res = await fetch("/api/game/character", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      var data = await res.json();
      var fresh = data.character || data;
      if (!App.state.character) return;
      if (fresh.inventory !== undefined)
        App.state.character.inventory = fresh.inventory;
      if (fresh.gold !== undefined) App.state.character.gold = fresh.gold;
      if (App.state.currentSection === "crafting") App.renderCrafting();
      else if (App.state.currentSection === "alchemy") App.renderAlchemy();
      else if (App.state.currentSection === "bag") App.renderBag();
    } catch (e) {}
  };

  App.createCharacter = async function () {
    const name = document.getElementById("char-name").value.trim();
    const hairColor = document.getElementById("color-hair").value;
    const shirtColor = document.getElementById("color-shirt").value;
    const pantsColor = document.getElementById("color-pants").value;
    const errEl = document.getElementById("char-create-error");
    errEl.textContent = "";
    errEl.classList.add("hidden");
    if (!name) {
      errEl.textContent = "Podaj imię postaci";
      errEl.classList.remove("hidden");
      return;
    }
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/character/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ name, hairColor, shirtColor, pantsColor }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || "Błąd tworzenia postaci";
        errEl.classList.remove("hidden");
        return;
      }
      App.state.character = data.character || data;
      _featVis.expedition = !!App.state.character.expeditionVisible;
      _featVis.fishing = !!App.state.character.fishingVisible;
      _featVis.cooking = !!App.state.character.cookingVisible;
      App._applyExpeditionVisibility();
      App._applyFishingVisibility();
      App._applyCookingVisibility();
      App.showXardasDialog();
    } catch (e) {
      errEl.textContent = "Błąd połączenia z serwerem";
      errEl.classList.remove("hidden");
    }
  };

  App.setupColorPickers = function () {
    const pairs = [
      ["color-hair", ["cp-hair"]],
      ["color-shirt", ["cp-shirt", "cp-arm1", "cp-arm2"]],
      ["color-pants", ["cp-pants", "cp-leg1", "cp-leg2"]],
    ];
    pairs.forEach(([pickId, svgIds]) => {
      const picker = document.getElementById(pickId);
      if (!picker) return;
      picker.addEventListener("input", function () {
        svgIds.forEach((sid) => {
          const el = document.getElementById(sid);
          if (el) el.setAttribute("fill", picker.value);
        });
      });
    });
  };

  App.showXardasDialog = function () {
    App.showScreen("xardas-screen");
    document.getElementById("xardas-screen").classList.remove("hidden");
    App.state.xardasLineIndex = 0;
    App.typeXardasLine(0);
  };

  App.typeXardasLine = function (index) {
    const textEl = document.getElementById("xardas-text");
    if (!textEl) return;
    const line = App.xardasLines[index];
    textEl.textContent = "";
    App.state.xardasTyping = true;
    let i = 0;
    if (App.state.xardasTimer) clearInterval(App.state.xardasTimer);
    App.state.xardasTimer = setInterval(function () {
      if (i < line.length) {
        textEl.textContent += line[i];
        i++;
      } else {
        clearInterval(App.state.xardasTimer);
        App.state.xardasTyping = false;
      }
    }, 30);
    const counter = document.getElementById("xardas-counter");
    if (counter)
      counter.textContent = index + 1 + " / " + App.xardasLines.length;
  };

  App.xardasNext = async function () {
    if (App.state.xardasTyping) {
      clearInterval(App.state.xardasTimer);
      App.state.xardasTyping = false;
      const textEl = document.getElementById("xardas-text");
      if (textEl)
        textEl.textContent = App.xardasLines[App.state.xardasLineIndex];
      return;
    }
    App.state.xardasLineIndex++;
    if (App.state.xardasLineIndex < App.xardasLines.length) {
      App.typeXardasLine(App.state.xardasLineIndex);
    } else {
      const token = localStorage.getItem("mg_token");
      try {
        await fetch("/api/game/xardas-done", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
        });
        if (App.state.character) App.state.character.xardasShown = true;
      } catch (e) {}
      App.enterGame();
    }
  };

  App.enterGame = function () {
    App.showScreen("game-screen");
    App._loadWhispers();
    App.loadCraftingRecipes();
    App._prefetchCampState();

    var _char = App.state.character;
    if (
      _char &&
      _char.activity &&
      _char.activity.type === "foraging" &&
      _char.activity.remainingMs !== undefined
    ) {
      var _fArea =
        App.FORAGING_AREAS.find(function (a) {
          return a.id === _char.activity.areaId;
        }) || App.FORAGING_AREAS[0];
      App.state.foragingLocalCycleStart =
        Date.now() - (_fArea.cycleDurationMs - _char.activity.remainingMs);
    }
    if (_char && _char.activity && _char.activity.type === "fishing") {
      App.state._fishingNextCastAt =
        Date.now() +
        Math.max(
          0,
          _char.activity.nextCastIn !== undefined
            ? _char.activity.nextCastIn
            : 60000,
        );
    }
    App.updateCharacterUI(_char);
    App.connectSocket();
    App.music.init();
    App.loadEmojis();
    App._checkNewsUnread();
    App._checkPrivacyNotice();
    if (_char && _char.activity && _char.activity.type === "mining") {
      if (_char.activity.remainingMs !== undefined) {
        var _mnEnterArea =
          App.MINING_AREAS.find(function (a) {
            return a.id === (_char.activity.mineId || "main");
          }) || App.MINING_AREAS[0];
        App.state.miningLocalCycleStart =
          Date.now() -
          (_mnEnterArea.cycleDurationMs - _char.activity.remainingMs);
      }
      App.showSection("mine");
    } else {
      App.showSection("hunt");
    }
    if (App.state.rankInterval) clearInterval(App.state.rankInterval);
    App.state.rankInterval = setInterval(function () {
      if (App.state.currentSection === "rank") App.renderRanking(false);
    }, 15000);
    App.state.uiInterval = setInterval(function () {
      var char = App.state.character;
      if (!char) return;
      if (App.state.currentSection === "farm" && App.state.farmPlots) {
        App.renderFarmGrid();
      }
      if (char.activity && char.activity.type === "foraging") {
        var _uiArea =
          App.FORAGING_AREAS.find(function (a) {
            return a.id === char.activity.areaId;
          }) || App.FORAGING_AREAS[0];
        var _uiCycleDur = _uiArea.cycleDurationMs;
        var elapsed = App.state.foragingLocalCycleStart
          ? Date.now() - App.state.foragingLocalCycleStart
          : 0;
        var pct = Math.min(100, Math.round((elapsed / _uiCycleDur) * 100));
        var remaining = Math.max(0, _uiCycleDur - elapsed);
        var actFill = document.querySelector(
          "#activity-display .foraging-progress-fill",
        );
        if (actFill) actFill.style.width = pct + "%";
        var actRem = document.querySelector(
          "#activity-display .foraging-remaining",
        );
        if (actRem) actRem.textContent = App.formatDuration(remaining);
        var cycFill = document.querySelector(
          "#foraging-container .foraging-cycle-fill",
        );
        if (cycFill) cycFill.style.width = pct + "%";
        var cycRem = document.querySelector(
          "#foraging-container .foraging-remaining",
        );
        if (cycRem) cycRem.textContent = App.formatDuration(remaining);
      }
      if (
        char.activity &&
        char.activity.type === "mining" &&
        App.state.miningLocalCycleStart
      ) {
        var _mnId2 = char.activity.mineId || char.activity.mineType || "main";
        var _mnArea2 =
          App.MINING_AREAS.find(function (a) {
            return a.id === _mnId2;
          }) || App.MINING_AREAS[0];
        var _mnCycleDur2 = _mnArea2.cycleDurationMs;
        var _mnElapsed2 = Date.now() - App.state.miningLocalCycleStart;
        var _mnPct2 = Math.min(
          100,
          Math.round((_mnElapsed2 / _mnCycleDur2) * 100),
        );
        var _mnRem2 = Math.max(0, _mnCycleDur2 - _mnElapsed2);
        var _mnActFill = document.querySelector(
          "#activity-display .mining-cycle-fill",
        );
        if (_mnActFill) _mnActFill.style.width = _mnPct2 + "%";
        var _mnActRem = document.querySelector(
          "#activity-display .mining-remaining",
        );
        if (_mnActRem) _mnActRem.textContent = App.formatDuration(_mnRem2);
        var _mnCycFill = document.querySelector(
          "#mine-game-root .mining-cycle-fill",
        );
        if (_mnCycFill) _mnCycFill.style.width = _mnPct2 + "%";
        var _mnCycRem = document.querySelector(
          "#mine-game-root .mining-remaining",
        );
        if (_mnCycRem) _mnCycRem.textContent = App.formatDuration(_mnRem2);
      }
      if (
        char.activity &&
        char.activity.type === "fishing" &&
        App.state._fishingNextCastAt
      ) {
        var _fishRem2 = Math.max(0, App.state._fishingNextCastAt - Date.now());
        var _fishPct2 = Math.min(
          100,
          Math.round((1 - _fishRem2 / 60000) * 100),
        );
        var _fishFill = document.querySelector(
          "#activity-display .fishing-cast-fill",
        );
        if (_fishFill) _fishFill.style.width = _fishPct2 + "%";
        var _fishRemEl = document.querySelector(
          "#activity-display .fishing-cast-remaining",
        );
        if (_fishRemEl) _fishRemEl.textContent = App.formatDuration(_fishRem2);
        var _fishFill2 = document.querySelector(
          "#fishing-container .fishing-cast-fill",
        );
        if (_fishFill2) _fishFill2.style.width = _fishPct2 + "%";
        var _fishCd = document.querySelector(
          "#fishing-container .fishing-cast-countdown",
        );
        if (_fishCd) _fishCd.textContent = App.formatDuration(_fishRem2);
      }
      var _baitCd = document.getElementById("fishing-bait-countdown");
      if (_baitCd && App.state._fishingBaitExpiresAt) {
        _baitCd.textContent = App.formatDuration(
          Math.max(0, App.state._fishingBaitExpiresAt - Date.now()),
        );
      }
      if (
        char.activity &&
        char.activity.type === "brewing" &&
        char.activity.brewEndTime
      ) {
        var brewRemMs = Math.max(0, char.activity.brewEndTime - Date.now());
        var brewRec =
          App.POTION_RECIPES && App.POTION_RECIPES[char.activity.potionId];
        var brewTotal = brewRec ? brewRec.brewMs : 1;
        var brewPct = Math.min(
          100,
          Math.round((1 - brewRemMs / brewTotal) * 100),
        );
        var actBrewFill = document.querySelector(
          "#activity-display .brewing-fill",
        );
        if (actBrewFill) actBrewFill.style.width = brewPct + "%";
        var actBrewRem = document.querySelector(
          "#activity-display .brewing-remaining",
        );
        if (actBrewRem) actBrewRem.textContent = App.formatDuration(brewRemMs);
        if (App.state.currentSection === "alchemy") {
          var alcFill = document.getElementById("alchemy-brew-fill");
          if (alcFill) alcFill.style.width = brewPct + "%";
          var alcRem = document.getElementById("alchemy-brew-remaining");
          if (alcRem) alcRem.textContent = App.formatDuration(brewRemMs);
          var alcQueueTotal = document.getElementById("alchemy-queue-total");
          if (
            alcQueueTotal &&
            char.activity.brewQueue &&
            char.activity.brewQueue.length > 0
          ) {
            var _hasBrew5Qt = !!(
              App.state.campData &&
              App.state.myCampId &&
              App.state.campData[App.state.myCampId] &&
              App.state.campData[App.state.myCampId].bonus &&
              App.state.campData[App.state.myCampId].bonus.type === "brew5"
            );
            var _effMsQt = function (rec) {
              return _hasBrew5Qt ? 5 * 60 * 1000 : rec ? rec.brewMs : 0;
            };
            var _totalQt = brewRemMs;
            for (var _qi = 0; _qi < char.activity.brewQueue.length; _qi++) {
              var _qRec =
                App.POTION_RECIPES[char.activity.brewQueue[_qi].potionId];
              if (_qRec) _totalQt += _effMsQt(_qRec);
            }
            alcQueueTotal.textContent = App.formatDuration(_totalQt);
          }
        }
      }
      if (
        char.activity &&
        char.activity.type === "cooking" &&
        char.activity.cookEndTime
      ) {
        var ckRemMs2 = Math.max(0, char.activity.cookEndTime - Date.now());
        var actCkRem = document.getElementById("cooking-act-remaining");
        if (actCkRem) actCkRem.textContent = App.formatDuration(ckRemMs2);
        var ckRec2 =
          App._COOKING_RECIPES && App._COOKING_RECIPES[char.activity.recipeId];
        var ckTotal2 = ckRec2 ? ckRec2.cookTimeMs : 1;
        var ckPct2 = Math.max(
          0,
          Math.min(100, Math.round((1 - ckRemMs2 / ckTotal2) * 100)),
        );
        var actCkFill = document.querySelector(
          "#activity-display .alchemy-progress-fill",
        );
        if (actCkFill) actCkFill.style.width = ckPct2 + "%";
        var ckTimerEl = document.getElementById("cooking-timer");
        if (ckTimerEl)
          ckTimerEl.textContent = "Pozostało: " + _fmtCookMs(ckRemMs2);
      }
      if (App.state.currentSection === "quests") {
        var dqTimer = document.getElementById("dq-timer");
        if (dqTimer) {
          var dqRem = App.msUntilMidnight();
          if (dqRem <= 0) {
            if (!App.state._dqMidnightRendered) {
              App.state._dqMidnightRendered = true;
              App.renderQuests();
            }
          } else {
            App.state._dqMidnightRendered = false;
            dqTimer.textContent = App.formatDuration(dqRem);
          }
        }
      }
      if (App.state.currentSection === "arena") {
        var arenaCdEl = document.getElementById("arena-cd-timer");
        if (arenaCdEl) {
          var as = App.state.character && App.state.character.arenaState;
          var cdRem =
            as && as.cooldownUntil
              ? Math.max(0, as.cooldownUntil - Date.now())
              : 0;
          if (cdRem <= 0) {
            App.renderArena();
          } else {
            arenaCdEl.textContent = App.formatDuration(cdRem);
          }
        }
        var arenaNextEl = document.getElementById("arena-next-timer");
        if (arenaNextEl) {
          var as2 = App.state.character && App.state.character.arenaState;
          var nextRem =
            as2 && as2.nextBattleAt
              ? Math.max(0, as2.nextBattleAt - Date.now())
              : 0;
          arenaNextEl.textContent =
            nextRem > 0 ? App.formatDuration(nextRem) : "Lada moment...";
        }
      }
      if (App.state.currentSection === "daily") {
        var drTimer = document.getElementById("dr-timer");
        if (drTimer) {
          var drRem = App.msUntilMidnight();
          if (drRem <= 0) {
            App.renderDailyReward();
          } else {
            drTimer.textContent = App.formatDuration(drRem);
          }
        }
      }
      if (char.activeEffects && char.activeEffects.hunterPotion) {
        var effRem = Math.max(
          0,
          char.activeEffects.hunterPotion.expiresAt - Date.now(),
        );
        var effTimerEl = document.getElementById("h-effect-timer");
        if (effTimerEl) effTimerEl.textContent = App.formatDuration(effRem);
        var effAlcEl = document.querySelector(".alchemy-active-effect strong");
        if (effAlcEl) effAlcEl.textContent = App.formatDuration(effRem);
        if (effRem <= 0) {
          var effPill = document.getElementById("h-effect-pill");
          if (effPill) effPill.style.display = "none";
        }
      }
      if (char.activeEffects && char.activeEffects.minerPotion) {
        var mEffRem = Math.max(
          0,
          char.activeEffects.minerPotion.expiresAt - Date.now(),
        );
        var mEffTimerEl = document.getElementById("m-effect-timer");
        if (mEffTimerEl) mEffTimerEl.textContent = App.formatDuration(mEffRem);
        if (mEffRem <= 0) {
          var mEffPill = document.getElementById("m-effect-pill");
          if (mEffPill) mEffPill.style.display = "none";
        }
      }
      if (char.activeEffects && char.activeEffects.foragingPotion) {
        var fpRem = Math.max(
          0,
          char.activeEffects.foragingPotion.expiresAt - Date.now(),
        );
        var fpBadge = document.querySelector(".foraging-potion-badge");
        if (fpBadge)
          fpBadge.textContent = "Wywar: " + App.formatDuration(fpRem);
      }
      var bprT = char.activeEffects && char.activeEffects.beliarPrayer;
      var iprT = char.activeEffects && char.activeEffects.innosPrayer;
      var apT =
        bprT && bprT.expiresAt > Date.now()
          ? bprT
          : iprT && iprT.expiresAt > Date.now()
            ? iprT
            : null;
      var prayPillT = document.getElementById("prayer-effect-pill");
      var prayTimerT = document.getElementById("prayer-effect-timer");
      if (apT) {
        var pRem = Math.max(0, apT.expiresAt - Date.now());
        if (prayPillT) prayPillT.style.display = "";
        if (prayTimerT) prayTimerT.textContent = App.formatDuration(pRem);
        var belCd = document.getElementById("prayer-beliar-countdown");
        if (belCd && bprT && bprT.expiresAt > Date.now())
          belCd.textContent = App.formatDuration(
            Math.max(0, bprT.expiresAt - Date.now()),
          );
        var innCd = document.getElementById("prayer-innos-countdown");
        if (innCd && iprT && iprT.expiresAt > Date.now())
          innCd.textContent = App.formatDuration(
            Math.max(0, iprT.expiresAt - Date.now()),
          );
        App.state._prayerWasActive = true;
      } else {
        if (prayPillT) prayPillT.style.display = "none";
        if (App.state._prayerWasActive) {
          App.state._prayerWasActive = false;
          if (bprT && bprT.expiresAt <= Date.now()) {
            char.damage = Math.max(1, (char.damage || 1) - 10);
            delete char.activeEffects.beliarPrayer;
          }
          if (iprT && iprT.expiresAt <= Date.now()) {
            char.defense = Math.max(0, (char.defense || 0) - 20);
            delete char.activeEffects.innosPrayer;
          }
          if (App.state.currentSection === "bag") App.renderBag();
          if (App.state.currentSection === "hunt") App.renderMonsters();
        }
      }
      var rlbT = char.activeEffects && char.activeEffects.redLanternBuff;
      if (rlbT && rlbT.expiresAt > Date.now()) {
        var rlCd = document.getElementById("rl-buff-countdown");
        if (rlCd)
          rlCd.textContent = App.formatDuration(
            Math.max(0, rlbT.expiresAt - Date.now()),
          );
      }
      App._updateActivityTimers();
    }, 1000);
  };

  App.connectSocket = function () {
    var _detected = [];
    if (typeof window.hookFunction !== "undefined")
      _detected.push("hookFunction");
    if (typeof window.enableExtension !== "undefined")
      _detected.push("enableExtension");
    if (typeof window._oreItemName !== "undefined")
      _detected.push("_oreItemName");
    if (_detected.length > 0) {
      var _tok = localStorage.getItem("mg_token");
      if (_tok) {
        try {
          fetch("/api/game/addon-detection", {
            method: "POST",
            keepalive: true,
            headers: {
              Authorization: "Bearer " + _tok,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ globals: _detected, source: "startup" }),
          });
        } catch (e) {}
      }
      localStorage.removeItem("mg_token");
      if (App.state.socket)
        try {
          App.state.socket.disconnect();
        } catch (e) {}
      document.body.style.cssText =
        "margin:0;display:flex;align-items:center;justify-content:center;height:100vh;background:#111;color:#e57373;font-family:sans-serif;font-size:1rem;text-align:center;padding:20px";
      document.body.innerHTML =
        '<div>Wykryto addon.<br><br>Twoja sesja została zakończona.<br><span style="color:#777;font-size:0.85rem">Benc benc benc.</span></div>';
      return;
    }
    if (App._dsc && App._dsc()) return;
    if (App.showConfirmAsync && App.showConfirmAsync._c9 !== "v1k") {
      App._gsi && App._gsi("e3", "ca");
      return;
    }
    if (
      App._showMonstrumRewardPopup &&
      App._showMonstrumRewardPopup._c9 !== "v1k"
    ) {
      App._gsi && App._gsi("e3", "mr");
      return;
    }
    const token = localStorage.getItem("mg_token");
    if (!token) return;
    if (window.io) {
      App.state.socket = io({ auth: { token } });
      App.state.socket.on("tick_update", App.onTickUpdate);
      App.state.socket.on("state_sync", App.onStateSync);
      App.state.socket.on("world_event", App.onWorldEvent);
      App.state.socket.on("world_history", App.onWorldHistory);
      App.state.socket.on("brew_complete", App.onBrewComplete);
      App.state.socket.on("effect_expired", App.onEffectExpired);
      App.state.socket.on(
        "expedition_group_update",
        App._handleExpeditionGroupUpdate,
      );
      App.state.socket.on("expedition_started", App._handleExpeditionStarted);
      App.state.socket.on("expedition_phase", App._handleExpeditionPhase);
      App.state.socket.on("expedition_finished", App._handleExpeditionFinished);
      App.state.socket.on("expedition_kicked", App._handleExpeditionKicked);
      App.state.socket.on("expedition_sync", App._handleExpeditionSync);
      App.state.socket.on(
        "expedition_groups_update",
        App._handleExpeditionGroupsUpdate,
      );
      App.state.socket.on("feature_visibility", App._handleFeatureVisibility);
      App.state.socket.on(
        "feature_visibility_personal",
        App._handleFeatureVisibility,
      );
      App.state.socket.on("maintenance", function () {
        window.location.reload();
      });
      App.state.socket.on("force_logout", function (data) {
        if (!data.silent)
          App.showNotification(
            data.reason || "Wylogowano — zalogowano na innym urządzeniu.",
            "error",
          );
        setTimeout(() => App.logout(), data.silent ? 0 : 1500);
      });
      App.state.socket.on("robbery_notification", function (data) {
        if (App.state.character) {
          App.state.character.gold = Math.max(
            0,
            (App.state.character.gold || 0) - (data.gold || 1000),
          );
          App.state.character.robberyProtectionUntil =
            Date.now() + 5 * 60 * 60 * 1000;
          App._updateActivityTimers();
        }
        App.updateCharacterUI(App.state.character);
        if (App.state.currentSection === "barber") App.renderBarber();
        App.showNotification(
          "Zostałeś okradziony przez " +
            esc(data.robberName) +
            "! Straciłeś " +
            (data.gold || 1000) +
            " złota.",
          "error",
        );
      });
      App.state.socket.on("fishing_cast", App.onFishingCast);
      App.state.socket.on("cooking_complete", App.onCookingComplete);
      App.state.socket.on("achievement_unlocked", function (data) {
        if (App.state.character) {
          App.state.character.achievementPoints = data.totalPoints;
        }
        App._showAchievementPopup(data);
        if (App._achState && App._achState.data) {
          App._achState.data = null;
        }
        if (App.state.currentSection === "achievements") {
          App._loadAchievements();
        }
      });
      App.state.socket.on("hunt_interrupted", function (data) {
        var char = App.state.character;
        if (char) char.activity = { type: null };
        App.state.respawnUntil = null;
        App.stopRespawnCountdown();
        App.renderActivityDisplay();
        App.renderMonsters();
        App.showNotification(
          data.reason || "Polowanie zostało przerwane.",
          "error",
        );
      });
      App.state.socket.on("connect_error", function (err) {
        console.warn("Socket error:", err.message);
      });
      var _firstConnect = true;
      App.state.socket.on("connect", function () {
        if (_firstConnect) {
          _firstConnect = false;
          return;
        }
        App.state.socket.emit("tavern_get_state");
        if (
          App.state.currentChatChannel &&
          App.state.currentChatChannel !== "general"
        ) {
          App.state.socket.emit("camp_chat_get_state");
        }
        App._checkMonstrumBlink();
        if (
          App.state.currentSection === "camp" &&
          App.state.campTab === "monstrum"
        ) {
          var _effCampId =
            App.state.myCampId || (App.state.isBanita ? "bandit" : null);
          if (_effCampId) {
            var cont =
              document.getElementById("camp-tab-inner") ||
              document.getElementById("bandit-monstrum-inner");
            if (cont) App._fetchAndRenderMonstrum(cont, _effCampId);
          }
        }
      });
      App.state.socket.on("admin_banner", function (data) {
        App.renderAdminBanner(data);
      });
      App.state.socket.on("weather_update", function (data) {
        var prevData = App._weatherData;
        App.renderWeatherBar(data);
        if (App._statSyncPending) {
          App._weatherCurrentEffect = (data && data.effect) || null;
          App._statSyncPending = false;
        } else {
          App._onWeatherChange(data, prevData ? prevData.effect : null);
        }
      });
      App.state.socket.on("news_updated", function (data) {
        var seen = parseInt(localStorage.getItem("mg_news_seen") || "0", 10);
        if (data && data.updatedAt && data.updatedAt > seen) {
          var btn = document.getElementById("nav-news");
          if (btn) btn.classList.add("ticket-unread");
        }
      });
      App.state.socket.on("force_reload", function () {
        location.reload();
      });
      App.state.socket.on("camp_update", function () {
        if (App.state._campUpdateTimer)
          clearTimeout(App.state._campUpdateTimer);
        App.state._campUpdateTimer = setTimeout(function () {
          App.state._campUpdateTimer = null;
          if (App.state.currentSection === "camp") {
            App.renderCamp();
          } else {
            App._prefetchCampState();
          }
        }, 1200);
      });
      App.state.socket.on("war_update", function (campData) {
        if (App.state._warUpdateTimer) clearTimeout(App.state._warUpdateTimer);
        var myUserId = App.state.character && App.state.character.userId;
        if (campData && campData.wars) {
          var warsList = campData.wars.map(function (war) {
            var myList = war.iAmAttacker
              ? war.attackerPlayers
              : war.defenderPlayers;
            var myEntry = myUserId
              ? myList.find(function (p) {
                  return p.userId === myUserId;
                })
              : null;
            return Object.assign({}, war, {
              iAmJoined: !!myEntry,
              myConfirmed: myEntry ? myEntry.confirmed : false,
              myStyle:
                myEntry && myEntry.confirmed
                  ? (war.styles || {})[myUserId] || null
                  : null,
            });
          });
          App.state.warData = Object.assign({}, campData, { wars: warsList });
          App.state._warDataTs = Date.now();
          App._checkAndShowWarJoinAlert(warsList);
          if (
            App.state.currentSection === "camp" &&
            App.state.campTab === "war"
          ) {
            var _wc = document.getElementById("camp-tab-inner");
            if (_wc) App._renderWarTabContent(_wc, App.state.warData);
          }
        } else {
          App.state._warUpdateTimer = setTimeout(function () {
            App.state._warUpdateTimer = null;
            if (
              App.state.currentSection === "camp" &&
              App.state.campTab === "war"
            ) {
              App._fetchAndRenderWarTab();
            } else if (App.state.myCampId) {
              App._fetchWarStateForAlert();
            }
          }, 1000);
        }
      });
      App.state.socket.on("war_declaration", function (data) {
        App.showNotification(
          (data.attackerCampName || "?") +
            " wypowiedział wam wojnę! Zbierzcie siły!",
          "error",
        );
      });
      App.state.socket.on("war_reward", function (data) {
        App.state.lastBattleResult = data;
        if (App.state.character) {
          App.state.character.gold =
            (App.state.character.gold || 0) + data.gold;
          App.state.character.exp =
            data.newExp !== undefined
              ? data.newExp
              : (App.state.character.exp || 0) + data.exp;
          App.state.character.level = data.newLevel;
          if (data.newDutyProgress !== undefined)
            App.state.character.campDutyProgress = data.newDutyProgress;
          if (data.newDutyCycles !== undefined)
            App.state.character.campDutyCycles = data.newDutyCycles;
          if (data.newCampReputation !== undefined)
            App.state.character.campReputation = data.newCampReputation;
          if (data.medal && App.state.character.inventory) {
            var _inv = App.state.character.inventory;
            var _medal = _inv.find(function (x) {
              return x.itemId === "medal_bitewny";
            });
            if (_medal) _medal.quantity = (_medal.quantity || 1) + 1;
            else _inv.push({ itemId: "medal_bitewny", quantity: 1 });
          }
          App.updateCharacterUI();
        }
        var _warTypeName = data.warType === "napad" ? "Napad" : "Ustawka";
        var _repLine = " +" + (data.reputation || 1) + " rep";
        if (data.isWinner) {
          App.showNotification(
            "Wygrałeś " +
              _warTypeName +
              "! +" +
              data.gold +
              "zł, +" +
              data.exp +
              " EXP, +medal" +
              _repLine,
            "success",
          );
        } else if (data.warType === "napad") {
          App.showNotification(
            "Twój obóz został napadnięty. +medal" + _repLine,
            "error",
          );
        } else {
          App.showNotification(
            "Przegrałeś Ustawkę. +" +
              data.gold +
              "zł, +" +
              data.exp +
              " EXP, +medal" +
              _repLine,
            "default",
          );
        }
        if (data.dutyCycleComplete) {
          App.showNotification(
            "Przydział obozowy ukończony! +10 rep, nagrody dodano do ekwipunku.",
            "success",
          );
        }
        if (
          App.state.currentSection === "camp" &&
          App.state.campTab === "war"
        ) {
          App._fetchAndRenderWarTab();
        }
      });
      App.state.socket.on("monstrum_update", function (data) {
        if (data && typeof data.serverNow === "number") {
          App.state._monstrumServerOffset = data.serverNow - Date.now();
        }
        App.state.monstrumData = data;
        var myCampId =
          App.state.myCampId || (App.state.isBanita ? "bandit" : null);
        if (myCampId && data[myCampId] && data[myCampId].state === "joining") {
          var myUid = App.state.character && App.state.character.userId;
          var alreadyIn =
            myUid &&
            (data[myCampId].participants || []).some(function (p) {
              return p.userId === myUid;
            });
          var btn = document.getElementById("nav-camp");
          if (alreadyIn) {
            App.state.campMonsterBlink = false;
            if (btn) btn.classList.remove("ticket-unread");
          } else if (App.state.currentSection !== "camp") {
            App.state.campMonsterBlink = true;
            if (btn) btn.classList.add("ticket-unread");
          }
        }
        if (
          App.state.currentSection === "camp" &&
          App.state.campTab === "monstrum"
        ) {
          App._refreshMonstrumTab();
        }
        App._updateActivityTimers();
      });
      App.state.socket.on("monstrum_monster_appeared", function (data) {
        var effectiveCampId =
          App.state.myCampId || (App.state.isBanita ? "bandit" : null);
        if (effectiveCampId && effectiveCampId === data.campId) {
          App.state.campMonsterBlink = true;
          var btn = document.getElementById("nav-camp");
          if (btn) btn.classList.add("ticket-unread");
        }
      });
      App.state.socket.on("monstrum_reward", function (data) {
        if (data.newGold !== undefined && App.state.character) {
          var char = App.state.character;
          char.gold = data.newGold;
          char.exp = data.newExp;
          if (data.newLevel !== undefined) char.level = data.newLevel;
          if (data.newExpNeeded !== undefined)
            char.expNeeded = data.newExpNeeded;
          if (data.newLearningPoints !== undefined)
            char.learningPoints = data.newLearningPoints;
          char.campReputation = data.newCampReputation;
          if (data.newDutyProgress !== undefined)
            char.campDutyProgress = data.newDutyProgress;
          if (data.newDutyCycles !== undefined)
            char.campDutyCycles = data.newDutyCycles;
          if (data.inventory) {
            char.inventory = data.inventory;
            if (App.state.currentSection === "bag") App.renderBag();
          }
          App.updateCharacterUI(char);
          if (data.levelUps && data.levelUps > 0) {
            App.showNotification(
              "Awans na poziom " + char.level + "!",
              "levelup",
            );
          }
          if (data.dutyCycleComplete) {
            App.showNotification(
              "Przydział obozowy ukończony! +10 rep, nagrody dodano do ekwipunku.",
              "success",
            );
          }
        }
        App._showMonstrumRewardPopup(data);
      });
      App.state.socket.on("tavern_state", App.onTavernState);
      App.state.socket.on("tavern_message", App.onTavernMessage);
      App.state.socket.on("tavern_message_deleted", App.onTavernMessageDeleted);
      App.state.socket.on("tavern_muted", App.onTavernMuted);
      App.state.socket.on("tavern_error", function (data) {
        if (data && data.error) App.showNotification(data.error, "error");
        var _inp = document.getElementById("tavern-msg-input");
        if (_inp && App.state._lastChatInput)
          _inp.value = App.state._lastChatInput;
      });
      App.state.socket.on("whisper_received", App.onWhisperReceived);
      App.state.socket.on("whisper_error", function (data) {
        if (data && data.error) App.showNotification(data.error, "error");
        var _inp = document.getElementById("tavern-msg-input");
        if (_inp && App.state._lastChatInput)
          _inp.value = App.state._lastChatInput;
      });

      App.state.socket.on("camp_chat_state", App.onCampChatState);
      App.state.socket.on("camp_message", App.onCampMessage);
      App.state.socket.on("camp_message_deleted", App.onCampMessageDeleted);
      App.state.socket.on("camp_chat_error", function (data) {
        if (data && data.error) App.showNotification(data.error, "error");
        var _inp = document.getElementById("tavern-msg-input");
        if (_inp && App.state._lastChatInput)
          _inp.value = App.state._lastChatInput;
      });
      App.state.socket.on("titles_data", function (data) {
        App.state.titlesData = data;
        App.state._titleCooldownExpiry =
          Date.now() + (data.cooldownRemainingMs || 0);
        App.state._titleCooldownExpiry2 =
          Date.now() + (data.cooldownRemainingMs2 || 0);
        var char = App.state.character;
        if (char) {
          if (data.equippedTitle !== undefined)
            char.equippedTitle = data.equippedTitle;
          if (data.equippedTitle2 !== undefined)
            char.equippedTitle2 = data.equippedTitle2;
        }
        if (App.state.currentSection === "titles") App._renderTitlesUI();
      });
      App.state.socket.on("title_changed", function (data) {
        var char = App.state.character;
        if (char) {
          char.equippedTitle = data.equippedTitle;
          char.equippedTitle2 = data.equippedTitle2;
        }
        if (data.slot === 2) {
          App.state._titleCooldownExpiry2 =
            Date.now() + (data.cooldownMs || 60000);
        } else {
          App.state._titleCooldownExpiry =
            Date.now() + (data.cooldownMs || 60000);
        }
        if (App.state.currentSection === "titles") App.renderTitles();
        var label = data.titleName ? "(" + data.titleName + ")" : "brak";
        App.showNotification(
          "Tytuł " + (data.slot === 2 ? "2" : "1") + " zmieniony: " + label,
          "success",
        );
      });
      App.state.socket.on("title_error", function (data) {
        if (data && data.error) App.showNotification(data.error, "error");
      });
      App.state.socket.on("supporter_title_granted", function () {
        App.state.titlesData = null;
        if (App.state.socket) App.state.socket.emit("titles_get");
        App.showInfoModal(
          "☕ Dziękujemy za wsparcie!",
          "Otrzymałeś tytuł Wspierającego. Możesz go założyć w zakładce Tytuły.\n\nDziękujemy, że wspierasz Gothiczek.pl!",
        );
      });
      App.state.socket.on("prison_update", function (data) {
        App.state.prisonData = data.prisoners || [];
        if (App.state.imprisoned) {
          var myName = App.state.character && App.state.character.name;
          var stillIn = App.state.prisonData.some(function (p) {
            return p.charName === myName;
          });
          if (!stillIn) {
            location.reload();
            return;
          }
        }
        if (App.state.currentSection === "prison") App.renderPrisonGrid();
      });
      App.state.socket.on("prison_observers", function (data) {
        App.state.prisonObservers = data.observers || [];
        if (App.state.currentSection === "prison") App.renderPrisonObservers();
      });
      App.state.socket.on("prison_sentenced", function (data) {
        App.showNotification(
          "Zostałeś uwięziony! Twoje konto jest zablokowane.",
          "error",
        );
        App.state.imprisoned = true;
        App.applyImprisonmentLockdown();
      });
      App.state.socket.on("prison_released", function () {
        App.showNotification("Zostałeś zwolniony z więzienia!", "success");
        App.state.imprisoned = false;
        location.reload();
      });
      App.state.socket.on("arena_battle_result", App.onArenaBattleResult);
      App.state.socket.on("arena_finished", App.onArenaFinished);
      App.state.socket.on("arena_cancelled", function (data) {
        var char = App.state.character;
        if (char && char.arenaState) {
          char.arenaState.active = false;
          char.arenaState.nextBattleAt = null;
          if (data && data.cooldownUntil)
            char.arenaState.cooldownUntil = data.cooldownUntil;
        }
        App.showNotification(
          "Arena została przerwana. Cooldown 5 godzin uruchomiony.",
          "error",
        );
        if (App.state.currentSection === "arena") App.renderArena();
      });
      App.state.socket.on("ticket_update", App.onTicketUpdate);
      App.state.socket.on("name_updated", function (data) {
        if (App.state.character) {
          App.state.character.name = data.name;
          App.updateCharacterUI(App.state.character);
          if (App.state.currentSection === "options") App.renderOptions();
        }
      });
      App.state.socket.on("connect", function () {
        if (window.getFingerprint)
          window
            .getFingerprint()
            .then(function (fp) {
              App.state.socket.emit("fp_report", fp);
            })
            .catch(function () {});
        if (App._cinemaJoined && App.state.socket) {
          App.state.socket.emit("cinema:join");
          if (App.state.currentSection === "cinema")
            App.state.socket.emit("cinema:tab_active");
        }
      });
      App.state.socket.on("cinema:state", function (data) {
        App._cinemaState = data;
        if (data.current) App._cinemaSetRef(data.offset || 0);
        if (data.hasVoted !== undefined) App._cinemaHasVoted = data.hasVoted;
        if (App.state.currentSection === "cinema") {
          App._updateCinemaUI();
          App._updateCinemaWatchers(data.watchers);
          App._updateCinemaVotes(data.voteData, data.hasVoted);
          if (data.current) {
            if (App._cinemaCurrentVideoId !== data.current.videoId) {
              App._cinemaInitPlayer(data.current.videoId, data.offset || 0);
            } else if (App._cinemaPlayer) {
              try {
                var _actual = App._cinemaPlayer.getCurrentTime();
                var _exp = data.offset || 0;
                if (Math.abs(_actual - _exp) > 4)
                  App._cinemaPlayer.seekTo(_exp, true);
              } catch (e) {}
            }
          }
        }
      });
      App.state.socket.on("cinema:next", function (data) {
        App._cinemaHasVoted = false;
        if (App._cinemaState) {
          App._cinemaState.current = data.current;
          App._cinemaState.queue = data.queue;
          App._cinemaState.voteData = data.voteData;
        }
        if (data.current) App._cinemaSetRef(0);
        if (App.state.currentSection === "cinema") {
          App._updateCinemaUI();
          App._updateCinemaVotes(data.voteData, false);
          if (data.current) {
            App._cinemaInitPlayer(data.current.videoId, 0);
          } else {
            if (App._cinemaPlayer) {
              try {
                App._cinemaPlayer.stopVideo();
              } catch (e) {}
            }
            var _nv = document.getElementById("cinema-no-video");
            if (_nv) _nv.style.display = "flex";
          }
        }
      });
      App.state.socket.on("cinema:duration_update", function (data) {
        if (
          App._cinemaState &&
          App._cinemaState.current &&
          data &&
          data.duration > 0
        ) {
          App._cinemaState.current.duration = data.duration;
          if (App.state.currentSection === "cinema") App._updateCinemaTime();
        }
      });
      App.state.socket.on("cinema:queue_update", function (data) {
        if (App._cinemaState) App._cinemaState.queue = data.queue;
        if (App.state.currentSection === "cinema") App._updateCinemaQueue();
      });
      App.state.socket.on("cinema:watchers", function (data) {
        if (App.state.currentSection === "cinema")
          App._updateCinemaWatchers(data.watchers);
      });
      App.state.socket.on("cinema:skip_votes", function (data) {
        if (App._cinemaState) App._cinemaState.voteData = data;
        if (App.state.currentSection === "cinema") App._updateCinemaVotes(data);
      });
      App.state.socket.on("cinema:vote_ack", function (data) {
        App._cinemaHasVoted = !!(data && data.hasVoted);
        if (App.state.currentSection === "cinema")
          App._updateCinemaVotes(null, App._cinemaHasVoted);
      });
      App.state.socket.on("cinema:msg", function (data) {
        if (App.state.currentSection === "cinema" && data && data.text)
          App.showNotification(data.text, "default");
      });

      App.state.socket.emit("tavern_get_state");
      App.initTavernChat();
      setInterval(function () {
        var _d = [];
        if (typeof window.hookFunction !== "undefined") _d.push("hookFunction");
        if (typeof window.enableExtension !== "undefined")
          _d.push("enableExtension");
        if (typeof window._oreItemName !== "undefined") _d.push("_oreItemName");
        if (_d.length > 0) {
          var _tok = localStorage.getItem("mg_token");
          if (_tok) {
            try {
              fetch("/api/game/addon-detection", {
                method: "POST",
                keepalive: true,
                headers: {
                  Authorization: "Bearer " + _tok,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ globals: _d, source: "watchdog" }),
              });
            } catch (e) {}
          }
          if (App.state.socket)
            try {
              App.state.socket.disconnect();
            } catch (e) {}
          localStorage.removeItem("mg_token");
          location.reload();
        }
        if (App._dsc && App._dsc()) return;
        if (App.showConfirmAsync && App.showConfirmAsync._c9 !== "v1k") {
          App._gsi && App._gsi("e3", "ca");
          return;
        }
        if (
          App._showMonstrumRewardPopup &&
          App._showMonstrumRewardPopup._c9 !== "v1k"
        ) {
          App._gsi && App._gsi("e3", "mr");
          return;
        }
      }, 4000);
    }
  };

  App.renderAdminBanner = function (data) {
    var el = document.getElementById("admin-banner");
    if (!el) return;
    if (data && data.message && data.visible !== false) {
      el.innerHTML =
        '<div class="admin-banner-inner"><span class="admin-banner-icon">📢</span><span class="admin-banner-text">' +
        escWithLinks(data.message) +
        "</span></div>";
      el.style.display = "block";
    } else {
      el.style.display = "none";
      el.innerHTML = "";
    }
  };

  App._weatherData = null;
  App._weatherForecast = [];
  App._forecastOpen = false;
  App._weatherTimerInterval = null;
  App._weatherClockOffset = 0;

  App.toggleForecast = function () {
    App._forecastOpen = !App._forecastOpen;
    var panel = document.getElementById("weather-forecast-panel");
    var btn = document.querySelector(".forecast-btn");
    if (panel)
      panel.className =
        "weather-forecast-panel" + (App._forecastOpen ? " open" : "");
    if (btn) btn.textContent = App._forecastOpen ? "Prognoza ▴" : "Prognoza ▸";
  };
  App._statSyncPending = false;

  App.renderWeatherBar = function (data) {
    App._weatherData = data || null;
    App._weatherForecast = (data && data.forecast) || [];
    var el = document.getElementById("weather-bar");
    if (!el) return;
    if (!data || !data.id) {
      el.style.display = "none";
      el.innerHTML = "";
      if (App._weatherTimerInterval) {
        clearInterval(App._weatherTimerInterval);
        App._weatherTimerInterval = null;
      }
      return;
    }
    var clockOffset = data.serverNow ? data.serverNow - Date.now() : 0;
    App._weatherClockOffset = clockOffset;
    var remaining = Math.max(
      0,
      (data.nextChangeAt || 0) - (Date.now() + clockOffset),
    );
    var timerStr = App._formatWeatherTimer(remaining);
    var forecastHtml = "";
    if (App._weatherForecast.length > 0) {
      forecastHtml =
        '<div id="weather-forecast-panel" class="weather-forecast-panel' +
        (App._forecastOpen ? " open" : "") +
        '">';
      for (var _fi = 0; _fi < App._weatherForecast.length; _fi++) {
        var _f = App._weatherForecast[_fi];
        var _fTime = new Date(_f.scheduledAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        forecastHtml +=
          '<div class="weather-forecast-card">' +
          '<div class="wfc-time">' +
          esc(_fTime) +
          "</div>" +
          '<div class="wfc-icon">' +
          esc(_f.icon) +
          "</div>" +
          '<div class="wfc-name">' +
          esc(_f.text) +
          "</div>" +
          '<div class="wfc-bonus">' +
          esc(_f.bonus) +
          "</div>" +
          "</div>";
      }
      forecastHtml += "</div>";
    }
    el.innerHTML =
      '<div class="weather-bar-inner">' +
      '<span class="weather-bar-icon">' +
      esc(data.icon) +
      "</span>" +
      '<div class="weather-bar-text">' +
      '<div class="weather-bar-name">' +
      esc(data.text) +
      "</div>" +
      '<div class="weather-bar-bonus">' +
      esc(data.bonus) +
      "</div>" +
      "</div>" +
      '<span class="weather-bar-timer" id="weather-countdown">' +
      timerStr +
      "</span>" +
      (App._weatherForecast.length > 0
        ? '<button class="forecast-btn" onclick="App.toggleForecast()">' +
          (App._forecastOpen ? "Prognoza ▴" : "Prognoza ▸") +
          "</button>"
        : "") +
      "</div>" +
      forecastHtml;
    el.style.display = "block";
    if (App._weatherTimerInterval) clearInterval(App._weatherTimerInterval);
    App._weatherTimerInterval = setInterval(function () {
      if (!App._weatherData) return;
      var rem = Math.max(
        0,
        (App._weatherData.nextChangeAt || 0) -
          (Date.now() + (App._weatherClockOffset || 0)),
      );
      var el2 = document.getElementById("weather-countdown");
      if (el2) el2.textContent = App._formatWeatherTimer(rem);
    }, 1000);
  };

  App._formatWeatherTimer = function (ms) {
    if (ms <= 0) return "zmiana...";
    var totalSec = Math.ceil(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    return (h > 0 ? h + "h " : "") + (m > 0 || h > 0 ? m + "m " : "") + s + "s";
  };

  App._onWeatherChange = function (data, prevEffect) {
    var char = App.state.character;
    if (char) {
      if (prevEffect) {
        if (
          prevEffect.type === "hunt_damage" &&
          typeof char.damage === "number"
        )
          char.damage -= prevEffect.value;
        if (
          prevEffect.type === "hunt_defense" &&
          typeof char.defense === "number"
        )
          char.defense -= prevEffect.value;
      }
      if (data && data.effect) {
        if (data.effect.type === "hunt_damage")
          char.damage = (char.damage || 0) + data.effect.value;
        if (data.effect.type === "hunt_defense")
          char.defense = (char.defense || 0) + data.effect.value;
      }
    }
    App._weatherCurrentEffect = (data && data.effect) || null;
    if (!char) return;
    if (App.state.currentSection === "hunt") {
      App.renderMonsters();
    }
    if (App.state.currentSection === "farm") {
      App.renderFarm && App.renderFarm();
    }
    if (App.state.currentSection === "cooking") {
      App.renderCookingView();
    }
    if (App.state.currentSection === "fishing") {
      App.renderFishingView();
    }
    if (App.state.currentSection === "guard") {
      App.renderGuardView();
    }
    if (App.state.currentSection === "foraging") {
      App.renderForagingView();
    }
    if (App.state.currentSection === "mine") {
      App.renderMiningView();
    }
    App.updateCharacterUI(char);
  };

  App.onTickUpdate = function (data) {
    const char = App.state.character;
    if (!char) return;
    if (data.level !== undefined) char.level = data.level;
    if (data.exp !== undefined) char.exp = data.exp;
    if (data.expNeeded !== undefined) char.expNeeded = data.expNeeded;
    if (data.gold !== undefined) char.gold = data.gold;
    if (data.learningPoints !== undefined)
      char.learningPoints = data.learningPoints;
    if (data.questProgress !== undefined) {
      char.questProgress = data.questProgress;
      if (App.state.currentSection === "quests") App.updateQuestProgressUI();
    }
    if (data.dailyQuestUpdate && char.dailyQuest) {
      char.dailyQuest.progress = data.dailyQuestUpdate.progress;
      char.dailyQuest.completed = data.dailyQuestUpdate.completed;
      if (App.state.currentSection === "quests") App.updateDailyQuestUI();
    }
    if (
      char.activity &&
      char.activity.type === "hunting" &&
      data.currentMonsterHp !== undefined
    ) {
      char.activity.currentMonsterHp = data.currentMonsterHp;
    }
    if (
      char.activity &&
      char.activity.type === "hunting" &&
      data.loot &&
      data.loot.length
    ) {
      data.loot.forEach(function (itemId) {
        var ex = (char.inventory || []).find(function (x) {
          return x.itemId === itemId;
        });
        if (ex) ex.quantity++;
        else {
          char.inventory = char.inventory || [];
          char.inventory.push({ itemId: itemId, quantity: 1 });
        }
      });
      if (App.state.currentSection === "bag") App.renderBag();
      if (App.state.currentSection === "shop") App.renderShop();
      if (App.state.currentSection === "crafting") App.renderCrafting();
      if (App.state.currentSection === "alchemy") App.renderAlchemy();
    }
    App.updateCharacterUI(char);
    if (data.levelUps && data.levelUps > 0) {
      App.showNotification("Awans na poziom " + char.level + "!", "levelup");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    }
    if (char.activity && char.activity.type === "hunting") {
      if (App.state.respawnUntil && App.state.respawnUntil <= Date.now()) {
        App.state.respawnUntil = null;
        App.renderActivityDisplay();
      }
      if (data.respawnWait) {
        var wasInRespawn = !!App.state.respawnUntil;
        App.state.respawnUntil = Date.now() + (data.respawnRemainingMs || 0);
        if (!wasInRespawn) App.renderActivityDisplay();
      } else if (data.kills && data.kills > 0) {
        App.state.respawnUntil = Date.now() + 6000;
        App.showDamageFloat(data.expGained || "");
        App.showMonsterDeath(function () {
          App.renderActivityDisplay();
        });
      } else {
        if (App.state.respawnUntil) {
          App.state.respawnUntil = null;
          App.renderActivityDisplay();
        } else {
          var hpFill = document.querySelector("#activity-display .hp-bar-fill");
          if (!hpFill) {
            App.renderActivityDisplay();
          } else {
            var huntMonster = App.getMonsterById(char.activity.monsterId);
            if (huntMonster) {
              var huntHpPct = Math.max(
                0,
                Math.min(
                  100,
                  Math.round(
                    (char.activity.currentMonsterHp / huntMonster.hp) * 100,
                  ),
                ),
              );
              hpFill.style.width = huntHpPct + "%";
              var hpTxt = document.querySelector("#activity-display .hp-text");
              if (hpTxt)
                hpTxt.textContent =
                  char.activity.currentMonsterHp +
                  " / " +
                  huntMonster.hp +
                  " HP";
            }
            var monSprite = document.querySelector(
              "#activity-display .monster-info.monster-sprite",
            );
            if (monSprite) {
              monSprite.classList.add("hurt");
              setTimeout(function () {
                if (monSprite.parentNode) monSprite.classList.remove("hurt");
              }, 400);
            }
          }
        }
      }
    }
    if (data.activity !== undefined) {
      char.activity = data.activity;
      if (!data.activity || !data.activity.type) {
        if (App.state.guardInterval) clearInterval(App.state.guardInterval);
        if (App.state.guardSectionInterval)
          clearInterval(App.state.guardSectionInterval);
        App.renderGuardView();
        App.renderActivityDisplay();
      }
    }
    if (
      data.guardPaidHours !== undefined &&
      char.activity &&
      char.activity.type === "guard"
    ) {
      char.activity.paidHours = data.guardPaidHours;
      const earnedEl = document.getElementById("guard-earned");
      const _grBase = 10 + ((char.level || 1) - 1) * 2;
      const _gr = char.skills && char.skills.straznik ? _grBase * 2 : _grBase;
      const _grMult =
        App.state.campData &&
        App.state.myCampId &&
        App.state.campData[App.state.myCampId] &&
        App.state.campData[App.state.myCampId].bonus &&
        App.state.campData[App.state.myCampId].bonus.type === "guard30"
          ? 1.3
          : 1;
      if (earnedEl)
        earnedEl.textContent = Math.floor(data.guardPaidHours * _gr * _grMult);
    }
    if (data.foragingCycleComplete) {
      App.state.foragingLocalCycleStart = Date.now();
      if (data.foragingLevel !== undefined)
        char.foragingLevel = data.foragingLevel;
      if (data.foragingXp !== undefined) char.foragingXp = data.foragingXp;
      if (data.foragingDrop) {
        var existing = (char.inventory || []).find(function (x) {
          return x.itemId === data.foragingDrop;
        });
        if (existing) {
          existing.quantity++;
        } else {
          char.inventory = char.inventory || [];
          char.inventory.push({ itemId: data.foragingDrop, quantity: 1 });
        }
        var gd = App.state.gameData;
        var itemName =
          gd && gd.items && gd.items[data.foragingDrop]
            ? gd.items[data.foragingDrop].name
            : data.foragingDrop;
        App.state.foragingRecentDrops = App.state.foragingRecentDrops || [];
        App.state.foragingRecentDrops.unshift(itemName);
        if (App.state.foragingRecentDrops.length > 8)
          App.state.foragingRecentDrops.length = 8;
        App.showNotification("Znaleziono: " + itemName + "!", "success");
        if (App.state.currentSection === "bag") App.renderBag();
        if (App.state.currentSection === "shop") App.renderShop();
        if (App.state.currentSection === "alchemy") App.renderAlchemy();
      }
      if (data.foragingLevelUp) {
        App.showNotification(
          "Poziom zbieractwa: " +
            (App.FORAGING_LEVEL_NAMES[data.foragingLevelUp] ||
              data.foragingLevelUp) +
            "!",
          "levelup",
        );
        App.state.titlesData = null;
        if (App.state.socket) App.state.socket.emit("titles_get");
      }
      if (App.state.currentSection === "foraging") App.renderForagingView();
    }
    if (data.miningCycleComplete) {
      if (data.miningStopped) {
        App.state.miningLocalCycleStart = null;
        App.state.miningRecentDrops = [];
      } else {
        App.state.miningLocalCycleStart = Date.now();
      }
      if (data.miningLevel !== undefined && char)
        char.miningLevel = data.miningLevel;
      if (data.miningXp !== undefined && char) char.miningXp = data.miningXp;
      if (data.mineQuestProgress !== undefined && char)
        char.mineQuestProgress = data.mineQuestProgress;
      if (data.miningDrop) {
        var _mnDropExisting = (char.inventory || []).find(function (x) {
          return x.itemId === data.miningDrop;
        });
        if (_mnDropExisting) {
          _mnDropExisting.quantity++;
        } else {
          char.inventory = char.inventory || [];
          char.inventory.push({ itemId: data.miningDrop, quantity: 1 });
        }
        var _mnGd = App.state.gameData;
        var _mnItemName =
          _mnGd && _mnGd.items && _mnGd.items[data.miningDrop]
            ? _mnGd.items[data.miningDrop].name
            : data.miningDrop;
        App.state.miningRecentDrops = App.state.miningRecentDrops || [];
        App.state.miningRecentDrops.unshift(_mnItemName);
        if (App.state.miningRecentDrops.length > 8)
          App.state.miningRecentDrops.length = 8;
        App.showNotification("Wydobyto: " + _mnItemName + "!", "success");
        if (App.state.currentSection === "bag") App.renderBag();
        if (App.state.currentSection === "shop") App.renderShop();
        if (App.state.currentSection === "alchemy") App.renderAlchemy();
      }
      if (data.miningLevelUp) {
        App.showNotification(
          "Poziom wydobycia: " +
            (App.MINING_LEVEL_NAMES[data.miningLevelUp - 1] ||
              data.miningLevelUp) +
            "!",
          "levelup",
        );
        App.state.titlesData = null;
        if (App.state.socket) App.state.socket.emit("titles_get");
      }
      if (App.state.currentSection === "mine") App.renderMiningView();
    }
    if (data.questReady === true || data.guardQuestReady === true) {
      if (App.state.currentSection === "quests") {
        App.renderQuests();
      } else {
        var _qBtn = document.getElementById("nav-quests");
        if (_qBtn) _qBtn.classList.add("ticket-unread");
      }
    }
    if (data.guardQuestProgress !== undefined && App.state.character) {
      App.state.character.guardQuestProgress = data.guardQuestProgress;
      if (App.state.currentSection === "quests")
        App.updateGuardQuestProgressUI();
    }
    App._updateActivityTimers();
  };

  App.onStateSync = function (data) {
    const char = App.state.character;
    if (!char) return;
    App._statSyncPending = true;
    if (data.level !== undefined) char.level = data.level;
    if (data.exp !== undefined) char.exp = data.exp;
    if (data.expNeeded !== undefined) char.expNeeded = data.expNeeded;
    if (data.gold !== undefined) char.gold = data.gold;
    if (data.damage !== undefined) char.damage = data.damage;
    if (data.defense !== undefined) char.defense = data.defense;
    if (data.activity !== undefined) {
      char.activity = data.activity;
      if (data.activity && data.activity.type === "foraging") {
        var _ssArea =
          App.FORAGING_AREAS.find(function (a) {
            return a.id === data.activity.areaId;
          }) || App.FORAGING_AREAS[0];
        if (data.activity.remainingMs !== undefined) {
          App.state.foragingLocalCycleStart =
            Date.now() - (_ssArea.cycleDurationMs - data.activity.remainingMs);
        } else if (data.activity.cycleStartTime) {
          App.state.foragingLocalCycleStart = data.activity.cycleStartTime;
        }
      }
      if (data.activity && data.activity.type === "mining") {
        var _ssMnId = data.activity.mineId || data.activity.mineType || "main";
        var _ssMnArea =
          App.MINING_AREAS.find(function (a) {
            return a.id === _ssMnId;
          }) || App.MINING_AREAS[0];
        if (data.activity.remainingMs !== undefined) {
          App.state.miningLocalCycleStart =
            Date.now() -
            (_ssMnArea.cycleDurationMs - data.activity.remainingMs);
        } else if (data.activity.cycleStartTime) {
          App.state.miningLocalCycleStart = data.activity.cycleStartTime;
        }
      }
      if (data.activity && data.activity.type === "fishing") {
        App.state._fishingNextCastAt =
          Date.now() +
          Math.max(
            0,
            data.activity.nextCastIn !== undefined
              ? data.activity.nextCastIn
              : 60000,
          );
      }
      if (
        data.activity &&
        data.activity.type === "hunting" &&
        data.activity.respawnUntil &&
        data.activity.respawnUntil > Date.now()
      ) {
        App.state.respawnUntil = data.activity.respawnUntil;
      } else {
        App.state.respawnUntil = null;
      }
      App.fixServerTimestamps(char);
    }
    if (data.lastHuntStartTime) {
      const allowedAt = data.lastHuntStartTime + 20000;
      App.state.huntSwitchAllowedAt = allowedAt;
      if (allowedAt > Date.now()) {
        if (App.state.huntSwitchTimer) clearTimeout(App.state.huntSwitchTimer);
        App.state.huntSwitchTimer = setTimeout(function () {
          App.state.huntSwitchTimer = null;
          if (App.state.huntSwitchCountdownInterval) {
            clearInterval(App.state.huntSwitchCountdownInterval);
            App.state.huntSwitchCountdownInterval = null;
          }
          if (App.state.currentSection === "hunt") App.renderMonsters();
        }, allowedAt - Date.now());
        if (App.state.huntSwitchCountdownInterval)
          clearInterval(App.state.huntSwitchCountdownInterval);
        App.state.huntSwitchCountdownInterval = setInterval(function () {
          if (App.state.currentSection === "hunt") App.renderMonsters();
        }, 1000);
      }
    }
    if (data.activeEffects !== undefined) {
      char.activeEffects = data.activeEffects;
      if (App.state.currentSection === "hunt") App.renderMonsters();
    }
    if (data.questProgress !== undefined)
      char.questProgress = data.questProgress;
    if (data.miningLevel !== undefined) char.miningLevel = data.miningLevel;
    if (data.miningXp !== undefined) char.miningXp = data.miningXp;
    if (
      (data.miningLevel !== undefined || data.miningXp !== undefined) &&
      App.state.currentSection === "bag"
    )
      App.renderBag();
    if (data.foragingLevel !== undefined)
      char.foragingLevel = data.foragingLevel;
    if (data.foragingXp !== undefined) char.foragingXp = data.foragingXp;
    if (
      (data.foragingLevel !== undefined || data.foragingXp !== undefined) &&
      App.state.currentSection === "bag"
    )
      App.renderBag();
    if (data.fishing !== undefined) {
      char.fishing = Object.assign(char.fishing || {}, data.fishing);
    }
    if (data.inventory !== undefined) {
      char.inventory = data.inventory;
      if (App.state.currentSection === "bag") App.renderBag();
      else if (App.state.currentSection === "crafting") App.renderCrafting();
      else if (App.state.currentSection === "alchemy") App.renderAlchemy();
    }
    if (data.arenaState !== undefined) {
      const prevActive = char.arenaState && char.arenaState.active;
      char.arenaState = data.arenaState;
      if (
        data.arenaState &&
        data.arenaState.active &&
        data.arenaState.nextBattleAt
      ) {
        const serverNow = data.arenaState.serverNow || Date.now();
        const remaining = data.arenaState.nextBattleAt - serverNow;
        char.arenaState.nextBattleAt = Date.now() + Math.max(0, remaining);
      }
      if (App.state.currentSection === "arena") App.renderArena();
    }
    if (data.equippedTitle !== undefined)
      char.equippedTitle = data.equippedTitle;
    if (data.equippedTitle2 !== undefined)
      char.equippedTitle2 = data.equippedTitle2;
    if (data.blacklist !== undefined) {
      App.state.blacklist = data.blacklist;
      if (App.state.currentSection === "options") App._updateBlacklistList();
    }
    App.updateCharacterUI(char);
    if (data.offlineEvents && data.offlineEvents.length > 0)
      App.showOfflineSummary(data.offlineEvents);
    App.renderActivityDisplay();
    if (App.state.currentSection === "guard") App.renderGuardView();
    if (App.state.currentSection === "foraging") App.renderForagingView();
    if (App.state.currentSection === "fishing") App.renderFishingView();
    if (App.state.currentSection === "alchemy") App.renderAlchemy();
    if (App.state.currentSection === "barber") App.renderBarber();
    if (App.state.currentSection === "cooking") App.renderCookingView();
  };

  App.onWorldEvent = function (ev) {
    App.addFeedEvent(ev);
  };

  App.onWorldHistory = function (events) {
    const feed = document.getElementById("world-feed-body");
    if (!feed) return;
    feed.innerHTML = "";
    (events || [])
      .slice()
      .reverse()
      .forEach((ev) => App.addFeedEvent(ev));
  };

  App.updateCharacterUI = function (char) {
    if (!char) return;
    const setT = (id, val) => {
      const e = document.getElementById(id);
      if (e) e.textContent = val;
    };
    setT("h-level", char.level || 1);
    setT("h-gold", char.gold || 0);
    setT("h-charname", char.name || "");
    setT("mini-name", char.name || "");
    const expCur = char.exp || 0;
    const expNext = char.expNeeded || char.expToNext || 10;
    setT("h-exp", expCur);
    setT("h-expn", expNext);
    setT("h-lp", char.learningPoints !== undefined ? char.learningPoints : 0);
    const pct = Math.min(100, Math.round((expCur / expNext) * 100));
    const miniBar = document.getElementById("mini-exp-bar");
    if (miniBar) miniBar.style.width = pct + "%";
    const miniPct = document.getElementById("mini-exp-pct");
    if (miniPct) miniPct.textContent = pct + "%";
    const miniNext = document.getElementById("mini-lvl-next");
    if (miniNext) miniNext.textContent = (char.level || 1) + 1;
    const activity = char.activity || {};
    const pill = document.getElementById("h-activity-pill");
    const actIcon = document.getElementById("h-act-icon");
    const actText = document.getElementById("h-act-text");
    if (pill) {
      if (activity.type === "hunting") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "⚔";
        if (actText) actText.textContent = "Polowanie";
      } else if (activity.type === "guard") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "🛡";
        if (actText) actText.textContent = "Warta";
      } else if (activity.type === "foraging") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "🍃";
        if (actText) actText.textContent = "Zbieractwo";
      } else if (activity.type === "brewing") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "⚗";
        if (actText) actText.textContent = "Warzenie";
      } else if (activity.type === "fishing") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "🎣";
        if (actText) actText.textContent = "Wędkarstwo";
      } else if (activity.type === "mining") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "⛏";
        if (actText) actText.textContent = "Kopalnia";
      } else if (activity.type === "cooking") {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "🍳";
        if (actText) actText.textContent = "Gotowanie";
      } else if (char.inExpedition) {
        pill.style.display = "";
        if (actIcon) actIcon.textContent = "🗺";
        if (actText) actText.textContent = "Wyprawa";
      } else {
        pill.style.display = "none";
      }
    }
    const effectPill = document.getElementById("h-effect-pill");
    if (effectPill) {
      const hp = char.activeEffects && char.activeEffects.hunterPotion;
      if (hp && hp.expiresAt > Date.now()) {
        effectPill.style.display = "";
        const rem = Math.max(0, hp.expiresAt - Date.now());
        const timerEl = document.getElementById("h-effect-timer");
        if (timerEl) timerEl.textContent = App.formatDuration(rem);
      } else {
        effectPill.style.display = "none";
      }
    }
    const mEffectPill = document.getElementById("m-effect-pill");
    if (mEffectPill) {
      const mep = char.activeEffects && char.activeEffects.minerPotion;
      if (mep && mep.expiresAt > Date.now()) {
        mEffectPill.style.display = "";
        const mRem = Math.max(0, mep.expiresAt - Date.now());
        const mTimerEl = document.getElementById("m-effect-timer");
        if (mTimerEl) mTimerEl.textContent = App.formatDuration(mRem);
      } else {
        mEffectPill.style.display = "none";
      }
    }
    const prayPill = document.getElementById("prayer-effect-pill");
    if (prayPill) {
      const bpr = char.activeEffects && char.activeEffects.beliarPrayer;
      const ipr = char.activeEffects && char.activeEffects.innosPrayer;
      const ap =
        bpr && bpr.expiresAt > Date.now()
          ? bpr
          : ipr && ipr.expiresAt > Date.now()
            ? ipr
            : null;
      if (ap) {
        prayPill.style.display = "";
        const pTimerEl = document.getElementById("prayer-effect-timer");
        if (pTimerEl)
          pTimerEl.textContent = App.formatDuration(
            Math.max(0, ap.expiresAt - Date.now()),
          );
      } else {
        prayPill.style.display = "none";
      }
    }
    if (App.state.currentSection === "prayer") App.renderPrayer();
    App.updateChatChannelSwitcher();
    App.updateMiniSvg(char);
  };

  App.updateMiniSvg = function (char) {
    const hair = char.hairColor || "#4a3728";
    const shirt = char.shirtColor || "#8b4513";
    const pants = char.pantsColor || "#2f4f2f";
    const ids = {
      "mc-hair": hair,
      "mc-shirt": shirt,
      "mc-arm1": shirt,
      "mc-arm2": shirt,
      "mc-pants": pants,
      "mc-leg1": pants,
      "mc-leg2": pants,
    };
    Object.entries(ids).forEach(([id, color]) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute("fill", color);
    });
  };

  App.showSection = function (name) {
    if (name === "expedition" && !_featVis.expedition) return;
    if (name === "fishing" && !_featVis.fishing) return;
    if (name === "cooking" && !_featVis.cooking) return;
    if (App.state.currentSection === "prison" && name !== "prison") {
      if (App.state.socket) App.state.socket.emit("prison_leave");
    }
    if (App.state.currentSection === "cinema" && name !== "cinema") {
      if (App._cinemaJoined && App.state.socket)
        App.state.socket.emit("cinema:tab_inactive");
    }
    if (
      App.state.currentSection === "fishing" &&
      name !== "fishing" &&
      App.state._fishingAnglersTimer
    ) {
      clearInterval(App.state._fishingAnglersTimer);
      App.state._fishingAnglersTimer = null;
    }
    App.state.currentSection = name;
    [
      "hunt",
      "guard",
      "expedition",
      "quests",
      "shop",
      "hazard",
      "prayer",
      "red-lantern",
      "barber",
      "daily",
      "farm",
      "foraging",
      "fishing",
      "cooking",
      "mine",
      "crafting",
      "alchemy",
      "bag",
      "rank",
      "titles",
      "options",
      "prison",
      "arena",
      "tickets",
      "skills",
      "thieves",
      "camp",
      "forum",
      "cinema",
      "achievements",
    ].forEach((s) => {
      const sec = document.getElementById("section-" + s);
      if (sec) sec.classList.toggle("hidden", s !== name);
      const btn = document.getElementById("nav-" + s);
      if (btn) btn.classList.toggle("active", s === name);
    });
    if (name === "hunt") {
      App.renderMonsters();
      App.renderActivityDisplay();
    }
    if (name === "guard") App.renderGuardView();
    if (name === "quests") {
      App.renderQuests();
      var _qBtn2 = document.getElementById("nav-quests");
      if (_qBtn2) _qBtn2.classList.remove("ticket-unread");
    }
    if (name === "expedition") App.renderExpedition();
    if (name === "shop") App.renderShop();
    if (name === "farm") App.renderFarm();
    if (name === "foraging") App.renderForagingView();
    if (name === "fishing") {
      App.renderFishingView();
      App._fetchFishingBaitState();
    }
    if (name === "cooking") App.renderCookingView();
    if (name === "mine") {
      App.renderMiningView();
      App.renderMineLootBtn();
      var _mpb = document.getElementById("mine-potion-bar");
      if (_mpb)
        _mpb.innerHTML = App._renderPotionQuickBar(["mikstura_kopacza"]);
    }
    if (name === "crafting") {
      App.renderCrafting();
      App._softRefreshInventory();
    }
    if (name === "alchemy") {
      App.renderAlchemy();
      App._softRefreshInventory();
    }
    if (name === "bag") {
      App.renderBag();
      App._softRefreshInventory();
    }
    if (name === "rank") App.renderRanking(true);
    if (name === "titles") App.renderTitles();
    if (name === "achievements") App.renderAchievements();
    if (name === "daily") App.renderDailyReward();
    if (name === "options") App.renderOptions();
    if (name === "prison") App.renderPrison();
    if (name === "arena") App.renderArena();
    if (name === "tickets") App.renderTickets();
    if (name === "forum") App.renderForum();
    if (name === "cinema") {
      if (!App._cinemaRendered) {
        App.cinemaJoin();
        App.renderCinema();
      } else {
        if (App._cinemaJoined && App.state.socket)
          App.state.socket.emit("cinema:tab_active");
        App._cinemaSyncOnResume();
      }
    }
    if (name === "skills") App.renderSkills();
    if (name === "thieves") App.renderThievesGuild();
    if (name === "hazard") App.renderHazard();
    if (name === "prayer") App.renderPrayer();
    if (name === "red-lantern") App.renderRedLantern();
    if (name === "barber") App.renderBarber();
    if (name === "camp") {
      App.renderCamp();
      App.state.campMonsterBlink = false;
      var campBtn = document.getElementById("nav-camp");
      if (campBtn) campBtn.classList.remove("ticket-unread");
    }
    if (name !== "forum" && App._forumVoteCdTimer) {
      clearInterval(App._forumVoteCdTimer);
      App._forumVoteCdTimer = null;
    }
    if (name !== "camp" && App.state._monstrumTimer) {
      clearInterval(App.state._monstrumTimer);
      App.state._monstrumTimer = null;
    }
  };

  App.leaveMine = function () {
    App.stopMining();
  };

  App.renderActivityDisplay = function () {
    const div = document.getElementById("activity-display");
    if (!div) return;
    const char = App.state.character;
    if (!char) return;
    const activity = char.activity || {};
    if (activity.type === "hunting") {
      if (App.state.respawnUntil && App.state.respawnUntil > Date.now()) {
        div.innerHTML =
          '<div class="activity-scene">' +
          '<div style="text-align:center" class="char-sprite attacking">' +
          App.getCharSvg(char) +
          '<div style="font-size:0.8rem;color:var(--text2);margin-top:4px">' +
          esc(char.name || "Bohater") +
          "</div></div>" +
          '<div class="vs-text">VS</div>' +
          '<div class="respawn-wait-screen">' +
          '<div class="respawn-skull">&#128128;</div>' +
          '<div class="respawn-title">Wypatruję kolejnej bestii...</div>' +
          '<div class="respawn-timer" id="respawn-countdown"></div>' +
          "</div>" +
          "</div>";
        App.startRespawnCountdown();
        return;
      }
      App.stopRespawnCountdown();
      const monster = App.getMonsterById(activity.monsterId);
      const monsterName = monster ? monster.name : "Potwór";
      const monsterHp =
        activity.currentMonsterHp !== undefined
          ? activity.currentMonsterHp
          : monster
            ? monster.hp
            : 100;
      const monsterMaxHp = monster ? monster.hp : 100;
      const hpPct = Math.max(
        0,
        Math.min(100, Math.round((monsterHp / monsterMaxHp) * 100)),
      );
      div.innerHTML =
        '<div class="activity-scene">' +
        '<div style="text-align:center" class="char-sprite attacking">' +
        App.getCharSvg(char) +
        '<div style="font-size:0.8rem;color:var(--text2);margin-top:4px">' +
        esc(char.name || "Bohater") +
        "</div></div>" +
        '<div class="vs-text">VS</div>' +
        '<div class="monster-info monster-sprite">' +
        App.getMonsterImg(activity.monsterId || 0, true) +
        '<div class="monster-name">' +
        monsterName +
        "</div>" +
        '<div class="hp-bar-wrap"><div class="hp-bar"><div class="hp-bar-fill" style="width:' +
        hpPct +
        '%"></div></div>' +
        '<div class="hp-text">' +
        monsterHp +
        " / " +
        monsterMaxHp +
        " HP</div></div>" +
        "</div>" +
        "</div>";
    } else if (activity.type === "guard") {
      const endTime = activity.guardEndTime
        ? new Date(activity.guardEndTime).getTime()
        : 0;
      const now = Date.now();
      const secsLeft = Math.max(0, Math.floor((endTime - now) / 1000));
      const h = Math.floor(secsLeft / 3600);
      const m = Math.floor((secsLeft % 3600) / 60);
      const s = secsLeft % 60;
      const pad = (n) => String(n).padStart(2, "0");
      div.innerHTML =
        '<div class="guard-scene char-sprite guarding">' +
        '<div class="guard-title">Na warcie w Khorinis</div>' +
        '<div class="guard-time" id="guard-countdown">' +
        pad(h) +
        ":" +
        pad(m) +
        ":" +
        pad(s) +
        "</div>" +
        '<div class="guard-sub">Pozostały czas warty</div>' +
        "</div>";
      App.startGuardCountdown(endTime);
    } else if (activity.type === "foraging") {
      var _adArea =
        App.FORAGING_AREAS.find(function (a) {
          return a.id === activity.areaId;
        }) || App.FORAGING_AREAS[0];
      var _adCycleDur = _adArea.cycleDurationMs;
      var elapsed = App.state.foragingLocalCycleStart
        ? Date.now() - App.state.foragingLocalCycleStart
        : 0;
      var pct = Math.min(100, Math.round((elapsed / _adCycleDur) * 100));
      var remaining = Math.max(0, _adCycleDur - elapsed);
      div.innerHTML =
        '<div class="guard-scene char-sprite guarding">' +
        '<div class="guard-title">🍃 ' +
        esc(_adArea.name) +
        "</div>" +
        '<div class="foraging-progress-bar"><div class="foraging-progress-fill" style="width:' +
        pct +
        '%"></div></div>' +
        '<div class="guard-sub">Następne znalezisko za: <span class="foraging-remaining">' +
        App.formatDuration(remaining) +
        "</span></div>" +
        "</div>";
    } else if (activity.type === "brewing") {
      var brewRecipe = App.POTION_RECIPES[activity.potionId];
      var brewMs = brewRecipe ? brewRecipe.brewMs : 1;
      var brewRemaining = Math.max(0, (activity.brewEndTime || 0) - Date.now());
      var brewPct = Math.min(
        100,
        Math.round((1 - brewRemaining / brewMs) * 100),
      );
      div.innerHTML =
        '<div class="guard-scene char-sprite guarding">' +
        '<div class="guard-title">⚗ Warzysz: ' +
        esc(brewRecipe ? brewRecipe.name : activity.potionId) +
        "</div>" +
        '<div class="alchemy-progress-bar" style="max-width:220px;margin:0 auto 8px"><div class="alchemy-progress-fill brewing-fill" style="width:' +
        brewPct +
        '%"></div></div>' +
        '<div class="guard-sub">Gotowe za: <span class="brewing-remaining">' +
        App.formatDuration(brewRemaining) +
        "</span></div>" +
        "</div>";
    } else if (activity.type === "fishing") {
      var fishNextIn = App.state._fishingNextCastAt
        ? Math.max(0, App.state._fishingNextCastAt - Date.now())
        : 60000;
      div.innerHTML =
        '<div class="guard-scene char-sprite guarding">' +
        '<div class="guard-title">🎣 Wędkujesz nad wodą</div>' +
        '<div class="foraging-progress-bar"><div class="foraging-progress-fill fishing-cast-fill" style="width:' +
        Math.min(100, Math.round((1 - fishNextIn / 60000) * 100)) +
        '%"></div></div>' +
        '<div class="guard-sub">Następny rzut za: <span class="fishing-cast-remaining">' +
        App.formatDuration(fishNextIn) +
        "</span></div>" +
        "</div>";
    } else if (activity.type === "mining") {
      var _mnActId = activity.mineId || activity.mineType || "main";
      var _mnActArea =
        App.MINING_AREAS.find(function (a) {
          return a.id === _mnActId;
        }) || App.MINING_AREAS[0];
      var _mnActCycleDur = _mnActArea.cycleDurationMs;
      var _mnActElapsed = App.state.miningLocalCycleStart
        ? Date.now() - App.state.miningLocalCycleStart
        : 0;
      var _mnActPct = Math.min(
        100,
        Math.round((_mnActElapsed / _mnActCycleDur) * 100),
      );
      var _mnActRem = Math.max(0, _mnActCycleDur - _mnActElapsed);
      div.innerHTML =
        '<div class="guard-scene char-sprite guarding">' +
        '<div class="guard-title">⛏ ' +
        esc(_mnActArea.name) +
        "</div>" +
        '<div class="foraging-progress-bar"><div class="foraging-progress-fill mining-cycle-fill" style="width:' +
        _mnActPct +
        '%"></div></div>' +
        '<div class="guard-sub">Następna próba za: <span class="mining-remaining">' +
        App.formatDuration(_mnActRem) +
        "</span></div>" +
        "</div>";
    } else if (activity.type === "cooking" && activity.cookEndTime) {
      var ckRec =
        App._COOKING_RECIPES && App._COOKING_RECIPES[activity.recipeId];
      var ckMs = ckRec ? ckRec.cookTimeMs : 1;
      var ckRemaining = Math.max(0, (activity.cookEndTime || 0) - Date.now());
      var ckPct = Math.max(
        0,
        Math.min(100, Math.round((1 - ckRemaining / ckMs) * 100)),
      );
      div.innerHTML =
        '<div class="guard-scene char-sprite guarding">' +
        '<div class="guard-title">🍳 Gotujesz: ' +
        esc(ckRec ? ckRec.name : activity.recipeId || "danie") +
        "</div>" +
        '<div class="alchemy-progress-bar" style="max-width:220px;margin:0 auto 8px"><div class="alchemy-progress-fill" style="width:' +
        ckPct +
        '%;background:#fb923c"></div></div>' +
        '<div class="guard-sub">Gotowe za: <span id="cooking-act-remaining">' +
        App.formatDuration(ckRemaining) +
        "</span></div>" +
        "</div>";
    } else {
      div.innerHTML =
        '<div class="activity-idle-text">Twoja postać odpoczywa w Khorinis.</div>';
    }
    App._updateActivityTimers();
  };

  App.startRespawnCountdown = function () {
    App.stopRespawnCountdown();
    App.state.respawnCountdownInterval = setInterval(function () {
      var el = document.getElementById("respawn-countdown");
      if (!el) {
        App.stopRespawnCountdown();
        return;
      }
      var remaining = App.state.respawnUntil
        ? Math.max(0, App.state.respawnUntil - Date.now())
        : 0;
      el.textContent = (remaining / 1000).toFixed(1) + "s";
    }, 100);
  };

  App.stopRespawnCountdown = function () {
    if (App.state.respawnCountdownInterval) {
      clearInterval(App.state.respawnCountdownInterval);
      App.state.respawnCountdownInterval = null;
    }
  };

  App.startGuardCountdown = function (endTime) {
    if (App.state.guardInterval) clearInterval(App.state.guardInterval);
    App.state.guardInterval = setInterval(function () {
      const el = document.getElementById("guard-countdown");
      if (!el) {
        clearInterval(App.state.guardInterval);
        return;
      }
      const secsLeft = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
      const h = Math.floor(secsLeft / 3600);
      const m = Math.floor((secsLeft % 3600) / 60);
      const s = secsLeft % 60;
      const pad = (n) => String(n).padStart(2, "0");
      el.textContent = pad(h) + ":" + pad(m) + ":" + pad(s);
      if (secsLeft === 0) clearInterval(App.state.guardInterval);
    }, 1000);
  };

  App.showDamageFloat = function (dmg) {
    const scene = document.querySelector(".activity-scene");
    if (!scene) return;
    const el = document.createElement("div");
    el.className = "damage-float";
    el.textContent = dmg ? "-" + dmg : "HIT";
    el.style.left = 40 + Math.random() * 30 + "%";
    el.style.top = "20px";
    scene.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  };

  App.showMonsterDeath = function (callback) {
    if (App.state.monsterDying) {
      if (callback) callback();
      return;
    }
    var el = document.querySelector(".monster-info.monster-sprite");
    if (!el) {
      if (callback) callback();
      return;
    }
    App.state.monsterDying = true;
    var skull = document.createElement("div");
    skull.className = "monster-death-skull";
    skull.textContent = "💀";
    el.appendChild(skull);
    setTimeout(function () {
      App.state.monsterDying = false;
      if (callback) callback();
    }, 560);
  };

  App.getCharSvg = function (char) {
    const hair = char.hairColor || "#4a3728";
    const shirt = char.shirtColor || "#8b4513";
    const pants = char.pantsColor || "#2f4f2f";
    return (
      '<svg viewBox="0 0 40 80" width="60" height="80" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="13" y="2" width="14" height="14" rx="3" fill="' +
      hair +
      '"/>' +
      '<rect x="14" y="4" width="12" height="10" rx="2" fill="#f5c89a"/>' +
      '<rect x="11" y="16" width="18" height="20" rx="2" fill="' +
      shirt +
      '"/>' +
      '<rect x="5" y="16" width="7" height="16" rx="2" fill="' +
      shirt +
      '"/>' +
      '<rect x="28" y="16" width="7" height="16" rx="2" fill="' +
      shirt +
      '"/>' +
      '<rect x="12" y="36" width="7" height="20" rx="2" fill="' +
      pants +
      '"/>' +
      '<rect x="21" y="36" width="7" height="20" rx="2" fill="' +
      pants +
      '"/>' +
      '<rect x="11" y="54" width="8" height="6" rx="1" fill="#3a2a1a"/>' +
      '<rect x="21" y="54" width="8" height="6" rx="1" fill="#3a2a1a"/>' +
      "</svg>"
    );
  };

  App.getMonsterSvg = function (monsterId) {
    const id = parseInt(monsterId) || 0;
    if (id <= 1) {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<ellipse cx="40" cy="50" rx="20" ry="14" fill="#c8b87a"/>' +
        '<circle cx="40" cy="34" r="10" fill="#c8b87a"/>' +
        '<rect x="30" y="24" width="4" height="8" rx="1" fill="#c8b87a"/>' +
        '<rect x="46" y="24" width="4" height="8" rx="1" fill="#c8b87a"/>' +
        '<circle cx="36" cy="32" r="2" fill="#000"/>' +
        '<circle cx="44" cy="32" r="2" fill="#000"/>' +
        '<rect x="28" y="58" width="6" height="10" rx="1" fill="#a89060"/>' +
        '<rect x="38" y="60" width="6" height="8" rx="1" fill="#a89060"/>' +
        '<rect x="46" y="58" width="6" height="10" rx="1" fill="#a89060"/>' +
        "</svg>"
      );
    } else if (id <= 8) {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<ellipse cx="40" cy="52" rx="22" ry="14" fill="#7a6a4a"/>' +
        '<ellipse cx="22" cy="44" rx="12" ry="9" fill="#7a6a4a"/>' +
        '<circle cx="16" cy="40" r="5" fill="#7a6a4a"/>' +
        '<circle cx="13" cy="38" r="2" fill="#000"/>' +
        '<polygon points="10,34 14,28 18,34" fill="#7a6a4a"/>' +
        '<rect x="28" y="62" width="6" height="10" rx="1" fill="#5a4a2a"/>' +
        '<rect x="38" y="62" width="6" height="10" rx="1" fill="#5a4a2a"/>' +
        '<rect x="46" y="62" width="6" height="10" rx="1" fill="#5a4a2a"/>' +
        '<polygon points="58,46 72,40 68,52" fill="#7a6a4a"/>' +
        "</svg>"
      );
    } else if (id <= 14) {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<ellipse cx="40" cy="50" rx="18" ry="14" fill="#5a4a6a"/>' +
        '<circle cx="40" cy="34" r="11" fill="#5a4a6a"/>' +
        '<polygon points="20,36 2,24 18,40" fill="#5a4a6a"/>' +
        '<polygon points="60,36 78,24 62,40" fill="#5a4a6a"/>' +
        '<circle cx="35" cy="32" r="2" fill="#ffcc00"/>' +
        '<circle cx="45" cy="32" r="2" fill="#ffcc00"/>' +
        '<rect x="32" y="56" width="6" height="14" rx="1" fill="#3a2a4a"/>' +
        '<rect x="42" y="56" width="6" height="14" rx="1" fill="#3a2a4a"/>' +
        "</svg>"
      );
    } else if (id <= 22) {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="26" y="34" width="28" height="24" rx="3" fill="#6a8a4a"/>' +
        '<circle cx="40" cy="26" r="12" fill="#6a8a4a"/>' +
        '<polygon points="30,18 26,8 34,16" fill="#6a8a4a"/>' +
        '<polygon points="50,18 54,8 46,16" fill="#6a8a4a"/>' +
        '<circle cx="35" cy="24" r="2" fill="#cc0000"/>' +
        '<circle cx="45" cy="24" r="2" fill="#cc0000"/>' +
        '<rect x="30" y="58" width="8" height="12" rx="1" fill="#4a6a2a"/>' +
        '<rect x="42" y="58" width="8" height="12" rx="1" fill="#4a6a2a"/>' +
        '<rect x="18" y="36" width="10" height="6" rx="1" fill="#6a8a4a"/>' +
        '<rect x="52" y="36" width="10" height="6" rx="1" fill="#6a8a4a"/>' +
        "</svg>"
      );
    } else if (id <= 34) {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="28" y="36" width="24" height="22" fill="#d4d4c8"/>' +
        '<circle cx="40" cy="28" r="12" fill="#d4d4c8"/>' +
        '<circle cx="34" cy="26" r="3" fill="#000"/>' +
        '<circle cx="46" cy="26" r="3" fill="#000"/>' +
        '<rect x="34" y="34" width="12" height="3" fill="#000"/>' +
        '<rect x="28" y="58" width="8" height="14" fill="#d4d4c8"/>' +
        '<rect x="44" y="58" width="8" height="14" fill="#d4d4c8"/>' +
        '<rect x="16" y="38" width="14" height="6" fill="#d4d4c8"/>' +
        '<rect x="50" y="38" width="14" height="6" fill="#d4d4c8"/>' +
        '<rect x="36" y="14" width="8" height="4" fill="#d4d4c8"/>' +
        "</svg>"
      );
    } else if (id <= 39) {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="20" y="30" width="40" height="30" rx="4" fill="#8a2020"/>' +
        '<circle cx="40" cy="22" r="14" fill="#8a2020"/>' +
        '<polygon points="28,12 22,2 34,10" fill="#8a2020"/>' +
        '<polygon points="52,12 58,2 46,10" fill="#8a2020"/>' +
        '<circle cx="34" cy="20" r="3" fill="#ffaa00"/>' +
        '<circle cx="46" cy="20" r="3" fill="#ffaa00"/>' +
        '<rect x="24" y="60" width="10" height="14" rx="2" fill="#6a1010"/>' +
        '<rect x="46" y="60" width="10" height="14" rx="2" fill="#6a1010"/>' +
        '<rect x="8" y="34" width="14" height="10" rx="2" fill="#8a2020"/>' +
        '<rect x="58" y="34" width="14" height="10" rx="2" fill="#8a2020"/>' +
        "</svg>"
      );
    } else {
      return (
        '<svg viewBox="0 0 80 80" width="80" height="80" xmlns="http://www.w3.org/2000/svg">' +
        '<ellipse cx="40" cy="54" rx="28" ry="18" fill="#4a6a2a"/>' +
        '<ellipse cx="40" cy="36" rx="18" ry="14" fill="#4a6a2a"/>' +
        '<circle cx="40" cy="22" r="12" fill="#4a6a2a"/>' +
        '<polygon points="10,30 0,10 22,28" fill="#4a6a2a"/>' +
        '<polygon points="70,30 80,10 58,28" fill="#4a6a2a"/>' +
        '<polygon points="30,14 28,2 38,12" fill="#4a6a2a"/>' +
        '<polygon points="50,14 52,2 42,12" fill="#4a6a2a"/>' +
        '<circle cx="34" cy="20" r="3" fill="#ff4400"/>' +
        '<circle cx="46" cy="20" r="3" fill="#ff4400"/>' +
        '<ellipse cx="40" cy="26" rx="8" ry="3" fill="#2a4a10"/>' +
        "</svg>"
      );
    }
  };

  App.getMonsterById = function (id) {
    if (!App.state.gameData || !App.state.gameData.monsters) return null;
    return App.state.gameData.monsters.find((m) => m.id === id) || null;
  };

  App.renderMonsters = function () {
    const grid = document.getElementById("monsters-grid");
    if (!grid) return;
    if (!App.state.gameData || !App.state.gameData.monsters) {
      grid.innerHTML = '<div class="no-data">Ładowanie danych...</div>';
      return;
    }
    const char = App.state.character;
    const monsters = App.state.gameData.monsters;
    grid.innerHTML = "";
    var _huntWx = App._weatherCurrentEffect;
    var _huntWxBanner = document.getElementById("hunt-weather-banner");
    if (_huntWxBanner) {
      var _huntWxText = "";
      if (_huntWx && _huntWx.type === "hunt_exp_pct")
        _huntWxText =
          "Pogoda: <strong>+" +
          _huntWx.value +
          "% doświadczenia z polowania</strong>";
      else if (_huntWx && _huntWx.type === "hunt_loot_pct")
        _huntWxText =
          "Pogoda: <strong>+" + _huntWx.value + "% łupów z potworów</strong>";
      else if (_huntWx && _huntWx.type === "hunt_damage")
        _huntWxText = "Pogoda: <strong>+" + _huntWx.value + " obrażeń</strong>";
      else if (_huntWx && _huntWx.type === "hunt_defense")
        _huntWxText =
          "Pogoda: <strong>+" + _huntWx.value + " do obrony</strong>";
      else if (_huntWx && _huntWx.type === "hunt_speed")
        _huntWxText =
          "Pogoda: <strong>Czas odpoczynku po zabiciu potwora skrócony o 1.5s</strong>";
      _huntWxBanner.innerHTML = _huntWxText;
      _huntWxBanner.style.display = _huntWxText ? "block" : "none";
    }
    const switchCooldownMs = App.state.huntSwitchAllowedAt
      ? App.state.huntSwitchAllowedAt - Date.now()
      : 0;
    const switchLocked = switchCooldownMs > 0;
    monsters.forEach((m) => {
      const locked = char.level < (m.levelReq || 1);
      const defLocked = (char.defense || 0) < (m.defenseReq || 0);
      const isActive =
        char.activity &&
        char.activity.type === "hunting" &&
        char.activity.monsterId === m.id;
      const cooldownLocked = switchLocked && !isActive && !locked && !defLocked;
      const card = document.createElement("div");
      card.className =
        "monster-card" +
        (locked || defLocked ? " locked" : "") +
        (isActive ? " active-hunt" : "") +
        (cooldownLocked ? " hunt-cooldown-lock" : "");
      let lockBadge = "";
      if (locked)
        lockBadge =
          '<div class="mon-lock">Poz. ' + (m.levelReq || 1) + "</div>";
      else if (defLocked)
        lockBadge =
          '<div class="mon-lock">Obr. ' + (m.defenseReq || 0) + "</div>";
      else if (cooldownLocked)
        lockBadge =
          '<div class="mon-lock hunt-cooldown-badge">Do zmiany zostało: ' +
          Math.ceil(switchCooldownMs / 1000) +
          "</div>";
      let dropRangeBadge = "";
      if (m.drops && m.drops.length > 0) {
        const chances = m.drops.map((d) => Math.round(d.chance * 100));
        const minC = Math.min(...chances);
        const maxC = Math.max(...chances);
        const rangeStr = minC === maxC ? minC + "%" : minC + "-" + maxC + "%";
        dropRangeBadge =
          '<span class="mon-stat">Szansa na materiały <span>' +
          rangeStr +
          "</span></span>";
        const gd = App.state.gameData;
        const dropItems = gd ? gd.items || {} : {};
        m.drops.forEach(function (d) {
          const dName = dropItems[d.itemId]
            ? dropItems[d.itemId].name
            : d.itemId;
          dropRangeBadge +=
            '<span class="mon-stat"><span>' + dName + "</span></span>";
        });
      }
      var _mDmg = (char && char.damage) || 1;
      var _mHunter = !!(
        char &&
        char.activeEffects &&
        char.activeEffects.hunterPotion &&
        char.activeEffects.hunterPotion.expiresAt > Date.now()
      );
      var _mTropiciel = !!(char && char.skills && char.skills.tropiciel);
      var _mEffDmg = _mHunter ? m.hp + 1 : _mDmg;
      var _mTicksToKill = Math.ceil(m.hp / _mEffDmg);
      var _mWxSpeedBonus =
        _huntWx && _huntWx.type === "hunt_speed" ? _huntWx.value : 0;
      var _mDeadTime = (_mTropiciel ? 5500 : 7000) - _mWxSpeedBonus * 1500;
      var _mTimePerKill = _mTicksToKill * 1500 + _mDeadTime;
      var _mXp10 = !!(
        App.state.campData &&
        App.state.myCampId &&
        App.state.campData[App.state.myCampId] &&
        App.state.campData[App.state.myCampId].bonus &&
        App.state.campData[App.state.myCampId].bonus.type === "xp10"
      );
      var _mWxExpPct =
        _huntWx && _huntWx.type === "hunt_exp_pct" ? _huntWx.value / 100 : 0;
      var _mXpHr = Math.round(
        (m.exp * (_mXp10 ? 1.1 : 1) * (1 + _mWxExpPct) * 3600000) /
          _mTimePerKill,
      );
      var _mGoldPerKill = 0;
      var _dropItemsMap =
        (App.state.gameData && App.state.gameData.items) || {};
      if (m.drops) {
        m.drops.forEach(function (d) {
          var itm = _dropItemsMap[d.itemId];
          if (itm && !itm.noSell && itm.price > 0)
            _mGoldPerKill += d.chance * itm.price;
        });
      }
      var _mGoldHr = Math.round((_mGoldPerKill * 3600000) / _mTimePerKill);
      card.innerHTML =
        App.getMonsterImg(m.id, false) +
        '<div class="mon-name">' +
        m.name +
        "</div>" +
        '<div class="mon-stats">' +
        '<span class="mon-stat exp-stat">EXP: <span>' +
        m.exp +
        "</span></span>" +
        '<span class="mon-stat exp-stat">EXP/h: <span>' +
        _mXpHr.toLocaleString("pl") +
        "</span></span>" +
        '<span class="mon-stat hp-stat">Życie: <span>' +
        m.hp +
        "</span></span>" +
        '<span class="mon-stat">Wymagany Poziom: <span>' +
        (m.levelReq || 1) +
        "</span></span>" +
        '<span class="mon-stat">Wymagana Obrona: <span>' +
        (m.defenseReq || 0) +
        "</span></span>" +
        '<span class="mon-stat">Szacowany zarobek: <span>' +
        _mGoldHr.toLocaleString("pl") +
        " złota/h</span></span>" +
        dropRangeBadge +
        "</div>" +
        lockBadge;
      if (!locked && !defLocked && !isActive && !cooldownLocked) {
        card.addEventListener("click", () => App.startHunt(m.id));
      }
      if (isActive) {
        const stopBtn = document.createElement("button");
        stopBtn.className = "btn btn-sm btn-secondary";
        stopBtn.style.cssText = "margin-top:8px;width:100%";
        stopBtn.textContent = "Zatrzymaj";
        stopBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          App.stopHunt();
        });
        card.appendChild(stopBtn);
      }
      grid.appendChild(card);
    });
  };

  App.startHunt = function (monsterId) {
    const char = App.state.character;
    const _arenaActive = char && char.arenaState && char.arenaState.active;
    if (_arenaActive) {
      App.showNotification(
        "Jesteś na arenie. Zaczekaj na jej zakończenie.",
        "error",
      );
      return;
    }
    if (char && char.activity && char.activity.type) {
      const labels = {
        brewing: "warzenie mikstury",
        guard: "wartę",
        foraging: "zbieractwo",
        mining: "wydobycie w kopalni",
        fishing: "wędkowanie",
        cooking: "gotowanie",
      };
      const actLabel = labels[char.activity.type];
      if (actLabel) {
        const extra =
          char.activity.type === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : char.activity.type === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        App.showConfirm(
          "Przerwać aktywność?",
          "Rozpoczęcie polowania przerwie aktualną " +
            actLabel +
            "." +
            extra +
            " Kontynuować?",
          function () {
            App.doStartHunt(monsterId, true);
          },
        );
        return;
      }
    }
    App.doStartHunt(monsterId);
  };

  App.doStartHunt = async function (monsterId, force) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/hunt/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ monsterId, force: !!force }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === "activity_active") {
        const _aL = {
          hunting: "polowanie",
          guard: "wartę",
          foraging: "zbieractwo",
          brewing: "warzenie mikstury",
          mining: "wydobycie w kopalni",
          fishing: "wędkowanie",
          cooking: "gotowanie",
        };
        const _ex =
          data.currentActivity === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : data.currentActivity === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        const _ok = await App.showConfirmAsync(
          "Twoja postać jest zajęta",
          "Aktualnie trwa " +
            (_aL[data.currentActivity] || "inna aktywność") +
            ". Przerwać i rozpocząć polowanie?" +
            _ex,
        );
        if (_ok) App.doStartHunt(monsterId, true);
        return;
      }
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      } else if (data.activity && App.state.character) {
        App.state.character.activity = data.activity;
      }
      App.state.huntSwitchAllowedAt = Date.now() + 20000;
      if (App.state.huntSwitchTimer) clearTimeout(App.state.huntSwitchTimer);
      App.state.huntSwitchTimer = setTimeout(function () {
        App.state.huntSwitchTimer = null;
        if (App.state.huntSwitchCountdownInterval) {
          clearInterval(App.state.huntSwitchCountdownInterval);
          App.state.huntSwitchCountdownInterval = null;
        }
        if (App.state.currentSection === "hunt") App.renderMonsters();
      }, 20000);
      if (App.state.huntSwitchCountdownInterval)
        clearInterval(App.state.huntSwitchCountdownInterval);
      App.state.huntSwitchCountdownInterval = setInterval(function () {
        if (App.state.currentSection === "hunt") App.renderMonsters();
      }, 1000);
      App.updateCharacterUI(App.state.character);
      App.renderMonsters();
      App.renderActivityDisplay();
      App.showNotification("Wyruszasz na polowanie!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.stopHunt = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/hunt/stop", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderMonsters();
      App.renderActivityDisplay();
      App.showNotification("Zatrzymano polowanie.", "default");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderGuardView = function () {
    const char = App.state.character;
    const activity = char ? char.activity : null;
    const isGuard = activity && activity.type === "guard";
    const activeView = document.getElementById("guard-active-view");
    const setupView = document.getElementById("guard-setup-view");
    if (activeView) activeView.classList.toggle("hidden", !isGuard);
    if (setupView) setupView.classList.toggle("hidden", isGuard);
    if (isGuard) {
      const endTime = activity.guardEndTime;
      const startTime = activity.guardStartTime;
      const paidHours = activity.paidHours || 0;
      const guardRateBase = 10 + ((char.level || 1) - 1) * 2;
      const guardRate =
        char.skills && char.skills.straznik ? guardRateBase * 2 : guardRateBase;
      const _g30 =
        App.state.campData &&
        App.state.myCampId &&
        App.state.campData[App.state.myCampId] &&
        App.state.campData[App.state.myCampId].bonus &&
        App.state.campData[App.state.myCampId].bonus.type === "guard30"
          ? 1.3
          : 1;
      const _gWx = App._weatherCurrentEffect;
      const _gWxPct =
        _gWx && _gWx.type === "guard_gold_pct" ? _gWx.value / 100 : 0;
      const earned = Math.floor(paidHours * guardRate * _g30 * (1 + _gWxPct));
      const earnedEl = document.getElementById("guard-earned");
      if (earnedEl) earnedEl.textContent = earned;
      const bonusLine = document.getElementById("guard-bonus-line");
      if (bonusLine) {
        var _bonusParts = [];
        if (_g30 > 1) _bonusParts.push("✦ Bonus obozu: +30% złota z warty");
        if (_gWxPct > 0)
          _bonusParts.push("✦ Pogoda: +" + _gWxPct * 100 + "% złota z warty");
        if (_bonusParts.length > 0) {
          bonusLine.style.display = "block";
          bonusLine.textContent = _bonusParts.join("  ");
        } else {
          bonusLine.style.display = "none";
        }
      }
      const guardPotBar = document.getElementById("guard-potion-bar");
      if (guardPotBar)
        guardPotBar.innerHTML = App._renderPotionQuickBar([
          "mikstura_wartownika",
        ]);
      App.startGuardCountdownSection(
        endTime,
        startTime,
        activity.guardDurationHours || 1,
      );
    } else {
      App.selectGuardHours(App.state.selectedGuardHours || 1);
    }
  };

  App.startGuardCountdownSection = function (endTime, startTime, totalHours) {
    if (App.state.guardSectionInterval)
      clearInterval(App.state.guardSectionInterval);
    function update() {
      const now = Date.now();
      const secsLeft = Math.max(0, Math.floor((endTime - now) / 1000));
      const hh = Math.floor(secsLeft / 3600);
      const mm = Math.floor((secsLeft % 3600) / 60);
      const ss = secsLeft % 60;
      const pad = (n) => String(n).padStart(2, "0");
      const timeEl = document.getElementById("guard-time-display");
      if (timeEl) timeEl.textContent = pad(hh) + ":" + pad(mm) + ":" + pad(ss);
      const total = totalHours * 3600;
      const elapsed = Math.max(0, (now - startTime) / 1000);
      const pct = Math.min(100, Math.round((elapsed / total) * 100));
      const progEl = document.getElementById("guard-progress-fill");
      if (progEl) progEl.style.width = pct + "%";
      if (secsLeft === 0) clearInterval(App.state.guardSectionInterval);
    }
    update();
    App.state.guardSectionInterval = setInterval(update, 1000);
  };

  App.selectGuardHours = function (h) {
    App.state.selectedGuardHours = h;
    document.querySelectorAll(".hour-btn").forEach((btn) => {
      btn.classList.toggle(
        "selected",
        parseInt(btn.getAttribute("data-h")) === h,
      );
    });
    const lbl = document.getElementById("guard-hrs-label");
    const tot = document.getElementById("guard-total-gold");
    const rateEl = document.getElementById("guard-rate");
    const char = App.state.character;
    const guardRateBase = char ? 10 + ((char.level || 1) - 1) * 2 : 10;
    const guardRate =
      char && char.skills && char.skills.straznik
        ? guardRateBase * 2
        : guardRateBase;
    const _g30s =
      App.state.campData &&
      App.state.myCampId &&
      App.state.campData[App.state.myCampId] &&
      App.state.campData[App.state.myCampId].bonus &&
      App.state.campData[App.state.myCampId].bonus.type === "guard30"
        ? 1.3
        : 1;
    const _gWxS = App._weatherCurrentEffect;
    const _gWxPctS =
      _gWxS && _gWxS.type === "guard_gold_pct" ? _gWxS.value / 100 : 0;
    const effGuardRate =
      _g30s === 1 ? guardRate : Math.floor(guardRate * _g30s);
    if (lbl) lbl.textContent = h;
    if (rateEl) rateEl.textContent = effGuardRate;
    if (tot)
      tot.textContent = Math.floor(h * guardRate * _g30s * (1 + _gWxPctS));
    const setupBonusLine = document.getElementById("guard-setup-bonus-line");
    if (setupBonusLine) {
      var _sBonusParts = [];
      if (_g30s > 1)
        _sBonusParts.push(
          "✦ Bonus obozu: +30% złota z warty (bazowa stawka: " +
            guardRate +
            " → " +
            effGuardRate +
            " złota/h)",
        );
      if (_gWxPctS > 0)
        _sBonusParts.push("✦ Pogoda: +" + _gWxPctS * 100 + "% złota z warty");
      if (_sBonusParts.length > 0) {
        setupBonusLine.style.display = "block";
        setupBonusLine.textContent = _sBonusParts.join("  ");
      } else {
        setupBonusLine.style.display = "none";
      }
    }
  };

  App.startGuard = function () {
    const char = App.state.character;
    const _arenaActive = char && char.arenaState && char.arenaState.active;
    if (_arenaActive) {
      App.showNotification(
        "Jesteś na arenie. Zaczekaj na jej zakończenie.",
        "error",
      );
      return;
    }
    if (char && char.activity && char.activity.type) {
      const labels = {
        brewing: "warzenie mikstury",
        hunting: "polowanie",
        foraging: "zbieractwo",
        mining: "wydobycie w kopalni",
        fishing: "wędkowanie",
        cooking: "gotowanie",
      };
      const actLabel = labels[char.activity.type];
      if (actLabel) {
        const extra =
          char.activity.type === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : char.activity.type === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        App.showConfirm(
          "Przerwać aktywność?",
          "Rozpoczęcie warty przerwie aktualną " +
            actLabel +
            "." +
            extra +
            " Kontynuować?",
          function () {
            App.doStartGuard(true);
          },
        );
        return;
      }
    }
    App.doStartGuard();
  };

  App.doStartGuard = async function (force) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/guard/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          hours: App.state.selectedGuardHours,
          force: !!force,
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === "activity_active") {
        const _aL = {
          hunting: "polowanie",
          guard: "wartę",
          foraging: "zbieractwo",
          brewing: "warzenie mikstury",
          mining: "wydobycie w kopalni",
          fishing: "wędkowanie",
          cooking: "gotowanie",
        };
        const _ex =
          data.currentActivity === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : data.currentActivity === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        const _ok = await App.showConfirmAsync(
          "Twoja postać jest zajęta",
          "Aktualnie trwa " +
            (_aL[data.currentActivity] || "inna aktywność") +
            ". Przerwać i rozpocząć wartę?" +
            _ex,
        );
        if (_ok) App.doStartGuard(true);
        return;
      }
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      } else if (data.activity && App.state.character) {
        App.state.character.activity = data.activity;
      }
      App.updateCharacterUI(App.state.character);
      App.renderGuardView();
      App.renderActivityDisplay();
      App.showNotification("Rozpoczęto wartę!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.stopGuard = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const checkRes = await fetch("/api/game/guard/check-stop", {
        headers: { Authorization: "Bearer " + token },
      });
      const checkData = await checkRes.json();
      if (checkData.hasPartialHour) {
        App.showConfirm(
          "Przerwać wartę?",
          "Nie przepracowałeś pełnej godziny. Stracisz wynagrodzenie za ostatnią niepełną godzinę. Czy na pewno chcesz zakończyć wartę?",
          () => App.doStopGuard(token, true),
        );
      } else {
        App.doStopGuard(token, false);
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.doStopGuard = async function (token, confirm) {
    try {
      const res = await fetch("/api/game/guard/stop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ confirm }),
      });
      const data = await res.json();
      if (data.requireConfirm) return;
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character && App.state.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      } else if (App.state.character) {
        App.state.character.activity = { type: null };
        App.state.character.gold = data.character
          ? data.character.gold
          : App.state.character.gold;
      }
      App.updateCharacterUI(App.state.character);
      if (App.state.guardInterval) clearInterval(App.state.guardInterval);
      if (App.state.guardSectionInterval)
        clearInterval(App.state.guardSectionInterval);
      App.renderGuardView();
      App.renderActivityDisplay();
      App.showNotification(
        "Warta zakończona. Otrzymano " + (data.goldEarned || 0) + " złota.",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderQuests = async function () {
    const container = document.getElementById("quest-container");
    if (!container) return;
    const token = localStorage.getItem("mg_token");
    try {
      const [qRes, gqRes, dqRes, mqRes, aqRes, eqRes] = await Promise.all([
        fetch("/api/game/quests", {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch("/api/game/guard-quest", {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch("/api/game/daily-quest", {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch("/api/game/mine-quest", {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch("/api/game/arena-quest", {
          headers: { Authorization: "Bearer " + token },
        }),
        fetch("/api/game/expedition-quest", {
          headers: { Authorization: "Bearer " + token },
        }),
      ]);
      if (!qRes.ok) return;
      const data = await qRes.json();
      if (dqRes.ok) {
        const dqData = await dqRes.json();
        if (App.state.character)
          App.state.character.dailyQuest = dqData.dailyQuest;
      }
      const q = data.quest;
      App.state.cachedQuest = q;
      let regularHtml;
      if (!q) {
        regularHtml =
          '<div class="all-quests-done">✦ Ukończyłeś wszystkie dostępne zadania w Khorinis! ✦</div>';
      } else {
        const req = q.requirement;
        const prog = data.progress || {};
        let current = 0,
          needed = 1;
        if (req.type === "hunt") {
          current = prog.huntKills || 0;
          needed = req.count;
        } else if (req.type === "loot") {
          current = prog.lootCount || 0;
          needed = req.count;
        }
        const pct = Math.min(100, Math.round((current / needed) * 100));
        const complete = data.isComplete;
        const typeLabel = req.type === "hunt" ? "hunt" : "loot";
        regularHtml =
          '<div class="quest-box' +
          (complete ? " quest-done-glow" : "") +
          '">' +
          '<span class="quest-type-badge ' +
          typeLabel +
          '">' +
          (req.type === "hunt" ? "Polowanie" : "Zbiórka") +
          "</span>" +
          '<div class="quest-title">' +
          q.title +
          "</div>" +
          '<div class="quest-desc">' +
          q.description +
          "</div>" +
          '<div class="quest-progress-bar"><div class="quest-progress-fill" id="quest-prog-fill" style="width:' +
          pct +
          '%"></div></div>' +
          '<div class="quest-progress-text" id="quest-prog-text">' +
          current +
          " / " +
          needed +
          "</div>" +
          '<div class="quest-reward"><span class="quest-reward-label">Nagroda:</span> <span class="quest-reward-val">+' +
          q.reward.exp +
          ' EXP</span> <span class="quest-reward-val" style="color:var(--gold)">+' +
          q.reward.gold +
          " złota</span></div>" +
          '<button class="btn btn-primary" id="quest-claim-btn" style="max-width:200px;margin-top:12px' +
          (complete ? "" : ";display:none") +
          '" onclick="App.claimQuest()">Odbierz nagrodę</button>' +
          '<div style="margin-top:8px;color:var(--text3);font-size:0.78rem">Ukończone: ' +
          data.completedCount +
          " / " +
          data.totalQuests +
          "</div>" +
          "</div>";
      }
      const gqData = gqRes.ok ? await gqRes.json() : null;
      const mqData = mqRes.ok ? await mqRes.json() : null;
      const aqData = aqRes.ok ? await aqRes.json() : null;
      const eqData = eqRes.ok ? await eqRes.json() : null;
      container.innerHTML =
        regularHtml +
        App.buildGuardQuestHtml(gqData) +
        App.buildMineQuestHtml(mqData) +
        App.buildArenaQuestHtml(aqData) +
        App.buildExpeditionQuestHtml(eqData) +
        App.buildDailyQuestHtml();
    } catch (e) {}
  };

  App.buildMineQuestHtml = function (data) {
    if (!data) return "";
    const q = data.quest;
    const char = App.state.character;
    const dynExp = data.dynamicExp || (char ? char.level * 2 : 2);
    const dynGold = data.dynamicGold || (char ? char.level * 3 : 3);
    let inner;
    if (!q) {
      inner =
        '<div class="all-quests-done" style="font-size:0.85rem">✦ Ukończyłeś wszystkie 100 zadań kopalni! ✦</div>';
    } else {
      const items = (q.requirement && q.requirement.items) || [];
      const complete = data.isComplete;
      const prog = data.progress || (char && char.mineQuestProgress) || {};
      const itemRows = items
        .map(function (r) {
          const has = prog[r.itemId] || 0;
          const done = has >= r.count;
          return (
            '<span style="color:' +
            (done ? "#7ec87e" : "var(--text3)") +
            ';margin-right:10px">' +
            (done ? "✓ " : "") +
            r.count +
            "x " +
            esc(_oreItemName(r.itemId)) +
            " (" +
            Math.min(has, r.count) +
            "/" +
            r.count +
            ")" +
            "</span>"
          );
        })
        .join("");
      inner =
        '<div class="quest-desc">' +
        esc(q.description) +
        "</div>" +
        '<div style="margin:8px 0 4px;font-size:0.85rem">' +
        itemRows +
        "</div>" +
        '<div class="quest-reward"><span class="quest-reward-label">Nagroda:</span> <span class="quest-reward-val">+' +
        dynExp +
        ' EXP</span> <span class="quest-reward-val" style="color:var(--gold)">+' +
        dynGold +
        " złota</span></div>" +
        (complete
          ? '<button class="btn btn-primary" style="max-width:200px;margin-top:12px" onclick="App.claimMineQuest()">Odbierz nagrodę</button>'
          : "") +
        '<div style="margin-top:8px;color:var(--text3);font-size:0.78rem">Ukończone: ' +
        data.completedCount +
        " / " +
        data.totalQuests +
        "</div>";
    }
    const glow = data.isComplete ? " quest-done-glow" : "";
    return (
      '<div class="quest-box' +
      glow +
      '" style="margin-top:16px">' +
      '<span class="quest-type-badge mine">Kopalnia</span>' +
      '<div class="quest-title">' +
      (q ? esc(q.title) : "Zadania kopalni") +
      "</div>" +
      inner +
      "</div>"
    );
  };

  function _oreItemName(itemId) {
    var NAMES = {
      brylka_rudy: "Bryłka rudy",
      brylka_zlota: "Bryłka złota",
      brylka_siarki: "Bryłka siarki",
      brylka_wegla: "Bryłka węgla",
    };
    return NAMES[itemId] || itemId;
  }

  App.claimMineQuest = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/mine-quest/claim", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderQuests();
      App.showNotification(
        "Nagroda odebrana! +" +
          data.reward.exp +
          " EXP, +" +
          data.reward.gold +
          " złota",
        "success",
      );
      if (data.levelUps && data.levelUps > 0)
        App.showNotification(
          "Awans na poziom " + App.state.character.level + "!",
          "levelup",
        );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.buildDailyQuestHtml = function () {
    const char = App.state.character;
    const dq = char && char.dailyQuest;
    let inner;
    if (!dq) {
      inner =
        '<div style="color:var(--text3);font-size:0.85rem">Ładowanie...</div>';
    } else if (dq.claimedDate) {
      inner =
        '<div class="dq-done-msg">✓ Zadanie ukończone! Nowe zadanie o północy:</div>' +
        '<div class="dq-countdown" id="dq-timer">' +
        App.formatDuration(App.msUntilMidnight()) +
        "</div>";
    } else {
      const expReward = char.level * 20;
      const goldReward = char.level * 7;
      const pct =
        dq.required > 0
          ? Math.min(100, Math.round(((dq.progress || 0) / dq.required) * 100))
          : 0;
      inner =
        '<div class="quest-desc">' +
        esc(dq.desc) +
        "</div>" +
        '<div class="quest-progress-bar"><div class="quest-progress-fill dq-fill" id="dq-prog-fill" style="width:' +
        pct +
        '%"></div></div>' +
        '<div class="quest-progress-text" id="dq-prog-text">' +
        (dq.progress || 0) +
        " / " +
        dq.required +
        "</div>" +
        '<div class="quest-reward"><span class="quest-reward-label">Nagroda:</span> <span class="quest-reward-val">+' +
        expReward +
        ' EXP</span> <span class="quest-reward-val" style="color:var(--gold)">+' +
        goldReward +
        " złota</span></div>" +
        (dq.completed
          ? '<button class="btn btn-primary" style="max-width:200px;margin-top:12px" onclick="App.claimDailyQuest()">Odbierz nagrodę</button>'
          : "");
    }
    const glow =
      dq && dq.completed && !dq.claimedDate ? " quest-done-glow" : "";
    return (
      '<div class="quest-box' +
      glow +
      '" style="margin-top:16px">' +
      '<span class="quest-type-badge daily">Dzienne</span>' +
      '<div class="quest-title">Zadanie Dzienne</div>' +
      inner +
      "</div>"
    );
  };

  App.buildGuardQuestHtml = function (data) {
    if (!data) return "";
    const q = data.quest;
    let inner;
    if (!q) {
      inner =
        '<div class="all-quests-done" style="font-size:0.85rem">✦ Ukończyłeś wszystkie zadania wartownicze! ✦</div>';
    } else {
      const prog = data.progress || {};
      const current = prog.guardHours || 0;
      const needed = q.requirement.hours;
      const pct = Math.min(100, Math.round((current / needed) * 100));
      const complete = data.isComplete;
      inner =
        '<div class="quest-desc">' +
        esc(q.description) +
        "</div>" +
        '<div class="quest-progress-bar"><div class="quest-progress-fill gq-fill" id="gq-prog-fill" style="width:' +
        pct +
        '%"></div></div>' +
        '<div class="quest-progress-text" id="gq-prog-text">' +
        current +
        " / " +
        needed +
        " godz.</div>" +
        '<div class="quest-reward"><span class="quest-reward-label">Nagroda:</span> <span class="quest-reward-val">+' +
        q.reward.exp +
        ' EXP</span> <span class="quest-reward-val" style="color:var(--gold)">+' +
        q.reward.gold +
        " złota</span></div>" +
        (complete
          ? '<button class="btn btn-primary" id="gq-claim-btn" style="max-width:200px;margin-top:12px" onclick="App.claimGuardQuest()">Odbierz nagrodę</button>'
          : "") +
        '<div style="margin-top:8px;color:var(--text3);font-size:0.78rem">Ukończone: ' +
        data.completedCount +
        " / " +
        data.totalQuests +
        "</div>";
    }
    App.state.cachedGuardQuest = data && data.quest ? data : null;
    const glow = data && data.isComplete ? " quest-done-glow" : "";
    return (
      '<div class="quest-box' +
      glow +
      '" style="margin-top:16px">' +
      '<span class="quest-type-badge guard">Warta</span>' +
      '<div class="quest-title">' +
      (q ? q.title : "Służba w Koszarach") +
      "</div>" +
      inner +
      "</div>"
    );
  };

  App.updateQuestProgressUI = function () {
    const char = App.state.character;
    const q = App.state.cachedQuest;
    if (!char || !q) return;
    const req = q.requirement;
    const prog = char.questProgress || {};
    let current = 0,
      needed = 1;
    if (req.type === "hunt") {
      current = prog.huntKills || 0;
      needed = req.count;
    } else if (req.type === "loot") {
      current = prog.lootCount || 0;
      needed = req.count;
    }
    const pct = Math.min(100, Math.round((current / needed) * 100));
    var fill = document.getElementById("quest-prog-fill");
    var text = document.getElementById("quest-prog-text");
    var btn = document.getElementById("quest-claim-btn");
    var box = document.querySelector(".quest-box");
    if (fill) fill.style.width = pct + "%";
    if (text) text.textContent = current + " / " + needed;
    if (btn) btn.style.display = current >= needed ? "" : "none";
    if (box) {
      if (current >= needed) box.classList.add("quest-done-glow");
      else box.classList.remove("quest-done-glow");
    }
  };

  App.updateGuardQuestProgressUI = function () {
    const char = App.state.character;
    const gqData = App.state.cachedGuardQuest;
    if (!char || !gqData || !gqData.quest) return;
    const prog = char.guardQuestProgress || {};
    const needed = gqData.quest.requirement.hours;
    const current = Math.min(prog.guardHours || 0, needed);
    const pct = Math.min(100, Math.round((current / needed) * 100));
    var fill = document.getElementById("gq-prog-fill");
    var text = document.getElementById("gq-prog-text");
    if (fill) fill.style.width = pct + "%";
    if (text) text.textContent = current + " / " + needed + " godz.";
    if (
      current >= needed &&
      App.state.currentSection === "quests" &&
      !App.state._gqCompletedRendered
    ) {
      App.state._gqCompletedRendered = true;
      App.renderQuests();
    }
  };

  App.updateDailyQuestUI = function () {
    const char = App.state.character;
    const dq = char && char.dailyQuest;
    if (!dq) return;
    if (dq.completed) {
      if (
        App.state.currentSection === "quests" &&
        !App.state._dqCompletedRendered
      ) {
        App.state._dqCompletedRendered = true;
        App.renderQuests();
      }
      return;
    }
    App.state._dqCompletedRendered = false;
    const pct =
      dq.required > 0
        ? Math.min(100, Math.round(((dq.progress || 0) / dq.required) * 100))
        : 0;
    var fill = document.getElementById("dq-prog-fill");
    var text = document.getElementById("dq-prog-text");
    if (fill) fill.style.width = pct + "%";
    if (text) text.textContent = (dq.progress || 0) + " / " + dq.required;
  };

  App.claimDailyQuest = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/daily-quest/claim", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      }
      if (App.state.character && App.state.character.dailyQuest) {
        App.state.character.dailyQuest.claimedDate = App.todayDateStr();
      }
      App.state._dqCompletedRendered = false;
      App.updateCharacterUI(App.state.character);
      App.renderQuests();
      App.showNotification(
        "Nagroda odebrana! +" +
          data.expReward +
          " EXP, +" +
          data.goldReward +
          " złota",
        "success",
      );
      if (data.levelUps && data.levelUps > 0)
        App.showNotification(
          "Awans na poziom " + App.state.character.level + "!",
          "levelup",
        );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.claimQuest = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/quest/claim", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderQuests();
      App.showNotification("Nagroda odebrana!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.claimGuardQuest = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/guard-quest/claim", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state._gqCompletedRendered = false;
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderQuests();
      App.showNotification(
        "Nagroda odebrana! +" +
          data.reward.exp +
          " EXP, +" +
          data.reward.gold +
          " złota",
        "success",
      );
      if (data.levelUps && data.levelUps > 0)
        App.showNotification(
          "Awans na poziom " + App.state.character.level + "!",
          "levelup",
        );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.EXPEDITION_DEFS = [
    {
      id: 1,
      name: "Kanały pod miastem",
      icon: "🕳",
      requiredLevel: 5,
      enemies: [
        "Szczur",
        "Kretoszczur",
        "Goblin",
        "Goblin Wojownik",
        "Krwiopijca",
      ],
      boss: "Matka Kretoszczurów",
      rareItems: ["Sztylet"],
      guaranteedMedal: false,
    },
    {
      id: 2,
      name: "Opuszczona kopalnia",
      icon: "⛏",
      requiredLevel: 10,
      enemies: ["Kretoszczur", "Ścierwojad", "Goblin", "Krwiopijca", "Pełzacz"],
      boss: "Gigantyczny Pełzacz",
      rareItems: ["Lekka zbroja najemnika"],
      guaranteedMedal: false,
    },
    {
      id: 3,
      name: "Stara wieża",
      icon: "🗼",
      requiredLevel: 20,
      enemies: [
        "Szkielet",
        "Zombie",
        "Szkielet Wojownik",
        "Upiór",
        "Szkielet Mag",
      ],
      boss: "Uczeń Nekromanty",
      rareItems: ["Rapier"],
      guaranteedMedal: false,
    },
    {
      id: 4,
      name: "Opuszczona kopalnia pełzaczy",
      icon: "🐛",
      requiredLevel: 50,
      enemies: [
        "Pełzacz",
        "Pełzacz Wojownik",
        "Krwiopijca",
        "Elitarny Pełzacz",
        "Strażnik Gniazda",
      ],
      boss: "Królowa Pełzaczy",
      rareItems: ["Średnia zbroja strażnika"],
      guaranteedMedal: false,
    },
    {
      id: 5,
      name: "Obóz bandytów",
      icon: "🔥",
      requiredLevel: 70,
      enemies: [
        "Bandyta",
        "Kusznik Bandytów",
        "Najemnik",
        "Elitarny Bandyta",
        "Dowódca Bandytów",
      ],
      boss: "Herszt Bandytów",
      rareItems: ["Miecz najemnika"],
      guaranteedMedal: false,
    },
    {
      id: 6,
      name: "Głębokie ruiny",
      icon: "🏚",
      requiredLevel: 90,
      enemies: [
        "Warg",
        "Ork Wojownik",
        "Ork Elita",
        "Szaman Orków",
        "Ork Barbarzyńca",
      ],
      boss: "Wódz Orków",
      rareItems: ["Ciężka zbroja najemnika"],
      guaranteedMedal: true,
    },
    {
      id: 7,
      name: "Zamarznięte tunele",
      icon: "❄",
      requiredLevel: 120,
      enemies: ["Warg", "Lodowy Golem", "Demon", "Lodowy Wilk", "Harpia"],
      boss: "Pradawny Lodowy Golem",
      rareItems: ["Gniew Innosa"],
      guaranteedMedal: true,
    },
    {
      id: 8,
      name: "Wiekowa świątynia",
      icon: "⛩",
      requiredLevel: 140,
      enemies: [
        "Kamienny Strażnik",
        "Kamienny Wojownik",
        "Ożywiona Statua",
        "Zombie",
        "Kamienny Elitarny Strażnik",
      ],
      boss: "Kamienny Tytan",
      rareItems: ["Miecz Khorinis"],
      guaranteedMedal: true,
    },
    {
      id: 9,
      name: "Smocze pieczary",
      icon: "🐉",
      requiredLevel: 160,
      enemies: [
        "Ork Elita",
        "Czarny Ork",
        "Smoczy Strażnik",
        "Ożywiony Smokobójca",
        "Strażnik Jaj",
      ],
      boss: "Smok",
      rareItems: ["Zbroja Khorinis"],
      guaranteedMedal: true,
    },
    {
      id: 10,
      name: "Główna sala świątynna",
      icon: "☠",
      requiredLevel: 180,
      enemies: [
        "Demoniczny Szkielet",
        "Spaczony Guru",
        "Arcydemon",
        "Strażnik Świątyni",
        "Opętany Sługa",
      ],
      boss: "Avatar Śniącego",
      rareItems: ["Topór Egzekutora"],
      guaranteedMedal: true,
    },
  ];

  App._expeditionState = {
    group: null,
    expedition: null,
    expeditionsLeft: undefined,
    waitingGroups: [],
  };
  App._expeditionCountdownInterval = null;
  App._expCombatLog = [];
  App._expCombatLogTimeout = null;
  App._expFetchSeq = 0;

  App._normalizeExpedition = function (exp) {
    if (exp && exp.nextPhaseRemainingMs != null)
      exp._localNextPhaseAt = Date.now() + exp.nextPhaseRemainingMs;
    return exp;
  };

  App._expRepaintCombatLog = function () {
    const el = document.getElementById("exp-combat-log");
    if (!el) return;
    el.innerHTML = App._expCombatLog
      .slice(-6)
      .map(function (l) {
        return (
          '<div class="exp-cl' +
          (l.c ? " " + l.c : "") +
          '">' +
          esc(l.t) +
          "</div>"
        );
      })
      .join("");
  };

  App._expCombatLogAdd = function (text, cls) {
    App._expCombatLog.push({ t: text, c: cls || "" });
    if (App._expCombatLog.length > 40) App._expCombatLog.shift();
    App._expRepaintCombatLog();
  };

  App._expCombatLogStop = function () {
    if (App._expCombatLogTimeout) {
      clearTimeout(App._expCombatLogTimeout);
      App._expCombatLogTimeout = null;
    }
  };

  App._expCombatLogStart = function () {
    App._expCombatLogStop();
    (function tick() {
      const exp = App._expeditionState.expedition;
      if (!exp || exp.finished) return;
      const members = Object.values(exp.memberNames || {});
      if (!members.length) {
        App._expCombatLogTimeout = setTimeout(tick, 1500);
        return;
      }
      const all = exp.allEnemies || [];
      const enemy = all[exp.phase] || all[all.length - 1] || "Potwór";
      const boss = !!exp.isBoss;
      const p1 = members[Math.floor(Math.random() * members.length)];
      const _p2pool = members.filter(function (m) {
        return m !== p1;
      });
      const p2 = _p2pool.length
        ? _p2pool[Math.floor(Math.random() * _p2pool.length)]
        : null;
      const dmg = 15 + Math.floor(Math.random() * 120);
      const crit = 80 + Math.floor(Math.random() * 200);
      const pool = boss
        ? [
            [p1 + " atakuje " + enemy + " z całej siły!", "exp-cl-hit"],
            [p1 + " zadaje " + dmg + " obrażeń " + enemy + "!", ""],
            [enemy + " wali pięścią w ziemię — drużyna trzyma pozycję!", ""],
            [p1 + " trafia w słaby punkt " + enemy + "!", "exp-cl-hit"],
            ["Krytyk! " + p1 + " zadaje " + crit + " obrażeń!", "exp-cl-hit"],
            [enemy + " ryczy z wściekłości!", ""],
            p2
              ? [p1 + " i " + p2 + " atakują jednocześnie!", "exp-cl-hit"]
              : ["Drużyna atakuje z flanki!", "exp-cl-hit"],
            [enemy + " odpala niszczycielski atak!", ""],
            [p1 + " blokuje cios " + enemy + "!", ""],
            ["Drużyna skupia całą siłę na " + enemy + "!", "exp-cl-hit"],
            [enemy + " jest poważnie ranny, lecz walczy dalej!", ""],
            [p1 + " szarżuje na " + enemy + "!", "exp-cl-hit"],
            [
              "Wspólny atak! Drużyna zadaje " + (dmg + crit) + " obrażeń!",
              "exp-cl-hit",
            ],
            [enemy + " korzysta z magicznej tarczy!", ""],
            [p1 + " ogłusza " + enemy + " potężnym ciosem!", "exp-cl-hit"],
            [enemy + " wzywa swoją mroczną moc!", ""],
          ]
        : [
            [p1 + " atakuje " + enemy + "!", "exp-cl-hit"],
            [p1 + " zadaje " + dmg + " obrażeń " + enemy + "!", ""],
            [enemy + " uchyla się przed ciosem " + p1 + "!", ""],
            [p1 + " wykonuje serię szybkich ciosów!", "exp-cl-hit"],
            [enemy + " kontratakuje — " + p1 + " unika!", ""],
            [p1 + " trafia " + enemy + " w słaby punkt!", "exp-cl-hit"],
            p2
              ? [p1 + " i " + p2 + " otaczają " + enemy + "!", "exp-cl-hit"]
              : [p1 + " blokuje " + enemy + " od przodu!", "exp-cl-hit"],
            [enemy + " próbuje uciec — drużyna blokuje drogę!", ""],
            [p1 + " zadaje cios w głowę " + enemy + "!", "exp-cl-hit"],
            [enemy + " jest zdezorientowany!", ""],
            [p1 + " szarżuje na " + enemy + "!", "exp-cl-hit"],
            ["Drużyna naciera na " + enemy + "!", ""],
            [p1 + " ogłusza " + enemy + " mocnym uderzeniem!", "exp-cl-hit"],
            [enemy + " wyje z bólu!", ""],
            [
              p1 + " zadaje " + crit + " obrażeń krytycznym ciosem!",
              "exp-cl-hit",
            ],
            [enemy + " desperacko atakuje " + p1 + "!", ""],
          ];
      const m = pool[Math.floor(Math.random() * pool.length)];
      App._expCombatLogAdd(m[0], m[1]);
      App._expCombatLogTimeout = setTimeout(tick, 1100 + Math.random() * 1600);
    })();
  };

  App.tryShowExpedition = function () {
    const char = App.state.character;
    if (!char || char.inExpedition || char.activeGroupId) {
      App.showSection("expedition");
      return;
    }
    const active = [];
    if (char.activity) {
      if (char.activity.type === "hunting")
        active.push({ icon: "🏹", name: "Polowanie" });
      if (char.activity.type === "guard")
        active.push({ icon: "🛡", name: "Warta" });
      if (char.activity.type === "foraging")
        active.push({ icon: "🍃", name: "Zbieranie ziół" });
      if (char.activity.type === "brewing")
        active.push({ icon: "⚗", name: "Warzenie mikstury" });
      if (char.activity.type === "mining")
        active.push({ icon: "⛏", name: "Praca w kopalni" });
      if (char.activity.type === "cooking")
        active.push({ icon: "🍳", name: "Gotowanie" });
    }
    if (char.arenaState && char.arenaState.active)
      active.push({ icon: "⚔", name: "Arena" });
    if (!active.length) {
      App.showSection("expedition");
      return;
    }
    App._showExpeditionConfirmModal(active);
  };

  App._showExpeditionConfirmModal = function (active) {
    const old = document.getElementById("exp-confirm-overlay");
    if (old) old.remove();
    let list = active
      .map(function (a) {
        return "<li>" + a.icon + " " + esc(a.name) + "</li>";
      })
      .join("");
    let html =
      '<div id="exp-confirm-overlay" class="exp-confirm-overlay" onclick="if(event.target===this)App._closeExpeditionConfirmModal()">';
    html += '<div class="exp-confirm-modal">';
    html += '<div class="exp-confirm-icon">🗺</div>';
    html += '<div class="exp-confirm-title">Wyruszenie na wyprawę</div>';
    html +=
      '<div class="exp-confirm-desc">Dołączenie do wyprawy przerwie następujące aktywne działania:</div>';
    html += '<ul class="exp-confirm-list">' + list + "</ul>";
    html +=
      '<div class="exp-confirm-note">Podczas aktywnej wyprawy nie można prowadzić żadnych innych działań.</div>';
    html += '<div class="exp-confirm-buttons">';
    html +=
      '<button class="btn btn-secondary" onclick="App._closeExpeditionConfirmModal()">Anuluj</button>';
    html +=
      '<button class="btn btn-primary" onclick="App._confirmExpedition()">Tak, wyruszam</button>';
    html += "</div></div></div>";
    document.body.insertAdjacentHTML("beforeend", html);
  };

  App._closeExpeditionConfirmModal = function () {
    const el = document.getElementById("exp-confirm-overlay");
    if (el) el.remove();
  };

  App._confirmExpedition = async function () {
    App._closeExpeditionConfirmModal();
    const token = localStorage.getItem("mg_token");
    try {
      const resp = await fetch("/api/expedition/cancel-activities", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await resp.json();
      if (App.state.character) {
        App.state.character.activity = { type: null };
        if (App.state.character.arenaState)
          App.state.character.arenaState.active = false;
        if (data.inventory) App.state.character.inventory = data.inventory;
      }
    } catch (e) {
      if (App.state.character) {
        App.state.character.activity = { type: null };
        if (App.state.character.arenaState)
          App.state.character.arenaState.active = false;
      }
    }
    App.showSection("expedition");
  };

  App._applyExpeditionVisibility = function () {
    const btn = document.getElementById("nav-expedition");
    if (btn) btn.style.display = _featVis.expedition ? "" : "none";
    if (!_featVis.expedition && App.state.currentSection === "expedition") {
      App.showSection("hunt");
    }
  };

  App._applyFishingVisibility = function () {
    const btn = document.getElementById("nav-fishing");
    if (btn) btn.style.display = _featVis.fishing ? "" : "none";
    if (!_featVis.fishing && App.state.currentSection === "fishing") {
      App.showSection("hunt");
    }
  };

  App._applyCookingVisibility = function () {
    const btn = document.getElementById("nav-cooking");
    if (btn) btn.style.display = _featVis.cooking ? "" : "none";
    if (!_featVis.cooking && App.state.currentSection === "cooking") {
      App.showSection("hunt");
    }
  };

  App._handleFeatureVisibility = function (data) {
    if (!data) return;
    if (data.feature === "expedition") {
      _featVis.expedition = !!data.visible;
      App._applyExpeditionVisibility();
    } else if (data.feature === "fishing") {
      _featVis.fishing = !!data.visible;
      App._applyFishingVisibility();
    } else if (data.feature === "cooking") {
      _featVis.cooking = !!data.visible;
      App._applyCookingVisibility();
    }
  };

  App._handleExpeditionGroupUpdate = function (data) {
    if (data.group) App._expeditionState.group = data.group;
    if (App.state.currentSection === "expedition") App._renderExpeditionFull();
  };

  App._handleExpeditionStarted = function (data) {
    if (data.expedition)
      App._expeditionState.expedition = App._normalizeExpedition(
        data.expedition,
      );
    if (data.group) App._expeditionState.group = data.group;
    var myId = App.state.character && App.state.character.userId;
    var isHelper =
      myId &&
      data.expedition &&
      (data.expedition.zeroChargeMembers || []).indexOf(myId) !== -1;
    if (!isHelper)
      App._expeditionState.expeditionsLeft = Math.max(
        0,
        App._getExpeditionsLeft() - 1,
      );
    App._expCombatLog = [];
    const expName = data.expedition
      ? data.expedition.expeditionName
      : "wyprawa";
    App._expCombatLogAdd('⚔ Wyprawa "' + expName + '" się rozpoczyna!', "");
    App._expCombatLogStart();
    if (App.state.character) {
      App.state.character.inExpedition = true;
      App.updateCharacterUI(App.state.character);
    }
    if (App.state.currentSection === "expedition") App._renderExpeditionFull();
    else App.showNotification("Wyprawa się rozpoczęła!", "success");
  };

  App._handleExpeditionPhase = function (data) {
    if (data.expedition)
      App._expeditionState.expedition = App._normalizeExpedition(
        data.expedition,
      );
    const exp = App._expeditionState.expedition;
    const defeatedEnemy = data.defeatedEnemy || "?";
    const members = exp ? Object.values(exp.memberNames || {}) : [];
    const killer = members.length
      ? members[Math.floor(Math.random() * members.length)]
      : "Drużyna";
    App._expCombatLogAdd(
      "💀 " + killer + " zabija " + defeatedEnemy + "!",
      "exp-cl-kill",
    );
    if (exp && exp.isBoss) {
      const bossName = exp.allEnemies
        ? exp.allEnemies[exp.allEnemies.length - 1]
        : defeatedEnemy;
      App._expCombatLogAdd(
        "☠ Śmiałkowie stają naprzeciwko " + bossName + "!",
        "exp-cl-boss",
      );
    }
    if (App.state.currentSection === "expedition")
      App._renderExpeditionPhaseUpdate(defeatedEnemy);
    else App.showNotification("Pokonano: " + defeatedEnemy, "info");
  };

  App._handleExpeditionFinished = function (data) {
    App._expCombatLogStop();
    App._expCombatLogAdd(
      "🏆 Wyprawa zakończona! Drużyna triumfuje!",
      "exp-cl-boss",
    );
    App._expeditionState.expedition = null;
    App._expeditionState.group = null;
    if (App.state.character) {
      App.state.character.inExpedition = false;
      App.state.character.activeGroupId = null;
      if (data.report) App.state.character.lastExpeditionReport = data.report;
      if (data.rewards && App.state.character.userId) {
        var _myR = data.rewards[App.state.character.userId];
        if (_myR) {
          App.state.character.gold =
            (App.state.character.gold || 0) + (_myR.gold || 0);
          if (_myR.newExp !== undefined) App.state.character.exp = _myR.newExp;
          if (_myR.newLevel !== undefined)
            App.state.character.level = _myR.newLevel;
          if (_myR.items && App.state.character.inventory) {
            for (var _ri = 0; _ri < _myR.items.length; _ri++) {
              var _ritem = _myR.items[_ri];
              var _inv = App.state.character.inventory;
              var _ie = _inv.find(function (x) {
                return x.itemId === _ritem.itemId;
              });
              if (_ie) _ie.quantity = (_ie.quantity || 0) + 1;
              else _inv.push({ itemId: _ritem.itemId, quantity: 1 });
            }
          }
        }
      }
    }
    if (App._expeditionCountdownInterval) {
      clearInterval(App._expeditionCountdownInterval);
      App._expeditionCountdownInterval = null;
    }
    if (App.state.currentSection === "expedition") {
      App._renderExpeditionReport(data.report, data.rewards);
    } else {
      if (App.state.character) App.updateCharacterUI(App.state.character);
      App.showNotification("Wyprawa zakończona! Sprawdź nagrody.", "levelup");
    }
  };

  App._handleExpeditionKicked = function () {
    App._expeditionState.group = null;
    App._expeditionState.expedition = null;
    if (App.state.character) {
      App.state.character.activeGroupId = null;
      App.updateCharacterUI(App.state.character);
    }
    App.showNotification("Zostałeś wyrzucony z grupy", "error");
    if (App.state.currentSection === "expedition") App._renderExpeditionFull();
  };

  App._handleExpeditionSync = function (data) {
    if (data.group) App._expeditionState.group = data.group;
    if (data.expedition)
      App._expeditionState.expedition = App._normalizeExpedition(
        data.expedition,
      );
    if (
      App._expeditionState.expedition &&
      !App._expeditionState.expedition.finished &&
      !App._expCombatLogTimeout
    ) {
      App._expCombatLogStart();
    }
    if (App.state.currentSection === "expedition") App._renderExpeditionFull();
  };

  App._handleExpeditionGroupsUpdate = function (data) {
    if (App.state.currentSection === "expedition")
      App._refreshGroupList(data.groups || []);
  };

  App.renderExpedition = async function () {
    const container = document.getElementById("expedition-container");
    if (!container) return;
    const char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div style="color:var(--text3)">Załaduj postać...</div>';
      return;
    }

    container.innerHTML =
      '<div style="color:var(--text3);font-size:0.85rem;padding:20px 0">Ładowanie...</div>';

    const fetchId = ++App._expFetchSeq;

    try {
      const token = localStorage.getItem("mg_token");
      const res = await fetch("/api/expedition/state", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (res.ok && fetchId === App._expFetchSeq) {
        App._expeditionState.group = data.group;
        const localFinished = App._expeditionState.expedition === null;
        const fetchHasActive = data.expedition && !data.expedition.finished;
        if (!(localFinished && fetchHasActive)) {
          App._expeditionState.expedition = App._normalizeExpedition(
            data.expedition,
          );
        }
        App._expeditionState.expeditionsLeft = data.expeditionsLeft;
        App._expeditionState.waitingGroups = data.groups || [];
      }
    } catch (e) {}

    if (fetchId === App._expFetchSeq) {
      App._renderExpeditionFull();
    }
  };

  App._getExpeditionsLeft = function () {
    const char = App.state.character;
    if (!char) return 10;
    if (App._expeditionState.expeditionsLeft !== undefined)
      return App._expeditionState.expeditionsLeft;
    const todayPL = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Europe/Warsaw",
    });
    if ((char.lastExpeditionDate || "") !== todayPL) return 10;
    return Math.max(0, 10 - (char.expeditionsToday || 0));
  };

  App._renderExpeditionFull = function () {
    const container = document.getElementById("expedition-container");
    if (!container) return;
    const char = App.state.character;
    if (!char) return;

    const left = App._getExpeditionsLeft();
    const st = App._expeditionState;

    let html = "";

    html += '<div class="exp-daily-bar">';
    html +=
      '<span class="exp-daily-label">Wyprawy dziś: <strong>' +
      (10 - left) +
      "/10</strong></span>";
    if (left > 0) {
      html +=
        '<span class="exp-daily-left" style="color:var(--green)">Pozostało: <strong>' +
        left +
        "</strong></span>";
    } else {
      html +=
        '<span class="exp-daily-left" style="color:var(--red)">Limit wyczerpany — reset o północy</span>';
    }
    html += "</div>";

    if (st.expedition && !st.expedition.finished) {
      html += App._buildActiveExpeditionHTML(st.expedition);
    } else if (st.group) {
      html += App._buildGroupLobbyHTML(st.group);
    } else {
      html += App._buildExpeditionPickerHTML(left);
      html += App._buildWaitingGroupsHTML(st.waitingGroups || []);
    }

    if (char.lastExpeditionReport) {
      html += App._buildLastReportHTML(char.lastExpeditionReport);
    }

    container.innerHTML = html;

    if (st.expedition && !st.expedition.finished) {
      App._startExpeditionCountdown(st.expedition);
      App._expRepaintCombatLog();
      if (!App._expCombatLogTimeout) App._expCombatLogStart();
    }
    if (st.group && st.group.autoStartAt) {
      App._startAutoStartCountdown(st.group.autoStartAt);
    } else if (App._autoStartCountdownInterval) {
      clearInterval(App._autoStartCountdownInterval);
      App._autoStartCountdownInterval = null;
    }
  };

  App._autoStartCountdownInterval = null;
  App._startAutoStartCountdown = function (autoStartAt) {
    if (App._autoStartCountdownInterval)
      clearInterval(App._autoStartCountdownInterval);
    App._autoStartCountdownInterval = setInterval(function () {
      var el = document.getElementById("exp-autostart-countdown");
      if (!el) {
        clearInterval(App._autoStartCountdownInterval);
        App._autoStartCountdownInterval = null;
        return;
      }
      var rem = Math.max(0, autoStartAt - Date.now());
      el.textContent = Math.ceil(rem / 1000) + "s";
    }, 250);
  };

  App._buildExpeditionPickerHTML = function (expeditionsLeft) {
    const char = App.state.character;
    const level = char ? char.level || 1 : 1;
    let html = '<div class="exp-picker">';
    html += '<div class="exp-picker-title">Wybierz wyprawę</div>';
    html += '<div class="exp-cards-grid">';
    for (const def of App.EXPEDITION_DEFS) {
      const locked = level < def.requiredLevel;
      html +=
        '<div class="exp-card' + (locked ? " exp-card-locked" : "") + '">';
      html += '<div class="exp-card-icon">' + def.icon + "</div>";
      html += '<div class="exp-card-name">' + def.name + "</div>";
      html +=
        '<div class="exp-card-req">Poz. ' +
        def.requiredLevel +
        (def.guaranteedMedal ? " · 🏅 gwarantowany" : "") +
        "</div>";
      html +=
        '<div class="exp-card-enemies"><span style="color:var(--text3);font-size:0.75rem">Przeciwnicy: </span>' +
        def.enemies.join(", ") +
        "</div>";
      html +=
        '<div class="exp-card-boss"><span style="color:var(--red);font-size:0.75rem">Boss: </span><strong>' +
        def.boss +
        "</strong></div>";
      html +=
        '<div class="exp-card-rare"><span style="font-size:0.75rem;color:var(--text2)">✦ Nagroda: </span><span style="font-size:0.75rem;color:var(--text3)">Prastare zwoje, mikstury, bryłki, złoto, doświadczenie</span></div>';
      html +=
        '<div class="exp-card-rare"><span style="font-size:0.75rem;color:var(--gold2)">✦ Rzadka nagroda: </span>' +
        def.rareItems.join(", ") +
        "</div>";
      if (!locked && expeditionsLeft > 0) {
        html +=
          '<button class="btn btn-sm btn-primary exp-create-btn" onclick="App.createExpeditionGroup(' +
          def.id +
          ')">Stwórz grupę</button>';
      } else if (locked) {
        html +=
          '<button class="btn btn-sm btn-secondary" disabled>Wymagany poz. ' +
          def.requiredLevel +
          "</button>";
      } else {
        html +=
          '<button class="btn btn-sm btn-secondary" disabled>Limit wyczerpany</button>';
      }
      html += "</div>";
    }
    html += "</div></div>";
    return html;
  };

  App._buildWaitingGroupsHTML = function (groups) {
    const char = App.state.character;
    const level = char ? char.level || 1 : 1;
    const expeditionsLeft = App._getExpeditionsLeft();
    let html = '<div class="exp-open-groups">';
    html += '<div class="exp-section-title">Dołącz do istniejącej grupy</div>';
    const visible = (groups || [])
      .filter(function (g) {
        return g.memberIds.length < 3;
      })
      .sort(function (a, b) {
        if ((a.requiredLevel || 0) !== (b.requiredLevel || 0))
          return (a.requiredLevel || 0) - (b.requiredLevel || 0);
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
    App._expeditionState.waitingGroups = visible;
    if (!visible.length) {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem;padding:8px 0">Brak otwartych grup. Stwórz własną powyżej.</div>';
    } else {
      html += '<div class="exp-group-list">';
      for (const g of visible) {
        const levelOk = level >= (g.requiredLevel || 0);
        const canJoin = levelOk && expeditionsLeft > 0;
        const canJoinHelper = levelOk && expeditionsLeft <= 0;
        const bannedHere = (g.bannedUsers || []).some(function (b) {
          return char && b.userId === char.userId;
        });
        html += '<div class="exp-group-row">';
        html +=
          '<span class="exp-group-icon">' +
          (g.expeditionIcon || "🗺") +
          "</span>";
        const leaderName =
          g.memberNames && g.leaderId ? g.memberNames[g.leaderId] || "?" : "?";
        html += '<div class="exp-group-info">';
        html +=
          '<div class="exp-group-name">' + esc(g.expeditionName) + "</div>";
        html +=
          '<div class="exp-group-members">' +
          g.memberIds.length +
          "/3 graczy · Poz. " +
          (g.requiredLevel || "?") +
          ' · <span style="color:var(--text2)">Lider: ' +
          esc(leaderName) +
          "</span></div>";
        html += "</div>";
        if (bannedHere) {
          html +=
            '<span style="font-size:0.78rem;color:var(--red)">Wyrzucony</span>';
        } else if (!levelOk) {
          html +=
            '<button class="btn btn-sm btn-secondary" disabled>Zbyt niski poziom</button>';
        } else if (canJoin) {
          html +=
            '<button class="btn btn-sm btn-primary" onclick="App.joinExpeditionGroup(\'' +
            g.id +
            "')\">Dołącz</button>";
        } else if (canJoinHelper) {
          html +=
            '<button class="btn btn-sm btn-secondary exp-helper-btn" onclick="App.joinExpeditionGroup(\'' +
            g.id +
            "')\">Pomocnik</button>";
        }
        html += "</div>";
      }
      html += "</div>";
    }
    html += "</div>";
    return html;
  };

  App._buildGroupLobbyHTML = function (group) {
    const char = App.state.character;
    const isLeader = char && group.leaderId === char.userId;
    const def = App.EXPEDITION_DEFS.find(function (d) {
      return d.id === group.expeditionId;
    });
    const memberIds = group.memberIds || [];
    const isFull = memberIds.length >= 3;

    let html = '<div class="exp-group-lobby">';
    html +=
      '<div class="exp-lobby-header"><span class="exp-lobby-icon">' +
      (def ? def.icon : "🗺") +
      "</span>";
    html +=
      '<div><div class="exp-lobby-title">' +
      esc(group.expeditionName) +
      "</div>";
    html +=
      '<div style="font-size:0.8rem;color:var(--text3)">Lobby grupy · ' +
      memberIds.length +
      "/3 graczy</div></div></div>";

    html += '<div class="exp-lobby-members">';
    for (let i = 0; i < 3; i++) {
      const memberId = memberIds[i];
      if (memberId) {
        const memberName = (group.memberNames || {})[memberId] || memberId;
        const isThisLeader = memberId === group.leaderId;
        const isHelper =
          (group.zeroChargeMembers || []).indexOf(memberId) !== -1;
        html += '<div class="exp-lobby-member exp-lobby-member-filled">';
        html +=
          "<span>" +
          esc(memberName) +
          (isThisLeader ? ' <span class="exp-leader-badge">Lider</span>' : "") +
          (isHelper ? ' <span class="exp-helper-badge">Pomocnik</span>' : "") +
          "</span>";
        if (isLeader && memberId !== char.userId) {
          html +=
            '<button class="btn btn-sm btn-danger exp-kick-btn" onclick="App.kickExpeditionMember(\'' +
            memberId +
            "')\">Wyrzuć</button>";
        }
        html += "</div>";
      } else {
        html +=
          '<div class="exp-lobby-member exp-lobby-member-empty">Oczekuje na gracza...</div>';
      }
    }
    html += "</div>";

    if (group.autoStartAt) {
      var remInit = Math.max(0, group.autoStartAt - Date.now());
      html +=
        '<div style="margin:10px 0;padding:8px 14px;background:rgba(192,132,252,0.1);border:1px solid rgba(192,132,252,0.3);border-radius:6px;font-size:0.85rem;color:var(--text2)">Wyprawa startuje automatycznie za <strong style="color:#c084fc" id="exp-autostart-countdown">' +
        Math.ceil(remInit / 1000) +
        "s</strong></div>";
    }

    html += '<div class="exp-lobby-actions">';
    if (isLeader && isFull) {
      html +=
        '<button class="btn btn-primary exp-start-btn" onclick="App.startExpedition()">⚔ Rozpocznij wyprawę</button>';
    } else if (isLeader && !isFull) {
      html +=
        '<button class="btn btn-secondary" disabled>Czekaj na ' +
        (3 - memberIds.length) +
        " graczy...</button>";
    } else {
      html +=
        '<div style="color:var(--text3);font-size:0.85rem">Czekaj na lidera...</div>';
    }
    html +=
      '<button class="btn btn-sm btn-secondary" onclick="App.leaveExpeditionGroup()" style="margin-left:8px">Opuść grupę</button>';
    html += "</div>";
    html += "</div>";
    return html;
  };

  App._buildActiveExpeditionHTML = function (exp) {
    const def = App.EXPEDITION_DEFS.find(function (d) {
      return d.id === exp.expeditionId;
    });
    const allEnemies =
      exp.allEnemies || (def ? [...def.enemies, def.boss] : []);
    const char = App.state.character;

    let html = '<div class="exp-active">';
    html += '<div class="exp-active-header">';
    html +=
      '<span class="exp-active-icon">' +
      (exp.expeditionIcon || (def ? def.icon : "🗺")) +
      "</span>";
    html += "<div>";
    html +=
      '<div class="exp-active-title">' + esc(exp.expeditionName) + "</div>";
    html +=
      '<div class="exp-active-sub">Faza ' +
      exp.phase +
      "/" +
      exp.totalPhases +
      "</div>";
    html += "</div></div>";

    html +=
      '<div class="exp-progress-bar-wrap"><div class="exp-progress-bar" style="width:' +
      Math.round((exp.phase / exp.totalPhases) * 100) +
      '%"></div></div>';

    html += '<div class="exp-timeline">';
    for (let i = 0; i < allEnemies.length; i++) {
      const isDone = i < exp.phase;
      const isCurrent = i === exp.phase;
      const isBossPhase = i === allEnemies.length - 1;
      html +=
        '<div class="exp-tl-item' +
        (isDone
          ? " exp-tl-done"
          : isCurrent
            ? " exp-tl-current"
            : " exp-tl-pending") +
        '">';
      html +=
        '<div class="exp-tl-dot">' +
        (isDone ? "✓" : isBossPhase ? "💀" : "⚔") +
        "</div>";
      html +=
        '<div class="exp-tl-name"' +
        (isBossPhase ? ' style="color:var(--red);font-weight:600"' : "") +
        ">" +
        esc(allEnemies[i]) +
        (isBossPhase ? " (Boss)" : "") +
        "</div>";
      html += "</div>";
    }
    html += "</div>";

    if (exp.nextPhaseAt) {
      html +=
        '<div class="exp-countdown-row">Następna walka za: <strong id="exp-countdown">...</strong></div>';
    }

    html += '<div class="exp-rewards-preview">';
    html +=
      '<div class="exp-rp-title">Oczekiwane nagrody (po ukończeniu)</div>';
    const level = char ? char.level || 1 : 1;
    const gold = level * (def ? def.goldMultiplier || 40 : 40);
    const xp = level * (def ? def.expMultiplier || 15 : 15);
    html +=
      '<div class="exp-rp-row"><span>💰 Złoto:</span> <strong>' +
      gold.toLocaleString("pl") +
      "</strong></div>";
    html +=
      '<div class="exp-rp-row"><span>✨ Doświadczenie:</span> <strong>' +
      xp.toLocaleString("pl") +
      "</strong></div>";
    if (def && def.guaranteedMedal)
      html +=
        '<div class="exp-rp-row"><span>🏅 Medal Bitewny:</span> <strong>1x (gwarantowany)</strong></div>';
    html +=
      '<div class="exp-rp-row"><span style="color:var(--text2)">✦ Nagroda:</span> <span style="color:var(--text3)">Prastare zwoje (50%), mikstury, bryłki</span></div>';
    if (def)
      html +=
        '<div class="exp-rp-row"><span style="color:var(--gold2)">✦ Rzadka nagroda (5%):</span> <strong>' +
        def.rareItems.join(", ") +
        "</strong></div>";
    html += "</div>";

    html += '<div class="exp-members-row">';
    for (const memberId of exp.members || []) {
      const mName = (exp.memberNames || {})[memberId] || memberId;
      html += '<span class="exp-member-chip">' + esc(mName) + "</span>";
    }
    html += "</div>";

    html +=
      '<div class="exp-combat-log"><div class="exp-combat-log-title">⚔ Dziennik walki</div><div class="exp-combat-log-lines" id="exp-combat-log"></div></div>';

    html += "</div>";
    return html;
  };

  App._startExpeditionCountdown = function (exp) {
    if (App._expeditionCountdownInterval) {
      clearInterval(App._expeditionCountdownInterval);
      App._expeditionCountdownInterval = null;
    }
    if (!exp || (!exp._localNextPhaseAt && !exp.nextPhaseAt)) return;
    function update() {
      const el = document.getElementById("exp-countdown");
      if (!el) {
        clearInterval(App._expeditionCountdownInterval);
        App._expeditionCountdownInterval = null;
        return;
      }
      const deadline = exp._localNextPhaseAt || exp.nextPhaseAt;
      const rem = Math.max(0, deadline - Date.now());
      el.textContent = (rem / 1000).toFixed(1) + "s";
      if (rem <= 0) {
        clearInterval(App._expeditionCountdownInterval);
        App._expeditionCountdownInterval = null;
      }
    }
    update();
    App._expeditionCountdownInterval = setInterval(update, 100);
  };

  App._renderExpeditionPhaseUpdate = function (defeatedEnemy) {
    App._renderExpeditionFull();
    App.showNotification("Pokonano: " + defeatedEnemy + "!", "success");
  };

  App._renderExpeditionReport = function (report, rewards) {
    const container = document.getElementById("expedition-container");
    if (!container) return;
    if (App.state.character) App.state.character.lastExpeditionReport = report;
    App._expeditionState.group = null;
    App._expeditionState.expedition = null;

    let html = '<div class="exp-report exp-report-new">';
    html += '<div class="exp-report-header">🎉 Wyprawa ukończona!</div>';
    if (report) {
      html +=
        '<div class="exp-report-name">' + esc(report.expeditionName) + "</div>";
      html +=
        '<div class="exp-report-meta">Uczestnicy: ' +
        (report.memberCount || (report.members || []).length) +
        " · Pokonano: " +
        Math.max(0, (report.defeatedEnemies || []).length - 1) +
        " przeciwników (+ boss)</div>";
      html += '<div class="exp-report-rewards-grid">';
      for (const m of report.members || []) {
        const r = m.rewards || {};
        html += '<div class="exp-report-member">';
        html += '<div class="exp-report-member-name">' + esc(m.name) + "</div>";
        if (m.noRewards) {
          html +=
            '<div class="exp-rw-row" style="color:var(--text3);font-style:italic;font-size:0.82rem">Ten gracz wyczerpał swoje ładunki wypraw</div>';
        } else {
          html +=
            '<div class="exp-rw-row">💰 <strong>' +
            (r.gold || 0).toLocaleString("pl") +
            "</strong> złota</div>";
          html +=
            '<div class="exp-rw-row">✨ <strong>' +
            (r.exp || 0).toLocaleString("pl") +
            "</strong> doświadczenia</div>";
          if (r.levelUps > 0)
            html +=
              '<div class="exp-rw-row" style="color:var(--gold)">🆙 <strong>+' +
              r.levelUps +
              "</strong> poziom" +
              (r.levelUps > 1 ? "y" : "") +
              "</div>";
          for (const item of r.items || []) {
            if (item.rare) {
              html +=
                '<div class="exp-rw-row exp-rw-rare">✦ <strong>' +
                esc(item.name) +
                '</strong> <span class="exp-rare-badge">Rzadki!</span></div>';
            } else {
              html +=
                '<div class="exp-rw-row">' +
                (item.icon || "🏅") +
                " <strong>" +
                esc(item.name) +
                "</strong></div>";
            }
          }
        }
        html += "</div>";
      }
      html += "</div>";
    }
    html +=
      '<button class="btn btn-primary" onclick="App.renderExpedition()" style="margin-top:16px">Nowa wyprawa</button>';
    html += "</div>";

    container.innerHTML = html;
    App.updateCharacterUI(App.state.character);
  };

  App._buildLastReportHTML = function (report) {
    if (!report) return "";
    const dateStr = report.completedAt
      ? new Date(report.completedAt).toLocaleString("pl-PL")
      : "—";
    let html = '<details class="exp-last-report">';
    html +=
      '<summary class="exp-last-report-summary">📜 Ostatnia wyprawa — ' +
      esc(report.expeditionName) +
      ' <span style="color:var(--text3);font-size:0.78rem">(' +
      dateStr +
      ")</span></summary>";
    html += '<div class="exp-last-report-body">';
    html +=
      '<div style="color:var(--text3);font-size:0.8rem;margin-bottom:8px">Uczestnicy: ' +
      (report.memberCount || (report.members || []).length) +
      " · Pokonani: " +
      ((report.defeatedEnemies || []).join(", ") || "—") +
      "</div>";
    html += '<div class="exp-report-rewards-grid">';
    for (const m of report.members || []) {
      const r = m.rewards || {};
      html += '<div class="exp-report-member">';
      html += '<div class="exp-report-member-name">' + esc(m.name) + "</div>";
      if (m.noRewards) {
        html +=
          '<div class="exp-rw-row" style="color:var(--text3);font-style:italic;font-size:0.82rem">Ten gracz wyczerpał swoje ładunki wypraw</div>';
      } else {
        html +=
          '<div class="exp-rw-row">💰 ' +
          (r.gold || 0).toLocaleString("pl") +
          " złota</div>";
        html +=
          '<div class="exp-rw-row">✨ ' +
          (r.exp || 0).toLocaleString("pl") +
          " exp</div>";
        if (r.levelUps > 0)
          html +=
            '<div class="exp-rw-row" style="color:var(--gold)">🆙 +' +
            r.levelUps +
            " poziom" +
            (r.levelUps > 1 ? "y" : "") +
            "</div>";
        for (const item of r.items || []) {
          if (item.rare) {
            html +=
              '<div class="exp-rw-row exp-rw-rare">✦ ' +
              esc(item.name) +
              ' <span class="exp-rare-badge">Rzadki!</span></div>';
          } else {
            html +=
              '<div class="exp-rw-row">' +
              (item.icon || "🏅") +
              " " +
              esc(item.name) +
              "</div>";
          }
        }
      }
      html += "</div>";
    }
    html += "</div></div></details>";
    return html;
  };

  App._refreshGroupList = function (groups) {
    const st = App._expeditionState;
    st.waitingGroups = groups;
    if (st.group || st.expedition || App.state.currentSection !== "expedition")
      return;
    const outerEl = document.querySelector(".exp-open-groups");
    if (!outerEl) return;
    const char = App.state.character;
    const level = char ? char.level || 1 : 1;
    const expeditionsLeft = App._getExpeditionsLeft();
    const sorted = (groups || [])
      .filter(function (g) {
        return g.memberIds.length < 3;
      })
      .sort(function (a, b) {
        if ((a.requiredLevel || 0) !== (b.requiredLevel || 0))
          return (a.requiredLevel || 0) - (b.requiredLevel || 0);
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
    App._expeditionState.waitingGroups = sorted;
    var listHtml;
    if (!sorted.length) {
      listHtml =
        '<div style="color:var(--text3);font-size:0.83rem;padding:8px 0">Brak otwartych grup. Stwórz własną powyżej.</div>';
    } else {
      listHtml = '<div class="exp-group-list">';
      for (var _gi = 0; _gi < sorted.length; _gi++) {
        var g = sorted[_gi];
        var levelOk = level >= (g.requiredLevel || 0);
        var canJoin = levelOk && expeditionsLeft > 0;
        var canJoinHelper = levelOk && expeditionsLeft <= 0;
        var bannedHere = (g.bannedUsers || []).some(function (b) {
          return char && b.userId === char.userId;
        });
        var leaderName =
          g.memberNames && g.leaderId ? g.memberNames[g.leaderId] || "?" : "?";
        listHtml += '<div class="exp-group-row">';
        listHtml +=
          '<span class="exp-group-icon">' +
          (g.expeditionIcon || "🗺") +
          "</span>";
        listHtml += '<div class="exp-group-info">';
        listHtml +=
          '<div class="exp-group-name">' + esc(g.expeditionName) + "</div>";
        listHtml +=
          '<div class="exp-group-members">' +
          g.memberIds.length +
          "/3 graczy · Poz. " +
          (g.requiredLevel || "?") +
          ' · <span style="color:var(--text2)">Lider: ' +
          esc(leaderName) +
          "</span></div>";
        listHtml += "</div>";
        if (bannedHere) {
          listHtml +=
            '<span style="font-size:0.78rem;color:var(--red)">Wyrzucony</span>';
        } else if (!levelOk) {
          listHtml +=
            '<button class="btn btn-sm btn-secondary" disabled>Zbyt niski poziom</button>';
        } else if (canJoin) {
          listHtml +=
            '<button class="btn btn-sm btn-primary" onclick="App.joinExpeditionGroup(\'' +
            g.id +
            "')\">Dołącz</button>";
        } else if (canJoinHelper) {
          listHtml +=
            '<button class="btn btn-sm btn-secondary exp-helper-btn" onclick="App.joinExpeditionGroup(\'' +
            g.id +
            "')\">Pomocnik</button>";
        }
        listHtml += "</div>";
      }
      listHtml += "</div>";
    }
    var children = Array.from(outerEl.children);
    for (var _ci = 1; _ci < children.length; _ci++) children[_ci].remove();
    outerEl.insertAdjacentHTML("beforeend", listHtml);
  };

  App.createExpeditionGroup = async function (expeditionId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/expedition/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ expeditionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App._expeditionState.group = data.group;
      if (App.state.character)
        App.state.character.activeGroupId = data.group.id;
      App._renderExpeditionFull();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.joinExpeditionGroup = async function (groupId) {
    var g = (App._expeditionState.waitingGroups || []).find(function (x) {
      return x.id === groupId;
    });
    var expeditionsLeft = App._getExpeditionsLeft();
    var isHelperJoin = expeditionsLeft <= 0;
    if (g) {
      var memberNames = g.memberNames || {};
      var memberIds = g.memberIds || [];
      var slotsHtml = "";
      for (var si = 0; si < 3; si++) {
        var memId = memberIds[si];
        var isLeaderSlot = memId && memId === g.leaderId;
        var slotLabel = isLeaderSlot
          ? '<span style="color:var(--gold);font-size:0.75rem;margin-right:5px">♛ Lider</span>'
          : '<span style="color:var(--text3);font-size:0.75rem;margin-right:5px">Slot ' +
            (si + 1) +
            "</span>";
        var slotName = memId
          ? '<span style="color:var(--text)">' +
            esc(memberNames[memId] || "?") +
            "</span>"
          : '<span style="color:var(--text3);font-style:italic">Wolne miejsce</span>';
        slotsHtml +=
          '<div style="padding:5px 8px;background:var(--panel1);border-radius:3px">' +
          slotLabel +
          slotName +
          "</div>";
      }
      if (isHelperJoin) {
        var helperExtra =
          '<div style="margin-top:12px;background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.35);border-radius:6px;padding:12px 14px">' +
          '<div style="color:#ef4444;font-weight:600;font-size:0.9rem;margin-bottom:6px">⚠ Wyczerpałeś ładunki wypraw</div>' +
          '<div style="font-size:0.83rem;color:var(--text2)">Możesz dołączyć jako <strong>pomocnik</strong>, jednak <strong>nie otrzymasz żadnych nagród</strong> za ukończenie tej wyprawy — ani złota, ani doświadczenia, ani przedmiotów.</div>' +
          "</div>" +
          '<div style="margin-top:10px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:12px 14px">' +
          "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.92rem;margin-bottom:6px\">" +
          (g.expeditionIcon || "🗺") +
          " " +
          esc(g.expeditionName) +
          "</div>" +
          '<div style="font-size:0.8rem;color:var(--text3);margin-bottom:10px">Wymagany poziom: <strong style="color:var(--text2)">' +
          (g.requiredLevel || "?") +
          "</strong></div>" +
          '<div style="display:flex;flex-direction:column;gap:4px">' +
          slotsHtml +
          "</div>" +
          "</div>";
        var okHelper = await App.showConfirmAsync(
          "Dołączyć jako pomocnik?",
          "Czy chcesz wziąć udział w wyprawie jako pomocnik?",
          helperExtra,
        );
        if (!okHelper) return;
      } else {
        var extraHtml =
          '<div style="margin-top:12px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:12px 14px">' +
          "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.92rem;margin-bottom:6px\">" +
          (g.expeditionIcon || "🗺") +
          " " +
          esc(g.expeditionName) +
          "</div>" +
          '<div style="font-size:0.8rem;color:var(--text3);margin-bottom:10px">Wymagany poziom: <strong style="color:var(--text2)">' +
          (g.requiredLevel || "?") +
          "</strong></div>" +
          '<div style="display:flex;flex-direction:column;gap:4px">' +
          slotsHtml +
          "</div>" +
          "</div>";
        var ok = await App.showConfirmAsync(
          "Dołączyć do grupy?",
          "Czy na pewno chcesz dołączyć do tej wyprawy?",
          extraHtml,
        );
        if (!ok) return;
      }
    }
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/expedition/join/" + groupId, {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App._expeditionState.group = data.group;
      if (App.state.character) App.state.character.activeGroupId = groupId;
      App._renderExpeditionFull();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.leaveExpeditionGroup = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/expedition/leave", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App._expeditionState.group = null;
      if (App.state.character) App.state.character.activeGroupId = null;
      App.renderExpedition();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.kickExpeditionMember = async function (targetUserId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/expedition/kick/" + targetUserId, {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.startExpedition = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/expedition/start", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.switchShopTab = function (section, tab) {
    if (section === "weapon") App.state.shopTabWeapon = tab;
    else if (section === "armor") App.state.shopTabArmor = tab;
    App.renderShop();
  };

  App.renderShop = function () {
    if (!App.state.gameData) return;
    const weapons = App.state.gameData.weapons || [];
    const armors = App.state.gameData.armors || [];
    const char = App.state.character;
    const gold = char ? char.gold || 0 : 0;
    const rep = char ? char.campReputation || 0 : 0;
    const medalEntry = char
      ? (char.inventory || []).find(function (i) {
          return i.itemId === "medal_bitewny";
        })
      : null;
    const medals = medalEntry ? medalEntry.quantity || 0 : 0;

    const sellAllDiv = document.getElementById("shop-sell-all");
    if (sellAllDiv && char) {
      const gd = App.state.gameData;
      const farmingIds = new Set(
        Object.keys(App.SEED_DEFINITIONS).concat(
          Object.values(App.SEED_DEFINITIONS).map(function (s) {
            return s.yieldItemId;
          }),
          Object.keys(App.POTION_RECIPES || {}),
          Array.from(App.FORAGING_IDS),
        ),
      );
      const SHOP_NOSELL = App.CRAFT_NOSELL;
      let sellableValue = 0;
      let sellableCount = 0;
      (char.inventory || []).forEach((item) => {
        if (
          item.itemId === char.equippedWeapon ||
          item.itemId === char.equippedArmor ||
          item.itemId === char.equippedRing ||
          item.itemId === char.equippedAmulet ||
          item.itemId === char.equippedBelt
        )
          return;
        if (farmingIds.has(item.itemId)) return;
        if (SHOP_NOSELL.has(item.itemId)) return;
        const isWpn = (gd.weapons || []).some((w) => w.id === item.itemId);
        const isArm = (gd.armors || []).some((a) => a.id === item.itemId);
        if (isWpn || isArm) return;
        const mat = gd.items ? gd.items[item.itemId] : null;
        if (!mat || mat.noSell || mat.noAutoSell || mat.price <= 0) return;
        const matPrice =
          char.skills && char.skills.negocjator
            ? Math.ceil(mat.price * 1.05)
            : mat.price;
        sellableValue += matPrice * (item.quantity || 1);
        sellableCount++;
      });
      if (sellableCount > 0) {
        sellAllDiv.innerHTML =
          '<div class="sell-all-bar"><span>Możesz sprzedać <strong>' +
          sellableCount +
          "</strong> rodzaj" +
          (sellableCount === 1 ? "" : "ów") +
          ' przedmiotów za łącznie <strong style="color:var(--gold)">' +
          sellableValue +
          ' złota</strong></span><button class="btn btn-sm btn-primary" onclick="App.sellAll()">Sprzedaj wszystko</button></div>';
      } else {
        sellAllDiv.innerHTML =
          '<div class="sell-all-bar" style="color:var(--text3);font-size:0.8rem">Brak przedmiotów do sprzedania.</div>';
      }
    }

    function _fg(n) {
      return Number(n).toLocaleString("pl");
    }

    function _tabBar(section, activeTab) {
      var labels = { gold: "Złoto", rep: "Reputacja", medal: "Medale" };
      var bar =
        '<div class="shop-tab-bar">' +
        ["gold", "rep", "medal"]
          .map(function (t) {
            return (
              '<button class="shop-tab-btn' +
              (activeTab === t ? " active" : "") +
              '" onclick="App.switchShopTab(\'' +
              section +
              "','" +
              t +
              "')\">" +
              labels[t] +
              "</button>"
            );
          })
          .join("") +
        "</div>";
      if (activeTab === "rep")
        bar +=
          '<div style="font-size:0.78rem;color:var(--text3);margin-bottom:6px">Twoja reputacja obozowa: <strong style="color:var(--text)">' +
          rep +
          "</strong></div>";
      if (activeTab === "medal")
        bar +=
          '<div style="font-size:0.78rem;color:var(--text3);margin-bottom:6px">Twoje medale bitewne: <strong style="color:var(--gold2)">' +
          medals +
          '</strong> &nbsp;|&nbsp; Reputacja obozowa: <strong style="color:var(--text)">' +
          rep +
          "</strong></div>";
      return bar;
    }

    function _renderItems(items, section) {
      if (!items.length)
        return '<div style="color:var(--text3);font-size:0.82rem;padding:8px 0">Brak przedmiotów w tej zakładce.</div>';
      return items
        .map(function (item) {
          var tab = item.shopTab || "gold";
          var isWeapon = section === "weapon";
          var equipped =
            char &&
            (isWeapon
              ? char.equippedWeapon === item.id
              : char.equippedArmor === item.id);
          var equippedLabel = equipped
            ? ' <small style="color:var(--gold2)">[założon' +
              (isWeapon ? "a" : "y") +
              "]</small>"
            : "";
          var stat = isWeapon ? "⚔ " + item.damage : "🛡 " + item.defense;
          var neg = char && char.skills && char.skills.negocjator;

          if (tab === "gold") {
            var spBase = Math.floor(item.price * 0.4);
            var sp = neg ? Math.ceil(spBase * 1.05) : spBase;
            var canBuy = gold >= item.price;
            return (
              '<div class="shop-item">' +
              '<span class="shop-item-name">' +
              item.name +
              equippedLabel +
              "</span>" +
              '<span class="shop-item-stat">' +
              stat +
              "</span>" +
              '<span class="shop-item-price">' +
              _fg(item.price) +
              " zł</span>" +
              '<span class="shop-item-sell">(' +
              _fg(sp) +
              " zł)</span>" +
              '<button class="btn btn-sm ' +
              (canBuy ? 'btn-primary"' : 'btn-secondary" disabled') +
              " onclick=\"App.buyItem('" +
              item.id +
              "','" +
              section +
              "')\">Kup</button>" +
              "</div>"
            );
          }

          if (tab === "rep") {
            var hasRep = rep >= (item.repRequired || 0);
            var hasGold = gold >= (item.repGold || 0);
            var canBuy = hasRep && hasGold;
            var spBase = Math.floor((item.repGold || 0) * 0.4);
            var sp = neg ? Math.ceil(spBase * 1.05) : spBase;
            return (
              '<div class="shop-item' +
              (!hasRep ? " shop-item-locked" : "") +
              '">' +
              '<span class="shop-item-name">' +
              item.name +
              equippedLabel +
              "</span>" +
              '<span class="shop-item-stat">' +
              stat +
              "</span>" +
              '<span class="shop-item-price">' +
              _fg(item.repGold || 0) +
              " zł</span>" +
              '<span class="shop-item-req" style="color:' +
              (hasRep ? "var(--green)" : "var(--red)") +
              '">Rep: ' +
              (item.repRequired || 0) +
              "</span>" +
              '<span class="shop-item-sell">(' +
              _fg(sp) +
              " zł)</span>" +
              '<button class="btn btn-sm ' +
              (canBuy ? 'btn-primary"' : 'btn-secondary" disabled') +
              " onclick=\"App.buyItem('" +
              item.id +
              "','" +
              section +
              "')\">Kup</button>" +
              "</div>"
            );
          }

          if (tab === "medal") {
            var hasRep = rep >= (item.repRequired || 0);
            var hasGold = gold >= (item.medalGold || 0);
            var hasMedals = medals >= (item.medalCost || 0);
            var canBuy = hasRep && hasGold && hasMedals;
            var spBase = Math.floor((item.medalGold || 0) * 0.4);
            var sp = neg ? Math.ceil(spBase * 1.05) : spBase;
            return (
              '<div class="shop-item' +
              (!hasRep ? " shop-item-locked" : "") +
              '">' +
              '<span class="shop-item-name">' +
              item.name +
              equippedLabel +
              "</span>" +
              '<span class="shop-item-stat">' +
              stat +
              "</span>" +
              '<span class="shop-item-price">' +
              _fg(item.medalGold || 0) +
              ' zł + <span style="color:' +
              (hasMedals ? "var(--gold2)" : "var(--red)") +
              '">' +
              (item.medalCost || 0) +
              " 🏅</span></span>" +
              '<span class="shop-item-req" style="color:' +
              (hasRep ? "var(--green)" : "var(--red)") +
              '">Rep: ' +
              (item.repRequired || 0) +
              "</span>" +
              '<span class="shop-item-sell">(' +
              _fg(sp) +
              " zł)</span>" +
              '<button class="btn btn-sm ' +
              (canBuy ? 'btn-primary"' : 'btn-secondary" disabled') +
              " onclick=\"App.buyItem('" +
              item.id +
              "','" +
              section +
              "')\">Kup</button>" +
              "</div>"
            );
          }

          return "";
        })
        .join("");
    }

    var wTab = App.state.shopTabWeapon || "gold";
    var aTab = App.state.shopTabArmor || "gold";

    var wDiv = document.getElementById("shop-weapons");
    var aDiv = document.getElementById("shop-armors");

    if (wDiv) {
      var filteredWeapons = weapons.filter(function (w) {
        return (w.shopTab || "gold") === wTab;
      });
      wDiv.innerHTML =
        _tabBar("weapon", wTab) +
        '<div class="shop-items">' +
        _renderItems(filteredWeapons, "weapon") +
        "</div>";
    }
    if (aDiv) {
      var filteredArmors = armors.filter(function (a) {
        return (a.shopTab || "gold") === aTab;
      });
      aDiv.innerHTML =
        _tabBar("armor", aTab) +
        '<div class="shop-items">' +
        _renderItems(filteredArmors, "armor") +
        "</div>";
    }
  };

  App.sellAll = async function () {
    const char = App.state.character;
    const gd = App.state.gameData;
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
    let totalVal = 0;
    if (char && gd) {
      (char.inventory || []).forEach((item) => {
        if (
          item.itemId === char.equippedWeapon ||
          item.itemId === char.equippedArmor ||
          item.itemId === char.equippedRing ||
          item.itemId === char.equippedAmulet ||
          item.itemId === char.equippedBelt
        )
          return;
        if (excludeIds.has(item.itemId)) return;
        if (ORE_IDS_SELL.has(item.itemId)) return;
        if (App.getWeaponById(item.itemId) || App.getArmorById(item.itemId))
          return;
        const mat = gd.items ? gd.items[item.itemId] : null;
        if (!mat || mat.noSell || mat.noAutoSell || mat.price <= 0) return;
        const matPrice =
          char && char.skills && char.skills.negocjator
            ? Math.ceil(mat.price * 1.05)
            : mat.price;
        totalVal += matPrice * (item.quantity || 1);
      });
    }
    if (
      !(await App.showConfirmAsync(
        "Sprzedaj wszystko",
        "Czy na pewno chcesz sprzedać wszystkie przedmioty za łącznie " +
          totalVal +
          " złota?",
      ))
    )
      return;
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/shop/sell-all", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderShop();
      App.renderBag();
      if (data.earned > 0) {
        App.showNotification(
          "Sprzedano wszystko za " + data.earned + " złota!",
          "success",
        );
      } else {
        App.showNotification("Nie ma nic do sprzedania.", "default");
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.sellAllFish = async function () {
    const char = App.state.character;
    if (!char || !App._FISHING_ITEMS) return;
    const inv = char.inventory || [];
    const hasNeg = char.skills && char.skills.negocjator;
    let totalVal = 0;
    let totalQty = 0;
    const rows = [];
    inv.forEach(function (item) {
      const fd = App._FISHING_ITEMS[item.itemId];
      if (!fd) return;
      const price = hasNeg ? Math.ceil(fd.sellPrice * 1.05) : fd.sellPrice;
      const qty = item.quantity || 1;
      totalVal += price * qty;
      totalQty += qty;
      rows.push({ name: fd.name, qty, price, total: price * qty });
    });
    if (totalQty === 0) {
      App.showNotification("Brak ryb w plecaku.", "default");
      return;
    }
    rows.sort(function (a, b) {
      return b.total - a.total;
    });
    var rowsHtml = rows
      .slice(0, 15)
      .map(function (r) {
        return (
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid var(--border)">' +
          '<span style="color:var(--text2)">' +
          esc(r.name) +
          ' <span style="color:var(--text3);font-size:0.78rem">× ' +
          r.qty +
          "</span></span>" +
          '<span style="color:var(--gold);font-size:0.82rem">' +
          r.total.toLocaleString("pl") +
          " zł</span>" +
          "</div>"
        );
      })
      .join("");
    if (rows.length > 15)
      rowsHtml +=
        '<div style="color:var(--text3);font-size:0.78rem;padding-top:4px">… i ' +
        (rows.length - 15) +
        " więcej</div>";
    var extra =
      '<div style="margin-top:12px;background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:12px 14px;max-height:260px;overflow-y:auto">' +
      '<div style="font-size:0.78rem;color:var(--text3);margin-bottom:6px">Ryby do sprzedania (' +
      totalQty +
      " szt.):</div>" +
      rowsHtml +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:6px;border-top:1px solid var(--border)">' +
      '<strong style="color:var(--text2)">Łącznie</strong>' +
      '<strong style="color:var(--gold)">' +
      totalVal.toLocaleString("pl") +
      " złota</strong>" +
      "</div>" +
      "</div>";
    if (
      !(await App.showConfirmAsync(
        "Sprzedaj wszystkie ryby",
        "Czy na pewno chcesz sprzedać wszystkie ryby?",
        extra,
      ))
    )
      return;
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/shop/sell-fish", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      if (data.earned > 0) {
        App.showNotification(
          "Sprzedano " +
            data.sold +
            " ryb za " +
            data.earned.toLocaleString("pl") +
            " złota!",
          "success",
        );
      } else {
        App.showNotification("Brak ryb do sprzedania.", "default");
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.buyItem = async function (id, type) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/shop/buy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId: id, type }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderShop();
      App.showNotification("Zakupiono przedmiot!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._BAG_RESOURCES = new Set([
    "brylka_rudy",
    "brylka_zlota",
    "brylka_siarki",
    "brylka_wegla",
    "brylka_zelaza",
    "brylka_czarnej_rudy",
    "podpalka",
    "spoiwo",
    "magiczny_klejnot",
    "element_bizuterii",
    "zelazna_sztabka",
    "czarny_ksztaltek",
    "klamra",
    "garbowana_skora",
    "wzmacniana_skora",
    "twarda_skora",
  ]);
  App._BAG_PLANTS = new Set([
    "nasiona_jagod",
    "nasiona_bagiennego_ziela",
    "nasiona_czarnego_ziela",
    "jagoda",
    "bagienne_ziele",
    "czarne_ziele",
    "ziele_lecznicze",
    "mech_lesny",
    "jadowita_jagoda",
    "korzenie_lecznicze",
    "torfowiec",
    "bagienne_kwiaty",
    "korzenie_gorcze",
    "gorska_lawenda",
    "mglista_ros",
    "cienistrawa",
  ]);
  App._BAG_INNE = new Set(["medal_bitewny", "prastary_zwoj", "zloty_puchar"]);

  App._BAG_FISHING = new Set([
    "khorinis_plotka",
    "gorski_karas",
    "rzeczna_ukleja",
    "kanalowy_lin",
    "bagienny_okon",
    "pospolita_plotka",
    "maly_leszcz",
    "stawowa_jazgarz",
    "szary_klen",
    "dolinna_rozanka",
    "tlusta_makrela",
    "pospolity_karp",
    "rzeczny_kielb",
    "zlota_wzdreza",
    "mulista_mietus",
    "khorinis_swinka",
    "drobny_okoniik",
    "wasaty_piskorz",
    "maly_wegorzyca",
    "drobna_brzana",
    "gorski_pstrag",
    "rzeczny_sandacz",
    "srebrzysty_lipien",
    "nocny_szczupak",
    "glebinowy_okon",
    "rzeznik_bagien",
    "zlotawa_wzdreza",
    "lakowy_wegorz",
    "plamkowany_ciernik",
    "tajemniczy_karp",
    "skalisty_mietus",
    "bystrzec_gorski",
    "granatowy_karas",
    "rzeczna_tolpyga",
    "rozowy_leszcz",
    "mroczny_sum",
    "krwawy_wegorz",
    "srebrny_szczupak",
    "zloty_okon",
    "jaskiniowy_albinos",
    "blekitny_karas",
    "ognista_brzana",
    "nocna_tolpyga",
    "zloty_losos",
    "ryba_innosa",
    "cien_wod",
    "kiel_rzeki",
    "pradawny_sum",
    "mityczny_kiel",
    "duch_jeziora",
    "junk_but",
    "junk_narzedzie",
    "junk_szmata",
    "junk_haczyk",
    "junk_butelka",
  ]);

  App._FISHING_ITEMS = {
    khorinis_plotka: {
      name: "Khoriniska Płotka",
      sellPrice: 10,
      rarity: "common",
    },
    gorski_karas: { name: "Górski Karaś", sellPrice: 12, rarity: "common" },
    rzeczna_ukleja: { name: "Rzeczna Ukleja", sellPrice: 10, rarity: "common" },
    kanalowy_lin: { name: "Kanałowy Lin", sellPrice: 15, rarity: "common" },
    bagienny_okon: { name: "Bagienny Okoń", sellPrice: 11, rarity: "common" },
    pospolita_plotka: {
      name: "Pospolita Płoć",
      sellPrice: 10,
      rarity: "common",
    },
    maly_leszcz: { name: "Mały Leszcz", sellPrice: 10, rarity: "common" },
    stawowa_jazgarz: {
      name: "Stawowa Jazgarz",
      sellPrice: 10,
      rarity: "common",
    },
    szary_klen: { name: "Szary Kleń", sellPrice: 13, rarity: "common" },
    dolinna_rozanka: {
      name: "Dolinna Różanka",
      sellPrice: 10,
      rarity: "common",
    },
    tlusta_makrela: { name: "Tłusta Makrela", sellPrice: 15, rarity: "common" },
    pospolity_karp: { name: "Pospolity Karp", sellPrice: 18, rarity: "common" },
    rzeczny_kielb: { name: "Rzeczny Kiełb", sellPrice: 10, rarity: "common" },
    zlota_wzdreza: { name: "Złota Wzdręga", sellPrice: 10, rarity: "common" },
    mulista_mietus: { name: "Mulista Miętus", sellPrice: 11, rarity: "common" },
    khorinis_swinka: {
      name: "Khoriniska Świnka",
      sellPrice: 10,
      rarity: "common",
    },
    drobny_okoniik: { name: "Drobny Okoniik", sellPrice: 10, rarity: "common" },
    wasaty_piskorz: { name: "Wąsaty Piskorz", sellPrice: 10, rarity: "common" },
    maly_wegorzyca: { name: "Mały Węgorzyca", sellPrice: 10, rarity: "common" },
    drobna_brzana: { name: "Drobna Brzana", sellPrice: 10, rarity: "common" },
    gorski_pstrag: { name: "Górski Pstrąg", sellPrice: 50, rarity: "rare" },
    rzeczny_sandacz: { name: "Rzeczny Sandacz", sellPrice: 65, rarity: "rare" },
    srebrzysty_lipien: {
      name: "Srebrzysty Lipień",
      sellPrice: 58,
      rarity: "rare",
    },
    nocny_szczupak: { name: "Nocny Szczupak", sellPrice: 75, rarity: "rare" },
    glebinowy_okon: { name: "Głębinowy Okoń", sellPrice: 60, rarity: "rare" },
    rzeznik_bagien: { name: "Rzeźnik Bagien", sellPrice: 68, rarity: "rare" },
    zlotawa_wzdreza: { name: "Złotawa Wzdręga", sellPrice: 52, rarity: "rare" },
    lakowy_wegorz: { name: "Łąkowy Węgorz", sellPrice: 62, rarity: "rare" },
    plamkowany_ciernik: {
      name: "Plamkowany Ciernik",
      sellPrice: 42,
      rarity: "rare",
    },
    tajemniczy_karp: { name: "Tajemniczy Karp", sellPrice: 78, rarity: "rare" },
    skalisty_mietus: { name: "Skalisty Miętus", sellPrice: 55, rarity: "rare" },
    bystrzec_gorski: { name: "Bystrzec Górski", sellPrice: 65, rarity: "rare" },
    granatowy_karas: { name: "Granatowy Karaś", sellPrice: 50, rarity: "rare" },
    rzeczna_tolpyga: { name: "Rzeczna Tołpyga", sellPrice: 70, rarity: "rare" },
    rozowy_leszcz: { name: "Różowy Leszcz", sellPrice: 58, rarity: "rare" },
    mroczny_sum: { name: "Mroczny Sum", sellPrice: 220, rarity: "epic" },
    krwawy_wegorz: { name: "Krwawy Węgorz", sellPrice: 200, rarity: "epic" },
    srebrny_szczupak: {
      name: "Srebrny Szczupak",
      sellPrice: 260,
      rarity: "epic",
    },
    zloty_okon: { name: "Złoty Okoń", sellPrice: 240, rarity: "epic" },
    jaskiniowy_albinos: {
      name: "Jaskiniowy Albinos",
      sellPrice: 280,
      rarity: "epic",
    },
    blekitny_karas: {
      name: "Błękitny Karaś Głębin",
      sellPrice: 250,
      rarity: "epic",
    },
    ognista_brzana: { name: "Ognista Brzana", sellPrice: 270, rarity: "epic" },
    nocna_tolpyga: { name: "Nocna Tołpyga", sellPrice: 300, rarity: "epic" },
    zloty_losos: {
      name: "Złoty Łosoś Khorinis",
      sellPrice: 900,
      rarity: "legendary",
    },
    ryba_innosa: {
      name: "Błękitna Ryba Innosa",
      sellPrice: 1200,
      rarity: "legendary",
    },
    cien_wod: { name: "Cień Wód", sellPrice: 1000, rarity: "legendary" },
    kiel_rzeki: { name: "Kieł Rzeki", sellPrice: 1500, rarity: "legendary" },
    pradawny_sum: {
      name: "Pradawny Sum Tysiąclecia",
      sellPrice: 1800,
      rarity: "legendary",
    },
    mityczny_kiel: {
      name: "Mityczny Kieł Morza",
      sellPrice: 8000,
      rarity: "mythic",
    },
    duch_jeziora: { name: "Duch Jeziora", sellPrice: 10000, rarity: "mythic" },
    junk_but: { name: "Stary But", sellPrice: 120, rarity: "junk" },
    junk_narzedzie: {
      name: "Zardzewiałe Narzędzie",
      sellPrice: 150,
      rarity: "junk",
    },
    junk_szmata: { name: "Mokra Szmata", sellPrice: 100, rarity: "junk" },
    junk_haczyk: { name: "Złamany Haczyk", sellPrice: 110, rarity: "junk" },
    junk_butelka: { name: "Pęknięta Butelka", sellPrice: 140, rarity: "junk" },
  };

  App._isCookingDish = function (itemId) {
    return (
      /^.+_q[1-4]$/.test(itemId) && App._getCookingDishInfo(itemId) !== null
    );
  };

  App._getCookingDishInfo = function (itemId) {
    var m = itemId.match(/^(.+)_(q[1-4])$/);
    if (!m) return null;
    var recipeId = m[1];
    var qMap = { q1: 1, q2: 2, q3: 3, q4: 4 };
    var quality = qMap[m[2]];
    var recipe = App._COOKING_RECIPES && App._COOKING_RECIPES[recipeId];
    if (!recipe) return null;
    return { recipe: recipe, quality: quality, recipeId: recipeId };
  };

  App._getBagCategory = function (itemId) {
    if (
      App.getWeaponById(itemId) ||
      App.getArmorById(itemId) ||
      App.getRingById(itemId) ||
      App.getAmuletById(itemId) ||
      App.getBeltById(itemId)
    )
      return "ekwipunek";
    if (
      (App.POTION_RECIPES && App.POTION_RECIPES[itemId]) ||
      itemId === "wywar_zielarza" ||
      itemId === "wywar_pogromcy"
    )
      return "mikstury";
    if (App._BAG_RESOURCES.has(itemId)) return "surowce";
    if (App._BAG_PLANTS.has(itemId)) return "rosliny";
    if (App._BAG_INNE.has(itemId)) return "inne";
    if (App._BAG_FISHING.has(itemId)) return "wedkarstwo";
    if (App._isCookingDish(itemId)) return "gotowanie";
    return "trofea";
  };

  App.setBagTab = function (tab) {
    App.state._bagTab = tab;
    App.renderBag();
  };

  App.getDefaultBagTab = function () {
    return localStorage.getItem("mg_bag_default_tab") || "ekwipunek";
  };

  App.setDefaultBagTab = function (tab) {
    var valid = [
      "ekwipunek",
      "mikstury",
      "surowce",
      "rosliny",
      "trofea",
      "inne",
      "wedkarstwo",
      "gotowanie",
    ];
    if (valid.indexOf(tab) === -1) tab = "ekwipunek";
    localStorage.setItem("mg_bag_default_tab", tab);
    App.state._bagTab = tab;
    App.renderOptions();
  };

  App.renderBag = function () {
    const char = App.state.character;
    if (!char) return;
    const statsGrid = document.getElementById("char-stats-grid");
    if (statsGrid) {
      var mLvl = char.miningLevel || 1;
      var mXp = char.miningXp || 0;
      var _mxt = [0, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14];
      var mXpN =
        mLvl >= 1 && mLvl <= 10
          ? _mxt[mLvl]
          : Math.floor(14 * Math.pow(1.18, mLvl - 10));
      var fLvl = char.foragingLevel || 1;
      var fXp = char.foragingXp || 0;
      var fXpN = App._foragingXpNeeded(fLvl);
      var wLvl = (char.fishing && char.fishing.level) || 1;
      var wXp = (char.fishing && char.fishing.xp) || 0;
      var wXpN = (char.fishing && char.fishing.xpNeeded) || 150;
      var ckLvl = (char.cooking && char.cooking.level) || 1;
      var ckXp = (char.cooking && char.cooking.xp) || 0;
      function _ckXpN(lv) {
        if (lv < 1) lv = 1;
        if (lv <= 5) return lv * 100;
        if (lv <= 15) return Math.floor(500 + (lv - 5) * 250);
        if (lv <= 30) return Math.floor(3000 + (lv - 15) * 700);
        if (lv <= 50) return Math.floor(13500 + (lv - 30) * 2200);
        if (lv <= 80) return Math.floor(57500 + (lv - 50) * 7000);
        if (lv <= 120) return Math.floor(267500 + (lv - 80) * 23000);
        return Math.floor(1187500 + (lv - 120) * 75000);
      }
      var ckXpN = _ckXpN(ckLvl);
      statsGrid.innerHTML =
        '<div class="stat-card"><div class="sc-val">' +
        (char.level || 1) +
        '</div><div class="sc-label">Poziom</div></div>' +
        '<div class="stat-card"><div class="sc-val">' +
        (char.exp || 0) +
        '</div><div class="sc-label">EXP</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#e57373">' +
        (char.damage || 1) +
        '</div><div class="sc-label">Obrażenia</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#64b5f6">' +
        (char.defense || 0) +
        '</div><div class="sc-label">Obrona</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#c8a84b">Poz. ' +
        mLvl +
        '</div><div class="sc-label">Wydobywanie</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#c8a84b">' +
        mXp +
        "/" +
        mXpN +
        '</div><div class="sc-label">EXP (wydobycie)</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#81c784">Poz. ' +
        fLvl +
        '</div><div class="sc-label">Zbieractwo</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#81c784">' +
        fXp +
        "/" +
        fXpN +
        '</div><div class="sc-label">EXP (zbieractwo)</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#4a9eff">Poz. ' +
        wLvl +
        '</div><div class="sc-label">Wędkarstwo</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#4a9eff">' +
        wXp +
        "/" +
        wXpN +
        '</div><div class="sc-label">EXP (wędkarstwo)</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#fb923c">Poz. ' +
        ckLvl +
        '</div><div class="sc-label">Gotowanie</div></div>' +
        '<div class="stat-card"><div class="sc-val" style="color:#fb923c">' +
        ckXp +
        "/" +
        ckXpN +
        '</div><div class="sc-label">EXP (gotowanie)</div></div>';
    }
    const eqRow = document.getElementById("equipped-row");
    if (eqRow) {
      const wpn = char.equippedWeapon
        ? App.getWeaponById(char.equippedWeapon)
        : null;
      const arm = char.equippedArmor
        ? App.getArmorById(char.equippedArmor)
        : null;
      eqRow.innerHTML =
        '<div class="equipped-slot"><div class="slot-label">Broń</div><div class="slot-val">' +
        (wpn ? wpn.name : "Gołe pięści") +
        "</div>" +
        (wpn
          ? '<button class="btn btn-xs btn-secondary" onclick="App.unequipItem(\'weapon\')" style="margin-top:5px">Zdejmij</button>'
          : "") +
        "</div>" +
        '<div class="equipped-slot"><div class="slot-label">Pancerz</div><div class="slot-val">' +
        (arm ? arm.name : "Brak") +
        "</div>" +
        (arm
          ? '<button class="btn btn-xs btn-secondary" onclick="App.unequipItem(\'armor\')" style="margin-top:5px">Zdejmij</button>'
          : "") +
        "</div>";
    }
    const eqRingRow = document.getElementById("equipped-ring-row");
    if (eqRingRow) {
      const rng = char.equippedRing ? App.getRingById(char.equippedRing) : null;
      const rngName = rng ? rng.name : char.equippedRing || null;
      eqRingRow.innerHTML =
        '<div class="equipped-slot"><div class="slot-label">Pierścień</div><div class="slot-val">' +
        (rngName || "Brak") +
        "</div>" +
        (char.equippedRing
          ? '<button class="btn btn-xs btn-secondary" onclick="App.unequipRing()" style="margin-top:5px">Zdejmij</button>'
          : "") +
        (rng && rng.damageBonus
          ? '<div class="slot-bonus">+' + rng.damageBonus + " Obrażenia</div>"
          : "") +
        "</div>";
    }
    const eqAmuletRow = document.getElementById("equipped-amulet-row");
    if (eqAmuletRow) {
      const aml = char.equippedAmulet
        ? App.getAmuletById(char.equippedAmulet)
        : null;
      const amlName = aml ? aml.name : char.equippedAmulet || null;
      eqAmuletRow.innerHTML =
        '<div class="equipped-slot"><div class="slot-label">Amulet</div><div class="slot-val">' +
        (amlName || "Brak") +
        "</div>" +
        (char.equippedAmulet
          ? '<button class="btn btn-xs btn-secondary" onclick="App.unequipAmulet()" style="margin-top:5px">Zdejmij</button>'
          : "") +
        (aml && aml.damageBonus
          ? '<div class="slot-bonus">+' + aml.damageBonus + " Obrażenia</div>"
          : "") +
        "</div>";
    }
    const eqBeltRow = document.getElementById("equipped-belt-row");
    if (eqBeltRow) {
      const blt = char.equippedBelt ? App.getBeltById(char.equippedBelt) : null;
      const bltName = blt ? blt.name : char.equippedBelt || null;
      eqBeltRow.innerHTML =
        '<div class="equipped-slot"><div class="slot-label">Pas</div><div class="slot-val">' +
        (bltName || "Brak") +
        "</div>" +
        (char.equippedBelt
          ? '<button class="btn btn-xs btn-secondary" onclick="App.unequipBelt()" style="margin-top:5px">Zdejmij</button>'
          : "") +
        (blt && blt.damageBonus
          ? '<div class="slot-bonus">+' + blt.damageBonus + " Obrażenia</div>"
          : "") +
        "</div>";
    }
    const invGrid = document.getElementById("inventory-grid");
    if (!invGrid) return;
    const inv = char.inventory || [];

    const bagSellAll = document.getElementById("bag-sell-all");
    if (bagSellAll) {
      const gd = App.state.gameData;
      if (gd && inv.length > 0) {
        const excludeIds = new Set(
          Object.keys(App.SEED_DEFINITIONS).concat(
            Object.values(App.SEED_DEFINITIONS).map(function (s) {
              return s.yieldItemId;
            }),
            Object.keys(App.POTION_RECIPES || {}),
            Array.from(App.FORAGING_IDS),
          ),
        );
        const ORE_IDS_BAG = App.CRAFT_NOSELL;
        let sellableValue = 0;
        let sellableCount = 0;
        inv.forEach(function (item) {
          if (
            item.itemId === char.equippedWeapon ||
            item.itemId === char.equippedArmor ||
            item.itemId === char.equippedRing ||
            item.itemId === char.equippedAmulet ||
            item.itemId === char.equippedBelt
          )
            return;
          if (excludeIds.has(item.itemId)) return;
          if (ORE_IDS_BAG.has(item.itemId)) return;
          if (
            (gd.weapons || []).some(function (w) {
              return w.id === item.itemId;
            })
          )
            return;
          if (
            (gd.armors || []).some(function (a) {
              return a.id === item.itemId;
            })
          )
            return;
          const mat = gd.items ? gd.items[item.itemId] : null;
          if (!mat || mat.noSell || mat.noAutoSell || mat.price <= 0) return;
          const matPrice =
            char.skills && char.skills.negocjator
              ? Math.ceil(mat.price * 1.05)
              : mat.price;
          sellableValue += matPrice * (item.quantity || 1);
          sellableCount++;
        });
        if (sellableCount > 0) {
          bagSellAll.innerHTML =
            '<div class="sell-all-bar"><span>Możesz sprzedać <strong>' +
            sellableCount +
            "</strong> rodzaj" +
            (sellableCount === 1 ? "" : "ów") +
            ' przedmiotów za łącznie <strong style="color:var(--gold)">' +
            sellableValue +
            ' złota</strong></span><button class="btn btn-sm btn-primary" onclick="App.sellAll()">Sprzedaj wszystko</button></div>';
        } else {
          bagSellAll.innerHTML =
            '<div class="sell-all-bar" style="color:var(--text3);font-size:0.8rem">Brak materiałów do sprzedania.</div>';
        }
      } else {
        bagSellAll.innerHTML = "";
      }
    }

    const bagSellFish = document.getElementById("bag-sell-fish");
    if (bagSellFish) {
      var fishValue = 0;
      var fishCount = 0;
      inv.forEach(function (item) {
        const fd = App._FISHING_ITEMS ? App._FISHING_ITEMS[item.itemId] : null;
        if (!fd) return;
        const price =
          char.skills && char.skills.negocjator
            ? Math.ceil(fd.sellPrice * 1.05)
            : fd.sellPrice;
        fishValue += price * (item.quantity || 1);
        fishCount += item.quantity || 1;
      });
      if (fishCount > 0) {
        bagSellFish.innerHTML =
          '<div class="sell-all-bar"><span>Możesz sprzedać <strong>' +
          fishCount +
          '</strong> szt. ryb za łącznie <strong style="color:var(--gold)">' +
          fishValue.toLocaleString("pl") +
          ' złota</strong></span><button class="btn btn-sm btn-primary" onclick="App.sellAllFish()">Sprzedaj wszystkie ryby</button></div>';
      } else {
        bagSellFish.innerHTML = "";
      }
    }

    var bagTabsEl = document.getElementById("bag-tabs");
    if (bagTabsEl) {
      var _tabDefs = [
        { id: "ekwipunek", label: "Ekwipunek" },
        { id: "mikstury", label: "Mikstury" },
        { id: "surowce", label: "Surowce" },
        { id: "rosliny", label: "Rośliny" },
        { id: "trofea", label: "Trofea" },
        { id: "wedkarstwo", label: "Wędkarstwo" },
        { id: "gotowanie", label: "Gotowanie" },
        { id: "inne", label: "Inne" },
      ];
      var _tabCounts = {
        ekwipunek: 0,
        mikstury: 0,
        surowce: 0,
        rosliny: 0,
        trofea: 0,
        inne: 0,
        wedkarstwo: 0,
        gotowanie: 0,
      };
      inv.forEach(function (it) {
        var c = App._getBagCategory(it.itemId);
        if (_tabCounts[c] !== undefined) _tabCounts[c]++;
      });
      var _curTab = App.state._bagTab || "ekwipunek";
      bagTabsEl.innerHTML = _tabDefs
        .map(function (t) {
          var active = t.id === _curTab;
          return (
            "<button onclick=\"App.setBagTab('" +
            t.id +
            '\')" style="padding:5px 11px;border-radius:4px;font-size:0.8rem;cursor:pointer;border:1px solid;' +
            (active
              ? "background:rgba(200,160,60,0.12);border-color:var(--gold);color:var(--gold);font-weight:600;"
              : "background:var(--bg2);border-color:var(--border);color:var(--text2);") +
            '">' +
            t.label +
            ' <span style="opacity:0.7">(' +
            _tabCounts[t.id] +
            ")</span></button>"
          );
        })
        .join("");
    }
    var _activeTab = App.state._bagTab || "ekwipunek";
    var filteredInv = inv.filter(function (it) {
      return App._getBagCategory(it.itemId) === _activeTab;
    });
    if (filteredInv.length === 0) {
      invGrid.innerHTML =
        '<div class="inv-empty">' +
        (inv.length === 0
          ? "Plecak jest pusty."
          : "Brak przedmiotów w tej kategorii.") +
        "</div>";
      return;
    }
    const NOSELL_IDS = new Set([
      "brylka_rudy",
      "brylka_zlota",
      "brylka_siarki",
      "brylka_wegla",
      "brylka_zelaza",
      "brylka_czarnej_rudy",
      "podpalka",
      "spoiwo",
      "magiczny_klejnot",
      "element_bizuterii",
      "zelazna_sztabka",
      "czarny_ksztaltek",
      "klamra",
      "pierscien_sily",
      "pierscien_potegi",
      "pierscien_wladzy",
      "pierscien_zahartowany",
      "pierscien_kutego_zelaza",
      "pierscien_mistrza_kuzni",
      "pierscien_czarnego_zelaza",
      "pierscien_straznika_kopalni",
      "pierscien_komandora",
      "pierscien_wladcy_rudy",
      "amulet_giganta",
      "amulet_tytana",
      "amulet_niezlomnego",
      "amulet_hartownika",
      "amulet_zelaznej_woli",
      "amulet_mistrza_zelaza",
      "amulet_czarnej_iskry",
      "amulet_straznika_bariery",
      "amulet_starego_obozu",
      "amulet_sniacego",
      "pas_wedrowca",
      "pas_straznika",
      "pas_gladiatora",
      "pas_zahartowany",
      "pas_zelaznego_lancucha",
      "pas_kutego_zelaza",
      "pas_czarnego_zelaza",
      "pas_runicznego_zelaza",
      "pas_mistrza_kopalni",
      "pas_wladcy_bariery",
    ]);
    invGrid.innerHTML = filteredInv
      .map((item) => {
        const wpn = App.getWeaponById(item.itemId);
        const arm = App.getArmorById(item.itemId);
        const rng = App.getRingById(item.itemId);
        const aml = App.getAmuletById(item.itemId);
        const blt = App.getBeltById(item.itemId);
        const mat =
          App.state.gameData && App.state.gameData.items
            ? App.state.gameData.items[item.itemId]
            : null;
        const fishingItem = App._FISHING_ITEMS[item.itemId] || null;
        const cookingDishInfo = App._getCookingDishInfo(item.itemId);
        var _COOKING_QUALITY_NAMES = {
          1: "Zwykła",
          2: "Dobra",
          3: "Wyśmienita",
          4: "Mistrzowska",
        };
        var _COOKING_QUALITY_COLORS = {
          1: "#9a9a8e",
          2: "#4a9eff",
          3: "#a855f7",
          4: "#f59e0b",
        };
        const cookingDishName = cookingDishInfo
          ? cookingDishInfo.recipe.name +
            (cookingDishInfo.quality > 1
              ? " (" + _COOKING_QUALITY_NAMES[cookingDishInfo.quality] + ")"
              : "")
          : null;
        const name = wpn
          ? wpn.name
          : arm
            ? arm.name
            : rng
              ? rng.name
              : aml
                ? aml.name
                : blt
                  ? blt.name
                  : mat
                    ? mat.name
                    : fishingItem
                      ? fishingItem.name
                      : cookingDishName || item.itemId;
        const equippedW = char.equippedWeapon === item.itemId;
        const equippedA = char.equippedArmor === item.itemId;
        const equippedR = char.equippedRing === item.itemId;
        const equippedAm = char.equippedAmulet === item.itemId;
        const equippedBl = char.equippedBelt === item.itemId;
        const isEquipped =
          equippedW || equippedA || equippedR || equippedAm || equippedBl;
        const canEquipWA = !!(wpn || arm);
        const canEquipRing = !!rng;
        const canEquipAmulet = !!aml;
        const canEquipBelt = !!blt;
        const isPotion = !!(
          App.POTION_RECIPES && App.POTION_RECIPES[item.itemId]
        );
        const isCookingDish = !!cookingDishInfo;
        const isScroll = item.itemId === "prastary_zwoj";
        const isNoSell = NOSELL_IDS.has(item.itemId);
        const _wSellBase = wpn
          ? (() => {
              const t = wpn.shopTab || "gold";
              return t === "rep"
                ? wpn.repGold || 0
                : t === "medal"
                  ? wpn.medalGold || 0
                  : wpn.price;
            })()
          : 0;
        const _aSellBase = arm
          ? (() => {
              const t = arm.shopTab || "gold";
              return t === "rep"
                ? arm.repGold || 0
                : t === "medal"
                  ? arm.medalGold || 0
                  : arm.price;
            })()
          : 0;
        const sellPBase = isNoSell
          ? 0
          : wpn
            ? Math.floor(_wSellBase * 0.4)
            : arm
              ? Math.floor(_aSellBase * 0.4)
              : mat
                ? mat.price
                : fishingItem
                  ? fishingItem.sellPrice
                  : 0;
        const sellP =
          sellPBase > 0 && char.skills && char.skills.negocjator
            ? Math.ceil(sellPBase * 1.05)
            : sellPBase;
        const safeId = item.itemId.replace(/[^a-zA-Z0-9]/g, "_");
        const maxQty = item.quantity || 1;
        const bonusLabel =
          rng && rng.damageBonus
            ? '<span class="inv-ring-bonus"> +' +
              rng.damageBonus +
              " dmg</span>"
            : aml && aml.damageBonus
              ? '<span class="inv-ring-bonus"> +' +
                aml.damageBonus +
                " dmg</span>"
              : blt && blt.damageBonus
                ? '<span class="inv-ring-bonus"> +' +
                  blt.damageBonus +
                  " dmg</span>"
                : "";
        var fishingRarityColors = {
          common: "#9a9a8e",
          rare: "#4a9eff",
          epic: "#a855f7",
          legendary: "#f59e0b",
          mythic: "#ef4444",
          junk: "#666",
        };
        var fishingNameColor = fishingItem
          ? fishingRarityColors[fishingItem.rarity] || ""
          : "";
        var cookingNameColor = cookingDishInfo
          ? _COOKING_QUALITY_COLORS[cookingDishInfo.quality] || ""
          : "";
        var displayNameColor = fishingNameColor || cookingNameColor;
        return (
          '<div class="inv-item' +
          (isEquipped ? " equipped" : "") +
          '">' +
          (isEquipped ? '<span class="inv-item-badge">Na sobie</span>' : "") +
          '<div class="inv-item-name"' +
          (displayNameColor ? ' style="color:' + displayNameColor + '"' : "") +
          ">" +
          name +
          bonusLabel +
          "</div>" +
          '<div class="inv-item-qty">x' +
          maxQty +
          "</div>" +
          '<div class="inv-item-actions">' +
          (canEquipWA && !isEquipped
            ? '<button class="btn btn-xs btn-primary" onclick="App.equipItem(\'' +
              item.itemId +
              "')\">Załóż</button>"
            : "") +
          (canEquipRing && !equippedR
            ? '<button class="btn btn-xs btn-primary" onclick="App.equipRing(\'' +
              item.itemId +
              "')\">Załóż</button>"
            : "") +
          (canEquipAmulet && !equippedAm
            ? '<button class="btn btn-xs btn-primary" onclick="App.equipAmulet(\'' +
              item.itemId +
              "')\">Załóż</button>"
            : "") +
          (canEquipBelt && !equippedBl
            ? '<button class="btn btn-xs btn-primary" onclick="App.equipBelt(\'' +
              item.itemId +
              "')\">Załóż</button>"
            : "") +
          (isPotion
            ? '<button class="btn btn-xs btn-primary" onclick="App.usePotion(\'' +
              item.itemId +
              "')\">Użyj</button>"
            : "") +
          (isCookingDish
            ? '<button class="btn btn-xs btn-primary" onclick="App.eatDish(\'' +
              item.itemId +
              "')\">Zjedz</button>"
            : "") +
          (isScroll && char.level < 60
            ? '<button class="btn btn-xs btn-primary" onclick="App.useScroll()">Użyj</button>'
            : "") +
          (isScroll && char.level >= 60
            ? '<span class="inv-scroll-nouse">Tylko poz. &lt;60</span>'
            : "") +
          (!isPotion && !isCookingDish && !isScroll && !isNoSell && sellP > 0
            ? '<input type="number" id="sq-' +
              safeId +
              '" value="1" min="1" max="' +
              maxQty +
              '" style="width:48px;padding:2px 4px;font-size:0.75rem;background:var(--bg2);border:1px solid var(--border);border-radius:3px;color:var(--text);text-align:center">'
            : "") +
          (!isPotion && !isCookingDish && !isScroll && !isNoSell && sellP > 0
            ? '<button class="btn btn-xs btn-secondary" onclick="App.sellItem(\'' +
              item.itemId +
              "')\">Sprzedaj (" +
              sellP +
              " zł/szt)</button>"
            : "") +
          ((isPotion || isScroll) && sellP > 0
            ? '<button class="btn btn-xs btn-secondary" onclick="App.sellItem(\'' +
              item.itemId +
              "')\">Sprzedaj (" +
              sellP +
              " zł)</button>"
            : "") +
          "</div>" +
          "</div>"
        );
      })
      .join("");
  };

  App.todayDateStr = function () {
    return new Date().toLocaleDateString("sv-SE", {
      timeZone: "Europe/Warsaw",
    });
  };

  App.msUntilMidnight = function () {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Warsaw",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    }).formatToParts(new Date());
    var h = parseInt(
      parts.find(function (p) {
        return p.type === "hour";
      }).value,
    );
    var m = parseInt(
      parts.find(function (p) {
        return p.type === "minute";
      }).value,
    );
    var s = parseInt(
      parts.find(function (p) {
        return p.type === "second";
      }).value,
    );
    if (h === 24) h = 0;
    return (86400 - (h * 3600 + m * 60 + s)) * 1000;
  };

  App.fixServerTimestamps = function (char) {
    if (!char) return;
    if (char.serverNow && typeof char.serverNow === "number") {
      var _tsOff = char.serverNow - Date.now();
      if (char.robCooldownUntil) char.robCooldownUntil -= _tsOff;
      if (char.burglaryCooldownUntil) char.burglaryCooldownUntil -= _tsOff;
      if (char.robberyProtectionUntil) char.robberyProtectionUntil -= _tsOff;
      if (char.lastMineLootAt) char.lastMineLootAt -= _tsOff;
      delete char.serverNow;
    }
    var a = char.activity;
    if (a && a.type === "brewing" && typeof a.remainingMs === "number") {
      a.brewEndTime = Date.now() + a.remainingMs;
    }
    if (a && a.type === "cooking" && typeof a.remainingMs === "number") {
      a.cookEndTime = Date.now() + a.remainingMs;
      delete a.remainingMs;
    }
    if (a && a.type === "guard" && typeof a.remainingMs === "number") {
      a.guardEndTime = Date.now() + a.remainingMs;
      a.guardStartTime = a.guardEndTime - (a.guardDurationHours || 1) * 3600000;
    }
    var hp = char.activeEffects && char.activeEffects.hunterPotion;
    if (hp && typeof hp.remainingMs === "number") {
      hp.expiresAt = Date.now() + hp.remainingMs;
    }
    var mp = char.activeEffects && char.activeEffects.minerPotion;
    if (mp && typeof mp.remainingMs === "number") {
      mp.expiresAt = Date.now() + mp.remainingMs;
    }
    var fp = char.activeEffects && char.activeEffects.foragingPotion;
    if (fp && typeof fp.remainingMs === "number") {
      fp.expiresAt = Date.now() + fp.remainingMs;
    }
    var msp = char.activeEffects && char.activeEffects.monsterSlayerPotion;
    if (msp && typeof msp.remainingMs === "number") {
      msp.expiresAt = Date.now() + msp.remainingMs;
    }
    var bp = char.activeEffects && char.activeEffects.beliarPrayer;
    if (bp && typeof bp.remainingMs === "number") {
      bp.expiresAt = Date.now() + bp.remainingMs;
    }
    var ipr = char.activeEffects && char.activeEffects.innosPrayer;
    if (ipr && typeof ipr.remainingMs === "number") {
      ipr.expiresAt = Date.now() + ipr.remainingMs;
    }
    var rlb = char.activeEffects && char.activeEffects.redLanternBuff;
    if (rlb && typeof rlb.remainingMs === "number") {
      rlb.expiresAt = Date.now() + rlb.remainingMs;
    }
    var as = char.arenaState;
    if (as && as.serverNow) {
      var _arenaOff = as.serverNow - Date.now();
      if (as.active && as.nextBattleAt) {
        var arenaRemaining = as.nextBattleAt - as.serverNow;
        as.nextBattleAt = Date.now() + Math.max(0, arenaRemaining);
      }
      if (as.cooldownUntil) as.cooldownUntil -= _arenaOff;
      delete as.serverNow;
    }
    if (a && a.type === "fishing" && typeof a.nextCastIn === "number") {
      App.state._fishingNextCastAt = Date.now() + a.nextCastIn;
    }
  };

  App.DAILY_REWARDS_POOL = [
    { label: "50 złota", icon: "💰" },
    { label: "100 złota", icon: "💰" },
    { label: "250 złota", icon: "💰" },
    { label: "500 złota", icon: "💰" },
    { label: "1000 złota", icon: "💰" },
    { label: "1× Mikstura Łowcy", icon: "⚔" },
    { label: "1× Mikstura Wartownika", icon: "🛡" },
    { label: "1× Mikstura Wzrostu", icon: "🌿" },
    { label: "1× Mikstura Kopacza", icon: "⛏" },
    { label: "5× Nasiona bagiennego ziela", icon: "🌱" },
    { label: "5× Nasiona jagód", icon: "🌱" },
    { label: "5× Nasiona czarnego ziela", icon: "🌱" },
    { label: "3× Czarne ziele", icon: "🍃" },
    { label: "3× Jagoda", icon: "🍃" },
    { label: "3× Bagienne ziele", icon: "🍃" },
    { label: "5× Bryłka rudy", icon: "⛏" },
    { label: "5× Bryłka siarki", icon: "⛏" },
    { label: "5× Bryłka węgla", icon: "⛏" },
    { label: "5× Bryłka złota", icon: "⛏" },
  ];

  App.renderDailyReward = function () {
    var container = document.getElementById("daily-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) return;
    var canClaim = !!char.dailyRewardAvailable;
    var poolHtml = App.DAILY_REWARDS_POOL.map(function (r) {
      return '<span class="dr-pool-item">' + r.icon + " " + r.label + "</span>";
    }).join("");
    var btnHtml = canClaim
      ? '<button class="btn dr-claim-btn" onclick="App.claimDailyReward()">✨ Odbierz nagrodę dzienną</button>'
      : '<button class="btn dr-claim-btn dr-claim-disabled" disabled>✨ Odbierz nagrodę dzienną</button>' +
        '<div class="dr-countdown">Następna nagroda o północy: <strong id="dr-timer">' +
        App.formatDuration(App.msUntilMidnight()) +
        "</strong></div>";
    container.innerHTML =
      '<div class="daily-reward-box">' +
      '<div class="dr-chest' +
      (canClaim ? "" : " dr-chest-done") +
      '">🎁</div>' +
      '<div class="dr-title">Nagroda dzienna</div>' +
      '<div class="dr-subtitle">Wracaj każdego dnia po nagrodę!<br>Losuj jedną z ' +
      App.DAILY_REWARDS_POOL.length +
      " możliwych nagród.</div>" +
      btnHtml +
      '<div class="dr-pool-wrap"><div class="dr-pool-label">Pula nagród:</div><div class="dr-pool">' +
      poolHtml +
      "</div></div>" +
      "</div>";
  };

  App.claimDailyReward = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/daily-reward", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      }
      if (App.state.character) App.state.character.dailyRewardAvailable = false;
      App.updateCharacterUI(App.state.character);
      App.renderDailyReward();
      App.showNotification(
        "Odebrano nagrodę: " + data.reward.label + "!",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderOptions = function () {
    var container = document.getElementById("options-container");
    if (!container) return;
    var monsterMode = App.getMonsterMode();
    var char = App.state.character;
    var login = char ? char.login || "" : "";
    var nameChangeUsed = char ? !!char.nameChangeUsed : false;
    container.innerHTML =
      '<div class="panel-box"><div class="panel-box-body">' +
      '<div class="options-group">' +
      '<div class="options-group-title">Konto</div>' +
      '<div class="option-row" style="align-items:center">' +
      '<div class="option-info">' +
      '<div class="option-name">Login konta</div>' +
      '<div class="option-desc">Twój login używany do logowania. Nie jest widoczny dla innych graczy.</div>' +
      "</div>" +
      "<span style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.9rem;white-space:nowrap\">" +
      esc(login) +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="options-group" style="margin-top:16px">' +
      '<div class="options-group-title">Zmiana hasła</div>' +
      '<div class="option-desc" style="margin-bottom:10px">Możesz zmienić hasło do swojego konta w dowolnym momencie.</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;max-width:320px">' +
      '<input type="password" id="opt-cur-pass" placeholder="Obecne hasło" autocomplete="current-password" style="background:var(--bg3);border:1px solid var(--border);border-radius:3px;color:var(--text);padding:8px 12px;font-size:0.85rem">' +
      '<input type="password" id="opt-new-pass" placeholder="Nowe hasło (min 6 znaków)" autocomplete="new-password" style="background:var(--bg3);border:1px solid var(--border);border-radius:3px;color:var(--text);padding:8px 12px;font-size:0.85rem">' +
      '<input type="password" id="opt-new-pass2" placeholder="Powtórz nowe hasło" autocomplete="new-password" style="background:var(--bg3);border:1px solid var(--border);border-radius:3px;color:var(--text);padding:8px 12px;font-size:0.85rem">' +
      '<button class="btn btn-secondary btn-sm" onclick="App.changePassword()" style="width:auto;align-self:flex-start">Zmień hasło</button>' +
      '<div id="opt-pass-msg" style="font-size:0.8rem;min-height:18px"></div>' +
      "</div>" +
      "</div>" +
      '<div class="options-group" style="margin-top:16px">' +
      '<div class="options-group-title">Zmiana nazwy postaci</div>' +
      (nameChangeUsed
        ? '<div class="option-desc" style="color:var(--text3)">Jednorazowa zmiana nicku postaci została już wykorzystana.</div>'
        : '<div class="option-desc" style="margin-bottom:10px">Możesz <strong>jednorazowo</strong> zmienić nazwę swojej postaci. Zmiana jest nieodwracalna — zastanów się dobrze. Zmienia się wyłącznie nazwa postaci, nie login konta.</div>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:400px">' +
          '<input type="text" id="opt-new-name" placeholder="Nowa nazwa postaci" maxlength="25" autocomplete="off" style="flex:1;min-width:150px;background:var(--bg3);border:1px solid var(--border);border-radius:3px;color:var(--text);padding:8px 12px;font-size:0.85rem">' +
          '<button class="btn btn-danger btn-sm" onclick="App.changeName()" style="width:auto;white-space:nowrap">Zmień nick (jednorazowo)</button>' +
          "</div>" +
          '<div id="opt-name-msg" style="font-size:0.8rem;min-height:18px;margin-top:6px"></div>') +
      "</div>" +
      '<div class="options-group" style="margin-top:16px">' +
      '<div class="options-group-title">Opcje gry</div>' +
      '<div class="option-row">' +
      '<div class="option-info">' +
      '<div class="option-name">Grafiki potworów</div>' +
      '<div class="option-desc">Nowe grafiki autorstwa: Medicine</div>' +
      "</div>" +
      (function () {
        var modes = [
          ["classic", "Klasyczne"],
          ["animated", "Animowane"],
          ["new", "Nowe"],
        ];
        return (
          '<div style="display:flex;gap:4px;flex-shrink:0">' +
          modes
            .map(function (m) {
              var active = monsterMode === m[0];
              return (
                '<button data-monster-mode="' +
                m[0] +
                '" onclick="App.setMonsterMode(\'' +
                m[0] +
                '\')" style="padding:4px 10px;font-size:0.78rem;cursor:pointer;border-radius:20px;border:1px solid ' +
                (active ? "var(--gold)" : "var(--border)") +
                ";background:" +
                (active ? "rgba(200,160,60,0.12)" : "transparent") +
                ";color:" +
                (active ? "var(--gold)" : "var(--text3)") +
                ';outline:none;white-space:nowrap">' +
                m[1] +
                "</button>"
              );
            })
            .join("") +
          "</div>"
        );
      })() +
      "</div>" +
      (function () {
        var stickyOn = App.getStickyHeader();
        return (
          '<div class="option-row" style="margin-top:10px">' +
          '<div class="option-info">' +
          '<div class="option-name">Sticky nagłówek</div>' +
          '<div class="option-desc">Nagłówek z timerami i statystykami pozostaje widoczny podczas przewijania strony.</div>' +
          "</div>" +
          '<button id="opt-sticky-header-btn" onclick="App.setStickyHeader(!App.getStickyHeader())" style="padding:4px 14px;font-size:0.78rem;cursor:pointer;border-radius:20px;border:1px solid ' +
          (stickyOn ? "var(--gold)" : "var(--border)") +
          ";background:" +
          (stickyOn ? "rgba(200,160,60,0.12)" : "transparent") +
          ";color:" +
          (stickyOn ? "var(--gold)" : "var(--text3)") +
          ';outline:none;white-space:nowrap;flex-shrink:0">' +
          (stickyOn ? "Włączony" : "Wyłączony") +
          "</button>" +
          "</div>"
        );
      })() +
      (function () {
        var defTab = App.getDefaultBagTab();
        var tabDefs = [
          ["ekwipunek", "Ekwipunek"],
          ["mikstury", "Mikstury"],
          ["surowce", "Surowce"],
          ["rosliny", "Rośliny"],
          ["trofea", "Trofea"],
          ["wedkarstwo", "Wędkarstwo"],
          ["gotowanie", "Gotowanie"],
          ["inne", "Inne"],
        ];
        return (
          '<div class="option-row" style="margin-top:10px;flex-wrap:wrap;gap:8px">' +
          '<div class="option-info">' +
          '<div class="option-name">Domyślna zakładka plecaka</div>' +
          '<div class="option-desc">Zakładka otwierana domyślnie po wejściu do plecaka. Zapamiętywana na tym urządzeniu.</div>' +
          "</div>" +
          '<div style="display:flex;gap:4px;flex-wrap:wrap;flex-shrink:0">' +
          tabDefs
            .map(function (t) {
              var active = defTab === t[0];
              return (
                "<button onclick=\"App.setDefaultBagTab('" +
                t[0] +
                '\')" style="padding:4px 10px;font-size:0.78rem;cursor:pointer;border-radius:20px;border:1px solid ' +
                (active ? "var(--gold)" : "var(--border)") +
                ";background:" +
                (active ? "rgba(200,160,60,0.12)" : "transparent") +
                ";color:" +
                (active ? "var(--gold)" : "var(--text3)") +
                ';outline:none;white-space:nowrap">' +
                t[1] +
                "</button>"
              );
            })
            .join("") +
          "</div>" +
          "</div>"
        );
      })() +
      "</div>" +
      (function () {
        var lines = App.getChatLines();
        return (
          '<div class="options-group" style="margin-top:16px">' +
          '<div class="options-group-title">Opcje chatu</div>' +
          '<div class="option-row">' +
          '<div class="option-info">' +
          '<div class="option-name">Liczba linii czatu</div>' +
          '<div class="option-desc">Wysokość okna czatu karczmy. Ustawienie jest zapamiętywane na tym urządzeniu.</div>' +
          "</div>" +
          '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0">' +
          '<input type="range" class="music-vol-slider" style="width:120px" min="5" max="30" value="' +
          lines +
          '" oninput="App.setChatLines(this.value)">' +
          '<span id="chat-lines-label" class="music-vol-pct" style="min-width:44px;text-align:right">' +
          lines +
          " linii</span>" +
          "</div>" +
          "</div>" +
          "</div>"
        );
      })() +
      (function () {
        var _sv = localStorage.getItem("mg_music_vol");
        var vol = Math.round(
          (_sv !== null && !isNaN(parseFloat(_sv)) ? parseFloat(_sv) : 0.2) *
            100,
        );
        var playing = App.music.isPlaying();
        return (
          '<div class="options-group" style="margin-top:16px">' +
          '<div class="options-group-title">Muzyka</div>' +
          '<div class="option-desc" style="margin-bottom:12px">Muzyka w tle — Wyspa Khorinis. Zmiana głośności jest zapamiętywana.</div>' +
          '<div class="music-controls">' +
          '<button id="music-play-btn" class="btn btn-secondary btn-sm music-btn" onclick="App.music.isPlaying() ? App.music.pause() : App.music.play()">' +
          (playing ? "⏸ Pauza" : "▶ Odtwórz") +
          "</button>" +
          '<button class="btn btn-secondary btn-sm music-btn" onclick="App.music.stop()">⏹ Stop</button>' +
          "</div>" +
          '<div class="music-vol-row">' +
          '<span class="music-vol-label-txt">Głośność</span>' +
          '<input type="range" id="music-vol-slider" class="music-vol-slider" min="0" max="100" value="' +
          vol +
          '" oninput="App.music.setVolume(this.value/100)">' +
          '<span id="music-vol-label" class="music-vol-pct">' +
          vol +
          "%</span>" +
          "</div>" +
          "</div>"
        );
      })() +
      (function () {
        var sfxVol = Math.round(App.sounds.getVolume() * 100);
        var achVol = Math.round(App.sounds.getAchVolume() * 100);
        return (
          '<div class="options-group" style="margin-top:16px">' +
          '<div class="options-group-title">Głośność dźwięków w grze</div>' +
          '<div class="option-desc" style="margin-bottom:12px">Dźwięki powiadomień: gotowość aktywności, pojawienie się monstrum, wezwanie do walki itp. Ustawienie jest zapamiętywane na tym urządzeniu.</div>' +
          '<div class="music-vol-row">' +
          '<span class="music-vol-label-txt">Głośność</span>' +
          '<input type="range" id="sfx-vol-slider" class="music-vol-slider" min="0" max="100" value="' +
          sfxVol +
          "\" oninput=\"App.sounds.setVolume(this.value/100);document.getElementById('sfx-vol-label').textContent=this.value+'%'\">" +
          '<span id="sfx-vol-label" class="music-vol-pct">' +
          sfxVol +
          "%</span>" +
          '<button class="btn btn-secondary btn-sm music-btn" onclick="App.sounds.playTest()" style="margin-left:8px;white-space:nowrap">Testuj dźwięk</button>' +
          "</div>" +
          "</div>" +
          '<div class="options-group" style="margin-top:16px">' +
          '<div class="options-group-title">Głośność dźwięku osiągnięć</div>' +
          '<div class="option-desc" style="margin-bottom:12px">Dźwięk odtwarzany przy odblokowaniu osiągnięcia. Niezależny od pozostałych dźwięków gry.</div>' +
          '<div class="music-vol-row">' +
          '<span class="music-vol-label-txt">Głośność</span>' +
          '<input type="range" id="ach-vol-slider" class="music-vol-slider" min="0" max="100" value="' +
          achVol +
          "\" oninput=\"App.sounds.setAchVolume(this.value/100);document.getElementById('ach-vol-label').textContent=this.value+'%'\">" +
          '<span id="ach-vol-label" class="music-vol-pct">' +
          achVol +
          "%</span>" +
          '<button class="btn btn-secondary btn-sm music-btn" onclick="App.sounds.playAchievementTest()" style="margin-left:8px;white-space:nowrap">Testuj dźwięk</button>' +
          "</div>" +
          "</div>"
        );
      })() +
      App._renderBlacklistSection() +
      "</div></div>";
  };

  App._renderBlacklistSection = function () {
    var bl = App.state.blacklist || [];
    var listHtml =
      bl.length === 0
        ? '<div style="color:var(--text3);font-size:0.82rem;padding:6px 0">Lista jest pusta.</div>'
        : bl
            .map(function (name) {
              return (
                '<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:var(--bg3);border-radius:3px;margin-bottom:4px">' +
                "<span style=\"font-family:'Cinzel',serif;font-size:0.85rem;color:var(--text)\">" +
                esc(name) +
                "</span>" +
                '<button class="btn btn-danger btn-sm" onclick=\'App.blacklistRemove(' +
                JSON.stringify(name) +
                ')\' style="padding:2px 10px;font-size:0.78rem">Usuń</button>' +
                "</div>"
              );
            })
            .join("");
    return (
      '<div class="options-group" style="margin-top:16px">' +
      '<div class="options-group-title">Czarna lista</div>' +
      '<div class="option-desc" style="margin-bottom:10px">Wiadomości graczy z czarnej listy nie będą wyświetlane na czacie (wiadomości, rzuty kością, emotki).</div>' +
      '<div style="display:flex;gap:8px;align-items:center;max-width:400px;margin-bottom:8px">' +
      '<input type="text" id="blacklist-name-input" placeholder="Nazwa postaci" maxlength="25" autocomplete="off" style="flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:3px;color:var(--text);padding:8px 12px;font-size:0.85rem" onkeydown="if(event.key===\'Enter\')App.blacklistAdd()">' +
      '<button class="btn btn-secondary btn-sm" onclick="App.blacklistAdd()" style="white-space:nowrap">Dodaj</button>' +
      "</div>" +
      '<div id="blacklist-msg" style="font-size:0.8rem;min-height:18px;margin-bottom:8px"></div>' +
      '<div id="blacklist-list">' +
      listHtml +
      "</div>" +
      "</div>"
    );
  };

  App._applyBlacklistToChat = function (charName) {
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) return;
    var lc = charName.toLowerCase();
    var removed = 0;
    var lines = chatEl.querySelectorAll(".tav-msg-line");
    lines.forEach(function (line) {
      var nameEl = line.querySelector(".tav-name");
      if (nameEl && nameEl.textContent.toLowerCase() === lc) {
        line.remove();
        removed++;
        return;
      }
      var diceEl = line.querySelector(".tav-dice-name");
      if (diceEl && diceEl.textContent.toLowerCase() === lc) {
        line.remove();
        removed++;
        return;
      }
      var wEl = line.querySelector("[data-whisper-name]");
      if (
        wEl &&
        wEl.dataset.whisperName &&
        wEl.dataset.whisperName.toLowerCase() === lc
      ) {
        if (line.textContent.indexOf("→ Ty") !== -1) {
          line.remove();
          removed++;
        }
      }
    });
    if (removed > 0 && chatEl.querySelectorAll(".tav-msg-line").length === 0) {
      chatEl.innerHTML =
        '<div style="color:var(--text3);font-size:0.8rem;padding:6px 0">Brak wiadomości.</div>';
    }
  };

  App._updateBlacklistList = function () {
    var listEl = document.getElementById("blacklist-list");
    if (!listEl) return;
    var bl = App.state.blacklist || [];
    if (bl.length === 0) {
      listEl.innerHTML =
        '<div style="color:var(--text3);font-size:0.82rem;padding:6px 0">Lista jest pusta.</div>';
      return;
    }
    listEl.innerHTML = bl
      .map(function (name) {
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:var(--bg3);border-radius:3px;margin-bottom:4px">' +
          "<span style=\"font-family:'Cinzel',serif;font-size:0.85rem;color:var(--text)\">" +
          esc(name) +
          "</span>" +
          '<button class="btn btn-danger btn-sm" onclick=\'App.blacklistRemove(' +
          JSON.stringify(name) +
          ')\' style="padding:2px 10px;font-size:0.78rem">Usuń</button>' +
          "</div>"
        );
      })
      .join("");
  };

  App.blacklistAdd = async function () {
    var inp = document.getElementById("blacklist-name-input");
    var msgEl = document.getElementById("blacklist-msg");
    if (!inp || !msgEl) return;
    var charName = inp.value.trim();
    msgEl.style.color = "var(--red2)";
    if (!charName) {
      msgEl.textContent = "Podaj nazwę postaci.";
      return;
    }
    var token = localStorage.getItem("mg_token");
    var addedName = null;
    try {
      var res = await fetch("/api/game/blacklist/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ charName: charName }),
      });
      var data = await res.json();
      if (!res.ok) {
        msgEl.textContent = data.error || "Błąd.";
        return;
      }
      App.state.blacklist = data.blacklist;
      addedName = data.blacklist[data.blacklist.length - 1];
      inp.value = "";
      msgEl.style.color = "var(--green2)";
      msgEl.textContent = "Dodano do czarnej listy.";
      App._updateBlacklistList();
    } catch (e) {
      msgEl.textContent = "Błąd połączenia.";
    }
    if (addedName) App._applyBlacklistToChat(addedName);
  };

  App.blacklistRemove = async function (charName) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/blacklist/remove", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ charName: charName }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd podczas usuwania.", "error");
        return;
      }
      App.state.blacklist = data.blacklist;
      App._updateBlacklistList();
      if (App.state.currentChatChannel === "general")
        App.renderTavernMessages();
      else App.renderActiveChatMessages();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.changePassword = async function () {
    var cur = document.getElementById("opt-cur-pass");
    var np = document.getElementById("opt-new-pass");
    var np2 = document.getElementById("opt-new-pass2");
    var msg = document.getElementById("opt-pass-msg");
    if (!cur || !np || !np2 || !msg) return;
    msg.style.color = "var(--red2)";
    if (!cur.value) {
      msg.textContent = "Podaj obecne hasło.";
      return;
    }
    if (np.value.length < 6) {
      msg.textContent = "Nowe hasło musi mieć min 6 znaków.";
      return;
    }
    if (np.value !== np2.value) {
      msg.textContent = "Hasła nie są identyczne.";
      return;
    }
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          currentPassword: cur.value,
          newPassword: np.value,
        }),
      });
      var data = await res.json();
      if (!res.ok) {
        msg.textContent = data.error || "Błąd.";
        return;
      }
      msg.style.color = "var(--green2)";
      msg.textContent = "Hasło zmienione pomyślnie.";
      cur.value = "";
      np.value = "";
      np2.value = "";
    } catch (e) {
      msg.textContent = "Błąd połączenia.";
    }
  };

  App.changeName = async function () {
    var inp = document.getElementById("opt-new-name");
    var msg = document.getElementById("opt-name-msg");
    if (!inp || !msg) return;
    msg.style.color = "var(--red2)";
    var newName = inp.value.trim();
    if (!newName) {
      msg.textContent = "Podaj nową nazwę.";
      return;
    }
    if (
      !confirm(
        'Czy na pewno chcesz zmienić nick postaci na "' +
          newName +
          '"? Ta operacja jest jednorazowa i nieodwracalna.',
      )
    )
      return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/change-name", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ name: newName }),
      });
      var data = await res.json();
      if (!res.ok) {
        msg.textContent = data.error || "Błąd.";
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.showNotification("Nick postaci zmieniony na: " + newName, "success");
      App.renderOptions();
    } catch (e) {
      msg.textContent = "Błąd połączenia.";
    }
  };

  App.getWeaponById = function (id) {
    if (!App.state.gameData || !App.state.gameData.weapons) return null;
    return App.state.gameData.weapons.find((w) => w.id === id) || null;
  };

  App.getArmorById = function (id) {
    if (!App.state.gameData || !App.state.gameData.armors) return null;
    return App.state.gameData.armors.find((a) => a.id === id) || null;
  };

  App.getRingById = function (id) {
    if (!App.state.gameData || !App.state.gameData.rings) return null;
    return App.state.gameData.rings.find((r) => r.id === id) || null;
  };

  App.getAmuletById = function (id) {
    if (!App.state.gameData || !App.state.gameData.amulets) return null;
    return App.state.gameData.amulets.find((a) => a.id === id) || null;
  };

  App.getBeltById = function (id) {
    if (!App.state.gameData || !App.state.gameData.belts) return null;
    return App.state.gameData.belts.find((b) => b.id === id) || null;
  };

  App.equipItem = async function (itemId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/equip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Założono przedmiot.", "success");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.unequipItem = async function (type) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/unequip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Zdjęto przedmiot.", "default");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.equipRing = async function (itemId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/equip-ring", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Założono pierścień.", "success");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.unequipRing = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/unequip-ring", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Zdjęto pierścień.", "default");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.equipAmulet = async function (itemId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/equip-amulet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Założono amulet.", "success");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.unequipAmulet = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/unequip-amulet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Zdjęto amulet.", "default");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.equipBelt = async function (itemId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/equip-belt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Założono pas.", "success");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.unequipBelt = async function () {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/unequip-belt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification("Zdjęto pas.", "default");
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.sellItem = async function (itemId) {
    const char = App.state.character;
    if (!char) return;
    const safeId = itemId.replace(/[^a-zA-Z0-9]/g, "_");
    const inputEl = document.getElementById("sq-" + safeId);
    const invItem = (char.inventory || []).find((x) => x.itemId === itemId);
    if (!invItem) return;
    const maxQty = invItem.quantity || 1;
    let qty = inputEl
      ? Math.max(1, Math.min(parseInt(inputEl.value) || 1, maxQty))
      : 1;
    const wpn = App.getWeaponById(itemId);
    const arm = App.getArmorById(itemId);
    const mat =
      App.state.gameData && App.state.gameData.items
        ? App.state.gameData.items[itemId]
        : null;
    const fishingItem = App._FISHING_ITEMS
      ? App._FISHING_ITEMS[itemId] || null
      : null;
    const name = wpn
      ? wpn.name
      : arm
        ? arm.name
        : mat
          ? mat.name
          : fishingItem
            ? fishingItem.name
            : itemId;
    const _wt = wpn ? wpn.shopTab || "gold" : null;
    const _at = arm ? arm.shopTab || "gold" : null;
    const sellPBase2 = wpn
      ? _wt === "rep"
        ? wpn.repGold || 0
        : _wt === "medal"
          ? wpn.medalGold || 0
          : wpn.price
      : arm
        ? _at === "rep"
          ? arm.repGold || 0
          : _at === "medal"
            ? arm.medalGold || 0
            : arm.price
        : mat
          ? mat.price
          : fishingItem
            ? fishingItem.sellPrice
            : 0;
    const sellP = wpn || arm ? Math.floor(sellPBase2 * 0.4) : sellPBase2;
    const total = sellP * qty;
    if (
      !(await App.showConfirmAsync(
        "Sprzedaj przedmiot",
        "Czy na pewno chcesz sprzedać " +
          qty +
          "x " +
          name +
          " za " +
          total +
          " złota?",
      ))
    )
      return;
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/shop/sell", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId, quantity: qty }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        App.syncCharacter();
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      App.showNotification(
        "Sprzedano za " + (data.earned || 0) + " złota.",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderTitles = function () {
    var socket = App.state.socket;
    if (socket) socket.emit("titles_get");
    App._renderTitlesUI();
  };

  App._renderTitlesUI = function () {
    var container = document.getElementById("titles-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div style="color:var(--text3)">Brak danych postaci.</div>';
      return;
    }
    if (!App.state.titlesData) {
      container.innerHTML =
        '<div style="color:var(--text3);padding:16px">Ładowanie…</div>';
      return;
    }
    var td = App.state.titlesData;
    var equipped1 = char.equippedTitle || null;
    var equipped2 = char.equippedTitle2 || null;
    var unlocked = td.unlocked || [];
    var all = td.all || [];
    var now = Date.now();
    var cd1 = Math.max(
      0,
      Math.ceil(((App.state._titleCooldownExpiry || 0) - now) / 1000),
    );
    var cd2 = Math.max(
      0,
      Math.ceil(((App.state._titleCooldownExpiry2 || 0) - now) / 1000),
    );

    var CATEGORIES = [
      { label: "☕ Gothiczek.pl", ids: ["wspirajacy"] },
      {
        label: "⛏ Tytuły górnicze",
        ids: ["kopacz", "kret", "szkodnik", "nadzorca_kopalni"],
      },
      {
        label: "⚔ Tytuły poziomowe",
        ids: ["bezimienny", "cien", "straznik", "magnat"],
      },
      {
        label: "🏟 Tytuły areny",
        ids: ["nowicjusz", "straznik_swiatynny", "guru"],
      },
      {
        label: "✨ Tytuły umiejętności",
        ids: ["adept", "uczony", "mag_ognia", "arcymag_ognia"],
      },
      {
        label: "👥 Tytuły wybrane przez społeczność",
        ids: ["cwel", "gej", "wrzod", "piecowy"],
      },
      {
        label: "🏕 Tytuły obozowe — Obóz na Bagnie",
        ids: ["swir_z_sekty", "zbud_sie", "wyznawca_sniacego"],
      },
      {
        label: "🏕 Tytuły obozowe — Nowy Obóz",
        ids: ["zbieracz", "ryzowy_ksiaze", "mag_wody"],
      },
      {
        label: "🏕 Tytuły obozowe — Stary Obóz",
        ids: ["gosc_spod_bramy", "in_extremo", "gomez"],
      },
      {
        label: "🍃 Tytuły zielarskie",
        ids: [
          "zbieracz_ziel",
          "znawca_ziol",
          "tropiciel_roslin",
          "zielarz",
          "starszy_zielarz",
          "mistrz_ziol",
          "wielki_zielarz",
          "arcymistrz_zb",
          "legendarny_zielarz",
          "bog_zielarstwa",
        ],
      },
      {
        label: "🗺 Tytuły z wypraw",
        ids: ["szabrownik", "odkrywca", "poszukiwacz_przygod", "niestrudzony"],
      },
      {
        label: "🎣 Tytuły wędkarskie",
        ids: [
          "poczatkujacy_wedkarz",
          "wedkarz_title",
          "lowca_glebin",
          "mistrz_sieci",
          "pan_jezior",
          "pogromca_glebin",
          "legenda_wod",
        ],
      },
      {
        label: "🍳 Tytuły kucharskie",
        ids: [
          "pachołek_kucharski",
          "obozowy_kucharz",
          "mistrz_patelni",
          "krytyk_kulinarny",
          "szef_kuchni",
          "smakosz",
          "karczmarz",
        ],
      },
    ];

    var REQ_LABELS = {
      kopacz: "Wydobycie Poz. 10",
      kret: "Wydobycie Poz. 20",
      szkodnik: "Wydobycie Poz. 30",
      nadzorca_kopalni: "Wydobycie Poz. 40",
      bezimienny: "Postać Poz. 20",
      cien: "Postać Poz. 50",
      straznik: "Postać Poz. 80",
      magnat: "Postać Poz. 100",
      nowicjusz: "Siła areny > 100",
      straznik_swiatynny: "Siła areny > 300",
      guru: "Siła areny > 600",
      adept: "2 nauczone umiejętności",
      uczony: "4 nauczone umiejętności",
      mag_ognia: "6 nauczonych umiejętności",
      arcymag_ognia: "8 nauczonych umiejętności",
      cwel: "Dostępny dla każdego",
      gej: "Dostępny dla każdego",
      wrzod: "Dostępny dla każdego",
      piecowy: "Dostępny dla każdego",
      swir_z_sekty: "10 Rep. — Obóz na Bagnie",
      zbud_sie: "25 Rep. — Obóz na Bagnie",
      wyznawca_sniacego: "50 Rep. — Obóz na Bagnie",
      zbieracz: "10 Rep. — Nowy Obóz",
      ryzowy_ksiaze: "25 Rep. — Nowy Obóz",
      mag_wody: "50 Rep. — Nowy Obóz",
      gosc_spod_bramy: "10 Rep. — Stary Obóz",
      in_extremo: "25 Rep. — Stary Obóz",
      gomez: "50 Rep. — Stary Obóz",
      zbieracz_ziel: "Zbieractwo Poz. 1",
      znawca_ziol: "Zbieractwo Poz. 2",
      tropiciel_roslin: "Zbieractwo Poz. 3",
      zielarz: "Zbieractwo Poz. 4",
      starszy_zielarz: "Zbieractwo Poz. 5",
      mistrz_ziol: "Zbieractwo Poz. 6",
      wielki_zielarz: "Zbieractwo Poz. 7",
      arcymistrz_zb: "Zbieractwo Poz. 8",
      legendarny_zielarz: "Zbieractwo Poz. 9",
      bog_zielarstwa: "Zbieractwo Poz. 10",
      wspirajacy: "Nagroda za wsparcie serwera",
      szabrownik: "15 ukończonych wypraw",
      odkrywca: "30 ukończonych wypraw",
      poszukiwacz_przygod: "60 ukończonych wypraw",
      niestrudzony: "100 ukończonych wypraw",
      poczatkujacy_wedkarz: "Wędkarstwo Poz. 10",
      wedkarz_title: "Wędkarstwo Poz. 25",
      lowca_glebin: "Wędkarstwo Poz. 50",
      mistrz_sieci: "Wędkarstwo Poz. 75",
      pan_jezior: "Wędkarstwo Poz. 100",
      pogromca_glebin: "Wędkarstwo Poz. 150",
      legenda_wod: "Wędkarstwo Poz. 200",
      pachołek_kucharski: "Gotowanie Poz. 10",
      obozowy_kucharz: "Gotowanie Poz. 25",
      mistrz_patelni: "Gotowanie Poz. 50",
      krytyk_kulinarny: "Gotowanie Poz. 75",
      szef_kuchni: "Gotowanie Poz. 100",
      smakosz: "Gotowanie Poz. 150",
      karczmarz: "Gotowanie Poz. 200",
    };

    function slotBar(slot, equippedId, cd) {
      var name = equippedId ? _getTitleNameClient(all, equippedId) : null;
      var cdHtml =
        cd > 0
          ? ' <span style="font-size:0.75rem;color:var(--text3)">⏳ ' +
            cd +
            "s</span>"
          : "";
      return (
        '<div class="titles-slot-bar">' +
        '<span class="titles-slot-label">Slot ' +
        slot +
        ":</span> " +
        (name
          ? '<span class="titles-equipped-name">' +
            esc(name) +
            '</span> <button class="btn btn-secondary titles-remove-btn" onclick="App.doSetTitle(null,' +
            slot +
            ')" ' +
            (cd > 0 ? "disabled" : "") +
            ">Zdejmij</button>"
          : '<span style="color:var(--text3)">brak</span>') +
        cdHtml +
        "</div>"
      );
    }

    var equippedHtml =
      '<div class="titles-equipped-bar">' +
      slotBar(1, equipped1, cd1) +
      slotBar(2, equipped2, cd2) +
      "</div>";

    var categoriesHtml = CATEGORIES.map(function (cat) {
      var rows = cat.ids
        .map(function (tid) {
          var tDef = all.find(function (x) {
            return x.id === tid;
          });
          if (!tDef) return "";
          var isUnlocked = unlocked.indexOf(tid) !== -1;
          var inSlot1 = equipped1 === tid;
          var inSlot2 = equipped2 === tid;
          var isEquipped = inSlot1 || inSlot2;
          var rowClass = isEquipped
            ? "titles-row titles-row-equipped"
            : isUnlocked
              ? "titles-row titles-row-unlocked"
              : "titles-row titles-row-locked";
          var slotBadges = "";
          if (inSlot1)
            slotBadges +=
              '<span class="titles-status titles-status-equipped">✓ Slot 1</span> ';
          if (inSlot2)
            slotBadges +=
              '<span class="titles-status titles-status-equipped">✓ Slot 2</span> ';
          var statusHtml = isEquipped
            ? slotBadges
            : isUnlocked
              ? '<span class="titles-status titles-status-unlocked">Odblokowany</span>'
              : '<span class="titles-status titles-status-locked">🔒 ' +
                (REQ_LABELS[tid] || "") +
                "</span>";
          var btns = "";
          if (isUnlocked) {
            if (!inSlot1)
              btns +=
                '<button class="btn btn-primary titles-select-btn" onclick="App.doSetTitle(\'' +
                tid +
                "',1)\" " +
                (cd1 > 0 ? "disabled" : "") +
                ">Wybierz 1</button> ";
            if (!inSlot2)
              btns +=
                '<button class="btn btn-secondary titles-select-btn" onclick="App.doSetTitle(\'' +
                tid +
                "',2)\" " +
                (cd2 > 0 ? "disabled" : "") +
                ">Wybierz 2</button>";
          }
          return (
            '<div class="' +
            rowClass +
            '">' +
            '<div class="titles-row-name">' +
            esc(tDef.name) +
            "</div>" +
            '<div class="titles-row-req">' +
            statusHtml +
            "</div>" +
            (btns ? '<div class="titles-row-btns">' + btns + "</div>" : "") +
            "</div>"
          );
        })
        .join("");
      return (
        '<div class="titles-category"><div class="titles-category-label">' +
        cat.label +
        "</div>" +
        rows +
        "</div>"
      );
    }).join("");

    container.innerHTML =
      equippedHtml + '<div class="titles-list">' + categoriesHtml + "</div>";

    var nextCd = Math.min(cd1 > 0 ? cd1 : Infinity, cd2 > 0 ? cd2 : Infinity);
    if (nextCd !== Infinity) {
      if (App.state._titleCooldownTimer)
        clearTimeout(App.state._titleCooldownTimer);
      App.state._titleCooldownTimer = setTimeout(
        function () {
          if (App.state.currentSection === "titles") App._renderTitlesUI();
        },
        nextCd * 1000 + 100,
      );
    }
  };

  function _getTitleNameClient(all, titleId) {
    var t = (all || []).find(function (x) {
      return x.id === titleId;
    });
    return t ? t.name : titleId;
  }

  App.doSetTitle = function (titleId, slot) {
    var socket = App.state.socket;
    if (!socket) return;
    socket.emit("title_set", { titleId: titleId, slot: slot || 1 });
  };

  App._achState = {
    tab: "achievements",
    category: "all",
    data: null,
    ranking: null,
  };

  App._loadAchievements = async function () {
    try {
      var token = localStorage.getItem("mg_token");
      var res = await fetch("/api/achievements", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) throw new Error("http " + res.status);
      var data = await res.json();
      App._achState.data = data;
      App._renderAchievementsUI();
    } catch (e) {
      var c = document.getElementById("achievements-container");
      if (c)
        c.innerHTML =
          '<div style="color:var(--text3);padding:16px">Błąd ładowania osiągnięć.</div>';
    }
  };

  App._loadAchRanking = async function () {
    try {
      var res = await fetch("/api/achievements/ranking");
      if (!res.ok) throw new Error("http " + res.status);
      var data = await res.json();
      App._achState.ranking = data.ranking || [];
      App._renderAchievementsUI();
    } catch (e) {
      App._achState.ranking = [];
      App._renderAchievementsUI();
    }
  };

  App.renderAchievements = function () {
    var c = document.getElementById("achievements-container");
    if (!c) return;
    c.innerHTML =
      '<div style="color:var(--text3);padding:16px">Ładowanie…</div>';
    if (App._achState.tab === "achievements" || App._achState.tab === "stats") {
      App._loadAchievements();
    } else {
      App._loadAchRanking();
    }
  };

  App._achSetTab = function (tab) {
    App._achState.tab = tab;
    if (tab === "ranking") {
      App._achState.ranking = null;
      App._renderAchievementsUI();
      App._loadAchRanking();
    } else {
      if (!App._achState.data) App._loadAchievements();
      else App._renderAchievementsUI();
    }
  };

  App._achSetCategory = function (cat) {
    App._achState.category = cat;
    App._renderAchievementsUI();
  };

  App._renderAchievementsUI = function () {
    var c = document.getElementById("achievements-container");
    if (!c) return;
    var tab = App._achState.tab;
    var tabs =
      '<div class="ach-tabs">' +
      ["achievements", "stats", "ranking"]
        .map(function (t) {
          var labels = {
            achievements: "🏆 Osiągnięcia",
            stats: "📊 Statystyki",
            ranking: "🥇 Ranking",
          };
          return (
            '<button class="ach-tab-btn' +
            (tab === t ? " active" : "") +
            '" onclick="App._achSetTab(\'' +
            t +
            "')\">" +
            labels[t] +
            "</button>"
          );
        })
        .join("") +
      "</div>";

    if (tab === "ranking") {
      var rows = App._achState.ranking;
      if (!rows) {
        c.innerHTML =
          tabs +
          '<div style="padding:16px;color:var(--text3)">Ładowanie…</div>';
        return;
      }
      if (rows.length === 0) {
        c.innerHTML =
          tabs +
          '<div style="padding:16px;color:var(--text3)">Brak graczy z osiągnięciami.</div>';
        return;
      }
      var rankHtml =
        '<table class="ach-ranking-table"><thead><tr><th>#</th><th>Gracz</th><th>Punkty</th><th>Odbl.</th></tr></thead><tbody>' +
        rows
          .map(function (r, i) {
            var medal =
              i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1 + ".";
            return (
              "<tr><td>" +
              medal +
              "</td><td>" +
              esc(r.name) +
              "</td><td><strong>" +
              r.points +
              "</strong></td><td>" +
              r.unlocked +
              "</td></tr>"
            );
          })
          .join("") +
        "</tbody></table>";
      c.innerHTML = tabs + rankHtml;
      return;
    }

    var d = App._achState.data;
    if (!d) {
      c.innerHTML =
        tabs + '<div style="padding:16px;color:var(--text3)">Ładowanie…</div>';
      return;
    }

    var char = App.state.character;
    var totalPoints = d.totalPoints || 0;
    var achievements = d.achievements || [];
    var unlockedCount = achievements.filter(function (a) {
      return a.unlocked;
    }).length;

    if (tab === "stats") {
      var stats = d.stats || {};
      var statLabels = {
        player_level: "⭐ Poziom postaci",
        kills_total: "⚔ Zabójstwa",
        guard_hours: "🛡 Godziny warty",
        arena_quests_completed: "🏟 Zadania areny",
        guard_quests_completed: "🛡 Zadania wartownicze",
        expeditions_completed: "🗺 Ukończone wyprawy",
        foraging_items: "🌿 Zbierane przedmioty",
        mining_cycles: "⛏ Cykle wydobycia",
        dishes_cooked: "🍳 Ugotowane dania",
        potions_brewed: "⚗ Warzone mikstury",
        gold_spent: "💰 Wydane złoto",
        fish_caught: "🎣 Złowione ryby",
        rare_fish_caught: "✨ Rzadkie ryby",
        species_discovered: "📖 Odkryte gatunki",
        quests_completed: "📜 Zadania główne",
        daily_quests_completed: "🌅 Zadania dzienne",
      };
      var statsHtml =
        '<div class="ach-stats-grid">' +
        Object.keys(statLabels)
          .map(function (k) {
            var val =
              k === "player_level"
                ? (char && char.level) || stats[k] || 0
                : stats[k] || 0;
            return (
              '<div class="ach-stat-card"><div class="ach-stat-label">' +
              statLabels[k] +
              '</div><div class="ach-stat-val">' +
              val +
              "</div></div>"
            );
          })
          .join("") +
        "</div>";
      c.innerHTML =
        tabs +
        '<div class="ach-summary"><span>🏆 ' +
        totalPoints +
        " pkt</span> <span>• " +
        unlockedCount +
        "/" +
        achievements.length +
        " odblokowanych</span></div>" +
        statsHtml;
      return;
    }

    var cats = d.categories || {};
    var activeCat = App._achState.category;
    var catBtns =
      '<div class="ach-cats">' +
      '<button class="ach-cat-btn' +
      (activeCat === "all" ? " active" : "") +
      '" onclick="App._achSetCategory(\'all\')">Wszystkie</button>' +
      Object.keys(cats)
        .map(function (k) {
          var cat = cats[k];
          return (
            '<button class="ach-cat-btn' +
            (activeCat === k ? " active" : "") +
            '" onclick="App._achSetCategory(\'' +
            k +
            "')\">" +
            cat.icon +
            " " +
            cat.name +
            "</button>"
          );
        })
        .join("") +
      "</div>";

    var filtered =
      activeCat === "all"
        ? achievements
        : achievements.filter(function (a) {
            return a.category === activeCat;
          });
    var unlocked = filtered.filter(function (a) {
      return a.unlocked;
    });
    var locked = filtered.filter(function (a) {
      return !a.unlocked;
    });
    var sorted = unlocked.concat(locked);

    var cards = sorted
      .map(function (a) {
        var pct = a.total > 0 ? Math.round((100 * a.progress) / a.total) : 0;
        var cardCls =
          "ach-card" +
          (a.unlocked ? " ach-card-unlocked" : "") +
          (a.rare ? " ach-card-rare" : "");
        var dateLine = a.unlocked
          ? '<div class="ach-date">' +
            new Date(a.unlockedAt).toLocaleDateString("pl-PL") +
            "</div>"
          : "";
        var progressBar = !a.unlocked
          ? '<div class="ach-progress-wrap"><div class="ach-progress-bar" style="width:' +
            pct +
            '%"></div></div><div class="ach-progress-lbl">' +
            a.progress +
            "/" +
            a.total +
            "</div>"
          : "";
        var globalLbl =
          '<div class="ach-global">' + a.globalUnlocks + " graczy</div>";
        return (
          '<div class="' +
          cardCls +
          '">' +
          '<div class="ach-card-icon">' +
          esc(a.icon) +
          "</div>" +
          '<div class="ach-card-body">' +
          '<div class="ach-card-name">' +
          esc(a.name) +
          (a.rare ? ' <span class="ach-rare-badge">⭐ rzadkie</span>' : "") +
          "</div>" +
          '<div class="ach-card-desc">' +
          esc(a.description) +
          "</div>" +
          progressBar +
          dateLine +
          globalLbl +
          "</div>" +
          '<div class="ach-card-pts">' +
          a.points +
          " pkt</div>" +
          "</div>"
        );
      })
      .join("");

    var summary =
      '<div class="ach-summary"><span>🏆 ' +
      totalPoints +
      " pkt</span> <span>• " +
      unlockedCount +
      "/" +
      achievements.length +
      " odblokowanych</span></div>";
    c.innerHTML =
      tabs + summary + catBtns + '<div class="ach-list">' + cards + "</div>";
  };

  App._achPopupQueue = [];
  App._achPopupBusy = false;

  App._drainAchPopupQueue = function () {
    if (App._achPopupQueue.length > 0) {
      setTimeout(function () {
        App._achPopupBusy = false;
        App._showAchievementPopup(App._achPopupQueue.shift());
      }, 2500);
    } else {
      App._achPopupBusy = false;
    }
  };

  App._showAchievementPopup = function (ach) {
    if (App._achPopupBusy) {
      App._achPopupQueue.push(ach);
      return;
    }
    App._achPopupBusy = true;
    var popup = document.createElement("div");
    popup.id = "ach-popup";
    popup.innerHTML =
      '<div class="ach-popup-inner">' +
      '<div class="ach-popup-label">Osiągnięcie odblokowane</div>' +
      '<div class="ach-popup-icon">' +
      esc(ach.icon || "🏆") +
      "</div>" +
      '<div class="ach-popup-name">' +
      esc(ach.name) +
      "</div>" +
      '<div class="ach-popup-desc">' +
      esc(ach.description) +
      "</div>" +
      '<div class="ach-popup-pts">+' +
      ach.points +
      " pkt osiągnięć</div>" +
      "</div>";
    document.body.appendChild(popup);
    App.sounds.playAchievement("NEW_CHAPTER.WAV");
    setTimeout(function () {
      requestAnimationFrame(function () {
        popup.classList.add("ach-popup-visible");
      });
    }, 10);
    setTimeout(function () {
      popup.classList.remove("ach-popup-visible");
      setTimeout(function () {
        if (popup.parentNode) popup.parentNode.removeChild(popup);
        App._drainAchPopupQueue();
      }, 500);
    }, 5000);
  };

  App.setRankTab = function (tab) {
    App.state.rankTab = tab;
    var btnGen = document.getElementById("rank-tab-btn-general");
    var btnMine = document.getElementById("rank-tab-btn-mine");
    var btnArena = document.getElementById("rank-tab-btn-arena");
    var panelGen = document.getElementById("rank-panel-general");
    var panelMine = document.getElementById("rank-panel-mine");
    var panelArena = document.getElementById("rank-panel-arena");
    if (btnGen) btnGen.classList.toggle("active", tab === "general");
    if (btnMine) btnMine.classList.toggle("active", tab === "mine");
    if (btnArena) btnArena.classList.toggle("active", tab === "arena");
    if (panelGen) panelGen.classList.toggle("hidden", tab !== "general");
    if (panelMine) panelMine.classList.toggle("hidden", tab !== "mine");
    if (panelArena) panelArena.classList.toggle("hidden", tab !== "arena");
    if (tab === "general") App.renderGeneralRanking(true);
    else if (tab === "mine") App.renderMineRanking(true);
    else App.renderArenaRanking(true);
  };

  App.renderRanking = async function (resetPage) {
    if (App.state.rankTab === "mine") {
      App.renderMineRanking(resetPage);
    } else if (App.state.rankTab === "arena") {
      App.renderArenaRanking(resetPage);
    } else {
      App.renderGeneralRanking(resetPage);
    }
  };

  App.renderGeneralRanking = async function (resetPage) {
    const tbody = document.getElementById("ranking-tbody");
    if (!tbody) return;
    try {
      const res = await fetch("/api/game/ranking");
      if (!res.ok) return;
      App.state.rankingData = await res.json();
      if (resetPage) App.state.rankingPage = 1;
      const totalPages = Math.max(
        1,
        Math.ceil(App.state.rankingData.length / 20),
      );
      if (App.state.rankingPage > totalPages)
        App.state.rankingPage = totalPages;
      App.renderRankingPage();
    } catch (e) {}
  };

  App.renderRankingPage = function () {
    const tbody = document.getElementById("ranking-tbody");
    if (!tbody) return;
    const data = App.state.rankingData;
    const page = App.state.rankingPage;
    const perPage = 20;
    const totalPages = Math.max(1, Math.ceil(data.length / perPage));
    const start = (page - 1) * perPage;
    const end = Math.min(start + perPage, data.length);

    var CAMP_COLORS = { swamp: "#3a7d44", old: "#8b2020", new: "#1e5a8b" };
    tbody.innerHTML = data
      .slice(start, end)
      .map(function (p, i) {
        var gi = start + i;
        var isMine = App.state.character && p.name === App.state.character.name;
        var act =
          p.activityType === "hunting"
            ? "hunting"
            : p.activityType === "guard"
              ? "guard"
              : p.activityType === "foraging"
                ? "foraging"
                : p.activityType === "brewing"
                  ? "brewing"
                  : p.activityType === "mining"
                    ? "mine"
                    : p.activityType === "fishing"
                      ? "fishing"
                      : p.activityType === "cooking"
                        ? "cooking"
                        : p.activityType === "arena"
                          ? "arena"
                          : "null";
        var actLabel =
          p.activityType === "hunting"
            ? "Polowanie"
            : p.activityType === "guard"
              ? "Warta"
              : p.activityType === "foraging"
                ? "Zbieractwo"
                : p.activityType === "brewing"
                  ? "Warzenie"
                  : p.activityType === "mining"
                    ? "Kopalnia"
                    : p.activityType === "fishing"
                      ? "Wędkarstwo"
                      : p.activityType === "cooking"
                        ? "Gotowanie"
                        : p.activityType === "arena"
                          ? "Arena"
                          : "Bezczynny";
        var rClass =
          gi === 0 ? "rank-1" : gi === 1 ? "rank-2" : gi === 2 ? "rank-3" : "";
        var nameColor =
          p.campId && CAMP_COLORS[p.campId]
            ? CAMP_COLORS[p.campId]
            : "var(--gold)";
        return (
          '<tr class="' +
          rClass +
          (isMine ? " rank-mine" : "") +
          '" style="' +
          (isMine ? "background:rgba(200,168,75,0.08)" : "") +
          '">' +
          '<td class="rank-num">' +
          (gi + 1) +
          "</td>" +
          '<td><strong style="color:' +
          nameColor +
          '">' +
          esc(p.name) +
          "</strong></td>" +
          "<td>" +
          p.level +
          "</td>" +
          "<td>" +
          p.exp +
          "</td>" +
          '<td style="color:var(--gold)">' +
          p.gold +
          "</td>" +
          '<td style="font-size:0.78rem">' +
          p.equippedWeaponName +
          "</td>" +
          '<td style="font-size:0.78rem">' +
          p.equippedArmorName +
          "</td>" +
          '<td style="font-size:0.78rem">' +
          (p.equippedRingName || "Brak") +
          "</td>" +
          '<td style="font-size:0.78rem">' +
          (p.equippedAmuletName || "Brak") +
          "</td>" +
          '<td style="font-size:0.78rem">' +
          (p.equippedBeltName || "Brak") +
          "</td>" +
          '<td><span class="activity-dot ' +
          act +
          '"></span>' +
          actLabel +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    var paginEl = document.getElementById("ranking-pagination");
    if (!paginEl) return;
    if (totalPages <= 1) {
      paginEl.innerHTML = "";
      return;
    }

    var myIdx = App.state.character
      ? data.findIndex(function (p) {
          return p.name === App.state.character.name;
        })
      : -1;
    var myPage = myIdx >= 0 ? Math.floor(myIdx / perPage) + 1 : -1;
    var jumpBtn =
      myPage > 0 && myPage !== page
        ? '<button class="rank-page-btn rank-jump-btn" onclick="App.rankJumpToMe()">⚔ Moja poz. #' +
          (myIdx + 1) +
          "</button>"
        : "";

    paginEl.innerHTML =
      '<button class="rank-page-btn" onclick="App.rankPage(-1)"' +
      (page <= 1 ? " disabled" : "") +
      ">← Poprzednia</button>" +
      '<span class="rank-page-info">Strona ' +
      page +
      " / " +
      totalPages +
      " &nbsp;·&nbsp; " +
      data.length +
      " graczy</span>" +
      '<button class="rank-page-btn" onclick="App.rankPage(1)"' +
      (page >= totalPages ? " disabled" : "") +
      ">Następna →</button>" +
      jumpBtn;
  };

  App.rankPage = function (delta) {
    var total = Math.max(1, Math.ceil(App.state.rankingData.length / 20));
    App.state.rankingPage = Math.max(
      1,
      Math.min(total, App.state.rankingPage + delta),
    );
    App.renderRankingPage();
  };

  App.rankJumpToMe = function () {
    var char = App.state.character;
    if (!char) return;
    var idx = App.state.rankingData.findIndex(function (p) {
      return p.name === char.name;
    });
    if (idx < 0) return;
    App.state.rankingPage = Math.floor(idx / 20) + 1;
    App.renderRankingPage();
  };

  App.renderMineRanking = async function (resetPage) {
    const tbody = document.getElementById("mine-ranking-tbody");
    if (!tbody) return;
    try {
      const res = await fetch("/api/game/ranking/mine");
      if (!res.ok) return;
      App.state.mineRankingData = await res.json();
      if (resetPage) App.state.mineRankingPage = 1;
      const totalPages = Math.max(
        1,
        Math.ceil(App.state.mineRankingData.length / 20),
      );
      if (App.state.mineRankingPage > totalPages)
        App.state.mineRankingPage = totalPages;
      App.renderMineRankingPage();
    } catch (e) {}
  };

  App.renderMineRankingPage = function () {
    const tbody = document.getElementById("mine-ranking-tbody");
    if (!tbody) return;
    const data = App.state.mineRankingData;
    const page = App.state.mineRankingPage;
    const perPage = 20;
    const totalPages = Math.max(1, Math.ceil(data.length / perPage));
    const start = (page - 1) * perPage;
    const end = Math.min(start + perPage, data.length);

    var MINE_CAMP_COLORS = { swamp: "#3a7d44", old: "#8b2020", new: "#1e5a8b" };
    tbody.innerHTML = data
      .slice(start, end)
      .map(function (p, i) {
        var gi = start + i;
        var isMine = App.state.character && p.name === App.state.character.name;
        var rClass =
          gi === 0 ? "rank-1" : gi === 1 ? "rank-2" : gi === 2 ? "rank-3" : "";
        var nameColor =
          p.campId && MINE_CAMP_COLORS[p.campId]
            ? MINE_CAMP_COLORS[p.campId]
            : "var(--gold)";
        var actHtml = p.isMining
          ? '<span class="activity-dot mine"></span>W kopalni'
          : '<span style="color:var(--text3)">Poza kopalnią</span>';
        return (
          '<tr class="' +
          rClass +
          (isMine ? " rank-mine" : "") +
          '" style="' +
          (isMine ? "background:rgba(233,30,140,0.06)" : "") +
          '">' +
          '<td class="rank-num">' +
          (gi + 1) +
          "</td>" +
          '<td><strong style="color:' +
          nameColor +
          '">' +
          esc(p.name) +
          "</strong></td>" +
          '<td><strong style="color:#e91e8c">' +
          p.miningLevel +
          "</strong></td>" +
          '<td style="color:var(--text3)">' +
          p.miningXp +
          "</td>" +
          "<td>" +
          actHtml +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    var paginEl = document.getElementById("mine-ranking-pagination");
    if (!paginEl) return;
    if (totalPages <= 1) {
      paginEl.innerHTML = "";
      return;
    }

    var myIdx = App.state.character
      ? data.findIndex(function (p) {
          return p.name === App.state.character.name;
        })
      : -1;
    var myPage = myIdx >= 0 ? Math.floor(myIdx / perPage) + 1 : -1;
    var jumpBtn =
      myPage > 0 && myPage !== page
        ? '<button class="rank-page-btn rank-jump-btn" onclick="App.rankMineJumpToMe()">⛏ Moja poz. #' +
          (myIdx + 1) +
          "</button>"
        : "";

    paginEl.innerHTML =
      '<button class="rank-page-btn" onclick="App.rankMinePage(-1)"' +
      (page <= 1 ? " disabled" : "") +
      ">← Poprzednia</button>" +
      '<span class="rank-page-info">Strona ' +
      page +
      " / " +
      totalPages +
      " &nbsp;·&nbsp; " +
      data.length +
      " graczy</span>" +
      '<button class="rank-page-btn" onclick="App.rankMinePage(1)"' +
      (page >= totalPages ? " disabled" : "") +
      ">Następna →</button>" +
      jumpBtn;
  };

  App.rankMinePage = function (delta) {
    var total = Math.max(1, Math.ceil(App.state.mineRankingData.length / 20));
    App.state.mineRankingPage = Math.max(
      1,
      Math.min(total, App.state.mineRankingPage + delta),
    );
    App.renderMineRankingPage();
  };

  App.rankMineJumpToMe = function () {
    var char = App.state.character;
    if (!char) return;
    var idx = App.state.mineRankingData.findIndex(function (p) {
      return p.name === char.name;
    });
    if (idx < 0) return;
    App.state.mineRankingPage = Math.floor(idx / 20) + 1;
    App.renderMineRankingPage();
  };

  App.renderArenaRanking = async function (resetPage) {
    var tbody = document.getElementById("arena-ranking-tbody");
    if (!tbody) return;
    try {
      var res = await fetch("/api/game/ranking/arena");
      if (!res.ok) return;
      App.state.arenaRankingData = await res.json();
      if (resetPage) App.state.arenaRankingPage = 1;
      var totalPages = Math.max(
        1,
        Math.ceil(App.state.arenaRankingData.length / 20),
      );
      if (App.state.arenaRankingPage > totalPages)
        App.state.arenaRankingPage = totalPages;
      App.renderArenaRankingPage();
    } catch (e) {}
  };

  App.renderArenaRankingPage = function () {
    var tbody = document.getElementById("arena-ranking-tbody");
    if (!tbody) return;
    var data = App.state.arenaRankingData;
    var page = App.state.arenaRankingPage;
    var perPage = 20;
    var totalPages = Math.max(1, Math.ceil(data.length / perPage));
    var start = (page - 1) * perPage;
    var end = Math.min(start + perPage, data.length);
    var myName = App.state.character && App.state.character.name;

    if (!data.length) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:16px">Nikt jeszcze nie walczył na arenie.</td></tr>';
    } else {
      var ARENA_CAMP_COLORS = {
        swamp: "#3a7d44",
        old: "#8b2020",
        new: "#1e5a8b",
      };
      tbody.innerHTML = data
        .slice(start, end)
        .map(function (p, i) {
          var gi = start + i;
          var isMine = p.name === myName;
          var rClass =
            gi === 0
              ? "rank-1"
              : gi === 1
                ? "rank-2"
                : gi === 2
                  ? "rank-3"
                  : "";
          var arenaNameColor =
            p.campId && ARENA_CAMP_COLORS[p.campId]
              ? ARENA_CAMP_COLORS[p.campId]
              : "var(--gold)";
          var actHtml = p.isInArena
            ? '<span class="activity-dot arena"></span>Na arenie'
            : '<span style="color:var(--text3)">Poza areną</span>';
          return (
            '<tr class="' +
            rClass +
            (isMine ? " rank-mine" : "") +
            '" style="' +
            (isMine ? "background:rgba(255,150,50,0.08)" : "") +
            '">' +
            '<td class="rank-num">' +
            (gi + 1) +
            "</td>" +
            '<td><strong style="color:' +
            arenaNameColor +
            '">' +
            esc(p.name) +
            "</strong></td>" +
            '<td style="color:#ff9a3c"><strong>#' +
            p.highestOpponent +
            "</strong></td>" +
            '<td style="color:var(--text2)">' +
            p.totalDefeated +
            "</td>" +
            "<td>" +
            actHtml +
            "</td>" +
            "</tr>"
          );
        })
        .join("");
    }

    var paginEl = document.getElementById("arena-ranking-pagination");
    if (!paginEl) return;
    if (totalPages <= 1) {
      paginEl.innerHTML = "";
      return;
    }

    var myIdx = myName
      ? data.findIndex(function (p) {
          return p.name === myName;
        })
      : -1;
    var myPage = myIdx >= 0 ? Math.floor(myIdx / perPage) + 1 : -1;
    var jumpBtn =
      myPage > 0 && myPage !== page
        ? '<button class="rank-page-btn rank-jump-btn" onclick="App.rankArenaJumpToMe()">🏟 Moja poz. #' +
          (myIdx + 1) +
          "</button>"
        : "";

    paginEl.innerHTML =
      '<button class="rank-page-btn" onclick="App.rankArenaPage(-1)"' +
      (page <= 1 ? " disabled" : "") +
      ">← Poprzednia</button>" +
      '<span class="rank-page-info">Strona ' +
      page +
      " / " +
      totalPages +
      " &nbsp;·&nbsp; " +
      data.length +
      " graczy</span>" +
      '<button class="rank-page-btn" onclick="App.rankArenaPage(1)"' +
      (page >= totalPages ? " disabled" : "") +
      ">Następna →</button>" +
      jumpBtn;
  };

  App.rankArenaPage = function (delta) {
    var total = Math.max(1, Math.ceil(App.state.arenaRankingData.length / 20));
    App.state.arenaRankingPage = Math.max(
      1,
      Math.min(total, App.state.arenaRankingPage + delta),
    );
    App.renderArenaRankingPage();
  };

  App.rankArenaJumpToMe = function () {
    var char = App.state.character;
    if (!char) return;
    var idx = App.state.arenaRankingData.findIndex(function (p) {
      return p.name === char.name;
    });
    if (idx < 0) return;
    App.state.arenaRankingPage = Math.floor(idx / 20) + 1;
    App.renderArenaRankingPage();
  };

  App.renderArena = async function () {
    var container = document.getElementById("arena-container");
    if (!container) return;
    var char = App.state.character;
    var as = char && char.arenaState;
    var now = Date.now();

    if (as && as.active) {
      App._renderArenaActive(container, as, char);
      return;
    }

    var cooldownUntil = as && as.cooldownUntil ? as.cooldownUntil : 0;
    var cdRem = Math.max(0, cooldownUntil - now);

    if (cdRem > 0) {
      container.innerHTML =
        '<div class="arena-box">' +
        '<div class="arena-title">🏟 Arena Khorinis</div>' +
        '<div class="arena-cooldown-screen">' +
        '<div class="arena-cd-icon">😴</div>' +
        '<div class="arena-cd-title">Musisz odpocząć po walce</div>' +
        '<div class="arena-cd-sub">Możesz wrócić za:</div>' +
        '<div class="arena-cd-time" id="arena-cd-timer">' +
        App.formatDuration(cdRem) +
        "</div>" +
        (as && as.lastRunHighest > 0
          ? '<div class="arena-cd-result">Ostatni wynik: dotarłeś do przeciwnika <strong style="color:var(--gold)">#' +
            as.lastRunHighest +
            "</strong></div>"
          : "") +
        "</div>" +
        "</div>";
      return;
    }

    var highestOpponent = as && as.highestOpponent ? as.highestOpponent : 0;
    var totalDefeated = as && as.totalDefeated ? as.totalDefeated : 0;
    var statsHtml =
      highestOpponent > 0
        ? '<div class="arena-stats-row"><span>Najsilniejszy pokonany:</span> <strong style="color:var(--gold)">#' +
          highestOpponent +
          "</strong></div>" +
          '<div class="arena-stats-row"><span>Łącznie pokonanych:</span> <strong>' +
          totalDefeated +
          "</strong></div>"
        : '<div class="arena-stats-row" style="color:var(--text3)">Nie walczyłeś jeszcze na arenie.</div>';

    container.innerHTML =
      '<div class="arena-box">' +
      '<div class="arena-title">🏟 Arena Khorinis</div>' +
      '<div class="arena-desc">' +
      "<p>Arena czeka na kolejnego śmiałka...</p>" +
      "<p>Walcz przez kolejnych przeciwników — po każdym pokonanym zbierasz nagrodę. Gdy polegniesz, wychodzisz z tym co zebrałeś.</p>" +
      "<p>Możesz zamknąć grę i wrócić na wynik.</p>" +
      "</div>" +
      '<div class="arena-player-stats">' +
      statsHtml +
      "</div>" +
      '<div class="arena-warning">⚠ Po wejściu na arenę nie będziesz mógł wrócić przez <strong>5 godzin</strong>.<br>Wszelkie aktywności zostaną przerwane.</div>' +
      '<button class="btn btn-primary arena-enter-btn" onclick="App.enterArena()">Wejdź na arenę</button>' +
      "</div>";
  };

  App._renderArenaActive = function (container, as, char) {
    var now = Date.now();
    var opp = as.currentOpponentData;
    var log = as.battleLog || [];
    var pool = as.rewardPool || { gold: 0, items: [] };
    var nextRem = as.nextBattleAt ? Math.max(0, as.nextBattleAt - now) : 0;

    var oppHtml = opp
      ? '<div class="arena-opponent-card">' +
        '<div class="arena-opp-num">Przeciwnik #' +
        (as.currentOpponent + 1) +
        " z 200</div>" +
        '<div class="arena-opp-name">' +
        esc(opp.name) +
        "</div>" +
        '<div class="arena-opp-stats">' +
        '<span class="arena-stat-pill red">⚔ Atak: ' +
        opp.attack +
        "</span>" +
        '<span class="arena-stat-pill blue">🛡 Obrona: ' +
        opp.defense +
        "</span>" +
        '<span class="arena-stat-pill gold">Łączna siła: ' +
        (opp.attack + opp.defense) +
        "</span>" +
        "</div>" +
        "</div>"
      : "";

    var playerDmg = char ? char.damage || 1 : 1;
    var playerDef = char ? char.defense || 0 : 0;
    var playerScore = playerDmg + playerDef;

    var playerHtml =
      '<div class="arena-player-card">' +
      '<div class="arena-opp-num">Twoje statystyki</div>' +
      '<div class="arena-opp-name">' +
      esc((char && char.name) || "Bohater") +
      "</div>" +
      '<div class="arena-opp-stats">' +
      '<span class="arena-stat-pill red">⚔ Obrażenia: ' +
      playerDmg +
      "</span>" +
      '<span class="arena-stat-pill blue">🛡 Obrona: ' +
      playerDef +
      "</span>" +
      '<span class="arena-stat-pill gold">Łączna siła: ' +
      playerScore +
      "</span>" +
      "</div>" +
      "</div>";

    var nextHtml =
      '<div class="arena-next-battle">' +
      "<span>Następna walka za: </span>" +
      '<strong id="arena-next-timer">' +
      (nextRem > 0 ? App.formatDuration(nextRem) : "Lada moment...") +
      "</strong>" +
      "</div>";

    var logRows = log
      .slice()
      .reverse()
      .map(function (entry) {
        var cls = entry.win ? "arena-log-win" : "arena-log-lose";
        var icon = entry.win ? "✓" : "✗";
        return (
          '<div class="arena-log-row ' +
          cls +
          '">' +
          '<span class="arena-log-icon">' +
          icon +
          "</span>" +
          '<span class="arena-log-opp">#' +
          entry.oppNumber +
          " " +
          esc(entry.oppName) +
          "</span>" +
          '<span class="arena-log-score">(' +
          entry.playerScore +
          " vs " +
          entry.oppScore +
          ")</span>" +
          (entry.win && entry.reward
            ? '<span class="arena-log-gold">+' +
              entry.reward.gold +
              " zł</span>"
            : "") +
          "</div>"
        );
      })
      .join("");

    var itemNames = {
      nasiona_jagod: "Nasiona jagód",
      nasiona_bagiennego_ziela: "Nasiona bagiennego ziela",
      nasiona_czarnego_ziela: "Nasiona czarnego ziela",
      jagoda: "Jagoda",
      bagienne_ziele: "Bagienne ziele",
      czarne_ziele: "Czarne ziele",
      mikstura_lowcy: "Mikstura Łowcy",
      mikstura_wartownika: "Mikstura Wartownika",
      mikstura_wzrostu: "Mikstura Wzrostu",
      mikstura_kopacza: "Mikstura Kopacza",
      brylka_rudy: "Bryłka rudy",
      brylka_zlota: "Bryłka złota",
      brylka_siarki: "Bryłka siarki",
      brylka_wegla: "Bryłka węgla",
      brylka_zelaza: "Bryłka żelaza",
      brylka_czarnej_rudy: "Bryłka czarnej rudy",
    };
    var poolItemsHtml = pool.items
      .map(function (it) {
        return (
          '<span class="arena-pool-item">' +
          (itemNames[it.itemId] || it.itemId) +
          " ×" +
          it.qty +
          "</span>"
        );
      })
      .join("");
    var poolHtml =
      '<div class="arena-pool">' +
      '<div class="arena-pool-title">📦 Zebrana pula nagród</div>' +
      '<div class="arena-pool-gold">💰 Złoto: <strong style="color:var(--gold)">' +
      pool.gold +
      "</strong></div>" +
      (poolItemsHtml
        ? '<div class="arena-pool-items">' + poolItemsHtml + "</div>"
        : "") +
      "</div>";

    container.innerHTML =
      '<div class="arena-box arena-active">' +
      '<div class="arena-title">⚔ Walka na Arenie Khorinis</div>' +
      '<div class="arena-battle-scene">' +
      playerHtml +
      '<div class="arena-vs">VS</div>' +
      oppHtml +
      "</div>" +
      nextHtml +
      poolHtml +
      '<div class="arena-log-box">' +
      '<div class="arena-log-title">📜 Dziennik walk</div>' +
      (logRows ||
        '<div style="color:var(--text3);font-size:0.83rem">Pierwsza walka za chwilę...</div>') +
      "</div>" +
      "</div>";
  };

  App.enterArena = async function () {
    var char = App.state.character;
    if (!char) return;
    var as = char.arenaState;
    if (as && as.active) {
      App.showNotification("Już jesteś na arenie!", "error");
      return;
    }
    if (
      char.activity &&
      char.activity.type &&
      char.activity.type !== "brewing" &&
      char.activity.type !== "cooking"
    ) {
      var _actL = {
        hunting: "polowanie",
        guard: "wartę",
        foraging: "zbieractwo",
        mining: "wydobycie w kopalni",
        fishing: "wędkowanie",
      };
      var _actLabel = _actL[char.activity.type] || char.activity.type;
      var _okAct = await App.showConfirmAsync(
        "Wejść na arenę?",
        "Aktualnie wykonujesz " +
          _actLabel +
          ". Wejście na arenę przerwie tę aktywność. Kontynuować?",
      );
      if (!_okAct) return;
    }
    if (char.activity && char.activity.type === "cooking") {
      var _ckRec =
        App._COOKING_RECIPES && App._COOKING_RECIPES[char.activity.recipeId];
      var _ckQueue = char.activity.cookQueue || [];
      var _ckInfo =
        '<div style="margin-top:10px;padding:10px 12px;background:rgba(251,146,60,0.08);border:1px solid rgba(251,146,60,0.3);border-radius:4px;font-size:0.88rem">' +
        '<div style="color:#fb923c;font-weight:600;margin-bottom:6px">🍳 Przerwane gotowanie:</div>' +
        "<div>" +
        (_ckRec
          ? '<span style="color:#fb923c">' +
            esc(_ckRec.name) +
            "</span> (w trakcie)"
          : "") +
        (_ckQueue.length
          ? "<br>" +
            _ckQueue
              .map(function (q) {
                var r =
                  App._COOKING_RECIPES && App._COOKING_RECIPES[q.recipeId];
                return (
                  '<span style="color:#fb923c">' +
                  (r ? esc(r.name) : q.recipeId) +
                  "</span>"
                );
              })
              .join("<br>")
          : "") +
        "</div>" +
        '<div style="color:#aaa;margin-top:8px;font-size:0.82rem">Składniki <strong style="color:#fb923c">zostaną zwrócone</strong> do ekwipunku.</div>' +
        "</div>";
      var _ckOk = await App.showConfirmAsync(
        "Wejść na arenę?",
        "Gotowanie zostanie przerwane. Składniki zostaną zwrócone:",
        _ckInfo,
      );
      if (!_ckOk) return;
    }
    if (char.activity && char.activity.type === "brewing") {
      var _brewList = [];
      var _curRec =
        App.POTION_RECIPES && App.POTION_RECIPES[char.activity.potionId];
      _brewList.push(
        '<span style="color:#e8c97a">' +
          (_curRec ? esc(_curRec.name) : char.activity.potionId) +
          '</span> <span style="color:#aaa;font-size:0.85em">(w trakcie)</span>',
      );
      var _queue = char.activity.brewQueue || [];
      var _qCounts = {};
      for (var _qi = 0; _qi < _queue.length; _qi++) {
        var _qid = _queue[_qi].potionId;
        _qCounts[_qid] = (_qCounts[_qid] || 0) + 1;
      }
      for (var _qpid in _qCounts) {
        var _qrec = App.POTION_RECIPES && App.POTION_RECIPES[_qpid];
        var _qname = _qrec ? esc(_qrec.name) : _qpid;
        _brewList.push(
          '<span style="color:#e8c97a">' +
            _qname +
            "</span>" +
            (_qCounts[_qpid] > 1
              ? ' <span style="color:#aaa;font-size:0.85em">×' +
                _qCounts[_qpid] +
                "</span>"
              : ""),
        );
      }
      var _extraHtml =
        '<div style="margin-top:10px;padding:10px 12px;background:rgba(80,160,80,0.08);border:1px solid rgba(80,160,80,0.3);border-radius:4px;font-size:0.88rem">' +
        '<div style="color:#7ec87e;font-weight:600;margin-bottom:6px">⚗️ Przerwane warzenie:</div>' +
        '<div style="line-height:1.8">' +
        _brewList.join("<br>") +
        "</div>" +
        '<div style="color:#aaa;margin-top:8px;font-size:0.82rem">Składniki z tych mikstur <strong style="color:#7ec87e">zostaną zwrócone</strong> do Twojego ekwipunku.</div>' +
        "</div>";
      var _ok = await App.showConfirmAsync(
        "Wejść na arenę?",
        "Warzenie zostanie przerwane. Składniki użytych mikstur zostaną zwrócone do ekwipunku:",
        _extraHtml,
      );
      if (!_ok) return;
    }
    if (
      App.state.character &&
      App.state.character.activity &&
      App.state.character.activity.type === "mining"
    )
      App.stopMining();
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/arena/enter", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (char && data.inventory) {
        char.inventory = data.inventory;
      }
      if (char && data.arenaState) {
        char.arenaState = data.arenaState;
        var sNow = data.arenaState.serverNow || Date.now();
        var rem = data.arenaState.nextBattleAt
          ? data.arenaState.nextBattleAt - sNow
          : 5000;
        char.arenaState.nextBattleAt = Date.now() + Math.max(0, rem);
      }
      if (char) char.activity = { type: null };
      App.renderArena();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.onArenaBattleResult = function (data) {
    var char = App.state.character;
    if (char && char.arenaState) {
      char.arenaState.battleLog = char.arenaState.battleLog || [];
      char.arenaState.battleLog.push({
        oppIdx: data.oppIdx,
        oppNumber: data.oppNumber,
        oppName: data.oppName,
        win: data.win,
        playerScore: data.playerScore,
        oppScore: data.oppScore,
        reward: data.reward,
        timestamp: data.timestamp,
      });
      if (char.arenaState.battleLog.length > 20)
        char.arenaState.battleLog.shift();
      if (data.rewardPool) char.arenaState.rewardPool = data.rewardPool;
      if (data.win) {
        char.arenaState.currentOpponent = data.oppIdx + 1;
        if (data.nextOpponent)
          char.arenaState.currentOpponentData = data.nextOpponent;
        char.arenaState.nextBattleAt = Date.now() + 5000;
      }
    }
    if (data.win) {
      App.showNotification(
        "✓ Pokonałeś #" +
          data.oppNumber +
          " " +
          data.oppName +
          "! +" +
          (data.reward ? data.reward.gold : 0) +
          " zł",
        "success",
      );
    } else {
      App.showNotification(
        "✗ Poległeś w walce z #" + data.oppNumber + " " + data.oppName + ".",
        "error",
      );
    }
    if (App.state.currentSection === "arena") App.renderArena();
  };

  App.onArenaFinished = function (data) {
    var char = App.state.character;
    if (char && char.arenaState) {
      char.arenaState.active = false;
      char.arenaState.cooldownUntil = data.cooldownUntil;
      char.arenaState.lastRunHighest = data.highestOpponent;
      char.arenaState.rewardPool = { gold: 0, items: [] };
    }
    if (char && data.gold !== undefined) char.gold = data.gold;
    if (char && data.inventory !== undefined) char.inventory = data.inventory;
    if (char) App.updateCharacterUI(char);
    var itemNames = {
      nasiona_jagod: "Nasiona jagód",
      nasiona_bagiennego_ziela: "Nasiona bagiennego ziela",
      nasiona_czarnego_ziela: "Nasiona czarnego ziela",
      jagoda: "Jagoda",
      bagienne_ziele: "Bagienne ziele",
      czarne_ziele: "Czarne ziele",
      mikstura_lowcy: "Mikstura Łowcy",
      mikstura_wartownika: "Mikstura Wartownika",
      mikstura_wzrostu: "Mikstura Wzrostu",
      mikstura_kopacza: "Mikstura Kopacza",
      brylka_rudy: "Bryłka rudy",
      brylka_zlota: "Bryłka złota",
      brylka_siarki: "Bryłka siarki",
      brylka_wegla: "Bryłka węgla",
      brylka_zelaza: "Bryłka żelaza",
      brylka_czarnej_rudy: "Bryłka czarnej rudy",
    };
    var pool = data.finalPool || { gold: 0, items: [] };
    var poolItemsHtml = (pool.items || [])
      .map(function (it) {
        return (
          '<span class="arena-pool-item">' +
          (itemNames[it.itemId] || it.itemId) +
          " ×" +
          it.qty +
          "</span>"
        );
      })
      .join("");
    var msg =
      data.reason === "completed"
        ? "🏆 Ukończyłeś całą arenę! Niesamowite!"
        : "💀 Poległeś na arenie. Dotarłeś do przeciwnika #" +
          data.highestOpponent +
          ".";
    App.showNotification(
      msg,
      data.reason === "completed" ? "success" : "error",
    );

    var container = document.getElementById("arena-container");
    if (container) {
      container.innerHTML =
        '<div class="arena-box">' +
        '<div class="arena-title">' +
        (data.reason === "completed"
          ? "🏆 Arena ukończona!"
          : "💀 Poległeś na arenie") +
        "</div>" +
        '<div class="arena-summary">' +
        '<div class="arena-summary-row">Najwyższy pokonany przeciwnik: <strong style="color:var(--gold)">#' +
        data.highestOpponent +
        "</strong></div>" +
        '<div class="arena-summary-row">Zebrane złoto: <strong style="color:var(--gold)">' +
        pool.gold +
        "</strong></div>" +
        (poolItemsHtml
          ? '<div class="arena-summary-row">Przedmioty: <div class="arena-pool-items" style="margin-top:4px">' +
            poolItemsHtml +
            "</div></div>"
          : "") +
        '<div class="arena-summary-row" style="color:var(--text3);font-size:0.83rem">Nagrody zostały dodane do Twojego ekwipunku.</div>' +
        "</div>" +
        '<div class="arena-cooldown-screen" style="margin-top:16px">' +
        '<div class="arena-cd-sub">Następne wejście za:</div>' +
        '<div class="arena-cd-time" id="arena-cd-timer">' +
        App.formatDuration(
          Math.max(0, (data.cooldownUntil || 0) - Date.now()),
        ) +
        "</div>" +
        "</div>" +
        "</div>";
    }
    if (char) App.updateCharacterUI(char);
  };

  App.buildArenaQuestHtml = function (data) {
    if (!data) return "";
    var q = data.quest;
    var char = App.state.character;
    var dynExp = data.dynamicExp || (char ? char.level * 2 : 2);
    var dynGold = data.dynamicGold || (char ? char.level * 3 : 3);
    var inner;
    if (!q) {
      inner =
        '<div class="all-quests-done" style="font-size:0.85rem">✦ Ukończyłeś wszystkie 100 zadań areny! ✦</div>';
    } else {
      var highest = data.highestOpponent || 0;
      var needed =
        q.requirement && q.requirement.opponentNumber
          ? q.requirement.opponentNumber
          : 1;
      var complete = data.isComplete;
      var pct = Math.min(100, Math.round((highest / needed) * 100));
      inner =
        '<div class="quest-desc">' +
        esc(q.description || q.title) +
        "</div>" +
        '<div class="quest-progress-bar" style="margin:8px 0 4px"><div class="quest-progress-fill" style="width:' +
        pct +
        '%"></div></div>' +
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:4px">Najsilniejszy pokonany: <strong>#' +
        highest +
        "</strong> / wymagany: <strong>#" +
        needed +
        "</strong></div>" +
        '<div class="quest-reward"><span class="quest-reward-label">Nagroda:</span> <span class="quest-reward-val">+' +
        dynExp +
        ' EXP</span> <span class="quest-reward-val" style="color:var(--gold)">+' +
        dynGold +
        " złota</span></div>" +
        (complete
          ? '<button class="btn btn-primary" style="max-width:200px;margin-top:12px" onclick="App.claimArenaQuest()">Odbierz nagrodę</button>'
          : "") +
        '<div style="margin-top:8px;color:var(--text3);font-size:0.78rem">Ukończone: ' +
        data.completedCount +
        " / " +
        data.totalQuests +
        "</div>";
    }
    var glow = data.isComplete ? " quest-done-glow" : "";
    return (
      '<div class="quest-box' +
      glow +
      '" style="margin-top:16px">' +
      '<span class="quest-type-badge arena">Arena</span>' +
      '<div class="quest-title">' +
      (q ? esc(q.title) : "Zadania areny") +
      "</div>" +
      inner +
      "</div>"
    );
  };

  App.claimArenaQuest = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/arena-quest/claim", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderQuests();
      App.showNotification(
        "Nagroda odebrana! +" +
          data.reward.exp +
          " EXP, +" +
          data.reward.gold +
          " złota",
        "success",
      );
      if (data.levelUps && data.levelUps > 0)
        App.showNotification(
          "Awans na poziom " + App.state.character.level + "!",
          "levelup",
        );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.buildExpeditionQuestHtml = function (data) {
    if (!data) return "";
    var q = data.quest;
    var char = App.state.character;
    var dynExp = data.dynamicExp || (char ? char.level * 20 : 20);
    var dynGold = data.dynamicGold || (char ? char.level * 15 : 15);
    var inner;
    if (!q) {
      inner =
        '<div class="all-quests-done" style="font-size:0.85rem">✦ Ukończyłeś wszystkie 10 zadań wypraw! ✦</div>';
    } else {
      var complete = data.isComplete;
      inner =
        '<div class="quest-desc">' +
        esc(q.description || q.title) +
        "</div>" +
        '<div class="quest-reward"><span class="quest-reward-label">Nagroda:</span> <span class="quest-reward-val">+' +
        dynExp +
        ' EXP</span> <span class="quest-reward-val" style="color:var(--gold)">+' +
        dynGold +
        " złota</span></div>" +
        (complete
          ? '<button class="btn btn-primary" style="max-width:200px;margin-top:12px" onclick="App.claimExpeditionQuest()">Odbierz nagrodę</button>'
          : "") +
        '<div style="margin-top:8px;color:var(--text3);font-size:0.78rem">Ukończone: ' +
        data.completedCount +
        " / " +
        data.totalQuests +
        "</div>";
    }
    var glow = data.isComplete ? " quest-done-glow" : "";
    return (
      '<div class="quest-box' +
      glow +
      '" style="margin-top:16px">' +
      '<span class="quest-type-badge expedition">Wyprawa</span>' +
      '<div class="quest-title">' +
      (q ? esc(q.title) : "Zadania wypraw") +
      "</div>" +
      inner +
      "</div>"
    );
  };

  App.claimExpeditionQuest = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/expedition-quest/claim", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderQuests();
      App.showNotification(
        "Nagroda odebrana! +" +
          data.reward.exp +
          " EXP, +" +
          data.reward.gold +
          " złota",
        "success",
      );
      if (data.levelUps && data.levelUps > 0)
        App.showNotification(
          "Awans na poziom " + App.state.character.level + "!",
          "levelup",
        );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.showNews = async function () {
    try {
      var res = await fetch("/api/game/news");
      if (!res.ok) return;
      var data = await res.json();
      var modal = document.getElementById("news-modal");
      var textEl = document.getElementById("news-modal-text");
      var dateEl = document.getElementById("news-modal-date");
      if (!modal || !textEl) return;
      textEl.textContent = data.text || "Brak aktualności.";
      if (data.updatedAt && dateEl) {
        var d = new Date(data.updatedAt);
        dateEl.textContent =
          "Ostatnia aktualizacja: " + d.toLocaleString("pl-PL");
      } else if (dateEl) {
        dateEl.textContent = "";
      }
      if (data.updatedAt)
        localStorage.setItem("mg_news_seen", String(data.updatedAt));
      var btn = document.getElementById("nav-news");
      if (btn) btn.classList.remove("ticket-unread");
      modal.classList.remove("hidden");
    } catch (e) {}
  };

  App._checkNewsUnread = async function () {
    try {
      var res = await fetch("/api/game/news");
      if (!res.ok) return;
      var data = await res.json();
      if (!data.updatedAt) return;
      var seen = parseInt(localStorage.getItem("mg_news_seen") || "0", 10);
      if (data.updatedAt > seen) {
        var btn = document.getElementById("nav-news");
        if (btn) btn.classList.add("ticket-unread");
      }
    } catch (e) {}
  };

  App.closeNewsModal = function () {
    var modal = document.getElementById("news-modal");
    if (modal) modal.classList.add("hidden");
  };

  App.showFaq = function () {
    var modal = document.getElementById("faq-modal");
    if (modal) modal.classList.remove("hidden");
  };

  App.closeFaqModal = function () {
    var modal = document.getElementById("faq-modal");
    if (modal) modal.classList.add("hidden");
  };

  App.showSupport = function () {
    var modal = document.getElementById("support-modal");
    if (modal) modal.classList.remove("hidden");
  };

  App.closeSupportModal = function () {
    var modal = document.getElementById("support-modal");
    if (modal) modal.classList.add("hidden");
  };

  App.KRONIKA_FILTERS = [
    {
      id: "levelup",
      label: "⬆ Awanse",
      test: function (m) {
        return /osiągnął poziom|poziom Wydobywania/.test(m);
      },
    },
    {
      id: "newplayer",
      label: "👤 Nowi gracze",
      test: function (m) {
        return /stanął u wrót|przybył do Khorinis i jest gotów|zmienił swój nick/.test(
          m,
        );
      },
    },
    {
      id: "activity",
      label: "⚔ Aktywności",
      test: function (m) {
        return /wyruszył na polowanie|stanął na warcie|wyruszył na zbieractwo|zakończył zbieractwo|zakończył służbę|rozpoczął warzenie|ukończył warzenie|udał się do|skrzynię w kopalni/.test(
          m,
        );
      },
    },
    {
      id: "quest",
      label: "📜 Zadania",
      test: function (m) {
        return /ukończył zadanie/.test(m);
      },
    },
    {
      id: "arena",
      label: "🏟 Arena",
      test: function (m) {
        return /Arenę Khorinis|Arenie Khorinis|pokonał wszystkich \d+/.test(m);
      },
    },
    {
      id: "shop",
      label: "🛒 Handel i rzemiosło",
      test: function (m) {
        return /nabył|wytworzył|nauczył się umiejętności|Miksturę|kupił działkę|odebrał/.test(
          m,
        );
      },
    },
    {
      id: "crime",
      label: "🗡 Przestępczość",
      test: function (m) {
        return /okradł|próbował okraść|wygrał.*Karczmarza|włamał się|włamać do Górnego|wtrącony do więzienia/.test(
          m,
        );
      },
    },
    {
      id: "war",
      label: "⚔ Wojny obozowe",
      test: function (m) {
        return /wypowiedział wojnę|zakończył wojnę|wygrał wojnę/.test(m);
      },
    },
    {
      id: "fishing",
      label: "🎣 Wędkarstwo",
      test: function (m) {
        return /złowił legendarną rybę|osiągnął poziom .* wędkowania/.test(m);
      },
    },
    {
      id: "cooking",
      label: "🍳 Gotowanie",
      test: function (m) {
        return /zjadł właśnie|osiągnął poziom .* gotowania/.test(m);
      },
    },
    {
      id: "lantern",
      label: "🏮 Czerwona Latarnia",
      test: function (m) {
        return /udał się do Czerwonej Latarni/.test(m);
      },
    },
    {
      id: "prayer",
      label: "🙏 Modlitwy",
      test: function (m) {
        return /pomodlił się do/.test(m);
      },
    },
  ];

  App._classifyFeedEvent = function (msg) {
    for (var i = 0; i < App.KRONIKA_FILTERS.length; i++) {
      if (App.KRONIKA_FILTERS[i].test(msg)) return App.KRONIKA_FILTERS[i].id;
    }
    return "other";
  };

  App._getKronikaFilterState = function () {
    try {
      var stored = localStorage.getItem("kronika_filters");
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    var def = {};
    App.KRONIKA_FILTERS.forEach(function (f) {
      def[f.id] = true;
    });
    return def;
  };

  App.applyKronikaFilters = function () {
    var state = App._getKronikaFilterState();
    var feed = document.getElementById("world-feed-body");
    if (!feed) return;
    Array.from(feed.querySelectorAll(".feed-event")).forEach(function (el) {
      var cat = el.getAttribute("data-category") || "other";
      el.style.display = cat === "other" || state[cat] !== false ? "" : "none";
    });
  };

  App.toggleKronikaFilters = function () {
    var panel = document.getElementById("kronika-filter-panel");
    var btn = document.getElementById("kronika-filter-btn");
    if (!panel) return;
    var opening = panel.classList.contains("hidden");
    panel.classList.toggle("hidden");
    if (btn) btn.classList.toggle("kronika-filter-active", opening);
  };

  App._renderKronikaFilterPanel = function () {
    var panel = document.getElementById("kronika-filter-panel");
    if (!panel) return;
    var state = App._getKronikaFilterState();
    var html = '<div class="kronika-filter-grid">';
    App.KRONIKA_FILTERS.forEach(function (f) {
      var checked = state[f.id] !== false;
      html +=
        '<label class="kronika-filter-item">' +
        '<input type="checkbox"' +
        (checked ? " checked" : "") +
        " onchange=\"App._onKronikaFilterChange('" +
        f.id +
        "',this.checked)\">" +
        esc(f.label) +
        "</label>";
    });
    html += "</div>";
    panel.innerHTML = html;
  };

  App._onKronikaFilterChange = function (id, checked) {
    try {
      var state = App._getKronikaFilterState();
      state[id] = checked;
      localStorage.setItem("kronika_filters", JSON.stringify(state));
    } catch (e) {}
    App.applyKronikaFilters();
  };

  App.addFeedEvent = function (ev) {
    const feed = document.getElementById("world-feed-body");
    if (!feed) return;
    const d = new Date(ev.timestamp || ev.time || Date.now());
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const msg = ev.message || ev.msg || "";
    const cat = App._classifyFeedEvent(msg);
    const state = App._getKronikaFilterState();
    const el = document.createElement("div");
    el.className = "feed-event";
    el.setAttribute("data-category", cat);
    if (cat !== "other" && state[cat] === false) el.style.display = "none";
    el.innerHTML =
      '<div class="feed-time">' + hh + ":" + mm + "</div>" + esc(msg);
    feed.insertBefore(el, feed.firstChild);
    while (feed.children.length > 30) feed.removeChild(feed.lastChild);
  };

  App.showNotification = function (msg, type) {
    const container = document.getElementById("notifications");
    if (!container) return;
    if (type === "levelup") App.sounds.play("LEVELUP.WAV");
    const el = document.createElement("div");
    el.className =
      "notification " +
      (type === "success"
        ? "success"
        : type === "error"
          ? "error"
          : type === "levelup"
            ? "levelup"
            : "");
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () {
      el.classList.add("out");
      setTimeout(() => el.remove(), 350);
    }, 4000);
  };

  App.showOfflineSummary = function (events) {
    if (!events || events.length === 0) return;
    const box = document.getElementById("offline-summary-box");
    if (!box) return;
    const items = events
      .map((ev) => {
        let icon = "📋",
          msg = "";
        if (ev.type === "hunt") {
          icon = "⚔";
          msg =
            "Zabiłeś " +
            esc(ev.kills) +
            "x " +
            esc(ev.monsterName || "potwora") +
            ", zdobywając " +
            esc(ev.expGained) +
            " EXP.";
        } else if (ev.type === "levelup") {
          icon = "★";
          msg = "Awansowałeś na poziom " + esc(ev.level) + "!";
        } else if (ev.type === "guard") {
          icon = "🛡";
          msg =
            "Przepracowałeś " +
            esc(ev.hours) +
            " godz. na warcie, zdobywając " +
            esc(ev.gold) +
            " złota.";
        } else if (ev.type === "foraging") {
          icon = "🍃";
          msg =
            "Ukończyłeś " +
            esc(ev.cycles) +
            " cykli zbieractwa, znajdując " +
            esc(ev.found ? ev.found.length : 0) +
            " przedmiotów.";
        } else if (ev.type === "foraging_levelup") {
          icon = "🍃";
          msg =
            "Osiągnąłeś poziom " +
            esc(ev.foragingLevel) +
            " zbieractwa — " +
            esc(
              App.FORAGING_LEVEL_NAMES[
                Math.min(ev.foragingLevel, App.FORAGING_LEVEL_NAMES.length - 1)
              ] || "",
            ) +
            "!";
        } else if (ev.type === "brew") {
          icon = "⚗";
          msg =
            "Uwarzone podczas nieobecności: " +
            esc(ev.potionName || ev.potionId) +
            "!";
        } else if (ev.type === "mining") {
          var _mn = {
            ore: "rudy",
            gold: "złota",
            sulphur: "siarki",
            coal: "węgla",
            iron: "żelaza",
            black_ore: "czarnej rudy",
          };
          icon = "⛏";
          msg =
            "Wydobyto " +
            esc(ev.found) +
            " bryłk" +
            (ev.found === 1 ? "ę" : ev.found < 5 ? "i" : "ek") +
            " " +
            (_mn[ev.materialType] || ev.materialType) +
            " podczas nieobecności.";
        } else if (ev.type === "mining_levelup") {
          icon = "⛏";
          msg =
            "Osiągnąłeś poziom " +
            esc(ev.miningLevel) +
            " wydobycia — " +
            esc(
              App.MINING_LEVEL_NAMES[
                Math.min(ev.miningLevel - 1, App.MINING_LEVEL_NAMES.length - 1)
              ] || "",
            ) +
            "!";
        } else if (ev.type === "fishing") {
          icon = "🎣";
          var _newSp = (ev.newSpecies || []).length;
          msg =
            "Złowiłeś " +
            esc(ev.caught) +
            " ryb podczas " +
            esc(ev.casts) +
            " rzutów. Trafiły do plecaka." +
            (_newSp > 0
              ? " Odkryłeś " +
                _newSp +
                " " +
                (_newSp === 1
                  ? "nowy gatunek"
                  : _newSp <= 4
                    ? "nowe gatunki"
                    : "nowych gatunków") +
                "!"
              : "") +
            (ev.levelUps > 0 ? " Nowy poziom wędkarstwa!" : "");
        } else if (ev.type === "cooking") {
          icon = "🍳";
          var _dishes = ev.dishes || [];
          var _dishNames = _dishes.map(function (d) {
            var info =
              App._getCookingDishInfo && App._getCookingDishInfo(d.itemId);
            return info
              ? esc(info.recipe.name) + " (" + esc(info.quality.name) + ")"
              : esc(d.itemId);
          });
          msg =
            "Ugotowano podczas nieobecności: " +
            (_dishNames.length ? _dishNames.join(", ") : "danie") +
            ". Poziom gotowania: " +
            esc(ev.cookingLevel) +
            ".";
        } else if (ev.type === "expedition") {
          icon = "🗺";
          var expItems = (ev.items || [])
            .map(function (i) {
              return esc(i.name) + (i.rare ? " ★" : "");
            })
            .join(", ");
          msg =
            'Wyprawa "' +
            esc(ev.expeditionName) +
            '" ukończona! Nagrody: ' +
            esc(ev.gold) +
            " złota, " +
            esc(ev.exp) +
            " exp" +
            (ev.levelUps > 0
              ? ", +" + ev.levelUps + " poziom" + (ev.levelUps > 1 ? "y" : "")
              : "") +
            (expItems ? ", " + expItems : "") +
            ".";
        } else if (ev.type === "arena") {
          icon = "🏟";
          var arenaRes =
            ev.reason === "completed"
              ? "Ukończyłeś całą arenę!"
              : "Poległeś na arenie (przeciwnik #" +
                esc(ev.highestOpponent) +
                ").";
          var _gdItems = App.state.gameData && App.state.gameData.items;
          var arenaItems = (ev.items || [])
            .map(function (it) {
              return (
                it.qty +
                "x " +
                esc(
                  (_gdItems &&
                    _gdItems[it.itemId] &&
                    _gdItems[it.itemId].name) ||
                    it.itemId,
                )
              );
            })
            .join(", ");
          msg =
            arenaRes +
            " Nagrody: " +
            esc(ev.gold) +
            " złota" +
            (arenaItems ? ", " + arenaItems : "") +
            ".";
        } else {
          msg = esc(ev.message || "");
        }
        return (
          '<div class="offline-event"><span class="ev-icon">' +
          icon +
          "</span><span>" +
          msg +
          "</span></div>"
        );
      })
      .join("");
    box.innerHTML =
      '<div class="offline-summary"><h4>☽ Co wydarzyło się podczas Twojej nieobecności:</h4>' +
      items +
      '<button id="btn-close-offline" class="btn btn-sm btn-secondary" style="margin-top:12px" onclick="App.closeOfflineSummary()">Zamknij</button></div>';
    box.classList.remove("hidden");
  };

  App.showInfoModal = function (title, msg) {
    var modal = document.getElementById("confirm-modal");
    if (!modal) {
      alert(msg);
      return;
    }
    var titleEl = document.getElementById("confirm-title");
    var msgEl = document.getElementById("confirm-msg");
    var okBtn = document.getElementById("confirm-ok");
    var cancelBtn = document.getElementById("confirm-cancel");
    if (titleEl) titleEl.textContent = title;
    if (msgEl) {
      msgEl.style.whiteSpace = "pre-line";
      msgEl.textContent = msg;
      var prev = document.getElementById("confirm-extra");
      if (prev) prev.remove();
    }
    if (cancelBtn) cancelBtn.style.display = "none";
    if (okBtn) {
      var fresh = okBtn.cloneNode(true);
      okBtn.parentNode.replaceChild(fresh, okBtn);
      okBtn = fresh;
      okBtn.textContent = "OK";
      okBtn.className = "btn btn-primary btn-sm";
      okBtn.style.display = "";
      okBtn.addEventListener("click", function () {
        modal.classList.add("hidden");
        var cb = document.getElementById("confirm-cancel");
        if (cb) {
          cb.style.display = "";
        }
        var ob = document.getElementById("confirm-ok");
        if (ob) {
          ob.textContent = "Potwierdź";
          ob.className = "btn btn-danger btn-sm";
        }
        var pm = document.getElementById("confirm-msg");
        if (pm) pm.style.whiteSpace = "";
      });
      okBtn.focus();
    }
    modal.classList.remove("hidden");
  };

  App.showConfirm = function (title, msg, onOk, onCancel, extraHtml) {
    const modal = document.getElementById("confirm-modal");
    if (!modal) {
      if (confirm(msg)) onOk();
      else if (onCancel) onCancel();
      return;
    }
    const titleEl = document.getElementById("confirm-title");
    const msgEl = document.getElementById("confirm-msg");
    let okBtn = document.getElementById("confirm-ok");
    let cancelBtn = document.getElementById("confirm-cancel");
    if (titleEl) titleEl.textContent = title;
    if (msgEl) {
      msgEl.textContent = msg;
      var _prevExtra = document.getElementById("confirm-extra");
      if (_prevExtra) _prevExtra.remove();
      if (extraHtml) {
        var _extraDiv = document.createElement("div");
        _extraDiv.id = "confirm-extra";
        _extraDiv.innerHTML = extraHtml;
        msgEl.after(_extraDiv);
      }
    }
    if (okBtn) {
      const fresh = okBtn.cloneNode(true);
      okBtn.parentNode.replaceChild(fresh, okBtn);
      okBtn = fresh;
    }
    if (cancelBtn) {
      const fresh = cancelBtn.cloneNode(true);
      cancelBtn.parentNode.replaceChild(fresh, cancelBtn);
      cancelBtn = fresh;
    }
    modal.classList.remove("hidden");
    if (okBtn) okBtn.focus();
    const doOk = function () {
      modal.classList.add("hidden");
      onOk();
    };
    const doCancel = function () {
      modal.classList.add("hidden");
      if (onCancel) onCancel();
    };
    if (okBtn) okBtn.addEventListener("click", doOk);
    if (cancelBtn) cancelBtn.addEventListener("click", doCancel);
  };

  App.showConfirmAsync = function (title, msg, extraHtml) {
    return new Promise(function (resolve) {
      App.showConfirm(
        title,
        msg,
        function () {
          resolve(true);
        },
        function () {
          resolve(false);
        },
        extraHtml,
      );
    });
  };
  App.showConfirmAsync._c9 = "v1k";

  App.closeOfflineSummary = function () {
    const box = document.getElementById("offline-summary-box");
    if (box) box.classList.add("hidden");
  };

  App.formatDuration = function (ms) {
    if (ms <= 0) return "0s";
    var totalSecs = Math.ceil(ms / 1000);
    var h = Math.floor(totalSecs / 3600);
    var m = Math.floor((totalSecs % 3600) / 60);
    var s = totalSecs % 60;
    if (h > 0) return h + "h" + (m > 0 ? " " + m + "min" : "");
    if (totalSecs < 120) return totalSecs + "s";
    return m + "min" + (s > 0 ? " " + s + "s" : "");
  };

  App.renderFarm = async function () {
    var container = document.getElementById("farm-container");
    if (!container) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/farm", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      var data = await res.json();
      if (!data.owned) {
        var char = App.state.character;
        var gold = char ? char.gold || 0 : 0;
        container.innerHTML =
          '<div class="farm-buy-box">' +
          '<div class="farm-buy-icon">🌱</div>' +
          '<div class="farm-buy-title">Kup działkę rolną</div>' +
          '<div class="farm-buy-desc">Zakup działkę 3×3 w okolicach Khorinis. Siej nasiona i zbieraj plony — uprawa działa niezależnie od polowania i warty.</div>' +
          '<div class="farm-buy-price">Koszt: <strong style="color:var(--gold)">300 złota</strong> (masz: ' +
          gold +
          " zł)</div>" +
          '<button class="btn btn-primary" style="max-width:240px;margin-top:12px"' +
          (gold < 300 ? " disabled" : "") +
          ' onclick="App.buyFarm()">Kup działkę (300 zł)</button>' +
          "</div>";
        return;
      }
      App.state.farmPlots = data.plots;
      App.state.farmFetchTime = Date.now();
      App.renderFarmGrid();
    } catch (e) {}
  };

  App.renderFarmGrid = function () {
    var container = document.getElementById("farm-container");
    if (!container || !App.state.farmPlots) return;
    var elapsed = Date.now() - (App.state.farmFetchTime || Date.now());
    var readyCount = 0;
    var gridHtml = '<div class="farm-grid">';
    App.state.farmPlots.forEach(function (plot, i) {
      var state = plot.state;
      var remainingMs = plot.remainingMs || 0;
      var progress = plot.progress || 0;
      if (state === "growing") {
        remainingMs = Math.max(0, remainingMs - elapsed);
        if (remainingMs <= 0) {
          state = "ready";
        } else {
          var growthMs = App.SEED_DEFINITIONS[plot.seedId]
            ? App.SEED_DEFINITIONS[plot.seedId].growthMs
            : 3600000;
          progress = 1 - remainingMs / growthMs;
        }
      }
      if (state === "ready") readyCount++;
      gridHtml += App.renderPlotCell(
        {
          state: state,
          remainingMs: remainingMs,
          progress: progress,
          seedId: plot.seedId,
          yieldItemId: plot.yieldItemId,
        },
        i,
      );
    });
    gridHtml += "</div>";
    if (readyCount >= 2) {
      gridHtml +=
        '<div style="margin-top:10px;text-align:center"><button class="btn btn-primary btn-sm" onclick="App.harvestAll()" style="width:auto;margin-top:0">🌾 Zbierz wszystko (' +
        readyCount +
        ")</button></div>";
    }
    var _farmPotBar = App._renderPotionQuickBar(["mikstura_wzrostu"]);
    if (_farmPotBar) gridHtml += _farmPotBar;
    container.innerHTML = gridHtml;
  };

  App.renderPlotCell = function (plot, idx) {
    if (plot.state === "empty") {
      return (
        '<div class="farm-plot empty" onclick="App.showSeedSelector(' +
        idx +
        ')">' +
        '<div class="plot-icon">＋</div>' +
        '<div class="plot-label">Wolna</div>' +
        "</div>"
      );
    } else if (plot.state === "growing") {
      var pct = Math.round((plot.progress || 0) * 100);
      var remaining = App.formatDuration(plot.remainingMs || 0);
      var seedDef = App.SEED_DEFINITIONS[plot.seedId] || {};
      return (
        '<div class="farm-plot growing">' +
        '<div class="plot-icon">🌿</div>' +
        '<div class="plot-label">' +
        (seedDef.name || plot.seedId) +
        "</div>" +
        '<div class="plot-progress"><div class="plot-progress-fill" style="width:' +
        pct +
        '%"></div></div>' +
        '<div class="plot-time">' +
        remaining +
        "</div>" +
        "</div>"
      );
    } else {
      var seedDef2 = App.SEED_DEFINITIONS[plot.seedId] || {};
      var yieldName = seedDef2.yieldName || plot.yieldItemId || "Plon";
      return (
        '<div class="farm-plot ready">' +
        '<div class="plot-icon">🌻</div>' +
        '<div class="plot-label">' +
        yieldName +
        "</div>" +
        '<button class="plot-harvest-btn" onclick="App.harvestPlot(' +
        idx +
        ')">Zbierz</button>' +
        "</div>"
      );
    }
  };

  App.buyFarm = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/farm/buy", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
        App.updateCharacterUI(App.state.character);
      }
      App.showNotification("Kupiono działkę rolną!", "success");
      App.state.farmPlots = data.plots;
      App.state.farmFetchTime = Date.now();
      App.renderFarmGrid();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.showSeedSelector = function (plotIdx) {
    var char = App.state.character;
    if (!char) return;
    App.state.selectedSeedPlotIndex = plotIdx;
    var modal = document.getElementById("seed-modal");
    var listEl = document.getElementById("seed-modal-list");
    if (!modal || !listEl) return;
    var inventory = char.inventory || [];
    var seedIds = Object.keys(App.SEED_DEFINITIONS);
    var html = "";
    var hasSeeds = false;
    seedIds.forEach(function (seedId) {
      var invItem = inventory.find(function (i) {
        return i.itemId === seedId;
      });
      if (invItem) {
        hasSeeds = true;
        var def = App.SEED_DEFINITIONS[seedId];
        html +=
          '<div class="seed-option" onclick="App.confirmSow(\'' +
          seedId +
          "'," +
          plotIdx +
          ')">' +
          '<div class="seed-name">' +
          def.name +
          "</div>" +
          '<div class="seed-info">Czas wzrostu: ' +
          App.formatDuration(def.growthMs) +
          " → <strong>" +
          def.yieldName +
          "</strong></div>" +
          '<div class="seed-qty">W plecaku: x' +
          invItem.quantity +
          "</div>" +
          "</div>";
      }
    });
    if (!hasSeeds) {
      html =
        '<div style="color:var(--text3);font-size:0.85rem;padding:10px 0">Nie masz żadnych nasion.<br>Wyrusz na Zbieractwo, aby je znaleźć.</div>';
    }
    listEl.innerHTML = html;
    modal.classList.remove("hidden");
  };

  App.closeSeedModal = function () {
    var modal = document.getElementById("seed-modal");
    if (modal) modal.classList.add("hidden");
    App.state.selectedSeedPlotIndex = null;
  };

  App.confirmSow = async function (seedId, plotIdx) {
    App.closeSeedModal();
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/farm/sow", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ plotIndex: plotIdx, seedId: seedId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.inventory && App.state.character)
        App.state.character.inventory = data.inventory;
      if (data.plots) {
        App.state.farmPlots = data.plots;
        App.state.farmFetchTime = Date.now();
      }
      if (
        data.dailyQuestUpdate &&
        App.state.character &&
        App.state.character.dailyQuest
      ) {
        App.state.character.dailyQuest.progress =
          data.dailyQuestUpdate.progress;
        App.state.character.dailyQuest.completed =
          data.dailyQuestUpdate.completed;
        if (App.state.currentSection === "quests") App.updateDailyQuestUI();
      }
      App.showNotification("Zasiano nasiona!", "success");
      App.renderFarmGrid();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.harvestPlot = async function (plotIdx) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/farm/harvest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ plotIndex: plotIdx }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.inventory && App.state.character)
        App.state.character.inventory = data.inventory;
      if (data.plots) {
        App.state.farmPlots = data.plots;
        App.state.farmFetchTime = Date.now();
      }
      var gd = App.state.gameData;
      var itemName =
        gd && gd.items && gd.items[data.harvested]
          ? gd.items[data.harvested].name
          : data.harvested || "plon";
      App.showNotification("Zebrano: " + itemName + "!", "success");
      App.renderFarmGrid();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.harvestAll = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/farm/harvest-all", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.inventory && App.state.character)
        App.state.character.inventory = data.inventory;
      if (data.plots) {
        App.state.farmPlots = data.plots;
        App.state.farmFetchTime = Date.now();
      }
      var names = (data.harvested || [])
        .map(function (h) {
          return h.qty + "x " + h.name;
        })
        .join(", ");
      App.showNotification("Zebrano: " + names, "success");
      App.renderFarmGrid();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._foragingXpNeeded = function (level) {
    var table = App.FORAGING_XP_TABLE;
    if (level >= 1 && level <= 9) return table[level];
    return Math.floor(45000 * Math.pow(1.35, level - 9));
  };

  App.renderForagingView = function () {
    var container = document.getElementById("foraging-container");
    if (!container) return;
    var char = App.state.character;
    var gd = App.state.gameData;
    var activity = char ? char.activity || {} : {};
    var isForaging = activity.type === "foraging";
    var foragingLevel = (char && char.foragingLevel) || 1;
    var foragingXp = (char && char.foragingXp) || 0;
    var xpNeeded = App._foragingXpNeeded(foragingLevel);
    var levelName =
      App.FORAGING_LEVEL_NAMES[
        Math.min(foragingLevel, App.FORAGING_LEVEL_NAMES.length - 1)
      ] || "Poziom " + foragingLevel;
    var xpPct = Math.min(100, Math.round((foragingXp / xpNeeded) * 100));
    var foragingPotionActive =
      char &&
      char.activeEffects &&
      char.activeEffects.foragingPotion &&
      char.activeEffects.foragingPotion.expiresAt > Date.now();
    var foragingPotionRem = foragingPotionActive
      ? Math.max(0, char.activeEffects.foragingPotion.expiresAt - Date.now())
      : 0;
    var kleptomanBonus = char && char.skills && char.skills.kleptoman ? 1 : 0;
    var _wxForage = App._weatherCurrentEffect;
    var _wxForageExp =
      _wxForage && _wxForage.type === "forage_exp" ? _wxForage.value : 0;

    var levelHeader =
      '<div class="foraging-level-header">' +
      '<div class="foraging-level-badge">Poz. ' +
      foragingLevel +
      "</div>" +
      '<div class="foraging-level-info">' +
      '<span class="foraging-level-name">' +
      esc(levelName) +
      "</span>" +
      '<div class="foraging-xp-bar-wrap">' +
      '<div class="foraging-xp-bar"><div class="foraging-xp-fill" style="width:' +
      xpPct +
      '%"></div></div>' +
      '<span class="foraging-xp-text">' +
      foragingXp +
      " / " +
      xpNeeded +
      " XP</span>" +
      "</div>" +
      "</div>" +
      (foragingPotionActive
        ? '<div class="foraging-potion-badge">Wywar: ' +
          App.formatDuration(foragingPotionRem) +
          "</div>"
        : "") +
      "</div>";

    if (isForaging) {
      var activeArea =
        App.FORAGING_AREAS.find(function (a) {
          return a.id === activity.areaId;
        }) || App.FORAGING_AREAS[0];
      var cycleDur = activeArea.cycleDurationMs;
      var elapsed = App.state.foragingLocalCycleStart
        ? Date.now() - App.state.foragingLocalCycleStart
        : 0;
      var pct = Math.min(100, Math.round((elapsed / cycleDur) * 100));
      var remaining = Math.max(0, cycleDur - elapsed);
      var recentDrops = App.state.foragingRecentDrops || [];
      var recentHtml = recentDrops.length
        ? recentDrops
            .map(function (n) {
              return '<span class="foraging-recent-item">' + esc(n) + "</span>";
            })
            .join("")
        : '<span style="color:var(--text3);font-size:0.8rem">Brak znalezisk w tej sesji</span>';
      container.innerHTML =
        levelHeader +
        '<div class="foraging-active-box">' +
        '<div class="foraging-active-header">' +
        '<div class="foraging-icon">🍃</div>' +
        "<div>" +
        '<div class="foraging-title">' +
        esc(activeArea.name) +
        "</div>" +
        '<div class="foraging-subtitle">Następne znalezisko za: <strong class="foraging-remaining">' +
        App.formatDuration(remaining) +
        "</strong></div>" +
        "</div>" +
        "</div>" +
        '<div class="foraging-cycle-bar"><div class="foraging-cycle-fill" style="width:' +
        pct +
        '%"></div></div>' +
        '<div class="foraging-stats">' +
        "<span>Cykle: <strong>" +
        (activity.totalCycles || 0) +
        "</strong></span>" +
        "<span>Znaleziska: <strong>" +
        (activity.totalFound || 0) +
        "</strong></span>" +
        "<span>XP/cykl: <strong>" +
        (activeArea.xpPerCycle + kleptomanBonus + _wxForageExp) +
        (kleptomanBonus
          ? ' <span style="color:var(--gold);font-size:0.8em">(+' +
            kleptomanBonus +
            ")</span>"
          : "") +
        (_wxForageExp
          ? ' <span style="color:#4ab04a;font-size:0.8em">(+' +
            _wxForageExp +
            " pogoda)</span>"
          : "") +
        "</strong></span>" +
        "</div>" +
        '<div class="foraging-recent-drops"><span class="foraging-recent-label">Ostatnie znaleziska:</span>' +
        recentHtml +
        "</div>" +
        '<button class="btn btn-danger btn-sm" style="margin-top:16px" onclick="App.stopForaging()">Zakończ zbieractwo</button>' +
        "</div>";
    } else {
      var cardsHtml = App.FORAGING_AREAS.map(function (area) {
        var locked = foragingLevel < area.levelReq;
        var dropsHtml = area.drops
          .map(function (d) {
            var itemName =
              gd && gd.items && gd.items[d.itemId]
                ? gd.items[d.itemId].name
                : d.itemId;
            var chancePct = Math.round(d.chance * 100);
            if (foragingPotionActive && d.rare)
              chancePct = Math.round(d.chance * 2 * 100);
            return (
              '<div class="foraging-drop-item">' +
              '<span class="foraging-drop-chance' +
              (d.rare ? " rare" : "") +
              '">' +
              chancePct +
              "%</span> " +
              esc(itemName) +
              (d.rare
                ? ' <span class="foraging-drop-rare">rzadkie</span>'
                : "") +
              "</div>"
            );
          })
          .join("");
        var _cSec = area.cycleDurationMs / 1000;
        var cycleStr =
          _cSec >= 60
            ? Math.floor(_cSec / 60) +
              "min " +
              (_cSec % 60 ? (_cSec % 60) + "s" : "")
            : _cSec + "s";
        cycleStr = cycleStr.trim();
        return (
          '<div class="foraging-area-card' +
          (locked ? " locked" : "") +
          '">' +
          '<div class="foraging-area-top">' +
          '<div class="foraging-area-name">' +
          esc(area.name) +
          "</div>" +
          '<div class="foraging-area-meta">' +
          '<span class="foraging-area-cycle">' +
          cycleStr +
          "/cykl</span>" +
          '<span class="foraging-area-xp">+' +
          (area.xpPerCycle + kleptomanBonus) +
          " XP" +
          (kleptomanBonus
            ? ' <span style="color:var(--gold);font-size:0.85em">(+1 Kleptoman)</span>'
            : "") +
          "</span>" +
          "</div>" +
          "</div>" +
          '<div class="foraging-area-desc">' +
          esc(area.description) +
          "</div>" +
          '<div class="foraging-drops-info" style="margin:8px 0">' +
          dropsHtml +
          "</div>" +
          (locked
            ? '<div class="foraging-area-locked-label">Wymagany poziom zbieractwa: ' +
              area.levelReq +
              "</div>"
            : '<button class="btn btn-primary btn-sm" onclick="App.startForaging(\'' +
              area.id +
              "')\">Wyrusz</button>") +
          "</div>"
        );
      }).join("");
      container.innerHTML =
        levelHeader + '<div class="foraging-area-grid">' + cardsHtml + "</div>";
    }
  };

  App.startForaging = function (areaId) {
    if (!areaId) return;
    var char = App.state.character;
    var _arenaActive = char && char.arenaState && char.arenaState.active;
    if (_arenaActive) {
      App.showNotification(
        "Jesteś na arenie. Zaczekaj na jej zakończenie.",
        "error",
      );
      return;
    }
    if (char && char.activity && char.activity.type) {
      var labels = {
        hunting: "polowanie",
        guard: "wartę",
        brewing: "warzenie mikstury",
        mining: "wydobycie w kopalni",
        fishing: "wędkowanie",
        cooking: "gotowanie",
      };
      var actLabel = labels[char.activity.type];
      if (actLabel) {
        var extra =
          char.activity.type === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : char.activity.type === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        App.showConfirm(
          "Przerwać aktywność?",
          "Rozpoczęcie zbieractwa przerwie aktualną " +
            actLabel +
            "." +
            extra +
            " Kontynuować?",
          function () {
            App.doStartForaging(areaId, true);
          },
        );
        return;
      }
    }
    App.doStartForaging(areaId);
  };

  App.doStartForaging = async function (areaId, force) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/foraging/start", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ areaId: areaId, force: !!force }),
      });
      var data = await res.json();
      if (res.status === 409 && data.code === "activity_active") {
        var _aL = {
          hunting: "polowanie",
          guard: "wartę",
          foraging: "zbieractwo",
          brewing: "warzenie mikstury",
          mining: "wydobycie w kopalni",
          fishing: "wędkowanie",
          cooking: "gotowanie",
        };
        var _ex =
          data.currentActivity === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : data.currentActivity === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        var _ok = await App.showConfirmAsync(
          "Twoja postać jest zajęta",
          "Aktualnie trwa " +
            (_aL[data.currentActivity] || "inna aktywność") +
            ". Przerwać i rozpocząć zbieractwo?" +
            _ex,
        );
        if (_ok) App.doStartForaging(areaId, true);
        return;
      }
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.foragingRecentDrops = [];
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      } else if (data.activity && App.state.character) {
        App.state.character.activity = data.activity;
      }
      App.state.foragingLocalCycleStart = Date.now();
      App.updateCharacterUI(App.state.character);
      App.renderActivityDisplay();
      App.renderForagingView();
      if (App.state.currentSection === "guard") App.renderGuardView();
      App.showNotification(
        "Wyruszasz: " +
          ((
            App.FORAGING_AREAS.find(function (a) {
              return a.id === areaId;
            }) || {}
          ).name || "zbieractwo") +
          "!",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.stopForaging = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/foraging/stop", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
      }
      App.state.foragingLocalCycleStart = null;
      App.updateCharacterUI(App.state.character);
      App.renderActivityDisplay();
      App.renderForagingView();
      var stats = data.stats || {};
      App.showNotification(
        "Zakończono zbieractwo. Cykli: " +
          (stats.totalCycles || 0) +
          ", znalezisk: " +
          (stats.totalFound || 0) +
          ".",
        "default",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.onBrewComplete = function (data) {
    var char = App.state.character;
    if (!char) return;
    char.activity = data.activity || { type: null };
    App.fixServerTimestamps(char);
    var existing = (char.inventory || []).find(function (x) {
      return x.itemId === data.potionId;
    });
    if (existing) existing.quantity++;
    else {
      char.inventory = char.inventory || [];
      char.inventory.push({ itemId: data.potionId, quantity: 1 });
    }
    if (data.dailyQuestUpdate && char.dailyQuest) {
      char.dailyQuest.progress = data.dailyQuestUpdate.progress;
      char.dailyQuest.completed = data.dailyQuestUpdate.completed;
      if (App.state.currentSection === "quests") App.updateDailyQuestUI();
    }
    App.updateCharacterUI(char);
    App.renderActivityDisplay();
    if (App.state.currentSection === "alchemy") App.renderAlchemy();
    if (App.state.currentSection === "bag") App.renderBag();
    var nextMsg =
      char.activity && char.activity.type === "brewing"
        ? " Rozpoczęto kolejne warzenie."
        : "";
    App.showNotification(
      "Mikstura uwarzona: " +
        esc(data.potionName || data.potionId) +
        "!" +
        nextMsg,
      "success",
    );
  };

  App.onEffectExpired = function (data) {
    var char = App.state.character;
    if (!char) return;
    if (data.effectType === "hunterPotion" && char.activeEffects) {
      delete char.activeEffects.hunterPotion;
      App.showNotification("Efekt Mikstury Łowcy wygasł.", "default");
      if (App.state.currentSection === "alchemy") App.renderAlchemy();
    }
    if (data.effectType === "minerPotion" && char.activeEffects) {
      delete char.activeEffects.minerPotion;
      var mPill = document.getElementById("m-effect-pill");
      if (mPill) mPill.style.display = "none";
      App.showNotification("Efekt Mikstury Kopacza wygasł.", "default");
      if (App.state.currentSection === "alchemy") App.renderAlchemy();
      if (App.state.currentSection === "mine") App.renderMiningView();
    }
    if (data.effectType === "beliarPrayer" && char.activeEffects) {
      delete char.activeEffects.beliarPrayer;
      var ppBel = document.getElementById("prayer-effect-pill");
      if (ppBel) ppBel.style.display = "none";
      App.showNotification("Błogosławieństwo Beliara wygasło.", "default");
      if (App.state.currentSection === "prayer") App.renderPrayer();
      if (App.state.currentSection === "bag") App.renderBag();
    }
    if (data.effectType === "innosPrayer" && char.activeEffects) {
      delete char.activeEffects.innosPrayer;
      var ppInn = document.getElementById("prayer-effect-pill");
      if (ppInn) ppInn.style.display = "none";
      App.showNotification("Błogosławieństwo Innosa wygasło.", "default");
      if (App.state.currentSection === "prayer") App.renderPrayer();
      if (App.state.currentSection === "bag") App.renderBag();
    }
    if (data.effectType === "foragingPotion" && char.activeEffects) {
      delete char.activeEffects.foragingPotion;
      App.showNotification("Efekt Wywaru Zielarza wygasł.", "default");
      if (App.state.currentSection === "foraging") App.renderForagingView();
      if (App.state.currentSection === "alchemy") App.renderAlchemy();
    }
    if (data.effectType === "monsterSlayerPotion" && char.activeEffects) {
      delete char.activeEffects.monsterSlayerPotion;
      App.showNotification("Efekt Wywaru Pogromcy wygasł.", "default");
      if (App.state.currentSection === "alchemy") App.renderAlchemy();
    }
    if (data.effectType === "redLanternBuff" && char.activeEffects) {
      delete char.activeEffects.redLanternBuff;
      App.showNotification(
        "Błogosławieństwo Czerwonej Latarni wygasło.",
        "default",
      );
      if (App.state.currentSection === "red-lantern") App.renderRedLantern();
    }
  };

  App.setCraftTab = function (tab) {
    App.state.craftTab = tab;
    App.renderCrafting();
  };

  App.renderCrafting = function () {
    var container = document.getElementById("crafting-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div style="color:var(--text3)">Brak danych postaci.</div>';
      return;
    }
    var recipes = App.state.craftingRecipes || [];
    var gd = App.state.gameData;
    var items = gd ? gd.items || {} : {};
    var rings = gd ? gd.rings || [] : [];
    var amulets = gd ? gd.amulets || [] : [];
    var belts = gd ? gd.belts || [] : [];
    var tab = App.state.craftTab || "materials";

    var ringIds = new Set(
      rings.map(function (r) {
        return r.id;
      }),
    );
    var amuletIds = new Set(
      amulets.map(function (a) {
        return a.id;
      }),
    );
    var beltIds = new Set(
      belts.map(function (b) {
        return b.id;
      }),
    );

    function recipeTab(recipe) {
      var outId = recipe.outputs[0] && recipe.outputs[0].itemId;
      if (ringIds.has(outId)) return "rings";
      if (amuletIds.has(outId)) return "amulets";
      if (beltIds.has(outId)) return "belts";
      return "materials";
    }

    function getItemName(itemId) {
      var r = rings.find(function (x) {
        return x.id === itemId;
      });
      if (r) return r.name;
      var a = amulets.find(function (x) {
        return x.id === itemId;
      });
      if (a) return a.name;
      var b = belts.find(function (x) {
        return x.id === itemId;
      });
      if (b) return b.name;
      return (items[itemId] && items[itemId].name) || itemId;
    }

    function getQty(itemId) {
      var inv = (char.inventory || []).find(function (x) {
        return x.itemId === itemId;
      });
      return inv ? inv.quantity : 0;
    }

    var TABS = [
      { id: "materials", label: "🪨 Materiały" },
      { id: "rings", label: "💍 Pierścienie" },
      { id: "amulets", label: "📿 Amulety" },
      { id: "belts", label: "🪢 Pasy" },
    ];

    var html = '<div class="rank-tab-bar" style="margin-bottom:12px">';
    TABS.forEach(function (t) {
      html +=
        '<button class="rank-tab-btn' +
        (tab === t.id ? " active" : "") +
        '" onclick="App.setCraftTab(\'' +
        t.id +
        "')\">" +
        t.label +
        "</button>";
    });
    html += "</div>";

    var filtered = recipes.filter(function (r) {
      return recipeTab(r) === tab;
    });

    if (filtered.length === 0) {
      html +=
        '<div class="crafting-empty">Brak przepisów w tej kategorii.</div>';
      container.innerHTML = html;
      return;
    }

    html += '<div class="crafting-list">';
    filtered.forEach(function (recipe) {
      var canCraft = recipe.inputs.every(function (inp) {
        return getQty(inp.itemId) >= inp.quantity;
      });
      html +=
        '<div class="crafting-recipe' +
        (canCraft ? "" : " crafting-recipe-disabled") +
        '">';
      html +=
        '<div class="crafting-recipe-name">' + esc(recipe.name) + "</div>";
      html += '<div class="crafting-recipe-body">';
      html += '<div class="crafting-inputs">';
      recipe.inputs.forEach(function (inp) {
        var have = getQty(inp.itemId);
        var enough = have >= inp.quantity;
        html +=
          '<div class="crafting-mat' +
          (enough ? "" : " crafting-mat-missing") +
          '">';
        html +=
          '<span class="crafting-mat-name">' +
          esc(getItemName(inp.itemId)) +
          "</span>";
        html +=
          '<span class="crafting-mat-qty">' +
          have +
          "/" +
          inp.quantity +
          "</span>";
        html += "</div>";
      });
      html += "</div>";
      html += '<div class="crafting-arrow">→</div>';
      html += '<div class="crafting-outputs">';
      recipe.outputs.forEach(function (out) {
        var outRing = rings.find(function (r) {
          return r.id === out.itemId;
        });
        var outAmulet = amulets.find(function (a) {
          return a.id === out.itemId;
        });
        var outBelt = belts.find(function (b) {
          return b.id === out.itemId;
        });
        var outBonus =
          outRing && outRing.damageBonus
            ? outRing.damageBonus
            : outAmulet && outAmulet.damageBonus
              ? outAmulet.damageBonus
              : outBelt && outBelt.damageBonus
                ? outBelt.damageBonus
                : 0;
        var owned = getQty(out.itemId);
        html += '<div class="crafting-mat">';
        html +=
          '<span class="crafting-mat-name">' +
          esc(getItemName(out.itemId)) +
          "</span>";
        html +=
          '<span class="crafting-mat-qty">x' +
          out.quantity +
          (owned > 0
            ? ' <span style="color:var(--text3)">(masz: ' + owned + ")</span>"
            : "") +
          "</span>";
        html += "</div>";
        if (outBonus) {
          html +=
            '<div style="font-size:0.75rem;color:#e57373;margin-top:2px">+' +
            outBonus +
            " do Obrażeń</div>";
        }
      });
      html += "</div>";
      html += "</div>";
      if (canCraft) {
        html +=
          '<button class="btn btn-primary btn-sm" onclick="App.confirmCraftItem(\'' +
          esc(recipe.id) +
          "','" +
          esc(recipe.name) +
          "')\">Wytworz</button>";
      } else {
        html +=
          '<button class="btn btn-secondary btn-sm" disabled>Brak surowców</button>';
      }
      html += "</div>";
    });
    html += "</div>";
    container.innerHTML = html;
  };

  App.confirmCraftItem = function (recipeId, recipeName) {
    App.showConfirm(
      "Wytworzyć przedmiot?",
      "Czy na pewno chcesz wytworzyć: " +
        recipeName +
        "?\nZużyte surowce zostaną usunięte z ekwipunku.",
      function () {
        App.craftItem(recipeId);
      },
    );
  };

  App.craftItem = async function (recipeId) {
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/crafting/craft", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ recipeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderCrafting();
      App.sounds.play("ANVILHIT01.WAV");
      App.showNotification(
        "Wytworzono: " + (data.crafted || "przedmiot") + "!",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderAlchemy = function () {
    var container = document.getElementById("alchemy-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) return;
    var gd = App.state.gameData;
    var items = gd ? gd.items || {} : {};
    var isBrewing = !!(char.activity && char.activity.type === "brewing");
    var html = "";

    html +=
      '<div class="alchemy-lore">' +
      "<p><em>Constantino </em> stoi w wejściu pracowni z ponurą miną, lepiej robić swoje i nie zawracać mu głowy.</p>" +
      "</div>";

    if (char.activeEffects && char.activeEffects.hunterPotion) {
      var effRem = Math.max(
        0,
        char.activeEffects.hunterPotion.expiresAt - Date.now(),
      );
      html +=
        '<div class="alchemy-active-effect">' +
        '<span class="alchemy-effect-icon">⚔</span>' +
        "<span>Mikstura Łowcy aktywna — wygasa za <strong>" +
        App.formatDuration(effRem) +
        "</strong></span>" +
        "</div>";
    }
    if (char.activeEffects && char.activeEffects.minerPotion) {
      var mpRem = Math.max(
        0,
        char.activeEffects.minerPotion.expiresAt - Date.now(),
      );
      html +=
        '<div class="alchemy-active-effect">' +
        '<span class="alchemy-effect-icon">⛏</span>' +
        "<span>Mikstura Kopacza aktywna — wygasa za <strong>" +
        App.formatDuration(mpRem) +
        "</strong></span>" +
        "</div>";
    }
    if (char.activeEffects && char.activeEffects.foragingPotion) {
      var fpAlchRem = Math.max(
        0,
        char.activeEffects.foragingPotion.expiresAt - Date.now(),
      );
      html +=
        '<div class="alchemy-active-effect">' +
        '<span class="alchemy-effect-icon">🍃</span>' +
        "<span>Wywar Zielarza aktywny — wygasa za <strong>" +
        App.formatDuration(fpAlchRem) +
        "</strong></span>" +
        "</div>";
    }
    if (char.activeEffects && char.activeEffects.monsterSlayerPotion) {
      var mspRem = Math.max(
        0,
        char.activeEffects.monsterSlayerPotion.expiresAt - Date.now(),
      );
      html +=
        '<div class="alchemy-active-effect">' +
        '<span class="alchemy-effect-icon">🐉</span>' +
        "<span>Wywar Pogromcy aktywny — wygasa za <strong>" +
        App.formatDuration(mspRem) +
        "</strong></span>" +
        "</div>";
    }

    if (isBrewing) {
      var bRec = App.POTION_RECIPES[char.activity.potionId];
      var _hasBrew5 = !!(
        App.state.campData &&
        App.state.myCampId &&
        App.state.campData[App.state.myCampId] &&
        App.state.campData[App.state.myCampId].bonus &&
        App.state.campData[App.state.myCampId].bonus.type === "brew5"
      );
      var _effMs = function (rec) {
        return _hasBrew5 ? 5 * 60 * 1000 : rec ? rec.brewMs : 0;
      };
      var bMs = _hasBrew5 ? 5 * 60 * 1000 : bRec ? bRec.brewMs : 1;
      var bRem = Math.max(0, (char.activity.brewEndTime || 0) - Date.now());
      var bPct = Math.min(100, Math.round((1 - bRem / bMs) * 100));
      var bQueue = char.activity.brewQueue || [];
      var totalQueueMs = bRem;
      for (var qi = 0; qi < bQueue.length; qi++) {
        var qRec = App.POTION_RECIPES[bQueue[qi].potionId];
        if (qRec) totalQueueMs += _effMs(qRec);
      }
      var queueHtml = "";
      for (var qi2 = 0; qi2 < bQueue.length; qi2++) {
        var qRec2 = App.POTION_RECIPES[bQueue[qi2].potionId];
        queueHtml +=
          '<div class="brew-queue-item">' +
          '<span class="brew-queue-name">' +
          esc(qRec2 ? qRec2.name : bQueue[qi2].potionId) +
          "</span>" +
          '<span class="brew-queue-time">(' +
          App.formatDuration(_effMs(qRec2)) +
          ")</span>" +
          '<button class="brew-queue-remove" onclick="App.removeFromBrewQueue(' +
          qi2 +
          ')">×</button>' +
          "</div>";
      }
      html +=
        '<div class="alchemy-brewing-active">' +
        '<div class="alchemy-brewing-title">⚗ Warzysz: ' +
        esc(bRec ? bRec.name : char.activity.potionId) +
        "</div>" +
        '<div class="alchemy-progress-bar"><div class="alchemy-progress-fill" id="alchemy-brew-fill" style="width:' +
        bPct +
        '%"></div></div>' +
        '<div class="alchemy-brewing-time">Gotowe za: <span id="alchemy-brew-remaining">' +
        App.formatDuration(bRem) +
        "</span></div>" +
        (bQueue.length > 0
          ? '<div class="brew-queue-section">' +
            '<div class="brew-queue-label">Kolejka (' +
            bQueue.length +
            "):</div>" +
            '<div class="brew-queue-list">' +
            queueHtml +
            "</div>" +
            '<div class="brew-queue-total">Wszystko gotowe za: <span id="alchemy-queue-total">' +
            App.formatDuration(totalQueueMs) +
            "</span></div>" +
            "</div>"
          : "") +
        "</div>";
    }

    html += '<div class="alchemy-recipes">';
    for (var pid in App.POTION_RECIPES) {
      html += App.renderPotionCard(pid, char, items, isBrewing);
    }
    html += "</div>";
    container.innerHTML = html;
  };

  App.renderPotionCard = function (potionId, char, items, isBrewing) {
    var recipe = App.POTION_RECIPES[potionId];
    if (!recipe) return "";
    var hasIngredients = true;
    var ingsHtml = "";
    for (var itemId in recipe.recipe) {
      var needed = recipe.recipe[itemId];
      var inv = (char.inventory || []).find(function (x) {
        return x.itemId === itemId;
      });
      var have = inv ? inv.quantity : 0;
      var ok = have >= needed;
      if (!ok) hasIngredients = false;
      var iName = items[itemId] ? items[itemId].name : itemId;
      ingsHtml +=
        '<div class="alchemy-ingredient' +
        (ok ? "" : " missing") +
        '">' +
        '<span class="ing-name">' +
        esc(iName) +
        "</span>" +
        '<span class="ing-qty">' +
        have +
        " / " +
        needed +
        "</span>" +
        "</div>";
    }
    var _maxBrewQueue = char.skills && char.skills.alchemik ? 100 : 10;
    var queueFull =
      isBrewing && (char.activity.brewQueue || []).length >= _maxBrewQueue;
    var canAct = hasIngredients && !queueFull;
    var effectHint = "";
    if (recipe.effectType === "hunterPotion")
      effectHint =
        "Efekt: Natychmiastowe zabijanie przez " +
        App.formatDuration(recipe.effectDurationMs) +
        ". Działa podczas polowania.";
    else if (recipe.effectType === "guardPotion")
      effectHint =
        "Efekt: Natychmiastowe złoto i postęp zadania za 4 godziny warty.";
    else if (recipe.effectType === "growthPotion")
      effectHint =
        "Efekt: Wszystkie zasiane zioła na działce natychmiast dojrzewają.";
    else if (recipe.effectType === "minerPotion")
      effectHint =
        "Efekt: +10% szansy wydobycia w kopalni przez " +
        App.formatDuration(recipe.effectDurationMs) +
        ".";
    else if (recipe.effectType === "foragingPotion")
      effectHint =
        "Efekt: Podwaja szansę znalezienia rzadkich roślin podczas zbieractwa przez " +
        App.formatDuration(recipe.effectDurationMs) +
        ".";
    else if (recipe.effectType === "monsterSlayerPotion")
      effectHint =
        "Efekt: +100 siły podczas walki z monstrum przez " +
        App.formatDuration(recipe.effectDurationMs) +
        ". Działa również po dołączeniu do grupy.";
    var btnLabel = isBrewing
      ? queueFull
        ? "Kolejka pełna (max " + _maxBrewQueue + ")"
        : "Dodaj do kolejki"
      : "Uwarz";
    var _alcInvCount = (char.inventory || []).reduce(function (s, i) {
      return s + (i.itemId === potionId ? i.quantity || i.qty || 0 : 0);
    }, 0);
    var _alcCountHtml =
      _alcInvCount > 0
        ? '<span style="color:var(--text3);font-size:0.78rem;margin-left:5px">(masz ' +
          _alcInvCount +
          " szt.)</span>"
        : "";
    return (
      '<div class="alchemy-recipe-card">' +
      '<div class="alchemy-recipe-header">' +
      '<div class="alchemy-recipe-name">' +
      esc(recipe.name) +
      _alcCountHtml +
      "</div>" +
      '<div class="alchemy-recipe-time">⏳ ' +
      App.formatDuration(recipe.brewMs) +
      "</div>" +
      "</div>" +
      '<div class="alchemy-recipe-desc">' +
      esc(recipe.description) +
      "</div>" +
      '<div class="alchemy-effect-desc">' +
      esc(effectHint) +
      "</div>" +
      '<div class="alchemy-ingredients"><div class="alchemy-ing-label">Składniki:</div>' +
      ingsHtml +
      "</div>" +
      '<button class="btn btn-sm btn-primary" ' +
      (canAct
        ? "onclick=\"App.startBrewing('" + potionId + "')\""
        : "disabled") +
      ">" +
      btnLabel +
      "</button>" +
      "</div>"
    );
  };

  App.startBrewing = async function (potionId) {
    var char = App.state.character;
    if (!char) return;
    var _arenaActive = char && char.arenaState && char.arenaState.active;
    if (_arenaActive) {
      App.showNotification(
        "Jesteś na arenie. Zaczekaj na jej zakończenie.",
        "error",
      );
      return;
    }
    if (
      char.activity &&
      char.activity.type &&
      char.activity.type !== "brewing"
    ) {
      var labels = {
        hunting: "polowanie",
        guard: "wartę",
        foraging: "zbieractwo",
        mining: "wydobycie w kopalni",
        fishing: "wędkowanie",
        cooking: "gotowanie",
      };
      var actLabel = labels[char.activity.type] || "aktywność";
      var _extraBrew =
        char.activity.type === "cooking"
          ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
          : "";
      App.showConfirm(
        "Przerwać aktywność?",
        "Rozpoczęcie warzenia przerwie aktualną " +
          actLabel +
          "." +
          _extraBrew +
          " Kontynuować?",
        function () {
          App.doStartBrewing(potionId, true);
        },
      );
      return;
    }
    App.doStartBrewing(potionId);
  };

  App.doStartBrewing = async function (potionId, force) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/alchemy/brew", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ potionId, force: !!force }),
      });
      var data = await res.json();
      if (res.status === 409 && data.code === "activity_active") {
        var _aL = {
          hunting: "polowanie",
          guard: "wartę",
          foraging: "zbieractwo",
          brewing: "warzenie mikstury",
          mining: "wydobycie w kopalni",
          fishing: "wędkowanie",
          cooking: "gotowanie",
        };
        var _ex2 =
          data.currentActivity === "cooking"
            ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
            : "";
        var _ok = await App.showConfirmAsync(
          "Twoja postać jest zajęta",
          "Aktualnie trwa " +
            (_aL[data.currentActivity] || "inna aktywność") +
            ". Przerwać i rozpocząć warzenie?" +
            _ex2,
        );
        if (_ok) App.doStartBrewing(potionId, true);
        return;
      }
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) App.state.character = data.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderActivityDisplay();
      App.renderAlchemy();
      var rec = App.POTION_RECIPES[potionId];
      var msg = data.queued ? "Dodano do kolejki: " : "Rozpoczęto warzenie: ";
      App.showNotification(msg + (rec ? rec.name : potionId) + "!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.removeFromBrewQueue = async function (idx) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/alchemy/queue/" + idx, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) App.state.character = data.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderAlchemy();
      App.showNotification("Usunięto z kolejki.", "default");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.useScroll = async function () {
    const char = App.state.character;
    if (!char) return;
    if (char.level >= 60) {
      App.showNotification(
        "Tylko postacie poniżej poziomu 60 mogą używać Prastarego Zwoju",
        "error",
      );
      return;
    }
    const token = localStorage.getItem("mg_token");
    try {
      const res = await fetch("/api/game/bag/use-scroll", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderBag();
      if (data.levelUps > 0) {
        App.showNotification(
          "Prastary Zwój: +1000 doświadczenia! Awans na poziom " +
            data.character.level +
            "!",
          "levelup",
        );
      } else {
        App.showNotification("Prastary Zwój: +1000 doświadczenia!", "success");
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.usePotion = async function (potionId) {
    var recipe = App.POTION_RECIPES[potionId];
    if (!recipe) return;
    var noConfirm = localStorage.getItem("mg_potionNoConfirm") === "true";
    if (!noConfirm) {
      var extraHtml =
        '<label style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:0.82rem;color:var(--text3);cursor:pointer"><input type="checkbox" id="potion-no-confirm-cb"> Nie pytaj ponownie</label>';
      if (
        !(await App.showConfirmAsync(
          "Użyj mikstury",
          "Czy na pewno chcesz użyć: " + recipe.name + "?",
          extraHtml,
        ))
      )
        return;
      var cb = document.getElementById("potion-no-confirm-cb");
      if (cb && cb.checked) localStorage.setItem("mg_potionNoConfirm", "true");
    }
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/alchemy/use-potion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ potionId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
        App.updateCharacterUI(App.state.character);
        App.renderBag();
        if (App.state.currentSection === "alchemy") App.renderAlchemy();
        if (App.state.currentSection === "farm") App.renderFarm();
        if (App.state.currentSection === "hunt") App.renderMonsters();
      }
      var effect = data.effect || {};
      if (effect.type === "hunterPotion")
        App.showNotification(
          "Mikstura Łowcy aktywna! Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
      else if (effect.type === "guardPotion")
        App.showNotification(
          "Otrzymano " + effect.goldEarned + " złota za 4h warty!",
          "success",
        );
      else if (effect.type === "growthPotion")
        App.showNotification("Wszystkie zioła na działce dojrzały!", "success");
      else if (effect.type === "minerPotion") {
        App.showNotification(
          "Mikstura Kopacza aktywna! Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
        if (App.state.currentSection === "mine") App.renderMiningView();
      } else if (effect.type === "foragingPotion") {
        App.showNotification(
          "Wywar Zielarza aktywny! Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
        if (App.state.currentSection === "foraging") App.renderForagingView();
      } else if (effect.type === "monsterSlayerPotion") {
        App.showNotification(
          "Wywar Pogromcy aktywny! +100 siły w walce z monstrum. Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.usePotionFast = async function (potionId) {
    var recipe = App.POTION_RECIPES[potionId];
    if (!recipe) return;
    var noConfirm = localStorage.getItem("mg_potionNoConfirm") === "true";
    if (!noConfirm) {
      var extraHtml =
        '<label style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:0.82rem;color:var(--text3);cursor:pointer"><input type="checkbox" id="potion-no-confirm-cb"> Nie pytaj ponownie</label>';
      var confirmed = await App.showConfirmAsync(
        "Użyj mikstury",
        "Czy na pewno chcesz użyć: " + recipe.name + "?",
        extraHtml,
      );
      if (!confirmed) return;
      var cb = document.getElementById("potion-no-confirm-cb");
      if (cb && cb.checked) localStorage.setItem("mg_potionNoConfirm", "true");
    }
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/alchemy/use-potion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ potionId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
        App.updateCharacterUI(App.state.character);
        App.renderBag();
        if (App.state.currentSection === "alchemy") App.renderAlchemy();
        if (App.state.currentSection === "farm") App.renderFarm();
        if (App.state.currentSection === "hunt") {
          App.renderActivityDisplay();
          App.renderMonsters();
        }
        if (App.state.currentSection === "guard") App.renderGuardView();
        var _mpbFast = document.getElementById("mine-potion-bar");
        if (_mpbFast)
          _mpbFast.innerHTML = App._renderPotionQuickBar(["mikstura_kopacza"]);
        App._updateActivityTimers();
      }
      var effect = data.effect || {};
      if (effect.type === "hunterPotion")
        App.showNotification(
          "Mikstura Łowcy aktywna! Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
      else if (effect.type === "guardPotion")
        App.showNotification(
          "Otrzymano " + effect.goldEarned + " złota za 4h warty!",
          "success",
        );
      else if (effect.type === "growthPotion")
        App.showNotification("Wszystkie zioła na działce dojrzały!", "success");
      else if (effect.type === "minerPotion") {
        App.showNotification(
          "Mikstura Kopacza aktywna! Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
        if (App.state.currentSection === "mine") App.renderMiningView();
      } else if (effect.type === "foragingPotion") {
        App.showNotification(
          "Wywar Zielarza aktywny! Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
        if (App.state.currentSection === "foraging") App.renderForagingView();
      } else if (effect.type === "monsterSlayerPotion") {
        App.showNotification(
          "Wywar Pogromcy aktywny! +100 siły w walce z monstrum. Pozostało: " +
            App.formatDuration(Math.max(0, effect.expiresAt - Date.now())),
          "levelup",
        );
      }
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._renderPotionQuickBar = function (potionIds) {
    var char = App.state.character;
    if (!char || !char.inventory) return "";
    var html = "";
    potionIds.forEach(function (potionId) {
      var recipe = App.POTION_RECIPES[potionId];
      if (!recipe) return;
      var _invItem = char.inventory.find(function (i) {
        return i.itemId === potionId;
      });
      var _invQty = _invItem ? _invItem.qty || _invItem.quantity || 0 : 0;
      if (_invQty <= 0) return;
      var isActive =
        recipe.effectType &&
        char.activeEffects &&
        char.activeEffects[recipe.effectType] &&
        char.activeEffects[recipe.effectType].expiresAt &&
        char.activeEffects[recipe.effectType].expiresAt > Date.now();
      if (isActive) {
        var rem = Math.max(
          0,
          char.activeEffects[recipe.effectType].expiresAt - Date.now(),
        );
        html +=
          '<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(74,176,74,0.12);border:1px solid rgba(74,176,74,0.25);border-radius:5px;padding:3px 8px;font-size:0.78rem;color:#4ab04a">✓ ' +
          esc(recipe.name) +
          ": " +
          App.formatDuration(rem) +
          "</span>";
      } else {
        html +=
          '<button class="btn btn-xs btn-primary" onclick="App.usePotionFast(\'' +
          potionId +
          '\')" style="font-size:0.78rem;padding:3px 8px;width:auto;margin-top:0">⚗ Użyj ' +
          esc(recipe.name) +
          " (" +
          _invQty +
          ")</button>";
      }
    });
    return html
      ? '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:6px 0;border-top:1px solid var(--border2);margin-top:8px">' +
          html +
          "</div>"
      : "";
  };

  App._updateActivityTimers = function () {
    var el = document.getElementById("activity-timers");
    if (!el) return;
    var char = App.state.character;
    if (!char) {
      el.innerHTML = "";
      return;
    }
    var now = Date.now();
    var _sfxInit = App.state._sfxReadyFired === undefined;
    if (_sfxInit) App.state._sfxReadyFired = new Set();
    var _sfxFired = App.state._sfxReadyFired;
    function _sfxReady(key, sound) {
      if (!_sfxFired.has(key)) {
        _sfxFired.add(key);
        if (!_sfxInit) App.sounds.play(sound);
      }
    }
    function _sfxClear(key) {
      _sfxFired.delete(key);
    }
    var mNow = App._monstrumNow ? App._monstrumNow() : now;
    var chips = [];
    var ae = char.activeEffects || {};
    var _READY_STYLE =
      "cursor:pointer;color:#4ab04a;border-color:#4ab04a;animation:ticket-blink 1s ease-in-out infinite";
    if (ae.hunterPotion && ae.hunterPotion.expiresAt > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'alchemy\')" style="cursor:pointer">⚗ Łowca: ' +
          App.formatDuration(ae.hunterPotion.expiresAt - now) +
          "</button>",
      );
    }
    if (ae.minerPotion && ae.minerPotion.expiresAt > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'alchemy\')" style="cursor:pointer">⚗ Kopacz: ' +
          App.formatDuration(ae.minerPotion.expiresAt - now) +
          "</button>",
      );
    }
    if (ae.foragingPotion && ae.foragingPotion.expiresAt > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'alchemy\')" style="cursor:pointer">🍃 Zielarz: ' +
          App.formatDuration(ae.foragingPotion.expiresAt - now) +
          "</button>",
      );
    }
    if (ae.innosPrayer && ae.innosPrayer.expiresAt > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'prayer\')" style="cursor:pointer">✝ Innos: ' +
          App.formatDuration(ae.innosPrayer.expiresAt - now) +
          "</button>",
      );
    }
    if (ae.beliarPrayer && ae.beliarPrayer.expiresAt > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'prayer\')" style="cursor:pointer">☠ Beliar: ' +
          App.formatDuration(ae.beliarPrayer.expiresAt - now) +
          "</button>",
      );
    }
    if (ae.redLanternBuff && ae.redLanternBuff.expiresAt > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'red-lantern\')" style="cursor:pointer">🏮 Latarnia: ' +
          App.formatDuration(ae.redLanternBuff.expiresAt - now) +
          "</button>",
      );
    }
    var arena = char.arenaState;
    if (arena) {
      if (arena.active) {
        _sfxClear("arena");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'arena\')" style="cursor:pointer">🏟 Arena: aktywna</button>',
        );
      } else if (arena.cooldownUntil && arena.cooldownUntil > now) {
        _sfxClear("arena");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'arena\')" style="cursor:pointer">🏟 Arena: ' +
            App.formatDuration(arena.cooldownUntil - now) +
            "</button>",
        );
      } else {
        _sfxReady("arena", "JESTEM_GOTOW.WAV");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'arena\')" style="' +
            _READY_STYLE +
            '">🏟 Arena: Gotowe!</button>',
        );
      }
    }
    var act = char.activity || {};
    if (act.type === "brewing" && act.brewEndTime && act.brewEndTime > now) {
      var _bRec = App.POTION_RECIPES[act.potionId];
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'alchemy\')" style="cursor:pointer">⚗ ' +
          (_bRec ? _bRec.name : "Warzenie") +
          ": " +
          App.formatDuration(act.brewEndTime - now) +
          "</button>",
      );
    }
    if (act.type === "guard" && act.guardEndTime && act.guardEndTime > now) {
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'guard\')" style="cursor:pointer">⚔ Warta: ' +
          App.formatDuration(act.guardEndTime - now) +
          "</button>",
      );
    }
    if (act.type === "foraging" && App.state.foragingLocalCycleStart) {
      var _fChipArea =
        App.FORAGING_AREAS.find(function (a) {
          return a.id === act.areaId;
        }) || App.FORAGING_AREAS[0];
      var _fRem = Math.max(
        0,
        _fChipArea.cycleDurationMs - (now - App.state.foragingLocalCycleStart),
      );
      if (_fRem > 0)
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'foraging\')" style="cursor:pointer">🍃 Zbieractwo: ' +
            App.formatDuration(_fRem) +
            "</button>",
        );
    }
    if (
      act.type === "fishing" &&
      App.state._fishingNextCastAt &&
      _featVis.fishing
    ) {
      var _fishRem = Math.max(0, App.state._fishingNextCastAt - now);
      if (_fishRem > 0)
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'fishing\')" style="cursor:pointer">🎣 Wędkarstwo: ' +
            App.formatDuration(_fishRem) +
            "</button>",
        );
    }
    if (
      act.type === "cooking" &&
      act.cookEndTime &&
      act.cookEndTime > now &&
      _featVis.cooking
    ) {
      var _ckRec = App._COOKING_RECIPES && App._COOKING_RECIPES[act.recipeId];
      chips.push(
        '<button class="activity-timer-chip" onclick="App.showSection(\'cooking\')" style="cursor:pointer">🍳 ' +
          (_ckRec ? esc(_ckRec.name) : "Gotowanie") +
          ": " +
          App.formatDuration(act.cookEndTime - now) +
          "</button>",
      );
    }
    if (act.type === "mining" && App.state.miningLocalCycleStart) {
      var _mnChipId = act.mineId || act.mineType || "main";
      var _mnChipArea =
        App.MINING_AREAS.find(function (a) {
          return a.id === _mnChipId;
        }) || App.MINING_AREAS[0];
      var _mnChipRem = Math.max(
        0,
        _mnChipArea.cycleDurationMs - (now - App.state.miningLocalCycleStart),
      );
      if (_mnChipRem > 0)
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'mine\')" style="cursor:pointer">⛏ Kopalnia: ' +
            App.formatDuration(_mnChipRem) +
            "</button>",
        );
    }
    var _myCampId =
      App.state.myCampId || (App.state.isBanita ? "bandit" : null);
    if (
      _myCampId &&
      App.state.monstrumData &&
      App.state.monstrumData[_myCampId]
    ) {
      var _mc = App.state.monstrumData[_myCampId];
      if (_mc.state === "joining") {
        _sfxClear("monstrum");
        var _mcFightMs = Math.max(0, _mc.joinWindowEndsAt - mNow);
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'camp\');App.setCampTab(\'monstrum\')" style="cursor:pointer;color:#e8c85a">🐉 Monstrum: ' +
            (_mcFightMs > 0 ? App.formatDuration(_mcFightMs) : "walka trwa") +
            "</button>",
        );
      } else if (
        _mc.state === "idle" &&
        _mc.nextSpawnAt &&
        _mc.nextSpawnAt - mNow > 0
      ) {
        _sfxClear("monstrum");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'camp\');App.setCampTab(\'monstrum\')" style="cursor:pointer">🐉 Monstrum: ' +
            App.formatDuration(_mc.nextSpawnAt - mNow) +
            "</button>",
        );
      } else if (_mc.state === "idle") {
        _sfxReady("monstrum", "PRZEKLETY_POTWOR.WAV");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'camp\');App.setCampTab(\'monstrum\')" style="' +
            _READY_STYLE +
            '">🐉 Monstrum: Gotowe!</button>',
        );
      }
    }
    if (act.type === "hunting") {
      var _inv = char.inventory || [];
      var _hunterInvItem = _inv.find(function (i) {
        return i.itemId === "mikstura_lowcy";
      });
      var _hunterQty = _hunterInvItem
        ? _hunterInvItem.qty || _hunterInvItem.quantity || 0
        : 0;
      if (
        _hunterQty > 0 &&
        !(ae.hunterPotion && ae.hunterPotion.expiresAt > now)
      ) {
        chips.push(
          '<button onclick="App.usePotionFast(\'mikstura_lowcy\')" class="activity-timer-chip" style="color:var(--gold);border-color:var(--gold);cursor:pointer;background:var(--panel2)">⚗ Użyj Miksturę Łowcy (' +
            _hunterQty +
            ")</button>",
        );
      }
    }
    if (char.skills && char.skills.kieszonkowiec) {
      var _robUntil = char.robCooldownUntil || 0;
      if (_robUntil > now) {
        _sfxClear("kradzież");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'thieves\')" style="cursor:pointer">🎒 Kradzież: ' +
            App.formatDuration(_robUntil - now) +
            "</button>",
        );
      } else {
        _sfxReady("kradzież", "JESTEM_GOTOW.WAV");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'thieves\')" style="' +
            _READY_STYLE +
            '">🎒 Kradzież: gotowa!</button>',
        );
      }
    }
    if (char.skills && char.skills.otwieranie_zamkow) {
      var _burgUntil = char.burglaryCooldownUntil || 0;
      if (_burgUntil > now) {
        _sfxClear("włamanie");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'thieves\')" style="cursor:pointer">🔑 Włamanie: ' +
            App.formatDuration(_burgUntil - now) +
            "</button>",
        );
      } else {
        _sfxReady("włamanie", "JESTEM_GOTOW.WAV");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'thieves\')" style="' +
            _READY_STYLE +
            '">🔑 Włamanie: gotowe!</button>',
        );
      }
    }
    if (char.skills && char.skills.nadzorca_kopalni) {
      var _nadzorcaCd = 10 * 60 * 60 * 1000;
      var _nadzorcaLast = char.lastMineLootAt || 0;
      var _nadzorcaRem = Math.max(0, _nadzorcaCd - (now - _nadzorcaLast));
      if (_nadzorcaRem > 0) {
        _sfxClear("nadzorca");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'mine\')" style="cursor:pointer">⛏ Nadzorca: ' +
            App.formatDuration(_nadzorcaRem) +
            "</button>",
        );
      } else {
        _sfxReady("nadzorca", "JESTEM_GOTOW.WAV");
        chips.push(
          '<button class="activity-timer-chip" onclick="App.showSection(\'mine\')" style="' +
            _READY_STYLE +
            '">⛏ Nadzorca: gotowy!</button>',
        );
      }
    }
    if (char.robberyProtectionUntil && char.robberyProtectionUntil > now) {
      chips.push(
        '<span class="activity-timer-chip" style="color:#4ab04a">🛡 Ochrona przed kradzieżą: ' +
          App.formatDuration(char.robberyProtectionUntil - now) +
          "</span>",
      );
    }
    var stickyOn = document.body.classList.contains("sticky-header");
    var showInPage = !stickyOn && chips.length > 0;
    el.style.display = showInPage ? "" : "none";
    el.innerHTML = showInPage
      ? '<div class="activity-timers-row">' + chips.join("") + "</div>"
      : "";
    var hdrTimers = document.getElementById("header-timers");
    if (hdrTimers) hdrTimers.innerHTML = chips.join("");
  };

  document.addEventListener("DOMContentLoaded", function () {
    const loginBtn = document.getElementById("btn-do-login");
    if (loginBtn) loginBtn.addEventListener("click", App.doLogin);
    const regBtn = document.getElementById("btn-do-register");
    if (regBtn) regBtn.addEventListener("click", App.doRegister);
    const createBtn = document.getElementById("btn-create-char");
    if (createBtn) createBtn.addEventListener("click", App.createCharacter);
    const xardasBtn = document.getElementById("btn-xardas-next");
    if (xardasBtn) xardasBtn.addEventListener("click", App.xardasNext);
    const logoutBtn = document.getElementById("btn-logout");
    if (logoutBtn) logoutBtn.addEventListener("click", App.logout);
    const tabLogin = document.getElementById("tab-login");
    if (tabLogin)
      tabLogin.addEventListener("click", () => App.switchAuthTab("login"));
    const tabReg = document.getElementById("tab-register");
    if (tabReg)
      tabReg.addEventListener("click", () => App.switchAuthTab("register"));
    const closeOffline = document.getElementById("btn-close-offline");
    if (closeOffline)
      closeOffline.addEventListener("click", App.closeOfflineSummary);
  });

  App.makeTavernCharSvg = function (hairColor, shirtColor, pantsColor) {
    function safeColor(c) {
      if (typeof c !== "string") return "#888888";
      return /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : "#888888";
    }
    var h = safeColor(hairColor);
    var s = safeColor(shirtColor);
    var p = safeColor(pantsColor);
    var skin = "#e8c49a";
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 36" width="24" height="40">' +
      '<ellipse cx="10" cy="5" rx="5" ry="4" fill="' +
      h +
      '"/>' +
      '<ellipse cx="10" cy="8" rx="4.5" ry="5" fill="' +
      skin +
      '"/>' +
      '<rect x="5" y="13" width="10" height="9" rx="1" fill="' +
      s +
      '"/>' +
      '<rect x="2" y="13" width="3" height="7" rx="1" fill="' +
      s +
      '"/>' +
      '<rect x="15" y="13" width="3" height="7" rx="1" fill="' +
      s +
      '"/>' +
      '<rect x="5" y="22" width="4" height="10" rx="1" fill="' +
      p +
      '"/>' +
      '<rect x="11" y="22" width="4" height="10" rx="1" fill="' +
      p +
      '"/>' +
      "</svg>"
    );
  };

  App.initTavernChat = function () {
    var chatEl = document.getElementById("tavern-chat-messages");
    if (chatEl) {
      App.applyChatLines();
      App.applyStickyHeader();
      chatEl.addEventListener("scroll", function () {
        App.state.tavernChatAutoScroll =
          chatEl.scrollTop + chatEl.clientHeight >= chatEl.scrollHeight - 20;
      });
      chatEl.addEventListener("click", function (e) {
        var el = e.target.closest("[data-whisper-name]");
        if (el) App.insertWhisperCommand(el.getAttribute("data-whisper-name"));
      });
    }
    var inp = document.getElementById("tavern-msg-input");
    if (inp) {
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") App.tavernSendMessage();
      });
    }
    App._applyTavernChatVisibility();
    document.addEventListener("visibilitychange", function () {
      if (
        document.visibilityState === "visible" &&
        App.state.tavernChatAutoScroll
      ) {
        var el = document.getElementById("tavern-chat-messages");
        if (el) el.scrollTop = el.scrollHeight;
      }
    });
  };

  App._applyTavernChatVisibility = function () {
    var hidden = localStorage.getItem("mg_chat_hidden") === "1";
    var msgs = document.getElementById("tavern-chat-messages");
    var inputRow = document.getElementById("tavern-chat-input-row");
    var btn = document.getElementById("tavern-chat-toggle");
    if (msgs) msgs.style.display = hidden ? "none" : "";
    if (inputRow) inputRow.style.display = hidden ? "none" : "";
    if (btn) btn.textContent = hidden ? "Pokaż chat" : "Ukryj chat";
  };

  App.toggleTavernChat = function () {
    var hidden = localStorage.getItem("mg_chat_hidden") === "1";
    localStorage.setItem("mg_chat_hidden", hidden ? "0" : "1");
    App._applyTavernChatVisibility();
  };

  App._isBlacklisted = function (charName) {
    if (!charName) return false;
    var bl = App.state.blacklist;
    if (!bl || !bl.length) return false;
    var lc = charName.toLowerCase();
    for (var i = 0; i < bl.length; i++) {
      if (typeof bl[i] === "string" && bl[i].toLowerCase() === lc) return true;
    }
    return false;
  };

  App.renderTavernMessages = function () {
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) return;
    var msgs = App.state.tavernMessages;
    var whispers = App.state.tavernWhispers || [];
    var allMsgs = whispers.length
      ? msgs.concat(whispers).sort(function (a, b) {
          return (a.timestamp || 0) - (b.timestamp || 0);
        })
      : msgs;
    allMsgs = allMsgs.filter(function (m) {
      if (m.type === "system") return true;
      if (m.type === "whisper") return !App._isBlacklisted(m.fromName);
      return !App._isBlacklisted(m.charName);
    });
    if (!allMsgs.length) {
      chatEl.innerHTML =
        '<div style="color:var(--text3);font-size:0.8rem;padding:6px 0">Brak wiadomości.</div>';
      return;
    }
    var ranks = App.state.tavernRanks || {};
    var _myMentionName = App.state.character && App.state.character.name;
    chatEl.innerHTML = allMsgs
      .map(function (m) {
        if (m.type === "whisper") {
          var isSnd =
            _myMentionName &&
            m.fromName &&
            m.fromName.toLowerCase() === _myMentionName.toLowerCase();
          var fHtml, aHtml;
          if (isSnd) {
            fHtml =
              '<span style="color:#ec4899;font-weight:600">' +
              esc(m.fromName) +
              "</span>";
            aHtml =
              '<span style="color:#f9a8d4"> → </span><span style="color:#ec4899;font-weight:600;cursor:pointer;text-decoration:underline" data-whisper-name="' +
              esc(m.toName) +
              '">' +
              esc(m.toName) +
              "</span>";
          } else {
            fHtml =
              '<span style="color:#ec4899;font-weight:600;cursor:pointer;text-decoration:underline" data-whisper-name="' +
              esc(m.fromName) +
              '">' +
              esc(m.fromName) +
              "</span>";
            aHtml = '<span style="color:#f9a8d4"> → Ty</span>';
          }
          return (
            '<div class="tav-msg-line">' +
            '<span class="tav-time" style="color:#ec4899">[' +
            esc(m.time) +
            "]</span> " +
            '<span style="color:#f9a8d4;font-size:0.78rem;font-style:italic">[szept]</span> ' +
            fHtml +
            aHtml +
            '<span style="color:#ec4899">:</span> ' +
            '<span style="color:#fce7f3">' +
            App._parseEmojis(esc(m.text)) +
            "</span>" +
            "</div>"
          );
        }
        if (m.type === "system") {
          return (
            '<div class="tav-msg-line"><span class="tav-text" style="color:var(--text3);font-style:italic">' +
            esc(m.text) +
            "</span></div>"
          );
        }
        if (m.type === "dice") {
          return (
            '<div class="tav-msg-line tav-dice-line">' +
            '<span class="tav-time">[' +
            esc(m.time) +
            "]</span>" +
            ' 🎲 <span class="tav-dice-name">' +
            esc(m.charName) +
            "</span>" +
            '<span class="tav-dice-label"> wyrzucił </span>' +
            '<span class="tav-dice-result">' +
            esc(String(m.roll)) +
            "</span>" +
            '<span class="tav-dice-label"> na kości</span>' +
            "</div>"
          );
        }
        var rankColor =
          m.rankColor ||
          (ranks[m.userId] && ranks[m.userId].color) ||
          m.campColor ||
          App._getCampColorForUser(m.userId) ||
          null;
        var nameStyleVal =
          "cursor:pointer" + (rankColor ? ";color:" + esc(rankColor) : "");
        var titleHtml = m.title
          ? '<span class="tav-title">(' + esc(m.title) + ")</span> "
          : "";
        var levelHtml =
          m.level != null
            ? '<span class="tav-level">[' + m.level + "]</span> "
            : "";
        var cmdStar = App._isCommander(m.userId)
          ? '<span class="tav-commander-star">⭐</span>'
          : "";
        var mentionClass = App._isMention(m.text, _myMentionName)
          ? " tav-mention-line"
          : "";
        return (
          '<div class="tav-msg-line' +
          mentionClass +
          '">' +
          '<span class="tav-time">[' +
          esc(m.time) +
          "]</span> " +
          titleHtml +
          levelHtml +
          cmdStar +
          '<span class="tav-name" data-whisper-name="' +
          esc(m.charName) +
          '" style="' +
          nameStyleVal +
          '">' +
          esc(m.charName) +
          "</span>" +
          '<span class="tav-sep">:</span> ' +
          '<span class="tav-text">' +
          App._parseEmojis(App._parseMentions(esc(m.text), _myMentionName)) +
          "</span>" +
          "</div>"
        );
      })
      .join("");
    if (App.state.tavernChatAutoScroll) {
      chatEl.scrollTop = chatEl.scrollHeight;
    }
  };

  App.renderTavern = function () {
    App.renderTavernMessages();
  };

  App.tavernSendMessage = function () {
    var inp = document.getElementById("tavern-msg-input");
    if (!inp) return;
    var text = inp.value.trim();
    if (!text) return;
    App.state._lastChatInput = text;
    if (text.charAt(0) === "/") {
      var spaceIdx = text.indexOf(" ");
      var cmdName = (
        spaceIdx === -1 ? text.slice(1) : text.slice(1, spaceIdx)
      ).toLowerCase();
      if (cmdName === "szept") {
        var rest = spaceIdx !== -1 ? text.slice(spaceIdx + 1).trim() : "";
        var targetName, whisperText;
        if (rest.charAt(0) === '"') {
          var closeQuote = rest.indexOf('"', 1);
          if (closeQuote === -1 || !rest.slice(closeQuote + 1).trim()) {
            App.showNotification(
              'Użycie: /szept "nazwa postaci" wiadomość',
              "error",
            );
            return;
          }
          targetName = rest.slice(1, closeQuote);
          whisperText = rest.slice(closeQuote + 1).trim();
        } else {
          var spaceIdx2 = rest.indexOf(" ");
          if (spaceIdx2 === -1 || !rest.slice(spaceIdx2 + 1).trim()) {
            App.showNotification(
              "Użycie: /szept nazwa_postaci wiadomość",
              "error",
            );
            return;
          }
          targetName = rest.slice(0, spaceIdx2);
          whisperText = rest.slice(spaceIdx2 + 1).trim();
        }
        if (!targetName) {
          App.showNotification(
            "Użycie: /szept nazwa_postaci wiadomość",
            "error",
          );
          return;
        }
        if (App.state.socket)
          App.state.socket.emit("whisper", {
            to: targetName,
            text: whisperText,
          });
        inp.value = "";
        return;
      }
      if (App.state.socket) {
        var cmd = text.slice(1).trim().toLowerCase();
        App.state.socket.emit("chat_command", { command: cmd });
      }
      inp.value = "";
      return;
    }
    if (App.state.socket) {
      if (App.state.currentChatChannel === "general") {
        App.state.socket.emit("tavern_chat", { text: text });
      } else {
        App.state.socket.emit("camp_chat", { text: text });
      }
    }
    inp.value = "";
  };

  App.insertWhisperCommand = function (name) {
    var inp = document.getElementById("tavern-msg-input");
    if (!inp) return;
    inp.value =
      name.indexOf(" ") !== -1
        ? '/szept "' + name + '" '
        : "/szept " + name + " ";
    inp.focus();
  };

  App._saveWhispers = function () {
    try {
      var userId = App.state.character && App.state.character.userId;
      if (!userId) return;
      localStorage.setItem(
        "mg_whispers_" + userId,
        JSON.stringify(App.state.tavernWhispers || []),
      );
    } catch (e) {}
  };

  App._loadWhispers = function () {
    try {
      var userId = App.state.character && App.state.character.userId;
      if (!userId) return;
      var raw = localStorage.getItem("mg_whispers_" + userId);
      if (raw) App.state.tavernWhispers = JSON.parse(raw);
    } catch (e) {}
  };

  App.onWhisperReceived = function (data) {
    if (!data) return;
    var myName = App.state.character && App.state.character.name;
    var isSender =
      myName &&
      data.fromName &&
      data.fromName.toLowerCase() === myName.toLowerCase();
    if (!isSender && App._isBlacklisted(data.fromName)) return;
    App.state.tavernWhispers = App.state.tavernWhispers || [];
    App.state.tavernWhispers.push(data);
    if (App.state.tavernWhispers.length > 100)
      App.state.tavernWhispers = App.state.tavernWhispers.slice(-100);
    App._saveWhispers();
    if (!isSender) {
      App.showNotification(
        "[Szept] " + data.fromName + ": " + data.text.slice(0, 60),
        "info",
      );
    }
    if (App.state.currentChatChannel !== "general") return;
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) return;
    var wasAtBottom =
      chatEl.scrollTop + chatEl.clientHeight >= chatEl.scrollHeight - 10;
    var fromHtml, arrowHtml;
    if (isSender) {
      fromHtml =
        '<span style="color:#ec4899;font-weight:600">' +
        esc(data.fromName) +
        "</span>";
      arrowHtml =
        '<span style="color:#f9a8d4"> → </span><span style="color:#ec4899;font-weight:600;cursor:pointer;text-decoration:underline" data-whisper-name="' +
        esc(data.toName) +
        '">' +
        esc(data.toName) +
        "</span>";
    } else {
      fromHtml =
        '<span style="color:#ec4899;font-weight:600;cursor:pointer;text-decoration:underline" data-whisper-name="' +
        esc(data.fromName) +
        '">' +
        esc(data.fromName) +
        "</span>";
      arrowHtml = '<span style="color:#f9a8d4"> → Ty</span>';
    }
    var line = document.createElement("div");
    line.className = "tav-msg-line";
    line.innerHTML =
      '<span class="tav-time" style="color:#ec4899">[' +
      esc(data.time) +
      "]</span> " +
      '<span style="color:#f9a8d4;font-size:0.78rem;font-style:italic">[szept]</span> ' +
      fromHtml +
      arrowHtml +
      '<span style="color:#ec4899">:</span> ' +
      '<span style="color:#fce7f3">' +
      App._parseEmojis(esc(data.text)) +
      "</span>";
    chatEl.appendChild(line);
    if (wasAtBottom) chatEl.scrollTop = chatEl.scrollHeight;
  };

  App.tavernRollDice = function () {
    var btn = document.getElementById("tavern-dice-btn");
    if (!App.state.socket) return;
    var event =
      App.state.currentChatChannel === "general"
        ? "tavern_dice_roll"
        : "camp_dice_roll";
    App.state.socket.emit(event);
    if (btn) {
      btn.disabled = true;
      var secs = 30;
      btn.textContent = "🎲 " + secs + "s";
      var iv = setInterval(function () {
        secs--;
        if (secs <= 0) {
          clearInterval(iv);
          btn.disabled = false;
          btn.textContent = "🎲 Kość";
        } else {
          btn.textContent = "🎲 " + secs + "s";
        }
      }, 1000);
    }
  };

  App.onTavernState = function (data) {
    App.state.tavernMessages = data.messages || [];
    App.state.tavernRanks = data.ranks || {};
    App.state.tavernChatAutoScroll = true;
    if (App.state.currentChatChannel === "general") App.renderTavernMessages();
  };

  App.onTavernMessage = function (data) {
    if (!data || !data.msg) return;
    var m = data.msg;
    if (m.type !== "system" && App._isBlacklisted(m.charName)) return;
    App.state.tavernMessages.push(data.msg);
    if (App.state.tavernMessages.length > 300) {
      App.state.tavernMessages = App.state.tavernMessages.slice(-300);
    }
    var _isSystemMsg = data.msg.type === "system";
    if (App.state.currentChatChannel !== "general" && !_isSystemMsg) {
      App.state.unreadGeneral = true;
      var _btnG = document.getElementById("chat-btn-general");
      if (_btnG) _btnG.classList.add("chat-btn-unread");
      return;
    }
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) {
      if (!_isSystemMsg) App.renderTavernMessages();
      return;
    }
    var wasAtBottom =
      chatEl.scrollTop + chatEl.clientHeight >= chatEl.scrollHeight - 10;
    var line = document.createElement("div");
    if (m.type === "system") {
      line.className = "tav-msg-line";
      line.innerHTML =
        '<span class="tav-text" style="color:var(--text3);font-style:italic">' +
        esc(m.text) +
        "</span>";
    } else if (m.type === "dice") {
      line.className = "tav-msg-line tav-dice-line";
      line.innerHTML =
        '<span class="tav-time">[' +
        esc(m.time) +
        "]</span>" +
        ' 🎲 <span class="tav-dice-name">' +
        esc(m.charName) +
        "</span>" +
        '<span class="tav-dice-label"> wyrzucił </span>' +
        '<span class="tav-dice-result">' +
        esc(String(m.roll)) +
        "</span>" +
        '<span class="tav-dice-label"> na kości</span>';
    } else {
      var rankColor =
        m.rankColor ||
        (App.state.tavernRanks &&
          App.state.tavernRanks[m.userId] &&
          App.state.tavernRanks[m.userId].color) ||
        m.campColor ||
        App._getCampColorForUser(m.userId) ||
        null;
      var titleHtml = m.title
        ? '<span class="tav-title">(' + esc(m.title) + ")</span> "
        : "";
      var levelHtml =
        m.level != null
          ? '<span class="tav-level">[' + m.level + "]</span> "
          : "";
      var cmdStar = App._isCommander(m.userId)
        ? '<span class="tav-commander-star">⭐</span>'
        : "";
      var _mn = App.state.character && App.state.character.name;
      line.className =
        "tav-msg-line" +
        (App._isMention(m.text, _mn) ? " tav-mention-line" : "");
      line.innerHTML =
        '<span class="tav-time">[' +
        esc(m.time) +
        "]</span> " +
        titleHtml +
        levelHtml +
        cmdStar +
        '<span class="tav-name" data-whisper-name="' +
        esc(m.charName) +
        '" style="cursor:pointer' +
        (rankColor ? ";color:" + esc(rankColor) : "") +
        '">' +
        esc(m.charName) +
        "</span>" +
        '<span class="tav-sep">:</span> ' +
        '<span class="tav-text">' +
        App._parseEmojis(App._parseMentions(esc(m.text), _mn)) +
        "</span>";
    }
    chatEl.appendChild(line);
    if (wasAtBottom) chatEl.scrollTop = chatEl.scrollHeight;
  };

  App.onTavernMessageDeleted = function (data) {
    if (!data || !data.id) return;
    App.state.tavernMessages = App.state.tavernMessages.filter(function (m) {
      return m.id !== data.id;
    });
    if (App.state.currentChatChannel === "general") App.renderTavernMessages();
  };

  App.onTavernMuted = function (data) {
    var until = data && data.until;
    var msg;
    if (until === null || until === undefined) {
      msg = "Zostałeś permanentnie wyciszony w karczmie przez moderatora.";
    } else {
      var d = new Date(until);
      msg =
        "Zostałeś wyciszony w karczmie do: " +
        d.toLocaleTimeString("pl-PL") +
        ".";
    }
    App.showNotification(msg, "error");
  };

  var CAMP_NAMES = {
    swamp: "Obóz na Bagnie",
    old: "Stary Obóz",
    new: "Nowy Obóz",
  };

  App.loadEmojis = async function () {
    try {
      var r = await fetch("/api/emojis");
      if (!r.ok) return;
      var data = await r.json();
      App.state.emojiList = Array.isArray(data)
        ? data.filter(function (e) {
            return (
              /^[a-zA-Z0-9_-]{1,32}$/.test(e.name) &&
              /^(gif|png|jpg|jpeg|webp)$/.test(e.ext)
            );
          })
        : [];
    } catch (e) {}
  };

  App._parseEmojis = function (escapedText) {
    if (!App.state.emojiList || !App.state.emojiList.length) return escapedText;
    return escapedText.replace(
      /:([a-zA-Z0-9_-]{1,32}):/g,
      function (match, name) {
        var entry = App.state.emojiList.find(function (e) {
          return e.name === name;
        });
        if (!entry) return match;
        return (
          '<img class="chat-emoji" src="/emoji/' +
          entry.name +
          "." +
          entry.ext +
          '" alt=":' +
          name +
          ':" title=":' +
          name +
          ':" loading="lazy">'
        );
      },
    );
  };

  App._isMention = function (rawText, myName) {
    if (!myName || !rawText) return false;
    var safe = myName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("@" + safe + "(?=[^a-zA-Z0-9_-]|$)", "i").test(rawText);
  };

  App._parseMentions = function (escapedHtml, myName) {
    if (!myName) return escapedHtml;
    var safe = myName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return escapedHtml.replace(
      new RegExp("@(" + safe + ")(?=[^a-zA-Z0-9_-]|$)", "gi"),
      '<span class="chat-mention">@$1</span>',
    );
  };

  App.toggleEmojiPicker = function () {
    var picker = document.getElementById("emoji-picker");
    if (!picker) return;
    var isHidden = picker.classList.contains("hidden");
    if (isHidden) {
      App.loadEmojis().then(function () {
        App._buildEmojiPicker();
        picker.classList.remove("hidden");
      });
    } else {
      picker.classList.add("hidden");
    }
  };

  App._buildEmojiPicker = function () {
    var picker = document.getElementById("emoji-picker");
    if (!picker) return;
    var list = App.state.emojiList;
    if (!list || !list.length) {
      picker.innerHTML = '<span class="emoji-picker-empty">Brak emotek.</span>';
      return;
    }
    picker.innerHTML = list
      .map(function (e) {
        return (
          '<div class="emoji-picker-item" onclick="App.insertEmoji(\'' +
          e.name +
          '\')" title=":' +
          e.name +
          ':"><img src="/emoji/' +
          e.name +
          "." +
          e.ext +
          '" alt=":' +
          e.name +
          ':" loading="lazy"></div>'
        );
      })
      .join("");
  };

  App.insertEmoji = function (name) {
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(name)) return;
    var inp = document.getElementById("tavern-msg-input");
    if (!inp) return;
    var val = inp.value;
    var pos = inp.selectionStart || val.length;
    var before = val.slice(0, pos);
    var after = val.slice(pos);
    var insert = ":" + name + ":";
    inp.value = before + insert + after;
    inp.focus();
    var newPos = pos + insert.length;
    inp.setSelectionRange(newPos, newPos);
    document.getElementById("emoji-picker").classList.add("hidden");
  };

  document.addEventListener("click", function (e) {
    var picker = document.getElementById("emoji-picker");
    var toggleBtn = document.getElementById("emoji-toggle-btn");
    if (!picker || picker.classList.contains("hidden")) return;
    if (!picker.contains(e.target) && e.target !== toggleBtn) {
      picker.classList.add("hidden");
    }
  });

  App._renderChatLine = function (m, ranks) {
    if (m.type === "dice") {
      return (
        '<div class="tav-msg-line tav-dice-line">' +
        '<span class="tav-time">[' +
        esc(m.time) +
        "]</span>" +
        ' 🎲 <span class="tav-dice-name">' +
        esc(m.charName) +
        "</span>" +
        '<span class="tav-dice-label"> wyrzucił </span>' +
        '<span class="tav-dice-result">' +
        esc(String(m.roll)) +
        "</span>" +
        '<span class="tav-dice-label"> na kości</span>' +
        "</div>"
      );
    }
    var rankColor;
    if (m.isAdmin) {
      rankColor = "#a855f7";
    } else {
      rankColor =
        m.rankColor ||
        (ranks && ranks[m.userId] && ranks[m.userId].color) ||
        m.campColor ||
        App._getCampColorForUser(m.userId) ||
        null;
    }
    var nameStyle =
      "cursor:pointer" + (rankColor ? ";color:" + esc(rankColor) : "");
    var titleHtml = m.title
      ? '<span class="tav-title">(' + esc(m.title) + ")</span> "
      : "";
    var levelHtml =
      m.level != null
        ? '<span class="tav-level">[' + m.level + "]</span> "
        : "";
    var cmdStar =
      !m.isAdmin && App._isCommander(m.userId)
        ? '<span class="tav-commander-star">⭐</span>'
        : "";
    var _mnr = App.state.character && App.state.character.name;
    return (
      '<div class="tav-msg-line' +
      (App._isMention(m.text, _mnr) ? " tav-mention-line" : "") +
      '">' +
      '<span class="tav-time">[' +
      esc(m.time) +
      "]</span> " +
      titleHtml +
      levelHtml +
      cmdStar +
      '<span class="tav-name" data-whisper-name="' +
      esc(m.charName) +
      '" style="' +
      nameStyle +
      '">' +
      esc(m.charName) +
      "</span>" +
      '<span class="tav-sep">:</span> ' +
      '<span class="tav-text">' +
      App._parseEmojis(App._parseMentions(esc(m.text), _mnr)) +
      "</span>" +
      "</div>"
    );
  };

  App._updateChatHeader = function () {
    var headerSpan = document.querySelector(
      "#tavern-chat-panel .tavern-chat-header span",
    );
    if (!headerSpan) return;
    var ch = App.state.currentChatChannel;
    if (ch === "general") {
      headerSpan.textContent = "🍺 Karczma — Rozmowy przy stole";
    } else {
      headerSpan.textContent = "🏕 Czat obozu — " + (CAMP_NAMES[ch] || ch);
    }
  };

  App.updateChatChannelSwitcher = function () {
    var switcher = document.getElementById("chat-channel-switcher");
    var diceBtn = document.getElementById("tavern-dice-btn");
    if (!switcher) return;
    var campId = App.state.myCampId;
    if (!campId) {
      switcher.style.display = "none";
      if (App.state.currentChatChannel !== "general") {
        App.state.currentChatChannel = "general";
        App._updateChatHeader();
        App.renderTavernMessages();
      }
      if (diceBtn) diceBtn.style.display = "";
      return;
    }
    switcher.style.display = "flex";
    var ch = App.state.currentChatChannel;
    var btnG = document.getElementById("chat-btn-general");
    var btnC = document.getElementById("chat-btn-camp");
    if (btnG) {
      btnG.className =
        "btn " + (ch === "general" ? "btn-primary" : "btn-secondary");
      btnG.style.cssText =
        "padding:4px 9px;font-size:0.75rem;flex-shrink:0;width:auto";
      if (App.state.unreadGeneral) btnG.classList.add("chat-btn-unread");
    }
    if (btnC) {
      btnC.className =
        "btn " + (ch !== "general" ? "btn-primary" : "btn-secondary");
      btnC.style.cssText =
        "padding:4px 9px;font-size:0.75rem;flex-shrink:0;width:auto";
      if (App.state.unreadCamp) btnC.classList.add("chat-btn-unread");
    }
    if (diceBtn) diceBtn.style.display = "";
  };

  App.switchChatChannel = function (channel) {
    var campId = App.state.myCampId;
    if (channel === "camp") channel = campId || "general";
    if (channel !== "general" && channel !== campId) return;
    if (App.state.currentChatChannel === channel) return;
    App.state.currentChatChannel = channel;
    if (channel === "general") {
      App.state.unreadGeneral = false;
      var _clrG = document.getElementById("chat-btn-general");
      if (_clrG) _clrG.classList.remove("chat-btn-unread");
    } else {
      App.state.unreadCamp = false;
      var _clrC = document.getElementById("chat-btn-camp");
      if (_clrC) _clrC.classList.remove("chat-btn-unread");
    }
    App.state.tavernChatAutoScroll = true;
    var chatEl = document.getElementById("tavern-chat-messages");
    if (chatEl) chatEl.scrollTop = 0;
    App.updateChatChannelSwitcher();
    App._updateChatHeader();
    if (channel === "general") {
      App.renderTavernMessages();
    } else {
      App.state.campMessages = [];
      App.renderActiveChatMessages();
      if (App.state.socket) App.state.socket.emit("camp_chat_get_state");
    }
  };

  App.renderActiveChatMessages = function () {
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) return;
    var ch = App.state.currentChatChannel;
    if (ch === "general") {
      App.renderTavernMessages();
      return;
    }
    var msgs = App.state.campMessages;
    var ranks =
      ch === "general"
        ? App.state.tavernRanks || {}
        : App.state.campChatRanks || {};
    if (!msgs || !msgs.length) {
      chatEl.innerHTML =
        '<div style="color:var(--text3);font-size:0.8rem;padding:6px 0">Brak wiadomości.</div>';
      return;
    }
    var filtered = msgs.filter(function (m) {
      if (m.type === "system") return true;
      if (m.type === "whisper") return !App._isBlacklisted(m.fromName);
      return !App._isBlacklisted(m.charName);
    });
    if (!filtered.length) {
      chatEl.innerHTML =
        '<div style="color:var(--text3);font-size:0.8rem;padding:6px 0">Brak wiadomości.</div>';
      return;
    }
    chatEl.innerHTML = filtered
      .map(function (m) {
        return App._renderChatLine(m, ranks);
      })
      .join("");
    if (App.state.tavernChatAutoScroll) chatEl.scrollTop = chatEl.scrollHeight;
  };

  App.onCampChatState = function (data) {
    App.state.campMessages = data.messages || [];
    App.state.campChatRanks = data.ranks || {};
    App.state.tavernChatAutoScroll = true;
    if (App.state.currentChatChannel !== "general")
      App.renderActiveChatMessages();
  };

  App.onCampMessage = function (data) {
    if (!data || !data.msg) return;
    if (data.msg.type !== "system" && App._isBlacklisted(data.msg.charName))
      return;
    App.state.campMessages.push(data.msg);
    if (App.state.campMessages.length > 300)
      App.state.campMessages = App.state.campMessages.slice(-300);
    if (App.state.currentChatChannel === "general") {
      App.state.unreadCamp = true;
      var _btnC = document.getElementById("chat-btn-camp");
      if (_btnC) _btnC.classList.add("chat-btn-unread");
      return;
    }
    var chatEl = document.getElementById("tavern-chat-messages");
    if (!chatEl) {
      App.renderActiveChatMessages();
      return;
    }
    var wasAtBottom =
      chatEl.scrollTop + chatEl.clientHeight >= chatEl.scrollHeight - 10;
    var line = document.createElement("div");
    line.innerHTML = App._renderChatLine(
      data.msg,
      App.state.campChatRanks || {},
    );
    var inner = line.firstChild;
    if (inner) chatEl.appendChild(inner);
    else
      chatEl.insertAdjacentHTML(
        "beforeend",
        App._renderChatLine(data.msg, App.state.campChatRanks || {}),
      );
    if (wasAtBottom) chatEl.scrollTop = chatEl.scrollHeight;
  };

  App.onCampMessageDeleted = function (data) {
    if (!data || !data.id) return;
    App.state.campMessages = App.state.campMessages.filter(function (m) {
      return m.id !== data.id;
    });
    if (App.state.currentChatChannel !== "general")
      App.renderActiveChatMessages();
  };

  App.applyImprisonmentLockdown = function () {
    var navBtns = document.querySelectorAll(".nav-btn");
    navBtns.forEach(function (btn) {
      if (btn.id !== "nav-prison") btn.style.display = "none";
    });
    App.showSection("prison");
  };

  App.renderPrison = function () {
    var el = document.getElementById("section-prison");
    if (!el) return;
    fetch("/api/world/prison", {
      headers: {
        Authorization: "Bearer " + (localStorage.getItem("mg_token") || ""),
      },
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        App.state.prisonData = data.prisoners || [];
        App.renderPrisonGrid();
      })
      .catch(function () {
        App.renderPrisonGrid();
      });
    if (App.state.socket) App.state.socket.emit("prison_view");
  };

  App.renderPrisonGrid = function () {
    var el = document.getElementById("section-prison");
    if (!el) return;

    var html =
      '<div class="prison-header"><h2 class="prison-title">⛓ Więzienie w koszarach Khorinis</h2>' +
      '<p class="prison-subtitle">Skazańcy odbywający karę za przewinienia wobec Khorinis</p></div>';

    html += '<div class="prison-grid" id="prison-grid">';

    var prisoners = App.state.prisonData || [];
    if (!prisoners.length) {
      html += '<div class="prison-empty">Więzienie jest puste.</div>';
    } else {
      prisoners.forEach(function (p) {
        var timeStr;
        if (p.remainingMs === null) {
          timeStr = "Dożywocie";
        } else {
          timeStr = App.formatDuration(p.remainingMs);
        }
        html +=
          '<div class="prison-cell">' +
          App.makeTavernCharSvg(p.hairColor, p.shirtColor, p.pantsColor) +
          '<div class="prison-cell-name">' +
          esc(p.charName) +
          "</div>" +
          '<div class="prison-cell-time">Odsiadka: <strong>' +
          timeStr +
          "</strong></div>" +
          (p.reason
            ? '<div class="prison-cell-reason">' + esc(p.reason) + "</div>"
            : "") +
          "</div>";
      });
    }
    html += "</div>";
    html += '<div class="prison-observers" id="prison-observers-box"></div>';

    el.innerHTML = html;
    App.renderPrisonObservers();
    App.startPrisonCountdowns();
  };

  App.renderPrisonObservers = function () {
    var box = document.getElementById("prison-observers-box");
    if (!box) return;
    var obs = App.state.prisonObservers || [];
    if (!obs.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML =
      '<div class="prison-obs-line">Osoby, które właśnie obserwują więźniów: <span class="prison-obs-names">' +
      obs.map(esc).join(", ") +
      "</span></div>";
  };

  App.startPrisonCountdowns = function () {
    if (App._prisonInterval) clearInterval(App._prisonInterval);
    App._prisonInterval = setInterval(function () {
      if (App.state.currentSection !== "prison") {
        clearInterval(App._prisonInterval);
        App._prisonInterval = null;
        return;
      }
      var grid = document.getElementById("prison-grid");
      if (!grid) return;
      var cells = grid.querySelectorAll(".prison-cell");
      var prisoners = App.state.prisonData || [];
      cells.forEach(function (cell, i) {
        var p = prisoners[i];
        if (!p) return;
        var timeEl = cell.querySelector(".prison-cell-time strong");
        if (!timeEl) return;
        if (p.remainingMs === null) {
          timeEl.textContent = "Dożywocie";
          return;
        }
        p.remainingMs = Math.max(0, p.remainingMs - 1000);
        timeEl.textContent = App.formatDuration(p.remainingMs);
      });
    }, 1000);
  };

  App.renderMiningView = function () {
    var s = App.state;
    var char = s.character;
    var el = document.getElementById("mine-game-root");
    if (!el || !char) return;
    var level = char.miningLevel || 1;
    var xp = char.miningXp || 0;
    var xpNeeded = App._miningXpNeeded(level);
    var xpPct =
      xpNeeded > 0 ? Math.min(100, Math.round((xp / xpNeeded) * 100)) : 100;
    var levelName =
      App.MINING_LEVEL_NAMES[
        Math.min(level - 1, App.MINING_LEVEL_NAMES.length - 1)
      ] || "Górnik";
    var activity = char.activity;
    var isMining = activity && activity.type === "mining";
    var activeMineId = isMining
      ? activity.mineId || activity.mineType || "main"
      : null;

    var activeEffects = char.activeEffects || {};
    var hasMinerPotion = !!(
      activeEffects.minerPotion &&
      activeEffects.minerPotion.expiresAt > Date.now()
    );

    var successBase = Math.min(0.9, 0.1 + (level - 1) * 0.005);
    var potionBonus = hasMinerPotion ? 0.1 : 0;
    var weatherEff = App._weatherCurrentEffect;
    var weatherBonus =
      weatherEff && weatherEff.type === "mine_yield_pct"
        ? weatherEff.value / 100
        : 0;
    var _baseRd = Math.round(successBase * 100);
    var _wxRd = Math.round(weatherBonus * 100);
    var _potRd = Math.round(potionBonus * 100);
    var _totalRd = Math.min(90, _baseRd + _wxRd + _potRd);

    var html = '<div class="mining-panel">';

    html += '<div class="mining-header">';
    html +=
      '<div class="mining-title"><span class="mining-icon">⛏</span> Kopalnia Khorinis</div>';
    html += '<div class="mining-skill-row">';
    html += '<span class="mining-level-badge">Poz. ' + level + "</span>";
    html += '<span class="mining-level-name">' + levelName + "</span>";
    html +=
      '<span class="mining-success-rate">Szansa sukcesu: <b>' +
      _totalRd +
      "%</b></span>";
    html += "</div>";
    if (weatherBonus > 0 || potionBonus > 0) {
      html += '<div class="mining-bonus-row">';
      html +=
        '<span class="mining-bonus-chip mining-bonus-base">Baza: ' +
        _baseRd +
        "%</span>";
      if (weatherBonus > 0)
        html +=
          '<span class="mining-bonus-chip mining-bonus-weather">⛏ Pogoda: +' +
          _wxRd +
          "%</span>";
      if (potionBonus > 0)
        html +=
          '<span class="mining-bonus-chip mining-bonus-potion">⚗ Eliksir: +' +
          _potRd +
          "%</span>";
      html +=
        '<span class="mining-bonus-chip mining-bonus-total">Łącznie: ' +
        _totalRd +
        "%</span>";
      html += "</div>";
    }
    html += '<div class="skill-xp-bar-wrap">';
    html +=
      '<div class="skill-xp-bar mining-xp-fill" style="width:' +
      xpPct +
      '%"></div>';
    html += "</div>";
    html +=
      '<div class="mining-xp-label">' + xp + " / " + xpNeeded + " XP</div>";
    html += "</div>";

    if (hasMinerPotion) {
      var mRemain = Math.max(
        0,
        activeEffects.minerPotion.expiresAt - Date.now(),
      );
      html +=
        '<div class="mining-potion-active">⚗ Eliksir górnika aktywny (' +
        App.formatDuration(mRemain) +
        ") +10% szansy</div>";
    }
    if (weatherBonus > 0) {
      var _mWxData = App._weatherData;
      var _mWxIcon = _mWxData ? _mWxData.icon : "⛏";
      var _mWxText = _mWxData ? _mWxData.text : "";
      html += '<div class="mining-weather-banner">';
      html += '<div class="mining-wb-icon">' + _mWxIcon + "</div>";
      html += '<div class="mining-wb-body">';
      html += '<div class="mining-wb-title">Premia pogodowa na wydobycie</div>';
      html += '<div class="mining-wb-name">' + esc(_mWxText) + "</div>";
      html +=
        '<div class="mining-wb-effect">Każda próba wydobycia ma o <b>+' +
        _wxRd +
        "%</b> większą szansę sukcesu</div>";
      html += "</div>";
      html += '<div class="mining-wb-pct">+' + _wxRd + "%</div>";
      html += "</div>";
    }

    html += '<div class="mining-areas-grid">';
    App.MINING_AREAS.forEach(function (area) {
      var unlocked = level >= area.levelReq;
      var isActive = activeMineId === area.id;
      var cls =
        "mining-area-card" +
        (isActive ? " mining-area-active" : "") +
        (unlocked ? "" : " mining-area-locked");
      html += '<div class="' + cls + '">';
      html += '<div class="mining-area-name">' + area.name + "</div>";
      if (!unlocked) {
        html +=
          '<div class="mining-area-req">Wymaga poziomu ' +
          area.levelReq +
          "</div>";
      } else {
        html += '<div class="mining-area-mats">';
        area.materials.forEach(function (m) {
          html +=
            '<span class="mining-mat-pill">' +
            m.itemId.replace("brylka_", "").replace(/_/g, " ") +
            "</span>";
        });
        html += "</div>";
        html += '<div class="mining-area-chance-row">';
        html += '<span class="mining-area-chance-label">Szansa:</span>';
        html += '<span class="mining-area-chance-val">' + _totalRd + "%</span>";
        if (weatherBonus > 0)
          html +=
            '<span class="mining-area-chance-wx">⛏ +' +
            _wxRd +
            "% pogoda</span>";
        html += "</div>";
      }
      if (isActive) {
        var _mnTarget = activity.targetMaterial || null;
        var _mnStopEach = !!activity.stopAfterOne;
        html += '<div class="mining-active-box">';
        html += '<div style="margin-bottom:8px">';
        html +=
          '<div style="font-size:11px;color:var(--text2);margin-bottom:5px;letter-spacing:.5px;text-transform:uppercase">Cel wydobycia</div>';
        html += '<div style="display:flex;flex-wrap:wrap;gap:5px">';
        html +=
          '<button onclick="App.setMiningTarget(null)" style="padding:3px 10px;border-radius:12px;border:1px solid ' +
          (!_mnTarget ? "var(--gold)" : "rgba(255,255,255,.2)") +
          ";background:" +
          (!_mnTarget ? "rgba(200,168,75,.18)" : "transparent") +
          ";color:" +
          (!_mnTarget ? "var(--gold)" : "var(--text2)") +
          ';font-size:12px;cursor:pointer">Wszystkie</button>';
        area.materials.forEach(function (m) {
          var mName = App._miningMaterialNames[m.type] || m.type;
          var sel = _mnTarget === m.type;
          html +=
            "<button onclick=\"App.setMiningTarget('" +
            m.type +
            '\')" style="padding:3px 10px;border-radius:12px;border:1px solid ' +
            (sel ? "var(--gold)" : "rgba(255,255,255,.2)") +
            ";background:" +
            (sel ? "rgba(200,168,75,.18)" : "transparent") +
            ";color:" +
            (sel ? "var(--gold)" : "var(--text2)") +
            ';font-size:12px;cursor:pointer">' +
            mName +
            "</button>";
        });
        html += "</div>";
        html +=
          '<label style="display:flex;align-items:center;gap:6px;margin-top:7px;font-size:12px;color:var(--text2);cursor:pointer"><input type="checkbox"' +
          (_mnStopEach ? " checked" : "") +
          ' onchange="App.setMiningStopAfterOne(this.checked)" style="accent-color:var(--gold)"> Zatrzymaj po pierwszym znalezisku</label>';
        html += "</div>";
        html += '<div class="mining-cycle-bar-wrap">';
        html +=
          '<div class="mining-cycle-fill" id="mining-cycle-fill-' +
          area.id +
          '"></div>';
        html += "</div>";
        html +=
          '<div class="mining-remaining" id="mining-remaining-' +
          area.id +
          '">...</div>';
        html +=
          '<button class="btn btn-danger mining-stop-btn" onclick="App.stopMining()">⏹ Zakończ wydobycie</button>';
        html += "</div>";
      } else if (unlocked) {
        html +=
          '<button class="btn btn-primary mining-start-btn" onclick="App.startMining(\'' +
          area.id +
          "')\">⛏ Rozpocznij wydobycie</button>";
      }
      html += "</div>";
    });
    html += "</div>";

    if (isMining && s.miningRecentDrops && s.miningRecentDrops.length > 0) {
      html += '<div class="mining-drops-section">';
      html += '<div class="mining-drops-title">Ostatnie znaleziska:</div>';
      html += '<div class="mining-drops-list">';
      s.miningRecentDrops.slice(0, 8).forEach(function (d) {
        html += '<span class="mining-drop-badge">+1 ' + d + "</span>";
      });
      html += "</div></div>";
    }

    if (!isMining) {
      var inv = char.inventory || [];
      var mineItemIds = [
        "brylka_rudy",
        "brylka_wegla",
        "brylka_siarki",
        "brylka_zlota",
        "brylka_zelaza",
        "brylka_czarnej_rudy",
      ];
      var invMineItems = inv.filter(function (x) {
        return mineItemIds.indexOf(x.itemId) !== -1 && x.quantity > 0;
      });
      if (invMineItems.length > 0) {
        html += '<div class="mining-drops-section">';
        html += '<div class="mining-drops-title">Twoje zapasy:</div>';
        html += '<div class="mining-drops-list">';
        invMineItems.forEach(function (x) {
          var label = x.itemId.replace("brylka_", "").replace(/_/g, " ");
          html +=
            '<span class="mining-drop-badge">' +
            x.quantity +
            "x " +
            label +
            "</span>";
        });
        html += "</div></div>";
      }
    }

    html += "</div>";
    el.innerHTML = html;
  };

  App.startMining = async function (mineId) {
    var char = App.state.character;
    var act = char && char.activity;
    if (act && act.type && act.type !== "mining") {
      var names = {
        foraging: "zbieractwo",
        fishing: "wędkarstwo",
        brewing: "warzenie",
        guard: "wartę",
        hunting: "polowanie",
        cooking: "gotowanie",
      };
      var actName = names[act.type] || act.type;
      var ok = await App.showConfirmAsync(
        "Przerywasz aktywność",
        "Aktualnie trwa " + actName + ". Przerwać i rozpocząć wydobycie?",
      );
      if (ok) App.doStartMining(mineId, true);
      return;
    }
    App.doStartMining(mineId, false);
  };

  App.doStartMining = async function (mineId, force) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/mining/start", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ mineId: mineId, force: !!force }),
      });
      var data = await res.json();
      if (res.status === 409 && data.code === "activity_active") {
        var _aL = {
          hunting: "polowanie",
          guard: "wartę",
          foraging: "zbieractwo",
          brewing: "warzenie mikstury",
          fishing: "wędkowanie",
          cooking: "gotowanie",
          mining: "wydobycie (inny szyb)",
        };
        var _ok = await App.showConfirmAsync(
          "Twoja postać jest zajęta",
          "Aktualnie trwa " +
            (_aL[data.currentActivity] || "inna aktywność") +
            ". Przerwać i rozpocząć wydobycie?",
        );
        if (_ok) App.doStartMining(mineId, true);
        return;
      }
      if (!res.ok) {
        App.showNotification(data.error || "Błąd startu wydobycia.", "error");
        return;
      }
      var char = App.state.character;
      if (data.character) {
        App.state.character = data.character;
        char = data.character;
      }
      var cycleDurationMs = 30000;
      App.MINING_AREAS.forEach(function (a) {
        if (a.id === mineId) cycleDurationMs = a.cycleDurationMs;
      });
      var _remMs =
        data.character &&
        data.character.activity &&
        data.character.activity.remainingMs != null
          ? data.character.activity.remainingMs
          : cycleDurationMs;
      App.state.miningLocalCycleStart = Date.now() - (cycleDurationMs - _remMs);
      App.state.miningRecentDrops = [];
      App.sounds.play("PICKORE_02.WAV");
      App.renderMiningView();
      App.renderActivityDisplay();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.stopMining = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/mining/stop", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(
          data.error || "Błąd zatrzymania wydobycia.",
          "error",
        );
        return;
      }
      var char = App.state.character;
      if (data.character) {
        App.state.character = data.character;
        char = data.character;
      }
      App.state.miningLocalCycleStart = null;
      App.state.miningRecentDrops = [];
      App.renderMiningView();
      App.renderActivityDisplay();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.setMiningTarget = async function (type) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/mining/settings", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ targetMaterial: type || null }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd.", "error");
        return;
      }
      if (data.activity && App.state.character)
        App.state.character.activity = data.activity;
      App.renderMiningView();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.setMiningStopAfterOne = async function (val) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/mining/settings", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ stopAfterOne: !!val }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd.", "error");
        return;
      }
      if (data.activity && App.state.character)
        App.state.character.activity = data.activity;
      App.renderMiningView();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.music = (function () {
    var STORAGE_VOL = "mg_music_vol";
    var STORAGE_STOP = "mg_music_stopped";
    var audio = null;

    function getVolume() {
      var v = parseFloat(localStorage.getItem(STORAGE_VOL));
      return isNaN(v) ? 0.2 : Math.max(0, Math.min(1, v));
    }
    function saveVolume(v) {
      localStorage.setItem(STORAGE_VOL, String(v));
    }
    function isStopped() {
      return localStorage.getItem(STORAGE_STOP) === "1";
    }
    function setStopped(v) {
      localStorage.setItem(STORAGE_STOP, v ? "1" : "0");
    }

    function init() {
      if (audio) return;
      audio = new Audio("/dzwieki/Wyspa_Khorinis.mp3");
      audio.loop = true;
      audio.volume = getVolume();
      if (!isStopped()) {
        var p = audio.play();
        if (p && p.catch) {
          p.catch(function () {
            var unlock = function () {
              if (!isStopped()) audio.play().catch(function () {});
              document.removeEventListener("click", unlock);
              document.removeEventListener("keydown", unlock);
            };
            document.addEventListener("click", unlock, { once: true });
            document.addEventListener("keydown", unlock, { once: true });
          });
        }
      }
      App.music._audio = audio;
    }

    function play() {
      if (!audio) return;
      setStopped(false);
      audio.play().catch(function () {});
      App.music._updateUI();
    }

    function pause() {
      if (!audio) return;
      setStopped(true);
      audio.pause();
      App.music._updateUI();
    }

    function stop() {
      if (!audio) return;
      setStopped(true);
      audio.pause();
      audio.currentTime = 0;
      App.music._updateUI();
    }

    function setVolume(v) {
      v = Math.max(0, Math.min(1, parseFloat(v) || 0));
      saveVolume(v);
      if (audio) audio.volume = v;
      App.music._updateUI();
    }

    function isPlaying() {
      return audio && !audio.paused;
    }

    function _updateUI() {
      var btn = document.getElementById("music-play-btn");
      var slider = document.getElementById("music-vol-slider");
      var volLabel = document.getElementById("music-vol-label");
      if (btn) btn.textContent = isPlaying() ? "⏸ Pauza" : "▶ Odtwórz";
      if (slider) slider.value = String(Math.round(getVolume() * 100));
      if (volLabel) volLabel.textContent = Math.round(getVolume() * 100) + "%";
    }

    return {
      init: init,
      play: play,
      pause: pause,
      stop: stop,
      setVolume: setVolume,
      isPlaying: isPlaying,
      _updateUI: _updateUI,
      _audio: null,
    };
  })();

  App.sounds = (function () {
    var STORAGE_VOL = "mg_sfx_vol";
    var STORAGE_ACH_VOL = "mg_ach_vol";

    function getVolume() {
      var v = parseFloat(localStorage.getItem(STORAGE_VOL));
      return isNaN(v) ? 0.5 : Math.max(0, Math.min(1, v));
    }
    function saveVolume(v) {
      localStorage.setItem(STORAGE_VOL, String(v));
    }

    function getAchVolume() {
      var v = parseFloat(localStorage.getItem(STORAGE_ACH_VOL));
      return isNaN(v) ? 0.4 : Math.max(0, Math.min(1, v));
    }
    function saveAchVolume(v) {
      localStorage.setItem(STORAGE_ACH_VOL, String(v));
    }

    function play(filename) {
      var v = getVolume();
      if (v <= 0) return;
      try {
        var a = new Audio("/dzwieki/" + filename);
        a.volume = v;
        a.play().catch(function () {});
      } catch (e) {}
    }

    function playAchievement(filename) {
      var v = getAchVolume();
      if (v <= 0) return;
      try {
        var a = new Audio("/dzwieki/" + filename);
        a.volume = v;
        a.play().catch(function () {});
      } catch (e) {}
    }

    function setVolume(v) {
      v = Math.max(0, Math.min(1, parseFloat(v) || 0));
      saveVolume(v);
      _updateUI();
    }

    function setAchVolume(v) {
      v = Math.max(0, Math.min(1, parseFloat(v) || 0));
      saveAchVolume(v);
      _updateUI();
    }

    var _TEST_SOUNDS = [
      "JESTEM_GOTOW.WAV",
      "PRZEKLETY_POTWOR.WAV",
      "O_BOGOWIE_WALKA.WAV",
    ];

    function playTest() {
      var file = _TEST_SOUNDS[Math.floor(Math.random() * _TEST_SOUNDS.length)];
      play(file);
    }

    function playAchievementTest() {
      playAchievement("NEW_CHAPTER.WAV");
    }

    function _updateUI() {
      var slider = document.getElementById("sfx-vol-slider");
      var label = document.getElementById("sfx-vol-label");
      var pct = Math.round(getVolume() * 100);
      if (slider) slider.value = String(pct);
      if (label) label.textContent = pct + "%";

      var achSlider = document.getElementById("ach-vol-slider");
      var achLabel = document.getElementById("ach-vol-label");
      var achPct = Math.round(getAchVolume() * 100);
      if (achSlider) achSlider.value = String(achPct);
      if (achLabel) achLabel.textContent = achPct + "%";
    }

    return {
      play: play,
      playAchievement: playAchievement,
      playTest: playTest,
      playAchievementTest: playAchievementTest,
      setVolume: setVolume,
      setAchVolume: setAchVolume,
      getVolume: getVolume,
      getAchVolume: getAchVolume,
      _updateUI: _updateUI,
    };
  })();

  App.renderTickets = async function () {
    const container = document.getElementById("tickets-container");
    if (!container) return;
    container.innerHTML =
      '<div style="color:var(--text3);padding:12px">Ładowanie zgłoszeń...</div>';
    App.state.ticketUnread = false;
    const navBtn = document.getElementById("nav-tickets");
    if (navBtn) navBtn.classList.remove("ticket-unread");
    try {
      const r = await fetch("/api/game/tickets", {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
      });
      const data = await r.json();
      if (!r.ok) {
        container.innerHTML =
          '<div class="auth-error">' +
          esc(data.error || "Błąd serwera") +
          "</div>";
        return;
      }
      const tickets = Array.isArray(data) ? data : data.tickets || [];
      let html = "";
      if (tickets.length > 0) {
        html += '<div class="ticket-list">';
        tickets.forEach(function (t) {
          const date = new Date(t.createdAt).toLocaleDateString("pl-PL");
          const statusClass =
            t.status === "closed"
              ? "ticket-status-closed"
              : "ticket-status-open";
          const statusLabel = t.status === "closed" ? "Zamknięte" : "Otwarte";
          html +=
            '<div class="ticket-item" onclick="App.openTicket(\'' +
            esc(t.id) +
            "')\">" +
            '<div class="ticket-item-header">' +
            '<span class="ticket-item-subject">' +
            esc(t.subject) +
            "</span>" +
            '<span class="' +
            statusClass +
            '">' +
            statusLabel +
            "</span>" +
            "</div>" +
            '<div class="ticket-item-meta">' +
            '<span class="ticket-date">' +
            date +
            "</span>" +
            (t.hasUnreadReply
              ? '<span class="ticket-unread-dot">● Nowa odpowiedź</span>'
              : "") +
            "</div>" +
            "</div>";
        });
        html += "</div>";
      } else {
        html +=
          '<div class="ticket-empty">Nie masz jeszcze żadnych zgłoszeń.</div>';
      }
      html +=
        '<div class="ticket-new-form">' +
        '<div class="ticket-form-title">Napisz nowe zgłoszenie</div>' +
        '<div class="form-group"><label>Temat</label><input type="text" id="ticket-subject-input" maxlength="80" placeholder="Krótki opis problemu" class="ticket-input"></div>' +
        '<div class="form-group"><label>Wiadomość</label><textarea id="ticket-body-input" maxlength="1000" placeholder="Opisz szczegółowo swój problem..." class="ticket-textarea" rows="5"></textarea></div>' +
        '<button class="btn btn-primary" onclick="App.sendTicket()">Wyślij zgłoszenie</button>' +
        "</div>";
      container.innerHTML = html;
    } catch (e) {
      container.innerHTML =
        '<div class="auth-error">Błąd połączenia z serwerem.</div>';
    }
  };

  App.openTicket = async function (ticketId) {
    const container = document.getElementById("tickets-container");
    if (!container) return;
    container.innerHTML =
      '<div style="color:var(--text3);padding:12px">Ładowanie zgłoszenia...</div>';
    try {
      const r = await fetch("/api/game/tickets/" + ticketId, {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
      });
      const data = await r.json();
      if (!r.ok) {
        container.innerHTML =
          '<div class="auth-error">' +
          esc(data.error || "Błąd serwera") +
          "</div>";
        return;
      }
      const ticket = data.ticket || data;
      const isClosed = ticket.status === "closed";
      const statusClass = isClosed
        ? "ticket-status-closed"
        : "ticket-status-open";
      const statusLabel = isClosed ? "Zamknięte" : "Otwarte";
      let html =
        '<button class="btn btn-secondary btn-sm" onclick="App.renderTickets()" style="margin-bottom:12px">← Wróć do listy</button>';
      html += '<div class="ticket-detail">';
      html +=
        '<div class="ticket-detail-header"><span class="ticket-item-subject">' +
        esc(ticket.subject) +
        '</span><span class="' +
        statusClass +
        '">' +
        statusLabel +
        "</span></div>";
      html += '<div class="ticket-messages">';
      (ticket.messages || []).forEach(function (msg) {
        const isAdmin = msg.from === "admin";
        const isSystem = msg.isSystem;
        const msgClass = isSystem
          ? "ticket-msg ticket-msg-system"
          : isAdmin
            ? "ticket-msg ticket-msg-admin"
            : "ticket-msg ticket-msg-player";
        const date = new Date(msg.timestamp).toLocaleString("pl-PL");
        html += '<div class="' + msgClass + '">';
        if (!isSystem) {
          html +=
            '<div class="ticket-msg-sender">' +
            esc(msg.senderName || msg.from) +
            ' <span class="ticket-msg-time">' +
            date +
            "</span></div>";
        }
        html += '<div class="ticket-msg-text">' + esc(msg.text) + "</div>";
        html += "</div>";
      });
      html += "</div>";
      if (!isClosed) {
        html +=
          '<div class="ticket-reply-form">' +
          '<textarea id="ticket-reply-input" maxlength="1000" placeholder="Wpisz odpowiedź..." class="ticket-textarea" rows="4"></textarea>' +
          '<button class="btn btn-primary" style="margin-top:8px" onclick="App.sendTicketMessage(\'' +
          esc(ticketId) +
          "')\">Wyślij odpowiedź</button>" +
          "</div>";
      }
      html += "</div>";
      container.innerHTML = html;
    } catch (e) {
      container.innerHTML =
        '<div class="auth-error">Błąd połączenia z serwerem.</div>';
    }
  };

  App.sendTicket = async function () {
    const subjectEl = document.getElementById("ticket-subject-input");
    const bodyEl = document.getElementById("ticket-body-input");
    const subject = subjectEl ? subjectEl.value.trim() : "";
    const text = bodyEl ? bodyEl.value.trim() : "";
    if (!subject) {
      App.showNotification("Podaj temat zgłoszenia.", "error");
      return;
    }
    if (!text) {
      App.showNotification("Napisz treść zgłoszenia.", "error");
      return;
    }
    try {
      const r = await fetch("/api/game/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
        body: JSON.stringify({ subject, message: text }),
      });
      const data = await r.json();
      if (!r.ok) {
        App.showNotification(
          data.error || "Błąd wysyłania zgłoszenia.",
          "error",
        );
        return;
      }
      App.showNotification("Zgłoszenie wysłane!", "success");
      App.renderTickets();
    } catch (e) {
      App.showNotification("Błąd połączenia z serwerem.", "error");
    }
  };

  App.sendTicketMessage = async function (ticketId) {
    const input = document.getElementById("ticket-reply-input");
    if (!input) return;
    const text = input.value.trim();
    if (!text) {
      App.showNotification("Wpisz treść wiadomości.", "error");
      return;
    }
    try {
      const r = await fetch("/api/game/tickets/" + ticketId + "/message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
        body: JSON.stringify({ message: text }),
      });
      const data = await r.json();
      if (!r.ok) {
        App.showNotification(
          data.error || "Błąd wysyłania wiadomości.",
          "error",
        );
        return;
      }
      App.openTicket(ticketId);
    } catch (e) {
      App.showNotification("Błąd połączenia z serwerem.", "error");
    }
  };

  App.onTicketUpdate = function () {
    App.state.ticketUnread = true;
    const navBtn = document.getElementById("nav-tickets");
    if (navBtn) navBtn.classList.add("ticket-unread");
    if (App.state.currentSection === "tickets") App.renderTickets();
  };

  var FORUM_CAT_NAMES = {
    proposal: "Propozycja zmiany",
    feature: "Nowa funkcjonalność",
    bug: "Bug",
    realized: "Zrealizowane",
    rejected: "Odrzucone",
    closed: "Zamknięte",
  };
  var FORUM_CAT_COLORS = {
    proposal: "#2a6bb5",
    feature: "#2d8a50",
    bug: "#b52a2a",
    realized: "#7b5ea7",
    rejected: "#8b4040",
    closed: "#666",
  };

  App.renderForum = async function () {
    if (App._forumVoteCdTimer) {
      clearInterval(App._forumVoteCdTimer);
      App._forumVoteCdTimer = null;
    }
    var container = document.getElementById("forum-container");
    if (!container) return;
    container.innerHTML =
      '<div style="color:var(--text3);padding:20px 0">Ładowanie...</div>';
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/forum/threads", {
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        container.innerHTML =
          '<div style="color:#e05555">' + esc(data.error || "Błąd") + "</div>";
        return;
      }
      App._forumThreadsCache = data.threads || [];
      App._renderForumList(container, App._forumThreadsCache);
    } catch (e) {
      container.innerHTML = '<div style="color:#e05555">Błąd połączenia.</div>';
    }
  };

  App._renderForumList = function (container, threads) {
    var char = App.state.character;
    var canPost = char && (char.level || 1) >= 10;
    var html = "";
    html +=
      '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:center">';
    html +=
      '<button class="btn btn-secondary" onclick="App.renderForum()" style="font-size:0.88rem">↻ Odśwież</button>';
    if (canPost) {
      html +=
        '<button class="btn btn-primary" onclick="App.forumNewThread()" style="font-size:0.88rem">✦ Rozpocznij nowy temat</button>';
    }
    html += "</div>";
    if (!canPost) {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem;margin-bottom:8px">Wymagany poziom 10 aby uczestniczyć w forum.</div>';
    }

    var sortIsNew = App._forumSortMode === "new";
    html +=
      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:14px">';
    html += '<span style="font-size:0.77rem;color:var(--text3)">Sortuj:</span>';
    html +=
      '<button onclick="App.forumSetSort(\'new\')" style="padding:3px 10px;font-size:0.78rem;cursor:pointer;border-radius:20px;border:1px solid ' +
      (sortIsNew ? "var(--gold)" : "var(--border)") +
      ";background:" +
      (sortIsNew ? "rgba(200,160,60,0.12)" : "transparent") +
      ";color:" +
      (sortIsNew ? "var(--gold)" : "var(--text3)") +
      ';outline:none;white-space:nowrap">Najnowsze</button>';
    html +=
      '<button onclick="App.forumSetSort(\'top\')" style="padding:3px 10px;font-size:0.78rem;cursor:pointer;border-radius:20px;border:1px solid ' +
      (!sortIsNew ? "var(--gold)" : "var(--border)") +
      ";background:" +
      (!sortIsNew ? "rgba(200,160,60,0.12)" : "transparent") +
      ";color:" +
      (!sortIsNew ? "var(--gold)" : "var(--text3)") +
      ';outline:none;white-space:nowrap">Najwyżej oceniane</button>';
    html += "</div>";

    if (!App._forumActiveTab) App._forumActiveTab = "proposal";
    var TABS = ["proposal", "feature", "bug", "realized", "rejected", "closed"];
    html +=
      '<div style="display:flex;gap:0;border-bottom:1px solid var(--border2);margin-bottom:14px;flex-wrap:wrap">';
    for (var ti = 0; ti < TABS.length; ti++) {
      var tc = TABS[ti];
      var tcColor = FORUM_CAT_COLORS[tc];
      var tcName = FORUM_CAT_NAMES[tc];
      var isActive = App._forumActiveTab === tc;
      var count = 0;
      for (var k = 0; k < threads.length; k++) {
        if (tc === "realized") {
          if (threads[k].realized) count++;
        } else if (tc === "rejected") {
          if (threads[k].rejected) count++;
        } else if (tc === "closed") {
          if (threads[k].closed && !threads[k].realized && !threads[k].rejected)
            count++;
        } else {
          if (
            !threads[k].realized &&
            !threads[k].rejected &&
            !threads[k].closed &&
            threads[k].category === tc
          )
            count++;
        }
      }
      html +=
        "<button onclick=\"App.forumSetTab('" +
        tc +
        '\')" style="padding:8px 14px;cursor:pointer;background:none;border:none;border-bottom:2px solid ' +
        (isActive ? tcColor : "transparent") +
        ";color:" +
        (isActive ? tcColor : "var(--text3)") +
        ";font-size:0.82rem;font-weight:" +
        (isActive ? "600" : "400") +
        ';outline:none;margin-bottom:-1px;white-space:nowrap;flex-shrink:0">';
      html +=
        esc(tcName) +
        ' <span style="font-size:0.73rem;opacity:0.7">(' +
        count +
        ")</span></button>";
    }
    html += "</div>";

    var filtered = [];
    for (var fi = 0; fi < threads.length; fi++) {
      var _tf = threads[fi];
      if (App._forumActiveTab === "realized") {
        if (_tf.realized) filtered.push(_tf);
      } else if (App._forumActiveTab === "rejected") {
        if (_tf.rejected) filtered.push(_tf);
      } else if (App._forumActiveTab === "closed") {
        if (_tf.closed && !_tf.realized && !_tf.rejected) filtered.push(_tf);
      } else {
        if (
          !_tf.realized &&
          !_tf.rejected &&
          !_tf.closed &&
          _tf.category === App._forumActiveTab
        )
          filtered.push(_tf);
      }
    }
    if (App._forumSortMode === "new") {
      filtered.sort(function (a, b) {
        return b.createdAt - a.createdAt;
      });
    } else {
      filtered.sort(function (a, b) {
        if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
        return b.createdAt - a.createdAt;
      });
    }

    if (filtered.length === 0) {
      html +=
        '<div class="panel-box"><div class="panel-box-body" style="color:var(--text3);font-size:0.86rem">Brak tematów w tej kategorii.</div></div>';
    } else {
      for (var i = 0; i < filtered.length; i++) {
        var t = filtered[i];
        var dateStr = new Date(t.createdAt).toLocaleDateString("pl-PL");
        var timeStr = new Date(t.createdAt).toLocaleTimeString("pl-PL", {
          hour: "2-digit",
          minute: "2-digit",
        });
        html +=
          '<div class="panel-box" style="margin-bottom:8px;cursor:pointer" onclick="App.forumOpenThread(\'' +
          esc(t.id) +
          "')\">";
        html += '<div class="panel-box-body" style="padding:12px 16px">';
        html +=
          '<div style="display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap">';
        html += '<div style="flex:1;min-width:0">';
        if (t.realized)
          html +=
            '<span style="font-size:0.72rem;color:#c9b8f0;background:#7b5ea722;border:1px solid #7b5ea766;padding:2px 6px;border-radius:3px;margin-bottom:6px;display:inline-block;margin-right:4px">✓ Zrealizowane</span>';
        else if (t.rejected)
          html +=
            '<span style="font-size:0.72rem;color:#e09090;background:#8b404022;border:1px solid #8b404066;padding:2px 6px;border-radius:3px;margin-bottom:6px;display:inline-block;margin-right:4px">✗ Odrzucone</span>';
        else if (t.closed)
          html +=
            '<span style="font-size:0.72rem;color:var(--text3);background:var(--panel2);border:1px solid var(--border);padding:2px 6px;border-radius:3px;margin-bottom:6px;display:inline-block">Zamknięty</span>';
        html +=
          '<div style="color:var(--text);font-size:0.93rem;font-weight:600;margin-bottom:4px;word-break:break-word">' +
          esc(t.title) +
          "</div>";
        html +=
          '<div style="color:var(--text3);font-size:0.78rem;display:flex;gap:14px;flex-wrap:wrap">';
        html += "<span>" + esc(t.authorName) + "</span>";
        html += "<span>" + dateStr + " " + timeStr + "</span>";
        html += "<span>💬 " + (t.commentCount || 0) + "</span>";
        html += "</div>";
        html += "</div>";
        html +=
          '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;min-width:48px">';
        html +=
          '<div style="color:#4ab04a;font-size:0.85rem;font-weight:600" title="Łapki w górę">👍 ' +
          (t.upvotes || 0) +
          "</div>";
        html +=
          '<div style="color:#e05555;font-size:0.85rem;font-weight:600" title="Łapki w dół">👎 ' +
          (t.downvotes || 0) +
          "</div>";
        html += "</div>";
        html += "</div>";
        html += "</div></div>";
      }
    }
    container.innerHTML = html;
  };

  App.forumSetTab = function (category) {
    App._forumActiveTab = category;
    var container = document.getElementById("forum-container");
    if (container && App._forumThreadsCache)
      App._renderForumList(container, App._forumThreadsCache);
  };

  App.forumSetSort = function (mode) {
    if (mode !== "new" && mode !== "top") return;
    App._forumSortMode = mode;
    var container = document.getElementById("forum-container");
    if (container && App._forumThreadsCache)
      App._renderForumList(container, App._forumThreadsCache);
  };

  App.forumCloseThread = function (threadId) {
    App.showConfirm(
      "Zamknąć temat?",
      'Temat zostanie przeniesiony do zakładki "Zamknięte". Tej operacji nie można cofnąć — temat nie może zostać ponownie otwarty, a komentowanie zostanie wyłączone.',
      async function () {
        var token = localStorage.getItem("mg_token");
        try {
          var res = await fetch(
            "/api/forum/thread/" + encodeURIComponent(threadId) + "/close",
            {
              method: "POST",
              headers: { Authorization: "Bearer " + token },
            },
          );
          var data = await res.json();
          if (!res.ok) {
            App.showNotification(data.error || "Błąd", "error");
            return;
          }
          App._forumActiveTab = "closed";
          App.renderForum();
        } catch (e) {
          App.showNotification("Błąd połączenia.", "error");
        }
      },
    );
  };

  App.forumModerate = async function (threadId, action, currentState) {
    var title, msg;
    if (action === "close") {
      title = currentState ? "Otworzyć temat?" : "Zamknąć temat?";
      msg = currentState
        ? "Temat zostanie ponownie otwarty — komentowanie będzie możliwe."
        : "Temat zostanie zamknięty — komentowanie zostanie zablokowane.";
    } else if (action === "realize") {
      title = currentState
        ? "Cofnąć zrealizowanie?"
        : "Oznaczyć jako zrealizowane?";
      msg = currentState
        ? "Temat zostanie przywrócony do normalnego stanu i otwarty."
        : "Temat zostanie oznaczony jako zrealizowany i zamknięty.";
    } else if (action === "reject") {
      title = currentState ? "Cofnąć odrzucenie?" : "Odrzucić temat?";
      msg = currentState
        ? "Temat zostanie przywrócony do normalnego stanu i otwarty."
        : "Temat zostanie odrzucony i zamknięty.";
    } else {
      title = "Kontynuować?";
      msg = "";
    }
    var ok = await App.showConfirmAsync(title, msg);
    if (!ok) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch(
        "/api/forum/thread/" + encodeURIComponent(threadId) + "/moderate",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action: action }),
        },
      );
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.forumOpenThread(threadId);
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.forumOpenThread = async function (threadId) {
    var container = document.getElementById("forum-container");
    if (!container) return;
    container.innerHTML =
      '<div style="color:var(--text3);padding:20px 0">Ładowanie...</div>';
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch(
        "/api/forum/thread/" + encodeURIComponent(threadId),
        { headers: { Authorization: "Bearer " + token } },
      );
      var data = await res.json();
      if (!res.ok) {
        container.innerHTML =
          '<div style="color:#e05555">' + esc(data.error || "Błąd") + "</div>";
        return;
      }
      App._renderForumThread(container, data);
    } catch (e) {
      container.innerHTML = '<div style="color:#e05555">Błąd połączenia.</div>';
    }
  };

  App._renderForumThread = function (container, t) {
    var char = App.state.character;
    var canAct = char && (char.level || 1) >= 10;
    var catColor = FORUM_CAT_COLORS[t.category] || "#888";
    var catName = FORUM_CAT_NAMES[t.category] || t.category;
    var dateStr = new Date(t.createdAt).toLocaleString("pl-PL");
    var now = Date.now();

    var html = '<div style="margin-bottom:14px">';
    html +=
      '<button class="btn btn-secondary btn-sm" onclick="App.renderForum()" style="font-size:0.83rem">← Wróć do listy</button>';
    html += "</div>";

    html += '<div class="panel-box" style="margin-bottom:12px">';
    html += '<div class="panel-box-body">';
    html += '<div style="margin-bottom:10px">';
    html +=
      '<span style="display:inline-block;padding:2px 8px;border-radius:3px;background:' +
      catColor +
      "22;border:1px solid " +
      catColor +
      "66;color:" +
      catColor +
      ';font-size:0.75rem;font-weight:600;margin-right:8px">' +
      esc(catName) +
      "</span>";
    if (t.realized)
      html +=
        '<span style="font-size:0.75rem;color:#c9b8f0;background:#7b5ea722;border:1px solid #7b5ea766;padding:2px 8px;border-radius:3px;margin-right:6px">✓ Zrealizowane</span>';
    if (t.rejected)
      html +=
        '<span style="font-size:0.75rem;color:#e09090;background:#8b404022;border:1px solid #8b404066;padding:2px 8px;border-radius:3px;margin-right:6px">✗ Odrzucone</span>';
    if (t.closed && !t.realized && !t.rejected)
      html +=
        '<span style="font-size:0.75rem;color:var(--text3);background:var(--panel2);border:1px solid var(--border);padding:2px 8px;border-radius:3px">Zamknięty</span>';
    html += "</div>";
    html +=
      "<div style=\"font-family:'Cinzel',serif;color:var(--text);font-size:1.05rem;font-weight:600;margin-bottom:8px;word-break:break-word\">" +
      esc(t.title) +
      "</div>";
    html +=
      '<div style="color:var(--text3);font-size:0.78rem;margin-bottom:14px">' +
      esc(t.authorName) +
      " · " +
      esc(dateStr) +
      "</div>";
    html +=
      '<div style="color:var(--text2);font-size:0.87rem;line-height:1.65;white-space:pre-wrap;word-break:break-word">' +
      esc(t.content) +
      "</div>";

    if (canAct) {
      var cdUntil = t.voteCdUntil || 0;
      var cdRem = Math.max(0, cdUntil - now);
      var voteDisabled =
        cdRem > 0
          ? ' disabled title="Możesz zmienić głos za ' +
            Math.ceil(cdRem / 1000) +
            's"'
          : "";
      html +=
        '<div id="forum-vote-area" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border2);display:flex;align-items:center;gap:16px;flex-wrap:wrap">';
      html += '<div style="display:flex;align-items:center;gap:10px">';
      html +=
        '<button id="forum-vote-up" class="btn ' +
        (t.myVote === "up" ? "btn-primary" : "btn-secondary") +
        ' btn-sm" onclick="App.forumVote(\'' +
        esc(t.id) +
        "','up',this)\"" +
        voteDisabled +
        ' style="font-size:0.85rem;padding:5px 14px">👍 <span id="forum-up-count">' +
        (t.upvotes || 0) +
        "</span></button>";
      html +=
        '<button id="forum-vote-down" class="btn ' +
        (t.myVote === "down" ? "btn-primary" : "btn-secondary") +
        ' btn-sm" onclick="App.forumVote(\'' +
        esc(t.id) +
        "','down',this)\"" +
        voteDisabled +
        ' style="font-size:0.85rem;padding:5px 14px">👎 <span id="forum-down-count">' +
        (t.downvotes || 0) +
        "</span></button>";
      html += "</div>";
      if (cdRem > 0)
        html +=
          '<div style="color:var(--text3);font-size:0.77rem" id="forum-vote-cd">Możesz zmienić głos za ' +
          Math.ceil(cdRem / 1000) +
          "s</div>";
      html += "</div>";
    } else {
      html +=
        '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border2);display:flex;gap:18px">';
      html +=
        '<span style="color:var(--text3);font-size:0.85rem">👍 ' +
        (t.upvotes || 0) +
        "</span>";
      html +=
        '<span style="color:var(--text3);font-size:0.85rem">👎 ' +
        (t.downvotes || 0) +
        "</span>";
      html += "</div>";
    }

    html += App._buildForumVoterSection(t.upvoters || [], t.downvoters || []);

    if (
      canAct &&
      !t.closed &&
      !t.isModerator &&
      char &&
      char.userId === t.authorId
    ) {
      html +=
        '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border2)">';
      html +=
        '<button class="btn btn-secondary btn-sm" onclick="App.forumCloseThread(\'' +
        esc(t.id) +
        '\')" style="font-size:0.78rem;color:var(--text3)">⛔ Zamknij temat</button>';
      html += "</div>";
    }

    if (t.isModerator) {
      html +=
        '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border2);display:flex;gap:8px;flex-wrap:wrap;align-items:center">';
      html +=
        '<span style="font-size:0.75rem;color:var(--text3);margin-right:4px">Moderacja:</span>';
      var isRlz = t.realized,
        isRej = t.rejected,
        isCld = t.closed;
      html +=
        '<button class="btn btn-sm" onclick="App.forumModerate(\'' +
        esc(t.id) +
        "','close'," +
        (isCld ? "true" : "false") +
        ')" style="font-size:0.78rem;padding:4px 12px;background:' +
        (isCld ? "rgba(100,100,100,0.3)" : "rgba(80,80,80,0.15)") +
        ";border:1px solid var(--border);color:" +
        (isCld ? "var(--text)" : "var(--text3)") +
        ';">' +
        (isCld ? "✓ Zamknięty" : "Zamknij") +
        "</button>";
      html +=
        '<button class="btn btn-sm" onclick="App.forumModerate(\'' +
        esc(t.id) +
        "','realize'," +
        (isRlz ? "true" : "false") +
        ')" style="font-size:0.78rem;padding:4px 12px;background:' +
        (isRlz ? "rgba(123,94,167,0.25)" : "rgba(80,80,80,0.15)") +
        ";border:1px solid " +
        (isRlz ? "#7b5ea7" : "var(--border)") +
        ";color:" +
        (isRlz ? "#c9b8f0" : "var(--text3)") +
        ';">' +
        (isRlz ? "✓ Zrealizowane" : "Zrealizowane") +
        "</button>";
      html +=
        '<button class="btn btn-sm" onclick="App.forumModerate(\'' +
        esc(t.id) +
        "','reject'," +
        (isRej ? "true" : "false") +
        ')" style="font-size:0.78rem;padding:4px 12px;background:' +
        (isRej ? "rgba(139,64,64,0.25)" : "rgba(80,80,80,0.15)") +
        ";border:1px solid " +
        (isRej ? "#8b4040" : "var(--border)") +
        ";color:" +
        (isRej ? "#e09090" : "var(--text3)") +
        ';">' +
        (isRej ? "✓ Odrzucone" : "Odrzucone") +
        "</button>";
      html += "</div>";
    }

    html += "</div></div>";

    html +=
      "<div style=\"font-family:'Cinzel',serif;color:var(--text2);font-size:0.88rem;margin-bottom:10px\">💬 Komentarze (" +
      (t.comments || []).length +
      ")</div>";

    if (!t.comments || t.comments.length === 0) {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem;margin-bottom:14px">Brak komentarzy.</div>';
    } else {
      for (var ci = 0; ci < t.comments.length; ci++) {
        var c = t.comments[ci];
        var cDate = new Date(c.createdAt).toLocaleString("pl-PL");
        html += '<div class="panel-box" style="margin-bottom:8px">';
        html += '<div class="panel-box-body" style="padding:10px 14px">';
        html +=
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">';
        html +=
          '<span style="color:var(--gold);font-size:0.83rem;font-weight:600">' +
          esc(c.authorName) +
          "</span>";
        html +=
          '<span style="color:var(--text3);font-size:0.75rem">' +
          esc(cDate) +
          "</span>";
        html += "</div>";
        html +=
          '<div style="color:var(--text);font-size:0.85rem;line-height:1.6;white-space:pre-wrap;word-break:break-word">' +
          esc(c.content) +
          "</div>";
        if (canAct) {
          var cCdRem = c.voteCdUntil ? Math.max(0, c.voteCdUntil - now) : 0;
          var cVoteDisabled = cCdRem > 0 ? " disabled" : "";
          html +=
            '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border2);display:flex;align-items:center;gap:12px;flex-wrap:wrap">';
          html +=
            '<button id="forum-cvote-up-' +
            esc(c.id) +
            '" class="btn ' +
            (c.myVote === "up" ? "btn-primary" : "btn-secondary") +
            ' btn-sm" onclick="App.forumVoteComment(\'' +
            esc(t.id) +
            "','" +
            esc(c.id) +
            "','up')\"" +
            cVoteDisabled +
            ' style="font-size:0.83rem;padding:4px 12px;width:auto;margin-top:0">👍 <span id="forum-cup-' +
            esc(c.id) +
            '">' +
            (c.upvotes || 0) +
            "</span></button>";
          html +=
            '<button id="forum-cvote-down-' +
            esc(c.id) +
            '" class="btn ' +
            (c.myVote === "down" ? "btn-primary" : "btn-secondary") +
            ' btn-sm" onclick="App.forumVoteComment(\'' +
            esc(t.id) +
            "','" +
            esc(c.id) +
            "','down')\"" +
            cVoteDisabled +
            ' style="font-size:0.83rem;padding:4px 12px;width:auto;margin-top:0">👎 <span id="forum-cdown-' +
            esc(c.id) +
            '">' +
            (c.downvotes || 0) +
            "</span></button>";
          html +=
            '<span id="forum-cvote-cd-' +
            esc(c.id) +
            '" style="font-size:0.75rem;color:var(--text3)">' +
            (cCdRem > 0
              ? "Możesz zmienić głos za " + Math.ceil(cCdRem / 1000) + "s"
              : "") +
            "</span>";
          html += "</div>";
          html += App._buildForumVoterSection(
            c.upvoters || [],
            c.downvoters || [],
            "forum-cvoters-" + c.id,
          );
        } else if ((c.upvotes || 0) > 0 || (c.downvotes || 0) > 0) {
          html += '<div style="margin-top:8px;display:flex;gap:14px">';
          html +=
            '<span style="color:var(--text3);font-size:0.82rem">👍 ' +
            (c.upvotes || 0) +
            "</span>";
          html +=
            '<span style="color:var(--text3);font-size:0.82rem">👎 ' +
            (c.downvotes || 0) +
            "</span>";
          html += "</div>";
          html += App._buildForumVoterSection(
            c.upvoters || [],
            c.downvoters || [],
            "forum-cvoters-" + c.id,
          );
        }
        html += "</div></div>";
      }
    }

    if (canAct && !t.closed) {
      html += '<div class="panel-box" style="margin-top:8px">';
      html += '<div class="panel-box-body">';
      html +=
        '<div style="font-size:0.83rem;color:var(--text2);margin-bottom:8px">Dodaj komentarz:</div>';
      html +=
        '<textarea id="forum-comment-input" maxlength="1000" style="width:100%;background:var(--panel2);color:var(--text);border:1px solid var(--border);border-radius:4px;padding:8px;font-size:0.84rem;resize:vertical;min-height:80px;box-sizing:border-box" placeholder="Napisz komentarz... (max 1000 znaków)"></textarea>';
      html +=
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">';
      html +=
        '<span id="forum-comment-len" style="font-size:0.75rem;color:var(--text3)">0/1000</span>';
      html +=
        '<button id="forum-comment-submit" class="btn btn-primary btn-sm" onclick="App.forumAddComment(\'' +
        esc(t.id) +
        '\')" style="font-size:0.83rem">Wyślij</button>';
      html += "</div>";
      html += "</div></div>";
    } else if (t.closed && canAct) {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem;margin-top:10px;padding:10px 14px;background:var(--panel2);border:1px solid var(--border);border-radius:4px">Temat jest zamknięty — komentowanie wyłączone.</div>';
    }

    container.innerHTML = html;

    App._forumCurrentThreadId = t.id;
    App._forumVoteCdUntil = t.voteCdUntil || 0;

    var inp = document.getElementById("forum-comment-input");
    if (inp) {
      inp.addEventListener("input", function () {
        var lenEl = document.getElementById("forum-comment-len");
        if (lenEl) lenEl.textContent = inp.value.length + "/1000";
      });
    }

    if (canAct) App._startForumVoteCdTimer();
    if (canAct && t.comments) {
      for (var _ci = 0; _ci < t.comments.length; _ci++) {
        var _c = t.comments[_ci];
        if (_c.voteCdUntil && _c.voteCdUntil > now)
          App._startCommentVoteCdTimer(_c.id, _c.voteCdUntil);
      }
    }
  };

  App._buildForumVoterSection = function (upvoters, downvoters, sectionId) {
    if (!upvoters.length && !downvoters.length) return "";
    var h =
      '<details id="' +
      (sectionId || "forum-voters-section") +
      '" style="margin-top:10px">';
    h +=
      '<summary style="font-size:0.78rem;color:var(--text3);cursor:pointer;user-select:none">Pokaż głosujących</summary>';
    h += '<div style="margin-top:8px;display:flex;gap:24px;flex-wrap:wrap">';
    if (upvoters.length) {
      h +=
        '<div><div style="font-size:0.75rem;color:var(--text3);margin-bottom:4px">👍 Za (' +
        upvoters.length +
        ")</div>";
      h +=
        '<div style="font-size:0.8rem;color:var(--text2)">' +
        upvoters
          .map(function (n) {
            return esc(n);
          })
          .join(", ") +
        "</div></div>";
    }
    if (downvoters.length) {
      h +=
        '<div><div style="font-size:0.75rem;color:var(--text3);margin-bottom:4px">👎 Przeciw (' +
        downvoters.length +
        ")</div>";
      h +=
        '<div style="font-size:0.8rem;color:var(--text2)">' +
        downvoters
          .map(function (n) {
            return esc(n);
          })
          .join(", ") +
        "</div></div>";
    }
    h += "</div></details>";
    return h;
  };

  App._forumCurrentThreadId = null;
  App._forumVoteCdUntil = 0;
  App._forumVoteCdTimer = null;
  App._forumActiveTab = "proposal";
  App._forumSortMode = "top";
  App._forumThreadsCache = null;

  App._startForumVoteCdTimer = function () {
    if (App._forumVoteCdTimer) {
      clearInterval(App._forumVoteCdTimer);
      App._forumVoteCdTimer = null;
    }
    if (!App._forumVoteCdUntil || App._forumVoteCdUntil <= Date.now()) return;
    App._forumVoteCdTimer = setInterval(function () {
      var rem = Math.max(0, App._forumVoteCdUntil - Date.now());
      var cdEl = document.getElementById("forum-vote-cd");
      if (cdEl)
        cdEl.textContent =
          rem > 0
            ? "Możesz zmienić głos za " + Math.ceil(rem / 1000) + "s"
            : "";
      var upBtn = document.getElementById("forum-vote-up");
      var downBtn = document.getElementById("forum-vote-down");
      if (rem <= 0) {
        if (upBtn) upBtn.removeAttribute("disabled");
        if (downBtn) downBtn.removeAttribute("disabled");
        if (cdEl) cdEl.textContent = "";
        clearInterval(App._forumVoteCdTimer);
        App._forumVoteCdTimer = null;
      }
    }, 500);
  };

  App._startCommentVoteCdTimer = function (commentId, cdUntil) {
    var timer = setInterval(function () {
      var rem = Math.max(0, cdUntil - Date.now());
      var cdEl = document.getElementById("forum-cvote-cd-" + commentId);
      var upBtn = document.getElementById("forum-cvote-up-" + commentId);
      var downBtn = document.getElementById("forum-cvote-down-" + commentId);
      if (rem <= 0) {
        if (cdEl) cdEl.textContent = "";
        if (upBtn) upBtn.removeAttribute("disabled");
        if (downBtn) downBtn.removeAttribute("disabled");
        clearInterval(timer);
      } else {
        if (cdEl)
          cdEl.textContent =
            "Możesz zmienić głos za " + Math.ceil(rem / 1000) + "s";
      }
    }, 500);
  };

  App.forumVoteComment = async function (threadId, commentId, vote) {
    var upBtn = document.getElementById("forum-cvote-up-" + commentId);
    var downBtn = document.getElementById("forum-cvote-down-" + commentId);
    if (upBtn) upBtn.setAttribute("disabled", "");
    if (downBtn) downBtn.setAttribute("disabled", "");
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch(
        "/api/forum/thread/" +
          encodeURIComponent(threadId) +
          "/comment/" +
          encodeURIComponent(commentId) +
          "/vote",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ vote: vote }),
        },
      );
      var data = await res.json();
      if (!res.ok) {
        if (upBtn) upBtn.removeAttribute("disabled");
        if (downBtn) downBtn.removeAttribute("disabled");
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      var upEl = document.getElementById("forum-cup-" + commentId);
      var downEl = document.getElementById("forum-cdown-" + commentId);
      if (upEl) upEl.textContent = data.upvotes;
      if (downEl) downEl.textContent = data.downvotes;
      if (upBtn)
        upBtn.className =
          "btn " +
          (data.myVote === "up" ? "btn-primary" : "btn-secondary") +
          " btn-sm";
      if (downBtn)
        downBtn.className =
          "btn " +
          (data.myVote === "down" ? "btn-primary" : "btn-secondary") +
          " btn-sm";
      var cSectionId = "forum-cvoters-" + commentId;
      var voterSection = document.getElementById(cSectionId);
      var newVoterHtml = App._buildForumVoterSection(
        data.upvoters || [],
        data.downvoters || [],
        cSectionId,
      );
      if (voterSection) {
        var wasOpen = voterSection.open;
        var tmp = document.createElement("div");
        tmp.innerHTML = newVoterHtml;
        var newEl = tmp.firstChild;
        voterSection.parentNode.replaceChild(
          newEl || document.createTextNode(""),
          voterSection,
        );
        if (newEl && wasOpen) newEl.open = true;
      } else if (newVoterHtml) {
        var voteRow = upBtn && upBtn.parentElement;
        if (voteRow && voteRow.parentNode) {
          var tmp2 = document.createElement("div");
          tmp2.innerHTML = newVoterHtml;
          if (tmp2.firstChild)
            voteRow.parentNode.insertBefore(
              tmp2.firstChild,
              voteRow.nextSibling,
            );
        }
      }
      var cdEl = document.getElementById("forum-cvote-cd-" + commentId);
      if (cdEl) cdEl.textContent = "Możesz zmienić głos za 30s";
      App._startCommentVoteCdTimer(commentId, Date.now() + 30000);
    } catch (e) {
      if (upBtn) upBtn.removeAttribute("disabled");
      if (downBtn) downBtn.removeAttribute("disabled");
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.forumVote = async function (threadId, vote, clickedBtn) {
    var upBtn = document.getElementById("forum-vote-up");
    var downBtn = document.getElementById("forum-vote-down");
    if (upBtn) upBtn.setAttribute("disabled", "");
    if (downBtn) downBtn.setAttribute("disabled", "");
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch(
        "/api/forum/thread/" + encodeURIComponent(threadId) + "/vote",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ vote: vote }),
        },
      );
      var data = await res.json();
      if (!res.ok) {
        if (upBtn) upBtn.removeAttribute("disabled");
        if (downBtn) downBtn.removeAttribute("disabled");
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      var upEl = document.getElementById("forum-up-count");
      var downEl = document.getElementById("forum-down-count");
      if (upEl) upEl.textContent = data.upvotes;
      if (downEl) downEl.textContent = data.downvotes;
      if (upBtn)
        upBtn.className =
          "btn " +
          (data.myVote === "up" ? "btn-primary" : "btn-secondary") +
          " btn-sm";
      if (downBtn)
        downBtn.className =
          "btn " +
          (data.myVote === "down" ? "btn-primary" : "btn-secondary") +
          " btn-sm";
      var voterSection = document.getElementById("forum-voters-section");
      var newVoterHtml = App._buildForumVoterSection(
        data.upvoters || [],
        data.downvoters || [],
      );
      if (voterSection) {
        var wasOpen = voterSection.open;
        var tmp = document.createElement("div");
        tmp.innerHTML = newVoterHtml;
        var newVoterEl = tmp.firstChild;
        voterSection.parentNode.replaceChild(
          newVoterEl || document.createTextNode(""),
          voterSection,
        );
        if (newVoterEl && wasOpen) newVoterEl.open = true;
      } else if (newVoterHtml) {
        var voteArea = document.getElementById("forum-vote-area");
        if (voteArea && voteArea.parentNode) {
          var tmp2 = document.createElement("div");
          tmp2.innerHTML = newVoterHtml;
          if (tmp2.firstChild)
            voteArea.parentNode.insertBefore(
              tmp2.firstChild,
              voteArea.nextSibling,
            );
        }
      }
      App._forumVoteCdUntil = Date.now() + 30000;
      var cdEl = document.getElementById("forum-vote-cd");
      if (cdEl) cdEl.textContent = "Możesz zmienić głos za 30s";
      else {
        var voteRow =
          upBtn && upBtn.parentElement && upBtn.parentElement.parentElement;
        if (voteRow) {
          var cdSpan = document.createElement("div");
          cdSpan.id = "forum-vote-cd";
          cdSpan.style.cssText = "color:var(--text3);font-size:0.77rem";
          cdSpan.textContent = "Możesz zmienić głos za 30s";
          voteRow.appendChild(cdSpan);
        }
      }
      App._startForumVoteCdTimer();
    } catch (e) {
      if (upBtn) upBtn.removeAttribute("disabled");
      if (downBtn) downBtn.removeAttribute("disabled");
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.forumAddComment = async function (threadId) {
    var inp = document.getElementById("forum-comment-input");
    if (!inp) return;
    var content = inp.value.trim();
    if (!content) {
      App.showNotification("Wpisz treść komentarza.", "error");
      return;
    }
    var submitBtn = document.getElementById("forum-comment-submit");
    if (submitBtn) submitBtn.setAttribute("disabled", "");
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch(
        "/api/forum/thread/" + encodeURIComponent(threadId) + "/comment",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ content: content }),
        },
      );
      var data = await res.json();
      if (!res.ok) {
        if (submitBtn) submitBtn.removeAttribute("disabled");
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.showNotification("Komentarz dodany!", "success");
      App.forumOpenThread(threadId);
    } catch (e) {
      if (submitBtn) submitBtn.removeAttribute("disabled");
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.forumNewThread = async function () {
    var catHtml = '<div style="margin-top:12px">';
    catHtml +=
      '<div style="font-size:0.83rem;color:var(--text2);margin-bottom:8px">Kategoria:</div>';
    catHtml += '<div style="display:flex;gap:10px;flex-wrap:wrap">';
    catHtml +=
      '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 12px;border:1px solid var(--border);border-radius:4px;font-size:0.85rem;background:var(--panel2)">';
    catHtml +=
      '<input type="radio" name="forum-cat" value="proposal" style="accent-color:#2a6bb5"> <span style="color:#5599e0">Propozycja zmiany</span></label>';
    catHtml +=
      '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 12px;border:1px solid var(--border);border-radius:4px;font-size:0.85rem;background:var(--panel2)">';
    catHtml +=
      '<input type="radio" name="forum-cat" value="feature" style="accent-color:#2d8a50"> <span style="color:#4ab07a">Nowa funkcjonalność</span></label>';
    catHtml +=
      '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 12px;border:1px solid var(--border);border-radius:4px;font-size:0.85rem;background:var(--panel2)">';
    catHtml +=
      '<input type="radio" name="forum-cat" value="bug" style="accent-color:#b52a2a"> <span style="color:#e05555">Bug</span></label>';
    catHtml += "</div>";
    catHtml +=
      '<div style="margin-top:12px"><label style="font-size:0.83rem;color:var(--text2)">Temat rozmowy:<br>';
    catHtml +=
      '<input id="forum-new-title" type="text" maxlength="200" style="margin-top:4px;width:100%;background:var(--panel2);color:var(--text);border:1px solid var(--border);border-radius:4px;padding:7px 10px;font-size:0.85rem;box-sizing:border-box" placeholder="Podaj temat rozmowy..."></label></div>';
    catHtml +=
      '<div style="margin-top:10px"><label style="font-size:0.83rem;color:var(--text2)">Treść (max 5000 znaków):<br>';
    catHtml +=
      '<textarea id="forum-new-content" maxlength="5000" style="margin-top:4px;width:100%;background:var(--panel2);color:var(--text);border:1px solid var(--border);border-radius:4px;padding:8px 10px;font-size:0.84rem;resize:vertical;min-height:130px;box-sizing:border-box" placeholder="Opisz swój pomysł..."></textarea></label></div>';
    catHtml +=
      '<div style="font-size:0.75rem;color:var(--text3);margin-top:4px" id="forum-new-len">0/5000</div>';
    catHtml += "</div>";

    var _newThreadPromise = App.showConfirmAsync(
      "Nowy temat",
      "Uzupełnij poniższe pola. Po założeniu tematu nie możesz go edytować.",
      catHtml,
    );
    var _ntContent = document.getElementById("forum-new-content");
    var _ntLen = document.getElementById("forum-new-len");
    if (_ntContent && _ntLen) {
      _ntContent.addEventListener("input", function () {
        _ntLen.textContent = _ntContent.value.length + "/5000";
      });
    }
    var ok = await _newThreadPromise;
    if (!ok) return;

    var catRadio = document.querySelector('input[name="forum-cat"]:checked');
    var titleEl = document.getElementById("forum-new-title");
    var contentEl = document.getElementById("forum-new-content");
    if (!catRadio) {
      App.showNotification("Wybierz kategorię.", "error");
      return;
    }
    var cat = catRadio.value;
    var title = titleEl ? titleEl.value.trim() : "";
    var content = contentEl ? contentEl.value.trim() : "";
    if (!title) {
      App.showNotification("Tytuł nie może być pusty.", "error");
      return;
    }
    if (!content) {
      App.showNotification("Treść nie może być pusta.", "error");
      return;
    }

    var ok2 = await App.showConfirmAsync(
      "Potwierdzenie",
      "Czy na pewno chcesz założyć temat? Po założeniu treść nie będzie mogła być edytowana.",
    );
    if (!ok2) return;

    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/forum/threads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ category: cat, title: title, content: content }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.showNotification("Temat założony!", "success");
      App._forumActiveTab = cat;
      App.renderForum();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.SKILLS_DEF = {
    negocjator: {
      id: "negocjator",
      name: "Negocjator",
      lpCost: 30,
      goldCost: 6000,
      description:
        "Twoje zdolności negocjacyjne sprawiają, że Kupiec płaci ci o 5% więcej za każdy sprzedany przedmiot. Efekt stały, działa automatycznie.",
    },
    tropiciel: {
      id: "tropiciel",
      name: "Tropiciel",
      lpCost: 30,
      goldCost: 7000,
      description:
        "Nauczyłeś się przewidywać ruchy bestii Khorinis. Czas oczekiwania na kolejnego potwora podczas polowania skraca się o 1,5 sekundy.",
    },
    rolnik: {
      id: "rolnik",
      name: "Farmer",
      lpCost: 20,
      goldCost: 4000,
      description:
        "Twoja działka powiększa się o 3 dodatkowe kratki uprawne, pozwalając hodować więcej ziół jednocześnie.",
    },
    nadzorca_kopalni: {
      id: "nadzorca_kopalni",
      name: "Nadzorca Kopalni",
      lpCost: 40,
      goldCost: 8000,
      description:
        "Zarządzasz pracą kopalni i zbierasz urobek z całej zmiany. Co 10 godzin możesz odebrać 10 bryłek każdego surowca (ruda, węgiel, siarka, złoto).",
    },
    straznik: {
      id: "straznik",
      name: "Strażnik",
      lpCost: 10,
      goldCost: 2000,
      description:
        "Twoje doświadczenie bojowe i nieskazitelna reputacja pozwalają ci negocjować podwójną stawkę za każdą godzinę warty.",
    },
    kieszonkowiec: {
      id: "kieszonkowiec",
      name: "Kradzież kieszonkowa",
      lpCost: 10,
      goldCost: 2000,
      description:
        "Znasz mroczne zaułki Khorinis i wiesz gdzie szukać Gildii Złodziei. Możesz okradać innych mieszkańców miasta.",
    },
    przezorny: {
      id: "przezorny",
      name: "Przezorny",
      lpCost: 30,
      goldCost: 5000,
      description:
        "Twoja czujność i ostrożność sprawiają, że złodzieje omijają cię szerokim łukiem. Nikt nigdy nie będzie mógł cię okraść.",
    },
    otwieranie_zamkow: {
      id: "otwieranie_zamkow",
      name: "Otwieranie zamków",
      lpCost: 5,
      goldCost: 1000,
      description:
        "Znasz sekrety mechanizmów zamkowych. Możesz włamywać się do zamożnych domostw Górnego Miasta Khorinis.",
    },
    kleptoman: {
      id: "kleptoman",
      name: "Kleptoman",
      lpCost: 15,
      goldCost: 3000,
      description:
        "Twoje zwinne ręce i wyczulone zmysły sprawiają, że z każdego cyklu zbieractwa wynoszisz o 1 XP więcej.",
    },
    alchemik: {
      id: "alchemik",
      name: "Alchemik",
      lpCost: 10,
      goldCost: 3000,
      description:
        "Lata spędzone przy stole alchemicznym nauczyły cię wzorcowej organizacji pracy. Kolejka warzenia mikstur może pomieścić do 100 pozycji zamiast zwykłych 10.",
    },
  };

  App.renderSkills = function () {
    const container = document.getElementById("skills-container");
    if (!container) return;
    const char = App.state.character;
    if (!char) return;
    const skills = char.skills || {};
    const lp = char.learningPoints || 0;
    let html =
      '<div class="skills-lp-info">Dostępne Punkty Nauki: <strong>' +
      lp +
      "</strong></div>";
    html += '<div class="skills-grid">';
    for (const sid in App.SKILLS_DEF) {
      const sk = App.SKILLS_DEF[sid];
      const owned = !!skills[sid];
      const canAfford = lp >= sk.lpCost && (char.gold || 0) >= sk.goldCost;
      html +=
        '<div class="skill-card' + (owned ? " skill-card-owned" : "") + '">';
      html +=
        '<div class="skill-card-header"><span class="skill-name">' +
        esc(sk.name) +
        "</span>";
      if (owned) html += '<span class="skill-owned-badge">✓ Posiadasz</span>';
      html += "</div>";
      html += '<div class="skill-desc">' + esc(sk.description) + "</div>";
      html +=
        '<div class="skill-cost"><span class="skill-cost-lp">📖 ' +
        sk.lpCost +
        ' PN</span><span class="skill-cost-gold">◈ ' +
        sk.goldCost +
        " złota</span></div>";
      if (!owned) {
        html +=
          '<button class="btn btn-primary btn-sm skill-buy-btn" ' +
          (canAfford ? "" : "disabled") +
          " onclick=\"App.confirmBuySkill('" +
          sid +
          "')\">" +
          (canAfford ? "Naucz się" : "Za mało zasobów") +
          "</button>";
      }
      html += "</div>";
    }
    html += "</div>";

    const learnedCount = Object.keys(skills).filter(function (k) {
      return skills[k];
    }).length;
    if (learnedCount > 0) {
      const resetCount = char.skillResetCount || 0;
      const costLabel =
        resetCount === 0 ? "Darmowy (1. reset)" : "15 000 złota";
      html +=
        '<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);text-align:center">';
      html +=
        '<button class="btn btn-danger btn-sm" onclick="App.openSkillResetModal()">⚠ Zresetuj umiejętności (' +
        costLabel +
        ")</button>";
      html += "</div>";
    }

    container.innerHTML = html;
  };

  App.openSkillResetModal = function () {
    const char = App.state.character;
    if (!char) return;
    const skills = char.skills || {};
    const resetCount = char.skillResetCount || 0;
    const isFree = resetCount === 0;
    const learnedIds = Object.keys(skills).filter(function (k) {
      return skills[k] && App.SKILLS_DEF[k];
    });
    const totalLp = learnedIds.reduce(function (sum, id) {
      return sum + (App.SKILLS_DEF[id].lpCost || 0);
    }, 0);

    let listHtml =
      '<ul style="margin:10px 0 14px;padding-left:18px;color:var(--text2);font-size:0.88rem">';
    learnedIds.forEach(function (id) {
      const sk = App.SKILLS_DEF[id];
      listHtml +=
        "<li>" +
        esc(sk.name) +
        ' <span style="color:var(--text3)">(' +
        sk.lpCost +
        " PN)</span></li>";
    });
    listHtml += "</ul>";

    let costHtml;
    if (isFree) {
      costHtml =
        '<div style="color:#81c784;font-size:0.88rem;margin-bottom:6px">✓ Pierwszy reset jest <strong>darmowy</strong>.</div>';
    } else {
      const gold = char.gold || 0;
      const enough = gold >= 15000;
      costHtml =
        '<div style="color:' +
        (enough ? "var(--text2)" : "#e57373") +
        ';font-size:0.88rem;margin-bottom:6px">' +
        "Koszt: <strong>15 000 złota</strong> (masz: " +
        gold +
        " zł)" +
        (enough ? "" : " — <strong>za mało złota!</strong>") +
        "</div>";
    }

    const body = document.getElementById("skill-reset-modal-body");
    if (body) {
      body.innerHTML =
        '<p style="color:var(--text2);font-size:0.9rem;margin-bottom:8px">Zostaną usunięte następujące umiejętności:</p>' +
        listHtml +
        '<div style="color:var(--gold2);font-size:0.9rem;margin-bottom:10px">Zwrot: <strong>' +
        totalLp +
        " Punktów Nauki</strong></div>" +
        costHtml +
        '<p style="color:#e57373;font-size:0.82rem">Uwaga: złoto wydane na naukę umiejętności <strong>nie jest zwracane</strong>.</p>';
    }

    const modal = document.getElementById("skill-reset-modal");
    const okBtn = document.getElementById("skill-reset-ok");
    const cancelBtn = document.getElementById("skill-reset-cancel");
    if (!modal || !okBtn || !cancelBtn) return;

    const canReset = isFree || (char.gold || 0) >= 15000;
    okBtn.disabled = !canReset;

    modal.classList.remove("hidden");

    const doOk = function () {
      modal.classList.add("hidden");
      okBtn.removeEventListener("click", doOk);
      cancelBtn.removeEventListener("click", doCancel);
      App.resetSkills();
    };
    const doCancel = function () {
      modal.classList.add("hidden");
      okBtn.removeEventListener("click", doOk);
      cancelBtn.removeEventListener("click", doCancel);
    };
    okBtn.addEventListener("click", doOk);
    cancelBtn.addEventListener("click", doCancel);
  };

  App.resetSkills = async function () {
    try {
      const r = await fetch("/api/game/skills/reset", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
      });
      const data = await r.json();
      if (!r.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderSkills();
      if (App.state.currentSection === "farm") App.renderFarm();
      App.showNotification(
        "Umiejętności zresetowane. Zwrócono " +
          data.returnedLp +
          " Punktów Nauki.",
        "levelup",
      );
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia z serwerem.", "error");
    }
  };

  App.renderThievesGuild = async function () {
    const container = document.getElementById("thieves-guild-content");
    if (!container) return;
    const char = App.state.character;
    if (!char) return;

    const hasPickpocket = !!(char.skills && char.skills.kieszonkowiec);
    const hasLockpick = !!(char.skills && char.skills.otwieranie_zamkow);

    if (!hasPickpocket && !hasLockpick) {
      container.innerHTML =
        '<div style="color:var(--text3);text-align:center;padding:20px">Ładowanie...</div>';
      var noSkillVictimLog = [];
      try {
        var nsr = await fetch("/api/game/thieves-guild", {
          headers: {
            Authorization: "Bearer " + localStorage.getItem("mg_token"),
          },
        });
        var nsd = await nsr.json();
        if (nsr.ok && nsd.victimLog) noSkillVictimLog = nsd.victimLog;
      } catch (e) {}
      var noSkillLogHtml = "";
      if (noSkillVictimLog.length) {
        noSkillLogHtml =
          '<div style="border-top:1px solid var(--border);margin-top:24px;padding-top:20px"><div class="thieves-log-title">🗡 Kto mnie napadał</div><div class="thieves-log">';
        noSkillVictimLog.forEach(function (entry) {
          var d = new Date(entry.timestamp);
          var ts =
            d.toLocaleDateString("pl") +
            " " +
            d.toLocaleTimeString("pl", { hour: "2-digit", minute: "2-digit" });
          var cls = entry.success ? "thieves-log-fail" : "thieves-log-success";
          var icon = entry.success ? "✗" : "⚡";
          var desc = entry.success
            ? "<strong>" +
              esc(entry.otherName) +
              "</strong> okradł cię na <strong>" +
              entry.gold +
              " złota</strong>"
            : "<strong>" +
              esc(entry.otherName) +
              "</strong> próbował cię okraść — uciekłeś";
          noSkillLogHtml +=
            '<div class="thieves-log-row ' +
            cls +
            '"><span class="thieves-log-icon">' +
            icon +
            '</span><span class="thieves-log-time">' +
            ts +
            '</span><span class="thieves-log-desc">' +
            desc +
            "</span></div>";
        });
        noSkillLogHtml += "</div></div>";
      }
      container.innerHTML =
        '<div class="panel-box">' +
        '<div class="panel-box-body" style="padding:40px 20px">' +
        '<div style="text-align:center">' +
        '<div style="font-size:2.5rem;margin-bottom:16px">🗡</div>' +
        "<div style=\"font-size:1.1rem;color:var(--text);margin-bottom:8px;font-family:'Cinzel',serif\">Nieznane mroki Khorinis</div>" +
        '<div style="color:var(--text3);font-size:0.9rem;max-width:380px;margin:0 auto;line-height:1.6">Nie masz pojęcia gdzie znajduje się Gildia Złodziei i nic tu po Tobie.<br><br>Może umiejętność <strong style="color:var(--gold)">Kradzież kieszonkowa</strong> lub <strong style="color:var(--gold)">Otwieranie zamków</strong> coś zmieni...</div>' +
        "</div>" +
        noSkillLogHtml +
        "</div>" +
        "</div>";
      return;
    }

    container.innerHTML =
      '<div style="color:var(--text3);text-align:center;padding:20px">Ładowanie...</div>';

    let data;
    try {
      const r = await fetch("/api/game/thieves-guild", {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
      });
      data = await r.json();
      if (!r.ok) {
        container.innerHTML =
          '<div class="panel-box"><div class="panel-box-body" style="color:var(--error);padding:20px">' +
          esc(data.error || "Błąd") +
          "</div></div>";
        return;
      }
    } catch (e) {
      container.innerHTML =
        '<div class="panel-box"><div class="panel-box-body" style="color:var(--error);padding:20px">Błąd połączenia.</div></div>';
      return;
    }

    var burglaryHtml = "";
    if (hasLockpick) {
      var burglaryRemaining = data.burglaryRemaining || 0;
      burglaryHtml =
        '<div class="thieves-targets-title">🔓 Włamanie do Górnego Miasta</div>';
      if (burglaryRemaining > 0) {
        var bRem = App._thievesFormatCd(burglaryRemaining);
        burglaryHtml +=
          '<div class="thieves-cooldown">' +
          '<div class="thieves-cd-icon">⏳</div>' +
          '<div class="thieves-cd-title">Straż jest czujna</div>' +
          '<div class="thieves-cd-msg">Za dużo aktywności w Górnym Mieście. Następna próba za:</div>' +
          '<div class="thieves-cd-timer" id="burglary-cd-display">' +
          bRem +
          "</div>" +
          "</div>";
        App._burglaryCdUntil = Date.now() + burglaryRemaining;
        App._startBurglaryCdTick();
      } else {
        burglaryHtml +=
          '<div class="thieves-burglary-box">' +
          '<div class="thieves-burglary-desc">Znasz sekretne wejście do Górnego Miasta. Możesz spróbować okraść zamożne domostwo.<br><span style="color:var(--text3);font-size:0.82rem">Szansa na sukces: 50% &bull; Nagroda: złoto + Złote Puchary &bull; Cooldown: 5 godzin</span></div>' +
          '<button class="btn btn-danger btn-sm" id="burglary-btn" onclick="App.attemptBurglary()">🔓 Włam się do Górnego Miasta</button>' +
          "</div>";
      }
    }

    var targetsHtml = "";
    if (hasPickpocket) {
      var cooldown = data.cooldownRemaining || 0;
      var targets = data.targets || [];
      if (hasLockpick) {
        targetsHtml =
          '<div class="thieves-targets-title" style="margin-top:20px">🗡 Kradzież kieszonkowa</div>';
      }
      if (cooldown > 0) {
        var rem = App._thievesFormatCd(cooldown);
        targetsHtml +=
          '<div class="thieves-cooldown">' +
          '<div class="thieves-cd-icon">⏳</div>' +
          '<div class="thieves-cd-title">Zbyt ryzykownie</div>' +
          '<div class="thieves-cd-msg">Straż jest teraz czujna. Następna próba możliwa za:</div>' +
          '<div class="thieves-cd-timer" id="thieves-cd-display">' +
          rem +
          "</div>" +
          "</div>";
        App._thievesCdUntil = Date.now() + cooldown;
        if (App.state.character)
          App.state.character.robCooldownUntil = Date.now() + cooldown;
        App._startThievesCdTick();
      } else if (!targets.length) {
        targetsHtml +=
          '<div class="thieves-empty"><div style="font-size:1.5rem">🔍</div><div>Nie znaleziono odpowiednich celów w Khorinis.<br><small style="color:var(--text3)">Szukasz graczy powyżej poziomu 10 posiadających co najmniej 2000 złota.</small></div></div>';
      } else {
        if (!hasLockpick)
          targetsHtml += '<div class="thieves-targets-title">Wybierz cel</div>';
        targetsHtml += '<div class="thieves-targets">';
        var ROB_CAMP_COLORS = {
          swamp: "#3a7d44",
          old: "#8b2020",
          new: "#1e5a8b",
        };
        targets.forEach(function (t) {
          var robNameColor =
            t.campId && ROB_CAMP_COLORS[t.campId]
              ? ROB_CAMP_COLORS[t.campId]
              : "var(--text)";
          targetsHtml +=
            '<div class="thieves-target-card">' +
            '<div class="thieves-target-info">' +
            '<span class="thieves-target-name" style="color:' +
            robNameColor +
            '">⚔ ' +
            esc(t.name) +
            "</span>" +
            '<span class="thieves-target-level">Poziom ' +
            t.level +
            "</span>" +
            "</div>" +
            '<button class="btn btn-danger btn-sm thieves-rob-btn" onclick="App.attemptRob(\'' +
            esc(t.userId) +
            "','" +
            esc(t.name) +
            "')\">" +
            "🗡 Okradnij" +
            "</button>" +
            "</div>";
        });
        targetsHtml += "</div>";
      }
    }

    var logHtml = "";
    var burglaryLog = data.burglaryLog || [];
    var robberyLog = data.robberyLog || [];

    if (hasLockpick && burglaryLog.length) {
      logHtml +=
        '<div class="thieves-log-title">📜 Historia włamań</div><div class="thieves-log">';
      burglaryLog.forEach(function (entry) {
        var d = new Date(entry.timestamp);
        var ts =
          d.toLocaleDateString("pl") +
          " " +
          d.toLocaleTimeString("pl", { hour: "2-digit", minute: "2-digit" });
        var cls = entry.success ? "thieves-log-success" : "thieves-log-fail";
        var icon = entry.success ? "✓" : "✗";
        var cups = entry.cups || 0;
        var desc = entry.success
          ? "Włamanie udane — zdobyłeś <strong>" +
            entry.gold +
            " złota</strong>" +
            (cups > 0
              ? " i " + cups + " Złot" + (cups === 1 ? "y Puchar" : "e Puchary")
              : "")
          : "Włamanie nieudane — ledwo uszedłeś z życiem";
        logHtml +=
          '<div class="thieves-log-row ' +
          cls +
          '"><span class="thieves-log-icon">' +
          icon +
          '</span><span class="thieves-log-time">' +
          ts +
          '</span><span class="thieves-log-desc">' +
          desc +
          "</span></div>";
      });
      logHtml += "</div>";
    }

    var victimLog = data.victimLog || [];
    if (!hasPickpocket && victimLog.length) {
      if (logHtml) logHtml += '<div style="margin-top:16px"></div>';
      logHtml +=
        '<div class="thieves-log-title">🗡 Kto mnie napadał</div><div class="thieves-log">';
      victimLog.forEach(function (entry) {
        var d = new Date(entry.timestamp);
        var ts =
          d.toLocaleDateString("pl") +
          " " +
          d.toLocaleTimeString("pl", { hour: "2-digit", minute: "2-digit" });
        var cls = entry.success ? "thieves-log-fail" : "thieves-log-success";
        var icon = entry.success ? "✗" : "⚡";
        var desc = entry.success
          ? "<strong>" +
            esc(entry.otherName) +
            "</strong> okradł cię na <strong>" +
            entry.gold +
            " złota</strong>"
          : "<strong>" +
            esc(entry.otherName) +
            "</strong> próbował cię okraść — uciekłeś";
        logHtml +=
          '<div class="thieves-log-row ' +
          cls +
          '"><span class="thieves-log-icon">' +
          icon +
          '</span><span class="thieves-log-time">' +
          ts +
          '</span><span class="thieves-log-desc">' +
          desc +
          "</span></div>";
      });
      logHtml += "</div>";
    }

    if (hasPickpocket && robberyLog.length) {
      if (logHtml) logHtml += '<div style="margin-top:16px"></div>';
      logHtml +=
        '<div class="thieves-log-title">📜 Historia kradzieży</div><div class="thieves-log">';
      robberyLog.forEach(function (entry) {
        var d = new Date(entry.timestamp);
        var ts =
          d.toLocaleDateString("pl") +
          " " +
          d.toLocaleTimeString("pl", { hour: "2-digit", minute: "2-digit" });
        var isRobber = entry.role === "robber";
        var cls = entry.success ? "thieves-log-success" : "thieves-log-fail";
        var icon = entry.success ? "✓" : "✗";
        var desc = isRobber
          ? entry.success
            ? "Okradłeś <strong>" +
              esc(entry.otherName) +
              "</strong> na <strong>" +
              entry.gold +
              " złota</strong>"
            : "Próbowałeś okraść <strong>" +
              esc(entry.otherName) +
              "</strong> — ucieczka się nie powiodła"
          : entry.success
            ? "<strong>" +
              esc(entry.otherName) +
              "</strong> okradł cię na <strong>" +
              entry.gold +
              " złota</strong>"
            : "<strong>" +
              esc(entry.otherName) +
              "</strong> próbował cię okraść — udało ci się uciec";
        logHtml +=
          '<div class="thieves-log-row ' +
          cls +
          '"><span class="thieves-log-icon">' +
          icon +
          '</span><span class="thieves-log-time">' +
          ts +
          '</span><span class="thieves-log-desc">' +
          desc +
          "</span></div>";
      });
      logHtml += "</div>";
    }

    container.innerHTML =
      '<div class="panel-box">' +
      '<div class="thieves-guild-header">' +
      '<div class="thieves-guild-emblem">🗡</div>' +
      "<div>" +
      '<div class="thieves-guild-name">Gildia Złodziei Khorinis</div>' +
      '<div class="thieves-guild-sub">Działaj w cieniu. Ryzyko jest częścią gry.</div>' +
      "</div>" +
      "</div>" +
      '<div class="panel-box-body">' +
      '<div class="thieves-split">' +
      '<div class="thieves-left">' +
      burglaryHtml +
      targetsHtml +
      "</div>" +
      '<div class="thieves-right">' +
      (logHtml ||
        '<div class="thieves-empty"><div style="font-size:1.2rem">📜</div><div>Brak historii.</div></div>') +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>";
  };

  App._thievesCdUntil = null;
  App._thievesCdInterval = null;

  App._thievesFormatCd = function (ms) {
    var s = Math.ceil(ms / 1000);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    var pad = function (n) {
      return String(n).padStart(2, "0");
    };
    return pad(h) + ":" + pad(m) + ":" + pad(sec);
  };

  App._startThievesCdTick = function () {
    if (App._thievesCdInterval) clearInterval(App._thievesCdInterval);
    App._thievesCdInterval = setInterval(function () {
      var el = document.getElementById("thieves-cd-display");
      if (!el) {
        clearInterval(App._thievesCdInterval);
        App._thievesCdInterval = null;
        return;
      }
      var rem = App._thievesCdUntil
        ? Math.max(0, App._thievesCdUntil - Date.now())
        : 0;
      el.textContent = App._thievesFormatCd(rem);
      if (rem <= 0) {
        clearInterval(App._thievesCdInterval);
        App._thievesCdInterval = null;
        if (App.state.currentSection === "thieves") App.renderThievesGuild();
      }
    }, 1000);
  };

  App._burglaryCdUntil = null;
  App._burglaryCdInterval = null;

  App._startBurglaryCdTick = function () {
    if (App._burglaryCdInterval) clearInterval(App._burglaryCdInterval);
    App._burglaryCdInterval = setInterval(function () {
      var el = document.getElementById("burglary-cd-display");
      if (!el) {
        clearInterval(App._burglaryCdInterval);
        App._burglaryCdInterval = null;
        return;
      }
      var rem = App._burglaryCdUntil
        ? Math.max(0, App._burglaryCdUntil - Date.now())
        : 0;
      el.textContent = App._thievesFormatCd(rem);
      if (rem <= 0) {
        clearInterval(App._burglaryCdInterval);
        App._burglaryCdInterval = null;
        if (App.state.currentSection === "thieves") App.renderThievesGuild();
      }
    }, 1000);
  };

  App.attemptBurglary = async function () {
    var char = App.state.character;
    if (char && char.arenaState && char.arenaState.active) {
      App.showNotification(
        "Jesteś na arenie. Zaczekaj na jej zakończenie.",
        "error",
      );
      return;
    }
    var ok = await App.showConfirmAsync(
      "Włamać się do Górnego Miasta?",
      "50% szans na sukces. Niezależnie od wyniku — następna próba możliwa dopiero za 5 godzin.",
    );
    if (!ok) return;
    App._doBurglary();
  };

  App._doBurglary = async function () {
    var btn = document.getElementById("burglary-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "...";
    }
    try {
      var r = await fetch("/api/game/burglary", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
      });
      var data = await r.json();
      if (!r.ok) {
        App.showNotification(data.error || "Błąd", "error");
        if (btn) {
          btn.disabled = false;
          btn.textContent = "🔓 Włam się do Górnego Miasta";
        }
        return;
      }
      if (data.character) {
        App.state.character = data.character;
        App.fixServerTimestamps(App.state.character);
        App.updateCharacterUI(App.state.character);
        App._updateActivityTimers();
      }
      App.renderThievesGuild();
      if (data.success) {
        var cups = data.cups || 0;
        var cupsStr =
          cups > 0
            ? " i " + cups + " Złot" + (cups === 1 ? "y Puchar" : "e Puchary")
            : "";
        App.showNotification(
          "Włamanie udane! Zdobyłeś " + data.gold + " złota" + cupsStr + ".",
          "success",
        );
      } else {
        App.showNotification(
          "Włamanie nieudane. Ledwo uszedłeś z życiem.",
          "error",
        );
      }
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
      if (btn) {
        btn.disabled = false;
        btn.textContent = "🔓 Włam się do Górnego Miasta";
      }
    }
  };

  App.attemptRob = function (targetId, targetName) {
    App.showConfirm(
      "Okraść " + targetName + "?",
      "50% szans na sukces.\nNiezależnie od wyniku — następna próba możliwa dopiero za 3 godziny.",
      function () {
        App._doRob(targetId, targetName);
      },
    );
  };

  App._doRob = async function (targetId, targetName) {
    const btn = document.querySelector(
      '.thieves-rob-btn[onclick*="' + targetId + '"]',
    );
    if (btn) {
      btn.disabled = true;
      btn.textContent = "...";
    }
    try {
      const r = await fetch("/api/game/thieves-guild/rob", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
        body: JSON.stringify({ targetId }),
      });
      const data = await r.json();
      if (!r.ok) {
        App.showNotification(data.error || "Błąd", "error");
        if (btn) {
          btn.disabled = false;
          btn.textContent = "🗡 Okradnij";
        }
        return;
      }
      if (App.state.character) {
        if (data.gold !== undefined) App.state.character.gold = data.gold;
        App.state.character.robCooldownUntil = Date.now() + 3 * 60 * 60 * 1000;
        App.updateCharacterUI(App.state.character);
        App._updateActivityTimers();
      }
      if (data.success) {
        App.showNotification(
          "Sukces! Okradłeś " + esc(data.robbedName) + " na 1000 złota!",
          "levelup",
        );
      } else {
        App.showNotification(
          "Nieudana próba. " + esc(data.robbedName) + " uciekł w tłumie.",
          "error",
        );
      }
      setTimeout(function () {
        if (App.state.currentSection === "thieves") App.renderThievesGuild();
      }, 800);
    } catch (e) {
      App.showNotification("Błąd połączenia z serwerem.", "error");
      if (btn) {
        btn.disabled = false;
        btn.textContent = "🗡 Okradnij";
      }
    }
  };

  App.confirmBuySkill = function (skillId) {
    const sk = App.SKILLS_DEF[skillId];
    if (!sk) return;
    App.showConfirm(
      "Nauka umiejętności",
      'Czy na pewno chcesz nauczyć się "' +
        sk.name +
        '"?\nKoszt: ' +
        sk.lpCost +
        " Punktów Nauki + " +
        sk.goldCost +
        " złota.\nTego nie można cofnąć.",
      function () {
        App.buySkill(skillId);
      },
    );
  };

  App.buySkill = async function (skillId) {
    try {
      const r = await fetch("/api/game/skills/buy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
        body: JSON.stringify({ skillId }),
      });
      const data = await r.json();
      if (!r.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(data.character);
      App.renderSkills();
      if (App.state.currentSection === "farm") App.renderFarm();
      if (App.state.currentSection === "guard") App.renderGuardView();
      if (App.state.currentSection === "shop") App.renderShop();
      App.showNotification(
        "Nauczyłeś się: " + App.SKILLS_DEF[skillId].name + "!",
        "levelup",
      );
      App.state.titlesData = null;
      if (App.state.socket) App.state.socket.emit("titles_get");
    } catch (e) {
      App.showNotification("Błąd połączenia z serwerem.", "error");
    }
  };

  App.claimMineLoot = async function () {
    try {
      const r = await fetch("/api/game/skills/mine-loot", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + localStorage.getItem("mg_token"),
        },
      });
      const data = await r.json();
      if (!r.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(data.character);
      App.renderMineLootBtn();
      App._updateActivityTimers();
      App.showNotification(
        "Odebrano urobek: 10× ruda, węgiel, siarka, złoto!",
        "success",
      );
      if (App.state.currentSection === "bag") App.renderBag();
    } catch (e) {
      App.showNotification("Błąd połączenia z serwerem.", "error");
    }
  };

  App.renderMineLootBtn = function () {
    const el = document.getElementById("mine-loot-btn-wrap");
    if (!el) return;
    const char = App.state.character;
    if (!char || !char.skills || !char.skills.nadzorca_kopalni) {
      el.innerHTML = "";
      return;
    }
    const now = Date.now();
    const cooldown = 10 * 60 * 60 * 1000;
    const last = char.lastMineLootAt || 0;
    const diff = now - last;
    const ready = diff >= cooldown;
    const remMs = Math.max(0, cooldown - diff);
    const h = Math.floor(remMs / 3600000);
    const m = Math.floor((remMs % 3600000) / 60000);
    const cdText = ready
      ? ""
      : '<div class="mine-loot-cd">Dostępne za: ' + h + "h " + m + "min</div>";
    el.innerHTML =
      '<div class="mine-loot-wrap"><div class="mine-loot-title">⛏ Urobek Nadzorcy</div><button class="mine-loot-btn" ' +
      (ready ? "" : "disabled") +
      ' onclick="App.claimMineLoot()">' +
      (ready ? "Odbierz urobek (10× każdy surowiec)" : "Urobek niedostępny") +
      "</button>" +
      cdText +
      "</div>";
  };

  App.toggleKronika = function () {
    const body = document.getElementById("world-feed-body");
    const btn = document.getElementById("kronika-toggle-btn");
    if (!body || !btn) return;
    const hidden = body.style.display === "none";
    body.style.display = hidden ? "" : "none";
    btn.textContent = hidden ? "Ukryj" : "Pokaż";
    try {
      localStorage.setItem("kronika_hidden", hidden ? "0" : "1");
    } catch (e) {}
  };

  App.hazardState = {
    phase: "idle",
    betAmount: 0,
    positions: [0, 1, 2],
    pickedCup: null,
    correctCup: null,
    won: null,
    locked: false,
  };

  App.renderHazard = function () {
    const char = App.state.character;
    const cnt = document.getElementById("hazard-content");
    if (!cnt || !char) return;
    const hs = App.hazardState;
    const phase = hs.phase;

    const speech =
      phase === "idle"
        ? '"Hej, przybyszu! Chcesz zagrać w kubeczki? Postaw złoto, a ja zamieszam... znajdź kulkę, a podwoję twoją stawkę!"'
        : phase === "shuffling"
          ? '"Obserwuj pilnie... teraz zaczynam mieszać kubeczki!"'
          : phase === "picking"
            ? '"I co? Gdzie teraz jest kulka według ciebie? No, wskaż kubek!"'
            : phase === "revealing"
              ? '"Sprawdźmy razem... odsłaniamy..."'
              : hs.won
                ? '"Brawo, brawo! Dobry z ciebie obserwator! Trzymaj swój zarobek — na razie!"'
                : '"Ha Ha Ha! Tym razem Karczmarz wygrywa! Może następnym razem, przybyszu!"';

    const SLOT = [10, 120, 230];
    let cupsHtml = "";
    if (phase === "shuffling" || phase === "picking") {
      cupsHtml = '<div class="hazard-cups-row" id="hazard-cups-row">';
      for (let i = 0; i < 3; i++) {
        const left = SLOT[hs.positions[i]];
        const pickable = phase === "picking";
        cupsHtml +=
          '<div class="hazard-cup-wrapper" id="hazard-cup-' +
          i +
          '" style="left:' +
          left +
          'px">' +
          '<div class="hazard-cup-body' +
          (pickable ? " pickable" : "") +
          '" id="hazard-cup-body-' +
          i +
          '"' +
          (pickable ? ' onclick="App.pickCup(' + i + ')"' : "") +
          "></div>" +
          '<div class="hazard-ball" id="hazard-ball-' +
          i +
          '"></div>' +
          "</div>";
      }
      cupsHtml += "</div>";
    }

    let betHtml = "";
    if (phase === "idle") {
      betHtml =
        '<div class="hazard-bet-area">' +
        '<div class="hazard-bet-label">Wybierz stawkę:</div>' +
        '<div class="hazard-quick-bets">' +
        [500, 1000, 2000, 3000, 5000]
          .map(function (v) {
            var dis = char.gold < v;
            return (
              '<button class="hazard-quick-btn' +
              (dis ? " hqb-disabled" : "") +
              '"' +
              (dis ? " disabled" : ' onclick="App.hazardSetBet(' + v + ')"') +
              ">" +
              v +
              "</button>"
            );
          })
          .join("") +
        "</div>" +
        '<div class="hazard-input-row">' +
        '<input type="number" id="hazard-amount" class="hazard-amount-input" min="500" max="5000" ' +
        'value="' +
        Math.min(500, char.gold) +
        '" placeholder="500–5000">' +
        '<span class="hazard-currency">złota</span>' +
        "</div>" +
        '<button class="btn btn-primary hazard-start-btn" onclick="App.startGamble()">🎲 Zagraj!</button>' +
        '<div class="hazard-hint">Minimalna stawka: 500 · Maksymalna: 5 000 złota za jedno zagranie</div>' +
        "</div>";
    }

    var phaseMsg = "";
    if (phase === "shuffling") {
      phaseMsg =
        '<div class="hazard-phase-msg shuffling">Obserwuj kubeczki...</div>';
    } else if (phase === "picking") {
      phaseMsg = '<div class="hazard-phase-msg picking">👆 Wskaż kubek!</div>';
    }
    if (phase === "shuffling" || phase === "picking") {
      phaseMsg +=
        '<div class="hazard-bet-disp">Stawka: <strong>' +
        hs.betAmount +
        " złota</strong></div>";
    }

    var resultHtml = "";
    if (phase === "result") {
      var slotNames = ["lewym", "środkowym", "prawym"];
      var correctSlot = hs.positions[hs.correctCup];
      resultHtml =
        '<div class="hazard-result-wrap">' +
        '<div class="hazard-result-badge ' +
        (hs.won ? "win" : "loss") +
        '">' +
        (hs.won
          ? "🏆 WYGRAŁEŚ +" + hs.betAmount + " złota!"
          : "💸 PRZEGRAŁEŚ −" + hs.betAmount + " złota") +
        "</div>" +
        '<div class="hazard-result-detail">' +
        (hs.won
          ? "Doskonała obserwacja! Kula była pod wybranym kubkiem."
          : "Kula była pod " + slotNames[correctSlot] + " kubkiem.") +
        "</div>" +
        '<div class="hazard-result-gold">💰 Twoje złoto: <strong>' +
        char.gold +
        "</strong></div>" +
        '<button class="btn btn-primary" style="margin-top:14px" onclick="App.resetGamble()">Zagraj ponownie</button>' +
        "</div>";
    }

    cnt.innerHTML =
      '<div class="hazard-section">' +
      '<div class="hazard-innkeeper">' +
      '<div class="hazard-inn-icon">🍺</div>' +
      '<div class="hazard-inn-bubble">' +
      speech +
      "</div>" +
      "</div>" +
      '<div class="hazard-stats-bar">💰 Złoto: <strong>' +
      char.gold +
      "</strong></div>" +
      betHtml +
      phaseMsg +
      cupsHtml +
      resultHtml +
      "</div>";
  };

  App.startGamble = async function () {
    var char = App.state.character;
    var el = document.getElementById("hazard-amount");
    var amount = parseInt(el ? el.value : 0, 10);
    if (!Number.isInteger(amount) || amount < 500 || amount > 5000) {
      App.showNotification("Stawka musi wynosić od 500 do 5000 złota", "error");
      return;
    }
    if (!char || char.gold < amount) {
      App.showNotification("Za mało złota!", "error");
      return;
    }
    App.hazardState.betAmount = amount;
    App.hazardState.phase = "shuffling";
    App.hazardState.positions = [0, 1, 2];
    App.hazardState.pickedCup = null;
    App.hazardState.won = null;
    App.hazardState.locked = false;
    App.renderHazard();
    await App._hazardShuffle();
    App.hazardState.phase = "picking";
    App.renderHazard();
  };

  App._hazardShuffle = async function () {
    var delays = [350, 320, 290, 270, 260, 255, 250, 250, 270];
    for (var step = 0; step < delays.length; step++) {
      var a = Math.floor(Math.random() * 3);
      var b;
      do {
        b = Math.floor(Math.random() * 3);
      } while (b === a);
      var pa = App.hazardState.positions[a];
      var pb = App.hazardState.positions[b];
      App.hazardState.positions[a] = pb;
      App.hazardState.positions[b] = pa;
      App._applyCupPositions();
      await App._hazardSleep(delays[step]);
    }
    await App._hazardSleep(380);
  };

  App._applyCupPositions = function () {
    var SLOT = [10, 120, 230];
    for (var i = 0; i < 3; i++) {
      var el = document.getElementById("hazard-cup-" + i);
      if (el) el.style.left = SLOT[App.hazardState.positions[i]] + "px";
    }
  };

  App._hazardSleep = function (ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  };

  App.pickCup = async function (cupIndex) {
    var hs = App.hazardState;
    if (hs.phase !== "picking" || hs.locked) return;
    hs.locked = true;
    hs.pickedCup = cupIndex;

    document.querySelectorAll(".hazard-cup-body").forEach(function (el) {
      el.classList.remove("pickable");
      el.onclick = null;
    });
    var chosenBody = document.getElementById("hazard-cup-body-" + cupIndex);
    if (chosenBody) chosenBody.classList.add("chosen");

    var token = localStorage.getItem("mg_token");
    var data;
    try {
      var res = await fetch("/api/game/gamble", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ amount: hs.betAmount, pickedCup: cupIndex }),
      });
      data = await res.json();
      if (!res.ok) {
        hs.locked = false;
        hs.phase = "idle";
        App.renderHazard();
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
    } catch (e) {
      hs.locked = false;
      hs.phase = "idle";
      App.renderHazard();
      App.showNotification("Błąd połączenia", "error");
      return;
    }

    hs.won = data.win;
    hs.correctCup = data.correctCup;
    if (data.character) {
      App.state.character = data.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(data.character);
    }
    hs.phase = "revealing";

    var phaseMsgEl = document.querySelector(".hazard-phase-msg");
    if (phaseMsgEl) phaseMsgEl.textContent = "Odsłaniamy...";

    var ballEl = document.getElementById("hazard-ball-" + data.correctCup);
    if (ballEl) ballEl.style.display = "block";

    await App._hazardSleep(350);

    var chosenBodyEl = document.getElementById("hazard-cup-body-" + cupIndex);
    if (chosenBodyEl) chosenBodyEl.classList.add("lifted");

    await App._hazardSleep(950);

    if (!data.win && data.correctCup !== cupIndex) {
      var correctBodyEl = document.getElementById(
        "hazard-cup-body-" + data.correctCup,
      );
      if (correctBodyEl) correctBodyEl.classList.add("lifted");
      await App._hazardSleep(950);
    }

    hs.phase = "result";
    App.renderHazard();
  };

  App.hazardSetBet = function (amount) {
    var el = document.getElementById("hazard-amount");
    if (el) el.value = amount;
  };

  App.resetGamble = function () {
    App.hazardState = {
      phase: "idle",
      betAmount: 0,
      positions: [0, 1, 2],
      pickedCup: null,
      correctCup: null,
      won: null,
      locked: false,
    };
    App.renderHazard();
  };

  App.renderPrayer = function () {
    var container = document.getElementById("prayer-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div style="color:var(--text3)">Brak danych postaci.</div>';
      return;
    }

    var available = !!char.prayerAvailable;
    var prayedGod = char.prayerGod || null;
    var bpr = char.activeEffects && char.activeEffects.beliarPrayer;
    var ipr = char.activeEffects && char.activeEffects.innosPrayer;
    var beliarActive = !!(bpr && bpr.expiresAt > Date.now());
    var innosActive = !!(ipr && ipr.expiresAt > Date.now());
    var anyActive = beliarActive || innosActive;

    var html =
      '<div class="panel-box"><div class="panel-box-body" style="padding:30px 20px"><div class="daily-reward-box">';
    html +=
      '<div style="font-size:3rem;line-height:1;margin-bottom:4px' +
      (anyActive ? "" : ";filter:grayscale(0.4)opacity(0.8)") +
      '">🙏</div>';
    html += '<div class="dr-title">Modlitwa</div>';
    html +=
      '<div class="dr-subtitle">Raz dziennie możesz wznieść modlitwę do jednego z bogów.<br>Efekt trwa <strong style="color:var(--text2)">3 godziny</strong> i resetuje się o północy.</div>';

    html +=
      '<div style="display:flex;gap:14px;width:100%;margin-top:6px;flex-wrap:wrap;justify-content:center">';

    var beliarBorder = beliarActive
      ? "border:1px solid rgba(192,57,43,0.7)"
      : "border:1px solid var(--border)";
    var beliarBg = beliarActive ? "background:rgba(192,57,43,0.08)" : "";
    html +=
      '<div class="skill-card" style="flex:1;min-width:190px;max-width:230px;align-items:stretch;' +
      beliarBorder +
      ";" +
      beliarBg +
      '">';
    html += '<div class="skill-card-header">';
    html += '<span class="skill-name" style="color:#e74c3c">⚫ Beliar</span>';
    if (beliarActive)
      html +=
        '<span class="skill-owned-badge" style="color:#e98080;background:rgba(192,57,43,0.2);border-color:rgba(192,57,43,0.4)">✦ Aktywna</span>';
    html += "</div>";
    html +=
      '<div class="skill-desc">Modlitwa do boga ciemności.<br><strong style="color:var(--text)">+10 do Obrażeń</strong> przez 3 godziny.</div>';
    if (beliarActive) {
      html +=
        '<div class="dr-countdown" style="margin:0">Pozostało: <strong id="prayer-beliar-countdown">' +
        App.formatDuration(Math.max(0, bpr.expiresAt - Date.now())) +
        "</strong></div>";
    } else if (!available && prayedGod === "beliar") {
      html +=
        '<div style="font-size:0.78rem;color:var(--text3)">Wygasła. Resetuje się o północy.</div>';
    } else if (!available) {
      html +=
        '<button class="btn btn-secondary btn-sm" style="width:auto;align-self:flex-start" disabled>Niedostępne</button>';
    } else {
      html +=
        '<button class="btn btn-primary btn-sm" style="width:auto;align-self:flex-start;background:linear-gradient(180deg,#c0392b,#7b241c);box-shadow:0 0 12px rgba(192,57,43,0.4)" onclick="App.prayToGod(\'beliar\')">Pomódl się</button>';
    }
    html += "</div>";

    var innosBorder = innosActive
      ? "border:1px solid rgba(200,168,75,0.7)"
      : "border:1px solid var(--border)";
    var innosBg = innosActive ? "background:rgba(200,168,75,0.06)" : "";
    html +=
      '<div class="skill-card" style="flex:1;min-width:190px;max-width:230px;align-items:stretch;' +
      innosBorder +
      ";" +
      innosBg +
      '">';
    html += '<div class="skill-card-header">';
    html +=
      '<span class="skill-name" style="color:var(--gold2)">☀ Innos</span>';
    if (innosActive)
      html +=
        '<span class="skill-owned-badge" style="color:var(--gold2);background:rgba(200,168,75,0.15);border-color:rgba(200,168,75,0.4)">✦ Aktywna</span>';
    html += "</div>";
    html +=
      '<div class="skill-desc">Modlitwa do boga ognia i porządku.<br><strong style="color:var(--text)">+20 do Obrony</strong> przez 3 godziny.</div>';
    if (innosActive) {
      html +=
        '<div class="dr-countdown" style="margin:0">Pozostało: <strong id="prayer-innos-countdown">' +
        App.formatDuration(Math.max(0, ipr.expiresAt - Date.now())) +
        "</strong></div>";
    } else if (!available && prayedGod === "innos") {
      html +=
        '<div style="font-size:0.78rem;color:var(--text3)">Wygasła. Resetuje się o północy.</div>';
    } else if (!available) {
      html +=
        '<button class="btn btn-secondary btn-sm" style="width:auto;align-self:flex-start" disabled>Niedostępne</button>';
    } else {
      html +=
        '<button class="btn btn-primary btn-sm" style="width:auto;align-self:flex-start" onclick="App.prayToGod(\'innos\')">Pomódl się</button>';
    }
    html += "</div>";

    html += "</div>";

    if (!available && !anyActive) {
      html +=
        '<div class="dr-countdown" style="margin-top:16px">Następna modlitwa o północy: <strong>' +
        App.formatDuration(App.msUntilMidnight()) +
        "</strong></div>";
    }

    html += "</div></div></div>";
    container.innerHTML = html;
  };

  App.prayToGod = async function (god) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/prayer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ god }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderPrayer();
      var godName = god === "beliar" ? "Beliara" : "Innosa";
      App.showNotification(
        "Pomodliłeś się do " + godName + "! Efekt aktywny przez 3 godziny.",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderRedLantern = function () {
    var container = document.getElementById("red-lantern-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div style="color:var(--text3)">Brak danych postaci.</div>';
      return;
    }

    var _RL_LEVELS = [
      { minVisits: 0, gold: 500, defenseBonus: 3, name: "Przechodzeń" },
      { minVisits: 5, gold: 1000, defenseBonus: 5, name: "Znajomy" },
      { minVisits: 12, gold: 1500, defenseBonus: 10, name: "Stały bywalec" },
      { minVisits: 22, gold: 2000, defenseBonus: 14, name: "Ulubieniec" },
      { minVisits: 35, gold: 3000, defenseBonus: 20, name: "Patron" },
    ];

    var visits = char.redLanternVisits || 0;
    var todayVisited = !char.redLanternAvailable;
    var rlb = char.activeEffects && char.activeEffects.redLanternBuff;
    var buffActive = !!(rlb && rlb.expiresAt > Date.now());

    var currentLevelIdx = 0;
    for (var i = _RL_LEVELS.length - 1; i >= 0; i--) {
      if (visits >= _RL_LEVELS[i].minVisits) {
        currentLevelIdx = i;
        break;
      }
    }
    var currentLevel = _RL_LEVELS[currentLevelIdx];
    var nextLevel =
      currentLevelIdx < _RL_LEVELS.length - 1
        ? _RL_LEVELS[currentLevelIdx + 1]
        : null;

    var html =
      '<div class="panel-box"><div class="panel-box-body" style="padding:30px 20px"><div class="daily-reward-box">';
    html +=
      '<div style="font-size:3rem;line-height:1;margin-bottom:4px' +
      (buffActive ? "" : ";filter:grayscale(0.4) opacity(0.8)") +
      '">🏮</div>';
    html += '<div class="dr-title">Czerwona Latarnia</div>';
    html +=
      '<div class="dr-subtitle">Przybytek w mieście portowym Khorinis, gdzie za odpowiednią opłatą można zrelaksować się i odzyskać siły.<br>Raz dziennie wizyta daje <strong style="color:var(--text2)">+' +
      currentLevel.defenseBonus +
      " do Obrony</strong> przez 3 godziny.</div>";

    html +=
      '<div style="margin:16px 0 8px;font-size:0.82rem;color:var(--text3)">Twoje wizyty: <strong style="color:var(--text2)">' +
      visits +
      "</strong>";
    if (nextLevel) {
      html +=
        ' &nbsp;|&nbsp; Do następnego poziomu: <strong style="color:var(--text2)">' +
        Math.max(0, nextLevel.minVisits - visits) +
        "</strong> wizyt";
    }
    html += "</div>";

    html +=
      '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin:10px 0">';
    for (var j = 0; j < _RL_LEVELS.length; j++) {
      var lvl = _RL_LEVELS[j];
      var isCurrentLvl = j === currentLevelIdx;
      var isUnlocked = visits >= lvl.minVisits;
      var border = isCurrentLvl
        ? "border:1px solid rgba(200,90,50,0.7)"
        : "border:1px solid var(--border)";
      var bg = isCurrentLvl ? "background:rgba(200,90,50,0.08)" : "";
      var opacity = isUnlocked ? "" : "opacity:0.45;";
      html +=
        '<div class="skill-card" style="flex:1;min-width:130px;max-width:160px;' +
        border +
        ";" +
        bg +
        ";" +
        opacity +
        ';text-align:center">';
      html +=
        '<div style="min-height:1.4rem;display:flex;align-items:center;justify-content:center;margin-bottom:4px">';
      if (isCurrentLvl)
        html +=
          '<span class="skill-owned-badge" style="color:#e8a070;background:rgba(200,90,50,0.15);border-color:rgba(200,90,50,0.4)">✦ Aktualny</span>';
      html += "</div>";
      html +=
        '<div style="font-size:0.85rem;font-weight:600;color:var(--text2);margin-bottom:6px">' +
        esc(lvl.name) +
        "</div>";
      html +=
        '<div class="skill-desc" style="font-size:0.78rem;text-align:center">Od ' +
        lvl.minVisits +
        " wizyt<br><strong>+" +
        lvl.defenseBonus +
        " Obrony</strong><br>" +
        lvl.gold +
        " zł/wizyta</div>";
      html += "</div>";
    }
    html += "</div>";

    if (buffActive) {
      html +=
        '<div class="dr-countdown" style="margin:8px 0">Efekt aktywny — pozostało: <strong id="rl-buff-countdown">' +
        App.formatDuration(Math.max(0, rlb.expiresAt - Date.now())) +
        "</strong></div>";
    }

    if (todayVisited && !buffActive) {
      html +=
        '<div style="font-size:0.78rem;color:var(--text3);margin-top:8px">Efekt wygasł. Wróć jutro po nową wizytę.</div>';
    } else if (!todayVisited) {
      html +=
        '<button class="btn btn-primary" style="margin-top:12px;background:linear-gradient(180deg,#c0552a,#7b2c10);box-shadow:0 0 12px rgba(200,90,50,0.4)" onclick="App.visitRedLantern()">Wejdź (' +
        currentLevel.gold +
        " zł)</button>";
    }

    if (!todayVisited) {
      html +=
        '<div style="font-size:0.8rem;color:var(--text3);margin-top:8px">Efekt: <strong style="color:var(--text)">+' +
        currentLevel.defenseBonus +
        " Obrony</strong> przez 3 godziny</div>";
    }

    html += "</div></div></div>";
    container.innerHTML = html;
  };

  App.visitRedLantern = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/red-lantern/visit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.renderRedLantern();
      App.showNotification(
        "Odwiedziłeś Czerwoną Latarnię! +" +
          data.defenseBonus +
          " do Obrony przez 3 godziny.",
        "success",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderBarber = function () {
    var container = document.getElementById("barber-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div style="color:var(--text3)">Brak danych postaci.</div>';
      return;
    }
    var BARBER_COST = 5000;
    var canAfford = (char.gold || 0) >= BARBER_COST;
    var html =
      '<div class="panel-box"><div class="panel-box-body" style="padding:30px 20px"><div class="daily-reward-box">';
    html +=
      '<div style="font-size:3rem;line-height:1;margin-bottom:4px">✂</div>';
    html += '<div class="dr-title">Golibroda</div>';
    html +=
      '<div class="dr-subtitle">Doświadczony golibroda z Khorinis potrafi zmienić Twój wygląd — fryzurę, barwę stroju i kolory spodni. Jego usługi są drogie, ale efekt niepowtarzalny.</div>';
    html += '<div style="margin:20px 0">';
    html +=
      '<button class="btn btn-primary" style="max-width:360px" onclick="App.openBarberModal()"' +
      (canAfford ? "" : " disabled") +
      ">Udaj się do golibrody (zmiana wyglądu postaci) " +
      BARBER_COST +
      " złota</button>";
    if (!canAfford) {
      html +=
        '<div style="font-size:0.8rem;color:var(--text3);margin-top:8px">Potrzebujesz ' +
        BARBER_COST +
        ' złota. Masz: <strong style="color:var(--gold)">' +
        (char.gold || 0) +
        "</strong></div>";
    }
    html += "</div></div></div></div>";
    container.innerHTML = html;
  };

  App.openBarberModal = function () {
    var char = App.state.character;
    if (!char) return;
    if (document.getElementById("barber-modal")) return;
    var hairColor = char.hairColor || "#4a3728";
    var shirtColor = char.shirtColor || "#8b6914";
    var pantsColor = char.pantsColor || "#2d4a1a";
    var modal = document.createElement("div");
    modal.id = "barber-modal";
    modal.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;";
    modal.innerHTML =
      '<div style="background:var(--bg2);border:1px solid var(--border);border-radius:12px;padding:28px 24px;max-width:340px;width:90%;text-align:center;box-shadow:0 8px 40px rgba(0,0,0,0.5)">' +
      '<div style="font-size:1.1rem;font-weight:700;color:var(--text);margin-bottom:4px">Zmiana wyglądu postaci</div>' +
      '<div style="font-size:0.8rem;color:var(--text3);margin-bottom:18px">Koszt: <strong style="color:var(--gold)">5000 złota</strong></div>' +
      '<div style="display:flex;justify-content:center;margin-bottom:18px">' +
      '<svg id="barber-preview-svg" width="80" height="120" viewBox="0 0 80 120">' +
      '<rect x="30" y="6" width="20" height="22" rx="2" fill="#f0c8a0"/>' +
      '<rect x="30" y="6" width="20" height="7" rx="2" id="bp-hair" fill="' +
      hairColor +
      '"/>' +
      '<rect x="28" y="16" width="4" height="4" rx="1" fill="#2a1a0a"/>' +
      '<rect x="48" y="16" width="4" height="4" rx="1" fill="#2a1a0a"/>' +
      '<rect x="37" y="22" width="6" height="3" rx="1" fill="#c8906a"/>' +
      '<rect x="24" y="28" width="32" height="26" rx="2" id="bp-shirt" fill="' +
      shirtColor +
      '"/>' +
      '<rect x="12" y="28" width="12" height="22" rx="2" id="bp-arm1" fill="' +
      shirtColor +
      '"/>' +
      '<rect x="56" y="28" width="12" height="22" rx="2" id="bp-arm2" fill="' +
      shirtColor +
      '"/>' +
      '<rect x="12" y="48" width="10" height="8" rx="1" fill="#f0c8a0"/>' +
      '<rect x="58" y="48" width="10" height="8" rx="1" fill="#f0c8a0"/>' +
      '<rect x="24" y="54" width="32" height="28" rx="2" id="bp-pants" fill="' +
      pantsColor +
      '"/>' +
      '<rect x="24" y="66" width="13" height="20" rx="2" id="bp-leg1" fill="' +
      pantsColor +
      '"/>' +
      '<rect x="43" y="66" width="13" height="20" rx="2" id="bp-leg2" fill="' +
      pantsColor +
      '"/>' +
      '<rect x="22" y="84" width="14" height="8" rx="2" fill="#3a2818"/>' +
      '<rect x="44" y="84" width="14" height="8" rx="2" fill="#3a2818"/>' +
      "</svg>" +
      "</div>" +
      '<div class="color-row" style="justify-content:center;gap:16px;margin-bottom:20px">' +
      '<div class="color-group"><label style="font-size:0.78rem">Włosy</label><input type="color" id="barber-color-hair" value="' +
      hairColor +
      '"></div>' +
      '<div class="color-group"><label style="font-size:0.78rem">Koszulka</label><input type="color" id="barber-color-shirt" value="' +
      shirtColor +
      '"></div>' +
      '<div class="color-group"><label style="font-size:0.78rem">Spodnie</label><input type="color" id="barber-color-pants" value="' +
      pantsColor +
      '"></div>' +
      "</div>" +
      '<div style="display:flex;gap:10px;justify-content:center">' +
      '<button class="btn btn-secondary" onclick="App.closeBarberModal()" style="flex:1;max-width:130px">Anuluj</button>' +
      '<button class="btn btn-primary" id="barber-confirm-btn" onclick="App.confirmBarberChange()" style="flex:1;max-width:180px">Zmień wygląd (5000 złota)</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(modal);
    var pairs = [
      ["barber-color-hair", ["bp-hair"]],
      ["barber-color-shirt", ["bp-shirt", "bp-arm1", "bp-arm2"]],
      ["barber-color-pants", ["bp-pants", "bp-leg1", "bp-leg2"]],
    ];
    pairs.forEach(function (pair) {
      var picker = document.getElementById(pair[0]);
      if (!picker) return;
      picker.addEventListener("input", function () {
        pair[1].forEach(function (sid) {
          var el = document.getElementById(sid);
          if (el) el.setAttribute("fill", picker.value);
        });
      });
    });
  };

  App.closeBarberModal = function () {
    var modal = document.getElementById("barber-modal");
    if (modal) modal.parentNode.removeChild(modal);
  };

  App.confirmBarberChange = async function () {
    var char = App.state.character;
    if (!char) return;
    var BARBER_COST = 5000;
    if ((char.gold || 0) < BARBER_COST) {
      App.showNotification(
        "Za mało złota (potrzeba " + BARBER_COST + ")",
        "error",
      );
      return;
    }
    var hairColor = (document.getElementById("barber-color-hair") || {}).value;
    var shirtColor = (document.getElementById("barber-color-shirt") || {})
      .value;
    var pantsColor = (document.getElementById("barber-color-pants") || {})
      .value;
    if (!hairColor || !shirtColor || !pantsColor) return;
    var btn = document.getElementById("barber-confirm-btn");
    if (btn) btn.disabled = true;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/game/barber/change-appearance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          hairColor: hairColor,
          shirtColor: shirtColor,
          pantsColor: pantsColor,
        }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        if (btn) btn.disabled = false;
        return;
      }
      App.state.character = data.character || App.state.character;
      App.fixServerTimestamps(App.state.character);
      App.updateCharacterUI(App.state.character);
      App.closeBarberModal();
      App.renderBarber();
      App.showNotification("Wygląd postaci zmieniony!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
      if (btn) btn.disabled = false;
    }
  };

  App._prefetchCampState = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/camps/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      var data = await res.json();
      App.state.campData = data.camps;
      App.state.myCampId = data.myCampId || null;
      App.state.campKickBanUntil = data.campKickBanUntil || null;
      App.state.isBanita = data.isBanita || false;
      if (App.state.currentChatChannel !== "general")
        App.renderActiveChatMessages();
      App.updateChatChannelSwitcher();
      if (App.state.myCampId || App.state.isBanita) App._checkMonstrumBlink();
      if (App.state.myCampId && App.state.warData)
        App._checkAndShowWarJoinAlert(App.state.warData.wars || []);
      if (App.state.currentSection === "guard") App.renderGuardView();
    } catch (e) {}
  };

  App._fetchWarStateForAlert = async function () {
    if (!App.state.myCampId) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/war/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      var data = await res.json();
      App._checkAndShowWarJoinAlert(data.wars || []);
    } catch (e) {}
  };

  App._checkAndShowWarJoinAlert = function (wars) {
    if (!App.state.myCampId) return;
    for (var i = 0; i < wars.length; i++) {
      var war = wars[i];
      if (App.state._warJoinAlertShown.has(war.id)) continue;
      if (war.status !== "active" && war.status !== "countdown") continue;
      var canJoin = war.iAmAttacker || war.type !== "napad";
      if (!canJoin) continue;
      if (war.iAmJoined) continue;
      App.state._warJoinAlertShown.add(war.id);
      App._showWarJoinModal(war);
      break;
    }
  };

  App._showWarJoinModal = function (war) {
    var existing = document.getElementById("war-join-alert-overlay");
    if (existing) existing.parentNode.removeChild(existing);
    App.sounds.play("O_BOGOWIE_WALKA.WAV");

    var isNapad = war.type === "napad";
    var title = isNapad ? "&#x26A0; Napad!" : "&#x2694; Wezwanie do walki!";
    var titleColor = isNapad ? "#e05555" : "var(--gold)";
    var roleText = war.iAmAttacker
      ? "Twój obóz atakuje."
      : "Twój obóz jest atakowany.";
    var bodyText = isNapad
      ? war.iAmAttacker
        ? "Obóz wyrusza na napad! Dołącz do atakujących."
        : "Obóz jest napadany! Zbierzcie siły do obrony."
      : "Trwa zbieranie wojowników. Dołącz zanim bitwa się rozpocznie!";

    var overlay = document.createElement("div");
    overlay.id = "war-join-alert-overlay";
    overlay.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);z-index:9999;display:flex;align-items:center;justify-content:center";

    var panel = document.createElement("div");
    panel.style.cssText =
      "background:var(--panel,#1a1a1a);border:2px solid var(--gold,#c9a84c);border-radius:8px;padding:28px 32px;max-width:420px;width:90%;text-align:center;box-shadow:0 0 40px rgba(201,168,76,0.25)";

    var titleEl = document.createElement("div");
    titleEl.style.cssText =
      "font-family:'Cinzel',serif;font-size:1.15rem;font-weight:700;color:" +
      titleColor +
      ";margin-bottom:14px";
    titleEl.innerHTML = title;

    var vsEl = document.createElement("div");
    vsEl.style.cssText =
      "font-size:0.93rem;color:var(--text,#ddd);margin-bottom:8px";
    vsEl.textContent = war.attackerCampName + " vs " + war.defenderCampName;

    var roleEl = document.createElement("div");
    roleEl.style.cssText =
      "font-size:0.84rem;font-weight:600;color:" +
      (war.iAmAttacker ? "#e0b84b" : "#e05555") +
      ";margin-bottom:8px";
    roleEl.textContent = roleText;

    var bodyEl = document.createElement("div");
    bodyEl.style.cssText =
      "font-size:0.84rem;color:var(--text2,#aaa);margin-bottom:22px";
    bodyEl.textContent = bodyText;

    var btn = document.createElement("button");
    btn.className = "btn btn-primary";
    btn.style.cssText = "font-size:0.9rem;padding:8px 28px";
    btn.textContent = "Rozumiem";
    btn.onclick = function () {
      overlay.parentNode.removeChild(overlay);
      App.showSection("camp");
      App.setCampTab("war");
    };

    panel.appendChild(titleEl);
    panel.appendChild(vsEl);
    panel.appendChild(roleEl);
    panel.appendChild(bodyEl);
    panel.appendChild(btn);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
  };

  App._checkMonstrumBlink = async function () {
    var myCampId = App.state.myCampId || (App.state.isBanita ? "bandit" : null);
    if (!myCampId) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/monstrum/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      var json = await res.json();
      if (json.state && typeof json.state.serverNow === "number") {
        App.state._monstrumServerOffset = json.state.serverNow - Date.now();
      }
      App.state.monstrumData = json.state;
      var cs = json.state && json.state[myCampId];
      if (cs && cs.state === "joining") {
        var myUid2 = App.state.character && App.state.character.userId;
        var alreadyIn2 =
          myUid2 &&
          (cs.participants || []).some(function (p) {
            return p.userId === myUid2;
          });
        if (!alreadyIn2 && App.state.currentSection !== "camp") {
          App.state.campMonsterBlink = true;
          var btn = document.getElementById("nav-camp");
          if (btn) btn.classList.add("ticket-unread");
        }
      }
    } catch (e) {}
  };

  App._getCampColorForUser = function (userId) {
    var cd = App.state.campData;
    if (!cd) return null;
    for (var id in cd) {
      var camp = cd[id];
      if (
        camp &&
        camp.members &&
        camp.members.some(function (m) {
          return m.userId === userId;
        })
      ) {
        return camp.color || null;
      }
    }
    return null;
  };

  App._isCommander = function (userId) {
    var cd = App.state.campData;
    if (!cd) return false;
    for (var id in cd) {
      var camp = cd[id];
      if (camp && camp.commander && camp.commander.userId === userId)
        return true;
    }
    return false;
  };

  App.renderCamp = async function () {
    var container = document.getElementById("camp-container");
    if (!container) return;
    if (App.state._campFetchInProgress) return;
    App.state._campFetchInProgress = true;
    var token = localStorage.getItem("mg_token");
    var char = App.state.character;
    if (!char) {
      container.innerHTML =
        '<div class="panel-box"><div class="panel-box-body" style="color:var(--text3)">Ładowanie...</div></div>';
      App.state._campFetchInProgress = false;
      return;
    }
    if (!App.state.campData) {
      container.innerHTML =
        '<div class="panel-box"><div class="panel-box-body" style="color:var(--text3)">Ładowanie danych obozów...</div></div>';
    }
    try {
      var res = await fetch("/api/camps/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) {
        App.state._campFetchInProgress = false;
        return;
      }
      var data = await res.json();
      App.state.campData = data.camps;
      App.state.myCampId = data.myCampId || null;
      App.state.campKickBanUntil = data.campKickBanUntil || null;
      App.state.isBanita = data.isBanita || false;
      App.state.banitaMembers = data.banitaMembers || [];
      App._renderCampUI(container, data);
      App.renderActiveChatMessages();
      App._startKickBanCountdown();
    } catch (e) {
    } finally {
      App.state._campFetchInProgress = false;
    }
  };

  App._renderCampUI = function (container, data) {
    var myCampId = data.myCampId || App.state.myCampId;
    var camps = data.camps || App.state.campData || {};
    var char = App.state.character;
    var html = "";
    var isBanita = data.isBanita || App.state.isBanita || false;
    if (!myCampId) {
      if (isBanita) {
        html += App._renderBanditCampUI(data);
      } else {
        var kickBanUntil =
          data.campKickBanUntil || App.state.campKickBanUntil || null;
        if (kickBanUntil && kickBanUntil > Date.now()) {
          html += '<div class="panel-box"><div class="panel-box-body">';
          html +=
            "<div style=\"font-family:'Cinzel',serif;color:#c05050;font-size:1rem;margin-bottom:14px\">Wyrzucony z obozu</div>";
          html +=
            '<div style="color:var(--text2);font-size:0.87rem;margin-bottom:18px">Zostałeś wyrzucony z obozu. Możesz wybrać nowy obóz dopiero po upływie kary.</div>';
          html +=
            '<div style="background:var(--panel2);border:1px solid var(--border);border-radius:6px;padding:18px;text-align:center">';
          html +=
            '<div style="color:var(--text3);font-size:0.78rem;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.05em">Czas do końca zakazu</div>';
          html +=
            '<div id="camp-kick-ban-timer" style="font-family:\'Cinzel\',serif;font-size:1.5rem;color:#c05050;letter-spacing:0.04em">' +
            App._formatKickBanTimer(kickBanUntil) +
            "</div>";
          html += "</div>";
          html += "</div></div>";
        } else {
          html += '<div class="panel-box"><div class="panel-box-body">';
          html +=
            "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:1rem;margin-bottom:10px\">Obozy Khorinis</div>";
          html +=
            '<div style="color:var(--text2);font-size:0.87rem;margin-bottom:6px">Wybierz swój obóz. <strong style="color:#e0b84b">Decyzja jest nieodwracalna — nie możesz zmienić obozu.</strong></div>';
          if ((char.level || 1) < 15) {
            html +=
              '<div style="color:#e05555;font-size:0.84rem;margin-bottom:14px">⚠ Wymagany poziom 15. Jesteś na poziomie ' +
              esc(String(char.level || 1)) +
              ".</div>";
          } else {
            html +=
              '<div style="color:var(--text3);font-size:0.83rem;margin-bottom:14px">Wymagany poziom: 15</div>';
          }
          html +=
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:4px">';
          var CAMP_IDS = ["swamp", "old", "new"];
          for (var ci = 0; ci < CAMP_IDS.length; ci++) {
            var cid = CAMP_IDS[ci];
            var camp = camps[cid];
            if (!camp) continue;
            var borderColor = camp.color || "#888";
            var canJoin = (char.level || 1) >= 15;
            html +=
              '<div style="background:var(--panel2);border:1px solid ' +
              esc(borderColor) +
              ";border-left:4px solid " +
              esc(borderColor) +
              ';border-radius:4px;padding:16px">';
            html +=
              "<div style=\"font-family:'Cinzel',serif;color:" +
              esc(borderColor) +
              ';font-size:0.95rem;margin-bottom:8px">' +
              esc(camp.name) +
              "</div>";
            html +=
              '<div style="color:var(--text3);font-size:0.82rem;margin-bottom:12px">' +
              esc(String(camp.memberCount || 0)) +
              " członków</div>";
            if (camp.commander) {
              html +=
                '<div style="font-size:0.82rem;color:var(--text2);margin-bottom:10px">Dowódca: <span style="color:var(--gold)">' +
                esc(camp.commander.charName) +
                "</span></div>";
            }
            if (canJoin) {
              html +=
                '<button class="btn btn-primary btn-sm" onclick="App.joinCamp(\'' +
                esc(cid) +
                '\')" style="font-size:0.82rem;padding:6px 16px">Dołącz</button>';
            }
            html += "</div>";
          }
          html += "</div></div></div>";
        }
      }
    } else {
      var myCamp = camps[myCampId];
      if (!myCamp) {
        container.innerHTML =
          '<div class="panel-box"><div class="panel-box-body" style="color:#e05555">Błąd danych obozu.</div></div>';
        return;
      }
      var myColor = myCamp.color || "#888";
      html +=
        '<div style="background:var(--panel2);border:1px solid ' +
        esc(myColor) +
        ";border-left:5px solid " +
        esc(myColor) +
        ';border-radius:4px;padding:14px 18px;margin-bottom:14px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">';
      html +=
        "<div style=\"font-family:'Cinzel',serif;color:" +
        esc(myColor) +
        ';font-size:1.05rem">' +
        esc(myCamp.name) +
        "</div>";
      if (myCamp.commander) {
        var termLeft = "";
        if (myCamp.commanderTermEndsAt) {
          var hoursLeft = Math.max(
            0,
            Math.ceil((myCamp.commanderTermEndsAt - Date.now()) / 3600000),
          );
          termLeft =
            ' <span style="color:var(--text3);font-size:0.78rem">(pozostało: ' +
            hoursLeft +
            "h)</span>";
        }
        html +=
          '<div style="font-size:0.85rem;color:var(--text2)">Dowódca: <span style="color:var(--gold)">' +
          esc(myCamp.commander.charName) +
          "</span>" +
          termLeft +
          "</div>";
      } else if (myCamp.voting && myCamp.voting.active) {
        var votingLeft = myCamp.voting.endsAt
          ? Math.max(
              0,
              Math.ceil((myCamp.voting.endsAt - Date.now()) / 3600000),
            )
          : 0;
        html +=
          '<div style="font-size:0.85rem;color:#e0b84b">⚙ Głosowanie trwa (jeszcze ' +
          votingLeft +
          "h)</div>";
      } else {
        html +=
          '<div style="font-size:0.85rem;color:var(--text3)">Brak dowódcy</div>';
      }
      html += "</div>";
      var activeTab = App.state.campTab || "members";
      html +=
        '<div style="display:flex;gap:4px;margin-bottom:12px;justify-content:center;flex-wrap:wrap">';
      var TABS = [
        ["members", "Członkowie"],
        ["duty", "Przydział"],
        ["voting", "Głosowanie"],
        ["bonus", "Bonusy"],
        ["camps", "Obozy"],
        ["monstrum", "Monstrum"],
        ["war", "Wojna"],
      ];
      for (var ti = 0; ti < TABS.length; ti++) {
        var tId = TABS[ti][0],
          tLabel = TABS[ti][1];
        var isActive = activeTab === tId;
        var tabExtra = "";
        if (tId === "monstrum" && App.state.campMonsterBlink)
          tabExtra =
            ' style="font-size:0.83rem;padding:5px 0;width:110px;animation:ticket-blink 1s ease-in-out infinite"';
        else tabExtra = ' style="font-size:0.83rem;padding:5px 0;width:110px"';
        html +=
          '<button id="camp-tab-btn-' +
          tId +
          '" class="btn btn-' +
          (isActive ? "primary" : "secondary") +
          ' btn-sm" onclick="App.setCampTab(\'' +
          tId +
          "')\"" +
          tabExtra +
          ">" +
          tLabel +
          "</button>";
      }
      html += "</div>";
      html += '<div id="camp-tab-inner">';
      html += App._renderCampTabContent(activeTab, myCamp, myCampId, char);
      html += "</div>";
    }
    container.innerHTML = html;
    if (!myCampId && isBanita) {
      App.state.campTab = "monstrum";
      App.setBanditTab(App.state.banditCampTab || "monstrum");
    } else if (myCampId && activeTab === "monstrum") {
      var innerEl = document.getElementById("camp-tab-inner");
      if (innerEl) App._fetchAndRenderMonstrum(innerEl, myCampId);
    }
    if (myCampId && activeTab === "war") {
      App._fetchAndRenderWarTab();
    }
  };

  App._renderBanditCampUI = function (data) {
    var kickBanUntil =
      data.campKickBanUntil || App.state.campKickBanUntil || null;
    var now = Date.now();
    var banExpired = !kickBanUntil || kickBanUntil <= now;
    var activeTab = App.state.banditCampTab || "monstrum";
    var monstrumBlink = App.state.campMonsterBlink
      ? ";animation:ticket-blink 1s ease-in-out infinite"
      : "";
    var html = "";
    html +=
      '<div style="background:var(--panel2);border:1px solid #a03030;border-left:5px solid #a03030;border-radius:4px;padding:14px 18px;margin-bottom:14px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">';
    html +=
      "<div style=\"font-family:'Cinzel',serif;color:#c05050;font-size:1.05rem\">Obóz Banitów dla ciężkich skazańców</div>";
    html +=
      '<div style="font-size:0.82rem;color:var(--text3)">Status: <span style="color:#c05050;font-weight:600">Banita</span></div>';
    html += "</div>";
    if (!banExpired) {
      html += '<div class="panel-box"><div class="panel-box-body">';
      html +=
        '<div style="color:var(--text2);font-size:0.86rem;margin-bottom:14px">Przebywasz w Obozie Banitów dla ciężkich skazańców. Możliwość dołączenia do normalnego obozu odblokowuje się za:</div>';
      html +=
        '<div style="background:var(--panel2);border:1px solid var(--border);border-radius:6px;padding:14px;text-align:center">';
      html +=
        '<div style="color:var(--text3);font-size:0.78rem;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.05em">Czas do końca kary</div>';
      html +=
        '<div id="camp-kick-ban-timer" style="font-family:\'Cinzel\',serif;font-size:1.5rem;color:#c05050;letter-spacing:0.04em">' +
        App._formatKickBanTimer(kickBanUntil) +
        "</div>";
      html += "</div>";
      html += "</div></div>";
    } else {
      html +=
        '<div class="panel-box"><div class="panel-box-body" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">';
      html +=
        '<div style="color:var(--text2);font-size:0.86rem;flex:1">Kara minęła. Możesz opuścić Obóz Banitów i dołączyć do normalnego obozu — lub zostać tutaj tak długo jak chcesz.</div>';
      html +=
        '<button class="btn btn-secondary btn-sm" onclick="App.leaveBanditCamp()" style="font-size:0.83rem;white-space:nowrap">Opuść Obóz Banitów</button>';
      html += "</div></div>";
    }
    html +=
      '<div style="display:flex;gap:4px;margin-bottom:12px;justify-content:center;flex-wrap:wrap">';
    html +=
      '<button id="bandit-tab-btn-banici" class="btn btn-' +
      (activeTab === "banici" ? "primary" : "secondary") +
      ' btn-sm" onclick="App.setBanditTab(\'banici\')" style="font-size:0.83rem;padding:5px 0;width:110px">Banici</button>';
    html +=
      '<button id="bandit-tab-btn-obozy" class="btn btn-' +
      (activeTab === "obozy" ? "primary" : "secondary") +
      ' btn-sm" onclick="App.setBanditTab(\'obozy\')" style="font-size:0.83rem;padding:5px 0;width:110px">Obozy</button>';
    html +=
      '<button id="bandit-tab-btn-monstrum" class="btn btn-' +
      (activeTab === "monstrum" ? "primary" : "secondary") +
      ' btn-sm" onclick="App.setBanditTab(\'monstrum\')" style="font-size:0.83rem;padding:5px 0;width:110px' +
      monstrumBlink +
      '">Monstrum</button>';
    html += "</div>";
    html += '<div id="bandit-tab-inner"></div>';
    return html;
  };

  App.leaveBanditCamp = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/camps/leave-bandit", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.isBanita = false;
      App.state.campKickBanUntil = null;
      App.renderCamp();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.setBanditTab = function (tab) {
    App.state.banditCampTab = tab;
    if (tab === "monstrum") {
      App.state.campMonsterBlink = false;
      var campBtn = document.getElementById("nav-camp");
      if (campBtn) campBtn.classList.remove("ticket-unread");
    }
    ["banici", "obozy", "monstrum"].forEach(function (t) {
      var btn = document.getElementById("bandit-tab-btn-" + t);
      if (!btn) return;
      btn.className =
        "btn btn-" + (t === tab ? "primary" : "secondary") + " btn-sm";
      btn.style.cssText = "font-size:0.83rem;padding:5px 0;width:110px";
    });
    var inner = document.getElementById("bandit-tab-inner");
    if (!inner) return;
    if (tab === "monstrum") {
      inner.innerHTML = '<div id="bandit-monstrum-inner"></div>';
      var monstEl = document.getElementById("bandit-monstrum-inner");
      if (monstEl) App._fetchAndRenderMonstrum(monstEl, "bandit");
    } else if (tab === "obozy") {
      inner.innerHTML = App._renderBanditCampsTabHTML();
    } else {
      inner.innerHTML = App._renderBanitaMembersHTML(
        App.state.banitaMembers || [],
      );
    }
  };

  App._renderBanditCampsTabHTML = function () {
    var allCamps = App.state.campData || {};
    var CAMP_IDS = ["swamp", "old", "new"];
    var BONUS_NAMES = {
      xp10: "+10% EXP z polowania",
      dmg10: "+10 obrażeń w walce",
      guard30: "+30% złota z warty",
      brew5: "Warzenie w 5 minut",
    };
    var html =
      '<div class="panel-box"><div class="panel-box-body"><div style="display:grid;gap:10px">';
    for (var ci = 0; ci < CAMP_IDS.length; ci++) {
      var cid = CAMP_IDS[ci];
      var cd = allCamps[cid];
      if (!cd) continue;
      var borderC = cd.color || "#888";
      html +=
        '<div style="background:var(--panel2);border:1px solid ' +
        esc(borderC) +
        ";border-left:4px solid " +
        esc(borderC) +
        ';border-radius:4px;padding:12px 14px">';
      html +=
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">';
      html +=
        "<span style=\"font-family:'Cinzel',serif;color:" +
        esc(borderC) +
        ';font-size:0.92rem">' +
        esc(cd.name) +
        "</span>";
      html += "</div>";
      html +=
        '<div style="display:flex;gap:18px;font-size:0.82rem;flex-wrap:wrap">';
      html +=
        '<span style="color:var(--text3)">Członkowie: <strong style="color:var(--text2)">' +
        (cd.memberCount || 0) +
        "</strong></span>";
      if (cd.commander) {
        html +=
          '<span style="color:var(--text3)">Dowódca: <strong style="color:var(--gold)">' +
          esc(cd.commander.charName) +
          "</strong></span>";
      } else {
        html +=
          '<span style="color:var(--text3)">Dowódca: <em style="color:var(--text3)">brak</em></span>';
      }
      if (cd.bonus) {
        html +=
          '<span style="color:var(--text3)">Bonus: <strong style="color:#4ab04a">' +
          esc(BONUS_NAMES[cd.bonus.type] || cd.bonus.type) +
          "</strong></span>";
      } else {
        html +=
          '<span style="color:var(--text3)">Bonus: <em style="color:var(--text3)">nieaktywny</em></span>';
      }
      html += "</div></div>";
    }
    html += "</div></div></div>";
    return html;
  };

  App._renderBanitaMembersHTML = function (members) {
    var html = '<div class="panel-box"><div class="panel-box-body">';
    if (!members || members.length === 0) {
      html +=
        '<div style="color:var(--text3);font-size:0.86rem">Brak banitów.</div>';
    } else {
      var myUid = App.state.character && App.state.character.userId;
      html += '<div style="overflow-x:auto;-webkit-overflow-scrolling:touch">';
      html +=
        '<table style="width:100%;border-collapse:collapse;font-size:0.85rem;table-layout:fixed">';
      html +=
        '<colgroup><col style="width:28px"><col style="min-width:80px"><col style="width:44px"><col style="width:48px"></colgroup>';
      html += "<thead><tr>";
      html +=
        '<th style="text-align:left;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">#</th>';
      html +=
        '<th style="text-align:left;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">Postać</th>';
      html +=
        '<th style="text-align:right;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">Poz.</th>';
      html +=
        '<th style="text-align:right;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)" title="Atak + Obrona">Siła</th>';
      html += "</tr></thead><tbody>";
      for (var i = 0; i < members.length; i++) {
        var m = members[i];
        var meBadge =
          m.userId === myUid
            ? ' <span style="font-size:0.68rem;color:var(--text3);white-space:nowrap">(ty)</span>'
            : "";
        html += '<tr style="border-bottom:1px solid var(--border2)">';
        html +=
          '<td style="padding:5px 6px;color:var(--text3)">' + (i + 1) + "</td>";
        html +=
          '<td style="padding:5px 6px;color:#c05050;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
          esc(m.charName) +
          meBadge +
          "</td>";
        html +=
          '<td style="padding:5px 6px;text-align:right;color:var(--text2);white-space:nowrap">' +
          esc(String(m.level || 1)) +
          "</td>";
        html +=
          '<td style="padding:5px 6px;text-align:right;color:var(--text2);white-space:nowrap">' +
          esc(String(m.strength || 0)) +
          "</td>";
        html += "</tr>";
      }
      html += "</tbody></table></div>";
    }
    html += "</div></div>";
    return html;
  };

  App._renderCampTabContent = function (tab, camp, myCampId, char) {
    var myUserId = char && char.userId;
    if (tab === "members") {
      var amCommander = !!(
        camp.commander && camp.commander.userId === myUserId
      );
      var html = '<div class="panel-box"><div class="panel-box-body">';
      if (!camp.members || camp.members.length === 0) {
        html +=
          '<div style="color:var(--text3);font-size:0.86rem">Brak członków.</div>';
      } else {
        html +=
          '<div style="overflow-x:auto;-webkit-overflow-scrolling:touch">';
        html +=
          '<table style="width:100%;border-collapse:collapse;font-size:0.85rem;table-layout:fixed">';
        if (amCommander) {
          html +=
            '<colgroup><col style="width:28px"><col style="min-width:80px"><col style="width:44px"><col style="width:48px"><col style="width:72px"><col style="width:48px"><col style="width:70px"></colgroup>';
        } else {
          html +=
            '<colgroup><col style="width:28px"><col style="min-width:80px"><col style="width:44px"><col style="width:48px"><col style="width:72px"><col style="width:48px"></colgroup>';
        }
        html += "<thead><tr>";
        html +=
          '<th style="text-align:left;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">#</th>';
        html +=
          '<th style="text-align:left;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">Postać</th>';
        html +=
          '<th style="text-align:right;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">Poz.</th>';
        html +=
          '<th style="text-align:right;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)" title="Reputacja zdobyta przez pokonywanie potworów obozu">Rep.</th>';
        html +=
          '<th style="text-align:right;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)" title="Postęp przydziału obozowego">Przyd.</th>';
        html +=
          '<th style="text-align:right;padding:4px 6px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)" title="Atak + Obrona">Siła</th>';
        if (amCommander)
          html +=
            '<th style="text-align:right;padding:4px 6px;border-bottom:1px solid var(--border)"></th>';
        html += "</tr></thead>";
        html += "<tbody>";
        for (var i = 0; i < camp.members.length; i++) {
          var m = camp.members[i];
          var nameColor = m.isCommander ? "var(--gold)" : "var(--text)";
          var commanderBadge = m.isCommander
            ? ' <span style="font-size:0.68rem;color:var(--gold);background:rgba(200,168,75,0.12);padding:1px 4px;border-radius:2px;border:1px solid rgba(200,168,75,0.3);white-space:nowrap">Dowódca</span>'
            : "";
          var meBadge =
            m.userId === myUserId
              ? ' <span style="font-size:0.68rem;color:var(--text3);white-space:nowrap">(ty)</span>'
              : "";
          html += '<tr style="border-bottom:1px solid var(--border2)">';
          html +=
            '<td style="padding:5px 6px;color:var(--text3)">' +
            (i + 1) +
            "</td>";
          html +=
            '<td style="padding:5px 6px;color:' +
            esc(nameColor) +
            ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            esc(m.charName) +
            commanderBadge +
            meBadge +
            "</td>";
          html +=
            '<td style="padding:5px 6px;text-align:right;color:var(--text2);white-space:nowrap">' +
            esc(String(m.level || 1)) +
            "</td>";
          html +=
            '<td style="padding:5px 6px;text-align:right;color:var(--text3);white-space:nowrap">' +
            esc(String(m.campReputation || 0)) +
            "</td>";
          html +=
            '<td style="padding:5px 6px;text-align:right;color:var(--text3);white-space:nowrap;font-size:0.8rem" title="Przydział: ' +
            esc(String(m.campDutyProgress || 0)) +
            "/10 (Cykli: " +
            esc(String(m.campDutyCycles || 0)) +
            ')">' +
            esc(String(m.campDutyProgress || 0)) +
            "/10</td>";
          html +=
            '<td style="padding:5px 6px;text-align:right;color:var(--text2);white-space:nowrap">' +
            esc(String(m.strength || 0)) +
            "</td>";
          if (amCommander) {
            var kickBtn =
              m.userId !== myUserId
                ? '<button data-uid="' +
                  esc(m.userId) +
                  '" data-name="' +
                  esc(m.charName) +
                  '" onclick="App.kickCampMember(this.dataset.uid,this.dataset.name)" style="font-size:0.73rem;padding:2px 7px;color:#c05050;border:1px solid #c05050;border-radius:3px;background:transparent;cursor:pointer;white-space:nowrap">Wyrzuć</button>'
                : "";
            html +=
              '<td style="padding:5px 6px;text-align:right;white-space:nowrap">' +
              kickBtn +
              "</td>";
          }
          html += "</tr>";
        }
        html += "</tbody></table></div>";
      }
      html += "</div></div>";
      return html;
    }
    if (tab === "duty") {
      var myDutyProgress = (char && char.campDutyProgress) || 0;
      var myDutyCycles = (char && char.campDutyCycles) || 0;
      var myLevel = (char && char.level) || 1;
      var html = '<div class="panel-box"><div class="panel-box-body">';
      html +=
        "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.95rem;margin-bottom:14px\">⚔ Przydział obozowy</div>";
      html += '<div style="margin-bottom:16px">';
      html +=
        '<div style="font-size:0.85rem;color:var(--text2);margin-bottom:6px">Wykonane obowiązki: <strong style="color:var(--text)">' +
        myDutyProgress +
        "/10</strong></div>";
      var pctW = Math.round((myDutyProgress / 10) * 100);
      html +=
        '<div style="background:var(--panel2);border:1px solid var(--border);border-radius:4px;height:10px;overflow:hidden;margin-bottom:6px">';
      html +=
        '<div style="height:100%;width:' +
        pctW +
        '%;background:var(--gold);border-radius:4px;transition:width 0.3s"></div></div>';
      html +=
        '<div style="font-size:0.82rem;color:var(--text3)">Ilość wykonanych cykli przydziału: <strong style="color:var(--text2)">' +
        myDutyCycles +
        "</strong></div>";
      html += "</div>";
      html +=
        '<div style="background:rgba(200,168,75,0.06);border:1px solid rgba(200,168,75,0.2);border-radius:4px;padding:10px 14px;margin-bottom:14px;font-size:0.83rem;color:var(--text3)">';
      html +=
        '<div style="margin-bottom:6px">Punkty obowiązków zdobywasz przez:</div>';
      html +=
        '<div>• Udział w wojnie obozowej <span style="color:var(--gold)">+1</span></div>';
      html +=
        '<div>• Udział w walce z monstrum <span style="color:var(--gold)">+1</span></div>';
      html += "</div>";
      html +=
        '<div style="font-size:0.83rem;color:var(--text3);margin-bottom:4px">Nagroda za 10/10:</div>';
      html +=
        '<div style="font-size:0.83rem;color:var(--text2);line-height:1.7">';
      html += "• +10 reputacji<br>";
      html += "• 3 losowe mikstury<br>";
      html += "• 5 losowych bryłek<br>";
      html +=
        '• Złoto: <span style="color:var(--gold)">' +
        myLevel * 10 +
        "</span> (poziom × 10)<br>";
      html +=
        '• Doświadczenie: <span style="color:#4ab04a">' +
        myLevel * 10 +
        "</span> (poziom × 10)";
      html += "</div>";
      html += "</div></div>";
      return html;
    }
    if (tab === "voting") {
      var html = '<div class="panel-box"><div class="panel-box-body">';
      var voting = camp.voting || {};
      if (voting.active && voting.endsAt && Date.now() < voting.endsAt) {
        var hoursLeft = Math.max(
          0,
          Math.ceil((voting.endsAt - Date.now()) / 3600000),
        );
        html +=
          '<div style="color:#e0b84b;margin-bottom:12px;font-size:0.87rem">⚙ Głosowanie aktywne — kończy się za ' +
          hoursLeft +
          "h.</div>";
        var voteCounts = voting.voteCounts || {};
        var members = (camp.members || []).slice().sort(function (a, b) {
          var vA = voteCounts[a.userId] ? voteCounts[a.userId].count : 0;
          var vB = voteCounts[b.userId] ? voteCounts[b.userId].count : 0;
          return vB - vA;
        });
        if (members.length > 0) {
          html +=
            '<div style="font-size:0.85rem;color:var(--text2);margin-bottom:8px">Kandydaci:</div>';
          for (var mi = 0; mi < members.length; mi++) {
            var m = members[mi];
            var vCount = voteCounts[m.userId] ? voteCounts[m.userId].count : 0;
            var isMyVote = voting.myVote === m.userId;
            var voteBtn = "";
            if (camp.canVote && !isMyVote) {
              voteBtn =
                ' <button class="btn btn-secondary btn-sm" data-uid="' +
                esc(m.userId) +
                '" onclick="App.campVote(this.dataset.uid)" style="font-size:0.78rem;padding:3px 10px">Zagłosuj</button>';
            } else if (isMyVote) {
              voteBtn =
                ' <span style="font-size:0.78rem;color:var(--gold)">✓ Twój głos</span>';
            }
            html +=
              '<div style="display:flex;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid var(--border2)">';
            html +=
              '<span style="color:var(--text);font-size:0.85rem;flex:1">' +
              esc(m.charName) +
              (m.isCommander
                ? ' <span style="font-size:0.72rem;color:var(--gold)">(Dowódca)</span>'
                : "") +
              "</span>";
            html +=
              '<span style="color:var(--text3);font-size:0.82rem">' +
              vCount +
              " głos" +
              (vCount === 1 ? "" : "ów") +
              "</span>";
            html += voteBtn;
            html += "</div>";
          }
        }
        if (!camp.canVote && !voting.myVote) {
          var lastVote = camp.lastVoteAt || null;
          if (lastVote) {
            var nextVoteH = Math.ceil(
              (7 * 24 * 3600000 - (Date.now() - lastVote)) / 3600000,
            );
            html +=
              '<div style="color:var(--text3);font-size:0.82rem;margin-top:10px">Następne głosowanie za ' +
              Math.max(0, nextVoteH) +
              "h.</div>";
          } else {
            html +=
              '<div style="color:var(--text3);font-size:0.82rem;margin-top:10px">Wyczerpałeś już głos w tej turze.</div>';
          }
        }
      } else if (camp.commander && camp.commanderTermEndsAt) {
        var termLeftH = Math.max(
          0,
          Math.ceil((camp.commanderTermEndsAt - Date.now()) / 3600000),
        );
        html +=
          '<div style="color:var(--text2);font-size:0.87rem;margin-bottom:8px">Trwa kadencja dowódcy <span style="color:var(--gold)">' +
          esc(camp.commander.charName) +
          "</span>.</div>";
        html +=
          '<div style="color:var(--text3);font-size:0.83rem">Kolejne głosowanie za: <span style="color:var(--text2)">' +
          termLeftH +
          "h</span></div>";
      } else {
        html +=
          '<div style="color:var(--text3);font-size:0.86rem">Głosowanie nie jest aktualnie aktywne.</div>';
      }
      html += "</div></div>";
      return html;
    }
    if (tab === "bonus") {
      var html = '<div class="panel-box"><div class="panel-box-body">';
      var isCommander = camp.commander && camp.commander.userId === myUserId;
      var BONUSES = [
        {
          id: "xp10",
          name: "+10% EXP z polowania",
          desc: "Wszyscy członkowie obozu zdobywają 10% więcej doświadczenia z polowania.",
        },
        {
          id: "dmg10",
          name: "+10 obrażeń w walce",
          desc: "Wszyscy członkowie zadają o 10 więcej obrażeń podczas polowania.",
        },
        {
          id: "guard30",
          name: "+30% złota z warty",
          desc: "Wszyscy członkowie zarabiają 30% więcej złota podczas warty.",
        },
        {
          id: "brew5",
          name: "Warzenie w 5 minut",
          desc: "Wszystkie mikstury warzone przez członków zajmują tylko 5 minut.",
        },
      ];
      if (camp.bonus) {
        var activeBonusDef = null;
        for (var bi = 0; bi < BONUSES.length; bi++) {
          if (BONUSES[bi].id === camp.bonus.type) {
            activeBonusDef = BONUSES[bi];
            break;
          }
        }
        html +=
          '<div style="background:rgba(74,143,74,0.1);border:1px solid #3a7d44;border-radius:4px;padding:12px;margin-bottom:14px">';
        html +=
          '<div style="color:#4ab04a;font-size:0.9rem;margin-bottom:4px">✓ Aktywny bonus:</div>';
        html +=
          '<div style="color:var(--text);font-size:0.88rem;font-weight:600">' +
          esc(activeBonusDef ? activeBonusDef.name : camp.bonus.type) +
          "</div>";
        if (activeBonusDef)
          html +=
            '<div style="color:var(--text3);font-size:0.82rem;margin-top:4px">' +
            esc(activeBonusDef.desc) +
            "</div>";
        html += "</div>";
      } else {
        if (isCommander) {
          html +=
            '<div style="color:var(--text2);font-size:0.86rem;margin-bottom:12px">Jesteś dowódcą. Wybierz bonus dla swojego obozu:</div>';
          for (var bi = 0; bi < BONUSES.length; bi++) {
            var b = BONUSES[bi];
            html +=
              '<div style="background:var(--panel2);border:1px solid var(--border);border-radius:4px;padding:10px 14px;margin-bottom:8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">';
            html +=
              '<div style="flex:1;min-width:160px"><div style="color:var(--text);font-size:0.87rem;font-weight:600">' +
              esc(b.name) +
              '</div><div style="color:var(--text3);font-size:0.8rem;margin-top:2px">' +
              esc(b.desc) +
              "</div></div>";
            html +=
              '<button class="btn btn-primary btn-sm" onclick="App.campSetBonus(\'' +
              esc(b.id) +
              '\')" style="font-size:0.82rem;padding:5px 14px">Aktywuj</button>';
            html += "</div>";
          }
        } else {
          html +=
            '<div style="color:var(--text3);font-size:0.86rem;margin-bottom:10px">Brak aktywnego bonusu. Dowódca może wybrać bonus na czas kadencji.</div>';
          html +=
            '<div style="font-size:0.84rem;color:var(--text2);margin-top:8px">Dostępne bonusy:</div>';
          for (var bi = 0; bi < BONUSES.length; bi++) {
            var b = BONUSES[bi];
            html +=
              '<div style="padding:7px 0;border-bottom:1px solid var(--border2)">';
            html +=
              '<div style="color:var(--text);font-size:0.85rem">' +
              esc(b.name) +
              "</div>";
            html +=
              '<div style="color:var(--text3);font-size:0.8rem">' +
              esc(b.desc) +
              "</div>";
            html += "</div>";
          }
        }
      }
      html += "</div></div>";
      return html;
    }
    if (tab === "war") {
      return '<div class="panel-box"><div class="panel-box-body"><div style="color:var(--text3);font-size:0.86rem">Ładowanie...</div></div></div>';
    }
    if (tab === "camps") {
      var html = '<div class="panel-box"><div class="panel-box-body">';
      var allCamps = App.state.campData || {};
      var CAMP_IDS = ["swamp", "old", "new"];
      var BONUS_NAMES = {
        xp10: "+10% EXP z polowania",
        dmg10: "+10 obrażeń w walce",
        guard30: "+30% złota z warty",
        brew5: "Warzenie w 5 minut",
      };
      html += '<div style="display:grid;gap:10px">';
      for (var ci2 = 0; ci2 < CAMP_IDS.length; ci2++) {
        var cid2 = CAMP_IDS[ci2];
        var cd2 = allCamps[cid2];
        if (!cd2) continue;
        var isMyC = cid2 === myCampId;
        var borderC = cd2.color || "#888";
        html +=
          '<div style="background:var(--panel2);border:1px solid ' +
          esc(borderC) +
          ";border-left:4px solid " +
          esc(borderC) +
          ";border-radius:4px;padding:12px 14px" +
          (isMyC ? ";box-shadow:0 0 0 1px " + esc(borderC) + "33" : "") +
          '">';
        html +=
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">';
        html +=
          "<span style=\"font-family:'Cinzel',serif;color:" +
          esc(borderC) +
          ';font-size:0.92rem">' +
          esc(cd2.name) +
          "</span>";
        if (isMyC)
          html +=
            '<span style="font-size:0.72rem;color:' +
            esc(borderC) +
            ";background:" +
            esc(borderC) +
            "22;padding:1px 6px;border-radius:2px;border:1px solid " +
            esc(borderC) +
            '44">Twój obóz</span>';
        html += "</div>";
        html +=
          '<div style="display:flex;gap:18px;font-size:0.82rem;flex-wrap:wrap">';
        html +=
          '<span style="color:var(--text3)">Członkowie: <strong style="color:var(--text2)">' +
          (cd2.memberCount || 0) +
          "</strong></span>";
        if (cd2.commander) {
          html +=
            '<span style="color:var(--text3)">Dowódca: <strong style="color:var(--gold)">' +
            esc(cd2.commander.charName) +
            "</strong></span>";
        } else {
          html +=
            '<span style="color:var(--text3)">Dowódca: <em style="color:var(--text3)">brak</em></span>';
        }
        if (cd2.bonus) {
          html +=
            '<span style="color:var(--text3)">Bonus: <strong style="color:#4ab04a">' +
            esc(BONUS_NAMES[cd2.bonus.type] || cd2.bonus.type) +
            "</strong></span>";
        } else {
          html +=
            '<span style="color:var(--text3)">Bonus: <em style="color:var(--text3)">nieaktywny</em></span>';
        }
        html += "</div></div>";
      }
      html += "</div></div></div>";
      return html;
    }
    return "";
  };

  App.setCampTab = function (tab) {
    if (App.state._monstrumTimer) {
      clearInterval(App.state._monstrumTimer);
      App.state._monstrumTimer = null;
    }
    if (App.state._warCountdownInterval) {
      clearInterval(App.state._warCountdownInterval);
      App.state._warCountdownInterval = null;
    }
    App.state.campTab = tab;
    if (tab === "monstrum") {
      App.state.campMonsterBlink = false;
      var campBtn = document.getElementById("nav-camp");
      if (campBtn) campBtn.classList.remove("ticket-unread");
    }
    var ALL_TABS = [
      "members",
      "duty",
      "voting",
      "bonus",
      "camps",
      "monstrum",
      "war",
    ];
    ALL_TABS.forEach(function (t) {
      var btn = document.getElementById("camp-tab-btn-" + t);
      if (!btn) return;
      btn.className =
        "btn btn-" + (t === tab ? "primary" : "secondary") + " btn-sm";
      btn.style.cssText =
        "font-size:0.83rem;padding:5px 0;width:110px" +
        (t === "monstrum" && App.state.campMonsterBlink
          ? ";animation:ticket-blink 1s ease-in-out infinite"
          : "");
    });
    var container = document.getElementById("camp-tab-inner");
    if (!container) {
      App.renderCamp();
      return;
    }
    var myCampId = App.state.myCampId;
    var campsData = App.state.campData;
    if (!myCampId || !campsData) return;
    var myCamp = campsData[myCampId];
    if (!myCamp) return;
    if (tab === "monstrum") {
      App._fetchAndRenderMonstrum(container, myCampId);
    } else if (tab === "war") {
      App._fetchAndRenderWarTab();
    } else {
      container.innerHTML = App._renderCampTabContent(
        tab,
        myCamp,
        myCampId,
        App.state.character,
      );
    }
  };

  App.joinCamp = function (campId) {
    var CAMP_NAMES = {
      swamp: "Obóz na Bagnie",
      old: "Stary Obóz",
      new: "Nowy Obóz",
    };
    var campDisplayName = CAMP_NAMES[campId] || campId;
    App.showConfirm(
      "Dołączyć do obozu?",
      "Czy na pewno chcesz dołączyć do " +
        campDisplayName +
        "? Tej decyzji nie można cofnąć!",
      async function () {
        var token = localStorage.getItem("mg_token");
        try {
          var res = await fetch("/api/camps/join", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + token,
            },
            body: JSON.stringify({ campId: campId }),
          });
          var data = await res.json();
          if (!res.ok) {
            App.showNotification(data.error || "Błąd", "error");
            return;
          }
          App.state.campData = data.camps;
          App.state.myCampId = data.myCampId;
          App.state.campKickBanUntil = null;
          App.state.isBanita = false;
          if (App.state._kickBanInterval) {
            clearInterval(App.state._kickBanInterval);
            App.state._kickBanInterval = null;
          }
          App.showNotification("Dołączyłeś do obozu!", "success");
          App.renderCamp();
        } catch (e) {
          App.showNotification("Błąd połączenia.", "error");
        }
      },
    );
  };

  App._formatKickBanTimer = function (until) {
    var ms = Math.max(0, until - Date.now());
    if (ms <= 0) return "00:00:00";
    var totalSec = Math.floor(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    return (
      String(h).padStart(2, "0") +
      ":" +
      String(m).padStart(2, "0") +
      ":" +
      String(s).padStart(2, "0")
    );
  };

  App._startKickBanCountdown = function () {
    if (App.state._kickBanInterval) {
      clearInterval(App.state._kickBanInterval);
      App.state._kickBanInterval = null;
    }
    var until = App.state.campKickBanUntil;
    if (!until || until <= Date.now()) return;
    App.state._kickBanInterval = setInterval(function () {
      var el = document.getElementById("camp-kick-ban-timer");
      if (!el) {
        clearInterval(App.state._kickBanInterval);
        App.state._kickBanInterval = null;
        return;
      }
      var now = Date.now();
      if (until <= now) {
        clearInterval(App.state._kickBanInterval);
        App.state._kickBanInterval = null;
        App.state.campKickBanUntil = null;
        App.renderCamp();
        return;
      }
      el.textContent = App._formatKickBanTimer(until);
    }, 1000);
  };

  App.kickCampMember = async function (targetUserId, targetName) {
    if (App.state._kickInProgress) return;
    App.state._kickInProgress = true;
    try {
      var confirmed = await App.showConfirmAsync(
        "Wyrzuć gracza",
        "Czy na pewno chcesz wyrzucić " + targetName + " z obozu?",
        '<div style="margin-top:10px;padding:8px 10px;background:rgba(192,80,80,0.08);border:1px solid rgba(192,80,80,0.25);border-radius:4px;font-size:0.83rem;color:var(--text2)">Gracz nie będzie mógł dołączyć do żadnego obozu przez <strong>72 godziny</strong>.</div>',
      );
      if (!confirmed) return;
      var token = localStorage.getItem("mg_token");
      var res = await fetch("/api/camps/kick", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ targetUserId: targetUserId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.campData = data.camps;
      App.showNotification(
        targetName + " został wyrzucony z obozu.",
        "success",
      );
      App.renderCamp();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    } finally {
      App.state._kickInProgress = false;
    }
  };

  App.campVote = async function (candidateUserId) {
    if (App.state._voteInProgress) return;
    App.state._voteInProgress = true;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/camps/vote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ candidateUserId: candidateUserId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.campData = data.camps;
      App.showNotification("Głos oddany!", "success");
      App.setCampTab("voting");
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    } finally {
      App.state._voteInProgress = false;
    }
  };

  App.campSetBonus = async function (bonusType) {
    if (App.state._bonusInProgress) return;
    App.state._bonusInProgress = true;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/camps/bonus", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ bonusType: bonusType }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.campData = data.camps;
      App.showNotification("Bonus aktywowany!", "success");
      App.setCampTab("bonus");
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    } finally {
      App.state._bonusInProgress = false;
    }
  };

  App._MONSTRUM_ITEM_NAMES = {
    mikstura_lowcy: "Mikstura Łowcy",
    mikstura_wartownika: "Mikstura Wartownika",
    mikstura_wzrostu: "Mikstura Wzrostu",
    mikstura_kopacza: "Mikstura Kopacza",
    brylka_rudy: "Bryłka Rudy",
    brylka_zlota: "Bryłka Złota",
    brylka_siarki: "Bryłka Siarki",
    brylka_wegla: "Bryłka Węgla",
  };

  App._monstrumNow = function () {
    return Date.now() + (App.state._monstrumServerOffset || 0);
  };

  App._monstrumFmtCountdown = function (ms) {
    if (ms <= 0) return "00:00";
    var totalSec = Math.floor(ms / 1000);
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    if (h > 0)
      return (
        h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0")
      );
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  };

  App._fetchAndRenderMonstrum = async function (container, myCampId) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/monstrum/state", {
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (res.ok) {
        if (data.state && typeof data.state.serverNow === "number") {
          App.state._monstrumServerOffset = data.state.serverNow - Date.now();
        }
        App.state.monstrumData = data.state;
      }
    } catch (e) {}
    App._renderMonstrumInContainer(container, myCampId);
    App._startMonstrumTimer(myCampId);
  };

  App._refreshMonstrumTab = function () {
    if (App.state.campTab !== "monstrum") return;
    var container =
      document.getElementById("camp-tab-inner") ||
      document.getElementById("bandit-monstrum-inner");
    if (!container) return;
    var myCampId = App.state.myCampId || (App.state.isBanita ? "bandit" : null);
    if (!myCampId) return;
    App._renderMonstrumInContainer(container, myCampId);
    App._startMonstrumTimer(myCampId);
  };

  App._startMonstrumTimer = function (myCampId) {
    if (App.state._monstrumTimer) {
      clearInterval(App.state._monstrumTimer);
      App.state._monstrumTimer = null;
    }
    App.state._monstrumTimer = setInterval(function () {
      if (
        App.state.campTab !== "monstrum" ||
        App.state.currentSection !== "camp"
      ) {
        clearInterval(App.state._monstrumTimer);
        App.state._monstrumTimer = null;
        return;
      }
      var cd =
        App.state.monstrumData && myCampId && App.state.monstrumData[myCampId];
      if (!cd) return;
      var now = App._monstrumNow();
      if (cd.state === "joining" && cd.joinWindowEndsAt) {
        var rem = cd.joinWindowEndsAt - now;
        if (rem <= 0) {
          clearInterval(App.state._monstrumTimer);
          App.state._monstrumTimer = null;
          var jel = document.getElementById("monstrum-join-countdown");
          if (jel) jel.textContent = "00:00";
          var wtEl = document.getElementById("monstrum-walka-trwa");
          if (wtEl) wtEl.style.display = "";
          return;
        }
        var el = document.getElementById("monstrum-join-countdown");
        if (el) el.textContent = App._monstrumFmtCountdown(rem);
        var groupStr = (cd.participants || []).reduce(function (s, p) {
          return s + (p.strength || 0);
        }, 0);
        var gsEl = document.getElementById("monstrum-group-strength-val");
        if (gsEl) gsEl.textContent = groupStr.toLocaleString();
        var barEl = document.getElementById("monstrum-strength-bar-fill");
        if (barEl && cd.monster) {
          var pct = Math.min(
            100,
            Math.round((groupStr / cd.monster.strength) * 100),
          );
          barEl.style.width = pct + "%";
          barEl.style.background =
            pct >= 100 ? "var(--green2)" : "var(--gold2)";
        }
        var cntEl = document.getElementById("monstrum-participant-count");
        if (cntEl) cntEl.textContent = (cd.participants || []).length;
      } else if (cd.state === "idle" && cd.nextSpawnAt) {
        var rem2 = cd.nextSpawnAt - now;
        if (rem2 <= 0) {
          clearInterval(App.state._monstrumTimer);
          App.state._monstrumTimer = null;
          var cont =
            document.getElementById("camp-tab-inner") ||
            document.getElementById("bandit-monstrum-inner");
          if (cont) App._fetchAndRenderMonstrum(cont, myCampId);
          return;
        }
        var el2 = document.getElementById("monstrum-spawn-countdown");
        if (el2) el2.textContent = App._monstrumFmtCountdown(rem2);
      }
    }, 1000);
  };

  App._renderMonstrumInContainer = function (container, myCampId) {
    var cd = App.state.monstrumData && App.state.monstrumData[myCampId];
    var myUserId = App.state.character && App.state.character.userId;
    var now = App._monstrumNow();
    var html = '<div class="panel-box"><div class="panel-box-body">';

    if (!cd) {
      html +=
        '<div style="color:var(--text3);font-size:0.86rem">Ładowanie...</div>';
      html += "</div></div>";
      container.innerHTML = html;
      return;
    }

    if (cd.state === "joining" && cd.monster) {
      var rem = Math.max(0, cd.joinWindowEndsAt - now);
      var groupStrength = (cd.participants || []).reduce(function (s, p) {
        return s + (p.strength || 0);
      }, 0);
      var alreadyIn = (cd.participants || []).some(function (p) {
        return p.userId === myUserId;
      });
      var pct =
        cd.monster.strength > 0
          ? Math.min(
              100,
              Math.round((groupStrength / cd.monster.strength) * 100),
            )
          : 0;
      var barColor = pct >= 100 ? "var(--green2)" : "var(--gold2)";
      var fightD = new Date(cd.joinWindowEndsAt);
      var fightHHMM =
        String(fightD.getHours()).padStart(2, "0") +
        ":" +
        String(fightD.getMinutes()).padStart(2, "0");

      html +=
        '<div style="background:rgba(224,74,74,0.08);border:1px solid rgba(224,74,74,0.3);border-radius:4px;padding:14px;margin-bottom:14px">';
      html +=
        "<div style=\"font-family:'Cinzel',serif;color:#e04a4a;font-size:0.95rem;margin-bottom:10px\">⚠ Potwór w pobliżu!</div>";
      var monMult = cd.monster.multiplier || 1;
      html +=
        '<div style="font-size:1.05rem;color:var(--text);font-weight:600;margin-bottom:4px">' +
        esc(cd.monster.name) +
        ' <span style="font-size:0.78rem;color:var(--gold2);font-weight:normal">×' +
        monMult +
        " nagrody</span></div>";
      html +=
        '<div style="font-size:0.85rem;color:var(--text3);margin-bottom:8px">Siła potwora: <span style="color:#e04a4a;font-weight:600">' +
        cd.monster.strength.toLocaleString() +
        "</span></div>";
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:12px">Walka rozpocznie się o <strong style="color:#e04a4a">' +
        fightHHMM +
        "</strong></div>";
      html +=
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">';
      html +=
        '<div style="font-size:0.82rem;color:var(--text3)">Czas na dołączenie:</div>';
      html +=
        '<div id="monstrum-join-countdown" style="font-family:\'Cinzel\',serif;color:var(--gold);font-size:1rem;font-weight:700">' +
        App._monstrumFmtCountdown(rem) +
        "</div>";
      html +=
        '<div id="monstrum-walka-trwa" style="font-size:0.82rem;color:#e04a4a;font-style:italic;' +
        (rem <= 0 ? "" : "display:none") +
        '">Walka w toku...</div>';
      html += "</div>";
      if (!alreadyIn) {
        html +=
          '<button class="btn btn-primary" onclick="App.campJoinFight()" style="margin-bottom:14px;font-size:0.9rem;padding:8px 24px">⚔ Dołącz do walki</button>';
      } else {
        html +=
          '<div style="color:var(--green2);font-size:0.87rem;margin-bottom:14px">✓ Jesteś w grupie — czekaj na walkę o <strong>' +
          fightHHMM +
          "</strong>!</div>";
      }
      html += "</div>";

      html += '<div style="margin-bottom:12px">';
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:6px">Siła grupy vs. potwór:</div>';
      html +=
        '<div style="background:var(--bg3);border-radius:3px;height:10px;overflow:hidden;margin-bottom:4px">';
      html +=
        '<div id="monstrum-strength-bar-fill" style="height:100%;width:' +
        pct +
        "%;background:" +
        barColor +
        ';transition:width 0.5s"></div>';
      html += "</div>";
      html +=
        '<div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text3)">';
      html +=
        '<span>Łączna siła: <strong id="monstrum-group-strength-val" style="color:var(--text2)">' +
        groupStrength.toLocaleString() +
        "</strong></span>";
      html +=
        '<span>Potrzeba: <strong style="color:#e04a4a">' +
        cd.monster.strength.toLocaleString() +
        "</strong></span>";
      html += "</div></div>";

      html += '<div style="margin-top:12px">';
      html +=
        '<div style="font-size:0.84rem;color:var(--text3);margin-bottom:8px">Grupa śmiałków (<span id="monstrum-participant-count">' +
        (cd.participants || []).length +
        "</span> os.):</div>";
      if ((cd.participants || []).length === 0) {
        html +=
          '<div style="color:var(--text3);font-size:0.82rem;font-style:italic">Nikt jeszcze nie dołączył...</div>';
      } else {
        html +=
          '<table style="width:100%;border-collapse:collapse;font-size:0.83rem">';
        html += "<thead><tr>";
        html +=
          '<th style="text-align:left;padding:3px 8px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">Postać</th>';
        html +=
          '<th style="text-align:right;padding:3px 8px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)">Poz.</th>';
        html +=
          '<th style="text-align:right;padding:3px 8px;color:var(--text3);font-weight:normal;border-bottom:1px solid var(--border)" title="Obrażenia + Obrona">Siła</th>';
        html += "</tr></thead><tbody>";
        for (var pi = 0; pi < cd.participants.length; pi++) {
          var p = cd.participants[pi];
          var isMe = p.userId === myUserId;
          html += '<tr style="border-bottom:1px solid var(--border2)">';
          html +=
            '<td style="padding:4px 8px;color:' +
            (isMe ? "var(--gold)" : "var(--text)") +
            '">' +
            esc(p.charName) +
            (isMe
              ? ' <span style="font-size:0.72rem;color:var(--text3)">(ty)</span>'
              : "") +
            "</td>";
          html +=
            '<td style="padding:4px 8px;text-align:right;color:var(--text2)">' +
            (p.level || 1) +
            "</td>";
          html +=
            '<td style="padding:4px 8px;text-align:right;color:var(--text3)">' +
            (p.strength || 0) +
            "</td>";
          html += "</tr>";
        }
        html += "</tbody></table>";
      }
      html += "</div>";
    } else {
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:10px">Spokój... na razie.</div>';
      html +=
        '<div style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:10px 14px;margin-bottom:14px;font-size:0.81rem">';
      html +=
        '<div style="color:var(--text2);font-weight:600;margin-bottom:5px">Harmonogram Monstrum</div>';
      html +=
        '<div style="color:var(--text3);margin-bottom:4px">Walki co 3 godziny: <span style="color:var(--text)">01:00 · 04:00 · 07:00 · 10:00 · 13:00 · 16:00 · 19:00 · 22:00</span></div>';
      html +=
        '<div style="color:var(--text3);margin-bottom:4px">Zapisy otwierają się <strong style="color:var(--gold2)">20 minut przed</strong> każdą walką.</div>';
      html +=
        '<div style="color:var(--text3);font-size:0.79rem">✦ Walki o 07:00, 10:00, 13:00, 16:00, 19:00 i 22:00 pokrywają się z wojnami obozów.</div>';
      html += "</div>";
      if (cd.nextSpawnAt) {
        var spawnMs = cd.nextSpawnAt - now;
        var spawnD = new Date(cd.nextSpawnAt);
        var spawnHHMM =
          String(spawnD.getHours()).padStart(2, "0") +
          ":" +
          String(spawnD.getMinutes()).padStart(2, "0");
        var fightD2 = new Date(cd.nextSpawnAt + 20 * 60 * 1000);
        var fightHHMM2 =
          String(fightD2.getHours()).padStart(2, "0") +
          ":" +
          String(fightD2.getMinutes()).padStart(2, "0");
        if (spawnMs > 0) {
          html +=
            '<div style="margin-bottom:4px;font-size:0.83rem;color:var(--text3)">Zapisy otworzą się o <strong style="color:var(--gold2)">' +
            spawnHHMM +
            '</strong> — za: <span id="monstrum-spawn-countdown" style="font-family:\'Cinzel\',serif;color:var(--gold);font-weight:700">' +
            App._monstrumFmtCountdown(spawnMs) +
            "</span></div>";
          html +=
            '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:14px">Walka o <strong style="color:#e04a4a">' +
            fightHHMM2 +
            "</strong></div>";
        } else {
          html +=
            '<div style="font-size:0.84rem;color:var(--gold);margin-bottom:14px">Zapisy lada chwila...</div>';
        }
      }
      if (cd.lastResult) {
        var lr = cd.lastResult;
        var lrColor = lr.won ? "var(--green2)" : "#e04a4a";
        var lrIcon = lr.won ? "✓" : "✗";
        html +=
          '<div style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:10px 12px;margin-top:4px">';
        html +=
          '<div style="font-size:0.78rem;color:var(--text3);margin-bottom:4px">Ostatnia walka:</div>';
        html +=
          '<div style="font-size:0.87rem;color:var(--text);margin-bottom:4px">' +
          esc(lr.monster ? lr.monster.name : "?") +
          "</div>";
        html +=
          '<div style="font-size:0.82rem;display:flex;gap:14px;flex-wrap:wrap">';
        html +=
          '<span style="color:' +
          lrColor +
          '">' +
          lrIcon +
          " " +
          (lr.won ? "Wygrana" : "Przegrana") +
          "</span>";
        html +=
          '<span style="color:var(--text3)">Siła grupy: ' +
          (lr.groupStrength || 0).toLocaleString() +
          "</span>";
        html +=
          '<span style="color:var(--text3)">Gracze: ' +
          (lr.participantCount || 0) +
          "</span>";
        html += "</div></div>";
      }
    }

    html += "</div></div>";
    container.innerHTML = html;
  };

  App.campJoinFight = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/monstrum/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state.monstrumData = data.state;
      App._refreshMonstrumTab();
      App.showNotification("Dołączyłeś do grupy!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App._showMonstrumRewardPopup = function (data) {
    var ITEM_NAMES = App._MONSTRUM_ITEM_NAMES;
    var overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px";
    var box = document.createElement("div");
    box.style.cssText =
      "background:var(--panel);border:1px solid var(--border);border-radius:6px;max-width:360px;width:100%;padding:22px 24px;text-align:center";
    if (data.won) {
      var items = (data.rewards && data.rewards.items) || [];
      var itemsHtml = items
        .map(function (id) {
          return ITEM_NAMES[id] || id;
        })
        .join(", ");
      box.innerHTML =
        "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:1.1rem;margin-bottom:12px\">⚔ Zwycięstwo!</div>" +
        '<div style="color:var(--text2);font-size:0.9rem;margin-bottom:16px">Twoja grupa pokonała <strong>' +
        esc(data.monsterName) +
        "</strong>!</div>" +
        '<div style="background:var(--bg3);border-radius:4px;padding:12px;text-align:left;margin-bottom:16px;font-size:0.85rem">' +
        '<div style="color:var(--text3);margin-bottom:6px">Nagrody:</div>' +
        '<div style="color:var(--text2);line-height:1.9">' +
        "💰 +" +
        (data.rewards ? data.rewards.gold : 0) +
        " złota<br>" +
        "✨ +" +
        (data.rewards ? data.rewards.exp : 0) +
        " EXP<br>" +
        "⭐ +1 Reputacja<br>" +
        "🎒 " +
        esc(itemsHtml) +
        "</div></div>" +
        '<button class="btn btn-primary btn-sm" onclick="this.closest(\'div[style*=fixed]\').remove()">OK</button>';
    } else {
      box.innerHTML =
        "<div style=\"font-family:'Cinzel',serif;color:#e04a4a;font-size:1.1rem;margin-bottom:12px\">💀 Porażka</div>" +
        '<div style="color:var(--text2);font-size:0.9rem;margin-bottom:16px">Wasza grupa poległa w walce z <strong>' +
        esc(data.monsterName) +
        "</strong>.</div>" +
        '<div style="color:var(--text3);font-size:0.83rem;margin-bottom:16px">Żadnych nagród. Następny potwór pojawi się za 2 godziny.</div>' +
        '<button class="btn btn-secondary btn-sm" onclick="this.closest(\'div[style*=fixed]\').remove()">Zamknij</button>';
    }
    overlay.appendChild(box);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
  };
  App._showMonstrumRewardPopup._c9 = "v1k";

  App.initKronika = function () {
    try {
      const hidden = localStorage.getItem("kronika_hidden") === "1";
      const body = document.getElementById("world-feed-body");
      const btn = document.getElementById("kronika-toggle-btn");
      if (hidden && body && btn) {
        body.style.display = "none";
        btn.textContent = "Pokaż";
      }
    } catch (e) {}
    App._renderKronikaFilterPanel();
  };

  var WAR_STYLE_NAMES = {
    fast: "Szybki",
    defensive: "Obronny",
    balanced: "Zbalansowany",
  };
  var WAR_STYLE_DESC = {
    fast: "Szybki vs Obronny: +25% siły dla Szybkiego",
    defensive: "Obronny vs Zbalansowany: +25% siły dla Obronnego",
    balanced: "Zbalansowany vs Szybki: +25% siły dla Zbalansowanego",
  };
  var WAR_TYPE_LABEL = { ustawka: "Ustawka", napad: "Napad" };
  var WAR_TYPE_COLOR = { ustawka: "#4ab04a", napad: "#e04a4a" };
  var CAMP_NAMES_WAR = {
    swamp: "Obóz na Bagnie",
    old: "Stary Obóz",
    new: "Nowy Obóz",
  };

  App._fetchAndRenderWarTab = async function () {
    var container = document.getElementById("camp-tab-inner");
    if (!container) return;
    if (App.state.campTab !== "war") return;
    if (App.state._warFetchInProgress) return;
    if (
      App.state.warData &&
      App.state._warDataTs &&
      Date.now() - App.state._warDataTs < 4000
    ) {
      App._renderWarTabContent(container, App.state.warData);
      return;
    }
    App.state._warFetchInProgress = true;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/war/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) {
        App.state._warFetchInProgress = false;
        if (res.status === 429 && App.state.warData)
          App._renderWarTabContent(container, App.state.warData);
        return;
      }
      var data = await res.json();
      if (App.state.campTab !== "war") {
        App.state._warFetchInProgress = false;
        return;
      }
      App.state.warData = data;
      App.state._warDataTs = Date.now();
      App._checkAndShowWarJoinAlert(data.wars || []);
      App._renderWarTabContent(container, data);
    } catch (e) {
    } finally {
      App.state._warFetchInProgress = false;
    }
  };

  App._renderWarTabContent = function (container, data) {
    if (App.state._warCountdownInterval) {
      clearInterval(App.state._warCountdownInterval);
      App.state._warCountdownInterval = null;
    }
    var char = App.state.character;
    var myCampId = App.state.myCampId;
    var campData = App.state.campData;
    var myCamp = campData && campData[myCampId];
    var isCommander =
      myCamp &&
      myCamp.commander &&
      char &&
      myCamp.commander.userId === char.userId;
    var myUserId = char && char.userId;
    var now = Date.now();

    var wars = (data && data.wars) || [];
    var history = (data && data.history) || [];
    var wins = (data && data.wins) || 0;
    var losses = (data && data.losses) || 0;
    var localCd = (data && data.localCooldownUntil) || 0;
    var pairCds = (data && data.pairCooldowns) || {};

    if (data && data.serverNow) {
      var _warTsOff = data.serverNow - Date.now();
      if (localCd) localCd -= _warTsOff;
      for (var _pck in pairCds) {
        if (pairCds[_pck]) pairCds[_pck] -= _warTsOff;
      }
      for (var _wi = 0; _wi < wars.length; _wi++) {
        if (wars[_wi].countdownEndsAt) wars[_wi].countdownEndsAt -= _warTsOff;
        if (wars[_wi].gatheringEndsAt) wars[_wi].gatheringEndsAt -= _warTsOff;
      }
    }

    var html = "";

    for (var wi = 0; wi < wars.length; wi++) {
      html += App._renderSingleWar(
        wars[wi],
        isCommander,
        myUserId,
        myCampId,
        now,
      );
    }

    html += '<div class="panel-box"><div class="panel-box-body">';
    html +=
      "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.95rem;margin-bottom:12px\">⚔ Statystyki</div>";
    html +=
      '<div style="display:flex;gap:20px;margin-bottom:14px;font-size:0.85rem">';
    html +=
      '<span style="color:var(--text3)">Wygrane: <strong style="color:#4ab04a">' +
      wins +
      "</strong></span>";
    html +=
      '<span style="color:var(--text3)">Przegrane: <strong style="color:#e05555">' +
      losses +
      "</strong></span>";
    html += "</div>";

    var lbr = App.state.lastBattleResult;
    if (lbr) {
      html += App._renderBattleReport({
        rounds: lbr.rounds || [],
        warType: lbr.warType,
        attackerCampName: lbr.attackerCampName,
        defenderCampName: lbr.defenderCampName,
        winnerCampName: lbr.winnerCampName,
        loserCampName: lbr.loserCampName,
        attackerCount: lbr.attackerCount,
        defenderCount: lbr.defenderCount,
        endedAt: lbr.endedAt,
        isMyWin: lbr.isWinner,
      });
      html +=
        '<div style="text-align:right;margin-top:6px;margin-bottom:16px"><button class="btn btn-secondary btn-sm" onclick="App.state.lastBattleResult=null;App._fetchAndRenderWarTab()" style="font-size:0.78rem;padding:3px 10px">Zamknij</button></div>';
    }

    if (wars.length === 0) {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem;margin-bottom:10px">Brak aktywnych wojen. Kolejna wojna zostanie ogłoszona automatycznie o pełnej godzinie.</div>';
    }
    html +=
      '<div style="background:rgba(74,176,74,0.06);border:1px solid rgba(74,176,74,0.2);border-radius:4px;padding:8px 12px;font-size:0.8rem;color:var(--text3);margin-top:6px">';
    html +=
      '<div style="margin-bottom:4px;color:var(--text2)">Harmonogram automatycznych wojen (czas polski):</div>';
    html +=
      "<div>07:00 Nowy vs Bagno &nbsp;·&nbsp; 10:00 Nowy vs Stary &nbsp;·&nbsp; 13:00 Bagno vs Stary</div>";
    html +=
      "<div>16:00 Nowy vs Bagno &nbsp;·&nbsp; 19:00 Nowy vs Stary &nbsp;·&nbsp; 22:00 Bagno vs Stary</div>";
    html += "</div>";

    html += "</div></div>";

    html += App._renderWarHistorySection(history, myCampId);

    container.innerHTML = html;

    var timedWars = wars.filter(function (w) {
      return (
        (w.status === "countdown" && w.countdownEndsAt) ||
        (w.status === "active" && w.gatheringEndsAt)
      );
    });
    if (timedWars.length > 0) {
      App.state._warCountdownInterval = setInterval(function () {
        if (App.state.campTab !== "war") {
          clearInterval(App.state._warCountdownInterval);
          App.state._warCountdownInterval = null;
          return;
        }
        var allDone = true;
        for (var ci = 0; ci < timedWars.length; ci++) {
          var cw = timedWars[ci];
          if (cw.status === "countdown" && cw.countdownEndsAt) {
            var el = document.getElementById("war-countdown-timer-" + cw.id);
            if (el) {
              var rem = Math.max(0, cw.countdownEndsAt - Date.now());
              el.textContent = App._warFmtCountdown(rem);
              if (rem > 0) allDone = false;
            }
          } else if (cw.status === "active" && cw.gatheringEndsAt) {
            var el2 = document.getElementById("war-gathering-timer-" + cw.id);
            if (el2) {
              var rem2 = Math.max(0, cw.gatheringEndsAt - Date.now());
              el2.textContent = App._warFmtCountdown(rem2);
              if (rem2 > 0) allDone = false;
            }
          }
        }
        if (allDone) {
          clearInterval(App.state._warCountdownInterval);
          App.state._warCountdownInterval = null;
        }
      }, 1000);
    }
  };

  App._renderSingleWar = function (war, isCommander, myUserId, myCampId, now) {
    var iAmAttacker = war.iAmAttacker;
    var mySideName = iAmAttacker ? war.attackerCampName : war.defenderCampName;
    var enemySideName = iAmAttacker
      ? war.defenderCampName
      : war.attackerCampName;
    var myPlayers = iAmAttacker ? war.attackerPlayers : war.defenderPlayers;
    var enemyPlayers = iAmAttacker ? war.defenderPlayers : war.attackerPlayers;
    var minPlayers = war.minPlayers || (war.type === "napad" ? 5 : 25);
    var WAR_STYLES = ["fast", "defensive", "balanced"];

    var html = '<div class="panel-box"><div class="panel-box-body">';

    var typeLabel = WAR_TYPE_LABEL[war.type] || war.type || "?";
    var typeColor = WAR_TYPE_COLOR[war.type] || "var(--gold)";
    html +=
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">';
    html +=
      "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.92rem\">⚔ " +
      esc(war.attackerCampName) +
      " vs " +
      esc(war.defenderCampName) +
      "</div>";
    html +=
      '<span style="font-size:0.74rem;font-weight:700;color:' +
      typeColor +
      ";background:rgba(0,0,0,0.25);border:1px solid " +
      typeColor +
      ';border-radius:3px;padding:1px 7px">' +
      esc(typeLabel) +
      "</span>";
    html += "</div>";

    if (war.status === "countdown" && war.countdownEndsAt) {
      var rem = Math.max(0, war.countdownEndsAt - now);
      html +=
        '<div style="background:rgba(224,74,74,0.1);border:1px solid rgba(224,74,74,0.3);border-radius:4px;padding:10px 14px;margin-bottom:12px;text-align:center">';
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:2px">Bitwa za:</div>';
      html +=
        '<div id="war-countdown-timer-' +
        esc(war.id) +
        '" style="font-size:1.3rem;color:#e04a4a;font-family:\'Cinzel\',serif;font-weight:600">' +
        App._warFmtCountdown(rem) +
        "</div>";
      html += "</div>";
    } else if (war.status === "active") {
      if (war.gatheringEndsAt) {
        var gathRem = Math.max(0, war.gatheringEndsAt - now);
        html +=
          '<div style="background:rgba(224,184,75,0.08);border:1px solid rgba(224,184,75,0.3);border-radius:4px;padding:10px 14px;margin-bottom:12px;text-align:center">';
        html +=
          '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:2px">Koniec rekrutacji za:</div>';
        html +=
          '<div id="war-gathering-timer-' +
          esc(war.id) +
          '" style="font-size:1.3rem;color:#e0b84b;font-family:\'Cinzel\',serif;font-weight:600">' +
          App._warFmtCountdown(gathRem) +
          "</div>";
        html += "</div>";
      }
      if (war.type === "napad") {
        html +=
          '<div style="color:#e0b84b;font-size:0.84rem;margin-bottom:10px">Napad — atakujący zbierają siły. Min. 5 potwierdzonych, by bitwa się rozpoczęła.</div>';
      } else {
        html +=
          '<div style="color:var(--text2);font-size:0.83rem;margin-bottom:10px">';
        html +=
          "Gdy obie strony potwierdzą po <strong>25 wojowników</strong> — startuje Ustawka.<br>";
        html +=
          "Jeśli czas minie i tylko atakujący mają <strong>min. 5</strong> — odpala się Napad (obrońcy nie walczą).<br>";
        html += "Jeśli atakujący mają mniej niż 5 — wojna wygasa bez bitwy.";
        html += "</div>";
      }
    }

    var aPct = Math.min(
      100,
      Math.round((war.attackerConfirmedCount / minPlayers) * 100),
    );

    html += '<div style="margin-bottom:12px">';
    html +=
      '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:4px">' +
      esc(war.attackerCampName) +
      ': <span style="color:var(--text)">' +
      war.attackerPlayers.length +
      " dołączyło, " +
      war.attackerConfirmedCount +
      " potwierdziło</span></div>";
    html +=
      '<div style="background:var(--panel2);border-radius:3px;height:6px;margin-bottom:4px"><div style="background:' +
      (aPct >= 100 ? "#4ab04a" : "var(--gold)") +
      ";height:6px;border-radius:3px;width:" +
      aPct +
      '%"></div></div>';
    if (war.type !== "napad") {
      var dPct = Math.min(
        100,
        Math.round((war.defenderConfirmedCount / minPlayers) * 100),
      );
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:4px">' +
        esc(war.defenderCampName) +
        ': <span style="color:var(--text)">' +
        war.defenderPlayers.length +
        " dołączyło, " +
        war.defenderConfirmedCount +
        " potwierdziło</span></div>";
      html +=
        '<div style="background:var(--panel2);border-radius:3px;height:6px;margin-bottom:4px"><div style="background:' +
        (dPct >= 100 ? "#4ab04a" : "var(--gold)") +
        ";height:6px;border-radius:3px;width:" +
        dPct +
        '%"></div></div>';
    }
    html += "</div>";

    var canJoin = iAmAttacker || war.type !== "napad";
    if (canJoin) {
      if (!war.iAmJoined) {
        html +=
          '<button class="btn btn-primary btn-sm" onclick="App.warJoin(\'' +
          esc(war.id) +
          '\')" style="font-size:0.83rem;margin-bottom:12px">Dołącz do walki</button>';
      } else if (!war.myConfirmed || !war.myStyle) {
        var stylePrompt2 =
          war.myConfirmed && !war.myStyle
            ? "Styl nie został zapisany — wybierz ponownie:"
            : "Dołączyłeś. Wybierz styl walki:";
        html +=
          '<div style="color:var(--text2);font-size:0.84rem;margin-bottom:8px">' +
          stylePrompt2 +
          "</div>";
        html +=
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">';
        for (var si = 0; si < WAR_STYLES.length; si++) {
          var sKey = WAR_STYLES[si];
          html +=
            '<button class="btn btn-secondary btn-sm" onclick="App.warSetStyle(\'' +
            esc(war.id) +
            "','" +
            sKey +
            '\')" style="font-size:0.82rem;padding:5px 12px" title="' +
            esc(WAR_STYLE_DESC[sKey]) +
            '">' +
            esc(WAR_STYLE_NAMES[sKey]) +
            "</button>";
        }
        html += "</div>";
      } else {
        html +=
          '<div style="color:#4ab04a;font-size:0.84rem;margin-bottom:12px">✓ Potwierdzono. Twój styl: <strong>' +
          esc(WAR_STYLE_NAMES[war.myStyle] || war.myStyle) +
          "</strong></div>";
      }
    } else {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem;margin-bottom:12px">Napad wroga — twój obóz nie uczestniczy w tej walce.</div>';
    }

    if (myPlayers.length > 0) {
      html += '<div style="margin-bottom:10px">';
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:4px">Twoja strona (' +
        esc(mySideName) +
        "):</div>";
      html += '<div style="display:flex;flex-wrap:wrap;gap:4px">';
      for (var pi = 0; pi < myPlayers.length; pi++) {
        var p = myPlayers[pi];
        var badgeColor = p.confirmed ? "#4ab04a" : "var(--text3)";
        var strBadge =
          p.strength != null
            ? ' <span style="color:#e0b84b;font-size:0.72rem" title="Moc postaci: 2×atak + obrona">⚡' +
              p.strength +
              "</span>"
            : "";
        html +=
          '<span style="font-size:0.78rem;background:var(--panel2);border:1px solid var(--border);border-radius:3px;padding:2px 7px;color:' +
          badgeColor +
          '">' +
          esc(p.charName) +
          strBadge +
          (p.confirmed ? " ✓" : "") +
          "</span>";
      }
      html += "</div></div>";
    }

    if (enemyPlayers.length > 0 && war.type !== "napad") {
      html += '<div style="margin-bottom:10px">';
      html +=
        '<div style="font-size:0.82rem;color:var(--text3);margin-bottom:4px">Wrogowie (' +
        esc(enemySideName) +
        "):</div>";
      html += '<div style="display:flex;flex-wrap:wrap;gap:4px">';
      for (var ei = 0; ei < enemyPlayers.length; ei++) {
        var ep = enemyPlayers[ei];
        var epStrBadge =
          ep.strength != null
            ? ' <span style="color:#e0b84b;font-size:0.72rem">⚡' +
              ep.strength +
              "</span>"
            : "";
        html +=
          '<span style="font-size:0.78rem;background:var(--panel2);border:1px solid var(--border);border-radius:3px;padding:2px 7px;color:var(--text3)">' +
          esc(ep.charName) +
          epStrBadge +
          (ep.confirmed ? " ✓" : "") +
          "</span>";
      }
      html += "</div></div>";
    }

    if (isCommander) {
      html +=
        '<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border2)">';
      html +=
        '<button class="btn btn-secondary btn-sm" onclick="App.warConfirmEnd(\'' +
        esc(war.id) +
        '\')" style="font-size:0.8rem;color:#e0b84b">Zakończ wojnę</button>';
      html += "</div>";
    }

    html += "</div></div>";
    return html;
  };

  App._warFmtCountdown = function (ms) {
    if (ms <= 0) return "00:00";
    var totalSecs = Math.ceil(ms / 1000);
    var h = Math.floor(totalSecs / 3600);
    var m = Math.floor((totalSecs % 3600) / 60);
    var s = totalSecs % 60;
    if (h > 0)
      return h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  };

  App._renderBattleReport = function (opts) {
    var rounds = opts.rounds || [];
    var aCampName = opts.attackerCampName || "?";
    var dCampName = opts.defenderCampName || "?";
    var winnerName = opts.winnerCampName || "?";
    var aCount = opts.attackerCount || 0;
    var dCount = opts.defenderCount || 0;
    var isMyWin =
      opts.isMyWin === true ? true : opts.isMyWin === false ? false : null;
    var endedAtStr = opts.endedAt
      ? new Date(opts.endedAt).toLocaleString("pl-PL")
      : null;
    var borderColor =
      isMyWin === true
        ? "#4ab04a"
        : isMyWin === false
          ? "#c0484a"
          : "var(--border)";
    var headerBg =
      isMyWin === true
        ? "rgba(74,176,74,0.1)"
        : isMyWin === false
          ? "rgba(192,72,74,0.1)"
          : "rgba(0,0,0,0.12)";

    var aRoundWins = 0,
      dRoundWins = 0,
      styleBonusCount = 0;
    var aBaseSum = 0,
      aBaseN = 0,
      dBaseSum = 0,
      dBaseN = 0;
    var hasNewFormat = rounds.length > 0 && rounds[0].attackerBase != null;
    var hasWaves = rounds.length > 0 && rounds[0].wave != null;

    for (var ri = 0; ri < rounds.length; ri++) {
      var r = rounds[ri];
      if (r.winner === "attacker") aRoundWins++;
      else dRoundWins++;
      if (r.styleBonus) styleBonusCount++;
      if (r.attackerBase != null) {
        aBaseSum += r.attackerBase;
        aBaseN++;
      } else if (r.attackerStrength != null) {
        aBaseSum += r.attackerStrength;
        aBaseN++;
      }
      if (r.defenderBase != null) {
        dBaseSum += r.defenderBase;
        dBaseN++;
      } else if (r.defenderStrength != null) {
        dBaseSum += r.defenderStrength;
        dBaseN++;
      }
    }
    var aAvgBase = aBaseN > 0 ? Math.round(aBaseSum / aBaseN) : null;
    var dAvgBase = dBaseN > 0 ? Math.round(dBaseSum / dBaseN) : null;

    var html =
      '<div style="border:1px solid ' +
      borderColor +
      ';border-radius:6px;overflow:hidden;font-size:0.8rem">';

    html +=
      '<div style="background:' +
      headerBg +
      ';padding:10px 14px;border-bottom:1px solid var(--border2)">';
    html +=
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:6px">';
    html += "<div>";
    html +=
      "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.88rem;font-weight:600;margin-bottom:5px\">⚔ " +
      esc(aCampName) +
      " vs " +
      esc(dCampName) +
      "</div>";
    html +=
      '<div style="color:#e0b84b;font-size:0.82rem">🏆 Zwycięzca: <strong>' +
      esc(winnerName) +
      "</strong></div>";
    html += "</div>";
    html += '<div style="text-align:right">';
    if (endedAtStr)
      html +=
        '<div style="color:var(--text3);font-size:0.73rem;margin-bottom:3px">' +
        esc(endedAtStr) +
        "</div>";
    if (isMyWin === true)
      html +=
        "<div style=\"color:#4ab04a;font-weight:700;font-family:'Cinzel',serif;font-size:0.82rem;letter-spacing:0.05em\">✓ WYGRANA</div>";
    else if (isMyWin === false)
      html +=
        "<div style=\"color:#e05555;font-weight:700;font-family:'Cinzel',serif;font-size:0.82rem;letter-spacing:0.05em\">✗ PORAŻKA</div>";
    html += "</div>";
    html += "</div>";
    html += "</div>";

    html +=
      '<div style="display:flex;flex-wrap:wrap;border-bottom:1px solid var(--border2)">';

    html +=
      '<div style="flex:1;min-width:150px;padding:8px 14px;border-right:1px solid var(--border2)">';
    html +=
      '<div style="color:var(--text3);font-size:0.7rem;margin-bottom:5px;text-transform:uppercase;letter-spacing:0.05em">Atakujący — ' +
      esc(aCampName) +
      "</div>";
    html += '<div style="display:flex;gap:14px;flex-wrap:wrap">';
    html +=
      '<div><div style="font-size:0.68rem;color:var(--text3)">Wojownicy</div><div style="color:var(--text);font-weight:600;font-size:0.9rem">' +
      aCount +
      "</div></div>";
    html +=
      '<div><div style="font-size:0.68rem;color:var(--text3)">Walki wygrane</div><div style="font-weight:600;font-size:0.9rem;color:' +
      (aRoundWins >= dRoundWins ? "#4ab04a" : "#e05555") +
      '">' +
      aRoundWins +
      "</div></div>";
    if (aAvgBase !== null)
      html +=
        '<div><div style="font-size:0.68rem;color:var(--text3)">Śr. baza</div><div style="color:#e0b84b;font-size:0.9rem" title="Średnia MOC_POSTACI = 2×atak+obrona">⚡' +
        aAvgBase +
        "</div></div>";
    html += "</div></div>";

    html += '<div style="flex:1;min-width:150px;padding:8px 14px">';
    html +=
      '<div style="color:var(--text3);font-size:0.7rem;margin-bottom:5px;text-transform:uppercase;letter-spacing:0.05em">Obrońca — ' +
      esc(dCampName) +
      "</div>";
    html += '<div style="display:flex;gap:14px;flex-wrap:wrap">';
    html +=
      '<div><div style="font-size:0.68rem;color:var(--text3)">Wojownicy</div><div style="color:var(--text);font-weight:600;font-size:0.9rem">' +
      dCount +
      "</div></div>";
    html +=
      '<div><div style="font-size:0.68rem;color:var(--text3)">Walki wygrane</div><div style="font-weight:600;font-size:0.9rem;color:' +
      (dRoundWins > aRoundWins ? "#4ab04a" : "#e05555") +
      '">' +
      dRoundWins +
      "</div></div>";
    if (dAvgBase !== null)
      html +=
        '<div><div style="font-size:0.68rem;color:var(--text3)">Śr. baza</div><div style="color:#e0b84b;font-size:0.9rem" title="Średnia MOC_POSTACI = 2×atak+obrona">⚡' +
        dAvgBase +
        "</div></div>";
    html += "</div></div>";

    html += "</div>";

    if (styleBonusCount > 0) {
      var ovTxt =
        styleBonusCount === 1
          ? "starcie rozstrzygnięto"
          : "starć rozstrzygnięto";
      html +=
        '<div style="padding:5px 14px;background:rgba(224,184,75,0.07);border-bottom:1px solid var(--border2);font-size:0.74rem;color:#c8a83c">⚔ ' +
        styleBonusCount +
        " " +
        ovTxt +
        " z bonusem KPN (×1.25)</div>";
    }
    if (opts.warType === "napad") {
      html +=
        '<div style="padding:5px 14px;background:rgba(224,74,74,0.07);border-bottom:1px solid var(--border2);font-size:0.74rem;color:#e04a4a">⚔ Napad — atakujący wygrał bez obrony przeciwnika</div>';
    }

    if (rounds.length === 0) {
      html +=
        '<div style="padding:10px 14px;color:var(--text3);font-size:0.79rem">Brak szczegółów walk dla tego starcia.</div>';
    } else {
      html += '<div style="overflow-x:auto">';
      if (hasNewFormat) {
        html +=
          '<table style="width:100%;border-collapse:collapse;font-size:0.75rem;min-width:540px">';
        html += '<thead><tr style="background:rgba(0,0,0,0.22)">';
        var _hdrs = [
          "#",
          "Atakujący",
          "Obrońca",
          "→Eff.A",
          "→Eff.D",
          "KPN",
          "+Zmęcz",
          "Zwycięzca",
        ];
        var _hals = [
          "center",
          "left",
          "left",
          "center",
          "center",
          "center",
          "center",
          "center",
        ];
        for (var _hi = 0; _hi < _hdrs.length; _hi++) {
          html +=
            '<th style="padding:4px 5px;color:var(--text3);font-weight:500;text-align:' +
            _hals[_hi] +
            ';border-bottom:1px solid var(--border);white-space:nowrap">' +
            _hdrs[_hi] +
            "</th>";
        }
        html += "</tr></thead><tbody>";

        var curWave = null;
        for (var ri2 = 0; ri2 < rounds.length; ri2++) {
          var rnd = rounds[ri2];
          var aWon = rnd.winner === "attacker";

          if (hasWaves && rnd.wave != null && rnd.wave !== curWave) {
            curWave = rnd.wave;
            html +=
              '<tr><td colspan="8" style="padding:2px 8px;background:rgba(0,0,0,0.28);color:var(--text3);font-size:0.7rem;font-style:italic;border-bottom:1px solid var(--border2)">— Fala ' +
              curWave +
              " —</td></tr>";
          }

          var aBase = rnd.attackerBase != null ? rnd.attackerBase : "?";
          var aWsp = rnd.attackerWsp != null ? rnd.attackerWsp : 1;
          var aFat = rnd.attackerFatigue || 0;
          var aEff =
            rnd.attackerEffective != null ? rnd.attackerEffective : "?";
          var dBase = rnd.defenderBase != null ? rnd.defenderBase : "?";
          var dWsp = rnd.defenderWsp != null ? rnd.defenderWsp : 1;
          var dFat = rnd.defenderFatigue || 0;
          var dEff =
            rnd.defenderEffective != null ? rnd.defenderEffective : "?";
          var aStyleStr =
            WAR_STYLE_NAMES[rnd.attackerStyle] || rnd.attackerStyle || "?";
          var dStyleStr =
            WAR_STYLE_NAMES[rnd.defenderStyle] || rnd.defenderStyle || "?";

          var aFormula =
            '<div style="font-size:0.65rem;color:var(--text3);white-space:nowrap;margin-top:1px">';
          aFormula += "⚡" + aBase;
          aFormula +=
            ' <span style="color:' +
            (aWsp > 1 ? "#e0b84b" : "var(--text3)") +
            '">×' +
            aWsp.toFixed(2) +
            "</span>";
          if (aFat > 0)
            aFormula += ' <span style="color:#e05555">−' + aFat + "</span>";
          aFormula += "</div>";

          var dFormula =
            '<div style="font-size:0.65rem;color:var(--text3);white-space:nowrap;margin-top:1px">';
          dFormula += "⚡" + dBase;
          dFormula +=
            ' <span style="color:' +
            (dWsp > 1 ? "#e0b84b" : "var(--text3)") +
            '">×' +
            dWsp.toFixed(2) +
            "</span>";
          if (dFat > 0)
            dFormula += ' <span style="color:#e05555">−' + dFat + "</span>";
          dFormula += "</div>";

          var kpnLabel = "—";
          if (aWsp > 1 && dWsp <= 1)
            kpnLabel = '<span style="color:#e0b84b">A ×1.25</span>';
          else if (dWsp > 1 && aWsp <= 1)
            kpnLabel = '<span style="color:#e0b84b">O ×1.25</span>';
          else if (aWsp > 1 && dWsp > 1)
            kpnLabel = '<span style="color:#e0b84b">Obaj</span>';

          var fatigueDelta = rnd.fatigueDelta != null ? rnd.fatigueDelta : "—";
          var rowBg = ri2 % 2 === 0 ? "transparent" : "rgba(255,255,255,0.025)";

          html +=
            '<tr style="background:' +
            rowBg +
            ';border-bottom:1px solid var(--border2)">';
          html +=
            '<td style="padding:3px 5px;color:var(--text3);text-align:center">' +
            (ri2 + 1) +
            "</td>";
          html +=
            '<td style="padding:3px 5px"><div style="color:' +
            (aWon ? "#4ab04a" : "var(--text3)") +
            ";font-weight:" +
            (aWon ? "600" : "normal") +
            '">' +
            esc(rnd.attackerName || "?") +
            '<span style="color:var(--text3);font-size:0.65rem"> [' +
            esc(aStyleStr) +
            "]</span></div>" +
            aFormula +
            "</td>";
          html +=
            '<td style="padding:3px 5px"><div style="color:' +
            (!aWon ? "#4ab04a" : "var(--text3)") +
            ";font-weight:" +
            (!aWon ? "600" : "normal") +
            '">' +
            esc(rnd.defenderName || "?") +
            '<span style="color:var(--text3);font-size:0.65rem"> [' +
            esc(dStyleStr) +
            "]</span></div>" +
            dFormula +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;font-weight:600;color:' +
            (aWon ? "#4ab04a" : "var(--text3)") +
            '">' +
            aEff +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;font-weight:600;color:' +
            (!aWon ? "#4ab04a" : "var(--text3)") +
            '">' +
            dEff +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;font-size:0.73rem">' +
            kpnLabel +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:' +
            (fatigueDelta > 0 ? "#c8603a" : "var(--text3)") +
            ';font-size:0.78rem">' +
            (fatigueDelta > 0 ? "+" + fatigueDelta : fatigueDelta) +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:#4ab04a;font-weight:600">' +
            esc(aWon ? rnd.attackerName || "?" : rnd.defenderName || "?") +
            "</td>";
          html += "</tr>";
        }
        html += "</tbody></table>";
      } else {
        html +=
          '<table style="width:100%;border-collapse:collapse;font-size:0.76rem;min-width:480px">';
        html += '<thead><tr style="background:rgba(0,0,0,0.22)">';
        var _hdrO = [
          "#",
          "Atakujący",
          "⚡Siła",
          "Styl",
          "Obrońca",
          "⚡Siła",
          "Styl",
          "Zwycięzca",
        ];
        var _halO = [
          "center",
          "left",
          "center",
          "center",
          "left",
          "center",
          "center",
          "center",
        ];
        for (var _hio = 0; _hio < _hdrO.length; _hio++) {
          html +=
            '<th style="padding:4px 5px;color:var(--text3);font-weight:500;text-align:' +
            _halO[_hio] +
            ';border-bottom:1px solid var(--border);white-space:nowrap">' +
            _hdrO[_hio] +
            "</th>";
        }
        html += "</tr></thead><tbody>";
        var curWaveO = null;
        for (var rio = 0; rio < rounds.length; rio++) {
          var rndo = rounds[rio];
          var aWonO = rndo.winner === "attacker";
          if (hasWaves && rndo.wave != null && rndo.wave !== curWaveO) {
            curWaveO = rndo.wave;
            html +=
              '<tr><td colspan="8" style="padding:2px 8px;background:rgba(0,0,0,0.28);color:var(--text3);font-size:0.7rem;font-style:italic;border-bottom:1px solid var(--border2)">— Fala ' +
              curWaveO +
              " —</td></tr>";
          }
          var rowBgO =
            rio % 2 === 0 ? "transparent" : "rgba(255,255,255,0.025)";
          html +=
            '<tr style="background:' +
            rowBgO +
            ';border-bottom:1px solid var(--border2)">';
          html +=
            '<td style="padding:3px 5px;color:var(--text3);text-align:center">' +
            (rio + 1) +
            "</td>";
          html +=
            '<td style="padding:3px 5px;color:' +
            (aWonO ? "#4ab04a" : "var(--text3)") +
            ";font-weight:" +
            (aWonO ? "600" : "normal") +
            '">' +
            esc(rndo.attackerName || "?") +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:' +
            (aWonO ? "#70c270" : "var(--text3)") +
            '">' +
            (rndo.attackerStrength != null ? rndo.attackerStrength : "?") +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:var(--text2);white-space:nowrap">' +
            esc(
              WAR_STYLE_NAMES[rndo.attackerStyle] || rndo.attackerStyle || "?",
            ) +
            "</td>";
          html +=
            '<td style="padding:3px 5px;color:' +
            (!aWonO ? "#4ab04a" : "var(--text3)") +
            ";font-weight:" +
            (!aWonO ? "600" : "normal") +
            '">' +
            esc(rndo.defenderName || "?") +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:' +
            (!aWonO ? "#70c270" : "var(--text3)") +
            '">' +
            (rndo.defenderStrength != null ? rndo.defenderStrength : "?") +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:var(--text2);white-space:nowrap">' +
            esc(
              WAR_STYLE_NAMES[rndo.defenderStyle] || rndo.defenderStyle || "?",
            ) +
            "</td>";
          html +=
            '<td style="padding:3px 5px;text-align:center;color:#4ab04a;font-weight:600">' +
            esc(aWonO ? rndo.attackerName || "?" : rndo.defenderName || "?") +
            "</td>";
          html += "</tr>";
        }
        html += "</tbody></table>";
      }
      html += "</div>";
    }

    html += "</div>";
    return html;
  };

  App._renderWarHistorySection = function (history, myCampId) {
    var html = '<div class="panel-box"><div class="panel-box-body">';
    html +=
      "<div style=\"font-family:'Cinzel',serif;color:var(--gold);font-size:0.95rem;margin-bottom:12px\">📜 Historia wojen</div>";
    if (!history || history.length === 0) {
      html +=
        '<div style="color:var(--text3);font-size:0.83rem">Brak historii wojen.</div>';
      html += "</div></div>";
      return html;
    }
    for (var hi = 0; hi < history.length; hi++) {
      var h = history[hi];
      var isWin = h.winner === myCampId;
      var resultText =
        h.endReason === "battle"
          ? isWin
            ? "Wygrana"
            : "Przegrana"
          : "Zakończona";
      var summaryColor =
        h.endReason === "battle"
          ? isWin
            ? "#4ab04a"
            : "#e05555"
          : "var(--text3)";
      var dateStr = h.endedAt
        ? new Date(h.endedAt).toLocaleDateString("pl-PL")
        : "?";
      var typeStr = h.type
        ? " [" + (WAR_TYPE_LABEL[h.type] || h.type) + "]"
        : "";
      html +=
        '<details style="margin-bottom:6px;border:1px solid var(--border2);border-radius:4px">';
      html +=
        '<summary style="padding:7px 10px;cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px;-webkit-appearance:none">';
      html +=
        '<span style="font-size:0.82rem;color:var(--text);flex:1">' +
        esc(h.attackerCampName) +
        " vs " +
        esc(h.defenderCampName) +
        '<span style="color:var(--text3)">' +
        esc(typeStr) +
        "</span></span>";
      html +=
        '<span style="font-size:0.78rem;color:var(--text3);white-space:nowrap">' +
        esc(dateStr) +
        "</span>";
      html +=
        '<span style="font-size:0.82rem;color:' +
        summaryColor +
        ';font-weight:600;white-space:nowrap">' +
        resultText +
        "</span>";
      html += "</summary>";
      html +=
        '<div style="padding:8px 10px;border-top:1px solid var(--border2)">';
      if (h.endReason === "battle") {
        html += App._renderBattleReport({
          rounds: h.rounds || [],
          warType: h.type,
          attackerCampName: h.attackerCampName,
          defenderCampName: h.defenderCampName,
          winnerCampName: h.winnerCampName,
          loserCampName: h.loserCampName,
          attackerCount: h.attackerCount,
          defenderCount: h.defenderCount,
          endedAt: h.endedAt,
          isMyWin: isWin,
        });
      } else {
        html +=
          '<div style="color:var(--text3);font-size:0.8rem">Wojna zakończona bez bitwy.</div>';
      }
      html += "</div></details>";
    }
    html += "</div></div>";
    return html;
  };

  App.warDeclare = async function () {
    var campData = App.state.campData;
    var myCampId = App.state.myCampId;
    var CAMP_IDS = ["swamp", "old", "new"];
    var CAMP_NAMES = {
      swamp: "Obóz na Bagnie",
      old: "Stary Obóz",
      new: "Nowy Obóz",
    };
    var otherCamps = CAMP_IDS.filter(function (c) {
      return c !== myCampId;
    });
    var selectHtml =
      '<div style="margin-top:10px"><select id="war-target-select" style="width:100%;padding:6px;background:var(--panel2);color:var(--text);border:1px solid var(--border);border-radius:3px;font-size:0.87rem">';
    for (var i = 0; i < otherCamps.length; i++) {
      selectHtml +=
        '<option value="' +
        esc(otherCamps[i]) +
        '">' +
        esc(CAMP_NAMES[otherCamps[i]] || otherCamps[i]) +
        "</option>";
    }
    selectHtml += "</select></div>";
    var ok = await App.showConfirmAsync(
      "Wypowiedzieć wojnę?",
      "Obie strony od razu mogą zbierać uczestników. Mają 4 godziny. Jeśli obie strony zgromadzą 25+ graczy — Ustawka. Jeśli tylko twoja strona zbierze 5+ — wygrywasz Napadem.",
      selectHtml,
    );
    if (!ok) return;
    var sel = document.getElementById("war-target-select");
    var targetCampId = sel ? sel.value : null;
    if (!targetCampId) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/war/declare", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ targetCampId: targetCampId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.showNotification("Wypowiedziano wojnę!", "success");
      App._fetchAndRenderWarTab();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.warJoin = async function (warId) {
    var ok = await App.showConfirmAsync(
      "Dołączyć do walki?",
      "Twoja postać weźmie udział w wojnie. Następnie wybierz styl walki.",
    );
    if (!ok) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/war/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ warId: warId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.showNotification("Dołączyłeś do walki!", "success");
      App._fetchAndRenderWarTab();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.warSetStyle = async function (warId, style) {
    var styleName = WAR_STYLE_NAMES[style] || style;
    var ok = await App.showConfirmAsync(
      'Wybrać styl "' + styleName + '"?',
      WAR_STYLE_DESC[style] || "",
    );
    if (!ok) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/war/style", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ warId: warId, style: style }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.showNotification("Styl wybrany: " + styleName, "success");
      App._fetchAndRenderWarTab();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App.warConfirmEnd = async function (warId) {
    var ok = await App.showConfirmAsync(
      "Zakończyć wojnę?",
      "Twój obóz nie będzie mógł atakować przez 2 godziny.",
    );
    if (!ok) return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/war/end", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ warId: warId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.showNotification("Wojna zakończona.", "default");
      App._fetchAndRenderWarTab();
    } catch (e) {
      App.showNotification("Błąd połączenia.", "error");
    }
  };

  App._cinemaJoined = false;
  App._cinemaRendered = false;
  App._cinemaPlayer = null;
  App._cinemaState = null;
  App._cinemaSyncInterval = null;
  App._ytApiReady = false;
  App._ytApiCallbacks = [];

  document.addEventListener("visibilitychange", function () {
    if (
      document.visibilityState === "visible" &&
      App._cinemaJoined &&
      App.state.currentSection === "cinema"
    ) {
      if (App.state.socket) App.state.socket.emit("cinema:tab_active");
      App._cinemaSyncOnResume();
    }
  });

  App._loadYtApi = function (cb) {
    if (App._ytApiReady) {
      cb();
      return;
    }
    App._ytApiCallbacks.push(cb);
    if (document.querySelector('script[src*="youtube.com/iframe_api"]')) return;
    window.onYouTubeIframeAPIReady = function () {
      App._ytApiReady = true;
      App._ytApiCallbacks.forEach(function (f) {
        try {
          f();
        } catch (e) {}
      });
      App._ytApiCallbacks = [];
    };
    var tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  };

  App.renderCinema = function () {
    var container = document.getElementById("section-cinema");
    if (!container) return;
    App._cinemaRendered = true;
    if (App._cinemaPlayer) {
      try {
        App._cinemaPlayer.destroy();
      } catch (e) {}
      App._cinemaPlayer = null;
      App._cinemaCurrentVideoId = null;
      App._cinemaHasVoted = false;
    }
    container.innerHTML =
      '<div class="panel-box"><div class="panel-box-body">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">' +
      '<div class="section-title" style="margin-bottom:0">🎬 Kino</div>' +
      '<button class="btn btn-secondary btn-sm" onclick="App.cinemaHardLeave()" style="font-size:0.78rem;color:var(--text3)">✕ Opuść kino</button>' +
      "</div>" +
      '<div style="max-width:800px;margin:0 auto">' +
      '<div style="position:relative;padding-bottom:56.25%;background:#0a0806;border-radius:4px;overflow:hidden;border:1px solid var(--border)">' +
      '<div id="yt-player" style="position:absolute;top:0;left:0;width:100%;height:100%"></div>' +
      '<div id="cinema-overlay" style="position:absolute;top:0;left:0;width:100%;height:100%;z-index:2"></div>' +
      '<div id="cinema-tap-play" onclick="App._cinemaTapPlay()" style="position:absolute;top:0;left:0;width:100%;height:100%;z-index:3;display:none;align-items:center;justify-content:center;cursor:pointer">' +
      '<div style="background:rgba(0,0,0,0.65);border-radius:50%;width:72px;height:72px;display:flex;align-items:center;justify-content:center">' +
      '<span style="color:#fff;font-size:2rem;margin-left:5px">&#9654;</span>' +
      "</div>" +
      "</div>" +
      '<div id="cinema-no-video" style="position:absolute;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;color:var(--text3);font-size:0.95rem">' +
      '<span style="font-size:2.5rem">🎬</span>' +
      "<span>Brak aktualnego materiału w kinie</span>" +
      "</div>" +
      "</div>" +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:10px">' +
      '<span style="font-size:0.8rem;color:var(--text3)">🔇</span>' +
      '<input type="range" id="cinema-vol" min="0" max="100" value="' +
      (parseInt(localStorage.getItem("mg_cinema_vol"), 10) || 80) +
      '" style="flex:1;max-width:200px;cursor:pointer" oninput="App.cinemaSyncVol(this.value)">' +
      '<span style="font-size:0.8rem;color:var(--text3)">🔊</span>' +
      '<span id="cinema-time" style="margin-left:8px;font-size:0.8rem;color:var(--text3);font-variant-numeric:tabular-nums;white-space:nowrap"></span>' +
      "</div>" +
      '<div id="cinema-now-playing" style="margin-top:10px;font-size:0.85rem;color:var(--text3)"></div>' +
      '<div id="cinema-watchers" style="margin-top:6px;font-size:0.82rem;color:var(--text3)">Na sali kinowej nie ma nikogo</div>' +
      '<div id="cinema-skip-vote" style="margin-top:14px;display:none">' +
      '<div style="background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:11px 14px">' +
      '<div style="font-size:0.75rem;color:var(--text3);margin-bottom:7px;text-transform:uppercase;letter-spacing:0.05em">Głosowanie za pominięciem</div>' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:160px">' +
      '<div style="height:6px;background:var(--bg2);border-radius:3px;overflow:hidden;margin-bottom:5px">' +
      '<div id="cinema-vote-bar" style="height:100%;background:#e74c3c;border-radius:3px;transition:width 0.35s ease;width:0%"></div>' +
      "</div>" +
      '<span id="cinema-vote-count" style="font-size:0.78rem;color:var(--text3)">0 / 1 (1 widz)</span>' +
      "</div>" +
      '<button id="cinema-vote-btn" class="btn btn-secondary btn-sm" onclick="App.cinemaCastVote()" style="white-space:nowrap;flex-shrink:0">Pomiń film</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div style="max-width:800px;margin:20px auto 0">' +
      '<div style="font-size:0.85rem;color:var(--text3);margin-bottom:8px">Dodaj film do kolejki (YouTube):</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<input type="text" id="cinema-url-input" placeholder="https://www.youtube.com/watch?v=..." style="flex:1;min-width:200px;background:var(--bg3);border:1px solid var(--border);border-radius:3px;color:var(--text);padding:8px 12px;font-size:0.85rem" onkeydown="if(event.key===\'Enter\')App.cinemaAddToQueue()">' +
      '<button class="btn btn-primary btn-sm" onclick="App.cinemaAddToQueue()" style="width:auto;white-space:nowrap">Dodaj</button>' +
      "</div>" +
      '<div id="cinema-add-msg" style="font-size:0.8rem;min-height:18px;margin-top:6px"></div>' +
      "</div>" +
      '<div style="max-width:800px;margin:20px auto 0">' +
      '<div id="cinema-queue-container"></div>' +
      "</div>" +
      "</div></div>";
    if (App._cinemaState) {
      App._updateCinemaUI();
      App._updateCinemaWatchers(App._cinemaState.watchers || []);
      if (App._cinemaState.current) {
        App._cinemaInitPlayer(
          App._cinemaState.current.videoId,
          App._cinemaGetExpected(),
        );
      }
    }
  };

  App._cinemaTapPlay = function () {
    var tb = document.getElementById("cinema-tap-play");
    if (tb) tb.style.display = "none";
    if (!App._cinemaPlayer) return;
    try {
      App._cinemaPlayer.playVideo();
      App._cinemaPlayer.seekTo(App._cinemaGetExpected(), true);
    } catch (e) {}
  };

  App.cinemaSyncVol = function (val) {
    var v = parseInt(val, 10);
    localStorage.setItem("mg_cinema_vol", String(v));
    if (App._cinemaPlayer && App._cinemaPlayer.setVolume) {
      try {
        App._cinemaPlayer.setVolume(v);
      } catch (e) {}
    }
  };

  App.cinemaCastVote = function () {
    if (!App._cinemaJoined || !App.state.socket) return;
    App.state.socket.emit("cinema:vote_skip");
  };

  App._updateCinemaVotes = function (voteData, hasVoted) {
    var wrap = document.getElementById("cinema-skip-vote");
    if (!wrap) return;
    if (!App._cinemaState || !App._cinemaState.current) {
      wrap.style.display = "none";
      return;
    }
    wrap.style.display = "block";
    var vd = voteData ||
      (App._cinemaState && App._cinemaState.voteData) || {
        votes: 0,
        needed: 1,
        watcherCount: 1,
      };
    var hv = hasVoted !== undefined ? hasVoted : App._cinemaHasVoted;
    App._cinemaHasVoted = hv;
    var pct =
      vd.needed > 0
        ? Math.min(100, Math.round((vd.votes / vd.needed) * 100))
        : 0;
    var bar = document.getElementById("cinema-vote-bar");
    if (bar) bar.style.width = pct + "%";
    var countEl = document.getElementById("cinema-vote-count");
    if (countEl)
      countEl.textContent =
        vd.votes +
        " / " +
        vd.needed +
        " (" +
        vd.watcherCount +
        " " +
        (vd.watcherCount === 1 ? "widz" : "widzów") +
        ")";
    var btn = document.getElementById("cinema-vote-btn");
    if (btn) {
      if (hv) {
        btn.textContent = "Cofnij głos";
        btn.className = "btn btn-secondary btn-sm";
        btn.style.borderColor = "#e74c3c";
        btn.style.color = "#e74c3c";
      } else {
        btn.textContent = "Pomiń film";
        btn.className = "btn btn-secondary btn-sm";
        btn.style.borderColor = "";
        btn.style.color = "";
      }
    }
  };

  App.cinemaDeleteOwnItem = function (id) {
    var token = localStorage.getItem("mg_token");
    if (!token) return;
    fetch("/api/cinema/queue/" + encodeURIComponent(id), {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token },
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        if (data.error) App.showNotification(data.error, "error");
      })
      .catch(function () {
        App.showNotification("Błąd połączenia", "error");
      });
  };

  App.cinemaJoin = function () {
    if (App._cinemaJoined) return;
    App._cinemaJoined = true;
    if (App.state.socket) {
      App.state.socket.emit("cinema:join");
      App.state.socket.emit("cinema:tab_active");
    }
  };

  App.cinemaLeave = function () {
    if (!App._cinemaJoined) return;
    App._cinemaJoined = false;
    App._cinemaRendered = false;
    if (App.state.socket) App.state.socket.emit("cinema:leave");
    if (App._cinemaSyncInterval) {
      clearInterval(App._cinemaSyncInterval);
      App._cinemaSyncInterval = null;
    }
    if (App._cinemaClockInterval) {
      clearInterval(App._cinemaClockInterval);
      App._cinemaClockInterval = null;
    }
    clearTimeout(App._cinemaTapTimeout);
    if (App._cinemaPlayer) {
      try {
        App._cinemaPlayer.destroy();
      } catch (e) {}
      App._cinemaPlayer = null;
      App._cinemaCurrentVideoId = null;
    }
  };

  App.cinemaHardLeave = function () {
    App.cinemaLeave();
    App._renderCinemaLobby();
  };

  App._renderCinemaLobby = function () {
    var container = document.getElementById("section-cinema");
    if (!container) return;
    container.innerHTML =
      '<div class="panel-box"><div class="panel-box-body" style="text-align:center;padding:40px 20px">' +
      '<div style="font-size:2.5rem;margin-bottom:14px">🎬</div>' +
      '<div style="color:var(--text2);font-size:0.95rem;margin-bottom:20px">Opuściłeś kino.</div>' +
      '<button class="btn btn-primary" onclick="App._cinemaRejoin()" style="width:auto">Wróć do kina</button>' +
      "</div></div>";
  };

  App._cinemaRejoin = function () {
    App.cinemaJoin();
    App.renderCinema();
  };

  App._cinemaInitPlayer = function (videoId, startSeconds) {
    App._cinemaCurrentVideoId = videoId;
    App._loadYtApi(function () {
      if (!App._cinemaJoined) return;
      if (App._cinemaCurrentVideoId !== videoId) return;
      var el = document.getElementById("yt-player");
      if (!el) return;
      var vol = parseInt(
        (document.getElementById("cinema-vol") || {}).value || 80,
        10,
      );
      var offset = Math.max(0, startSeconds || 0);

      if (App._cinemaPlayer && App._cinemaPlayer.loadVideoById) {
        try {
          App._cinemaPlayer.loadVideoById({
            videoId: videoId,
            startSeconds: offset,
          });
          App._cinemaPlayer.setVolume(vol);
          var nv = document.getElementById("cinema-no-video");
          if (nv) nv.style.display = "none";
          if (!App._cinemaSyncInterval) App._startCinemaSyncInterval();
        } catch (e) {}
        return;
      }

      App._cinemaPlayer = new YT.Player("yt-player", {
        width: "100%",
        height: "100%",
        videoId: videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          playsinline: 1,
          start: Math.floor(offset),
        },
        events: {
          onReady: function (e) {
            if (App._cinemaCurrentVideoId !== videoId) return;
            try {
              e.target.setVolume(vol);
              e.target.seekTo(offset, true);
              e.target.playVideo();
              var nv2 = document.getElementById("cinema-no-video");
              if (nv2) nv2.style.display = "none";
              var dur = e.target.getDuration();
              if (dur >= 30 && App.state.socket)
                App.state.socket.emit("cinema:duration", { duration: dur });
              App._startCinemaSyncInterval();
            } catch (err) {}
            clearTimeout(App._cinemaTapTimeout);
            App._cinemaTapTimeout = setTimeout(function () {
              if (!App._cinemaPlayer) return;
              try {
                if (App._cinemaPlayer.getPlayerState() === 1) return;
              } catch (er) {}
              var tb = document.getElementById("cinema-tap-play");
              if (tb) tb.style.display = "flex";
            }, 800);
          },
          onStateChange: function (e) {
            if (App._cinemaCurrentVideoId !== videoId) return;
            if (e.data === 1) {
              if (!App._cinemaJoined) return;
              clearTimeout(App._cinemaTapTimeout);
              var tb2 = document.getElementById("cinema-tap-play");
              if (tb2) tb2.style.display = "none";
              if (!App._cinemaSyncInterval) App._startCinemaSyncInterval();
              try {
                var dur3 = e.target.getDuration();
                if (dur3 >= 30 && App.state.socket)
                  App.state.socket.emit("cinema:duration", { duration: dur3 });
              } catch (err) {}
            }
            if (e.data === 0) {
              if (
                !App._cinemaJoined ||
                !App._cinemaState ||
                !App._cinemaState.current
              )
                return;
              var dur2 = 0;
              try {
                dur2 = e.target.getDuration();
              } catch (err) {}
              if (App.state.socket)
                App.state.socket.emit("cinema:ended", { duration: dur2 });
            }
          },
        },
      });
    });
  };

  App._cinemaSetRef = function (offset) {
    App._cinemaRefOffset = offset || 0;
    App._cinemaRefTime = Date.now();
  };

  App._cinemaGetExpected = function () {
    if (!App._cinemaState || !App._cinemaState.current) return 0;
    var raw;
    if (App._cinemaRefTime !== undefined) {
      raw = App._cinemaRefOffset + (Date.now() - App._cinemaRefTime) / 1000;
    } else {
      raw = (Date.now() - App._cinemaState.current.startedAt) / 1000;
    }
    raw = Math.max(0, raw);
    var dur = App._cinemaState.current.duration;
    if (dur && dur > 0) raw = Math.min(raw, dur - 1);
    return raw;
  };

  App._fmtCinemaTime = function (s) {
    var t = Math.max(0, Math.floor(s));
    var m = Math.floor(t / 60);
    var sec = t % 60;
    return m + ":" + (sec < 10 ? "0" : "") + sec;
  };

  App._updateCinemaTime = function () {
    var el = document.getElementById("cinema-time");
    if (!el) return;
    if (!App._cinemaState || !App._cinemaState.current) {
      el.textContent = "";
      return;
    }
    var cur = App._cinemaState.current;
    var posStr = App._fmtCinemaTime(App._cinemaGetExpected());
    var durStr = cur.duration ? App._fmtCinemaTime(cur.duration) : "max 20:00";
    el.textContent = posStr + " / " + durStr;
  };

  App._startCinemaSyncInterval = function () {
    if (App._cinemaSyncInterval) clearInterval(App._cinemaSyncInterval);
    if (App._cinemaClockInterval) clearInterval(App._cinemaClockInterval);
    App._cinemaDeadTicks = 0;
    App._cinemaSyncInterval = setInterval(function () {
      if (
        !App._cinemaPlayer ||
        !App._cinemaState ||
        !App._cinemaState.current ||
        !App._cinemaJoined
      )
        return;
      var pState;
      try {
        pState = App._cinemaPlayer.getPlayerState();
      } catch (e) {
        App._cinemaDeadTicks = (App._cinemaDeadTicks || 0) + 1;
        if (App._cinemaDeadTicks >= 2) {
          App._cinemaDeadTicks = 0;
          App._cinemaPlayer = null;
          App._cinemaCurrentVideoId = null;
          App._cinemaInitPlayer(
            App._cinemaState.current.videoId,
            App._cinemaGetExpected(),
          );
        }
        return;
      }
      App._cinemaDeadTicks = 0;
      var expected = App._cinemaGetExpected();
      if (pState === 2) {
        try {
          App._cinemaPlayer.seekTo(expected, true);
          App._cinemaPlayer.playVideo();
        } catch (e) {}
        return;
      }
      if (pState !== 1) return;
      var actual;
      try {
        actual = App._cinemaPlayer.getCurrentTime();
      } catch (e) {
        return;
      }
      if (Math.abs(actual - expected) > 4) {
        try {
          App._cinemaPlayer.seekTo(expected, true);
        } catch (e) {}
      }
    }, 15000);
    App._cinemaClockInterval = setInterval(App._updateCinemaTime, 1000);
    App._updateCinemaTime();
  };

  App._cinemaSyncOnResume = function () {
    if (!App._cinemaJoined || !App._cinemaState || !App._cinemaState.current)
      return;
    var expected = App._cinemaGetExpected();
    if (!App._cinemaPlayer) {
      App._cinemaInitPlayer(App._cinemaState.current.videoId, expected);
      return;
    }
    var pState;
    try {
      pState = App._cinemaPlayer.getPlayerState();
    } catch (e) {
      App._cinemaPlayer = null;
      App._cinemaCurrentVideoId = null;
      App._cinemaInitPlayer(App._cinemaState.current.videoId, expected);
      return;
    }
    if (pState === 2 || pState === 5 || pState === -1) {
      try {
        App._cinemaPlayer.seekTo(expected, true);
        App._cinemaPlayer.playVideo();
      } catch (e) {}
    } else if (pState === 1) {
      var actual = 0;
      try {
        actual = App._cinemaPlayer.getCurrentTime();
      } catch (e) {}
      if (Math.abs(actual - expected) > 8) {
        try {
          App._cinemaPlayer.seekTo(expected, true);
        } catch (e) {}
      }
    }
    if (!App._cinemaSyncInterval) App._startCinemaSyncInterval();
  };

  App._updateCinemaUI = function () {
    var state = App._cinemaState;
    if (!state) return;
    var nowPlaying = document.getElementById("cinema-now-playing");
    if (nowPlaying) {
      if (state.current) {
        nowPlaying.innerHTML =
          '<strong style="color:var(--text)">Teraz:</strong> ' +
          esc(state.current.title) +
          ' <span style="color:var(--text3)">— dodał: ' +
          esc(state.current.addedBy) +
          "</span>";
      } else {
        nowPlaying.innerHTML = "";
      }
    }
    var nv = document.getElementById("cinema-no-video");
    if (nv) nv.style.display = state.current ? "none" : "flex";
    App._updateCinemaVotes(state.voteData);
    App._updateCinemaQueue();
  };

  App._updateCinemaQueue = function () {
    var state = App._cinemaState;
    var container = document.getElementById("cinema-queue-container");
    if (!container) return;
    var myName = App.state.character && App.state.character.name;
    if (!state || !state.queue || !state.queue.length) {
      container.innerHTML =
        '<div style="color:var(--text3);font-size:0.82rem">Kolejka jest pusta</div>';
      return;
    }
    var html =
      '<div style="font-size:0.85rem;color:var(--text3);margin-bottom:8px">W kolejce (' +
      state.queue.length +
      "):</div>";
    html += '<div style="display:flex;flex-direction:column;gap:4px">';
    state.queue.forEach(function (item, i) {
      var isOwn = myName && item.addedBy === myName;
      html +=
        '<div style="background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:7px 12px;font-size:0.82rem;display:flex;align-items:center;gap:8px">' +
        '<span style="color:var(--text3);min-width:18px">' +
        (i + 1) +
        ".</span>" +
        '<span style="flex:1;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
        esc(item.title) +
        "</span>" +
        '<span style="color:var(--text3);white-space:nowrap;flex-shrink:0">— ' +
        esc(item.addedBy) +
        "</span>" +
        (isOwn
          ? "<button onclick=\"App.cinemaDeleteOwnItem('" +
            item.id +
            '\')" style="background:none;border:1px solid var(--border);border-radius:3px;color:var(--text3);cursor:pointer;font-size:0.75rem;padding:2px 7px;flex-shrink:0;line-height:1.4" title="Usuń swój film">✕</button>'
          : "") +
        "</div>";
    });
    html += "</div>";
    container.innerHTML = html;
  };

  App._updateCinemaWatchers = function (watchers) {
    var el = document.getElementById("cinema-watchers");
    if (!el) return;
    if (!watchers || !watchers.length) {
      el.textContent = "Na sali kinowej nie ma nikogo";
      return;
    }
    el.innerHTML =
      "Na sali kinowej siedzi" +
      (watchers.length !== 1 ? "ą" : "") +
      ' obecnie: <strong style="color:var(--text)">' +
      watchers
        .map(function (w) {
          return esc(w);
        })
        .join(", ") +
      "</strong>";
  };

  App._cinemaExtractId = function (url) {
    if (!url || typeof url !== "string" || url.length > 300) return null;
    if (!/(?:youtube\.com|youtu\.be)/i.test(url)) return null;
    var pats = [
      /[?&]v=([a-zA-Z0-9_-]{11})(?:[&\s#]|$)/,
      /[?&]v=([a-zA-Z0-9_-]{11})$/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})(?:[?&\s#]|$)/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})$/,
      /\/shorts\/([a-zA-Z0-9_-]{11})(?:[?&\s#]|$)/,
      /\/shorts\/([a-zA-Z0-9_-]{11})$/,
      /\/embed\/([a-zA-Z0-9_-]{11})(?:[?&\s#]|$)/,
    ];
    for (var i = 0; i < pats.length; i++) {
      var m = url.match(pats[i]);
      if (m) return m[1];
    }
    return null;
  };

  App.cinemaAddToQueue = function () {
    var inp = document.getElementById("cinema-url-input");
    var msg = document.getElementById("cinema-add-msg");
    if (!inp || !msg) return;
    var url = inp.value.trim();
    if (!url) {
      msg.style.color = "var(--danger)";
      msg.textContent = "Wklej link YouTube.";
      return;
    }
    var videoId = App._cinemaExtractId(url);
    if (!videoId) {
      msg.style.color = "var(--danger)";
      msg.textContent = "Podaj prawidłowy link z YouTube.";
      return;
    }
    var token = localStorage.getItem("mg_token");
    if (!token) return;
    msg.style.color = "var(--text3)";
    msg.textContent = "Pobieranie tytułu...";
    fetch("/api/cinema/title?videoId=" + encodeURIComponent(videoId), {
      headers: { Authorization: "Bearer " + token },
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (td) {
        var title = td && td.title ? td.title : videoId;
        return fetch("/api/cinema/queue", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({ url: url, title: title }),
        })
          .then(function (r) {
            return r.json();
          })
          .then(function (data) {
            if (data.error) {
              msg.style.color = "var(--danger)";
              msg.textContent = data.error;
            } else {
              msg.style.color = "#4caf50";
              msg.textContent = data.started
                ? "Film uruchomiony!"
                : "Dodano do kolejki!";
              inp.value = "";
            }
          });
      })
      .catch(function () {
        msg.style.color = "var(--danger)";
        msg.textContent = "Błąd połączenia.";
      });
  };

  var FISHING_RARITY_COLORS = {
    common: "#9a9a8e",
    rare: "#4a9eff",
    epic: "#a855f7",
    legendary: "#f59e0b",
    mythic: "#ef4444",
  };
  var FISHING_RARITY_LABELS = {
    common: "Pospolita",
    rare: "Rzadka",
    epic: "Epicka",
    legendary: "Legendarna",
    mythic: "Mityczna",
  };

  App.onFishingCast = function (data) {
    var char = App.state.character;
    if (!char) return;
    App.state._fishingNextCastAt = Date.now() + (data.nextCastIn || 60000);
    if (data.caught) {
      if (char.fishing) {
        char.fishing.level = data.fishingLevel || char.fishing.level;
        char.fishing.xp =
          data.fishingXp !== undefined ? data.fishingXp : char.fishing.xp;
        char.fishing.xpNeeded = data.fishingXpNeeded || char.fishing.xpNeeded;
        char.fishing.totalCaught = data.totalCaught || char.fishing.totalCaught;
        char.fishing.totalCasts =
          data.totalCasts !== undefined
            ? data.totalCasts
            : (char.fishing.totalCasts || 0) + 1;
        char.fishing.speciesDiscovered =
          data.speciesDiscovered || char.fishing.speciesDiscovered;
        char.fishing.collectionBonus =
          data.collectionBonus !== undefined
            ? data.collectionBonus
            : char.fishing.collectionBonus;
      }
      var entry = {
        fishName: data.fish ? data.fish.name : "?",
        rarity: data.fish ? data.fish.rarity : "common",
        rarityLabel: data.fish ? data.fish.rarityLabel : "",
        weight: data.weight,
        isNew: data.isNew,
        time: Date.now(),
      };
      App.state._fishingRecentCatches = App.state._fishingRecentCatches || [];
      App.state._fishingRecentCatches.unshift(entry);
      if (App.state._fishingRecentCatches.length > 10)
        App.state._fishingRecentCatches.length = 10;
      if (data.isNew) {
        App.showNotification(
          "Nowy gatunek: " + esc(data.fish ? data.fish.name : "?") + "!",
          "levelup",
        );
      }
      if (data.levelUps > 0) {
        App.showNotification(
          "Poziom wędkarstwa: " + (data.fishingLevel || "") + "!",
          "levelup",
        );
      }
      if (data.inventory) {
        char.inventory = data.inventory;
        if (App.state.currentSection === "bag") App.renderBag();
      }
      App.updateCharacterUI(char);
    } else {
      if (char.fishing)
        char.fishing.totalCasts = (char.fishing.totalCasts || 0) + 1;
      if (data.junk) {
        App.state._fishingRecentCatches = App.state._fishingRecentCatches || [];
        if (data.isScroll) {
          App.state._fishingRecentCatches.unshift({
            fishName: data.junk.name,
            rarity: "scroll",
            rarityLabel: "Znalezisko",
            weight: null,
            isNew: false,
            time: Date.now(),
          });
          App.showNotification(
            "Wyłowiłeś Prastary Zwój! Znajdziesz go w zakładce Inne w plecaku.",
            "levelup",
          );
        } else {
          App.state._fishingRecentCatches.unshift({
            fishName: data.junk.name,
            rarity: "junk",
            rarityLabel: "Śmieci",
            weight: null,
            isNew: false,
            time: Date.now(),
          });
        }
        if (App.state._fishingRecentCatches.length > 10)
          App.state._fishingRecentCatches.length = 10;
      }
      if (data.inventory) {
        char.inventory = data.inventory;
        if (App.state.currentSection === "bag") App.renderBag();
      }
    }
    App._updateActivityTimers();
    if (App.state.currentSection === "fishing") App.renderFishingView();
  };

  App.renderFishingView = function () {
    var container = document.getElementById("fishing-container");
    if (!container) return;
    var char = App.state.character;
    var activity = char ? char.activity || {} : {};
    var isFishing = activity.type === "fishing";
    var f = (char && char.fishing) || {};
    var fishingLevel = f.level || 1;
    var fishingXp = f.xp || 0;
    var fishingXpNeeded = f.xpNeeded || 150;
    var xpPct = Math.min(100, Math.round((fishingXp / fishingXpNeeded) * 100));
    var totalCaught = f.totalCaught || 0;
    var totalCasts = f.totalCasts || 0;
    var speciesDiscovered = f.speciesDiscovered || 0;
    var collectionBonus = f.collectionBonus || 0;
    var rodBonus = f.rodBonus || 0;
    var equippedRodId = f.equippedRodId || "zlomiona_wedka";
    var baitActive = App.state._fishingBaitExpiresAt > Date.now();
    var baitBonus = baitActive ? 10 : 0;
    var _wxEff = App._weatherCurrentEffect || null;
    var weatherFishBonus =
      _wxEff && _wxEff.type === "fish_catch_pct" ? _wxEff.value : 0;
    var catchProbPct = Math.round(
      Math.min(
        95,
        10 + rodBonus + collectionBonus + baitBonus + weatherFishBonus,
      ),
    );
    var tab = App.state._fishingTab || "main";

    var levelHeader =
      '<div class="foraging-level-header">' +
      '<div class="foraging-level-badge">🎣 Poz. ' +
      fishingLevel +
      "</div>" +
      '<div class="foraging-level-info">' +
      '<span class="foraging-level-name">' +
      (App.FISHING_LEVEL_NAMES[
        Math.min(fishingLevel, App.FISHING_LEVEL_NAMES.length - 1)
      ] || "Wędkarz") +
      "</span>" +
      '<div class="foraging-xp-bar-wrap">' +
      '<div class="foraging-xp-bar"><div class="foraging-xp-fill" style="width:' +
      xpPct +
      '%"></div></div>' +
      '<span class="foraging-xp-text">' +
      fishingXp +
      " / " +
      fishingXpNeeded +
      " XP</span>" +
      "</div>" +
      "</div>" +
      "</div>";

    var tabs =
      '<div class="fishing-tabs" style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">' +
      '<button class="btn btn-sm ' +
      (tab === "main" ? "btn-primary" : "btn-secondary") +
      '" onclick="App._fishingTab(\'main\')">Wędkowanie</button>' +
      '<button class="btn btn-sm ' +
      (tab === "rods" ? "btn-primary" : "btn-secondary") +
      '" onclick="App._fishingTab(\'rods\')">Wędki</button>' +
      '<button class="btn btn-sm ' +
      (tab === "journal" ? "btn-primary" : "btn-secondary") +
      '" onclick="App._fishingTab(\'journal\')">Dziennik (' +
      speciesDiscovered +
      ")</button>" +
      '<button class="btn btn-sm ' +
      (tab === "ranking" ? "btn-primary" : "btn-secondary") +
      '" onclick="App._fishingTab(\'ranking\')">Ranking</button>' +
      '<button class="btn btn-sm ' +
      (tab === "lowisko" ? "btn-primary" : "btn-secondary") +
      '" onclick="App._fishingTab(\'lowisko\')">Łowisko</button>' +
      "</div>";

    var content = "";
    if (tab === "main") {
      if (isFishing) {
        var nextCastAt = App.state._fishingNextCastAt || 0;
        var castRemMs = Math.max(0, nextCastAt - Date.now());
        var castPct = Math.min(100, Math.round((1 - castRemMs / 60000) * 100));
        var recentHtml =
          (App.state._fishingRecentCatches || []).length === 0
            ? '<span style="color:var(--text3);font-size:0.85rem">Brak połowów w tej sesji</span>'
            : (App.state._fishingRecentCatches || [])
                .map(function (c) {
                  var col = FISHING_RARITY_COLORS[c.rarity] || "#9a9a8e";
                  if (c.rarity === "junk") col = "#666";
                  if (c.rarity === "scroll") col = "#f59e0b";
                  return (
                    '<div style="display:flex;gap:8px;align-items:center;font-size:0.85rem;padding:3px 0">' +
                    '<span style="color:' +
                    col +
                    ';font-weight:600">' +
                    esc(c.rarityLabel || "Śmieci") +
                    "</span>" +
                    "<span>" +
                    esc(c.fishName) +
                    (c.weight ? " (" + c.weight + " kg)" : "") +
                    "</span>" +
                    (c.isNew
                      ? ' <span style="color:#4ab04a;font-size:0.8rem">★ Nowy!</span>'
                      : "") +
                    "</div>"
                  );
                })
                .join("");
        content =
          '<div class="foraging-active-box">' +
          '<div class="foraging-active-header"><div class="foraging-icon">🎣</div><div>' +
          '<div class="foraging-title">Wędkujesz nad wodą</div>' +
          '<div class="foraging-subtitle">Następny rzut za: <strong class="fishing-cast-countdown">' +
          App.formatDuration(castRemMs) +
          "</strong></div>" +
          "</div></div>" +
          '<div class="foraging-cycle-bar"><div class="foraging-cycle-fill fishing-cast-fill" style="width:' +
          castPct +
          '%"></div></div>' +
          '<div class="foraging-stats">' +
          "<span>Łączna szansa: <strong>" +
          catchProbPct +
          "%</strong></span>" +
          "<span>Bazowa szansa: <strong>10%</strong></span>" +
          "<span>Rzuty: <strong>" +
          totalCasts +
          "</strong></span>" +
          "<span>Złowione: <strong>" +
          totalCaught +
          "</strong></span>" +
          "<span>Gatunki: <strong>" +
          speciesDiscovered +
          "/50</strong></span>" +
          "<span>Bonus wędki: <strong>+" +
          rodBonus +
          "%</strong></span>" +
          "<span>Bonus kolekcji: <strong>+" +
          collectionBonus +
          "%</strong></span>" +
          (baitActive
            ? '<span style="color:#4ab04a">Zanęta: <strong>+' +
              baitBonus +
              "%</strong></span>"
            : "") +
          (weatherFishBonus > 0
            ? '<span style="color:#4ab04a">Pogoda: <strong>+' +
              weatherFishBonus +
              "%</strong></span>"
            : "") +
          "</div>" +
          '<div style="margin:12px 0 4px"><strong>Ostatnie połowy:</strong></div>' +
          "<div>" +
          recentHtml +
          "</div>" +
          '<button class="btn btn-danger btn-sm" style="margin-top:16px" onclick="App.stopFishing()">Zakończ wędkowanie</button>' +
          "</div>";
      } else {
        content =
          '<div class="foraging-area-card">' +
          '<div class="foraging-area-top">' +
          '<div class="foraging-area-name">🎣 Rzeki i Jeziora Khorinis</div>' +
          '<div class="foraging-area-meta">' +
          '<span class="foraging-area-cycle">Rzut co 60s</span>' +
          "</div>" +
          "</div>" +
          '<div class="foraging-area-desc">Spokojne wody Khorinis kryją w sobie wiele tajemnic. Wędkarz wyrzuca przynętę co 60 sekund, a złowione ryby i śmieci trafiają do plecaka.</div>' +
          '<div class="foraging-stats" style="margin:12px 0">' +
          "<span>Łączna szansa: <strong>" +
          catchProbPct +
          "%</strong></span>" +
          "<span>Bazowa szansa: <strong>10%</strong></span>" +
          "<span>Bonus wędki: <strong>+" +
          rodBonus +
          "%</strong></span>" +
          "<span>Bonus kolekcji: <strong>+" +
          collectionBonus +
          "%</strong></span>" +
          (baitActive
            ? '<span style="color:#4ab04a">Zanęta: <strong>+' +
              baitBonus +
              "%</strong></span>"
            : "") +
          (weatherFishBonus > 0
            ? '<span style="color:#4ab04a">Pogoda: <strong>+' +
              weatherFishBonus +
              "%</strong></span>"
            : "") +
          "</div>" +
          '<button class="btn btn-primary btn-sm" style="width:auto;margin-top:0" onclick="App.startFishing()">Zacznij wędkować</button>' +
          "</div>";
      }
    } else if (tab === "rods") {
      content =
        '<div id="fishing-rods-inner"><div style="color:var(--text3)">Ładowanie...</div></div>';
      App._loadFishingRods();
    } else if (tab === "journal") {
      content =
        '<div id="fishing-journal-inner"><div style="color:var(--text3)">Ładowanie...</div></div>';
      App._loadFishingJournal();
    } else if (tab === "ranking") {
      content =
        '<div id="fishing-ranking-inner"><div style="color:var(--text3)">Ładowanie...</div></div>';
      App._loadFishingRanking();
    } else if (tab === "lowisko") {
      if (App.state._fishingAnglersTimer) {
        clearInterval(App.state._fishingAnglersTimer);
        App.state._fishingAnglersTimer = null;
      }
      content =
        '<div id="fishing-lowisko-inner"><div style="color:var(--text3)">Ładowanie...</div></div>';
      App._loadFishingAnglers();
      App.state._fishingAnglersTimer = setInterval(function () {
        if (
          App.state._fishingTab === "lowisko" &&
          App.state.currentSection === "fishing"
        )
          App._loadFishingAnglers();
        else {
          clearInterval(App.state._fishingAnglersTimer);
          App.state._fishingAnglersTimer = null;
        }
      }, 20000);
    }

    container.innerHTML = levelHeader + tabs + content;
  };

  App._fishingTab = function (tab) {
    if (tab !== "lowisko" && App.state._fishingAnglersTimer) {
      clearInterval(App.state._fishingAnglersTimer);
      App.state._fishingAnglersTimer = null;
    }
    App.state._fishingTab = tab;
    App.renderFishingView();
  };

  App._loadFishingRods = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/rods", {
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      var inner = document.getElementById("fishing-rods-inner");
      if (!inner) return;
      if (!res.ok) {
        inner.innerHTML =
          '<div style="color:var(--danger)">' +
          esc(data.error || "Błąd") +
          "</div>";
        return;
      }
      var rods = data.rods || [];
      var char = App.state.character;
      var f = (char && char.fishing) || {};
      var equippedId = f.equippedRodId || "zlomiona_wedka";
      inner.innerHTML =
        '<div class="foraging-area-grid">' +
        rods
          .map(function (r) {
            var isEquipped = r.id === equippedId;
            var isOwned = r.owned;
            return (
              '<div class="foraging-area-card" style="' +
              (isEquipped ? "border-color:var(--gold)" : "") +
              '">' +
              '<div class="foraging-area-top">' +
              '<div class="foraging-area-name">' +
              esc(r.name) +
              (isEquipped ? ' <span style="color:var(--gold)">✓</span>' : "") +
              "</div>" +
              '<div class="foraging-area-meta">' +
              '<span class="foraging-area-xp">+' +
              r.bonusPct +
              "% szansy</span>" +
              '<span style="color:var(--text3);font-size:0.8rem">Poz. min: ' +
              r.minLevel +
              "</span>" +
              "</div>" +
              "</div>" +
              '<div class="foraging-area-desc">' +
              esc(r.desc) +
              "</div>" +
              '<div style="margin-top:8px">' +
              (isOwned && !isEquipped
                ? '<button class="btn btn-primary btn-sm" style="width:auto;margin-top:0" onclick="App._fishingEquipRod(\'' +
                  r.id +
                  "')\">Załóż</button>"
                : "") +
              (isOwned && isEquipped
                ? '<span style="color:var(--gold);font-weight:600">Założona</span>'
                : "") +
              (!isOwned
                ? '<button class="btn btn-secondary btn-sm" onclick="App._fishingBuyRod(\'' +
                  r.id +
                  "')\">" +
                  (r.canBuy
                    ? "Kup za " + r.price + " złota"
                    : "Kup za " + r.price + " z (Poz. " + r.minLevel + ")") +
                  "</button>"
                : "") +
              "</div>" +
              "</div>"
            );
          })
          .join("") +
        "</div>";
    } catch (e) {
      var inner2 = document.getElementById("fishing-rods-inner");
      if (inner2)
        inner2.innerHTML =
          '<div style="color:var(--danger)">Błąd połączenia</div>';
    }
  };

  App._fishingBuyRod = async function (rodId) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/buy-rod", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rodId: rodId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (App.state.character) {
        App.state.character.gold = data.gold;
        if (data.fishing)
          App.state.character.fishing = Object.assign(
            App.state.character.fishing || {},
            data.fishing,
          );
        App.updateCharacterUI(App.state.character);
      }
      App.showNotification("Kupiono wędkę!", "success");
      App._loadFishingRods();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._fishingEquipRod = async function (rodId) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/equip-rod", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rodId: rodId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (App.state.character && data.fishing)
        App.state.character.fishing = Object.assign(
          App.state.character.fishing || {},
          data.fishing,
        );
      App.showNotification("Wędka założona!", "success");
      App.renderFishingView();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._loadFishingJournal = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/journal", {
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      var inner = document.getElementById("fishing-journal-inner");
      if (!inner) return;
      if (!res.ok) {
        inner.innerHTML =
          '<div style="color:var(--danger)">' +
          esc(data.error || "Błąd") +
          "</div>";
        return;
      }
      var entries = data.entries || [];
      var discovered = data.speciesCount || 0;
      var total = data.totalFish || 50;
      var collBonus = Math.floor(discovered / 5) * 2;
      var headerHtml =
        '<div style="margin-bottom:16px">' +
        "<strong>Odkryto: " +
        discovered +
        "/" +
        total +
        " gatunków</strong>" +
        (collBonus > 0
          ? ' <span style="color:var(--gold)">→ Bonus kolekcji: +' +
            collBonus +
            "%</span>"
          : "") +
        '<div style="font-size:0.82rem;color:var(--text3);margin-top:4px">Co 5 odkrytych gatunków: +2% szansy połowu</div>' +
        "</div>";
      var rarityOrder = ["common", "rare", "epic", "legendary", "mythic"];
      var rarityLabels = {
        common: "Pospolite",
        rare: "Rzadkie",
        epic: "Epickie",
        legendary: "Legendarne",
        mythic: "Mityczne",
      };
      var sectionsHtml = rarityOrder
        .map(function (rarity) {
          var group = entries.filter(function (e) {
            return e.rarity === rarity;
          });
          var col = FISHING_RARITY_COLORS[rarity] || "#9a9a8e";
          var rowsHtml = group
            .map(function (e) {
              if (!e.discovered) {
                return '<tr><td colspan="4" style="color:var(--text3);font-style:italic;padding:6px 8px">??? Nieznany gatunek</td></tr>';
              }
              var d = new Date(e.firstCaughtAt);
              var dateStr = d.toLocaleDateString("pl-PL");
              return (
                "<tr>" +
                '<td style="padding:6px 8px;font-weight:600;color:' +
                col +
                '">' +
                esc(e.name) +
                "</td>" +
                '<td style="padding:6px 8px;color:var(--text3);font-size:0.82rem">' +
                esc(e.desc) +
                "</td>" +
                '<td style="padding:6px 8px;text-align:center">' +
                e.count +
                'x<br><span style="color:var(--text3);font-size:0.8rem">' +
                e.biggestWeight +
                " kg</span></td>" +
                '<td style="padding:6px 8px;color:var(--text3);font-size:0.8rem">' +
                dateStr +
                "</td>" +
                "</tr>"
              );
            })
            .join("");
          return (
            '<div style="margin-bottom:20px">' +
            '<div style="font-weight:700;color:' +
            col +
            ";font-size:1rem;margin-bottom:8px;padding-bottom:4px;border-bottom:1px solid " +
            col +
            '33">' +
            rarityLabels[rarity] +
            "</div>" +
            '<table style="width:100%;border-collapse:collapse;font-size:0.9rem">' +
            "<thead><tr>" +
            '<th style="text-align:left;padding:4px 8px;color:var(--text3);font-weight:500">Nazwa</th>' +
            '<th style="text-align:left;padding:4px 8px;color:var(--text3);font-weight:500">Opis</th>' +
            '<th style="text-align:center;padding:4px 8px;color:var(--text3);font-weight:500">Połowy</th>' +
            '<th style="text-align:left;padding:4px 8px;color:var(--text3);font-weight:500">Pierwsze</th>' +
            "</tr></thead>" +
            "<tbody>" +
            rowsHtml +
            "</tbody>" +
            "</table>" +
            "</div>"
          );
        })
        .join("");
      inner.innerHTML = headerHtml + sectionsHtml;
    } catch (e) {
      var inner2 = document.getElementById("fishing-journal-inner");
      if (inner2)
        inner2.innerHTML =
          '<div style="color:var(--danger)">Błąd połączenia</div>';
    }
  };

  App._loadFishingRanking = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/ranking", {
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      var inner = document.getElementById("fishing-ranking-inner");
      if (!inner) return;
      if (!res.ok) {
        inner.innerHTML =
          '<div style="color:var(--danger)">' +
          esc(data.error || "Błąd") +
          "</div>";
        return;
      }
      var ranking = data.ranking || [];
      if (!ranking.length) {
        inner.innerHTML =
          '<div style="color:var(--text3)">Brak danych rankingowych.</div>';
        return;
      }
      var char = App.state.character;
      var myName = char ? char.name : "";
      var RARITY_COLS = {
        common: "#9a9a8e",
        rare: "#4a9eff",
        epic: "#a855f7",
        legendary: "#f59e0b",
        mythic: "#ef4444",
      };
      var rows = ranking
        .map(function (r, i) {
          var isMine = r.name === myName;
          var biggestName =
            r.biggestCatch &&
            App._FISHING_ITEMS &&
            App._FISHING_ITEMS[r.biggestCatch]
              ? App._FISHING_ITEMS[r.biggestCatch].name
              : r.biggestCatch || "—";
          var biggestCell = r.biggestCatch
            ? esc(biggestName) +
              '<br><span style="color:var(--text3);font-size:0.8rem">' +
              r.biggestCatchWeight +
              " kg</span>"
            : "—";
          var rarestCell = r.rarestFish
            ? '<span style="color:' +
              (RARITY_COLS[r.rarestFish.rarity] || "#fff") +
              '">' +
              esc(r.rarestFish.name) +
              "</span>"
            : "—";
          return (
            '<tr style="' +
            (isMine ? "background:rgba(255,215,0,0.08)" : "") +
            '">' +
            '<td style="padding:8px;text-align:center;font-weight:700;color:var(--text3)">' +
            (i + 1) +
            "</td>" +
            '<td style="padding:8px;font-weight:600' +
            (isMine ? ";color:var(--gold)" : "") +
            '">' +
            esc(r.name) +
            "</td>" +
            '<td style="padding:8px;text-align:center">' +
            r.level +
            "</td>" +
            '<td style="padding:8px;text-align:center">' +
            r.totalCaught +
            "</td>" +
            '<td style="padding:8px;text-align:center">' +
            r.speciesDiscovered +
            "/50</td>" +
            '<td style="padding:8px;text-align:center">' +
            rarestCell +
            "</td>" +
            '<td style="padding:8px;text-align:center">' +
            biggestCell +
            "</td>" +
            "</tr>"
          );
        })
        .join("");
      inner.innerHTML =
        '<table style="width:100%;border-collapse:collapse;font-size:0.9rem">' +
        '<thead><tr style="border-bottom:1px solid var(--border)">' +
        '<th style="padding:8px;text-align:center;color:var(--text3)">#</th>' +
        '<th style="padding:8px;text-align:left;color:var(--text3)">Postać</th>' +
        '<th style="padding:8px;text-align:center;color:var(--text3)">Poziom</th>' +
        '<th style="padding:8px;text-align:center;color:var(--text3)">Złowione</th>' +
        '<th style="padding:8px;text-align:center;color:var(--text3)">Gatunki</th>' +
        '<th style="padding:8px;text-align:center;color:var(--text3)">Najrzadsza</th>' +
        '<th style="padding:8px;text-align:center;color:var(--text3)">Najcięższa</th>' +
        "</tr></thead>" +
        "<tbody>" +
        rows +
        "</tbody>" +
        "</table>";
    } catch (e) {
      var inner2 = document.getElementById("fishing-ranking-inner");
      if (inner2)
        inner2.innerHTML =
          '<div style="color:var(--danger)">Błąd połączenia</div>';
    }
  };

  App._loadFishingAnglers = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/anglers", {
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      var inner = document.getElementById("fishing-lowisko-inner");
      if (!inner) return;
      if (!res.ok) {
        inner.innerHTML =
          '<div style="color:var(--danger)">' +
          esc(data.error || "Błąd") +
          "</div>";
        return;
      }
      var anglers = data.anglers || [];
      App.state._fishingBaitExpiresAt = data.baitExpiresAt || 0;
      var baitActive = data.baitExpiresAt > Date.now();
      var baitRemMs = baitActive
        ? Math.max(0, data.baitExpiresAt - Date.now())
        : 0;
      var baitTimeStr = baitActive ? App.formatDuration(baitRemMs) : "";

      var positions = [
        "top:0;left:50%;transform:translateX(-50%)",
        "top:12%;right:2px",
        "top:50%;right:2px;transform:translateY(-50%)",
        "bottom:12%;right:2px",
        "bottom:0;left:50%;transform:translateX(-50%)",
        "bottom:12%;left:2px",
        "top:50%;left:2px;transform:translateY(-50%)",
        "top:12%;left:2px",
      ];

      var anglersHtml = anglers
        .slice(0, 8)
        .map(function (a, i) {
          return (
            '<div style="position:absolute;' +
            positions[i] +
            ';font-size:0.8rem;color:var(--text2);white-space:nowrap;background:rgba(0,0,0,0.45);padding:2px 7px;border-radius:8px">🎣 ' +
            esc(a.name) +
            "</div>"
          );
        })
        .join("");

      var emptyHtml =
        anglers.length === 0
          ? '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) translateY(70px);font-size:0.8rem;color:var(--text3)">Brak wędkarzy</div>'
          : "";

      var lakeHtml =
        '<div style="position:relative;width:340px;height:210px;margin:0 auto">' +
        '<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:210px;height:110px;border-radius:50%;background:linear-gradient(160deg,#0e2d54,#1a5280,#2471a3);box-shadow:0 0 28px #1a528066;display:flex;align-items:center;justify-content:center">' +
        '<span style="color:#a8d4f5;font-size:0.72rem;opacity:0.7;letter-spacing:1px">~ Jezioro Khorinis ~</span>' +
        "</div>" +
        anglersHtml +
        emptyHtml +
        "</div>";

      var baitHtml =
        '<div style="margin-top:20px;padding:14px 16px;background:var(--card-bg);border:1px solid var(--border);border-radius:10px">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<span style="font-size:1.1rem">🪱</span>' +
        '<div style="flex:1">' +
        '<div style="font-weight:600;font-size:0.95rem">' +
        (baitActive
          ? '<span style="color:#4ab04a">Zanęta aktywna</span>'
          : '<span style="color:var(--text3)">Zanęta nieaktywna</span>') +
        "</div>" +
        (baitActive
          ? '<div style="font-size:0.82rem;color:var(--text3)">Pozostało: <span id="fishing-bait-countdown">' +
            baitTimeStr +
            '</span> &nbsp;·&nbsp; <span style="color:#4ab04a">+10% szansy połowu</span></div>'
          : '<div style="font-size:0.82rem;color:var(--text3)">Zanęć łowisko aby wszyscy wędkarze zyskali +10% szansy połowu na 1 godzinę</div>') +
        "</div>" +
        '<button class="btn btn-secondary btn-sm" style="white-space:nowrap" onclick="App._fishingBuyBait()">Zanęć na godzinę<br><span style="font-size:0.75rem;opacity:0.8">10 000 złota</span></button>' +
        "</div>" +
        "</div>";

      var countHtml =
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">' +
        '<div style="font-weight:700;font-size:1rem">Łowisko Khorinis</div>' +
        '<div style="font-size:0.85rem;color:var(--text3)">Wędkarze nad wodą: <strong>' +
        anglers.length +
        "</strong></div>" +
        "</div>";

      inner.innerHTML = countHtml + lakeHtml + baitHtml;
    } catch (e) {
      var inner2 = document.getElementById("fishing-lowisko-inner");
      if (inner2)
        inner2.innerHTML =
          '<div style="color:var(--danger)">Błąd połączenia</div>';
    }
  };

  App._fishingBuyBait = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/bait", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (App.state.character) {
        App.state.character.gold = data.gold;
        App.updateCharacterUI(App.state.character);
      }
      App.state._fishingBaitExpiresAt = data.baitExpiresAt || 0;
      App.showNotification(
        "Łowisko zanęcone! +10% szansy połowu przez 1 godzinę.",
        "success",
      );
      App.renderFishingView();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._fetchFishingBaitState = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/state", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!res.ok) return;
      var data = await res.json();
      if (data.baitExpiresAt !== undefined) {
        App.state._fishingBaitExpiresAt = data.baitExpiresAt;
        if (
          App.state.currentSection === "fishing" &&
          App.state._fishingTab !== "lowisko"
        )
          App.renderFishingView();
      }
    } catch (e) {}
  };

  App.startFishing = function () {
    var char = App.state.character;
    if (!char) return;
    var _arenaActive = char.arenaState && char.arenaState.active;
    if (_arenaActive) {
      App.showNotification(
        "Jesteś na arenie. Zaczekaj na jej zakończenie.",
        "error",
      );
      return;
    }
    if (char.activity && char.activity.type === "mining") {
      App.showConfirm(
        "Opuścić kopalnię?",
        "Rozpoczęcie wędkowania wymaga wyjścia z kopalni. Kontynuować?",
        function () {
          App.stopMining();
          App.doStartFishing(false, true);
        },
      );
      return;
    }
    if (char.activity && char.activity.type) {
      var labels = {
        hunting: "polowanie",
        guard: "wartę",
        brewing: "warzenie mikstury",
        mining: "wydobycie w kopalni",
        foraging: "zbieractwo",
        cooking: "gotowanie",
      };
      var actLabel = labels[char.activity.type];
      if (actLabel) {
        var extra =
          char.activity.type === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : char.activity.type === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        App.showConfirm(
          "Przerwać aktywność?",
          "Rozpoczęcie wędkowania przerwie aktualną " +
            actLabel +
            "." +
            extra +
            " Kontynuować?",
          function () {
            App.doStartFishing(false, true);
          },
        );
        return;
      }
    }
    App.doStartFishing(false, false);
  };

  App.doStartFishing = async function (fromForce, force) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/start", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ force: !!force }),
      });
      var data = await res.json();
      if (res.status === 409 && data.code === "activity_active") {
        var _aL = {
          hunting: "polowanie",
          guard: "wartę",
          foraging: "zbieractwo",
          brewing: "warzenie mikstury",
          mining: "wydobycie w kopalni",
          fishing: "wędkowanie",
          cooking: "gotowanie",
        };
        var _ex =
          data.currentActivity === "brewing"
            ? " Składniki z kolejki warzenia zostaną zwrócone do ekwipunku."
            : data.currentActivity === "cooking"
              ? " Składniki z kolejki gotowania zostaną zwrócone do ekwipunku."
              : "";
        var _ok = await App.showConfirmAsync(
          "Twoja postać jest zajęta",
          "Aktualnie trwa " +
            (_aL[data.currentActivity] || "inna aktywność") +
            ". Przerwać i rozpocząć wędkowanie?" +
            _ex,
        );
        if (_ok) App.doStartFishing(false, true);
        return;
      }
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      App.state._fishingRecentCatches = [];
      if (data.fishing && App.state.character)
        App.state.character.fishing = Object.assign(
          App.state.character.fishing || {},
          data.fishing,
        );
      if (data.activity && App.state.character) {
        App.state.character.activity = data.activity;
        App.state._fishingNextCastAt = Date.now() + 60000;
      }
      App.updateCharacterUI(App.state.character);
      App.renderActivityDisplay();
      App.renderFishingView();
      App.sounds.play("STEP_WATER_05.WAV");
      App.showNotification("Zarzuciłeś wędkę!", "success");
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.stopFishing = async function () {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/fishing/stop", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.fishing && App.state.character)
        App.state.character.fishing = Object.assign(
          App.state.character.fishing || {},
          data.fishing,
        );
      if (App.state.character) App.state.character.activity = { type: null };
      App.state._fishingNextCastAt = null;
      App.updateCharacterUI(App.state.character);
      App.renderActivityDisplay();
      App.renderFishingView();
      var f = (App.state.character && App.state.character.fishing) || {};
      App.showNotification(
        "Zakończono wędkowanie. Złowiono: " + (f.totalCaught || 0) + " ryb.",
        "default",
      );
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App._COOKING_RECIPES = (function () {
    var r = {};
    var list = [
      {
        id: "zupa_plotkowa",
        name: "Zupa Płotkowa",
        desc: "Prosta zupa z płotki gotowana z mchem leśnym.",
        ingredients: [
          { itemId: "pospolita_plotka", qty: 2 },
          { itemId: "mech_lesny", qty: 1 },
        ],
        cookTimeMs: 300000,
        xpOnCook: 5,
        effect: { char_xp: 40 },
        minLevel: 1,
      },
      {
        id: "karp_duszony",
        name: "Karp Duszony",
        desc: "Wolno duszony karp z korzeniami leczniczymi.",
        ingredients: [
          { itemId: "pospolity_karp", qty: 1 },
          { itemId: "korzenie_lecznicze", qty: 1 },
        ],
        cookTimeMs: 360000,
        xpOnCook: 7,
        effect: { char_xp: 60 },
        minLevel: 1,
      },
      {
        id: "okon_ziolowy",
        name: "Okoń Ziołowy",
        desc: "Okoń z bagiennych wód z mchem leśnym.",
        ingredients: [
          { itemId: "bagienny_okon", qty: 2 },
          { itemId: "mech_lesny", qty: 1 },
        ],
        cookTimeMs: 300000,
        xpOnCook: 6,
        effect: { char_xp: 45 },
        minLevel: 1,
      },
      {
        id: "ukleja_pikantna",
        name: "Ukleja Pikantna",
        desc: "Ukleja marynowana w jadowitej jagodzie.",
        ingredients: [
          { itemId: "rzeczna_ukleja", qty: 3 },
          { itemId: "jadowita_jagoda", qty: 1 },
        ],
        cookTimeMs: 420000,
        xpOnCook: 8,
        effect: { fishing_xp: 100 },
        minLevel: 2,
      },
      {
        id: "leszcz_z_korzeniami",
        name: "Leszcz z Korzeniami",
        desc: "Leszcz z gorzkimi korzeniami.",
        ingredients: [
          { itemId: "maly_leszcz", qty: 2 },
          { itemId: "korzenie_gorcze", qty: 1 },
        ],
        cookTimeMs: 480000,
        xpOnCook: 9,
        effect: { foraging_xp: 50 },
        minLevel: 2,
      },
      {
        id: "karas_lawenda",
        name: "Karaś w Lawendzie",
        desc: "Górski karaś aromatyzowany lawendą.",
        ingredients: [
          { itemId: "gorski_karas", qty: 1 },
          { itemId: "gorska_lawenda", qty: 1 },
        ],
        cookTimeMs: 480000,
        xpOnCook: 10,
        effect: { char_xp: 70 },
        minLevel: 3,
      },
      {
        id: "zupa_mglistej",
        name: "Zupa z Mglistej Rosy",
        desc: "Zupa z płotki z magiczną mglistą rosą.",
        ingredients: [
          { itemId: "khorinis_plotka", qty: 2 },
          { itemId: "mglista_ros", qty: 1 },
        ],
        cookTimeMs: 540000,
        xpOnCook: 11,
        effect: { fishing_xp: 120 },
        minLevel: 3,
      },
      {
        id: "wegorzyca_torfowa",
        name: "Węgorzyca Torfowa",
        desc: "Wędzona węgorzyca z torfowca bagiennego.",
        ingredients: [
          { itemId: "maly_wegorzyca", qty: 1 },
          { itemId: "torfowiec", qty: 1 },
        ],
        cookTimeMs: 480000,
        xpOnCook: 10,
        effect: { char_xp: 80 },
        minLevel: 3,
      },
      {
        id: "piskorz_z_mechem",
        name: "Piskorz z Mchem",
        desc: "Pieczony piskorz z mchem leśnym.",
        ingredients: [
          { itemId: "wasaty_piskorz", qty: 2 },
          { itemId: "mech_lesny", qty: 2 },
        ],
        cookTimeMs: 600000,
        xpOnCook: 12,
        effect: { char_xp: 50, mining_xp: 30 },
        minLevel: 4,
      },
      {
        id: "makrela_kwiatowa",
        name: "Makrela Kwiatowa",
        desc: "Tłusta makrela z bagiennymi kwiatami.",
        ingredients: [
          { itemId: "tlusta_makrela", qty: 1 },
          { itemId: "bagienne_kwiaty", qty: 1 },
        ],
        cookTimeMs: 420000,
        xpOnCook: 9,
        effect: { char_xp: 65 },
        minLevel: 3,
      },
      {
        id: "sandacz_pieczony",
        name: "Sandacz Pieczony",
        desc: "Soczysty sandacz pieczony na lawendzie.",
        ingredients: [
          { itemId: "rzeczny_sandacz", qty: 1 },
          { itemId: "gorska_lawenda", qty: 1 },
        ],
        cookTimeMs: 720000,
        xpOnCook: 18,
        effect: { char_xp: 150 },
        minLevel: 5,
      },
      {
        id: "pstrag_ziolowy",
        name: "Pstrąg Ziołowy",
        desc: "Górski pstrąg z korzeniami leczniczymi.",
        ingredients: [
          { itemId: "gorski_pstrag", qty: 1 },
          { itemId: "korzenie_lecznicze", qty: 2 },
        ],
        cookTimeMs: 720000,
        xpOnCook: 20,
        effect: { fishing_xp: 200 },
        minLevel: 5,
      },
      {
        id: "lipien_mglisty",
        name: "Lipień Mglisty",
        desc: "Lipień gotowany z mglistą rosą.",
        ingredients: [
          { itemId: "srebrzysty_lipien", qty: 1 },
          { itemId: "mglista_ros", qty: 1 },
        ],
        cookTimeMs: 840000,
        xpOnCook: 22,
        effect: { foraging_xp: 120 },
        minLevel: 6,
      },
      {
        id: "szczupak_jadowity",
        name: "Szczupak z Jadowitą Jagodą",
        desc: "Nocny szczupak w jagodach.",
        ingredients: [
          { itemId: "nocny_szczupak", qty: 1 },
          { itemId: "jadowita_jagoda", qty: 2 },
        ],
        cookTimeMs: 900000,
        xpOnCook: 25,
        effect: { char_xp: 180 },
        minLevel: 6,
      },
      {
        id: "okon_gorzki",
        name: "Okoń z Korzeniami",
        desc: "Głębinowy okoń z gorzkimi korzeniami.",
        ingredients: [
          { itemId: "glebinowy_okon", qty: 1 },
          { itemId: "korzenie_gorcze", qty: 2 },
        ],
        cookTimeMs: 780000,
        xpOnCook: 21,
        effect: { char_xp: 160 },
        minLevel: 6,
      },
      {
        id: "wegorz_torfowy",
        name: "Węgorz Torfowy",
        desc: "Łąkowy węgorz z torfowcem.",
        ingredients: [
          { itemId: "lakowy_wegorz", qty: 1 },
          { itemId: "torfowiec", qty: 2 },
        ],
        cookTimeMs: 900000,
        xpOnCook: 24,
        effect: { char_xp: 170, mining_xp: 50 },
        minLevel: 7,
      },
      {
        id: "karp_wyprawa",
        name: "Karp Wyprawa",
        desc: "Tajemniczy karp z kwiatami bagiennymi.",
        ingredients: [
          { itemId: "tajemniczy_karp", qty: 1 },
          { itemId: "bagienne_kwiaty", qty: 2 },
        ],
        cookTimeMs: 1200000,
        xpOnCook: 30,
        effect: { expedition_charges: 1 },
        minLevel: 8,
      },
      {
        id: "ciernik_bagienny",
        name: "Ciernik Bagienny",
        desc: "Plamkowany ciernik z kwiatami bagiennymi.",
        ingredients: [
          { itemId: "plamkowany_ciernik", qty: 2 },
          { itemId: "bagienne_kwiaty", qty: 1 },
        ],
        cookTimeMs: 780000,
        xpOnCook: 20,
        effect: { fishing_xp: 180 },
        minLevel: 7,
      },
      {
        id: "rosol_rzeznicki",
        name: "Rosół Rzeźnicki",
        desc: "Bogaty rosół z rzeźnika bagien.",
        ingredients: [
          { itemId: "rzeznik_bagien", qty: 1 },
          { itemId: "mech_lesny", qty: 2 },
        ],
        cookTimeMs: 960000,
        xpOnCook: 26,
        effect: { char_xp: 200 },
        minLevel: 7,
      },
      {
        id: "leszcz_kucharski",
        name: "Leszcz Kucharski",
        desc: "Różowy leszcz z lawendą.",
        ingredients: [
          { itemId: "rozowy_leszcz", qty: 1 },
          { itemId: "gorska_lawenda", qty: 2 },
        ],
        cookTimeMs: 840000,
        xpOnCook: 22,
        effect: { cooking_xp: 150 },
        minLevel: 8,
      },
      {
        id: "sum_gorski",
        name: "Sum z Górskich Korzeni",
        desc: "Mroczny sum z gorzkimi korzeniami.",
        ingredients: [
          { itemId: "mroczny_sum", qty: 1 },
          { itemId: "korzenie_gorcze", qty: 3 },
        ],
        cookTimeMs: 1500000,
        xpOnCook: 45,
        effect: { char_xp: 400 },
        minLevel: 12,
      },
      {
        id: "wegorz_jadowity",
        name: "Węgorz w Jagodach",
        desc: "Krwawy węgorz w jadowitych jagodach.",
        ingredients: [
          { itemId: "krwawy_wegorz", qty: 1 },
          { itemId: "jadowita_jagoda", qty: 2 },
        ],
        cookTimeMs: 1500000,
        xpOnCook: 45,
        effect: { fishing_xp: 500 },
        minLevel: 12,
      },
      {
        id: "szczupak_mglisty",
        name: "Szczupak Mglisty",
        desc: "Srebrny szczupak z mglistą rosą.",
        ingredients: [
          { itemId: "srebrny_szczupak", qty: 1 },
          { itemId: "mglista_ros", qty: 2 },
        ],
        cookTimeMs: 1680000,
        xpOnCook: 50,
        effect: { char_xp: 350, foraging_xp: 150 },
        minLevel: 14,
      },
      {
        id: "okon_lawenda",
        name: "Złoty Okoń w Lawendzie",
        desc: "Złoty okoń z lawendą górską.",
        ingredients: [
          { itemId: "zloty_okon", qty: 1 },
          { itemId: "gorska_lawenda", qty: 2 },
        ],
        cookTimeMs: 1680000,
        xpOnCook: 52,
        effect: { char_xp: 300, fishing_xp: 300 },
        minLevel: 14,
      },
      {
        id: "albinos_torfowy",
        name: "Albinos w Torfie",
        desc: "Jaskiniowy albinos w torfowcu.",
        ingredients: [
          { itemId: "jaskiniowy_albinos", qty: 1 },
          { itemId: "torfowiec", qty: 3 },
        ],
        cookTimeMs: 1800000,
        xpOnCook: 55,
        effect: { expedition_charges: 2 },
        minLevel: 16,
      },
      {
        id: "brzana_ognista",
        name: "Ognista Brzana Pieczona",
        desc: "Brzana z termalnych źródeł z korzeniami.",
        ingredients: [
          { itemId: "ognista_brzana", qty: 1 },
          { itemId: "korzenie_gorcze", qty: 2 },
        ],
        cookTimeMs: 1800000,
        xpOnCook: 55,
        effect: { char_xp: 450 },
        minLevel: 16,
      },
      {
        id: "tolpyga_gornicza",
        name: "Tołpyga Górnicza",
        desc: "Nocna tołpyga z kwiatami bagiennymi.",
        ingredients: [
          { itemId: "nocna_tolpyga", qty: 1 },
          { itemId: "bagienne_kwiaty", qty: 2 },
        ],
        cookTimeMs: 1800000,
        xpOnCook: 55,
        effect: { mining_xp: 300 },
        minLevel: 16,
      },
      {
        id: "pierogi_glebin",
        name: "Pierogi z Głębin",
        desc: "Pierogi z sumem i złotym okoniem.",
        ingredients: [
          { itemId: "mroczny_sum", qty: 1 },
          { itemId: "zloty_okon", qty: 1 },
          { itemId: "korzenie_lecznicze", qty: 2 },
        ],
        cookTimeMs: 2400000,
        xpOnCook: 75,
        effect: {
          char_xp: 600,
          fishing_xp: 50,
          foraging_xp: 50,
          mining_xp: 50,
          cooking_xp: 50,
        },
        minLevel: 20,
      },
      {
        id: "rosol_mistrza",
        name: "Rosół Mistrza",
        desc: "Rosół z szczupaka i sandacza z mglistą rosą.",
        ingredients: [
          { itemId: "nocny_szczupak", qty: 1 },
          { itemId: "rzeczny_sandacz", qty: 1 },
          { itemId: "mglista_ros", qty: 2 },
        ],
        cookTimeMs: 2100000,
        xpOnCook: 65,
        effect: { char_xp: 500, expedition_charges: 2 },
        minLevel: 18,
      },
      {
        id: "uczta_khorinis",
        name: "Uczta Khorinis",
        desc: "Wielka uczta z najlepszych ryb i ziół.",
        ingredients: [
          { itemId: "gorski_pstrag", qty: 1 },
          { itemId: "srebrzysty_lipien", qty: 1 },
          { itemId: "gorska_lawenda", qty: 2 },
          { itemId: "bagienne_kwiaty", qty: 2 },
        ],
        cookTimeMs: 2700000,
        xpOnCook: 90,
        effect: {
          char_xp: 500,
          fishing_xp: 100,
          foraging_xp: 100,
          mining_xp: 100,
          cooking_xp: 100,
          expedition_charges: 3,
        },
        minLevel: 25,
      },
    ];
    list.forEach(function (rec) {
      r[rec.id] = rec;
    });
    return r;
  })();

  var _COOK_QUALITY_NAMES = {
    1: "Zwykła",
    2: "Dobra",
    3: "Wyśmienita",
    4: "Mistrzowska",
  };
  var _COOK_QUALITY_COLORS = {
    1: "#9a9a8e",
    2: "#4a9eff",
    3: "#a855f7",
    4: "#f59e0b",
  };
  var _COOK_ITEM_NAMES = {
    pospolita_plotka: "Pospolita Płoć",
    pospolity_karp: "Pospolity Karp",
    bagienny_okon: "Bagienny Okoń",
    rzeczna_ukleja: "Rzeczna Ukleja",
    maly_leszcz: "Mały Leszcz",
    gorski_karas: "Górski Karaś",
    khorinis_plotka: "Khoriniska Płotka",
    maly_wegorzyca: "Mały Węgorzyca",
    wasaty_piskorz: "Wąsaty Piskorz",
    tlusta_makrela: "Tłusta Makrela",
    rzeczny_sandacz: "Rzeczny Sandacz",
    gorski_pstrag: "Górski Pstrąg",
    srebrzysty_lipien: "Srebrzysty Lipień",
    nocny_szczupak: "Nocny Szczupak",
    glebinowy_okon: "Głębinowy Okoń",
    lakowy_wegorz: "Łąkowy Węgorz",
    tajemniczy_karp: "Tajemniczy Karp",
    plamkowany_ciernik: "Plamkowany Ciernik",
    rzeznik_bagien: "Rzeźnik Bagien",
    rozowy_leszcz: "Różowy Leszcz",
    mroczny_sum: "Mroczny Sum",
    krwawy_wegorz: "Krwawy Węgorz",
    srebrny_szczupak: "Srebrny Szczupak",
    zloty_okon: "Złoty Okoń",
    jaskiniowy_albinos: "Jaskiniowy Albinos",
    ognista_brzana: "Ognista Brzana",
    nocna_tolpyga: "Nocna Tołpyga",
    mech_lesny: "Mech Leśny",
    korzenie_lecznicze: "Korzenie Lecznicze",
    jadowita_jagoda: "Jadowita Jagoda",
    torfowiec: "Torfowiec",
    bagienne_kwiaty: "Bagienne Kwiaty",
    korzenie_gorcze: "Gorzkie Korzenie",
    gorska_lawenda: "Górska Lawenda",
    mglista_ros: "Mglista Rosa",
    cienistrawa: "Cienistrawa",
  };

  function _fmtCookMs(ms) {
    var s = Math.ceil(ms / 1000);
    var m = Math.floor(s / 60);
    s = s % 60;
    if (m === 0) return s + "s";
    return m + "min " + (s > 0 ? s + "s" : "");
  }

  function _cookEffectLabel(effect) {
    if (!effect) return "";
    var parts = [];
    if (effect.char_xp) parts.push("+" + effect.char_xp + " EXP postaci");
    if (effect.fishing_xp)
      parts.push("+" + effect.fishing_xp + " EXP wędkarstwa");
    if (effect.foraging_xp)
      parts.push("+" + effect.foraging_xp + " EXP zbieractwa");
    if (effect.mining_xp) parts.push("+" + effect.mining_xp + " EXP wydobycia");
    if (effect.cooking_xp)
      parts.push("+" + effect.cooking_xp + " EXP gotowania");
    if (effect.expedition_charges)
      parts.push("+" + effect.expedition_charges + " ładunek wyprawy");
    return parts.join(", ");
  }

  App.onCookingComplete = function (data) {
    var char = App.state.character;
    if (char) {
      char.activity = data.activity || { type: null };
      if (data.inventory) char.inventory = data.inventory;
      if (!char.cooking) char.cooking = {};
      if (data.cookingLevel !== undefined)
        char.cooking.level = data.cookingLevel;
      if (data.cookingXp !== undefined) char.cooking.xp = data.cookingXp;
      if (data.recipeBook !== undefined)
        char.cooking.recipeBook = data.recipeBook;
      App.fixServerTimestamps(char);
    }
    var qn = _COOK_QUALITY_NAMES[data.quality] || "";
    var rec = App._COOKING_RECIPES[data.recipeId];
    var rName = rec ? rec.name : data.recipeId;
    var msg = "Ugotowano: " + rName;
    if (data.quality > 1) msg += " (" + qn + ")";
    App.showNotification(msg, "success");
    if (App.state.currentSection === "cooking") App.renderCookingView();
    if (App.state.currentSection === "bag") App.renderBag();
    App.renderActivityDisplay();
    if (char) App.updateCharacterUI(char);
  };

  App.eatDish = async function (itemId) {
    var char = App.state.character;
    if (!char) return;
    var today = App.todayDateStr();
    var mealsToday =
      char.cooking && char.cooking.mealDate === today
        ? char.cooking.mealsToday || 0
        : 0;
    if (mealsToday >= 20) {
      App.showNotification(
        "Dzienny limit posiłków (20) został osiągnięty. Reset o północy.",
        "error",
      );
      return;
    }
    try {
      var token = localStorage.getItem("mg_token");
      var res = await fetch("/api/cooking/eat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ itemId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      if (data.inventory) char.inventory = data.inventory;
      if (data.level !== undefined) char.level = data.level;
      if (data.exp !== undefined) char.exp = data.exp;
      if (data.miningLevel !== undefined) char.miningLevel = data.miningLevel;
      if (data.miningXp !== undefined) char.miningXp = data.miningXp;
      if (data.foragingLevel !== undefined)
        char.foragingLevel = data.foragingLevel;
      if (data.foragingXp !== undefined) char.foragingXp = data.foragingXp;
      if (data.fishing && char.fishing) {
        char.fishing.level = data.fishing.level;
        char.fishing.xp = data.fishing.xp;
      }
      if (data.cooking) {
        if (!char.cooking) char.cooking = {};
        char.cooking.level = data.cooking.level;
        char.cooking.xp = data.cooking.xp;
        char.cooking.mealsToday = data.mealsToday;
        char.cooking.mealDate = today;
      }
      if (data.bonusExpeditionCharges !== undefined)
        char.bonusExpeditionCharges = data.bonusExpeditionCharges;
      var gained = data.gained || {};
      var parts = [];
      if (gained.char_xp) parts.push("+" + gained.char_xp + " EXP");
      if (gained.fishing_xp)
        parts.push("+" + gained.fishing_xp + " EXP wędkarstwa");
      if (gained.foraging_xp)
        parts.push("+" + gained.foraging_xp + " EXP zbieractwa");
      if (gained.mining_xp)
        parts.push("+" + gained.mining_xp + " EXP wydobycia");
      if (gained.cooking_xp)
        parts.push("+" + gained.cooking_xp + " EXP gotowania");
      if (gained.expedition_charges)
        parts.push("+" + gained.expedition_charges + " ładunek wyprawy");
      App.sounds.play("EAT_MEAT.WAV");
      App.showNotification(
        "Smacznego! " + (parts.length ? parts.join(", ") : ""),
        "success",
      );
      App.updateCharacterUI(char);
      if (App.state.currentSection === "bag") App.renderBag();
      if (App.state.currentSection === "cooking") App.renderCookingView();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.startCooking = async function (recipeId, force) {
    var char = App.state.character;
    if (!char) return;
    try {
      var token = localStorage.getItem("mg_token");
      var res = await fetch("/api/cooking/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ recipeId, force: !!force }),
      });
      var data = await res.json();
      if (!res.ok) {
        if (data.code === "activity_active") {
          var labels = {
            hunting: "polowanie",
            guard: "wartę",
            foraging: "zbieractwo",
            fishing: "wędkowanie",
            brewing: "warzenie",
            mining: "wydobycie",
            cooking: "gotowanie",
          };
          var cur = labels[data.currentActivity] || data.currentActivity;
          var _ok = await App.showConfirmAsync(
            "Twoja postać jest zajęta",
            "Aktualnie trwa " + cur + ". Przerwać i rozpocząć gotowanie?",
          );
          if (_ok) return App.startCooking(recipeId, true);
        } else {
          App.showNotification(data.error || "Błąd", "error");
        }
        return;
      }
      char.activity = data.activity || char.activity;
      if (data.inventory) char.inventory = data.inventory;
      App.fixServerTimestamps(char);
      App.sounds.play("PAN_FRYING_SHORT.WAV");
      App.showNotification("Rozpoczęto gotowanie!", "success");
      App.renderCookingView();
      App.renderActivityDisplay();
      App._updateActivityTimers();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.addCookingQueue = async function (recipeId) {
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/cooking/queue-add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ recipeId }),
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      var char = App.state.character;
      if (char) {
        char.activity = data.activity || char.activity;
        if (data.inventory) char.inventory = data.inventory;
        App.fixServerTimestamps(char);
      }
      App.showNotification("Dodano do kolejki!", "success");
      App.renderCookingView();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.stopCooking = async function () {
    if (
      !(await App.showConfirmAsync(
        "Przerwać gotowanie?",
        "Składniki zostaną zwrócone.",
      ))
    )
      return;
    var token = localStorage.getItem("mg_token");
    try {
      var res = await fetch("/api/cooking/stop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
      });
      var data = await res.json();
      if (!res.ok) {
        App.showNotification(data.error || "Błąd", "error");
        return;
      }
      var char = App.state.character;
      if (char) {
        char.activity = { type: null };
        if (data.inventory) char.inventory = data.inventory;
      }
      App.showNotification(
        "Gotowanie przerwane — składniki zwrócone.",
        "success",
      );
      App.renderCookingView();
      App.renderActivityDisplay();
    } catch (e) {
      App.showNotification("Błąd połączenia", "error");
    }
  };

  App.renderCookingView = function () {
    var container = document.getElementById("cooking-container");
    if (!container) return;
    var char = App.state.character;
    if (!char) {
      container.innerHTML = '<div class="info-box">Brak danych postaci.</div>';
      return;
    }
    var cooking = char.cooking || {};
    var cLevel = cooking.level || 1;
    var cXp = cooking.xp || 0;
    var today = App.todayDateStr();
    var mealsToday = cooking.mealDate === today ? cooking.mealsToday || 0 : 0;
    var inv = char.inventory || [];
    var activity = char.activity || {};
    var isCooking = activity.type === "cooking";

    function _cXpNeeded(lv) {
      if (lv < 1) lv = 1;
      if (lv <= 5) return lv * 100;
      if (lv <= 15) return Math.floor(500 + (lv - 5) * 250);
      if (lv <= 30) return Math.floor(3000 + (lv - 15) * 700);
      if (lv <= 50) return Math.floor(13500 + (lv - 30) * 2200);
      if (lv <= 80) return Math.floor(57500 + (lv - 50) * 7000);
      if (lv <= 120) return Math.floor(267500 + (lv - 80) * 23000);
      return Math.floor(1187500 + (lv - 120) * 75000);
    }
    var xpNeeded = _cXpNeeded(cLevel);
    var xpPct =
      xpNeeded > 0 ? Math.min(100, Math.round((cXp / xpNeeded) * 100)) : 100;

    function _qualityChances(lv) {
      if (lv <= 10) return { 1: 100, 2: 0, 3: 0, 4: 0 };
      if (lv <= 25) return { 1: 70, 2: 30, 3: 0, 4: 0 };
      if (lv <= 50) return { 1: 40, 2: 45, 3: 15, 4: 0 };
      if (lv <= 100) return { 1: 20, 2: 40, 3: 30, 4: 10 };
      return { 1: 5, 2: 30, 3: 45, 4: 20 };
    }
    var chances = _qualityChances(cLevel);

    var html = "";

    html +=
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px">';
    html +=
      '<div class="stat-card"><div class="sc-val" style="color:#f59e0b">Poz. ' +
      cLevel +
      '</div><div class="sc-label">Gotowanie</div></div>';
    html +=
      '<div class="stat-card"><div class="sc-val" style="color:#f59e0b">' +
      cXp +
      "/" +
      xpNeeded +
      '</div><div class="sc-label">EXP gotowania</div></div>';
    html +=
      '<div class="stat-card"><div class="sc-val" style="color:#81c784">' +
      mealsToday +
      '/20</div><div class="sc-label">Posiłki dziś</div></div>';
    if (char.bonusExpeditionCharges)
      html +=
        '<div class="stat-card"><div class="sc-val" style="color:#f59e0b">+' +
        char.bonusExpeditionCharges +
        '</div><div class="sc-label">Bon. ładunki wyprawy</div></div>';
    html += "</div>";

    html +=
      '<div style="margin-bottom:10px;padding:8px 12px;background:var(--bg2);border:1px solid var(--border);border-radius:6px;font-size:0.8rem">';
    html +=
      '<span style="color:var(--text3)">Jakość przy poziomie ' +
      cLevel +
      ":</span> ";
    [1, 2, 3, 4].forEach(function (q) {
      if (!chances[q]) return;
      html +=
        '<span style="color:' +
        _COOK_QUALITY_COLORS[q] +
        ';margin-right:8px">' +
        _COOK_QUALITY_NAMES[q] +
        " " +
        chances[q] +
        "%</span>";
    });
    html += "</div>";

    var _cookWxEff = App._weatherCurrentEffect || null;
    var _cookSpeedBonus =
      _cookWxEff && _cookWxEff.type === "cook_speed_pct" ? _cookWxEff.value : 0;
    if (_cookSpeedBonus > 0) {
      html +=
        '<div style="margin-bottom:10px;padding:7px 12px;background:rgba(74,176,74,0.08);border:1px solid rgba(74,176,74,0.35);border-radius:6px;font-size:0.82rem;color:#4ab04a">Pogoda: <strong>Czas gotowania skrócony o ' +
        _cookSpeedBonus +
        "%</strong></div>";
    }
    if (isCooking) {
      var rec = App._COOKING_RECIPES[activity.recipeId];
      var rName = rec ? rec.name : activity.recipeId;
      var remMs = Math.max(0, (activity.cookEndTime || 0) - Date.now());
      var queue = activity.cookQueue || [];
      html +=
        '<div style="padding:14px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.3);border-radius:8px;margin-bottom:14px">';
      html +=
        '<div style="font-weight:600;margin-bottom:6px;color:#f59e0b">🍳 Gotowanie w toku</div>';
      html +=
        '<div style="margin-bottom:4px"><strong>' + rName + "</strong></div>";
      html +=
        '<div id="cooking-timer" style="font-size:0.85rem;color:var(--text3);margin-bottom:8px">Pozostało: ' +
        _fmtCookMs(remMs) +
        "</div>";
      if (queue.length > 0) {
        html +=
          '<div style="font-size:0.8rem;color:var(--text3);margin-bottom:6px">Kolejka (' +
          queue.length +
          "/5):</div>";
        queue.forEach(function (q, i) {
          var qr = App._COOKING_RECIPES[q.recipeId];
          html +=
            '<div style="font-size:0.8rem;padding:2px 0">' +
            (i + 1) +
            ". " +
            (qr ? qr.name : q.recipeId) +
            "</div>";
        });
      } else {
        html +=
          '<div style="font-size:0.8rem;color:var(--text3);margin-bottom:6px">Kolejka pusta</div>';
      }
      html +=
        '<button class="btn btn-sm btn-secondary" onclick="App.stopCooking()" style="margin-top:6px;background:#7f1d1d">Przerwij gotowanie</button>';
      html += "</div>";
    }

    var recipeBook = cooking.recipeBook || {};
    var totalRecipes = Object.keys(App._COOKING_RECIPES).length;
    var discoveredCount = Object.keys(recipeBook).length;
    html +=
      '<div style="margin-bottom:14px;padding:10px 14px;background:var(--bg2);border:1px solid var(--border);border-radius:8px">';
    html +=
      '<div style="font-weight:600;margin-bottom:8px;color:var(--text)">Księga Przepisów <span style="font-size:0.8rem;font-weight:400;color:var(--text3)">(' +
      discoveredCount +
      "/" +
      totalRecipes +
      " odkrytych)</span></div>";
    if (discoveredCount === 0) {
      html +=
        '<div style="font-size:0.85rem;color:var(--text3)">Ugotuj dowolne danie, aby odkryć pierwszy przepis.</div>';
    } else {
      html += '<div style="display:flex;flex-wrap:wrap;gap:6px">';
      Object.keys(recipeBook).forEach(function (rid) {
        var entry = recipeBook[rid];
        var r = App._COOKING_RECIPES[rid];
        if (!r) return;
        html +=
          '<div style="padding:4px 10px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:20px;font-size:0.8rem">';
        html +=
          r.name +
          ' <span style="color:var(--text3)">×' +
          (entry.count || 0) +
          "</span>";
        html += "</div>";
      });
      html += "</div>";
    }
    html += "</div>";

    html +=
      '<div style="margin-bottom:8px;font-weight:600;color:var(--text)">Przepisy</div>';
    var recipes = Object.values(App._COOKING_RECIPES);
    recipes.forEach(function (rec) {
      var canLevel = cLevel >= rec.minLevel;
      var canAfford = rec.ingredients.every(function (ing) {
        var slot = inv.find(function (x) {
          return x.itemId === ing.itemId;
        });
        return slot && slot.quantity >= ing.qty;
      });
      var locked = !canLevel;
      html +=
        '<div style="padding:10px 12px;margin-bottom:8px;background:var(--bg2);border:1px solid var(--border);border-radius:6px;' +
        (locked ? "opacity:0.5;" : "") +
        '">';
      html +=
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">';
      html += '<div style="flex:1;min-width:200px">';
      html +=
        '<div style="font-weight:600;margin-bottom:2px">' +
        rec.name +
        (locked
          ? ' <span style="color:#9a9a8e;font-size:0.75rem">(wymaga poz. ' +
            rec.minLevel +
            ")</span>"
          : "") +
        "</div>";
      html +=
        '<div style="font-size:0.8rem;color:var(--text3);margin-bottom:4px">' +
        rec.desc +
        "</div>";
      html += '<div style="font-size:0.78rem;margin-bottom:4px">';
      html += '<span style="color:var(--text3)">Składniki: </span>';
      rec.ingredients.forEach(function (ing) {
        var slot = inv.find(function (x) {
          return x.itemId === ing.itemId;
        });
        var have = slot ? slot.quantity : 0;
        var enough = have >= ing.qty;
        html +=
          '<span style="color:' +
          (enough ? "#81c784" : "#e57373") +
          ';margin-right:6px">' +
          (_COOK_ITEM_NAMES[ing.itemId] || ing.itemId) +
          " x" +
          ing.qty +
          " (" +
          have +
          ")</span>";
      });
      html += "</div>";
      html +=
        '<div style="font-size:0.78rem;color:#f59e0b">Efekt: ' +
        _cookEffectLabel(rec.effect) +
        "</div>";
      var _effCookMs =
        _cookSpeedBonus > 0
          ? Math.round(rec.cookTimeMs * (1 - _cookSpeedBonus / 100))
          : rec.cookTimeMs;
      var _cookTimeStr =
        _cookSpeedBonus > 0
          ? '<span style="text-decoration:line-through;opacity:0.5">' +
            _fmtCookMs(rec.cookTimeMs) +
            '</span> <span style="color:#4ab04a">' +
            _fmtCookMs(_effCookMs) +
            "</span>"
          : _fmtCookMs(rec.cookTimeMs);
      html +=
        '<div style="font-size:0.75rem;color:var(--text3)">Czas: ' +
        _cookTimeStr +
        " · +" +
        rec.xpOnCook +
        " EXP gotowania</div>";
      html += "</div>";
      if (!locked) {
        html +=
          '<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">';
        if (!isCooking) {
          html +=
            '<button class="btn btn-sm btn-primary" ' +
            (canAfford ? "" : "disabled") +
            " onclick=\"App.startCooking('" +
            rec.id +
            "')\">Gotuj</button>";
        } else {
          var queue = (char.activity && char.activity.cookQueue) || [];
          html +=
            '<button class="btn btn-sm btn-secondary" ' +
            (canAfford && queue.length < 5 ? "" : "disabled") +
            " onclick=\"App.addCookingQueue('" +
            rec.id +
            "')\">Do kolejki</button>";
        }
        html += "</div>";
      }
      html += "</div>";
      html += "</div>";
    });

    container.innerHTML = html;
  };

  return App;
})();

App.init();
