'use strict';

// ==========================================================
// TOWER.JS - CHẾ ĐỘ LEO THÁP 100 TẦNG (THEO NGÂN SÁCH ĐIỂM)
// ==========================================================
const LS_TOWER_KEY = 'stickman_tower_progress_v1';

const TowerMode = {
  active: false, // false = Chế độ Nhà Phát Triển, true = Leo Tháp
  maxUnlocked: 1,
  currentFloor: 1,
  floorEnemies: [],
  customFloors: {}, // Các tầng tự thiết kế
  floorBudget: 15,
  inTowerFight: false,
  savedDevConfigs: null,
  savedDevCount: 2,
  savedTowerHero: null,

  init() {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_TOWER_KEY) || 'null');
      if (saved && saved.maxUnlocked) {
        this.maxUnlocked = clamp(Number(saved.maxUnlocked) || 1, 1, 100);
        this.currentFloor = clamp(Number(saved.currentFloor) || this.maxUnlocked, 1, this.maxUnlocked);
      }
    } catch (_) {}

    if (typeof window.CUSTOM_TOWER_FLOORS === 'object' && window.CUSTOM_TOWER_FLOORS) {
      Object.assign(this.customFloors, JSON.parse(JSON.stringify(window.CUSTOM_TOWER_FLOORS)));
    }
    try {
      const cf = JSON.parse(localStorage.getItem('stickman_custom_tower_floors_v1') || 'null');
      if (cf && typeof cf === 'object') Object.assign(this.customFloors, cf);
    } catch (_) {}

    // Địch ở các tầng 1v2, 1v3 là đồng minh với nhau (không tự đánh nhau)
    Registry.registerModule({
      id: 'towerTeamModule',
      onStartMatch() {
        if (!TowerMode.active || !TowerMode.inTowerFight) return;
        for (let i = 1; i < fighters.length; i++) fighters[i].pluginData._towerEnemy = true;
      },
      isFriendly(a, b) {
        if (!TowerMode.active || !TowerMode.inTowerFight || !a || !b) return false;
        const ap = a.pluginData || {};
        const bp = b.pluginData || {};
        if (ap._isCursedDoll || bp._isCursedDoll) return false;
        return !!(ap._towerEnemy && bp._towerEnemy);
      },
    });
  },

  saveCustomFloors() {
    try { localStorage.setItem('stickman_custom_tower_floors_v1', JSON.stringify(this.customFloors)); } catch (_) {}
  },

  setCustomFloor(floor, enemies, budget) {
    this.customFloors[floor] = {
      budget: Number.isFinite(Number(budget)) && Number(budget) >= 0 ? Number(budget) : this.getFloorBudget(floor),
      enemies: JSON.parse(JSON.stringify(enemies)),
    };
    this.saveCustomFloors();
    if (this.currentFloor === floor) this.prepareFloor(floor);
  },

  clearCustomFloor(floor) {
    delete this.customFloors[floor];
    this.saveCustomFloors();
    if (this.currentFloor === floor) this.prepareFloor(floor);
  },

  exportTowerFile() {
    const content = `'use strict';\n// Dữ liệu Tháp tự thiết kế (tự động xuất)\nwindow.CUSTOM_TOWER_FLOORS = ${JSON.stringify(this.customFloors, null, 2)};\n`;
    const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'tower_floors.js';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  },

  save() {
    try {
      localStorage.setItem(LS_TOWER_KEY, JSON.stringify({
        maxUnlocked: this.maxUnlocked,
        currentFloor: this.currentFloor,
      }));
    } catch (_) {}
  },

  // Ngân sách điểm cho Tầng 1..100 (Tầng 1..10: 15 -> 100đ, Tầng 100: ~80.000đ)
  getFloorBudget(floor) {
    const f = clamp(floor, 1, 100);
    if (f <= 10) return Math.round(15 + (f - 1) * (85 / 9));
    if (f <= 40) return Math.round(100 + Math.pow(f - 10, 1.75) * 6.5);
    if (f <= 80) return Math.round(2600 + Math.pow(f - 40, 1.9) * 18);
    return Math.round(22500 + Math.pow(f - 80, 1.55) * 555);
  },

  zeroCfg(name = 'Địch') {
    const cfg = makeCfg(1);
    cfg.name = name;
    cfg.style = 'ninjutsu';
    cfg.personality = 'timid';
    cfg.weapon = 'none';
    cfg.skills = [];
    applyArmorSet(cfg, 'none');
    for (const d of STAT_DEFS) cfg.stats[d.key] = d.min;
    return cfg;
  },

  buildEnemyWithBudget(floor, budget, idx, total) {
    const bosses = { 10: 'Vệ Binh Tầng 10', 25: 'Chiến Tướng', 50: 'Ma Vương Tháp', 75: 'Á Thần Cổ Đại', 100: 'CHÚA TỂ ĐỈNH THÁP' };
    const name = total === 1 ? (bosses[floor] || `Thủ Tầng ${floor}`) : `Hộ Vệ ${idx + 1} (T${floor})`;
    const cfg = this.zeroCfg(name);
    cfg.colorIdx = (idx + 1 + Math.floor(floor / 3)) % COLORS.length;

    let rem = budget;
    const spend = (cost) => { rem -= cost; };

    // 1. Võ thuật & Tính cách hợp túi tiền
    const styles = MARTIAL_STYLES.filter(m => getStylePoints(m.id) <= rem * 0.45);
    if (styles.length) {
      cfg.style = styles[Math.floor(Math.random() * styles.length)].id;
      spend(getStylePoints(cfg.style));
    }
    const pers = PERSONALITIES.filter(p => getPersonalityPoints(p.id) <= rem);
    if (pers.length) {
      cfg.personality = pers[Math.floor(Math.random() * pers.length)].id;
      spend(getPersonalityPoints(cfg.personality));
    }

    // 2. Chỉ số nền tối thiểu để địch biết đánh (máu & dame cơ bản)
    const wantHp = Math.min(rem * 0.45, Math.max(15, budget * 0.32));
    const hpAdd = Math.floor(wantHp / 10) * 10;
    cfg.stats.maxHp = clamp(cfg.stats.maxHp + hpAdd, 10, 10000);
    rem = budget - calcConfigPoints(cfg);

    // 3. Skill ngẫu nhiên vừa túi tiền (không lấn quá 45% ngân sách)
    const skillPool = [...SKILLS].sort(() => Math.random() - 0.5);
    let hasDeath = false, hasPet = false, hasPlant = false, hasWolf = false;
    const maxSkills = floor < 15 ? 2 : (floor < 50 ? 4 : 6);
    for (const sk of skillPool) {
      if (sk.id === 'godSlayer' && (cfg.skills.includes('apostle') || cfg.skills.some(id => GOD_SKILLS.includes(id)))) continue;
      if ((sk.id === 'apostle' || GOD_SKILLS.includes(sk.id)) && cfg.skills.includes('godSlayer')) continue;
      if (cfg.skills.length >= maxSkills) break;
      const cost = getSkillPoints(sk.id);
      if (cost < 0 || cost > rem * 0.55) continue;
      if (DEATH_EXCL.includes(sk.id)) { if (hasDeath) continue; hasDeath = true; }
      if (PET_EXCL.includes(sk.id)) { if (hasPet) continue; hasPet = true; }
      if (WOLF_EXCL.includes(sk.id)) { if (hasWolf) continue; hasWolf = true; }
      if (sk.id === 'stealArmor' && hasPlant) continue;
      if (sk.id === 'plantMan' && cfg.skills.includes('stealArmor')) continue;
      if (sk.id === 'plantMan') hasPlant = true;
      cfg.skills.push(sk.id);
      spend(cost);
    }

    // 4. Vũ khí (cấm giftBox & nuke)
    const wepPool = WEAPONS.filter(w => !TOWER_BANNED_WEAPONS.includes(w.id) && getWeaponPoints(w.id) <= rem * 0.65);
    if (wepPool.length && Math.random() < 0.8) {
      const w = wepPool[Math.floor(Math.random() * wepPool.length)];
      cfg.weapon = w.id;
      spend(getWeaponPoints(w.id));
    }

    // 5. Giáp lẻ vừa ngân sách
    if (!hasPlant) {
      for (const pk of PART_KEYS) {
        const armPool = ARMORS.filter(a => a.id !== 'none' && a.parts.includes(pk) && getArmorPiecePoints(a.id) <= rem * 0.35);
        if (armPool.length && Math.random() < 0.55) {
          const a = armPool[Math.floor(Math.random() * armPool.length)];
          cfg.armors[pk] = a.id;
          spend(getArmorPiecePoints(a.id));
        }
      }
    }

    // 6. Đổ phần điểm còn lại vào chỉ số chiến đấu
    const statPicks = ['damage', 'maxHp', 'speed', 'attackSpeed', 'defense', 'hpRegen', 'accuracy', 'critRate', 'critDamage', 'dodgeRate', 'mp', 'mpRegen', 'cdr', 'armorPen'];
    let guard = 0;
    while (guard++ < 3000) {
      rem = budget - calcConfigPoints(cfg);
      if (rem < 5) break;
      const k = statPicks[Math.floor(Math.random() * statPicks.length)];
      const def = STAT_DEFS.find(d => d.key === k);
      if (!def || cfg.stats[k] >= def.max) continue;
      const mul = rem > 5000 ? 10 : (rem > 1000 ? 4 : 1);
      const stepAmt = (k === 'maxHp' ? 10 : def.step) * mul;
      const oldPts = calcConfigPoints(cfg);
      const prev = cfg.stats[k];
      cfg.stats[k] = clamp(+(prev + stepAmt).toFixed(2), def.min, def.max);
      if (calcConfigPoints(cfg) > budget) {
        cfg.stats[k] = prev;
        if (rem < 15) break;
      } else if (calcConfigPoints(cfg) === oldPts) {
        break;
      }
    }
    return cfg;
  },

  loadFloorForEdit(floor) {
    const f = clamp(floor, 1, 100);
    const custom = this.customFloors[f];
    if (custom && Array.isArray(custom.enemies) && custom.enemies.length) {
      return {
        budget: custom.budget != null && Number.isFinite(Number(custom.budget)) && Number(custom.budget) >= 0
          ? Number(custom.budget) : this.getFloorBudget(f),
        enemies: JSON.parse(JSON.stringify(custom.enemies)),
      };
    }
    const budget = this.getFloorBudget(f);
    const isBossFloor = (f % 5 === 0) || f <= 3;
    const count = isBossFloor ? 1 : (Math.random() < 0.5 ? 1 : (Math.random() < 0.65 ? 2 : 3));
    const perBudget = Math.floor(budget / count);
    const enemies = [];
    for (let i = 0; i < count; i++) enemies.push(this.buildEnemyWithBudget(f, perBudget, i, count));
    return { budget, enemies };
  },

  prepareFloor(floor) {
    this.currentFloor = clamp(floor, 1, this.maxUnlocked);
    const custom = this.customFloors[this.currentFloor];
    if (custom && Array.isArray(custom.enemies) && custom.enemies.length) {
      this.floorBudget = custom.budget != null && Number.isFinite(Number(custom.budget)) && Number(custom.budget) >= 0
        ? Number(custom.budget) : this.getFloorBudget(this.currentFloor);
      this.floorEnemies = JSON.parse(JSON.stringify(custom.enemies));
      this.save();
      return;
    }
    this.floorBudget = this.getFloorBudget(this.currentFloor);
    const isBossFloor = (this.currentFloor % 5 === 0) || this.currentFloor <= 3;
    const count = isBossFloor ? 1 : (Math.random() < 0.5 ? 1 : (Math.random() < 0.65 ? 2 : 3));
    const perBudget = Math.floor(this.floorBudget / count);
    this.floorEnemies = [];
    for (let i = 0; i < count; i++) {
      this.floorEnemies.push(this.buildEnemyWithBudget(this.currentFloor, perBudget, i, count));
    }
    this.save();
  },

  validatePlayer(cfg) {
    if (TOWER_BANNED_WEAPONS.includes(cfg.weapon)) {
      return `Vũ khí "${WMAP[cfg.weapon].name}" bị cấm trong Leo Tháp!`;
    }
    const pts = calcConfigPoints(cfg);
    if (pts > this.floorBudget) {
      return `Vượt quá ngân sách Tầng ${this.currentFloor} (${pts} / ${this.floorBudget} điểm)!`;
    }
    return null;
  },

  launchFloor() {
    const err = this.validatePlayer(fighterConfigs[0]);
    if (err) { alert(err); return false; }
    if (!this.floorEnemies.length) this.prepareFloor(this.currentFloor);

    if (!this.savedDevConfigs) {
      this.savedDevConfigs = JSON.parse(JSON.stringify(fighterConfigs));
      this.savedDevCount = matchConfig.count;
      this.savedTowerHero = JSON.parse(JSON.stringify(fighterConfigs[0]));
    }
    this.inTowerFight = true;
    matchConfig.count = 1 + this.floorEnemies.length;
    for (let i = 0; i < this.floorEnemies.length; i++) {
      fighterConfigs[i + 1] = JSON.parse(JSON.stringify(this.floorEnemies[i]));
    }
    menuOverlay.classList.add('hidden');
    startMatch();

    spawnPopup(W / 2, CEIL + 86, `🗼 THÁP TẦNG ${this.currentFloor}/100 (1 vs ${this.floorEnemies.length})`, '#fde047', 22);
    return true;
  },

  restoreDevConfigs() {
    if (!this.savedDevConfigs) return;
    for (let i = 1; i < this.savedDevConfigs.length; i++) {
      fighterConfigs[i] = JSON.parse(JSON.stringify(this.savedDevConfigs[i]));
    }
    if (this.savedTowerHero) fighterConfigs[0] = JSON.parse(JSON.stringify(this.savedTowerHero));
    matchConfig.count = this.savedDevCount || 2;
    if ($('selCount')) $('selCount').value = String(matchConfig.count);
    this.savedDevConfigs = null;
    this.savedTowerHero = null;
  },

  onMatchEnded() {
    if (!this.active || !this.inTowerFight) return false;
    this.inTowerFight = false;
    const p1 = fighters.find(f => f.id === 1);
    const enemiesAlive = fighters.some(f => f.id > 1 && !f.dead && !Registry.isFriendly(p1, f));
    const enemyPetsAlive = dragons.some(d => !d.dead && d.owner !== p1 && !Registry.isFriendly(p1, d.owner)) ||
      Registry.getActivePets().some(p => !p.dead && p.owner !== p1 && !Registry.isFriendly(p1, p.owner));
    const p1Won = !!p1 && !p1.dead && !enemiesAlive && !enemyPetsAlive;

    if (p1Won) {
      if (this.currentFloor >= this.maxUnlocked && this.maxUnlocked < 100) {
        this.maxUnlocked = this.currentFloor + 1;
      }
      if (this.currentFloor < 100) {
        this.prepareFloor(this.currentFloor + 1);
      } else {
        alert('👑 CHÚC MỪNG! BẠN ĐÃ CHINH PHỤC ĐỈNH THÁP 100 TẦNG!');
      }
    }
    this.save();
    if (fighterConfigs[0]) this.savedTowerHero = JSON.parse(JSON.stringify(fighterConfigs[0]));
    if (this.savedDevConfigs) {
      for (let i = 1; i < this.savedDevConfigs.length; i++) {
        fighterConfigs[i] = JSON.parse(JSON.stringify(this.savedDevConfigs[i]));
      }
      matchConfig.count = this.savedDevCount || 2;
      if ($('selCount')) $('selCount').value = String(matchConfig.count);
    }
    if (typeof renderMenu === 'function') renderMenu();
    menuOverlay.classList.remove('hidden');
    return true;
  },
};

Object.assign(TowerMode, {
  enter(opts) {
    this.active = true;
    const targetFloor = clamp(opts && opts.floor ? Number(opts.floor) : this.currentFloor, 1, this.maxUnlocked);
    this.prepareFloor(targetFloor);
  },
  exit() {
    if (fighterConfigs[0]) this.savedTowerHero = JSON.parse(JSON.stringify(fighterConfigs[0]));
    this.active = false; this.inTowerFight = false; this.restoreDevConfigs();
  },
  shouldSkipSaveConfigs() { return this.inTowerFight; },
  shouldLockDragNode() { return this.inTowerFight; },
  onMenuStartButton() { this.launchFloor(); return true; }
});
ModeManager.register('tower', TowerMode);
