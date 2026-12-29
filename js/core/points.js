'use strict';

// ==========================================================
// POINTS.JS - 10 NHÓM KỸ NĂNG & BẢNG ĐIỂM TÙY CHỈNH TỪNG MÓN
// ==========================================================
const SKILL_GROUPS = [
  { id: 'basic',     name: 'Cơ Bản',     icon: '👊' },
  { id: 'martial',   name: 'Thể Thuật',  icon: '🥋' },
  { id: 'elemental', name: 'Nguyên Tố',  icon: '⚡' },
  { id: 'summon',    name: 'Triệu Hồi',  icon: '🐉' },
  { id: 'transform', name: 'Biến Hình',  icon: '🐺' },
  { id: 'mythic',    name: 'Thần Thoại', icon: '👑' },
  { id: 'passive',   name: 'Nội Tại',    icon: '✨' },
  { id: 'tech',      name: 'Công Nghệ',  icon: '⚙️' },
  { id: 'magic',     name: 'Phép Thuật', icon: '🔮' },
  { id: 'weird',     name: '?',          icon: '❓' },
];

const SKILL_GROUP_MAP = {
  // 1. Cơ Bản
  wallAmbush: 'basic', grab: 'basic', stealWeapon: 'basic', stealArmor: 'basic',
  net: 'basic', bite: 'basic', giantLimb: 'basic',
  // 2. Thể Thuật
  wallBreaker: 'martial', suplex: 'martial', headbutt: 'martial', launchUpper: 'martial',
  swingThrow: 'martial', collarCrit: 'martial', groundPound: 'martial',
  chargedPunch: 'martial', sweepDropKick: 'martial', slap: 'martial',
  // 3. Nguyên Tố
  fireball: 'elemental', meteor: 'elemental', groundSpikes: 'elemental',
  ice: 'elemental', lightning: 'elemental', tornado: 'elemental',
  iceAge: 'elemental', tsunami: 'elemental',
  // 4. Triệu Hồi
  dragonFire: 'summon', dragonIce: 'summon', elephant: 'summon',
  raptor: 'summon', king: 'summon',
  // 5. Biến Hình
  maSoi: 'transform', werewolf: 'transform', manSpider: 'transform', plantMan: 'transform',
  demonForm: 'transform', demonKing: 'transform', giant: 'transform',
  obese: 'transform', zombie: 'transform', ironBody: 'transform', parasite: 'transform',
  // 6. Thần Thoại
  godForm: 'mythic', trueGod: 'mythic', evilGod: 'mythic', bloodGod: 'mythic',
  portalGod: 'mythic', destroyGod: 'mythic', unyielding: 'mythic',
  mainAnime: 'mythic', isekai: 'mythic', godSlayer: 'mythic',
  hero: 'mythic', apostle: 'mythic',
  // 7. Nội Tại
  eatCorpse: 'passive', heal: 'passive', genius: 'passive', superLuck: 'passive',
  chairSip: 'passive', assassin: 'passive', defyHeaven: 'passive',
  butcher: 'passive', powerCharge: 'passive', blacksmith: 'passive', limbTransplant: 'passive',
  // 8. Công Nghệ
  hook: 'tech', gunBarrage: 'tech', lifeButton: 'tech', musicBox: 'tech',
  terrorist: 'tech', motorbike: 'tech', silverBullet: 'tech',
  // 9. Phép Thuật
  beam: 'magic', blink: 'magic', dashSlash: 'magic', swap: 'magic',
  shield: 'magic', darkSphere: 'magic', erase: 'magic', clone: 'magic',
  pixelArt: 'magic', shrink: 'magic', blackhole: 'magic', weaponUpgrade: 'magic',
  timestop: 'magic', telekinesis: 'magic', domain: 'magic', deathNote: 'magic',
  magicDoor: 'magic', gravityFlip: 'magic', timeRewind: 'magic',
  illusion: 'magic', voodooLink: 'magic', cursedDoll: 'magic',
  // 10. ?
  taunt: 'weird', spit: 'weird', shoelace: 'weird', banana: 'weird',
  cry: 'weird', sleep: 'weird', auraFarm: 'weird', clown: 'weird',
  tungSahur: 'weird', tripGrass: 'weird', moonwalk: 'weird',
};

function getSkillGroup(sk) {
  const id = typeof sk === 'string' ? sk : sk.id;
  return (SMAP[id] && SMAP[id].group) || SKILL_GROUP_MAP[id] || 'weird';
}

