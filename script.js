const GAME_DURATION = 15;
const WARNING_SECONDS = 5;
const PBKDF2_ITERATIONS = 120000;

const STORAGE_KEYS = {
  users: "pigeonTapUsers_v2",
  session: "pigeonTapSession_v2",
  customSkins: "pigeonTapCustomSkins_v1",
};

const MAX_TEAM_MEMBERS = 16;

// Логин администратора. Кнопка/доступ к админке скрыты — открываются только
// тапом по аватарке у пользователя с этим логином (case-insensitive).
const ADMIN_LOGIN = "polina";

function isAdminLogin(login) {
  return typeof login === "string" && login.trim().toLowerCase() === ADMIN_LOGIN;
}

// Множитель тапов в раунде, в зависимости от накопленного totalTaps игрока.
// Применяется к каждому тапу: при достижении порога каждый тап прибавляет N очков.
const TAP_MULTIPLIER_TIERS = [
  { min: 1_000_000, mult: 4 },
  { min: 500_000, mult: 3 },
  { min: 100_000, mult: 2 },
];

function getTapMultiplier(totalTaps) {
  const t = Number(totalTaps) || 0;
  for (const tier of TAP_MULTIPLIER_TIERS) {
    if (t >= tier.min) return tier.mult;
  }
  return 1;
}

function getNextMultiplierTier(totalTaps) {
  const t = Number(totalTaps) || 0;
  // Сортировано по убыванию, перевернём для поиска ближайшего порога сверху.
  const ascending = [...TAP_MULTIPLIER_TIERS].reverse();
  for (const tier of ascending) {
    if (t < tier.min) return tier;
  }
  return null;
}

// Базовый голубь (Muybridge) — открыт сразу для всех.
const DEFAULT_SKIN_ID = "skin-taps-base";
const DEFAULT_SKIN_IMAGE = "assets/pigeon-flap.gif";
const DEFAULT_SKIN_VIDEO = null; // Базовый — историческая gif, mp4-версии нет.

// Скины распределены по трекам:
//  - speed: за лучший результат за 15 секунд
//  - taps: за общее число тапов за всё время
//  - premium: требуется и общее число тапов, и сильный раунд
//
// `image` — путь до GIF-анимации, которая показывается и в галерее, и на игровом экране,
// и как аватарка в меню. CSS-фильтры больше не используются — у каждого голубя свой ролик.
const SKINS_TRACKS = {
  speed: [
    { id: "skin-stock", image: "assets/skins/skin-stock.gif", video: "assets/skins/skin-stock.mp4", minBestRound: 5, priceDonuts: 1, label: "Стоковый голубь" },
    { id: "skin-67", image: "assets/skins/skin-67.gif", video: "assets/skins/skin-67.mp4", minBestRound: 30, priceDonuts: 6, label: "67" },
    { id: "skin-popit", image: "assets/skins/skin-popit.gif", video: "assets/skins/skin-popit.mp4", minBestRound: 50, priceDonuts: 10, label: "Голубь-попит" },
    { id: "skin-schoolboy", image: "assets/skins/skin-schoolboy.gif", video: "assets/skins/skin-schoolboy.mp4", minBestRound: 75, priceDonuts: 15, label: "Скул бой" },
    { id: "skin-zubrila", image: "assets/skins/skin-zubrila.gif", video: "assets/skins/skin-zubrila.mp4", minBestRound: 100, priceDonuts: 20, label: "Зубрила" },
    { id: "skin-elsa", image: "assets/skins/skin-elsa.gif", video: "assets/skins/skin-elsa.mp4", minBestRound: 450, priceDonuts: 90, label: "Эльза" },
    { id: "skin-naruto", image: "assets/skins/skin-naruto.gif", video: "assets/skins/skin-naruto.mp4", minBestRound: 1000, priceDonuts: 200, label: "Наруто" },
    { id: "skin-spy", image: "assets/skins/skin-spy.gif", video: "assets/skins/skin-spy.mp4", minBestRound: 1500, priceDonuts: 300, label: "Голубь Шпиониро Голубиро" },
  ],
  taps: [
    { id: "skin-taps-base", image: DEFAULT_SKIN_IMAGE, video: DEFAULT_SKIN_VIDEO, minTotalTaps: 0, label: "Базовый голубь" },
    { id: "skin-battery", image: "assets/skins/skin-battery.gif", video: "assets/skins/skin-battery.mp4", minTotalTaps: 1000, priceDonuts: 1, label: "Батарейка" },
    { id: "skin-gamer", image: "assets/skins/skin-gamer.gif", video: "assets/skins/skin-gamer.mp4", minTotalTaps: 10000, priceDonuts: 10, label: "Игроман" },
    { id: "skin-pikmi", image: "assets/skins/skin-pikmi.gif", video: "assets/skins/skin-pikmi.mp4", minTotalTaps: 35000, priceDonuts: 35, label: "Пикми голубь" },
    { id: "skin-shrek", image: "assets/skins/skin-shrek.gif", video: "assets/skins/skin-shrek.mp4", minTotalTaps: 75000, priceDonuts: 75, label: "Шрек" },
    { id: "skin-rockers", image: "assets/skins/skin-rockers.gif", video: "assets/skins/skin-rockers.mp4", minTotalTaps: 150000, priceDonuts: 150, label: "Рокеры" },
  ],
  // Premium — открываются ТОЛЬКО за общее число тапов (без требования к раунду).
  premium: [
    { id: "skin-fiona", image: "assets/skins/skin-fiona.gif", video: "assets/skins/skin-fiona.mp4", minTotalTaps: 100000, priceDonuts: 200, label: "Фиона" },
    { id: "skin-fairy", image: "assets/skins/skin-fairy.gif", video: "assets/skins/skin-fairy.mp4", minTotalTaps: 250000, priceDonuts: 500, label: "Фея" },
    { id: "skin-lustra", image: "assets/skins/skin-lustra.gif", video: "assets/skins/skin-lustra.mp4", minTotalTaps: 500000, priceDonuts: 1000, label: "Голубь-люстра" },
    { id: "skin-rainbow", image: "assets/skins/skin-rainbow.gif", video: "assets/skins/skin-rainbow.mp4", minTotalTaps: 1000000, priceDonuts: 2000, label: "Радуга" },
  ],
};

// Пончики НЕ зарабатываются в игре — только выдаются админом
// (моделируем реальную монетизацию: пользователи их «покупают»).

// HTML-разметка плейсхолдера медиа для скина: <video> если есть mp4, иначе <img>.
function skinMediaHtml(skin, { className = "", alt = "", lazy = false, attrs = "" } = {}) {
  const poster = skin?.image || DEFAULT_SKIN_IMAGE;
  const video = skin?.video || null;
  const cls = className ? ` class="${className}"` : "";
  const altAttr = alt ? ` alt="${escapeHtml(alt)}"` : ' alt=""';
  const lazyAttr = lazy ? ' loading="lazy"' : "";
  if (video) {
    return (
      `<video${cls} src="${escapeHtml(video)}" poster="${escapeHtml(poster)}" ` +
      `autoplay loop muted playsinline preload="metadata" disablepictureinpicture ` +
      `aria-hidden="true"${attrs}></video>`
    );
  }
  return `<img${cls} src="${escapeHtml(poster)}"${altAttr}${lazyAttr}${attrs} draggable="false" />`;
}

// Подменяет media-элемент (<img>/<video>) внутри контейнера на правильный для скина.
function setSkinMedia(container, skin, { alt = "" } = {}) {
  if (!container) return;
  const current = container.querySelector("img, video");
  const desiredVideo = skin?.video || null;
  const desiredSrc = desiredVideo || skin?.image || DEFAULT_SKIN_IMAGE;
  const isVideoEl = current && current.tagName === "VIDEO";
  const sameType = current && (desiredVideo ? isVideoEl : !isVideoEl);
  if (sameType && current.getAttribute("src") === desiredSrc) {
    if (!desiredVideo && alt) current.setAttribute("alt", alt);
    return;
  }
  if (current) current.remove();

  let next;
  if (desiredVideo) {
    next = document.createElement("video");
    next.src = desiredVideo;
    next.poster = skin?.image || DEFAULT_SKIN_IMAGE;
    next.autoplay = true;
    next.loop = true;
    next.muted = true;
    next.defaultMuted = true;
    next.playsInline = true;
    next.setAttribute("playsinline", "");
    next.setAttribute("webkit-playsinline", "");
    next.preload = "auto";
    next.disablePictureInPicture = true;
    next.setAttribute("aria-hidden", "true");
  } else {
    next = document.createElement("img");
    next.src = desiredSrc;
    if (alt) next.alt = alt;
    next.draggable = false;
  }
  container.appendChild(next);
  if (next.tagName === "VIDEO") {
    const playPromise = next.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  }
}

