'use strict';

// ==========================================================
// TABS.JS - CHẾ ĐỘ CHIẾN TRƯỜNG 2 PHE (XANH vs ĐỎ) + GIẢ 2.5D
// ==========================================================
const TabsMode = {
  active: false,
  phase: 'idle', // 'idle' | 'placement' | 'fighting' | 'ended'
  units: [],     // { uid, team: 'blue'|'red', x, zOff, key, cfg }
  nextUid: 1,
  selectedKey: 'stick',
  tool: 'place', // 'place' | 'erase' | 'pan'
  camX: W / 2,
  camY: H * 0.56,
  camZoom: 0.52,
  _panning: false,
  _panStartX: 0,
  _panStartY: 0,
  _panCamX: 0,
  _panCamY: 0,
  _hoverX: W / 2,
  _hoverY: FLOOR - 60,
  _hoverIn: false,
  _keys: { l: false, r: false },
  uiEl: null,
  _bound: false,

  BUILTIN_UNITS: [
    { key: 'stick',        icon: '🥢', name: 'Lính Gậy',      weapon: 'stick',        armor: 'none',        skills: [],                         style: 'free',     pers: 'reckless', stats: { maxHp: 140,  damage: 10, speed: 1.05, attackSpeed: 1.05, defense: 4 } },
    { key: 'shieldMan',    icon: '🛡️', name: 'Khiên Binh',    weapon: 'shield',       armor: 'wood',        skills: ['tackle'],                 style: 'sumo',     pers: 'tough',    stats: { maxHp: 240,  damage: 10, speed: 0.90, attackSpeed: 0.95, defense: 14 } },
    { key: 'archer',       icon: '🏹', name: 'Cung Thủ',      weapon: 'bow',          armor: 'protective',  skills: [],                         style: 'free',     pers: 'cautious', stats: { maxHp: 130,  damage: 13, speed: 1.00, attackSpeed: 1.15, defense: 4, accuracy: 90 } },
    { key: 'swordsman',    icon: '🗡️', name: 'Kiếm Sĩ',       weapon: 'longSword',    armor: 'iron',        skills: ['dashSlash'],              style: 'karate',   pers: 'strong',   stats: { maxHp: 300,  damage: 19, speed: 1.05, attackSpeed: 1.15, defense: 12 } },
    { key: 'viking',       icon: '🪓', name: 'Viking',        weapon: 'vikingAxe',    armor: 'iron',        skills: ['headbutt', 'bite'],       style: 'muaythai', pers: 'hothead',  stats: { maxHp: 420,  damage: 24, speed: 1.05, attackSpeed: 1.10, defense: 14 } },
    { key: 'silverHunter', icon: '🥈', name: 'Thợ Săn Bạc',   weapon: 'silverPistol', armor: 'silverArmor', skills: ['silverBullet'],           style: 'ninjutsu', pers: 'cautious', stats: { maxHp: 360,  damage: 20, speed: 1.12, attackSpeed: 1.25, defense: 12, accuracy: 94 } },
    { key: 'mage',         icon: '🔮', name: 'Pháp Sư',       weapon: 'staff',        armor: 'none',        skills: ['fireball', 'lightning', 'ice'], style: 'free', pers: 'sly',    stats: { maxHp: 240,  damage: 22, speed: 0.98, attackSpeed: 1.05, defense: 6, mp: 350, mpRegen: 45 } },
    { key: 'ironMan',      icon: '🦾', name: 'Chiến Binh Sắt', weapon: 'none',        armor: 'ironman',     skills: ['ironBody'],               style: 'boxing',   pers: 'tough',    stats: { maxHp: 560,  damage: 24, speed: 0.95, attackSpeed: 1.05, defense: 18 } },
    { key: 'maSoi',        icon: '🐺', name: 'Ma Sói Chúa',   weapon: 'none',         armor: 'none',        skills: ['maSoi'],                  style: 'muaythai', pers: 'reckless', stats: { maxHp: 850,  damage: 30, speed: 1.10, attackSpeed: 1.20, defense: 12 } },
    { key: 'elephant',     icon: '🐘', name: 'Kỵ Voi',        weapon: 'spear',        armor: 'samurai',     skills: ['elephant'],               style: 'sumo',     pers: 'strong',   stats: { maxHp: 680,  damage: 24, speed: 0.95, attackSpeed: 1.00, defense: 16 } },
    { key: 'destroyBoss',  icon: '👑', name: 'Thần Hủy Diệt', weapon: 'destroyScythe', armor: 'heavy',      skills: ['destroyGod'],             style: 'free',     pers: 'strong',   stats: { maxHp: 1600, damage: 48, speed: 1.10, attackSpeed: 1.25, defense: 26 } },
	{ key: 'spartan', icon: '🛡️', name: 'Spartan', weapon: 'shield', armor: 'spartanArmor', skills: [], style: 'sumo', pers: 'tough', stats: { maxHp: 380, damage: 18, speed: 0.96, attackSpeed: 1.05, defense: 14, mp: 0, mpRegen: 0, dodgeRate: 0 } },
	{ key: 'royalKnight', icon: '👑', name: 'Hiệp Sĩ',      weapon: 'longSword',   armor: 'knightArmor', skills: ['tackle'],      style: 'karate',   pers: 'strong',   stats: { maxHp: 520, damage: 24, speed: 1.00, attackSpeed: 1.12, defense: 18, mp: 0, mpRegen: 0, dodgeRate: 5 } },
	{ key: 'snowman',     icon: '⛄', name: 'Người Tuyết',  weapon: 'none',        armor: 'none',        skills: ['snowman'],     style: 'free',     pers: 'cautious', stats: { maxHp: 280, damage: 14, speed: 0.92, attackSpeed: 1.00, defense: 6, mp: 0, mpRegen: 0 } },
	{ key: 'necromancer', icon: '💀', name: 'Chiêu Hồn Sư', weapon: 'staff',       armor: 'none',        skills: ['necromancer'], style: 'free',     pers: 'cautious', stats: { maxHp: 340, damage: 18, speed: 0.95, attackSpeed: 1.00, defense: 8, mp: 200, mpRegen: 25 } },
	{ key: 'catapult',    icon: '🪨', name: 'Máy Bắn Đá',   weapon: 'none',        armor: 'wood',        skills: ['catapult'],    style: 'free',     pers: 'timid',    stats: { maxHp: 260, damage: 24, speed: 0.85, attackSpeed: 0.90, defense: 8, mp: 0, mpRegen: 0 } },
	{ key: 'bomber', icon: '💣', name: 'Cảm Tử Quân', weapon: 'none',      armor: 'none',  skills: ['bomber'], style: 'free',     pers: 'reckless', stats: { maxHp: 110, damage: 18, speed: 1.25, attackSpeed: 1.0,  defense: 2 } },
	{ key: 'mummy',  icon: '🏺', name: 'Xác Ướp',     weapon: 'none',      armor: 'none',  skills: ['mummy'],  style: 'wrestling', pers: 'tough',   stats: { maxHp: 460, damage: 20, speed: 0.92, attackSpeed: 0.95, defense: 14 } },
	{ key: 'ronin',  icon: '⛩️', name: 'Kiếm Khách',  weapon: 'longSword', armor: 'none',  skills: ['ronin'],  style: 'karate',   pers: 'cautious', stats: { maxHp: 340, damage: 26, speed: 1.15, attackSpeed: 1.25, defense: 8 } },
	{ key: 'caveman',     icon: '🦴', name: 'Người Tiền Sử', weapon: 'cavemanClub', armor: 'none', skills: ['caveman'],    style: 'baji',     pers: 'reckless', stats: { maxHp: 380, damage: 22, speed: 1.05, attackSpeed: 1.00, defense: 10 } },
    { key: 'cavalry',     icon: '🐎', name: 'Kỵ Thương',     weapon: 'spear',       armor: 'iron', skills: ['horseRider'], style: 'free',     pers: 'hothead',  stats: { maxHp: 320, damage: 20, speed: 1.10, attackSpeed: 1.10, defense: 10 } },
    { key: 'horseArcher', icon: '🏇', name: 'Kỵ Cung',       weapon: 'bow',         armor: 'wood', skills: ['horseRider'], style: 'ninjutsu', pers: 'cautious', stats: { maxHp: 220, damage: 15, speed: 1.05, attackSpeed: 1.15, defense: 6, accuracy: 90 } },
  ],

  init() {
    if (this._bound) return;
    this._bound = true;

    Registry.registerModule({
      id: 'tabsTeamModule',
      isFriendly(a, b) {
        if (!TabsMode.active || !a || !b) return false;
        const getTeam = f => (f.pluginData && (f.pluginData._tabsTeam || (f.pluginData._dollOwner && f.pluginData._dollOwner.pluginData && f.pluginData._dollOwner.pluginData._tabsTeam))) || null;
        const ta = getTeam(a), tb = getTeam(b);
        return !!(ta && tb && ta === tb);
      },
    });

    window.addEventListener('keydown', e => {
      if (!this.active || document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') this._keys.l = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') this._keys.r = true;
    });
    window.addEventListener('keyup', e => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') this._keys.l = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') this._keys.r = false;
    });
  },

  ensureUI() {
    if (this.uiEl) return;
    if (!document.getElementById('tabsUiStyles')) {
      const st = document.createElement('style');
      st.id = 'tabsUiStyles';
      st.textContent = `
        #tabsBar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:none;flex-direction:column;gap:6px;padding:8px 10px 10px;background:rgba(7,12,22,.92);backdrop-filter:blur(10px);border-top:1px solid rgba(148,163,184,.28);box-shadow:0 -10px 30px rgba(0,0,0,.65);}
        #tabsBar.show{display:flex;}
        .tabs-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}
        .tabs-score{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:800;}
        .tabs-blue{color:#60a5fa;} .tabs-red{color:#fb7185;}
        .tabs-roster{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:thin;}
        .tabs-unit{flex:0 0 auto;min-width:92px;padding:6px 8px;border-radius:9px;background:#131d30;border:1.5px solid rgba(148,163,184,.26);color:#e2e8f0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:700;transition:.12s;}
        .tabs-unit:hover{border-color:#94a3b8;transform:translateY(-1px);}
        .tabs-unit.on{border-color:#fde047;background:rgba(250,204,21,.16);box-shadow:0 0 12px rgba(250,204,21,.35);}
        .tabs-unit small{font-size:9.5px;color:#fde047;font-weight:800;}
        .tabs-fight-btn{background:linear-gradient(135deg,#22c55e,#16a34a) !important;color:#052e16 !important;font-weight:900 !important;padding:7px 18px !important;font-size:13px !important;border-color:transparent !important;box-shadow:0 4px 16px rgba(34,197,94,.4);}
        .tabs-roster{scrollbar-width:none;-webkit-overflow-scrolling:touch;}
        .tabs-roster::-webkit-scrollbar{display:none;}
        .tabs-row-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;}
        .tabs-row-top::-webkit-scrollbar{display:none;}
        .tabs-roster-wrap{display:flex;align-items:center;gap:4px;min-width:0;}
        .tabs-roster-wrap .tabs-roster{flex:1 1 auto;min-width:0;cursor:grab;}
        .tabs-roster-wrap .tabs-roster:active{cursor:grabbing;}
        .tabs-arr{flex:0 0 auto;padding:6px 8px !important;border-radius:7px;background:#152033;color:#fde047;border:1px solid rgba(148,163,184,.3);font-weight:900;}
        @media (max-height: 540px) {
          #tabsBar{padding:4px 8px 6px;gap:4px;}
          #tabsBar button{padding:3px 7px;font-size:10.5px;border-radius:6px;}
          .tabs-fight-btn{padding:4px 12px !important;font-size:11.5px !important;}
          .tabs-score{font-size:10.5px;gap:6px;white-space:nowrap;}
          .tabs-roster{gap:4px;}
          .tabs-unit{min-width:auto;flex-direction:row;padding:4px 8px;gap:5px;border-radius:7px;font-size:10.5px;white-space:nowrap;}
          .tabs-unit .tu-icon{font-size:14px !important;}
          .tabs-unit small{font-size:9.5px;}
          .tabs-row{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
          .tabs-row::-webkit-scrollbar{display:none;}
          .tabs-row > *{flex:0 0 auto;}
        }
      `;
      document.head.appendChild(st);
    }
    const el = document.createElement('div');
    el.id = 'tabsBar';
    document.body.appendChild(el);
    this.uiEl = el;
  },

  buildUnitCfg(key) {
    if (key.startsWith('__ls:')) {
      const saved = typeof getSavedPresets === 'function' ? getSavedPresets() : {};
      const sp = saved[key.slice(5)];
      if (sp) return JSON.parse(JSON.stringify(sp));
    }
    const t = this.BUILTIN_UNITS.find(u => u.key === key) || this.BUILTIN_UNITS[0];
    const cfg = makeCfg(0);
    cfg.name = t.name;
    cfg.style = t.style || 'free';
    cfg.personality = t.pers || 'balanced';
    cfg.stats = Object.assign(defStats(), t.stats || {});
    // Tự fallback an toàn nếu thiếu plugin nào đó
    cfg.weapon = WMAP[t.weapon] ? t.weapon : (t.weapon === 'silverPistol' ? 'pistol' : 'none');
    const armId = AMAP[t.armor] ? t.armor : (t.armor === 'silverArmor' ? 'iron' : 'none');
    applyArmorSet(cfg, armId);
    cfg.skills = (t.skills || []).map(id => (id === 'maSoi' && !SMAP.maSoi) ? 'werewolf' : id).filter(id => !!SMAP[id]);
    return cfg;
  },

  getRosterItems() {
    const out = this.BUILTIN_UNITS.map(u => {
      const cfg = this.buildUnitCfg(u.key);
      return { key: u.key, icon: u.icon, name: u.name, pts: calcConfigPoints(cfg) };
    });
    const saved = typeof getSavedPresets === 'function' ? getSavedPresets() : {};
    for (const nm of Object.keys(saved)) {
      const sp = saved[nm];
      out.push({ key: '__ls:' + nm, icon: '⭐', name: nm, pts: calcConfigPoints(sp) });
    }
    return out;
  },

  open() {
    if ($('btnToggleToolbar')) $('btnToggleToolbar').style.display = 'none';
    if ($('gameToolbar')) { $('gameToolbar').classList.remove('visible'); $('gameToolbar').inert = true; }
    this.init();
    this.ensureUI();
    this.active = true;
    this.phase = 'placement';
    this.tool = 'place';
    this.camX = W / 2;
    this.camY = H * 0.56;
    this.camZoom = 0.52;

    if (!this.units.length) {
      // Đội hình demo mặc định để nhìn là muốn bấm Chiến ngay!
      for (let i = 0; i < 4; i++) this.addUnit(W / 2 - 260 - i * 85, 'stick');
      this.addUnit(W / 2 - 640, 'archer');
      this.addUnit(W / 2 - 720, 'archer');
      this.addUnit(W / 2 + 280, 'swordsman');
      this.addUnit(W / 2 + 370, 'viking');
      this.addUnit(W / 2 + 520, 'shieldMan');
    }

    this.resetWorldForPlacement();
    if (typeof menuOverlay !== 'undefined') menuOverlay.classList.add('hidden');
    if ($('startOverlay')) $('startOverlay').classList.add('hidden');
    this.renderBar();
    this.uiEl.classList.add('show');
  },

  closeToStart() {
    ModeManager.exit();
    if ($('btnToggleToolbar')) $('btnToggleToolbar').style.display = '';
    this.active = false;
    this.phase = 'idle';
    if (this.uiEl) this.uiEl.classList.remove('show');
    if (typeof window.syncStartUI === 'function') window.syncStartUI();
    if ($('startOverlay')) $('startOverlay').classList.remove('hidden');
    startMatch();
  },

  resetWorldForPlacement() {
    this.phase = 'placement';
    buildMap('wide');
    if (typeof invalidateArenaCache === 'function') invalidateArenaCache();
    fighters = []; projectiles = []; beams = []; lightnings = []; blackholes = [];
    tornadoes = []; hazards = []; spikes = []; floorCracks = []; gunBarrages = [];
    droppedWeapons = []; flyingArmor = []; armorShards = []; particles = []; rings = [];
    afterimages = []; floatingTexts = []; decals = []; nets = []; hooks = [];
    vines = []; flytraps = []; kingCannons = []; stonePillars = []; miniSoldiers = [];
    domains = []; musicNotes = []; snakes = []; drawnWalls = [];
    darkSpheres = []; spiderWebs = []; spiderThreads = []; cocoons = [];
    dragons = []; dragonBreaths = []; nextDragonId = 1;
    bloodFists = []; bloodFeet = []; bloodNeedles = []; bloodRainNeedles = [];
    portals = []; ironMaidens = []; excaliburs = [];
    portalSevers = []; guillotines = []; abyssMaws = [];
    truck = null; matchElapsed = 0; camQueue = []; musicBoxTimer = 0; musicBoxOwner = null;
    nukeBomb = null; focusCam = null; hitstop = 0; shake = 0; flashAlpha = 0;
    koTimer = 0; winnerText = ''; timeStopTimer = 0; timeStopOwner = null;
    if (typeof Registry !== 'undefined') Registry.runOnStartMatch();
    this.renderBar();
  },

  addUnit(worldX, key = this.selectedKey) {
    const x = clamp(worldX, WALL_L + 45, WALL_R - 45);
    if (Math.abs(x - W / 2) < 18) return; // Chừa vạch giữa sân
    const team = x < W / 2 ? 'blue' : 'red';
    const cfg = this.buildUnitCfg(key);
    cfg.colorIdx = team === 'blue' ? 0 : 1;
    const zOff = rand(-10, 10);
    this.units.push({ uid: this.nextUid++, team, x, zOff, key, cfg });
    if (soundOn) { ensureAudio(); playSFX('snap'); }
    this.renderBar();
  },

  removeNearestUnit(worldX, worldY) {
    let best = -1, bd = 55;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      const d = Math.hypot(u.x - worldX, (FLOOR - 56 + u.zOff) - worldY);
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0) {
      this.units.splice(best, 1);
      if (soundOn) { ensureAudio(); playSFX('hit', 0.6); }
      this.renderBar();
    }
  },

  startFight() {
    if (!this.units.some(u => u.team === 'blue') || !this.units.some(u => u.team === 'red')) {
      alert('Cần đặt ít nhất 1 lính mỗi phe (Xanh bên trái · Đỏ bên phải)!');
      return;
    }
    this.resetWorldForPlacement();
    this.phase = 'fighting';
    this.tool = 'pan';

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      const cfg = JSON.parse(JSON.stringify(u.cfg));
      cfg.colorIdx = u.team === 'blue' ? 0 : 1;
      const f = new Fighter(i + 1, cfg, u.x, FLOOR - 75, u.team === 'blue' ? 1 : -1);
      f.pluginData._tabsTeam = u.team;
      f.pluginData._zOff = u.zOff;
      fighters.push(f);
    }
    if (typeof Registry !== 'undefined') Registry.runOnStartMatch();
    if (soundOn) { ensureAudio(); playSFX('horn'); }
    spawnPopup(W / 2, CEIL + 120, '⚔️ CHIẾN!!', '#fde047', 34);
    this.renderBar();
  },

  updateCamera(dt) {
    const panSpd = (560 / Math.max(0.36, this.camZoom)) * dt;
    if (this._keys.l) this.camX -= panSpd;
    if (this._keys.r) this.camX += panSpd;
    const halfW = (W * 0.5) / this.camZoom;
    const halfH = (H * 0.5) / this.camZoom;
    this.camX = halfW * 2 >= (WALL_R - WALL_L + 200) ? W / 2 : clamp(this.camX, WALL_L - 80 + halfW, WALL_R + 80 - halfW);
    this.camY = halfH >= H * 0.5 ? H * 0.5 : clamp(this.camY, halfH, H - halfH);
    camX += (this.camX - camX) * 0.25;
    camY += (this.camY - camY) * 0.25;
    camZoom += (this.camZoom - camZoom) * 0.25;
  },

  zoomBy(delta) {
    this.camZoom = clamp(this.camZoom + delta, 0.36, 1.85);
  },

  onPointerDown(e, p) {
    if (!this.active) return false;
    if (e.button === 1 || this.tool === 'pan' || (this.phase === 'fighting' && e.button === 2)) {
      this._panning = true;
      this._panStartX = e.clientX; this._panStartY = e.clientY;
      this._panCamX = this.camX; this._panCamY = this.camY;
      return true;
    }
    if (this.phase === 'placement') {
      if (e.button === 2 || this.tool === 'erase') {
        this.removeNearestUnit(p.x, p.y);
      } else {
        this.addUnit(p.x);
      }
      return true;
    }
    return false;
  },

  onPointerMove(e, p) {
    if (!this.active) return;
    this._hoverX = p.x; this._hoverY = p.y; this._hoverIn = true;
    if (this._panning) {
      const dx = (e.clientX - this._panStartX) / (viewScale * this.camZoom);
      const dy = (e.clientY - this._panStartY) / (viewScale * this.camZoom);
      this.camX = this._panCamX - dx;
      this.camY = this._panCamY - dy;
    }
  },

  onPointerUp() {
    this._panning = false;
  },

  onWheel(e) {
    if (!this.active) return false;
    e.preventDefault();
    this.zoomBy(e.deltaY < 0 ? 0.1 : -0.1);
    return true;
  },

  onMatchEnded() {
    if (!this.active) return false;
    if (this.phase === 'ended') return true;
    this.phase = 'ended';
    const getFighterTeam = f => (f.pluginData && (f.pluginData._tabsTeam || (f.pluginData._dollOwner && f.pluginData._dollOwner.pluginData && f.pluginData._dollOwner.pluginData._tabsTeam))) || null;
    const bAlive = fighters.some(f => !f.dead && getFighterTeam(f) === 'blue');
    const rAlive = fighters.some(f => !f.dead && getFighterTeam(f) === 'red');
    if (bAlive && !rAlive) { winnerText = '🔵 PHE XANH THẮNG!'; winnerColor = '#38bdf8'; }
    else if (rAlive && !bAlive) { winnerText = '🔴 PHE ĐỎ THẮNG!'; winnerColor = '#fb7185'; }
    else { winnerText = 'HÒA!'; winnerColor = '#e2e8f0'; }
    this.renderBar();
    return true;
  },

  getSortedFighters(list) {
    return [...list].sort((a, b) => ((a.pluginData && a.pluginData._zOff) || 0) - ((b.pluginData && b.pluginData._zOff) || 0));
  },

  // Vẽ hậu cảnh Parallax + Mặt đất phối cảnh Giả 2.5D
  drawBackdrop25D(ctx) {
    const pxFar = (camX - W / 2) * 0.72;
    const pxMid = (camX - W / 2) * 0.45;
    // Bầu trời gradient chiều sâu
    if (!this._skyGrad) {
      this._skyGrad = ctx.createLinearGradient(0, CEIL - 200, 0, FLOOR);
      this._skyGrad.addColorStop(0, '#071124');
      this._skyGrad.addColorStop(0.55, '#112240');
      this._skyGrad.addColorStop(1, '#1e2f4f');
    }
    ctx.fillStyle = this._skyGrad;
    ctx.fillRect(WALL_L - 800, CEIL - 300, (WALL_R - WALL_L) + 1600, FLOOR - CEIL + 320);

    // Dãy núi xa (Parallax)
    ctx.save();
    ctx.translate(pxFar, 0);
    ctx.fillStyle = '#0c1a33';
    ctx.beginPath();
    ctx.moveTo(WALL_L - 700, FLOOR);
    for (let x = WALL_L - 700; x <= WALL_R + 700; x += 260) {
      ctx.lineTo(x + 130, FLOOR - 230 - Math.sin(x * 0.01) * 75);
      ctx.lineTo(x + 260, FLOOR - 110 - Math.cos(x * 0.008) * 35);
    }
    ctx.lineTo(WALL_R + 700, FLOOR);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Đồi trung cảnh (Parallax)
    ctx.save();
    ctx.translate(pxMid, 0);
    ctx.fillStyle = '#132440';
    ctx.beginPath();
    ctx.moveTo(WALL_L - 600, FLOOR);
    for (let x = WALL_L - 600; x <= WALL_R + 600; x += 210) {
      ctx.quadraticCurveTo(x + 105, FLOOR - 130 - Math.cos(x * 0.015) * 32, x + 210, FLOOR - 55);
    }
    ctx.lineTo(WALL_R + 600, FLOOR);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Mặt sàn phối cảnh nghiêng 2.5D
    const groundTop = FLOOR - 28;
    if (!this._groundGrad) {
      this._groundGrad = ctx.createLinearGradient(0, groundTop, 0, FLOOR + 120);
      this._groundGrad.addColorStop(0, '#1e2f47');
      this._groundGrad.addColorStop(0.28, '#283d59');
      this._groundGrad.addColorStop(1, '#0b1220');
    }
    ctx.fillStyle = this._groundGrad;
    ctx.fillRect(WALL_L - 400, groundTop, (WALL_R - WALL_L) + 800, 180);

    // Đường kẻ phối cảnh thu về tâm chân trời
    ctx.strokeStyle = 'rgba(148,163,184,.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = WALL_L; x <= WALL_R; x += 140) {
      const topX = W / 2 + (x - W / 2) * 0.86;
      ctx.moveTo(topX, groundTop);
      ctx.lineTo(x, FLOOR + 85);
    }
    ctx.moveTo(WALL_L, groundTop); ctx.lineTo(WALL_R, groundTop);
    ctx.moveTo(WALL_L, FLOOR + 1); ctx.lineTo(WALL_R, FLOOR + 1);
    ctx.stroke();

    // Vạch phân phe Xanh / Đỏ ở giữa sân
    if (this.phase === 'placement') {
      ctx.fillStyle = 'rgba(56,189,248,.08)';
      ctx.fillRect(WALL_L, groundTop, W / 2 - WALL_L, 120);
      ctx.fillStyle = 'rgba(244,63,94,.08)';
      ctx.fillRect(W / 2, groundTop, WALL_R - W / 2, 120);
      ctx.save();
      ctx.strokeStyle = 'rgba(253,224,71,.75)';
      ctx.lineWidth = 4; ctx.setLineDash([16, 12]);
      ctx.beginPath(); ctx.moveTo(W / 2, CEIL + 40); ctx.lineTo(W / 2, FLOOR + 60); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  },

  // Bóng đổ elip động bám mặt đất (Giả 2.5D)
  drawShadows(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    for (const f of fighters) {
      if (f.voidDead || f.corpseEaten) continue;
      const z = (f.pluginData && f.pluginData._zOff) || 0;
      const hAbove = Math.max(0, FLOOR - Math.max(f.lFoot.y, f.rFoot.y));
      const sc = clamp(1 - hAbove / 320, 0.28, 1) * f.scale;
      const sy = FLOOR + z * 0.4 + 2;
      ctx.moveTo(f.hip.x + 22 * sc, sy);
      ctx.ellipse(f.hip.x, sy, 22 * sc, 5.5 * sc, 0, 0, 6.283);
    }
    for (const d of dragons) {
      if (d.dead) continue;
      const sc = clamp(1 - Math.max(0, FLOOR - d.y) / 520, 0.35, 1);
      ctx.moveTo(d.x + 85 * sc, FLOOR + 4);
      ctx.ellipse(d.x, FLOOR + 4, 85 * sc, 16 * sc, 0, 0, 6.283);
    }
    for (const p of Registry.getActivePets()) {
      const rx = 26 * (p.scale || 1), ry = 6 * (p.scale || 1);
      ctx.moveTo(p.x + rx, FLOOR + 2);
      ctx.ellipse(p.x, FLOOR + 2, rx, ry, 0, 0, 6.283);
    }
    ctx.fill();
    ctx.restore();
  },

  drawPlacementOverlay(ctx) {
    if (this.phase !== 'placement') return;
    // Vẽ bóng mờ đội hình đã xếp
    for (const u of [...this.units].sort((a, b) => a.zOff - b.zOff)) {
      const s = (u.cfg.stats.height || 170) / 170;
      const facing = u.team === 'blue' ? 1 : -1;
      const fy = FLOOR + u.zOff * 0.4;
      ctx.save();
      // Bóng chân
      ctx.fillStyle = 'rgba(0,0,0,.38)';
      ctx.beginPath(); ctx.ellipse(u.x, fy + 2, 20 * s, 5 * s, 0, 0, 6.283); ctx.fill();
      // Hình stickman đứng sẵn sàng
      const col = u.team === 'blue' ? '#38bdf8' : '#fb7185';
      const hip = { x: u.x, y: fy - 54 * s };
      const chest = { x: u.x, y: hip.y - 34 * s };
      const head = { x: u.x, y: chest.y - 22 * s, r: 12.5 * s };
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round';
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.moveTo(hip.x, hip.y); ctx.lineTo(u.x - 8 * s, fy - 4 * s);
      ctx.moveTo(hip.x, hip.y); ctx.lineTo(u.x + 8 * s, fy - 4 * s);
      ctx.moveTo(hip.x, hip.y); ctx.lineTo(chest.x, chest.y);
      ctx.moveTo(chest.x, chest.y); ctx.lineTo(chest.x + facing * 18 * s, chest.y + 12 * s);
      ctx.moveTo(chest.x, chest.y); ctx.lineTo(chest.x - facing * 14 * s, chest.y + 14 * s);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(head.x, head.y, head.r, 0, 6.283); ctx.fill();
      ctx.font = '800 12px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fef08a';
      ctx.fillText(u.cfg.name, u.x, head.y - 20 * s);
      ctx.restore();
    }

    // Con trỏ xem trước vị trí đặt lính
    if (this._hoverIn && this.tool === 'place' && Math.abs(this._hoverX - W / 2) >= 18 && this._hoverX > WALL_L + 30 && this._hoverX < WALL_R - 30) {
      const col = this._hoverX < W / 2 ? 'rgba(56,189,248,.65)' : 'rgba(244,63,94,.65)';
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.ellipse(this._hoverX, FLOOR + 2, 24, 7, 0, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(this._hoverX, FLOOR - 110); ctx.lineTo(this._hoverX, FLOOR); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
    }
  },

  // HUD Tổng 2 Phe cho chiến trường đông (không bị chồng 15 thanh máu nhỏ!)
  drawHUD(ctx) {
    if (this.phase === 'placement') {
      ctx.save();
      ctx.font = '900 26px system-ui'; ctx.textAlign = 'center';
      ctx.fillStyle = '#60a5fa'; ctx.fillText('🔵 PHE XANH (Click trái)', W * 0.25, 48);
      ctx.fillStyle = '#fb7185'; ctx.fillText('🔴 PHE ĐỎ (Click phải)', W * 0.75, 48);
      ctx.restore();
      return;
    }

    const getFighterTeam = f => (f.pluginData && (f.pluginData._tabsTeam || (f.pluginData._dollOwner && f.pluginData._dollOwner.pluginData && f.pluginData._dollOwner.pluginData._tabsTeam))) || null;
    const blues = fighters.filter(f => getFighterTeam(f) === 'blue');
    const reds = fighters.filter(f => getFighterTeam(f) === 'red');
    const bHp = blues.reduce((a, f) => a + (f.dead ? 0 : Math.max(0, f.hp)), 0);
    const bMax = Math.max(1, blues.reduce((a, f) => a + f.totalMaxHp(), 0));
    const rHp = reds.reduce((a, f) => a + (f.dead ? 0 : Math.max(0, f.hp)), 0);
    const rMax = Math.max(1, reds.reduce((a, f) => a + f.totalMaxHp(), 0));
    const bCnt = blues.filter(f => !f.dead).length;
    const rCnt = reds.filter(f => !f.dead).length;

    const bw = 390, bh = 18, top = 34;
    ctx.save();
    // Thanh Xanh
    const bx = W / 2 - bw - 36;
    ctx.fillStyle = 'rgba(15,23,42,.88)'; ctx.fillRect(bx, top, bw, bh);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(bx + bw * (1 - clamp(bHp / bMax, 0, 1)), top, bw * clamp(bHp / bMax, 0, 1), bh);
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.strokeRect(bx, top, bw, bh);
    // Thanh Đỏ
    const rx = W / 2 + 36;
    ctx.fillStyle = 'rgba(15,23,42,.88)'; ctx.fillRect(rx, top, bw, bh);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(rx, top, bw * clamp(rHp / rMax, 0, 1), bh);
    ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 2; ctx.strokeRect(rx, top, bw, bh);

    ctx.font = '900 14px system-ui';
    ctx.textAlign = 'right'; ctx.fillStyle = '#bae6fd';
    ctx.fillText(`🔵 PHE XANH (${bCnt}/${blues.length})`, bx + bw, top - 6);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fecdd3';
    ctx.fillText(`(${rCnt}/${reds.length}) PHE ĐỎ 🔴`, rx, top - 6);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fde047'; ctx.font = '900 18px system-ui';
    ctx.fillText('VS', W / 2, top + 15);
    ctx.restore();

    if (winnerText) {
      ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 56px system-ui';
      setGlow(ctx, winnerColor, 26); ctx.fillStyle = '#fff';
      ctx.fillText(winnerText, W / 2, H / 2 - 40);
      ctx.restore();
    }
  },

  renderBar() {
    this.ensureUI();
    const bUnits = this.units.filter(u => u.team === 'blue');
    const rUnits = this.units.filter(u => u.team === 'red');
    const bPts = bUnits.reduce((a, u) => a + calcConfigPoints(u.cfg), 0);
    const rPts = rUnits.reduce((a, u) => a + calcConfigPoints(u.cfg), 0);
    const roster = this.getRosterItems();

    this.uiEl.innerHTML = `
      <div class="tabs-row">
        <div class="tabs-row-top">
          <button id="tbHome">🏠 Trang Đầu</button>
          <button id="tbPlace" class="${this.tool === 'place' ? 'active' : ''}" ${this.phase !== 'placement' ? 'disabled' : ''}>➕ Đặt Lính</button>
          <button id="tbErase" class="${this.tool === 'erase' ? 'active' : ''}" ${this.phase !== 'placement' ? 'disabled' : ''}>🧹 Xóa</button>
          <button id="tbPan" class="${this.tool === 'pan' ? 'active' : ''}">✋ Lia Cam</button>
          <button id="tbZoomOut" title="Thu nhỏ">−</button>
          <button id="tbZoomIn" title="Phóng to">+</button>
          <span style="width:1px;height:18px;background:rgba(148,163,184,.3);margin:0 2px;"></span>
          <button id="tbPause" class="${paused ? 'active' : ''}" title="Tạm dừng">${paused ? '▶' : '⏸'}</button>
          <button class="tb-spd ${simSpeed === 0.25 ? 'active' : ''}" data-s="0.25">0.25x</button>
          <button class="tb-spd ${simSpeed === 0.5 ? 'active' : ''}" data-s="0.5">0.5x</button>
          <button class="tb-spd ${simSpeed === 1 ? 'active' : ''}" data-s="1">1x</button>
          <button class="tb-spd ${simSpeed === 1.5 ? 'active' : ''}" data-s="1.5">1.5x</button>
        </div>
        <div class="tabs-score">
          <span class="tabs-blue">🔵 ${bPts.toLocaleString()}đ (${bUnits.length})</span>
          <span style="color:#fde047;">VS</span>
          <span class="tabs-red">(${rUnits.length}) ${rPts.toLocaleString()}đ 🔴</span>
        </div>
        <div class="tabs-row-top">
          ${this.phase === 'placement'
            ? `<button id="tbClear">🗑️ Xóa Hết</button><button id="tbFight" class="tabs-fight-btn">▶ CHIẾN!</button>`
            : `<button id="tbResetForm" class="tabs-fight-btn">↺ Xếp Lại</button><button id="tbRematch">↻ Đấu Lại</button>`}
        </div>
      </div>
      ${this.phase === 'placement' ? `<div class="tabs-roster-wrap">
        <button id="tbRosL" class="tabs-arr">◀</button>
        <div class="tabs-roster" id="tbRoster">${roster.map(u => `
        <button class="tabs-unit ${this.selectedKey === u.key ? 'on' : ''}" data-k="${u.key}">
          <span class="tu-icon" style="font-size:18px;">${u.icon}</span>
          <span>${u.name}</span>
          <small>${u.pts.toLocaleString()}đ</small>
          </button>`).join('')}</div>
        <button id="tbRosR" class="tabs-arr">▶</button>
      </div>` : ''}
    `;

    this.uiEl.querySelector('#tbHome').onclick = () => this.closeToStart();
    if (this.uiEl.querySelector('#tbPlace')) this.uiEl.querySelector('#tbPlace').onclick = () => { this.tool = 'place'; this.renderBar(); };
    if (this.uiEl.querySelector('#tbErase')) this.uiEl.querySelector('#tbErase').onclick = () => { this.tool = 'erase'; this.renderBar(); };
    this.uiEl.querySelector('#tbPan').onclick = () => { this.tool = 'pan'; this.renderBar(); };
    this.uiEl.querySelector('#tbZoomOut').onclick = () => this.zoomBy(-0.12);
    this.uiEl.querySelector('#tbZoomIn').onclick = () => this.zoomBy(0.12);
    this.uiEl.querySelector('#tbPause').onclick = () => {
      paused = !paused;
      if ($('btnPause')) {
        $('btnPause').classList.toggle('active', paused);
        $('btnPause').textContent = paused ? 'Tiếp tục' : 'Tạm dừng';
      }
      this.renderBar();
    };
    this.uiEl.querySelectorAll('.tb-spd').forEach(btn => {
      btn.onclick = () => {
        simSpeed = Number(btn.dataset.s);
        if ($('rngSpeed')) $('rngSpeed').value = String(simSpeed);
        if ($('lblSpeed')) $('lblSpeed').textContent = simSpeed + 'x';
        this.renderBar();
      };
    });
    if (this.uiEl.querySelector('#tbClear')) this.uiEl.querySelector('#tbClear').onclick = () => { this.units = []; this.renderBar(); };
    if (this.uiEl.querySelector('#tbFight')) this.uiEl.querySelector('#tbFight').onclick = () => this.startFight();
    if (this.uiEl.querySelector('#tbResetForm')) this.uiEl.querySelector('#tbResetForm').onclick = () => this.resetWorldForPlacement();
    if (this.uiEl.querySelector('#tbRematch')) this.uiEl.querySelector('#tbRematch').onclick = () => this.startFight();

    const ros = this.uiEl.querySelector('#tbRoster');
    if (ros) {
      ros.scrollLeft = this._rosterScroll || 0;
      let drag = false, sx = 0, ss = 0, moved = false;
      ros.addEventListener('scroll', () => { this._rosterScroll = ros.scrollLeft; });
      ros.addEventListener('wheel', e => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          ros.scrollLeft += e.deltaY;
          this._rosterScroll = ros.scrollLeft;
        }
      }, { passive: false });
      ros.addEventListener('pointerdown', e => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        drag = true; moved = false; sx = e.clientX; ss = ros.scrollLeft;
      });
      ros.addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - sx;
        if (Math.abs(dx) > 5) moved = true;
        if (moved) { ros.scrollLeft = ss - dx; this._rosterScroll = ros.scrollLeft; }
      });
      const stop = () => { drag = false; };
      ros.addEventListener('pointerup', stop);
      ros.addEventListener('pointerleave', stop);
      ros.addEventListener('pointercancel', stop);
      this.uiEl.querySelector('#tbRosL').onclick = () => ros.scrollBy({ left: -240, behavior: 'smooth' });
      this.uiEl.querySelector('#tbRosR').onclick = () => ros.scrollBy({ left: 240, behavior: 'smooth' });
      this.uiEl.querySelectorAll('.tabs-unit').forEach(btn => {
        btn.onclick = () => {
          if (moved) { moved = false; return; }
          this._rosterScroll = ros.scrollLeft;
          this.selectedKey = btn.dataset.k;
          this.tool = 'place';
          this.renderBar();
        };
      });
    }
  },
};