// Bảng điểm tùy chỉnh lưu vào localStorage
const LS_CUSTOM_POINTS = 'stickman_custom_points_v1';
const CUSTOM_POINTS = (() => {
  try { return JSON.parse(localStorage.getItem(LS_CUSTOM_POINTS) || '{}') || {}; }
  catch (_) { return {}; }
})();
if (!CUSTOM_POINTS.weapons) CUSTOM_POINTS.weapons = {};
if (!CUSTOM_POINTS.armors) CUSTOM_POINTS.armors = {};
if (!CUSTOM_POINTS.skills) CUSTOM_POINTS.skills = {};

function saveCustomPoints() {
  try { localStorage.setItem(LS_CUSTOM_POINTS, JSON.stringify(CUSTOM_POINTS)); } catch (_) {}
}

const TOWER_BANNED_WEAPONS = ['giftBox', 'nuke'];

const DEFAULT_ARMOR_PTS = {
  none: 0, cloak: 50, riceCooker: 75, strawArmor: 125, wood: 150,
  magnetArmor: 170, timeBombArmor: 205, glassArmor: 225, rollerSkates: 225,
  protective: 250, bubbleArmor: 275, spring: 300, jetpack: 300,
  frostArmor: 325, thorn: 350, iron: 450, spartanArmor: 520, silverArmor: 600, samurai: 600, knightArmor: 680, heavy: 900,
  energy: 5000, ironman: 5000,
};

const DEFAULT_WEP_PTS = {
  cavemanClub: 100, none: 0, lute: 0, starLantern: 0, vacuum: 35, stick: 45, bow: 75,
  slipper: 105, magnet: 150, knuckles: 225, glueGun: 250, staff: 250,
  dagger: 275, snakeGun: 350, pan: 400, mirror: 430, shrinkGun: 500,
  pencil: 500, pistol: 650, stunBaton: 650, shortSword: 750, scythe: 750,
  spear: 800, vikingAxe: 830, bazooka: 850, shield: 890, vikingShield: 900,
  chainsaw: 900, giantCleaver: 950, baseballBat: 1000, longSword: 1000,
  fishingRod: 1000, shuriken: 1050, wineBottle: 1100, butcherCleaver: 1200,
  hammer: 1200, shotgun: 1250, silverSword: 1350, silverPistol: 1350, flamethrower: 1500, rifle: 2000,
  money: 3000, giftBox: 10000, nuke: 10000,
  holySword: 15000, divineBow: 15000, divineShield: 15000,
  divineSpear: 15000, thorHammer: 15000, destroyScythe: 15000,
};

function getWeaponPoints(id) {
  if (!id || id === 'none') return 0;
  if (CUSTOM_POINTS.weapons[id] !== undefined) return Number(CUSTOM_POINTS.weapons[id]) || 0;
  if (DEFAULT_WEP_PTS[id] !== undefined) return DEFAULT_WEP_PTS[id];
  return 100;
}

function getArmorPiecePoints(id) {
  if (!id || id === 'none') return 0;
  if (CUSTOM_POINTS.armors[id] !== undefined) return Number(CUSTOM_POINTS.armors[id]) || 0;
  if (DEFAULT_ARMOR_PTS[id] !== undefined) return DEFAULT_ARMOR_PTS[id];
  return 150;
}

const DEFAULT_SKILL_PTS = {
  tripGrass: -10, moonwalk: 5, wallAmbush: 13, grab: 15, launchUpper: 16,
  swingThrow: 16, shoelace: 16, suplex: 17, spit: 19, slap: 25, headbutt: 26,
  groundPound: 30, banana: 32, hook: 34, sleep: 35, cry: 36, taunt: 37,
  fireball: 37, net: 45, bite: 45, meteor: 45, swap: 45, obese: 50,
  collarCrit: 55, beam: 56, tornado: 60, magicDoor: 60, sweepDropKick: 65,
  eatCorpse: 65, chargedPunch: 75, gravityFlip: 75, groundSpikes: 76,
  musicBox: 78, chairSip: 80, lightning: 80, ice: 84, blink: 90,
  dashSlash: 90, stealWeapon: 100, stealArmor: 100, heal: 100,
  giantLimb: 125, limbTransplant: 125, lifeButton: 150, shield: 150,
  silverBullet: 600, voodooLink: 350, wallBreaker: 1500,

  tsunami: 250, powerCharge: 320, blackhole: 340, erase: 450, blacksmith: 450,
  timeRewind: 550, telekinesis: 650, illusion: 660, timestop: 680,
  giant: 760, butcher: 760, weaponUpgrade: 800, iceAge: 850, ironBody: 900,
  clone: 950, auraFarm: 960, terrorist: 960, gunBarrage: 990, clown: 1100,
  motorbike: 1200, cursedDoll: 1300, darkSphere: 1400, genius: 2777,
  domain: 3200, king: 4200, pixelArt: 5000, shrink: 5000, defyHeaven: 5500,
  superLuck: 6900, assassin: 7500,

  apostle: 500, deathNote: 2000, plantMan: 7500, demonForm: 7500,
  maSoi: 9000, werewolf: 8000, unyielding: 8000, parasite: 8300, hero: 8500, zombie: 8700,
  tungSahur: 9000, elephant: 9500, demonKing: 10000, raptor: 10000,
  manSpider: 12000, mainAnime: 12000, dragonFire: 15000, dragonIce: 15000,
  isekai: 15000, godForm: 20000, trueGod: 20000, evilGod: 20000,
  bloodGod: 20000, portalGod: 20000, destroyGod: 20000, godSlayer: 20000,
};