let ALL_SKINS = [...SKINS_TRACKS.speed, ...SKINS_TRACKS.taps, ...SKINS_TRACKS.premium];

function rebuildAllSkins() {
  ALL_SKINS = [...SKINS_TRACKS.speed, ...SKINS_TRACKS.taps, ...SKINS_TRACKS.premium];
}

// ============== Кастомные скины (добавляются админом) ==============
// Хранятся в localStorage как { speed: [...], taps: [...], premium: [...] }.
// Каждый кастомный скин имеет флаг `custom: true` и собственный id `custom-XXX`.

function loadCustomSkins() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.customSkins) || "null");
    if (!raw || typeof raw !== "object") return { speed: [], taps: [], premium: [] };
    return {
      speed: Array.isArray(raw.speed) ? raw.speed : [],
      taps: Array.isArray(raw.taps) ? raw.taps : [],
      premium: Array.isArray(raw.premium) ? raw.premium : [],
    };
  } catch {
    return { speed: [], taps: [], premium: [] };
  }
}

function saveCustomSkins(data) {
  localStorage.setItem(STORAGE_KEYS.customSkins, JSON.stringify(data));
}

function applyCustomSkinsToTracks() {
  // Снимаем все ранее замерженные кастомные скины,
  // потом мерджим текущее состояние из localStorage.
  for (const key of ["speed", "taps", "premium"]) {
    SKINS_TRACKS[key] = SKINS_TRACKS[key].filter((s) => !s.custom);
  }
  const custom = loadCustomSkins();
  for (const key of ["speed", "taps", "premium"]) {
    SKINS_TRACKS[key].push(...custom[key]);
  }
  rebuildAllSkins();
}

// Применяем сразу при загрузке модуля.
applyCustomSkinsToTracks();

// Сопоставление старых id (из предыдущих версий) на новые ближайшие по тиру —
// чтобы у тех, кто уже играл, не ломался equippedSkin в localStorage.
const LEGACY_EQUIP_MAP = {
  "skin-default": "skin-taps-base",
  "skin-bronze": "skin-battery",
  "skin-silver": "skin-lustra",
  "skin-gold": "skin-gamer",
  "skin-neon": "skin-67",
  "skin-rainbow": "skin-rainbow",
  "skin-speed-streak": "skin-67",
  "skin-speed-blaze": "skin-popit",
  "skin-taps-bronze": "skin-battery",
  "skin-taps-silver": "skin-lustra",
  "skin-taps-gold": "skin-gamer",
  "skin-taps-veteran": "skin-pikmi",
  "skin-premium-elite": "skin-spy",
  "skin-premium-royal": "skin-rainbow",
};

function getSkinDef(id) {
  return ALL_SKINS.find((s) => s.id === id);
}

function isSkinUnlocked(skin, user) {
  // Админ может выдать любой скин — он всегда доступен.
  if (Array.isArray(user?.grantedSkins) && user.grantedSkins.includes(skin.id)) {
    return true;
  }
  const taps = user.totalTaps ?? 0;
  const best = user.bestRound ?? 0;
  if (skin.minTotalTaps != null && taps < skin.minTotalTaps) return false;
  if (skin.minBestRound != null && best < skin.minBestRound) return false;
  return true;
}

function migrateEquippedSkinId(rawId) {
  if (!rawId) return DEFAULT_SKIN_ID;
  return LEGACY_EQUIP_MAP[rawId] ?? rawId;
}

function getEffectiveEquippedSkin(user) {
  const id = migrateEquippedSkinId(user.equippedSkin);
  const skin = getSkinDef(id);
  if (skin && isSkinUnlocked(skin, user)) return id;
  return DEFAULT_SKIN_ID;
}

function lockedRequirementsLines(skin, user) {
  const taps = user.totalTaps ?? 0;
  const best = user.bestRound ?? 0;
  const parts = [];
  if (skin.minTotalTaps != null && taps < skin.minTotalTaps) {
    parts.push(`Тапов всего: ${skin.minTotalTaps} (не хватает ${skin.minTotalTaps - taps})`);
  }
  if (skin.minBestRound != null && best < skin.minBestRound) {
    parts.push(`Лучший раунд: ${skin.minBestRound} тапов (не хватает ${skin.minBestRound - best})`);
  }
  return parts;
}

function modalLockedStatus(skin, user) {
  const lines = lockedRequirementsLines(skin, user);
  return lines.length ? lines.join(" · ") : "Закрыто";
}

const tabLogin = document.getElementById("tabLogin");
const tabRegister = document.getElementById("tabRegister");
const panelLogin = document.getElementById("panelLogin");
const panelRegister = document.getElementById("panelRegister");

const loginUserInput = document.getElementById("loginUser");
const loginPassInput = document.getElementById("loginPass");
const loginBtn = document.getElementById("loginBtn");

const regUserInput = document.getElementById("regUser");
const regPassInput = document.getElementById("regPass");
const registerBtn = document.getElementById("registerBtn");

const authCard = document.getElementById("authCard");
const appShell = document.getElementById("appShell");

// Экраны
const screenMenu = document.getElementById("screenMenu");
const screenGame = document.getElementById("screenGame");
const screenSkins = document.getElementById("screenSkins");
const screenRecords = document.getElementById("screenRecords");
const allScreens = [screenMenu, screenGame, screenSkins, screenRecords];

// Меню
const menuPlayerName = document.getElementById("menuPlayerName");
const menuLogoutBtn = document.getElementById("menuLogoutBtn");
const menuSpeedValue = document.getElementById("menuSpeedValue");
const menuTotalValue = document.getElementById("menuTotalValue");
const menuDonutsValue = document.getElementById("menuDonutsValue");
const menuBonusBadge = document.getElementById("menuBonusBadge");
const menuBonusProgress = document.getElementById("menuBonusProgress");
const menuBonusFill = document.getElementById("menuBonusFill");

// Игровой экран
const gearBtn = document.getElementById("gearBtn");
const gearPopup = document.getElementById("gearPopup");
const gearPopupClose = document.getElementById("gearPopupClose");
const playBonusHint = document.getElementById("playBonusHint");
const playBonusMult = document.getElementById("playBonusMult");

// Поп-ап выбора раздела скинов и его кнопки
const skinsChoicePopup = document.getElementById("skinsChoicePopup");
const skinsChoiceClose = document.getElementById("skinsChoiceClose");
const skinsTabs = document.getElementById("skinsTabs");
const menuPlayerAvatar = document.getElementById("menuPlayerAvatar");

// Админка
const adminPanel = document.getElementById("adminPanel");
const adminPanelClose = document.getElementById("adminPanelClose");
const adminSearchInput = document.getElementById("adminSearchInput");
const adminResults = document.getElementById("adminResults");
const adminSkinsPanel = document.getElementById("adminSkinsPanel");
const adminSkinsBack = document.getElementById("adminSkinsBack");
const adminTargetLogin = document.getElementById("adminTargetLogin");
const adminDonutsValue = document.getElementById("adminDonutsValue");
const adminDonutsCustom = document.getElementById("adminDonutsCustom");
const adminDonutsApply = document.getElementById("adminDonutsApply");
const adminDonutsControls = document.querySelectorAll(".admin-donut-btn[data-donuts]");
const adminDeleteUserBtn = document.getElementById("adminDeleteUserBtn");
const adminTabs = document.getElementById("adminTabs");
const adminTabPanels = document.querySelectorAll("[data-admin-tab-panel]");
const adminSkinForm = document.getElementById("adminSkinForm");
const adminSkinName = document.getElementById("adminSkinName");
const adminSkinTrack = document.getElementById("adminSkinTrack");
const adminSkinThreshold = document.getElementById("adminSkinThreshold");
const adminSkinThresholdLabel = document.getElementById("adminSkinThresholdLabel");
const adminSkinPrice = document.getElementById("adminSkinPrice");
const adminSkinVideoFile = document.getElementById("adminSkinVideoFile");
const adminSkinImageFile = document.getElementById("adminSkinImageFile");
const adminSkinVideoFileName = document.getElementById("adminSkinVideoFileName");
const adminSkinImageFileName = document.getElementById("adminSkinImageFileName");
const adminSkinFormStatus = document.getElementById("adminSkinFormStatus");
const adminCustomList = document.getElementById("adminCustomList");