Object.assign(TabsMode, {
  enter() { this.open(); },
  exit() {
    this.active = false; this.phase = 'idle';
    if (this.uiEl) this.uiEl.classList.remove('show');
    if ($('btnToggleToolbar')) $('btnToggleToolbar').style.display = '';
  },
  shouldHideToolbar() { return true; },
  shouldLockDragNode() { return true; },
  getParticleCap() { return fighters.length > 6 ? 65 : undefined; },
  shouldDisableGlow() { return fighters.length > 6; },
  onUpdateTick(dt) {
    if (this.phase !== 'placement') return false;
    this.updateCamera(dt); simTime += dt; return true;
  },
  onGetCamera(dt) {
    this.updateCamera(dt);
    return { x: this.camX, y: this.camY, zoom: this.camZoom };
  },
  onDrawBackdrop(ctx) {
    this.drawBackdrop25D(ctx); this.drawShadows(ctx); this.drawPlacementOverlay(ctx);
    return true;
  },
  onSortFighters(list) { return this.getSortedFighters(list); },
  onDrawFighterWrapper(ctx, f) {
    ctx.save(); ctx.translate(0, ((f.pluginData && f.pluginData._zOff) || 0) * 0.4);
    f.draw(ctx); ctx.restore(); return true;
  },
  onDrawHUD(ctx) { this.drawHUD(ctx); return true; },
  onContextMenu(e) { e.preventDefault(); }
});
ModeManager.register('tabs', TabsMode);