function getSkillPoints(id) {
  if (CUSTOM_POINTS.skills[id] !== undefined) return Number(CUSTOM_POINTS.skills[id]) || 0;
  if (DEFAULT_SKILL_PTS[id] !== undefined) return DEFAULT_SKILL_PTS[id];
  const sk = SMAP[id];
  if (sk && typeof sk.getPowerScore === 'function') return sk.getPowerScore({ skills: [id], weapon: 'none', armors: {}, stats: defStats() });
  return 20;
}

// Ghi đè powerBadge để Menu, Tooltip, Chỉnh điểm & Leo Tháp dùng chung 1 nguồn chuẩn
const STYLE_PTS = {
  ninjutsu: 0, boxing: 1, karate: 2, drunken: 3, muaythai: 4,
  capoeira: 5, free: 6, taekwondo: 7, sumo: 8, baji: 9,
  wingchun: 10, jujutsu: 15, wrestling: 18,
};

const PERSONALITY_PTS = {
  timid: 0, hyper: 0, sly: 0, cautious: 0, reckless: 1, hothead: 1,
  strong: 1, tough: 1, arrogant: 1, balanced: 3,
};

function getStylePoints(id) {
  return STYLE_PTS[id] !== undefined ? STYLE_PTS[id] : 0;
}

function getPersonalityPoints(id) {
  return PERSONALITY_PTS[id] !== undefined ? PERSONALITY_PTS[id] : 0;
}

function calcConfigPoints(cfg) {
  const s = cfg.stats;
  let pts = 0;
  pts += (s.height - 60) * 0.1;
  pts += (s.maxHp - 10) * 1.0;
  pts += (s.damage - 1) * 5;
  pts += (s.speed - 0.20) * 100;
  pts += (s.attackSpeed - 0.20) * 100;
  pts += s.defense * 5;
  pts += s.armorPen * 5;
  pts += s.critRate * 5;
  pts += (s.critDamage - 100) * 3;
  pts += s.dodgeRate * 10;
  pts += s.hpRegen * 10;
  pts += s.mpRegen * 10;
  pts += s.cdr * 8;
  pts += s.kbResist * 3;
  pts += s.tenacity * 5;
  pts += (s.accuracy - 5) * 3;
  pts += s.mp * 2;
  pts += (s.attackRange + 30) * 3;

  pts += getStylePoints(cfg.style);
  pts += getPersonalityPoints(cfg.personality || 'balanced');
  for (const pk of PART_KEYS) pts += getArmorPiecePoints(cfg.armors && cfg.armors[pk]);
  pts += getWeaponPoints(cfg.weapon);
  for (const sid of (cfg.skills || [])) pts += getSkillPoints(sid);
  return Math.round(pts);
}

powerBadge = function(cfg) {
  const score = calcConfigPoints(cfg);
  if (score < 0) return ['ĐÁY XÃ HỘI', '#1e293b', '#94a3b8', score];
  if (score < 120) return ['THƯỜNG', '#1e3a5f', '#bae6fd', score];
  if (score < 500) return ['KHÁ', '#14532d', '#bbf7d0', score];
  if (score < 1500) return ['VIP', '#581c87', '#f3e8ff', score];
  if (score < 4500) return ['HÀNG KHỦNG', '#7c2d12', '#fed7aa', score];
  if (score < 10000) return ['THẦN THOẠI', '#854d0e', '#fef08a', score];
  if (score < 19000) return ['VƯỢT CẤP', '#701a75', '#f5d0fe', score];
  return ['QUÁI VẬT', '#7f1d1d', '#fecaca', score];
};