const leaderboardSection = document.getElementById("leaderboardSection");
const globalLeaderboardBody = document.getElementById("globalLeaderboardBody");
const teamLeaderboardBody = document.getElementById("teamLeaderboardBody");
const teamLoginPrompt = document.getElementById("teamLoginPrompt");
const teamPanel = document.getElementById("teamPanel");
const teamFriendLogin = document.getElementById("teamFriendLogin");
const teamAddBtn = document.getElementById("teamAddBtn");
const teamChips = document.getElementById("teamChips");
const teamMessage = document.getElementById("teamMessage");
const skinsOpenSpeed = document.getElementById("skinsOpenSpeed");
const skinsOpenTaps = document.getElementById("skinsOpenTaps");
const skinsOpenPremium = document.getElementById("skinsOpenPremium");
const skinsLockedSpeed = document.getElementById("skinsLockedSpeed");
const skinsLockedTaps = document.getElementById("skinsLockedTaps");
const skinsLockedPremium = document.getElementById("skinsLockedPremium");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const pigeonBtn = document.getElementById("pigeonBtn");
const scoreEl = document.getElementById("score");
const timerEl = document.getElementById("timer");
const maxTapsEl = document.getElementById("maxTaps");
const messageEl = document.getElementById("message");
const timerWrap = document.querySelector(".timer-wrap");
const playerSkinsDialog = document.getElementById("playerSkinsDialog");
const playerSkinsClose = document.getElementById("playerSkinsClose");
const playerSkinsTitle = document.getElementById("playerSkinsTitle");
const playerSkinsMeta = document.getElementById("playerSkinsMeta");
const playerSkinsGrid = document.getElementById("playerSkinsGrid");

let score = 0;
let timeLeft = GAME_DURATION;
let timerId = null;
let isRunning = false;
let currentLogin = "";
// Множитель фиксируется на момент старта раунда — чтобы цифра не «прыгала»,
// если игрок пересечёт следующий порог посреди раунда.
let roundMultiplier = 1;

function setupLeaderboardPlayerModal() {
  playerSkinsClose.addEventListener("click", () => playerSkinsDialog.close());

  playerSkinsDialog.addEventListener("click", (e) => {
    if (e.target === playerSkinsDialog) playerSkinsDialog.close();
  });

  leaderboardSection.addEventListener("click", (e) => {
    const row = e.target.closest("tr.lb-row[data-player-login]");
    if (!row) return;
    openPlayerSkinsModal(row.dataset.playerLogin);
  });

  leaderboardSection.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const row = e.target.closest("tr.lb-row[data-player-login]");
    if (!row) return;
    e.preventDefault();
    openPlayerSkinsModal(row.dataset.playerLogin);
  });

  teamPanel?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-remove-team]");
    if (!btn?.dataset.removeTeam) return;
    removeTeamMember(btn.dataset.removeTeam);
  });
}

setupLeaderboardPlayerModal();

function bindTeamControls() {
  teamAddBtn?.addEventListener("click", () => addTeamMember());
  teamFriendLogin?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTeamMember();
    }
  });
}

// ============= Навигация по экранам =============

function showScreen(name, opts = {}) {
  const map = {
    menu: screenMenu,
    game: screenGame,
    "my-skins": screenSkins,
    skins: screenSkins,
    records: screenRecords,
  };
  const target = map[name];
  if (!target) return;

  allScreens.forEach((s) => s?.classList.add("hidden"));
  target.classList.remove("hidden");

  // Белый фон в режиме игры (через body-класс)
  document.body.classList.toggle("game-active", target === screenGame);

  // Если уходим с игры посреди раунда — резетим
  if (target !== screenGame && isRunning) {
    resetGame();
  }

  // Скроллим экран наверх
  if (target === screenGame) {
    // Игровой экран — без скролла окна
  } else {
    target.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Экран скинов имеет два режима: "open" / "locked".
  if (target === screenSkins) {
    const view = opts.skinsView || screenSkins.dataset.skinsView || "open";
    setSkinsView(view);
  }

  if (target === screenMenu) updateMenuStats();
}

function setSkinsView(view) {
  if (!screenSkins) return;
  const v = view === "locked" ? "locked" : "open";
  screenSkins.dataset.skinsView = v;
  skinsTabs?.querySelectorAll("[data-skins-view]").forEach((btn) => {
    const isActive = btn.dataset.skinsView === v;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", isActive ? "true" : "false");
  });
}

function bindNavigation() {
  document.body.addEventListener("click", (e) => {
    // Открыть попап выбора раздела скинов (с главного меню)
    const skinsAction = e.target.closest('[data-action="open-skins-choice"]');
    if (skinsAction) {
      if (typeof skinsChoicePopup?.showModal === "function") {
        skinsChoicePopup.showModal();
      } else {
        // Фолбэк: сразу на экран
        showScreen("skins", { skinsView: "open" });
      }
      return;
    }

    const navBtn = e.target.closest("[data-go]");
    if (!navBtn) return;
    const dest = navBtn.dataset.go;
    const view = navBtn.dataset.skinsView;
    if (gearPopup?.open) gearPopup.close();
    if (skinsChoicePopup?.open) skinsChoicePopup.close();
    showScreen(dest, view ? { skinsView: view } : undefined);
  });

  // Переключение табов внутри экрана скинов
  skinsTabs?.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-skins-view]");
    if (!tab) return;
    setSkinsView(tab.dataset.skinsView);
  });

  gearBtn?.addEventListener("click", () => {
    if (typeof gearPopup?.showModal === "function") {
      gearPopup.showModal();
    }
  });
  gearPopupClose?.addEventListener("click", () => gearPopup?.close());
  gearPopup?.addEventListener("click", (e) => {
    if (e.target === gearPopup) gearPopup.close();
  });

  // Поп-ап выбора скинов: закрытие
  skinsChoiceClose?.addEventListener("click", () => skinsChoicePopup?.close());
  skinsChoicePopup?.addEventListener("click", (e) => {
    if (e.target === skinsChoicePopup) skinsChoicePopup.close();
  });

  menuLogoutBtn?.addEventListener("click", logout);
}

bindTeamControls();
bindNavigation();
bindAdminUI();
bindPwaInstall();
registerServiceWorker();
init();

// ============= PWA: установка и оффлайн =============

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  // SW работает только по http(s), на file:// — пропускаем тихо.
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
    return;
  }
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

let deferredInstallPrompt = null;

function bindPwaInstall() {
  const installBtn = document.getElementById("installAppBtn");
  const installHint = document.getElementById("installAppHint");
  if (!installBtn) return;

  // iOS Safari не поддерживает beforeinstallprompt — показываем подсказку
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if (isStandalone) {
    installBtn.hidden = true;
    if (installHint) installHint.hidden = true;
    return;
  }

  if (isIOS && installHint) {
    installHint.hidden = false;
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
    if (outcome === "accepted") {
      installBtn.hidden = true;
    }
    deferredInstallPrompt = null;
  });

  window.addEventListener("appinstalled", () => {
    installBtn.hidden = true;
    if (installHint) installHint.hidden = true;
  });
}

function openPlayerSkinsModal(login) {
  const users = loadUsers();
  const user = users[login];
  if (!user) return;

  const total = Number(user.totalTaps) || 0;
  const best = Number(user.bestRound) || 0;
  const equippedId = getEffectiveEquippedSkin(user);
  const equippedSkin = getSkinDef(equippedId);

  playerSkinsTitle.textContent = `Скины: ${login}`;
  playerSkinsMeta.textContent = `Всего тапов (накоплено): ${total} · Лучший за 15 сек: ${best} · Сейчас надето: ${equippedSkin?.label ?? "—"}`;

  function modalCard(skin) {
    const unlocked = isSkinUnlocked(skin, user);
    const active = equippedId === skin.id;
    let status;
    if (active && unlocked) status = "Открыт и надет";
    else if (unlocked) status = "Открыт";
    else status = modalLockedStatus(skin, user);

    const media = skinMediaHtml(skin, { alt: skin.label, lazy: true });
    return `
      <article class="skin-card skin-card-static ${active ? "equipped" : ""} ${unlocked ? "" : "locked"}">
        <div class="skin-thumb skin-thumb-image">
          ${media}
        </div>
        <div class="skin-card-body">
          <strong>${escapeHtml(skin.label)}</strong>
          <span class="skin-req">${escapeHtml(status)}</span>
        </div>
      </article>
    `;
  }

  playerSkinsGrid.innerHTML = `
    <div class="skins-modal-tracks">
      <section class="skins-modal-track">
        <h4 class="skins-modal-track-title skins-track-title-speed">Голуби за скорость</h4>
        <p class="skins-modal-track-desc">Лучший результат за 15 секунд</p>
        <div class="skins-gallery">${SKINS_TRACKS.speed.map(modalCard).join("")}</div>
      </section>
      <section class="skins-modal-track">
        <h4 class="skins-modal-track-title skins-track-title-taps">Голуби за общее число тапов</h4>
        <p class="skins-modal-track-desc">Всего тапов за всё время</p>
        <div class="skins-gallery">${SKINS_TRACKS.taps.map(modalCard).join("")}</div>
      </section>
      <section class="skins-modal-track skins-modal-track-premium">
        <h4 class="skins-modal-track-title skins-track-title-premium">
          <span class="premium-crown" aria-hidden="true">👑</span>
          Premium голуби
        </h4>
        <p class="skins-modal-track-desc">Открываются за общее число тапов</p>
        <div class="skins-gallery">${SKINS_TRACKS.premium.map(modalCard).join("")}</div>
      </section>
    </div>
  `;

  if (typeof playerSkinsDialog.showModal === "function") {
    playerSkinsDialog.showModal();
    playerSkinsClose.focus();
  }
}

// ============================================================
// АДМИНКА (Polina): скрытый доступ через клик по аватарке.
// ============================================================

let adminTargetUserLogin = null;

function updateAdminAvatarHook() {
  if (!menuPlayerAvatar) return;
  if (isAdminLogin(currentLogin)) {
    menuPlayerAvatar.classList.add("is-admin");
    menuPlayerAvatar.setAttribute("role", "button");
    menuPlayerAvatar.setAttribute("tabindex", "0");
    menuPlayerAvatar.setAttribute("aria-label", "Открыть админку");
  } else {
    menuPlayerAvatar.classList.remove("is-admin");
    menuPlayerAvatar.removeAttribute("role");
    menuPlayerAvatar.removeAttribute("tabindex");
    menuPlayerAvatar.removeAttribute("aria-label");
  }
}

function bindAdminUI() {
  if (!menuPlayerAvatar) return;

  const tryOpen = (e) => {
    if (!isAdminLogin(currentLogin)) return;
    e.preventDefault();
    e.stopPropagation();
    openAdminPanel();
  };
  menuPlayerAvatar.addEventListener("click", tryOpen);
  menuPlayerAvatar.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") tryOpen(e);
  });

  if (adminPanelClose) {
    adminPanelClose.addEventListener("click", () => adminPanel.close());
  }
  if (adminPanel) {
    adminPanel.addEventListener("click", (e) => {
      if (e.target === adminPanel) adminPanel.close();
    });
  }
  if (adminSearchInput) {
    adminSearchInput.addEventListener("input", () => {
      renderAdminResults(adminSearchInput.value);
    });
  }
  if (adminSkinsBack) {
    adminSkinsBack.addEventListener("click", () => {
      adminTargetUserLogin = null;
      adminSkinsPanel.classList.add("hidden");
      renderAdminResults(adminSearchInput?.value ?? "");
    });
  }

  // Кнопки быстрого изменения баланса (±1/±10/±100).
  adminDonutsControls.forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.getAttribute("data-donuts")) || 0;
      adjustDonuts(adminTargetUserLogin, delta);
    });
  });

  if (adminDonutsApply) {
    adminDonutsApply.addEventListener("click", () => {
      const raw = adminDonutsCustom?.value?.trim();
      const delta = Math.trunc(Number(raw));
      if (!Number.isFinite(delta) || delta === 0) return;
      adjustDonuts(adminTargetUserLogin, delta);
      if (adminDonutsCustom) adminDonutsCustom.value = "";
    });
  }
  if (adminDonutsCustom) {
    adminDonutsCustom.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        adminDonutsApply?.click();
      }
    });
  }

  // Удаление пользователя
  if (adminDeleteUserBtn) {
    adminDeleteUserBtn.addEventListener("click", () => {
      if (!adminTargetUserLogin) return;
      if (adminTargetUserLogin === currentLogin) {
        alert("Нельзя удалить аккаунт, под которым ты сейчас залогинен.");
        return;
      }
      const ok = confirm(
        `Удалить аккаунт «${adminTargetUserLogin}»? Действие необратимо.\n\n` +
          `Игрок будет также убран из команд других пользователей.`,
      );
      if (!ok) return;
      deleteUser(adminTargetUserLogin);
    });
  }

  // Вкладки
  if (adminTabs) {
    adminTabs.addEventListener("click", (e) => {
      const tab = e.target.closest(".admin-tab[data-admin-tab]");
      if (!tab) return;
      setAdminTab(tab.getAttribute("data-admin-tab"));
      if (tab.getAttribute("data-admin-tab") === "skins") renderAdminCustomList();
    });
  }

  // Подсказка порога зависит от трека
  if (adminSkinTrack && adminSkinThresholdLabel) {
    adminSkinTrack.addEventListener("change", () => {
      adminSkinThresholdLabel.textContent =
        adminSkinTrack.value === "speed"
          ? "Порог: рекорд за 15 сек"
          : "Порог: всего тапов";
    });
  }

  // Имя выбранного файла рядом с input
  if (adminSkinVideoFile) {
    adminSkinVideoFile.addEventListener("change", () => {
      adminSkinVideoFileName.textContent = adminSkinVideoFile.files[0]?.name || "не выбрано";
    });
  }
  if (adminSkinImageFile) {
    adminSkinImageFile.addEventListener("change", () => {
      adminSkinImageFileName.textContent = adminSkinImageFile.files[0]?.name || "не выбрано";
    });
  }

  // Сабмит формы добавления голубя
  if (adminSkinForm) {
    adminSkinForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleAdminAddSkin();
    });
  }

  // Удаление кастомных голубей
  if (adminCustomList) {
    adminCustomList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-delete-custom]");
      if (!btn) return;
      const skinId = btn.getAttribute("data-delete-custom");
      const ok = confirm("Удалить этого голубя? У игроков, у кого он надет, надетие сбросится.");
      if (!ok) return;
      deleteCustomSkin(skinId);
    });
  }
}

function adjustDonuts(login, delta) {
  if (!login || !Number.isFinite(delta) || delta === 0) return;
  const users = loadUsers();
  const user = users[login];
  if (!user) return;
  ensureDonuts(user);
  const next = Math.max(0, (user.donuts || 0) + delta);
  user.donuts = next;
  saveUsers(users);
  renderAdminSkins();
  if (login === currentLogin) {
    refreshProfileUI();
  }
}

function deleteUser(login) {
  const users = loadUsers();
  if (!users[login]) return;
  delete users[login];
  // Чистим из чужих команд
  for (const key of Object.keys(users)) {
    const u = users[key];
    if (Array.isArray(u.teamLogins)) {
      u.teamLogins = u.teamLogins.filter((l) => l !== login);
    }
  }
  saveUsers(users);
  adminTargetUserLogin = null;
  adminSkinsPanel.classList.add("hidden");
  renderAdminResults(adminSearchInput?.value ?? "");
  renderLeaderboard();
}

// ============== Добавление кастомного голубя ==============

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("read error"));
    reader.readAsDataURL(file);
  });
}

function setAdminFormStatus(text, kind = "") {
  if (!adminSkinFormStatus) return;
  adminSkinFormStatus.textContent = text;
  adminSkinFormStatus.classList.remove("error", "success");
  if (kind) adminSkinFormStatus.classList.add(kind);
}

async function handleAdminAddSkin() {
  if (!adminSkinForm) return;
  setAdminFormStatus("");

  const label = adminSkinName.value.trim();
  const track = adminSkinTrack.value;
  const threshold = Math.max(0, Math.floor(Number(adminSkinThreshold.value) || 0));
  const price = Math.max(0, Math.floor(Number(adminSkinPrice.value) || 0));
  const imageFile = adminSkinImageFile.files[0];
  const videoFile = adminSkinVideoFile.files[0];

  if (!label) {
    setAdminFormStatus("Укажи название.", "error");
    return;
  }
  if (!["speed", "taps", "premium"].includes(track)) {
    setAdminFormStatus("Выбери категорию.", "error");
    return;
  }
  if (!imageFile) {
    setAdminFormStatus("Загрузи картинку (GIF / WebP / PNG / JPEG).", "error");
    return;
  }
  // Лимиты, чтобы не упереться в localStorage (~5MB на origin)
  const MAX = 2.5 * 1024 * 1024;
  if (imageFile.size > MAX) {
    setAdminFormStatus(`Картинка слишком большая: ${(imageFile.size / 1024 / 1024).toFixed(1)} МБ. Максимум 2.5 МБ.`, "error");
    return;
  }
  if (videoFile && videoFile.size > MAX) {
    setAdminFormStatus(`Видео слишком большое: ${(videoFile.size / 1024 / 1024).toFixed(1)} МБ. Максимум 2.5 МБ.`, "error");
    return;
  }

  setAdminFormStatus("Загружаем…");

  let imageDataUrl, videoDataUrl;
  try {
    imageDataUrl = await fileToDataUrl(imageFile);
    if (videoFile) videoDataUrl = await fileToDataUrl(videoFile);
  } catch {
    setAdminFormStatus("Не удалось прочитать файл.", "error");
    return;
  }

  const newSkin = {
    id: `custom-${Date.now()}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    label,
    image: imageDataUrl,
    video: videoDataUrl || null,
    priceDonuts: price > 0 ? price : null,
    custom: true,
  };
  if (track === "speed") newSkin.minBestRound = threshold;
  else newSkin.minTotalTaps = threshold; // taps & premium

  const all = loadCustomSkins();
  all[track].push(newSkin);

  try {
    saveCustomSkins(all);
  } catch (err) {
    setAdminFormStatus("Не удалось сохранить — возможно, кончилось место в браузере. Попробуй файлы поменьше.", "error");
    return;
  }

  applyCustomSkinsToTracks();
  renderAdminCustomList();
  renderSkinsGallery();

  // Сброс формы
  adminSkinForm.reset();
  adminSkinVideoFileName.textContent = "не выбрано";
  adminSkinImageFileName.textContent = "не выбрано";
  adminSkinThresholdLabel.textContent = "Порог: рекорд за 15 сек";
  setAdminFormStatus(`Голубь «${label}» добавлен!`, "success");
}

function deleteCustomSkin(skinId) {
  if (!skinId) return;
  const all = loadCustomSkins();
  for (const key of ["speed", "taps", "premium"]) {
    all[key] = all[key].filter((s) => s.id !== skinId);
  }
  saveCustomSkins(all);

  // Сбросим этот скин у тех, у кого он надет / выдан
  const users = loadUsers();
  let dirty = false;
  for (const login of Object.keys(users)) {
    const u = users[login];
    if (Array.isArray(u.grantedSkins) && u.grantedSkins.includes(skinId)) {
      u.grantedSkins = u.grantedSkins.filter((id) => id !== skinId);
      dirty = true;
    }
    if (u.equippedSkin === skinId) {
      u.equippedSkin = DEFAULT_SKIN_ID;
      dirty = true;
    }
  }
  if (dirty) saveUsers(users);

  applyCustomSkinsToTracks();
  renderAdminCustomList();
  renderSkinsGallery();
  if (currentLogin) refreshProfileUI();
}

function renderAdminCustomList() {
  if (!adminCustomList) return;
  const all = loadCustomSkins();
  const flat = [
    ...all.speed.map((s) => ({ ...s, _track: "speed" })),
    ...all.taps.map((s) => ({ ...s, _track: "taps" })),
    ...all.premium.map((s) => ({ ...s, _track: "premium" })),
  ];

  if (!flat.length) {
    adminCustomList.innerHTML = "";
    return;
  }

  const trackLabel = { speed: "Speed", taps: "Taps", premium: "Premium" };
  adminCustomList.innerHTML = flat
    .map((skin) => {
      const threshold = skin.minBestRound != null ? skin.minBestRound : skin.minTotalTaps || 0;
      const thresholdSuffix = skin.minBestRound != null ? "/раунд" : " тапов";
      const priceText = skin.priceDonuts ? `${skin.priceDonuts}🍩` : "бесплатно";
      const media = skinMediaHtml(skin, { alt: skin.label, lazy: true });
      return (
        `<div class="admin-custom-card">` +
        `<span class="admin-custom-thumb">${media}</span>` +
        `<span class="admin-custom-name">${escapeHtml(skin.label)}</span>` +
        `<span class="admin-custom-meta">${trackLabel[skin._track]} · ${threshold}${thresholdSuffix} · ${priceText}</span>` +
        `<button type="button" class="admin-custom-delete" data-delete-custom="${escapeHtml(skin.id)}">Удалить</button>` +
        `</div>`
      );
    })
    .join("");
}

function openAdminPanel() {
  if (!adminPanel || typeof adminPanel.showModal !== "function") return;
  adminTargetUserLogin = null;
  adminSkinsPanel.classList.add("hidden");
  if (adminSearchInput) adminSearchInput.value = "";
  setAdminTab("players");
  renderAdminResults("");
  renderAdminCustomList();
  adminPanel.showModal();
  setTimeout(() => adminSearchInput?.focus(), 50);
}

function setAdminTab(name) {
  adminTabs?.querySelectorAll(".admin-tab").forEach((t) => {
    t.classList.toggle("active", t.getAttribute("data-admin-tab") === name);
  });
  adminTabPanels.forEach((p) => {
    p.classList.toggle("hidden", p.getAttribute("data-admin-tab-panel") !== name);
  });
}

function renderAdminResults(query) {
  if (!adminResults) return;
  const q = (query || "").trim().toLowerCase();
  const users = loadUsers();
  let entries = Object.entries(users);
  if (q) {
    entries = entries.filter(([login]) => login.toLowerCase().includes(q));
  }
  entries.sort((a, b) => a[0].localeCompare(b[0], "ru"));
  entries = entries.slice(0, 50);

  if (!entries.length) {
    adminResults.innerHTML = q
      ? '<div style="padding:14px;text-align:center;color:var(--muted);font-size:0.85rem;">Никого не нашлось</div>'
      : "";
    return;
  }

  adminResults.innerHTML = entries
    .map(([login, data]) => {
      const total = Number(data?.totalTaps) || 0;
      const best = Number(data?.bestRound) || 0;
      const donuts = Number(data?.donuts) || 0;
      return (
        `<div class="admin-result-item">` +
        `<button type="button" class="admin-result-item-info" data-admin-pick="${escapeHtml(login)}" style="background:transparent;border:0;padding:0;text-align:left;cursor:pointer;color:inherit;font:inherit;display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;">` +
        `<span class="admin-result-login">${escapeHtml(login)}</span>` +
        `<span class="admin-result-meta">всего: ${total} · лучший: ${best} · ${donuts}🍩</span>` +
        `</button>` +
        `<div class="admin-result-actions">` +
        `<span class="admin-result-cta" data-admin-pick="${escapeHtml(login)}" style="cursor:pointer;">Пончики</span>` +
        `<button type="button" class="admin-result-delete" data-admin-delete="${escapeHtml(login)}" aria-label="Удалить ${escapeHtml(login)}"></button>` +
        `</div>` +
        `</div>`
      );
    })
    .join("");

  adminResults.querySelectorAll("[data-admin-pick]").forEach((el) => {
    el.addEventListener("click", () => {
      adminTargetUserLogin = el.getAttribute("data-admin-pick");
      renderAdminSkins();
    });
  });
  adminResults.querySelectorAll("[data-admin-delete]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const login = el.getAttribute("data-admin-delete");
      if (!login) return;
      if (login === currentLogin) {
        alert("Нельзя удалить аккаунт, под которым ты сейчас залогинен.");
        return;
      }
      const ok = confirm(
        `Удалить аккаунт «${login}»? Действие необратимо.\n\n` +
          `Игрок будет также убран из команд других пользователей.`,
      );
      if (!ok) return;
      deleteUser(login);
    });
  });
}

function renderAdminSkins() {
  if (!adminTargetLogin) return;
  const users = loadUsers();
  const user = users[adminTargetUserLogin];
  if (!user) {
    adminSkinsPanel.classList.add("hidden");
    return;
  }
  ensureDonuts(user);
  adminTargetLogin.textContent = adminTargetUserLogin;
  adminSkinsPanel.classList.remove("hidden");
  if (adminDonutsValue) adminDonutsValue.textContent = `${formatNumber(user.donuts || 0)}🍩`;
}

// Доступность скина строго по очкам/тапам, без учёта grantedSkins.
function isSkinUnlockedByProgress(skin, user) {
  const taps = user?.totalTaps ?? 0;
  const best = user?.bestRound ?? 0;
  if (skin.minTotalTaps != null && taps < skin.minTotalTaps) return false;
  if (skin.minBestRound != null && best < skin.minBestRound) return false;
  return true;
}

function init() {
  timerEl.textContent = String(GAME_DURATION);

  if (!window.crypto?.subtle) {
    messageEl.textContent =
      "Для входа и регистрации нужен Web Crypto API: открой игру через http://localhost (файл file:// может быть заблокирован).";
    loginBtn.disabled = true;
    registerBtn.disabled = true;
    renderLeaderboard();
    return;
  }

  tabLogin.addEventListener("click", () => switchAuthTab("login"));
  tabRegister.addEventListener("click", () => switchAuthTab("register"));
  loginBtn.addEventListener("click", () => void handleLogin());
  registerBtn.addEventListener("click", () => void handleRegister());

  startBtn.addEventListener("click", startGame);
  resetBtn.addEventListener("click", resetGame);
  bindPigeonTap();
  installMobileGuards();

  const savedSession = localStorage.getItem(STORAGE_KEYS.session);
  if (savedSession && loadUsers()[savedSession]) {
    enterGameShell(savedSession);
  } else {
    showAuthOnly();
  }

  renderLeaderboard();
  updateStartState();
}

function switchAuthTab(mode) {
  const isLogin = mode === "login";
  tabLogin.classList.toggle("active", isLogin);
  tabRegister.classList.toggle("active", !isLogin);
  panelLogin.classList.toggle("hidden", !isLogin);
  panelRegister.classList.toggle("hidden", isLogin);
}

function showAuthOnly() {
  currentLogin = "";
  authCard.classList.remove("hidden");
  appShell?.classList.add("hidden");
  document.body.classList.remove("logged-in", "game-active");
  if (gearPopup?.open) gearPopup.close();
  if (adminPanel?.open) adminPanel.close();
  updateAdminAvatarHook();
}

function enterGameShell(login) {
  currentLogin = login;
  localStorage.setItem(STORAGE_KEYS.session, login);
  authCard.classList.add("hidden");
  appShell?.classList.remove("hidden");
  document.body.classList.add("logged-in");
  refreshProfileUI();
  showScreen("menu");
  messageEl.textContent = "";
}

function logout() {
  clearInterval(timerId);
  isRunning = false;
  localStorage.removeItem(STORAGE_KEYS.session);
  pigeonBtn.classList.remove("fly-away", "peck");
  pigeonBtn.disabled = false;
  score = 0;
  timeLeft = GAME_DURATION;
  scoreEl.textContent = "0";
  timerEl.textContent = String(GAME_DURATION);
  timerWrap.classList.remove("timer-warning", "timer-blink");
  showAuthOnly();
  updateStartState();
  renderLeaderboard();
  messageEl.textContent = "Вы вышли. Можно войти снова или зарегистрироваться.";
}

function loadUsers() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

function sanitizeLogin(raw) {
  return raw.trim().slice(0, 20);
}

function isValidLogin(login) {
  if (login.length < 3 || login.length > 20) return false;
  return /^[\p{L}\p{N}_-]+$/u.test(login);
}

function bufferToHex(bufferSource) {
  const bytes = bufferSource instanceof Uint8Array ? bufferSource : new Uint8Array(bufferSource);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBuffer(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function hashPassword(password, saltBytes) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return bufferToHex(bits);
}

async function handleRegister() {
  const login = sanitizeLogin(regUserInput.value);
  const password = regPassInput.value;

  if (!isValidLogin(login)) {
    messageEl.textContent =
      "Логин: 3–20 символов, только буквы, цифры, «_» и «-» (без пробелов).";
    return;
  }

  if (password.length < 4) {
    messageEl.textContent = "Пароль минимум 4 символа.";
    return;
  }

  const users = loadUsers();
  if (users[login]) {
    messageEl.textContent = "Такой логин уже занят.";
    return;
  }

  registerBtn.disabled = true;
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashPassword(password, salt);
    users[login] = {
      hash,
      salt: bufferToHex(salt),
      totalTaps: 0,
      bestRound: 0,
      recordDate: "",
      equippedSkin: DEFAULT_SKIN_ID,
      teamLogins: [],
      grantedSkins: [],
      donuts: 0,
    };
    saveUsers(users);
    regPassInput.value = "";
    enterGameShell(login);
    messageEl.textContent = "Аккаунт создан. Удачи в раунде!";
  } catch {
    messageEl.textContent = "Не удалось создать аккаунт (ошибка шифрования в браузере).";
  } finally {
    registerBtn.disabled = false;
  }
}

async function handleLogin() {
  const login = sanitizeLogin(loginUserInput.value);
  const password = loginPassInput.value;

  if (!login || !password) {
    messageEl.textContent = "Введите логин и пароль.";
    return;
  }

  const users = loadUsers();
  const user = users[login];
  if (!user || !user.salt || !user.hash) {
    messageEl.textContent = "Неверный логин или пароль.";
    return;
  }

  loginBtn.disabled = true;
  try {
    const saltBytes = hexToBuffer(user.salt);
    const hash = await hashPassword(password, saltBytes);
    if (hash !== user.hash) {
      messageEl.textContent = "Неверный логин или пароль.";
      return;
    }
    loginPassInput.value = "";
    enterGameShell(login);
    messageEl.textContent = "С возвращением!";
  } catch {
    messageEl.textContent = "Ошибка входа.";
  } finally {
    loginBtn.disabled = false;
  }
}

function normalizeEquippedSkin(user) {
  const prevEquipped = user.equippedSkin;
  user.equippedSkin = migrateEquippedSkinId(user.equippedSkin || DEFAULT_SKIN_ID);

  const skin = getSkinDef(user.equippedSkin);
  if (!skin || !isSkinUnlocked(skin, user)) {
    user.equippedSkin = DEFAULT_SKIN_ID;
  }

  return prevEquipped !== user.equippedSkin;
}

function applyEquippedVisual(user) {
  const skin = getSkinDef(user.equippedSkin ?? DEFAULT_SKIN_ID) || getSkinDef(DEFAULT_SKIN_ID);

  // Голубь в игре
  if (pigeonBtn) {
    setSkinMedia(pigeonBtn, skin, { alt: skin?.label ?? "Голубь" });
    const media = pigeonBtn.querySelector("img, video");
    if (media) media.id = "pigeon";
  }

  // Аватарка в меню
  if (menuPlayerAvatar) {
    setSkinMedia(menuPlayerAvatar, skin, { alt: "" });
  }
}

function renderSkinCardOpen(skin, equippedId) {
  const active = equippedId === skin.id;
  const btn = `<button type="button" class="skin-equip ${active ? "secondary" : ""}" data-skin="${skin.id}" ${active ? "disabled" : ""}>${active ? "Надето" : "Выбрать"}</button>`;
  const media = skinMediaHtml(skin, { alt: skin.label, lazy: true });

  return `
      <article class="skin-card ${active ? "equipped" : ""}">
        <div class="skin-thumb skin-thumb-image">
          ${media}
        </div>
        <div class="skin-card-body">
          <strong>${escapeHtml(skin.label)}</strong>
          <span class="skin-req">Открыт — можно надеть</span>
          ${btn}
        </div>
      </article>
    `;
}

function renderSkinCardLocked(skin, user) {
  const lines = lockedRequirementsLines(skin, user);
  const reqHtml = lines.map((line) => `<span class="skin-gap-line">${escapeHtml(line)}</span>`).join("");
  const media = skinMediaHtml(skin, { alt: skin.label, lazy: true });
  const price = skin.priceDonuts;
  const userDonuts = Number(user?.donuts) || 0;

  let buyBtn = "";
  if (price != null && price > 0) {
    const canAfford = userDonuts >= price;
    if (canAfford) {
      buyBtn = `<button type="button" class="skin-buy" data-buy="${skin.id}">Купить за ${price}🍩</button>`;
    } else {
      const need = price - userDonuts;
      buyBtn = `<button type="button" class="skin-buy" data-buy="${skin.id}" disabled title="Не хватает ${need}🍩">Купить за ${price}🍩</button>`;
    }
  }

  return `
      <article class="skin-card skin-card-next locked">
        <div class="skin-thumb skin-thumb-image">
          ${media}
          ${price != null ? `<span class="skin-price-badge">${price}🍩</span>` : ""}
        </div>
        <div class="skin-card-body">
          <strong>${escapeHtml(skin.label)}</strong>
          <span class="skin-req-block">${reqHtml}</span>
          ${buyBtn}
        </div>
      </article>
    `;
}

function renderOneTrack(trackKey, user, equippedId) {
  const mapOpen = {
    speed: skinsOpenSpeed,
    taps: skinsOpenTaps,
    premium: skinsOpenPremium,
  };
  const mapLocked = {
    speed: skinsLockedSpeed,
    taps: skinsLockedTaps,
    premium: skinsLockedPremium,
  };

  const list = SKINS_TRACKS[trackKey];
  const openEl = mapOpen[trackKey];
  const lockEl = mapLocked[trackKey];

  const opened = list.filter((s) => isSkinUnlocked(s, user));
  const locked = list.filter((s) => !isSkinUnlocked(s, user));

  openEl.innerHTML =
    opened.length > 0
      ? opened.map((s) => renderSkinCardOpen(s, equippedId)).join("")
      : '<p class="skins-empty skins-empty-inline">Пока ничего</p>';

  lockEl.innerHTML =
    locked.length > 0
      ? locked.map((s) => renderSkinCardLocked(s, user)).join("")
      : '<p class="skins-empty skins-empty-inline">В этом блоке всё открыто</p>';
}

function renderSkinsGallery() {
  const panels = [
    skinsOpenSpeed,
    skinsOpenTaps,
    skinsOpenPremium,
    skinsLockedSpeed,
    skinsLockedTaps,
    skinsLockedPremium,
  ];

  if (!panels.every(Boolean)) return;

  if (!currentLogin) {
    panels.forEach((el) => {
      el.innerHTML = "";
    });
    return;
  }

  const users = loadUsers();
  const user = users[currentLogin];
  const equipped = user?.equippedSkin ?? DEFAULT_SKIN_ID;

  renderOneTrack("speed", user, equipped);
  renderOneTrack("taps", user, equipped);
  renderOneTrack("premium", user, equipped);

  screenSkins?.querySelectorAll("button.skin-equip[data-skin]").forEach((btn) => {
    btn.addEventListener("click", () => setEquippedSkin(btn.dataset.skin));
  });

  screenSkins?.querySelectorAll("button.skin-buy[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => buySkin(btn.dataset.buy));
  });
}

function buySkin(skinId) {
  if (!currentLogin || !skinId) return;
  if (isRunning) {
    messageEl.textContent = "Дождись конца раунда, чтобы купить скин.";
    return;
  }
  const skin = getSkinDef(skinId);
  if (!skin || skin.priceDonuts == null) return;

  const users = loadUsers();
  const user = users[currentLogin];
  if (!user) return;
  ensureGrantedSkins(user);
  ensureDonuts(user);

  if ((user.donuts || 0) < skin.priceDonuts) {
    messageEl.textContent = `Не хватает пончиков: нужно ${skin.priceDonuts}🍩, у тебя ${user.donuts || 0}🍩.`;
    return;
  }
  if (user.grantedSkins.includes(skinId) || isSkinUnlockedByProgress(skin, user)) {
    // Уже доступен — оплачивать второй раз нельзя.
    messageEl.textContent = `${skin.label} уже открыт.`;
    return;
  }

  user.donuts = (user.donuts || 0) - skin.priceDonuts;
  user.grantedSkins.push(skinId);
  user.equippedSkin = skinId; // сразу надеваем купленный скин

  saveUsers(users);
  refreshProfileUI();
  messageEl.textContent = `Куплен скин: ${skin.label}. Осталось ${user.donuts}🍩.`;
}

function setEquippedSkin(skinId) {
  if (!currentLogin) return;

  if (isRunning) {
    messageEl.textContent = "Дождись конца раунда, чтобы сменить скин.";
    return;
  }

  const users = loadUsers();
  const user = users[currentLogin];
  const skin = getSkinDef(skinId);
  if (!user || !skin || !isSkinUnlocked(skin, user)) return;

  user.equippedSkin = skinId;
  saveUsers(users);
  refreshProfileUI();
  messageEl.textContent = `Выбран скин: ${skin.label}`;
}

function refreshProfileUI() {
  if (!currentLogin) return;
  const users = loadUsers();
  const user = users[currentLogin];
  if (!user) return;

  let dirty = false;
  dirty = ensureTeamLogins(user) || dirty;
  dirty = ensureGrantedSkins(user) || dirty;
  dirty = ensureDonuts(user) || dirty;
  dirty = normalizeEquippedSkin(user) || dirty;
  if (dirty) saveUsers(users);

  if (menuPlayerName) menuPlayerName.textContent = currentLogin;
  maxTapsEl.textContent = String(user.bestRound ?? 0);
  applyEquippedVisual(user);
  updateMenuStats();
  renderSkinsGallery();
  renderLeaderboard();
  updateAdminAvatarHook();
}

// Обновление верхнего блока в меню (скорость, всего, бонус-прогресс).
function updateMenuStats() {
  if (!currentLogin) return;
  const users = loadUsers();
  const user = users[currentLogin];
  if (!user) return;

  if (menuSpeedValue) menuSpeedValue.textContent = String(user.bestRound ?? 0);
  if (menuTotalValue) menuTotalValue.textContent = formatNumber(user.totalTaps ?? 0);
  if (menuDonutsValue) menuDonutsValue.textContent = formatNumber(user.donuts ?? 0);

  const total = Number(user.totalTaps) || 0;
  const mult = getTapMultiplier(total);
  const next = getNextMultiplierTier(total);

  if (menuBonusBadge) {
    if (mult > 1) {
      menuBonusBadge.hidden = false;
      menuBonusBadge.textContent = `×${mult}`;
      menuBonusBadge.dataset.mult = String(mult);
    } else {
      menuBonusBadge.hidden = true;
    }
  }

  if (menuBonusProgress) {
    if (next) {
      const left = next.min - total;
      menuBonusProgress.innerHTML =
        `Следующий бонус — <strong>×${next.mult}</strong>: ` +
        `всего нужно <strong>${formatNumber(next.min)}</strong> тапов ` +
        `(осталось <strong>${formatNumber(left)}</strong>).`;
    } else {
      menuBonusProgress.innerHTML =
        "Достигнут максимальный бонус <strong>×4</strong> — каждый тап считается за 4 очка.";
    }
  }

  if (menuBonusFill) {
    // Прогресс-бар к следующему уровню (либо 100% на максимуме).
    let pct = 100;
    if (next) {
      const tiersAsc = [{ min: 0, mult: 1 }, { min: 100_000, mult: 2 }, { min: 500_000, mult: 3 }, { min: 1_000_000, mult: 4 }];
      const prev = tiersAsc.filter((t) => total >= t.min).pop() ?? { min: 0 };
      const span = next.min - prev.min;
      pct = span > 0 ? Math.min(100, Math.max(0, ((total - prev.min) / span) * 100)) : 0;
    }
    menuBonusFill.style.width = `${pct}%`;
  }
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("ru-RU");
}

function updateStartState() {
  startBtn.disabled = !currentLogin || isRunning;
}

function startGame() {
  if (!currentLogin) return;

  const users = loadUsers();
  const user = users[currentLogin];
  roundMultiplier = getTapMultiplier(user?.totalTaps ?? 0);

  clearInterval(timerId);
  isRunning = true;
  score = 0;
  timeLeft = GAME_DURATION;
  scoreEl.textContent = "0";
  timerEl.textContent = String(timeLeft);
  startBtn.disabled = true;
  pigeonBtn.disabled = false;
  pigeonBtn.classList.remove("fly-away");
  pigeonBtn.classList.remove("peck");
  timerWrap.classList.remove("timer-warning", "timer-blink");

  if (playBonusHint) {
    if (roundMultiplier > 1) {
      playBonusHint.innerHTML = `Каждый тап = <strong>×${roundMultiplier}</strong>`;
      playBonusHint.hidden = false;
    } else {
      playBonusHint.hidden = true;
    }
  }

  messageEl.textContent = "";
  timerId = setInterval(tick, 1000);
}

function tick() {
  timeLeft -= 1;
  timerEl.textContent = String(timeLeft);

  if (timeLeft <= WARNING_SECONDS && timeLeft > 0) {
    timerWrap.classList.add("timer-warning", "timer-blink");
  }

  if (timeLeft <= 0) {
    endGame();
  }
}

function bindPigeonTap() {
  /*
   * Мобильная оптимизация:
   * 1. Если есть PointerEvent — используем pointerdown для мгновенного отклика
   *    (без 300 мс задержки от click и без двойного срабатывания).
   * 2. Каждый pointerdown — отдельный тап (мульти-тач: каждый палец считается).
   * 3. Если PointerEvent недоступен (старые браузеры) — фолбэк на touchstart + click.
   */
  if (typeof window.PointerEvent === "function") {
    pigeonBtn.addEventListener(
      "pointerdown",
      (e) => {
        // Игнорируем правую кнопку мыши, оставляем left/touch/pen
        if (e.pointerType === "mouse" && e.button !== 0) return;
        handleTap(e);
      },
      { passive: true },
    );
    // Подавляем сопутствующий click, чтобы не получить двойной тап.
    pigeonBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  } else if ("ontouchstart" in window) {
    let touchHandled = false;
    pigeonBtn.addEventListener(
      "touchstart",
      (e) => {
        touchHandled = true;
        // Каждый палец, что коснулся в этом событии — отдельный тап
        const touches = e.changedTouches?.length || 1;
        for (let i = 0; i < touches; i += 1) handleTap(e);
        e.preventDefault();
      },
      { passive: false },
    );
    pigeonBtn.addEventListener("click", (e) => {
      if (touchHandled) {
        touchHandled = false;
        e.preventDefault();
        return;
      }
      handleTap(e);
    });
  } else {
    pigeonBtn.addEventListener("click", handleTap);
  }
}

function installMobileGuards() {
  // Запрещаем double-tap zoom на игровом поле и кнопках управления.
  // (Safari iOS 10+ игнорирует CSS touch-action в некоторых случаях,
  //  поэтому подстраховываемся.)
  const blockGesture = (e) => e.preventDefault();
  document.addEventListener("gesturestart", blockGesture);
  document.addEventListener("gesturechange", blockGesture);
  document.addEventListener("gestureend", blockGesture);

  // Двойной тап в полу-секунды: подавляем зум только внутри игрового поля.
  let lastTouchTs = 0;
  document.addEventListener(
    "touchend",
    (e) => {
      if (!e.target.closest?.(".playground, .pigeon-btn")) return;
      const now = Date.now();
      if (now - lastTouchTs <= 350) e.preventDefault();
      lastTouchTs = now;
    },
    { passive: false },
  );
}

function handleTap() {
  if (!isRunning) return;

  score += roundMultiplier;
  scoreEl.textContent = String(score);

  pigeonBtn.classList.remove("peck");
  // Принудительный reflow, чтобы анимация peck перезапустилась на каждый тап
  void pigeonBtn.offsetWidth;
  pigeonBtn.classList.add("peck");
}

function endGame() {
  clearInterval(timerId);
  isRunning = false;
  pigeonBtn.disabled = true;
  pigeonBtn.classList.add("fly-away");
  timerWrap.classList.remove("timer-warning", "timer-blink");

  const users = loadUsers();
  const user = users[currentLogin];
  let unlockedMessage = "";
  let isNewRecord = false;
  if (user) {
    const prevTotal = user.totalTaps ?? 0;
    const prevMult = getTapMultiplier(prevTotal);
    user.totalTaps = prevTotal + score;
    const newMult = getTapMultiplier(user.totalTaps);

    const prevBest = user.bestRound ?? 0;
    if (score > prevBest) {
      user.bestRound = score;
      user.recordDate = new Date().toLocaleDateString("ru-RU");
      isNewRecord = true;
    }
    saveUsers(users);
    refreshProfileUI();

    if (newMult > prevMult) {
      unlockedMessage = ` Открыт новый множитель: ×${newMult}!`;
    }
  }

  if (playBonusHint && playBonusMult) {
    const recordText = isNewRecord ? " 🏆 Новый рекорд!" : "";
    playBonusHint.hidden = false;
    playBonusHint.innerHTML =
      `Время вышло! Очков за раунд: <strong>${score}</strong>.${recordText}${unlockedMessage}`;
  }

  messageEl.textContent = "";
  updateStartState();
}

function resetGame() {
  clearInterval(timerId);
  isRunning = false;
  score = 0;
  timeLeft = GAME_DURATION;
  scoreEl.textContent = "0";
  timerEl.textContent = String(timeLeft);
  timerWrap.classList.remove("timer-warning", "timer-blink");
  pigeonBtn.classList.remove("fly-away", "peck");
  pigeonBtn.disabled = false;
  if (playBonusHint) {
    playBonusHint.hidden = true;
  }
  messageEl.textContent = "";
  updateStartState();
}

function ensureTeamLogins(user) {
  if (!Array.isArray(user.teamLogins)) {
    user.teamLogins = [];
    return true;
  }
  return false;
}

function ensureGrantedSkins(user) {
  if (!Array.isArray(user.grantedSkins)) {
    user.grantedSkins = [];
    return true;
  }
  return false;
}

function ensureDonuts(user) {
  let changed = false;
  if (typeof user.donuts !== "number" || !Number.isFinite(user.donuts) || user.donuts < 0) {
    user.donuts = 0;
    changed = true;
  }
  // Одноразовый сброс пончиков, начисленных по старой формуле «за тапы».
  // Игроки получают пончики только от админа.
  if (!user.donutsResetV1) {
    if (user.donuts !== 0) user.donuts = 0;
    user.donutsResetV1 = true;
    changed = true;
  }
  return changed;
}

function buildSortedLeaderboardRows(users) {
  return Object.entries(users)
    .map(([login, data]) => ({
      login,
      score: Number(data.bestRound) || 0,
      date: data.recordDate || "—",
      total: Number(data.totalTaps) || 0,
    }))
    .sort((a, b) => b.score - a.score || b.total - a.total);
}

function renderLeaderboardRowsHtml(rows) {
  return rows
    .map(
      (entry, index) => `
      <tr
        class="lb-row"
        tabindex="0"
        role="button"
        data-player-login="${escapeHtml(entry.login)}"
        aria-label="Просмотр скинов игрока ${escapeHtml(entry.login)}"
      >
        <td>${index + 1}</td>
        <td class="lb-login">${escapeHtml(entry.login)}</td>
        <td>${entry.score}</td>
        <td>${entry.total}</td>
        <td>${escapeHtml(entry.date)}</td>
      </tr>
    `,
    )
    .join("");
}

function renderTeamChips(me, users) {
  if (!teamChips || !me) return;
  ensureTeamLogins(me);
  const unique = [...new Set(me.teamLogins)];
  if (!unique.length) {
    teamChips.innerHTML = '<span class="team-chips-empty">В команде пока никого</span>';
    return;
  }
  teamChips.innerHTML = unique
    .map((login) => {
      const exists = Boolean(users[login]);
      const chipClass = exists ? "team-chip" : "team-chip team-chip-missing";
      const warn = exists ? "" : '<span class="team-chip-warn">нет аккаунта</span>';
      const initial = (login.match(/[\p{L}\p{N}]/u)?.[0] || "?").toUpperCase();
      return (
        `<span class="${chipClass}">` +
        `<span class="team-chip-avatar" aria-hidden="true">${escapeHtml(initial)}</span>` +
        `<span class="team-chip-label">${escapeHtml(login)}</span>` +
        warn +
        `<button type="button" class="team-chip-remove" data-remove-team="${escapeHtml(login)}" aria-label="Убрать из команды ${escapeHtml(login)}"></button>` +
        `</span>`
      );
    })
    .join("");
}

function addTeamMember() {
  if (!currentLogin) return;
  if (teamMessage) teamMessage.textContent = "";
  const raw = sanitizeLogin(teamFriendLogin.value);
  if (!raw) {
    if (teamMessage) teamMessage.textContent = "Введи логин.";
    return;
  }
  if (!isValidLogin(raw)) {
    if (teamMessage) teamMessage.textContent = "Логин: 3–20 символов, буквы, цифры, «_» и «-».";
    return;
  }
  if (raw === currentLogin) {
    if (teamMessage) teamMessage.textContent = "Нельзя добавить себя.";
    return;
  }

  const users = loadUsers();
  if (!users[raw]) {
    if (teamMessage) teamMessage.textContent = "Такого игрока нет. Пусть друг зарегистрируется.";
    return;
  }

  const me = users[currentLogin];
  if (!me) return;

  ensureTeamLogins(me);

  if (me.teamLogins.includes(raw)) {
    if (teamMessage) teamMessage.textContent = "Этот игрок уже в команде.";
    return;
  }

  if (me.teamLogins.length >= MAX_TEAM_MEMBERS) {
    if (teamMessage) teamMessage.textContent = `Максимум ${MAX_TEAM_MEMBERS} человек в команде.`;
    return;
  }

  me.teamLogins.push(raw);
  saveUsers(users);
  teamFriendLogin.value = "";
  if (teamMessage) teamMessage.textContent = `${raw} добавлен в команду.`;
  renderLeaderboard();
}

function removeTeamMember(login) {
  if (!currentLogin || !login) return;
  const users = loadUsers();
  const me = users[currentLogin];
  if (!me) return;
  ensureTeamLogins(me);
  const next = me.teamLogins.filter((l) => l !== login);
  if (next.length === me.teamLogins.length) return;
  me.teamLogins = next;
  saveUsers(users);
  if (teamMessage) teamMessage.textContent = "";
  renderLeaderboard();
}

function renderLeaderboard() {
  const users = loadUsers();
  const allRows = buildSortedLeaderboardRows(users);

  if (!globalLeaderboardBody || !teamLeaderboardBody) return;

  if (!allRows.length) {
    globalLeaderboardBody.innerHTML =
      '<tr><td colspan="5" class="empty">Пока записей нет — стань первым!</td></tr>';
  } else {
    globalLeaderboardBody.innerHTML = renderLeaderboardRowsHtml(allRows);
  }

  if (!currentLogin) {
    teamLoginPrompt?.classList.remove("hidden");
    teamPanel?.classList.add("hidden");
    teamLeaderboardBody.innerHTML =
      '<tr><td colspan="5" class="empty">Войди в аккаунт, чтобы собрать команду по логинам.</td></tr>';
    return;
  }

  teamLoginPrompt?.classList.add("hidden");
  teamPanel?.classList.remove("hidden");

  const me = users[currentLogin];
  if (!me) {
    teamLeaderboardBody.innerHTML =
      '<tr><td colspan="5" class="empty">Не удалось загрузить профиль.</td></tr>';
    return;
  }

  if (ensureTeamLogins(me)) {
    saveUsers(users);
  }

  renderTeamChips(me, users);

  const teamOrder = [...new Set(me.teamLogins)];
  const teamRows = teamOrder
    .map((login) => allRows.find((r) => r.login === login))
    .filter(Boolean);

  if (!teamOrder.length) {
    teamLeaderboardBody.innerHTML =
      '<tr><td colspan="5" class="empty">Добавь логины друзей выше — здесь будет только твоя команда.</td></tr>';
  } else if (!teamRows.length) {
    teamLeaderboardBody.innerHTML =
      '<tr><td colspan="5" class="empty">Никого из списка нет среди зарегистрированных игроков.</td></tr>';
  } else {
    teamLeaderboardBody.innerHTML = renderLeaderboardRowsHtml(teamRows);
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
